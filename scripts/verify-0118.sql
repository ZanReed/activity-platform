-- verify-0118.sql — the teacher's per-student tracker grid and the one status
-- helper both trackers read (migration 0118, UT-10;
-- docs/design/per-student-tracker-grid.md TG-1, TG-2, TG-6, TG-11, TG-15).
-- Run with `pnpm verify:auth --target live|local`. §A reads the catalog only;
-- §B–§C are self-fixturing EXPECTED-ROLLBACK blocks, so nothing persists (P7).
--
-- TG-2: the grid and the student page both read tracker_statuses, so comparing
-- them only proves the helper agrees with itself. §B therefore asserts the
-- EXPECTED cell for every (student, unit, owner, skill), written out by hand,
-- in BOTH reads. Its fixture holds every code (P Q S L N), two students who
-- differ on the same skill (no leakage across students), two owners sharing a
-- skill id in two units (the owner match on "taught"), one student stuck
-- through video pause tries and one through mixed practice, a DoL that makes
-- one unit's next step a check (unit two must not inherit it), a harder note,
-- a settings change that flips a cell, and a removed student (never shown).
--
-- Mutation-tested 2026-12-09, each red then green when restored: stuck and
-- taught swapped in the precedence (B1); the owner match dropped from "taught"
-- (B1, unit two); dol_pass joined without the student (B1); the unit loop not
-- resetting its next step between units (B2); the window hard-coded to 5 (B5).

-- @section A-catalog-posture
-- @expect-rows
select 'grid_rpc_posture',
       (select p.prosecdef from pg_proc p where p.oid = 'class_tracker_grid(uuid)'::regprocedure)
       and has_function_privilege('authenticated', 'class_tracker_grid(uuid)', 'execute')
       and not has_function_privilege('anon', 'class_tracker_grid(uuid)', 'execute'),
       '0118: class_tracker_grid is a definer read for signed-in callers only';
select 'helpers_have_no_client_grant',
       not has_function_privilege('authenticated', 'tracker_statuses(uuid,uuid)', 'execute')
       and not has_function_privilege('anon', 'tracker_statuses(uuid,uuid)', 'execute')
       and not has_function_privilege('authenticated',
             'tracker_unit_entry(uuid,uuid,text,uuid,jsonb,jsonb,integer,integer)', 'execute')
       and not has_function_privilege('anon',
             'tracker_unit_entry(uuid,uuid,text,uuid,jsonb,jsonb,integer,integer)', 'execute'),
       'tracker_statuses and tracker_unit_entry trust their caller, so no client may call them';
select 'definers_pin_search_path',
       (select bool_and(p.prosecdef and p.proconfig @> array['search_path=public'])
          from pg_proc p join pg_namespace n on n.oid = p.pronamespace and n.nspname = 'public'
         where p.proname in ('tracker_statuses', 'tracker_unit_entry', 'class_tracker_grid',
                             'my_unit_tracker', 'mixed_recent')),
       'every function 0118 creates or restates is a definer with search_path pinned to public';

-- @section B-expected-cells
-- @expect-error EXPECTED ROLLBACK
do $vfy$
declare
  v_t  uuid := gen_random_uuid();   -- class teacher, owner of unit one
  v_o  uuid := gen_random_uuid();   -- second owner, unit two
  v_t3 uuid := gen_random_uuid();   -- a teacher of another class
  v_a  uuid := gen_random_uuid();   -- "Aroha"
  v_b  uuid := gen_random_uuid();   -- "Ben"
  v_c  uuid := gen_random_uuid();   -- "Cara"
  v_r  uuid := gen_random_uuid();   -- removed from the class
  v_k  uuid; v_k3 uuid; v_kd uuid; v_ke uuid;
  a1 uuid; a2 uuid; a3 uuid; o1 uuid; c1 uuid;
  v1 uuid; v2 uuid; v3 uuid; vo uuid; vc uuid;
  v_plain jsonb := '{"schemaVersion": 2, "meta": {}, "sections": [{"id": "s1", "rows": []}]}';
  -- One's DoL grants s1 (its only part, so its final part): unit one's s1 is passable.
  v_dol jsonb := '{"schemaVersion": 2, "meta": {}, "sections": [
                   {"id": "dol-sec", "isCheckpoint": true, "rows": [], "dol": {"skills": ["s.vfy118.s1"]}}]}';
  v_sess uuid;
  v_g jsonb;
  v_page jsonb;
  v_got text;
  v_codes text;
  v_s uuid;
  v_expect jsonb;
  i integer;
begin
  insert into auth.users (id, email, raw_user_meta_data)
  select u, 'vfy0118-' || o || '@vfy0118.example', '{}'::jsonb
    from unnest(array[v_t, v_o, v_t3, v_a, v_b, v_c, v_r]) with ordinality x(u, o);
  update users set role = 'teacher', timezone = 'UTC' where id in (v_t, v_o, v_t3);
  update users set role = 'student' where id in (v_a, v_b, v_c, v_r);
  update users set display_name = 'Aroha' where id = v_a;
  update users set display_name = 'ben'   where id = v_b;   -- lower-case: the order is case-blind
  update users set display_name = 'Cara'  where id = v_c;
  update users set display_name = 'Ana'   where id = v_r;   -- would sort first if shown

  insert into classes (teacher_id, name, age_assertion_by, assertion_text_version, school_year_ends_on)
  values (v_t, 'vfy 0118', v_t, 'vfy', current_date + 100) returning id into v_k;
  insert into classes (teacher_id, name, age_assertion_by, assertion_text_version, school_year_ends_on)
  values (v_t3, 'vfy 0118 other', v_t3, 'vfy', current_date + 100) returning id into v_k3;
  insert into class_members (class_id, student_id) values (v_k, v_a), (v_k, v_b), (v_k, v_c), (v_k, v_r);
  update class_members set removed_at = now() where class_id = v_k and student_id = v_r;

  -- Production struggling values, newest on purpose (window 5, min right 3).
  insert into mixed_settings_revision (revision, graph_version, settings, mirrored_at)
  values (repeat('8', 64), 'vfy', '{"mixed_step_intervals": [1, 3, 7, 14, 28], "mixed_wrong_drop": 1,
    "mixed_items_per_session": 6, "mixed_max_discrimination": 1, "mixed_new_skills_per_session": 2,
    "mixed_struggling_window": 5, "mixed_struggling_min_right": 3}'::jsonb, '2999-01-01');

  -- Unit one (owner t): s1, s2, s3 in teaching order.
  insert into activities (owner_id, title, slug, status, source_path, primary_skill, unit)
  values (v_t, 'One', 'vfy118-1', 'published', 'c/01.md', 's.vfy118.s1', 'Vfy118 one') returning id into a1;
  insert into activities (owner_id, title, slug, status, source_path, primary_skill, unit)
  values (v_t, 'Two', 'vfy118-2', 'published', 'c/02.md', 's.vfy118.s2', 'Vfy118 one') returning id into a2;
  insert into activities (owner_id, title, slug, status, source_path, primary_skill, unit)
  values (v_t, 'Three', 'vfy118-3', 'published', 'c/03.md', 's.vfy118.s3', 'Vfy118 one') returning id into a3;
  -- Unit two (owner o) has the SAME skill id s1; the class holds t's Bank copy of it.
  insert into activities (owner_id, title, slug, status, source_path, primary_skill, unit)
  values (v_o, 'Other one', 'vfy118-o1', 'published', 'd/01.md', 's.vfy118.s1', 'Vfy118 two') returning id into o1;
  insert into activities (owner_id, title, slug, status, copied_from_activity_id)
  values (v_t, 'Other one (copy)', 'vfy118-c1', 'published', o1) returning id into c1;

  insert into activity_versions (activity_id, version_num, content, created_by) values (a1, 1, v_dol, v_t) returning id into v1;
  insert into activity_versions (activity_id, version_num, content, created_by) values (a2, 1, v_plain, v_t) returning id into v2;
  insert into activity_versions (activity_id, version_num, content, created_by) values (a3, 1, v_plain, v_t) returning id into v3;
  insert into activity_versions (activity_id, version_num, content, created_by) values (o1, 1, v_plain, v_o) returning id into vo;
  insert into activity_versions (activity_id, version_num, content, created_by) values (c1, 1, v_plain, v_t) returning id into vc;
  update activities set current_version_id = v1 where id = a1;
  update activities set current_version_id = v2 where id = a2;
  update activities set current_version_id = v3 where id = a3;
  update activities set current_version_id = vo where id = o1;
  update activities set current_version_id = vc where id = c1;
  insert into class_activities (class_id, activity_id, added_by)
  select v_k, a, v_t from unnest(array[a1, a2, a3, c1]) a;

  -- A ratified P template for s3 (t's bank): a pass on s3 unlocks harder questions.
  insert into practice_item (owner_id, item_id, bank_path, role, skill_id, chain_id, status, position,
                             document, seed_spec, value_table, fingerprint, tier)
  values (v_t, 'vfy118#p3', 'banks/c/s3.md', 'skill', 's.vfy118.s3', 'chain.vfy118', 'ratified', 0,
          '{"sections":[]}'::jsonb, '{"drawn":[],"derived":[],"where":[]}'::jsonb,
          '{"columns":["a"],"rows":[[1]],"total":1}'::jsonb, repeat('a', 64), 'P');
  insert into practice_item_revision (owner_id, item_id, fingerprint, document)
  values (v_t, 'vfy118#p3', repeat('0', 64), '{}') on conflict do nothing;

  -- Aroha: checked One (taught s1 for OWNER t only; its DoL is untried, so her
  -- unit-one next step is that check) and Two; stuck on s2 through three wrong
  -- PAUSE tries; passed s3.
  insert into section_checks (student_id, activity_id, activity_version_id, section_id, attempt_number, responses, verdicts)
  values (v_a, a1, v1, 's1', 1, '{}', '{}'), (v_a, a2, v2, 's1', 1, '{}', '{}');
  insert into video_pause_tries (student_id, activity_version_id, block_id, skill_id, correct, saved_at)
  select v_a, v2, gen_random_uuid(), 's.vfy118.s2', false, now() - make_interval(hours => g)
    from generate_series(1, 3) g;
  insert into dol_pass (student_id, skill_id, source) values (v_a, 's.vfy118.s3', 'auto');
  -- Ben: checked Two only (taught s2, NOT stuck: differs from Aroha on s2);
  -- passed s1 (shows in BOTH units: a pass is per skill, UT-1); passed s3 AND
  -- stuck on it in MIXED PRACTICE (three wrong first tries; TG-15's Q).
  insert into section_checks (student_id, activity_id, activity_version_id, section_id, attempt_number, responses, verdicts)
  values (v_b, a2, v2, 's1', 1, '{}', '{}');
  insert into dol_pass (student_id, skill_id, source) values (v_b, 's.vfy118.s1', 'auto'), (v_b, 's.vfy118.s3', 'auto');
  for i in 1..3 loop
    insert into mixed_sessions (class_id, student_id, practice_day, ordinal, revision, graded, planned, keep_until)
    values (v_k, v_b, current_date - i, 1, repeat('8', 64), false, 1, current_date + 100) returning id into v_sess;
    insert into mixed_session_items (session_id, seq, student_id, kind, bank_key, owner_id, item_id, fingerprint, row_index, row_values)
    values (v_sess, 1, v_b, 'skill', 's.vfy118.s3', v_t, 'vfy118#p3', repeat('0', 64), 0, '{}');
    insert into mixed_attempts (session_id, seq, student_id, class_id, practice_day, kind, bank_key, correct, skipped, saved_at)
    values (v_sess, 1, v_b, v_k, current_date - i, 'skill', 's.vfy118.s3', false, false, now() - make_interval(days => i));
  end loop;
  -- Cara: two wrong pause tries on s3, one short of stuck at window 5 / min 3
  -- (B5 flips her by changing the settings). The removed student: a pass and a
  -- check that must not show.
  insert into video_pause_tries (student_id, activity_version_id, block_id, skill_id, correct, saved_at)
  select v_c, v3, gen_random_uuid(), 's.vfy118.s3', false, now() - make_interval(hours => g)
    from generate_series(1, 2) g;
  insert into dol_pass (student_id, skill_id, source) values (v_r, 's.vfy118.s2', 'auto');
  insert into section_checks (student_id, activity_id, activity_version_id, section_id, attempt_number, responses, verdicts)
  values (v_r, a1, v1, 's1', 1, '{}', '{}');

  -- ---- B1: the grid, absolute ------------------------------------------------
  perform set_config('request.jwt.claims', json_build_object('sub', v_t)::text, true);
  v_g := class_tracker_grid(v_k);
  if (select jsonb_agg(s->>'name' order by o) from jsonb_array_elements(v_g->'students') with ordinality x(s, o))
     <> '["Aroha", "ben", "Cara"]'::jsonb then
    raise exception 'FAIL B1: students %', v_g->'students';
  end if;
  if jsonb_array_length(v_g->'units') <> 2
     or v_g->'units'->0->>'unit' <> 'Vfy118 one' or (v_g->'units'->0->>'owner_id')::uuid <> v_t
     or v_g->'units'->1->>'unit' <> 'Vfy118 two' or (v_g->'units'->1->>'owner_id')::uuid <> v_o then
    raise exception 'FAIL B1: units %', v_g->'units';
  end if;
  if (select jsonb_agg(r->>'skill_id' order by o) from jsonb_array_elements(v_g->'units'->0->'rows') with ordinality x(r, o))
     <> '["s.vfy118.s1", "s.vfy118.s2", "s.vfy118.s3"]'::jsonb
     or (select jsonb_agg(r->>'skill_id') from jsonb_array_elements(v_g->'units'->1->'rows') r)
     <> '["s.vfy118.s1"]'::jsonb then
    raise exception 'FAIL B1: rows %', v_g->'units';
  end if;
  -- Columns s1 s2 s3 / s1. Aroha L S P / N (owner match: One is t's, not o's).
  -- Ben P L Q / P. Cara N N N / N.
  if v_g->'units'->0->'codes' <> '["LSP", "PLQ", "NNN"]'::jsonb then
    raise exception 'FAIL B1: unit one codes %', v_g->'units'->0->'codes';
  end if;
  if v_g->'units'->1->'codes' <> '["N", "P", "N"]'::jsonb then
    raise exception 'FAIL B1: unit two codes %', v_g->'units'->1->'codes';
  end if;
  -- P9: the fixture really holds every code.
  select string_agg(c, '') into v_codes
    from jsonb_array_elements(v_g->'units') u, jsonb_array_elements_text(u->'codes') c;
  if v_codes !~ 'P' or v_codes !~ 'Q' or v_codes !~ 'S' or v_codes !~ 'L' or v_codes !~ 'N' then
    raise exception 'FAIL B1: not every code appeared: %', v_codes;
  end if;

  -- ---- B2: the student page, absolute, and in agreement with the grid -------
  foreach v_s in array array[v_a, v_b, v_c] loop
    perform set_config('request.jwt.claims', json_build_object('sub', v_s)::text, true);
    v_page := my_unit_tracker(v_k);
    v_expect := case v_s
      when v_a then '[["learning","keep_practising","passed"],["not_started"]]'::jsonb
      when v_b then '[["passed","learning","passed"],["passed"]]'::jsonb
      else          '[["not_started","not_started","not_started"],["not_started"]]'::jsonb end;
    if (select jsonb_agg((select jsonb_agg(r->>'status' order by ro)
                            from jsonb_array_elements(u->'rows') with ordinality y(r, ro)) order by uo)
          from jsonb_array_elements(v_page->'units') with ordinality x(u, uo)) <> v_expect then
      raise exception 'FAIL B2: student % page %', v_s, v_page;
    end if;
    -- The unit loop's tail, per unit, so unit two can never inherit unit one's
    -- step (the restated loop resets between units): next kind + title, and
    -- the harder note on each row.
    v_expect := case v_s
      when v_a then '[["check","One",[false,false,true]],["up_next","Other one (copy)",[false]]]'::jsonb
      when v_b then '[["all_passed",null,[false,false,true]],["up_next","Other one (copy)",[false]]]'::jsonb
      else          '[["up_next","One",[false,false,false]],["up_next","Other one (copy)",[false]]]'::jsonb end;
    if (select jsonb_agg(jsonb_build_array(u->'next'->>'kind', u->'next'->>'title',
                           (select jsonb_agg(r->'harder' order by ro)
                              from jsonb_array_elements(u->'rows') with ordinality y(r, ro))) order by uo)
          from jsonb_array_elements(v_page->'units') with ordinality x(u, uo)) <> v_expect then
      raise exception 'FAIL B2: student % next/harder %', v_s, v_page;
    end if;
    -- Agreement, keyed by (unit position, skill): Q reads as the student's passed.
    if exists (
      select 1
        from jsonb_array_elements(v_page->'units') with ordinality x(u, uo),
             jsonb_array_elements(u->'rows') with ordinality y(r, ro)
       where r->>'skill_id' <> v_g->'units'->(uo::int - 1)->'rows'->(ro::int - 1)->>'skill_id'
          or r->>'status' <> case substr(v_g->'units'->(uo::int - 1)->'codes'->>(case v_s when v_a then 0 when v_b then 1 else 2 end),
                                         ro::int, 1)
                               when 'P' then 'passed' when 'Q' then 'passed' when 'S' then 'keep_practising'
                               when 'L' then 'learning' else 'not_started' end) then
      raise exception 'FAIL B2: student % disagrees with the grid', v_s;
    end if;
  end loop;

  -- ---- B3: who may read it -------------------------------------------------
  perform set_config('request.jwt.claims', json_build_object('sub', v_a)::text, true);
  v_got := null;
  begin perform class_tracker_grid(v_k); exception when others then v_got := sqlstate; end;
  if v_got is distinct from '42501' then raise exception 'FAIL B3: a student read the grid (%)', v_got; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', v_t3)::text, true);
  v_got := null;
  begin perform class_tracker_grid(v_k); exception when others then v_got := sqlstate; end;
  if v_got is distinct from '42501' then raise exception 'FAIL B3: another teacher read the grid (%)', v_got; end if;

  -- An archived class opens for its teacher (TG-9); a deleted one refuses.
  perform set_config('request.jwt.claims', json_build_object('sub', v_t)::text, true);
  update classes set archived_at = now() where id = v_k;
  if class_tracker_grid(v_k)->'units'->0->'codes' <> '["LSP", "PLQ", "NNN"]'::jsonb then
    raise exception 'FAIL B3: the archived class''s grid changed or closed';
  end if;
  update classes set archived_at = null, deleted_at = now() where id = v_k;
  v_got := null;
  begin perform class_tracker_grid(v_k); exception when others then v_got := sqlstate; end;
  if v_got is distinct from '42501' then raise exception 'FAIL B3: a deleted class''s grid opened (%)', v_got; end if;
  update classes set deleted_at = null where id = v_k;

  -- ---- B4: a class with no students still lists its units, codes [] ---------
  insert into classes (teacher_id, name, age_assertion_by, assertion_text_version, school_year_ends_on)
  values (v_t, 'vfy 0118 empty', v_t, 'vfy', current_date + 100) returning id into v_ke;
  insert into class_activities (class_id, activity_id, added_by) values (v_ke, c1, v_t), (v_ke, a1, v_t);
  v_g := class_tracker_grid(v_ke);
  if v_g->'students' <> '[]'::jsonb
     or (select jsonb_agg(u->>'unit' order by o) from jsonb_array_elements(v_g->'units') with ordinality x(u, o))
        <> '["Vfy118 one", "Vfy118 two"]'::jsonb
     or jsonb_array_length(v_g->'units'->0->'rows') <> 3
     or v_g->'units'->0->'codes' <> '[]'::jsonb or v_g->'units'->1->'codes' <> '[]'::jsonb then
    raise exception 'FAIL B4: empty class %', v_g;
  end if;

  -- ---- B5: the class's struggling settings are READ, not assumed ------------
  -- Window 4 / min right 3: two wrong of the last four is now stuck, so Cara's
  -- s3 turns S (it was N at window 5 / min 3).
  insert into mixed_settings_revision (revision, graph_version, settings, mirrored_at)
  values (repeat('9', 64), 'vfy', '{"mixed_step_intervals": [1, 3, 7, 14, 28], "mixed_wrong_drop": 1,
    "mixed_items_per_session": 6, "mixed_max_discrimination": 1, "mixed_new_skills_per_session": 2,
    "mixed_struggling_window": 4, "mixed_struggling_min_right": 3}'::jsonb, '3000-01-01');
  if class_tracker_grid(v_k)->'units'->0->'codes' <> '["LSP", "PLQ", "NNS"]'::jsonb then
    raise exception 'FAIL B5: settings not read: %', class_tracker_grid(v_k)->'units'->0->'codes';
  end if;

  raise exception 'EXPECTED ROLLBACK';
end
$vfy$;

-- @section C-size
-- @local-only
-- @expect-error EXPECTED ROLLBACK
-- TG-6 / TG-16 at production-like values: 8 units × 8 skills; each student has
-- checks on half the activities, three wrong pause tries on one skill and six
-- days of mixed practice (30 first tries) on unit one. Timed at the join cap
-- (50) and at 200 students (a cap-exempt teacher). The ruled budget is 300 ms
-- (TG-6); per-unit loading is owed only if 200 students miss it (TG-16). The
-- message carries the times, recorded in the design doc's as-built.
do $vfy$
declare
  v_t uuid := gen_random_uuid();
  v_k uuid;
  v_ids uuid[];
  v_vers uuid[];
  v_plain jsonb := '{"schemaVersion": 2, "meta": {}, "sections": [{"id": "s1", "rows": []}]}';
  v_a uuid; v_v uuid;
  v_t0 timestamptz;
  v_ms50 numeric; v_ms200 numeric;
  v_g jsonb;
  v_all text;
  u integer; s integer;
begin
  insert into auth.users (id, email, raw_user_meta_data) values (v_t, 'vfy0118-size-t@vfy0118.example', '{}'::jsonb);
  update users set role = 'teacher', timezone = 'UTC' where id = v_t;
  insert into classes (teacher_id, name, age_assertion_by, assertion_text_version, school_year_ends_on)
  values (v_t, 'vfy 0118 size', v_t, 'vfy', current_date + 100) returning id into v_k;
  insert into mixed_settings_revision (revision, graph_version, settings, mirrored_at)
  values (repeat('6', 64), 'vfy', '{"mixed_step_intervals": [1, 3, 7, 14, 28], "mixed_wrong_drop": 1,
    "mixed_items_per_session": 6, "mixed_max_discrimination": 1, "mixed_new_skills_per_session": 2,
    "mixed_struggling_window": 5, "mixed_struggling_min_right": 3}'::jsonb, '2999-06-01');
  for u in 1..8 loop
    for s in 1..8 loop
      insert into activities (owner_id, title, slug, status, source_path, primary_skill, unit)
      values (v_t, 'U' || u || 'S' || s, 'vfy118-z-' || u || '-' || s, 'published',
              'z/' || lpad(u::text, 2, '0') || '/' || lpad(s::text, 2, '0') || '.md',
              's.vfy118.z' || u || '.' || s, 'Vfy118 size ' || u) returning id into v_a;
      insert into activity_versions (activity_id, version_num, content, created_by)
      values (v_a, 1, v_plain, v_t) returning id into v_v;
      update activities set current_version_id = v_v where id = v_a;
      insert into class_activities (class_id, activity_id, added_by) values (v_k, v_a, v_t);
      v_vers := v_vers || v_v;
    end loop;
  end loop;
  insert into practice_item_revision (owner_id, item_id, fingerprint, document)
  select v_t, 'vfy118z#' || q, repeat('0', 64), '{}' from generate_series(1, 5) q;

  select array_agg(gen_random_uuid()) into v_ids from generate_series(1, 200);
  insert into auth.users (id, email, raw_user_meta_data)
  select x, 'vfy0118-size-' || o || '@vfy0118.example', '{}'::jsonb from unnest(v_ids) with ordinality t(x, o);
  update users set role = 'student', display_name = 'S' || id::text where id = any (v_ids);
  insert into section_checks (student_id, activity_id, activity_version_id, section_id, attempt_number, responses, verdicts)
  select x, av.activity_id, av.id, 's1', 1, '{}', '{}'
    from unnest(v_ids) x, activity_versions av where av.id = any (v_vers[1:32]);
  insert into video_pause_tries (student_id, activity_version_id, block_id, skill_id, correct)
  select x, v_vers[1 + (o::int % 64)], gen_random_uuid(),
         (select a.primary_skill from activities a join activity_versions av on av.activity_id = a.id
           where av.id = v_vers[1 + (o::int % 64)]), false
    from unnest(v_ids) with ordinality t(x, o), generate_series(1, 3);
  -- Six practice days of five first tries on unit one's skills 1–5, about a
  -- third wrong, so both S and L land in unit one.
  insert into mixed_sessions (class_id, student_id, practice_day, ordinal, revision, graded, planned, keep_until)
  select v_k, x, current_date - d, 1, repeat('6', 64), false, 5, current_date + 100
    from unnest(v_ids) x, generate_series(1, 6) d;
  insert into mixed_session_items (session_id, seq, student_id, kind, bank_key, owner_id, item_id, fingerprint, row_index, row_values)
  select ms.id, q, ms.student_id, 'skill', 's.vfy118.z1.' || q, v_t, 'vfy118z#' || q, repeat('0', 64), 0, '{}'
    from mixed_sessions ms, generate_series(1, 5) q where ms.class_id = v_k;
  insert into mixed_attempts (session_id, seq, student_id, class_id, practice_day, kind, bank_key, correct, skipped, saved_at)
  select ms.id, mi.seq, ms.student_id, v_k, ms.practice_day, 'skill', mi.bank_key,
         (hashtext(ms.student_id::text || mi.bank_key) % 3 <> 0) and (mi.seq + extract(day from ms.practice_day)::int) % 4 <> 0,
         false, ms.practice_day::timestamptz + interval '10 hours'
    from mixed_sessions ms join mixed_session_items mi on mi.session_id = ms.id where ms.class_id = v_k;
  analyze mixed_attempts; analyze section_checks; analyze video_pause_tries; analyze class_members;

  insert into class_members (class_id, student_id) select v_k, x from unnest(v_ids[1:50]) x;
  perform set_config('request.jwt.claims', json_build_object('sub', v_t)::text, true);
  v_t0 := clock_timestamp();
  v_g := class_tracker_grid(v_k);
  v_ms50 := extract(epoch from clock_timestamp() - v_t0) * 1000;
  if jsonb_array_length(v_g->'students') <> 50 or jsonb_array_length(v_g->'units') <> 8
     or jsonb_array_length(v_g->'units'->0->'codes') <> 50 or length(v_g->'units'->0->'codes'->>0) <> 8 then
    raise exception 'FAIL C1: shape at 50 %', left(v_g::text, 300);
  end if;

  insert into class_members (class_id, student_id) select v_k, x from unnest(v_ids[51:200]) x;
  v_t0 := clock_timestamp();
  v_g := class_tracker_grid(v_k);
  v_ms200 := extract(epoch from clock_timestamp() - v_t0) * 1000;
  if (select bool_or(jsonb_array_length(gu->'codes') <> 200) from jsonb_array_elements(v_g->'units') gu) then
    raise exception 'FAIL C1: not 200 code strings in every unit';
  end if;
  -- P9: the timed path really computed stuck, learning and not started.
  select string_agg(c, '') into v_all from jsonb_array_elements(v_g->'units') gu, jsonb_array_elements_text(gu->'codes') c;
  if v_all !~ 'S' or v_all !~ 'L' or v_all !~ 'N' then
    raise exception 'FAIL C1: the size fixture missed a code (S/L/N)';
  end if;
  if v_ms50 > 300 or v_ms200 > 300 then
    raise exception 'FAIL C1: over the 300 ms budget: 50 students % ms, 200 students % ms', round(v_ms50), round(v_ms200);
  end if;
  raise exception 'EXPECTED ROLLBACK (50 students: % ms, 200 students: % ms, payload % bytes)',
    round(v_ms50), round(v_ms200), length(v_g::text);
end
$vfy$;
