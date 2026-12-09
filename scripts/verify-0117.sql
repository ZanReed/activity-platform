-- verify-0117.sql — a teacher hides an activity from students (migration
-- 0117, E-2; docs/design/hide-activity-archive-class.md H-1…H-9). Run with
-- `pnpm verify:auth --target live|local`. §A reads the catalog only; §B is a
-- self-fixturing EXPECTED-ROLLBACK block, so nothing persists (P7).

-- @section A-catalog-posture
-- @expect-rows
select 'definer_and_grants',
       (select p.prosecdef from pg_proc p where p.oid = 'set_activity_hidden(uuid,boolean)'::regprocedure)
       and has_function_privilege('authenticated', 'set_activity_hidden(uuid,boolean)', 'execute')
       and not has_function_privilege('anon', 'set_activity_hidden(uuid,boolean)', 'execute')
       and has_function_privilege('authenticated', 'publish_activity(uuid,boolean)', 'execute')
       and not has_function_privilege('anon', 'publish_activity(uuid,boolean)', 'execute'),
       '0117: set_activity_hidden and the two-argument publish_activity are signed-in only';
select 'one_publish_activity',
       (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace and n.nspname = 'public'
         where p.proname = 'publish_activity') = 1,
       'the one-argument publish_activity was dropped, not left as a second overload';
-- A text pin, not a behaviour row: inside one transaction the updated_at
-- trigger stamps now(), so a bump cannot be told apart from no bump (P9).
select 'hide_leaves_updated_at',
       pg_get_functiondef('set_activity_hidden(uuid,boolean)'::regprocedure) !~ 'updated_at\s*=',
       'set_activity_hidden never sets updated_at, so an open editor tab sees no other-tab change (G-8)';
select 'audit_actions_exist',
       (select count(*) from pg_enum e join pg_type t on t.oid = e.enumtypid
         where t.typname = 'audit_action' and e.enumlabel in ('activity.hide', 'activity.unhide')) = 2,
       'activity.hide and activity.unhide are audit actions';

-- @section B-hide-round-trip
-- @expect-error EXPECTED ROLLBACK
do $vfy$
declare
  v_t  uuid := gen_random_uuid();
  v_o  uuid := gen_random_uuid();
  v_s  uuid := gen_random_uuid();
  v_k  uuid;
  a1 uuid; a2 uuid; a3 uuid;
  v1 uuid; v2 uuid;
  v_got text;
  v_n integer;
  v_j jsonb;
  v_status text;
begin
  insert into auth.users (id, email, raw_user_meta_data)
  values (v_t, 'vfy0117-t@vfy0117.example', '{}'::jsonb),
         (v_o, 'vfy0117-o@vfy0117.example', '{}'::jsonb),
         (v_s, 'vfy0117-s@vfy0117.example', '{}'::jsonb);
  update users set role = 'teacher' where id in (v_t, v_o);
  update users set role = 'student' where id = v_s;
  insert into classes (teacher_id, name, age_assertion_by, assertion_text_version)
  values (v_t, 'vfy 0117', v_t, 'vfy') returning id into v_k;
  insert into class_members (class_id, student_id) values (v_k, v_s);
  -- Two catalogue originals in one unit, in teaching order, both in the class.
  insert into activities (owner_id, title, slug, status, source_path, primary_skill, unit)
  values (v_t, 'First', 'vfy117-a', 'draft', 'c/01.md', 's.vfy117.a', 'Vfy117 unit') returning id into a1;
  insert into activities (owner_id, title, slug, status, source_path, primary_skill, unit)
  values (v_t, 'Second', 'vfy117-b', 'draft', 'c/02.md', 's.vfy117.b', 'Vfy117 unit') returning id into a2;
  insert into activities (owner_id, title, slug, status)
  values (v_t, 'Never published', 'vfy117-c', 'draft') returning id into a3;
  insert into activity_versions (activity_id, version_num, content, created_by)
  values (a1, 1, '{"sections":[]}'::jsonb, v_t) returning id into v1;
  insert into activity_versions (activity_id, version_num, content, created_by)
  values (a2, 1, '{"sections":[]}'::jsonb, v_t) returning id into v2;
  update activities set current_version_id = v1, status = 'published' where id = a1;
  update activities set current_version_id = v2, status = 'published' where id = a2;
  insert into class_activities (class_id, activity_id, added_by) values (v_k, a1, v_t), (v_k, a2, v_t);

  -- The client cannot write status: not on UPDATE, and an INSERT must be a draft.
  perform set_config('request.jwt.claims', json_build_object('sub', v_t)::text, true);
  v_got := null;
  begin
    execute 'set local role authenticated';
    update activities set status = 'archived' where id = a1;
  exception when others then v_got := sqlerrm;
  end;
  execute 'reset role';
  if v_got is distinct from 'status is not client-writable (publish_activity / set_activity_hidden)' then
    raise exception 'FAIL B1: client UPDATE of status gave %', coalesce(v_got, 'no error');
  end if;
  v_got := null;
  begin
    execute 'set local role authenticated';
    insert into activities (owner_id, title, slug, status) values (v_t, 'x', 'vfy117-x', 'published');
  exception when others then v_got := sqlerrm;
  end;
  execute 'reset role';
  if v_got is distinct from 'status is not client-writable (publish_activity / set_activity_hidden)' then
    raise exception 'FAIL B2: client INSERT as published gave %', coalesce(v_got, 'no error');
  end if;

  -- Before: the student sees both; up next is the first in teaching order.
  perform set_config('request.jwt.claims', json_build_object('sub', v_s)::text, true);
  select count(*) into v_n from list_class_activities() where class_id = v_k;
  if v_n <> 2 then raise exception 'FAIL B3: % activities on Home before hiding (fixture)', v_n; end if;
  v_j := my_unit_tracker(v_k)->'units'->0;
  if v_j->'next'->>'title' is distinct from 'First' then raise exception 'FAIL B4: up next before: %', v_j->'next'; end if;

  -- Only the owner hides, and only a published activity.
  perform set_config('request.jwt.claims', json_build_object('sub', v_o)::text, true);
  v_got := null;
  begin perform set_activity_hidden(a1, true); exception when others then v_got := sqlerrm; end;
  if v_got is distinct from 'not_your_activity' then raise exception 'FAIL B5: foreign hide gave %', v_got; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', v_t)::text, true);
  v_got := null;
  begin perform set_activity_hidden(a3, true); exception when others then v_got := sqlerrm; end;
  if v_got is distinct from 'not_published' then raise exception 'FAIL B6: hiding a draft gave %', v_got; end if;

  -- Hide: stamped, audited once (a second hide is a no-op).
  perform set_activity_hidden(a1, true);
  perform set_activity_hidden(a1, true);
  if (select status from activities where id = a1) <> 'archived' then raise exception 'FAIL B7: not hidden'; end if;
  select count(*) into v_n from audit_log where action = 'activity.hide' and target_id = a1 and actor_id = v_t;
  if v_n <> 1 then raise exception 'FAIL B8: % hide audit rows', v_n; end if;

  -- The teacher's reads keep it, tagged (H-6).
  v_j := class_progress(v_k);
  if not exists (select 1 from jsonb_array_elements(v_j->'activities') x
                  where x->>'activity_id' = a1::text and (x->>'hidden')::boolean) then
    raise exception 'FAIL B9: class_progress lost the hidden activity or its tag: %', v_j->'activities';
  end if;
  if position(a1::text in class_gradebook(v_k)::text) = 0 then
    raise exception 'FAIL B10: the gradebook lost the hidden activity';
  end if;
  -- (Inserted here, after the up-next rows above.) One checked section on a1, so the teacher's per-activity reads have a student to show.
  insert into section_checks (student_id, activity_id, activity_version_id, section_id, attempt_number, responses, verdicts)
  values (v_s, a1, v1, 's1', 1, '{}', '{"q1": {"verdict": "incorrect"}}');
  if jsonb_array_length(coalesce(activity_progress(a1)->'classes', '[]'::jsonb)) <> 1 then
    raise exception 'FAIL B10a: activity_progress lost the class of a hidden activity';
  end if;
  if position(v_s::text in activity_first_tries(a1)::text) = 0 then
    raise exception 'FAIL B10b: first tries lost the hidden activity''s student';
  end if;
  v_got := null;
  begin perform class_student_work(v_k, v_s, a1); exception when others then v_got := sqlerrm; end;
  if v_got is not null then raise exception 'FAIL B10c: a student''s work on a hidden activity gave %', v_got; end if;

  -- The student: not on Home, the open link is "Not available", not up next (H-3).
  perform set_config('request.jwt.claims', json_build_object('sub', v_s)::text, true);
  select count(*) into v_n from list_class_activities() where activity_id = a1;
  if v_n <> 0 then raise exception 'FAIL B11: hidden activity on Home'; end if;
  v_got := null;
  begin perform get_published_activity(a1); exception when others then v_got := sqlerrm; end;
  if v_got is distinct from 'Not available' then raise exception 'FAIL B12: open link gave %', v_got; end if;
  v_j := my_unit_tracker(v_k)->'units'->0;
  if v_j->'next'->>'title' is distinct from 'Second' then raise exception 'FAIL B13: up next while hidden: %', v_j->'next'; end if;
  -- H-8/H-9: the hidden original still names its skill; the unit keeps both rows.
  if jsonb_array_length(v_j->'rows') <> 2 then raise exception 'FAIL B14: rows while one hidden: %', v_j->'rows'; end if;

  -- H-9: hide the other too — the unit still returns its rows.
  perform set_config('request.jwt.claims', json_build_object('sub', v_t)::text, true);
  perform set_activity_hidden(a2, true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_s)::text, true);
  v_j := my_unit_tracker(v_k)->'units'->0;
  if v_j is null or jsonb_array_length(v_j->'rows') <> 2 then
    raise exception 'FAIL B15: a unit whose given activities are all hidden lost its rows: %', v_j;
  end if;
  if v_j->'next'->>'kind' = 'up_next' then raise exception 'FAIL B16: a hidden activity is up next: %', v_j->'next'; end if;

  -- H-5: publishing a hidden activity's draft keeps it hidden only when asked.
  perform set_config('request.jwt.claims', json_build_object('sub', v_t)::text, true);
  update activities set draft_content = '{"meta":{"unit":"Vfy117 unit"},"sections":[]}'::jsonb where id = a1;
  perform publish_activity(a1, true);
  if (select status from activities where id = a1) <> 'archived' then raise exception 'FAIL B17: keep-hidden publish showed it'; end if;
  if (select version_num from activity_versions where id = (select current_version_id from activities where id = a1)) <> 2 then
    raise exception 'FAIL B18: keep-hidden publish stored no new version';
  end if;

  -- H-4: Publish again shows the SAME version (no new one), audited.
  select current_version_id::text into v_status from activities where id = a1;
  perform set_activity_hidden(a1, false);
  if (select status from activities where id = a1) <> 'published' then raise exception 'FAIL B19: not shown again'; end if;
  if (select current_version_id::text from activities where id = a1) <> v_status then raise exception 'FAIL B20: version moved'; end if;
  if not exists (select 1 from audit_log where action = 'activity.unhide' and target_id = a1) then
    raise exception 'FAIL B21: no unhide audit row';
  end if;
  v_got := null;
  begin perform set_activity_hidden(a3, false); exception when others then v_got := sqlerrm; end;
  if v_got is distinct from 'not_hidden' then raise exception 'FAIL B22: un-hiding a draft gave %', v_got; end if;

  -- The one-argument publish (old callers) shows a hidden activity, as before.
  update activities set draft_content = '{"meta":{"unit":"Vfy117 unit"},"sections":[]}'::jsonb where id = a2;
  perform publish_activity(a2);
  if (select status from activities where id = a2) <> 'published' then raise exception 'FAIL B23: plain publish kept it hidden'; end if;

  perform set_config('request.jwt.claims', json_build_object('sub', v_s)::text, true);
  select count(*) into v_n from list_class_activities() where class_id = v_k;
  if v_n <> 2 then raise exception 'FAIL B24: % activities on Home after Publish again', v_n; end if;

  -- H-9: the DoL link never points at a hidden activity, and the row stays
  -- passable. a1 gets a version with a DoL section (a1 names its own skill).
  insert into activity_versions (activity_id, version_num, content, created_by)
  values (a1, 9, '{"sections":[{"id":"s1","dol":{}}]}'::jsonb, v_t) returning id into v1;
  update activities set current_version_id = v1 where id = a1;
  select dol_activity_id::text into v_got from unit_tracker_rows(v_k) where skill_id = 's.vfy117.a';
  if v_got is distinct from a1::text then raise exception 'FAIL B25: DoL link before hiding is % (fixture)', v_got; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', v_t)::text, true);
  perform set_activity_hidden(a1, true);
  select dol_activity_id::text, passable::text into v_got, v_status from unit_tracker_rows(v_k) where skill_id = 's.vfy117.a';
  if v_got is not null then raise exception 'FAIL B26: the DoL link points at a hidden activity'; end if;
  if v_status is distinct from 'true' then raise exception 'FAIL B27: the row stopped being passable (%)', v_status; end if;

  raise exception 'EXPECTED ROLLBACK >>> B-hide-round-trip: 30/30';
end
$vfy$;
