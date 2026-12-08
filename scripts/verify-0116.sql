-- verify-0116.sql — a teacher archives a class (migration 0116, E-3;
-- docs/design/hide-activity-archive-class.md). Run with `pnpm verify:auth
-- --target live|local`. §A reads the catalog only; §B is a self-fixturing
-- EXPECTED-ROLLBACK block, so nothing persists (P7).

-- @section A-catalog-posture
-- @expect-rows
select 'definer_and_grants',
       (select p.prosecdef from pg_proc p where p.oid = 'set_class_archived(uuid,boolean)'::regprocedure)
       and (select p.prosecdef from pg_proc p where p.oid = 'class_is_open(uuid)'::regprocedure)
       and has_function_privilege('authenticated', 'set_class_archived(uuid,boolean)', 'execute')
       and not has_function_privilege('anon', 'set_class_archived(uuid,boolean)', 'execute')
       and not has_function_privilege('authenticated', 'class_is_open(uuid)', 'execute')
       and not has_function_privilege('anon', 'class_is_open(uuid)', 'execute'),
       '0116: both DEFINER; set_class_archived signed-in only; class_is_open callable by no client role (no existence oracle)';
select 'search_path_pinned',
       bool_and(exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%')),
       'every new DEFINER function pins its search_path'
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace and n.nspname = 'public'
where p.proname in ('set_class_archived', 'class_is_open', 'get_class_public_meta');
select 'archived_at_not_client_writable',
       not has_column_privilege('authenticated', 'public.classes', 'archived_at', 'UPDATE')
       and not has_column_privilege('anon', 'public.classes', 'archived_at', 'UPDATE'),
       'only set_class_archived writes archived_at (0027 grants update (name) only)';
select 'public_meta_anon_with_closed',
       has_function_privilege('anon', 'get_class_public_meta(text)', 'execute')
       and pg_get_function_result('get_class_public_meta(text)'::regprocedure) = 'TABLE(name text, closed boolean)',
       'the pre-sign-in join page can tell a closed class from a wrong code (A-5)';
select 'cap_counts_open_classes',
       pg_get_functiondef('create_class'::regproc) like '%deleted_at is null%and archived_at is null;%',
       'create_class''s 5-class cap leaves archived classes out (A-7)';
-- Text pin only; the behaviour is proven by §C (local-only, it runs the purge).
select 'dormancy_clock_counts_archive',
       pg_get_functiondef('purge_soft_deleted()'::regprocedure) like '%and c.archived_at is null  -- 0116 (A-9)%'
       and pg_get_functiondef('purge_soft_deleted()'::regprocedure) like '%greatest(cm.removed_at, c.deleted_at, c.archived_at)%',
       'an archived class is not an active membership, and its clock starts at archived_at (A-9)';
select 'student_gates_test_archived',
       bool_and(pg_get_functiondef(p.oid) like '%archived_at is null%'
                or pg_get_functiondef(p.oid) like '%archived_at is not null%'
                or pg_get_functiondef(p.oid) like '%class_is_open(%'),
       'every student gate named in 0116 §B/§E tests archived_at'
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace and n.nspname = 'public'
where p.proname in ('is_class_member', 'join_class', 'redeem_join_code', 'fact_probe_entry',
                    'fact_sprint_entry', 'start_mixed_session', 'mixed_item_for_check',
                    'list_class_activities', 'my_activity_progress', 'my_unit_tracker',
                    'help_target_classes', 'photo_block_gate');

-- @section B-archive-round-trip
-- @expect-error EXPECTED ROLLBACK
do $vfy$
declare
  v_t    uuid := gen_random_uuid();
  v_o    uuid := gen_random_uuid();
  v_s    uuid := gen_random_uuid();
  v_s2   uuid := gen_random_uuid();
  v_k    uuid;
  v_k2   uuid;
  v_code text;
  v_a    uuid;
  v_v    uuid;
  v_got  text;
  v_n    integer;
  v_b    boolean;
  v_p    uuid;
  v_k3   uuid;
begin
  insert into auth.users (id, email, raw_user_meta_data)
  values (v_t,  'vfy0116-t@vfy0116.example',  '{}'::jsonb),
         (v_o,  'vfy0116-o@vfy0116.example',  '{}'::jsonb),
         (v_s,  'vfy0116-s@vfy0116.example',  '{}'::jsonb),
         (v_s2, 'vfy0116-s2@vfy0116.example', '{}'::jsonb);
  update users set role = 'teacher' where id in (v_t, v_o);
  update users set role = 'student' where id in (v_s, v_s2);
  insert into classes (teacher_id, name, age_assertion_by, assertion_text_version)
  values (v_t, 'vfy 0116', v_t, 'vfy') returning id, join_code into v_k, v_code;
  insert into classes (teacher_id, name, age_assertion_by, assertion_text_version)
  values (v_t, 'vfy 0116 next year', v_t, 'vfy') returning id into v_k2;
  insert into activities (owner_id, title, slug, status)
  values (v_t, 'vfy 0116 activity', 'vfy-0116-a', 'draft') returning id into v_a;
  insert into activity_versions (activity_id, version_num, content, created_by)
  values (v_a, 1, '{}'::jsonb, v_t) returning id into v_v;
  update activities set current_version_id = v_v, status = 'published' where id = v_a;
  insert into class_activities (class_id, activity_id, added_by) values (v_k, v_a, v_t);
  insert into class_members (class_id, student_id) values (v_k, v_s);

  -- Open class: the student sees it.
  perform set_config('request.jwt.claims', json_build_object('sub', v_s)::text, true);
  select count(*) into v_n from list_class_activities() where class_id = v_k;
  if v_n <> 1 then raise exception 'FAIL B1: open class not listed (fixture)'; end if;
  if not is_class_member(v_k) then raise exception 'FAIL B2: member not a member (fixture)'; end if;
  select count(*) into v_n from my_activity_progress() where activity_id = v_a;
  if v_n <> 1 then raise exception 'FAIL B2a: open class not in Home progress (fixture)'; end if;
  perform my_unit_tracker(v_k);
  perform class_today(v_k);
  select count(*) into v_n from help_target_classes(v_a);
  if v_n <> 1 then raise exception 'FAIL B2b: open class not a help target (fixture)'; end if;
  execute 'set local role authenticated';
  select count(*) into v_n from classes where id = v_k;
  select count(*) + v_n into v_n from class_activities where class_id = v_k;
  execute 'reset role';
  if v_n <> 2 then raise exception 'FAIL B2c: student RLS read % rows of an open class (fixture)', v_n; end if;

  -- Another teacher cannot archive it.
  perform set_config('request.jwt.claims', json_build_object('sub', v_o)::text, true);
  v_got := null;
  begin perform set_class_archived(v_k, true); exception when others then v_got := sqlerrm; end;
  if v_got is distinct from 'not_class_teacher' then raise exception 'FAIL B3: foreign archive gave %', v_got; end if;

  -- The client cannot write archived_at directly.
  perform set_config('request.jwt.claims', json_build_object('sub', v_t)::text, true);
  v_got := null;
  begin
    execute 'set local role authenticated';
    update classes set archived_at = now() where id = v_k;
  exception when others then v_got := sqlstate;
  end;
  execute 'reset role';
  if v_got is distinct from '42501' then raise exception 'FAIL B4: client UPDATE of archived_at gave %', coalesce(v_got, 'no error'); end if;

  -- An open number-facts check, closed by the archive (A-4). Its own
  -- synthetic registry revision (the 0045 verify's shape), rolled back.
  insert into fact_scope_revision (
    registry_rev, fact_grammar_rev, graph_version, floor_factor_k, accuracy_threshold,
    facts_met_threshold, response_ceiling_s, min_items_per_family, practice_window,
    year_scope, fraction_names, family_count, fact_count)
  values (repeat('6', 64), 1, '0.0.0', 0.8, 0.9, 0.8, 15, 5, 10, '{}'::jsonb, '{}'::jsonb, 1, 1);
  insert into class_probes (class_id, opened_by, closes_at, year_level, registry_rev, fact_grammar_rev,
                            floor_factor_k, ceiling_s, accuracy_threshold, facts_met_threshold,
                            min_items_per_family, floor_per_min, min_students, min_attempts, min_counted_s,
                            families, items, item_count, keep_until)
  values (v_k, v_t, now() + interval '7 days', 7, repeat('6', 64), 1, 1, 10, 0.9, 0.9, 1, 1, 1, 1, 1,
          '[]'::jsonb, '[]'::jsonb, 1, current_date + 30)
  returning id into v_p;

  -- The owner archives: stamped and audited.
  perform set_class_archived(v_k, true);
  if (select closed_at from class_probes where id = v_p) is null then raise exception 'FAIL B5a: open facts check not closed'; end if;
  if (select archived_at from classes where id = v_k) is null then raise exception 'FAIL B5: not archived'; end if;
  if not exists (select 1 from audit_log where action = 'class.update' and target_id = v_k
                  and actor_id = v_t and metadata ->> 'op' = 'archive') then
    raise exception 'FAIL B6: no archive audit row';
  end if;
  -- Archiving twice is a no-op (no second audit row).
  perform set_class_archived(v_k, true);
  select count(*) into v_n from audit_log where target_id = v_k and metadata ->> 'op' = 'archive';
  if v_n <> 1 then raise exception 'FAIL B7: % archive audit rows', v_n; end if;

  -- The teacher still reads it; changing the code and moving a student in are refused.
  perform class_progress(v_k);
  v_got := null;
  begin perform regenerate_join_code(v_k); exception when others then v_got := sqlerrm; end;
  if v_got is distinct from 'class_archived' then raise exception 'FAIL B8: regenerate gave %', v_got; end if;
  insert into class_members (class_id, student_id) values (v_k2, v_s2);
  v_got := null;
  begin perform move_class_member(v_s2, v_k2, v_k); exception when others then v_got := sqlerrm; end;
  if v_got is distinct from 'Not your class' then raise exception 'FAIL B9: move into archived gave %', v_got; end if;

  -- The student no longer sees it anywhere this script can reach.
  perform set_config('request.jwt.claims', json_build_object('sub', v_s)::text, true);
  if is_class_member(v_k) then raise exception 'FAIL B10: still a member of an archived class'; end if;
  select count(*) into v_n from list_class_activities() where class_id = v_k;
  if v_n <> 0 then raise exception 'FAIL B11: archived class on Home'; end if;
  select count(*) into v_n from my_activity_progress() where activity_id = v_a;
  if v_n <> 0 then raise exception 'FAIL B12: archived class in Home progress'; end if;
  v_got := null;
  begin perform class_local_date(v_k); exception when others then v_got := sqlerrm; end;
  if v_got is distinct from 'Not available' then raise exception 'FAIL B13: class_local_date gave %', v_got; end if;
  v_got := null;
  begin perform my_unit_tracker(v_k); exception when others then v_got := sqlerrm; end;
  if v_got is distinct from 'Not available' then raise exception 'FAIL B14: my_unit_tracker gave %', v_got; end if;
  v_got := null;
  begin perform class_today(v_k); exception when others then v_got := sqlerrm; end;
  if v_got is distinct from 'Not available' then raise exception 'FAIL B14a: student class_today gave %', v_got; end if;
  select count(*) into v_n from help_target_classes(v_a);
  if v_n <> 0 then raise exception 'FAIL B14b: archived class still a help target'; end if;
  execute 'set local role authenticated';
  select count(*) into v_n from classes where id = v_k;
  select count(*) + v_n into v_n from class_activities where class_id = v_k;
  execute 'reset role';
  if v_n <> 0 then raise exception 'FAIL B14c: student RLS read % rows of an archived class', v_n; end if;
  -- The teacher's Today and projector still open it (A-2: class_today's
  -- archived test is in the member branch only).
  perform set_config('request.jwt.claims', json_build_object('sub', v_t)::text, true);
  perform class_today(v_k);
  perform set_config('request.jwt.claims', json_build_object('sub', v_s)::text, true);

  -- Joining says "closed", before and after sign-in.
  perform set_config('request.jwt.claims', json_build_object('sub', v_s2)::text, true);
  v_got := null;
  begin perform join_class(v_code); exception when others then v_got := sqlerrm; end;
  if v_got is distinct from 'This class is closed. Ask your teacher for a new code.' then
    raise exception 'FAIL B15: join gave %', v_got;
  end if;
  v_got := null;
  begin perform redeem_join_code(v_code); exception when others then v_got := sqlerrm; end;
  if v_got is distinct from 'This class is closed. Ask your teacher for a new code.' then
    raise exception 'FAIL B16: redeem gave %', v_got;
  end if;
  select closed into v_b from get_class_public_meta(v_code);
  if v_b is distinct from true then raise exception 'FAIL B17: public meta closed = %', v_b; end if;

  -- Un-archive past the cap is refused (A-7): v_k2 plus four more = 5 open.
  perform set_config('request.jwt.claims', json_build_object('sub', v_t)::text, true);
  insert into classes (teacher_id, name, age_assertion_by, assertion_text_version)
  select v_t, 'vfy 0116 cap ' || g, v_t, 'vfy' from generate_series(1, 4) g;
  v_got := null;
  begin perform set_class_archived(v_k, false); exception when others then v_got := sqlerrm; end;
  if v_got is distinct from 'This account is limited to 5 classes. Archive or delete one first.' then
    raise exception 'FAIL B17a: un-archive past the cap gave %', v_got;
  end if;
  -- ...and the cap counts OPEN classes only: archiving one frees a place.
  select id into v_k3 from classes where teacher_id = v_t and name = 'vfy 0116 cap 1';
  perform set_class_archived(v_k3, true);

  -- Un-archive: the same code, the student sees it again, audited.
  perform set_class_archived(v_k, false);
  if (select archived_at from classes where id = v_k) is not null then raise exception 'FAIL B18: still archived'; end if;
  if (select join_code from classes where id = v_k) <> v_code then raise exception 'FAIL B19: code changed'; end if;
  if not exists (select 1 from audit_log where target_id = v_k and metadata ->> 'op' = 'unarchive') then
    raise exception 'FAIL B20: no unarchive audit row';
  end if;
  perform set_config('request.jwt.claims', json_build_object('sub', v_s)::text, true);
  select count(*) into v_n from list_class_activities() where class_id = v_k;
  if v_n <> 1 then raise exception 'FAIL B21: un-archived class not back on Home'; end if;
  select closed into v_b from get_class_public_meta(v_code);
  if v_b is distinct from false then raise exception 'FAIL B22: public meta closed = %', v_b; end if;

  raise exception 'EXPECTED ROLLBACK >>> B-archive-round-trip: 30/30';
end
$vfy$;

-- @section C-dormancy-clock
-- @local-only
-- @expect-error EXPECTED ROLLBACK
-- A-9, proven by running the purge (inside a rolled-back block; local only,
-- because the purge touches every eligible row of the database it runs on).
-- A student whose only class was archived 401 days ago, with no checked work,
-- is purged; one in an open class, and one archived yesterday, are not.
do $vfy$
declare
  v_t  uuid := gen_random_uuid();
  v_old uuid := gen_random_uuid();
  v_new uuid := gen_random_uuid();
  v_open uuid := gen_random_uuid();
  v_ka uuid; v_kb uuid; v_kc uuid;
begin
  insert into auth.users (id, email, raw_user_meta_data)
  values (v_t, 'vfy0116c-t@vfy0116.example', '{}'::jsonb),
         (v_old, 'vfy0116c-old@vfy0116.example', '{}'::jsonb),
         (v_new, 'vfy0116c-new@vfy0116.example', '{}'::jsonb),
         (v_open, 'vfy0116c-open@vfy0116.example', '{}'::jsonb);
  update users set role = 'teacher' where id = v_t;
  update users set role = 'student', created_at = now() - interval '800 days' where id in (v_old, v_new, v_open);
  insert into classes (teacher_id, name, age_assertion_by, assertion_text_version)
  values (v_t, 'vfy c old', v_t, 'vfy') returning id into v_ka;
  insert into classes (teacher_id, name, age_assertion_by, assertion_text_version)
  values (v_t, 'vfy c new', v_t, 'vfy') returning id into v_kb;
  insert into classes (teacher_id, name, age_assertion_by, assertion_text_version)
  values (v_t, 'vfy c open', v_t, 'vfy') returning id into v_kc;
  insert into class_members (class_id, student_id) values (v_ka, v_old), (v_kb, v_new), (v_kc, v_open);
  update classes set archived_at = now() - interval '401 days' where id = v_ka;
  update classes set archived_at = now() - interval '1 day' where id = v_kb;

  perform purge_soft_deleted();

  if exists (select 1 from users where id = v_old) then
    raise exception 'FAIL C1: archived 401 days ago, no work, not purged';
  end if;
  if not exists (select 1 from users where id = v_new) then
    raise exception 'FAIL C2: archived yesterday, purged';
  end if;
  if not exists (select 1 from users where id = v_open) then
    raise exception 'FAIL C3: open class, purged';
  end if;
  raise exception 'EXPECTED ROLLBACK >>> C-dormancy-clock: 3/3';
end
$vfy$;
