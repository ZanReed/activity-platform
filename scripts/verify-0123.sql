-- verify-0123.sql — a number-facts family's own response ceiling (migration
-- 0123, C-206). Run with `pnpm verify:auth --target live|local`. §B and §C are
-- self-fixturing EXPECTED-ROLLBACK blocks, so nothing persists (P7).
--
--   §A the column and its two CHECKs.
--   §B sync_fact_scope: a ceiling above the criterion and at most 60 is
--      mirrored and re-mirrors as unchanged; at or below the criterion, above
--      60, or not a number is refused; schema 6.
--   §C end to end, with the registry-wide ceiling 15 s: family F has its own
--      20 s, family N none. The check's families and items carry F's ceiling
--      (N's items carry none); a right answer at 17 s net is SLOW for F and a
--      TIMEOUT for N, in the check (fact_probe_judged, with the counted time
--      capped at each family's ceiling) and in practice (fact_sprint_log).
--
-- ⚠ ALSO RE-RUN on live after applying 0123: verify-0045, -0050, -0051, -0064,
-- -0065, -0120, -0121 (they read the restated judgments and entries).
--
-- Mutation-tested 2026-12-10, each red then green when restored: the check or
-- practice judging on the session's ceiling (C2, C3), either snapshot losing
-- the family's ceiling (C1, C3), items or the student entry losing it (C1),
-- sync accepting a non-number (B2), and the pre-0123 fallback dropped in the
-- check (C2b) or in practice (C3b).

-- @section A-catalog-posture
-- @expect-rows
select 'ceiling_column',
       exists (select 1 from information_schema.columns
                where table_name = 'fact_scope_family' and column_name = 'response_ceiling_s' and is_nullable = 'YES')
       and exists (select 1 from pg_constraint where conrelid = 'fact_scope_family'::regclass
                     and conname = 'fact_scope_family_ceiling_above_criterion'),
       'nullable (= the registry-wide value), above the criterion, at most 60';
select 'stored_rows_fit',
       not exists (select 1 from fact_scope_family
                    where response_ceiling_s is not null
                      and (response_ceiling_s <= criterion_s or response_ceiling_s > 60)),
       (select count(*) from fact_scope_family where response_ceiling_s is not null) || ' families with their own ceiling';

-- @section B-sync
-- @expect-error EXPECTED ROLLBACK
do $vfy$
declare
  v_base jsonb;
  v_res  jsonb;
  v_got  text;
  v_bad  text;
begin
  v_base := jsonb_build_object(
    'registry_rev', repeat('c', 64), 'fact_grammar_rev', 4, 'graph_version', '0.0.0',
    'fact_probe', '{"floor_factor_k": 0.8, "accuracy_threshold": 0.9, "facts_met_threshold": 0.8,
                    "response_ceiling_s": 15, "min_items_per_family": 5, "practice_window": 10}'::jsonb,
    'year_scope', '{"8": {"adds": ["fact.vfy123c.f"], "cumulative": ["fact.vfy123c.f"], "description": null}}'::jsonb,
    'fraction_names', '{}'::jsonb, 'family_groups', null, 'probe_parts', null,
    'families', jsonb_build_array(
      jsonb_build_object('family_id', 'fact.vfy123c.f', 'ord', 0, 'kind', 'generated', 'name', 'F',
        'source_year', 7, 'operation', 'square', 'criterion_s', 6, 'turnaround', false, 'weight', 1,
        'fact_count', 1, 'strategy', null, 'answer_match', 'number', 'response_ceiling_s', 20)),
    'facts', jsonb_build_array(
      jsonb_build_object('fact_id', 'fact.vfy123c.f:2', 'family_id', 'fact.vfy123c.f', 'ord', 0,
        'operands', '[2]'::jsonb, 'answer', '4', 'display', '2² = __', 'spoken', 'two squared',
        'display_swapped', null, 'spoken_swapped', null)),
    'aliases', coalesce((select jsonb_agg(jsonb_build_object('old_fact_id', k, 'new_fact_id', 'fact.vfy123c.f:2') order by k)
                           from (select distinct old_fact_id k from fact_scope_alias) e), '[]'::jsonb));

  -- B1: mirrored, then unchanged
  v_res := sync_fact_scope(v_base, true);
  if v_res->>'status' <> 'mirrored' or (v_res->>'schema')::int < 6
     or (select response_ceiling_s from fact_scope_family where registry_rev = repeat('c', 64)) <> 20 then
    raise exception 'FAIL B1: %', v_res;
  end if;
  v_res := sync_fact_scope(v_base, true);
  if v_res->>'status' <> 'unchanged' then raise exception 'FAIL B1: re-mirror %', v_res; end if;
  -- ...and the same revision WITHOUT the key is a different revision (divergent)
  v_got := null;
  begin perform sync_fact_scope(v_base #- '{families,0,response_ceiling_s}', true);
  exception when others then v_got := sqlerrm; end;
  if v_got is null or v_got not like '%DIFFERENT content%' then raise exception 'FAIL B1: dropped key %', coalesce(v_got, 'accepted'); end if;

  -- B2: at the criterion, above 60, and not a number: each refused
  foreach v_bad in array array['6', '61', '"20"'] loop
    v_got := null;
    begin
      perform sync_fact_scope(jsonb_set(jsonb_set(v_base, '{registry_rev}', to_jsonb(repeat('d', 64))),
                                        '{families,0,response_ceiling_s}', v_bad::jsonb), true);
    exception when others then v_got := sqlerrm;
    end;
    if v_got is null or v_got not like '%response_ceiling_s must be above criterion_s and at most 60%' then
      raise exception 'FAIL B2: % %', v_bad, coalesce(v_got, 'accepted');
    end if;
  end loop;

  raise exception 'EXPECTED ROLLBACK';
end
$vfy$;

-- @section C-end-to-end
-- @expect-error EXPECTED ROLLBACK
do $vfy$
declare
  v_r      text := repeat('7', 64);
  v_sprint jsonb := '{"sprint_max_misses": 1, "sprint_minutes": 5,
                      "sprint_step_intervals": [1, 2, 4, 8, 16], "sprint_mastered_step": 2,
                      "sprint_new_facts_per_session": 5, "sprint_working_families": 2,
                      "sprint_reask_gap": 3}'::jsonb;
  v_t      uuid := gen_random_uuid();
  v_s      uuid := gen_random_uuid();
  v_k      uuid;
  v_code   text;
  v_probe  uuid;
  v_items  jsonb;
  v_att    jsonb;
  v_res    jsonb;
  v_sess   uuid;
  v_got    text;
begin
  insert into auth.users (id, email, raw_user_meta_data)
  select u, 'vfy0123-' || o || '@vfy0123.example', '{}'::jsonb
    from unnest(array[v_t, v_s]) with ordinality x(u, o);
  update users set role = 'teacher', timezone = 'UTC' where id = v_t;
  update users set role = 'student' where id = v_s;
  insert into classes (teacher_id, name, age_assertion_by, assertion_text_version, school_year_ends_on)
  values (v_t, 'vfy 0123', v_t, 'vfy', current_date + 100) returning id, join_code into v_k, v_code;
  insert into class_members (class_id, student_id) values (v_k, v_s);

  insert into fact_scope_revision (
    registry_rev, fact_grammar_rev, graph_version, floor_factor_k, accuracy_threshold,
    facts_met_threshold, response_ceiling_s, min_items_per_family, practice_window,
    year_scope, fraction_names, family_count, fact_count, mirrored_at, sprint)
  values (v_r, 4, '0.0.0', 0.8, 0.8, 0.8, 15, 5, 10,
    '{"8": {"adds": ["fact.vfy123.f","fact.vfy123.n"], "cumulative": ["fact.vfy123.f","fact.vfy123.n"], "description": "y8"}}'::jsonb,
    '{}'::jsonb, 2, 10, '2999-10-01', v_sprint);
  insert into fact_scope_family (registry_rev, fact_grammar_rev, family_id, ord, kind, name,
    source_year, operation, criterion_s, turnaround, weight, fact_count, response_ceiling_s)
  values (v_r, 4, 'fact.vfy123.f', 0, 'generated', 'F', 7, 'square', 3, false, 1, 5, 20),
         (v_r, 4, 'fact.vfy123.n', 1, 'generated', 'N', 7, 'cube',   3, false, 1, 5, null);
  insert into fact_scope_fact (registry_rev, fact_grammar_rev, fact_id, family_id, ord,
    operands, answer, display, spoken, display_swapped, spoken_swapped)
  select v_r, 4, 'fact.vfy123.' || fam || ':' || g, 'fact.vfy123.' || fam, g, array[g],
         (10 + g)::text, fam || g || ' = __', fam, null, null
    from unnest(array['f', 'n']) fam, generate_series(1, 5) g;

  -- C1: the check's families and items carry F's ceiling; N's items none
  perform set_config('request.jwt.claims', json_build_object('sub', v_t)::text, true);
  v_probe := (open_fact_probe(v_k, 8)->>'probe_id')::uuid;
  select items into v_items from class_probes where id = v_probe;
  select string_agg(right(f->>'family_id', 1) || '=' || (f->>'ceiling_s'), ' ' order by f->>'family_id') into v_got
    from class_probes p, jsonb_array_elements(p.families) f where p.id = v_probe;
  if v_got is distinct from 'f=20 n=15'
     or exists (select 1 from jsonb_array_elements(v_items) i
                 where (i->>'family_id' = 'fact.vfy123.f') <> ((i->>'ceiling_s') is not distinct from '20')
                    or (i->>'family_id' = 'fact.vfy123.n' and i ? 'ceiling_s')) then
    raise exception 'FAIL C1: families % items %', v_got, v_items;
  end if;
  perform set_config('request.jwt.claims', json_build_object('sub', v_s)::text, true);
  if (select count(*) from jsonb_array_elements(fact_probe_entry(v_code)->'items') i where i->>'ceiling_s' = '20') <> 5 then
    raise exception 'FAIL C1: the student''s items do not carry F''s ceiling';
  end if;

  -- C2: right at 17 s net (rt 17 600 ms, baseline 200 ms × 3 keys): F slow, N timeout
  select jsonb_agg(jsonb_build_object('n', (e->>'n')::int, 'typed', e->>'answer', 'skipped', false,
           'interrupted', false, 'rt_ms', 17600, 'offset_ms', (e->>'n')::int * 20000, 'modality', 'keyboard')
           order by (e->>'n')::int)
    into v_att from jsonb_array_elements(v_items) e;
  perform save_fact_attempts(v_probe, v_att, '{"keyboard": 200, "keypad": null}'::jsonb, true, 'vfy');
  select string_agg(distinct right(family_id, 1) || '=' || judgment || '/' || counted_ms::int, ' ' order by right(family_id, 1) || '=' || judgment || '/' || counted_ms::int)
    into v_got from fact_probe_judged(v_probe);
  if v_got is distinct from 'f=slow/17000 n=timeout/15000' then raise exception 'FAIL C2: check %', v_got; end if;
  -- C2b: a check snapshotted BEFORE 0123 (no ceiling_s on its families)
  --      judges every family on the session's ceiling, as it always did
  update class_probes set families = (select jsonb_agg(f - 'ceiling_s') from jsonb_array_elements(families) f)
   where id = v_probe;
  select string_agg(distinct right(family_id, 1) || '=' || judgment || '/' || counted_ms::int, ' ' order by right(family_id, 1) || '=' || judgment || '/' || counted_ms::int)
    into v_got from fact_probe_judged(v_probe);
  if v_got is distinct from 'f=timeout/15000 n=timeout/15000' then raise exception 'FAIL C2b: an old check %', v_got; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', v_t)::text, true);
  perform close_fact_probe(v_probe);

  -- C3: practice — items carry F's ceiling; the same answer is slow for F, a timeout for N
  perform set_fact_sprint(v_k, true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_s)::text, true);
  v_res := fact_sprint_entry(v_code, true);
  v_sess := (v_res->'session'->>'session_id')::uuid;
  if v_sess is null
     or exists (select 1 from jsonb_array_elements(v_res->'session'->'items') i
                 where (i->>'family_id' = 'fact.vfy123.f') <> ((i->>'ceiling_s') is not distinct from '20'))
     or not exists (select 1 from jsonb_array_elements(v_res->'session'->'items') i where i->>'family_id' = 'fact.vfy123.n')
     or not exists (select 1 from jsonb_array_elements(v_res->'session'->'items') i where i->>'family_id' = 'fact.vfy123.f') then
    raise exception 'FAIL C3: the practice payload %', v_res;
  end if;
  select jsonb_agg(jsonb_build_object('n', (i->>'n')::int, 'reask', false, 'typed', i->>'answer', 'skipped', false,
           'interrupted', false, 'rt_ms', 17600, 'offset_ms', (i->>'n')::int * 20000, 'modality', 'keyboard'))
    into v_att from sprint_sessions s, jsonb_array_elements(s.items) i where s.id = v_sess;
  perform save_sprint_attempts(v_sess, v_att, '{"keyboard": 200, "keypad": null}'::jsonb, true, 'vfy');
  select string_agg(distinct right(g.family_id, 1) || '=' || g.judgment, ' ') into v_got
    from fact_sprint_log(v_k, v_s, v_r, 4) g where g.source = 'sprint';
  if v_got is distinct from 'f=slow n=timeout' then raise exception 'FAIL C3: practice %', v_got; end if;
  -- C3b: a practice session from before 0123 judges on the session's ceiling
  update sprint_sessions set families = (select jsonb_agg(f - 'ceiling_s') from jsonb_array_elements(families) f)
   where id = v_sess;
  select string_agg(distinct right(g.family_id, 1) || '=' || g.judgment, ' ') into v_got
    from fact_sprint_log(v_k, v_s, v_r, 4) g where g.source = 'sprint';
  if v_got is distinct from 'f=timeout n=timeout' then
    raise exception 'FAIL C3b: an old session %', v_got;
  end if;

  -- C4: the skills panel's data carries each skill's own ceiling and the default
  perform set_config('request.jwt.claims', json_build_object('sub', v_t)::text, true);
  select string_agg(right(sk->>'family_id', 1) || '=' || coalesce(sk->>'response_ceiling_s', '∅') || '/' || (sk->>'default_ceiling_s'), ' ' order by sk->>'family_id')
    into v_got
    from jsonb_array_elements(fact_probe_overview(v_k)->'years') y, jsonb_array_elements(y->'skills') sk
   where (y->>'year')::int = 8;
  if v_got is distinct from 'f=20/15 n=∅/15' then raise exception 'FAIL C4: %', v_got; end if;

  raise exception 'EXPECTED ROLLBACK';
end
$vfy$;
