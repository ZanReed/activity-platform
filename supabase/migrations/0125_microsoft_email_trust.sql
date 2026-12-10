-- 0125_microsoft_email_trust.sql — admission trusts a Microsoft email only
-- when Microsoft says the domain owner verified it (design D2, re-ruled
-- 2026-12-10; docs/design/microsoft-sign-in.md §4c).
--
-- WHY: every admission fast path keys on the email — an allowlist match makes
-- a teacher, a student_domain match makes a student. Google only issues
-- verified addresses. Microsoft Entra does not: an admin of ANY directory can
-- set a user's email to any string (the "nOAuth" class). The local probe
-- (2026-12-10) showed Supabase marks an Azure email verified when the
-- `xms_edov` claim is ABSENT, so `email_confirmed_at` alone proves nothing for
-- Microsoft. Supabase copies `xms_edov` into
-- raw_user_meta_data.custom_claims when the app registration sends it.
--
-- handle_new_auth_user v5. One new gate in front of the two fast paths: a
-- sign-in whose provider is 'azure' reaches them only when
-- custom_claims.xms_edov = true. Every other provider is unchanged from 0033
-- (Google issues only verified addresses; the email provider is off live).
-- A failed gate falls to PENDING, the contained role, exactly like an
-- unknown email: a join code or claim_teacher can still promote it.
--
-- NOT email_confirmed_at: this trigger runs AFTER INSERT, and GoTrue inserts
-- the user BEFORE it confirms the address (a later UPDATE), so the column is
-- NULL here for every real sign-in. Gating on it sent every new Google
-- teacher and student to pending (Fable review, 2026-12-11; reproduced on
-- the local stack). The azure claims are in raw_user_meta_data at INSERT.
-- Everything else is byte-identical to 0033 §D. Automatic account linking
-- happens inside GoTrue before this trigger and is NOT covered here (§4c).

create or replace function handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_domain   text := lower(split_part(new.email, '@', 2));
  v_provider text := new.raw_app_meta_data->>'provider';
  v_trusted  boolean;
begin
  v_trusted := v_provider is distinct from 'azure'
    or coalesce(new.raw_user_meta_data->'custom_claims'->>'xms_edov', '') = 'true';

  if v_trusted and exists (select 1 from public.allowlist where email = lower(new.email)) then
    -- Teacher path: role defaults to 'teacher'. Allowlist teachers are
    -- cap-exempt (0033 §B's backfill covers the existing ones; this covers new ones).
    insert into public.users (id, email, display_name, teacher_caps_exempt)
    values (
      new.id,
      new.email,
      nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
      true
    );
  elsif v_trusted and exists (select 1 from public.student_domain where domain = v_domain) then
    -- Student path: admitted by district domain.
    insert into public.users (id, email, display_name, role)
    values (
      new.id,
      new.email,
      nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
      'student'
    );
  else
    -- Pending path (0033): admitted, contained, and useless until an audited
    -- RPC promotes it. Since 0125 also the landing place of an email this
    -- function does not trust.
    insert into public.users (id, email, display_name, role)
    values (
      new.id,
      new.email,
      nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
      'pending'
    );
  end if;

  insert into public.audit_log (actor_id, action, target_type, target_id)
  values (new.id, 'user.create', 'user', new.id);

  return new;
end;
$$;
