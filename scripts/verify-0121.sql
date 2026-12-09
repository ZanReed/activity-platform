-- verify-0121.sql — list answers for the factors operation (migration 0121,
-- the number-facts factors slice; docs/design/number-facts-family-split.md →
-- "As built — the factors slice"). Run with `pnpm verify:auth --target
-- live|local`. §A and §B read only; §C and §D are self-fixturing
-- EXPECTED-ROLLBACK blocks, so nothing persists (P7).
--
--   §A posture: answer_match's kinds and where each may sit; the widened answer
--      and typed CHECKs; the helpers not client-callable.
--   §B the rules themselves: fact_answer_correct's set rule (F1) and
--      fact_typed_ok's shapes (F4), with the number and text rules unchanged.
--   §C sync_fact_scope: "set" on a generated factors family is mirrored;
--      elsewhere it is refused, as is a list answer outside a set family;
--      schema 5.
--   §D end to end: a check and a practice session with a factors family —
--      items carry "match": "set", list answers save and grade as sets in any
--      order, a list on a number item and a list past 20 characters are
--      refused, a re-ask grades by the same rule.
--
-- ⚠ ALSO RE-RUN on live after applying 0121: verify-0120 (its fixtures go
-- through the restated saves and sync), verify-0045, -0049, -0050.
--
-- Mutation-tested: see the design doc's "As built — the factors slice".

-- @section A-catalog-posture
-- @expect-rows
select 'answer_match_kinds',
       exists (select 1 from pg_constraint where conrelid = 'fact_scope_family'::regclass
                  and conname = 'fact_scope_family_answer_match_kind')
       and not exists (select 1 from pg_constraint where conrelid = 'fact_scope_family'::regclass
                         and conname = 'fact_scope_family_answer_match_listed'),
       'number anywhere; text on a listed family; set on a generated factors family';
select 'one_number_stays_short',
       not exists (select 1 from fact_scope_fact where strpos(answer, ',') = 0 and length(answer) > 8),
       'a stored answer without a comma is one number of at most 8 characters';
select 'stored_rows_fit',
       not exists (select 1 from fact_scope_family
                    where not (answer_match = 'number'
                               or (answer_match = 'text' and kind = 'listed')
                               or (answer_match = 'set' and kind = 'generated' and operation = 'factors'))),
       'every mirrored family satisfies the rule (' ||
         (select count(*) from fact_scope_family where answer_match = 'set') || ' set families)';
select 'typed_checks_widened',
       (select count(*) = 2 from pg_constraint
         where conname in ('fact_attempts_typed_check', 'sprint_attempts_typed_check')
           and pg_get_constraintdef(oid) like '%[0-9,]%'),
       'a typed answer may be a list of up to 20 characters in both attempt tables';
select 'helpers_not_client_callable',
       not has_function_privilege('authenticated', 'fact_typed_ok(text,text)', 'execute')
       and not has_function_privilege('anon', 'fact_typed_ok(text,text)', 'execute')
       and not has_function_privilege('authenticated', 'fact_answer_correct(text,text,text)', 'execute')
       and not has_function_privilege('anon', 'fact_answer_correct(text,text,text)', 'execute'),
       'the shape and grading rules are called by the saves only';
select 'saves_use_the_shape_rule',
       (select count(*) = 2 from pg_proc
         where proname in ('save_fact_attempts', 'save_sprint_attempts')
           and prosrc like '%fact_typed_ok(%' and prosecdef
           and proconfig @> array['search_path=public']),
       'both saves validate typed answers through fact_typed_ok, as pinned definers';

-- @section B-rules
-- @expect-rows
select 'set_rule',
       fact_answer_correct('1,2,3,4,6,12', '1,2,3,4,6,12', 'set')
       and fact_answer_correct('12,6,4,3,2,1', '1,2,3,4,6,12', 'set')
       and fact_answer_correct('1,2,2,3,4,6,12', '1,2,3,4,6,12', 'set')
       and fact_answer_correct('1,2,3,4,6,12,', '1,2,3,4,6,12', 'set')
       and fact_answer_correct('1,,2,3,4,6,12', '1,2,3,4,6,12', 'set')
       and fact_answer_correct('1', '1', 'set')
       and not fact_answer_correct('1,2,3,4,6', '1,2,3,4,6,12', 'set')
       and not fact_answer_correct('1,2,3,4,5,6,12', '1,2,3,4,6,12', 'set')
       and not fact_answer_correct('', '1', 'set')
       and not fact_answer_correct(',', '1', 'set')
       and not fact_answer_correct('-1', '1', 'set')
       -- leading zeros: "01" is the whole number 1 (F1 "the same whole numbers"),
       -- as in the browser's rule
       and fact_answer_correct('01,2', '1,2', 'set')
       and not fact_answer_correct(repeat('1', 21), '1', 'set'),
       'the same whole numbers in any order; repeats, empty pieces and leading zeros ignored; no partial credit';
select 'other_rules_unchanged',
       fact_answer_correct('.5', '0.5', null) and not fact_answer_correct('1,2', '12', null)
       and fact_answer_correct('.4', '0.4', 'text') and not fact_answer_correct('3', '3.00', 'text'),
       'number (CR-18) and text (0120) as before; a list is never a number';
select 'typed_shapes',
       fact_typed_ok('1,2,3,4,6,9,12,18,36', 'set') and fact_typed_ok('', 'set')
       and not fact_typed_ok('1,2,3,4,6,9,12,18,36,', 'set')
       and not fact_typed_ok('1.5', 'set') and not fact_typed_ok('-1', 'set')
       and fact_typed_ok('-12.5', null) and not fact_typed_ok('1,2', null)
       and not fact_typed_ok('123456789', 'number'),
       'a list (digits and commas, ≤ 20) on a set item only; one number (≤ 8) otherwise';

-- @section C-sync
-- @expect-error EXPECTED ROLLBACK
do $vfy$
declare
  v_base jsonb;
  v_res  jsonb;
  v_got  text;
begin
  v_base := jsonb_build_object(
    'registry_rev', repeat('c', 64), 'fact_grammar_rev', 3, 'graph_version', '0.0.0',
    'fact_probe', '{"floor_factor_k": 0.8, "accuracy_threshold": 0.9, "facts_met_threshold": 0.8,
                    "response_ceiling_s": 15, "min_items_per_family": 5, "practice_window": 10}'::jsonb,
    'year_scope', '{"8": {"adds": ["fact.vfy121c.f"], "cumulative": ["fact.vfy121c.f"], "description": null}}'::jsonb,
    'fraction_names', '{}'::jsonb, 'family_groups', null, 'probe_parts', null,
    'families', jsonb_build_array(
      jsonb_build_object('family_id', 'fact.vfy121c.f', 'ord', 0, 'kind', 'generated', 'name', 'F',
        'source_year', 7, 'operation', 'factors', 'criterion_s', 6, 'turnaround', false, 'weight', 1,
        'fact_count', 2, 'strategy', null, 'answer_match', 'set')),
    'facts', jsonb_build_array(
      jsonb_build_object('fact_id', 'fact.vfy121c.f:12', 'family_id', 'fact.vfy121c.f', 'ord', 0,
        'operands', '[12]'::jsonb, 'answer', '1,2,3,4,6,12', 'display', 'Factors of 12: __',
        'spoken', 'the factors of twelve', 'display_swapped', null, 'spoken_swapped', null),
      jsonb_build_object('fact_id', 'fact.vfy121c.f:36', 'family_id', 'fact.vfy121c.f', 'ord', 1,
        'operands', '[36]'::jsonb, 'answer', '1,2,3,4,6,9,12,18,36', 'display', 'Factors of 36: __',
        'spoken', 'the factors of thirty-six', 'display_swapped', null, 'spoken_swapped', null)),
    -- every alias key already mirrored, so the append-only rule (0120) holds
    'aliases', coalesce((select jsonb_agg(jsonb_build_object('old_fact_id', k, 'new_fact_id', 'fact.vfy121c.f:12') order by k)
                           from (select distinct old_fact_id k from fact_scope_alias) e), '[]'::jsonb));

  -- C1: "set" on a generated factors family is mirrored, with its list answers
  v_res := sync_fact_scope(v_base, true);
  if v_res->>'status' <> 'mirrored' or (v_res->>'schema')::int < 5
     or (select answer_match from fact_scope_family where registry_rev = repeat('c', 64)) <> 'set'
     or (select answer from fact_scope_fact where registry_rev = repeat('c', 64) and fact_id = 'fact.vfy121c.f:36')
        <> '1,2,3,4,6,9,12,18,36' then
    raise exception 'FAIL C1: %', v_res;
  end if;

  -- C1b: the same revision again is unchanged (answer_match "set" compares)
  v_res := sync_fact_scope(v_base, true);
  if v_res->>'status' <> 'unchanged' then raise exception 'FAIL C1b: %', v_res; end if;

  -- C1c: a factors family sent WITHOUT answer_match (an older expander) is
  --      refused: its list answers are outside a set family
  v_got := null;
  begin
    perform sync_fact_scope(jsonb_set(v_base, '{registry_rev}', to_jsonb(repeat('d', 64))) #- '{families,0,answer_match}', true);
  exception when others then v_got := sqlerrm;
  end;
  if v_got is null or v_got not like '%list answer outside a set family%' then
    raise exception 'FAIL C1c: %', coalesce(v_got, 'accepted');
  end if;

  -- C2: "set" on any other family is refused (a generated square; a listed one)
  v_got := null;
  begin
    perform sync_fact_scope(jsonb_set(jsonb_set(v_base, '{registry_rev}', to_jsonb(repeat('d', 64))),
                                      '{families,0,operation}', '"square"'), true);
  exception when others then v_got := sqlerrm;
  end;
  if v_got is null or v_got not like '%"set" on factors families only%' then raise exception 'FAIL C2: square %', coalesce(v_got, 'accepted'); end if;
  v_got := null;
  begin
    perform sync_fact_scope(jsonb_set(jsonb_set(jsonb_set(v_base, '{registry_rev}', to_jsonb(repeat('d', 64))),
                                      '{families,0,kind}', '"listed"'), '{families,0,operation}', 'null'), true);
  exception when others then v_got := sqlerrm;
  end;
  if v_got is null or v_got not like '%"set" on factors families only%' then raise exception 'FAIL C2: listed %', coalesce(v_got, 'accepted'); end if;

  -- C3: a list answer on a family that is not a set family cannot be stored
  v_got := null;
  begin
    perform sync_fact_scope(jsonb_set(jsonb_set(jsonb_set(v_base, '{registry_rev}', to_jsonb(repeat('d', 64))),
                                      '{families,0,answer_match}', '"number"'), '{families,0,operation}', '"square"'), true);
  exception when others then v_got := sqlerrm;
  end;
  if v_got is null or v_got not like '%list answer outside a set family%' then
    raise exception 'FAIL C3: %', coalesce(v_got, 'accepted');
  end if;

  raise exception 'EXPECTED ROLLBACK';
end
$vfy$;

-- @section D-end-to-end
-- @expect-error EXPECTED ROLLBACK
do $vfy$
declare
  v_r      text := repeat('f', 64);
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
  select u, 'vfy0121-' || o || '@vfy0121.example', '{}'::jsonb
    from unnest(array[v_t, v_s]) with ordinality x(u, o);
  update users set role = 'teacher', timezone = 'UTC' where id = v_t;
  update users set role = 'student' where id = v_s;
  insert into classes (teacher_id, name, age_assertion_by, assertion_text_version, school_year_ends_on)
  values (v_t, 'vfy 0121', v_t, 'vfy', current_date + 100) returning id, join_code into v_k, v_code;
  insert into class_members (class_id, student_id) values (v_k, v_s);

  -- Year 8: F (factors of 12, 18, 20, 36, 7) and N (a number family).
  insert into fact_scope_revision (
    registry_rev, fact_grammar_rev, graph_version, floor_factor_k, accuracy_threshold,
    facts_met_threshold, response_ceiling_s, min_items_per_family, practice_window,
    year_scope, fraction_names, family_count, fact_count, mirrored_at, sprint)
  values (v_r, 3, '0.0.0', 0.8, 0.8, 0.8, 15, 5, 10,
    '{"8": {"adds": ["fact.vfy121.f","fact.vfy121.n"], "cumulative": ["fact.vfy121.f","fact.vfy121.n"], "description": "y8"}}'::jsonb,
    '{}'::jsonb, 2, 10, '2999-06-01', v_sprint);
  insert into fact_scope_family (registry_rev, fact_grammar_rev, family_id, ord, kind, name,
    source_year, operation, criterion_s, turnaround, weight, fact_count, answer_match)
  values (v_r, 3, 'fact.vfy121.f', 0, 'generated', 'F', 7, 'factors', 10, false, 1, 5, 'set'),
         (v_r, 3, 'fact.vfy121.n', 1, 'generated', 'N', 5, 'square',  3, false, 1, 5, 'number');
  insert into fact_scope_fact (registry_rev, fact_grammar_rev, fact_id, family_id, ord,
    operands, answer, display, spoken, display_swapped, spoken_swapped)
  values (v_r, 3, 'fact.vfy121.f:7',  'fact.vfy121.f', 0, array[7],  '1,7',                  'Factors of 7: __',  'f7',  null, null),
         (v_r, 3, 'fact.vfy121.f:12', 'fact.vfy121.f', 1, array[12], '1,2,3,4,6,12',         'Factors of 12: __', 'f12', null, null),
         (v_r, 3, 'fact.vfy121.f:18', 'fact.vfy121.f', 2, array[18], '1,2,3,6,9,18',         'Factors of 18: __', 'f18', null, null),
         (v_r, 3, 'fact.vfy121.f:20', 'fact.vfy121.f', 3, array[20], '1,2,4,5,10,20',        'Factors of 20: __', 'f20', null, null),
         (v_r, 3, 'fact.vfy121.f:36', 'fact.vfy121.f', 4, array[36], '1,2,3,4,6,9,12,18,36', 'Factors of 36: __', 'f36', null, null);
  insert into fact_scope_fact (registry_rev, fact_grammar_rev, fact_id, family_id, ord,
    operands, answer, display, spoken, display_swapped, spoken_swapped)
  select v_r, 3, 'fact.vfy121.n:' || g, 'fact.vfy121.n', g, array[g], (g * g)::text, g || '² = __', 'n' || g, null, null
    from generate_series(2, 6) g;

  -- D1: the check's items: F's say "match": "set", N's carry no match
  perform set_config('request.jwt.claims', json_build_object('sub', v_t)::text, true);
  v_probe := (open_fact_probe(v_k, 8)->>'probe_id')::uuid;
  select items into v_items from class_probes where id = v_probe;
  if (select count(*) from jsonb_array_elements(v_items) i where i->>'family_id' = 'fact.vfy121.f' and i->>'match' = 'set') <> 5
     or exists (select 1 from jsonb_array_elements(v_items) i where i->>'family_id' = 'fact.vfy121.n' and i ? 'match')
     or not exists (select 1 from jsonb_array_elements(v_items) i where i->>'family_id' = 'fact.vfy121.n') then
    raise exception 'FAIL D1: the check items %', v_items;
  end if;
  perform set_config('request.jwt.claims', json_build_object('sub', v_s)::text, true);
  v_res := fact_probe_entry(v_code);
  if (select count(*) from jsonb_array_elements(v_res->'items') i where i->>'match' = 'set') <> 5 then
    raise exception 'FAIL D1: the student''s items %', v_res;
  end if;

  -- D2: a list on a NUMBER item, and a list past 20 characters, are refused
  v_got := null;
  begin
    perform save_fact_attempts(v_probe,
      (select jsonb_agg(jsonb_build_object('n', (e->>'n')::int, 'typed', '1,4', 'skipped', false,
              'interrupted', false, 'rt_ms', 1500, 'offset_ms', 100, 'modality', 'keyboard'))
         from jsonb_array_elements(v_items) e where e->>'family_id' = 'fact.vfy121.n' limit 1),
      null, false, 'vfy');
  exception when others then v_got := sqlerrm;
  end;
  if v_got is null or v_got not like 'malformed: % attempt(s) refused' then raise exception 'FAIL D2: a list on a number item %', coalesce(v_got, 'accepted'); end if;
  v_got := null;
  begin
    perform save_fact_attempts(v_probe,
      (select jsonb_agg(jsonb_build_object('n', (e->>'n')::int, 'typed', '1,2,3,4,6,9,12,18,36,7', 'skipped', false,
              'interrupted', false, 'rt_ms', 1500, 'offset_ms', 100, 'modality', 'keyboard'))
         from jsonb_array_elements(v_items) e where e->>'fact_id' = 'fact.vfy121.f:36'),
      null, false, 'vfy');
  exception when others then v_got := sqlerrm;
  end;
  if v_got is null or v_got not like 'malformed: % attempt(s) refused' then raise exception 'FAIL D2: 22 characters %', coalesce(v_got, 'accepted'); end if;

  -- D3: list answers grade as sets in the check
  select jsonb_agg(jsonb_build_object(
           'n', (e->>'n')::int,
           'typed', case e->>'fact_id'
                      when 'fact.vfy121.f:7'  then '7,1'                  -- reversed: right
                      when 'fact.vfy121.f:12' then '1,2,3,4,6'            -- 12 missing: wrong
                      when 'fact.vfy121.f:18' then '18,9,6,3,2,1,'        -- any order, trailing comma: right
                      when 'fact.vfy121.f:20' then '1,2,4,5,10,20,20'     -- a repeat: right
                      when 'fact.vfy121.f:36' then '1,2,3,4,6,9,12,18,36' -- 20 characters: right
                      else e->>'answer' end,
           'skipped', false, 'interrupted', false, 'rt_ms', 4000,
           'offset_ms', (e->>'n')::int * 5000, 'modality', 'keyboard') order by (e->>'n')::int)
    into v_att from jsonb_array_elements(v_items) e;
  perform save_fact_attempts(v_probe, v_att, '{"keyboard": 200, "keypad": null}'::jsonb, true, 'vfy');
  select string_agg(split_part(fa.fact_id, ':', 2) || '=' || fa.correct, ' ' order by fa.fact_id) into v_got
    from practice_sessions ps join fact_attempts fa on fa.session_id = ps.id
   where ps.probe_id = v_probe and fa.fact_id like 'fact.vfy121.f:%';
  if v_got is distinct from '12=false 18=true 20=true 36=true 7=true' then
    raise exception 'FAIL D3: check grading %', v_got;
  end if;
  if exists (select 1 from practice_sessions ps join fact_attempts fa on fa.session_id = ps.id
              where ps.probe_id = v_probe and fa.fact_id like 'fact.vfy121.n:%' and not fa.correct) then
    raise exception 'FAIL D3: a number item was marked wrong';
  end if;
  perform set_config('request.jwt.claims', json_build_object('sub', v_t)::text, true);
  perform close_fact_probe(v_probe);

  -- D4: practice — items say "set", lists grade as sets, a re-ask by the same rule
  perform set_fact_sprint(v_k, true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_s)::text, true);
  v_res := fact_sprint_entry(v_code, true);
  v_sess := (v_res->'session'->>'session_id')::uuid;
  if v_sess is null
     or not exists (select 1 from jsonb_array_elements(v_res->'session'->'items') i where i->>'match' = 'set')
     or exists (select 1 from jsonb_array_elements(v_res->'session'->'items') i
                 where (i->>'family_id' = 'fact.vfy121.f') <> (i->>'match' is not distinct from 'set')) then
    raise exception 'FAIL D4: the practice payload %', v_res;
  end if;
  -- D5 (before any save): the practice save refuses, by each item's match: a list on a number
  --     item, a list past 20 characters, a decimal on a set item
  if not exists (select 1 from sprint_sessions s, jsonb_array_elements(s.items) i where s.id = v_sess and i->>'match' = 'set')
     or not exists (select 1 from sprint_sessions s, jsonb_array_elements(s.items) i where s.id = v_sess and not i ? 'match') then
    raise exception 'FAIL D5: the session needs both kinds of item %', v_res;
  end if;
  for v_got in select x from unnest(array['number:1,4', 'set:1,2,3,4,6,9,12,18,36,7', 'set:1.5']) x loop
    begin
      perform save_sprint_attempts(v_sess,
        (select jsonb_agg(jsonb_build_object('n', (i->>'n')::int, 'reask', false, 'typed', split_part(v_got, ':', 2),
                'skipped', false, 'interrupted', false, 'rt_ms', 1500, 'offset_ms', 100, 'modality', 'keyboard'))
           from (select i from sprint_sessions s, jsonb_array_elements(s.items) i
                  where s.id = v_sess
                    and (i->>'match' is not distinct from 'set') = (split_part(v_got, ':', 1) = 'set')
                  limit 1) t(i)),
        null, false, 'vfy');
      raise exception 'FAIL D5: % was accepted', v_got;
    exception when raise_exception then
      if sqlerrm <> 'malformed' then raise; end if;
    end;
  end loop;


  -- Every set item answered in reverse order with its last factor missing: wrong.
  select jsonb_agg(jsonb_build_object(
           'n', (i->>'n')::int, 'reask', false,
           'typed', case when i->>'match' = 'set'
                         then array_to_string((select array_agg(v order by v::int desc)
                                                 from unnest(string_to_array(i->>'answer', ',')) v
                                                where v::int < (select max(w::int) from unnest(string_to_array(i->>'answer', ',')) w)), ',')
                         else i->>'answer' end,
           'skipped', false, 'interrupted', false, 'rt_ms', 3000,
           'offset_ms', (i->>'n')::int * 4000, 'modality', 'keyboard'))
    into v_att from sprint_sessions s, jsonb_array_elements(s.items) i where s.id = v_sess;
  perform save_sprint_attempts(v_sess, v_att, null, false, 'vfy');
  if exists (select 1 from sprint_attempts a
               join sprint_sessions s on s.id = a.session_id
               cross join lateral (select it from jsonb_array_elements(s.items) it where (it->>'n')::int = a.seq) x
              where a.session_id = v_sess
                and a.correct is distinct from (x.it->>'match' is distinct from 'set')) then
    raise exception 'FAIL D4: practice grading %',
      (select jsonb_agg(jsonb_build_array(typed, correct)) from sprint_attempts where session_id = v_sess);
  end if;
  -- The re-asks: each missed list typed reversed and complete — right.
  select jsonb_agg(jsonb_build_object(
           'n', a.seq, 'reask', true,
           'typed', (select array_to_string(array_agg(v order by v::int desc), ',')
                       from unnest(string_to_array(x.it->>'answer', ',')) v),
           'skipped', false, 'interrupted', false, 'rt_ms', 3000,
           'offset_ms', 90000 + a.seq, 'modality', 'keyboard'))
    into v_att
    from sprint_attempts a
    join sprint_sessions s on s.id = a.session_id
    cross join lateral (select it from jsonb_array_elements(s.items) it where (it->>'n')::int = a.seq) x
   where a.session_id = v_sess and not a.correct;
  if v_att is null then raise exception 'FAIL D4: nothing was missed (vacuous)'; end if;
  perform save_sprint_attempts(v_sess, v_att, null, true, 'vfy');
  if exists (select 1 from sprint_attempts where session_id = v_sess and reask and not correct)
     or not exists (select 1 from sprint_attempts where session_id = v_sess and reask) then
    raise exception 'FAIL D4: the re-asks';
  end if;

  raise exception 'EXPECTED ROLLBACK';
end
$vfy$;
