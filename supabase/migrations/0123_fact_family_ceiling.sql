-- =============================================================================
-- 0123_fact_family_ceiling.sql — a number-facts family's own response ceiling
-- (C-206 ask-back, accepted; docs/design/number-facts-family-split.md →
-- "As built — the per-family ceiling"; design pass C1–C3 "Yes to all four"
-- 2026-12-10)
-- -----------------------------------------------------------------------------
-- The curriculum side ruled 15 s too short for listing factors: their revision
-- c16e11b0 (PR #102) gives fact.factors.1-20 20 s and fact.factors.21-40 30 s,
-- net of typing. An optional family key, `response_ceiling_s`: above the
-- family's criterion_s, at most 60; absent = the registry-wide value.
--
--   §A fact_scope_family.response_ceiling_s (null = the registry-wide value),
--      checked as above. sync_fact_scope mirrors and compares it; schema 6
--      (the importer refuses a registry carrying it against less).
--   §B C2: each family on a check's and a practice session's `families`
--      snapshot gets its effective `ceiling_s` (open_fact_probe,
--      fact_sprint_entry), so an open check keeps what it opened with; every
--      judgment reads the family's ceiling, else the session's (a snapshot from
--      before has none, so nothing past changes): fact_probe_judged (the
--      check's timeout, "correct", the time a timed-out attempt adds to the
--      rate), fact_sprint_log, fact_sprint_score, fact_sprint_best.
--   §C C3: an item carries `ceiling_s` only when its family's differs from the
--      session's (open_fact_probe, fact_sprint_entry stamp it;
--      fact_probe_entry, fact_sprint_payload pass it), for the browser's
--      "Stuck? Skip is fine." and its done count. The warm-up keeps the
--      session's.
--   GUI rule (Fable review): fact_probe_overview's skills carry
--      `response_ceiling_s` and `default_ceiling_s`, so the skills panel can
--      show a skill's own time limit; the results read it from the check's
--      `families` snapshot (unchanged function).
--
-- Bodies of restated functions are the live definitions (pg_get_functiondef on
-- a local stack at 0122) with only the lines marked 0123 changed.
--
-- Personal data: none (curriculum content and how existing rows are read).
-- =============================================================================

-- §A ---------------------------------------------------------------------------
-- A nullable column with no default: catalogue-only, no row is touched.
alter table fact_scope_family
  add column response_ceiling_s numeric
    check (response_ceiling_s is null or (response_ceiling_s > 0 and response_ceiling_s <= 60)),
  add constraint fact_scope_family_ceiling_above_criterion
    check (response_ceiling_s is null or response_ceiling_s > criterion_s);
comment on column fact_scope_family.response_ceiling_s is
  '0123 (C-206): this family''s own response ceiling in seconds, net of typing; null = the revision''s response_ceiling_s.';


-- sync_fact_scope
CREATE OR REPLACE FUNCTION public.sync_fact_scope(p_mirror jsonb, p_apply boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_rev      text;
  v_grammar  integer;
  v_families jsonb;
  v_facts    jsonb;
  v_head     jsonb;
  v_latest   jsonb;
  v_diff     bigint;
  v_status   text;
  v_aliases  jsonb;
  v_bad      text;
  v_missing  bigint;
begin
  if p_mirror is null or jsonb_typeof(p_mirror) <> 'object'
     or jsonb_typeof(p_mirror->'families') is distinct from 'array'
     or jsonb_typeof(p_mirror->'facts') is distinct from 'array'
     or jsonb_typeof(p_mirror->'fact_probe') is distinct from 'object'
     or p_mirror->>'registry_rev' is null
     or p_mirror->>'fact_grammar_rev' is null
     -- 0120: aliases, when present, are [{old_fact_id, new_fact_id}] of text.
     or jsonb_typeof(coalesce(p_mirror->'aliases', '[]'::jsonb)) <> 'array'
     or exists (select 1 from jsonb_array_elements(coalesce(p_mirror->'aliases', '[]'::jsonb)) a
                 where jsonb_typeof(a) <> 'object'
                    or jsonb_typeof(a->'old_fact_id') is distinct from 'string'
                    or jsonb_typeof(a->'new_fact_id') is distinct from 'string'
                    or (select count(*) from jsonb_object_keys(a)) <> 2) then
    raise exception 'sync_fact_scope: malformed mirror';
  end if;

  v_rev      := p_mirror->>'registry_rev';
  v_grammar  := (p_mirror->>'fact_grammar_rev')::integer;
  v_families := p_mirror->'families';
  v_facts    := p_mirror->'facts';
  v_aliases  := coalesce(p_mirror->'aliases', '[]'::jsonb);
  if jsonb_array_length(v_facts) > 50000 then
    raise exception 'sync_fact_scope: % facts exceeds the 50000-fact cap', jsonb_array_length(v_facts);
  end if;

  -- One mirror at a time: two concurrent first mirrors of one revision would
  -- otherwise race to the primary key.
  perform pg_advisory_xact_lock(hashtext('sync_fact_scope'));

  -- 0120: alias keys an earlier revision carries that this mirror neither
  -- carries nor has as a fact (append-only, C-201).
  select count(distinct al.old_fact_id) into v_missing
    from fact_scope_alias al
   where not (al.registry_rev = v_rev and al.fact_grammar_rev = v_grammar)
     and not exists (select 1 from jsonb_array_elements(v_aliases) a
                      where a->>'old_fact_id' = al.old_fact_id)
     and not exists (select 1 from jsonb_array_elements(v_facts) x
                      where x->>'fact_id' = al.old_fact_id);

  select jsonb_build_object('registry_rev', registry_rev,
                            'fact_grammar_rev', fact_grammar_rev,
                            'graph_version', graph_version,
                            'mirrored_at', mirrored_at)
    into v_latest
  from fact_scope_revision
  order by mirrored_at desc
  limit 1;

  if exists (select 1 from fact_scope_revision
              where registry_rev = v_rev and fact_grammar_rev = v_grammar) then
    -- Compare EVERY stored field except graph_version and mirrored_at.
    select jsonb_build_object(
             'fact_probe', jsonb_strip_nulls(jsonb_build_object(
               'floor_factor_k', floor_factor_k,
               'accuracy_threshold', accuracy_threshold,
               'facts_met_threshold', facts_met_threshold,
               'response_ceiling_s', response_ceiling_s,
               'min_items_per_family', min_items_per_family,
               'practice_window', practice_window,
               'two_part_above', two_part_above,
               'two_part_items_per_family', two_part_items_per_family))
               -- (0049) the seven sprint keys sit flat in fact_probe, as in the registry
               || coalesce(sprint, '{}'::jsonb),
             'year_scope', year_scope,
             'fraction_names', fraction_names,
             'family_groups', coalesce(family_groups, 'null'::jsonb),
             'probe_parts', coalesce(probe_parts, 'null'::jsonb))
      into v_head
    from fact_scope_revision
    where registry_rev = v_rev and fact_grammar_rev = v_grammar;

    with incoming_f as (
      -- 0120: a family without answer_match is a number family.
      select f || jsonb_build_object('answer_match', coalesce(f->>'answer_match', 'number'),
                                     -- 0123: absent = null (the registry-wide ceiling)
                                     'response_ceiling_s', f->'response_ceiling_s') as f
      from jsonb_array_elements(v_families) f
    ), stored_f as (
      select jsonb_build_object(
               'family_id', family_id, 'ord', ord, 'kind', kind, 'name', name,
               'source_year', source_year, 'operation', operation,
               'criterion_s', criterion_s, 'turnaround', turnaround,
               'weight', weight, 'fact_count', fact_count, 'strategy', strategy,
               'answer_match', answer_match,
               'response_ceiling_s', response_ceiling_s) f
      from fact_scope_family
      where registry_rev = v_rev and fact_grammar_rev = v_grammar
    ), incoming_x as (
      select x from jsonb_array_elements(v_facts) x
    ), stored_x as (
      select jsonb_build_object(
               'fact_id', fact_id, 'family_id', family_id, 'ord', ord,
               'operands', to_jsonb(operands), 'answer', answer,
               'display', display, 'spoken', spoken,
               'display_swapped', display_swapped,
               'spoken_swapped', spoken_swapped) x
      from fact_scope_fact
      where registry_rev = v_rev and fact_grammar_rev = v_grammar
    ), incoming_a as (
      select jsonb_build_object('old_fact_id', a->>'old_fact_id', 'new_fact_id', a->>'new_fact_id') a
      from jsonb_array_elements(v_aliases) a
    ), stored_a as (
      select jsonb_build_object('old_fact_id', old_fact_id, 'new_fact_id', new_fact_id) a
      from fact_scope_alias
      where registry_rev = v_rev and fact_grammar_rev = v_grammar
    )
    select (select count(*) from (select f from incoming_f except select f from stored_f) a)
         + (select count(*) from (select f from stored_f except select f from incoming_f) b)
         + abs((select count(*) from incoming_f) - (select count(*) from stored_f))
         + (select count(*) from (select x from incoming_x except select x from stored_x) c)
         + (select count(*) from (select x from stored_x except select x from incoming_x) d)
         + abs((select count(*) from incoming_x) - (select count(*) from stored_x))
         + (select count(*) from (select a from incoming_a except select a from stored_a) e)
         + (select count(*) from (select a from stored_a except select a from incoming_a) g)
         + abs((select count(*) from incoming_a) - (select count(*) from stored_a))
      into v_diff;

    if v_diff > 0 or v_head is distinct from jsonb_build_object(
         'fact_probe', jsonb_strip_nulls(p_mirror->'fact_probe'),
         'year_scope', p_mirror->'year_scope',
         'fraction_names', p_mirror->'fraction_names',
         'family_groups', coalesce(p_mirror->'family_groups', 'null'::jsonb),
         'probe_parts', coalesce(p_mirror->'probe_parts', 'null'::jsonb)) then
      raise exception
        'sync_fact_scope: revision % (fact grammar %) is already mirrored with DIFFERENT content — the expander changed without a FACT_GRAMMAR_REV bump',
        left(v_rev, 8), v_grammar;
    end if;

    return jsonb_build_object(
      'status', 'unchanged', 'applied', false,
      'families', jsonb_array_length(v_families),
      'facts', jsonb_array_length(v_facts),
      'latest_before', v_latest,
      -- 2 = stores the two-part settings (0047); 3 = also the sprint's keys
      -- (0049); 4 = also aliases and answer_match (0120). The importer
      -- refuses to mirror a registry carrying any of them through a function
      -- that does not say so.
      'aliases', jsonb_array_length(v_aliases),
      'aliases_missing', v_missing,
      -- 5 = also "set" list answers (0121); 6 = also a family's own
      -- response ceiling (0123).
      'schema', 6);
  end if;

  -- 0123: a family's own ceiling is above its criterion and at most 60 s.
  select string_agg(f->>'family_id', ', ') into v_bad
    from jsonb_array_elements(v_families) f
   where f->'response_ceiling_s' is not null and jsonb_typeof(f->'response_ceiling_s') <> 'null'
     and (jsonb_typeof(f->'response_ceiling_s') <> 'number'
          or (f->>'response_ceiling_s')::numeric > 60
          or (f->>'response_ceiling_s')::numeric <= (f->>'criterion_s')::numeric);
  if v_bad is not null then
    raise exception 'sync_fact_scope: response_ceiling_s must be above criterion_s and at most 60 (%)', v_bad;
  end if;

  -- 0120: answer_match "text" is for listed families only (C-201, B-266);
  -- 0121: "set" for a generated factors family only (our expander sets it).
  select string_agg(f->>'family_id', ', ') into v_bad
    from jsonb_array_elements(v_families) f
   where coalesce(f->>'answer_match', 'number') <> 'number'
     and not (f->>'kind' = 'listed' and f->>'answer_match' = 'text')
     and not (f->>'kind' = 'generated' and f->>'operation' = 'factors' and f->>'answer_match' = 'set');
  if v_bad is not null then
    raise exception 'sync_fact_scope: answer_match is "text" on listed families only, "set" on factors families only (%)', v_bad;
  end if;

  begin
    insert into fact_scope_revision (
      registry_rev, fact_grammar_rev, graph_version,
      floor_factor_k, accuracy_threshold, facts_met_threshold, response_ceiling_s,
      min_items_per_family, practice_window, year_scope, fraction_names,
      family_count, fact_count,
      two_part_above, two_part_items_per_family, family_groups, probe_parts, sprint)
    values (
      v_rev, v_grammar, p_mirror->>'graph_version',
      (p_mirror->'fact_probe'->>'floor_factor_k')::numeric,
      (p_mirror->'fact_probe'->>'accuracy_threshold')::numeric,
      (p_mirror->'fact_probe'->>'facts_met_threshold')::numeric,
      (p_mirror->'fact_probe'->>'response_ceiling_s')::numeric,
      (p_mirror->'fact_probe'->>'min_items_per_family')::integer,
      (p_mirror->'fact_probe'->>'practice_window')::integer,
      p_mirror->'year_scope', p_mirror->'fraction_names',
      jsonb_array_length(v_families), jsonb_array_length(v_facts),
      (p_mirror->'fact_probe'->>'two_part_above')::integer,
      (p_mirror->'fact_probe'->>'two_part_items_per_family')::integer,
      nullif(p_mirror->'family_groups', 'null'::jsonb),
      nullif(p_mirror->'probe_parts', 'null'::jsonb),
      -- The sprint's keys, exactly as sent; the column's check refuses a
      -- partial or malformed set.
      (select jsonb_object_agg(k, p_mirror->'fact_probe'->k)
         from unnest(array['sprint_max_misses', 'sprint_minutes', 'sprint_step_intervals',
                           'sprint_mastered_step', 'sprint_new_facts_per_session',
                           'sprint_working_families', 'sprint_reask_gap']) k
        where p_mirror->'fact_probe' ? k));

    insert into fact_scope_family (
      registry_rev, fact_grammar_rev, family_id, ord, kind, name, source_year,
      operation, criterion_s, turnaround, weight, fact_count, strategy, answer_match,
      response_ceiling_s)
    select v_rev, v_grammar, f.family_id, f.ord, f.kind, f.name, f.source_year,
           f.operation, f.criterion_s, f.turnaround, f.weight, f.fact_count, f.strategy,
           coalesce(f.answer_match, 'number'), f.response_ceiling_s
    from jsonb_to_recordset(v_families) as f(
      family_id text, ord integer, kind text, name text, source_year integer,
      operation text, criterion_s numeric, turnaround boolean, weight numeric,
      fact_count integer, strategy jsonb, answer_match text, response_ceiling_s numeric);

    insert into fact_scope_fact (
      registry_rev, fact_grammar_rev, fact_id, family_id, ord, operands, answer,
      display, spoken, display_swapped, spoken_swapped)
    select v_rev, v_grammar, x.fact_id, x.family_id, x.ord, x.operands, x.answer,
           x.display, x.spoken, x.display_swapped, x.spoken_swapped
    from jsonb_to_recordset(v_facts) as x(
      fact_id text, family_id text, ord integer, operands integer[], answer text,
      display text, spoken text, display_swapped text, spoken_swapped text);

    -- A family's fact_count is a cross-side guard (their item 31, CR-23):
    -- the expander checked it, and the database checks it again here.
    if exists (
      select 1 from fact_scope_family fam
      where fam.registry_rev = v_rev and fam.fact_grammar_rev = v_grammar
        and fam.fact_count <> (select count(*) from fact_scope_fact x
                                where x.registry_rev = v_rev and x.fact_grammar_rev = v_grammar
                                  and x.family_id = fam.family_id)) then
      raise exception 'sync_fact_scope: a family''s fact_count does not match its facts';
    end if;

    -- 0121: a list answer only in a set family (it could never be marked
    -- right anywhere else).
    select string_agg(x.fact_id, ', ') into v_bad
      from fact_scope_fact x
      join fact_scope_family fam
        on fam.registry_rev = x.registry_rev and fam.fact_grammar_rev = x.fact_grammar_rev
       and fam.family_id = x.family_id
     where x.registry_rev = v_rev and x.fact_grammar_rev = v_grammar
       and strpos(x.answer, ',') > 0 and fam.answer_match <> 'set';
    if v_bad is not null then
      raise exception 'sync_fact_scope: a list answer outside a set family (%)', left(v_bad, 300);
    end if;

    -- 0120: the history map (C-201). A value is a fact of THIS revision and a
    -- key is not, so no value is ever a key: a reader follows one step, never
    -- a chain (the curriculum side repoints a retired target instead).
    select string_agg(a->>'new_fact_id', ', ') into v_bad
      from jsonb_array_elements(v_aliases) a
     where not exists (select 1 from fact_scope_fact x
                        where x.registry_rev = v_rev and x.fact_grammar_rev = v_grammar
                          and x.fact_id = a->>'new_fact_id');
    if v_bad is not null then
      raise exception 'sync_fact_scope: an alias points at no fact of this revision (%)', left(v_bad, 300);
    end if;
    select string_agg(a->>'old_fact_id', ', ') into v_bad
      from jsonb_array_elements(v_aliases) a
     where exists (select 1 from fact_scope_fact x
                    where x.registry_rev = v_rev and x.fact_grammar_rev = v_grammar
                      and x.fact_id = a->>'old_fact_id');
    if v_bad is not null then
      raise exception 'sync_fact_scope: an alias key is still a fact of this revision (%)', left(v_bad, 300);
    end if;
    -- Append-only across revisions (C-201): a revision that carries aliases
    -- must carry every key an earlier one did (or have it as a fact again).
    -- One with NO aliases is reported (`aliases_missing`) rather than refused
    -- here — the importer refuses it; verify scripts mirror alias-free
    -- fixtures through this function and must keep working.
    if jsonb_array_length(v_aliases) > 0 and v_missing > 0 then
      raise exception 'sync_fact_scope: % alias(es) an earlier revision carries are missing', v_missing;
    end if;
    insert into fact_scope_alias (registry_rev, fact_grammar_rev, old_fact_id, new_fact_id)
    select v_rev, v_grammar, a->>'old_fact_id', a->>'new_fact_id'
    from jsonb_array_elements(v_aliases) a;

    if not p_apply then
      raise exception using errcode = 'P0001', message = '__sync_fact_scope_dry_run__';
    end if;
    v_status := 'mirrored';
  exception when raise_exception then
    if sqlerrm <> '__sync_fact_scope_dry_run__' then raise; end if;
    v_status := 'new';
  end;

  return jsonb_build_object(
    'status', v_status, 'applied', p_apply,
    'families', jsonb_array_length(v_families),
    'facts', jsonb_array_length(v_facts),
    'latest_before', v_latest,
      -- 2 = stores the two-part settings (0047); 3 = also the sprint's keys
      -- (0049); 4 = also aliases and answer_match (0120).
      'aliases', jsonb_array_length(v_aliases),
      'aliases_missing', v_missing,
      'schema', 6);
end;
$function$
;


-- §B ---------------------------------------------------------------------------

-- open_fact_probe
CREATE OR REPLACE FUNCTION public.open_fact_probe(p_class_id uuid, p_year_level integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_rev      fact_scope_revision%rowtype;
  v_id       uuid := gen_random_uuid();
  v_due      uuid;
  v_families jsonb;
  v_items    jsonb;
  v_count    integer;
  v_floor    numeric;
  v_closes   timestamptz := now() + interval '7 days';
  v_ends_on  date;
  v_keep     date;
begin
  if auth.uid() is null or p_class_id is null or not is_class_teacher(p_class_id) then
    raise exception 'not_class_teacher' using errcode = '42501';
  end if;

  -- 0048 (RP-1, RP-2): no check opens without the class's school-year end.
  select school_year_ends_on into v_ends_on from classes where id = p_class_id;
  if v_ends_on is null then
    raise exception 'school_year_end_missing';
  end if;
  if v_ends_on < current_date then
    raise exception 'school_year_ended';
  end if;
  v_keep := least(v_ends_on + 30, current_date + 400);

  -- S-3: the most recently mirrored revision.
  select * into v_rev from fact_scope_revision
  order by mirrored_at desc, registry_rev desc, fact_grammar_rev desc
  limit 1;
  if v_rev.registry_rev is null then
    raise exception 'fact_scope_not_mirrored';
  end if;
  if p_year_level is null or p_year_level not between 7 and 10
     or not (v_rev.year_scope ? p_year_level::text) then
    raise exception 'year_not_available';
  end if;

  -- A probe past its closes_at is finalised first (ER-9).
  for v_due in
    select id from class_probes
     where class_id = p_class_id and closed_at is null and closes_at <= now()
  loop
    perform finalise_fact_probe(v_due, true);
  end loop;
  if exists (select 1 from class_probes where class_id = p_class_id and closed_at is null) then
    raise exception 'probe_already_open';
  end if;

  select jsonb_agg(
           jsonb_build_object(
             'family_id',   f.family_id,
             'name',        f.name,
             'ord',         f.ord,
             'criterion_s', f.criterion_s,
             -- 0123: the family's effective ceiling (C2).
             'ceiling_s',   coalesce(f.response_ceiling_s, v_rev.response_ceiling_s),
             'n_items',     a.n_items,
             'part',        a.part,
             'min_items',   least(v_rev.min_items_per_family, f.fact_count))
           order by f.ord),
         v_rev.floor_factor_k * 60 * sum(a.n_items) / sum(a.n_items * f.criterion_s)
    into v_families, v_floor
  from fact_probe_allocate(v_rev.registry_rev, v_rev.fact_grammar_rev, p_year_level, p_class_id) a
  join fact_scope_family f
    on f.registry_rev = v_rev.registry_rev and f.fact_grammar_rev = v_rev.fact_grammar_rev
   and f.family_id = a.family_id
  where a.n_items > 0;

  -- 0119 (R6): every skill for this year switched off in this class.
  if v_families is null then
    raise exception 'no_skills_chosen';
  end if;

  with alloc as (
    select * from fact_probe_allocate(v_rev.registry_rev, v_rev.fact_grammar_rev, p_year_level, p_class_id)
  ),
  ranked as (
    select x.fact_id, x.family_id, x.answer, x.display, x.spoken,
           x.display_swapped, x.spoken_swapped, a.n_items, a.part, fm.answer_match,
           fm.response_ceiling_s,
           row_number() over (
             partition by x.family_id
             order by md5(v_id::text || ':' || x.fact_id), x.fact_id) as rk
    from fact_scope_fact x
    join alloc a on a.family_id = x.family_id
    -- 0120: the family's answer_match travels on each item (decision 4).
    join fact_scope_family fm
      on fm.registry_rev = x.registry_rev and fm.fact_grammar_rev = x.fact_grammar_rev
     and fm.family_id = x.family_id
    where x.registry_rev = v_rev.registry_rev and x.fact_grammar_rev = v_rev.fact_grammar_rev
  ),
  picked as (
    select r.*,
           (r.display_swapped is not null
             and get_byte(decode(md5(v_id::text || ':o:' || r.fact_id), 'hex'), 0) % 2 = 1) as swapped
    from ranked r
    where r.rk <= r.n_items
  ),
  numbered as (
    select pk.*,
           -- Part 1's items all come before Part 2's; within a part the
           -- families are mixed by the second hash, as before.
           row_number() over (order by pk.part, md5(v_id::text || ':s:' || pk.fact_id), pk.fact_id) as n
    from picked pk
  )
  select jsonb_agg(
           jsonb_build_object(
             'n',         nb.n,
             'fact_id',   nb.fact_id,
             'family_id', nb.family_id,
             'part',      nb.part,
             'shown',     case when nb.swapped then 'swapped' else 'canonical' end,
             'display',   case when nb.swapped then nb.display_swapped else nb.display end,
             'spoken',    case when nb.swapped then nb.spoken_swapped else nb.spoken end,
             'answer',    nb.answer)
           -- 0121: any match but number travels (text, 0120; set, 0121).
           || case when nb.answer_match <> 'number' then jsonb_build_object('match', nb.answer_match) else '{}'::jsonb end
           -- 0123: the family's own ceiling, when it differs (C3).
           || case when nb.response_ceiling_s is not null and nb.response_ceiling_s <> v_rev.response_ceiling_s
                   then jsonb_build_object('ceiling_s', nb.response_ceiling_s) else '{}'::jsonb end
           order by nb.n),
         count(*)
    into v_items, v_count
  from numbered nb;

  if v_items is null or v_count = 0 then
    raise exception 'year_not_available';
  end if;

  begin
    insert into class_probes (
      id, class_id, opened_by, closes_at, year_level, registry_rev, fact_grammar_rev,
      floor_factor_k, ceiling_s, accuracy_threshold, facts_met_threshold,
      min_items_per_family, floor_per_min, min_students, min_attempts, min_counted_s,
      families, items, item_count, keep_until)
    values (
      v_id, p_class_id, auth.uid(), v_closes, p_year_level,
      v_rev.registry_rev, v_rev.fact_grammar_rev,
      v_rev.floor_factor_k, v_rev.response_ceiling_s, v_rev.accuracy_threshold,
      v_rev.facts_met_threshold, v_rev.min_items_per_family, v_floor,
      5, 10, 60,
      v_families, v_items, v_count, v_keep);
  exception when unique_violation then
    -- Two opens raced; the other one won.
    raise exception 'probe_already_open';
  end;

  insert into audit_log (actor_id, action, target_type, target_id, metadata)
  values (auth.uid(), 'fact_probe.open', 'class_probe', v_id,
          jsonb_build_object('class_id', p_class_id, 'year_level', p_year_level,
                             'registry_rev', v_rev.registry_rev, 'item_count', v_count,
                             'keep_until', v_keep));

  return jsonb_build_object(
    'probe_id', v_id, 'year_level', p_year_level, 'item_count', v_count,
    'parts', (select jsonb_agg(c order by part)
                from (select (i->>'part')::integer as part, count(*) as c
                        from jsonb_array_elements(v_items) i group by 1) x),
    'closes_at', v_closes, 'floor_per_min', round(v_floor, 2), 'keep_until', v_keep);
end;
$function$
;

-- fact_sprint_entry
CREATE OR REPLACE FUNCTION public.fact_sprint_entry(p_code text, p_start boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid     uuid := auth.uid();
  v_user    users%rowtype;
  v_class   classes%rowtype;
  v_basis   record;
  v_rev     fact_scope_revision%rowtype;
  v_today   date;
  v_open    uuid;
  v_done    integer;
  v_best    integer;
  v_id      uuid := gen_random_uuid();
  v_items   jsonb;
  v_fams    jsonb;
  v_count   integer;
  v_bk      integer;
  v_bp      integer;
  v_common  jsonb;
begin
  if v_uid is null then
    raise exception 'not_signed_in' using errcode = '42501';
  end if;
  select * into v_user from users where id = v_uid;
  if v_user.id is null or v_user.deleted_at is not null then
    raise exception 'This account is disabled' using errcode = '42501';
  end if;
  if v_user.role in ('teacher', 'admin') then
    return jsonb_build_object('state', 'teacher');
  end if;

  select * into v_class from classes
   where join_code = upper(trim(coalesce(p_code, ''))) and deleted_at is null
     and archived_at is null;
  if v_class.id is null or not exists (
       select 1 from class_members m
        where m.class_id = v_class.id and m.student_id = v_uid and m.removed_at is null) then
    return jsonb_build_object('state', 'not_member');
  end if;
  if v_class.fact_sprint_on_at is null then
    return jsonb_build_object('state', 'off');
  end if;
  select * into v_basis from fact_sprint_basis(v_class.id);
  if v_basis.reason is not null then
    return jsonb_build_object('state', 'off');
  end if;

  v_today := (now() at time zone fact_class_zone(v_class.id))::date;

  select count(*) filter (where finished_at is not null),
         (array_agg(id order by ordinal desc) filter (where finished_at is null))[1]
    into v_done, v_open
    from sprint_sessions
   where class_id = v_class.id and student_id = v_uid and practice_day = v_today;
  v_best := fact_sprint_best(v_class.id, v_uid);  -- 0064: one scored pass
  v_common := jsonb_build_object('done_today', v_done, 'best', v_best,
                                 'class_name', v_class.name);

  if v_open is not null then
    return v_common || jsonb_build_object('state', 'resume',
                                          'session', fact_sprint_payload(v_open));
  end if;

  select * into v_rev from fact_scope_revision
   where registry_rev = v_basis.registry_rev and fact_grammar_rev = v_basis.fact_grammar_rev;

  -- Today's list, numbered in a mixed order that is fixed by the session's
  -- id; a turnaround pair's order from one hash bit (the check's S-2 idiom).
  with built as (
    select * from fact_sprint_build(v_class.id, v_uid, v_rev.registry_rev,
                                    v_rev.fact_grammar_rev, v_basis.year_level, v_today)
  ),
  numbered as (
    select b.fact_id, b.family_id, b.kind, x.answer, x.display, x.spoken, fm.answer_match,
           fm.response_ceiling_s,
           x.display_swapped, x.spoken_swapped,
           (x.display_swapped is not null
             and get_byte(decode(md5(v_id::text || ':o:' || b.fact_id), 'hex'), 0) % 2 = 1) as swapped,
           row_number() over (order by md5(v_id::text || ':s:' || b.fact_id), b.fact_id) as n
    from built b
    join fact_scope_fact x
      on x.registry_rev = v_rev.registry_rev and x.fact_grammar_rev = v_rev.fact_grammar_rev
     and x.fact_id = b.fact_id
    -- 0120: the family's answer_match travels on each item (decision 4).
    join fact_scope_family fm
      on fm.registry_rev = x.registry_rev and fm.fact_grammar_rev = x.fact_grammar_rev
     and fm.family_id = x.family_id
  )
  select jsonb_agg(jsonb_build_object(
           'n', nb.n, 'fact_id', nb.fact_id, 'family_id', nb.family_id, 'kind', nb.kind,
           'shown',   case when nb.swapped then 'swapped' else 'canonical' end,
           'display', case when nb.swapped then nb.display_swapped else nb.display end,
           'spoken',  case when nb.swapped then nb.spoken_swapped else nb.spoken end,
           'answer',  nb.answer)
           -- 0121: any match but number travels (text, 0120; set, 0121).
           || case when nb.answer_match <> 'number' then jsonb_build_object('match', nb.answer_match) else '{}'::jsonb end
           -- 0123: the family's own ceiling, when it differs (C3).
           || case when nb.response_ceiling_s is not null and nb.response_ceiling_s <> v_rev.response_ceiling_s
                   then jsonb_build_object('ceiling_s', nb.response_ceiling_s) else '{}'::jsonb end
         order by nb.n),
         count(*)
    into v_items, v_count
  from numbered nb;

  if v_items is null or v_count = 0 then
    return v_common || jsonb_build_object('state', 'nothing_due');
  end if;
  if not coalesce(p_start, false) then
    return v_common || jsonb_build_object(
      'state', 'ready', 'due', v_count,
      'minutes', (v_rev.sprint->>'sprint_minutes')::numeric);
  end if;

  -- The families in this session. A strategy is shown before the facts when
  -- the family is in strategy mode (every session), or once — in the first
  -- session that includes it — for a family in practice (SP-8).
  select jsonb_agg(jsonb_build_object(
           'family_id', f.family_id, 'name', f.name, 'ord', f.ord,
           'criterion_s', f.criterion_s, 'label', f.label, 'mode', f.mode,
           -- 0123: the family's effective ceiling (C2).
           'ceiling_s', coalesce((select ff.response_ceiling_s from fact_scope_family ff
                                   where ff.registry_rev = v_rev.registry_rev
                                     and ff.fact_grammar_rev = v_rev.fact_grammar_rev
                                     and ff.family_id = f.family_id), v_rev.response_ceiling_s),
           'strategy', f.strategy,
           'show_strategy',
             f.strategy is not null and (
               f.mode = 'strategy'
               or (f.mode = 'practice' and not exists (
                     select 1 from sprint_sessions old,
                                   jsonb_array_elements(old.families) of
                      where old.class_id = v_class.id and old.student_id = v_uid
                        and of->>'family_id' = f.family_id
                        and (of->>'show_strategy')::boolean))))
         order by f.ord)
    into v_fams
  from fact_sprint_families(v_class.id, v_uid, v_rev.registry_rev,
                            v_rev.fact_grammar_rev, v_basis.year_level) f
  where exists (select 1 from jsonb_array_elements(v_items) i
                 where i->>'family_id' = f.family_id);

  -- The student's most recent baselines in this class, per input method.
  select b.k, b.p into v_bk, v_bp from (
    select (array_agg(t.k order by t.at desc) filter (where t.k is not null))[1] as k,
           (array_agg(t.p order by t.at desc) filter (where t.p is not null))[1] as p
    from (
      select baseline_keyboard_ms k, baseline_keypad_ms p, started_at at
        from sprint_sessions where class_id = v_class.id and student_id = v_uid
      union all
      select baseline_keyboard_ms, baseline_keypad_ms, started_at
        from practice_sessions where class_id = v_class.id and student_id = v_uid
    ) t
  ) b;

  begin
    insert into sprint_sessions (
      id, class_id, student_id, practice_day, ordinal, year_level, registry_rev,
      fact_grammar_rev, ceiling_s, practice_window, sprint, families, items, item_count,
      baseline_keyboard_ms, baseline_keypad_ms, keep_until)
    values (
      v_id, v_class.id, v_uid, v_today, v_done + 1, v_basis.year_level,
      v_rev.registry_rev, v_rev.fact_grammar_rev, v_rev.response_ceiling_s,
      v_rev.practice_window, v_rev.sprint, v_fams, v_items, v_count,
      v_bk, v_bp, least(v_class.school_year_ends_on + 30, current_date + 400));
  exception when unique_violation then
    -- Two tabs started at once; the other one won. Hand back its session.
    select id into v_open from sprint_sessions
     where class_id = v_class.id and student_id = v_uid and practice_day = v_today
       and finished_at is null
     order by ordinal desc limit 1;
    return v_common || jsonb_build_object('state', 'resume',
                                          'session', fact_sprint_payload(v_open));
  end;

  return v_common || jsonb_build_object('state', 'ready', 'due', v_count,
                                        'session', fact_sprint_payload(v_id));
end;
$function$
;

-- fact_probe_judged
CREATE OR REPLACE FUNCTION public.fact_probe_judged(p_probe_id uuid, p_student_id uuid DEFAULT NULL::uuid)
 RETURNS TABLE(session_id uuid, student_id uuid, seq integer, family_id text, judgment text, counted_ms numeric, flagged boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with p as (
    select * from class_probes where id = p_probe_id
  ),
  item as (
    select (i->>'n')::integer as n, i->>'family_id' as family_id
    from p, jsonb_array_elements(p.items) i
  ),
  fam as (
    select f->>'family_id' as family_id, (f->>'criterion_s')::numeric * 1000 as criterion_ms,
           -- 0123: the family's own ceiling; a snapshot from before has none.
           coalesce((f->>'ceiling_s')::numeric, p.ceiling_s) * 1000 as ceiling_ms
    from p, jsonb_array_elements(p.families) f
  ),
  a as (
    select at.session_id, at.student_id, at.seq, item.family_id,
           at.correct, at.skipped, at.interrupted, at.rt_ms,
           case at.modality
             when 'keyboard' then coalesce(s.baseline_keyboard_ms, s.baseline_keypad_ms)
             when 'keypad'   then coalesce(s.baseline_keypad_ms, s.baseline_keyboard_ms)
             else                 coalesce(s.baseline_keyboard_ms, s.baseline_keypad_ms)
           end as b,
           case at.modality
             when 'keyboard' then s.baseline_keyboard_ms is null
             when 'keypad'   then s.baseline_keypad_ms is null
             when 'mixed'    then true
             else false
           end as borrowed,
           length(at.typed)
             + case when at.skipped or at.interrupted then 0 else 1 end as keys,
           fam.criterion_ms,
           fam.ceiling_ms
    from p
    join practice_sessions s on s.probe_id = p.id
     -- 0065: one student's sessions only, when asked (NULL = the whole class).
     and (p_student_id is null or s.student_id = p_student_id)
    join fact_attempts at on at.session_id = s.id
    join item on item.n = at.seq
    join fam on fam.family_id = item.family_id
  ),
  n as (
    select a.*, greatest(0, a.rt_ms - coalesce(a.b, 0) * a.keys)::numeric as net_ms
    from a
  )
  select n.session_id, n.student_id, n.seq, n.family_id,
         case
           when n.interrupted           then 'interrupted'
           when n.skipped               then 'skipped'
           when n.net_ms > n.ceiling_ms then 'timeout'
           when not n.correct           then 'wrong'
           when n.net_ms <= n.criterion_ms then 'met'
           when n.b is null             then 'unjudged'
           else 'slow'
         end,
         least(n.net_ms, n.ceiling_ms),
         (n.b is null) or (n.borrowed and n.keys > 0)
  from n;
$function$
;

-- fact_sprint_log
CREATE OR REPLACE FUNCTION public.fact_sprint_log(p_class_id uuid, p_student_id uuid, p_rev text, p_grammar integer)
 RETURNS TABLE(fact_id text, family_id text, at timestamp with time zone, seq integer, day date, judgment text, source text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with z as (select fact_class_zone(p_class_id) as zone),
  raw as (
    select fa.fact_id, j.family_id, fa.saved_at, fa.seq,
           (fa.saved_at at time zone z.zone)::date as day, j.judgment, 'check' as source
    from z
    join class_probes p on p.class_id = p_class_id
    join practice_sessions s on s.probe_id = p.id and s.student_id = p_student_id
    join lateral fact_probe_judged(p.id, p_student_id) j on j.session_id = s.id
    join fact_attempts fa on fa.session_id = j.session_id and fa.seq = j.seq
    union all
    select a.fact_id, a.family_id, a.saved_at, a.seq,
           (a.saved_at at time zone z.zone)::date,
           fact_attempt_judgment(
             a.rt_ms, a.typed, a.skipped, a.interrupted, a.correct, a.modality,
             s.baseline_keyboard_ms, s.baseline_keypad_ms,
             (select (f->>'criterion_s')::numeric * 1000
                from jsonb_array_elements(s.families) f
               where f->>'family_id' = a.family_id),
             -- 0123: the family's own ceiling, else the session's.
             coalesce((select (f->>'ceiling_s')::numeric from jsonb_array_elements(s.families) f where f->>'family_id' = a.family_id), s.ceiling_s) * 1000),
           'sprint'
    from z
    join sprint_sessions s on s.class_id = p_class_id and s.student_id = p_student_id
    join sprint_attempts a on a.session_id = s.id and not a.reask
  )
  -- 0120: an attempt recorded under a retired id counts for the fact it became
  -- in THIS revision, in that fact's family. One lookup: an alias value is
  -- never a key (sync_fact_scope), so there is no chain to follow. Judgments
  -- were made above with the criterion the attempt was asked under.
  select coalesce(al.new_fact_id, r.fact_id), coalesce(nx.family_id, r.family_id),
         r.saved_at, r.seq, r.day, r.judgment, r.source
  from raw r
  left join fact_scope_alias al
    on al.registry_rev = p_rev and al.fact_grammar_rev = p_grammar and al.old_fact_id = r.fact_id
  left join fact_scope_fact nx
    on nx.registry_rev = p_rev and nx.fact_grammar_rev = p_grammar
   and nx.fact_id = coalesce(al.new_fact_id, r.fact_id);
$function$
;

-- fact_sprint_score
CREATE OR REPLACE FUNCTION public.fact_sprint_score(p_session_id uuid)
 RETURNS TABLE(quick_right integer, best_before integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with scored as (
    select s.id, s.finished_at,
           count(a.seq) filter (where fact_attempt_judgment(
             a.rt_ms, a.typed, a.skipped, a.interrupted, a.correct, a.modality,
             s.baseline_keyboard_ms, s.baseline_keypad_ms,
             (select (f->>'criterion_s')::numeric * 1000
                from jsonb_array_elements(s.families) f
               where f->>'family_id' = a.family_id),
             -- 0123: the family's own ceiling, else the session's.
             coalesce((select (f->>'ceiling_s')::numeric from jsonb_array_elements(s.families) f where f->>'family_id' = a.family_id), s.ceiling_s) * 1000) = 'met') as n
    from sprint_sessions me
    join sprint_sessions s on s.class_id = me.class_id and s.student_id = me.student_id
    left join sprint_attempts a on a.session_id = s.id and not a.reask
    where me.id = p_session_id
    group by s.id, s.finished_at
  )
  select (select n from scored where id = p_session_id)::integer,
         (select max(n) from scored where id <> p_session_id and finished_at is not null)::integer;
$function$
;

-- fact_sprint_best
CREATE OR REPLACE FUNCTION public.fact_sprint_best(p_class_id uuid, p_student_id uuid)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  -- ⚠ The judgment expression is fact_sprint_score's (0050), verbatim: the
  -- two must agree, and verify-0064 B1 compares them session by session.
  select max(x.n)::integer
  from (
    select s.id,
           count(a.seq) filter (where fact_attempt_judgment(
             a.rt_ms, a.typed, a.skipped, a.interrupted, a.correct, a.modality,
             s.baseline_keyboard_ms, s.baseline_keypad_ms,
             (select (f->>'criterion_s')::numeric * 1000
                from jsonb_array_elements(s.families) f
               where f->>'family_id' = a.family_id),
             -- 0123: the family's own ceiling, else the session's.
             coalesce((select (f->>'ceiling_s')::numeric from jsonb_array_elements(s.families) f where f->>'family_id' = a.family_id), s.ceiling_s) * 1000) = 'met') as n
    from sprint_sessions s
    left join sprint_attempts a on a.session_id = s.id and not a.reask
    where s.class_id = p_class_id
      and s.student_id = p_student_id
      and s.finished_at is not null
    group by s.id
  ) x;
$function$
;

-- fact_probe_overview
CREATE OR REPLACE FUNCTION public.fact_probe_overview(p_class_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_rev   fact_scope_revision%rowtype;
  v_due   uuid;
  v_years jsonb := '[]'::jsonb;
  v_code  text;
  v_ends  date;
begin
  if auth.uid() is null or p_class_id is null or not is_class_teacher(p_class_id) then
    raise exception 'not_class_teacher' using errcode = '42501';
  end if;

  for v_due in
    select id from class_probes
     where class_id = p_class_id and closed_at is null and closes_at <= now()
  loop
    perform finalise_fact_probe(v_due, true);
  end loop;

  select * into v_rev from fact_scope_revision
  order by mirrored_at desc, registry_rev desc, fact_grammar_rev desc
  limit 1;

  if v_rev.registry_rev is not null then
    select coalesce(jsonb_agg(
             jsonb_build_object(
               'year',        y.year,
               'description', v_rev.year_scope -> y.year::text ->> 'description',
               'adds', (select coalesce(jsonb_agg(f.name order by f.ord), '[]'::jsonb)
                          from fact_scope_family f
                         where f.registry_rev = v_rev.registry_rev
                           and f.fact_grammar_rev = v_rev.fact_grammar_rev
                           and (v_rev.year_scope -> y.year::text -> 'adds') ? f.family_id),
               -- 0119 (R6): this class's skills for the year, over its baseline.
               'families', (select count(*)::integer
                              from class_fact_families(p_class_id, v_rev.registry_rev,
                                                       v_rev.fact_grammar_rev, y.year)),
               'skills', (select coalesce(jsonb_agg(jsonb_build_object(
                                   'family_id', f.family_id,
                                   'name',      f.name,
                                   'group',     (select g.obj->>'label'
                                                   from jsonb_array_elements(coalesce(v_rev.family_groups, '[]'::jsonb)) g(obj)
                                                  where (g.obj->'families') ? f.family_id limit 1),
                                   'baseline',  (v_rev.year_scope -> y.year::text -> 'cumulative') ? f.family_id,
                                   -- 0122: how the skill is marked, for the teacher's note.
                                   'answer_match', f.answer_match,
                                   -- 0123: the skill's own ceiling (null = the registry-wide one),
                                   -- so the panel can say a skill has more time (GUI rule).
                                   'response_ceiling_s', f.response_ceiling_s,
                                   'default_ceiling_s', v_rev.response_ceiling_s,
                                   -- 0120: a choice carried through the aliases counts as chosen.
                                   'chosen',    f.family_id in (select ch.family_id
                                                                  from class_fact_family_choices(p_class_id, v_rev.registry_rev,
                                                                                                 v_rev.fact_grammar_rev) ch),
                                   'included',  f.family_id in (select cf.family_id
                                                                  from class_fact_families(p_class_id, v_rev.registry_rev,
                                                                                           v_rev.fact_grammar_rev, y.year) cf))
                                 order by f.ord), '[]'::jsonb)
                            from fact_scope_family f
                           where f.registry_rev = v_rev.registry_rev
                             and f.fact_grammar_rev = v_rev.fact_grammar_rev),
               'items', (select coalesce(sum(a.n_items), 0)
                           from fact_probe_allocate(v_rev.registry_rev, v_rev.fact_grammar_rev, y.year, p_class_id) a),
               -- Facts per part, in order: [40] for one part, [42, 40] for two.
               'parts', (select coalesce(jsonb_agg(x.c order by x.part), '[]'::jsonb)
                           from (select a.part, sum(a.n_items) as c
                                   from fact_probe_allocate(v_rev.registry_rev, v_rev.fact_grammar_rev, y.year, p_class_id) a
                                  group by a.part) x))
             order by y.year), '[]'::jsonb)
      into v_years
    from generate_series(7, 10) as y(year)
    where v_rev.year_scope ? y.year::text;
  end if;

  select join_code, school_year_ends_on into v_code, v_ends from classes where id = p_class_id;

  return jsonb_build_object(
    'join_code', v_code,
    'mirrored',  v_rev.registry_rev is not null,
    'school_year_ends_on', v_ends,
    'years',     v_years,
    'probes', (select coalesce(jsonb_agg(
                        jsonb_build_object(
                          'id',          p.id,
                          'year_level',  p.year_level,
                          'opened_at',   p.opened_at,
                          'closes_at',   p.closes_at,
                          'closed_at',   p.closed_at,
                          'auto_closed', p.auto_closed,
                          'state',       case when p.closed_at is null then 'open' else 'closed' end,
                          'item_count',  p.item_count,
                          'verdict',     p.snapshot->>'verdict',
                          'keep_until',  p.keep_until,
                          'pruned_at',   p.pruned_at)
                        order by p.opened_at desc), '[]'::jsonb)
                 from class_probes p where p.class_id = p_class_id));
end;
$function$
;


-- §C ---------------------------------------------------------------------------

-- fact_probe_entry
CREATE OR REPLACE FUNCTION public.fact_probe_entry(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid     uuid := auth.uid();
  v_user    users%rowtype;
  v_class   classes%rowtype;
  v_probe   class_probes%rowtype;
  v_session practice_sessions%rowtype;
  v_open    boolean;
  v_saved   integer := 0;
  v_next    integer := 1;
  v_counts  jsonb := jsonb_build_object('right', 0, 'skipped', 0, 'not_counted', 0);
  v_done    boolean;
begin
  if v_uid is null then
    raise exception 'not_signed_in' using errcode = '42501';
  end if;
  select * into v_user from users where id = v_uid;
  if v_user.id is null or v_user.deleted_at is not null then
    raise exception 'This account is disabled' using errcode = '42501';
  end if;
  if v_user.role in ('teacher', 'admin') then
    return jsonb_build_object('state', 'teacher');
  end if;

  select * into v_class from classes
   where join_code = upper(trim(coalesce(p_code, ''))) and deleted_at is null
     and archived_at is null;
  if v_class.id is null or not exists (
       select 1 from class_members m
        where m.class_id = v_class.id and m.student_id = v_uid and m.removed_at is null) then
    return jsonb_build_object('state', 'not_member');
  end if;

  select * into v_probe from class_probes
   where class_id = v_class.id
   order by opened_at desc, id
   limit 1;
  if v_probe.id is null then
    return jsonb_build_object('state', 'none_open');
  end if;
  v_open := v_probe.closed_at is null and v_probe.closes_at > now();

  select * into v_session from practice_sessions
   where probe_id = v_probe.id and student_id = v_uid;
  if not v_open and v_session.id is null then
    return jsonb_build_object('state', 'none_open');
  end if;

  if v_session.id is not null then
    select count(*), coalesce(max(seq), 0) + 1 into v_saved, v_next
      from fact_attempts where session_id = v_session.id;
    select jsonb_build_object(
             'right',       count(*) filter (where j.judgment in ('met', 'slow', 'unjudged')),
             'skipped',     count(*) filter (where j.judgment = 'skipped'),
             'not_counted', count(*) filter (where j.judgment = 'interrupted'))
      into v_counts
      from fact_probe_judged(v_probe.id) j
     where j.session_id = v_session.id;
  end if;
  v_done := v_session.finished_at is not null or v_saved >= v_probe.item_count;

  if v_done or not v_open then
    return jsonb_build_object(
      'state', case when v_done then 'finished' else 'closed' end,
      'saved', v_saved, 'total', v_probe.item_count, 'counts', v_counts);
  end if;

  return jsonb_build_object(
    'state',     case when v_saved > 0 then 'resume' else 'ready' end,
    'probe_id',  v_probe.id,
    'total',     v_probe.item_count,
    'ceiling_s', v_probe.ceiling_s,
    'saved',     v_saved,
    'next_n',    v_next,
    'counts',    v_counts,
    'baselines', jsonb_build_object('keyboard', v_session.baseline_keyboard_ms,
                                    'keypad',   v_session.baseline_keypad_ms),
    'items', (select jsonb_agg(
                       jsonb_build_object('n', (i->>'n')::integer, 'display', i->>'display',
                                          'spoken', i->>'spoken', 'answer', i->>'answer',
                                          -- 1 for a probe opened before 0047
                                          'part', coalesce((i->>'part')::integer, 1))
                       -- 0120: text-match items say so; absent = number.
                       -- 0121: any match but number travels (text, 0120; set, 0121).
                       || case when i->>'match' in ('text', 'set') then jsonb_build_object('match', i->>'match') else '{}'::jsonb end
                       -- 0123: a family's own ceiling, when it differs from the session's.
                       || case when i ? 'ceiling_s' then jsonb_build_object('ceiling_s', i->'ceiling_s') else '{}'::jsonb end
                       order by (i->>'n')::integer)
                from jsonb_array_elements(v_probe.items) i));
end;
$function$
;

-- fact_sprint_payload
CREATE OR REPLACE FUNCTION public.fact_sprint_payload(p_session_id uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select jsonb_build_object(
    'session_id',  s.id,
    'minutes',     (s.sprint->>'sprint_minutes')::numeric,
    'reask_gap',   (s.sprint->>'sprint_reask_gap')::integer,
    'ceiling_s',   s.ceiling_s,
    'total',       s.item_count,
    'baselines',   jsonb_build_object('keyboard', s.baseline_keyboard_ms,
                                      'keypad',   s.baseline_keypad_ms),
    'families', (select coalesce(jsonb_agg(jsonb_build_object(
                          'family_id', f->>'family_id', 'name', f->>'name',
                          'mode', f->>'mode', 'show_strategy', (f->>'show_strategy')::boolean,
                          'strategy', f->'strategy')
                        order by (f->>'ord')::integer), '[]'::jsonb)
                   from jsonb_array_elements(s.families) f),
    'items', (select jsonb_agg(jsonb_build_object(
                       'n', (i->>'n')::integer, 'family_id', i->>'family_id',
                       'display', i->>'display', 'spoken', i->>'spoken', 'answer', i->>'answer')
                       -- 0121: any match but number travels (text, 0120; set, 0121).
                       || case when i->>'match' in ('text', 'set') then jsonb_build_object('match', i->>'match') else '{}'::jsonb end
                       -- 0123: a family's own ceiling, when it differs from the session's.
                       || case when i ? 'ceiling_s' then jsonb_build_object('ceiling_s', i->'ceiling_s') else '{}'::jsonb end
                     order by (i->>'n')::integer)
                from jsonb_array_elements(s.items) i),
    'saved', (select coalesce(jsonb_agg(jsonb_build_object(
                       'n', a.seq, 'reask', a.reask,
                       'missed', (not a.correct and not a.interrupted))
                     order by a.seq, a.reask), '[]'::jsonb)
                from sprint_attempts a where a.session_id = s.id),
    'best_before', (select best_before from fact_sprint_score(s.id)))
  from sprint_sessions s where s.id = p_session_id;
$function$
;


-- =============================================================================
-- Verification: scripts/verify-0123.sql (registered in the verify-runner set).
-- =============================================================================
