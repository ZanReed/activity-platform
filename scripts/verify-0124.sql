-- verify-0124.sql — never-practised skills in a review (migration 0124, C-208
-- answering B-264; docs/design/review-period.md → "As built — 0124"). Run with
-- `pnpm verify:auth --target live|local`. §A reads the catalog only; §B is a
-- self-fixturing EXPECTED-ROLLBACK block, so nothing persists (P7).
--
--   §A review_plan no longer reads mixed_new_skills_per_session; the daily
--      mixed_plan still does; review_plan stays service-only.
--   §B one student with twelve never-practised taught skills (n01 … n12),
--      one due skill (due) and one not yet due (pull), the daily cap at 2:
--      B1 (C-208 §1) the review takes every never-practised skill, two items
--         each, then the due and the pulled skill: 28 items at 36;
--      B2 (§2) order unchanged: at 12 items, the twelve new skills only; at
--         13, the due one joins; at 14, the pulled one;
--      B3 (§1) the daily block keeps its cap: mixed_plan takes 2 new skills;
--      B4 (§4) review_min_fill counts them: review_preview reports the student
--         not thin (28 ≥ ceil(0.67 × 33) = 23; under the cap it was 8);
--      B5 (§4) start_mixed_session plans the same 28, not thin;
--      B6 (§3) a never-practised item is a first retrieval, not pulled
--         forward: only `pull`'s items are early; two right on a skill →
--         step 1, due today + 3 (intervals 1, 3, …); wrong then a right
--         re-try (R1's one, also not early) → step 0, due today + 1; one
--         right and one wrong → step 0;
--      B7 stopping early: the next start leaves out the three skills
--         answered today, and the unreached new skills are still not early.
--
-- ⚠ ALSO RE-RUN after applying 0124: verify-0091 (its plan shapes include the
-- never-practised skill the cap used to leave out) and verify-0092.
--
-- Mutation-tested 2026-12-10, each red then green when restored: 0091's
-- review_plan put back (A, B1; and B4, B5 each with the checks before it
-- removed); the never-practised tier marked early (B6's early-keys check,
-- its re-try check and its step check each alone; B7 with B6's checks
-- removed); the daily plan given a cap of 6 (B3 — mixed_plan is not restated
-- here, so the mutation is to its settings). Comparisons are null-safe, so a
-- missing row or key fails rather than passing. §A reads the source text: a
-- later comment in review_plan naming the key would turn it red.

-- @section A-posture
-- @expect-rows
select 'review_plan_uncapped',
       position('mixed_new_skills_per_session' in
                (select prosrc from pg_proc where oid = 'review_plan(uuid, uuid, uuid, date, jsonb, integer, text, text[])'::regprocedure)) = 0,
       'review_plan no longer reads the daily new-skills cap (C-208 §1)';
select 'daily_plan_keeps_cap',
       position('mixed_new_skills_per_session' in
                (select prosrc from pg_proc where oid = 'mixed_plan(uuid, uuid, uuid, date, integer, jsonb, integer, text)'::regprocedure)) > 0,
       'mixed_plan still reads it (the daily block keeps 2)';
select 'review_plan_service_only',
       not has_function_privilege('authenticated', 'review_plan(uuid, uuid, uuid, date, jsonb, integer, text, text[])', 'execute')
       and not has_function_privilege('anon', 'review_plan(uuid, uuid, uuid, date, jsonb, integer, text, text[])', 'execute'),
       'create or replace kept 0091''s grants';

-- @section B-behavioral
-- @expect-error EXPECTED ROLLBACK
do $vfy$
declare
  v_rev    text := repeat('d', 64);
  v_set    jsonb := '{"mixed_step_intervals": [1, 3, 7, 14, 28], "mixed_wrong_drop": 1,
                      "mixed_items_per_session": 6, "mixed_max_discrimination": 1,
                      "mixed_new_skills_per_session": 2, "mixed_struggling_window": 5,
                      "mixed_struggling_min_right": 3,
                      "mixed_seconds_per_item": [60, 90],
                      "period_shapes": {"lengths": {
                        "50": [{"kind": "fluency", "minutes": [5, 5]}, {"kind": "hook", "minutes": [2, 3]},
                               {"kind": "activity", "minutes": "duration_min"}, {"kind": "mixed", "minutes": [8, 10]}]}},
                      "review_items_max": 36, "review_max_items_per_skill": 2,
                      "review_same_skill_min_gap": 5, "review_retry_after_wrong": 1,
                      "review_max_discrimination_share": 0.33, "review_pull_order": "elapsed_share",
                      "review_pulled_step_up": false, "review_pulled_moves_due": false,
                      "review_min_fill": 0.67, "review_focus_share": 0.6}'::jsonb;
  v_zone   text := 'Pacific/Auckland';
  v_today  date;
  v_t      uuid := gen_random_uuid();
  v_o      uuid := gen_random_uuid();
  v_s1     uuid := gen_random_uuid();
  v_k      uuid;
  v_id     uuid;
  v_ver    uuid;
  v_sess   uuid;
  v_i      integer;
  v_seq    integer;
  v_r      integer;
  v_key    text;
  v_right  text;
  v_wrong  text;
  v_got    text;
  v_res    jsonb;
  v_st     record;
  v_table  jsonb := '{"columns": ["x"], "rows": [[1], [2], [3]], "total": 3}'::jsonb;
  n        integer := 0;
begin
  v_today := (now() at time zone v_zone)::date;

  insert into auth.users (id, email, raw_user_meta_data)
  select u, 'vfy0124-' || o || '@vfy0124.example', '{}'::jsonb
    from unnest(array[v_t, v_o, v_s1]) with ordinality x(u, o);
  update users set role = 'teacher' where id in (v_t, v_o);
  update users set role = 'student' where id = v_s1;
  update users set timezone = v_zone where id = v_t;
  insert into classes (teacher_id, name, age_assertion_by, assertion_text_version, school_year_ends_on)
  values (v_t, 'vfy 0124', v_t, 'vfy', current_date + 100) returning id into v_k;
  insert into class_members (class_id, student_id) values (v_k, v_s1);

  -- Fourteen skills (n01 … n12, due, pull), two templates each, all checked
  -- by s1 60 days ago, so all taught before today.
  for v_i in 1..14 loop
    v_key := 'skill.vfy0124.' || case v_i when 13 then 'due' when 14 then 'pull'
                                      else 'n' || lpad(v_i::text, 2, '0') end;
    insert into activities (owner_id, title, slug, status, source_path, primary_skill)
    values (v_o, 'vfy ' || v_i, 'vfy-0124-' || v_i, 'published', 'p/' || lpad(v_i::text, 2, '0') || '.md', v_key)
    returning id into v_id;
    insert into activity_versions (activity_id, version_num, content, created_by)
    values (v_id, 1, '{"sections": [], "meta": {}}'::jsonb, v_o) returning id into v_ver;
    update activities set current_version_id = v_ver where id = v_id;
    insert into class_activities (class_id, activity_id, added_by) values (v_k, v_id, v_t);
    insert into section_checks (student_id, activity_id, activity_version_id, section_id,
                                attempt_number, responses, verdicts, created_at)
    values (v_s1, v_id, v_ver, 's1', 1, '{}', '{}', now() - interval '60 days');
    insert into practice_item (owner_id, item_id, bank_path, role, skill_id, chain_id,
                               discriminates, status, position, document, seed_spec,
                               value_table, fingerprint, retired_at)
    select v_o, 'vfy0124-' || v_i || '#' || t, 'banks/vfy/x.md', 'skill', v_key,
           'chain.vfy0124', '{}', 'ratified', o::integer, '{"t":"x"}', '{}', v_table, repeat('7', 64), null
      from unnest(array['one', 'two']) with ordinality x(t, o);
  end loop;

  perform sync_mixed_settings(jsonb_build_object('revision', v_rev, 'graph_version', 'vfy',
                                                 'settings', v_set), true);
  update mixed_settings_revision set mirrored_at = '2999-01-01' where revision = v_rev;

  -- `due`: right on days −10 and −9 → step 2, due −2 (a due skill).
  -- `pull`: right on day −2 → step 1, due +1 (pulled forward in a review).
  for v_key, v_i in select * from (values ('due', 10), ('due', 9), ('pull', 2)) h(k, d) loop
    insert into mixed_sessions (id, class_id, student_id, practice_day, ordinal, revision, graded,
                                planned, keep_until, started_at, finished_at)
    values (gen_random_uuid(), v_k, v_s1, v_today - v_i, 1, v_rev, false, 1, current_date + 100,
            now() - interval '1 hour', now() - interval '1 hour')
    returning id into v_sess;
    insert into practice_item_revision (owner_id, item_id, fingerprint, document)
    values (v_o, 'vfy0124-' || v_key || '#one', repeat('0', 64), '{}') on conflict do nothing;
    insert into mixed_session_items (session_id, seq, student_id, kind, bank_key, owner_id,
                                     item_id, fingerprint, row_index, row_values, early)
    values (v_sess, 1, v_s1, 'skill', 'skill.vfy0124.' || v_key, v_o, 'vfy0124-' || v_key || '#one',
            repeat('0', 64), 0, '{}', false);
    insert into mixed_attempts (session_id, seq, student_id, class_id, practice_day, kind,
                                bank_key, correct, skipped, early)
    values (v_sess, 1, v_s1, v_k, v_today - v_i, 'skill', 'skill.vfy0124.' || v_key, true, false, false);
  end loop;
  select * into v_st from mixed_steps(v_k, v_s1, array[1, 3, 7, 14, 28], 1)
   where bank_key = 'skill.vfy0124.due';
  if v_st.step is distinct from 2 or not v_st.due_on <= v_today then
    raise exception 'FAIL precondition: due is step %, due %', v_st.step, v_st.due_on;
  end if;
  select * into v_st from mixed_steps(v_k, v_s1, array[1, 3, 7, 14, 28], 1)
   where bank_key = 'skill.vfy0124.pull';
  if v_st.step is distinct from 1 or not v_st.due_on > v_today then
    raise exception 'FAIL precondition: pull is step %, due %', v_st.step, v_st.due_on;
  end if;

  -- B1 every never-practised skill, two items each, then due and pull
  select count(*), count(distinct bank_key) filter (where bank_key like 'skill.vfy0124.n%'),
         bool_and(c = 2)
    into v_i, v_r, v_got
    from (select p.bank_key, count(*) over (partition by p.bank_key) as c
            from review_plan(v_k, v_s1, gen_random_uuid(), v_today, v_set, 36, v_zone, '{}') p) x;
  if v_i is distinct from 28 or v_r is distinct from 12 or v_got is distinct from 'true' then
    raise exception 'FAIL B1: % items, % new skills, two each %', v_i, v_r, v_got;
  end if;
  n := n + 1;

  -- B2 never-practised, then due, then pulled: at 12, 13 and 14 items the
  -- keys outside the new skills are none, due, then due and pull (pass 1
  -- takes one item a key, in priority order)
  for v_i in 12..14 loop
    select coalesce(string_agg(right(p.bank_key, 4), ',' order by p.bank_key), '') into v_got
      from review_plan(v_k, v_s1, gen_random_uuid(), v_today, v_set, v_i, v_zone, '{}') p
     where p.bank_key not like 'skill.vfy0124.n%';
    if v_got is distinct from (array['', '.due', '.due,pull'])[v_i - 11] then
      raise exception 'FAIL B2: at % items the other keys were "%"', v_i, v_got;
    end if;
  end loop;
  n := n + 1;

  -- B3 the daily block keeps mixed_new_skills_per_session (2)
  select count(distinct p.bank_key) into v_i
    from mixed_plan(v_k, v_s1, gen_random_uuid(), v_today, 1, v_set, 6, v_zone) p
   where p.bank_key like 'skill.vfy0124.n%';
  if v_i is distinct from 2 then raise exception 'FAIL B3: the daily plan took % new skills (want 2)', v_i; end if;
  n := n + 1;

  -- B4 the estimate counts them: 28 ≥ ceil(0.67 × 33) = 23, so not thin
  perform set_config('request.jwt.claims', json_build_object('sub', v_t)::text, true);
  v_res := review_preview(v_k, false, v_today);
  if (v_res->>'capacity')::integer is distinct from 33 or (v_res->>'students')::integer is distinct from 1
     or (v_res->>'thin')::integer is distinct from 0 then
    raise exception 'FAIL B4: review_preview gave %', v_res - 'chains';
  end if;
  n := n + 1;

  -- B5 the student's start plans the same review, not thin
  perform set_mixed_practice(v_k, true);
  perform set_class_review(v_k, v_today, true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_s1)::text, true);
  v_res := start_mixed_session(v_k, true);
  if v_res->>'state' is distinct from 'started' or (v_res->>'review')::boolean is not true
     or (v_res->>'thin')::boolean is not false then
    raise exception 'FAIL B5: start gave %', v_res - 'session';
  end if;
  v_sess := (v_res->'session'->>'session_id')::uuid;
  if (select planned from mixed_sessions where id = v_sess) is distinct from 28 then
    raise exception 'FAIL B5: planned % (want 28)', (select planned from mixed_sessions where id = v_sess);
  end if;
  n := n + 1;

  -- B6 first retrievals, not pulled forward (C-208 §3)
  select string_agg(distinct right(bank_key, 4), ',') into v_got
    from mixed_session_items where session_id = v_sess and early;
  if v_got is distinct from 'pull' then
    raise exception 'FAIL B6: the early keys were % (want pull only)', v_got;
  end if;
  v_right := 'skill.vfy0124.n01';
  v_wrong := 'skill.vfy0124.n02';
  v_key   := 'skill.vfy0124.n03';
  -- both of v_right's items right
  for v_seq in select seq from mixed_session_items
                where session_id = v_sess and bank_key = v_right order by seq loop
    perform record_mixed_attempt(v_s1, v_sess, v_seq, true, false, '{}', '{}');
  end loop;
  -- v_wrong's first item wrong: one re-try, not early; then right on it
  select seq into v_seq from mixed_session_items
   where session_id = v_sess and bank_key = v_wrong order by seq limit 1;
  v_res := record_mixed_attempt(v_s1, v_sess, v_seq, false, false, '{}', '{}');
  v_r := (v_res->>'retry_seq')::integer;
  if v_r is null or (select early from mixed_session_items where session_id = v_sess and seq = v_r) then
    raise exception 'FAIL B6: the wrong first try gave %', v_res;
  end if;
  perform record_mixed_attempt(v_s1, v_sess, v_r, true, false, '{}', '{}');
  -- v_key: its first item right, its second wrong
  for v_seq, v_i in select seq, row_number() over (order by seq) from mixed_session_items
                     where session_id = v_sess and bank_key = v_key and retry_of is null loop
    perform record_mixed_attempt(v_s1, v_sess, v_seq, v_i = 1, false, '{}', '{}');
  end loop;
  select * into v_st from mixed_steps(v_k, v_s1, array[1, 3, 7, 14, 28], 1) where bank_key = v_right;
  if v_st.step is distinct from 1 or v_st.last_day is distinct from v_today
     or v_st.due_on is distinct from v_today + 3 then
    raise exception 'FAIL B6: right → step %, from %, due % (want 1, today, today + 3)',
      v_st.step, v_st.last_day, v_st.due_on;
  end if;
  select * into v_st from mixed_steps(v_k, v_s1, array[1, 3, 7, 14, 28], 1) where bank_key = v_wrong;
  if v_st.step is distinct from 0 or v_st.last_day is distinct from v_today
     or v_st.due_on is distinct from v_today + 1 then
    raise exception 'FAIL B6: wrong → step %, from %, due % (want 0, today, today + 1)',
      v_st.step, v_st.last_day, v_st.due_on;
  end if;
  select * into v_st from mixed_steps(v_k, v_s1, array[1, 3, 7, 14, 28], 1) where bank_key = v_key;
  if v_st.step is distinct from 0 or v_st.last_day is distinct from v_today then
    raise exception 'FAIL B6: right then wrong → step %, from % (want 0, today)', v_st.step, v_st.last_day;
  end if;
  n := n + 1;

  -- B7 stopping early: finish now, start again. The three skills answered
  -- today are left out; the unreached new skills come back, still not early.
  perform finish_mixed_session(v_sess);
  v_res := start_mixed_session(v_k, true);
  if v_res->>'state' is distinct from 'started' or (v_res->>'review')::boolean is not true then
    raise exception 'FAIL B7: the restart gave %', v_res - 'session';
  end if;
  v_sess := (v_res->'session'->>'session_id')::uuid;
  if exists (select 1 from mixed_session_items where session_id = v_sess
              and bank_key in (v_right, v_wrong, v_key))
     or (select count(distinct bank_key) from mixed_session_items
          where session_id = v_sess and bank_key like 'skill.vfy0124.n%' and not early) is distinct from 9
     or exists (select 1 from mixed_session_items where session_id = v_sess
                 and bank_key like 'skill.vfy0124.n%' and early) then
    raise exception 'FAIL B7: the restart re-served an answered skill, or lost or pulled a new one';
  end if;
  n := n + 1;

  raise exception 'EXPECTED ROLLBACK >>> B-behavioral: %/7', n;
end
$vfy$;
