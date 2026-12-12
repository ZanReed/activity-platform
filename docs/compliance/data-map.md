# Data Map — where every piece of personal data lives

> **DRAFT FOR DISTRICT / COUNSEL REVIEW — NOT LEGAL ADVICE.**
> Version `2026-12-13-draft-97`. Mirrors migrations 0001–**0129**, verified
> against the live schema (`information_schema`) rather than against migration
> filenames. Regenerate whenever a migration adds/removes a personal-data
> column (Q4A in-arc doc rule) — **now also a standing rule in CLAUDE.md,
> because this doc fell three migrations behind before a drift audit caught
> it.** 0027 adds **no personal-data columns** — it changes WRITE PATHS: class
> create / join-code regeneration / domain edits now run through audited
> SECURITY DEFINER RPCs (`class.create`/`class.update` audit rows, actor +
> old/new metadata), and the assertion record became structurally immutable
> (client column grants).
>
> **`draft-97` (2026-12-13) — 0129 adds no table or column and changes no data flow.** A class with a lesson list shows fewer skills in its unit tracker; the statuses themselves are read as before.
>
> **`draft-96` (2026-12-13) — 0128 adds STUDENT DATA: lesson marks** (docs/design/numeracy-lesson-list.md). `class_lesson_mark` holds a student's own "I've done this" tick on a lesson, and the teacher's "Checked in" or "Not yet" for a student at a check-in lesson: which lesson, which student, which of the three, who set it and when. **No free text.** Two more tables, `class_lesson` and `class_lesson_activity`, hold the class's lesson list in the teacher's words and name no person. Whether a lesson is finished is worked out from `section_checks` on each read and never stored. Kept as long as the student's account (see retention-policy draft-41).
>
> **`draft-95` (2026-12-12) — 0127 adds NO personal-data column and stores nothing.** A class's email limit now also reads the existing sign-in records (`auth.identities`) to refuse a Microsoft address its domain owner never verified. No retention change.
>
> **`draft-94` (2026-12-12) — 0126 adds NO personal-data column: a teacher can keep several sign-ins on one account** (docs/design/microsoft-sign-in.md, D3-A). Each extra Google or Microsoft sign-in is one more `auth.identities` row holding what the first one holds (email, name, provider ids); removing it deletes that row. `audit_log` records `user.link_sign_in` / `user.unlink_sign_in` with the provider only, never the address. Removing the sign-in an account was made with moves `auth.users.email` to a remaining one, and a teacher's `users.email` follows. A student account cannot add a sign-in with another address. No retention change.

> **`draft-93` (2026-12-11) — Microsoft sign-in, and 0125 adds NO personal-data column** (docs/design/microsoft-sign-in.md). A second identity provider, Microsoft Entra ID (school and work accounts), sits beside Google; its button went live 2026-12-12 (`MICROSOFT_SIGN_IN_LIVE`; privacy policy draft-6). A Microsoft sign-in stores the same things a Google one does: the school email and, when Microsoft supplies it, the account's name as `display_name` (the `profile` scope). Supabase Auth also keeps the token's provider ids in `auth.users.raw_user_meta_data` (`sub`, and in `custom_claims` the directory id `tid`, the object id `oid`, the session id `sid` and `xms_edov`), exactly as it keeps Google's provider ids. 0125 changes only WHO is admitted: a Microsoft email reaches the teacher allowlist or the student-domain path only when Microsoft says the domain owner verified it (`xms_edov`); otherwise the account is pending. No retention change.
>
> **`draft-92` (2026-12-10) — 0124 adds NO personal-data column.** It changes only how `review_plan` chooses a review's items from existing rows (never-practised skills are no longer capped at 2, C-208). Nothing new is stored about a student. No retention change.
>
> **`draft-91` (2026-12-10) — 0123 adds NO personal-data column.** `fact_scope_family.response_ceiling_s` is curriculum content (a number-facts family's own time limit, C-206). The judgments over existing student rows (`fact_attempts`, `sprint_attempts`) read it; nothing is stored about a student that was not before. No retention change.
>
> **`draft-90` (2026-12-10) — 0122 adds NO personal data and stores nothing.** Two teacher reads (`fact_probe_overview`, `fact_probe_results`) now also say how each number-facts skill is marked (`answer_match`, curriculum content). No table, column or retention change.
>
> **`draft-89` (2026-12-10) — 0121 adds NO personal-data column: number-facts list answers** (docs/design/number-facts-family-split.md, the factors slice). `fact_attempts.typed` and `sprint_attempts.typed` (student-derived, listed below) may now hold a list of whole numbers of up to 20 characters ("1,2,3,4,6,12") for a "list all the factors" fact, where before they held one number of up to 8. Same rows, same student, same retention; only the allowed shape is wider. The fact-scope mirror (curriculum content) may hold list answers and a `set` match kind. No retention change.
>
> **`draft-88` (2026-12-09) — 0120 adds NO personal-data column: the number-facts history map and exact-text answers** (docs/design/number-facts-family-split.md, the importer slice). New table `fact_scope_alias (registry_rev, fact_grammar_rev, old_fact_id, new_fact_id)` and column `fact_scope_family.answer_match` are curriculum CONTENT in the fact-scope mirror (draft-11): which old fact id became which new one, and whether a family's answers are judged as a number or as written. No person reference. They change how existing student rows are READ, not what is stored: a student's number-facts history (`fact_attempts`, `sprint_attempts`, listed below) recorded under a renamed fact now counts for its new id, and a teacher's skill choice (`class_fact_family_choice`, draft-87) on a retired family applies to the families its facts moved to. Nothing is copied or rewritten. No retention change.
>
> **`draft-87` (2026-12-09) — 0119 adds NO personal-data column: a class's own choice of number-facts skills** (docs/design/number-facts-family-split.md, R6). New table `class_fact_family_choice (class_id, family_id, included, updated_at)` holds a teacher's switch per fact family for a class — a class SETTING, naming no person and holding nothing a student did. It cascades with the class. Who changed it is in `audit_log` (`class.update`, op `facts_skills` / `facts_skills_reset`), as for every class setting. No retention change.
>
> **`draft-86` (2026-12-09) — 0118 adds NO personal-data column and stores nothing new: a teacher's per-student unit-tracker grid** (docs/design/per-student-tracker-grid.md, UT-10). `class_tracker_grid` shows the class's teacher each live member's tracker status on each skill (passed / learning / getting stuck / not started), DERIVED on read from rows this map already lists (`dol_pass`, `mixed_attempts`, `video_pause_tries`, `section_checks`); nothing is written. It is gated by `is_class_teacher`, the same audience that already reads Class progress and the practice panel. `mixed_recent` was restated for speed only (same rows). No retention change.
>
> **`draft-85` (2026-12-09) — 0117 adds NO personal-data column: a teacher can hide an activity from students** (docs/design/hide-activity-archive-class.md, E-2). Hidden is the `archived` value `activities.status` has had since 0001, about an activity, naming no one. Who hid or showed it again is an `activity.hide` / `activity.unhide` row in `audit_log` (actor = the teacher). Hiding deletes nothing and starts no retention clock: students' checks, grades and DoL passes stay, the teacher's reports keep the activity, and students get the "not available" page. `status` is no longer client-writable (the activities guard trigger). The range moves to 0117.
>
> **`draft-84` (2026-12-09) — 0116 adds NO personal-data column: a teacher can archive a class** (docs/design/hide-activity-archive-class.md, E-3). `classes.archived_at` is when the class was archived; it is about the class and names no one. Who archived or un-archived it is a `class.update` row in `audit_log` (ops `archive`, `unarchive`); archiving also closes an open number-facts check, which writes the existing `fact_probe.close` row. Archiving deletes nothing: the roster, checks and grades stay, and the class's teacher keeps reading them; students stop seeing the class, and its join code stops admitting anyone. `get_class_public_meta` (the anonymous join-page lookup) now returns, besides the class name, whether the class is closed. One retention change, in retention-policy.md `draft-40`: an archived class no longer counts as an active membership for the 400-day dormancy clock. The range moves to 0116.
>
> **`draft-83` (2026-12-05) — 0115 adds NO personal-data column and moves no data.** It changes what one READ returns: `get_my_released_feedback` (the student's own released grades) now includes each rubric criterion's label and description, read from the activity version that was graded. That text is the teacher's rubric, already stored in `activity_versions.content`; it reaches only the student the grade belongs to, only once the grade is released. No table or column changes, so no row below moves.

> **`draft-82` (2026-12-04) — 0114 REMOVES a table of student-derived rows: `submissions`.** It held the anonymous published-page wire's answers (typed names, answers, scores, `ip_hash`/`user_agent`), was wiped by 0029 and has held no row and had no writer since. 0114 drops it, its policies, indexes and the view `activity_aggregate_stats` over it; `purge_soft_deleted` loses its step 2. Its rows below collapse into one tombstone, as `grades` did. The range moves to 0114.

> **`draft-81` (2026-12-04) — 0113 adds NO personal data.** It makes `activities.visibility` (the Activity Bank listing flag, about the activity, never a person) refused to client roles except through `set_activity_listing`. No table, column, grant or retention change. The range moves to 0113 on that basis.

> **`draft-80` (2026-11-30) — 0112 adds NO personal-data column; it MOVES one copy out of two student-keyed tables.** A served practice question used to be copied whole into `mixed_session_items.document` and `dol_practice_items.document` on every serve (code review D4). Now each version of a bank question is stored once, in `practice_item_revision` (curriculum content, answer-key class, keyed by the bank owner's id as `practice_item` is), and each served row names the version it was served. Neither column held anything of the student's. What a student is shown and graded on is unchanged: the version as served, for as long as the served row exists. A version stays while any served row names it (the database refuses to delete it); a version of an item that no longer exists, because its owner's account was purged, leaves with `purge_soft_deleted` once no served row needs it. The range moves to 0112.
>
> **`draft-79` (2026-11-28) — 0111 adds NO personal-data column or table.** It scopes the last eleven policies (on `activities`, `activity_versions`, `assignments`, `assignment_students`, `class_activities` and `users`) to signed-in users, as 0109 did for four other tables; who can read what is unchanged (anon never could). The range moves to 0111.
>
> **`draft-78` (2026-11-28) — 0110 adds NO personal-data column or table.** `activities.updated_at` (already mapped: when a teacher's activity last changed) is now stamped by the server's clock instead of the browser's. The range moves to 0110.
>
> **`draft-77` (2026-11-28) — 0109 adds NO personal-data column or table.** It pins four functions' `search_path` and scopes the ten policies on `class_members`, `classes`, `section_checks` and `submissions` to signed-in users; who can read what is unchanged (anon never could). The range moves to 0109.
>
> **`draft-76` (2026-11-28) — 0108 adds NO personal-data column or table.** It restates three teacher reads (`class_progress`, `activity_progress`, `mixed_who_first`) to cost less; what each returns, and to whom, is unchanged. The range moves to 0108.
>
> **`draft-75` (2026-11-27) — 0107 adds TEACHER personal data: the error log.** `client_errors` holds one row each time something fails on a TEACHER's screen (a load fails or is refused, a page crashes, an error nothing caught): which teacher, the page's route PATTERN (ids replaced with `:id`, no query string), the build, the kind of failure, which load or database function failed, and the error's message cut to 300 characters. **No student writes or appears in it**: the app sends nothing from a student's page and the one writer, `report_client_error`, refuses any account that is not a teacher. The message is the one column to watch: an error message can in principle quote an input, which is why it is cut to 300 characters and kept 30 days. No client can read the table; the author reads it. Kept **30 days**, by `prune_client_errors` (0107), **scheduled by the migration** (nightly, 03:55 UTC; author's yes 2026-11-27, docs/design/shared-data-loading.md decision 10). Removed with the teacher's account (CASCADE). The range moves to 0107.
>
> **`draft-74` (2026-11-26) — 0106 adds no table or column.** It adds seven read wrappers (`*_json`) that return the Activity Bank, a student's class list and Home status, a class roster, a DoL's passes and Recently deleted (classes and activities) as one jsonb value each instead of a row set (a row set is cut at 1,000 rows). The fields and who may read them are unchanged; the inner functions keep every gate. The range moves to 0106.
>
> **`draft-73` (2026-11-26) — 0105 adds no table or column.** It adds 21 indexes under foreign keys that had none or only a partial one (code review D6), so deletes stop scanning whole tables. No field, reader or retention changes. The range moves to 0105.
>
> **`draft-72` (2026-11-26) — 0104 adds no table or column.** It adds two read wrappers, `grading_queue` and `grade_suggestions`, that return the grading queue and its AI suggestions to the same teacher as one jsonb value instead of a row set (a row set was cut at 1,000 rows). The fields and who may read them are unchanged; the inner functions keep every gate. The range moves to 0104.
>
> **`draft-71` (2026-11-20) — 0103 adds no table or column: the last IP hashes are cleared.** Seven `audit_log` rows (`submission.create`, 2026-06-16 to 2026-07-29, from the anonymous ingest path 0029 removed) still carried an `ip_hash`; 0103 sets every one to NULL. The rows stay for their 2-year window. Nothing writes the column any more (verify-0103 checks that no function names it), so it is empty for good. The range moves to 0103.
>
> **`draft-70` (2026-11-20) — 0102 adds no table or column: a teacher's class GRADEBOOK file.** A new teacher-only read, `class_gradebook` (`is_class_teacher`; live roster × the class's activities), returns per student the totals of RELEASED hand grades, DoL passes that have a check on the class's activity, pooled graded practice scores, and the roster's **emails**; the class progress page turns it, with the grid it already loads, into a CSV the teacher **downloads to their own computer** (docs/design/gradebook-export.md). The download is not new (E-1, 2026-11-13, carried names and auto-marked percents) but was never recorded here: it is now a row in Flows. **From the moment it is downloaded, that copy is outside this platform's retention and deletion**, held under the school's own policy; counsel question Q15 (DRAFT) asks whether that needs more than this note. The range moves to 0102.
>
> **`draft-69` (2026-11-20) — 0101 adds no table or column:** it removes PUBLIC's EXECUTE on two trigger functions (`mixed_session_items_position`, `users_photo_pilot_guard`). Nothing that runs changes. The range moves to 0101.
>
> **`draft-68` (2026-11-20) — 0100 adds no table or column: a client can no longer UPDATE `users`.** The `users_update_self` policy is dropped and the client UPDATE grant revoked, so a student's or teacher's own row (name, email, deletion date, educator attestation, caps exemption, timezone) changes only through the platform's audited server functions (`set_public_name`, `set_my_timezone`, sign-up and join). Before 0100 a client update already failed, on a policy error; the ruling makes the refusal deliberate. Reads are unchanged: each user still sees only their own row. The range moves to 0100.
>
> **`draft-67` (2026-11-19) — 0099 adds `users.photo_pilot`: photo answers are for PILOT teachers only.** A per-teacher flag, off by default, set by the author in SQL and not client-writable. Students may add a photo only to an activity whose owner is a pilot teacher, and only while the global switch is on (`photos_allowed_for`, asked by every gate). It holds no personal data of its own; it narrows who can collect the photos this map already lists. Ruled 2026-11-19: the author's local teachers first.
>
> **`draft-66` (2026-11-19) — 0098 adds no table or column: a teacher sees their OWN photo storage.** `my_work_photo_usage()` returns, for the caller's own activities only, how many photos students stored (reservations never uploaded are not counted), how many a check handed in, and their total size (from Storage's own metadata). Counts and bytes only: no photo, student or activity is named. Shown as one line on My classes, and only once a photo exists.
>
> **`draft-65` (2026-11-19) — 0097 adds no table or column and changes no data flow.** It only changes what the teacher's "to grade" counts and the Responses queue list: a photo question a student's check left empty is not counted while photo answers are off, except in a DoL section (`hand_grade_owed`). `class_student_work` also returns whether photo answers are on (`photos_on`, a platform setting, not personal data).
>
> **`draft-64` (2026-11-19) — 0096 adds no table or column: the teacher GRADES photos (media submissions slice 3).** A photo of working joins the hand-graded types (`is_manually_graded_type`), so it reaches the Responses queue (`list_grading_queue` now returns the photo **ids** a check handed in, `response_photos`) and the class-progress "to grade" counts. The teacher sees the photos through 10-minute signed URLs, as before only for photos a check handed in and only while their bytes are the handed-in ones; a new read, `work_photo_states`, tells the activity's editor only WHETHER each photo can be shown (removed, or changed after hand-in) and nothing more. **Releasing a grade now starts the photo's 30-day clock** (`release_check_grades` sets `keep_until` to at most release + 30 days), the retention ruling MS-10 that draft-60 promised. Teacher reads of a photo are still not audited (counsel Q14(c)). The AI grading claim still selects text answers only: no photo is sent to the grading worker. The range moves to 0096.
>
> **`draft-63` (2026-11-18) — 0095 adds `photo_handoffs` and a SECOND upload path, from a phone with no sign-in (media submissions slice 2c, §4.1).** A student on a Chromebook presses "Use my phone"; the Chromebook shows a QR code holding a random 43-character code in the URL **fragment** (never sent to a server as part of a URL); a phone opens it, photographs the working, and posts the photo to the `photo-handoff` Edge Function, which runs with **no sign-in** (`verify_jwt = false`, author-ruled MS-24). The code is the only credential: it can upload at most the question's remaining photo slots, into **one question of one student**, for **10 minutes** or until the Chromebook closes its panel, and it can read nothing (the phone is shown the activity's title and the question's prompt, never the student). It is refused in a quiz or an exam. `photo_handoffs` holds who, which activity, version and question, the code's **sha256** (never the code), the slots left, the ids of the photos that arrived, and the times; it is **deleted within 2 days** (the first nightly run more than a day after it expires). A phone's photo is an ordinary `work_photos` row with `source = 'handoff'`, under the same gate, caps and retention as a device photo. **The function strips every metadata segment (EXIF, GPS, XMP, ICC, IPTC, comments, anything after the image's end) from the JPEG on the server**, across the whole file including between scans, and refuses a file that is not a real image, before it is stored — so on this path a photo never keeps its metadata even if the phone's page was bypassed. Counsel **Q14(f)** asks whether a no-sign-in upload bound to such a code is acceptable, including for under-13 classes. The range moves to 0095.
>
> **`draft-62` (2026-11-18) — no migration: a photo can WAIT ON THE DEVICE (media submissions slice 2b).** A photo a student takes is kept in the browser's IndexedDB (`activity-viewer:photos`) until it reaches Storage, so a photo taken with no connection uploads by itself later. It is the re-encoded JPEG only (no EXIF, no GPS), keyed to the student's uid, and **deleted the moment the upload succeeds** — not when the check succeeds — so the least possible photo sits on a shared device. Sign-out (`signOutEverything`) deletes the whole database before the session ends, and warns first ("1 photo hasn't uploaded yet. Signing out will delete it."); the boot sweep deletes any other student's entries and any entry nothing still references. The browser-storage row below gains it. Counsel Q14(a) asks about a photo waiting on a shared device.
>
> **`draft-61` (2026-11-18) — 0094 adds no table or column: a check now HANDS IN a photo.** A trigger on `section_checks` validates the photo ids a check's `responses.photos` names (the student's own, this activity and question, uploaded, photo answers on) and, on a photo's first hand-in, sets `work_photos.attached_at` and moves `keep_until` from 7 days to the school-year ceiling (with a 30-day floor, so a photo handed in after its class's year-end is never removed before the teacher sees it). `section_checks.responses` therefore now carries **photo ids** (never bytes, paths or file names; a client's extra fields are dropped), and a photo removed by retention stays named there as `{id, removed: true}`. `work_photos` gains `attached_object_version` (the Storage object's version at hand-in, no personal data): the teacher's read requires the live object still to carry it, so bytes a student replaces after hand-in never reach the teacher. Two student reads: `photo_answers_on()` (the switch, for display) and `discard_work_photo(id)`, which deletes the caller's own photo that no check has handed in (its bytes are queued as before). Still no photo can exist while `photo_clearance` is off. The range moves to 0094.
>
> **`draft-60` (2026-11-18) — 0093 adds a NEW CLASS of student personal data: photos of students' handwritten working** (docs/design/media-submissions.md, ruled 2026-11-18). **No photo can exist yet**: `photo_clearance` ships OFF, and the reservation refuses while it is off (verify-0093 fails if the switch is on). What the migration adds: a **private** Storage bucket, `student-work` (JPEG only, at most 1.5 MB, enforced by the bucket. The app's own client re-encodes every photo, which strips EXIF and GPS location; this is a client step, so a photo sent to the Storage API by other means keeps whatever metadata it carried, though only into the student's own reserved slot); `work_photos`, one row per photo (whose, which activity, version and question, when, whether a check handed it in, and when it is removed); and `work_photo_deletions`, a queue of object keys whose bytes the `sweep-work-photos` Edge Function still has to remove through the Storage API. A key embeds the student's uuid. Only the student and, once a check attaches a photo, the activity's owner can read it (`can_edit_activity`, never `can_read_activity`); nothing is public, and no client can read or write the tables. Kept **at most 30 days after the grade is released** (school year + 30 days, at most 400, if never released; unattached uploads 7 days); the sweep that enforces it ships dry-run and UNSCHEDULED, and is armed before the switch goes on. Counsel question **Q14** (DRAFT) covers it. `photo_clearance` names no person. The Systems table gains a Supabase Storage row (and the R2 row's "serves no object storage" is corrected). The range moves to 0093.
>
> **`draft-59` (2026-11-18) — 0092 adds NO personal data.** Four reads change or arrive for the review period's screens: `class_plan`, `class_today` and `mixed_class_summary` gain review fields about the class, and `review_preview` returns counts and chain ids, never a student. No table, column or grant. The range moves to 0092 on that basis.

> **`draft-58` (2026-11-18) — 0091 adds NO new store of personal data: the review period's scheduler half** (docs/design/review-period.md). `class_period_reviews` (a review placed on a class's day: the date, the focus chains, a double flag) names no person; who placed it is a `class.update` row in `audit_log` (ops `review_set`, `review_remove`). `classes.period_minutes` is about the class (op `period_minutes`). Three columns join rows this map already covers: `mixed_sessions.review` (a review session), `mixed_session_items.position` and `.retry_of` (serving order; a re-try of an item answered wrong) and `mixed_attempts.retry` (an answer to a re-try). They are flags and an order on the student's existing mixed-practice rows, kept and pruned with them (`prune_mixed_practice`, still NOT ARMED). The range moves to 0091 on that basis.

> **`draft-57` (2026-11-17) — no schema change: the help-request cleanup is ARMED** (author's yes). `prune_help_requests(false)` runs nightly at 03:45 UTC; its audit row holds counts per class and names no student. The range stays 0090.
>
> **`draft-56` (2026-11-16) — 0090 adds STUDENT-DERIVED personal data: help requests.** `help_requests` holds one row per class each time a student presses "Ask my teacher" inside an activity: who asked, which class, activity, version and section, when, when it lapses (the end of the class's day), and when and by whom it ended (the student withdrew it, or a teacher marked it Done, naming that teacher). It holds **no free text** (docs/design/ask-my-teacher.md ST-1). Only the class's teacher sees it, on Class Progress, while it is open. No client can read or write the table; every path is a DEFINER function. Kept **30 days**, by `prune_help_requests` (0090), BUILT but NOT ARMED. Removed with the student's account (CASCADE); the teacher column goes NULL if the teacher's account is purged. `classes.help_requests_on` (the teacher's switch) is about the class, never a person; who changed it is a `class.update` row (op `set_help`). The range moves to 0090.
>
> **`draft-55` (2026-11-15) — 0089 adds NO personal data.** It adds `move_class_member`, a teacher-only DEFINER function that moves a student between two of the SAME teacher's classes: it sets `removed_at` on one `class_members` row and adds or reactivates another (both documented below), and writes a `class.update` row in `audit_log` (op `move_member`, naming the student and both classes). No new column or table; a student's checks carry no class and are untouched. docs/design/schema-shortlist.md S5. The range moves to 0089 on that basis.
>
> **`draft-54` (2026-11-13) — 0088 adds NO personal data.** It adds `activities.minutes` (about how long an activity takes: about content, never a person), lets a teacher plan `class_period_items` on later days and keeps the latest past day instead of none (still no column names a person; who planned, moved or reordered is a `class.update` row in `audit_log`), and gives `users.timezone` (0036, documented below) its first write path, `set_my_timezone`, a teacher-only DEFINER function whose `user.update` audit row records that the zone changed but not the zone. docs/design/period-planner.md. The range moves to 0088 on that basis.
>
> **`draft-53` (2026-11-13) — 0087 adds NO personal data.** It adds `class_activities.due_on`, a due DATE on a class's activity (docs/design/due-dates.md): about the class, never a person, and it locks nothing. Who set it is a `class.update` row (`op: set_due`, old and new date) in the existing `audit_log` (actor = the teacher). `list_class_activities` returns the date and the class's local today to the class's own students; `class_local_date` gives a class's today to its teacher or students. The range moves to 0087 on that basis.
>
> **`draft-52` (2026-11-13) — 0086 adds NO personal data.** It adds `restore_class` (a soft-deleted class comes back as it was: same roster, activities and join code — no new data, and none is copied; once the disarmed practice prunes are armed, a class restored more than 30 days after deletion comes back without its number-facts and mixed-practice data) and two owner-scoped reads of the teacher's own deleted classes and activities (names and titles only). One new audit action, `class.restore`, in the existing `audit_log` (actor = the teacher). The range moves to 0086 on that basis.
>
> **`draft-51` (2026-11-12) — 0085 adds NO personal data.** service_role gains insert and update on the curriculum misconception list (which live already had through hosted default privileges). The range moves to 0085 on that basis.
>
> **`draft-50` (2026-11-09) — 0084 adds NO personal data.** One limit in one teacher write changes from two to six. The range moves to 0084 on that basis.
>
> **`draft-49` (2026-11-05) — 0083 adds NO personal data.** A curriculum table of period shapes passes through to one teacher read; no table or column. The range moves to 0083 on that basis.
>
> **`draft-48` (2026-11-04) — 0082 adds NO personal data.** `class_period_items` says which activities a class picked for a day. No column names a person, and who picked goes to `audit_log` under the existing `class.update` action.
>
> **`draft-47` (2026-11-04) — 0081 adds one STUDENT-DERIVED flag to existing rows.** `early` on `mixed_session_items` and `mixed_attempts` says a question was served before its skill was due. It's kept and deleted with the row it sits on, so the retention policy doesn't change.
>
> **`draft-46` (2026-11-03) — 0080 adds NO personal data.** A deleter for `video_pause_tries` (30 days after the first answer, author ruling), dry-run by default and unscheduled. Its audit row holds counts per activity and names no student.
>
> **`draft-45` (2026-11-03) — 0079 adds STUDENT-DERIVED personal data: a clip's first tries.** `video_pause_tries` holds one row per student per faded block a catch-up clip stopped at: whether the first answer was right, how many tries, and the skill. It holds no typed answer, and there is no watch log, but a row does show that the student reached that pause. No row can exist while `video_clearance` is off, because a student gets no pause check until then. It feeds the struggling rule through `mixed_recent`, so "Getting stuck" and "Keep practising" can reflect it. Removed with the account (CASCADE). No client can read or write it; only the service role writes it.
>
> **`draft-44` (2026-11-02) — 0078 adds NO personal data.** One setting (`video_clearance`) and one read of a clip's URL; no column names a person and nothing is logged about who asked. A clip's third-party host is not named here yet, because no student can reach one until the VP-8 checklist is done, and that checklist includes naming it.
>
> **`draft-43` (2026-11-02) — 0077 adds NO personal data.** It changes which questions targeted practice picks, and adds one internal row-draw function; no table or column. The range moves to 0077 on that basis.
>
> **`draft-42` (2026-11-02) — 0076 adds NO personal data.** A fix to one internal rule function; no table or column. The range moves to 0076 on that basis.
>
> **`draft-41` (2026-11-02) — 0075 adds NO personal data.** Two teacher reads stop counting a DoL's optional written explanation as marking owed. Same rows, same callers; no table or column. The range moves to 0075 on that basis.
>
> **`draft-40` (2026-11-01) — 0074 adds one TEACHER-keyed table, no student data.** `tracker_wording` holds a teacher's own wording for a row of the student unit tracker (curriculum D67), keyed by teacher and skill. No client role can read it; a student sees only their class teacher's wording through a function that checks membership. Removed with the teacher's account. The tracker's student statuses are worked out on each read from rows already listed here (`section_checks`, `dol_pass`, `mixed_attempts`); nothing new is stored about students. The range moves to 0074 on that basis.
>
> **`draft-39` (2026-10-30) — 0073 adds NO personal data.** It lets the mirrored mixed-practice settings carry one more curriculum number, `dol_practice_items` (how many questions targeted practice serves between DoL tries), and has `start_dol_practice` read it. No table, column or grant changes. The range moves to 0073 on that basis.
>
> **`draft-38` (2026-10-30) — 0072 adds STUDENT-DERIVED personal data: targeted practice between the end-of-lesson check's two tries.** Curriculum D65 slice 2. After a first DoL try that did not pass, a student may practise 4 questions on the skill from the curriculum's ratified bank, chosen by the misconceptions the first try showed. Three new tables, each with a `student_id`: `dol_practice_sessions` (one per student per DoL version: the activity, the skill, how many questions, when started and finished), `dol_practice_items` (the exact questions served with their numbers — curriculum content, answer-key class, no answer of the student's) and `dol_practice_attempts` (one per question: the answer, whether it was right, whether it was skipped). No client role can read them; every access is a function that takes the student from the signed-in session. They are never scored, never shown to the teacher, and never read by mixed practice. Kept for the account's lifetime and removed with the account (the `users` cascade), like `dol_pass`. The range moves to 0072 on that basis.
>
> **`draft-37` (2026-10-25) — 0071 adds NO personal data.** It changes how one teacher-only read (`mixed_who_first`, "Who to see first") counts a repeated misconception: across a student's skills rather than within one. It reads the same `mixed_attempts.misconception_ids` already mapped at 0067, and stores nothing new. The range moves to 0071 on that basis.
>
> **`draft-36` (2026-10-25) — 0069 adds NO personal data; 0070 adds STUDENT-DERIVED personal data: a per-skill "DoL passed" record.** 0069 only narrows what one mixed-practice function returns (less, never more). 0070 (curriculum D65, the end-of-lesson check's one retake) adds `dol_pass`: one row per student per skill they have passed — which activity, version and check it came from, whether the server marked it (the key item right) or a teacher ticked it, who ticked it and when. A student reads their own rows; teachers read them only for their own activities' students (`dol_pass_status`). It is used to unlock harder practice items for that skill (D66) and to show "Passed". A retake writes a SECOND `section_checks` row for the same section, the same kind of data `free` mode already stores without limit, so it adds no category. `skill_part_count` (the curriculum's part counts) and `practice_item.tier` (a template's D/C/P/E level) identify no one. The range moves to 0070 on that basis.
>
> **`draft-35` (2026-10-23) — 0068 adds NO personal-data column.** It adds `skill_label` (the curriculum's skill names, public curriculum text) and teacher-only reads over rows already listed here: the class teacher's "Who to see first" list (students who practised today and are getting stuck on a skill, or show the same misconception on two of their last five tries on one skill, or need a number-facts strategy), a drawer with one student's last 10 mixed-practice tries in the class, and the existing per-skill and per-student views with skill names. Names are fetched only when the teacher opens a list. Nothing new is stored; retention is unchanged. The range moves to 0068 on that basis.
>
> **`draft-34` (2026-10-23) — 0067 adds STUDENT-DERIVED personal data: which misconceptions a mixed-practice answer showed.** One new column, `mixed_attempts.misconception_ids`: the curriculum's misconception tags (`mis.*`, e.g. "adds instead of scaling") that the grader matched to a WRONG first try, the same tags a section check's verdicts already carry. It is worked out by the database from the verdicts stored on the same row and is never sent separately; a right try or a skip carries none. It feeds the class teacher's "Who to see first" list (the same misconception on two of a student's last five tries; slice 4, not built yet). Same row, same window, same (disarmed) prune and purge as the rest of `mixed_attempts`. A new index on (class, day) holds no data. The range moves to 0067 on that basis.
>
> **`draft-33` (2026-10-20) — 0066 adds STUDENT-DERIVED personal data: mixed practice** (short practice questions on skills a student has already been taught, drawn from the curriculum's ratified practice banks, while the teacher has it switched on). Three new tables, all with a `student_id`: `mixed_sessions` (one per student per session: the day, the settings in force, whether the teacher records a practice score, and the score — right, answered, planned), `mixed_attempts` (one per question: the answer the student gave, whether it was right, whether they skipped it) and `mixed_session_items` (the exact question served, with its numbers — curriculum content copied at the start of a session so the answer key cannot change under a student; it holds no answer of the student's). All three are locked like the daily practice's: no client role can read or write them, every access goes through functions that take the student from the signed-in session, and the class teacher's reads return counts per skill, with names only behind a separate read. A student's progress through the skills is NOT stored: it is worked out from the attempts each time. `activities.primary_skill` (the skill an activity teaches, from the catalogue file), `classes.mixed_on_at` / `mixed_items_per_session` / `mixed_graded` (the teacher's switch and settings) and `mixed_settings_revision` (curriculum settings) identify no one. The removal job (`prune_mixed_practice`) is BUILT and NOT ARMED; the purge job deletes all three tables' rows explicitly and counted. Rows below. The range moves to 0066 on that basis.
>
> **`draft-32` (2026-10-18) — 0065 adds NO personal data.** The number-facts judging function takes an optional student, so a student's own practice reads judge only that student's answers instead of the whole class's. Same callers, same results (verify-0065), no table or column. The range moves to 0065 on that basis.
>
> **`draft-31` (2026-10-18) — 0064 adds NO personal data.** It rewrites five existing reads to do less work (the student's best practice score, the class progress grid, one activity's progress, the misconceptions panel, activity analytics) and adds two indexes on `section_checks`. Each read returns exactly what it returned before, to the same callers (verify-0064, and the agreement rows of verify-0050/0061/0036). The range moves to 0064 on that basis.
>
> **`draft-30` (2026-10-18) — 0063 adds NO personal data.** `iana_zone_names` holds the timezone database's zone names (seeded from `pg_timezone_names`), so checking a teacher's stored zone is a table lookup instead of an ~820 ms scan. It references no person; the three re-created functions (`fact_class_zone`, `users_timezone_guard`, `recompute_check_rollup_days`) read and write exactly what they did before. The range moves to 0063 on that basis.
>
> **`draft-29` (2026-10-18) — 0062 adds no table or column: the class progress reads also show a student's FIRST attempt.** `activity_first_tries` counts what rostered students answered on their first check of each section (and lists who), and `class_student_work` returns that first attempt beside the latest. Same scope as draft-28 (live roster × assigned activity, verify-0062). Nothing is written. The range moves to 0062 on that basis.
>
> **`draft-28` (2026-10-17) — 0061 adds no table or column: a new teacher READ path to rostered students' checked work.** Four SECURITY DEFINER reads (`class_progress`, `activity_progress`, `class_student_work`, `class_misconceptions`) give a class's teacher their students' check statuses, scores, latest answers and verdicts, and the misconception tags the grader attached. Every one is scoped to the LIVE roster of a class the caller teaches × the activities assigned to that class — never to activity ownership, so a student who checked the teacher's activity outside any of their classes, or who was removed from the class, never appears (verify-0061). Students are named as on the facts pages (display name, else email); the page has a Hide names switch. Nothing is written. The range moves to 0061 on that basis.
>
> **`draft-27` (2026-10-15) — 0060 adds no table or column: two read functions over `section_checks` that return a student their OWN rows only.** `my_checked_section_ids(version)` (distinct section ids) and `my_latest_checks(version, sections)` (the latest attempt per section, responses + verdicts) are SECURITY DEFINER reads filtered on `auth.uid()` in the SQL, so a class teacher's token gets only the teacher's own rows even though the teacher RLS policy could read the students' (verify-0060 B4). They replace a table select that could be silently truncated at the API row cap. The range moves to 0060 on that basis.
>
> **`draft-26` (2026-10-15) — 0059 adds no personal-data column and gives a student a read of their OWN work.** `section_checks.section_total` is a count of sections in the published version that was checked (a property of the document, not of the student), written by check-activity. `my_activity_progress()` is a SECURITY DEFINER read scoped to `auth.uid()`: per activity on the caller's live classes, how many sections THEY have checked, whether an older version has their checks, and whether a grade on their own work has been released. It reads no other student's rows and returns no teacher identity. Check-activity's new read-only restore mode returns the caller's own stored answers and verdicts back to them (no new storage; solutions are recomputed, never stored). The range moves to 0059 on that basis.
>
> **`draft-25` (2026-10-12) — 0058 adds one TEACHER-keyed table, no student data.** `practice_item` mirrors the practice-bank items in the catalogue's `banks/` folder (each template's content, its seeded-value table, and its draft/ratified status), keyed to the owning teacher (`owner_id`), like the glossary and the hook store. Only the batch importer writes it, through `sync_practice_items`; only the OWNER reads it (one owner-scoped SELECT policy). Its content is answer-key class, and nothing serves it to students yet. The range moves to 0058 on that basis.
>
> **`draft-24` (2026-10-08) — 0057 adds two TEACHER-keyed tables, no student data.** `chain_hook` mirrors the curriculum's chain hook pools (a hook's prompt and its teacher note) keyed to the owning teacher (`owner_id`), like the glossary; only the batch importer writes it, and only TEACHERS read it, through `my_chain_hooks` (a Bank copier reads the original's pool; students never). `class_hook_use` records which hook a class has heard and on what date (`used_on`), with the teacher who marked it (`marked_by`): teacher planning state, read and written only by the class's teacher. The migration also stops client roles from writing an activity's copy provenance (`copied_from_*`), which changes no data. The range moves to 0057 on that basis.
>
> **`draft-23` (2026-10-08) — 0056 adds NO personal data.** It changes only the ORDER in which `list_bank` returns rows (teaching order). The range moves to 0056 on that basis.
>
> **`draft-22` (2026-10-07) — 0055 adds a NEW RECIPIENT for a teacher's
> name, opt-in only.** `users.name_opt_in_at` (when the teacher chose to be
> named) is added. A teacher who opts in via `set_public_name` has their
> `users.display_name` shown to OTHER SIGNED-IN TEACHERS on the activities they
> list in the Activity Bank (`list_bank.author_name`). Without the opt-in,
> nothing is shown — even when `display_name` holds a Google-supplied name.
> Email-shaped names are refused (0021's rule). Opting out (an empty name)
> clears the opt-in; the next `list_bank` read shows no name. Students: no
> change. The range moves to 0055 on that basis.
>
> **`draft-21` (2026-10-07) — 0054 adds NO personal data.** The Activity
> Bank (docs/design/activity-bank.md): two provenance columns on
> `activities` (`copied_from_activity_id`, `copied_from_version_id`) that
> point at activities and versions, never at people, and three new audit
> actions (`activity.bank_list` / `bank_unlist` / `bank_copy`) carrying the
> actor exactly as every other audit row does. A copy is a TEACHER's activity
> (authored content, no student data); no student-derived row is copied,
> shared or newly readable. The range moves to 0054 on that basis.
>
> **`draft-20` (2026-10-06) — 0053 adds NO personal data.** One new column,
> `classes.includes_under_13`: which of two age statements the class's
> teacher confirmed (every student is 13 or older; or the class includes
> students under 13 and the school has authorized their use). It is a
> statement about a CLASS, made by its teacher. **No student's age or
> birthdate is asked, stored or inferred**, and nothing in the product
> behaves differently because of it (author ruling U-3). It does change who
> the students in the other rows of this map may be: from this version a
> class may include students under 13. The same data is collected for them,
> for the same purposes and the same time. The range moves to 0053 on that
> basis.
>
> **`draft-19` (2026-10-06) — 0052 adds NO personal data and no column.** A
> one-off correction of a date on existing rows: number-facts checks opened
> before classes had a school-year end now take their class's end date + 30
> days where that is EARLIER than the 400-day backstop they were given. It
> only ever shortens how long students' answers and timings are kept, and it
> deletes nothing. The range moves to 0052 on that basis.
>
> **`draft-18` (2026-10-06) — 0051 adds NO personal data and no column.** It
> adds one read function for the class's own teacher: how many students
> practised, and each student's days practised and how many fact families
> are in each state (strategy first, practising, fluent). Everything in it is
> worked out from the rows 0050 stores; nothing new is stored. No times, no
> rates and no ranking are returned. The range moves to 0051 on that basis.
> One new READER of existing data, stated for completeness: a student's own
> Home page now reads whether their class has the practice switched on
> (`classes.fact_sprint_on_at`) and the class's join code, both of which a
> member could already read.
>
> **`draft-17` (2026-10-06) — 0050 ADDS student-derived personal data: the
> daily number-facts practice.** It is the same KIND of data as 0045's timed
> check (per fact: what was typed, right or wrong, the response time in
> milliseconds; per session: a typing-speed baseline), but collected in a
> short session a student may do EVERY SCHOOL DAY while their teacher has the
> practice switched on, instead of once. Two new tables, `sprint_sessions`
> and `sprint_attempts`, both with a `student_id`; rows are in the table
> below. Both are locked the same way as 0045's: no client role can read or
> write them, and every access goes through functions that take the student
> from the signed-in session. A student's progress (which facts are learned,
> which fact families need a strategy) is NOT stored anywhere: it is worked
> out from these rows each time, and disappears with them. Nothing is kept
> past the school year (author ruling SP-3). `classes.fact_sprint_on_at`
> (when the teacher switched the practice on) identifies no one. The purge
> job deletes both tables' rows explicitly and counted; the DISARMED prune
> (0048) now covers them too. The range moves to 0050 on that basis.
>
> **`draft-16` (2026-10-06) — 0049 adds NO personal data.** It adds one
> column to `fact_scope_revision` (curriculum content: seven settings for the
> daily number-facts practice, such as its length in minutes and its review
> intervals) and re-creates the function that mirrors the registry. No table
> of student data changes. The range moves to 0049 on that basis.
>
> **`draft-15` (2026-10-06) — 0048 adds NO personal-data column; it builds
> the removal mechanism for timed number-facts data, DISARMED.** New columns:
> `classes.school_year_ends_on` (a date the teacher gives for the class),
> `class_probes.keep_until` and `class_probes.pruned_at` (dates on a check).
> None identifies a person. New function `prune_fact_practice`: it removes a
> check's `practice_sessions` and `fact_attempts` once the check's
> `keep_until` has passed (the class's school-year end + 30 days, at most 400
> days after the check opened) or 30 days after its class was deleted. It is
> dry-run by default, service-role only and **not scheduled**, so today it
> deletes nothing; retention-policy.md → Mechanics says what arming needs.
> The retention cells of the three practice rows below changed. The range
> moves to 0048 on that basis.
>
> **`draft-14` (2026-10-05) — 0047 adds NO personal data.** It lets a long
> number-facts check run in two parts with a break between. It adds four
> columns to `fact_scope_revision` (curriculum content: two settings and the
> lists of related fact families) and re-creates five functions. No table of
> student data changes shape; a student's attempts are stored exactly as
> before. The range moves to 0047 on that basis.
>
> **`draft-13` (2026-10-05) — 0046 adds NO personal data and no column.** It
> re-creates one function (`fact_probe_stat`) so the teacher's reading of the
> number-facts check is per FACT FAMILY for each student (fluent / slow /
> needs strategy, each from that family's own questions) instead of one label
> per student. Same stored rows, same readers (the class's teacher only), a
> finer derived reading. The range moves to 0046 on that basis.
>
> **`draft-12` (2026-10-05) — 0045 ADDS student-derived personal data: a
> timed number-facts check.** The practice-blocks slice
> (docs/design/practice-blocks.md, slice 1) adds three tables. A teacher
> opens a short number-facts check for a class ("Number facts snapshot");
> each student answers 40–65 number facts ("7 × 8") while the platform
> records, per fact, **what they typed, whether it was right, whether they
> skipped it, and how long it took in milliseconds**, plus a per-student
> **typing-speed baseline** (milliseconds per keystroke, from a short
> copy-typing warm-up) used to separate recall time from typing time. This is
> the first data in the platform that measures HOW FAST a student responds,
> not only what they answered. What it is used for: a class-level reading
> ("is this class's fact recall below a floor?") and a per-student reading for
> the class's own teacher (fluent / right but slow / needs strategy work). It
> is **not a grade**, is shown to no other student, and is never used for
> anything outside the class. Timing and input method are reported by the
> student's browser and are unverifiable; correctness is derived by the
> server. Students have NO direct read of any of the three tables; a student
> reads only their own item list and their own counts through one function,
> and never the class result. The class verdict stored at close
> (`class_probes.snapshot`) holds counts and a median only, no student
> identity. **A public demo page (`/facts/demo`) runs the same exercise with
> NO account and stores and transmits nothing** — it is reachable by anyone,
> including a child under 13, which counsel question Q11 asks about. The
> nightly purge (`purge_soft_deleted`) was re-created to delete this data
> explicitly, and count it, for an explicitly-deleted account and for a
> dormant student. The range moves to 0045 on that basis.
>
> **`draft-11` (2026-10-04) — 0044 adds NO personal data of any kind.**
> The fact-scope mirror (docs/design/practice-blocks.md, D43 ER-13) adds
> `fact_scope_revision`, `fact_scope_family` and `fact_scope_fact`: the
> curriculum side's number-fact registry (fact families, their criteria and
> the expanded facts with display and spoken strings), mirrored by the batch
> importer. It is curriculum CONTENT, global rather than owner-keyed, and has
> no person reference at all — no owner, author or student column. No client
> role can read it; only the slice-1 probe functions (0045) will. **The
> probe's own tables (0045) DO hold student-derived data (response times,
> typed answers) and move this map and the retention policy in their own
> commit.** The range moves to 0044 on that basis.
>
> **`draft-10` (2026-09-27) — 0043 adds NO student data.** The glossary
> slice (docs/design/glossary.md) adds `glossary_entry`: a course's defined
> words, their US display variants and definition bodies, mirrored from the
> curriculum side's glossary file by the batch importer. It is curriculum
> CONTENT; its one person reference is `owner_id`, the teacher whose catalogue
> the vocabulary belongs to — mapped below alongside `activities.owner_id`.
> Students read it only through `glossary_for_activity`, gated on the same
> predicate as `get_published_activity` (signed in + published), so what a
> student learns is course vocabulary the teacher already publishes. No read
> is logged. The range moves to 0043 on that basis.
>
> **`draft-9` (2026-09-25) — 0042 ADDS personal data, and a processing
> posture worth stating precisely.** The AI-grading-assist slice
> (docs/design/ai-grading-assist.md, D1–D14 + review rulings) adds
> `check_grade_suggestions`: machine-drafted rubric scores, feedback text and
> misconception observations ABOUT a student's response, plus an `md5` of the
> response text itself (`source_text_hash`) — student-derived rows, mapped
> below. **Processing is ON-DEVICE for the pilot (D10):** the drafts are
> produced by a local model on the author's own machine, pulled through an
> authenticated, owner-gated RPC — no third-party processor exists in this
> slice, so the pilot's footprint is a data-map row, not a vendor agreement.
> The `platform_api` provider value (a hosted third-party processor) is
> **structurally unreachable** — per-teacher `grading_settings.provider`
> defaults `off`, no UI can set `platform_api`, and the design names this
> document's extension (plus hosted-model validation) as BLOCKING
> prerequisites for that flip. One ruling is pre-made for that day, recorded
> now (EH-14): under `platform_api` the claim EXCLUDES non-roster students'
> checks — link-share discovery puts strangers' work in a teacher's queue,
> and the teacher's opt-in cannot carry consent for them; anchor exemplars
> (other students' responses embedded in a grading prompt) are likewise named
> in-scope. Suggestions are DOUBLE-GATED away from students: a separate
> zero-policy table AND the release gate on `check_grades` — a student can
> never see a draft. Also added, holding NO personal data:
> `misconception_registry` (generated public documentation),
> `grading_platform_budget` and `grading_model_prices` (platform config), and
> three `audit_log` labels (`suggestion.claim/submit/reject` — actor +
> activity references, already governed by the audit_log row).
> `retention-policy.md` MOVES with this draft (draft-8): the new table rides
> the `section_checks` CASCADE, stated there explicitly. The range moves to
> 0042 on that basis.
>
> **`draft-8` (2026-08-26) — 0041 adds NO personal data.** The
> curriculum-alignment slice adds one column, `activities.source_key`: the
> author-minted permanent identity of a catalogue `.md` file
> (`act.rate.unit-rate`), plus a partial unique index on
> `(owner_id, source_key)`. It is activity metadata in exactly the sense
> `source_path` is — a name the author chose for a file in their own catalogue
> folder — so it does not match the person-column sweep, and `activities` was
> already mapped via `owner_id`. It is never shown to a student, never part of
> a URL, and never derived from anything about a person. `retention-policy.md`
> does not move (the 0038 / 0039 / 0040 precedent): no new table, no
> student-derived rows, and no change to what is retained or for how long.
> Stated explicitly rather than by silence, per 0027 / 0035 / 0038 / 0039 /
> 0040 — the range moves to 0041 on that basis.
>
> **`draft-7` (2026-08-24) — 0040 adds NO personal data, and no column at all.**
> The activity-flow-modes slice changes exactly one function, `record_check`:
> it grows a `p_locked` parameter (server-derived from the stored document's
> `meta.submissionMode`, never sent by the client) and refuses a SECOND check
> for a `(student, activity_version, section)` that already has one. No table,
> no column, no index, no new person reference, and no change to what
> `section_checks` stores — the refusal is a `raise exception`, and a refused
> check writes nothing at all, so the slice can only ever REDUCE the number of
> student-derived rows retained. `retention-policy.md` does not move either
> (the 0038/0039 precedent). Stated explicitly rather than by silence, per
> 0027 / 0035 / 0038 / 0039 — the range moves to 0040 on that basis.
>
> **`draft-6` (2026-08-21) — 0039 adds NO personal data.** The table-block
> slice's drift guard adds one column, `activities.source_fingerprint`: a
> sha256 of the activity's own `draft_content` as the batch importer last wrote
> it, used to tell an app-side edit from an untouched draft before the importer
> overwrites it. It is a hash of ACTIVITY CONTENT the author wrote, holds no
> person reference and no student-derived data, and is never read by the app or
> served to anyone. NULL for every activity not written by the importer. No new
> table, no new retention question, and no change to any existing row below —
> so `retention-policy.md` does not move either (the 0038 precedent). Stated
> explicitly rather than by silence, per 0027 / 0035 / 0038 — the range moves
> to 0039 on that basis.
>
> **`draft-5` (2026-08-20) — 0038 adds NO personal data.** The batch-importer
> slice adds one column, `activities.source_path`: the path of the `.md` file an
> activity was imported from, RELATIVE to the author's own catalogue folder
> (e.g. `unit-3/factoring-quadratics.md`). It describes a file on the teacher's
> own machine, not a person — the same character as `activities.slug`, which
> this doc has never listed for the same reason. It is NULL for every activity
> authored in the app, is never served to a student, and never appears in a URL
> (the share link is built from the activity id). No new table, no new person
> reference, no new retention question, and no change to any existing row below.
> Stated explicitly rather than by silence, per the 0027/0035 precedent — the
> range moves to 0038 on that basis.
>
> **`draft-4` (2026-08-18) — 0037 adds NO personal data.** The activity
> taxonomy slice adds `activities.tags` (text[]) and
> `activities.pedagogical_role` (enum), and makes `publish_activity` stamp the
> existing `activities.course`/`.unit` columns from the published snapshot.
> All four describe the ACTIVITY, never a person: they are curriculum labels
> an author types about their own worksheet. No new table, no new person
> reference, no new retention question, and no change to any existing row
> below. Stated explicitly rather than by silence, per the 0027/0035
> precedent — the range moves to 0037 on that basis.
>
> **`draft-3` (2026-08-17) closes the gap for 0030 and 0034–0036:**
> - **0034** replaced the never-used `grades` table with **`check_grades`** —
>   teacher feedback and per-criterion scores keyed to a *specific* check row.
>   `grades` was **DROPPED**; its row below is now a tombstone.
> - **0035** added no personal-data columns (a view over `section_checks`, a
>   watermark column on the job ledger, and a disarmed prune function).
> - **0036** adds **two `users` columns** (`timezone`, `rollup_rebuild_needed`)
>   and **two aggregate tables** that deliberately hold no student identifier
>   but DO outlive the student work they summarize — the subject of
>   `counsel-review-packet.md` **Q10**, and now a row in
>   [retention-policy.md](retention-policy.md).
> - **0030** (missed by `draft-2` entirely) added **`class_activities.added_by`**,
>   a teacher identifier.
>
> ⚠ **HOW THIS DRAFT WAS BUILT, because the method is the finding.** Earlier
> drafts were assembled by reading migration diffs, which is why 0030 went
> unnoticed for six migrations. `draft-3` instead **swept the live
> `information_schema` for every person-referencing column** and reconciled the
> result against this table. That found seven columns no draft had ever
> documented — including **`assignment_students.display_name`, a student-name
> column** in the dormant 0001-era assignment machinery (0 rows, no writer, but
> a document claiming to map "where every piece of personal data lives" should
> not have been silent about it). All seven are now in the table below. **Future
> regenerations should repeat the sweep, not the diff read.**
>
> ⚠ **Two live facts that changed since `draft-2`, both counsel-relevant:**
> (1) **a real student account now exists and it HAS a `display_name`** (Google
> `full_name`, stored 2026-08-16) — the first real person's name in this
> database; all three teacher rows remain NULL (verified 2026-08-17). (2) The
> join-class flow **has been executed by a real person**, which `draft-2`'s
> flow diagram said had never happened.
>
> ⚠ **This doc's `draft-2` stamp was not bumped when 0033's rows landed** (the
> failure this draft fixes). The doc-local version numbering (this file,
> retention-policy) is separate from the in-product `POLICY_VERSION`
> (`2026-08-15-draft-3`), and unifying the two is an open question for the
> counsel read — see `counsel-review-packet.md` Q8.
>
> Changes since `draft-1` (which mirrored 0001–0014): `section_checks` added
> (0020 — it, not `submissions`, is where student work lands in the new
> architecture); the **anonymous disclosure** of a teacher's display name
> documented for the first time; `users.display_name` semantics corrected for
> 0021. The first two were pre-existing gaps in draft-1, found while fixing
> the third.

## Systems

| System | Location | Holds personal data? |
|---|---|---|
| Supabase Postgres (project `dtqutpdplefmufrrakxs`) | ⟨AWS region — read off the Supabase dashboard⟩ | **Yes** — everything below |
| Supabase Auth (`auth.users`) | same | **Yes** — Google or Microsoft identity (email, name, provider ids) |
| ~~Cloudflare R2 (published HTML, fonts, graph-kit)~~ | ⚰ **GONE — bucket deleted at the D-13 teardown, 2026-08-15** | **No, and now moot.** Published pages held activity content only. The 283-object archive was taken as a local, untracked backup before deletion; the graph kit is an app-bundled chunk and fonts self-host in the SPA; object storage is Supabase Storage now (row below) |
| Supabase Storage (same project): `activity-images` (0019, public) and `student-work` (0093, **private**) | same | `activity-images`: **No**, teacher-authored activity images only. `student-work`: **Yes**, photos of students' handwritten working (see `work_photos` below); readable only by the student and, once attached by a check, the activity's owner; bytes removed by `sweep-work-photos` |
| Browser localStorage (legacy published pages) | student device | Typed display name + in-progress answers, never synced anywhere except via submission |
| Browser storage (new viewer, T7) | student device | Local-first response buffer for the signed-in student; cleared by sign-out (`signOutEverything`) |
| Browser IndexedDB `activity-viewer:photos` (media submissions slice 2b) | student device | **Photos of the student's working that have not uploaded yet** (re-encoded JPEG, no EXIF/GPS), keyed to their uid. Deleted when the upload succeeds; the whole database deleted by sign-out (before the session ends, bounded to 3 s); other students' entries and unreferenced entries deleted by the boot sweep. Never synced except by the upload itself |

## Tables (personal data only — content tables omitted)

| Table.column | Data | Subject | Source | Purpose | Retention (see [retention-policy.md](retention-policy.md)) |
|---|---|---|---|---|---|
| `auth.users` | email, Google name/avatar ref or Microsoft name, provider metadata (Microsoft: directory id `tid`, object id `oid`, `xms_edov`) | teacher, student | Google or Microsoft OAuth | authentication | account lifetime |
| `users.email` | school email | teacher, student | Google or Microsoft OAuth | identity, domain gate | account lifetime |
| `users.display_name` (student) | name, **may be NULL** | student | the provider's `full_name` (Google, or Microsoft's name claim) when supplied, else NULL (0021 — never the email) | teacher recognizes student work | account lifetime |
| `users.display_name` (teacher) | name, **may be NULL** | teacher | same | student-facing attribution on the activity page — **⚠ disclosed to unauthenticated visitors, see Disclosures**; and, **only after the teacher opts in (`name_opt_in_at`, 0055)**, author attribution shown to other signed-in teachers in the Activity Bank | account lifetime |
| `users.name_opt_in_at` (teacher) | timestamp of a choice | teacher | written only by `set_public_name` (0055) | whether the teacher's name appears on their Activity Bank listings | account lifetime |
| `users.role` / `account_tier` | role/tier | both | system | authorization (**`pending` = admitted, holds nothing**, 0033) | account lifetime |
| `users.photo_pilot` (0099) | a yes/no flag | teacher | the author, in SQL (a guard trigger refuses a client change) | whether students may add photos of their working to this teacher's activities (with the global switch on) | account lifetime |
| `users.educator_attested_at` / `_version` | date + policy version of the educator confirmation | teacher (self-serve only) | the teacher, at setup | recording who confirmed school authorization, and against which wording | account lifetime |
| `users.teacher_caps_exempt` | flag | teacher | system | exempts directly-added teachers from the self-serve class/roster caps | account lifetime |
| `users.timezone` (0036) | IANA zone name, e.g. `Pacific/Auckland` — **a coarse location signal about a named account**, teacher-set | teacher | the teacher (no editing surface ships yet — the author's row was set by migration; everyone else is NULL = platform default) | keys daily analytics aggregates to the teacher's own school day rather than UTC, which would split a US evening across two days | account lifetime |
| `users.rollup_rebuild_needed` (0036) | boolean job flag, **not user data** | — | set by a trigger on a timezone change, cleared by the nightly job; **refuses client writes** | queues the re-day of that teacher's aggregates so a zone change cannot double-count | operational |
| `class_activities.added_by` (0030) | teacher identity on a class↔activity assignment | teacher | `class_activities` write path | records which teacher assigned an activity to a class | class lifetime |
| `check_grades.general_feedback` / `criteria` (0034) | **teacher's written feedback and per-criterion scores about a student's work** | student (about), teacher (author) | teacher, via `upsert_check_grade` | manual grading of free-text answers | **CASCADES from `section_checks`** — deleting the check deletes its grades, so the windows in the row above govern with no separate step |
| `check_grades.graded_by` (0034) | teacher identity of the grader | teacher | RPC | attribution, audit | **SET NULL on teacher purge** (0024's pattern) — the student keeps their feedback, attributed to "a former teacher" |
| `check_grades.released_at` (0034) | whether/when feedback was shown to the student | student (about) | `release_check_grades` | the most FERPA-significant event in grading; audited as `grade.release` | with the row |
| `fact_attempts.typed` / `correct` / `skipped` / `interrupted` / `rt_ms` / `offset_ms` / `modality` (+ `student_id`, `fact_id`, `shown`) (0045) | **one row per number fact a student answered in a timed check: what they typed, whether it was right, whether they skipped it or left the page, the RESPONSE TIME in milliseconds, and whether they used the keyboard or the on-screen keys** | student | the student's browser (timing and input method are client-reported and unverifiable); `correct`, `fact_id` and `shown` are filled by the server from the check's own item list | the class teacher's reading of number-fact fluency (per student and per fact family) and the class-level verdict; not a grade | **the school year it was made in**: removable once the check's `keep_until` passes (the class's school-year end + 30 days; at most 400 days after the check opened), or 30 days after the class is deleted — ⚠ the prune (`prune_fact_practice`, 0048) is BUILT but NOT ARMED, so actual retention exceeds this until it is (retention-policy.md → Mechanics). Deleted explicitly and counted by `purge_soft_deleted` for an explicitly-deleted account (30 days) and a dormant student (400 days) |
| `practice_sessions.student_id` / `baseline_keyboard_ms` / `baseline_keypad_ms` / `app_build` / `started_at` / `last_saved_at` / `finished_at` (0045) | one row per student per check: **a typing-speed baseline** (milliseconds per keystroke, from the copy-typing warm-up), when they started and finished, and the app build | student | the student's browser (baselines are client-reported); timestamps are the server's | removes typing time from response time so the reading is about recall; lets a student resume | pruned WITH its attempts, check by check (same window, same caveat); same explicit purge |
| `class_probes.opened_by` (0045) | which teacher opened a check for a class | teacher | `open_fact_probe` | attribution; the audit trail | life of the class; SET NULL if that teacher's account is purged. The row's item list, parameters and class verdict (`snapshot`: counts and a median, **no student identity**) are kept for the life of the class, including after its students' rows are pruned (`pruned_at` records when) |
| `sprint_attempts.typed` / `correct` / `skipped` / `interrupted` / `rt_ms` / `offset_ms` / `modality` / `reask` (+ `student_id`, `fact_id`, `family_id`, `shown`) (0050) | **one row per number fact a student answered in a DAILY practice session: what they typed, whether it was right, whether they skipped it or left the page, the RESPONSE TIME in milliseconds, the input method, and whether it was the one repeat of a missed fact** | student | the student's browser (timing and input method are client-reported and unverifiable); `correct`, `fact_id`, `family_id` and `shown` are filled by the server from the session's own list | choosing each day's facts for that student (what is learned, what is due, which fact families need a strategy first) and the class teacher's view of progress; not a grade | **the school year it was made in**: removable once the session's `keep_until` passes (the class's school-year end + 30 days; at most 400 days after the session), or 30 days after the class is deleted — ⚠ by the same prune as the check's data (`prune_fact_practice`), which is BUILT but NOT ARMED. Deleted explicitly and counted by `purge_soft_deleted` for an explicitly-deleted account (30 days) and a dormant student (400 days) |
| `sprint_sessions.student_id` / `practice_day` / `baseline_keyboard_ms` / `baseline_keypad_ms` / `app_build` / `started_at` / `last_saved_at` / `finished_at` (+ the list of facts chosen and the settings in force) (0050) | one row per student per daily practice session: **the day, a typing-speed baseline** (reused from the student's latest one in the class, else from a warm-up), when they started and finished, and which facts the server chose | student | the server (the list, the day, the settings); the student's browser (a baseline, when a warm-up ran) | removes typing time from response time; lets a session resume; fixes the settings a session is judged under | removed WITH its attempts (same window, same caveat); same explicit purge |
| `check_grade_suggestions.criteria` / `general_feedback_draft` / `misconception_notes` (0042) | **machine-drafted scores, feedback and misconception observations about a student's work** — a DRAFT, never a grade: it reaches a student only if a teacher replays it through `upsert_check_grade`, where it becomes a `check_grades` row governed above | student (about) | local model on the teacher's own device (pilot, D10 on-device posture), written via `submit_grade_suggestion` under the activity owner's session | pre-fills the teacher's grading queue for confirm/edit/reject; edit-rate telemetry per model/prompt rev | **CASCADES from `section_checks`** (asserted by `verify-0042.sql` §F) — the check's windows govern, no separate step, purge function untouched |
| `check_grade_suggestions.source_text_hash` (0042) | md5 of the student's response text at claim time | student (derived) | claim RPC | supersession keying — a draft on unchanged text is re-keyed, not re-inferred | with the row |
| `check_grade_suggestions.model_id` / `prompt_rev` / `schema_rev` / `tokens_in` / `tokens_out` / `machine_confidence` / `billable` (0042) | machine telemetry on the drafting run, **not personal per se** — listed because the rows they stamp are about a student | — | claim/submit RPCs | quality auditing per revision; spend metering for the (unreachable) hosted path | with the row |
| `grading_settings.teacher_id` + `provider` / `quota_microdollars` (0042) | teacher identity on AI-grading config — provider choice is a compliance-significant setting (it decides where student work is processed) | teacher | author-run SQL for the pilot (no client write path; zero policies) | the D11 provider seam + D13 budget quota | account lifetime (CASCADE from `users`) |
| `glossary_entry.owner_id` (0043) | teacher identity on course vocabulary (term, US variant, definition body — curriculum content, **no student data**) | teacher | the batch importer's service connection, via `sync_glossary_entries` (no client write path) | whose catalogue a glossary belongs to; students read it through `glossary_for_activity` for a published activity | account lifetime (CASCADE from `users`); terms leaving the file are RETIRED, never deleted, so published worksheets keep resolving |
| `chain_hook.owner_id` (0057) | teacher identity on a chain's hook pool (each hook's prompt, the skills it opens, and a teacher note that can carry the answer — curriculum content, **no student data**) | teacher | the batch importer's service connection, via `sync_chain_hooks` (no client privilege at all) | whose catalogue a hook pool belongs to; read only by TEACHERS through `my_chain_hooks` — the owner, or a colleague holding a Bank copy of an activity in that chain; never students | account lifetime (CASCADE from `users`); hooks leaving the file are RETIRED, never deleted, so a class's marks keep resolving |
| `tracker_wording.teacher_id` (0074) | teacher identity on a teacher's own wording for a unit-tracker row (the school's text, **no student data**) | teacher (via definer functions); the class's students read their own teacher's wording through `my_unit_tracker` | account lifetime; removed by the `users` cascade |
| `class_hook_use.class_id` / `marked_by` / `used_on` (0057) | which hook a class has heard, the date, and the teacher who marked it — teacher planning state, **no student data** | teacher | the class's teacher, directly under `is_class_teacher` RLS (`marked_by` pinned to the caller) | the chain page's per-class "used" marks | life of the class row (CASCADE from `classes`, inert today: classes are only soft-deleted); `marked_by` SET NULL if that teacher's account is purged; unmarking deletes the row |
| `mixed_attempts.correct` / `skipped` / `early` / `responses` / `verdicts` / `misconception_ids` / `saved_at` (+ `student_id`, `class_id`, `practice_day`, `kind`, `bank_key`) (0066; `misconception_ids` 0067; `early` 0081) | **one row per mixed-practice question a student tried: what they answered, whether it was right, whether they skipped it, and which known misconceptions a wrong answer matched** (one try per question; a skip counts as a wrong first try; `misconception_ids` is derived by the database from the stored verdicts, empty for a right try or a skip) | student | the student's browser (the answer); the server (the verdict, from the session's own snapshot of the question — slice 2's check function) | choosing which taught skills come back and when (the spacing schedule is worked out from these rows and stored nowhere else); the class teacher's per-skill view (counts) and, behind "Show students", which skills a student is struggling with; the misconception ids, the teacher's "Who to see first" list (0068); not a grade | **the school year it was made in**: removable once the session's `keep_until` passes (the class's school-year end + 30 days; at most 400 days after the session), or 30 days after the class is deleted — ⚠ by `prune_mixed_practice`, which is BUILT but NOT ARMED (dry-run by default, unscheduled). Deleted explicitly and counted by `purge_soft_deleted` for an explicitly-deleted account (30 days) and a dormant student (400 days) |
| `video_pause_tries.correct` / `tries` / `skill_id` / `saved_at` (+ `student_id`, `activity_version_id`, `block_id`) (0079) | **one row per faded block a catch-up clip stopped a student at: whether their first answer was right, and how many tries they took.** The first answer never changes. No typed answer is stored and there is no watch log, but a row shows the student reached that pause | student | the server (the verdict, from the raw document); no client can read or write the table | the struggling rule (`mixed_recent`), so "Getting stuck" and "Keep practising" can reflect it | **30 days after the first answer** (author ruling 2026-11-03), by `prune_video_pause_tries` (0080), which is ⚠ BUILT but NOT ARMED (dry-run by default, unscheduled); arming is on the VP-8 checklist. No row can exist until `video_clearance` is on. Removed with the account (CASCADE) |
| `work_photos.student_id` / `activity_id` / `activity_version_id` / `block_id` / `source` / `created_at` / `attached_at` / `keep_until` / `object_name` (0093) / `attached_object_version` (0094) | **one photo of a student's handwritten working**, answering one question: whose, which activity, version and question, how it arrived (device or phone handoff), when, whether a check handed it in, and when it is removed. The image itself is the Storage object `object_name` in the private `student-work` bucket; it may incidentally show a face, hands, a home or another student's name, which is why Q14 asks about it | student | `reserve_work_photo` (the student, DEFINER, before the upload); the upload itself under the bucket's reservation policy; `attached_at` and the hand-in clock by the `section_checks` trigger (0094); `discard_work_photo` deletes the student's own unattached row (0094); no client can read or write the table | the teacher grades the student's working against the question's rubric in the Responses queue (0096) | **at most 30 days after the grade is released** (set by `release_check_grades`, 0096); school year + 30 days (at most 400) if never released; 7 days if never handed in. Removed by `sweep_work_photos_due` + `sweep-work-photos` (0093), ⚠ BUILT and NOT ARMED (dry-run, unscheduled; armed before `photo_clearance` goes on). Also removed with the account, the activity or its version (CASCADE), which queues the bytes |
| `photo_handoffs.student_id` / `activity_id` / `activity_version_id` / `block_id` / `code_hash` / `slots_left` / `photo_ids` / `created_at` / `expires_at` / `ended_at` (0095) | **one phone-handoff code**: which student asked to send photos from a phone, for which activity, version and question, the sha256 of the code (never the code), how many photos it may still send, the ids of the photos that arrived, and when it was made, expires and was closed | student | `start_photo_handoff` (the student, DEFINER); the `photo-handoff` Edge Function's service-role calls (`handoff_reserve` / `handoff_confirm` / `handoff_release`) take slots and record arrivals; `end_photo_handoff` closes it; no client can read or write the table | lets a phone with no sign-in send a photo into one question of one student for 10 minutes (§4.1, MS-24) | **one day after it expires** (10 minutes after it was made): `prune_photo_handoffs` (0095), **scheduled nightly at 03:50 UTC** by the migration (author's yes, 2026-11-18; `verify-0095` pins the one job). Also removed with the account, the activity or its version (CASCADE). The photos themselves are `work_photos` rows on their own clock |
| `work_photo_deletions.object_name` / `queued_at` (0093) | the Storage key of a photo whose row is gone and whose bytes are not yet deleted. **The key embeds the student's uuid** | student (by reference) | the AFTER DELETE trigger on `work_photos` | hand-over to the sweep, which deletes the bytes through the Storage API | until the sweep confirms the object is gone from `storage.objects` (`work_photo_deletions_done`) |
| `help_requests.student_id` / `class_id` / `activity_id` / `activity_version_id` / `section_id` / `created_at` / `lapses_at` / `ended_at` / `ended_by` / `ended_by_teacher` (0090) | **a student pressed "Ask my teacher" on one section of an activity: where, when, and how it ended.** One row per class the request went to. No free text | student (and, in `ended_by_teacher`, the teacher who marked it Done) | the student's `ask_teacher` / `withdraw_help` and the teacher's `end_help` DEFINER functions; no client can read or write the table | the teacher sees who is asking and where (Class Progress, while open; ST-5) | **30 days after it was made** (author ruling 2026-11-16, ST-12), by `prune_help_requests` (0090), **ARMED 2026-11-17** (nightly, 03:45 UTC). Removed with the account (CASCADE) |
| `class_lesson_mark.lesson_id` / `student_id` / `kind` / `marked_by` / `marked_at` (0128) | **how a student stands on one lesson of their class's list**: their own "I've done this" tick, or the teacher's "Checked in" / "Not yet". No free text | student (and, in `marked_by`, the teacher who recorded a check-in) | the student's `set_lesson_tick` and the teacher's `set_lesson_check_in` DEFINER functions; no client can read or write the table | the student's "Next up"; the teacher's "Ready to check in" list (NL-5, NL-7) | **with the student's account** (CASCADE, 400 days after their last class ends), or sooner when the lesson or its class is deleted for good. A check-in is also in `audit_log` (`class.update`, op `lesson_check_in`, with the student's id). If a teacher's account is purged the mark stays and `marked_by` goes blank |
| `client_errors.teacher_id` / `occurred_at` / `last_at` / `repeats` / `kind` / `route` / `build` / `source` / `message` (0107) | **something failed on a teacher's screen**: the route pattern (ids replaced), the build, the kind of failure, which load or function, and a 300-character message. **No student data**; students never write it | teacher | only `report_client_error` (DEFINER; refuses non-teachers; at most 20 new rows per teacher per hour) writes it; no client can read it | the author, to learn that a screen is broken (review C5) | **30 days after it was first seen**, by `prune_client_errors` (0107), **scheduled by the migration** (nightly, 03:55 UTC). Removed with the teacher's account (CASCADE) |
| `mixed_sessions.student_id` / `practice_day` / `graded` / `score_right` / `score_answered` / `planned` / `started_at` / `last_saved_at` / `finished_at` / `pruned_at` (0066) | one row per student per mixed-practice session: the day, how many questions were planned, and **the practice score** (right of planned, with how many were answered) — SHOWN to the teacher and student only when the class's "Record a practice score" switch was on when the session started (default off) | student | the server | resume a session; the done screen; in a scored class, the teacher's latest-score column and the class gradebook file (pooled over closed graded sessions, 0102) | an UNSCORED session is removed with its attempts (same window, same caveat). A SCORED session's row and score are KEPT when the prune removes its questions and answers (author ruling ER-7: a practice score follows the grades' retention), and leave with the student's account through `purge_soft_deleted` (explicit, counted) |
| `dol_practice_sessions.*` / `dol_practice_items.*` / `dol_practice_attempts.*` (+ `student_id`) (0072) | **targeted practice between DoL tries**: per session the activity, version, skill and count; per question the item served (the bank item, its version fingerprint and its numbers — the question itself is the `practice_item_revision` row the version names, 0112; answer-key class, no student answer) and the student's first try (answer, right or wrong, skipped) | student | the server, via `start_dol_practice` (as the caller) and `record_dol_practice_attempt` (service role) | practice on the skill before the retake (D65 TP-1…TP-9); not scored, not a grade, not shown to teachers, never read by mixed practice | **the student's account lifetime**: removed with the account (`users` CASCADE when the purge deletes it); no separate removal job |
| `dol_pass.*` (+ `student_id`, `granted_by`) (0070) | **one row per student per skill whose end-of-lesson check (DoL) they have passed**: the activity, version and check it came from, `source` (`auto` = the server marked the key item right; `teacher` = a teacher ticked it after marking), who ticked it, when | student (and the ticking teacher's id) | the server, when it records a check (`record_check`, service role), or the activity's teacher through `set_dol_pass` (audited `dol.pass` / `dol.unpass`) | unlocking harder practice items for that skill (D66); "Passed" on the student's DoL and in the teacher's progress view; a "DoL passed" column in the class gradebook file (0102), as a status, not a mark | **the student's account lifetime**: it outlives the check row it came from (its evidence references are set to null, never cascaded, so the disarmed check prune can't remove a pass) and leaves with the account (`users` CASCADE when the purge deletes it). A teacher can remove a pass THEY ticked; a server pass is never removed |
| `mixed_session_items.*` (+ `student_id`) (0066; `early` 0081) | the question each planned slot served — the bank item id, its revision fingerprint and the row of seeded numbers; the question itself is the `practice_item_revision` row that fingerprint names (0112; until 0112 a copy of the item was stored here) — answer-key class curriculum content; **no answer of the student's** | — (curriculum content, keyed to the student's session) | the server, at session start | grading against the exact question served even if the bank is re-imported mid-session (ER-4); rotating a student to a different template next time | removed with its session's attempts (prune, purge); never readable by any client role |
| `practice_item.owner_id` (0058) | teacher identity on a practice-bank item (a template's content with its answers, its table of seeded values, its draft/ratified status — curriculum content, answer-key class, **no student data**) | teacher | the batch importer's service connection, via `sync_practice_items` (no client write privilege) | whose catalogue a bank item belongs to; read only by its OWNER (the bank preview); never students, and not served to anyone yet | account lifetime (CASCADE from `users`); items leaving the file are RETIRED, never deleted, and a retired id is never reused |
| `practice_item_revision.owner_id` (0112) | teacher identity on each stored VERSION of a practice-bank item (the item's document at one fingerprint — curriculum content, answer-key class, **no student data**) | teacher | the server: a trigger on `practice_item`, when the batch importer writes an item or changes its fingerprint | the exact question a served mixed-practice or targeted-practice row shows and is graded on (mixed practice ER-4); read only by the check function's service role, never by any client role | kept while the item exists or any served row names the version (the database refuses to delete a named one); after the item is gone (its owner's account purged), removed by `purge_soft_deleted` once no served row needs it. Deliberately NO link to `users` (author ruling 2026-11-30): a student's served question outlives the owner's account |
| `check_rollup_daily.*` / `check_item_rollup_daily.*` (0036) | per-day counts of checks, verdicts and **distinct students** per question — **no student identifier by construction** (absence asserted against `information_schema` by `verify-0036.sql` §B) | — | nightly `run_analytics_maintenance` from `section_checks` | durable teacher analytics that survive the pruning of superseded attempts | ⚠ **the life of the ACTIVITY — these OUTLIVE the individual checks they summarize, and are NOT recomputed when a student is purged.** A row reading `students = 1` describes one identifiable student's day. Full statement + the reasoning in [retention-policy.md](retention-policy.md); this is **counsel question Q10** |
| `allowlist.email` | teacher email | teacher | author-entered | invite gate | until removed |
| `student_domain.domain` | district domain (not personal per se) | — | author-entered | student admission gate | until removed |
| `classes.name` | class name (may reference a teacher) | teacher | teacher | roster | class lifetime |
| `classes.age_assertion_at/by/text_version` | assertion record | teacher | teacher checkbox (3.1C) | 13+ compliance paper trail | class lifetime + audit window |
| `class_members.*` | class ↔ student link, join/remove times | student | join_class RPC | roster | class lifetime; **IS** the account purge clock — dormancy is derived from these rows live (0025), never stored |
| `section_checks.student_id` | account-backed identity | student | `record_check` RPC (0020, service-role only) | attributing work | **400 days** via the account-dormancy path, or **30 days** if the teacher deletes the activity — both in [retention-policy.md](retention-policy.md) |
| `section_checks.responses` / `verdicts` | classwork **and the feedback the student was shown**. Since 0094 `responses.photos` names the **ids** of photos a check handed in (the photo itself is `work_photos` + the `student-work` bucket, kept on its own shorter clock; a removed one stays named as `{id, removed: true}`) | student | student work + server grading | the product; lets a teacher see what a student was actually told | same as above |
| `section_checks.attempt_number` / `idempotency_key` / `section_id` | check bookkeeping | student | RPC | replay safety, attempt ordering | same |
| `activity_version_census.*` / `activity_version_items.*` (0026) | per-version block/item counts — **no student identifier by construction** (absence asserted against `information_schema`) | — | derived by `get-activity`'s cache-fill from stored version snapshots | teacher analytics | follows the version |
| `analytics_job_runs.*` (0026; widened 0035–0036) | nightly maintenance ledger — row counts, the rollup **watermark** (`rolled_through`), a `job_name` discriminator, a reconciliation pair, and the count of unrolled rows a purge destroyed. **No personal data, no foreign keys** (it outlives every table it reports on) | — | `run_analytics_maintenance` + `purge_soft_deleted` | job observability; a job that silently stopped is visible on a screen someone opens | operational |
| ~~`submissions.*`~~ | ⚰ **TOMBSTONE — the table was DROPPED by 0114 (2026-12-04)**. It held the anonymous published-page wire's answers: a typed `display_name` or a pseudonymous `opaque_token`, `responses` / `score` / `attempt_number`, and `ip_hash` / `user_agent` (abuse detection only). Every row was wiped by 0029 (2026-08-14) and nothing could write one after; its `student_id` branch was never written and went at 0029. Student work lives in `section_checks` above. Kept as a row because earlier drafts, the purge function's history and `retention-policy.md` cite it | — | — | — | — |
| ~~`grades.*`~~ | ⚰ **TOMBSTONE — the table was DROPPED by 0034 (2026-08-16)**, having never held a row. Teacher feedback lives in `check_grades` above, keyed to a specific check rather than to the never-written `submissions`. Kept as a row because earlier drafts, the purge function's history, and `retention-policy.md` all cited it | — | — | — | — |
| `audit_log.actor_id` + `action` (+`ip_hash`, **always NULL since 0103**: no writer) | who did what when | both | triggers/RPCs | security review | **2 years** — and the row outlives the account: on purge `actor_id` goes NULL and `metadata.actor_purged` is stamped (0024), so the event survives its window without naming a person |
| **`assignment_students.display_name`** | ⚠ **a STUDENT NAME column, in a table no earlier draft of this document mentioned** — found 2026-08-17 by sweeping `information_schema` for person-referencing columns instead of reading migration diffs. Part of the **dormant 0001-era assignment machinery** (Phase-3 Classroom integration, designed and never wired). **0 rows, and no code path writes it** | student | — (no writer) | none today | **retire with the table** — TODOS carries "Drop the dormant `assignments` table"; until then it is an empty column with no writer, which is a latent surface rather than held data |
| `assignments.teacher_id` | teacher identity on the same dormant machinery | teacher | — (no writer) | none today | as above; **0 rows** |
| `activities.owner_id` / `activity_versions.created_by` | teacher identity on authored content | teacher | editor / `publish_activity` | ownership, authorization (`can_edit_activity`) | account lifetime; blocks account purge until the content is gone (0023's work-before-account precedence) |
| `classes.teacher_id` | teacher identity on a class | teacher | `class.create` RPC | ownership, roster authorization | class lifetime |
| `allowlist.added_by` / `student_domain.added_by` | which teacher/author added an invite or a district domain | teacher | RPC | audit trail on the admission gates | until the row is removed; blocks that account's purge while present |

## Flows

```
Google or Microsoft OAuth ──► auth.users ──trigger──► users (role decided: allowlist→teacher,
                                               student_domain→student, else rejected)
                                         display_name = provider full_name, else NULL
                                         (0125: a Microsoft email reaches the allowlist /
                                          domain paths only with xms_edov = true)
join code ──► redeem_join_code RPC ──► class_members (+audit row)
                                       [EXECUTED BY A REAL PERSON 2026-08-16 —
                                        one student, class 7NE9M2. draft-2 said
                                        this had never happened]
student work ──► check-activity ──► record_check RPC ──► section_checks(student_id,
                                                          responses, verdicts)

teacher grading ──► upsert_check_grade ──► check_grades(criteria, general_feedback,
                                            graded_by)          [audit: grade.upsert]
                └─► release_check_grades ──► released_at stamped [audit: grade.release]
student reads it ──► get_my_released_feedback  (own rows only, released only)

teacher downloads ──► class_gradebook + class_progress ──► a CSV in the BROWSER
  (Class progress →     (is_class_teacher; live roster     (names, emails, % right,
   Download gradebook)   × the class's activities)          released hand-grade points,
                                                            DoL passes, practice scores)
                        └─► the teacher's own computer: OUTSIDE our retention from
                            then on, held under the school's policy [Q15; not audited]

nightly 03:30 UTC ──► run_analytics_maintenance ──► check_rollup_daily
                       │                            check_item_rollup_daily
                       │                            [DE-IDENTIFIED counts; they
                       │                             OUTLIVE the checks — Q10]
                       └─► advances the rollup watermark on analytics_job_runs
nightly 03:00 UTC ──► purge_soft_deleted ──► deletes eligible checks + accounts,
                       and writes its own ledger row (never blocked by analytics)

⚰ DEMOLISHED at S9 Drop 3 (kept so a reader knows these paths are gone):
legacy published page ──► ingest-submission ──► submissions(display_name, ip_hash)
                                      [function deleted, ingest_submission RPC
                                       dropped, all rows wiped (0029). `submissions`
                                       stayed EMPTY with no writer until 0114
                                       DROPPED it; `grades` was DROPPED at 0034]

⚠ OUTBOUND, NO SIGN-IN REQUIRED:
anyone with an activity link ──► get-activity?meta=1 ──► get_activity_public_meta
                                 └─► { activity title, teacher display name }
```

## Disclosures to unauthenticated parties

Exactly ONE endpoint returns personal data without a sign-in, and it is a
deliberate design ruling (3.2A), not an oversight: `get_activity_public_meta`,
reached via `get-activity?meta=1`. It exists so a student who follows an
activity link sees *what this is and who sent it* before being asked to sign
in to a school account. It returns the **activity title and the teacher's
display name, and nothing else** — no content, no counts, no student data, no
emails.

**No student personal data is disclosed anonymously anywhere.** The subject of
this disclosure is always the teacher, and it is data about a professional
acting in their teaching role.

Three layers keep an email out of that field, added 2026-08-04 after a live
check found the endpoint returning the author's email address (the old signup
trigger stored `coalesce(full_name, email)`, so an account whose Google
profile carried no name got its email published):

1. the signup trigger stores a name or NULL, never the email;
2. the RPC refuses to return an email-shaped value regardless of the column;
3. the client suppresses one anyway before rendering.

Reasoning in [DECISIONS.md](../DECISIONS.md) → "Teacher display_name is a name
or nothing".

**Current state of the live project (re-verified 2026-08-17): all three teacher
rows' `display_name` is NULL**, so the endpoint discloses only activity titles
today and the screen reads "your teacher". That is the author's own choice for
their own account, *not* an enforced property of the system — a teacher whose
Google profile supplies a name will have that name published here.

⚠ **New since `draft-2`, and stated plainly because it is the first of its
kind: one real student account exists and it DOES carry a `display_name`**
(Google `full_name`, stored 2026-08-16 when a second Google account joined a
class). It is the author's own throwaway test account, so nothing is owed to a
third party — but the database now holds a real person's name, and the
"no real personal names are stored yet" comfort that earlier drafts leaned on
has expired. **A student `display_name` is never disclosed anonymously** — the
meta endpoint returns the teacher's name and the activity title only, and no
unauthenticated path reaches a student row. A teacher-facing
control over this is designed-but-deferred (STATE.md → Backlog), and the ruling
recorded with it is that such a control should make publication **opt-in**
rather than silently adopting the SSO profile name.

## Deliberate absences

- **No birthdates/ages.** Age eligibility is asserted by the teacher (3.1C),
  not collected from students.
- **No behavioral telemetry** (P3A): no client-side event tracking; analytics
  are aggregates computed server-side from `section_checks` and `audit_log`
  (never from `submissions`, empty and writer-less since 0029 and dropped by 0114).
- **The analytics aggregates name no student, by design and by assertion.**
  `activity_version_census`, `activity_version_items`, `analytics_job_runs`
  (0026) and the two 0036 rollup tables carry counts only; `verify-0026.sql`
  §B4 and `verify-0036.sql` §B assert the absence of student-identifier
  columns against `information_schema`, because "we just won't add that
  column" is not a control. ⚠ **The honest limit of that property:** a count
  over a class of one is not anonymous in effect, and the rollup rows outlive
  the checks they summarize — which is precisely why it is asked as
  `counsel-review-packet.md` **Q10** rather than asserted as settled here.
- **`section_checks_latest` (0035) is a view, not storage.** It names "the
  student's current attempt" once so the prune and the readers cannot drift
  apart; it holds no rows of its own and has no client grants.
- **No raw IPs anywhere.** `ip_hash` is salted SHA-256 with a rotating salt.
- **Answer keys** are content, not personal data — but note they are stripped
  server-side before any payload reaches a student client (TV4-A).
- **`activity_version_reads` (0017) holds no personal data.** It caches the
  sanitized *activity content* per version, keyed by `(version_id,
  sanitizer_rev)` — deliberately student-independent, so nothing about who
  read it is stored. Listed here because a cache table next to student work
  invites the question.
