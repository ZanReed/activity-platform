-- verify-0120.sql — fact-id aliases and answer_match (migration 0120, the
-- number-facts importer slice; docs/design/number-facts-family-split.md →
-- "As built — the importer slice"). Run with `pnpm verify:auth --target
-- live|local`. §A and §B read only; §C and §D are self-fixturing
-- EXPECTED-ROLLBACK blocks, so nothing persists (P7).
--
--   §A posture: the alias table is locked and insert-only; answer_match is
--      constrained to listed families; the 2-argument fact_sprint_log is gone;
--      the helpers are not client-callable.
--   §B the LIVE aliases (C-201's ask): every alias of every mirrored revision
--      points at a fact of that revision; no key is still one of its facts;
--      every key was a fact of a revision mirrored before it (for 159042e7…,
--      of 2d20d8c9…); an alias-carrying revision drops no earlier alias.
--      Vacuously true until the first revision with aliases is mirrored.
--   §C sync_fact_scope's gates: a value that is not a fact, a key that still
--      is one, answer_match on a generated family, a malformed alias — each
--      refused; a good mirror stores both keys, re-mirrors as unchanged, and a
--      changed alias is refused as divergent.
--   §D a fixture rename end to end. Old revision O (families m, q), a check
--      and a practice session on O; then revision N splits m and q into a, b,
--      d, adds c, and a listed text family r. Students' history, labels and a
--      teacher's choices read through the aliases; r grades as text in the
--      check and in practice, and both payloads carry "match": "text".
--
-- ⚠ ALSO RE-RUN on live after applying 0120 (each reads something it restated):
-- verify-0044 to -0051, -0064, -0065, -0068, -0071, -0091, -0108, -0116, -0119
-- (all green on a local stack at 0120, 2026-12-09).
--
-- Mutation-tested 2026-12-09, each red then green when restored: history
-- ignoring the aliases (D1); no label carried (D3); no choice carried, and a
-- carried OFF ignoring an unchosen source (D4); text without the leading-zero
-- allowance, and text graded as a number (D5); check items losing `match`
-- (D5); the practice save ignoring `match` (D6); sync keeping a key that is
-- still a fact (C2) and a revision that drops an alias (C7). NOT reachable
-- here: a direct label beating an inherited one for a family id that survives
-- into the new revision (design doc → "As built — the importer slice").

-- @section A-catalog-posture
-- @expect-rows
select 'alias_table_locked',
       (select relrowsecurity and relforcerowsecurity from pg_class where oid = 'fact_scope_alias'::regclass)
       and not exists (select 1 from pg_policies where tablename = 'fact_scope_alias')
       and not has_table_privilege('authenticated', 'fact_scope_alias', 'select')
       and not has_table_privilege('anon', 'fact_scope_alias', 'select'),
       'RLS forced, no policies, no client grants';
select 'alias_table_insert_only',
       (select count(*) = 2 from pg_trigger
         where tgrelid = 'fact_scope_alias'::regclass and not tgisinternal
           and tgfoid = 'fact_scope_insert_only()'::regprocedure),
       'update, delete and truncate are refused like the rest of the mirror';
select 'answer_match_listed_only',
       exists (select 1 from pg_constraint
                where conrelid = 'fact_scope_family'::regclass
                  -- 0121 replaced _listed with _kind (adds "set" on factors)
                  and conname in ('fact_scope_family_answer_match_listed',
                                  'fact_scope_family_answer_match_kind'))
       and (select attnotnull from pg_attribute
             where attrelid = 'fact_scope_family'::regclass and attname = 'answer_match'),
       'answer_match is not null, and text only on a listed family';
select 'sprint_log_one_signature',
       (select count(*) = 1
               and bool_and(pg_get_function_identity_arguments(p.oid)
                            = 'p_class_id uuid, p_student_id uuid, p_rev text, p_grammar integer')
          from pg_proc p join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public' and p.proname = 'fact_sprint_log'),
       'fact_sprint_log takes the revision it reads history for; the 2-argument form is gone';
select 'helpers_not_client_callable',
       not has_function_privilege('authenticated', 'fact_sprint_log(uuid,uuid,text,integer)', 'execute')
       and not has_function_privilege('anon', 'fact_sprint_log(uuid,uuid,text,integer)', 'execute')
       and not has_function_privilege('authenticated', 'class_fact_family_choices(uuid,text,integer)', 'execute')
       and not has_function_privilege('anon', 'class_fact_family_choices(uuid,text,integer)', 'execute')
       and not has_function_privilege('authenticated', 'class_fact_families(uuid,text,integer,integer)', 'execute')
       and not has_function_privilege('anon', 'class_fact_families(uuid,text,integer,integer)', 'execute')
       and not has_function_privilege('authenticated', 'fact_answer_correct(text,text,text)', 'execute')
       and not has_function_privilege('anon', 'fact_answer_correct(text,text,text)', 'execute'),
       'the history, choice and grading helpers trust their caller';
select 'definers_pinned',
       (select bool_and(p.prosecdef and p.proconfig @> array['search_path=public'])
          from pg_proc p join pg_namespace n on n.oid = p.pronamespace and n.nspname = 'public'
         where p.proname in ('fact_sprint_log', 'class_fact_family_choices', 'class_fact_families',
                             'sync_fact_scope', 'fact_sprint_state', 'fact_sprint_families',
                             'open_fact_probe', 'fact_probe_entry', 'fact_sprint_entry',
                             'fact_sprint_payload', 'save_fact_attempts', 'save_sprint_attempts',
                             'fact_probe_overview')),
       'every restated reader is a definer with a pinned search_path';

-- @section B-live-aliases
-- @expect-rows
select 'alias_values_are_facts',
       not exists (select 1 from fact_scope_alias al
                    where not exists (select 1 from fact_scope_fact x
                                       where x.registry_rev = al.registry_rev
                                         and x.fact_grammar_rev = al.fact_grammar_rev
                                         and x.fact_id = al.new_fact_id)),
       'every value is a fact of the revision that carries it (' ||
         (select count(*) from fact_scope_alias) || ' aliases mirrored)';
select 'alias_keys_retired',
       not exists (select 1 from fact_scope_alias al
                     join fact_scope_fact x
                       on x.registry_rev = al.registry_rev and x.fact_grammar_rev = al.fact_grammar_rev
                      and x.fact_id = al.old_fact_id),
       'no key is still a fact of its own revision, so no value is a key (no chains)';
select 'alias_keys_were_facts',
       not exists (select 1 from fact_scope_alias al
                     join fact_scope_revision r
                       on r.registry_rev = al.registry_rev and r.fact_grammar_rev = al.fact_grammar_rev
                    where not exists (select 1 from fact_scope_fact x
                                        join fact_scope_revision rx
                                          on rx.registry_rev = x.registry_rev and rx.fact_grammar_rev = x.fact_grammar_rev
                                       where x.fact_id = al.old_fact_id
                                         and rx.mirrored_at < r.mirrored_at)),
       'every key was a fact of a revision mirrored earlier';
select 'c201_keys_are_2d20d8c9_facts',
       not exists (select 1 from fact_scope_alias al
                    where al.registry_rev like '159042e7%'
                      and not exists (select 1 from fact_scope_fact x
                                       where x.registry_rev like '2d20d8c9%' and x.fact_id = al.old_fact_id))
       -- once mirrored, revision 159042e7 carries C-203's 187 aliases
       and (not exists (select 1 from fact_scope_revision where registry_rev like '159042e7%')
            or (select count(distinct old_fact_id) from fact_scope_alias where registry_rev like '159042e7%') = 187),
       'C-201: every key of revision 159042e7… is a fact of revision 2d20d8c9… (' ||
         (select count(*) from fact_scope_alias where registry_rev like '159042e7%') || ' keys)';
select 'aliases_append_only',
       not exists (select 1
                     from fact_scope_alias older
                     join fact_scope_revision ro
                       on ro.registry_rev = older.registry_rev and ro.fact_grammar_rev = older.fact_grammar_rev
                     join fact_scope_revision rn on rn.mirrored_at > ro.mirrored_at
                    where not exists (select 1 from fact_scope_alias a
                                       where a.registry_rev = rn.registry_rev and a.fact_grammar_rev = rn.fact_grammar_rev
                                         and a.old_fact_id = older.old_fact_id)
                      and not exists (select 1 from fact_scope_fact x
                                       where x.registry_rev = rn.registry_rev and x.fact_grammar_rev = rn.fact_grammar_rev
                                         and x.fact_id = older.old_fact_id)),
       'every later revision carries each earlier alias key, as a key or (a re-mirror of an older revision) as a fact';
select 'text_match_on_listed_only',
       not exists (select 1 from fact_scope_family where answer_match = 'text' and kind <> 'listed'),
       'answer_match text on ' ||
         (select count(*) from fact_scope_family where answer_match = 'text') || ' listed families, no generated one';

-- @section C-sync-gates
-- @expect-error EXPECTED ROLLBACK
do $vfy$
declare
  v_base jsonb;
  v_m    jsonb;
  v_res  jsonb;
  v_got  text;
begin
  v_base := jsonb_build_object(
    'registry_rev', repeat('c', 64), 'fact_grammar_rev', 2, 'graph_version', '0.0.0',
    'fact_probe', '{"floor_factor_k": 0.8, "accuracy_threshold": 0.9, "facts_met_threshold": 0.8,
                    "response_ceiling_s": 15, "min_items_per_family": 5, "practice_window": 10}'::jsonb,
    'year_scope', '{"7": {"adds": ["fact.vfy120c.g", "fact.vfy120c.r"], "cumulative": ["fact.vfy120c.g", "fact.vfy120c.r"], "description": null}}'::jsonb,
    'fraction_names', '{}'::jsonb, 'family_groups', null, 'probe_parts', null,
    'families', jsonb_build_array(
      jsonb_build_object('family_id', 'fact.vfy120c.g', 'ord', 0, 'kind', 'generated', 'name', 'G',
        'source_year', 5, 'operation', 'square', 'criterion_s', 3, 'turnaround', false, 'weight', 1,
        'fact_count', 2, 'strategy', null, 'answer_match', 'number'),
      jsonb_build_object('family_id', 'fact.vfy120c.r', 'ord', 1, 'kind', 'listed', 'name', 'R',
        'source_year', 7, 'operation', null, 'criterion_s', 5, 'turnaround', false, 'weight', 1,
        'fact_count', 1, 'strategy', null, 'answer_match', 'text')),
    'facts', jsonb_build_array(
      jsonb_build_object('fact_id', 'fact.vfy120c.g:2', 'family_id', 'fact.vfy120c.g', 'ord', 0,
        'operands', '[2]'::jsonb, 'answer', '4', 'display', '2² = __', 'spoken', 'two squared',
        'display_swapped', null, 'spoken_swapped', null),
      jsonb_build_object('fact_id', 'fact.vfy120c.g:3', 'family_id', 'fact.vfy120c.g', 'ord', 1,
        'operands', '[3]'::jsonb, 'answer', '9', 'display', '3² = __', 'spoken', 'three squared',
        'display_swapped', null, 'spoken_swapped', null),
      jsonb_build_object('fact_id', 'fact.vfy120c.r.a', 'family_id', 'fact.vfy120c.r', 'ord', 0,
        'operands', null, 'answer', '0.40', 'display', 'Round 0.396 to 2 d.p.: __', 'spoken', 'round',
        'display_swapped', null, 'spoken_swapped', null)),
    -- This fixture's own alias first (C1/C2 edit index 0), then every alias
    -- key already mirrored (pointed at a fixture fact), so the append-only
    -- rule holds on a stack that has real aliases too.
    'aliases', jsonb_build_array(
      jsonb_build_object('old_fact_id', 'fact.vfy120c.old:2', 'new_fact_id', 'fact.vfy120c.g:2'))
      || coalesce((select jsonb_agg(jsonb_build_object('old_fact_id', k, 'new_fact_id', 'fact.vfy120c.g:2') order by k)
                     from (select distinct old_fact_id k from fact_scope_alias) e), '[]'::jsonb));

  -- C1: an alias pointing at no fact of the revision
  v_got := null;
  begin
    perform sync_fact_scope(jsonb_set(v_base, '{aliases,0,new_fact_id}', '"fact.vfy120c.g:7"'), true);
  exception when others then v_got := sqlerrm;
  end;
  if v_got is null or v_got not like '%points at no fact%' then raise exception 'FAIL C1: %', coalesce(v_got, 'accepted'); end if;

  -- C2: an alias key that is still a fact of the revision (a chain would follow)
  v_got := null;
  begin
    perform sync_fact_scope(jsonb_set(v_base, '{aliases,0,old_fact_id}', '"fact.vfy120c.g:3"'), true);
  exception when others then v_got := sqlerrm;
  end;
  if v_got is null or v_got not like '%still a fact%' then raise exception 'FAIL C2: %', coalesce(v_got, 'accepted'); end if;

  -- C3: answer_match on a generated family
  v_got := null;
  begin
    perform sync_fact_scope(jsonb_set(v_base, '{families,0,answer_match}', '"text"'), true);
  exception when others then v_got := sqlerrm;
  end;
  if v_got is null or v_got not like '%listed families only%' then raise exception 'FAIL C3: %', coalesce(v_got, 'accepted'); end if;

  -- C4: a malformed alias
  v_got := null;
  begin
    perform sync_fact_scope(jsonb_set(v_base, '{aliases,0}', '{"old_fact_id": "fact.vfy120c.old:2"}'), true);
  exception when others then v_got := sqlerrm;
  end;
  if v_got is distinct from 'sync_fact_scope: malformed mirror' then raise exception 'FAIL C4: %', coalesce(v_got, 'accepted'); end if;

  -- C5: a good mirror stores both keys; a dry run first writes nothing
  v_res := sync_fact_scope(v_base, false);
  if v_res->>'status' <> 'new' or (v_res->>'schema')::int < 4  -- 0121 says 5
     or (v_res->>'aliases')::int <> jsonb_array_length(v_base->'aliases')
     or (v_res->>'aliases_missing')::int <> 0
     or exists (select 1 from fact_scope_alias where registry_rev = repeat('c', 64)) then
    raise exception 'FAIL C5: dry run %', v_res;
  end if;
  v_res := sync_fact_scope(v_base, true);
  if v_res->>'status' <> 'mirrored'
     or (select new_fact_id from fact_scope_alias
          where registry_rev = repeat('c', 64) and old_fact_id = 'fact.vfy120c.old:2') is distinct from 'fact.vfy120c.g:2'
     or (select string_agg(family_id || '=' || answer_match, ' ' order by family_id) from fact_scope_family
          where registry_rev = repeat('c', 64)) is distinct from 'fact.vfy120c.g=number fact.vfy120c.r=text' then
    raise exception 'FAIL C5: mirrored %', v_res;
  end if;

  -- C5b: the alias table refuses update, delete and truncate (P3: fired)
  v_got := null;
  begin update fact_scope_alias set new_fact_id = new_fact_id where registry_rev = repeat('c', 64);
  exception when others then v_got := sqlerrm; end;
  if v_got is null or v_got not like '%insert-only%' then raise exception 'FAIL C5b: update %', coalesce(v_got, 'allowed'); end if;
  v_got := null;
  begin delete from fact_scope_alias where registry_rev = repeat('c', 64);
  exception when others then v_got := sqlerrm; end;
  if v_got is null or v_got not like '%insert-only%' then raise exception 'FAIL C5b: delete %', coalesce(v_got, 'allowed'); end if;
  v_got := null;
  begin truncate fact_scope_alias;
  exception when others then v_got := sqlerrm; end;
  if v_got is null or v_got not like '%insert-only%' then raise exception 'FAIL C5b: truncate %', coalesce(v_got, 'allowed'); end if;

  -- C6: the same again is unchanged; a family without answer_match still
  --     compares equal (number is the default); a changed alias is divergent
  v_res := sync_fact_scope(v_base #- '{families,0,answer_match}', true);
  if v_res->>'status' <> 'unchanged' then raise exception 'FAIL C6: re-mirror %', v_res; end if;
  v_got := null;
  begin
    perform sync_fact_scope(jsonb_set(v_base, '{aliases,0,new_fact_id}', '"fact.vfy120c.g:3"'), true);
  exception when others then v_got := sqlerrm;
  end;
  if v_got is null or v_got not like '%DIFFERENT content%' then raise exception 'FAIL C6: changed alias %', coalesce(v_got, 'accepted'); end if;
  v_got := null;
  begin
    perform sync_fact_scope(v_base - 'aliases', true);
  exception when others then v_got := sqlerrm;
  end;
  if v_got is null or v_got not like '%DIFFERENT content%' then raise exception 'FAIL C6: dropped alias %', coalesce(v_got, 'accepted'); end if;

  -- C7: append-only across revisions (C-201). A later revision that carries
  --     aliases but drops c's is refused; one with no aliases is REPORTED
  --     (the importer refuses it); one that has the old id as a fact again (a
  --     re-mirror of an older revision) is fine.
  v_m := jsonb_set(v_base, '{registry_rev}', to_jsonb(repeat('d', 64)));
  v_got := null;
  begin
    perform sync_fact_scope(jsonb_set(v_m, '{aliases,0,old_fact_id}', '"fact.vfy120c.other:5"'), true);
  exception when others then v_got := sqlerrm;
  end;
  if v_got is null or v_got not like '%earlier revision carries are missing%' then
    raise exception 'FAIL C7: a dropped alias %', coalesce(v_got, 'accepted');
  end if;
  v_res := sync_fact_scope(v_m - 'aliases', false);
  if (v_res->>'aliases_missing')::int < 1 then raise exception 'FAIL C7: not reported %', v_res; end if;
  v_m := jsonb_set(jsonb_set(jsonb_set(v_m, '{aliases}', (v_m->'aliases') - 0),
                   '{facts}', (v_m->'facts') || jsonb_build_array(jsonb_build_object(
                     'fact_id', 'fact.vfy120c.old:2', 'family_id', 'fact.vfy120c.g', 'ord', 2,
                     'operands', '[2]'::jsonb, 'answer', '4', 'display', 'old 2² = __', 'spoken', 'old',
                     'display_swapped', null, 'spoken_swapped', null))),
                   '{families,0,fact_count}', '3');
  v_res := sync_fact_scope(v_m, true);
  if v_res->>'status' <> 'mirrored' or (v_res->>'aliases_missing')::int <> 0 then
    raise exception 'FAIL C7: the old id as a fact again %', v_res;
  end if;

  raise exception 'EXPECTED ROLLBACK';
end
$vfy$;

-- @section D-rename-end-to-end
-- @expect-error EXPECTED ROLLBACK
do $vfy$
declare
  v_o      text := repeat('a', 64);
  v_n      text := repeat('b', 64);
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
  v_n_raw  integer;
begin
  insert into auth.users (id, email, raw_user_meta_data)
  select u, 'vfy0120-' || o || '@vfy0120.example', '{}'::jsonb
    from unnest(array[v_t, v_s]) with ordinality x(u, o);
  update users set role = 'teacher', timezone = 'UTC' where id = v_t;
  update users set role = 'student' where id = v_s;
  insert into classes (teacher_id, name, age_assertion_by, assertion_text_version, school_year_ends_on)
  values (v_t, 'vfy 0120', v_t, 'vfy', current_date + 100) returning id, join_code into v_k, v_code;
  insert into class_members (class_id, student_id) values (v_k, v_s);

  -- ---- revision O: m (facts 1–10) and q (facts 1–10), Year 7 ----------------
  insert into fact_scope_revision (
    registry_rev, fact_grammar_rev, graph_version, floor_factor_k, accuracy_threshold,
    facts_met_threshold, response_ceiling_s, min_items_per_family, practice_window,
    year_scope, fraction_names, family_count, fact_count, mirrored_at, sprint)
  values (v_o, 1, '0.0.0', 0.8, 0.8, 0.8, 15, 5, 10,
    '{"7": {"adds": ["fact.vfy120o.m","fact.vfy120o.q"], "cumulative": ["fact.vfy120o.m","fact.vfy120o.q"], "description": "o7"}}'::jsonb,
    '{}'::jsonb, 2, 20, '2998-01-01', v_sprint);
  insert into fact_scope_family (registry_rev, fact_grammar_rev, family_id, ord, kind, name,
    source_year, operation, criterion_s, turnaround, weight, fact_count)
  values (v_o, 1, 'fact.vfy120o.m', 0, 'generated', 'M', 5, 'square', 3, false, 1, 10),
         (v_o, 1, 'fact.vfy120o.q', 1, 'generated', 'Q', 5, 'square', 3, false, 1, 10);
  insert into fact_scope_fact (registry_rev, fact_grammar_rev, fact_id, family_id, ord,
    operands, answer, display, spoken, display_swapped, spoken_swapped)
  select v_o, 1, 'fact.vfy120o.' || fam || ':' || g, 'fact.vfy120o.' || fam, g, array[g],
         (g + 10)::text, fam || g || ' = __', fam || ' ' || g, null, null
    from unnest(array['m', 'q']) fam, generate_series(1, 10) g;

  -- A check on O: every m fact right and quick (fluent), every q fact wrong
  -- (needs a strategy). Then a practice session on O, every item right.
  perform set_config('request.jwt.claims', json_build_object('sub', v_t)::text, true);
  v_probe := (open_fact_probe(v_k, 7)->>'probe_id')::uuid;
  select items into v_items from class_probes where id = v_probe;
  if jsonb_array_length(v_items) <> 20 or exists (select 1 from jsonb_array_elements(v_items) i where i ? 'match') then
    raise exception 'FAIL D0: the O check %', v_items;
  end if;
  perform set_config('request.jwt.claims', json_build_object('sub', v_s)::text, true);
  select jsonb_agg(jsonb_build_object(
           'n', (e->>'n')::int,
           'typed', case when e->>'family_id' = 'fact.vfy120o.q' then '0' else e->>'answer' end,
           'skipped', false, 'interrupted', false, 'rt_ms', 1200,
           'offset_ms', (e->>'n')::int * 2000, 'modality', 'keyboard') order by (e->>'n')::int)
    into v_att from jsonb_array_elements(v_items) e;
  perform save_fact_attempts(v_probe, v_att, '{"keyboard": 200, "keypad": null}'::jsonb, true, 'vfy');
  perform set_config('request.jwt.claims', json_build_object('sub', v_t)::text, true);
  perform close_fact_probe(v_probe);
  -- Everything in this block shares one now(): date the O check a day back so
  -- "the latest check" is unambiguous once the R check opens below.
  update class_probes set opened_at = opened_at - interval '1 day' where id = v_probe;
  perform set_fact_sprint(v_k, true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_s)::text, true);
  v_res := fact_sprint_entry(v_code, true);
  v_sess := (v_res->'session'->>'session_id')::uuid;
  if v_sess is null then raise exception 'FAIL D0: no O practice session %', v_res; end if;
  select jsonb_agg(jsonb_build_object(
           'n', (i->>'n')::int, 'reask', false, 'typed', i->>'answer',
           'skipped', false, 'interrupted', false, 'rt_ms', 1200,
           'offset_ms', (i->>'n')::int * 2000, 'modality', 'keyboard'))
    into v_att from sprint_sessions s, jsonb_array_elements(s.items) i where s.id = v_sess;
  perform save_sprint_attempts(v_sess, v_att, null, true, 'vfy');
  if not exists (select 1 from sprint_attempts where session_id = v_sess) then
    raise exception 'FAIL D0: no O practice attempts';
  end if;
  -- The teacher switches Q off (decision 2 carries it below).
  perform set_config('request.jwt.claims', json_build_object('sub', v_t)::text, true);
  perform set_class_fact_family(v_k, 7, 'fact.vfy120o.q', false);

  -- ---- revision N: m → a (1–5) + b (6–10); q → b (1, 2) + d (3–10); c new;
  --      r a listed text family in Year 8 only -----------------------------
  insert into fact_scope_revision (
    registry_rev, fact_grammar_rev, graph_version, floor_factor_k, accuracy_threshold,
    facts_met_threshold, response_ceiling_s, min_items_per_family, practice_window,
    year_scope, fraction_names, family_count, fact_count, mirrored_at, sprint)
  values (v_n, 2, '0.0.0', 0.8, 0.8, 0.8, 15, 5, 10,
    '{"7": {"adds": ["fact.vfy120n.a","fact.vfy120n.b","fact.vfy120n.c","fact.vfy120n.d"],
            "cumulative": ["fact.vfy120n.a","fact.vfy120n.b","fact.vfy120n.c","fact.vfy120n.d"], "description": "n7"},
      "8": {"adds": ["fact.vfy120n.r"], "cumulative": ["fact.vfy120n.r"], "description": "n8"}}'::jsonb,
    '{}'::jsonb, 5, 30, '2999-01-01', v_sprint);
  insert into fact_scope_family (registry_rev, fact_grammar_rev, family_id, ord, kind, name,
    source_year, operation, criterion_s, turnaround, weight, fact_count, answer_match)
  values (v_n, 2, 'fact.vfy120n.a', 0, 'generated', 'A', 5, 'square', 3, false, 1, 5, 'number'),
         (v_n, 2, 'fact.vfy120n.b', 1, 'generated', 'B', 5, 'square', 3, false, 1, 7, 'number'),
         (v_n, 2, 'fact.vfy120n.c', 2, 'generated', 'C', 5, 'square', 3, false, 1, 5, 'number'),
         (v_n, 2, 'fact.vfy120n.d', 3, 'generated', 'D', 5, 'square', 3, false, 1, 8, 'number'),
         (v_n, 2, 'fact.vfy120n.r', 4, 'listed',    'R', 7, null,     5, false, 1, 5, 'text');
  insert into fact_scope_fact (registry_rev, fact_grammar_rev, fact_id, family_id, ord,
    operands, answer, display, spoken, display_swapped, spoken_swapped)
  select v_n, 2, 'fact.vfy120n.' || f || ':' || g, 'fact.vfy120n.' || f, g, array[g],
         (g + 10)::text, f || g || ' = __', f || ' ' || g, null, null
    from (values ('a', 1, 5), ('b', 6, 10), ('b', 101, 102), ('c', 21, 25), ('d', 103, 110)) v(f, lo, hi),
         generate_series(lo, hi) g;
  insert into fact_scope_fact (registry_rev, fact_grammar_rev, fact_id, family_id, ord,
    operands, answer, display, spoken, display_swapped, spoken_swapped)
  values (v_n, 2, 'fact.vfy120n.r.p', 'fact.vfy120n.r', 0, null, '0.4',   'R1 = __', 'r one',   null, null),
         (v_n, 2, 'fact.vfy120n.r.q', 'fact.vfy120n.r', 1, null, '3.00',  'R2 = __', 'r two',   null, null),
         (v_n, 2, 'fact.vfy120n.r.s', 'fact.vfy120n.r', 2, null, '3.00',  'R3 = __', 'r three', null, null),
         (v_n, 2, 'fact.vfy120n.r.t', 'fact.vfy120n.r', 3, null, '-0.5',  'R4 = __', 'r four',  null, null),
         (v_n, 2, 'fact.vfy120n.r.u', 'fact.vfy120n.r', 4, null, '0.4',   'R5 = __', 'r five',  null, null);
  insert into fact_scope_alias (registry_rev, fact_grammar_rev, old_fact_id, new_fact_id)
  select v_n, 2, 'fact.vfy120o.m:' || g, 'fact.vfy120n.' || case when g <= 5 then 'a' else 'b' end || ':' || g
    from generate_series(1, 10) g
  union all
  select v_n, 2, 'fact.vfy120o.q:' || g, 'fact.vfy120n.' || case when g <= 2 then 'b' else 'd' end || ':' || (100 + g)
    from generate_series(1, 10) g;

  -- D1–D3 read with no class choices (D4 puts them back).
  delete from class_fact_family_choice where class_id = v_k;

  -- D1: history read for N reports N's ids and families, row for row; read
  --     for O it is untouched (the aliases belong to N)
  select count(*) into v_n_raw from fact_sprint_log(v_k, v_s, v_o, 1);
  if v_n_raw < 25 or exists (select 1 from fact_sprint_log(v_k, v_s, v_o, 1) g where g.fact_id not like 'fact.vfy120o.%') then
    raise exception 'FAIL D1: the O read (% rows)', v_n_raw;
  end if;
  if (select count(*) from fact_sprint_log(v_k, v_s, v_n, 2)) <> v_n_raw
     or exists (select 1 from fact_sprint_log(v_k, v_s, v_n, 2) g
                 where g.fact_id not like 'fact.vfy120n.%'
                    or g.family_id <> split_part(g.fact_id, ':', 1))
     or not exists (select 1 from fact_sprint_log(v_k, v_s, v_n, 2) g where g.source = 'sprint')
     or not exists (select 1 from fact_sprint_log(v_k, v_s, v_n, 2) g where g.source = 'check') then
    raise exception 'FAIL D1: the N read does not carry the aliases';
  end if;

  -- D2: the sprint's per-fact state on N: every renamed fact was seen (the
  --     check asked all 20), its misses kept; the new family's are unseen
  if (select count(*) from fact_sprint_state(v_k, v_s, v_n, 2, 7) s
       where s.family_id in ('fact.vfy120n.a', 'fact.vfy120n.b', 'fact.vfy120n.d') and s.seen) <> 20
     or (select count(*) from fact_sprint_state(v_k, v_s, v_n, 2, 7) s where s.missed) <> 10
     or exists (select 1 from fact_sprint_state(v_k, v_s, v_n, 2, 7) s
                 where s.family_id = 'fact.vfy120n.c' and s.seen) then
    raise exception 'FAIL D2: the state on N';
  end if;

  -- D3: labels (decision 1): A from M only → fluent; D from Q only → needs a
  --     strategy; B from M and Q (they disagree) → not judged; C new → not judged
  select string_agg(right(family_id, 1) || ':' || label, ' ' order by family_id) into v_got
    from fact_sprint_families(v_k, v_s, v_n, 2, 7);
  if v_got is distinct from 'a:fluent b:not_judged c:not_judged d:needs_strategy' then
    raise exception 'FAIL D3: labels %', v_got;
  end if;

  -- D3b: a check on N replaces inheritance: the label of a family it asked is
  --      its own (A all wrong → needs a strategy, not the inherited fluent).
  perform set_config('request.jwt.claims', json_build_object('sub', v_t)::text, true);
  v_probe := (open_fact_probe(v_k, 7)->>'probe_id')::uuid;
  select items into v_items from class_probes where id = v_probe;
  perform set_config('request.jwt.claims', json_build_object('sub', v_s)::text, true);
  select jsonb_agg(jsonb_build_object(
           'n', (e->>'n')::int,
           'typed', case when e->>'family_id' = 'fact.vfy120n.a' then '0' else e->>'answer' end,
           'skipped', false, 'interrupted', false, 'rt_ms', 1200,
           'offset_ms', (e->>'n')::int * 2000, 'modality', 'keyboard') order by (e->>'n')::int)
    into v_att from jsonb_array_elements(v_items) e;
  perform save_fact_attempts(v_probe, v_att, '{"keyboard": 200, "keypad": null}'::jsonb, true, 'vfy');
  perform set_config('request.jwt.claims', json_build_object('sub', v_t)::text, true);
  perform close_fact_probe(v_probe);
  update class_probes set opened_at = opened_at - interval '12 hours' where id = v_probe;
  select string_agg(right(family_id, 1) || ':' || label, ' ' order by family_id) into v_got
    from fact_sprint_families(v_k, v_s, v_n, 2, 7);
  if v_got is distinct from 'a:needs_strategy b:fluent c:fluent d:fluent' then
    raise exception 'FAIL D3b: labels after a check on N %', v_got;
  end if;

  -- D4: choices (decision 2). The teacher's Q off (made on O, above) carries
  --     to D (its only source) but not to B (its other source, M, has no
  --     choice, so B keeps the baseline).
  insert into class_fact_family_choice (class_id, family_id, included) values (v_k, 'fact.vfy120o.q', false);
  select string_agg(family_id, ',' order by family_id) into v_got from class_fact_families(v_k, v_n, 2, 7);
  if v_got is distinct from 'fact.vfy120n.a,fact.vfy120n.b,fact.vfy120n.c' then
    raise exception 'FAIL D4: Q off carried %', v_got;
  end if;
  -- B (sources M unchosen, Q off) has NO carried choice: the baseline, not "on".
  if (select string_agg(family_id || '=' || included || '/' || carried, ' ' order by family_id)
        from class_fact_family_choices(v_k, v_n, 2)) is distinct from 'fact.vfy120n.d=false/true' then
    raise exception 'FAIL D4: the helper after Q off';
  end if;
  -- The sprint follows: D is not practised.
  if exists (select 1 from fact_sprint_families(v_k, v_s, v_n, 2, 7) where family_id = 'fact.vfy120n.d') then
    raise exception 'FAIL D4: the sprint still works on D';
  end if;
  -- M on as well: carried to A and B (any source on); D stays off.
  insert into class_fact_family_choice (class_id, family_id, included) values (v_k, 'fact.vfy120o.m', true);
  if (select string_agg(family_id || '=' || included || '/' || carried, ' ' order by family_id)
        from class_fact_family_choices(v_k, v_n, 2))
     is distinct from 'fact.vfy120n.a=true/true fact.vfy120n.b=true/true fact.vfy120n.d=false/true' then
    raise exception 'FAIL D4: the choices helper';
  end if;
  -- A direct choice on the new family wins over the carried one.
  insert into class_fact_family_choice (class_id, family_id, included) values (v_k, 'fact.vfy120n.d', true);
  if not exists (select 1 from class_fact_families(v_k, v_n, 2, 7) where family_id = 'fact.vfy120n.d') then
    raise exception 'FAIL D4: a direct choice did not win';
  end if;
  -- The overview (on N, now the newest) marks a carried choice as chosen.
  if not exists (select 1 from jsonb_array_elements(fact_probe_overview(v_k)->'years') y,
                               jsonb_array_elements(y->'skills') sk
                  where (y->>'year')::int = 7 and sk->>'family_id' = 'fact.vfy120n.a'
                    and (sk->>'chosen')::boolean) then
    raise exception 'FAIL D4: the overview does not mark the carried choice';
  end if;
  -- Year 8 is R alone for the rest: no choices, so the baseline.
  delete from class_fact_family_choice where class_id = v_k;

  -- D5: text match in the check (decision 3 as ruled, C-204)
  v_probe := (open_fact_probe(v_k, 8)->>'probe_id')::uuid;
  select items into v_items from class_probes where id = v_probe;
  if jsonb_array_length(v_items) <> 5
     or exists (select 1 from jsonb_array_elements(v_items) i where i->>'match' is distinct from 'text') then
    raise exception 'FAIL D5: the R check items %', v_items;
  end if;
  perform set_config('request.jwt.claims', json_build_object('sub', v_s)::text, true);
  v_res := fact_probe_entry(v_code);
  if (select count(*) from jsonb_array_elements(v_res->'items') i where i->>'match' = 'text') <> 5 then
    raise exception 'FAIL D5: the student''s items do not say match %', v_res;
  end if;
  select jsonb_agg(jsonb_build_object(
           'n', (e->>'n')::int,
           'typed', case e->>'fact_id'
                      when 'fact.vfy120n.r.p' then '.4'      -- leading zero dropped: right
                      when 'fact.vfy120n.r.q' then '3'       -- trailing zeros dropped: wrong
                      when 'fact.vfy120n.r.s' then '3.00'    -- exact: right
                      when 'fact.vfy120n.r.t' then '-.5'     -- negative, leading zero dropped: right
                      else '0.40' end,                       -- an extra zero: wrong
           'skipped', false, 'interrupted', false, 'rt_ms', 1500,
           'offset_ms', (e->>'n')::int * 2000, 'modality', 'keyboard') order by (e->>'n')::int)
    into v_att from jsonb_array_elements(v_items) e;
  perform save_fact_attempts(v_probe, v_att, '{"keyboard": 200, "keypad": null}'::jsonb, true, 'vfy');
  select string_agg(right(fa.fact_id, 1) || '=' || fa.correct, ' ' order by fa.fact_id) into v_got
    from practice_sessions ps join fact_attempts fa on fa.session_id = ps.id
   where ps.probe_id = v_probe;
  if v_got is distinct from 'p=true q=false s=true t=true u=false' then
    raise exception 'FAIL D5: check grading %', v_got;
  end if;
  perform set_config('request.jwt.claims', json_build_object('sub', v_t)::text, true);
  perform close_fact_probe(v_probe);

  -- D6: text match in practice (Year 8, R), and the payload says match
  perform set_config('request.jwt.claims', json_build_object('sub', v_s)::text, true);
  v_res := fact_sprint_entry(v_code, true);
  v_sess := (v_res->'session'->>'session_id')::uuid;
  if v_sess is null
     or (select count(*) from jsonb_array_elements(v_res->'session'->'items') i where i->>'match' = 'text') = 0
     or exists (select 1 from jsonb_array_elements(v_res->'session'->'items') i where i->>'match' is distinct from 'text')
     or exists (select 1 from sprint_sessions s, jsonb_array_elements(s.items) i
                 where s.id = v_sess and i->>'match' is distinct from 'text') then
    raise exception 'FAIL D6: the practice payload %', v_res;
  end if;
  select jsonb_agg(jsonb_build_object(
           'n', (i->>'n')::int, 'reask', false,
           'typed', case when i->>'answer' = '3.00' then '3' else regexp_replace(i->>'answer', '^(-?)0\.', '\1.') end,
           'skipped', false, 'interrupted', false, 'rt_ms', 1500,
           'offset_ms', (i->>'n')::int * 2000, 'modality', 'keyboard'))
    into v_att from sprint_sessions s, jsonb_array_elements(s.items) i where s.id = v_sess;
  perform save_sprint_attempts(v_sess, v_att, null, false, 'vfy');
  if exists (select 1 from sprint_attempts a
               join sprint_sessions s on s.id = a.session_id
               cross join lateral (select it from jsonb_array_elements(s.items) it
                                    where (it->>'n')::int = a.seq) x
              where a.session_id = v_sess
                and a.correct is distinct from (x.it->>'answer' <> '3.00'))
     or not exists (select 1 from sprint_attempts where session_id = v_sess and correct)
     or not exists (select 1 from sprint_attempts where session_id = v_sess and not correct) then
    raise exception 'FAIL D6: practice grading %',
      (select jsonb_agg(jsonb_build_array(typed, correct)) from sprint_attempts where session_id = v_sess);
  end if;
  -- A re-ask of a missed text item grades by the same rule ("3.00" now right).
  select jsonb_agg(jsonb_build_object(
           'n', a.seq, 'reask', true, 'typed', '3.00',
           'skipped', false, 'interrupted', false, 'rt_ms', 1500,
           'offset_ms', 90000 + a.seq, 'modality', 'keyboard'))
    into v_att from sprint_attempts a where a.session_id = v_sess and not a.correct;
  perform save_sprint_attempts(v_sess, v_att, null, true, 'vfy');
  if exists (select 1 from sprint_attempts where session_id = v_sess and reask and not correct)
     or not exists (select 1 from sprint_attempts where session_id = v_sess and reask) then
    raise exception 'FAIL D6: the re-ask';
  end if;

  raise exception 'EXPECTED ROLLBACK';
end
$vfy$;

-- @section E-grading-rule
-- @expect-rows
select 'text_rule',
       fact_answer_correct('.4', '0.4', 'text') and fact_answer_correct(' 0.4 ', '0.4', 'text')
       and fact_answer_correct('-.5', '-0.5', 'text') and fact_answer_correct('3.00', '3.00', 'text')
       and not fact_answer_correct('3', '3.00', 'text') and not fact_answer_correct('3.0', '3.00', 'text')
       and not fact_answer_correct('0.40', '0.4', 'text') and not fact_answer_correct('.40', '0.4', 'text')
       and not fact_answer_correct('', '0.4', 'text'),
       'text: the authored string, a missing leading zero accepted, nothing else loosened';
select 'number_rule',
       fact_answer_correct('.5', '0.5', null) and fact_answer_correct('0.50', '0.5', 'number')
       and fact_answer_correct('-3', '-3', null) and not fact_answer_correct('4', '5', null)
       and not fact_answer_correct('', '5', null) and not fact_answer_correct('-', '5', null),
       'number (CR-18): numeric equality, as before';
