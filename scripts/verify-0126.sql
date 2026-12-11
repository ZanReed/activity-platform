-- verify-0126.sql — several sign-ins on one teacher account (migration 0126;
-- docs/design/microsoft-sign-in.md D3-A). Run with
-- `pnpm verify:auth --target live|local`. §A reads the catalog only; §B is a
-- self-fixturing EXPECTED-ROLLBACK block, so nothing persists (P7).

-- @section A-catalog-posture
-- @expect-rows
select 'triggers_on',
       (select count(*) = 3 from pg_trigger
         where tgname in ('on_auth_identity_guard', 'on_auth_identity_change', 'on_auth_user_email_change')
           and tgenabled = 'O'),
       '0126: guard, audit and email triggers exist and are enabled';
select 'definer_and_private',
       (select count(*) = 3 from pg_proc p
         where p.oid in ('guard_identity_link()'::regprocedure, 'log_identity_change()'::regprocedure, 'sync_teacher_email()'::regprocedure)
           and p.prosecdef
           and not has_function_privilege('authenticated', p.oid, 'execute')
           and not has_function_privilege('anon', p.oid, 'execute')),
       'the three trigger functions are security definer and not callable by clients';

-- @section B-link-unlink
-- @expect-error EXPECTED ROLLBACK
do $vfy$
declare
  t uuid := gen_random_uuid();
  s uuid := gen_random_uuid();
  o uuid := gen_random_uuid();
  v_n int;
  v_email text;
begin
  insert into allowlist (email, notes) values ('vfy0126-t@vfy0126.example', 'verify-0126');
  insert into student_domain (domain, notes) values ('vfy0126-s.example', 'verify-0126');
  insert into auth.users (id, email, raw_app_meta_data) values
    (t, 'vfy0126-t@vfy0126.example', '{"provider":"google"}'),
    (s, 'kid@vfy0126-s.example',     '{"provider":"google"}'),
    (o, 'other@vfy0126.example',     '{"provider":"google"}');
  if (select role from users where id = t) <> 'teacher' or (select role from users where id = s) <> 'student' then
    raise exception 'FAIL setup: roles';
  end if;

  -- B1: everyone's FIRST sign-in goes in, and is not audited as a link.
  insert into auth.identities (id, user_id, provider, provider_id, identity_data) values
    (gen_random_uuid(), t, 'google', 'vfy0126-tg', '{"sub":"vfy0126-tg","email":"vfy0126-t@vfy0126.example"}'),
    (gen_random_uuid(), s, 'google', 'vfy0126-sg', '{"sub":"vfy0126-sg","email":"kid@vfy0126-s.example"}');
  select count(*) into v_n from audit_log where action = 'user.link_sign_in' and target_id in (t, s);
  if v_n <> 0 then raise exception 'FAIL B1: a first sign-in was audited as a link'; end if;

  -- B2: a teacher adds one with another address, audited without the address.
  insert into auth.identities (id, user_id, provider, provider_id, identity_data)
  values (gen_random_uuid(), t, 'azure', 'vfy0126-ta', '{"sub":"vfy0126-ta","email":"t@school.vfy0126.example"}');
  select count(*) into v_n from audit_log
   where action = 'user.link_sign_in' and actor_id = t and metadata = '{"provider":"azure"}'::jsonb;
  if v_n <> 1 then raise exception 'FAIL B2: link audit rows = %, want 1', v_n; end if;

  -- B3: a student cannot add another address …
  begin
    insert into auth.identities (id, user_id, provider, provider_id, identity_data)
    values (gen_random_uuid(), s, 'azure', 'vfy0126-sx', '{"sub":"vfy0126-sx","email":"kid@personal.example"}');
    raise exception 'FAIL B3: a student linked a different address';
  exception when insufficient_privilege then null;
  end;
  -- B4: … nor one with no email …
  begin
    insert into auth.identities (id, user_id, provider, provider_id, identity_data)
    values (gen_random_uuid(), s, 'azure', 'vfy0126-sn', '{"sub":"vfy0126-sn"}');
    raise exception 'FAIL B4: a student linked a sign-in with no email';
  exception when insufficient_privilege then null;
  end;
  -- B5: … but the same school address on the other provider still signs in.
  insert into auth.identities (id, user_id, provider, provider_id, identity_data)
  values (gen_random_uuid(), s, 'azure', 'vfy0126-sa', '{"sub":"vfy0126-sa","email":"Kid@vfy0126-s.example"}');

  -- B5b: a school renames the address. Google's copy moves, auth.users.email
  -- does not, and the first Microsoft sign-in with the new address still works.
  delete from auth.identities where provider_id = 'vfy0126-sa';
  update auth.identities set identity_data = identity_data || '{"email":"renamed@vfy0126-s.example"}' where provider_id = 'vfy0126-sg';
  insert into auth.identities (id, user_id, provider, provider_id, identity_data)
  values (gen_random_uuid(), s, 'azure', 'vfy0126-sr', '{"sub":"vfy0126-sr","email":"renamed@vfy0126-s.example"}');
  -- B5c: a student who changes their own account email to a personal address
  -- still cannot attach that personal sign-in.
  update auth.users set email = 'kid@personal.example' where id = s;
  begin
    insert into auth.identities (id, user_id, provider, provider_id, identity_data)
    values (gen_random_uuid(), s, 'google', 'vfy0126-sp', '{"sub":"vfy0126-sp","email":"kid@personal.example"}');
    raise exception 'FAIL B5c: an email change opened the guard';
  exception when insufficient_privilege then null;
  end;

  -- B6: removing one is audited.
  delete from auth.identities where user_id = t and provider = 'google';
  select count(*) into v_n from audit_log
   where action = 'user.unlink_sign_in' and actor_id = t and metadata = '{"provider":"google"}'::jsonb;
  if v_n <> 1 then raise exception 'FAIL B6: unlink audit rows = %, want 1', v_n; end if;

  -- B7: the teacher's copy of the email follows auth's.
  update auth.users set email = 't@school.vfy0126.example' where id = t;
  select email into v_email from users where id = t;
  if v_email <> 't@school.vfy0126.example' then raise exception 'FAIL B7: teacher email is %', v_email; end if;

  -- B8: a student's does not.
  update auth.users set email = 'moved@vfy0126-s.example' where id = s;
  select email into v_email from users where id = s;
  if v_email <> 'kid@vfy0126-s.example' then raise exception 'FAIL B8: student email is %', v_email; end if;

  -- B9: an address another account holds is left alone, and nothing fails.
  update users set email = 'taken@vfy0126.example' where id = o;
  update auth.users set email = 'taken@vfy0126.example' where id = t;
  select email into v_email from users where id = t;
  if v_email <> 't@school.vfy0126.example' then raise exception 'FAIL B9: teacher email is %', v_email; end if;

  -- B10: deleting the whole account still works, and is not logged as unlinking.
  -- (B5b's own removal is the one unlink on record before this.)
  delete from auth.users where id = s;
  select count(*) into v_n from audit_log where action = 'user.unlink_sign_in' and target_id = s;
  if v_n <> 1 then raise exception 'FAIL B10: % unlinks on record after account deletion, want the 1 from before', v_n; end if;

  raise exception 'EXPECTED ROLLBACK';
end
$vfy$;
