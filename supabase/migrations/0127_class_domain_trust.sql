-- =============================================================================
-- 0127_class_domain_trust.sql — a class's email limit asks for a PROVEN address
-- -----------------------------------------------------------------------------
-- docs/design/microsoft-sign-in.md §4c. 0125 stopped the two admission fast
-- paths trusting a Microsoft email the domain owner has not verified. The
-- class limit (classes.expected_domain) was the third reader of the same
-- address and still took it at its word: a Microsoft account from any
-- directory, with its email set to one on the school's domain, passed the
-- limit if it also held the class code.
--
-- account_has_domain() is now the ONE rule, called by join_class,
-- redeem_join_code and move_class_member:
--   * the account's email is on the domain (as before), AND
--   * if the account has an unverified Microsoft sign-in, some OTHER sign-in
--     of its own that proves its address carries one on that domain.
--     What proves an address is a LIST (Google; Microsoft with xms_edov; the
--     email provider once confirmed), so a provider added later proves
--     nothing until it is named here.
-- An account with no Microsoft sign-in behaves exactly as before.
--
-- READS auth.identities.identity_data, NEVER auth.users.raw_user_meta_data:
-- a signed-in user can write the latter themselves (auth.updateUser({data})),
-- so a forged xms_edov there would open the limit. GoTrue writes
-- identity_data from the provider's claims at every sign-in. (0125 may read
-- the metadata because it runs at INSERT, before the user has a session.)
--
-- The refusal text is unchanged (lib/authContract.json pins it).
-- PERSONAL DATA: none stored. No signature change to an existing function.
-- =============================================================================

create or replace function account_has_domain(p_user uuid, p_domain text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  with sign_ins as (
    select lower(split_part(i.identity_data->>'email', '@', 2)) as domain,
           i.provider = 'azure' as microsoft,
           case i.provider
             when 'google' then true
             -- Microsoft sends the claim as a boolean or as "1".
             when 'azure'  then coalesce(i.identity_data->'custom_claims'->>'xms_edov', '') in ('true', '1')
             when 'email'  then coalesce(i.identity_data->>'email_verified', '') = 'true'
             else false
           end as proven
    from auth.identities i
    where i.user_id = p_user
  )
  select exists (
           select 1 from users u
           where u.id = p_user and lower(split_part(u.email, '@', 2)) = p_domain
         )
     and (
           not exists (select 1 from sign_ins where microsoft and not proven)
           or exists (select 1 from sign_ins where proven and domain = p_domain)
         );
$$;

-- Only the three functions below call it, as their owner; no client may.
revoke all on function account_has_domain(uuid, text) from public, anon, authenticated;

-- join_class (0116's body; only the domain line changed)
CREATE OR REPLACE FUNCTION public.join_class(p_join_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_user    users%rowtype;
  v_class   classes%rowtype;
  v_member  class_members%rowtype;
  v_exempt  boolean;
  v_members int;
begin
  select * into v_user from users where id = auth.uid();

  if v_user.id is null or (v_user.deleted_at is null and v_user.role <> 'student') then
    raise log 'join_class refused (not_student) user=%', auth.uid();
    raise exception 'Only student accounts can join a class';
  end if;

  if v_user.deleted_at is not null then
    raise log 'join_class refused (disabled) user=%', auth.uid();
    raise exception 'This account is disabled';
  end if;

  select * into v_class from classes
  where join_code = upper(trim(p_join_code)) and deleted_at is null;

  if v_class.id is not null and v_class.archived_at is not null then
    raise log 'join_class refused (archived) user=% class=%', auth.uid(), v_class.id;
    raise exception 'This class is closed. Ask your teacher for a new code.';
  end if;

  if v_class.id is null then
    raise log 'join_class refused (bad_code) user=%', auth.uid();
    raise exception 'No class found for that code';
  end if;

  if v_class.expected_domain is not null
     and not account_has_domain(v_user.id, v_class.expected_domain) then
    raise log 'join_class refused (domain) user=% class=%', auth.uid(), v_class.id;
    raise exception 'This class is limited to % accounts', v_class.expected_domain;
  end if;

  select * into v_member from class_members
  where class_id = v_class.id and student_id = v_user.id;

  -- 0033 §G: the attested-teacher member cap. Checked only for a NEW membership
  -- (a rejoin by an already-counted student must never be refused by the cap).
  if v_member.id is null then
    select coalesce(teacher_caps_exempt, false) into v_exempt
    from users where id = v_class.teacher_id;
    if not v_exempt then
      select count(*) into v_members from class_members
      where class_id = v_class.id and removed_at is null;
      if v_members >= 50 then
        raise log 'join_class refused (member_cap) class=% count=%', v_class.id, v_members;
        raise exception 'This class is full. Ask your teacher for help.';
      end if;
    end if;

    insert into class_members (class_id, student_id)
    values (v_class.id, v_user.id)
    returning * into v_member;
  elsif v_member.removed_at is not null then
    update class_members
    set removed_at = null, joined_at = now()
    where id = v_member.id
    returning * into v_member;
  end if;

  insert into audit_log (actor_id, action, target_type, target_id)
  values (v_user.id, 'class.join', 'class', v_class.id);

  return jsonb_build_object(
    'class_id',   v_class.id,
    'class_name', v_class.name,
    'joined_at',  v_member.joined_at
  );
end;
$function$
;

-- redeem_join_code (0116's body; only the domain line changed)
CREATE OR REPLACE FUNCTION public.redeem_join_code(p_join_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_user   users%rowtype;
  v_class  classes%rowtype;
  v_result jsonb;
begin
  select * into v_user from users where id = auth.uid();

  if v_user.id is null then
    raise log 'redeem refused (no_user) user=%', auth.uid();
    raise exception 'Sign in before joining a class';
  end if;

  if v_user.deleted_at is not null then
    raise log 'redeem refused (disabled) user=%', auth.uid();
    raise exception 'This account is disabled';
  end if;

  -- Only pending and student may redeem. A teacher (or admin) hitting a code
  -- keeps their role: silently demoting the teacher who is testing their own
  -- class code is the 0027 §A defect wearing a new hat.
  if v_user.role not in ('pending', 'student') then
    raise log 'redeem refused (wrong_role=%) user=%', v_user.role, auth.uid();
    raise exception 'Teacher accounts cannot join a class as a student';
  end if;

  select * into v_class from classes
  where join_code = upper(trim(coalesce(p_join_code, ''))) and deleted_at is null;

  if v_class.id is not null and v_class.archived_at is not null then
    raise log 'redeem refused (archived) user=% class=%', auth.uid(), v_class.id;
    raise exception 'This class is closed. Ask your teacher for a new code.';
  end if;

  if v_class.id is null then
    raise log 'redeem refused (bad_code) user=%', auth.uid();
    raise exception 'No class found for that code';
  end if;

  -- Checked HERE as well as inside join_class (D2/R2): refusing at admission
  -- means a student never ends up holding an account they cannot use. The
  -- disclosure shape matches 0014's — the domain is named to a signed-in caller
  -- who already holds the code.
  if v_class.expected_domain is not null
     and not account_has_domain(v_user.id, v_class.expected_domain) then
    raise log 'redeem refused (domain) user=% class=%', auth.uid(), v_class.id;
    raise exception 'This class is limited to % accounts', v_class.expected_domain;
  end if;

  -- Promote before joining: join_class refuses anything that is not a student.
  if v_user.role = 'pending' then
    update users set role = 'student' where id = v_user.id;
    insert into audit_log (actor_id, action, target_type, target_id)
    values (v_user.id, 'user.promote_student', 'user', v_user.id);
  end if;

  v_result := join_class(v_class.join_code);
  return v_result;
end;
$function$
;

-- move_class_member (0116's body; only the domain line changed)
CREATE OR REPLACE FUNCTION public.move_class_member(p_student_id uuid, p_from_class uuid, p_to_class uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_from     classes%rowtype;
  v_to       classes%rowtype;
  v_student  users%rowtype;
  v_member   class_members%rowtype;
  v_target   class_members%rowtype;
  v_exempt   boolean;
  v_members  integer;
begin
  if p_from_class = p_to_class then
    raise exception 'Pick a different class';
  end if;

  select * into v_from from classes
  where id = p_from_class and teacher_id = auth.uid() and deleted_at is null;
  select * into v_to from classes
  where id = p_to_class and teacher_id = auth.uid() and deleted_at is null
    and archived_at is null;  -- 0116 (A-3): never into a class students can't see
  if v_from.id is null or v_to.id is null then
    raise exception 'Not your class';
  end if;

  select * into v_member from class_members
  where class_id = p_from_class and student_id = p_student_id and removed_at is null
  for update;
  if v_member.id is null then
    raise exception 'That student is not in this class';
  end if;

  select * into v_student from users where id = p_student_id;
  if v_to.expected_domain is not null
     and not account_has_domain(v_student.id, v_to.expected_domain) then
    raise exception 'That class is limited to % accounts', v_to.expected_domain;
  end if;

  select * into v_target from class_members
  where class_id = p_to_class and student_id = p_student_id
  for update;

  if v_target.id is null or v_target.removed_at is not null then
    -- 0033 §G: a NEW place in the target class is held to the member cap.
    -- (A reactivated row counts as new: it was not counted while removed.)
    select coalesce(teacher_caps_exempt, false) into v_exempt
    from users where id = auth.uid();
    if not v_exempt then
      select count(*) into v_members from class_members
      where class_id = p_to_class and removed_at is null;
      if v_members >= 50 then
        raise exception 'That class is full';
      end if;
    end if;
  end if;

  update class_members set removed_at = now() where id = v_member.id;

  if v_target.id is null then
    insert into class_members (class_id, student_id)
    values (p_to_class, p_student_id);
  elsif v_target.removed_at is not null then
    update class_members set removed_at = null, joined_at = now()
    where id = v_target.id;
  end if;
  -- (Already an active member of the target: the move only removes them from
  -- the source, which is what the teacher asked for.)

  insert into audit_log (actor_id, action, target_type, target_id, metadata)
  values (auth.uid(), 'class.update', 'class', p_to_class,
          jsonb_build_object('op', 'move_member',
                             'student_id', p_student_id,
                             'from_class', p_from_class,
                             'to_class', p_to_class));

  return jsonb_build_object('from_class', p_from_class, 'to_class', p_to_class);
end;
$function$
;
