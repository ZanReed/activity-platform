# Per-student tracker grid (UT-10) — design pass

> **Doc status (checked 2026-12-09): SHIPPED.** Live 2026-12-09: 0118 applied by the author and pushed (fd05b8bf); verify-0118 green on live, as are verify-0066/0068/0074/0079/0091/0092/0108/0116/0117 for the functions it restated. Read "As built — 2026-12-09" at the end; where it and the decisions differ, the as-built wins. Owed: the print baseline (TODOS).

**Source:** TODOS.md → BUILD ORDER item 7, and D64–D68 → item 3 (D67
tracker) → "Tracker: filed, not built (UT-10…)". Trigger fired 2026-12-09:
the author asked for "a quick, colour-coded page of students' skills".
Queued NEXT the same day. Parent design: [student-unit-tracker.md](student-unit-tracker.md)
(D67, UT-1…UT-12, 0074). Neighbours read for this pass:
[hide-activity-archive-class.md](hide-activity-archive-class.md) (E-2/E-3,
ruled 2026-12-09) and [mixed-practice-teacher-panel.md](mixed-practice-teacher-panel.md)
(D68, the "Getting stuck" word).

**The ask in one line:** the class's teacher sees every student × every
tracker skill, with the same four statuses the student sees on their own
page, colour-coded, grouped by unit.

Every fact below was read in the code on 2026-12-09. Function locations are
the latest definitions per [docs/function-index.md](../function-index.md),
reading 0116 (committed on `main` as 229ed177, not yet live) as the base.

## What exists (re-derived 2026-12-09)

### The reads

- **`unit_tracker_rows(p_class_id)`** (0074:76, SQL, DEFINER, granted to no
  client). The rows: per (unit, owner), the distinct `primary_skill`s of the
  source owner's published, non-consolidation catalogue activities, in
  teaching order (`ord`), with label, the class teacher's wording, tier
  letters, `has_harder`, `passable` and the class's DoL activity. No student
  in it: rows are the same for every student in a class. It is the costly
  part: `dol_pass_skill` plus a scan of the version's sections per row
  (0074:121-131).
- **`my_unit_tracker(p_class_id)`** (0116:867; first 0074:140, then 0079,
  0116). The student read. It checks membership of an open class (0116 adds
  `c.archived_at is null`), takes the zone from `fact_class_zone` and the
  window from `mixed_basis`, then loops over units grouped by
  `(unit, owner_id)` ordered by `min(ord)` (0116:906), and per row runs three
  EXISTS tests and the precedence (0116:913-925):
  - `passed` — a `dol_pass` row for (student, skill). **Not class-scoped:** a
    pass shows in every class that has the skill (UT-1).
  - `stuck` — a `mixed_recent(p_class_id, v_win)` row for (student, skill)
    with `tries - right_n > v_win - v_min` (`mixed_struggling_window` 5 /
    `mixed_struggling_min_right` 3). Since 0079 it counts video pause tries.
  - `taught` — a `mixed_taught(p_class_id, student, zone)` row matching
    **both skill and owner** (0116:918-919).
  - status = `passed` > `keep_practising` > `learning` > `not_started` (UT-3).
  The same loop builds the student-only parts, `harder` and the unit's `next`
  step (UT-8, UT-12), from `passable`, `has_harder`, `dol_activity_id`,
  `owner_id` and the row's `passed` / `taught` (0116:928-960).
- **⚠ The status rule exists only inside that loop.** No other function
  computes a tracker status. A grid that recomputes it is a second copy that
  can drift (UT-3's precedence, 0079's pause tries and 0116's archive test
  each restated this one function).
- **⚠ The loop is expensive per row.** `mixed_recent` ranks every first try
  of EVERY member of the class, and runs inside a per-row EXISTS, once per
  row; `unit_tracker_rows` runs once for the unit list and again per unit.
  Fine for one student; not a pattern to multiply by 50.
- **`class_unit_tracker(p_class_id)`** (0074:269). The teacher read: units
  and rows, no statuses, gated by `is_class_teacher`. Not restated by 0116,
  so an archived class's teacher still opens it.
- **The "stuck" threshold is written in four live bodies**, in two forms:
  `my_unit_tracker` (0116:917), `mixed_class_students` (0068:388) and
  `mixed_class_summary` (0092:83) over `mixed_recent`; `mixed_who_first`
  (0108:478) over its own count of today's pairs. (0066:1128 is a superseded
  definition.) **None of the D68 panel's lists hide stuck under a pass;** the
  tracker does (UT-3). See TG-15.

### The page

- `routes/UnitTracker.tsx` holds **both** trackers in one lazy module
  (`App.tsx:88-89`): `StudentTracker` (`/progress/:classId`) and
  `TeacherTracker` (`/classes/:classId/tracker`, the wording fields). Reached
  from "Unit tracker" on each class card (`routes/Classes.tsx:610`). It has
  no archived-class handling today.
- `lib/unitTracker.ts` (status keys, `TRACKER_WORDS`, `rowText`) is imported
  by the student page; its header says "Keep it out of the student shell".
  The RPC names live in the import-free `lib/unitTrackerRpc.ts`, so e2e
  mocks import production constants (P2).
- `lib/dbShapes.ts:60,106` stamps both tracker reads.
- The Archived classes list (`components/ArchivedClasses.tsx:53`) links only
  to the class's progress page.

### The neighbour this grid will be compared with

- **Class progress** (`routes/ClassProgress.tsx`, `class_progress` 0108:41):
  students as rows, activities as columns, one `<table>` with a caption,
  `th scope="col"` / `th scope="row"`, a sticky first column in a scroller,
  glyphs (`●` done, `◐` part-done, `—` not started) marked `aria-hidden` with
  words beside them, a per-column tally, a "hide names" device flag
  (`progress/common.tsx:54`, shared with Activity progress), "least done
  first", a CSV download and an "Archived" banner (0116). Each cell is a
  link to the student's work.

### How big a class can be

- The join cap is **50 live members, but not for every teacher:** a
  `teacher_caps_exempt` owner's classes have no cap (0033:431-437), and
  `move_class_member` (0116:1709) is a second way in. So there is no
  construction bound on students; TG-16 asks for one decision about it.
- A unit's rows are its chain's authored skills (single digits to low teens
  per chain today); a class's units grow through the year (10+ by year end).

## Decisions for the author

**TG-1 · One shared status helper; both reads use it.**
A new internal function, `tracker_statuses(p_class_id uuid, p_student_id uuid default null)`,
returns every column of `unit_tracker_rows` plus `student_id`, `passed`,
`stuck`, `taught`, `status` and a one-letter `code` (P passed, S stuck,
L learning, N not started), for every live member of the class × every row,
or for `p_student_id` alone (a non-member gets no rows; the callers gate).
- It owns the precedence AND the code letter, computed set-based:
  `unit_tracker_rows` ONCE, `fact_class_zone` and `mixed_basis` once,
  `mixed_recent` ONCE, `mixed_taught` once per student (lateral, matched on
  skill AND owner), one join to `dol_pass`.
- `my_unit_tracker` is restated to read its rows and statuses from
  `tracker_statuses(p_class_id, auth.uid())`, and keeps only the
  student-only parts (`harder`, the next-step walk), reading `passable`,
  `dol_activity_id` etc. from the helper's columns. It no longer calls
  `unit_tracker_rows` itself.
- The grid read (TG-6) calls `tracker_statuses(p_class_id)` and copies
  `code`; it never maps a status to a letter itself.
- Granted to no client role (like `unit_tracker_rows`, `class_is_open`).
- Side effect: the student page stops running `mixed_recent` per row.
- *Cost:* one new function and one restatement of `my_unit_tracker` (its
  `dbShapes` stamp re-read; the shape does not change). `verify-0074`,
  `verify-0079` B5b and `verify-0116` (an archived member gets "Not
  available") must stay green unchanged.
- *Alternative:* the grid copies the loop's tests. Cheaper, and exactly the
  drift the author asked to prevent.
- *Recommend:* yes.

**TG-2 · The guards: absolute expected cells, plus a single-source test.**
Comparing the student read with the grid alone is NOT enough: after TG-1 both
call the helper, so a wrong helper agrees with itself. So:
- **Absolute (the real guard):** a verify row seeds a fixture and asserts the
  EXPECTED code for every (student, unit, owner, skill) in BOTH reads,
  written out by hand in the verify script. The fixture must include:
  every one of the four statuses; a passed-and-stuck student (precedence);
  stuck only through a video pause try; **two students with different
  statuses on the same skill** (no cross-student leakage in the set-based
  join); **two owners sharing a skill id** (the owner match); and a skill in
  two units (no collapse). It asserts each status appeared (P9: never
  passing on an all-"Not started" fixture).
- **Agreement:** the same row also compares `my_unit_tracker` (as each
  student) with the grid, keyed by (unit, owner, skill), so the walk and the
  grid read can't diverge in what they pass through.
- **Single source (structural):** a `scripts/tests/` test using
  `scripts/lib/migrations.mjs` asserts that, among the LATEST definitions of
  live functions (comments stripped), the literal `'keep_practising'` and
  the precedence `case` appear in exactly one: `tracker_statuses`. Verify
  scripts and superseded migrations are out of scope by construction.
- **Mutation tests, once each, recorded in the as-built:** swap stuck and
  taught in the helper → absolute row red; drop the owner match → red; join
  `dol_pass` without the student → red; re-inline a status `case` in
  `my_unit_tracker` → structural test red.
- **App:** `TrackerGrid.test.tsx` renders one cell of each code and asserts
  glyph, word and colour class from the DOM; mutation: swap two glyphs → red.
- *Recommend:* yes, all of it.

**TG-3 · The teacher's words: "Getting stuck" for the teacher.**

| Key | Student page (UT-4, unchanged) | Teacher grid |
|---|---|---|
| `not_started` | Not started | **Not started** |
| `learning` | Learning | **Learning** |
| `keep_practising` | Keep practising | **Getting stuck** |
| `passed` | Passed | **Passed** |

D68 already gave teachers "Getting stuck" for this rule on the practice
panel. A `TEACHER_TRACKER_WORDS` map keyed by the same `TrackerStatus` type,
so a fifth status fails to typecheck in both. (Whether the grid shows stuck
under a pass is TG-15.)
- *Alternative:* the student's words everywhere.
- *Recommend:* yes.

**TG-4 · Colour + glyph + word, safe in grayscale and for colour-blind
readers.**

| Status | Glyph | Colour (tokens, light + dark) |
|---|---|---|
| Passed | `✓` | green fill |
| Learning | `◐` | blue tint |
| Getting stuck | `▲` | amber fill, dark glyph |
| Not started | `—` | no fill, muted |

- **The glyph carries the meaning; colour speeds the scan.** Four shapes
  stay apart in grayscale, for red-green colour blindness (green vs amber
  is the risky pair) and on a mono printer. Fills from existing tokens,
  each 3:1 against the canvas in both themes, glyph 4.5:1 on its fill.
- `—` and `◐` keep their Class progress meanings (not started / under way).
  `▲`, not `!`, since `!` reads as an app error.
- **The word:** in an always-visible legend above the grid (printed too)
  and in the cell's screen-reader text; a hover tooltip on the cell for
  sighted mouse users. Not printed inside every cell: it triples the cell
  width, so a unit stops fitting a laptop.
- *Alternative:* glyph + word in every cell (the TODOS shape said "glyph +
  word beside each colour"): unambiguous without the legend, about a third
  as many skill columns before scrolling.
- *Recommend:* glyph + colour in the cell, the word in legend, screen
  reader and tooltip.

**TG-5 · Layout: one table per unit; students down, skills across.**
- Each unit (keyed by unit + owner) is its own section and `<table>`:
  heading = unit name; columns = its rows in teaching order (header =
  `rowText`, clamped to two lines, full text in a tooltip); rows = students,
  alphabetical, as `class_progress` orders them.
- Students-as-rows matches Class progress. One table per unit, not one wide
  table with `colgroup`s: narrower, and a screen reader announces a small
  table. Units are one chain each in v1 (C-172), so no chain level.
- **A tally under each skill header**, in its own header row, not inside the
  skill's `th`: "18 passed, 3 stuck, 7 learning, 2 not started" shown as
  glyph counts (`✓18 ▲3 ◐7 —2`). It answers "who's stuck on what" without
  ranking students.
- **No next step, no "harder" note:** those are the student's page.
- **Empty states:** no students ("No students in this class yet"); no units
  (today's teacher empty text); Passed empty everywhere because no DoL is
  published yet: one quiet line under the legend saying passes appear once a
  unit's check is published (UT-12's consequence, said to the teacher).
- *Recommend:* yes.

**TG-6 · The read: one RPC, one jsonb.**
`class_tracker_grid(p_class_id uuid) returns jsonb`, DEFINER, gated by
`is_class_teacher(p_class_id)` (a deleted class refuses; an archived one
opens).
- Shape: `{ students: [{student_id, name}], units: [{unit, owner_id, rows:
  [{skill_id, label, wording, letters}], codes: ["PLSN…", …]}] }`, where
  `codes[i]` is student `i`'s string, one letter per row. 50 students × 100
  rows is about 5 KB of codes, with no per-cell ids.
- Names as `class_progress` builds them, live members only.
- ONE jsonb, so PostgREST's silent 1,000-row cut cannot apply; the helper is
  a row set but never called by a client, so `rowset-rpc-bounds.test.mjs`
  needs no entry. The name goes in `lib/unitTrackerRpc.ts` as
  `UNIT_TRACKER_RPC.grid`.
- **Timing at production values (P3):** a row on the playtest stack with the
  largest live class's size (and 50 at least) and every chain given, budget
  **under 300 ms** server time, in the as-built. Plus TG-16's large-class
  answer.
- **Freshness:** read on open, plus the Refresh line Class progress uses; no
  polling, never a reload under a working user.
- *Recommend:* yes.

**TG-7 · Where it lives: a "By student" view on the teacher tracker page.**
`/classes/:classId/tracker` gets a two-way switch: **By student** (the grid,
default) and **Row wording** (today's fields, unchanged), kept in the URL
(`?view=wording`).
- The class card's link keeps its name, **Unit tracker** (renaming changes an
  aria-label and e2e selectors for no gain). Class progress gains a
  "Skills by student" link beside its heading, which is also how an
  archived class's grid is reached (the Archived list links to progress).
- **The grid's code is its own lazy module and its own lib**:
  `routes/TrackerGrid.tsx`, loaded with `lazy()` from `TeacherTracker`, and
  `lib/trackerGrid.ts` (teacher words, glyphs, fetch, shape). Nothing goes
  into `lib/unitTracker.ts`, which the student's chunk imports.
- Reusing `progress/common.tsx` (hide names, Refresh) makes a chunk shared
  with Class progress; the Classes-journey budget is re-measured, and the
  shell must not move.
- *Alternative:* a new route `/classes/:classId/skills`.
- *Recommend:* yes.

**TG-8 · Projector safety: "hide names", no sorting by status.**
The grid shows who is stuck, by name; D68 ruled "nothing ranks students" on
shared screens (W-2 / DM-18).
- Reuses the **hide names** device flag (on in Class progress = on here).
- **No sort by status** in v1; rows stay alphabetical.
- *Recommend:* yes. TRIGGER for a sort: a teacher asks to see who is
  furthest behind.

**TG-9 · Archived classes (0116).**
- The grid opens (`is_class_teacher` is unchanged by 0116), with Class
  progress's "Archived" banner.
- **Row wording is hidden on an archived class** (A-3: an archived class's
  page hides changes). Wording is per teacher, not per class (UT-5), so the
  teacher edits it from any open class.
- **Honest limit:** the grid is derived, not a snapshot. A-9 removes a
  student with no checked work 400 days after the archive, and their rows go
  with them; an armed practice prune would also thin "stuck". So an archived
  grid is a readable record for the following year, not an archive of
  record. Printing it is the keepsake.
- A student removed from the class leaves the grid (as on Class progress);
  their passes stay in `dol_pass`.
- *Recommend:* yes.

**TG-10 · Hidden activities (0117) — a constraint ON 0117.**
Today a hidden activity's skill row stays with every status intact: the
`given` step never tests status, H-8 lets the `catalogue` step accept
`archived`, `mixed_taught` reads checks, `dol_pass` is insert-once. That is
what a teacher reading the year's record wants. **But** H-3 restates the
DoL link and "up next" to skip hidden activities. If 0117 does that by
filtering `given`, a unit whose only given activity is hidden vanishes from
the grid AND the student page.
- *Recommend:* yes, and write into 0117's design now: filter only the DoL
  link subselect and the up-next query, never `given`, with a verify row
  proving a unit whose only activity is hidden keeps its rows.

**TG-11 · Access: DEFINER through the helpers, no new table, no grant.**
- `class_tracker_grid`: `is_class_teacher`, never an inline ownership test;
  `revoke … from public, anon; grant … to authenticated`.
- `tracker_statuses`: revoked from `public, anon, authenticated`.
- Nothing stored about students: every status is derived on read (UT-9), so
  the compliance docs don't move (the migration header says so).
- Verify rows: a student, a teacher of ANOTHER class, and a deleted class
  each get `42501`.
- *Recommend:* yes.

**TG-12 · Accessibility of a big grid.**
- Real `<table>`s with a `<caption>` naming the unit, `th scope="col"`
  skill headers, `th scope="row"` names. Table navigation then reads the
  student, the skill and the word (e.g. "Aroha · Compute a unit rate ·
  Getting stuck"); the tally row is a separate row the reader can skip.
- **Cells are not focusable and not links in v1**: a 50 × 40 grid of links
  is 2,000 Tab stops.
- Each table's scroller is one focusable region (`tabindex="0"`,
  `role="region"`, `aria-label` = the unit), so arrow keys scroll it.
- Each cell: glyph `aria-hidden`, the word in an `sr-only` span; the tooltip
  sits on the `aria-hidden` glyph, so it is never read twice.
- The view switch is a radio group; the legend is a list.
- a11y lane: axe on the grid, plus a Tab walk proving one stop per unit.
- *Recommend:* yes. TRIGGER for clickable cells (drill into a student's
  tries on a skill): a teacher asks to see why a student is stuck.

**TG-13 · Print: reasonable, not a printed product.**
Baseline print rules: the switch and links drop, tables print at full width,
`break-inside: avoid` per table with the header row repeating, the legend
prints first, and the glyphs carry the meaning in mono. No `@page`
override. One print-lane baseline (regenerated on x86 only).
- *Recommend:* yes.

**TG-14 · The GUI rule.** A teacher read of derived data: no importer fence,
no capability, no `capabilityFacts` or `guiSurfaces` row. The page's one
editable thing, row wording, already has its GUI (UT-6). Met by
construction; noted in the as-built.

**TG-15 · Passed and stuck at once: what the teacher sees.**
The student page hides "stuck" under a pass (UT-3: don't tell a student who
proved a skill that they're stuck). The D68 panel never hides it. So with the
student's precedence, a teacher can read "Getting stuck: X" on the panel and
✓ Passed for X on the grid.
- *Recommend:* the grid shows ✓ with a small amber corner mark (and "Passed,
  getting stuck in practice" in the screen-reader text and tooltip), as a
  fifth code `Q` from the helper. UT-3's reason is about a student's
  feelings, which doesn't apply to the teacher, who needs the truth. TG-2's
  agreement row maps `Q` to the student's `passed`.
- *Cost:* one more code in the helper, the glyph table and the tests.
- *Alternative:* the student's precedence, and the legend says "Passed wins
  over Getting stuck". Zero cost; the panel and the grid then disagree.

**TG-16 · Classes over 50 (cap-exempt teachers).**
An exempt teacher's class has no member limit, so the grid has no hard
bound. A jsonb doesn't get cut, but a 300-student class makes a slow read
and an unreadable page.
- *Recommend:* no cap in the read; the timing row also runs at 200 students
  and is recorded. If that misses 300 ms, the page reads one unit at a time
  (the RPC takes an optional unit) before shipping. TRIGGER to revisit: an
  exempt teacher's class over 100 live members.
- *Alternative:* a hard refusal above N students.

**TG-17 · Passes earned in another teacher's class.**
`dol_pass` is per student, not per class, so the grid shows a pass a student
earned in another teacher's class (UT-1 ruled this for the student's own
page only).
- *Recommend:* show it. It is a fact about the student's skill, the same
  school's activity, and the student already sees it. The grid says nothing
  about where it was earned.
- *Alternative:* count only passes on this class's activities (a join to
  `section_checks` through this class's DoL activity, and a status the
  student page doesn't share, which TG-1 then has to carry as a flag).

**Filed, each keeping its TODOS trigger:**
- **Printed overview** (the school wants the paper version). TG-13 is "it
  prints legibly", not a designed handout.
- **Unauthored skills as rows** (the school wants the full grid before the
  chain is authored) and **rows by the school's own units** (the school
  asks): both are `unit_tracker_rows` changes, so the grid follows with no
  grid change.
- **Skills admitted only by a consolidation** (904 drafted): their review
  statuses are another code; TG-1's single helper and the shared
  `TrackerStatus` type make it a one-place change.
- **New, filed by this pass:** a CSV of the grid (a teacher asks for it in a
  report); a sort by status (TG-8); clickable cells (TG-12); the D68 panel's
  stuck tests moved onto one shared predicate (the struggling rule changes
  again; TG-2's structural test covers only the tracker).

## Author rulings 2026-12-09

**"Yes to all"**: TG-1…TG-17 as recommended. The choices with a stated
alternative, as ruled: TG-4 glyph + colour in the cell, the word in the
legend, screen reader and tooltip; TG-7 a "By student" view on the existing
tracker page (no new route); TG-15 the teacher sees ✓ with an amber mark
(code `Q`) when a passed student is stuck; TG-16 no hard cap, timed at 200
students, per-unit loading only if that misses 300 ms; TG-17 passes earned in
any class are shown. TG-10's rule is written into
[hide-activity-archive-class.md](hide-activity-archive-class.md) as H-9.
**The build waits for 0116 (229ed177) to be applied live** (author ruling,
2026-12-09). Rechecked the same day against 0116 as committed: no citation
in this doc had drifted from the copy read for the pass.

## Build order (after the rulings)

1. **Wait:** 0116 applied live by the author (ruling 2026-12-09). If 0117
   (hide) is built first, this migration follows it, and 0117 carries
   TG-10's constraint either way.
2. **Migration `NNNN_tracker_grid.sql`** (the next free number then):
   `tracker_statuses`, `my_unit_tracker` restated on it,
   `class_tracker_grid`. Same commit: `verify-NNNN` (TG-2, TG-6 timing,
   TG-11 posture), `pnpm db:index`, `pnpm db:types`, the `my_unit_tracker`
   `dbShapes` stamp re-read and bumped, the structural test. No bundle, no
   Edge Function: the only live step is `supabase db push --remote`.
3. **App:** `lib/trackerGrid.ts`, `routes/TrackerGrid.tsx` (lazy), the
   `grid` key in `lib/unitTrackerRpc.ts`, the view switch and archived
   handling in `TeacherTracker`, Class progress's link. Unit tests bound to
   rendered output; a11y and teacher e2e lanes; one print baseline.
4. A Fable review per step (SQL, then app). `pnpm verify` green. Commit on
   `main`; the author applies the migration live, THEN pushes (OV-7).

## Before the build: re-derive (P10)

- **The latest `my_unit_tracker` and `unit_tracker_rows`** (0116, and 0117
  if built: H-3, H-8, and TG-10's constraint). Build on whatever is latest.
- **`mixed_taught`, `mixed_recent`, `mixed_basis`, `fact_class_zone`,
  `is_class_teacher`**: latest definitions and arguments. If the skills
  diagnostic has landed, "taught" includes seeded skills; the helper must
  inherit that by calling `mixed_taught`, never by copying it.
- **Which bodies inline the stuck threshold** (0116:917, 0068:388,
  0092:83, 0108:478 today), for TG-15 and the filed predicate item.
- **The member cap and exemptions**, the largest live class and the widest
  class (tracker rows), for TG-6 / TG-16's timing rows.
- **Whether any published activity carries a DoL yet** (none on
  2026-11-01, UT-12), for TG-5's empty-Passed line.
- **The shell and Classes-journey budgets** after 0116 (161.5 KiB and
  19.5 KiB at 229ed177).
- **`lib/dbShapes.ts`'s `@shape-as-of` for `my_unit_tracker`.**

## Review

A Fable review read this doc against the code on 2026-12-09 (12 findings,
two HIGH). Both HIGH were about the guard: the agreement check alone compared
the helper with itself (now TG-2's absolute expected cells, with leakage,
owner and two-unit fixtures and their mutations), and the single-literal
test was broken by the grid's own letter mapping (now the helper emits the
code). Also folded in: the helper returns `unit_tracker_rows`' columns and
takes the zone; the 50-member cap is not universal (TG-16); passed-vs-stuck
differs from the D68 panel (TG-15); the stuck-threshold inventory corrected;
the grid's lib kept out of the student chunk (TG-7); archived classes hide
wording and the record is derived (TG-9); TG-10 written as a constraint on
0117; codes as arrays, units keyed by owner, the tally moved out of the
header, no double announcement; cross-class passes (TG-17) and empty states
surfaced.

## As built — 2026-12-09

Built the day the hold lifted (0116 and 0117 both live, read from the live
migration list). Migration **0118_tracker_grid.sql** + app; a Fable review of
the SQL and one of the app, every finding folded in or listed here.

**Database (0118).**
- `tracker_statuses(class, student default null)`: the one place the status
  is decided (TG-1). It returns `unit_tracker_rows`' columns plus `student_id`,
  `passed`, `stuck`, `taught`, `status` and `code`; the teacher's letter is
  read FROM the status (Q = passed and stuck), so the precedence is written
  once. Granted to no client.
- `tracker_unit_entry(...)`: the student page's per-unit tail (all_passed /
  up_next, 0117's H-3 line kept), split out so the restated loop closes a unit
  in one place. Granted to no client.
- `my_unit_tracker` restated on the helper: same gate, same output, units in
  `min(ord)` order (ties now deterministic). verify-0074, -0079, -0116 and
  -0117 green unchanged.
- `class_tracker_grid(class)`: `{students, units: [{unit, owner_id, rows,
  codes}]}`, codes one string per student in `students` order; with no
  students the units still come, codes `[]`.
- **Not in the design: `mixed_recent` restated for cost only** (same rows).
  Measured on the local stack, 200 students × 600 pause tries: the planner
  re-ran the pause-try branch once per member, calling `fact_class_zone` per
  row (2.1 s for that function alone). The zone is now looked up once and the
  tries materialized before the member join. The D68 panel, which polls it
  every 5 s, gains the same. verify-0066/0068/0079/0091/0092/0108 green.
- **Timings (TG-6 / TG-16)**, verify-0118 §C on a loaded laptop, 8 units × 8
  skills, every student with checks, pause tries and 30 mixed-practice first
  tries: **50 students 43–73 ms, 200 students 123–144 ms** (payload ~46 KB at
  200). Both under the ruled 300 ms (§C fails above it), so TG-16's per-unit
  fallback is NOT triggered. Two earlier drafts measured 19.7 s and 1.2 s at
  200 students (per-cell EXISTS over CTEs; a correlated per-unit code
  subquery); both rewritten as joins.
- **Proof (TG-2).** verify-0118 §B asserts hand-written expected cells in BOTH
  reads, plus each unit's next step and harder note, over a fixture with every
  code, two students differing on one skill, two owners sharing a skill id in
  two units, stuck through pause tries AND mixed practice, a DoL check in unit
  one that unit two must not inherit, a removed student, an archived and a
  deleted class, an empty class, and a settings change that flips a cell.
  Mutation-tested, each red then green: stuck/taught swapped, the owner match
  dropped, `dol_pass` joined without the student, the unit loop not resetting
  its next step, the window hard-coded.
  `scripts/tests/tracker-status-single-source.test.mjs` pins that only
  `tracker_statuses` says `'keep_practising'`, that both readers call it, and
  that neither re-decides (no status inputs or letters in the grid, no status
  words in `my_unit_tracker`); each assertion mutation-tested.
- Data map draft-86 (no personal data, nothing stored); migrations README row;
  `pnpm db:index`; types hand-applied in the 2.109 format, header re-hashed.

**App.**
- The teacher's page is its own chunk, `routes/TeacherTracker.tsx` (By
  student + Row wording), loaded with `import()` by a small `TeacherTracker`
  wrapper in `routes/UnitTracker.tsx`. A lazy route of its own in `App.tsx`
  was tried first and put its preload list into the student shell (+80 B), so
  the route still points at `UnitTracker.tsx`. The grid's lib is
  `lib/trackerGrid.ts`; the RPC name is `UNIT_TRACKER_RPC.grid`. Nothing
  grid-related is in the student's chunk (the wording view always was);
  `scripts/tests/tracker-chunk-boundary.test.mjs` walks the static import
  graph from the student page and fails if it reaches a teacher module
  (mutation-tested).
- The class card's link keeps its name, "Unit tracker"; Class progress has
  "Skills by student" beside its heading.
- **TG-4 correction:** the tints are light (they cannot reach 3:1 against the
  canvas and stay readable); the glyph carries the meaning at text contrast on
  its tint in both themes (by calculation ≥4.9:1 light; dark pairs higher).
- **TG-5:** the totals are a "Class totals" row at the top of the body, not
  inside the column headers, so no student's cell reads them out. The
  no-passes line shows when no cell is a pass (not "when no DoL is published":
  the read does not carry `passable`).
- App review (Fable) fixes: the grid read throws an `Error` (rpcOrThrow), so a
  refusal shows the refusal sentence, not "Check your connection"; on
  `?view=wording` no view renders until the archive read lands (never a flash
  of editable fields on an archived class; a failed read falls back to the
  read-only grid); each unit's region is named by its heading (announced
  once); print CSS outranks progress.css's sticky and `max-content` rules and
  drops the back link and controls; the view switch keeps other URL params.
- TG-12's Tab walk (one stop per unit table) and axe run in the student e2e
  lane (`e2e/student/unit-tracker.e2e.ts`), not the a11y lane.
- **Perf (corrected after CI went red, run 48205289559):** the first build
  imported `progress/common.tsx` and `progress.css`. Sharing them split the
  progress pages' shared chunk (`MisconceptionPanel` moved out), and the new
  chunk's name landed in the student shell's preload list: +135 B gz, over the
  161.5 KiB shell cap and the progress journey cap. (The earlier "local builds
  read about 0.1 KiB above CI" was wrong: local and CI agree.) The grid page
  now has its own small Refresh line and Hide-names hook (the same device
  flag) and its own copy of the table styles (`styles/trackerGrid.css`, tg-*):
  shell back to its baseline, progress 39.7 KiB. The home journey stays 4 B
  over its 9.1 KiB cap (9,322 B) with none of this work's modules in it: a
  cap question for the author.
- **Owed, not done here: TG-13's print baseline.** A `print-baselines` case
  and its x86 screenshot are tracked in TODOS (BUILD ORDER item 7).
- Browser check on the playtest stack (temporary rows for two students,
  removed after, counted before and after): every code drew as designed in
  light and dark, no page overflow, no console errors, and Ava's own page read
  learning / keep practising / passed where her grid row read L S P.
