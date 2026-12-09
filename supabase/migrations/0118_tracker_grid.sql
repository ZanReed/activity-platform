-- =============================================================================
-- 0118_tracker_grid.sql — the teacher's per-student tracker grid (UT-10;
-- docs/design/per-student-tracker-grid.md TG-1…TG-17, ruled "Yes to all"
-- 2026-12-09)
-- -----------------------------------------------------------------------------
-- The unit tracker's four statuses used to be decided inside my_unit_tracker's
-- row loop, the only place they existed. A teacher's grid that recomputed them
-- would be a second copy free to drift. So:
--
--   §A0 mixed_recent restated for COST only (same rows): the zone looked up
--      once and the tries materialized before the member join. Measured on a
--      local stack, 200 students × 600 pause tries: the old body alone took
--      2.1 s; the whole grid read now takes ~0.1-0.15 s (verify-0118 §C times
--      the grid, with a 300 ms bound).
--   §A tracker_statuses(class, student default null) — THE status rule (TG-1).
--      Every row of unit_tracker_rows × every live member (or one student),
--      with passed / stuck / taught, the student-facing `status` (UT-3:
--      passed > keep_practising > learning > not_started) and the teacher's
--      one-letter `code` (P passed, Q passed AND stuck — TG-15, S stuck,
--      L learning, N not started). Set-based: unit_tracker_rows, mixed_basis,
--      fact_class_zone and mixed_recent ONCE per call (the old loop ran
--      mixed_recent once per ROW), mixed_taught once per student, matched on
--      skill AND owner. Granted to no client role: it trusts its caller.
--   §B tracker_unit_entry(...) — the student page's per-unit tail (the
--      all_passed / up_next choice), split out so the restated loop closes a
--      unit in one place. 0117's H-3 line is kept: up next skips hidden.
--   §C my_unit_tracker restated on §A: same gate (an open class, 0116), same
--      output shape, same next-step walk (UT-8, UT-12, 0117's H-3); it no
--      longer decides a status or calls unit_tracker_rows itself.
--   §D class_tracker_grid(class) — the teacher's read (TG-6): ONE jsonb, so
--      PostgREST's 1,000-row cut cannot apply. Gated by is_class_teacher, so a
--      deleted class refuses and an archived one opens (TG-9).
--
-- NOT restated (beyond §A0): unit_tracker_rows (0117: the `given` step keeps hidden
-- activities, H-9), mixed_taught, class_unit_tracker,
-- set_tracker_wording. The D68 panel's own stuck tests (0068, 0092, 0108)
-- stay as they are (filed, TG design doc).
--
-- §C's body is the live definition (0117, pg_get_functiondef) with the status
-- decision and the unit loop replaced; every next-step line is unchanged.
--
-- Personal data: none added. Every status is derived on read from tables the
-- data map already lists (dol_pass, mixed_attempts, video_pause_tries,
-- section_checks); nothing new is stored (TG-11).
-- =============================================================================


-- §A0 --------------------------------------------------------------------------
-- mixed_recent (0091:1042), restated for cost only: the same rows, the same
-- columns. Measured on a 200-student class with 600 pause tries: the planner
-- put the union on the inner side of a nested loop over class_members, so the
-- pause-try branch ran once PER MEMBER and called fact_class_zone once per
-- row each time (120,000 calls, 2.1 s). The zone is now looked up once and
-- the tries are materialized before the member join. The D68 panel reads
-- this too, every 5 s, so it gains the same.
create or replace function mixed_recent(p_class_id uuid, p_window integer)
returns table (student_id uuid, bank_key text, tries integer, right_n integer, skipped_n integer)
language sql
stable
security definer
set search_path = public
as $$
  with zone as materialized (
    select fact_class_zone(p_class_id) as z
  ), raw as materialized (
    select ma.student_id, ma.bank_key, ma.correct, ma.skipped, ma.practice_day, ma.saved_at, ma.seq
    from mixed_attempts ma
    where ma.class_id = p_class_id and ma.kind = 'skill' and not ma.retry
    union all
    select t.student_id, t.skill_id, t.correct, false,
           (t.saved_at at time zone zz.z)::date, t.saved_at, 0
    from video_pause_tries t
    join activity_versions v on v.id = t.activity_version_id
    join class_activities ca on ca.activity_id = v.activity_id and ca.class_id = p_class_id
    cross join zone zz
    where t.skill_id is not null
  )
  select x.student_id, x.bank_key, count(*)::integer,
         count(*) filter (where x.correct)::integer,
         count(*) filter (where x.skipped)::integer
  from (
    select a.*, row_number() over (partition by a.student_id, a.bank_key
                                   order by a.practice_day desc, a.saved_at desc, a.seq desc) as rn
    from raw a
    join class_members m on m.class_id = p_class_id and m.student_id = a.student_id
                        and m.removed_at is null
  ) x
  where x.rn <= p_window
  group by x.student_id, x.bank_key;
$$;


-- §A ---------------------------------------------------------------------------
create or replace function tracker_statuses(p_class_id uuid, p_student_id uuid default null)
returns table (student_id uuid, unit text, owner_id uuid, unit_ord text, skill_id text, ord text,
               label text, wording text, letters text[], has_harder boolean, passable boolean,
               dol_activity_id uuid, passed boolean, stuck boolean, taught boolean,
               status text, code text)
language sql
stable
security definer
set search_path = public
as $$
  with params as materialized (
    select fact_class_zone(p_class_id) as zone,
           coalesce((b.settings->>'mixed_struggling_window')::integer, 5) as win,
           coalesce((b.settings->>'mixed_struggling_min_right')::integer, 3) as min_right
    from mixed_basis(p_class_id) b
  ), r as materialized (
    select t.*, min(t.ord) over (partition by t.unit, t.owner_id) as unit_ord
    from unit_tracker_rows(p_class_id) t
  ), m as materialized (
    select cm.student_id
    from class_members cm
    where cm.class_id = p_class_id and cm.removed_at is null
      and (p_student_id is null or cm.student_id = p_student_id)
  ), stuck_keys as materialized (
    -- 0066's rule over mixed_recent (practice + 0079's pause tries). One row
    -- per (student, key) by construction (mixed_recent groups by them).
    select x.student_id, x.bank_key
    from params p
    cross join lateral mixed_recent(p_class_id, p.win) x
    where x.tries - x.right_n > p.win - p.min_right
  ), taught_keys as materialized (
    -- mixed_taught groups by (skill, owner): one row per student per pair.
    select mm.student_id, t.skill_id, t.owner_id
    from m mm
    cross join params p
    cross join lateral mixed_taught(p_class_id, mm.student_id, p.zone) t
  ), cells as (
    -- Left joins on unique keys, not per-cell EXISTS over the CTEs (which
    -- cost 19.7 s at 200 students × 64 rows when measured); verify-0118 §C
    -- bounds the whole read at 300 ms.
    select mm.student_id, r.unit, r.owner_id, r.unit_ord, r.skill_id, r.ord, r.label, r.wording,
           r.letters, r.has_harder, r.passable, r.dol_activity_id,
           dp.student_id is not null as passed,
           s.student_id  is not null as stuck,
           t.student_id  is not null as taught
    from m mm
    cross join r
    left join dol_pass dp    on dp.student_id = mm.student_id and dp.skill_id = r.skill_id
    left join stuck_keys s   on s.student_id = mm.student_id and s.bank_key = r.skill_id
    left join taught_keys t  on t.student_id = mm.student_id and t.skill_id = r.skill_id
                            and t.owner_id = r.owner_id
  )
  select d.student_id, d.unit, d.owner_id, d.unit_ord, d.skill_id, d.ord, d.label, d.wording,
         d.letters, d.has_harder, d.passable, d.dol_activity_id, d.passed, d.stuck, d.taught,
         d.status,
         -- The teacher's letter is READ from the status, never decided again;
         -- Q only adds what the status hides (TG-15: passed, and stuck).
         case d.status when 'passed'          then case when d.stuck then 'Q' else 'P' end
                       when 'keep_practising' then 'S'
                       when 'learning'        then 'L'
                       else 'N' end
  from (
    select c.*,
           -- UT-3, the ONE place a tracker status is decided (TG-1; TG-2's
           -- structural test pins that no other live function says it).
           case when c.passed then 'passed'
                when c.stuck  then 'keep_practising'
                when c.taught then 'learning'
                else 'not_started' end as status
    from cells c
  ) d;
$$;
revoke execute on function tracker_statuses(uuid, uuid) from public, anon, authenticated;


-- §B ---------------------------------------------------------------------------
-- UT-8 + UT-12's unit tail, unchanged from 0117: with no step found, every
-- taught passable row passed → all_passed; otherwise the first activity given
-- to the class (published, H-3) that this student hasn't checked.
create or replace function tracker_unit_entry(p_class_id uuid, p_student_id uuid, p_unit text,
                                              p_owner_id uuid, p_rows jsonb, p_next jsonb,
                                              p_passable integer, p_unpassed integer)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_next jsonb := p_next;
begin
  if v_next is null and p_passable > 0 and p_unpassed = 0 then
    v_next := jsonb_build_object('kind', 'all_passed');
  elsif v_next is null then
    select jsonb_build_object('kind', 'up_next', 'activity_id', a.id, 'title', a.title) into v_next
    from class_activities ca
    join activities a   on a.id = ca.activity_id and a.deleted_at is null
                       and a.status = 'published'  -- 0117 (H-3): never "up next" if hidden
    join activities src on src.id = coalesce(a.copied_from_activity_id, a.id)
    where ca.class_id = p_class_id and src.unit = p_unit and src.owner_id = p_owner_id
      and not exists (select 1 from section_checks sc where sc.activity_id = a.id and sc.student_id = p_student_id)
    order by coalesce(src.source_path, src.title)
    limit 1;
  end if;
  return jsonb_build_object('unit', p_unit, 'rows', p_rows, 'next', v_next);
end;
$$;
revoke execute on function tracker_unit_entry(uuid, uuid, text, uuid, jsonb, jsonb, integer, integer)
  from public, anon, authenticated;


-- §C ---------------------------------------------------------------------------
-- my_unit_tracker
CREATE OR REPLACE FUNCTION public.my_unit_tracker(p_class_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid      uuid := auth.uid();
  v_units    jsonb := '[]'::jsonb;
  v_row      record;
  v_unit     text;
  v_owner    uuid;
  v_rows     jsonb;
  v_next     jsonb;
  v_passable integer;
  v_unpassed integer;
  v_a        activities%rowtype;
  v_content  jsonb;
  v_dol      jsonb;
  v_tries    integer;
  v_allow    integer;
  v_first    timestamptz;
  v_dzone    text;
begin
  if v_uid is null or p_class_id is null or not exists (
       select 1 from class_members m join classes c on c.id = m.class_id
        where m.class_id = p_class_id and m.student_id = v_uid
          and m.removed_at is null and c.deleted_at is null
          and c.archived_at is null) then
    raise exception 'Not available' using errcode = '42501';
  end if;

  -- 0118 (TG-1): rows AND statuses from the one helper, units in teaching
  -- order, rows in teaching order within each unit.
  for v_row in
    select t.* from tracker_statuses(p_class_id, v_uid) t
    order by t.unit_ord, t.unit, t.owner_id, t.ord, t.skill_id
  loop
    if v_unit is not null and (v_row.unit, v_row.owner_id) is distinct from (v_unit, v_owner) then
      v_units := v_units || tracker_unit_entry(p_class_id, v_uid, v_unit, v_owner,
                                               v_rows, v_next, v_passable, v_unpassed);
      v_unit := null;
    end if;
    if v_unit is null then
      v_unit := v_row.unit; v_owner := v_row.owner_id;
      v_rows := '[]'::jsonb; v_next := null; v_passable := 0; v_unpassed := 0;
    end if;

    v_rows := v_rows || jsonb_build_object(
      'skill_id', v_row.skill_id, 'label', v_row.label, 'wording', v_row.wording,
      'letters', to_jsonb(v_row.letters), 'status', v_row.status,
      'harder', v_row.passed and v_row.has_harder);

    if v_row.passable and (v_row.passed or v_row.taught) then
      v_passable := v_passable + 1;
      if not v_row.passed then v_unpassed := v_unpassed + 1; end if;
    end if;

    if v_next is null and v_row.passable and v_row.taught and not v_row.passed
       and v_row.dol_activity_id is not null then
      select * into v_a from activities where id = v_row.dol_activity_id;
      select content into v_content from activity_versions where id = v_a.current_version_id;
      select s into v_dol from jsonb_array_elements(coalesce(v_content->'sections', '[]'::jsonb)) s
       where jsonb_typeof(s->'dol') = 'object' limit 1;
      if v_dol is not null then
        select count(*), min(created_at) into v_tries, v_first from section_checks
         where student_id = v_uid and activity_version_id = v_a.current_version_id
           and section_id = v_dol->>'id';
        v_allow := case when coalesce((v_dol->'dol'->>'retake')::boolean, false) then 2 else 1 end;
        if v_tries = 0 then
          v_next := jsonb_build_object('kind', 'check', 'skill_id', v_row.skill_id,
                                       'activity_id', v_a.id, 'title', v_a.title);
        elsif v_tries < v_allow then
          v_dzone := dol_zone(v_a.id);
          if exists (select 1 from practice_item p
                      where p.owner_id = v_row.owner_id and p.role = 'skill'
                        and p.skill_id = v_row.skill_id and p.status = 'ratified'
                        and p.retired_at is null and mixed_tier_ok(p.tier, v_uid, p.skill_id))
             and not exists (select 1 from dol_practice_sessions ds
                              where ds.student_id = v_uid and ds.version_id = v_a.current_version_id
                                and ds.finished_at is not null) then
            v_next := jsonb_build_object('kind', 'practice', 'skill_id', v_row.skill_id,
                                         'activity_id', v_a.id, 'version_id', v_a.current_version_id);
          elsif (v_first at time zone v_dzone)::date < (now() at time zone v_dzone)::date then
            v_next := jsonb_build_object('kind', 'retake', 'skill_id', v_row.skill_id,
                                         'activity_id', v_a.id);
          else
            v_next := jsonb_build_object('kind', 'wait', 'skill_id', v_row.skill_id);
          end if;
        end if;
      end if;
    end if;
  end loop;

  if v_unit is not null then
    v_units := v_units || tracker_unit_entry(p_class_id, v_uid, v_unit, v_owner,
                                             v_rows, v_next, v_passable, v_unpassed);
  end if;
  return jsonb_build_object('units', v_units);
end;
$function$
;


-- §D ---------------------------------------------------------------------------
-- TG-6: { students: [{student_id, name}] in class_progress's order,
--         units: [{unit, owner_id, rows: [{skill_id, label, wording, letters}],
--                  codes: [one string per student, in `students` order, one
--                          letter per row, in `rows` order]}] }.
-- With no students, the units still come (from unit_tracker_rows) with
-- codes = [], so the page can say "no students yet" under real headings.
create or replace function class_tracker_grid(p_class_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_out jsonb;
begin
  if auth.uid() is null or p_class_id is null or not is_class_teacher(p_class_id) then
    raise exception 'not_class_teacher' using errcode = '42501';
  end if;

  with roster as materialized (
    select x.student_id, x.name,
           row_number() over (order by lower(x.name), x.student_id) as pos
    from (select m.student_id,
                 coalesce(nullif(btrim(u.display_name), ''), u.email, 'Unknown') as name
            from class_members m
            join users u on u.id = m.student_id
           where m.class_id = p_class_id and m.removed_at is null) x
  ), cells as materialized (
    select * from tracker_statuses(p_class_id)
  ), unit_rows as materialized (
    select distinct c.unit, c.owner_id, c.unit_ord, c.skill_id, c.ord, c.label, c.wording, c.letters
    from cells c
    union all
    select t.unit, t.owner_id, min(t.ord) over (partition by t.unit, t.owner_id),
           t.skill_id, t.ord, t.label, t.wording, t.letters
    from unit_tracker_rows(p_class_id) t
    where not exists (select 1 from roster)
  ), units as materialized (
    select ur.unit, ur.owner_id, min(ur.unit_ord) as unit_ord,
           jsonb_agg(jsonb_build_object('skill_id', ur.skill_id, 'label', ur.label,
                                        'wording', ur.wording, 'letters', to_jsonb(ur.letters))
                     order by ur.ord, ur.skill_id) as rows
    from unit_rows ur
    group by ur.unit, ur.owner_id
  ), student_codes as materialized (
    -- One string per (unit, student), letters in the rows' order. Grouped
    -- once here, not per unit in a correlated subquery (measured: that cost
    -- a second at 200 students).
    select c.unit, c.owner_id, r.pos, string_agg(c.code, '' order by c.ord, c.skill_id) as codes
    from cells c
    join roster r on r.student_id = c.student_id
    group by c.unit, c.owner_id, r.pos
  ), unit_codes as materialized (
    select sc.unit, sc.owner_id, jsonb_agg(sc.codes order by sc.pos) as codes
    from student_codes sc
    group by sc.unit, sc.owner_id
  )
  select jsonb_build_object(
    'students', coalesce((select jsonb_agg(jsonb_build_object('student_id', r.student_id, 'name', r.name)
                                           order by r.pos)
                            from roster r), '[]'::jsonb),
    'units', coalesce((
      select jsonb_agg(jsonb_build_object('unit', u.unit, 'owner_id', u.owner_id, 'rows', u.rows,
                                          'codes', coalesce(uc.codes, '[]'::jsonb))
                       order by u.unit_ord, u.unit, u.owner_id)
      from units u
      left join unit_codes uc on uc.unit = u.unit and uc.owner_id = u.owner_id), '[]'::jsonb))
  into v_out;
  return v_out;
end;
$$;
revoke execute on function class_tracker_grid(uuid) from public, anon;
grant  execute on function class_tracker_grid(uuid) to authenticated;


-- =============================================================================
-- Verification: scripts/verify-0118.sql (registered in the verify-runner set).
-- =============================================================================
