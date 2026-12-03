-- =============================================================================
-- 0114_drop_submissions.sql — retire the `submissions` table, the last 0029
-- survivor (TODOS → "Retire the `submissions` table"; ruled 2026-08-15 as its
-- own careful commit, because it rewrites the nightly purge)
-- -----------------------------------------------------------------------------
-- `submissions` held the anonymous published-page wire's answers. 0029 wiped
-- it and dropped its writer (`ingest_submission`, with 0005/0007's attempt
-- numbering inside it) but kept the table for the parked teacher-grading
-- slice to re-decide. That slice re-decided (0034: grading is checks-native,
-- `grades` dropped), so the table has no consumer: an empty table with live
-- RLS whose only reader is purge_soft_deleted's step 2.
--
-- TRIGGER MET (read-only on live, 2026-12-04): 0034 applied; the
-- purge-soft-deleted cron job (jobid 1, 03:00 UTC) succeeded on all 109 runs
-- since 2026-08-17, the latest 2026-12-03; `select count(*) from submissions`
-- = 0. Nothing re-keyed onto it.
--
--   §A  purge_soft_deleted v9 — 0112's body (v8) with step 2 removed and
--       NOTHING else changed (the step numbers stay, so the run notes and
--       the verify rows that cite them still line up). Restated BEFORE the
--       drop so no committed state has a purge that names a missing table.
--   §B  drop the view `activity_aggregate_stats` (0003, "Phase 5 marketplace
--       prep", security_invoker since 0009): it only ever aggregated
--       submissions (count, average score, assignment count per activity)
--       and nothing reads it — not the app, the viewer, the functions or a
--       script. Without the table it can only say zero.
--   §C  drop `submissions`. Everything hanging off it goes with it, listed
--       here so the drop is auditable (verify-0114 checks each is gone):
--         policies  submissions_select_teacher, submissions_select_activity_owner
--         indexes   submissions_pkey, submissions_assignment_idx,
--                   submissions_activity_idx, submissions_token_idx,
--                   submissions_link_share_attempt_idx,
--                   submissions_assignment_attempt_idx (0005's attempt
--                   machinery), submissions_activity_version_idx (the 0009
--                   FK-covering index)
--         FKs       to activities (RESTRICT), activity_versions (SET NULL),
--                   assignments (CASCADE) — outgoing only; nothing references it
--         CHECK     submissions_identity_present
--       0005/0007's functions died with ingest_submission in 0029; no trigger,
--       sequence or type of its own survives (checked on the local stack).
--
-- PERSONAL DATA: the table held student-derived rows (names or tokens,
-- answers, scores) and has held none since 0029. data-map.md and
-- retention-policy.md change in the same commit.
-- Verification: scripts/verify-0114.sql; re-run verify-0029 (its rows now
-- assert the table is gone), verify-0013-0014, verify-0109, verify-0112 and
-- verify-cron-jobs.
-- =============================================================================

-- §A --------------------------------------------------------------------------
-- purge_soft_deleted v9: 0112's body without step 2.
create or replace function purge_soft_deleted()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_checks_activity int;
  v_checks_student  int;
  v_accounts        int := 0;
  v_blocked         int := 0;
  v_uid             uuid;
  v_boundary        timestamptz := analytics_rolled_boundary();
  v_unrolled        int := 0;
  v_practice_attempts int := 0;
  v_practice_sessions int := 0;
  v_sprint_attempts   int := 0;
  v_sprint_sessions   int := 0;
  v_mixed_attempts    int := 0;
  v_mixed_sessions    int := 0;
  v_revisions         int := 0;
  v_n               int;
begin
  select count(*) into v_unrolled
    from section_checks sc
   where sc.created_at >= coalesce(v_boundary, '-infinity'::timestamptz)
     and (sc.activity_id in (select id from activities
                              where deleted_at < now() - interval '30 days')
       or sc.activity_version_id in (select av.id from activity_versions av
                                       join activities a on a.id = av.activity_id
                                      where a.deleted_at < now() - interval '30 days')
       or sc.student_id in (select id from users
                             where deleted_at < now() - interval '30 days'));

  -- 1. Section checks belonging to purge-eligible ACTIVITIES (before the
  --    versions: activity_version_id is ON DELETE RESTRICT, 0022).
  delete from section_checks
   where activity_id in (
           select id from activities
            where deleted_at < now() - interval '30 days'
         )
      or activity_version_id in (
           select av.id from activity_versions av
             join activities a on a.id = av.activity_id
            where a.deleted_at < now() - interval '30 days'
         );
  get diagnostics v_checks_activity = row_count;

  -- 2. (Retired by 0114: the submissions table is dropped; this step deleted
  --    its rows under deleted assignments.)

  -- 3. Assignments themselves
  delete from assignments where deleted_at < now() - interval '30 days';

  -- 4. Activity versions of deleted activities
  delete from activity_versions
    where activity_id in (
      select id from activities where deleted_at < now() - interval '30 days'
    );

  -- 5. Activities themselves (the rollups CASCADE from here — R1).
  delete from activities where deleted_at < now() - interval '30 days';

  -- 6. Section checks of explicitly-deleted accounts past their window.
  delete from section_checks sc
   where sc.student_id in (
     select u.id from users u
      where u.deleted_at < now() - interval '30 days'
   );
  get diagnostics v_checks_student = row_count;

  -- 6b. (0045, ER-16) Practice data of explicitly-deleted accounts.
  delete from fact_attempts fa
   where fa.student_id in (
     select u.id from users u
      where u.deleted_at < now() - interval '30 days'
   );
  get diagnostics v_practice_attempts = row_count;
  delete from practice_sessions ps
   where ps.student_id in (
     select u.id from users u
      where u.deleted_at < now() - interval '30 days'
   );
  get diagnostics v_practice_sessions = row_count;

  -- 6c. (0050) The same for the daily practice's rows.
  delete from sprint_attempts sa
   where sa.student_id in (
     select u.id from users u
      where u.deleted_at < now() - interval '30 days'
   );
  get diagnostics v_sprint_attempts = row_count;
  delete from sprint_sessions ss
   where ss.student_id in (
     select u.id from users u
      where u.deleted_at < now() - interval '30 days'
   );
  get diagnostics v_sprint_sessions = row_count;

  -- 6d. (0066) The same for mixed practice's rows. The item snapshots go with
  --     their sessions (they are answer keys, not the student's work).
  delete from mixed_attempts ma
   where ma.student_id in (
     select u.id from users u
      where u.deleted_at < now() - interval '30 days'
   );
  get diagnostics v_mixed_attempts = row_count;
  delete from mixed_session_items mi
   where mi.student_id in (
     select u.id from users u
      where u.deleted_at < now() - interval '30 days'
   );
  delete from mixed_sessions ms
   where ms.student_id in (
     select u.id from users u
      where u.deleted_at < now() - interval '30 days'
   );
  get diagnostics v_mixed_sessions = row_count;

  -- 7. Accounts (0023 precedence: eligible only once no work is retained and
  --    nothing else references the row).
  for v_uid in
    select u.id
      from users u
     where (u.deleted_at < now() - interval '30 days')
        or (
             u.role = 'student'
             and not exists (
               select 1
                 from class_members cm
                 join classes c on c.id = cm.class_id
                where cm.student_id = u.id
                  and cm.removed_at is null
                  and c.deleted_at is null
             )
             and coalesce(
                   (select max(greatest(cm.removed_at, c.deleted_at))
                      from class_members cm
                      join classes c on c.id = cm.class_id
                     where cm.student_id = u.id),
                   u.created_at
                 ) < now() - interval '400 days'
           )
     order by u.created_at
  loop
    if exists (select 1 from section_checks   x where x.student_id = v_uid)
    or exists (select 1 from activities       x where x.owner_id   = v_uid)
    or exists (select 1 from activity_versions x where x.created_by = v_uid)
    or exists (select 1 from assignments      x where x.teacher_id = v_uid)
    or exists (select 1 from classes          x where x.teacher_id = v_uid
                                                   or x.age_assertion_by = v_uid)
    or exists (select 1 from allowlist        x where x.added_by   = v_uid)
    or exists (select 1 from student_domain   x where x.added_by   = v_uid)
    then
      v_blocked := v_blocked + 1;
      continue;
    end if;

    -- (0045/0050/0066) A DORMANT student reaches here with practice data still
    -- held; delete it explicitly so it is counted.
    delete from fact_attempts where student_id = v_uid;
    get diagnostics v_n = row_count;
    v_practice_attempts := v_practice_attempts + v_n;
    delete from practice_sessions where student_id = v_uid;
    get diagnostics v_n = row_count;
    v_practice_sessions := v_practice_sessions + v_n;
    delete from sprint_attempts where student_id = v_uid;
    get diagnostics v_n = row_count;
    v_sprint_attempts := v_sprint_attempts + v_n;
    delete from sprint_sessions where student_id = v_uid;
    get diagnostics v_n = row_count;
    v_sprint_sessions := v_sprint_sessions + v_n;
    delete from mixed_attempts where student_id = v_uid;
    get diagnostics v_n = row_count;
    v_mixed_attempts := v_mixed_attempts + v_n;
    delete from mixed_session_items where student_id = v_uid;
    delete from mixed_sessions where student_id = v_uid;
    get diagnostics v_n = row_count;
    v_mixed_sessions := v_mixed_sessions + v_n;

    -- Mark this actor's audit rows BEFORE the delete (0024).
    update audit_log
       set metadata = coalesce(metadata, '{}'::jsonb)
                      || jsonb_build_object('actor_purged', true)
     where actor_id = v_uid;

    delete from auth.users where id = v_uid;
    v_accounts := v_accounts + 1;
  end loop;

  -- 8. (0112, D4) Question revisions whose item is gone (its owner's account
  --    was purged above or earlier; practice_item cascades from users), once
  --    no served row needs them. The served rows have no link to users by
  --    ruling, so a student's snapshot outlives the owner. A live item's
  --    revisions are never removed. A serve racing this step makes the delete
  --    hit the RESTRICT key; that night's sweep is skipped, never the purge.
  begin
    delete from practice_item_revision r
     where not exists (select 1 from practice_item p
                        where p.owner_id = r.owner_id and p.item_id = r.item_id)
       and not exists (select 1 from mixed_session_items mi
                        where mi.owner_id = r.owner_id and mi.item_id = r.item_id
                          and mi.fingerprint = r.fingerprint)
       and not exists (select 1 from dol_practice_items di
                        where di.owner_id = r.owner_id and di.item_id = r.item_id
                          and di.fingerprint = r.fingerprint);
    get diagnostics v_revisions = row_count;
  exception when foreign_key_violation then
    v_revisions := 0;
  end;

  insert into analytics_job_runs (
    job_name, section_check_rows, purge_unrolled_destroyed, notes
  )
  values (
    'purge',
    (select count(*) from section_checks),
    v_unrolled,
    format('checks purged %s by activity, %s by student; accounts purged %s, blocked %s; practice purged %s attempts, %s sessions; sprint purged %s attempts, %s sessions; mixed purged %s attempts, %s sessions; practice revisions purged %s',
           v_checks_activity, v_checks_student, v_accounts, v_blocked,
           v_practice_attempts, v_practice_sessions,
           v_sprint_attempts, v_sprint_sessions,
           v_mixed_attempts, v_mixed_sessions, v_revisions)
  );

  raise notice
    'purge_soft_deleted: section_checks %+% (activity/student), accounts purged %, accounts blocked %, practice attempts %, practice sessions %, sprint attempts %, sprint sessions %, mixed attempts %, mixed sessions %',
    v_checks_activity, v_checks_student, v_accounts, v_blocked,
    v_practice_attempts, v_practice_sessions, v_sprint_attempts, v_sprint_sessions,
    v_mixed_attempts, v_mixed_sessions;
end;
$$;

revoke execute on function purge_soft_deleted() from public, anon, authenticated;

-- §B --------------------------------------------------------------------------
drop view activity_aggregate_stats;

-- §C --------------------------------------------------------------------------
drop table submissions;
