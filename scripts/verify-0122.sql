-- verify-0122.sql — teachers see how a number-facts skill is marked (migration
-- 0122). Run with `pnpm verify:auth --target live|local`. §B is a
-- self-fixturing EXPECTED-ROLLBACK block, so nothing persists (P7).
--
--   §A the two readers are still teacher-only definers.
--   §B a revision with a number, a text and a set family: the overview's
--      skills say each one's answer_match; a check's results map the text and
--      set families (from the check's own items) and leave the number family
--      out.
--
-- Mutation-tested 2026-12-10: the overview without answer_match (B1) and the
-- results without answer_matches (B2), each red, then green when restored.

-- @section A-catalog-posture
-- @expect-rows
select 'readers_posture',
       (select bool_and(p.prosecdef and p.proconfig @> array['search_path=public'])
          from pg_proc p where p.proname in ('fact_probe_overview', 'fact_probe_results'))
       and not has_function_privilege('anon', 'fact_probe_overview(uuid)', 'execute')
       and not has_function_privilege('anon', 'fact_probe_results(uuid)', 'execute'),
       'definers with a pinned search_path; never anonymous';

-- @section B-visible
-- @expect-error EXPECTED ROLLBACK
do $vfy$
declare
  v_r     text := repeat('9', 64);
  v_t     uuid := gen_random_uuid();
  v_k     uuid;
  v_probe uuid;
  v_got   text;
  v_res   jsonb;
begin
  insert into auth.users (id, email, raw_user_meta_data)
  values (v_t, 'vfy0122-t@vfy0122.example', '{}'::jsonb);
  update users set role = 'teacher', timezone = 'UTC' where id = v_t;
  insert into classes (teacher_id, name, age_assertion_by, assertion_text_version, school_year_ends_on)
  values (v_t, 'vfy 0122', v_t, 'vfy', current_date + 100) returning id into v_k;

  insert into fact_scope_revision (
    registry_rev, fact_grammar_rev, graph_version, floor_factor_k, accuracy_threshold,
    facts_met_threshold, response_ceiling_s, min_items_per_family, practice_window,
    year_scope, fraction_names, family_count, fact_count, mirrored_at)
  values (v_r, 3, '0.0.0', 0.8, 0.8, 0.8, 15, 5, 10,
    '{"8": {"adds": ["fact.vfy122.n","fact.vfy122.r","fact.vfy122.f"], "cumulative": ["fact.vfy122.n","fact.vfy122.r","fact.vfy122.f"], "description": "y8"}}'::jsonb,
    '{}'::jsonb, 3, 15, '2999-09-01');
  insert into fact_scope_family (registry_rev, fact_grammar_rev, family_id, ord, kind, name,
    source_year, operation, criterion_s, turnaround, weight, fact_count, answer_match)
  values (v_r, 3, 'fact.vfy122.n', 0, 'generated', 'N', 5, 'square',  3, false, 1, 5, 'number'),
         (v_r, 3, 'fact.vfy122.r', 1, 'listed',    'R', 7, null,      5, false, 1, 5, 'text'),
         (v_r, 3, 'fact.vfy122.f', 2, 'generated', 'F', 7, 'factors', 10, false, 1, 5, 'set');
  insert into fact_scope_fact (registry_rev, fact_grammar_rev, fact_id, family_id, ord,
    operands, answer, display, spoken, display_swapped, spoken_swapped)
  select v_r, 3, 'fact.vfy122.n:' || g, 'fact.vfy122.n', g, array[g], (g * g)::text, g || '² = __', 'n', null, null
    from generate_series(2, 6) g
  union all
  select v_r, 3, 'fact.vfy122.r.' || g, 'fact.vfy122.r', g, null, g || '.00', 'R' || g || ' = __', 'r', null, null
    from generate_series(1, 5) g
  union all
  select v_r, 3, 'fact.vfy122.f:' || g, 'fact.vfy122.f', g, array[g], '1,' || g, 'Factors of ' || g || ': __', 'f', null, null
    from unnest(array[2, 3, 5, 7, 11]) g;

  perform set_config('request.jwt.claims', json_build_object('sub', v_t)::text, true);

  -- B1: the skills panel's data says how each skill is marked
  select string_agg(right(sk->>'family_id', 1) || '=' || coalesce(sk->>'answer_match', '∅'), ' ' order by sk->>'family_id')
    into v_got
    from jsonb_array_elements(fact_probe_overview(v_k)->'years') y, jsonb_array_elements(y->'skills') sk
   where (y->>'year')::int = 8;
  if v_got is distinct from 'f=set n=number r=text' then raise exception 'FAIL B1: %', v_got; end if;

  -- B2: a check's results map its text and set families, never a number one
  v_probe := (open_fact_probe(v_k, 8)->>'probe_id')::uuid;
  v_res := fact_probe_results(v_probe);
  if v_res->'probe'->'answer_matches' is distinct from '{"fact.vfy122.f": "set", "fact.vfy122.r": "text"}'::jsonb then
    raise exception 'FAIL B2: %', v_res->'probe'->'answer_matches';
  end if;

  raise exception 'EXPECTED ROLLBACK';
end
$vfy$;
