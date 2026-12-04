-- verify-0115.sql — released feedback carries each criterion's rubric label
-- and description, read from the GRADED version (migration 0115; docs/HISTORY.md
-- → "S9 left FIVE MORE ORPHAN CLASSES", the RubricCriterion.description line).
-- Run with `pnpm verify:auth --target live|local --only verify-0115`.
--
--   §A — posture (catalog only, runs on live): 0034's grant stanza holds, the
--        function is still a pinned-path definer, and the body reads the
--        rubric text by two `->>` reads only.
--   §B — behaviour (self-fixturing EXPECTED-ROLLBACK block, local only):
--        (a) nothing before release; label + description after;
--        (b) another student reads nothing;
--        (c) the result's keys are exactly the stored ones plus label and
--            description, and a secret planted in the version's answer key,
--            solution and another block appears nowhere in the result;
--        (d) a grade written the OLD way (criteria without label, inserted
--            as 0034–0096 stored them) gets them too, and its stored row is
--            not rewritten;
--        (+) the GRADED version's text, not the latest version's; a criterion
--            not on the rubric and a criterion with no description degrade to
--            no key, never an error.

-- @section A-posture
-- @expect-rows
select 'grant_stanza_matches_0034',
       not has_function_privilege('anon', 'get_my_released_feedback(uuid)', 'execute')
       and has_function_privilege('authenticated', 'get_my_released_feedback(uuid)', 'execute')
       and has_function_privilege('service_role', 'get_my_released_feedback(uuid)', 'execute')
       and not exists (select 1 from pg_proc p, aclexplode(p.proacl) a
                        where p.proname = 'get_my_released_feedback' and a.grantee = 0),
       'no PUBLIC or anon EXECUTE; authenticated and service_role keep it';
select 'definer_pinned_path',
       exists (select 1 from pg_proc p
                where p.proname = 'get_my_released_feedback'
                  and p.prosecdef and p.proconfig @> array['search_path=public']),
       'SECURITY DEFINER with search_path pinned, as 0034/0096 left it';
select 'reads_two_rubric_fields_only',
       (select pg_get_functiondef(p.oid) like '%rc->>''label'' as label, rc->>''description'' as description%'
               and pg_get_functiondef(p.oid) not like '%rc ||%'
               and pg_get_functiondef(p.oid) not like '%|| rc%'
          from pg_proc p where p.proname = 'get_my_released_feedback'),
       'the rubric line is read as two text fields, never returned whole';

-- @section B-behavioral
-- @local-only (builds a teacher, two students, an activity and grades)
-- @expect-error EXPECTED ROLLBACK
do $vfy$
declare
  v_teacher  uuid := gen_random_uuid();
  v_student  uuid := gen_random_uuid();
  v_peer     uuid := gen_random_uuid();
  v_activity uuid;
  v_v1       uuid;
  v_v2       uuid;
  v_check    uuid;
  v_check2   uuid;
  v_sa       uuid := gen_random_uuid();   -- short answer, graded via the RPC
  v_es       uuid := gen_random_uuid();   -- essay, graded the OLD way
  v_c1       uuid := gen_random_uuid();   -- label + description
  v_c2       uuid := gen_random_uuid();   -- label, no description
  v_c3       uuid := gen_random_uuid();   -- on the essay's rubric
  v_ghost    uuid := gen_random_uuid();   -- in a stored grade, not on the rubric
  v_secret   text := 'VFY0115-SECRET-ANSWER';
  v_doc      text := $doc$
    {"schemaVersion": 2,
     "meta": {"title": "vfy 0115"},
     "sections": [
       {"id": "sec-1", "rows": [{"id": "%1$s", "columns": [{"id": "%2$s", "blocks": [
          {"id": "%3$s", "type": "short_answer",
           "prompt": [{"type": "text", "text": "Explain."}],
           "answer": [{"type": "text", "text": "%9$s"}],
           "solution": [{"type": "text", "text": "%9$s solution"}],
           "rubric": {"criteria": [
             {"id": "%5$s", "label": "%10$sUses the data", "maxPoints": 2, "description": "Quotes both numbers."},
             {"id": "%6$s", "label": "%10$sConcludes", "maxPoints": 1}]}},
          {"id": "%4$s", "type": "essay",
           "prompt": [{"type": "text", "text": "Discuss."}],
           "rubric": {"criteria": [
             {"id": "%7$s", "label": "%10$sArgument", "maxPoints": 3, "description": "Takes a side."}]}},
          {"id": "%8$s", "type": "fill_in_blank",
           "content": [{"type": "blank", "id": "%11$s", "answer": "%9$s"}]}
       ]}]}]}
     ]}
    $doc$;
  v_row      record;
  v_cnt      int;
  v_crit     jsonb;
  v_keys     text[];
  n          integer := 0;
begin
  insert into auth.users (id, email, raw_user_meta_data)
  values (v_teacher, 'vfy0115-t@vfy0115.example', '{}'::jsonb),
         (v_student, 'vfy0115-s@vfy0115.example', '{}'::jsonb),
         (v_peer,    'vfy0115-p@vfy0115.example', '{}'::jsonb);
  update users set role = 'teacher' where id = v_teacher;
  update users set role = 'student' where id in (v_student, v_peer);

  insert into activities (owner_id, title, slug, status)
  values (v_teacher, 'vfy 0115', 'vfy-0115', 'published') returning id into v_activity;
  -- v1 is the version the student is graded on; v2, published later, renames
  -- the same criterion ids (a stale label must not come from the latest).
  insert into activity_versions (activity_id, version_num, content, created_by)
  values (v_activity, 1, format(v_doc, gen_random_uuid(), gen_random_uuid(), v_sa, v_es, v_c1, v_c2,
                                v_c3, gen_random_uuid(), v_secret, '', gen_random_uuid())::jsonb, v_teacher)
  returning id into v_v1;
  insert into activity_versions (activity_id, version_num, content, created_by)
  values (v_activity, 2, format(v_doc, gen_random_uuid(), gen_random_uuid(), v_sa, v_es, v_c1, v_c2,
                                v_c3, gen_random_uuid(), v_secret, 'V2 ', gen_random_uuid())::jsonb, v_teacher)
  returning id into v_v2;
  update activities set current_version_id = v_v2 where id = v_activity;

  insert into section_checks
    (student_id, activity_id, activity_version_id, section_id, attempt_number, responses, verdicts)
  values (v_student, v_activity, v_v1, 'sec-1', 1,
          jsonb_build_object('freeText', jsonb_build_object(v_sa::text, 'mine', v_es::text, 'essay')),
          '{}'::jsonb)
  returning id into v_check;

  -- The short answer, graded through the RPC (c1 with feedback, c2 without).
  perform set_config('request.jwt.claims', json_build_object('sub', v_teacher)::text, true);
  perform upsert_check_grade(v_check, v_sa, jsonb_build_array(
    jsonb_build_object('criterionId', v_c1, 'earned', 2, 'feedback', 'Both numbers, yes.'),
    jsonb_build_object('criterionId', v_c2, 'earned', 0)), 'Nearly.');
  -- (d) The essay, graded the OLD way: the row as 0034–0096 stored it, plus a
  -- criterion the rubric no longer has (degrade, never error).
  insert into check_grades (check_id, block_id, criteria, general_feedback, graded_by)
  values (v_check, v_es, jsonb_build_array(
    jsonb_build_object('criterionId', v_c3, 'earned', 1, 'maxPoints', 3),
    jsonb_build_object('criterionId', v_ghost, 'earned', 0, 'maxPoints', 1)), 'Old.', v_teacher);

  -- (a) before release: nothing.
  perform set_config('request.jwt.claims', json_build_object('sub', v_student)::text, true);
  select count(*) into v_cnt from get_my_released_feedback(v_activity);
  if v_cnt <> 0 then raise exception 'FAIL a: unreleased feedback reached the student (% rows)', v_cnt; end if;
  n := n + 1;

  perform set_config('request.jwt.claims', json_build_object('sub', v_teacher)::text, true);
  perform release_check_grades(v_activity, v_student);

  -- (a) after release: the graded version's label + description.
  perform set_config('request.jwt.claims', json_build_object('sub', v_student)::text, true);
  select * into v_row from get_my_released_feedback(v_activity) where block_id = v_sa;
  if v_row.block_id is null then raise exception 'FAIL a: no released row for the short answer'; end if;
  v_crit := (select c from jsonb_array_elements(v_row.criteria) c where c->>'criterionId' = v_c1::text);
  if v_crit->>'label' is distinct from 'Uses the data' or v_crit->>'description' is distinct from 'Quotes both numbers.' then
    raise exception 'FAIL a: c1 came back as %', v_crit;
  end if;
  n := n + 1;

  -- (+) the GRADED version's text, not the latest (v2 prefixes "V2 ").
  if exists (select 1 from jsonb_array_elements(v_row.criteria) c where c->>'label' like 'V2 %') then
    raise exception 'FAIL: a label came from the latest version, not the graded one';
  end if;
  n := n + 1;

  -- (c) exact keys, in stored order; no description key where none exists.
  select array_agg(k order by k) into v_keys from jsonb_object_keys(v_crit) k;
  if v_keys <> array['criterionId', 'description', 'earned', 'feedback', 'label', 'maxPoints'] then
    raise exception 'FAIL c: c1 keys are %', v_keys;
  end if;
  v_crit := v_row.criteria->1;
  select array_agg(k order by k) into v_keys from jsonb_object_keys(v_crit) k;
  if v_crit->>'criterionId' <> v_c2::text
     or v_keys <> array['criterionId', 'earned', 'feedback', 'label', 'maxPoints'] then
    raise exception 'FAIL c: c2 (second, no description) came back as %', v_crit;
  end if;
  n := n + 1;

  -- (c) nothing else from the document: the planted secret (in the answer,
  -- the solution and another block's blank) appears nowhere in any row.
  if exists (select 1 from get_my_released_feedback(v_activity) f
              where row_to_json(f)::text like '%' || v_secret || '%') then
    raise exception 'FAIL c: document content beyond the rubric text reached the result';
  end if;
  n := n + 1;

  -- (d) the OLD-shape grade: enriched at read time; the ghost degrades.
  select * into v_row from get_my_released_feedback(v_activity) where block_id = v_es;
  if v_row.criteria->0->>'label' is distinct from 'Argument'
     or v_row.criteria->0->>'description' is distinct from 'Takes a side.' then
    raise exception 'FAIL d: the old-shape grade came back as %', v_row.criteria;
  end if;
  select array_agg(k order by k) into v_keys from jsonb_object_keys(v_row.criteria->1) k;
  if v_keys <> array['criterionId', 'earned', 'maxPoints'] then
    raise exception 'FAIL d: a criterion not on the rubric came back as %', v_row.criteria->1;
  end if;
  if exists (select 1 from check_grades
              where check_id = v_check and block_id = v_es and criteria::text like '%label%') then
    raise exception 'FAIL d: the stored grade was rewritten (it must stay as stored)';
  end if;
  n := n + 1;

  -- (b) another student reads nothing.
  perform set_config('request.jwt.claims', json_build_object('sub', v_peer)::text, true);
  select count(*) into v_cnt from get_my_released_feedback(v_activity);
  if v_cnt <> 0 then raise exception 'FAIL b: another student read % rows', v_cnt; end if;
  n := n + 1;

  raise exception 'EXPECTED ROLLBACK (% checks passed)', n;
end
$vfy$;
