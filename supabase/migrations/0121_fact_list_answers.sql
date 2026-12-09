-- =============================================================================
-- 0121_fact_list_answers.sql — the number-facts factors slice: list answers
-- (docs/design/number-facts-family-split.md → "Our build, in order" step 3;
-- C-201, B-266; design pass F1–F6 ruled "Yes to all six" 2026-12-10)
-- -----------------------------------------------------------------------------
-- R3: students LIST all the factors of a number. The registry's `factors`
-- operation (their revision 2, PR #102) gives each fact a list answer: the
-- factors ascending, comma-joined ("1,2,3,4,6,12"), at most 20 characters.
--
--   §A answer_match gains 'set' (F3): never a registry key — our expander sets
--      it on a `factors` family, and the CHECK allows it only there. A stored
--      answer is one number (≤ 8) or a comma list of whole numbers (≤ 20) (F4);
--      a typed answer in fact_attempts / sprint_attempts likewise.
--   §B fact_typed_ok(typed, match): THE shape rule for a typed answer, used by
--      both saves; fact_answer_correct gains the set rule (F1): the same whole
--      numbers in any order, a repeat or an empty piece ignored, no partial
--      credit.
--   §C sync_fact_scope allows 'set' on a generated `factors` family only,
--      refuses a list answer in any other family, and says `schema: 5` (the
--      importer refuses a list family against less).
--   §D save_fact_attempts and save_sprint_attempts validate each typed answer
--      by its item's match (a list only on a set item). Grading was already
--      fact_answer_correct with the item's match (0120), so it follows.
--   §E open_fact_probe, fact_sprint_entry, fact_probe_entry and
--      fact_sprint_payload pass any match but number onto the items (0120
--      passed "text" only) — found by verify-0121 D1.
--
-- The match travels on each item as "match": "set" (§E).
-- Net time already counts every typed character (fact_attempt_judgment), so a
-- comma is a keystroke like a digit (F5). Teacher screens show labels and
-- counts, never typed answers: nothing to change there (F6).
--
-- Bodies of restated functions are the live definitions (pg_get_functiondef on
-- a local stack at 0120) with only the lines marked 0121 changed.
--
-- Personal data: no new column. fact_attempts.typed and sprint_attempts.typed
-- (student-derived, data-map.md) may now hold a list of up to 20 characters.
-- =============================================================================

-- The two attempt tables' CHECK swaps take a brief exclusive lock and scan the
-- table (Fable review): never wait long behind a student's save. Apply outside
-- class hours in NZ and the US.
set local lock_timeout = '5s';

-- §A ---------------------------------------------------------------------------
alter table fact_scope_family
  drop constraint fact_scope_family_answer_match_check,
  drop constraint fact_scope_family_answer_match_listed,
  add constraint fact_scope_family_answer_match_check
    check (answer_match in ('number', 'text', 'set')),
  add constraint fact_scope_family_answer_match_kind
    check (answer_match = 'number'
           or (answer_match = 'text' and kind = 'listed')
           or (answer_match = 'set' and kind = 'generated' and operation = 'factors'));
comment on column fact_scope_family.answer_match is
  'How a typed answer is judged — number (CR-18 numeric equality), text (the authored string; a missing leading zero accepted; listed families, 0120) or set (the same whole numbers in any order; the factors operation, 0121).';

-- The mirror is insert-only by trigger; a CHECK swap updates no row.
alter table fact_scope_fact
  drop constraint fact_scope_fact_answer_check,
  add constraint fact_scope_fact_answer_check
    check ((answer ~ '^-?[0-9]+(\.[0-9]+)?$' and length(answer) <= 8)
           -- a list has at least one comma; a single number is the branch above
           or (answer ~ '^[0-9]+(,[0-9]+)+$' and length(answer) <= 20));

alter table fact_attempts
  drop constraint fact_attempts_typed_check,
  add constraint fact_attempts_typed_check
    check ((length(typed) <= 8 and typed ~ '^-?[0-9]*\.?[0-9]*$')
           or (length(typed) <= 20 and typed ~ '^[0-9,]*$'));
alter table sprint_attempts
  drop constraint sprint_attempts_typed_check,
  add constraint sprint_attempts_typed_check
    check ((length(typed) <= 8 and typed ~ '^-?[0-9]*\.?[0-9]*$')
           or (length(typed) <= 20 and typed ~ '^[0-9,]*$'));

-- §B ---------------------------------------------------------------------------
-- fact_typed_ok: the shape a typed answer may have for its item — a list
-- (digits and commas, ≤ 20) on a set item, else one number (≤ 8) as before.
create or replace function fact_typed_ok(p_typed text, p_match text)
returns boolean
language sql
immutable
set search_path = public
as $$
  select case
    when p_typed is null then false
    when p_match = 'set' then length(p_typed) <= 20 and p_typed ~ '^[0-9,]*$'
    else length(p_typed) <= 8 and p_typed ~ '^-?[0-9]*\.?[0-9]*$'
  end;
$$;
revoke execute on function fact_typed_ok(text, text) from public, anon, authenticated;

-- fact_answer_correct (0120) + the set rule (F1).
create or replace function fact_answer_correct(p_typed text, p_answer text, p_match text)
returns boolean
language sql
immutable
set search_path = public
as $$
  select case
    when p_typed is null or p_answer is null then false
    when p_match = 'text'
      then regexp_replace(btrim(p_typed), '^(-?)\.', '\10.') = btrim(p_answer)
    -- 0121: the same whole numbers, in any order; a repeat or an empty piece
    -- (a trailing or doubled comma) is ignored; at least one number typed.
    when p_match = 'set'
      then length(p_typed) <= 20 and p_typed ~ '^[0-9,]*[0-9][0-9,]*$'
       and p_answer ~ '^[0-9]+(,[0-9]+)*$'
       and (select array_agg(distinct v::numeric order by v::numeric)
              from unnest(string_to_array(p_typed, ',')) v where v <> '')
         = (select array_agg(distinct v::numeric order by v::numeric)
              from unnest(string_to_array(p_answer, ',')) v where v <> '')
    when p_typed ~ '^-?([0-9]+\.?[0-9]*|\.[0-9]+)$'
     and p_answer ~ '^-?([0-9]+\.?[0-9]*|\.[0-9]+)$'
      then p_typed::numeric = p_answer::numeric
    else false
  end;
$$;
revoke execute on function fact_answer_correct(text, text, text) from public, anon, authenticated;

-- §C ---------------------------------------------------------------------------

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
      select f || jsonb_build_object('answer_match', coalesce(f->>'answer_match', 'number')) as f
      from jsonb_array_elements(v_families) f
    ), stored_f as (
      select jsonb_build_object(
               'family_id', family_id, 'ord', ord, 'kind', kind, 'name', name,
               'source_year', source_year, 'operation', operation,
               'criterion_s', criterion_s, 'turnaround', turnaround,
               'weight', weight, 'fact_count', fact_count, 'strategy', strategy,
               'answer_match', answer_match) f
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
      -- 5 = also "set" list answers (0121).
      'schema', 5);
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
      operation, criterion_s, turnaround, weight, fact_count, strategy, answer_match)
    select v_rev, v_grammar, f.family_id, f.ord, f.kind, f.name, f.source_year,
           f.operation, f.criterion_s, f.turnaround, f.weight, f.fact_count, f.strategy,
           coalesce(f.answer_match, 'number')
    from jsonb_to_recordset(v_families) as f(
      family_id text, ord integer, kind text, name text, source_year integer,
      operation text, criterion_s numeric, turnaround boolean, weight numeric,
      fact_count integer, strategy jsonb, answer_match text);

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
      'schema', 5);
end;
$function$
;


-- §E: the item builders pass a set match too ---------------------------------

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


-- §D ---------------------------------------------------------------------------

-- save_fact_attempts
CREATE OR REPLACE FUNCTION public.save_fact_attempts(p_probe_id uuid, p_attempts jsonb, p_baselines jsonb DEFAULT NULL::jsonb, p_finished boolean DEFAULT false, p_app_build text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid     uuid := auth.uid();
  v_probe   class_probes%rowtype;
  v_session uuid;
  v_bk      integer;
  v_bp      integer;
  v_bad     integer;
  v_saved   integer;
  v_done    boolean;
begin
  if v_uid is null then
    raise exception 'not_signed_in' using errcode = '42501';
  end if;
  if p_attempts is null or jsonb_typeof(p_attempts) <> 'array' then
    raise exception 'malformed: attempts must be an array';
  end if;

  -- FOR SHARE: a close (FOR UPDATE) waits for this save, and this save sees a
  -- close that got there first.
  select * into v_probe from class_probes where id = p_probe_id for share;
  if v_probe.id is null or not exists (
       select 1 from class_members m
        where m.class_id = v_probe.class_id and m.student_id = v_uid and m.removed_at is null) then
    raise exception 'not_member' using errcode = '42501';
  end if;

  if v_probe.closed_at is not null or v_probe.closes_at <= now() then
    select count(*) into v_saved
      from fact_attempts a join practice_sessions s on s.id = a.session_id
     where s.probe_id = p_probe_id and s.student_id = v_uid;
    return jsonb_build_object('state', 'closed', 'saved', v_saved, 'finished', false);
  end if;

  if jsonb_array_length(p_attempts) > v_probe.item_count
     or (jsonb_array_length(p_attempts) = 0 and not coalesce(p_finished, false)) then
    raise exception 'malformed: wrong number of attempts';
  end if;

  -- CASE evaluates in order, so no cast runs on a value that failed its shape.
  select count(*) into v_bad
  from jsonb_array_elements(p_attempts) a
  where not (case
    when jsonb_typeof(a) <> 'object' then false
    when jsonb_typeof(a->'n') is distinct from 'number'
         or (a->>'n') !~ '^[0-9]{1,6}$' then false
    when (a->>'n')::integer not between 1 and v_probe.item_count then false
    -- 0121: the shape by the item's match (a list only on a set item).
    when jsonb_typeof(a->'typed') is distinct from 'string'
         or not fact_typed_ok(a->>'typed',
                              (select i->>'match' from jsonb_array_elements(v_probe.items) i
                                where i->'n' = a->'n')) then false
    when jsonb_typeof(a->'rt_ms') is distinct from 'number'
         or (a->>'rt_ms') !~ '^[0-9]{1,9}$' then false
    when (a->>'rt_ms')::integer not between 1 and 3600000 then false
    when jsonb_typeof(a->'offset_ms') is distinct from 'number'
         or (a->>'offset_ms') !~ '^[0-9]{1,9}$' then false
    when (a->>'offset_ms')::integer > 604800000 then false
    when jsonb_typeof(a->'skipped') is distinct from 'boolean'
         or jsonb_typeof(a->'interrupted') is distinct from 'boolean' then false
    when (a->>'skipped')::boolean and (a->>'interrupted')::boolean then false
    when not (a->'modality' is null or jsonb_typeof(a->'modality') = 'null'
              or (jsonb_typeof(a->'modality') = 'string'
                  and a->>'modality' in ('keyboard', 'keypad', 'mixed'))) then false
    -- An answer submitted with Enter has at least one digit (DR-11).
    when not ((a->>'skipped')::boolean or (a->>'interrupted')::boolean
              or (a->>'typed') ~ '[0-9]') then false
    else true
  end);
  if v_bad > 0 then
    raise exception 'malformed: % attempt(s) refused', v_bad;
  end if;

  if p_baselines is not null and jsonb_typeof(p_baselines) <> 'null' then
    if jsonb_typeof(p_baselines) <> 'object'
       or exists (
         select 1 from jsonb_each(p_baselines) b
          where b.key not in ('keyboard', 'keypad')
             or not (jsonb_typeof(b.value) = 'null'
                     or (jsonb_typeof(b.value) = 'number'
                         and (b.value #>> '{}') ~ '^[0-9]{1,5}$'
                         and (b.value #>> '{}')::integer between 1 and 60000))) then
      raise exception 'malformed: baselines';
    end if;
    v_bk := (p_baselines->>'keyboard')::integer;
    v_bp := (p_baselines->>'keypad')::integer;
  end if;

  insert into practice_sessions (
    probe_id, student_id, class_id, baseline_keyboard_ms, baseline_keypad_ms,
    app_build, finished_at)
  values (
    p_probe_id, v_uid, v_probe.class_id, v_bk, v_bp,
    left(p_app_build, 64), case when coalesce(p_finished, false) then now() end)
  on conflict (probe_id, student_id) do update
    set last_saved_at        = now(),
        baseline_keyboard_ms = coalesce(practice_sessions.baseline_keyboard_ms,
                                        excluded.baseline_keyboard_ms),
        baseline_keypad_ms   = coalesce(practice_sessions.baseline_keypad_ms,
                                        excluded.baseline_keypad_ms),
        finished_at          = coalesce(practice_sessions.finished_at, excluded.finished_at)
  returning id into v_session;

  insert into fact_attempts (
    session_id, seq, student_id, fact_id, shown, correct,
    typed, skipped, interrupted, rt_ms, offset_ms, modality)
  select v_session, (a->>'n')::integer, v_uid, i->>'fact_id', i->>'shown',
         -- 0120: fact_answer_correct — numeric equality (CR-18), or the
         -- authored text for an item that says "match": "text".
         case
           when (a->>'skipped')::boolean then false
           else fact_answer_correct(a->>'typed', i->>'answer', i->>'match')
         end,
         a->>'typed', (a->>'skipped')::boolean, (a->>'interrupted')::boolean,
         (a->>'rt_ms')::integer, (a->>'offset_ms')::integer,
         nullif(a->>'modality', '')
  from jsonb_array_elements(p_attempts) a
  join jsonb_array_elements(v_probe.items) i on (i->>'n')::integer = (a->>'n')::integer
  on conflict (session_id, seq) do nothing;

  select count(*) into v_saved from fact_attempts where session_id = v_session;
  select finished_at is not null into v_done from practice_sessions where id = v_session;

  return jsonb_build_object('state', 'saved', 'saved', v_saved,
                            'finished', v_done or v_saved >= v_probe.item_count);
end;
$function$
;

-- save_sprint_attempts
CREATE OR REPLACE FUNCTION public.save_sprint_attempts(p_session_id uuid, p_attempts jsonb, p_baselines jsonb DEFAULT NULL::jsonb, p_finished boolean DEFAULT false, p_app_build text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid     uuid := auth.uid();
  v_s       sprint_sessions%rowtype;
  v_n       integer;
  v_saved   integer;
  v_score   record;
begin
  if v_uid is null then
    raise exception 'not_signed_in' using errcode = '42501';
  end if;
  select * into v_s from sprint_sessions where id = p_session_id for update;
  if v_s.id is null or v_s.student_id <> v_uid then
    raise exception 'not_your_session' using errcode = '42501';
  end if;

  if now() > v_s.started_at + interval '1 day' then
    select count(*) into v_saved from sprint_attempts where session_id = v_s.id;
    return jsonb_build_object('state', 'closed', 'saved', v_saved);
  end if;

  if p_attempts is null then p_attempts := '[]'::jsonb; end if;
  if jsonb_typeof(p_attempts) <> 'array'
     or jsonb_array_length(p_attempts) > v_s.item_count * 2
     or (jsonb_array_length(p_attempts) = 0 and not coalesce(p_finished, false)) then
    raise exception 'malformed';
  end if;

  select count(*) into v_n
  from jsonb_array_elements(p_attempts) a
  where not coalesce((
    case when jsonb_typeof(a) = 'object'
          and jsonb_typeof(a->'n') = 'number'
          and (a->>'n')::numeric = trunc((a->>'n')::numeric)
          and (a->>'n')::numeric between 1 and v_s.item_count
          and jsonb_typeof(a->'reask') = 'boolean'
          and jsonb_typeof(a->'typed') = 'string'
          -- 0121: the shape by the item's match (a list only on a set item).
          and fact_typed_ok(a->>'typed',
                            (select it->>'match' from jsonb_array_elements(v_s.items) it
                              where it->'n' = a->'n'))
          and jsonb_typeof(a->'skipped') = 'boolean'
          and jsonb_typeof(a->'interrupted') = 'boolean'
          and not ((a->>'skipped')::boolean and (a->>'interrupted')::boolean)
          and jsonb_typeof(a->'rt_ms') = 'number'
          and (a->>'rt_ms')::numeric = trunc((a->>'rt_ms')::numeric)
          and (a->>'rt_ms')::numeric between 1 and 3600000
          and jsonb_typeof(a->'offset_ms') = 'number'
          and (a->>'offset_ms')::numeric = trunc((a->>'offset_ms')::numeric)
          and (a->>'offset_ms')::numeric between 0 and 86400000
          and (a->'modality' is null or jsonb_typeof(a->'modality') = 'null'
               or a->>'modality' in ('keyboard', 'keypad', 'mixed'))
          and ((a->>'skipped')::boolean or (a->>'interrupted')::boolean
               or (a->>'typed') ~ '[0-9]')
         then true else false end), false);
  if v_n > 0 then
    raise exception 'malformed';
  end if;

  if p_baselines is not null and jsonb_typeof(p_baselines) <> 'null' then
    if jsonb_typeof(p_baselines) <> 'object'
       or exists (select 1 from jsonb_object_keys(p_baselines) k where k not in ('keyboard', 'keypad'))
       or exists (select 1 from jsonb_each(p_baselines) e
                   where jsonb_typeof(e.value) not in ('number', 'null')
                      or (jsonb_typeof(e.value) = 'number'
                          and ((e.value #>> '{}')::numeric <> trunc((e.value #>> '{}')::numeric)
                               or (e.value #>> '{}')::numeric not between 1 and 60000))) then
      raise exception 'malformed';
    end if;
  end if;

  with incoming as (
    select (a->>'n')::integer as n, (a->>'reask')::boolean as reask, a->>'typed' as typed,
           (a->>'skipped')::boolean as skipped, (a->>'interrupted')::boolean as interrupted,
           (a->>'rt_ms')::integer as rt_ms, (a->>'offset_ms')::integer as offset_ms,
           nullif(a->>'modality', '') as modality,
           i.item
    from jsonb_array_elements(p_attempts) a
    join lateral (select it as item from jsonb_array_elements(v_s.items) it
                   where (it->>'n')::integer = (a->>'n')::integer) i on true
  ),
  judged as (
    select inc.*,
           -- 0120: numeric, or the authored text for a "match": "text" item.
           case
             when inc.skipped then false
             else fact_answer_correct(inc.typed, inc.item->>'answer', inc.item->>'match')
           end as correct
    from incoming inc
  )
  insert into sprint_attempts (
    session_id, seq, reask, student_id, fact_id, family_id, shown, correct,
    typed, skipped, interrupted, rt_ms, offset_ms, modality)
  select v_s.id, j.n, j.reask, v_uid, j.item->>'fact_id', j.item->>'family_id',
         j.item->>'shown', j.correct, j.typed, j.skipped, j.interrupted,
         j.rt_ms, j.offset_ms, j.modality
  from judged j
  -- First asks before re-asks, so a re-ask in the same batch finds its miss.
  where not j.reask
  order by j.n
  on conflict (session_id, seq, reask) do nothing;

  with incoming as (
    select (a->>'n')::integer as n, a->>'typed' as typed,
           (a->>'skipped')::boolean as skipped, (a->>'interrupted')::boolean as interrupted,
           (a->>'rt_ms')::integer as rt_ms, (a->>'offset_ms')::integer as offset_ms,
           nullif(a->>'modality', '') as modality,
           i.item
    from jsonb_array_elements(p_attempts) a
    join lateral (select it as item from jsonb_array_elements(v_s.items) it
                   where (it->>'n')::integer = (a->>'n')::integer) i on true
    where (a->>'reask')::boolean
  )
  insert into sprint_attempts (
    session_id, seq, reask, student_id, fact_id, family_id, shown, correct,
    typed, skipped, interrupted, rt_ms, offset_ms, modality)
  select v_s.id, inc.n, true, v_uid, inc.item->>'fact_id', inc.item->>'family_id',
         inc.item->>'shown',
         case
           when inc.skipped then false
           else fact_answer_correct(inc.typed, inc.item->>'answer', inc.item->>'match')
         end,
         inc.typed, inc.skipped, inc.interrupted, inc.rt_ms, inc.offset_ms, inc.modality
  from incoming inc
  -- SP-11: only a MISSED item is asked again; anything else is dropped.
  where exists (select 1 from sprint_attempts first
                 where first.session_id = v_s.id and first.seq = inc.n
                   and not first.reask and not first.correct and not first.interrupted)
  on conflict (session_id, seq, reask) do nothing;

  update sprint_sessions
     set last_saved_at = now(),
         finished_at = case when coalesce(p_finished, false)
                            then coalesce(finished_at, now()) else finished_at end,
         -- First write wins, per input method.
         baseline_keyboard_ms = coalesce(baseline_keyboard_ms, (p_baselines->>'keyboard')::integer),
         baseline_keypad_ms   = coalesce(baseline_keypad_ms, (p_baselines->>'keypad')::integer),
         app_build = coalesce(app_build, left(p_app_build, 64))
   where id = v_s.id;

  select count(*) into v_saved from sprint_attempts where session_id = v_s.id;
  select * into v_score from fact_sprint_score(v_s.id);

  return jsonb_build_object(
    'state', 'saved', 'saved', v_saved,
    'finished', (select finished_at is not null from sprint_sessions where id = v_s.id),
    'quick_right', v_score.quick_right,
    'best_before', v_score.best_before);
end;
$function$
;


-- =============================================================================
-- Verification: scripts/verify-0121.sql (registered in the verify-runner set).
-- =============================================================================
