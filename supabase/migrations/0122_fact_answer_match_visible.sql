-- =============================================================================
-- 0122_fact_answer_match_visible.sql — teachers see which number-facts skills
-- need an exact answer or a list (docs/design/number-facts-family-split.md →
-- "As built — the teacher's note"; TODOS "Number facts: a leftover of the
-- importer slice", whose trigger was the clearance of PR #101)
-- -----------------------------------------------------------------------------
-- CLAUDE.md's GUI rule: curriculum-owned data is exempt from editing, never
-- from being visible. `answer_match` (0120, 0121) decides how a skill is
-- marked, and until now no teacher screen showed it — a teacher could not tell
-- why "3" was wrong for "3.00", or that a list of factors is marked as a set.
--
--   fact_probe_overview: each year's `skills` entry gains `answer_match`
--     ('number' | 'text' | 'set'), for the skills panel.
--   fact_probe_results: `probe.answer_matches`, an object of family id →
--     'text' | 'set' for the families of THAT check, read from its own item
--     snapshot (so a check opened under 0120 or 0121 shows it too); number
--     families are absent.
--
-- Bodies are the live definitions (pg_get_functiondef on a local stack at
-- 0121) with only the lines marked 0122 changed. Read-only functions; no table,
-- no personal data.
-- =============================================================================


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

-- fact_probe_results
CREATE OR REPLACE FUNCTION public.fact_probe_results(p_probe_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_probe class_probes%rowtype;
  v_stat  jsonb;
  v_code  text;
begin
  select * into v_probe from class_probes where id = p_probe_id;
  if auth.uid() is null or v_probe.id is null or not is_class_teacher(v_probe.class_id) then
    raise exception 'not_class_teacher' using errcode = '42501';
  end if;

  if v_probe.closed_at is null and v_probe.closes_at <= now() then
    perform finalise_fact_probe(p_probe_id, true);
    select * into v_probe from class_probes where id = p_probe_id;
  end if;

  if v_probe.pruned_at is null then
    v_stat := fact_probe_stat(p_probe_id);
  end if;
  select join_code into v_code from classes where id = v_probe.class_id;

  return jsonb_build_object(
    'probe', jsonb_build_object(
      'id',          v_probe.id,
      'class_id',    v_probe.class_id,
      'join_code',   v_code,
      'year_level',  v_probe.year_level,
      'opened_at',   v_probe.opened_at,
      'closes_at',   v_probe.closes_at,
      'closed_at',   v_probe.closed_at,
      'auto_closed', v_probe.auto_closed,
      'state',       case when v_probe.closed_at is null then 'open' else 'closed' end,
      'item_count',  v_probe.item_count,
      'ceiling_s',   v_probe.ceiling_s,
      'families',    v_probe.families,
      -- 0122: family id -> 'text' | 'set', from this check's own items.
      'answer_matches', (select coalesce(jsonb_object_agg(m.family_id, m.match), '{}'::jsonb)
                           from (select distinct i->>'family_id' as family_id, i->>'match' as match
                                   from jsonb_array_elements(v_probe.items) i
                                  where i->>'match' in ('text', 'set')) m),
      'keep_until',  v_probe.keep_until,
      'pruned_at',   v_probe.pruned_at),
    'class',    coalesce(v_probe.snapshot, v_stat->'class'),
    'students', coalesce(v_stat->'students', '[]'::jsonb));
end;
$function$
;


-- =============================================================================
-- Verification: scripts/verify-0122.sql (registered in the verify-runner set).
-- =============================================================================
