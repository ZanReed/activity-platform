-- verify-0127.sql — a class's email limit asks for a proven address
-- (migration 0127; docs/design/microsoft-sign-in.md §4c). Run with
-- `pnpm verify:auth --target live|local`. §A reads the catalog only; §B is a
-- self-fixturing EXPECTED-ROLLBACK block, so nothing persists (P7).

-- @section A-catalog-posture
-- @expect-rows
select 'helper_private',
       not has_function_privilege('anon', 'account_has_domain(uuid, text)', 'execute')
         and not has_function_privilege('authenticated', 'account_has_domain(uuid, text)', 'execute'),
       'account_has_domain is not callable by a client (it would answer questions about other accounts)';
select 'one_rule',
       (select count(*) from pg_proc p where p.pronamespace = 'public'::regnamespace
          and p.proname in ('join_class', 'redeem_join_code', 'move_class_member')
          and p.prosrc like '%not account_has_domain(%') = 3,
       'all three readers of classes.expected_domain use the one rule';
select 'no_other_reader',
       not exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace
          and p.prosrc like '%expected_domain%'
          and p.proname not in ('join_class', 'redeem_join_code', 'move_class_member',
                                'create_class', 'update_class_domain')),
       'nothing else reads the limit (create_class and update_class_domain set it); a new reader must call account_has_domain and join this list';

-- @section B-join-by-sign-in
-- @expect-error EXPECTED ROLLBACK
do $vfy$
declare
  t uuid := gen_random_uuid();
  v_limited uuid; v_open uuid;
  v_code text; v_open_code text;
  v_case record;
  v_id uuid; v_n int; v_fn text;
begin
  insert into auth.users (id, email) values (t, 'vfy0127-t@vfy0127.example');
  update users set role = 'teacher', teacher_caps_exempt = true where id = t;
  insert into classes (teacher_id, name, expected_domain, age_assertion_by, assertion_text_version)
  values (t, 'vfy0127 limited', 'vfy0127-s.example', t, 'vfy') returning id, join_code into v_limited, v_code;
  insert into classes (teacher_id, name, age_assertion_by, assertion_text_version)
  values (t, 'vfy0127 open', t, 'vfy') returning id, join_code into v_open, v_open_code;

  for v_case in
    select * from (values
      ('B1', 'kid@vfy0127-s.example', '{"custom_claims":{"xms_edov":true}}',
        '[{"p":"azure","d":{"email":"kid@vfy0127-s.example","custom_claims":{"xms_edov":true}}}]', true, 'azure, verified'),
      ('B2', 'kid@vfy0127-s.example', '{}',
        '[{"p":"azure","d":{"email":"kid@vfy0127-s.example","custom_claims":{}}}]', false, 'azure, xms_edov absent'),
      ('B3', 'kid@vfy0127-s.example', '{}',
        '[{"p":"azure","d":{"email":"kid@vfy0127-s.example","custom_claims":{"xms_edov":false}}}]', false, 'azure, xms_edov false'),
      -- The user wrote the claim into their OWN profile data. Must not count.
      ('B4', 'kid@vfy0127-s.example', '{"custom_claims":{"xms_edov":true}}',
        '[{"p":"azure","d":{"email":"kid@vfy0127-s.example","custom_claims":{}}}]', false, 'azure unverified, forged profile data'),
      ('B5', 'kid@vfy0127-s.example', '{}',
        '[{"p":"google","d":{"email":"kid@vfy0127-s.example"}}]', true, 'google (unchanged)'),
      ('B6', 'kid@vfy0127-s.example', '{}',
        '[{"p":"google","d":{"email":"kid@vfy0127-s.example"}},{"p":"azure","d":{"email":"kid@vfy0127-s.example","custom_claims":{}}}]', true, 'google proves the address beside an unverified azure'),
      ('B7', 'kid@elsewhere.example', '{}',
        '[{"p":"google","d":{"email":"kid@elsewhere.example"}}]', false, 'google, wrong domain (unchanged)'),
      ('B8', 'kid@elsewhere.example', '{}',
        '[{"p":"azure","d":{"email":"kid@elsewhere.example","custom_claims":{"xms_edov":true}}}]', false, 'azure verified, wrong domain'),
      -- "later": the provider renamed the address after it was linked.
      ('B10', 'kid@vfy0127-s.example', '{}',
        '[{"p":"google","d":{"email":"kid@vfy0127-s.example"},"later":"kid@elsewhere.example"},{"p":"azure","d":{"email":"kid@vfy0127-s.example","custom_claims":{}}}]', false, 'unverified azure beside a google on another domain'),
      ('B11', 'kid@vfy0127-s.example', '{}',
        '[{"p":"azure","d":{"email":"kid@vfy0127-s.example","custom_claims":{}}},{"p":"email","d":{"email":"kid@vfy0127-s.example","email_verified":false}}]', false, 'unverified azure beside an unconfirmed email sign-in'),
      ('B12', 'kid@vfy0127-s.example', '{}',
        '[{"p":"azure","d":{"email":"kid@vfy0127-s.example","custom_claims":{}}},{"p":"email","d":{"email":"kid@vfy0127-s.example","email_verified":true}}]', true, 'unverified azure beside a confirmed email sign-in'),
      ('B13', 'kid@vfy0127-s.example', '{}',
        '[{"p":"azure","d":{"email":"kid@vfy0127-s.example","custom_claims":{"xms_edov":"1"}}}]', true, 'azure verified, claim sent as "1"'),
      ('B14', 'kid@vfy0127-s.example', '{}',
        '[{"p":"email","d":{"email":"kid@vfy0127-s.example","email_verified":false}}]', true, 'no microsoft sign-in: unchanged'),
      ('B9', 'kid@vfy0127-s.example', '{}', '[]', true, 'no sign-in row (direct fixture): unchanged')
    ) as c(label, email, user_meta, sign_ins, want, what)
  loop
    foreach v_fn in array array['redeem', 'join', 'move'] loop
      v_id := gen_random_uuid();
      insert into auth.users (id, email, raw_user_meta_data) values (v_id, v_case.email, v_case.user_meta::jsonb);
      insert into auth.identities (id, user_id, provider, provider_id, identity_data)
      select gen_random_uuid(), v_id, s->>'p', 'vfy0127-' || v_id || (s->>'p'), (s->'d') || '{"sub":"x"}'
      from jsonb_array_elements(v_case.sign_ins::jsonb) s;
      update auth.identities i set identity_data = i.identity_data || jsonb_build_object('email', s->>'later')
      from jsonb_array_elements(v_case.sign_ins::jsonb) s
      where i.user_id = v_id and i.provider = s->>'p' and s ? 'later';
      perform set_config('request.jwt.claims', json_build_object('sub', v_id, 'role', 'authenticated')::text, true);
      begin
        if v_fn = 'redeem' then
          perform redeem_join_code(v_code);
        elsif v_fn = 'join' then
          update users set role = 'student' where id = v_id;
          perform join_class(v_code);
        else
          perform redeem_join_code(v_open_code);
          perform set_config('request.jwt.claims', json_build_object('sub', t, 'role', 'authenticated')::text, true);
          perform move_class_member(v_id, v_open, v_limited);
        end if;
      exception when raise_exception then
        if sqlerrm !~* 'class is limited to vfy0127-s.example accounts' then raise; end if;
      end;
      select count(*) into v_n from class_members where class_id = v_limited and student_id = v_id and removed_at is null;
      if (v_n = 1) <> v_case.want then
        raise exception 'FAIL % (%): % — in the limited class: %, want %', v_case.label, v_fn, v_case.what, v_n = 1, v_case.want;
      end if;
      -- A refused code must not promote the account either.
      if v_fn = 'redeem' and not v_case.want
         and (select role::text from users where id = v_id) <> 'pending' then
        raise exception 'FAIL %: refused at the code but promoted to student', v_case.label;
      end if;
      delete from class_members where student_id = v_id;
      delete from audit_log where actor_id = v_id or target_id = v_id;
      delete from users where id = v_id;
      delete from auth.users where id = v_id;
    end loop;
  end loop;

  raise exception 'EXPECTED ROLLBACK';
end
$vfy$;
