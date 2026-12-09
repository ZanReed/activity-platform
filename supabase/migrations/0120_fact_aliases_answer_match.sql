-- =============================================================================
-- 0120_fact_aliases_answer_match.sql — the number-facts importer slice
-- (docs/design/number-facts-family-split.md → "Our build, in order" step 2;
-- C-201, B-266, C-204; design pass ruled 2026-12-09: decisions 1–5 yes, 3 with
-- a missing leading zero accepted)
-- -----------------------------------------------------------------------------
-- The curriculum side's next registry splits × and ÷ into three families each
-- (R1, R2), so every table fact gets a new id. Two new optional registry keys
-- carry the change, and this migration mirrors and reads them:
--
--   §A fact_scope_alias (rev, grammar, old_fact_id, new_fact_id) — the body key
--      `fact_id_aliases`, insert-only like the rest of the mirror; and
--      fact_scope_family.answer_match ('number' default | 'text', listed
--      families only).
--   §B sync_fact_scope restated: mirrors and compares both; refuses an alias
--      whose value is not a fact of the revision or whose key still is one (so
--      no value is ever a key and a reader follows ONE step, never a chain —
--      the curriculum side repoints a retired target); refuses answer_match on
--      a generated family; reports `aliases_missing` (earlier alias keys this
--      revision drops: append-only, C-201) and refuses one that carries
--      aliases yet drops some — the importer refuses any drop. Says
--      `schema: 4`; the importer refuses a registry carrying either key
--      against an older function.
--   §C students' history read through the aliases. fact_sprint_log gains
--      (p_rev, p_grammar) and reports an old fact id as its new id and family
--      (old 2-argument signature dropped; its only callers are restated here).
--      fact_sprint_state and fact_sprint_families pass the revision; the
--      latter's label read also carries a label across a split (decision 1).
--   §D a teacher's skill choice on a retired family carries to the families
--      its facts moved to (decision 2): class_fact_family_choices is the one
--      reader; class_fact_families and fact_probe_overview's `chosen` use it.
--   §E answer_match graded: fact_answer_correct (numeric, CR-18; or the
--      authored text, a missing leading zero accepted — C-204). The family's
--      setting travels on each check and practice item as "match": "text"
--      (decision 4), so an open check keeps its grading: open_fact_probe,
--      fact_probe_entry, fact_sprint_entry, fact_sprint_payload and both saves.
--
-- Bodies of restated functions are the live definitions (pg_get_functiondef on
-- a local stack at 0119) with only the lines marked 0120 changed.
--
-- Personal data: none. Curriculum content and settings only (data-map.md).
-- =============================================================================

-- §A ---------------------------------------------------------------------------
-- A constant default is catalogue-only: no existing row is updated, so the
-- insert-only triggers do not fire.
alter table fact_scope_family
  add column answer_match text not null default 'number'
    check (answer_match in ('number', 'text')),
  add constraint fact_scope_family_answer_match_listed
    check (answer_match = 'number' or kind = 'listed');
comment on column fact_scope_family.answer_match is
  '0120: how a typed answer is judged — number (CR-18 numeric equality) or text (the authored string; a missing leading zero accepted). text on listed families only.';

create table fact_scope_alias (
  registry_rev     text not null,
  fact_grammar_rev integer not null,
  -- A retired fact id (any earlier revision's); never a fact of THIS revision.
  old_fact_id      text not null
                   check (old_fact_id ~ '^fact\.[a-z0-9.-]+(:-?[0-9]+(,-?[0-9]+)?)?$'),
  -- A fact of this revision.
  new_fact_id      text not null,
  primary key (registry_rev, fact_grammar_rev, old_fact_id),
  foreign key (registry_rev, fact_grammar_rev, new_fact_id)
    references fact_scope_fact (registry_rev, fact_grammar_rev, fact_id),
  check (old_fact_id <> new_fact_id)
);
comment on table fact_scope_alias is
  'The fact-scope registry''s fact_id_aliases (0120, C-201): an old fact id and the fact of this revision it became, so students'' history carries across a renaming. Curriculum content; insert-only.';
create index fact_scope_alias_new on fact_scope_alias (registry_rev, fact_grammar_rev, new_fact_id);
-- class_fact_family_choices finds a retired fact's family in whatever
-- revision held it.
create index fact_scope_fact_by_id on fact_scope_fact (fact_id);

alter table fact_scope_alias enable row level security;
alter table fact_scope_alias force row level security;
revoke all on fact_scope_alias from public, anon, authenticated;

create trigger fact_scope_alias_insert_only
  before update or delete on fact_scope_alias
  for each row execute function fact_scope_insert_only();
create trigger fact_scope_alias_no_truncate
  before truncate on fact_scope_alias
  for each statement execute function fact_scope_insert_only();


-- §B ---------------------------------------------------------------------------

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
      'schema', 4);
  end if;

  -- 0120: answer_match is for listed families only (C-201, B-266).
  select string_agg(f->>'family_id', ', ') into v_bad
    from jsonb_array_elements(v_families) f
   where coalesce(f->>'answer_match', 'number') <> 'number'
     and (f->>'kind' is distinct from 'listed' or f->>'answer_match' <> 'text');
  if v_bad is not null then
    raise exception 'sync_fact_scope: answer_match is "text" on listed families only (%)', v_bad;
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
      'schema', 4);
end;
$function$
;

-- §C ---------------------------------------------------------------------------
-- fact_sprint_log: SQL bodies record no dependencies, so the drop is clean; the
-- two callers are restated below. No defaulted arguments: every caller says
-- which revision it reads history for.
drop function fact_sprint_log(uuid, uuid);

create function fact_sprint_log(p_class_id uuid, p_student_id uuid, p_rev text, p_grammar integer)
returns table (
  fact_id   text,
  family_id text,
  at        timestamptz,
  seq       integer,
  day       date,
  judgment  text,
  source    text
)
language sql
stable
security definer
set search_path = public
as $$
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
             s.ceiling_s * 1000),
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
$$;
revoke execute on function fact_sprint_log(uuid, uuid, text, integer) from public, anon, authenticated;
grant  execute on function fact_sprint_log(uuid, uuid, text, integer) to service_role;


-- fact_sprint_state
CREATE OR REPLACE FUNCTION public.fact_sprint_state(p_class_id uuid, p_student_id uuid, p_rev text, p_grammar integer, p_year integer)
 RETURNS TABLE(fact_id text, family_id text, fact_ord integer, seen boolean, asked boolean, missed boolean, step integer, due_day date)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with rev as (
    select * from fact_scope_revision
     where registry_rev = p_rev and fact_grammar_rev = p_grammar
  ),
  setting as (
    select (r.sprint->>'sprint_mastered_step')::integer as mastered,
           jsonb_array_length(r.sprint->'sprint_step_intervals') as top,
           r.sprint->'sprint_step_intervals' as intervals
    from rev r
  ),
  fam as (
    select * from fact_sprint_families(p_class_id, p_student_id, p_rev, p_grammar, p_year)
  ),
  facts as (
    select x.fact_id, x.family_id, x.ord as fact_ord, f.label
    from fam f
    join fact_scope_fact x
      on x.registry_rev = p_rev and x.fact_grammar_rev = p_grammar and x.family_id = f.family_id
  ),
  log as (
    select * from fact_sprint_log(p_class_id, p_student_id, p_rev, p_grammar) g where g.judgment <> 'interrupted'
  ),
  miss as (
    select l.fact_id, max(l.at) as last_miss_at
    from log l
    where l.judgment in ('wrong', 'skipped', 'timeout')
    group by l.fact_id
  ),
  -- The last miss's own day never raises the fact (SP-11: the re-ask "can
  -- raise nothing that day"; and a first ask later that day cannot either).
  missday as (
    select m.fact_id, m.last_miss_at, (select l.day from log l
                                        where l.fact_id = m.fact_id and l.at = m.last_miss_at
                                        limit 1) as last_miss_day
    from miss m
  ),
  ups as (
    select l.fact_id,
           -- every `met` day since the last miss
           count(distinct l.day) as up_days,
           -- the same, from the sprint only (a FLUENT family's rule)
           count(distinct l.day) filter (where l.source = 'sprint') as sprint_up_days,
           max(l.day) as last_up_day,
           max(l.day) filter (where l.source = 'sprint') as last_sprint_up_day
    from log l
    left join missday m on m.fact_id = l.fact_id
    where l.judgment = 'met'
      and (m.fact_id is null or (l.at > m.last_miss_at and l.day <> m.last_miss_day))
    group by l.fact_id
  ),
  seenrows as (
    select l.fact_id, true as seen, bool_or(l.source = 'sprint') as asked,
           min(l.day) filter (where l.source = 'sprint') as first_asked_day
    from log l group by l.fact_id
  ),
  stepped as (
    select fx.fact_id, fx.family_id, fx.fact_ord,
           coalesce(sr.seen, false) as seen,
           coalesce(sr.asked, false) as asked,
           (m.fact_id is not null) as missed,
           case
             -- a FLUENT family's never-missed facts start at the mastered step
             when fx.label = 'fluent' and m.fact_id is null
               then least(st.top, st.mastered + coalesce(u.sprint_up_days, 0))
             else least(st.top, coalesce(u.up_days, 0))
           end::integer as step,
           -- A FLUENT family's fact that has been asked but not yet answered
           -- quick and right is on the schedule from the day it was first
           -- asked, so it comes back; one never asked is a spot-check (§F).
           case
             when fx.label = 'fluent' and m.fact_id is null
               then coalesce(u.last_sprint_up_day, sr.first_asked_day)
             else u.last_up_day
           end as up_day,
           st.intervals
    from facts fx
    cross join setting st
    left join seenrows sr on sr.fact_id = fx.fact_id
    left join missday m on m.fact_id = fx.fact_id
    left join ups u on u.fact_id = fx.fact_id
  )
  select s.fact_id, s.family_id, s.fact_ord, s.seen, s.asked, s.missed, s.step,
         case when s.step >= 1 and s.up_day is not null
              then s.up_day + ((s.intervals ->> (s.step - 1))::integer)
         end
  from stepped s;
$function$
;

-- fact_sprint_families
CREATE OR REPLACE FUNCTION public.fact_sprint_families(p_class_id uuid, p_student_id uuid, p_rev text, p_grammar integer, p_year integer)
 RETURNS TABLE(family_id text, name text, ord integer, criterion_s numeric, strategy jsonb, label text, accuracy_bar boolean, fluency_bar boolean, mode text, work_rank integer, working boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with rev as (
    select * from fact_scope_revision
     where registry_rev = p_rev and fact_grammar_rev = p_grammar
  ),
  scope as (
    select f.family_id, f.name, f.ord, f.criterion_s, f.strategy,
           -- family_groups order, then the group's own family order; a
           -- revision without groups falls back to the registry order.
           coalesce(
             (select (g.gi * 1000 + m.mi)::integer
                from rev r,
                     jsonb_array_elements(r.family_groups) with ordinality g(grp, gi),
                     jsonb_array_elements_text(g.grp->'families') with ordinality m(fid, mi)
               where m.fid = f.family_id
               limit 1),
             1000000 + f.ord) as group_pos
    from rev r
    join fact_scope_family f
      on f.registry_rev = r.registry_rev and f.fact_grammar_rev = r.fact_grammar_rev
    -- 0119 (R6): a skill switched off for the class is not practised.
    where f.family_id in (select cf.family_id
                            from class_fact_families(p_class_id, p_rev, p_grammar, p_year) cf)
  ),
  -- The student's latest check in this class that they took part in.
  latest as (
    select p.id as probe_id, s.id as session_id, p.accuracy_threshold, p.facts_met_threshold,
           p.families, p.registry_rev, p.fact_grammar_rev
    from class_probes p
    join practice_sessions s on s.probe_id = p.id and s.student_id = p_student_id
    where p.class_id = p_class_id and p.closed_at is not null
    order by p.opened_at desc, p.id
    limit 1
  ),
  checked_direct as (
    -- 0046's per-family label, for this one student.
    select pf.f->>'family_id' as family_id,
           case
             when count(j.seq) filter (where j.judgment <> 'interrupted')
                    < (pf.f->>'min_items')::integer then 'not_judged'
             when (count(j.seq) filter (where j.judgment in ('met', 'slow', 'unjudged')))::numeric
                    / count(j.seq) filter (where j.judgment <> 'interrupted')
                    < l.accuracy_threshold then 'needs_strategy'
             when (count(j.seq) filter (where j.judgment = 'met'))::numeric
                    / count(j.seq) filter (where j.judgment <> 'interrupted')
                    >= l.facts_met_threshold then 'fluent'
             else 'slow'
           end as label
    from latest l
    cross join lateral jsonb_array_elements(l.families) pf(f)
    left join lateral fact_probe_judged(l.probe_id, p_student_id) j
      on j.session_id = l.session_id and j.family_id = pf.f->>'family_id'
    group by pf.f, l.accuracy_threshold, l.facts_met_threshold
  ),
  -- 0120 (decision 1): a family the latest check did not ask, whose facts came
  -- through this revision's aliases from families it did ask, takes their label
  -- when they all agree, else not judged — until the class's next check. A
  -- source family that check did not ask counts as not judged (so it
  -- disagrees with any label).
  inherited as (
    select nx.family_id,
           case when count(distinct coalesce(c.label, 'not_judged')) = 1
                then min(coalesce(c.label, 'not_judged')) else 'not_judged' end as label
    from latest l
    join fact_scope_alias al
      on al.registry_rev = p_rev and al.fact_grammar_rev = p_grammar
    join fact_scope_fact o
      on o.registry_rev = l.registry_rev and o.fact_grammar_rev = l.fact_grammar_rev
     and o.fact_id = al.old_fact_id
    join fact_scope_fact nx
      on nx.registry_rev = p_rev and nx.fact_grammar_rev = p_grammar and nx.fact_id = al.new_fact_id
    left join checked_direct c on c.family_id = o.family_id
    where not exists (select 1 from checked_direct d where d.family_id = nx.family_id)
    group by nx.family_id
  ),
  checked as (
    select family_id, label from checked_direct
    union all
    select family_id, label from inherited
  ),
  setting as (
    select (r.sprint->>'sprint_max_misses')::integer as max_misses,
           (r.sprint->>'sprint_working_families')::integer as working_n,
           r.practice_window as win
    from rev r
  ),
  -- The sprint's first asks per family, in order, with rolling windows.
  -- A window function's frame cannot take its size from a column, so the
  -- rolling counts are taken as differences of running totals instead.
  running as (
    select g.family_id,
           row_number() over w as rn,
           sum((g.judgment not in ('met', 'slow', 'unjudged'))::integer) over w as cum_not_correct,
           sum((g.judgment <> 'met')::integer) over w as cum_not_met
    from fact_sprint_log(p_class_id, p_student_id, p_rev, p_grammar) g
    where g.source = 'sprint' and g.judgment <> 'interrupted'
    window w as (partition by g.family_id order by g.at, g.seq, g.fact_id)
  ),
  windows as (
    select a.family_id, a.rn,
           a.cum_not_correct - coalesce(b.cum_not_correct, 0) as not_correct,
           a.cum_not_met - coalesce(b.cum_not_met, 0) as not_met
    from running a
    cross join setting st
    left join running b on b.family_id = a.family_id and b.rn = a.rn - st.win
    where a.rn >= st.win
  ),
  bars as (
    select w.family_id,
           bool_or(w.not_correct <= st.max_misses) as accuracy_bar,
           bool_or(w.not_met <= st.max_misses) as fluency_bar,
           -- the FIRST full window, for a NOT JUDGED family (SP-8)
           bool_or(w.rn = st.win and w.not_correct > st.max_misses) as first_failed,
           bool_or(w.rn > st.win and w.not_correct <= st.max_misses) as passed_later
    from windows w cross join setting st
    group by w.family_id
  ),
  moded as (
    select sc.*,
           coalesce(c.label, 'not_judged') as label,
           coalesce(b.accuracy_bar, false) as accuracy_bar,
           coalesce(b.fluency_bar, false) as fluency_bar,
           case
             when coalesce(c.label, 'not_judged') = 'fluent' or coalesce(b.fluency_bar, false)
               then 'review'
             when c.label = 'needs_strategy' and not coalesce(b.accuracy_bar, false)
               then 'strategy'
             when coalesce(c.label, 'not_judged') = 'not_judged'
                  and coalesce(b.first_failed, false) and not coalesce(b.passed_later, false)
               then 'strategy'
             else 'practice'
           end as mode
    from scope sc
    left join checked c on c.family_id = sc.family_id
    left join bars b on b.family_id = sc.family_id
  ),
  ranked as (
    select m.*,
           (row_number() over (
              order by (m.mode = 'review'),
                       (not (m.mode = 'strategy' or m.label = 'needs_strategy')),
                       m.group_pos, m.ord))::integer as work_rank
    from moded m
  )
  select r.family_id, r.name, r.ord, r.criterion_s, r.strategy, r.label,
         r.accuracy_bar, r.fluency_bar, r.mode, r.work_rank,
         (r.mode <> 'review' and r.work_rank <= (select working_n from setting)) as working
  from ranked r;
$function$
;

-- §D ---------------------------------------------------------------------------
-- class_fact_family_choices: the class's choice for each family of a revision —
-- its own row, else (0120, decision 2) a row on a family this revision no
-- longer has, carried to the families its facts moved to through this
-- revision's aliases: ON when any of its source families was chosen on, OFF
-- only when every source was chosen off. A family with neither has no row here
-- (it follows the year's baseline).
create or replace function class_fact_family_choices(p_class_id uuid, p_rev text, p_grammar integer)
returns table (family_id text, included boolean, carried boolean)
language sql
stable
security definer
set search_path = public
as $$
  with fam as (
    select f.family_id from fact_scope_family f
     where f.registry_rev = p_rev and f.fact_grammar_rev = p_grammar
  ),
  direct as (
    select c.family_id, c.included
      from class_fact_family_choice c
      join fam on fam.family_id = c.family_id
     where c.class_id = p_class_id
  ),
  -- Each new family's SOURCE families: the retired families its aliased facts
  -- came from (a family this revision still has is not a source — a choice on
  -- it is direct), with the class's choice on each, if any.
  sources as (
    select distinct nx.family_id, o.family_id as source_id, c.included
      from fact_scope_alias al
      join fact_scope_fact o on o.fact_id = al.old_fact_id
      join fact_scope_fact nx
        on nx.registry_rev = p_rev and nx.fact_grammar_rev = p_grammar and nx.fact_id = al.new_fact_id
      left join class_fact_family_choice c on c.class_id = p_class_id and c.family_id = o.family_id
     where al.registry_rev = p_rev and al.fact_grammar_rev = p_grammar
       and not exists (select 1 from fam where fam.family_id = o.family_id)
  ),
  -- ON when any source was chosen on; OFF only when EVERY source was chosen
  -- off; otherwise (no source chosen, or some off and the rest unchosen) no
  -- carried choice, so the year's baseline applies.
  carried as (
    select s.family_id,
           case when bool_or(s.included) then true
                when bool_and(s.included is not null) then false
           end as included
      from sources s
     group by s.family_id
  )
  select d.family_id, d.included, false from direct d
  union all
  select k.family_id, k.included, true from carried k
   where k.included is not null
     and not exists (select 1 from direct d where d.family_id = k.family_id);
$$;
revoke execute on function class_fact_family_choices(uuid, text, integer) from public, anon, authenticated;

create or replace function class_fact_families(p_class_id uuid, p_rev text, p_grammar integer, p_year integer)
returns table (family_id text)
language sql
stable
security definer
set search_path = public
as $$
  select f.family_id
  from fact_scope_revision r
  join fact_scope_family f
    on f.registry_rev = r.registry_rev and f.fact_grammar_rev = r.fact_grammar_rev
  -- 0120: the class's own or carried choice (class_fact_family_choices).
  left join class_fact_family_choices(p_class_id, p_rev, p_grammar) c
    on c.family_id = f.family_id
  where r.registry_rev = p_rev and r.fact_grammar_rev = p_grammar
    and coalesce(c.included, (r.year_scope -> p_year::text -> 'cumulative') ? f.family_id);
$$;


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

-- §E ---------------------------------------------------------------------------
-- fact_answer_correct: THE grading rule for a typed number-facts answer, used
-- by both saves (the browser's answersMatch is the same rule again).
--   'text' : the typed answer equals the authored string after trimming spaces,
--            a missing leading zero accepted (".4" = "0.4", "-.4" = "-0.4";
--            C-204). Every other character must match: "3" is wrong for "3.00".
--   else   : numeric equality (CR-18): ".5", "0.5" and "0.50" all match 0.5.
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
    when p_typed ~ '^-?([0-9]+\.?[0-9]*|\.[0-9]+)$'
     and p_answer ~ '^-?([0-9]+\.?[0-9]*|\.[0-9]+)$'
      then p_typed::numeric = p_answer::numeric
    else false
  end;
$$;
revoke execute on function fact_answer_correct(text, text, text) from public, anon, authenticated;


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
           || case when nb.answer_match = 'text' then '{"match": "text"}'::jsonb else '{}'::jsonb end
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
                       || case when i->>'match' = 'text' then '{"match": "text"}'::jsonb else '{}'::jsonb end
                       order by (i->>'n')::integer)
                from jsonb_array_elements(v_probe.items) i));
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
           || case when nb.answer_match = 'text' then '{"match": "text"}'::jsonb else '{}'::jsonb end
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
                       || case when i->>'match' = 'text' then '{"match": "text"}'::jsonb else '{}'::jsonb end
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
    when jsonb_typeof(a->'typed') is distinct from 'string'
         or length(a->>'typed') > 8
         or (a->>'typed') !~ '^-?[0-9]*\.?[0-9]*$' then false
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
          and length(a->>'typed') <= 8
          and (a->>'typed') ~ '^-?[0-9]*\.?[0-9]*$'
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
-- Verification: scripts/verify-0120.sql (registered in the verify-runner set).
-- =============================================================================
