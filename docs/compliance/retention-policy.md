# Retention Policy

> **DRAFT FOR DISTRICT / COUNSEL REVIEW — NOT LEGAL ADVICE.**
> Version `2026-12-13-draft-41` (draft-41: lesson ticks and check-ins, 0128 — see the lesson marks row; kept with the student's account, so no new cleanup; draft-40: a teacher can ARCHIVE a class, 0116 — an archived class no longer counts as an active membership, so it starts its students' 400-day dormancy clock like a deleted class, and un-archiving stops it; see the student-account row and the note below; no window changes; draft-39: the empty `submissions` table is dropped, 0114 — it had held no rows since 0029, so no window changes and the purge loses its `submissions` step; draft-38: a served practice question is stored once per version, 0112 — see the note below; no window changes; draft-37: the teacher error log, 0107 — see the teacher error log row; the cleanup is scheduled from the start; draft-36: the last `ip_hash` values in `audit_log` are cleared, 0103, and nothing writes one, so the "scrubbed at 30 days" sentence under the account purge is replaced by what is true; draft-35: a teacher's downloaded gradebook file, 0102 — a copy on the teacher's own computer is outside these windows from the moment it is downloaded, and is held under the school's own records policy; see the note below; draft-34: photos can exist only for PILOT teachers' activities, 0099 — nothing about how long they are kept changes; draft-33: the photo sweep's schedule pin and the live deletion proof are BUILT, slice 5, and the sweep checks its own token; nothing is armed; draft-32: releasing a grade now starts a photo's 30-day clock, 0096 — the student work photos row's release step is BUILT; draft-31: phone-handoff codes, 0095 — see the phone handoff codes row; the cleanup is scheduled from the start; draft-30: a photo that has not uploaded yet waits on the student's device until it uploads, then that copy is deleted; sign-out deletes every waiting photo; draft-29: a check hands a photo in, 0094 — the school-year ceiling is now set at hand-in, with a 30-day floor; draft-28: photos of students' working, 0093 — see the student work photos row; the sweep is NOT ARMED and no photo can exist until `photo_clearance` is on; draft-27: review periods, 0091 — no new window; review sessions, their items and re-tries are mixed-practice rows under the mixed-practice row; draft-26: the help-request cleanup is ARMED; draft-25: help requests, 0090 — see the help requests row; draft-24: a class's planned days, 0088 — see the class plan row; draft-23: a deleted class can be restored, 0086 — see the student-account row). Windows below are the author-ruled S1 defaults
> (D6, 2026-07-28); districts may require different numbers — the
> [authorization template](school-authorization-template.md) has a field to
> override them per school.
>
> `draft-35` (2026-11-20): **downloaded files.** A teacher can download a class's gradebook (names, emails, scores and grades; docs/design/gradebook-export.md), as they could download the class progress file since 2026-11-13. Nothing on this page reaches that copy: deleting a student's account, or any window below, removes the data here but not a file the teacher already holds. That copy is the school's record, kept and deleted under the school's own policy. Counsel question Q15 (DRAFT) asks whether this needs more than a note.
>
> `draft-40` (2026-12-09): **archiving a class** (migration 0116, docs/design/hide-activity-archive-class.md A-9). A teacher may archive a class at the end of a school year: students stop seeing it and its join code stops working, and nothing is deleted. For the student-account clock an archived class counts as ENDED, exactly like a deleted one: the 400 days run from the archive, and un-archiving stops them (as restoring a deleted class does). What can follow, 400 days after an archive, for a student in no other open class: the purge removes the account **only if the student has no checked work** (the purge skips any account that still has `section_checks`), together with their number-facts, daily-practice and mixed-practice rows. The archive confirm tells the teacher this. The disarmed practice prunes' "30 days after a class is deleted" rule does not apply to archiving: an archived class's practice data keeps its school-year + 30 days window.
>
> `draft-38` (2026-11-30): **a served practice question is stored once per version** (migration 0112, code review D4). `mixed_session_items` and `dol_practice_items` no longer hold a copy of the question; each names a version in `practice_item_revision` (curriculum content, no student data). No window changes: the served rows keep their own windows below, and a version is kept while any served row names it. A version of a bank item that no longer exists (its owner's account was purged) is removed by the nightly `purge_soft_deleted` once no served row needs it; a version of an item that still exists is kept with the bank.
>
> `draft-37` (2026-11-27) adds the **teacher error log** (migration 0107): `client_errors`, one row each time something fails on a teacher's screen, with no student data. **30 days after it was first seen**, by `prune_client_errors`, which the migration SCHEDULES (nightly, 03:55 UTC; author's yes 2026-11-27, decision 10 of docs/design/shared-data-loading.md: the rows are about teachers' screens, not student work). Removed with the teacher's account (CASCADE).
>
> `draft-26` (2026-11-17): the help-request cleanup is **ARMED** (author's yes): `prune_help_requests(false)` runs nightly at 03:45 UTC, so a request is removed within a day of turning 30 days old. First live dry run that day: nothing to remove.
>
> `draft-25` (2026-11-16) adds **help requests** (migration 0090): `help_requests`, one row per class each time a student presses "Ask my teacher", with no free text. **30 days after the request was made** (author ruling ST-12), by `prune_help_requests`, built and NOT ARMED. Removed with the account, the class or the activity (CASCADE).
>
> `draft-24` (2026-11-13) adds the row for a **class's planned days** (`class_period_items`, migrations 0082 and 0088): teacher planning state, no student data. Today and later days are kept until the teacher removes them; of the past, only the latest planned day is kept, and an older one is removed at the class's next planner write (so a class that stops planning keeps its last day). Removed with the class row (CASCADE), and with the class's activity when it leaves the class.
>
> `draft-22` (2026-11-03) rules the window on a clip's first tries: **30 days after the first answer** (author ruling), by `prune_video_pause_tries` (migration 0080), built and not armed.
>
> `draft-21` (2026-11-03) adds a **clip's first tries** (migration 0079): `video_pause_tries`, one row per student per faded block a catch-up clip stopped them at. No row can exist until `video_clearance` is on. Removed with the account (CASCADE).
>
> `draft-20` (2026-11-01) adds the **unit tracker's row wording** (migration 0074): `tracker_wording`, teacher-written text keyed to its teacher (kept for the account lifetime, removed by the `users` cascade). No student data; the tracker's statuses are derived on read and not stored.
>
> `draft-19` (2026-10-30) adds **targeted practice between DoL tries** (migration 0072): `dol_practice_sessions` / `_items` / `_attempts`. **Kept for the student's account lifetime** and removed with the account (CASCADE when the purge deletes the user row), the `dol_pass` and `section_checks` posture; no separate removal job.
>
> `draft-18` (2026-10-25) adds the **DoL pass** record (migration 0070): `dol_pass`, one row per student per skill passed. **Kept for the student's account lifetime** and removed with the account (CASCADE when the purge deletes the user row); it deliberately outlives the check it came from (`on delete set null`), so the disarmed check prune can never take a pass back. A DoL retake is a second `section_checks` row, inside the existing check row's window.
>
> `draft-17` (2026-10-23) adds one field to mixed practice (migration 0067): `mixed_attempts.misconception_ids`, the misconception tags a wrong practice answer matched (derived from the verdicts on the same row). **No new window:** it is part of the attempt row, so it is kept and removed with it (the mixed-practice row below, prune still NOT ARMED).
>
> `draft-16` (2026-10-20) adds **mixed practice** (migration 0066): `mixed_attempts` (per practice question: the answer, right or wrong, skipped), `mixed_sessions` (the day, the planned count, a practice score) and `mixed_session_items` (the question served, copied from the bank). Same window as the daily number-facts practice (the school year + 30 days, by the class's end date when the session started, never more than 400 days); a new removal function, `prune_mixed_practice`, is **built and NOT ARMED**. One difference, by ruling ER-7: when a teacher had "Record a practice score" switched on, the session's SCORE is kept when its questions and answers are removed, and leaves with the student's account.
>
> `draft-15` (2026-10-12) adds the practice-bank item rows (migration 0058): `practice_item`, curriculum content keyed to its owning teacher (kept for the account lifetime, removed by the `users` cascade; items dropped from the file are retired, never deleted). No student data.
>
> `draft-14` (2026-10-08) adds the chain hook rows (migration 0057): `chain_hook`, curriculum content keyed to its owning teacher (kept for the account lifetime, removed by the `users` cascade), and `class_hook_use`, a class's "used" marks (kept with the class row, whose purge is not built). Neither holds student data.
>
> `draft-13` (2026-10-06) records that **counsel answered the packet**
> (reported by the author: the current measures are sufficient, Q1 to Q11),
> so stating the number-facts window with its caveat is accepted for a first
> class. Both removal mechanisms remain NOT ARMED; the number-facts one has
> started its arming checklist (first dry-run report read 2026-10-06: nothing
> to remove). No window changed.
>
> `draft-12` (2026-10-06) adds the **daily number-facts practice**
> (migration 0050): the same kind of data as the timed check, collected in a
> short session each school day while a teacher has it switched on. It
> follows the same window and the same switched-off removal mechanism. The
> author ruled that nothing about a student's practice is kept past the
> school year (no carried-over progress record).
>
> `draft-11` (2026-10-06) defines the **school year** for timed number-facts
> data and records that its removal mechanism is **built but not armed**
> (migration 0048). Each class carries an end date given by its teacher; a
> check's student data is removable 30 days after that date, never more than
> 400 days after the check opened, and 30 days after a class is deleted.
> Until the mechanism is armed, the caveat of draft-10 still holds: the data
> lasts until the account is purged.
>
> `draft-10` (2026-10-05) adds the **timed number-facts check** (migration
> 0045): per-fact response times, typed answers and a typing-speed baseline.
> Its stated window is the school year the data was made in, and **the
> mechanism that would enforce that window is not built** — see the new row
> and Mechanics. Counsel question Q11 covers it.
>
> `draft-2` adds `section_checks` (0020), which draft-1 predated, and corrects
> the deletion mechanics: the "wrong order fails loudly" property is real but
> **partial** — it does not cover `section_checks`. See Mechanics.
>
> `draft-4` (2026-08-07) corrects this document against the SQL that enforces
> it (the automated md↔SQL pin, `scripts/tests/retention-windows.test.mjs`,
> found three places where the table promised mechanisms that do not exist —
> each row below now states its real mechanism or is flagged "mechanism not
> yet built"). It also records that the purge job is LIVE: pg_cron registered
> 2026-08-05, first fire observed and verified the same day.
>
> `draft-7` (2026-08-18) fixes a TENSE, and the fix matters more than that sounds.
> draft-6 stated as accomplished fact that the nightly rollup "began advancing the
> watermark on 2026-08-18". At the moment those words were written it had not: the
> first run of the new job was still hours away, and a direct read of the live ledger
> showed the watermark NULL with zero rows carrying one. Every such statement is now
> phrased as a SCHEDULE and a CONDITION rather than a completed event, so this
> document is true whether that job runs on time, fails, or is rescheduled.
>
> **The rule this adopts, because the same mistake has now been made twice in
> opposite directions:** draft-5 asserted a production fact that a scheduled job was
> about to falsify; draft-6 asserted one that a scheduled job had not yet made true.
>
> `draft-9` (2026-09-27) adds the course glossary row (migration 0043,
> `glossary_entry`): curriculum content keyed to its owning teacher, no
> student data. Kept for the owner's account lifetime and removed by the
> account purge's CASCADE from `users`; a term that leaves the source file is
> retired in place (`retired_at`), never deleted, because published worksheets
> must keep resolving it. Mechanism asserted by `verify-0043.sql` §E.
> `draft-8` (2026-09-25) adds the AI grading drafts row (migration 0042,
> `check_grade_suggestions`): machine-drafted feedback about student work,
> retained on exactly the checks' own windows via FK CASCADE — no new window,
> no purge-function change, the mechanism asserted by `verify-0042.sql` §F.
> Processing posture (on-device pilot; hosted path unreachable until this
> pack extends) is recorded in [data-map.md](data-map.md) draft-9.
> **This pack states mechanisms and schedules. It asserts that something HAPPENED
> only after someone has observed it happening** — and names how to check, so a
> reader never has to take the claim on trust.
>
> `draft-6` (2026-08-17) adds the row counsel question Q10 is actually about:
> **de-identified daily aggregates** (migration 0036) that OUTLIVE the checks
> they summarize, hold no student identifiers, and are not recomputed when a
> student's account is purged — including the honest statement that a row
> reading `students = 1` describes one identifiable student's day. It also
> **corrects draft-5's claim that the prune is "mechanically inert"**: that was
> true only while nothing wrote the rollup watermark, and 0036 introduces a
> nightly job whose purpose is to write it (see draft-7 above on when that
> becomes an observed fact rather than a schedule). Once it does, the prune is
> still disarmed — but by operational means (unscheduled + dry-run default),
> not by a schema gate.
>
> `draft-5` (2026-08-16) records the DISARMED check-prune mechanism (migration
> 0035 — see Mechanics; it deletes nothing until a rollup exists, by a schema
> gate) and corrects two drift errors: the student-purge deletion order still
> cited the `grades` table (dropped by 0034), and this header still read
> `draft-3` while carrying the `draft-4` note below.
>
> `draft-3` (2026-08-04) carries three rulings that together make the deletion
> promises here mechanically real for the first time — before them, **no
> account could be deleted at all**: the account window is **subordinate to the
> work window** (0023), **a purged account's audit events survive without
> naming a person** (0024), and **student dormancy is derived rather than
> marked**, on a 400-day window (0025). The account clock also changed
> substance, not just mechanism: 30 days was shorter than a summer break.
> Counsel should read Mechanics, not just the table — the rationale for each
> window lives there.

## Windows

| Data | Window | Clock starts | Mechanism |
|---|---|---|---|
| Student responses, scores, grades (`section_checks` — responses + the verdicts/feedback shown) | **400 days** in the normal case | the student's last active class membership ends (class deleted or student removed) | the ACCOUNT path: dormancy (row below) purges the account at 400 days and the job deletes their checks explicitly with it. There is no separate class-keyed deletion — checks are keyed to activities and accounts, not classes |
| ⚠ The same work, via ACTIVITY deletion — **a shorter path counsel should know about** | **30 days** | the teacher soft-deletes the activity | `purge_soft_deleted` removes a purge-eligible activity's checks with it (0022). A teacher tidying old worksheets deletes the student work on them at 30 days, regardless of the 400-day window above |
| Student account (`users` + `auth.users`) | **400 days of dormancy**, and never before the account's work is gone — see the rulings below | last active class membership ends (removed, class deleted, or class archived — 0116); for a student who never joined one, account creation. A deleted class the teacher RESTORES (`restore_class`, 0086), or an archived class the teacher un-archives (0116), is active again, so its members' clock stops until it ends again | purge job deletes the `auth.users` row; `public.users`, `class_members`, and `section_checks` fall via CASCADE behind it |
| Account explicitly deleted (admin action or an on-request deletion) | **30 days** | `users.deleted_at` is set | same purge path; this is the only thing that sets that column |
| `ip_hash` + `user_agent` on submissions | **CLOSED — the data no longer exists** | — | the anonymous wire and its data were deleted whole at the S9 cutover (migration 0029, 2026-08-14): every `submissions` row was wiped (17 rows, all the author's test artifacts — 6 carried an `ip_hash`), the ingest path was dropped, and nothing can write new rows. No scrub job is needed for a field with zero rows and no writer. The table itself was dropped by 0114 (2026-12-04) |
| **De-identified daily aggregates** (`check_rollup_daily`, `check_item_rollup_daily` — per-day counts of checks, verdicts, and distinct students per question) | **the life of the activity** — they OUTLIVE the individual checks they summarize | first written the night after a student checks | `purge_soft_deleted` removes them via CASCADE when the activity is purged (30 days after the teacher soft-deletes it). ⚠ **Two properties counsel should read together, and they are the subject of question Q10:** these tables hold **no student identifiers** — no id, name, or email, only counts, asserted against `information_schema` by `scripts/verify-0036.sql` §B so the property cannot erode silently. But a count is not always anonymous: **a row reading `students = 1` describes one identifiable student's day**, and it is **not recomputed or removed when that student's account is purged** (a distinct-student count cannot be decremented without storing the identifiers these tables deliberately refuse to hold). Access is teacher-scoped to their own activity via `can_read_activity`, so the aggregate exposes nothing the teacher cannot already see live |
| **AI grading drafts** (`check_grade_suggestions` — machine-drafted scores, feedback and misconception observations about a student's response, incl. an md5 of the response text; migration 0042) | **exactly the windows of the check they draft against** — 400 days via the account path, 30 days via activity deletion, whichever fires first | same clocks as `section_checks` above | FK `ON DELETE CASCADE` from `section_checks` (asserted by `verify-0042.sql` §F): both purge paths delete checks, and the drafts fall with them — `purge_soft_deleted` was not edited and never learns the table exists (the 0034 `check_grades` pattern). Drafts are never student-visible; a draft a teacher confirms becomes a `check_grades` row and is then governed by THAT row's line above |
| **Timed number-facts data** (`fact_attempts` — per fact: what was typed, right or wrong, skipped, response time in ms; `practice_sessions` — a typing-speed baseline and start/finish times; migration 0045) | **the school year it was made in, plus 30 days** (author rulings 2026-10-02 and 2026-10-06). "The school year" is an **end date the teacher gives for each class**; it is never inferred from a calendar or a timezone. Each check copies that date when it is opened, so changing the class's date later does not extend data already collected. **Backstop: never more than 400 days after the check was opened.** For a deleted class: 30 days after the deletion, if that comes first | the check is opened (the date is fixed then) | **built, NOT ARMED** (migration 0048): `prune_fact_practice` removes a check's sessions and attempts together and keeps the class result. It is dry-run by default and no job runs it. **Until it is armed, this data is kept until the student's account is purged**, so actual retention EXCEEDS the stated window. No per-student summary is kept after removal (the summary the 2026-10-02 ruling mentioned is deferred to the feature that would read it). What IS live: `purge_soft_deleted` deletes it, explicitly and counted, for an account deleted on request (30 days) and for a dormant student (400 days); it never blocks an account purge |
| **DoL targeted practice** (`dol_practice_sessions` / `_items` / `_attempts` — per session the skill and count, per question the item served and the student's first try; migration 0072) | **the student's account lifetime** | the session is started | removed with the account: `users` CASCADE when `purge_soft_deleted` deletes the user row (an explicitly-deleted account, 30 days; a dormant student, 400 days). No separate removal job; never read by mixed practice's prune |
| **A clip's first tries** (`video_pause_tries` — per student per faded block: whether the first answer was right, how many tries, the skill; migration 0079) | **30 days** | the student's first answer at that pause | `prune_video_pause_tries` (0080), ⚠ BUILT and NOT ARMED: dry-run by default, unscheduled, armed before `video_clearance` goes on (VP-8). No row can exist until then. Also removed with the account or its activity version (CASCADE) |
| **Lesson marks** (`class_lesson_mark` — a student's own tick on a lesson, or the teacher's "Checked in" / "Not yet": which lesson, who, when; no free text; migration 0128) | **as long as the student's account** (400 days after their last class ends) | the student's account is purged | CASCADE from the student's account, through `purge_soft_deleted`. Also removed when the teacher deletes the lesson, or when the class is deleted for good. No cleanup of its own to arm |
| **Help requests** (`help_requests` — a student pressed "Ask my teacher" on one section: who, which class, activity and section, when, and how it ended; no free text; migration 0090) | **30 days** | the request was made (`created_at`) | `prune_help_requests` (0090), **ARMED 2026-11-17**: runs nightly at 03:45 UTC (`verify-0090` pins the one job), so a request goes within a day of turning 30 days old. A request stops being shown at the end of the class's day (it lapses) but the row is kept until the prune. Also removed with the account, the class or the activity (CASCADE) |
| **Teacher error log** (`client_errors` — something failed on a TEACHER's screen: which teacher, the route pattern with ids replaced, the build, the kind of failure, which load or function, and a 300-character message; no student data, and students never write it; migration 0107) | **30 days** | the error was first seen (`occurred_at`) | `prune_client_errors` (0107), **SCHEDULED by the migration** to run nightly at 03:55 UTC (`verify-0107` pins the one job), so a row goes within a day of turning 30 days old. Also removed with the teacher's account (CASCADE) |
| **Phone handoff codes** (`photo_handoffs` — a student asked to send photos of their working from a phone: who, which activity, version and question, the sha256 of a 10-minute code (never the code), slots left, which photos arrived, and the times; migration 0095) | **Within 2 days**: deleted by the first nightly run more than 1 day after the code expires (it expires 10 minutes after it is made, or sooner when the student closes the panel) | `expires_at` | `prune_photo_handoffs` (0095), **SCHEDULED by the migration** to run nightly at 03:50 UTC (author's yes, 2026-11-18: the rows are codes, not student work; `verify-0095` pins the one job), so a code goes within 2 days of being made (nightly, so up to a day after it turns one day past expiry). Also removed with the account, the activity or its version (CASCADE). The photos a phone sent are student work photos (next row), on that row's clock |
| **Student work photos** (`work_photos` + the private `student-work` Storage bucket — a photo of a student's handwritten working answering one question; may incidentally show a face, hands, a home or another student's name; migration 0093) | **at most 30 days after the grade on it is released** (author ruling 2026-11-18, media-submissions.md MS-10). A photo whose grade is never released: **the school year it was handed in, plus 30 days**, and never more than **400 days** (0048's `least(ends_on + 30, today + 400)`, from the student's own classes holding the activity). A photo never handed in by a check: **7 days** | release of the grade (30-day window); the check that hands it in (school-year ceiling); the reservation (7 days). One clock per photo, `keep_until`. It moves exactly twice, at hand-in (7 days → the school-year ceiling) and at release (down to release + 30 days), and is never extended after release. The hand-in step is built (0094, a trigger on `section_checks`), with one addition: a **30-day floor** from the hand-in, so a photo handed in after its class's year-end + 30 days is not removed before its teacher can see it. The release step is built too (0096): when a grade on a question is released, EVERY photo the student handed in for that question before the release (including one they replaced before the teacher graded) gets `keep_until` of at most release + 30 days, never later than it already was, so a re-release or a re-grade never extends it. A photo handed in AFTER a release keeps the school-year clock until the next release on that question caps it. A student's Remove before a check deletes the photo at once (`discard_work_photo`, 0094). **On the device** (slice 2b): a photo not yet uploaded waits in the browser's IndexedDB, and that copy is deleted the moment the upload succeeds, on sign-out, or by the boot sweep when nothing references it | `sweep_work_photos_due` removes the row when `keep_until` passes; a trigger queues the Storage key; the `sweep-work-photos` Edge Function deletes the bytes through the Storage API and clears the key only once `storage.objects` no longer holds it. ⚠ **BUILT and NOT ARMED**: dry-run by default and unscheduled (verify-0093 `sweep_schedule_is_pinned_or_absent` pins the schedule once armed, and `sweep_armed_before_clearance` fails if photo answers go on first); a live proof that the bytes leave on every removal path, `scripts/verify-photo-deletion-live.mjs`, runs once after arming and before the switch. It is armed **before** `photo_clearance` goes on, the opposite order from the other prunes, because no photo can exist until then. Also removed with the account, the activity or its version (CASCADE → the same queue). The grade and written feedback stay; a removed photo shows a "removed" placeholder |
| **DoL passes** (`dol_pass` — per student per skill: the pass, its source (server or teacher tick), the activity/version/check it came from; migration 0070) | **the student's account lifetime** | the pass is recorded | removed with the account: `users` CASCADE when `purge_soft_deleted` deletes the user row (an explicitly-deleted account, 30 days; a dormant student, 400 days). Its references to the check, version and activity are `ON DELETE SET NULL` (verify-0070 `dol_pass_survives_its_evidence`), so neither a check prune nor an activity purge removes it. A teacher may delete a pass THEY ticked (audited); nothing else deletes one |
| **Mixed practice** (`mixed_attempts` — per practice question: the answer, right or wrong, skipped, the misconceptions a wrong answer matched (0067); `mixed_sessions` — the day, the planned count, the practice score; `mixed_session_items` — the question served, copied from the bank; migration 0066). A student's place in the spacing schedule is derived from these rows and stored nowhere else | **the school year it was made in, plus 30 days**, by the class's end date as it stood when the session was started; never more than 400 days after the session; for a deleted class, 30 days after the deletion if that comes first. **Exception (ER-7):** a session started while the class's "Record a practice score" switch was on keeps its row and score after its questions and answers are removed; the score leaves with the student's account | the session is started | **built, NOT ARMED** (migration 0066): `prune_mixed_practice` is dry-run by default, service-role only and unscheduled; arming is a TODOS checklist with a counsel question and the author's yes. **Until it is armed, this data is kept until the student's account is purged.** `purge_soft_deleted` deletes all three tables' rows, scores included, explicitly and counted, for an account deleted on request (30 days) and a dormant student (400 days); it never blocks an account purge |
| **Daily number-facts practice** (`sprint_attempts` — per fact: what was typed, right or wrong, skipped, response time in ms; `sprint_sessions` — the day, a typing-speed baseline, start/finish times, the facts chosen; migration 0050). A student's progress is derived from these rows and stored nowhere else | **the school year it was made in, plus 30 days**, by the class's end date as it stood when the session was started; never more than 400 days after the session; for a deleted class, 30 days after the deletion if that comes first (author ruling SP-3, 2026-10-06: nothing is carried into the next year) | the session is started | **built, NOT ARMED**: the same `prune_fact_practice` removes whole sessions with their attempts. **Until it is armed, this data is kept until the student's account is purged.** `purge_soft_deleted` deletes it, explicitly and counted, for an account deleted on request (30 days) and a dormant student (400 days) |
| The class result of a number-facts check (`class_probes` — the item list, the parameters, and a verdict of counts and a median; **no student identity**) | life of the class | the check is opened | deleted with the class row — see the class row below (its purge is not built) |
| `audit_log` | **2 years** | row creation | scheduled purge |
| Teacher account + activities | account lifetime | — | soft-delete flow (0008), purge after 30 days (existing) |
| Course glossary (`glossary_entry` — a teacher's course vocabulary; curriculum content, no student data; migration 0043) | **account lifetime** of the owning teacher | — | FK `ON DELETE CASCADE` from `users` (asserted by `verify-0043.sql` §E). Terms dropped from the source file are RETIRED (`retired_at`), never deleted, so a published worksheet's marks keep resolving; nothing else removes a row |
| Chain hook pools (`chain_hook` — a teacher's mirrored hook prompts and notes; curriculum content, no student data; migration 0057) | **account lifetime** of the owning teacher | — | FK `ON DELETE CASCADE` from `users` (asserted by `verify-0057.sql` §B). Hooks dropped from the source file are RETIRED (`retired_at`), never deleted; nothing else removes a row |
| Class hook marks (`class_hook_use` — which hook a class has heard, the date, who marked it; teacher planning state, no student data; migration 0057) | life of the class | the mark is made | the teacher unmarking deletes the row; otherwise FK `ON DELETE CASCADE` from `classes` — **inert today**, because class rows are never hard-deleted (see the class row below) |
| Class planned days (`class_period_items` — which activities a class does on a day, in order; teacher planning state, no person named, no student data; migrations 0082, 0088) | today and later: until the teacher removes them; the past: only the latest planned day | the day is planned | an older past day is removed at the class's next planner write; removing the activity from the class removes its rows (FK CASCADE); otherwise FK `ON DELETE CASCADE` from `classes` — **inert today**, because class rows are never hard-deleted |
| Practice-bank items (`practice_item` — a teacher's mirrored bank templates, their seeded-value tables and status; curriculum content, no student data; migration 0058) | **account lifetime** of the owning teacher | — | FK `ON DELETE CASCADE` from `users` (asserted by `verify-0058.sql` §C). Items dropped from the source file are RETIRED (`retired_at`), never deleted; nothing else removes a row |
| Class row incl. 13+ assertion record | **at least** 400 days after deletion (the assertion should outlive the work it covered) | class deletion | **mechanism not yet built** — nothing purges class rows today, so they are retained indefinitely. Conservative for a compliance record (it names the teacher and the attestation, not students), but the window above is an intent, not a behavior |
| Legacy localStorage (published pages) | never leaves the student device | — | student clears browser storage; page's own reset |
| Viewer local buffer (T7) | until sign-out or sync | — | `signOutEverything()` purges the namespace |

Rationale for 400 days: a school year plus a grading/records buffer — long
enough for "can I see my grade from last semester," short enough to not be an
archive. Deliberately NOT configurable per teacher in v1 (one policy, one
truthful privacy page).

### Accounts that never joined a class (added 2026-08-15, migration 0033)

Anyone can sign in with Google and get an account that holds **no role and no
access** until they enter a teacher's class code. Such an account stores an
email address and the Google identity link, nothing else — no class, no work,
no responses, because it can reach none of those.

These rows are covered by the same account-dormancy window as every other
account (400 days), derived live from account activity rather than a stored
flag, and purged by the same nightly job. Nothing separate is needed: an
account that never joined a class is, by construction, an account with no
membership history, which is exactly what the dormancy derivation looks for.

## Mechanics (build state)

- **The purge job is LIVE** (0022–0025; pg_cron registered 2026-08-05, first
  fire observed and verified the same day — it completed without abort and
  purged nothing, correctly, since nothing was past its window). Enforcement
  is no longer manual; the monthly-reminder era this bullet used to describe
  ended when the cron registered. What remains build-state: ONE
  "mechanism not yet built" row in the table above (the class-row purge),
  with its bound stated in place. (The `ip_hash` scrub row closed at S9
  Drop 3 by data removal — see the row.)
- Deletion order for a student purge (corrected at draft-5 against 0034 §G,
  the current job): `section_checks` (explicit and counted, 0022's visibility
  ruling) → audit rows stamped `actor_purged` (0024) → `auth.users`, which
  cascades `public.users` and `class_members`. The `grades` table this bullet
  used to name was DROPPED by 0034 — teacher grades now live in `check_grades`,
  which cascades from `section_checks`, so deleting a student's checks deletes
  the grades on them with no separate step (and no purge-side knowledge of the
  grading feature at all). `submissions`, frozen and empty since 0029, was
  dropped by 0114, and the job's step that deleted from it went with it.
- **The daily number-facts practice (0050) rides the same prune and the same
  purge.** `prune_fact_practice` removes a practice session and its attempts
  together once the session's own keep-until date has passed (or its class
  was deleted more than 30 days ago), never one that may still be taking
  saves, and records the counts per class in the audit log. A student's
  step-by-step progress is computed from the rows that exist, so removing a
  year's rows removes the progress with them; the next year starts from a new
  check. One consequence stated plainly: if a teacher moves a class's end
  date later in the middle of a year, sessions started before the change
  keep the earlier date.
- **A clip's first tries (0079) have their own prune, `prune_video_pause_tries`
  (0080), BUILT and NOT ARMED.** It removes a row 30 days after the student's first
  answer, and records counts per activity in the audit log. No row can exist until
  `video_clearance` is on, and it is armed before that (the VP-8 checklist).
- **Mixed practice (0066) has its own prune, `prune_mixed_practice`, BUILT
  and NOT ARMED.** It removes a session's questions and answers once the
  session's keep-until date has passed (or its class was deleted more than 30
  days ago), never a session started within the last day, and records the
  counts per class in the audit log. An unscored session's row goes too; a
  SCORED session's row and score stay (ER-7) and leave with the account. A
  student's spacing schedule is computed from the answers that exist, so
  removing a year's rows removes the schedule with them.
- **Timed number-facts data has a prune that is BUILT and NOT ARMED
  (migration 0048, 2026-10-06).** `prune_fact_practice` works check by check:
  once a check's keep-until date has passed, or its class was deleted more
  than 30 days ago, it deletes every practice session under that check with
  its attempts, records the counts in the audit log, and marks the check as
  pruned. The check's class result (counts and a median, no student identity)
  stays, and the teacher's screen says the student results were removed and
  when. A check still open for answers is never touched. The function is
  dry-run by default, callable only by the service role, and **no scheduled
  job runs it**; a verification row fails if one ever does without that row
  being changed on purpose. Arming is a deliberate act with its own checklist
  (TODOS.md → "Number-facts prune: the ARMING checklist"): counsel question
  Q11(b) answered, dry-run reports read on the live database, and the
  author's explicit decision. **Until then the only live removal path is the
  account purge** — on-request deletion after 30 days, dormancy after 400 —
  which deletes a student's attempts and sessions explicitly and counted. A
  student REMOVED from a class keeps their history until the check is pruned.
  A soft-deleted CLASS keeps its check rows and class results, because
  nothing purges class rows (the "mechanism not yet built" row above); its
  students' sessions and attempts are the prune's to remove. The stated
  window is therefore still a commitment the platform does not yet enforce;
  it is stated as such, not as shipped behaviour.
- **A DISARMED prune mechanism exists (migration 0035, 2026-08-16) and deletes
  nothing.** `prune_section_checks` can remove a student's *superseded* check
  attempts (never the latest per section, never a teacher-graded one) as a
  space measure — but **it is not scheduled, and it is dry-run by default**, so
  no code path in production deletes a check attempt.
  ⚠ **Corrected at draft-6, re-stated at draft-7:** through 0035 this bullet
  could say the prune was *mechanically* inert, because it refused every row
  until a durable rollup advanced a watermark and nothing wrote one.
  **Migration 0036 (applied 2026-08-17) builds that rollup and SCHEDULES a
  nightly job to advance the watermark, from 03:30 UTC.** From the first time
  that job runs, the mechanical bar is gone and what holds the prune disarmed
  is purely operational — it is on no schedule, and a bare call cannot delete.
  **Counsel should treat the mechanical bar as gone from 2026-08-17 regardless
  of when the job first succeeds**, since nothing but a schedule separates the
  two states.
  *(Verifiable, so nobody need take it on trust:
  `select public.analytics_rolled_boundary();` — NULL means no rollup has
  advanced a watermark yet; non-NULL means one has, and dates it.)*
  Arming the prune is a deliberate act gated on an eight-step checklist
  (TODOS.md) whose sixth step is **counsel question Q10**
  (counsel-review-packet.md — do surviving aggregates over a class of one
  constitute retained student data?). **The student-data reality is unchanged
  either way: nothing deletes a check except the activity-deletion and
  account-purge paths in the table above.** What changes once the job runs is
  that de-identified daily aggregates begin accumulating — see their row in
  the table, which is the artifact Q10 is actually about.
- **The RESTRICT safety net is partial — know which half you are in** (verified
  against the live schema 2026-08-04). `submissions.student_id` was ON DELETE
  RESTRICT, so deleting a `users` row out of order failed loudly, as draft-1
  described (that column went at 0029 and the table at 0114, so this half no
  longer exists). But `section_checks.student_id` and `class_members.student_id`
  are ON DELETE **CASCADE**: deleting the account silently takes the student's
  entire check history with it. For a purge that is the intended end state, so
  nothing here is unsafe — but it means **`section_checks` is not protected by
  the loud-failure property**, and a mistaken `users` delete destroys check
  history with no error to catch it. **Migration 0022 makes the job delete
  `section_checks` explicitly** rather than leaning on the cascade, so the row
  counts it reports are the ones it actually intended to remove.
- **The purge job could not have run at all once checks aged in — fixed in
  0022.** `section_checks.activity_version_id` is ON DELETE RESTRICT (correctly:
  a version must never vanish from under the checks whose block ids it minted).
  `purge_soft_deleted` deleted a purge-eligible activity's *versions* before the
  activity itself, so the first check old enough to matter would have raised
  `23503` — and because the job is one plpgsql function, that one exception
  rolled back the **entire nightly run**: assignments, activities, and account
  purges included, reporting only into the cron log. Reproduced against the live
  function and confirmed fixed, both inside rolled-back transactions
  (`scripts/verify-0022.sql` section C). A retention job that silently stops is
  the failure this policy exists to prevent, so the verification script keeps
  the reproduction rather than just inspecting the code.
- **RULED 2026-08-04 — the account clock is subordinate to the work clock**
  (migration 0023; full reasoning in [DECISIONS.md](../DECISIONS.md) → "The
  account clock waits for the work"). The 30-day account window and the
  400-day work window genuinely conflict, because the account is what makes
  the work attributable and `submissions.student_id` is RESTRICT. **The work
  wins:** an account is purged only once no retained work remains. This is
  what the student-facing policy already says — *"submitted classwork may be
  kept for the school's records window, then purged"* — and the alternative
  (cascading the work away at 30 days) would destroy the very school records
  the 400-day window exists to keep.
  **The honest cost, and it must stay disclosed:** a departed student's email
  and display name persist as long as their work does, up to ~400 days. That
  is the minimum needed for attributable records; it is not incidental
  retention.
- **The job deleted the wrong table until 0023.** It ran `delete from users`
  believing that cascaded to `auth.users`. The FK runs the other way
  (`public.users.id → auth.users(id)` CASCADE), so the Google identity —
  email, name, provider metadata, OAuth consents, sessions — survived
  **permanently**, while this policy promised `users` + `auth.users` in 30
  days. 0023 deletes the `auth.users` row, which is what actually removes an
  account.
- **RULED 2026-08-04 — an audit event outlives the account that made it**
  (migration 0024; reasoning in [DECISIONS.md](../DECISIONS.md) → "An audit
  event outlives the account that made it"). A purged account's `audit_log`
  rows **stay** for their own 2-year security window but stop naming a person:
  `actor_id` is ON DELETE SET NULL, and the purge job stamps
  `metadata.actor_purged = true` before deleting, so a purged actor stays
  distinguishable from an event that was never attributed. **This is what made
  account deletion possible at all** — until 0024, every account was
  permanently blocked by its own `user.create` row, so none could be purged.
  Cascading the audit rows away instead would have made this document's own
  2-year window untrue and turned deletion into an evidence-erasure path;
  making the account wait out the 2 years would have kept a name and email
  ~18 months past the work that justified keeping the account, purely for the
  operator's log.
  **What a security reviewer keeps after a purge:** the action, its timestamp,
  its target, and the fact that the
  actor was a since-purged account. What they lose is which account.
- **RULED 2026-08-04 — student dormancy is DERIVED, never marked** (migration
  0025; reasoning in [DECISIONS.md](../DECISIONS.md) → "Student dormancy is
  derived, not marked"). This closed the last gap: after 0022/0023/0024 the
  purge could complete, but nothing started the clock, so it stayed inert.
  Eligibility is now computed live from `class_members` and `classes` — no
  stored flag, no marking sweep, no backfill, nothing that can drift.
  **`users.deleted_at` is never written by the job**, because `join_class`
  refuses accounts that have it set: marking a dormant student would have
  locked them out of rejoining between terms. That column means *account
  disabled*, and stays reserved for explicit and administrative deletion.
  **Why 400 days and not the 30 first written here:** 30 days is shorter than
  a summer break, so a student whose spring class ended would have been purged
  before returning in the fall. Matching the work-records window makes the
  account and its work expire together.
  **To answer "who is dormant right now" there is no column to read** — run the
  derivation query in `scripts/verify-0025.sql` section D.
- A district's written deletion request (via the authorization agreement)
  short-circuits every window: fulfilled within 30 days of the request.

## What deletion means

Hard SQL DELETE (not soft-delete) once a window closes. Supabase point-in-time
backups age out on the platform's own schedule (⟨confirm current backup
retention on the plan in use⟩); we treat data as fully gone when the last
backup containing it expires.
