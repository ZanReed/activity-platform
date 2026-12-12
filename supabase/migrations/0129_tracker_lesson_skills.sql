-- =============================================================================
-- 0129 — the unit tracker keeps to the class's lesson list (NL-13)
-- docs/design/numeracy-lesson-list.md, ruled 2026-12-13.
-- =============================================================================
-- UT-2 (0074) shows every skill of any unit the class has an activity from. For
-- a class with a lesson list (0128) that fills the tracker with skills outside
-- its course, all "Not started". Such a class now sees only the skills that have
-- an activity in the list. A class without a list doesn't change.
--
-- One function: unit_tracker_rows, which the student's page, the teacher's grid
-- and the wording page all read (0118). Restated from 0117; the `listed` step
-- and the `where` in `skills` are the only changes. Statuses aren't touched: a
-- pass on a skill that is no longer shown stays, and shows again with its row.
--
-- A list with no activities in it shows no skills. Same signature, so no type
-- changes and no new grant; `create or replace` keeps 0074's revoke.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.unit_tracker_rows(p_class_id uuid)
 RETURNS TABLE(unit text, owner_id uuid, skill_id text, ord text, label text, wording text, letters text[], has_harder boolean, passable boolean, dol_activity_id uuid)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with given as (
    select a.id, src.id as source_id, src.owner_id, src.unit
    from class_activities ca
    join activities a   on a.id = ca.activity_id and a.deleted_at is null
    join activities src on src.id = coalesce(a.copied_from_activity_id, a.id)
    where ca.class_id = p_class_id and src.unit is not null
  ), catalogue as (
    select u.id, u.owner_id, u.unit, u.primary_skill, u.title, u.source_path, u.current_version_id
    from activities u
    join (select distinct g.owner_id, g.unit from given g) k
      on k.owner_id = u.owner_id and k.unit = u.unit
    -- 0117 (H-8): a hidden catalogue original still names its skill for every
    -- class holding a copy of it.
    where u.status in ('published', 'archived') and u.deleted_at is null and u.copied_from_activity_id is null
      and u.primary_skill is not null and u.consolidates_chain is null
  ), listed as (
    -- 0129 (NL-13): the skills of the class's lesson activities. A hidden one
    -- keeps its skill, as in `given`; a consolidation is no part of the skill
    -- it names (D71), so it brings no row.
    select distinct src.owner_id, src.unit, src.primary_skill
    from class_lesson_activity la
    join activities a   on a.id = la.activity_id and a.deleted_at is null
    join activities src on src.id = coalesce(a.copied_from_activity_id, a.id)
    where la.class_id = p_class_id and src.primary_skill is not null
      and src.consolidates_chain is null
  ), skills as (
    select c.unit, c.owner_id, c.primary_skill as skill_id,
           min(coalesce(c.source_path, c.title)) as ord,
           (array_agg(c.title order by coalesce(c.source_path, c.title)))[1] as first_title
    from catalogue c
    where not exists (select 1 from class_lesson l where l.class_id = p_class_id)
       or exists (select 1 from listed x
                   where x.owner_id = c.owner_id and x.unit = c.unit
                     and x.primary_skill = c.primary_skill)
    group by c.unit, c.owner_id, c.primary_skill
  )
  select s.unit, s.owner_id, s.skill_id, s.ord,
         coalesce(l.label, s.first_title),
         w.wording,
         coalesce(t.letters, '{}'),
         coalesce(t.letters && array['P', 'E'], false),
         d.source_id is not null,
         d.class_activity
  from skills s
  join classes k on k.id = p_class_id
  left join skill_label l on l.id = s.skill_id
  left join tracker_wording w on w.teacher_id = k.teacher_id and w.skill_id = s.skill_id
  left join lateral (
    select array_agg(x.tier order by position(x.tier in 'DCPE')) as letters
    from (select distinct p.tier from practice_item p
          where p.owner_id = s.owner_id and p.role = 'skill' and p.skill_id = s.skill_id
            and p.status = 'ratified' and p.retired_at is null and p.tier is not null) x
  ) t on true
  left join lateral (
    select c.id as source_id,
           -- 0117 (H-9): the DoL link never points at a hidden activity. The
           -- `given` step itself keeps hidden ones, so a unit keeps its rows.
           (select g.id from given g join activities ga on ga.id = g.id
             where g.source_id = c.id and ga.status = 'published' limit 1) as class_activity
    from catalogue c
    join activity_versions v on v.id = c.current_version_id
    where c.unit = s.unit and c.owner_id = s.owner_id and c.primary_skill = s.skill_id
      and dol_pass_skill(c.id) = s.skill_id
      and exists (select 1 from jsonb_array_elements(coalesce(v.content->'sections', '[]'::jsonb)) sec
                  where jsonb_typeof(sec->'dol') = 'object')
    limit 1
  ) d on true;
$function$
;


-- =============================================================================
-- Verification: scripts/verify-0129.sql (registered in the verify-runner set).
-- =============================================================================
