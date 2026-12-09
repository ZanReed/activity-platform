# Hide an activity, archive a class (design pass, 2026-12-09)

> **Doc status (checked 2026-12-09): PARTLY SHIPPED.** E-3 (archive a class, 0116) is LIVE. E-2 (hide an activity, 0117) is built and committed on `main`, NOT yet applied live or pushed (STATE → Pending author actions). See the two "As built" sections at the end.

Status: **RULED 2026-12-09 (author: every decision as recommended).** Source: TODOS.md → "Group E follow-ons
(ruled 2026-11-13, "Yes to all")", items **E-2** and **E-3**, filed from
[ui-review-group-e.md](ui-review-group-e.md) as one migration after due dates.
The author said yes to starting the pass on 2026-12-09; its trigger (due
dates' design pass done) fired 2026-11-13. Each fact below was re-read in the
code on 2026-12-09. Function locations are the LATEST definitions per
[docs/function-index.md](../function-index.md) (migrations in
`supabase/migrations/`).

Why now: the NZ school year ends next week. A teacher who wants a clean list
for February has only **Delete** today.

## The two features in one paragraph each

**Hide an activity (E-2).** A teacher takes a published activity away from
students without deleting it: **Hide from students**. Students get the "not
available" page and lose its Home row; their checked work, grades and
feedback stay; the teacher keeps every report. **Publish again** brings back
the last published version as it was. Stored as the `archived` value
`activity_status` has had, unused, since 0001.

**Archive a class (E-3).** At the end of a school year a teacher archives the
class: it leaves My classes for an **Archived classes** list, its join code
stops working, and students stop seeing it (Home, unit tracker, Today, due
dates, practice, Ask my teacher). Nothing is deleted; the teacher can open its
progress and grades and un-archive it. Stored as a new
`classes.archived_at timestamptz`.

## What the code has today (read 2026-12-09)

### Activity status

- **Nearly every reader tests `status = 'published'` exactly**, so an
  `archived` row already behaves like an unpublished one wherever a student
  looks:
  - refused with "Not available": `get_published_activity` (0017:74),
    `get_activity_public_meta` (0021:90), `get_activity_version_for_check`
    (0020:144), `ask_teacher` (0090:229), `photo_block_gate` (0099:121),
    `start_dol_practice` (0112:429);
  - row dropped: `list_class_activities` (0087:81, student Home),
    `my_activity_progress` (0059:207), `class_today` (0092:156),
    `glossary_for_activity` (0054:326), `video_source` for non-owners (0078:31);
  - the Bank: `list_bank` (0056:21) drops it, `copy_bank_activity` (0088:37)
    and `get_bank_teacher_guide` refuse it, `share_activity_to_class`
    (0030:90) refuses to add it to a class; existing class rows stay.
- **The Edge Functions follow.** get-activity calls `get_published_activity`
  before it reads its cache, so a cached version is never served for an
  unpublished activity. check-activity calls `get_activity_version_for_check`
  on every mode (restore, single, batch, video pause), so a student who has
  the page open cannot check once it is unpublished: the viewer says "This
  activity isn't available to check anymore. Ask your teacher."
  (`ViewerContainer.tsx:304`). The open-link page (`StudentViewer.tsx:1187`)
  reads "This activity isn't available — It may have been unpublished, or the
  link may be wrong. Check with your teacher."
- **⚠ The TEACHER's class reads drop it too.** `class_progress` (0108:41),
  `class_gradebook` (0102:58), `class_misconceptions` (0064:567) drop the
  column; `activity_progress` (0108:224) and `activity_first_tries` (0062:54)
  return empty; `class_student_work` (0099:727) refuses. So, unchanged, a
  hidden activity's column would vanish from Class progress, the gradebook and
  the CSV. The planner (`class_plan`, 0092:91) keeps it as "unavailable" and
  refuses to plan it.
- **⚠ The unit tracker tests the CATALOGUE source's status.**
  `unit_tracker_rows`' `catalogue` step (0074:95) requires the source
  activity (the original a Bank copy came from) to be `published`. Hiding a
  source would remove its skill row, and the DoL link, from the trackers of
  every class using a copy of it, including other teachers' classes.
- **Readers that never test status** (an archived activity looks live):
  `mixed_taught` (0066:470, the practice pool), `my_unit_tracker`'s "up next"
  (0074:250) and `unit_tracker_rows`' `given` step (0074:87), grading
  (`list_grading_queue`, 0099:601) and Analytics (`get_activity_analytics`,
  0064:774) through `can_read_activity`, a DoL practice session already
  started, `get_my_released_feedback` (0115:54).
- **`publish_activity` (0037:97) needs a draft.** It raises "No draft content
  to publish" when `draft_content` is null, publishes the draft as version
  N+1, then sets `status = 'published'` without reading the old status. So it
  cannot serve as "publish again" (there is usually no draft), and a publish
  of a draft would silently un-hide. Only the editor publishes: the batch
  importer writes drafts only (a service-role key has no `auth.uid()`,
  `scripts/batch-import.mjs:78`), and "Republish changed" skips rows that are
  not published (`lib/bulkRepublish.ts:8`).
- **Offline:** a student's on-device copy (`StudentViewer.tsx:352`) still
  opens without a network; it cannot check.
- **⚠ `status` is already client-writable.** `activities` has full table
  grants (0032:67), `activities_update_own` limits rows only, and the
  `activities_provenance_guard` trigger (0113:31) guards provenance,
  `primary_skill`, `consolidates_chain` and `visibility`, not `status`. A
  teacher can set their own activity to `archived` (or back to `published`
  on any version) over PostgREST today. Harmless to others (it is their own
  row), but the new RPC's audit row would be skippable.
- **App:** My activities' `StatusBadge` (`routes/Activities.tsx:89`) prints
  the raw enum word; the status filter has no archived option
  (`lib/listFilters.ts:59`). The editor's `isPublished`
  (`routes/ActivityEditor.tsx:386`) comes from `current_version_id`, not
  status, so a hidden activity would still say "Live". A class's activity
  list shows a muted dead row, "No longer published — students don't see
  this" + Remove, for any unpublished or deleted activity
  (`components/ClassActivitiesPanel.tsx:54`, `lib/classActivities.ts:139`).

### Class liveness

- **`is_class_teacher`** (0027:119) requires `deleted_at is null`. About 30
  teacher functions (reads AND writes: progress, gradebook, plan, sharing,
  due dates, codes, practice switches, help) and four policies go through it.
- **`is_class_member`** (0014:127) never looks at `classes`: only
  `class_members.removed_at`. So `class_activities_select`'s member branch,
  `class_local_date` and `class_today`'s member branch don't check whether
  the class is live.
- **27 functions test `c.deleted_at is null` inline** (the review's count),
  some teacher-side, most student-facing: `join_class` / `redeem_join_code` (0033), `get_class_public_meta`
  (0030:216), `fact_probe_entry`, `fact_sprint_entry`, `start_mixed_session`,
  `mixed_item_for_check`, `list_class_activities`, `my_activity_progress`,
  `my_unit_tracker`, `class_today`, `help_target_classes`, `help_open_rows`,
  `photo_block_gate`, `section_checks_attach_photos`, `activity_progress`,
  `activity_first_tries`, `class_student_work`, `claim_grade_suggestions`,
  `list_grading_queue`, `set_class_help`, `set_class_period_minutes`,
  `class_plan_begin`, `move_class_member`, `create_class`,
  `class_misconceptions`, `soft_delete_class`. ⚠ `class_today`'s test
  (0092:166) runs BEFORE its teacher/member branch, so it gates the teacher's
  Today and projector too.
- **In-flight practice:** `save_fact_attempts` (0045:892),
  `save_sprint_attempts` (0050:942) and `record_mixed_attempt` (0112:297)
  have no class test; a mixed session stops at its next item
  (`mixed_item_for_check`, 0069:36).
- **The teacher's class pickers** read `classes` directly (`lib/classes.ts:125`);
  `classes_select_own` would still return archived classes.
- **`create_class`** (0053:52) caps a teacher at **5 classes with
  `deleted_at is null`**. Archived classes would count unless excluded.
- **Student Home's class list** is a direct read of `class_members` with the
  class embedded (`lib/classes.ts:372`). A class RLS hides (`classes_select_member`
  requires `deleted_at is null`) comes back with no class, and the code names
  it **"(class)"**. ⚠ So a student in a DELETED class may already see a
  "(class)" heading on Home today (read in code, not reproduced).
- **Retention:** `purge_soft_deleted` (0114:52) never deletes classes; it uses
  `classes.deleted_at` only for the student dormancy clock (step 7: no live
  membership, and the last `greatest(removed_at, c.deleted_at)` older than 400
  days, two subqueries at 0114:181 and :184). ⚠ Step 7 then skips any student
  who still has `section_checks` (0114:197), so a dormant student with
  checked work is never purged today; one with none loses the account and
  its facts, sprint and mixed-practice rows (0114:210-228).
  retention-policy.md's student-responses row says the job deletes a dormant
  student's checks with the account; step 7 does not (pre-existing, filed
  below). The disarmed prunes `prune_fact_practice` (0050:1110) and
  `prune_mixed_practice` (0066:1155) prune at `c.deleted_at` + 30 days.
- **`classes.school_year_ends_on`** (0048:57) is the teacher-given last day,
  set through `set_class_year_end` by teachers who use number facts or mixed
  practice; it feeds keep-until dates and the planner horizon. Nothing
  archives on it.
- `restore_class` / `list_deleted_classes` (0086) are inline DEFINER checks,
  because `is_class_teacher` refuses a deleted class.

## Decisions — hiding an activity (E-2)

**H-1. Teachers say "Hide", the database says `archived`.** Button **Hide
from students**; badge **Hidden**; a "Hidden" choice in the My activities
status filter. No enum change.

**H-2. One audited RPC, and close the client path.**
`set_activity_hidden(p_activity_id, p_hidden boolean)`: DEFINER, authorised
through `can_edit_activity`, audited `activity.hide` / `activity.unhide`.
Hiding needs `status = 'published'`; un-hiding needs `archived` and a
`current_version_id`. **The 0113 guard trigger gains `status`**: a client
UPDATE that changes it is refused, and a client INSERT must be `draft` (the
guard tests `current_user in ('authenticated','anon')`; DEFINER RPCs run as
their owner and the importer as `service_role`, so both pass). Cost: two
clauses and verify rows; it also closes today's unaudited path. No app code
writes `status` directly today.

**H-3. What a student sees: what an unpublished activity shows them today.**
- Open link: the existing "not available" page, no new case.
- Home, Today, due dates, glossary, video, Ask my teacher, photo answers, a
  new DoL practice: gone or refused (already, per the reader map).
- **Unit tracker:** its "up next" (and the DoL link from `unit_tracker_rows`)
  must skip hidden activities: restated to test status. Without it a student
  is sent to a page that says "not available".
- Mid-activity: the next Check says "isn't available to check anymore";
  unchecked answers stay on the device (S6) and are there if it returns. A
  copy already on the device still opens offline (it cannot check); stated,
  not changed.
- Kept: checked work, grades, released feedback, DoL passes. The skill stays
  "taught" for mixed practice (`mixed_taught` reads checks). A DoL practice
  session already started may finish (it holds its own items).
- **The Bank:** a hidden listed activity leaves the Bank (already); copies
  other teachers made are untouched; the listing flag is kept, so Publish
  again lists it again.

**H-4. "Publish again" = the same RPC, un-hiding, no new version.** It sets
`status = 'published'` on the same `current_version_id`, so every student's
checks and section state line up as before. Draft edits stay a draft; the
toast says "Shown to students again (the version from 3 Dec). Your newer edits
are still a draft."

**H-5. Publishing a draft while hidden: ask in the confirm.** Only the
editor's Publish can do it (the importer writes drafts; Republish changed
skips unpublished rows). Today `publish_activity` would silently un-hide.
Recommended: the editor's publish confirm on a hidden activity offers
**Publish and show to students** or **Publish, keep hidden**, and
`publish_activity` gains a `p_keep_hidden boolean default false`. Cost: one
restatement. Alternative: Publish always un-hides, and the confirm says so
(no restatement).

**H-8. Hiding a catalogue original must not empty other classes' trackers.**
Recommended: `unit_tracker_rows`' `catalogue` step accepts `archived` as well
as `published`, so a hidden original still names its skill for every class
holding a copy; only the hiding teacher's own class rows change. Cost: one
restatement. The alternative (leave it) lets one teacher's tidy-up remove
skill rows from colleagues' students. The importer's coverage roster
(`scripts/batch-import.mjs:3718`) counts a hidden activity as unpublished,
so the generated coverage files may shift; stated, not changed.

**H-9. Hiding never touches the `given` step (added 2026-12-09, from
[per-student-tracker-grid.md](per-student-tracker-grid.md) TG-10, ruled
"Yes to all").** H-3's restatement filters hidden activities out of
`unit_tracker_rows`' DoL-link subselect and `my_unit_tracker`'s up-next query
ONLY. The `given` step (the class's activities, 0074:87) keeps listing a
hidden activity, so a unit whose only given activity is hidden keeps its
rows and every student's status, on the student page and the teacher's grid.
`verify-0117` proves it: a class whose only activity in a unit is hidden
still returns that unit's rows. If the grid's `tracker_statuses` is built
first, 0117 names it as a reader in its re-derive list.

**H-6. What a teacher sees.**
- **My activities:** the Hidden badge, the filter, and **Publish again** in
  the row's menu. The editor header says "Hidden from students · Publish
  again" instead of "Live".
- **A class's activity list:** the dead row for a hidden activity reads
  "Hidden — students don't see this", with **Publish again** beside Remove
  (deleted ones keep today's wording).
- **Class progress, gradebook, CSV, misconceptions, per-activity progress,
  first tries, a student's work:** keep showing a hidden activity, with a
  "Hidden" tag on its column. Cost: **six teacher reads restated** to accept
  `status in ('published','archived')` (each with its `@shape-as-of` stamp
  re-read in `lib/dbShapes.ts`). The alternative (let the column vanish
  while hidden) costs nothing but hides the year's grades the moment a
  teacher tidies up, which is when they want them.
- **Grading, Responses, Analytics:** unchanged (owner reads). A grade released
  while hidden reaches the student only after Publish again; the release
  confirm says so.
- **Planner:** stays as today: a hidden activity shows "unavailable" on its
  planned day and can't be planned anew.

**H-7. Hide and delete stay separate.** Hiding starts no clock; only Delete
starts the 30-day purge. A hidden activity can be deleted (Recently deleted),
and Restore brings it back still hidden.

## Decisions — archiving a class (E-3)

**A-1. A column and one audited RPC.** `classes.archived_at timestamptz`.
`set_class_archived(p_class_id, p_archived boolean)`: DEFINER, gated by
`is_class_teacher`, audited as `class.update` (ops `archive`, `unarchive`).
Not in the client's column grants (0027 grants only `update (name)`). A
deleted class can't be archived; an archived class can be deleted, and
Restore brings it back still archived.

**A-2. Students are stopped on the server; one helper, applied everywhere
the class is checked.** A helper `class_is_open(p_class_id)` (not deleted,
not archived). `is_class_member` gains it (fixing the member branches above
for deleted classes too), and every inline student-side `c.deleted_at is
null` test gains `c.archived_at is null`: about 15 student functions
restated (each re-reading its `@shape-as-of` stamp where it has one),
including join, Home, progress, unit tracker, Today, facts, sprints, mixed
practice, help and photos. **`class_today`** is shared: its archived test goes
in the member branch only, so the teacher's Today and projector still open.
The teacher-side inline tests stay as they are: `class_student_work`,
`class_misconceptions` (with a class), `list_grading_queue`,
`claim_grade_suggestions` (grading continues, A-6). The teacher's own class
reads go through `is_class_teacher`, which does not gain it. The app's
class pickers (`listClasses` and friends) filter archived classes out.

**A-3. Teacher writes on an archived class: refused in the UI only.**
Recommended: the archived class's page hides Add activity, due dates, plan,
settings, codes and roster changes, but the ~20 teacher write RPCs are NOT
restated. It is the teacher's own class and no student can see the result,
so a server refusal protects nothing; restating them roughly doubles the
migration. Exceptions refused on the server: `move_class_member` into an
archived class (it would put a student into a class they can't see) and
`regenerate_join_code` (so un-archiving brings back the code students
know; joining is already refused by A-5). Alternative: a second helper
`is_open_class_teacher` swapped into every write (complete, ~20 more
restatements).

**A-4. What a student sees.** The class leaves Home (and the "(class)"
fallback is replaced by filtering closed classes out of `listMyClasses`,
which also fixes today's deleted-class case); its unit tracker, Today, due
dates, number facts, mixed practice and Ask my teacher stop. Work is kept.
**An activity link still opens** if the activity is published: a link is to
the activity, not the class, so the student keeps a way to their own work
and released feedback. What follows from that: they can still check, and
those checks land in the archived class's progress, gradebook and grading
queue; on the same page, photo answers and Ask my teacher are off (both
need an open class). A number-facts check open at archive time is closed
by the archive (as **Close** would); a daily sprint already started may
finish its saves; a mixed-practice session already started stops at its next
question; no new one starts. No "Past classes" on
Home in v1 — **trigger:** a
student or teacher asks to see last year's work from Home.

**A-5. The join code stops, and says why.** `join_class` / `redeem_join_code`
refuse an archived class with "This class is closed. Ask your teacher for a
new code." (a deleted class keeps "No class found for that code").
`get_class_public_meta` returns a `closed` flag so the pre-sign-in join page
says the same thing, not "not found". Cost: it confirms to someone guessing
codes that one is real, which gains them nothing (joining is refused). The
code stays reserved, so un-archiving brings it back.

**A-6. What a teacher sees.** My classes gets an **Archived classes** list
beside Recently deleted: name, student count, date, **Open**, **Un-archive**.
Open shows the class's progress, gradebook, CSV and grading with a banner:
"Archived 12 Dec. Students can't see this class. Un-archive". **Grading and
releasing stay allowed** (end-of-year marking often finishes after the last
day; released feedback reaches students through the activity link).
"Archive" sits in the class card's menu beside Rename and Delete, with a
confirm naming the student count and an undo toast.

**A-6b. Last year's students in this year's per-activity views.** A
teacher reusing an activity next year would see last year's students in its
per-activity progress, first tries and all-class misconceptions
(`activity_progress`, `activity_first_tries`, `class_misconceptions` with no
class only test `deleted_at`). Recommended: those three leave archived
classes out; grading (`list_grading_queue`, the AI worker's claim) keeps them,
since marking continues. Cost: three restatements.

**A-7. Archived classes don't count toward the 5-class cap.** `create_class`
counts live, unarchived classes. Otherwise a teacher with five classes this
year can't make next year's without deleting. Cost: one restatement.

**A-8. Year end: one dialog, never automatic.** "Archive classes…" on My
classes lists the live classes with checkboxes; classes whose
`school_year_ends_on` has passed come pre-ticked. One click, one undo.
**Nothing archives on a date**: NZ years end in December, US years in May or
June, and the end date is only known for some classes.

**A-9. Retention: archiving counts as "the class ended" for the dormancy
clock.** If an archived class still counted as active, a student whose only
class was archived would be kept forever. Recommended: in `purge_soft_deleted`
step 7 (both subqueries) an archived class is not active and its clock
starts at `archived_at`; un-archiving stops it, as `restore_class` does.
**What that deletes, and when:** 400 days after the archive, a student in no
other open class and with NO checked work loses their account and their
number-facts, sprint and mixed-practice rows, irreversibly. A student with
checked work is untouched (step 7 skips them, as today). That is the same
consequence Delete already has; the archive confirm says it in one line ("A
student in no other class is removed after 400 days if they have no checked
work"), and it goes to counsel with the retention-policy `draft-40` note. The
data map gets a no-personal-data entry. Alternative: archive does not count
(nothing is ever removed for those students, and the policy's 400 days is
untrue for them). **Not changed:** the practice prunes' "30 days
after a deleted class" stays for deletion only (archived classes keep the
school-year + 30 days window); both prunes stay disarmed.

## Shared

**X-1. Two migrations, archive first (a change from "one migration").** An
applied migration can't gain content later (`pnpm db:types` hashes it), so
"archive first if time is short" needs its own migration. Recommended:
**0116 archive** (column, helper, RPC, ~15 student reads, `class_today`,
`create_class`, `purge_soft_deleted`, the three per-activity reads,
`regenerate_join_code`, `move_class_member`, closing open facts checks) and
**0117 hide** (RPC, guard clauses, `publish_activity`, six teacher reads, the
unit tracker reads). Each with its verify script, `pnpm db:index`, `pnpm
db:types` and compliance docs in the same commit; a Fable review per step;
each gate mutation-tested. No Edge Function or bundle change (the check and
read paths already refuse unpublished activities), so no deploy. The
alternative is one migration as filed, which only works if both halves are
built before either is applied.

**X-2. The GUI rule is met.** These are teacher controls, not importer
fences: no `capabilityFacts` row; every action has a button.

**X-3. Timing.** The author applies 0116 live, then pushes (OV-7), outside
school hours in both zones. US colleagues get an Archive item they need not
use until May or June. For NZ teachers to use it before classes finish
(about 16–18 December), building 0116 has to start by about 11 December;
0117 (hide) has no deadline.

## Filed, not decided here

- **"(class)" on student Home for a deleted class** (pre-existing; A-4 fixes
  it in passing). Not reproduced at runtime yet.
- **"Past classes" on student Home** (trigger in A-4).
- **retention-policy.md's student-responses row overstates the purge**: it
  says a dormant student's checks go with the account; step 7 skips any
  student who has checks (0114:197). Pre-existing; for counsel and the
  author, not this build.

## Rulings (2026-12-09)

The author ruled every decision as recommended: H-1 to H-8, A-1 to A-9
(with A-6b), X-1 to X-3. The ones with a stated alternative, as chosen:
H-5 ask in the publish confirm; H-6 hidden activities stay in the teacher's
reports, tagged Hidden; A-3 the app hides teacher changes on an archived
class, and the server refuses only moving a student in and a new code; A-4 no
"Past classes" on Home (filed with its trigger); A-9 archiving starts the
dormancy clock, like Delete; X-1 two migrations, 0116 archive first, 0117
hide. Build of 0116 started the same day.

## Review

A Fable review read this doc against the code on 2026-12-09 (11 findings;
two HIGH: the importer cannot publish, so H-5 was re-posed as editor-only;
hiding a catalogue original emptied other classes' trackers, now H-8). All
eleven are folded in above.

## As built — E-3 archive a class (2026-12-09)

Migration 0116 + app, one commit on `main`; two Fable reviews (the SQL, then
the app), each finding folded in or listed here. Differences from the rulings
and the plan above:

- **`class_is_open` is granted to no client role** (review): it runs only
  inside DEFINER functions, so a client cannot use it to probe class ids.
- **Un-archiving respects the 5-class cap** (review): `set_class_archived`
  refuses an un-archive that would make a sixth open class ("Archive or delete
  one first"). `restore_class` still has no cap check (pre-existing, filed).
- **Not restated, on purpose:** `help_open_rows` (a hand raised before the
  archive stays open until it lapses that night) and
  `section_checks_attach_photos` (a reserved photo can still attach; its
  keep-until uses the school-year end). A mixed-practice session already
  started stops at its next question; a number-facts sprint may finish.
- **`get_class_public_meta` gained `closed`**, so get-activity's anonymous
  class lookup adds `closed: true` for an archived class (the wire stays the
  name and nothing else otherwise). This touched the viewer server and its
  bundle: `pnpm deploy:get-activity` is owed after the push. All three mixed
  states are compatible (old function on the new database reads only `name`).
- **App:** `listClasses` is open classes only, so every picker leaves archived
  classes out; the Archived list, Archive on each card and the year-end dialog
  live on My classes; Class progress shows an "Archived" banner; Plan ahead,
  Today & practice and Present today show an "archived" notice instead of
  their controls when reached by URL (`ArchivedClassGate`); the Responses class
  filter keeps archived classes, labelled "(archived)", since marking goes on.
  Student Home reads classes with `!inner`, which also removes the "(class)"
  heading a deleted class could leave.
- **Join copy:** the wire string is "This class is closed. Ask your teacher for
  a new code."; students read "Your teacher has closed this class. Ask them for
  the code for your new class." on the landing page, /join/:code and after
  sign-in. The landing page offers no "press again" for a closed class.
- **Budgets (author: "Raise both"):** shell 161.4 → 161.5 KiB (+102 B for the
  join copy), Classes journey 18.8 → 19.5 KiB.
- **Proof:** `verify-0116` (30 behavioural rows plus a local-only purge run for
  the dormancy clock, each gate mutation-tested), unit tests for every piece
  of wiring above (each reverted once to watch it fail), and a browser run on
  the playtest stack: archive → Archived list → banner → student Home without
  the class → join refused as closed → un-archive with the same code.
- **Left as known:** focus after an un-archive falls to the page (the row
  unmounts); the Archived list is not re-read on a tab return.

## As built — E-2 hide an activity (2026-12-09)

Migration 0117 + app, one commit on `main`; two Fable reviews (the SQL, then
the app), findings folded in or listed here. Differences from the rulings:

- **Publishing never un-hides unless the teacher says so** (review, two HIGH
  findings): the database default stays as ruled (`p_keep_hidden` false, so an
  old one-argument caller shows it), but the app now always sends
  `p_keep_hidden: true` except when the teacher picks "Publish and show to
  students". A retry after a failed save, an editor tab that does not know the
  activity was hidden elsewhere, and bulk "Republish changed" can therefore
  only keep the status they find. The editor reads the status back after
  every publish.
- **The hidden publish dialog carries G-3's line** (how many students have
  started; sections start unchecked; locked/DoL note).
- **`set_activity_hidden` leaves `updated_at` alone** (review): status is not
  draft content, and moving it gave an open editor tab a false "changed in
  another tab". Pinned by a catalog row (a behaviour row cannot see it: the
  trigger stamps `now()`, constant within the test's transaction).
- **H-4 feedback:** Publish again from My activities says "shown to students
  again, as it was when you hid it", plus "Your newer edits are still a
  draft" when there is one (a `role="status"` line).
- **Where the controls are:** the row's ⋯ menu (Hide from students / Publish
  again, Hide asks first and offers Undo), the "Hidden from students" status
  filter, the editor header ("Hidden from students · Publish again"), and the
  class panel's hidden row (its Publish again loads lazily). A hidden,
  Bank-listed row no longer shows the "In the Activity Bank" marker.
- **Class progress tags a hidden column; the gradebook, CSV, misconceptions
  and student-work views keep the activity but carry no tag** (only
  `class_progress` returns `hidden`; filed).
- **Proof:** `verify-0117` (30 behavioural rows, including the H-9 DoL link
  and the four widened per-activity reads, plus catalog pins; each gate
  mutation-tested; `class_misconceptions` has no behaviour row), unit tests for
  each control (the filter and the keep-hidden flag reverted once to watch
  them fail), and a browser run on the playtest stack.
- **Budgets:** the Classes journey 19.5 → 19.75 KiB (author: "Raise to
  19.75"). Responses and the release note stay inside their caps by loading
  the note with the confirm.
