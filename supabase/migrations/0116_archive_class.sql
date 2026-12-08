-- =============================================================================
-- 0116_archive_class.sql — a teacher archives a class at the end of a school
-- year (E-3; docs/design/hide-activity-archive-class.md, ruled 2026-12-09)
-- -----------------------------------------------------------------------------
-- An archived class leaves My classes for an "Archived classes" list, its join
-- code stops working, and its students stop seeing it (Home, unit tracker,
-- Today, due dates, number facts, mixed practice, Ask my teacher, photo
-- answers). Nothing is deleted, and the teacher keeps reading it: every
-- teacher read goes through is_class_teacher, which does NOT test archived_at.
--
--   §A classes.archived_at + class_is_open(id)
--   §B is_class_member gains class_is_open (A-2). Its only callers are the
--      classes / class_activities member policies, class_today and
--      class_local_date; all four should stop at a closed class. This also
--      closes a DELETED class's member branch, which never checked the class.
--   §C set_class_archived(id, archived) — owner (is_class_teacher), audited
--      class.update {op: archive|unarchive}; archiving closes an open
--      number-facts check as Close would (A-4).
--   §D get_class_public_meta gains `closed` (A-5), so the pre-sign-in join
--      page can say "closed" instead of "not found". Return type changes:
--      drop + create, grants restated. get-activity reads only `name` until
--      its handler is redeployed.
--   §E student reads and gates restated with `archived_at is null` beside
--      their inline deleted_at test (A-2): join_class / redeem_join_code (a
--      "closed" message), fact_probe_entry, fact_sprint_entry,
--      start_mixed_session, mixed_item_for_check, list_class_activities,
--      my_activity_progress, my_unit_tracker, help_target_classes,
--      photo_block_gate.
--   §F teacher-side: activity_progress, activity_first_tries and the
--      all-classes class_misconceptions leave archived classes out (A-6b);
--      create_class's 5-class cap counts open classes (A-7);
--      move_class_member refuses an archived target and regenerate_join_code
--      an archived class (A-3). Other teacher writes are hidden in the app
--      only, by ruling A-3. Grading (list_grading_queue, the AI claim) keeps
--      archived classes: marking continues.
--   NOT restated, deliberately: help_open_rows (a hand raised before the
--      archive stays open until it lapses that night) and
--      section_checks_attach_photos (a photo reserved before the archive can
--      still attach; its keep-until uses the class's school-year end, A-9).
--      A mixed-practice session already started stops at its next item
--      (mixed_item_for_check); a number-facts sprint may finish its saves.
--   §G purge_soft_deleted step 7: an archived class is not an active
--      membership, and its clock starts at archived_at (A-9); un-archiving
--      stops it, as restore_class does for a deleted class.
--
-- Bodies in §E–§G are the live definitions (pg_get_functiondef against a
-- local stack at 0115) with only the marked lines changed.
--
-- Personal data: archived_at is about a class, names no one (data-map
-- draft-84). Retention: §G changes the dormancy clock (retention-policy
-- draft-40). Practice prunes (disarmed) keep their deleted-class rule only.
-- =============================================================================

-- §A ---------------------------------------------------------------------------
alter table classes add column archived_at timestamptz;

comment on column classes.archived_at is
  'When the teacher archived the class (0116, E-3); null = open. Written only by '
  'set_class_archived. Students stop seeing an archived class; the teacher still reads it.';

create or replace function class_is_open(p_class_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from classes c
    where c.id = p_class_id
      and c.deleted_at is null
      and c.archived_at is null
  );
$$;

-- Called only inside DEFINER functions (which run as the owner), so no
-- client role needs it: granted to nobody, so it is no existence oracle.
revoke execute on function class_is_open(uuid) from public, anon, authenticated;

-- §B ---------------------------------------------------------------------------
create or replace function is_class_member(p_class_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from class_members m
    where m.class_id = p_class_id
      and m.student_id = auth.uid()
      and m.removed_at is null
  ) and class_is_open(p_class_id);
$$;

-- §C ---------------------------------------------------------------------------
-- Errors, by name: not_class_teacher; un-archiving past the 5-class cap
-- raises create_class's own message (A-7: the cap counts open classes).
create or replace function set_class_archived(p_class_id uuid, p_archived boolean)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_probe uuid;
begin
  if auth.uid() is null or p_class_id is null or p_archived is null
     or not is_class_teacher(p_class_id) then
    raise exception 'not_class_teacher' using errcode = '42501';
  end if;

  if not p_archived
     and exists (select 1 from classes where id = p_class_id and archived_at is not null)
     and (select count(*) from classes
           where teacher_id = auth.uid() and deleted_at is null and archived_at is null) >= 5 then
    raise exception 'This account is limited to 5 classes. Archive or delete one first.';
  end if;

  update classes
     set archived_at = case when p_archived then now() else null end,
         updated_at = now()
   where id = p_class_id
     and (archived_at is not null) is distinct from p_archived;

  if found then
    if p_archived then
      -- A-4: an open number-facts check closes as the teacher's Close would.
      for v_probe in
        select id from class_probes where class_id = p_class_id and closed_at is null
      loop
        perform finalise_fact_probe(v_probe, false);
      end loop;
    end if;
    insert into audit_log (actor_id, action, target_type, target_id, metadata)
    values (auth.uid(), 'class.update', 'class', p_class_id,
            jsonb_build_object('op', case when p_archived then 'archive' else 'unarchive' end));
  end if;

  return jsonb_build_object('archived_at', (select archived_at from classes where id = p_class_id));
end;
$$;

revoke execute on function set_class_archived(uuid, boolean) from public, anon;
grant execute on function set_class_archived(uuid, boolean) to authenticated, service_role;

-- §D ---------------------------------------------------------------------------
drop function get_class_public_meta(text);

create function get_class_public_meta(p_join_code text)
returns table (name text, closed boolean)
language sql
stable
security definer
set search_path = public
as $$
  select c.name, c.archived_at is not null
  from classes c
  where c.join_code = upper(trim(p_join_code))
    and c.deleted_at is null;
$$;

revoke execute on function get_class_public_meta(text) from public;
grant execute on function get_class_public_meta(text) to anon, authenticated, service_role;

-- §E student reads and gates --------------------------------------------------
-- join_class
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
     and lower(split_part(v_user.email, '@', 2)) <> v_class.expected_domain then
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

-- redeem_join_code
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
     and lower(split_part(v_user.email, '@', 2)) <> v_class.expected_domain then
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

-- fact_probe_entry
CREATE OR REPLACE FUNCTION public.fact_probe_entry(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid     uuid := auth.uid();
  v_user    users%rowtype;
  v_class   classes%rowtype;
  v_probe   class_probes%rowtype;
  v_session practice_sessions%rowtype;
  v_open    boolean;
  v_saved   integer := 0;
  v_next    integer := 1;
  v_counts  jsonb := jsonb_build_object('right', 0, 'skipped', 0, 'not_counted', 0);
  v_done    boolean;
begin
  if v_uid is null then
    raise exception 'not_signed_in' using errcode = '42501';
  end if;
  select * into v_user from users where id = v_uid;
  if v_user.id is null or v_user.deleted_at is not null then
    raise exception 'This account is disabled' using errcode = '42501';
  end if;
  if v_user.role in ('teacher', 'admin') then
    return jsonb_build_object('state', 'teacher');
  end if;

  select * into v_class from classes
   where join_code = upper(trim(coalesce(p_code, ''))) and deleted_at is null
     and archived_at is null;
  if v_class.id is null or not exists (
       select 1 from class_members m
        where m.class_id = v_class.id and m.student_id = v_uid and m.removed_at is null) then
    return jsonb_build_object('state', 'not_member');
  end if;

  select * into v_probe from class_probes
   where class_id = v_class.id
   order by opened_at desc, id
   limit 1;
  if v_probe.id is null then
    return jsonb_build_object('state', 'none_open');
  end if;
  v_open := v_probe.closed_at is null and v_probe.closes_at > now();

  select * into v_session from practice_sessions
   where probe_id = v_probe.id and student_id = v_uid;
  if not v_open and v_session.id is null then
    return jsonb_build_object('state', 'none_open');
  end if;

  if v_session.id is not null then
    select count(*), coalesce(max(seq), 0) + 1 into v_saved, v_next
      from fact_attempts where session_id = v_session.id;
    select jsonb_build_object(
             'right',       count(*) filter (where j.judgment in ('met', 'slow', 'unjudged')),
             'skipped',     count(*) filter (where j.judgment = 'skipped'),
             'not_counted', count(*) filter (where j.judgment = 'interrupted'))
      into v_counts
      from fact_probe_judged(v_probe.id) j
     where j.session_id = v_session.id;
  end if;
  v_done := v_session.finished_at is not null or v_saved >= v_probe.item_count;

  if v_done or not v_open then
    return jsonb_build_object(
      'state', case when v_done then 'finished' else 'closed' end,
      'saved', v_saved, 'total', v_probe.item_count, 'counts', v_counts);
  end if;

  return jsonb_build_object(
    'state',     case when v_saved > 0 then 'resume' else 'ready' end,
    'probe_id',  v_probe.id,
    'total',     v_probe.item_count,
    'ceiling_s', v_probe.ceiling_s,
    'saved',     v_saved,
    'next_n',    v_next,
    'counts',    v_counts,
    'baselines', jsonb_build_object('keyboard', v_session.baseline_keyboard_ms,
                                    'keypad',   v_session.baseline_keypad_ms),
    'items', (select jsonb_agg(
                       jsonb_build_object('n', (i->>'n')::integer, 'display', i->>'display',
                                          'spoken', i->>'spoken', 'answer', i->>'answer',
                                          -- 1 for a probe opened before 0047
                                          'part', coalesce((i->>'part')::integer, 1))
                       order by (i->>'n')::integer)
                from jsonb_array_elements(v_probe.items) i));
end;
$function$
;

-- fact_sprint_entry
CREATE OR REPLACE FUNCTION public.fact_sprint_entry(p_code text, p_start boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid     uuid := auth.uid();
  v_user    users%rowtype;
  v_class   classes%rowtype;
  v_basis   record;
  v_rev     fact_scope_revision%rowtype;
  v_today   date;
  v_open    uuid;
  v_done    integer;
  v_best    integer;
  v_id      uuid := gen_random_uuid();
  v_items   jsonb;
  v_fams    jsonb;
  v_count   integer;
  v_bk      integer;
  v_bp      integer;
  v_common  jsonb;
begin
  if v_uid is null then
    raise exception 'not_signed_in' using errcode = '42501';
  end if;
  select * into v_user from users where id = v_uid;
  if v_user.id is null or v_user.deleted_at is not null then
    raise exception 'This account is disabled' using errcode = '42501';
  end if;
  if v_user.role in ('teacher', 'admin') then
    return jsonb_build_object('state', 'teacher');
  end if;

  select * into v_class from classes
   where join_code = upper(trim(coalesce(p_code, ''))) and deleted_at is null
     and archived_at is null;
  if v_class.id is null or not exists (
       select 1 from class_members m
        where m.class_id = v_class.id and m.student_id = v_uid and m.removed_at is null) then
    return jsonb_build_object('state', 'not_member');
  end if;
  if v_class.fact_sprint_on_at is null then
    return jsonb_build_object('state', 'off');
  end if;
  select * into v_basis from fact_sprint_basis(v_class.id);
  if v_basis.reason is not null then
    return jsonb_build_object('state', 'off');
  end if;

  v_today := (now() at time zone fact_class_zone(v_class.id))::date;

  select count(*) filter (where finished_at is not null),
         (array_agg(id order by ordinal desc) filter (where finished_at is null))[1]
    into v_done, v_open
    from sprint_sessions
   where class_id = v_class.id and student_id = v_uid and practice_day = v_today;
  v_best := fact_sprint_best(v_class.id, v_uid);  -- 0064: one scored pass
  v_common := jsonb_build_object('done_today', v_done, 'best', v_best,
                                 'class_name', v_class.name);

  if v_open is not null then
    return v_common || jsonb_build_object('state', 'resume',
                                          'session', fact_sprint_payload(v_open));
  end if;

  select * into v_rev from fact_scope_revision
   where registry_rev = v_basis.registry_rev and fact_grammar_rev = v_basis.fact_grammar_rev;

  -- Today's list, numbered in a mixed order that is fixed by the session's
  -- id; a turnaround pair's order from one hash bit (the check's S-2 idiom).
  with built as (
    select * from fact_sprint_build(v_class.id, v_uid, v_rev.registry_rev,
                                    v_rev.fact_grammar_rev, v_basis.year_level, v_today)
  ),
  numbered as (
    select b.fact_id, b.family_id, b.kind, x.answer, x.display, x.spoken,
           x.display_swapped, x.spoken_swapped,
           (x.display_swapped is not null
             and get_byte(decode(md5(v_id::text || ':o:' || b.fact_id), 'hex'), 0) % 2 = 1) as swapped,
           row_number() over (order by md5(v_id::text || ':s:' || b.fact_id), b.fact_id) as n
    from built b
    join fact_scope_fact x
      on x.registry_rev = v_rev.registry_rev and x.fact_grammar_rev = v_rev.fact_grammar_rev
     and x.fact_id = b.fact_id
  )
  select jsonb_agg(jsonb_build_object(
           'n', nb.n, 'fact_id', nb.fact_id, 'family_id', nb.family_id, 'kind', nb.kind,
           'shown',   case when nb.swapped then 'swapped' else 'canonical' end,
           'display', case when nb.swapped then nb.display_swapped else nb.display end,
           'spoken',  case when nb.swapped then nb.spoken_swapped else nb.spoken end,
           'answer',  nb.answer)
         order by nb.n),
         count(*)
    into v_items, v_count
  from numbered nb;

  if v_items is null or v_count = 0 then
    return v_common || jsonb_build_object('state', 'nothing_due');
  end if;
  if not coalesce(p_start, false) then
    return v_common || jsonb_build_object(
      'state', 'ready', 'due', v_count,
      'minutes', (v_rev.sprint->>'sprint_minutes')::numeric);
  end if;

  -- The families in this session. A strategy is shown before the facts when
  -- the family is in strategy mode (every session), or once — in the first
  -- session that includes it — for a family in practice (SP-8).
  select jsonb_agg(jsonb_build_object(
           'family_id', f.family_id, 'name', f.name, 'ord', f.ord,
           'criterion_s', f.criterion_s, 'label', f.label, 'mode', f.mode,
           'strategy', f.strategy,
           'show_strategy',
             f.strategy is not null and (
               f.mode = 'strategy'
               or (f.mode = 'practice' and not exists (
                     select 1 from sprint_sessions old,
                                   jsonb_array_elements(old.families) of
                      where old.class_id = v_class.id and old.student_id = v_uid
                        and of->>'family_id' = f.family_id
                        and (of->>'show_strategy')::boolean))))
         order by f.ord)
    into v_fams
  from fact_sprint_families(v_class.id, v_uid, v_rev.registry_rev,
                            v_rev.fact_grammar_rev, v_basis.year_level) f
  where exists (select 1 from jsonb_array_elements(v_items) i
                 where i->>'family_id' = f.family_id);

  -- The student's most recent baselines in this class, per input method.
  select b.k, b.p into v_bk, v_bp from (
    select (array_agg(t.k order by t.at desc) filter (where t.k is not null))[1] as k,
           (array_agg(t.p order by t.at desc) filter (where t.p is not null))[1] as p
    from (
      select baseline_keyboard_ms k, baseline_keypad_ms p, started_at at
        from sprint_sessions where class_id = v_class.id and student_id = v_uid
      union all
      select baseline_keyboard_ms, baseline_keypad_ms, started_at
        from practice_sessions where class_id = v_class.id and student_id = v_uid
    ) t
  ) b;

  begin
    insert into sprint_sessions (
      id, class_id, student_id, practice_day, ordinal, year_level, registry_rev,
      fact_grammar_rev, ceiling_s, practice_window, sprint, families, items, item_count,
      baseline_keyboard_ms, baseline_keypad_ms, keep_until)
    values (
      v_id, v_class.id, v_uid, v_today, v_done + 1, v_basis.year_level,
      v_rev.registry_rev, v_rev.fact_grammar_rev, v_rev.response_ceiling_s,
      v_rev.practice_window, v_rev.sprint, v_fams, v_items, v_count,
      v_bk, v_bp, least(v_class.school_year_ends_on + 30, current_date + 400));
  exception when unique_violation then
    -- Two tabs started at once; the other one won. Hand back its session.
    select id into v_open from sprint_sessions
     where class_id = v_class.id and student_id = v_uid and practice_day = v_today
       and finished_at is null
     order by ordinal desc limit 1;
    return v_common || jsonb_build_object('state', 'resume',
                                          'session', fact_sprint_payload(v_open));
  end;

  return v_common || jsonb_build_object('state', 'ready', 'due', v_count,
                                        'session', fact_sprint_payload(v_id));
end;
$function$
;

-- start_mixed_session
CREATE OR REPLACE FUNCTION public.start_mixed_session(p_class_id uuid, p_start boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid    uuid := auth.uid();
  v_class  classes%rowtype;
  v_basis  record;
  v_zone   text;
  v_today  date;
  v_count  integer;
  v_open   uuid;
  v_items  integer;
  v_id     uuid := gen_random_uuid();
  v_n      integer;
  v_common jsonb;
  v_plan   jsonb;
  v_rev    class_period_reviews%rowtype;
  v_review boolean := false;
  v_reviewed boolean;
begin
  select * into v_class from classes where id = p_class_id and deleted_at is null
     and archived_at is null;
  if v_uid is null or v_class.id is null or v_class.mixed_on_at is null
     or not exists (select 1 from users u where u.id = v_uid and u.deleted_at is null
                                              and u.role not in ('teacher', 'admin'))
     or not exists (select 1 from class_members m
                     where m.class_id = v_class.id and m.student_id = v_uid
                       and m.removed_at is null) then
    raise exception 'Not available' using errcode = '42501';
  end if;
  select * into v_basis from mixed_basis(v_class.id);
  if v_basis.reason is not null then
    raise exception 'Not available' using errcode = '42501';
  end if;

  v_zone  := fact_class_zone(v_class.id);
  v_today := (now() at time zone v_zone)::date;
  v_items := coalesce(v_class.mixed_items_per_session,
                      (v_basis.settings->>'mixed_items_per_session')::integer);

  select * into v_rev from class_period_reviews where class_id = v_class.id and on_date = v_today;
  if v_rev.class_id is not null and v_basis.settings ? 'review_items_max' then
    v_review := true;
    v_items := review_items_for(v_class.id, v_basis.settings, v_rev.is_double);
  end if;

  -- A review counts as done only when every planned item was answered: a
  -- student who stops early can come back to it (the next start plans the
  -- rest, never re-serving a skill practised today).
  select count(*), (array_agg(s.id order by s.ordinal desc) filter (where s.finished_at is null))[1],
         coalesce(bool_or(s.review and s.finished_at is not null
                          and (select count(*) from mixed_attempts a
                                where a.session_id = s.id and not a.retry) >= s.planned), false)
    into v_count, v_open, v_reviewed
    from mixed_sessions s
   where s.class_id = v_class.id and s.student_id = v_uid and s.practice_day = v_today;
  -- Resuming reports the open session's own kind (and size).
  if v_open is not null then
    select s.review into v_review from mixed_sessions s where s.id = v_open;
    if not v_review then
      v_items := coalesce(v_class.mixed_items_per_session,
                          (v_basis.settings->>'mixed_items_per_session')::integer);
    end if;
  end if;
  v_common := jsonb_build_object('done_today', v_count - (v_open is not null)::integer,
                                 'graded', v_class.mixed_graded,
                                 'items_per_session', v_items,
                                 'review', v_review and not v_reviewed);
  if v_review and not v_reviewed then
    v_common := v_common || jsonb_build_object('capacity', v_items);
  end if;

  if v_open is not null then
    return v_common || jsonb_build_object('state', 'resume', 'session', mixed_session_payload(v_open));
  end if;
  if v_reviewed then
    return v_common || jsonb_build_object('state', 'done_today');
  end if;

  if not exists (
       select 1 from mixed_taught(v_class.id, v_uid, v_zone) t
        where t.taught_day < v_today
          and exists (select 1 from practice_item p
                       where p.owner_id = t.owner_id and p.skill_id = t.skill_id
                         and p.role = 'skill' and p.status = 'ratified' and p.retired_at is null)) then
    return v_common || jsonb_build_object('state', 'nothing_taught');
  end if;

  if v_review then
    select coalesce(jsonb_agg(to_jsonb(p) order by p.seq), '[]'::jsonb) into v_plan
      from review_plan(v_class.id, v_uid, v_id, v_today, v_basis.settings, v_items,
                       v_zone, v_rev.focus_chains) p;
  else
    select coalesce(jsonb_agg(to_jsonb(p) order by p.seq), '[]'::jsonb) into v_plan
      from mixed_plan(v_class.id, v_uid, v_id, v_today, v_count + 1,
                      v_basis.settings, v_items, v_zone) p;
  end if;
  v_n := jsonb_array_length(v_plan);
  if v_review then
    v_common := v_common || jsonb_build_object(
      'thin', v_n < ceil(v_items * (v_basis.settings->>'review_min_fill')::numeric));
  end if;

  if v_n = 0 then
    return v_common || jsonb_build_object(
      'state', case when v_count > 0 then 'done_today' else 'nothing_due' end);
  end if;
  if not coalesce(p_start, false) then
    return v_common || jsonb_build_object('state', 'ready', 'planned', v_n);
  end if;

  begin
    insert into mixed_sessions (id, class_id, student_id, practice_day, ordinal, revision,
                                graded, planned, keep_until, review)
    values (v_id, v_class.id, v_uid, v_today, v_count + 1, v_basis.revision,
            v_class.mixed_graded, v_n,
            least(v_class.school_year_ends_on + 30, current_date + 400), v_review);
  exception when unique_violation then
    select id into v_open from mixed_sessions
     where class_id = v_class.id and student_id = v_uid and practice_day = v_today
       and finished_at is null
     order by ordinal desc limit 1;
    return v_common || jsonb_build_object('state', 'resume', 'session', mixed_session_payload(v_open));
  end;

  -- ER-4: snapshot every planned item now. A review salts the row with the
  -- seq, so a skill's second item on a one-template bank gets another row.
  insert into mixed_session_items (session_id, seq, student_id, kind, bank_key, owner_id,
                                   item_id, fingerprint, row_index, row_values, early,
                                   position)
  select v_id, t.seq, v_uid, t.kind, t.bank_key, p.owner_id, p.item_id, p.fingerprint,
         r.idx,
         coalesce((select jsonb_object_agg(c.name, (p.value_table->'rows'->r.idx)->((c.i - 1)::int))
                     from jsonb_array_elements_text(p.value_table->'columns') with ordinality c(name, i)),
                  '{}'::jsonb),
         t.early, t.seq
  from jsonb_to_recordset(v_plan) as t(seq integer, kind text, bank_key text,
                                       owner_id uuid, item_id text, early boolean)
  join practice_item p on p.owner_id = t.owner_id and p.item_id = t.item_id
  cross join lateral (select mixed_row_index(v_id,
                                             case when v_review then p.item_id || ':' || t.seq
                                                  else p.item_id end,
                                             jsonb_array_length(p.value_table->'rows')) as idx) r;

  return v_common || jsonb_build_object('state', 'started', 'session', mixed_session_payload(v_id));
end;
$function$
;

-- mixed_item_for_check
CREATE OR REPLACE FUNCTION public.mixed_item_for_check(p_session_id uuid, p_seq integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_s  mixed_sessions%rowtype;
  v_i  mixed_session_items%rowtype;
  v_a  mixed_attempts%rowtype;
begin
  select * into v_s from mixed_sessions where id = p_session_id;
  select * into v_i from mixed_session_items where session_id = p_session_id and seq = p_seq;
  if auth.uid() is null or v_s.id is null or v_i.session_id is null
     or v_s.student_id <> auth.uid()
     or not exists (select 1 from classes c where c.id = v_s.class_id and c.deleted_at is null
                                        and c.archived_at is null)
     or not exists (select 1 from class_members m
                     where m.class_id = v_s.class_id and m.student_id = auth.uid()
                       and m.removed_at is null) then
    raise exception 'Not available' using errcode = '42501';
  end if;

  select * into v_a from mixed_attempts where session_id = p_session_id and seq = p_seq;
  if v_a.session_id is not null then
    return jsonb_build_object('replay', true, 'student_id', v_s.student_id,
                              'correct', v_a.correct, 'skipped', v_a.skipped,
                              'verdicts', v_a.verdicts);
  end if;
  if v_s.finished_at is not null or now() > v_s.started_at + interval '1 day' then
    raise exception 'Not available' using errcode = '42501';
  end if;
  -- 0069: only what the handler reads. The snapshot it grades is read by the
  -- service role, keyed by the session and seq it already holds.
  return jsonb_build_object('replay', false, 'student_id', v_s.student_id);
end;
$function$
;

-- list_class_activities
CREATE OR REPLACE FUNCTION public.list_class_activities()
 RETURNS TABLE(class_id uuid, activity_id uuid, title text, added_at timestamp with time zone, due_on date, class_today date)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select ca.class_id, ca.activity_id, a.title, ca.added_at, ca.due_on,
         -- "today" in the class's zone (DD-6), so "Due today" / "Was due" are
         -- the class's day, not the device's, with no extra round trip.
         (now() at time zone fact_class_zone(ca.class_id))::date as class_today
  from class_activities ca
  join classes c on c.id = ca.class_id
  join class_members m on m.class_id = ca.class_id
  join activities a on a.id = ca.activity_id
  where m.student_id = auth.uid()
    and m.removed_at is null
    and c.deleted_at is null
    and c.archived_at is null
    and a.status = 'published'
    and a.current_version_id is not null
    and a.deleted_at is null
  order by ca.added_at desc, ca.activity_id desc;
$function$
;

-- my_activity_progress
CREATE OR REPLACE FUNCTION public.my_activity_progress()
 RETURNS TABLE(activity_id uuid, current_version_id uuid, sections_total integer, sections_checked integer, earlier_checked boolean, earlier_done boolean, feedback_released boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with acts as (
    select distinct ca.activity_id, a.current_version_id
    from class_activities ca
    join classes c       on c.id = ca.class_id
    join class_members m on m.class_id = ca.class_id
    join activities a    on a.id = ca.activity_id
    where m.student_id = auth.uid()
      and m.removed_at is null
      and c.deleted_at is null
      and c.archived_at is null
      and a.status = 'published'
      and a.current_version_id is not null
      and a.deleted_at is null
  ),
  per_version as (
    select sc.activity_id,
           sc.activity_version_id,
           count(distinct sc.section_id)::integer as checked,
           (array_agg(sc.section_total order by sc.created_at desc)
              filter (where sc.section_total is not null))[1] as total
    from section_checks sc
    join acts on acts.activity_id = sc.activity_id
    where sc.student_id = auth.uid()
    group by sc.activity_id, sc.activity_version_id
  )
  select acts.activity_id,
         acts.current_version_id,
         cur.total,
         coalesce(cur.checked, 0),
         exists (
           select 1 from per_version pv
           where pv.activity_id = acts.activity_id
             and pv.activity_version_id <> acts.current_version_id
         ),
         exists (
           select 1 from per_version pv
           where pv.activity_id = acts.activity_id
             and pv.activity_version_id <> acts.current_version_id
             and pv.total is not null
             and pv.checked >= pv.total
         ),
         exists (
           select 1
           from check_grades cg
           join section_checks sc on sc.id = cg.check_id
           where sc.student_id = auth.uid()
             and sc.activity_id = acts.activity_id
             and cg.released_at is not null
         )
  from acts
  left join per_version cur
    on cur.activity_id = acts.activity_id
   and cur.activity_version_id = acts.current_version_id;
$function$
;

-- my_unit_tracker
CREATE OR REPLACE FUNCTION public.my_unit_tracker(p_class_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid      uuid := auth.uid();
  v_zone     text;
  v_settings jsonb;
  v_win      integer;
  v_min      integer;
  v_units    jsonb := '[]'::jsonb;
  v_unit     record;
  v_row      record;
  v_rows     jsonb;
  v_next     jsonb;
  v_status   text;
  v_passable integer;
  v_unpassed integer;
  v_a        activities%rowtype;
  v_content  jsonb;
  v_dol      jsonb;
  v_tries    integer;
  v_allow    integer;
  v_first    timestamptz;
  v_dzone    text;
begin
  if v_uid is null or p_class_id is null or not exists (
       select 1 from class_members m join classes c on c.id = m.class_id
        where m.class_id = p_class_id and m.student_id = v_uid
          and m.removed_at is null and c.deleted_at is null
          and c.archived_at is null) then
    raise exception 'Not available' using errcode = '42501';
  end if;
  v_zone := fact_class_zone(p_class_id);
  select settings into v_settings from mixed_basis(p_class_id);
  v_win := coalesce((v_settings->>'mixed_struggling_window')::integer, 5);
  v_min := coalesce((v_settings->>'mixed_struggling_min_right')::integer, 3);

  for v_unit in
    select r.unit, r.owner_id, min(r.ord) as ord
    from unit_tracker_rows(p_class_id) r group by r.unit, r.owner_id order by 3
  loop
    v_rows := '[]'::jsonb; v_next := null; v_passable := 0; v_unpassed := 0;
    for v_row in
      select r.*,
             exists (select 1 from dol_pass dp where dp.student_id = v_uid and dp.skill_id = r.skill_id) as passed,
             exists (select 1 from mixed_recent(p_class_id, v_win) x
                     where x.student_id = v_uid and x.bank_key = r.skill_id
                       and x.tries - x.right_n > v_win - v_min) as stuck,
             exists (select 1 from mixed_taught(p_class_id, v_uid, v_zone) t
                     where t.skill_id = r.skill_id and t.owner_id = r.owner_id) as taught
      from unit_tracker_rows(p_class_id) r
      where r.unit = v_unit.unit and r.owner_id = v_unit.owner_id
      order by r.ord
    loop
      v_status := case when v_row.passed then 'passed'
                       when v_row.stuck  then 'keep_practising'
                       when v_row.taught then 'learning'
                       else 'not_started' end;
      v_rows := v_rows || jsonb_build_object(
        'skill_id', v_row.skill_id, 'label', v_row.label, 'wording', v_row.wording,
        'letters', to_jsonb(v_row.letters), 'status', v_status,
        'harder', v_row.passed and v_row.has_harder);

      if v_row.passable and (v_row.passed or v_row.taught) then
        v_passable := v_passable + 1;
        if not v_row.passed then v_unpassed := v_unpassed + 1; end if;
      end if;

      if v_next is null and v_row.passable and v_row.taught and not v_row.passed
         and v_row.dol_activity_id is not null then
        select * into v_a from activities where id = v_row.dol_activity_id;
        select content into v_content from activity_versions where id = v_a.current_version_id;
        select s into v_dol from jsonb_array_elements(coalesce(v_content->'sections', '[]'::jsonb)) s
         where jsonb_typeof(s->'dol') = 'object' limit 1;
        if v_dol is not null then
          select count(*), min(created_at) into v_tries, v_first from section_checks
           where student_id = v_uid and activity_version_id = v_a.current_version_id
             and section_id = v_dol->>'id';
          v_allow := case when coalesce((v_dol->'dol'->>'retake')::boolean, false) then 2 else 1 end;
          if v_tries = 0 then
            v_next := jsonb_build_object('kind', 'check', 'skill_id', v_row.skill_id,
                                         'activity_id', v_a.id, 'title', v_a.title);
          elsif v_tries < v_allow then
            v_dzone := dol_zone(v_a.id);
            if exists (select 1 from practice_item p
                        where p.owner_id = v_row.owner_id and p.role = 'skill'
                          and p.skill_id = v_row.skill_id and p.status = 'ratified'
                          and p.retired_at is null and mixed_tier_ok(p.tier, v_uid, p.skill_id))
               and not exists (select 1 from dol_practice_sessions ds
                                where ds.student_id = v_uid and ds.version_id = v_a.current_version_id
                                  and ds.finished_at is not null) then
              v_next := jsonb_build_object('kind', 'practice', 'skill_id', v_row.skill_id,
                                           'activity_id', v_a.id, 'version_id', v_a.current_version_id);
            elsif (v_first at time zone v_dzone)::date < (now() at time zone v_dzone)::date then
              v_next := jsonb_build_object('kind', 'retake', 'skill_id', v_row.skill_id,
                                           'activity_id', v_a.id);
            else
              v_next := jsonb_build_object('kind', 'wait', 'skill_id', v_row.skill_id);
            end if;
          end if;
        end if;
      end if;
    end loop;

    if v_next is null and v_passable > 0 and v_unpassed = 0 then
      v_next := jsonb_build_object('kind', 'all_passed');
    elsif v_next is null then
      select jsonb_build_object('kind', 'up_next', 'activity_id', a.id, 'title', a.title) into v_next
      from class_activities ca
      join activities a   on a.id = ca.activity_id and a.deleted_at is null
      join activities src on src.id = coalesce(a.copied_from_activity_id, a.id)
      where ca.class_id = p_class_id and src.unit = v_unit.unit and src.owner_id = v_unit.owner_id
        and not exists (select 1 from section_checks sc where sc.activity_id = a.id and sc.student_id = v_uid)
      order by coalesce(src.source_path, src.title)
      limit 1;
    end if;

    v_units := v_units || jsonb_build_object('unit', v_unit.unit, 'rows', v_rows, 'next', v_next);
  end loop;
  return jsonb_build_object('units', v_units);
end;
$function$
;

-- help_target_classes
CREATE OR REPLACE FUNCTION public.help_target_classes(p_activity_id uuid)
 RETURNS SETOF uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select c.id
    from class_members m
    join classes c on c.id = m.class_id
    join class_activities ca on ca.class_id = c.id and ca.activity_id = p_activity_id
   where m.student_id = auth.uid()
     and m.removed_at is null
     and c.deleted_at is null
     and c.archived_at is null
     and c.help_requests_on;
$function$
;

-- photo_block_gate
CREATE OR REPLACE FUNCTION public.photo_block_gate(p_uid uuid, p_activity_id uuid, p_version_id uuid, p_block_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_block jsonb;
begin
  if not photos_allowed_for(p_activity_id) then
    raise exception 'photos_off';
  end if;

  if not exists (select 1 from users u where u.id = p_uid and u.role = 'student') then
    raise exception 'not_a_student';
  end if;

  select jsonb_path_query_first(
           v.content,
           '$.sections[*].rows[*].columns[*].blocks[*] ? (@.type == "photo_response" && @.id == $id)',
           jsonb_build_object('id', p_block_id::text))
    into v_block
  from activities a
  join activity_versions v on v.activity_id = a.id
  where a.id = p_activity_id
    and v.id = p_version_id
    and a.status = 'published'
    and a.deleted_at is null;

  if v_block is null then
    raise exception 'not_available';
  end if;

  if not exists (
    select 1
    from class_members m
    join classes c on c.id = m.class_id and c.deleted_at is null
                   and c.archived_at is null
    join class_activities ca on ca.class_id = c.id and ca.activity_id = p_activity_id
    where m.student_id = p_uid
      and m.removed_at is null
  ) then
    raise exception 'not_in_class';
  end if;

  -- maxPhotos is 1..3 (MS-4); anything else in a document reads as 1.
  return case when (v_block->>'maxPhotos') in ('1', '2', '3')
              then (v_block->>'maxPhotos')::integer else 1 end;
end;
$function$
;

-- §F teacher side -------------------------------------------------------------
-- activity_progress
CREATE OR REPLACE FUNCTION public.activity_progress(p_activity_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_act activities%rowtype;
  v_out jsonb;
  v_photos_on boolean;
begin
  v_photos_on := photos_allowed_for(p_activity_id);
  if auth.uid() is null or p_activity_id is null or not can_read_activity(p_activity_id) then
    raise exception 'not_your_activity' using errcode = '42501';
  end if;
  select * into v_act from activities where id = p_activity_id;

  with my_classes as (
    select c.id as class_id, c.name
    from classes c
    join class_activities ca on ca.class_id = c.id and ca.activity_id = p_activity_id
    where c.teacher_id = auth.uid()
      and c.deleted_at is null
      and c.archived_at is null
      and v_act.status = 'published'
      and v_act.current_version_id is not null
      and v_act.deleted_at is null
  ),
  roster as (
    select m.class_id, m.student_id,
           coalesce(nullif(btrim(u.display_name), ''), u.email, 'Unknown') as name
    from class_members m
    join my_classes mc on mc.class_id = m.class_id
    join users u on u.id = m.student_id
    where m.removed_at is null
  ),
  students as (
    select distinct student_id from roster
  ),
  checks as (
    -- 0064: only the columns read below.
    select sc.id as check_id, sc.student_id, sc.activity_id, sc.activity_version_id, sc.section_id,
           sc.attempt_number, sc.created_at, sc.section_total, sc.verdicts
    from section_checks sc
    join students s on s.student_id = sc.student_id
    where sc.activity_id = p_activity_id
  ),
  per_version as (
    select c.student_id, c.activity_version_id,
           count(distinct c.section_id)::integer as checked,
           (array_agg(c.section_total order by c.created_at desc)
              filter (where c.section_total is not null))[1] as total,
           max(c.created_at) as last_at
    from checks c
    group by c.student_id, c.activity_version_id
  ),
  latest as (
    select distinct on (c.student_id, c.activity_version_id, c.section_id)
           c.*,
           count(*) over (partition by c.student_id, c.activity_version_id, c.section_id) as attempts
    from checks c
    order by c.student_id, c.activity_version_id, c.section_id,
             c.attempt_number desc, c.created_at desc
  ),
  section_scores as (
    select l.student_id, l.activity_version_id, l.section_id, l.attempts,
           l.created_at,
           count(v.key) filter (where v.value->>'verdict' = 'correct')::integer as correct,
           count(v.key) filter (where v.value->>'verdict' in ('correct', 'incorrect'))::integer as marked
    from latest l
    left join lateral jsonb_each(
      case when jsonb_typeof(l.verdicts) = 'object' then l.verdicts else '{}'::jsonb end) v on true
    group by l.student_id, l.activity_version_id, l.section_id, l.attempts, l.created_at
  ),
  version_blocks as (
    -- 0108 (D2): each version's hand-graded blocks, walked ONCE per version,
    -- not once per latest check (class_progress's same change).
    select v.version_id, s->>'id' as section_id, (b->>'id')::uuid as block_id,
           b->>'type' as block_type,
           (jsonb_typeof(s->'dol') = 'object') as in_dol
    from (select distinct l.activity_version_id as version_id from latest l) v
    join activity_versions av on av.id = v.version_id
    cross join lateral jsonb_array_elements(coalesce(av.content->'sections', '[]'::jsonb)) s
    cross join lateral jsonb_array_elements(coalesce(s->'rows', '[]'::jsonb)) r
    cross join lateral jsonb_array_elements(coalesce(r->'columns', '[]'::jsonb)) col
    cross join lateral jsonb_array_elements(coalesce(col->'blocks', '[]'::jsonb)) b
    where is_manually_graded_type(b->>'type')
      and not (jsonb_typeof(s->'dol') = 'object' and dol_optional_block(s, b->>'id'))
  ),
  hand as (
    select l.student_id, count(*)::integer as n
    from latest l
    join version_blocks vb
      on vb.version_id = l.activity_version_id and vb.section_id = l.section_id
    where hand_grade_owed(vb.block_type, l.check_id, vb.block_id, v_photos_on, vb.in_dol)
      and not exists (
        select 1
        from check_grades cg
        join section_checks g on g.id = cg.check_id
        where g.student_id = l.student_id
          and g.activity_version_id = l.activity_version_id
          and g.section_id = l.section_id
          and cg.block_id = vb.block_id
      )
    group by l.student_id
  ),
  per_student as (
    -- 0064: grouped once instead of three correlated subqueries per student.
    select pv.student_id,
           bool_or(pv.activity_version_id <> v_act.current_version_id) as earlier_checked,
           bool_or(pv.activity_version_id <> v_act.current_version_id
                   and pv.total is not null
                   and pv.checked >= pv.total) as earlier_done,
           max(pv.last_at) as last_checked_at
    from per_version pv
    group by pv.student_id
  ),
  shown as (
    select distinct on (pv.student_id) pv.*
    from per_version pv
    order by pv.student_id,
             (pv.activity_version_id = v_act.current_version_id) desc, pv.last_at desc
  ),
  summary as (
    select s.student_id,
           cur.total                              as sections_total,
           coalesce(cur.checked, 0)               as sections_checked,
           coalesce(ps.earlier_checked, false)    as earlier_checked,
           coalesce(ps.earlier_done, false)       as earlier_done,
           shown.activity_version_id              as shown_version_id,
           shown.total                            as shown_total,
           shown.checked                          as shown_checked,
           coalesce(h.n, 0)                       as to_grade,
           ps.last_checked_at
    from students s
    left join per_version cur
      on cur.student_id = s.student_id
     and cur.activity_version_id = v_act.current_version_id
    left join shown       on shown.student_id = s.student_id
    left join per_student ps on ps.student_id = s.student_id
    left join hand h      on h.student_id = s.student_id
  )
  select jsonb_build_object(
    'activity', jsonb_build_object('id', v_act.id, 'title', v_act.title,
                                   'current_version_id', v_act.current_version_id),
    'classes', (select coalesce(jsonb_agg(jsonb_build_object(
                         'class_id', mc.class_id, 'name', mc.name,
                         'students', (select coalesce(jsonb_agg(
                                         jsonb_build_object('student_id', r.student_id, 'name', r.name)
                                           || (to_jsonb(sm) - 'student_id')
                                         order by lower(r.name), r.student_id), '[]'::jsonb)
                                        from roster r
                                        join summary sm on sm.student_id = r.student_id
                                       where r.class_id = mc.class_id))
                       order by lower(mc.name), mc.class_id), '[]'::jsonb)
                  from my_classes mc),
    'sections', (select coalesce(jsonb_agg(jsonb_build_object(
                          'student_id', ss.student_id,
                          'version_id', ss.activity_version_id,
                          'section_id', ss.section_id,
                          'attempts', ss.attempts,
                          'correct', ss.correct,
                          'marked', ss.marked,
                          'checked_at', ss.created_at)), '[]'::jsonb)
                   from section_scores ss),
    'last_check_at', (select max(pv.last_at) from per_version pv))
  into v_out;

  return v_out;
end;
$function$
;

-- activity_first_tries
CREATE OR REPLACE FUNCTION public.activity_first_tries(p_activity_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_act activities%rowtype;
  v_out jsonb;
begin
  if auth.uid() is null or p_activity_id is null or not can_read_activity(p_activity_id) then
    raise exception 'not_your_activity' using errcode = '42501';
  end if;
  select * into v_act from activities where id = p_activity_id;

  with my_classes as (
    select c.id as class_id
    from classes c
    join class_activities ca on ca.class_id = c.id and ca.activity_id = p_activity_id
    where c.teacher_id = auth.uid()
      and c.deleted_at is null
      and c.archived_at is null
      and v_act.status = 'published'
      and v_act.current_version_id is not null
      and v_act.deleted_at is null
  ),
  students as (
    select distinct m.student_id,
           coalesce(nullif(btrim(u.display_name), ''), u.email, 'Unknown') as name
    from class_members m
    join my_classes mc on mc.class_id = m.class_id
    join users u on u.id = m.student_id
    where m.removed_at is null
  ),
  checks as (
    select sc.*
    from section_checks sc
    join students s on s.student_id = sc.student_id
    where sc.activity_id = p_activity_id
  ),
  cur as (
    select * from checks where activity_version_id = v_act.current_version_id
  ),
  firsts as (
    select * from cur where attempt_number = 1
  ),
  latest as (
    select distinct on (c.student_id, c.section_id) c.*
    from cur c
    order by c.student_id, c.section_id, c.attempt_number desc, c.created_at desc
  ),
  now_right as (
    select l.student_id, l.section_id, i.key as item_id
    from latest l
    cross join lateral jsonb_each(
      case when jsonb_typeof(l.verdicts) = 'object' then l.verdicts else '{}'::jsonb end) i
    where i.value->>'verdict' = 'correct'
  ),
  fi as (
    select f.student_id, s.name, f.section_id, f.created_at,
           i.key as item_id, i.value as verdict, fam.family,
           f.responses->fam.family->i.key as answer,
           (nr.item_id is not null) as right_now
    from firsts f
    join students s on s.student_id = f.student_id
    cross join lateral jsonb_each(
      case when jsonb_typeof(f.verdicts) = 'object' then f.verdicts else '{}'::jsonb end) i
    left join lateral (
      select x.fam as family
      from unnest(array['blanks', 'choices', 'matches', 'correspondences',
                        'orderings', 'freeText', 'graphs']) with ordinality as x(fam, ord)
      where jsonb_typeof(f.responses->x.fam) = 'object' and (f.responses->x.fam) ? i.key
      order by x.ord
      limit 1
    ) fam on true
    left join now_right nr
      on nr.student_id = f.student_id and nr.section_id = f.section_id and nr.item_id = i.key
    where i.value->>'verdict' in ('correct', 'incorrect')
  ),
  members as (
    -- One row per (item, group, student).
    select fi.section_id, fi.item_id, fi.family, c.choice as answer_key,
           to_jsonb(c.choice) as answer, fi.student_id, fi.name, fi.right_now,
           fi.verdict, fi.created_at
    from fi
    cross join lateral jsonb_array_elements_text(
      case when fi.family = 'choices' and jsonb_typeof(fi.answer) = 'array'
           then fi.answer else '[]'::jsonb end) c(choice)
    union all
    select fi.section_id, fi.item_id, fi.family,
           case
             when fi.answer is null then '∅'
             when fi.family = 'blanks' and jsonb_typeof(fi.answer) = 'string' then
               case when btrim(fi.answer #>> '{}') ~ '^[+-]?([0-9]+([.][0-9]*)?|[.][0-9]+)$'
                    then 'n:' || trim_scale(btrim(fi.answer #>> '{}')::numeric)::text
                    else 's:' || lower(btrim(fi.answer #>> '{}')) end
             when fi.family = 'freeText' and jsonb_typeof(fi.answer) = 'string' then
               's:' || lower(btrim(fi.answer #>> '{}'))
             else 'j:' || fi.answer::text
           end,
           fi.answer, fi.student_id, fi.name, fi.right_now, fi.verdict, fi.created_at
    from fi
    where fi.family is distinct from 'choices'
      and fi.verdict->>'verdict' = 'incorrect'
  ),
  groups as (
    select m.section_id, m.item_id, m.answer_key,
           (array_agg(m.family order by m.created_at) filter (where m.family is not null))[1] as family,
           (array_agg(m.answer order by m.created_at))[1] as answer,
           count(distinct m.student_id)::integer as n,
           count(distinct m.student_id) filter (where m.right_now)::integer as right_now,
           coalesce(jsonb_agg(distinct mid.mid) filter (where mid.mid is not null), '[]'::jsonb) as misconception_ids,
           jsonb_agg(distinct jsonb_build_object('student_id', m.student_id, 'name', m.name,
                                                 'right_now', m.right_now)) as students
    from members m
    left join lateral jsonb_array_elements_text(
      case when m.family is distinct from 'choices'
            and jsonb_typeof(m.verdict->'misconceptionIds') = 'array'
           then m.verdict->'misconceptionIds' else '[]'::jsonb end) mid(mid) on true
    group by m.section_id, m.item_id, m.answer_key
  ),
  ranked as (
    select g.*,
           row_number() over (partition by g.section_id, g.item_id
                              order by g.n desc, g.answer_key) as rk
    from groups g
  ),
  per_item as (
    select fi.section_id, fi.item_id,
           (array_agg(fi.family order by fi.created_at) filter (where fi.family is not null))[1] as family,
           count(distinct fi.student_id)::integer as first,
           count(distinct fi.student_id) filter (where fi.verdict->>'verdict' = 'correct')::integer as right_first,
           count(distinct fi.student_id) filter (where fi.verdict->>'verdict' = 'incorrect')::integer as wrong_first,
           count(distinct fi.student_id) filter (where fi.verdict->>'verdict' = 'incorrect'
                                                   and fi.right_now)::integer as wrong_right_now,
           count(distinct fi.student_id) filter (where fi.family = 'choices'
                                                   and jsonb_typeof(fi.answer) = 'array'
                                                   and jsonb_array_length(fi.answer) > 0)::integer as picked
    from fi
    group by fi.section_id, fi.item_id
  )
  select jsonb_build_object(
    'activity', jsonb_build_object('id', v_act.id, 'title', v_act.title,
                                   'current_version_id', v_act.current_version_id),
    'older_only', (select count(distinct c.student_id)::integer from checks c
                    where not exists (select 1 from cur where cur.student_id = c.student_id)),
    -- Students with later attempts at a section of the current version but no
    -- attempt 1 kept (only possible once rows are removed — FT-9): counted, so
    -- the panel says so instead of under-reporting silently.
    'no_first', (select count(distinct c.student_id)::integer from cur c
                  where not exists (select 1 from firsts f
                                     where f.student_id = c.student_id and f.section_id = c.section_id)),
    'sections', (select coalesce(jsonb_agg(jsonb_build_object('section_id', x.section_id,
                                                             'students', x.n)), '[]'::jsonb)
                   from (select f.section_id, count(distinct f.student_id)::integer as n
                           from firsts f group by f.section_id) x),
    'items', (select coalesce(jsonb_agg(jsonb_build_object(
                       'section_id', pi.section_id,
                       'item_id', pi.item_id,
                       'family', pi.family,
                       'first', pi.first,
                       'right_first', pi.right_first,
                       'wrong_first', pi.wrong_first,
                       'wrong_right_now', pi.wrong_right_now,
                       'picked', pi.picked,
                       'groups', (select coalesce(jsonb_agg(jsonb_build_object(
                                           'answer', r.answer,
                                           'family', r.family,
                                           'count', r.n,
                                           'right_now', r.right_now,
                                           'misconception_ids', r.misconception_ids,
                                           'students', r.students)
                                         order by r.rk), '[]'::jsonb)
                                    from ranked r
                                   where r.section_id = pi.section_id
                                     and r.item_id = pi.item_id
                                     and (pi.family = 'choices' or r.rk <= 5)))
                     order by pi.section_id, pi.item_id), '[]'::jsonb)
                from per_item pi))
  into v_out;

  return v_out;
end;
$function$
;

-- class_misconceptions
CREATE OR REPLACE FUNCTION public.class_misconceptions(p_class_id uuid, p_activity_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_out jsonb;
begin
  if auth.uid() is null
     or (p_class_id is null and p_activity_id is null)
     or (p_class_id is not null and not is_class_teacher(p_class_id)) then
    raise exception 'not_class_teacher' using errcode = '42501';
  end if;

  with scope_classes as (
    select c.id as class_id
    from classes c
    where c.teacher_id = auth.uid()
      and c.deleted_at is null
      and (p_class_id is null or c.id = p_class_id)
      -- 0116 (A-6b): the all-classes view leaves archived classes out; an
      -- archived class asked for by id is still the teacher's to read.
      and (p_class_id is not null or c.archived_at is null)
  ),
  acts as (
    select distinct ca.activity_id, a.title
    from class_activities ca
    join scope_classes sc on sc.class_id = ca.class_id
    join activities a on a.id = ca.activity_id
    where a.status = 'published'
      and a.current_version_id is not null
      and a.deleted_at is null
      and (p_activity_id is null or ca.activity_id = p_activity_id)
  ),
  roster as (
    -- A student counts only for activities assigned to a class they are live
    -- in (with p_class_id NULL, a student in class X never brings in work on
    -- an activity only class Y has).
    select distinct m.student_id, ca.activity_id
    from class_members m
    join scope_classes sc     on sc.class_id = m.class_id
    join class_activities ca  on ca.class_id = m.class_id
    join acts                 on acts.activity_id = ca.activity_id
    where m.removed_at is null
  ),
  names as (
    select distinct r.student_id,
           coalesce(nullif(btrim(u.display_name), ''), u.email, 'Unknown') as name
    from roster r join users u on u.id = r.student_id
  ),
  checks as (
    -- 0064: answers (`responses`) are no longer carried through the two window
    -- sorts and the materialised items CTE; `wrong` reads them back by id.
    select sc.id, sc.student_id, sc.activity_id, sc.activity_version_id, sc.section_id,
           sc.attempt_number, sc.created_at, sc.verdicts,
           (row_number() over (partition by sc.student_id, sc.activity_version_id, sc.section_id
                               order by sc.attempt_number desc, sc.created_at desc) = 1) as is_latest,
           -- The version the student most recently checked on this activity.
           -- "Still" is judged there only: after a republish, the old
           -- version's latest attempt is history, and counting it would keep
           -- a fixed misconception "still" forever (Fable review, 2026-10-17).
           (sc.activity_version_id = first_value(sc.activity_version_id) over (
              partition by sc.student_id, sc.activity_id
              order by sc.created_at desc, sc.attempt_number desc)) as on_recent_version
    from section_checks sc
    join roster r on r.student_id = sc.student_id and r.activity_id = sc.activity_id
  ),
  items as (
    select c.student_id, c.activity_id, c.activity_version_id, c.section_id,
           c.is_latest, c.on_recent_version, c.created_at, c.id as check_id,
           i.key as item_id, i.value as verdict
    from checks c
    cross join lateral jsonb_each(
      case when jsonb_typeof(c.verdicts) = 'object' then c.verdicts else '{}'::jsonb end) i
  ),
  tags as (
    select it.student_id, it.activity_id, (it.is_latest and it.on_recent_version) as is_current_latest, m.mid
    from items it
    cross join lateral jsonb_array_elements_text(
      case when jsonb_typeof(it.verdict->'misconceptionIds') = 'array'
           then it.verdict->'misconceptionIds' else '[]'::jsonb end) m(mid)
  ),
  per_student as (
    select t.mid, t.student_id, t.activity_id, bool_or(t.is_current_latest) as still
    from tags t
    group by t.mid, t.student_id, t.activity_id
  ),
  mis as (
    select ps.mid,
           count(distinct ps.student_id)::integer as ever,
           count(distinct ps.student_id) filter (where ps.still)::integer as still,
           jsonb_agg(distinct jsonb_build_object('activity_id', ps.activity_id,
                                                 'title', acts.title)) as activities,
           jsonb_agg(jsonb_build_object('student_id', ps.student_id, 'name', n.name,
                                        'activity_id', ps.activity_id, 'still', ps.still)
                     order by lower(n.name), ps.student_id, ps.activity_id) as students
    from per_student ps
    join acts  on acts.activity_id = ps.activity_id
    join names n on n.student_id = ps.student_id
    group by ps.mid
  ),
  wrong as (
    -- The latest attempt's incorrect items, with the stored answer found in
    -- whichever response map holds that item id.
    select it.student_id, it.activity_version_id, it.section_id, it.item_id,
           it.created_at, it.verdict, f.family, rs.responses->f.family->it.item_id as answer
    from items it
    join section_checks rs on rs.id = it.check_id
    left join lateral (
      select fam as family
      from unnest(array['blanks', 'choices', 'matches', 'correspondences',
                        'orderings', 'freeText', 'graphs']) with ordinality as x(fam, ord)
      where jsonb_typeof(rs.responses->fam) = 'object' and (rs.responses->fam) ? it.item_id
      order by ord
      limit 1
    ) f on true
    where p_activity_id is not null
      and it.is_latest
      and it.verdict->>'verdict' = 'incorrect'
  ),
  keyed as (
    select w.*,
           case
             when w.answer is null then '∅'
             when w.family = 'blanks' and jsonb_typeof(w.answer) = 'string' then
               case when btrim(w.answer #>> '{}') ~ '^[+-]?([0-9]+([.][0-9]*)?|[.][0-9]+)$'
                    then 'n:' || trim_scale(btrim(w.answer #>> '{}')::numeric)::text
                    else 's:' || lower(btrim(w.answer #>> '{}')) end
             when w.family = 'freeText' and jsonb_typeof(w.answer) = 'string' then
               's:' || lower(btrim(w.answer #>> '{}'))
             when w.family = 'choices' and jsonb_typeof(w.answer) = 'array' then
               'c:' || coalesce((select string_agg(e, ',' order by e)
                                   from jsonb_array_elements_text(w.answer) e), '')
             else 'j:' || w.answer::text
           end as answer_key
    from wrong w
  ),
  grouped as (
    select k.activity_version_id, k.section_id, k.item_id, k.answer_key,
           count(distinct k.student_id)::integer as n,
           (array_agg(k.family order by k.created_at))[1] as family,
           (array_agg(k.answer order by k.created_at))[1] as answer,
           coalesce((select jsonb_agg(distinct m)
                       from keyed k2
                       cross join lateral jsonb_array_elements_text(
                         case when jsonb_typeof(k2.verdict->'misconceptionIds') = 'array'
                              then k2.verdict->'misconceptionIds' else '[]'::jsonb end) m
                      where k2.activity_version_id = k.activity_version_id
                        and k2.section_id = k.section_id
                        and k2.item_id = k.item_id
                        and k2.answer_key = k.answer_key), '[]'::jsonb) as misconception_ids
    from keyed k
    group by k.activity_version_id, k.section_id, k.item_id, k.answer_key
  ),
  ranked as (
    select g.*,
           row_number() over (partition by g.activity_version_id, g.section_id, g.item_id
                              order by g.n desc, g.answer_key) as rk
    from grouped g
  ),
  per_item as (
    select k.activity_version_id, k.section_id, k.item_id,
           count(distinct k.student_id)::integer as wrong
    from keyed k
    group by k.activity_version_id, k.section_id, k.item_id
    having count(distinct k.student_id) >= 2
  )
  select jsonb_build_object(
    'misconceptions', (select coalesce(jsonb_agg(jsonb_build_object(
                                'id', m.mid,
                                'description', reg.description,
                                'ever', m.ever,
                                'still', m.still,
                                'activities', m.activities,
                                'students', m.students)
                              order by m.ever desc, m.still desc, m.mid), '[]'::jsonb)
                         from mis m
                         left join misconception_registry reg on reg.id = m.mid),
    'wrong_answers', (select coalesce(jsonb_agg(jsonb_build_object(
                               'version_id', pi.activity_version_id,
                               'section_id', pi.section_id,
                               'item_id', pi.item_id,
                               'wrong', pi.wrong,
                               'answers', (select jsonb_agg(jsonb_build_object(
                                                    'family', r.family,
                                                    'answer', r.answer,
                                                    'count', r.n,
                                                    'misconception_ids', r.misconception_ids)
                                                  order by r.rk)
                                             from ranked r
                                            where r.activity_version_id = pi.activity_version_id
                                              and r.section_id = pi.section_id
                                              and r.item_id = pi.item_id
                                              and r.rk <= 5))
                             order by pi.wrong desc, pi.section_id, pi.item_id), '[]'::jsonb)
                        from per_item pi))
  into v_out;

  return v_out;
end;
$function$
;

-- create_class
CREATE OR REPLACE FUNCTION public.create_class(p_name text, p_expected_domain text, p_assertion_text_version text, p_includes_under_13 boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_name    text := trim(p_name);
  v_domain  text := nullif(trim(coalesce(p_expected_domain, '')), '');
  v_class   classes%rowtype;
  v_attempt int;
  v_exempt  boolean;
  v_count   int;
begin
  if not current_user_is_teacher() then
    raise exception 'Only teacher accounts can create classes';
  end if;
  if v_name is null or length(v_name) = 0 then
    raise exception 'Class name is required';
  end if;
  if v_domain is not null and (v_domain <> lower(v_domain) or v_domain not like '%.%') then
    raise exception 'Expected domain must be a lowercase domain like school.org';
  end if;
  if p_assertion_text_version is null or length(trim(p_assertion_text_version)) = 0 then
    raise exception 'Assertion version is required';
  end if;
  if p_includes_under_13 is null then
    raise exception 'An age statement is required';
  end if;

  -- 0033 §G: the attested-teacher class cap.
  select coalesce(teacher_caps_exempt, false) into v_exempt from users where id = auth.uid();
  if not v_exempt then
    select count(*) into v_count from classes
    where teacher_id = auth.uid() and deleted_at is null
      and archived_at is null;  -- 0116 (A-7): archived classes don't count
    if v_count >= 5 then
      raise log 'create_class refused (class_cap) user=% count=%', auth.uid(), v_count;
      raise exception 'This account is limited to 5 classes. Contact support to raise it.';
    end if;
  end if;

  for v_attempt in 1..3 loop
    begin
      insert into classes (teacher_id, name, expected_domain, age_assertion_by,
                           assertion_text_version, includes_under_13)
      values (auth.uid(), v_name, v_domain, auth.uid(),
              trim(p_assertion_text_version), p_includes_under_13)
      returning * into v_class;
      exit;
    exception when unique_violation then
      if v_attempt = 3 then raise; end if;
    end;
  end loop;

  insert into audit_log (actor_id, action, target_type, target_id, metadata)
  values (auth.uid(), 'class.create', 'class', v_class.id,
          jsonb_build_object('includes_under_13', v_class.includes_under_13,
                             'assertion_text_version', v_class.assertion_text_version));

  return jsonb_build_object(
    'id', v_class.id,
    'name', v_class.name,
    'join_code', v_class.join_code,
    'expected_domain', v_class.expected_domain,
    'created_at', v_class.created_at,
    'age_assertion_at', v_class.age_assertion_at,
    'assertion_text_version', v_class.assertion_text_version,
    'includes_under_13', v_class.includes_under_13
  );
end;
$function$
;

-- move_class_member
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
     and lower(split_part(v_student.email, '@', 2)) <> v_to.expected_domain then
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

-- regenerate_join_code
CREATE OR REPLACE FUNCTION public.regenerate_join_code(p_class_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_old  text;
  v_new  text;
  v_attempt int;
begin
  if not is_class_teacher(p_class_id) then
    raise exception 'Not your class';
  end if;
  -- 0116 (A-3): an archived class keeps the code its students know, so
  -- un-archiving brings it back.
  if exists (select 1 from classes where id = p_class_id and archived_at is not null) then
    raise exception 'class_archived';
  end if;

  select join_code into v_old from classes where id = p_class_id;

  for v_attempt in 1..3 loop
    begin
      v_new := generate_join_code();
      update classes set join_code = v_new where id = p_class_id;
      exit;
    exception when unique_violation then
      if v_attempt = 3 then raise; end if;
    end;
  end loop;

  insert into audit_log (actor_id, action, target_type, target_id, metadata)
  values (auth.uid(), 'class.update', 'class', p_class_id,
          jsonb_build_object('field', 'join_code', 'old', v_old, 'new', v_new));

  return jsonb_build_object('join_code', v_new);
end;
$function$
;

-- §G the dormancy clock -------------------------------------------------------
-- purge_soft_deleted
CREATE OR REPLACE FUNCTION public.purge_soft_deleted()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_checks_activity int;
  v_checks_student  int;
  v_accounts        int := 0;
  v_blocked         int := 0;
  v_uid             uuid;
  v_boundary        timestamptz := analytics_rolled_boundary();
  v_unrolled        int := 0;
  v_practice_attempts int := 0;
  v_practice_sessions int := 0;
  v_sprint_attempts   int := 0;
  v_sprint_sessions   int := 0;
  v_mixed_attempts    int := 0;
  v_mixed_sessions    int := 0;
  v_revisions         int := 0;
  v_n               int;
begin
  select count(*) into v_unrolled
    from section_checks sc
   where sc.created_at >= coalesce(v_boundary, '-infinity'::timestamptz)
     and (sc.activity_id in (select id from activities
                              where deleted_at < now() - interval '30 days')
       or sc.activity_version_id in (select av.id from activity_versions av
                                       join activities a on a.id = av.activity_id
                                      where a.deleted_at < now() - interval '30 days')
       or sc.student_id in (select id from users
                             where deleted_at < now() - interval '30 days'));

  -- 1. Section checks belonging to purge-eligible ACTIVITIES (before the
  --    versions: activity_version_id is ON DELETE RESTRICT, 0022).
  delete from section_checks
   where activity_id in (
           select id from activities
            where deleted_at < now() - interval '30 days'
         )
      or activity_version_id in (
           select av.id from activity_versions av
             join activities a on a.id = av.activity_id
            where a.deleted_at < now() - interval '30 days'
         );
  get diagnostics v_checks_activity = row_count;

  -- 2. (Retired by 0114: the submissions table is dropped; this step deleted
  --    its rows under deleted assignments.)

  -- 3. Assignments themselves
  delete from assignments where deleted_at < now() - interval '30 days';

  -- 4. Activity versions of deleted activities
  delete from activity_versions
    where activity_id in (
      select id from activities where deleted_at < now() - interval '30 days'
    );

  -- 5. Activities themselves (the rollups CASCADE from here — R1).
  delete from activities where deleted_at < now() - interval '30 days';

  -- 6. Section checks of explicitly-deleted accounts past their window.
  delete from section_checks sc
   where sc.student_id in (
     select u.id from users u
      where u.deleted_at < now() - interval '30 days'
   );
  get diagnostics v_checks_student = row_count;

  -- 6b. (0045, ER-16) Practice data of explicitly-deleted accounts.
  delete from fact_attempts fa
   where fa.student_id in (
     select u.id from users u
      where u.deleted_at < now() - interval '30 days'
   );
  get diagnostics v_practice_attempts = row_count;
  delete from practice_sessions ps
   where ps.student_id in (
     select u.id from users u
      where u.deleted_at < now() - interval '30 days'
   );
  get diagnostics v_practice_sessions = row_count;

  -- 6c. (0050) The same for the daily practice's rows.
  delete from sprint_attempts sa
   where sa.student_id in (
     select u.id from users u
      where u.deleted_at < now() - interval '30 days'
   );
  get diagnostics v_sprint_attempts = row_count;
  delete from sprint_sessions ss
   where ss.student_id in (
     select u.id from users u
      where u.deleted_at < now() - interval '30 days'
   );
  get diagnostics v_sprint_sessions = row_count;

  -- 6d. (0066) The same for mixed practice's rows. The item snapshots go with
  --     their sessions (they are answer keys, not the student's work).
  delete from mixed_attempts ma
   where ma.student_id in (
     select u.id from users u
      where u.deleted_at < now() - interval '30 days'
   );
  get diagnostics v_mixed_attempts = row_count;
  delete from mixed_session_items mi
   where mi.student_id in (
     select u.id from users u
      where u.deleted_at < now() - interval '30 days'
   );
  delete from mixed_sessions ms
   where ms.student_id in (
     select u.id from users u
      where u.deleted_at < now() - interval '30 days'
   );
  get diagnostics v_mixed_sessions = row_count;

  -- 7. Accounts (0023 precedence: eligible only once no work is retained and
  --    nothing else references the row).
  for v_uid in
    select u.id
      from users u
     where (u.deleted_at < now() - interval '30 days')
        or (
             u.role = 'student'
             and not exists (
               select 1
                 from class_members cm
                 join classes c on c.id = cm.class_id
                where cm.student_id = u.id
                  and cm.removed_at is null
                  and c.deleted_at is null
                  and c.archived_at is null  -- 0116 (A-9)
             )
             and coalesce(
                   (select max(greatest(cm.removed_at, c.deleted_at, c.archived_at))
                      from class_members cm
                      join classes c on c.id = cm.class_id
                     where cm.student_id = u.id),
                   u.created_at
                 ) < now() - interval '400 days'
           )
     order by u.created_at
  loop
    if exists (select 1 from section_checks   x where x.student_id = v_uid)
    or exists (select 1 from activities       x where x.owner_id   = v_uid)
    or exists (select 1 from activity_versions x where x.created_by = v_uid)
    or exists (select 1 from assignments      x where x.teacher_id = v_uid)
    or exists (select 1 from classes          x where x.teacher_id = v_uid
                                                   or x.age_assertion_by = v_uid)
    or exists (select 1 from allowlist        x where x.added_by   = v_uid)
    or exists (select 1 from student_domain   x where x.added_by   = v_uid)
    then
      v_blocked := v_blocked + 1;
      continue;
    end if;

    -- (0045/0050/0066) A DORMANT student reaches here with practice data still
    -- held; delete it explicitly so it is counted.
    delete from fact_attempts where student_id = v_uid;
    get diagnostics v_n = row_count;
    v_practice_attempts := v_practice_attempts + v_n;
    delete from practice_sessions where student_id = v_uid;
    get diagnostics v_n = row_count;
    v_practice_sessions := v_practice_sessions + v_n;
    delete from sprint_attempts where student_id = v_uid;
    get diagnostics v_n = row_count;
    v_sprint_attempts := v_sprint_attempts + v_n;
    delete from sprint_sessions where student_id = v_uid;
    get diagnostics v_n = row_count;
    v_sprint_sessions := v_sprint_sessions + v_n;
    delete from mixed_attempts where student_id = v_uid;
    get diagnostics v_n = row_count;
    v_mixed_attempts := v_mixed_attempts + v_n;
    delete from mixed_session_items where student_id = v_uid;
    delete from mixed_sessions where student_id = v_uid;
    get diagnostics v_n = row_count;
    v_mixed_sessions := v_mixed_sessions + v_n;

    -- Mark this actor's audit rows BEFORE the delete (0024).
    update audit_log
       set metadata = coalesce(metadata, '{}'::jsonb)
                      || jsonb_build_object('actor_purged', true)
     where actor_id = v_uid;

    delete from auth.users where id = v_uid;
    v_accounts := v_accounts + 1;
  end loop;

  -- 8. (0112, D4) Question revisions whose item is gone (its owner's account
  --    was purged above or earlier; practice_item cascades from users), once
  --    no served row needs them. The served rows have no link to users by
  --    ruling, so a student's snapshot outlives the owner. A live item's
  --    revisions are never removed. A serve racing this step makes the delete
  --    hit the RESTRICT key; that night's sweep is skipped, never the purge.
  begin
    delete from practice_item_revision r
     where not exists (select 1 from practice_item p
                        where p.owner_id = r.owner_id and p.item_id = r.item_id)
       and not exists (select 1 from mixed_session_items mi
                        where mi.owner_id = r.owner_id and mi.item_id = r.item_id
                          and mi.fingerprint = r.fingerprint)
       and not exists (select 1 from dol_practice_items di
                        where di.owner_id = r.owner_id and di.item_id = r.item_id
                          and di.fingerprint = r.fingerprint);
    get diagnostics v_revisions = row_count;
  exception when foreign_key_violation then
    v_revisions := 0;
  end;

  insert into analytics_job_runs (
    job_name, section_check_rows, purge_unrolled_destroyed, notes
  )
  values (
    'purge',
    (select count(*) from section_checks),
    v_unrolled,
    format('checks purged %s by activity, %s by student; accounts purged %s, blocked %s; practice purged %s attempts, %s sessions; sprint purged %s attempts, %s sessions; mixed purged %s attempts, %s sessions; practice revisions purged %s',
           v_checks_activity, v_checks_student, v_accounts, v_blocked,
           v_practice_attempts, v_practice_sessions,
           v_sprint_attempts, v_sprint_sessions,
           v_mixed_attempts, v_mixed_sessions, v_revisions)
  );

  raise notice
    'purge_soft_deleted: section_checks %+% (activity/student), accounts purged %, accounts blocked %, practice attempts %, practice sessions %, sprint attempts %, sprint sessions %, mixed attempts %, mixed sessions %',
    v_checks_activity, v_checks_student, v_accounts, v_blocked,
    v_practice_attempts, v_practice_sessions, v_sprint_attempts, v_sprint_sessions,
    v_mixed_attempts, v_mixed_sessions;
end;
$function$
;

-- =============================================================================
-- Verification: scripts/verify-0116.sql (registered in the verify-runner set).
-- =============================================================================
