-- verify-0125.sql — admission trusts a Microsoft email only with xms_edov
-- (migration 0125; docs/design/microsoft-sign-in.md D2 / §4c). Run with
-- `pnpm verify:auth --target live|local`. §A reads the catalog only; §B is a
-- self-fixturing EXPECTED-ROLLBACK block, so nothing persists (P7).

-- @section A-catalog-posture
-- @expect-rows
select 'gate_present',
       pg_get_functiondef('handle_new_auth_user()'::regprocedure) ~ '''custom_claims''->>''xms_edov''',
       '0125: handle_new_auth_user reads custom_claims->>xms_edov (section B proves the behaviour)';
select 'definer',
       (select p.prosecdef from pg_proc p where p.oid = 'handle_new_auth_user()'::regprocedure),
       'handle_new_auth_user stays security definer (it writes public.users)';

-- @section B-admission-by-provider
-- @expect-error EXPECTED ROLLBACK
do $vfy$
declare
  v_role text;
  v_case record;
begin
  insert into allowlist (email, notes) values ('vfy0125-t@vfy0125.example', 'verify-0125');
  insert into student_domain (domain, notes) values ('vfy0125-s.example', 'verify-0125');

  for v_case in
    select * from (values
      ('B1',  'vfy0125-t@vfy0125.example', '{"provider":"azure"}',  '{"custom_claims":{"tid":"x"}}',                   false, 'pending', 'azure, xms_edov absent, allowlisted'),
      ('B2',  'vfy0125-t@vfy0125.example', '{"provider":"azure"}',  '{"custom_claims":{"xms_edov":false}}',            true,  'pending', 'azure, xms_edov false, allowlisted'),
      ('B3',  'vfy0125-t@vfy0125.example', '{"provider":"azure"}',  '{"custom_claims":{"xms_edov":true}}',             false, 'teacher', 'azure, xms_edov true, allowlisted'),
      ('B4',  'kid@vfy0125-s.example',     '{"provider":"azure"}',  '{"custom_claims":{"xms_edov":true}}',             true,  'student', 'azure, xms_edov true, student domain'),
      ('B5',  'kid@vfy0125-s.example',     '{"provider":"azure"}',  '{}',                                              true,  'pending', 'azure, no custom_claims, student domain'),
      -- GoTrue's real INSERT shape: provider set, email_confirmed_at NULL
      -- (it confirms in a later UPDATE). B6–B8 failed against 0125's first
      -- draft, which gated on email_confirmed_at.
      ('B6',  'vfy0125-t@vfy0125.example', '{"provider":"google"}', '{"email_verified":true}',                         false, 'teacher', 'google, as GoTrue inserts it, allowlisted (unchanged)'),
      ('B7',  'kid@vfy0125-s.example',     '{"provider":"google"}', '{"email_verified":true}',                         false, 'student', 'google, as GoTrue inserts it, student domain (unchanged)'),
      ('B8',  'vfy0125-t@vfy0125.example', '{"provider":"email"}',  '{}',                                              false, 'teacher', 'email provider, allowlisted (unchanged from 0033)'),
      ('B9',  'vfy0125-t@vfy0125.example', '{}',                    '{}',                                              false, 'teacher', 'no provider (direct fixture insert): unchanged'),
      ('B10', 'nobody@elsewhere.example',  '{"provider":"azure"}',  '{"custom_claims":{"xms_edov":true}}',             true,  'pending', 'azure, verified, unknown email: pending as before')
    ) as t(label, email, app_meta, user_meta, confirmed, want, what)
  loop
    -- One case at a time: the same email is reused, so each row is removed
    -- before the next (auth.users.email is not unique here, users.id is).
    declare v_id uuid := gen_random_uuid();
    begin
      insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data, email_confirmed_at)
      values (v_id, v_case.email, v_case.app_meta::jsonb, v_case.user_meta::jsonb,
              case when v_case.confirmed then now() end);
      select role::text into v_role from users where id = v_id;
      if v_role is distinct from v_case.want then
        raise exception 'FAIL %: % gave %, want %', v_case.label, v_case.what, v_role, v_case.want;
      end if;
      delete from audit_log where actor_id = v_id;
      delete from users where id = v_id;
      delete from auth.users where id = v_id;
    end;
  end loop;

  raise exception 'EXPECTED ROLLBACK';
end
$vfy$;
