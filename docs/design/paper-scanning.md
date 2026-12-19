# Paper scanning: print named copies, scan them in, mark on screen (design pass, 2026-12-19)

> **Doc status (checked 2026-12-20): RULED, NOT BUILT.** All 22 decisions (PS-1 to PS-22) were ruled as recommended by the author on 2026-12-20, including the explicit yes PS-12 needs to extend the armed photo sweep. Nothing is built; the spike on real paper comes first ("Build order"). It replaces `photo-grading.md` for the scanning flow.

**Rulings (author, 2026-12-20):** all of PS-1 to PS-22 as recommended. That
includes the two MS-25 amendments (PS-6: a code on every page and two on every
question; PS-14: no shaded code in v1) and PS-12's yes to extend the armed
photo sweep to scanned pages.

**What it is.** A teacher prints a class set of an activity, one named copy per
student. Students work on paper. The teacher scans the stack on the school
copier (or photographs it), uploads the file, and the platform files every page
to the right student and question. The teacher marks question by question on
screen, with the right answer key beside each answer, and releases the marks.
No machine reads the handwriting in this version.

**Why now.** MS-25 (ruled 2026-11-18) made bulk paper scanning the next arc
after student photos, and photos went on for the author's solo test on
2026-12-19. The curriculum side's printed quizzes and exams (their D51, ask 5)
are the main use: about 10 minutes a class to mark a quiz by hand and an hour
for an exam today, with marks kept outside the platform.

**What MS-25 already ruled:** a printed code on each page, named copies, a
shaded-code fallback for spares, a filing review, marking by question from a
cropped view, and the teacher's camera, reusing photo storage. This pass keeps
named copies, the filing review, marking by question and the camera.
**It amends two rulings:** PS-6 adds a code on every question as well as the
page code, and PS-14 drops the shaded code from v1.

---

## What exists (read in the code and live, 2026-12-19)

Surveyed by three read-only passes and live reads, then checked by an
independent review (2026-12-20). The file references are for the build to
re-check (P10).

**Printing.**
1. The print route (`/activity/:id/print`, `packages/app/src/routes/ActivityPrint.tsx`)
   prints the DRAFT if there is one, else the published version (:239).
   Pagination is the browser's; nothing records where anything lands on a page.
   Only the foldable layout measures heights (`lib/foldable/measure.ts`).
2. Forms A–D come from `printSeed(activityId, k)` = `print:<id>:v<k>`
   (`packages/viewer/src/print/printShuffle.ts:110`), worked out in the
   browser and stored nowhere. Option order and letters are shuffled at render
   time from that seed (`printShuffle.ts:23-28, 68-73`). Each form has its own
   key (`extractAnswerKey`, by block id, no positions). The cap of four is
   hard-coded (`ActivityPrint.tsx:585`).
3. Nothing per student: the print route reads no class or roster.
4. One QR encoder ships, `uqr` 0.1.3, lazy, used only by the phone handoff.
   There is no QR or barcode decoder and no PDF reader anywhere.
5. Printed blocks carry `data-block-id`, sections `data-section-id`, blanks
   `data-blank-id`.
6. **Rows print up to six columns side by side** (`packages/schema/src/layout.ts:63`,
   `viewer.css:157`), and `meta.print.columns` (1–3) exists (`document.ts:248`).
   Blocks nest (worked-example steps, `ChildBlocks.tsx:55`), tables hold
   blanks (`Table.tsx:255`), and a block's printed number can be hidden or
   custom (`schema/src/label.ts`).
7. The viewer and its print CSS ship in the student shell, which is at a fixed
   cap (`perf-budgets.mjs:260`; `viewer.css:2114`).

**Photos and storage (0093–0099).**
8. `student-work` bucket: private, JPEG only, 1.5 MB. Uploads are allowed only
   into the uploader's OWN reservation (`work_photo_reserved`: `student_id =
   auth.uid()`), and `photo_block_gate` requires a student. **A teacher cannot
   upload a page on a student's behalf today**, and the read policy
   (`work_photo_readable`, 0094:135) has no path for one.
9. Deletion: one `keep_until` clock per photo (7 days if never handed in; on
   hand-in the class year end + 30 days, at most 400; on release, release +
   30 days; never extended). A delete trigger queues the bytes, and the sweep
   (armed 2026-12-19) removes them. `sweep_work_photos_due` deletes only
   `work_photos` rows (0093:336-362).
10. **The sweep's orphan step deletes every object in `student-work` more than
    an hour old that has no `work_photos` row** (`work_photo_orphans`,
    0093:408-421). Scanned pages stored there would be deleted the first night
    unless it learns about them.
11. Reads are 10-minute signed links. A deleted photo can stay visible from
    Cloudflare's cache to the holder of an unexpired link (TODOS → "Photo
    deletion: the CDN copy outlives the delete").
12. Gate: `photos_allowed_for(activity)` = the global `photo_clearance` switch
    and a pilot activity OWNER (0099:62-82). The cost meters
    (`work_photo_usage`, 0093:427; 0098) count photos only.
13. The nightly purge lists its tables by name, and purges an account only when
    nothing references it (`purge_soft_deleted`, 0116:1836-2025).

**Grades.**
14. Every grade hangs off a `section_checks` row: `check_grades` (rubric, per
    criterion, `released_at`), `verdicts` per item. Rows are written only by the
    service-role `record_check`, and `activity_version_id` is NOT NULL.
15. **Quizzes and exams are printed from the draft and never published** (D51
    ruling 12, OV-9), so they have no version a check could point at.
16. No paper or teacher-entered score exists anywhere. The nearest is the
    lesson list's "did the check on paper" mark (0128), a status, not a score.
17. No per-item marks field exists (TODOS → "Printed exams and quizzes"). A
    short answer with no rubric counts as 1 point (`free-response.ts:44`).
    D51 puts marks per item, method marks and a fixed total in the test's
    marking guide (their decision log, ~line 2157).
18. Skills: blocks with answers (blanks, choice, matching, graph…) have a
    `skills` field; short answer, essay and photo boxes do not. The curriculum
    key `x_item_skills` is dropped by the importer like every `x_` key.

**Limits.** Heavy libraries get a `CHUNK_LEDGER` row and stay out of the shell;
a new teacher screen gets a `TEACHER_JOURNEYS` row (`perf-budgets.mjs`). Edge
Functions run in Deno with a CPU limit; the only image work is the phone
handoff's metadata strip.

---

## The shape, in one picture

```
Print for a class ─► paper_runs (the exact printed forms and their keys)
                     paper_sheets (one per copy: a student or a spare, form A–D)
        │  every page and every question carries a small printed code
        ▼
Students write on paper ─► teacher scans (copier PDF, or phone photos)
        ▼
Teacher's browser: read the codes, turn pages upright, find each question's box
        ▼
paper_pages (page image in student-work, with the question boxes on it)
        ▼
Filing review (spares, pages it could not place) ─► Marking screen (question by question)
        ▼
paper_marks ─► Release ─► the student sees marks and their pages; deletion clock starts
```

**Words used below.** A *run* is one "Print for a class". A *sheet* is one
printed copy (a student's or a spare), however many pages it has. A *question*
is a top-level block that takes an answer, numbered 1, 2, 3… in the run's
order; nested answers (worked-example steps, blanks in a table or paragraph)
are marked as part of their question.

---

## Decisions

### What this version does

**PS-1 · Teachers mark on screen; nothing reads handwriting yet.** The value
of v1 is filing and marking speed: no sorting a stack, the key beside each
answer, marks stored per question and per student. Machine reading waits on
the GPU box or a hosted-model ruling (ai-grading-assist.md; counsel Q14 (d)).
- *Not in v1:* automatic marking of multiple-choice bubbles. Trigger: marking
  multiple choice is the slow part in real use.
- **Recommend:** yes.

**PS-2 · Any activity, in the worksheet layout, columns included.** Quizzes
and exams first, but a worksheet works the same. Rows of columns work (PS-6
finds each question's box wherever it is). Scan copies force
`print.columns = 1` (whole-page newspaper columns), which is a print setting,
not the authored rows. The foldable layout is out (its panels are cut and
folded).
- **Recommend:** yes.

### Printing

**PS-3 · Named copies: "Print for a class" prints one copy per student.** The
teacher picks one of their classes. Each copy carries the student's name.
Forms rotate down the roster (A, B, C, D, A…), so neighbours rarely share a
form, and the teacher can set "everyone gets form A". Spares (default 3) print
with a blank name line.
- *Who gets a named copy:* the class's members on the platform. A student
  without an account gets a spare; the teacher can mark it, and its marks stay
  on the spare, with no name stored, until the student joins and the teacher
  files it to them.
- *Single-sided.* Each copy starts on a new page, and the print page asks for
  single-sided printing: two-sided printing would put one student's first page
  on the back of another's last, and a blank back side is a wasted scan.
  Two-sided is a later step (trigger: a teacher needs it), after the spike
  shows whether each copy can be padded to an even page count.
- *Cost:* the browser renders the document once per copy, so a class of 30 is
  30 copies in one print job. The spike measures the heaviest catalogue
  activity; if it is slow, the page prints in batches of 10.
- MS-25 ruled named copies; this keeps them.
- **Recommend:** yes.

**PS-4 · A print run stores exactly what was printed, and it is what gets
marked.** "Print for a class" saves a `paper_runs` row before printing. For
each form it stores the served document as it was shown (options in their
printed order and with their printed letters) and that form's answer key, not
a seed to recompute them. It also stores the class, who printed it and when.
Marking always uses the run, never today's draft or today's shuffle code, so
editing the activity or changing the code after printing cannot change a key.
- Reprinting a lost copy reprints from the run, with the same sheet code.
- **Recommend:** yes.

**PS-5 · Each run draws fresh random seeds for its forms.** Today a form's
seed is `print:<id>:v<k>`, which anyone holding the template can reproduce. A
run draws random seeds on the server, so a copied template cannot reproduce
that sitting's numbers or key (the TODOS idea "Teacher-chosen random form
seeds"). It protects numeric items only; a multiple-choice or worded item still
leaks to anyone holding the template. D51 keeps seeds per form, never per
student, and this does too.
- **Recommend:** yes.

**PS-6 · A code on every page and two on every question.** Every code holds a
format version and the sheet's random id, in the QR alphabet that fits the
smallest size (digits and capital letters; the id is 10 characters, about 50
bits). Two kinds:
- **The page code**, in the page's top margin, holds only the sheet: every
  page, including a cover, a reading passage or the tail of a long question,
  says whose it is. Running page margins depend on newer browser support
  (`@page` margin boxes), so the spike checks it. If it fails, a page with no
  code takes the sheet of the pages around it in the scan (copiers scan in
  order), and the filing review confirms.
- **Question codes**, at a question's top-left and bottom-right corners, hold
  the sheet and the question number. The box between them is the question's
  crop, wherever it sits: in a column, beside a figure, anywhere on the page.
  The codes' corners also give the page's rotation.
- A question too small to hold two codes (a one-line blank, about 1.2 cm
  needed) is padded to fit, so scan copies paginate a little differently from
  normal prints (PS-7).
- The codes hold no name, activity id or answer. A lost page reveals nothing
  without the platform.
- *Amends MS-25,* which ruled a page code only: pages are laid out by the
  browser, so nothing knows which questions land on which page, and a page
  code alone cannot cut a page into questions.
- **Recommend:** yes.

**PS-7 · Scan copies are decorated by the teacher's print page, not the
viewer.** A normal print stays exactly as it is today. For scan copies, the
app's print route adds the codes, the name, the form letter, the points
(PS-8), a light border per question and the padding, by decorating the
rendered page from its own code and stylesheet (`activityPrint.css`). Nothing
is added to the viewer or `viewer.css`, so the student shell does not grow.
- Hiding controls and keeping questions together are unchanged; heights can
  grow by the padding.
- The form letter and name on every page ride on the page margin (PS-6) and
  are spiked with it. Filing never depends on them: the codes carry identity.
- **Recommend:** yes.

**PS-8 · Points per question are set before printing, then locked.** Defaults:
1 point per answer box for a question with a key (blanks, choice,
matching…); a rubric's total for a short answer, essay or photo box with a
rubric, marked per criterion as on screen; 1 point for a short answer with no
rubric. The print page shows the points per question, the teacher can change
them, and they print beside each question. Printing locks them for the run.
Half points are allowed.
- **Recommend:** yes.

**PS-9 · An authored marks field, so a test's marks come from its file.** D51
authors marks per item and method marks in the marking guide (fact 17), and
typing points again for every class is waste. Add an optional `marks` field to
blocks that take an answer, read by PS-8 as the default. Per CLAUDE.md it
ships with the editor control and the importer key in the same slice, and the
curriculum side gets it through a capability row and pin bump, with a letter
asking for its exact shape (whole-question marks first; method marks as
criteria later).
- *Alternative:* run-only points (PS-8 alone). Smaller, but every class retypes
  them and the curriculum's marking guide stays prose.
- **Recommend:** yes, as its own slice after slice 1.

### Scanning in

**PS-10 · The teacher uploads a PDF or photos; the browser does the work.** A
"Scan in" page per run takes one multi-page PDF from the copier, or photos
(several at once, or straight from a phone's camera, since the page works on a
phone). The teacher's browser reads each page, finds the codes, turns the page
upright, works out each question's box, and uploads one JPEG per page with the
boxes as data.
- *Why the browser:* Edge Functions have a CPU limit and do no image work, and
  server-side image tools are a Pro feature. The student photo path already
  re-encodes in the browser (`photoUpload.ts`), which drops the file's
  metadata (EXIF, GPS); scan uploads do the same and get no server strip.
- *Cost:* two new libraries, both lazy and on this page only, each with a
  `CHUNK_LEDGER` row and the page a `TEACHER_JOURNEYS` row: a PDF reader
  (pdf.js), and a QR reader (the browser's own `BarcodeDetector` where it
  exists, with a small WebAssembly reader as the fallback, since Chrome on
  Windows lacks it). Sizes are measured at build.
- Pages are kept whole (long edge 2000 px, the 1.5 MB photo limit). The
  marking screen shows each question as a window on the page with the existing
  display-crop code (`cropWindow.ts`), and the teacher can widen to the page.
- Progress shows per page, and closing the tab part-way loses nothing already
  uploaded.
- **Recommend:** yes.

**PS-11 · A teacher upload path and read path in the same bucket.** Pages go
into `student-work` under their own folder (`scan/<run>/<page>.jpg`), through
a reservation only the activity's owner can open, gated like photos (PS-21).
Students cannot write there. A new read rule lets the owner read a run's pages,
and a student read their own sheet's pages once released. The cost meters
count scans as well as photos.
- **Recommend:** yes.

**PS-12 · Extending the armed photo sweep to scanned pages (your yes
needed).** The sweep deletes students' work and is armed, so changing what it
deletes is your call (CLAUDE.md). In the slice-2 migration:
- `paper_pages` gets the same delete trigger into the deletion queue, and
  `sweep_work_photos_due` also deletes due `paper_pages` rows. The armed job's
  command does not change.
- `work_photo_orphans` treats a `paper_pages` object as owned.
- Verify rows: a scanned page is never an orphan; a due page is deleted and its
  bytes queued; the pinned schedule row still passes.
- The live deletion proof gains a scan case, run once after the CDN item is
  fixed (TODOS).
- **Recommend:** yes.

**PS-13 · The filing review handles what the codes cannot.** After a scan,
one screen lists anything not filed automatically:
- **Spares:** shows the name line, and the teacher picks the student from the
  class list (type-ahead, Enter).
- **Pages with no readable code:** shows the page and the sheet the scan order
  suggests; the teacher confirms, rotates and retries, or picks the sheet by
  hand.
- **Blank pages** are recognised and skipped without asking.
- **Duplicates:** when two scans hold the same question for the same sheet,
  the teacher picks which to keep, per question.
- **Missing:** lists sheets with questions that have no page yet.
- **Absent:** the teacher marks a student absent for the run, which records
  them as missing, never as zero (D51 ruling 10).
- Unfiled pages are deleted after 7 days, like a photo never handed in.
- **Recommend:** yes.

**PS-14 · A spare's student is picked from the list; no shaded code in v1.**
MS-25 ruled a shaded-code fallback (bubbles a student fills in). Reading
bubbles reliably is its own piece of image work, and with named copies only
the spares need it, usually two or three a class.
- *Amends MS-25.* Trigger to build it: a teacher finds spares slow in real use.
- **Recommend:** yes.

### Marking and results

**PS-15 · Paper results get their own tables; they are not online checks.**
`paper_marks` holds one row per sheet and question: points earned (per
criterion for a rubric), points possible, optional comment, who marked it,
when, and when released.
- *Why not a `section_checks` row per student:* a quiz has no published
  version to point at (fact 15), checks are written only by the server's own
  grader, and a paper sitting would leak into views that mean "what the student
  did on screen" (first tries, DoL retakes, the tracker's passes).
- *Cost:* the class gradebook and progress pages do not show paper marks until
  PS-20 joins them.
- **Recommend:** yes.

**PS-16 · The marking screen goes question by question, across the class.**
One question at a time: each student's answer as a cropped window, the key for
that student's form beside it, and a points box (per criterion for a rubric).
J/K move between students (as in the grading queue), number keys enter points,
Enter saves and moves on. Saving is automatic, with a visible saved state.
"Hide names" applies. A whole-paper view per student is one click away.
- *Why by question:* marking question 3 for everyone at once is faster and
  fairer than marking each paper in turn, and MS-25 asked for it.
- **Recommend:** yes.

**PS-17 · Release shows the student their marks and their pages.** The
teacher releases a run (all students, or chosen ones). The student then sees,
on their progress page, points per question, comments, and their own scanned
pages. Before release they see nothing.
- What this exposes: the questions as printed on their pages, which they
  already held on paper. The same as handing back marked scripts; worth
  knowing if a form is reused for a resit (D51 ruling 3).
- Deletion follows MS-10: at release, release + 30 days; until then, the
  class's year end + 30 days, never more than 400. Exam moderation may want
  longer; that goes to counsel with PS-22.
- **Recommend:** yes.

**PS-18 · Mistakes can be corrected after release, with an audit trail.** A
page filed to the wrong student can be refiled at any time, and a mark changed
after release. Each refile and each changed mark writes an audit row, and the
student's view shows the corrected result. The page was visible to the wrong
student until the refile; the screen says so, so the teacher can tell them.
- **Recommend:** yes.

**PS-19 · A resit is a new run for the chosen students.** D51 allows one quiz
resit on a different form after the corrective. "Print a resit" makes a new
run from the same activity for chosen students, defaulting to a form each of
them has not sat. Both runs' marks are kept; which counts is a reporting
choice, made with PS-20.
- **Recommend:** yes, in slice 3.

**PS-20 · Results by skill, and the gradebook, come in a later slice.** v1
stores marks per question, which is what both need. Skills by question need
the curriculum side's `x_item_skills` imported (fact 18); a letter asks for its
exact shape when this slice is next.
- Trigger: the first quiz is marked on the platform.
- **Recommend:** yes.

### Gates and data

**PS-21 · One switch and one pilot list for photos and scans.** Scanning is
on wherever photos are (`photos_allowed_for`, keyed on the activity's owner):
the author alone today. A run can be made only by the activity's owner, for a
class they teach. A second pilot waits on Q14, the Pro plan and the CDN item,
as for photos.
- **Recommend:** yes.

**PS-22 · A counsel question for scanned pages, before a second pilot.** This
adds pages that carry a student's handwritten name and work, uploaded by the
teacher, and kept as student work. Q14 covers students' own photos; a new
sub-question (h) covers scans: the same retention (and whether exam scripts
need longer for moderation, Q14 (g)), who sees them, and a scan that passes
through school email when the copier sends PDFs that way, outside the
platform's control.
- **Recommend:** yes, drafted with slice 2 and sent with Q14.

---

## Data and compliance

New tables, all written through audited functions. The data map and retention
policy change in the same commit as each migration, and the nightly purge
learns each one by name (fact 13).

- **`paper_runs`** (teacher content): activity, class, each form's served
  document and key, points per question, printed by, printed at.
  - Activity: ON DELETE CASCADE, and `purge_soft_deleted` deletes runs before
    the activity, as it does versions. Deleting an activity that has runs asks
    first, naming how many runs and released marks go with it.
  - Class: SET NULL (the run and its marks outlive a deleted class).
  - Printed by: SET NULL when that account is purged.
- **`paper_sheets`** (student data): run (CASCADE), student (null for a spare
  until filed; CASCADE when the student's account is purged), form, the random
  sheet id, absent flag.
- **`paper_pages`** (student data): run (CASCADE), sheet (null until filed;
  CASCADE), the object name, the question boxes on the page, uploaded by (SET
  NULL), `keep_until`. Same clocks and deletion queue as photos (PS-12).
- **`paper_marks`** (student data): sheet (CASCADE), question, earned (per
  criterion for a rubric), possible, comment, marked by (SET NULL), marked at,
  released at. Kept as checked work is; the pages go sooner and the marks stay,
  as a photo's grade outlives the photo.

Who sees what: the activity's owner sees everything for its runs; a student
sees only their own released sheet. No anonymous path. Reads use 10-minute
signed links, so the CDN item (fact 11) applies equally.

---

## Build order, if all yes

**Before slice 1, a spike on real paper**, measured, not assumed:
- print coded pages, scan them on the school copier at its usual settings and
  photograph them on a phone, and measure how reliably the codes read, at what
  size;
- whether `@page` margin boxes put a code and the form letter on every page in
  the browsers teachers use (PS-6, PS-7);
- a 30-copy print of the heaviest catalogue activity (PS-3);
- that each copy starts on a new page when printed single-sided.

**A sample scan from the author's copier is the one input this pass cannot do
without.**

1. **Print runs and scan copies** (PS-2 to PS-8): `paper_runs` and
   `paper_sheets`, "Print for a class", the codes and decorations. Useful
   alone: named copies with forms spread across the room.
2. **Scan in and filing** (PS-10 to PS-14): `paper_pages`, the upload and read
   paths, the sweep changes, the two libraries, the Scan in page, the filing
   review. The Q14 (h) draft.
3. **Marking and release** (PS-15 to PS-19): `paper_marks`, the marking
   screen, release, corrections, resits, the student's view.
4. **The marks field** (PS-9), with its letter and pin bump.
5. **Later, each with its trigger:** skills and the gradebook (PS-20), shaded
   codes (PS-14), multiple-choice bubbles (PS-1), two-sided copies (PS-3),
   machine reading.

The curriculum side is told the shape by letter once this is ruled: slice 1
answers their D51 asks for the form letter on every page and a scan code, and
PS-9 their marks per item.

## Not in this pass

- Machine reading of handwriting or drawings (PS-1).
- Students scanning their own paper (that is the photo answer).
- The foldable layout (PS-2).
- Per-student seeded numbers (D51: seeds are per form, never per student).

## Review

An independent Fable review on 2026-12-20 checked the first draft against the
code. It confirmed facts 1–3 and 5–14 of the first draft and found eleven
major gaps, all folded in:
- the crop rule broke on rows of columns (PS-2, PS-6);
- pages with no question had no code (PS-6, PS-13);
- "a question" was undefined against nested blocks and hidden labels ("Words
  used below");
- a seed alone cannot reproduce a printed form (PS-4);
- points conflicted with printing them and with D51's authored marks (PS-8,
  PS-9);
- scan decorations would have grown the student shell (PS-7);
- the armed sweep's extension needed your yes (PS-12);
- deletion cascades and the purge were missing ("Data and compliance");
- the MS-25 amendment list named the wrong decisions (the intro);
- the form letter on every page had no mechanism (PS-6, PS-7, the spike);
- roster, absence, resit and misfiling gaps (PS-3, PS-13, PS-18, PS-19).

Its minor findings are in PS-6 (the code alphabet), PS-10 (metadata), PS-13
(duplicates per question), PS-17 (what release exposes, moderation) and PS-21
(the owner). A capability row is needed only for the marks field (PS-9), not
for the codes, which are not authored.
