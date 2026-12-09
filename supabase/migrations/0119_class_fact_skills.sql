-- =============================================================================
-- 0119_class_fact_skills.sql — teachers choose which number-facts skills their
-- class is checked and practised on (R6; docs/design/number-facts-family-split.md
-- NF-7…NF-11, ruled "Yes to all" 2026-12-09)
-- -----------------------------------------------------------------------------
-- The year's families (the registry's year_scope) stay the baseline; a class
-- keeps only its teacher's changes on top of it.
--
--   §A class_fact_family_choice (class, family, included) — overrides only
--      (NF-8). Class settings: no person, no student-derived data. RLS on, no
--      policies, no client grants; written by §E's two RPCs.
--   §B class_fact_families(class, rev, grammar, year) — THE effective list:
--      a family is in when the class's override says so, else when the year's
--      cumulative scope has it. A NULL class is the baseline. No client grant.
--   §C fact_probe_allocate_single / fact_probe_allocate gain p_class_id
--      (default NULL = the baseline, so the old 3-argument calls still mean
--      what they meant). The old signatures are dropped first.
--   §D the readers restated to pass the class: open_fact_probe (and it refuses
--      'no_skills_chosen' when every skill for the year is off; an open check
--      keeps what it opened with, since a probe snapshots its families),
--      fact_probe_overview (each year's count, length and parts follow the
--      class's choice, plus a per-year 'skills' list for the panel), and
--      fact_sprint_families, which every sprint path reads (practice, the
--      teacher's sprint overview, the D68 panel): a skill switched off is not
--      practised, and its students' history is kept for when it comes back.
--   §E set_class_fact_family(class, year, family, included) and
--      reset_class_fact_families(class): is_class_teacher, refused on an
--      archived class, audited as class.update (op facts_skills /
--      facts_skills_reset) when something actually changed. A choice is kept
--      as a row even when it equals the viewed year's baseline: a row applies
--      to EVERY year, so deleting it would silently flip the skill back in
--      another year (Fable review). Only reset deletes. No year may be left
--      with every skill off ('last_skill'): the sprint runs on whatever year
--      the class's last check used, not the year on screen.
--
-- Bodies in §C and §D are the live definitions (pg_get_functiondef on a local
-- stack at 0118) with only the lines marked 0119 changed.
--
-- Personal data: none (data-map.md says so). No retention change.
-- =============================================================================

-- §A ---------------------------------------------------------------------------
create table class_fact_family_choice (
  class_id   uuid not null references classes(id) on delete cascade,
  family_id  text not null check (family_id ~ '^fact\.[a-z0-9.-]+$'),
  included   boolean not null,
  updated_at timestamptz not null default now(),
  primary key (class_id, family_id)
);
comment on table class_fact_family_choice is
  '0119 (R6): a teacher''s change to which number-facts families their class is checked '
  'and practised on; no row = the year''s baseline. Written only by set_class_fact_family '
  'and reset_class_fact_families.';
alter table class_fact_family_choice enable row level security;
alter table class_fact_family_choice force row level security;
revoke all on class_fact_family_choice from public, anon, authenticated;

-- §B ---------------------------------------------------------------------------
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
  left join class_fact_family_choice c
    on c.class_id = p_class_id and c.family_id = f.family_id
  where r.registry_rev = p_rev and r.fact_grammar_rev = p_grammar
    and coalesce(c.included, (r.year_scope -> p_year::text -> 'cumulative') ? f.family_id);
$$;
revoke execute on function class_fact_families(uuid, text, integer, integer) from public, anon, authenticated;

-- §C ---------------------------------------------------------------------------
drop function fact_probe_allocate(text, integer, integer);
drop function fact_probe_allocate_single(text, integer, integer);

-- fact_probe_allocate_single
CREATE OR REPLACE FUNCTION public.fact_probe_allocate_single(p_rev text, p_grammar integer, p_year integer, p_class_id uuid DEFAULT NULL::uuid)
 RETURNS TABLE(family_id text, n_items integer)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_ids     text[];
  v_w       numeric[];
  v_cap     integer[];
  v_min     integer[];
  v_n       integer[];
  v_frac    numeric[];
  v_capped  boolean[];
  v_count   integer;
  v_minimum integer;
  v_len     integer;
  v_rest    numeric;
  v_wsum    numeric;
  v_changed boolean;
  v_total   integer := 0;
  v_left    integer;
  v_best    integer;
  i         integer;
  j         integer;
begin
  select array_agg(f.family_id order by f.ord),
         array_agg(f.weight order by f.ord),
         array_agg(f.fact_count order by f.ord),
         max(r.min_items_per_family)
    into v_ids, v_w, v_cap, v_minimum
  from fact_scope_revision r
  join fact_scope_family f
    on f.registry_rev = r.registry_rev and f.fact_grammar_rev = r.fact_grammar_rev
  where r.registry_rev = p_rev and r.fact_grammar_rev = p_grammar
    -- 0119 (R6): the class's own choice over the year's baseline.
    and f.family_id in (select cf.family_id
                          from class_fact_families(p_class_id, p_rev, p_grammar, p_year) cf);

  v_count := coalesce(array_length(v_ids, 1), 0);
  if v_count = 0 then return; end if;

  -- Never ask for more items than there are facts.
  v_len := least(greatest(30, v_minimum * v_count),
                 (select sum(c)::integer from unnest(v_cap) c));

  for i in 1..v_count loop
    v_n[i] := 0;
    v_frac[i] := -1;
    v_capped[i] := false;
    v_min[i] := least(v_minimum, v_cap[i]);
  end loop;

  -- Cap every family whose share would exceed its facts, and re-share.
  loop
    v_changed := false;
    v_rest := v_len;
    v_wsum := 0;
    for i in 1..v_count loop
      if v_capped[i] then v_rest := v_rest - v_cap[i]; else v_wsum := v_wsum + v_w[i]; end if;
    end loop;
    exit when v_wsum = 0;
    for i in 1..v_count loop
      if not v_capped[i] and v_rest * v_w[i] / v_wsum > v_cap[i] then
        v_capped[i] := true;
        v_changed := true;
      end if;
    end loop;
    exit when not v_changed;
  end loop;

  -- Whole parts, then the largest remainders.
  for i in 1..v_count loop
    if v_capped[i] then
      v_n[i] := v_cap[i];
    else
      v_n[i] := floor(v_rest * v_w[i] / v_wsum);
      v_frac[i] := v_rest * v_w[i] / v_wsum - v_n[i];
    end if;
    v_total := v_total + v_n[i];
  end loop;
  v_left := v_len - v_total;
  while v_left > 0 loop
    v_best := null;
    for i in 1..v_count loop
      if not v_capped[i] and v_n[i] < v_cap[i]
         and (v_best is null or v_frac[i] > v_frac[v_best]) then
        v_best := i;
      end if;
    end loop;
    exit when v_best is null;
    v_n[v_best] := v_n[v_best] + 1;
    v_frac[v_best] := -1;
    v_left := v_left - 1;
  end loop;

  -- The per-family minimum, taken from whoever is furthest above theirs.
  for i in 1..v_count loop
    while v_n[i] < v_min[i] loop
      v_best := null;
      for j in 1..v_count loop
        if j <> i and v_n[j] > v_min[j]
           and (v_best is null or v_n[j] - v_min[j] >= v_n[v_best] - v_min[v_best]) then
          v_best := j;
        end if;
      end loop;
      exit when v_best is null;
      v_n[v_best] := v_n[v_best] - 1;
      v_n[i] := v_n[i] + 1;
    end loop;
  end loop;

  return query select v_ids[g], v_n[g] from generate_subscripts(v_ids, 1) g;
end;
$function$
;

revoke execute on function fact_probe_allocate_single(text, integer, integer, uuid) from public, anon, authenticated;
grant  execute on function fact_probe_allocate_single(text, integer, integer, uuid) to service_role;

-- fact_probe_allocate
CREATE OR REPLACE FUNCTION public.fact_probe_allocate(p_rev text, p_grammar integer, p_year integer, p_class_id uuid DEFAULT NULL::uuid)
 RETURNS TABLE(family_id text, n_items integer, part integer)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_rev    fact_scope_revision%rowtype;
  v_single integer;
  v_two    boolean := false;
begin
  select * into v_rev from fact_scope_revision
   where registry_rev = p_rev and fact_grammar_rev = p_grammar;
  if v_rev.registry_rev is null then return; end if;

  select coalesce(sum(a.n_items), 0) into v_single
    from fact_probe_allocate_single(p_rev, p_grammar, p_year, p_class_id) a;

  -- Two parts only when the revision defines them, the single-part length is
  -- over the threshold, and BOTH parts have a family in this year's scope.
  if v_rev.two_part_above is not null and v_rev.two_part_items_per_family is not null
     and v_rev.family_groups is not null and v_rev.probe_parts is not null
     and v_single > v_rev.two_part_above then
    select count(distinct pf.part) = 2 into v_two
      from fact_probe_family_parts(p_rev, p_grammar) pf
      join fact_probe_allocate_single(p_rev, p_grammar, p_year, p_class_id) a on a.family_id = pf.family_id;
  end if;

  if not coalesce(v_two, false) then
    return query
      select a.family_id, a.n_items, 1
        from fact_probe_allocate_single(p_rev, p_grammar, p_year, p_class_id) a;
    return;
  end if;

  return query
    select f.family_id,
           least(v_rev.two_part_items_per_family, f.fact_count),
           coalesce(pf.part, 1)
      from fact_probe_allocate_single(p_rev, p_grammar, p_year, p_class_id) a
      join fact_scope_family f
        on f.registry_rev = p_rev and f.fact_grammar_rev = p_grammar and f.family_id = a.family_id
      -- 0119: a switched-on family in no probe_parts group goes in part 1
      -- rather than dropping out (R6 makes such a family reachable).
      left join fact_probe_family_parts(p_rev, p_grammar) pf on pf.family_id = a.family_id;
end;
$function$
;

revoke execute on function fact_probe_allocate(text, integer, integer, uuid) from public, anon, authenticated;
grant  execute on function fact_probe_allocate(text, integer, integer, uuid) to service_role;

-- §D ---------------------------------------------------------------------------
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
           x.display_swapped, x.spoken_swapped, a.n_items, a.part,
           row_number() over (
             partition by x.family_id
             order by md5(v_id::text || ':' || x.fact_id), x.fact_id) as rk
    from fact_scope_fact x
    join alloc a on a.family_id = x.family_id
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
                                   'chosen',    exists (select 1 from class_fact_family_choice ch
                                                         where ch.class_id = p_class_id and ch.family_id = f.family_id),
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
           p.families
    from class_probes p
    join practice_sessions s on s.probe_id = p.id and s.student_id = p_student_id
    where p.class_id = p_class_id and p.closed_at is not null
    order by p.opened_at desc, p.id
    limit 1
  ),
  checked as (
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
    from fact_sprint_log(p_class_id, p_student_id) g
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

-- §E ---------------------------------------------------------------------------
create or replace function set_class_fact_family(p_class_id uuid, p_year integer, p_family_id text, p_included boolean)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_rev      fact_scope_revision%rowtype;
  v_baseline boolean;
  v_before   boolean;
begin
  if auth.uid() is null or p_class_id is null or p_year is null or p_family_id is null
     or p_included is null or not is_class_teacher(p_class_id) then
    raise exception 'not_class_teacher' using errcode = '42501';
  end if;
  if not class_is_open(p_class_id) then
    raise exception 'class_archived';
  end if;
  -- One change at a time per class, so two concurrent "off"s cannot each pass
  -- the last-skill check below.
  perform 1 from classes where id = p_class_id for update;

  select * into v_rev from fact_scope_revision
  order by mirrored_at desc, registry_rev desc, fact_grammar_rev desc
  limit 1;
  if v_rev.registry_rev is null then
    raise exception 'fact_scope_not_mirrored';
  end if;
  if p_year not between 7 and 10 or not (v_rev.year_scope ? p_year::text) then
    raise exception 'year_not_available';
  end if;
  if not exists (select 1 from fact_scope_family f
                  where f.registry_rev = v_rev.registry_rev
                    and f.fact_grammar_rev = v_rev.fact_grammar_rev
                    and f.family_id = p_family_id) then
    raise exception 'unknown_family';
  end if;

  v_baseline := (v_rev.year_scope -> p_year::text -> 'cumulative') ? p_family_id;
  select c.included into v_before from class_fact_family_choice c
   where c.class_id = p_class_id and c.family_id = p_family_id;

  insert into class_fact_family_choice (class_id, family_id, included)
  values (p_class_id, p_family_id, p_included)
  on conflict (class_id, family_id)
  do update set included = excluded.included, updated_at = now();

  if exists (select 1 from jsonb_object_keys(v_rev.year_scope) y(year)
              where y.year ~ '^[0-9]+$'
                and not exists (select 1 from class_fact_families(p_class_id, v_rev.registry_rev,
                                                                  v_rev.fact_grammar_rev, y.year::integer))) then
    raise exception 'last_skill';
  end if;

  if v_before is distinct from p_included then
    insert into audit_log (actor_id, action, target_type, target_id, metadata)
    values (auth.uid(), 'class.update', 'class', p_class_id,
            jsonb_build_object('op', 'facts_skills', 'family_id', p_family_id,
                               'included', p_included, 'year', p_year));
  end if;

  return jsonb_build_object('family_id', p_family_id, 'included', p_included,
                            'override', p_included <> v_baseline);
end;
$$;
revoke execute on function set_class_fact_family(uuid, integer, text, boolean) from public, anon;
grant execute on function set_class_fact_family(uuid, integer, text, boolean) to authenticated;

create or replace function reset_class_fact_families(p_class_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_n integer;
begin
  if auth.uid() is null or p_class_id is null or not is_class_teacher(p_class_id) then
    raise exception 'not_class_teacher' using errcode = '42501';
  end if;
  if not class_is_open(p_class_id) then
    raise exception 'class_archived';
  end if;
  delete from class_fact_family_choice where class_id = p_class_id;
  get diagnostics v_n = row_count;
  if v_n > 0 then
    insert into audit_log (actor_id, action, target_type, target_id, metadata)
    values (auth.uid(), 'class.update', 'class', p_class_id,
            jsonb_build_object('op', 'facts_skills_reset', 'cleared', v_n));
  end if;
  return jsonb_build_object('cleared', v_n);
end;
$$;
revoke execute on function reset_class_fact_families(uuid) from public, anon;
grant execute on function reset_class_fact_families(uuid) to authenticated;

-- =============================================================================
-- Verification: scripts/verify-0119.sql (registered in the verify-runner set).
-- =============================================================================
