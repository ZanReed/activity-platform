-- =============================================================================
-- 0115_released_feedback_rubric_text.sql — the student's released feedback
-- carries each criterion's LABEL and DESCRIPTION (docs/HISTORY.md → "S9 left FIVE MORE
-- ORPHAN CLASSES", the `RubricCriterion.description` line; author ruling
-- 2026-12-05, option "read from the rubric")
-- -----------------------------------------------------------------------------
-- A stored grade's criteria hold only criterionId, earned, maxPoints (copied
-- from the rubric at grade time by validate_check_grade_criteria) and
-- feedbackText. The student's read never opens the document — the served
-- copy has the rubric stripped — so the feedback card could show a score with
-- no name for what it scores. This reads the name and the description from
-- the rubric of the version that was GRADED, at read time, so every released
-- grade gets them, including grades written before this migration.
--
--   §A  get_my_released_feedback v3 — 0096's body (v2) with ONE change: the
--       `criteria` column. Each stored criterion object is returned as stored,
--       plus `label` and `description` when the graded version's rubric has a
--       line with that id. Nothing else changed: the caller check
--       (`sc.student_id = auth.uid()`), the release gate (`released_at is not
--       null`), the winner rule and the staleness answer are 0096's verbatim.
--
-- ⚠ THIS NARROWS 0034's G5 RULE, by author ruling (2026-12-05). 0034 said
-- this student-callable read must NEVER touch activity_versions.content
-- (the document holds answer keys). It now touches it for exactly one
-- purpose, so the rule becomes:
--
-- WHAT MAY LEAVE THE DOCUMENT, structurally: two `->>` TEXT reads of one rubric
-- line (`rc->>'label'`, `rc->>'description'`). No subtree of the document is
-- ever returned — no block, no rubric object, no answer — so no answer key or
-- other block can reach the result, whatever the document holds.
--
-- WHICH VERSION: `w.activity_version_id` and `w.section_id` are the GRADED
-- check's (the winner row is a section_checks row joined to its grade), the
-- same version and section validate_check_grade_criteria read the rubric from.
-- Never the activity's latest version: a republish mints new block and
-- criterion ids, and the card already says the grade belongs to an earlier
-- version (G6).
--
-- DEGRADES, never errors: a criterion whose id is not on that rubric, a block
-- that is no longer findable, or a missing/null description returns the
-- stored criterion without the missing key (jsonb_strip_nulls). An empty or
-- null `criteria` is returned exactly as stored.
--
-- Personal data: none added. The label and description are the teacher's
-- rubric text, already stored in activity_versions; they reach only the
-- student the grade belongs to, only once it is released (data-map.md lists
-- tables and columns, not function outputs; no row changes).
-- Verified by scripts/verify-0115.sql.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- §A  get_my_released_feedback v3
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_my_released_feedback(p_activity_id uuid)
 RETURNS TABLE(block_id uuid, criteria jsonb, general_feedback text, graded_at timestamp with time zone, attempt_number integer, activity_version_id uuid, has_grader boolean, stale boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with mine as (
    select sc.*, cg.block_id as g_block, cg.criteria, cg.general_feedback,
           cg.graded_at, cg.graded_by, cg.released_at
    from check_grades cg
    join section_checks sc on sc.id = cg.check_id
    where sc.student_id = auth.uid()
      and sc.activity_id = p_activity_id
      and cg.released_at is not null
  ),
  -- Latest released grade per block (G2: latest by graded_at wins). Two
  -- released grades on one block are reachable — grade attempt 2, student
  -- re-checks, grade attempt 4 — and the wire is a block-keyed map, so a
  -- winner rule is not optional.
  --
  -- ⚠ attempt_number is the SECOND key, not decoration: graded_at defaults to
  -- now(), which is the TRANSACTION timestamp, so two grades written in one
  -- transaction tie exactly. verify-0034 §D caught this by failing its
  -- identical-text row — with only `id desc` behind graded_at the winner was a
  -- random uuid comparison, and the staleness answer flipped run to run. When
  -- the clock cannot separate two grades, the one on the LATER attempt is the
  -- one the teacher meant.
  winner as (
    select distinct on (g_block) *
    from mine
    order by g_block, graded_at desc, attempt_number desc, id desc
  ),
  latest as (
    select distinct on (sc.student_id, sc.activity_version_id, sc.section_id) sc.*
    from section_checks sc
    where sc.student_id = auth.uid()
      and sc.activity_id = p_activity_id
    order by sc.student_id, sc.activity_version_id, sc.section_id,
             sc.attempt_number desc, sc.created_at desc
  )
  select w.g_block,
         -- 0115: each stored criterion, plus the GRADED version's rubric text
         -- for it — two text reads, never a document subtree (header).
         coalesce(
           (select jsonb_agg(
                     g.item || jsonb_strip_nulls(jsonb_build_object(
                       'label',       x.label,
                       'description', x.description))
                     order by g.ord)
              from jsonb_array_elements(w.criteria) with ordinality as g(item, ord)
              left join lateral (
                select rc->>'label' as label, rc->>'description' as description
                from activity_versions av
                cross join lateral jsonb_array_elements(coalesce(av.content->'sections', '[]'::jsonb)) s
                cross join lateral jsonb_array_elements(coalesce(s->'rows', '[]'::jsonb)) r
                cross join lateral jsonb_array_elements(coalesce(r->'columns', '[]'::jsonb)) c
                cross join lateral jsonb_array_elements(coalesce(c->'blocks', '[]'::jsonb)) b
                cross join lateral jsonb_array_elements(coalesce(b->'rubric'->'criteria', '[]'::jsonb)) rc
                where av.id = w.activity_version_id
                  and s->>'id' = w.section_id
                  and b->>'id' = w.g_block::text
                  and rc->>'id' = g.item->>'criterionId'
                limit 1
              ) x on true
             where jsonb_typeof(w.criteria) = 'array'),
           w.criteria
         ),
         w.general_feedback,
         w.graded_at,
         w.attempt_number,
         w.activity_version_id,
         (w.graded_by is not null),
         coalesce(
           (w.responses->'freeText'->>w.g_block::text)
             is distinct from
           (l.responses->'freeText'->>w.g_block::text)
           -- MS-18: new photos since the graded check (0096).
           or photo_ids_of(w.responses, w.g_block)
                is distinct from photo_ids_of(l.responses, w.g_block),
           false
         )
  from winner w
  left join latest l
    on l.activity_version_id = w.activity_version_id
   and l.section_id = w.section_id;
$function$;

-- 0034's stanza, re-applied exactly (a REPLACE keeps the ACL; restating it
-- makes this file correct on its own).
revoke execute on function get_my_released_feedback(uuid) from public, anon;
grant  execute on function get_my_released_feedback(uuid) to authenticated, service_role;
