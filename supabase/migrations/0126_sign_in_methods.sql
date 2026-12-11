-- =============================================================================
-- 0126_sign_in_methods.sql — one teacher account, several sign-ins (D3-A)
-- -----------------------------------------------------------------------------
-- docs/design/microsoft-sign-in.md §4b D3-A, ruled 2026-12-07. The app's
-- Sign-in methods page (/account) calls Supabase Auth's manual identity
-- linking. The calls themselves never touch our functions, so everything this
-- side owes hangs off auth's own tables:
--
--   A. TEACHERS ONLY. The dashboard's "manual linking" switch opens linking to
--      every signed-in account, students included. A student who attached a
--      personal login would keep the account after the school closed theirs.
--      So a second sign-in is refused unless the account is a teacher's, or
--      the new one carries an email an existing sign-in already carries. That
--      match is Supabase's automatic linking (one school address on Google and
--      on Microsoft), and refusing it would break that student's sign-in.
--      Matched against the existing SIGN-INS, never auth.users.email: that
--      column goes stale when a school renames an address (the provider's copy
--      moves, it does not), and a student can change it themselves, which
--      would open the guard (Fable review).
--   B. AUDIT. Each sign-in added or removed writes audit_log (the provider
--      only, never the address). It never blocks: a failed audit write inside
--      a sign-in would lock the person out, so it warns instead.
--   C. EMAIL. Removing the sign-in an account was made with moves
--      auth.users.email to a remaining one (observed on GoTrue v2.192).
--      public.users.email is unique, so a stale copy would make a later sign-up
--      with the old address fail. It follows, for teachers.
--
-- PERSONAL DATA: no new column. data-map.md draft-94.
-- ORDER (OV-7): apply BEFORE the manual-linking switch goes on and before the
-- page is pushed.
-- =============================================================================

alter type audit_action add value if not exists 'user.link_sign_in';
alter type audit_action add value if not exists 'user.unlink_sign_in';

-- -----------------------------------------------------------------------------
-- A. teachers only
-- -----------------------------------------------------------------------------
create or replace function guard_identity_link()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- The first sign-in of a new account is never a link.
  if not exists (select 1 from auth.identities i where i.user_id = new.user_id) then
    return new;
  end if;
  if exists (
    select 1 from auth.identities i
    where i.user_id = new.user_id
      and lower(i.identity_data->>'email') = lower(new.identity_data->>'email')
  ) then
    return new;
  end if;
  if exists (
    select 1 from public.users u
    where u.id = new.user_id and u.role in ('teacher', 'admin') and u.deleted_at is null
  ) then
    return new;
  end if;
  raise exception 'Only a teacher account can add another sign-in.' using errcode = '42501';
end;
$$;

revoke all on function guard_identity_link() from public, anon, authenticated;
grant execute on function guard_identity_link() to supabase_auth_admin;

drop trigger if exists on_auth_identity_guard on auth.identities;
create trigger on_auth_identity_guard
  before insert on auth.identities
  for each row execute function guard_identity_link();

-- -----------------------------------------------------------------------------
-- B. audit
-- -----------------------------------------------------------------------------
create or replace function log_identity_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row record;
begin
  if tg_op = 'INSERT' then v_row := new; else v_row := old; end if;
  -- INSERT: the first sign-in is already 'user.create'.
  -- DELETE: when the whole account is being deleted, its auth.users row is
  -- gone before this cascade runs, and there is nothing to record.
  if tg_op = 'INSERT' then
    if not exists (select 1 from auth.identities i where i.user_id = v_row.user_id and i.id <> v_row.id) then
      return null;
    end if;
  elsif not exists (select 1 from auth.users a where a.id = v_row.user_id) then
    return null;
  end if;

  insert into public.audit_log (actor_id, action, target_type, target_id, metadata)
  values (
    v_row.user_id,
    (case when tg_op = 'INSERT' then 'user.link_sign_in' else 'user.unlink_sign_in' end)::audit_action,
    'user',
    v_row.user_id,
    jsonb_build_object('provider', v_row.provider)
  );
  return null;
exception when others then
  raise warning 'log_identity_change: %', sqlerrm;
  return null;
end;
$$;

revoke all on function log_identity_change() from public, anon, authenticated;
grant execute on function log_identity_change() to supabase_auth_admin;

drop trigger if exists on_auth_identity_change on auth.identities;
create trigger on_auth_identity_change
  after insert or delete on auth.identities
  for each row execute function log_identity_change();

-- -----------------------------------------------------------------------------
-- C. public.users.email follows auth.users.email, for teachers
-- -----------------------------------------------------------------------------
-- Students keep the address their teacher's roster and a class's
-- expected_domain check know them by. An address another account already holds
-- is left alone rather than failing the removal.
create or replace function sync_teacher_email()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.users
     set email = new.email
   where id = new.id
     and role in ('teacher', 'admin')
     and new.email is not null
     and email is distinct from new.email;
  return null;
exception when unique_violation then
  raise warning 'sync_teacher_email: another account already holds this address';
  return null;
end;
$$;

revoke all on function sync_teacher_email() from public, anon, authenticated;
grant execute on function sync_teacher_email() to supabase_auth_admin;

drop trigger if exists on_auth_user_email_change on auth.users;
create trigger on_auth_user_email_change
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function sync_teacher_email();
