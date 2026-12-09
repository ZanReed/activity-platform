-- verify-0119.sql — teachers choose which number-facts skills their class is
-- checked and practised on (migration 0119, R6;
-- docs/design/number-facts-family-split.md NF-7…NF-11). Run with
-- `pnpm verify:auth --target live|local`. §A reads the catalog only; §B is a
-- self-fixturing EXPECTED-ROLLBACK block, so nothing persists (P7).
--
-- §B builds its own registry revision (mirrored "in 2999", so it is the newest):
-- Year 7 = A + B, Year 8 = A + B + C. It then switches skills for one class and
-- reads every consumer: the effective list, the overview's counts and skills,
-- the check's allocation and the opened check, and the sprint's families.
--
-- Mutation-tested 2026-12-09 (as-built in the design doc), each red then green
-- when restored: the helper ignoring the override (B2); fact_sprint_families
-- reading the year scope again (B6); a choice deleted when it matches the
-- viewed year's baseline (B4); the last-skill check on the viewed year only
-- (B5).

-- @section A-catalog-posture
-- @expect-rows
select 'choice_table_locked',
       (select relrowsecurity and relforcerowsecurity from pg_class where oid = 'class_fact_family_choice'::regclass)
       and not exists (select 1 from pg_policies where tablename = 'class_fact_family_choice')
       and not has_table_privilege('authenticated', 'class_fact_family_choice', 'select')
       and not has_table_privilege('authenticated', 'class_fact_family_choice', 'insert')
       and not has_table_privilege('anon', 'class_fact_family_choice', 'select'),
       'RLS forced, no policies, no client grants: only the two RPCs write it';
select 'helpers_not_client_callable',
       not has_function_privilege('authenticated', 'class_fact_families(uuid,text,integer,integer)', 'execute')
       and not has_function_privilege('anon', 'class_fact_families(uuid,text,integer,integer)', 'execute')
       and not has_function_privilege('authenticated', 'fact_probe_allocate(text,integer,integer,uuid)', 'execute')
       and not has_function_privilege('authenticated', 'fact_probe_allocate_single(text,integer,integer,uuid)', 'execute'),
       'the effective list and the allocation trust their caller';
select 'old_allocate_signatures_gone',
       not exists (select 1 from pg_proc where oid::regprocedure::text in
                     ('fact_probe_allocate(text,integer,integer)', 'fact_probe_allocate_single(text,integer,integer)')),
       'the 3-argument allocations were dropped, not left as overloads';
select 'rpcs_posture',
       (select bool_and(p.prosecdef and p.proconfig @> array['search_path=public'])
          from pg_proc p join pg_namespace n on n.oid = p.pronamespace and n.nspname = 'public'
         where p.proname in ('set_class_fact_family', 'reset_class_fact_families', 'class_fact_families',
                             'fact_probe_allocate', 'fact_probe_allocate_single', 'open_fact_probe',
                             'fact_probe_overview', 'fact_sprint_families'))
       and has_function_privilege('authenticated', 'set_class_fact_family(uuid,integer,text,boolean)', 'execute')
       and not has_function_privilege('anon', 'set_class_fact_family(uuid,integer,text,boolean)', 'execute')
       and has_function_privilege('authenticated', 'reset_class_fact_families(uuid)', 'execute')
       and not has_function_privilege('anon', 'reset_class_fact_families(uuid)', 'execute'),
       'definers with a pinned search_path; the two writes are signed-in only';

-- @section B-choices
-- @expect-error EXPECTED ROLLBACK
do $vfy$
declare
  v_rev   text := repeat('e', 64);
  v_t     uuid := gen_random_uuid();
  v_t2    uuid := gen_random_uuid();
  v_s     uuid := gen_random_uuid();
  v_k     uuid;
  v_k2    uuid;
  v_ov    jsonb;
  v_y7    jsonb;
  v_y8    jsonb;
  v_got   text;
  v_open  jsonb;
  v_n     integer;
begin
  insert into auth.users (id, email, raw_user_meta_data)
  select u, 'vfy0119-' || o || '@vfy0119.example', '{}'::jsonb
    from unnest(array[v_t, v_t2, v_s]) with ordinality x(u, o);
  update users set role = 'teacher', timezone = 'UTC' where id in (v_t, v_t2);
  update users set role = 'student' where id = v_s;
  insert into classes (teacher_id, name, age_assertion_by, assertion_text_version, school_year_ends_on)
  values (v_t, 'vfy 0119', v_t, 'vfy', current_date + 100) returning id into v_k;
  insert into classes (teacher_id, name, age_assertion_by, assertion_text_version, school_year_ends_on)
  values (v_t, 'vfy 0119 archived', v_t, 'vfy', current_date + 100) returning id into v_k2;
  update classes set archived_at = now() where id = v_k2;
  insert into class_members (class_id, student_id) values (v_k, v_s);

  insert into fact_scope_revision (
    registry_rev, fact_grammar_rev, graph_version, floor_factor_k, accuracy_threshold,
    facts_met_threshold, response_ceiling_s, min_items_per_family, practice_window,
    year_scope, fraction_names, family_count, fact_count, mirrored_at)
  values (v_rev, 1, '0.0.0', 0.8, 0.9, 0.8, 15, 5, 10,
    '{"7": {"adds": ["fact.vfy119.a","fact.vfy119.b"], "cumulative": ["fact.vfy119.a","fact.vfy119.b"], "description": "vfy7"},
      "8": {"adds": ["fact.vfy119.c"], "cumulative": ["fact.vfy119.a","fact.vfy119.b","fact.vfy119.c"], "description": "vfy8"}}'::jsonb,
    '{}'::jsonb, 3, 60, '2999-01-01');
  insert into fact_scope_family (registry_rev, fact_grammar_rev, family_id, ord, kind, name,
    source_year, operation, criterion_s, turnaround, weight, fact_count)
  values (v_rev, 1, 'fact.vfy119.a', 0, 'generated', 'Fam A', 5, 'multiply', 3, false, 1, 20),
         (v_rev, 1, 'fact.vfy119.b', 1, 'generated', 'Fam B', 5, 'divide',   4, false, 1, 20),
         (v_rev, 1, 'fact.vfy119.c', 2, 'generated', 'Fam C', 7, 'cube',     5, false, 1, 20);
  insert into fact_scope_fact (registry_rev, fact_grammar_rev, fact_id, family_id, ord,
    operands, answer, display, spoken, display_swapped, spoken_swapped)
  select v_rev, 1, 'fact.vfy119.' || fam || ':' || g, 'fact.vfy119.' || fam, g, array[g],
         (g + 100)::text, upper(fam) || g || ' = __', fam || ' ' || g, null, null
    from unnest(array['a', 'b', 'c']) fam, generate_series(1, 20) g;

  -- ---- B1: no choices = the year's baseline ---------------------------------
  select string_agg(family_id, ',' order by family_id) into v_got from class_fact_families(v_k, v_rev, 1, 7);
  if v_got is distinct from 'fact.vfy119.a,fact.vfy119.b' then raise exception 'FAIL B1: baseline y7 %', v_got; end if;
  select string_agg(family_id, ',' order by family_id) into v_got from class_fact_families(null, v_rev, 1, 8);
  if v_got is distinct from 'fact.vfy119.a,fact.vfy119.b,fact.vfy119.c' then raise exception 'FAIL B1: null class y8 %', v_got; end if;

  -- ---- B2: B off (viewing Year 7) → off for the class in every year ----------
  perform set_config('request.jwt.claims', json_build_object('sub', v_t)::text, true);
  perform set_class_fact_family(v_k, 7, 'fact.vfy119.b', false);
  select string_agg(family_id, ',' order by family_id) into v_got from class_fact_families(v_k, v_rev, 1, 7);
  if v_got is distinct from 'fact.vfy119.a' then raise exception 'FAIL B2: y7 after B off %', v_got; end if;
  select string_agg(family_id, ',' order by family_id) into v_got from class_fact_families(v_k, v_rev, 1, 8);
  if v_got is distinct from 'fact.vfy119.a,fact.vfy119.c' then raise exception 'FAIL B2: y8 after B off %', v_got; end if;
  v_ov := fact_probe_overview(v_k);
  select y into v_y7 from jsonb_array_elements(v_ov->'years') y where (y->>'year')::int = 7;
  select y into v_y8 from jsonb_array_elements(v_ov->'years') y where (y->>'year')::int = 8;
  -- Year 7: one family → 30 items, its cap 20 → 20 (never more than its facts).
  if (v_y7->>'families')::int <> 1 or (v_y7->>'items')::int <> 20
     or (select jsonb_agg(jsonb_build_array(s->>'family_id', s->'baseline', s->'included') order by s->>'family_id')
           from jsonb_array_elements(v_y7->'skills') s)
        <> '[["fact.vfy119.a", true, true], ["fact.vfy119.b", true, false], ["fact.vfy119.c", false, false]]'::jsonb then
    raise exception 'FAIL B2: overview y7 %', v_y7;
  end if;
  if (v_y8->>'families')::int <> 2 then raise exception 'FAIL B2: overview y8 %', v_y8; end if;
  -- The baseline (no class) is untouched.
  select count(*) into v_n from fact_probe_allocate(v_rev, 1, 7);
  if v_n <> 2 then raise exception 'FAIL B2: the no-class allocation changed (% families)', v_n; end if;

  -- ---- B3: C on while viewing Year 7 (a later year's skill) ---------------------
  perform set_class_fact_family(v_k, 7, 'fact.vfy119.c', true);
  select string_agg(family_id, ',' order by family_id) into v_got from class_fact_families(v_k, v_rev, 1, 7);
  if v_got is distinct from 'fact.vfy119.a,fact.vfy119.c' then raise exception 'FAIL B3: %', v_got; end if;

  -- ---- B4: a choice is a row for EVERY year; setting it back keeps the row ---
  -- C off while viewing Year 8, then on and off again while viewing Year 7:
  -- C must stay off for Year 8 (a delete-on-baseline would have flipped it on).
  perform set_class_fact_family(v_k, 8, 'fact.vfy119.c', false);
  perform set_class_fact_family(v_k, 7, 'fact.vfy119.c', true);
  perform set_class_fact_family(v_k, 7, 'fact.vfy119.c', false);
  select string_agg(family_id, ',' order by family_id) into v_got from class_fact_families(v_k, v_rev, 1, 8);
  if v_got is distinct from 'fact.vfy119.a' then raise exception 'FAIL B4: Y8 after the Y7 round trip %', v_got; end if;
  -- B back on (its Y7 baseline): kept as a row, so reset is still offered.
  perform set_class_fact_family(v_k, 7, 'fact.vfy119.b', true);
  if not exists (select 1 from class_fact_family_choice
                  where class_id = v_k and family_id = 'fact.vfy119.b' and included) then
    raise exception 'FAIL B4: the choice was not kept';
  end if;
  v_ov := fact_probe_overview(v_k);
  if not exists (select 1 from jsonb_array_elements(v_ov->'years') y, jsonb_array_elements(y->'skills') sk
                  where (y->>'year')::int = 7 and sk->>'family_id' = 'fact.vfy119.b'
                    and (sk->>'chosen')::boolean and (sk->>'included')::boolean) then
    raise exception 'FAIL B4: the overview does not say B is chosen';
  end if;
  -- A repeated identical choice writes no second audit row.
  select count(*) into v_n from audit_log where target_id = v_k and metadata->>'op' = 'facts_skills';
  perform set_class_fact_family(v_k, 7, 'fact.vfy119.b', true);
  if (select count(*) from audit_log where target_id = v_k and metadata->>'op' = 'facts_skills') <> v_n then
    raise exception 'FAIL B4: a no-op was audited';
  end if;

  -- ---- B5: no year may be left with nothing on --------------------------------
  -- From a clean slate: B off → Y7 = A, Y8 = A + C. A off while VIEWING Year 8
  -- leaves Y8 with C, but empties Year 7 (the sprint may be on Year 7): refused.
  perform reset_class_fact_families(v_k);
  perform set_class_fact_family(v_k, 7, 'fact.vfy119.b', false);
  v_got := null;
  begin
    perform set_class_fact_family(v_k, 8, 'fact.vfy119.a', false);
  exception when others then v_got := sqlerrm;
  end;
  if v_got is distinct from 'last_skill' then raise exception 'FAIL B5: another year emptied: %', coalesce(v_got, 'no error'); end if;

  -- ---- B6: the check and the sprint follow the choice (A only, Year 7) --------
  v_open := open_fact_probe(v_k, 7);
  select string_agg(distinct f->>'family_id', ',') into v_got
    from class_probes p, jsonb_array_elements(p.families) f where p.id = (v_open->>'probe_id')::uuid;
  if v_got is distinct from 'fact.vfy119.a'
     or exists (select 1 from class_probes p, jsonb_array_elements(p.items) i
                 where p.id = (v_open->>'probe_id')::uuid and i->>'family_id' <> 'fact.vfy119.a') then
    raise exception 'FAIL B6: the check asked %', v_got;
  end if;
  select string_agg(family_id, ',' order by family_id) into v_got from fact_sprint_families(v_k, v_s, v_rev, 1, 7);
  if v_got is distinct from 'fact.vfy119.a' then raise exception 'FAIL B6: the sprint works on %', v_got; end if;
  perform close_fact_probe((v_open->>'probe_id')::uuid);

  -- ---- B7: Year 7 out of range is refused ------------------------------------
  v_got := null;
  begin perform set_class_fact_family(v_k, 11, 'fact.vfy119.a', true); exception when others then v_got := sqlerrm; end;
  if v_got is distinct from 'year_not_available' then raise exception 'FAIL B7: %', coalesce(v_got, 'accepted'); end if;

  -- ---- B8: reset clears every choice, and that is audited --------------------
  select count(*) into v_n from class_fact_family_choice where class_id = v_k;
  if (reset_class_fact_families(v_k)->>'cleared')::int <> v_n or v_n = 0 then raise exception 'FAIL B8: reset count %', v_n; end if;
  select string_agg(family_id, ',' order by family_id) into v_got from class_fact_families(v_k, v_rev, 1, 7);
  if v_got is distinct from 'fact.vfy119.a,fact.vfy119.b' then raise exception 'FAIL B8: after reset %', v_got; end if;
  if not exists (select 1 from audit_log where target_id = v_k and action = 'class.update'
                    and metadata->>'op' = 'facts_skills_reset' and (metadata->>'cleared')::int = v_n) then
    raise exception 'FAIL B8: the reset was not audited';
  end if;

  -- ---- B9: who may change it --------------------------------------------------
  v_got := null;
  begin perform set_class_fact_family(v_k, 7, 'fact.vfy119.zz', false); exception when others then v_got := sqlerrm; end;
  if v_got is distinct from 'unknown_family' then raise exception 'FAIL B9: unknown family %', v_got; end if;
  v_got := null;
  begin perform set_class_fact_family(v_k2, 7, 'fact.vfy119.b', false); exception when others then v_got := sqlerrm; end;
  if v_got is distinct from 'class_archived' then raise exception 'FAIL B9: archived class %', v_got; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', v_t2)::text, true);
  v_got := null;
  begin perform set_class_fact_family(v_k, 7, 'fact.vfy119.b', false); exception when others then v_got := sqlstate; end;
  if v_got is distinct from '42501' then raise exception 'FAIL B9: another teacher %', v_got; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', v_s)::text, true);
  v_got := null;
  begin perform reset_class_fact_families(v_k); exception when others then v_got := sqlstate; end;
  if v_got is distinct from '42501' then raise exception 'FAIL B9: a student %', v_got; end if;

  raise exception 'EXPECTED ROLLBACK';
end
$vfy$;
