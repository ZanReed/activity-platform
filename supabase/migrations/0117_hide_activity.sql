-- =============================================================================
-- 0117_hide_activity.sql — a teacher hides a published activity from students
-- without deleting it (E-2; docs/design/hide-activity-archive-class.md H-1…H-9,
-- ruled 2026-12-09)
-- -----------------------------------------------------------------------------
-- Hidden = the `archived` value activity_status has had, unused, since 0001.
-- Every student read already tests `status = 'published'` (the reader map in
-- the design doc), so a hidden activity is "not available" to students with no
-- change there: the open link, Home, Today, due dates, Ask my teacher, photo
-- answers, a new DoL practice, the glossary, the Bank listing and copy, and
-- check-activity (get_activity_version_for_check). What changes:
--
--   §A audit actions activity.hide / activity.unhide
--   §B activities_provenance_guard: a client can no longer write `status`
--      (an INSERT must be a draft; an UPDATE may not change it). Until now a
--      teacher could set their own row's status over PostgREST, unaudited.
--      DEFINER RPCs (owner) and the importer (service_role) pass.
--   §C set_activity_hidden(id, hidden) — through can_edit_activity, audited.
--      Hiding needs a published activity; un-hiding ("Publish again") needs a
--      hidden one with a current version, and flips status back on the SAME
--      version: no new version, so students' checks line up as before (H-4).
--   §D publish_activity(id, keep_hidden default false): publishing a hidden
--      activity's draft keeps it hidden only when the teacher chose so (H-5).
--      Old one-argument callers get today's behaviour (it un-hides).
--   §E the teacher's reads keep a hidden activity, so a tidy-up never hides
--      the year's grades (H-6): class_progress (also gains `hidden` per
--      activity, for the column tag), class_gradebook, class_misconceptions,
--      activity_progress, activity_first_tries, class_student_work.
--   §F the unit tracker: a hidden catalogue original still names its skill
--      for every class with a copy (H-8); the DoL link and "up next" skip
--      hidden activities (H-3), while the `given` step keeps them, so a unit
--      whose only activity is hidden keeps its rows (H-9).
--
-- NOT restated, deliberately: class_plan (already shows a hidden activity as
-- unavailable and refuses to plan it), list_grading_queue and the Analytics
-- read (owner reads; they never tested status), mixed_taught (a hidden
-- activity's checks still count as taught), dol_pass (kept).
--
-- Bodies in §B and §D–§F are the live definitions (pg_get_functiondef on a
-- local stack at 0116) with only the marked lines changed.
--
-- Personal data: none added (status is about an activity). No retention
-- change: hiding starts no clock; only deleting does (H-7).
-- =============================================================================

-- §A ---------------------------------------------------------------------------
alter type audit_action add value if not exists 'activity.hide';
alter type audit_action add value if not exists 'activity.unhide';

-- §B the guard: status is not client-writable (H-2)

-- activities_provenance_guard
CREATE OR REPLACE FUNCTION public.activities_provenance_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then
      if new.copied_from_activity_id is not null or new.copied_from_version_id is not null then
        raise exception 'copied_from_activity_id / copied_from_version_id are not client-writable';
      end if;
      if new.primary_skill is not null then
        raise exception 'primary_skill is not client-writable';
      end if;
      if new.consolidates_chain is not null then
        raise exception 'consolidates_chain is not client-writable';
      end if;
      if new.visibility is distinct from 'private'::activity_visibility then
        raise exception 'visibility is not client-writable (list through set_activity_listing)';
      end if;
      -- 0117 (H-2): a new activity starts as a draft; publishing and hiding
      -- are the audited RPCs' job.
      if new.status is distinct from 'draft'::activity_status then
        raise exception 'status is not client-writable (publish_activity / set_activity_hidden)';
      end if;
    else
      if new.copied_from_activity_id is distinct from old.copied_from_activity_id
         or new.copied_from_version_id is distinct from old.copied_from_version_id then
        raise exception 'copied_from_activity_id / copied_from_version_id are not client-writable';
      end if;
      if new.primary_skill is distinct from old.primary_skill then
        raise exception 'primary_skill is not client-writable';
      end if;
      if new.consolidates_chain is distinct from old.consolidates_chain then
        raise exception 'consolidates_chain is not client-writable';
      end if;
      if new.visibility is distinct from old.visibility then
        raise exception 'visibility is not client-writable (list through set_activity_listing)';
      end if;
      if new.status is distinct from old.status then
        raise exception 'status is not client-writable (publish_activity / set_activity_hidden)';
      end if;
    end if;
  end if;
  return new;
end;
$function$
;


-- §C ---------------------------------------------------------------------------
-- Errors, by name: not_your_activity, not_published (hide), not_hidden (unhide).
create or replace function set_activity_hidden(p_activity_id uuid, p_hidden boolean)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_status activity_status;
  v_version uuid;
begin
  if auth.uid() is null or p_activity_id is null or p_hidden is null
     or not can_edit_activity(p_activity_id) then
    raise exception 'not_your_activity' using errcode = '42501';
  end if;
  select status, current_version_id into v_status, v_version
    from activities where id = p_activity_id for update;

  if p_hidden then
    if v_status = 'archived' then
      return jsonb_build_object('status', v_status);  -- already hidden: no-op
    end if;
    if v_status <> 'published' or v_version is null then
      raise exception 'not_published';
    end if;
  else
    if v_status = 'published' then
      return jsonb_build_object('status', v_status);  -- already shown: no-op
    end if;
    if v_status <> 'archived' or v_version is null then
      raise exception 'not_hidden';
    end if;
  end if;

  update activities
     -- updated_at is left alone on purpose (review): status is not draft
     -- content, and moving it would make an open editor tab's next autosave
     -- report "changed in another tab" (G-8).
     set status = case when p_hidden then 'archived'::activity_status else 'published'::activity_status end
   where id = p_activity_id;

  insert into audit_log (actor_id, action, target_type, target_id, metadata)
  values (auth.uid(),
          (case when p_hidden then 'activity.hide' else 'activity.unhide' end)::audit_action,
          'activity', p_activity_id, jsonb_build_object('version_id', v_version));

  return jsonb_build_object('status', case when p_hidden then 'archived' else 'published' end);
end;
$$;

revoke execute on function set_activity_hidden(uuid, boolean) from public, anon;
grant execute on function set_activity_hidden(uuid, boolean) to authenticated, service_role;


-- §D publish_activity gains p_keep_hidden (H-5); drop + create, grants restated

drop function publish_activity(uuid);


-- publish_activity
CREATE OR REPLACE FUNCTION public.publish_activity(p_activity_id uuid, p_keep_hidden boolean DEFAULT false)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_draft_content jsonb;
  v_next_num      integer;
  v_version_id    uuid;
begin
  -- Authorization. SECURITY DEFINER bypasses RLS, so we explicitly check
  -- via the helper. Phase 3+: when collaborator roles arrive, this function
  -- gains nothing; can_edit_activity grows to recognize editor-role
  -- collaborators and that change flows through here automatically.
  if not can_edit_activity(p_activity_id) then
    raise exception 'Not authorized to publish this activity';
  end if;

  -- Load the draft content. Activity existence + non-deleted-ness was
  -- already verified by can_edit_activity above.
  select draft_content
    into v_draft_content
  from activities
  where id = p_activity_id;

  if v_draft_content is null then
    raise exception 'No draft content to publish';
  end if;

  -- Compute the next version number for this activity.
  select coalesce(max(version_num), 0) + 1
    into v_next_num
  from activity_versions
  where activity_id = p_activity_id;

  -- Insert the new version (immutable snapshot of the draft).
  insert into activity_versions (activity_id, version_num, content, created_by)
  values (p_activity_id, v_next_num, v_draft_content, auth.uid())
  returning id into v_version_id;

  -- Point the activity at the new version, mark as published, clear draft,
  -- and STAMP the publish-truth taxonomy columns from the snapshot we just
  -- froze (R1). Both reads are against v_draft_content — the exact jsonb
  -- written to activity_versions above — so the columns and the version can
  -- never disagree, and the stamp is inside the same transaction.
  --
  -- course is `not null` on the row, so a document missing meta.course keeps
  -- the previous column value rather than violating the constraint. unit is
  -- nullable and assigned directly: a published document with no unit means
  -- the activity HAS no unit, and the column must say so (mirroring, not
  -- accumulating).
  update activities
  set current_version_id = v_version_id,
      -- 0117 (H-5): publishing a hidden activity's draft keeps it hidden only
      -- when the teacher chose "Publish, keep hidden" in the confirm.
      status             = case when p_keep_hidden and status = 'archived'
                                then status else 'published' end,
      draft_content      = null,
      course             = coalesce(v_draft_content -> 'meta' ->> 'course', course),
      unit               = v_draft_content -> 'meta' ->> 'unit',
      updated_at         = now()
  where id = p_activity_id;

  insert into audit_log (actor_id, action, target_type, target_id, metadata)
  values (
    auth.uid(),
    'activity.publish',
    'activity',
    p_activity_id,
    jsonb_build_object('version_id', v_version_id, 'version_num', v_next_num)
  );

  return v_version_id;
end;
$function$
;


revoke execute on function publish_activity(uuid, boolean) from public, anon;
grant execute on function publish_activity(uuid, boolean) to authenticated, service_role;


-- §E the teacher's reads keep a hidden activity (H-6)

-- class_progress
CREATE OR REPLACE FUNCTION public.class_progress(p_class_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_class classes%rowtype;
  v_out   jsonb;
begin
  if auth.uid() is null or p_class_id is null or not is_class_teacher(p_class_id) then
    raise exception 'not_class_teacher' using errcode = '42501';
  end if;
  select * into v_class from classes where id = p_class_id;

  with roster as (
    select m.student_id,
           coalesce(nullif(btrim(u.display_name), ''), u.email, 'Unknown') as name
    from class_members m
    join users u on u.id = m.student_id
    where m.class_id = p_class_id
      and m.removed_at is null
  ),
  acts as (
    -- 0108 (D2): the photo rule once per activity, not once per block row.
    select ca.activity_id, a.title, a.current_version_id, ca.added_at,
           photos_allowed_for(ca.activity_id) as photos_on,
           a.status = 'archived' as hidden
    from class_activities ca
    join activities a on a.id = ca.activity_id
    where ca.class_id = p_class_id
      and a.status in ('published', 'archived')  -- 0117 (H-6): a hidden activity stays in the teacher's reads
      and a.current_version_id is not null
      and a.deleted_at is null
  ),
  checks as (
    -- 0064: only the columns read below; `responses` no longer rides the sort.
    select sc.id as check_id, sc.student_id, sc.activity_id, sc.activity_version_id, sc.section_id,
           sc.attempt_number, sc.created_at, sc.section_total, sc.verdicts
    from section_checks sc
    join roster r on r.student_id = sc.student_id
    join acts   on acts.activity_id = sc.activity_id
  ),
  per_version as (
    select c.student_id, c.activity_id, c.activity_version_id,
           count(distinct c.section_id)::integer as checked,
           (array_agg(c.section_total order by c.created_at desc)
              filter (where c.section_total is not null))[1] as total,
           max(c.created_at) as last_at
    from checks c
    group by c.student_id, c.activity_id, c.activity_version_id
  ),
  latest as (
    -- One row per student × version × section: the latest attempt (the
    -- list_grading_queue order: attempt, then time).
    select distinct on (c.student_id, c.activity_version_id, c.section_id) c.*
    from checks c
    order by c.student_id, c.activity_version_id, c.section_id,
             c.attempt_number desc, c.created_at desc
  ),
  scores as (
    -- correct ÷ marked over each section's latest attempt; 'recorded' items
    -- (essays, short answers) are not marked (CP-2).
    select l.student_id, l.activity_version_id,
           count(*) filter (where v.value->>'verdict' = 'correct')::integer as correct,
           count(*) filter (where v.value->>'verdict' in ('correct', 'incorrect'))::integer as marked
    from latest l
    cross join lateral jsonb_each(
      case when jsonb_typeof(l.verdicts) = 'object' then l.verdicts else '{}'::jsonb end) v
    group by l.student_id, l.activity_version_id
  ),
  version_blocks as (
    -- 0108 (D2): each version's hand-graded blocks, walked ONCE per version
    -- (class_gradebook's shape, 0102), not once per latest check. The walk,
    -- the type test and the DoL-optional rule are the old hand CTE's own.
    select v.version_id, s->>'id' as section_id, (b->>'id')::uuid as block_id,
           b->>'type' as block_type, v.photos_on,
           (jsonb_typeof(s->'dol') = 'object') as in_dol
    from (select distinct l.activity_version_id as version_id, acts.photos_on
            from latest l join acts on acts.activity_id = l.activity_id) v
    join activity_versions av on av.id = v.version_id
    cross join lateral jsonb_array_elements(coalesce(av.content->'sections', '[]'::jsonb)) s
    cross join lateral jsonb_array_elements(coalesce(s->'rows', '[]'::jsonb)) r
    cross join lateral jsonb_array_elements(coalesce(r->'columns', '[]'::jsonb)) col
    cross join lateral jsonb_array_elements(coalesce(col->'blocks', '[]'::jsonb)) b
    where is_manually_graded_type(b->>'type')
      and not (jsonb_typeof(s->'dol') = 'object' and dol_optional_block(s, b->>'id'))
  ),
  hand as (
    -- CP-7: hand-graded blocks on each latest check with no grade yet. The
    -- same "owed" rule (hand_grade_owed) and "graded" test as
    -- list_grading_queue, so the number matches the ungraded rows Responses
    -- shows for this student.
    select l.student_id, l.activity_id, count(*)::integer as n
    from latest l
    join version_blocks vb
      on vb.version_id = l.activity_version_id and vb.section_id = l.section_id
    where hand_grade_owed(vb.block_type, l.check_id, vb.block_id, vb.photos_on, vb.in_dol)
      and not exists (
        select 1
        from check_grades cg
        join section_checks g on g.id = cg.check_id
        where g.student_id = l.student_id
          and g.activity_version_id = l.activity_version_id
          and g.section_id = l.section_id
          and cg.block_id = vb.block_id
      )
    group by l.student_id, l.activity_id
  ),
  per_activity as (
    -- 0064: the old cell CTE ran three correlated subqueries per roster ×
    -- activity cell, each scanning all of per_version (quadratic in students ×
    -- activities). Grouped once instead; the values are the same.
    select pv.student_id, pv.activity_id,
           bool_or(pv.activity_version_id <> acts.current_version_id) as earlier_checked,
           bool_or(pv.activity_version_id <> acts.current_version_id
                   and pv.total is not null
                   and pv.checked >= pv.total) as earlier_done,
           max(pv.last_at) as last_checked_at
    from per_version pv
    join acts on acts.activity_id = pv.activity_id
    group by pv.student_id, pv.activity_id
  ),
  shown as (
    -- The version a cell displays: the current one if checked, else the most
    -- recently checked (the old lateral's order).
    select distinct on (pv.student_id, pv.activity_id) pv.*
    from per_version pv
    join acts on acts.activity_id = pv.activity_id
    order by pv.student_id, pv.activity_id,
             (pv.activity_version_id = acts.current_version_id) desc, pv.last_at desc
  ),
  cells as (
    select r.student_id, acts.activity_id, acts.current_version_id,
           cur.total                    as sections_total,
           coalesce(cur.checked, 0)     as sections_checked,
           pa.earlier_checked,
           pa.earlier_done,
           shown.activity_version_id    as shown_version_id,
           shown.total                  as shown_total,
           shown.checked                as shown_checked,
           coalesce(sco.correct, 0)     as correct,
           coalesce(sco.marked, 0)      as marked,
           coalesce(h.n, 0)             as to_grade,
           pa.last_checked_at
    from roster r
    join shown        on shown.student_id = r.student_id
    join acts         on acts.activity_id = shown.activity_id
    join per_activity pa
      on pa.student_id = r.student_id
     and pa.activity_id = acts.activity_id
    left join per_version cur
      on cur.student_id = r.student_id
     and cur.activity_id = acts.activity_id
     and cur.activity_version_id = acts.current_version_id
    left join scores sco
      on sco.student_id = r.student_id
     and sco.activity_version_id = shown.activity_version_id
    left join hand h
      on h.student_id = r.student_id
     and h.activity_id = acts.activity_id
  )
  select jsonb_build_object(
    'class', jsonb_build_object('id', v_class.id, 'name', v_class.name,
                                'join_code', v_class.join_code),
    'students', (select coalesce(jsonb_agg(jsonb_build_object(
                          'student_id', r.student_id, 'name', r.name)
                        order by lower(r.name), r.student_id), '[]'::jsonb)
                   from roster r),
    'activities', (select coalesce(jsonb_agg(jsonb_build_object(
                            'activity_id', a.activity_id, 'title', a.title,
                            'current_version_id', a.current_version_id,
                            'added_at', a.added_at, 'hidden', a.hidden)
                          order by a.added_at desc, a.activity_id desc), '[]'::jsonb)
                     from acts a),
    'cells', (select coalesce(jsonb_agg(to_jsonb(c)), '[]'::jsonb) from cells c),
    'last_check_at', (select max(c.last_checked_at) from cells c))
  into v_out;

  return v_out;
end;
$function$
;


-- class_gradebook
CREATE OR REPLACE FUNCTION public.class_gradebook(p_class_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_class classes%rowtype;
  v_out   jsonb;
begin
  if auth.uid() is null or p_class_id is null or not is_class_teacher(p_class_id) then
    raise exception 'not_class_teacher' using errcode = '42501';
  end if;
  select * into v_class from classes where id = p_class_id;

  with roster as (
    select m.student_id, u.email
    from class_members m
    join users u on u.id = m.student_id
    where m.class_id = p_class_id
      and m.removed_at is null
  ),
  acts as (
    -- class_progress's filter, verbatim (GB-13).
    select ca.activity_id, a.current_version_id,
           photos_allowed_for(ca.activity_id) as photos_on
    from class_activities ca
    join activities a on a.id = ca.activity_id
    where ca.class_id = p_class_id
      and a.status in ('published', 'archived')  -- 0117 (H-6): a hidden activity stays in the teacher's reads
      and a.current_version_id is not null
      and a.deleted_at is null
  ),
  checks as (
    select sc.id as check_id, sc.student_id, sc.activity_id, sc.activity_version_id,
           sc.section_id, sc.attempt_number, sc.created_at, sc.responses
    from section_checks sc
    join roster r on r.student_id = sc.student_id
    join acts     on acts.activity_id = sc.activity_id
  ),
  shown as (
    -- The version the grid displays (class_progress `shown`).
    select distinct on (c.student_id, c.activity_id)
           c.student_id, c.activity_id, c.activity_version_id
    from (select student_id, activity_id, activity_version_id, max(created_at) as last_at
          from checks group by student_id, activity_id, activity_version_id) c
    join acts on acts.activity_id = c.activity_id
    order by c.student_id, c.activity_id,
             (c.activity_version_id = acts.current_version_id) desc, c.last_at desc
  ),
  version_blocks as (
    -- Every hand-graded block of every version in play, with its rubric max.
    select v.version_id, v.activity_id, s->>'id' as section_id, (b->>'id')::uuid as block_id,
           coalesce((select sum((c->>'maxPoints')::numeric)
                       from jsonb_array_elements(case when jsonb_typeof(b->'rubric'->'criteria') = 'array'
                                                      then b->'rubric'->'criteria' else '[]'::jsonb end) c),
                    0) as max_points
    from (select distinct activity_version_id as version_id, activity_id from shown
          union
          select current_version_id, activity_id from acts) v
    join acts on acts.activity_id = v.activity_id
    join activity_versions av on av.id = v.version_id
    cross join lateral jsonb_array_elements(coalesce(av.content->'sections', '[]'::jsonb)) s
    cross join lateral jsonb_array_elements(coalesce(s->'rows', '[]'::jsonb)) r
    cross join lateral jsonb_array_elements(coalesce(r->'columns', '[]'::jsonb)) col
    cross join lateral jsonb_array_elements(coalesce(col->'blocks', '[]'::jsonb)) b
    where is_manually_graded_type(b->>'type')
      and not (jsonb_typeof(s->'dol') = 'object' and dol_optional_block(s, b->>'id'))
      and (b->>'type' is distinct from 'photo_response'
           or acts.photos_on
           or jsonb_typeof(s->'dol') = 'object')
  ),
  released as (
    -- The latest RELEASED grade per student × activity × block, ACROSS
    -- versions: exactly get_my_released_feedback's winner (0096), so a mark
    -- the student has seen never leaves the file when a republish moves the
    -- shown version on (Fable review of the build). A block id kept across
    -- versions carries its grade; one that is new in the shown version is
    -- pending until graded there.
    select distinct on (c.student_id, c.activity_id, cg.block_id)
           c.student_id, c.activity_id, c.activity_version_id, c.section_id, cg.block_id,
           c.responses as graded_responses,
           (select coalesce(sum((x->>'earned')::numeric), 0)
              from jsonb_array_elements(case when jsonb_typeof(cg.criteria) = 'array'
                                             then cg.criteria else '[]'::jsonb end) x) as earned
    from check_grades cg
    join checks c on c.check_id = cg.check_id
    where cg.released_at is not null
    order by c.student_id, c.activity_id, cg.block_id,
             cg.graded_at desc, c.attempt_number desc, cg.id desc
  ),
  latest as (
    select distinct on (c.student_id, c.activity_version_id, c.section_id)
           c.student_id, c.activity_version_id, c.section_id, c.responses
    from checks c
    order by c.student_id, c.activity_version_id, c.section_id,
             c.attempt_number desc, c.created_at desc
  ),
  hand as (
    select sh.student_id, sh.activity_id,
           coalesce(sum(rel.earned), 0)                                     as points,
           sum(vb.max_points)                                               as possible,
           -- POINTS still to come: the rubric totals of questions with no
           -- released grade (graded-unreleased, ungraded, or not yet
           -- answered). points + pending + points lost = possible.
           coalesce(sum(vb.max_points) filter (where rel.block_id is null), 0) as pending,
           (count(*) filter (where rel.block_id is not null
                              and rel.activity_version_id <> sh.activity_version_id))::int as from_older,
           (count(*) filter (where rel.block_id is not null and coalesce(
              (rel.graded_responses->'freeText'->>rel.block_id::text)
                is distinct from (l.responses->'freeText'->>rel.block_id::text)
              or photo_ids_of(rel.graded_responses, rel.block_id)
                is distinct from photo_ids_of(l.responses, rel.block_id),
              false)))::int                                     as stale
    from shown sh
    join version_blocks vb on vb.version_id = sh.activity_version_id
    left join released rel
      on rel.student_id = sh.student_id
     and rel.activity_id = sh.activity_id
     and rel.block_id = vb.block_id
    -- Staleness against the latest check of the GRADED version and section
    -- (the student read's own test).
    left join latest l
      on l.student_id = sh.student_id
     and l.activity_version_id = rel.activity_version_id
     and l.section_id = rel.section_id
    group by sh.student_id, sh.activity_id
  ),
  dol_acts as (
    select acts.activity_id, dol_pass_skill(acts.activity_id) as skill_id
    from acts
  ),
  dol as (
    select dp.student_id, da.activity_id, dp.source
    from dol_acts da
    join dol_pass dp on dp.skill_id = da.skill_id
    join roster r on r.student_id = dp.student_id
    where da.skill_id is not null
      and exists (select 1 from section_checks sc
                   where sc.student_id = dp.student_id and sc.activity_id = da.activity_id)
  ),
  closed as (
    select s.*
    from mixed_sessions s
    join roster r on r.student_id = s.student_id
    where s.class_id = p_class_id
      and s.graded
      and (s.finished_at is not null
           -- A pruned session keeps its score (ER-7) but not its attempts; one
           -- that was opened and never answered stays out after the prune as
           -- it was before it.
           or (s.pruned_at is not null and s.score_answered > 0)
           or (now() > s.started_at + interval '1 day'
               and exists (select 1 from mixed_attempts a where a.session_id = s.id)))
  ),
  practice as (
    select c.student_id, c.review,
           sum(c.score_right)::int as right_total,
           sum(c.planned)::int     as planned_total,
           count(*)::int           as sessions,
           (array_agg(c.score_right order by c.practice_day desc, c.ordinal desc))[1] as latest_right,
           (array_agg(c.planned     order by c.practice_day desc, c.ordinal desc))[1] as latest_planned
    from closed c
    group by c.student_id, c.review
  )
  select jsonb_build_object(
    'students', (select coalesce(jsonb_agg(jsonb_build_object(
                     'student_id', r.student_id, 'email', r.email)), '[]'::jsonb)
                   from roster r),
    'hand', (select coalesce(jsonb_agg(jsonb_build_object(
                 'student_id', h.student_id, 'activity_id', h.activity_id,
                 'points', h.points, 'possible', h.possible, 'pending', h.pending,
                 'stale', h.stale, 'from_older', h.from_older)), '[]'::jsonb)
               from hand h),
    -- Points columns only where the current version's rubrics total more
    -- than nothing (a rubric-less question would give 0 / 0 columns).
    'hand_activities', (select coalesce(jsonb_agg(x.activity_id), '[]'::jsonb)
                          from (select vb.activity_id
                                  from version_blocks vb
                                  join acts on acts.activity_id = vb.activity_id
                                           and acts.current_version_id = vb.version_id
                                 group by vb.activity_id
                                having sum(vb.max_points) > 0) x),
    'dol', (select coalesce(jsonb_agg(jsonb_build_object(
                'student_id', d.student_id, 'activity_id', d.activity_id, 'source', d.source)), '[]'::jsonb)
              from dol d),
    'dol_activities', (select coalesce(jsonb_agg(da.activity_id), '[]'::jsonb)
                         from dol_acts da where da.skill_id is not null),
    'practice', (select coalesce(jsonb_agg(jsonb_build_object(
                     'student_id', p.student_id, 'review', p.review,
                     'right', p.right_total, 'planned', p.planned_total,
                     'sessions', p.sessions,
                     'latest_right', p.latest_right, 'latest_planned', p.latest_planned)), '[]'::jsonb)
                   from practice p),
    'today', (now() at time zone fact_class_zone(p_class_id))::date,
    'practice_shown', v_class.mixed_graded
                      or exists (select 1 from mixed_sessions s
                                  where s.class_id = p_class_id and s.graded))
  into v_out;

  return v_out;
end;
$function$
;


-- class_misconceptions
CREATE OR REPLACE FUNCTION public.class_misconceptions(p_class_id uuid, p_activity_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_out jsonb;
begin
  if auth.uid() is null
     or (p_class_id is null and p_activity_id is null)
     or (p_class_id is not null and not is_class_teacher(p_class_id)) then
    raise exception 'not_class_teacher' using errcode = '42501';
  end if;

  with scope_classes as (
    select c.id as class_id
    from classes c
    where c.teacher_id = auth.uid()
      and c.deleted_at is null
      and (p_class_id is null or c.id = p_class_id)
      -- 0116 (A-6b): the all-classes view leaves archived classes out; an
      -- archived class asked for by id is still the teacher's to read.
      and (p_class_id is not null or c.archived_at is null)
  ),
  acts as (
    select distinct ca.activity_id, a.title
    from class_activities ca
    join scope_classes sc on sc.class_id = ca.class_id
    join activities a on a.id = ca.activity_id
    where a.status in ('published', 'archived')  -- 0117 (H-6): a hidden activity stays in the teacher's reads
      and a.current_version_id is not null
      and a.deleted_at is null
      and (p_activity_id is null or ca.activity_id = p_activity_id)
  ),
  roster as (
    -- A student counts only for activities assigned to a class they are live
    -- in (with p_class_id NULL, a student in class X never brings in work on
    -- an activity only class Y has).
    select distinct m.student_id, ca.activity_id
    from class_members m
    join scope_classes sc     on sc.class_id = m.class_id
    join class_activities ca  on ca.class_id = m.class_id
    join acts                 on acts.activity_id = ca.activity_id
    where m.removed_at is null
  ),
  names as (
    select distinct r.student_id,
           coalesce(nullif(btrim(u.display_name), ''), u.email, 'Unknown') as name
    from roster r join users u on u.id = r.student_id
  ),
  checks as (
    -- 0064: answers (`responses`) are no longer carried through the two window
    -- sorts and the materialised items CTE; `wrong` reads them back by id.
    select sc.id, sc.student_id, sc.activity_id, sc.activity_version_id, sc.section_id,
           sc.attempt_number, sc.created_at, sc.verdicts,
           (row_number() over (partition by sc.student_id, sc.activity_version_id, sc.section_id
                               order by sc.attempt_number desc, sc.created_at desc) = 1) as is_latest,
           -- The version the student most recently checked on this activity.
           -- "Still" is judged there only: after a republish, the old
           -- version's latest attempt is history, and counting it would keep
           -- a fixed misconception "still" forever (Fable review, 2026-10-17).
           (sc.activity_version_id = first_value(sc.activity_version_id) over (
              partition by sc.student_id, sc.activity_id
              order by sc.created_at desc, sc.attempt_number desc)) as on_recent_version
    from section_checks sc
    join roster r on r.student_id = sc.student_id and r.activity_id = sc.activity_id
  ),
  items as (
    select c.student_id, c.activity_id, c.activity_version_id, c.section_id,
           c.is_latest, c.on_recent_version, c.created_at, c.id as check_id,
           i.key as item_id, i.value as verdict
    from checks c
    cross join lateral jsonb_each(
      case when jsonb_typeof(c.verdicts) = 'object' then c.verdicts else '{}'::jsonb end) i
  ),
  tags as (
    select it.student_id, it.activity_id, (it.is_latest and it.on_recent_version) as is_current_latest, m.mid
    from items it
    cross join lateral jsonb_array_elements_text(
      case when jsonb_typeof(it.verdict->'misconceptionIds') = 'array'
           then it.verdict->'misconceptionIds' else '[]'::jsonb end) m(mid)
  ),
  per_student as (
    select t.mid, t.student_id, t.activity_id, bool_or(t.is_current_latest) as still
    from tags t
    group by t.mid, t.student_id, t.activity_id
  ),
  mis as (
    select ps.mid,
           count(distinct ps.student_id)::integer as ever,
           count(distinct ps.student_id) filter (where ps.still)::integer as still,
           jsonb_agg(distinct jsonb_build_object('activity_id', ps.activity_id,
                                                 'title', acts.title)) as activities,
           jsonb_agg(jsonb_build_object('student_id', ps.student_id, 'name', n.name,
                                        'activity_id', ps.activity_id, 'still', ps.still)
                     order by lower(n.name), ps.student_id, ps.activity_id) as students
    from per_student ps
    join acts  on acts.activity_id = ps.activity_id
    join names n on n.student_id = ps.student_id
    group by ps.mid
  ),
  wrong as (
    -- The latest attempt's incorrect items, with the stored answer found in
    -- whichever response map holds that item id.
    select it.student_id, it.activity_version_id, it.section_id, it.item_id,
           it.created_at, it.verdict, f.family, rs.responses->f.family->it.item_id as answer
    from items it
    join section_checks rs on rs.id = it.check_id
    left join lateral (
      select fam as family
      from unnest(array['blanks', 'choices', 'matches', 'correspondences',
                        'orderings', 'freeText', 'graphs']) with ordinality as x(fam, ord)
      where jsonb_typeof(rs.responses->fam) = 'object' and (rs.responses->fam) ? it.item_id
      order by ord
      limit 1
    ) f on true
    where p_activity_id is not null
      and it.is_latest
      and it.verdict->>'verdict' = 'incorrect'
  ),
  keyed as (
    select w.*,
           case
             when w.answer is null then '∅'
             when w.family = 'blanks' and jsonb_typeof(w.answer) = 'string' then
               case when btrim(w.answer #>> '{}') ~ '^[+-]?([0-9]+([.][0-9]*)?|[.][0-9]+)$'
                    then 'n:' || trim_scale(btrim(w.answer #>> '{}')::numeric)::text
                    else 's:' || lower(btrim(w.answer #>> '{}')) end
             when w.family = 'freeText' and jsonb_typeof(w.answer) = 'string' then
               's:' || lower(btrim(w.answer #>> '{}'))
             when w.family = 'choices' and jsonb_typeof(w.answer) = 'array' then
               'c:' || coalesce((select string_agg(e, ',' order by e)
                                   from jsonb_array_elements_text(w.answer) e), '')
             else 'j:' || w.answer::text
           end as answer_key
    from wrong w
  ),
  grouped as (
    select k.activity_version_id, k.section_id, k.item_id, k.answer_key,
           count(distinct k.student_id)::integer as n,
           (array_agg(k.family order by k.created_at))[1] as family,
           (array_agg(k.answer order by k.created_at))[1] as answer,
           coalesce((select jsonb_agg(distinct m)
                       from keyed k2
                       cross join lateral jsonb_array_elements_text(
                         case when jsonb_typeof(k2.verdict->'misconceptionIds') = 'array'
                              then k2.verdict->'misconceptionIds' else '[]'::jsonb end) m
                      where k2.activity_version_id = k.activity_version_id
                        and k2.section_id = k.section_id
                        and k2.item_id = k.item_id
                        and k2.answer_key = k.answer_key), '[]'::jsonb) as misconception_ids
    from keyed k
    group by k.activity_version_id, k.section_id, k.item_id, k.answer_key
  ),
  ranked as (
    select g.*,
           row_number() over (partition by g.activity_version_id, g.section_id, g.item_id
                              order by g.n desc, g.answer_key) as rk
    from grouped g
  ),
  per_item as (
    select k.activity_version_id, k.section_id, k.item_id,
           count(distinct k.student_id)::integer as wrong
    from keyed k
    group by k.activity_version_id, k.section_id, k.item_id
    having count(distinct k.student_id) >= 2
  )
  select jsonb_build_object(
    'misconceptions', (select coalesce(jsonb_agg(jsonb_build_object(
                                'id', m.mid,
                                'description', reg.description,
                                'ever', m.ever,
                                'still', m.still,
                                'activities', m.activities,
                                'students', m.students)
                              order by m.ever desc, m.still desc, m.mid), '[]'::jsonb)
                         from mis m
                         left join misconception_registry reg on reg.id = m.mid),
    'wrong_answers', (select coalesce(jsonb_agg(jsonb_build_object(
                               'version_id', pi.activity_version_id,
                               'section_id', pi.section_id,
                               'item_id', pi.item_id,
                               'wrong', pi.wrong,
                               'answers', (select jsonb_agg(jsonb_build_object(
                                                    'family', r.family,
                                                    'answer', r.answer,
                                                    'count', r.n,
                                                    'misconception_ids', r.misconception_ids)
                                                  order by r.rk)
                                             from ranked r
                                            where r.activity_version_id = pi.activity_version_id
                                              and r.section_id = pi.section_id
                                              and r.item_id = pi.item_id
                                              and r.rk <= 5))
                             order by pi.wrong desc, pi.section_id, pi.item_id), '[]'::jsonb)
                        from per_item pi))
  into v_out;

  return v_out;
end;
$function$
;


-- activity_progress
CREATE OR REPLACE FUNCTION public.activity_progress(p_activity_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_act activities%rowtype;
  v_out jsonb;
  v_photos_on boolean;
begin
  v_photos_on := photos_allowed_for(p_activity_id);
  if auth.uid() is null or p_activity_id is null or not can_read_activity(p_activity_id) then
    raise exception 'not_your_activity' using errcode = '42501';
  end if;
  select * into v_act from activities where id = p_activity_id;

  with my_classes as (
    select c.id as class_id, c.name
    from classes c
    join class_activities ca on ca.class_id = c.id and ca.activity_id = p_activity_id
    where c.teacher_id = auth.uid()
      and c.deleted_at is null
      and c.archived_at is null
      and v_act.status in ('published', 'archived')  -- 0117 (H-6): a hidden activity stays in the teacher's reads
      and v_act.current_version_id is not null
      and v_act.deleted_at is null
  ),
  roster as (
    select m.class_id, m.student_id,
           coalesce(nullif(btrim(u.display_name), ''), u.email, 'Unknown') as name
    from class_members m
    join my_classes mc on mc.class_id = m.class_id
    join users u on u.id = m.student_id
    where m.removed_at is null
  ),
  students as (
    select distinct student_id from roster
  ),
  checks as (
    -- 0064: only the columns read below.
    select sc.id as check_id, sc.student_id, sc.activity_id, sc.activity_version_id, sc.section_id,
           sc.attempt_number, sc.created_at, sc.section_total, sc.verdicts
    from section_checks sc
    join students s on s.student_id = sc.student_id
    where sc.activity_id = p_activity_id
  ),
  per_version as (
    select c.student_id, c.activity_version_id,
           count(distinct c.section_id)::integer as checked,
           (array_agg(c.section_total order by c.created_at desc)
              filter (where c.section_total is not null))[1] as total,
           max(c.created_at) as last_at
    from checks c
    group by c.student_id, c.activity_version_id
  ),
  latest as (
    select distinct on (c.student_id, c.activity_version_id, c.section_id)
           c.*,
           count(*) over (partition by c.student_id, c.activity_version_id, c.section_id) as attempts
    from checks c
    order by c.student_id, c.activity_version_id, c.section_id,
             c.attempt_number desc, c.created_at desc
  ),
  section_scores as (
    select l.student_id, l.activity_version_id, l.section_id, l.attempts,
           l.created_at,
           count(v.key) filter (where v.value->>'verdict' = 'correct')::integer as correct,
           count(v.key) filter (where v.value->>'verdict' in ('correct', 'incorrect'))::integer as marked
    from latest l
    left join lateral jsonb_each(
      case when jsonb_typeof(l.verdicts) = 'object' then l.verdicts else '{}'::jsonb end) v on true
    group by l.student_id, l.activity_version_id, l.section_id, l.attempts, l.created_at
  ),
  version_blocks as (
    -- 0108 (D2): each version's hand-graded blocks, walked ONCE per version,
    -- not once per latest check (class_progress's same change).
    select v.version_id, s->>'id' as section_id, (b->>'id')::uuid as block_id,
           b->>'type' as block_type,
           (jsonb_typeof(s->'dol') = 'object') as in_dol
    from (select distinct l.activity_version_id as version_id from latest l) v
    join activity_versions av on av.id = v.version_id
    cross join lateral jsonb_array_elements(coalesce(av.content->'sections', '[]'::jsonb)) s
    cross join lateral jsonb_array_elements(coalesce(s->'rows', '[]'::jsonb)) r
    cross join lateral jsonb_array_elements(coalesce(r->'columns', '[]'::jsonb)) col
    cross join lateral jsonb_array_elements(coalesce(col->'blocks', '[]'::jsonb)) b
    where is_manually_graded_type(b->>'type')
      and not (jsonb_typeof(s->'dol') = 'object' and dol_optional_block(s, b->>'id'))
  ),
  hand as (
    select l.student_id, count(*)::integer as n
    from latest l
    join version_blocks vb
      on vb.version_id = l.activity_version_id and vb.section_id = l.section_id
    where hand_grade_owed(vb.block_type, l.check_id, vb.block_id, v_photos_on, vb.in_dol)
      and not exists (
        select 1
        from check_grades cg
        join section_checks g on g.id = cg.check_id
        where g.student_id = l.student_id
          and g.activity_version_id = l.activity_version_id
          and g.section_id = l.section_id
          and cg.block_id = vb.block_id
      )
    group by l.student_id
  ),
  per_student as (
    -- 0064: grouped once instead of three correlated subqueries per student.
    select pv.student_id,
           bool_or(pv.activity_version_id <> v_act.current_version_id) as earlier_checked,
           bool_or(pv.activity_version_id <> v_act.current_version_id
                   and pv.total is not null
                   and pv.checked >= pv.total) as earlier_done,
           max(pv.last_at) as last_checked_at
    from per_version pv
    group by pv.student_id
  ),
  shown as (
    select distinct on (pv.student_id) pv.*
    from per_version pv
    order by pv.student_id,
             (pv.activity_version_id = v_act.current_version_id) desc, pv.last_at desc
  ),
  summary as (
    select s.student_id,
           cur.total                              as sections_total,
           coalesce(cur.checked, 0)               as sections_checked,
           coalesce(ps.earlier_checked, false)    as earlier_checked,
           coalesce(ps.earlier_done, false)       as earlier_done,
           shown.activity_version_id              as shown_version_id,
           shown.total                            as shown_total,
           shown.checked                          as shown_checked,
           coalesce(h.n, 0)                       as to_grade,
           ps.last_checked_at
    from students s
    left join per_version cur
      on cur.student_id = s.student_id
     and cur.activity_version_id = v_act.current_version_id
    left join shown       on shown.student_id = s.student_id
    left join per_student ps on ps.student_id = s.student_id
    left join hand h      on h.student_id = s.student_id
  )
  select jsonb_build_object(
    'activity', jsonb_build_object('id', v_act.id, 'title', v_act.title,
                                   'current_version_id', v_act.current_version_id),
    'classes', (select coalesce(jsonb_agg(jsonb_build_object(
                         'class_id', mc.class_id, 'name', mc.name,
                         'students', (select coalesce(jsonb_agg(
                                         jsonb_build_object('student_id', r.student_id, 'name', r.name)
                                           || (to_jsonb(sm) - 'student_id')
                                         order by lower(r.name), r.student_id), '[]'::jsonb)
                                        from roster r
                                        join summary sm on sm.student_id = r.student_id
                                       where r.class_id = mc.class_id))
                       order by lower(mc.name), mc.class_id), '[]'::jsonb)
                  from my_classes mc),
    'sections', (select coalesce(jsonb_agg(jsonb_build_object(
                          'student_id', ss.student_id,
                          'version_id', ss.activity_version_id,
                          'section_id', ss.section_id,
                          'attempts', ss.attempts,
                          'correct', ss.correct,
                          'marked', ss.marked,
                          'checked_at', ss.created_at)), '[]'::jsonb)
                   from section_scores ss),
    'last_check_at', (select max(pv.last_at) from per_version pv))
  into v_out;

  return v_out;
end;
$function$
;


-- activity_first_tries
CREATE OR REPLACE FUNCTION public.activity_first_tries(p_activity_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_act activities%rowtype;
  v_out jsonb;
begin
  if auth.uid() is null or p_activity_id is null or not can_read_activity(p_activity_id) then
    raise exception 'not_your_activity' using errcode = '42501';
  end if;
  select * into v_act from activities where id = p_activity_id;

  with my_classes as (
    select c.id as class_id
    from classes c
    join class_activities ca on ca.class_id = c.id and ca.activity_id = p_activity_id
    where c.teacher_id = auth.uid()
      and c.deleted_at is null
      and c.archived_at is null
      and v_act.status in ('published', 'archived')  -- 0117 (H-6): a hidden activity stays in the teacher's reads
      and v_act.current_version_id is not null
      and v_act.deleted_at is null
  ),
  students as (
    select distinct m.student_id,
           coalesce(nullif(btrim(u.display_name), ''), u.email, 'Unknown') as name
    from class_members m
    join my_classes mc on mc.class_id = m.class_id
    join users u on u.id = m.student_id
    where m.removed_at is null
  ),
  checks as (
    select sc.*
    from section_checks sc
    join students s on s.student_id = sc.student_id
    where sc.activity_id = p_activity_id
  ),
  cur as (
    select * from checks where activity_version_id = v_act.current_version_id
  ),
  firsts as (
    select * from cur where attempt_number = 1
  ),
  latest as (
    select distinct on (c.student_id, c.section_id) c.*
    from cur c
    order by c.student_id, c.section_id, c.attempt_number desc, c.created_at desc
  ),
  now_right as (
    select l.student_id, l.section_id, i.key as item_id
    from latest l
    cross join lateral jsonb_each(
      case when jsonb_typeof(l.verdicts) = 'object' then l.verdicts else '{}'::jsonb end) i
    where i.value->>'verdict' = 'correct'
  ),
  fi as (
    select f.student_id, s.name, f.section_id, f.created_at,
           i.key as item_id, i.value as verdict, fam.family,
           f.responses->fam.family->i.key as answer,
           (nr.item_id is not null) as right_now
    from firsts f
    join students s on s.student_id = f.student_id
    cross join lateral jsonb_each(
      case when jsonb_typeof(f.verdicts) = 'object' then f.verdicts else '{}'::jsonb end) i
    left join lateral (
      select x.fam as family
      from unnest(array['blanks', 'choices', 'matches', 'correspondences',
                        'orderings', 'freeText', 'graphs']) with ordinality as x(fam, ord)
      where jsonb_typeof(f.responses->x.fam) = 'object' and (f.responses->x.fam) ? i.key
      order by x.ord
      limit 1
    ) fam on true
    left join now_right nr
      on nr.student_id = f.student_id and nr.section_id = f.section_id and nr.item_id = i.key
    where i.value->>'verdict' in ('correct', 'incorrect')
  ),
  members as (
    -- One row per (item, group, student).
    select fi.section_id, fi.item_id, fi.family, c.choice as answer_key,
           to_jsonb(c.choice) as answer, fi.student_id, fi.name, fi.right_now,
           fi.verdict, fi.created_at
    from fi
    cross join lateral jsonb_array_elements_text(
      case when fi.family = 'choices' and jsonb_typeof(fi.answer) = 'array'
           then fi.answer else '[]'::jsonb end) c(choice)
    union all
    select fi.section_id, fi.item_id, fi.family,
           case
             when fi.answer is null then '∅'
             when fi.family = 'blanks' and jsonb_typeof(fi.answer) = 'string' then
               case when btrim(fi.answer #>> '{}') ~ '^[+-]?([0-9]+([.][0-9]*)?|[.][0-9]+)$'
                    then 'n:' || trim_scale(btrim(fi.answer #>> '{}')::numeric)::text
                    else 's:' || lower(btrim(fi.answer #>> '{}')) end
             when fi.family = 'freeText' and jsonb_typeof(fi.answer) = 'string' then
               's:' || lower(btrim(fi.answer #>> '{}'))
             else 'j:' || fi.answer::text
           end,
           fi.answer, fi.student_id, fi.name, fi.right_now, fi.verdict, fi.created_at
    from fi
    where fi.family is distinct from 'choices'
      and fi.verdict->>'verdict' = 'incorrect'
  ),
  groups as (
    select m.section_id, m.item_id, m.answer_key,
           (array_agg(m.family order by m.created_at) filter (where m.family is not null))[1] as family,
           (array_agg(m.answer order by m.created_at))[1] as answer,
           count(distinct m.student_id)::integer as n,
           count(distinct m.student_id) filter (where m.right_now)::integer as right_now,
           coalesce(jsonb_agg(distinct mid.mid) filter (where mid.mid is not null), '[]'::jsonb) as misconception_ids,
           jsonb_agg(distinct jsonb_build_object('student_id', m.student_id, 'name', m.name,
                                                 'right_now', m.right_now)) as students
    from members m
    left join lateral jsonb_array_elements_text(
      case when m.family is distinct from 'choices'
            and jsonb_typeof(m.verdict->'misconceptionIds') = 'array'
           then m.verdict->'misconceptionIds' else '[]'::jsonb end) mid(mid) on true
    group by m.section_id, m.item_id, m.answer_key
  ),
  ranked as (
    select g.*,
           row_number() over (partition by g.section_id, g.item_id
                              order by g.n desc, g.answer_key) as rk
    from groups g
  ),
  per_item as (
    select fi.section_id, fi.item_id,
           (array_agg(fi.family order by fi.created_at) filter (where fi.family is not null))[1] as family,
           count(distinct fi.student_id)::integer as first,
           count(distinct fi.student_id) filter (where fi.verdict->>'verdict' = 'correct')::integer as right_first,
           count(distinct fi.student_id) filter (where fi.verdict->>'verdict' = 'incorrect')::integer as wrong_first,
           count(distinct fi.student_id) filter (where fi.verdict->>'verdict' = 'incorrect'
                                                   and fi.right_now)::integer as wrong_right_now,
           count(distinct fi.student_id) filter (where fi.family = 'choices'
                                                   and jsonb_typeof(fi.answer) = 'array'
                                                   and jsonb_array_length(fi.answer) > 0)::integer as picked
    from fi
    group by fi.section_id, fi.item_id
  )
  select jsonb_build_object(
    'activity', jsonb_build_object('id', v_act.id, 'title', v_act.title,
                                   'current_version_id', v_act.current_version_id),
    'older_only', (select count(distinct c.student_id)::integer from checks c
                    where not exists (select 1 from cur where cur.student_id = c.student_id)),
    -- Students with later attempts at a section of the current version but no
    -- attempt 1 kept (only possible once rows are removed — FT-9): counted, so
    -- the panel says so instead of under-reporting silently.
    'no_first', (select count(distinct c.student_id)::integer from cur c
                  where not exists (select 1 from firsts f
                                     where f.student_id = c.student_id and f.section_id = c.section_id)),
    'sections', (select coalesce(jsonb_agg(jsonb_build_object('section_id', x.section_id,
                                                             'students', x.n)), '[]'::jsonb)
                   from (select f.section_id, count(distinct f.student_id)::integer as n
                           from firsts f group by f.section_id) x),
    'items', (select coalesce(jsonb_agg(jsonb_build_object(
                       'section_id', pi.section_id,
                       'item_id', pi.item_id,
                       'family', pi.family,
                       'first', pi.first,
                       'right_first', pi.right_first,
                       'wrong_first', pi.wrong_first,
                       'wrong_right_now', pi.wrong_right_now,
                       'picked', pi.picked,
                       'groups', (select coalesce(jsonb_agg(jsonb_build_object(
                                           'answer', r.answer,
                                           'family', r.family,
                                           'count', r.n,
                                           'right_now', r.right_now,
                                           'misconception_ids', r.misconception_ids,
                                           'students', r.students)
                                         order by r.rk), '[]'::jsonb)
                                    from ranked r
                                   where r.section_id = pi.section_id
                                     and r.item_id = pi.item_id
                                     and (pi.family = 'choices' or r.rk <= 5)))
                     order by pi.section_id, pi.item_id), '[]'::jsonb)
                from per_item pi))
  into v_out;

  return v_out;
end;
$function$
;


-- class_student_work
CREATE OR REPLACE FUNCTION public.class_student_work(p_class_id uuid, p_student_id uuid, p_activity_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_act  activities%rowtype;
  v_name text;
  v_out  jsonb;
begin
  if auth.uid() is null or p_student_id is null or p_activity_id is null
     or not exists (
       select 1
       from classes c
       join class_members m     on m.class_id = c.id
       join class_activities ca on ca.class_id = c.id
       join activities a        on a.id = ca.activity_id
       where c.teacher_id = auth.uid()
         and c.deleted_at is null
         and (p_class_id is null or c.id = p_class_id)
         and m.student_id = p_student_id
         and m.removed_at is null
         and ca.activity_id = p_activity_id
         and a.status in ('published', 'archived')  -- 0117 (H-6): a hidden activity stays in the teacher's reads
         and a.current_version_id is not null
         and a.deleted_at is null
     ) then
    raise exception 'not_in_scope' using errcode = '42501';
  end if;

  select * into v_act from activities where id = p_activity_id;
  select coalesce(nullif(btrim(u.display_name), ''), u.email, 'Unknown')
    into v_name from users u where u.id = p_student_id;

  with first_try as (
    -- FT-8: attempt 1 of each section, shown by the panel's First try switch.
    select sc.activity_version_id, sc.section_id, sc.responses, sc.verdicts, sc.created_at
    from section_checks sc
    where sc.student_id = p_student_id
      and sc.activity_id = p_activity_id
      and sc.attempt_number = 1
  ),
  latest as (
    select distinct on (sc.activity_version_id, sc.section_id)
           sc.*,
           count(*) over (partition by sc.activity_version_id, sc.section_id) as attempts
    from section_checks sc
    where sc.student_id = p_student_id
      and sc.activity_id = p_activity_id
    order by sc.activity_version_id, sc.section_id,
             sc.attempt_number desc, sc.created_at desc
  ),
  graded as (
    select sc.activity_version_id, sc.section_id,
           jsonb_agg(distinct cg.block_id) as block_ids
    from check_grades cg
    join section_checks sc on sc.id = cg.check_id
    where sc.student_id = p_student_id
      and sc.activity_id = p_activity_id
    group by sc.activity_version_id, sc.section_id
  ),
  versions as (
    select l.activity_version_id, av.version_num,
           (l.activity_version_id = v_act.current_version_id) as is_current,
           jsonb_agg(jsonb_build_object(
             'section_id', l.section_id,
             'attempts', l.attempts,
             'attempt_number', l.attempt_number,
             'checked_at', l.created_at,
             'responses', l.responses,
             'verdicts', l.verdicts,
             'graded_block_ids', coalesce(g.block_ids, '[]'::jsonb),
             'first', case when f.section_id is null then null
                           else jsonb_build_object('responses', f.responses,
                                                   'verdicts', f.verdicts,
                                                   'checked_at', f.created_at) end)
           order by l.section_id) as sections
    from latest l
    join activity_versions av on av.id = l.activity_version_id
    left join graded g
      on g.activity_version_id = l.activity_version_id
     and g.section_id = l.section_id
    left join first_try f
      on f.activity_version_id = l.activity_version_id
     and f.section_id = l.section_id
    group by l.activity_version_id, av.version_num
  )
  select jsonb_build_object(
    'student', jsonb_build_object('id', p_student_id, 'name', v_name),
    -- 0097: the panel's "N to grade" skips an empty photo answer while this
    -- is false, the same rule as hand_grade_owed.
    'photos_on', photos_allowed_for(p_activity_id),
    'activity', jsonb_build_object('id', v_act.id, 'title', v_act.title,
                                   'current_version_id', v_act.current_version_id),
    'versions', (select coalesce(jsonb_agg(jsonb_build_object(
                          'version_id', v.activity_version_id,
                          'version_num', v.version_num,
                          'is_current', v.is_current,
                          'sections', v.sections)
                        order by v.is_current desc, v.version_num desc), '[]'::jsonb)
                   from versions v))
  into v_out;

  return v_out;
end;
$function$
;


-- §F the unit tracker (H-3, H-8, H-9)

-- unit_tracker_rows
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
  ), skills as (
    select c.unit, c.owner_id, c.primary_skill as skill_id,
           min(coalesce(c.source_path, c.title)) as ord,
           (array_agg(c.title order by coalesce(c.source_path, c.title)))[1] as first_title
    from catalogue c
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


-- my_unit_tracker
CREATE OR REPLACE FUNCTION public.my_unit_tracker(p_class_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid      uuid := auth.uid();
  v_zone     text;
  v_settings jsonb;
  v_win      integer;
  v_min      integer;
  v_units    jsonb := '[]'::jsonb;
  v_unit     record;
  v_row      record;
  v_rows     jsonb;
  v_next     jsonb;
  v_status   text;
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
  v_zone := fact_class_zone(p_class_id);
  select settings into v_settings from mixed_basis(p_class_id);
  v_win := coalesce((v_settings->>'mixed_struggling_window')::integer, 5);
  v_min := coalesce((v_settings->>'mixed_struggling_min_right')::integer, 3);

  for v_unit in
    select r.unit, r.owner_id, min(r.ord) as ord
    from unit_tracker_rows(p_class_id) r group by r.unit, r.owner_id order by 3
  loop
    v_rows := '[]'::jsonb; v_next := null; v_passable := 0; v_unpassed := 0;
    for v_row in
      select r.*,
             exists (select 1 from dol_pass dp where dp.student_id = v_uid and dp.skill_id = r.skill_id) as passed,
             exists (select 1 from mixed_recent(p_class_id, v_win) x
                     where x.student_id = v_uid and x.bank_key = r.skill_id
                       and x.tries - x.right_n > v_win - v_min) as stuck,
             exists (select 1 from mixed_taught(p_class_id, v_uid, v_zone) t
                     where t.skill_id = r.skill_id and t.owner_id = r.owner_id) as taught
      from unit_tracker_rows(p_class_id) r
      where r.unit = v_unit.unit and r.owner_id = v_unit.owner_id
      order by r.ord
    loop
      v_status := case when v_row.passed then 'passed'
                       when v_row.stuck  then 'keep_practising'
                       when v_row.taught then 'learning'
                       else 'not_started' end;
      v_rows := v_rows || jsonb_build_object(
        'skill_id', v_row.skill_id, 'label', v_row.label, 'wording', v_row.wording,
        'letters', to_jsonb(v_row.letters), 'status', v_status,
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

    if v_next is null and v_passable > 0 and v_unpassed = 0 then
      v_next := jsonb_build_object('kind', 'all_passed');
    elsif v_next is null then
      select jsonb_build_object('kind', 'up_next', 'activity_id', a.id, 'title', a.title) into v_next
      from class_activities ca
      join activities a   on a.id = ca.activity_id and a.deleted_at is null
                         and a.status = 'published'  -- 0117 (H-3): never "up next" if hidden
      join activities src on src.id = coalesce(a.copied_from_activity_id, a.id)
      where ca.class_id = p_class_id and src.unit = v_unit.unit and src.owner_id = v_unit.owner_id
        and not exists (select 1 from section_checks sc where sc.activity_id = a.id and sc.student_id = v_uid)
      order by coalesce(src.source_path, src.title)
      limit 1;
    end if;

    v_units := v_units || jsonb_build_object('unit', v_unit.unit, 'rows', v_rows, 'next', v_next);
  end loop;
  return jsonb_build_object('units', v_units);
end;
$function$
;


-- =============================================================================
-- Verification: scripts/verify-0117.sql (registered in the verify-runner set).
-- =============================================================================
