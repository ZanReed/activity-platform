# Paper scanning: print named copies, scan them in, mark on screen (design pass, 2026-12-19)

> **Doc status (checked 2026-12-21): RULED, NOT BUILT.** All 22 decisions (PS-1 to PS-22) were ruled as recommended by the author on 2026-12-20, including the explicit yes PS-12 needs to extend the armed photo sweep. Nothing is built. The spike's no-paper half is done ("Spike results"; Safari checked by the author 2026-12-21). Of the three decisions it opened, S-1 and S-2 were ruled as recommended on 2026-12-20, and S-3 waits on the real-paper half, which runs on the author's home printer (ruled 2026-12-21; the school copier becomes a slice 1 acceptance check). It replaces `photo-grading.md` for the scanning flow.

**Rulings (author, 2026-12-20):** all of PS-1 to PS-22 as recommended. That
includes the two MS-25 amendments (PS-6: a code on every page and two on every
question; PS-14: no shaded code in v1) and PS-12's yes to extend the armed
photo sweep to scanned pages.

**Spike rulings (author, 2026-12-20): "S-1 and S-2 as recommended".** S-1:
margin boxes, plus the name and page code at the top of each copy's first page
in every browser, and a notice in browsers without margin boxes. S-2: a
per-copy id scope in the viewer, which amends PS-7. S-3 is open until the
paper half.

**Paper-half ruling (author, 2026-12-21): "Yes, home printer".** The paper
half runs on the author's home printer (no school copier access), and S-3 is
ruled from it with sizes chosen with a margin of safety. Reading the codes
off the real school copier becomes a slice 1 acceptance check.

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
- *Amended by S-2 (ruled 2026-12-20):* one exception. The viewer gains a
  per-copy id scope, so 30 copies on one page repeat no element id. It costs
  a few bytes of the student shell, under the standing yes to small raises.
  The decorations themselves stay in the print route.
- Hiding controls and keeping questions together are unchanged; heights can
  grow by the padding.
- The form letter and name on every page ride on the page margin (PS-6).
  Per S-1 (ruled), the name and page code also print at the top of each
  copy's first page, in every browser. Filing never depends on them: the codes carry identity.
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

## Spike results, no-paper half (2026-12-20)

Measured on the author's Mac (Apple M2 Pro, 16 GB, macOS 26.6) with the
harness in [`scripts/paper-spike/`](../../scripts/paper-spike/README.md),
which re-runs every result below unless it is marked as a one-off. The
real-paper half waits on the author's sample scan of `code-ladder.pdf`: code
reads off the school copier and a phone, and whether a code in the page margin
survives the printer's edge and a staple. Fable reviewed this section twice;
its findings are folded in, among them the edge test, the repeating header
(S-1 (c)), and class-print checks that now fail on a broken print, proven by
a mutation.

**How codes were read.** `qrscan` reads each PDF page with Apple's Vision
barcode reader, over the whole page and over overlapping 2-inch tiles (only
the top 2 inches for the long class prints). Vision is the reader Chrome's
`BarcodeDetector` uses on a Mac. A read proves a code is printed and decodable
on a clean render. It says nothing about toner, paper or a copier.

### 1. Margin boxes: a code, the name and the form on every page (PS-6, PS-7)

A 3-copy test page (`margin-boxes.mjs`, variant `margin`): each copy is its
own named page (`page: sheet-N`). Each `@page sheet-N` rule has its own margin
boxes: the copy's QR code top-left (an SVG data URL), "name · Form X"
top-right, and a page number bottom-right.

| browser | margin rules parsed | code + name + form on every page |
|---|---|---|
| Google Chrome 159 (installed) | yes | **yes**: 6 of 6 test pages (the class prints in §2 ran on Playwright's Chromium 149, not this) |
| Chromium 149 (Playwright) | yes | **yes**: 6 of 6, and every page of the class prints in §2 (742 in the two 30-copy prints, 1,779 across all ten runs), through the real print route, each page's code and name line checked against each other |
| Firefox 162 (installed, over WebDriver BiDi) | **no** (`CSSMarginRule` undefined; the `@page` rules keep 0 child rules) | **no**: no code, no name |
| WebKit 26.5 (Playwright's build of Safari's engine) | **no** (`CSSMarginRule` undefined; the `@page` rule exposes no child rules) | not printable headless |
| Safari 27.3 (installed, the author's print to PDF, 2026-12-21) | not probed (no headless driver) | **no**: 0 codes and no name line on all 6 pages (`qrscan` and the PDF's text; the same file printed from Chrome reads a code on 6 of 6). Safari printed its own header and footer (title, date, URL, "Page N of 6") in the margin instead. Each copy still starts on a new page (copies begin on pages 1, 3 and 6) |
| Edge | not installed | **not measured.** Edge is built on Chromium and is expected to match Chrome, but that is an expectation, not a measurement |

- **One copy, one named page, works.** One `@page sheet-N` rule per copy
  gives each copy its own code and name; a 30-copy print carries 30 such rules
  (§2).
- **A QR code prints in a margin box** as a sharp vector image in Chrome
  (`content: url(data:image/svg+xml,…)`).
- **The page counter runs across the whole print**: copy 2's first page reads
  "page 3". The codes carry identity, so this is cosmetic. Numbering each copy
  from 1 was not attempted.
- **Firefox starts each copy on a new page** too: named pages and the forced
  break work. With the break on every copy, the first included (variant
  `first-break`), Firefox prints a blank first page, so the break belongs on
  `.copy + .copy`.
- **The code sits at the paper's edge.** With a 0.5 in margin, the 10.5 mm
  code centred in the 12.7 mm margin starts about 1 mm from the paper's top
  edge. That is inside most printers' unprintable band, and top-left is where
  a stapled copy is stapled. A PDF cannot show either. The code-ladder sheet's
  pages 3–5 test codes in margin boxes at 0.5, 0.6 and 0.75 in margins, in the
  top-left, top-right and bottom-left corners (S-3).

### 2. A 30-copy class print (PS-3)

Through the teacher print route, with a temporary `?spikeCopies=N` mode
(`print-copies.patch`, never committed). It renders N copies with forms
rotating A–D, each copy its own named page carrying §1's margin boxes. It ran
against a production build, with the PDF written by `page.pdf()`: the same
Blink print layout Ctrl+P uses, but not the print-preview dialog, its PDF
viewer process, or a low-memory machine. The pilot catalogue has no quiz or
exam yet. These two lessons are its largest files, with the most figures, at
11–14 pages a copy, far heavier than a quiz.

| activity | copies | pages | main-thread long tasks (≥ 50 ms) | PDF | PDF size | JS heap | browser memory (peak, all its processes) |
|---|---|---|---|---|---|---|---|
| Nets (12 figures, 9 choice) | 1 | 13 | none | 0.10 s | 0.3 MB | 7 MB | 373 MB |
| | 10 | 137 | 0.05 s | 0.4 s | 2 MB | 11 MB | 535 MB |
| | 30 | 412 | 0.24 s | 1.2 s | 5.6 MB | 23 MB | 849 MB |
| Which transformation (9 figures, 3 graphs) | 1 | 11 | none | 0.08 s | 0.4 MB | 7 MB | 373 MB |
| | 10 | 110 | none | 0.4 s | 2 MB | 13 MB | 604 MB |
| | 30 | 330 | 0.25 s | 1.3 s | 5.7 MB | 25 MB | 855 MB |
| **CPU slowed 4×** (a stand-in for a slow laptop; it does not model a 4 GB Chromebook's memory): Nets | 30 | 412 | 0.95 s | 4.4 s | 5.6 MB | 23 MB | 844 MB |
| Which transformation | 30 | 330 | 1.25 s | 4.9 s | 5.7 MB | 30 MB | 837 MB |

Figures are from the last of three runs. Browser memory varied between runs:
the 30-copy Nets print peaked at 672, 848 and 849 MB.

- **One print job of 30 is fine on this machine; PS-3's fallback of batches
  of 10 is not needed here.** All copies reach the page in one React commit.
  Memory a little more than doubles from one copy to thirty. A teacher's
  Chrome rebuilds its preview whenever a print-dialog setting changes, so on a
  slow machine each change could cost about 5 s. **Slice 1's acceptance
  includes Ctrl+P on a 30-copy run on a school machine**: the real dialog and
  real hardware, which this did not measure.
- **Thirty copies repeat 49–57 element ids.** Among them are the graph clip
  paths (`gclip-<id>`, from `packages/graph-kit/src/static-svg/graph-svg.ts`,
  referenced by `url(#…)`) and the printed block numbers (`blocknum-<id>`,
  `ViewerContainer.tsx`, referenced by `aria-labelledby`). A repeated id
  resolves to the FIRST copy's element, so a later copy's graph would be
  clipped by copy 1's clip path, and a screen reader's label points at copy 1.
  Whether that changed a printed figure here was not checked; the fix does not
  depend on it (S-2).
- **Forms differ in length**: Nets prints 13 pages on some forms and 14 on
  others.

### 3. Each copy starts on a new page, single-sided

The class-print spec puts invisible text sentinels in each copy. The start
sentinel sits at the copy's top. The end sentinel is the copy's last in-flow
element, with no height, so it lands where the copy's content ends: content
that spills past the copy's box carries it onto another copy's page. The spec
then checks, on every page of the PDF:
- exactly one code;
- the margin's "Student N · Form X" matches that code's copy and form;
- each copy's start and end sentinels fall on the first and last page carrying
  its code;
- each copy starts on a later page than the previous copy ends.

It also checks that the sentinels leave the page count unchanged, and it
fails the test on any break. A mutation proves it can fail: cutting each
copy's box to 200 px, so its content spills over the next copies, turns it
red: 8 problems on a 3-copy print, among them "copy 1's sentinel on copy 0's page". **All ten margin-box runs pass at 200 dpi:
1,779 pages.** That is 1, 10 and 30 copies of both activities, plus 1 and 30
again with the CPU slowed 4×, and includes the two 30-copy prints' 742 pages. The 3-copy test page shows the same in Chrome
and Firefox: each copy's heading opens pages 1, 3 and 6.

**For the later two-sided step (PS-3):** `break-before: recto` (variant
`recto`) does NOT insert a padding blank page in Chrome 159, Chromium 149 or
Firefox 162; all three treat it as a plain page break. Padding a copy to an
even page count needs another mechanism. That is a fact for that step's
trigger, not a v1 change.

### 4. The smallest QR code for the payloads (PS-6)

`qr-size.mjs`. A 10-character sheet id of digits and capital letters keeps
every payload inside QR's alphanumeric mode, and `uqr` picks that mode itself:

| error correction | `P1:<sheet>` (13 chars) | `P1:<sheet>:<n>`, n ≤ 99 (16 chars) | n ≤ 999 (17 chars) | the same text in byte mode |
|---|---|---|---|---|
| L (7%) | version 1, 21×21 | version 1 | version 1 | version 1 |
| **M (15%)** | **version 1** | **version 1** | **version 1** | version 2 (25×25) |
| Q (25%) | version 1 | version 1 | version 2 | version 2 |
| H (30%) | version 2 | version 2 | version 2 | version 3 |

**Version 1 at level M covers every payload.** Its printed size is 21 modules
plus the quiet zone: at 0.4 mm a module, 8.4 mm (10 mm with a 2-module quiet
zone); at 0.5 mm, 10.5 mm (12.5 mm); at 0.6 mm, 12.6 mm (15 mm).

**The reader matters as much as the size.** On a clean render Vision read all
30 codes of the code-ladder's page 1 (0.33 mm to 0.8 mm modules) at 150, 200
and 300 dpi, but only when reading tiles. Reading the whole 300 dpi page at
once, it found only the 0.8 mm row and one 0.6 mm code. Two one-off earlier runs with Core Image's QR detector, not re-runnable from
the harness, point the same way: it found 10 of the ladder page's 30 codes at
300 dpi, and missed every page of one copy (11–14 pages of 10.5 mm codes) at
150 dpi. Slice 2's reader should look where codes are
expected (the margin and the question corners), not across a whole page at
once. Which module size reads off real paper is the paper half's question.

### What the spike changes: decisions before slice 1 (S-1, S-2 ruled 2026-12-20; S-3 open)

**S-1 · Where the page code, name and form letter go.** **RULED (a) + (d)
as recommended, 2026-12-20.** PS-6 put them in
`@page` margin boxes. Chrome prints those; Firefox and Safari do not
(Safari 27.3 confirmed by the author's print, 2026-12-21). Without
them, a copy printed in those browsers carries **no student name on any
page**, which breaks PS-3's named copies ("each copy carries the student's
name"), not just filing.
- (a) **Margin boxes only, with a notice elsewhere.** The print page detects
  a browser without margin boxes (`CSSMarginRule` undefined) and says before
  printing: "For the student's name and a code on every page, print from
  Chrome." Question codes still print, and PS-6's fallback (a page with no
  code takes the sheet of the pages around it, confirmed in the filing
  review) still files the pages. But the copies cannot be handed out by name.
- (b) Refuse to print scan copies outside Chrome (and Edge, once checked).
- (c) **A repeating table header per copy** (Fable's suggestion). Each copy
  is a one-cell table whose `<thead>` holds the code and name. On the test
  page it repeats on every page in Chrome, Chromium and Firefox, inside the
  printable area, and loses no text (variant `thead`). **Through the real
  print route it fails.** A copy's last section ("Check for understanding",
  in Nets) escapes the table cell and prints with no header. Alone, it runs
  onto 2 pages past the table: the end sentinel lands on page 15, the last
  header on page 13. In a class print it prints OVER the next student's first
  pages, so a 30-copy run is 392 pages instead of 412, with 149 problems. The cause is not diagnosed. A
  forced page break inside a table cell (`viewer.css:2215`,
  `[data-page-break]`) is a candidate, not confirmed. If the fix fits in
  `activityPrint.css`, PS-7 allows it; if it needs the viewer, PS-7 does not.
- (d) **The name and the page code at the top of each copy's first page**, in
  the page itself. This works in every browser, but helps page 1 only.
- **Recommend:** (a) + (d). Every copy carries its student's name and code on
  page 1 in any browser, so named copies (PS-3) hold everywhere. Chrome adds
  them to every page. Elsewhere the notice says what is lost, and PS-6's
  fallback files the later pages. Which browsers the school's machines run is
  the author's knowledge, not measured here. Name Edge in the notice only
  after it is checked. (c) stays open if its cause turns out to be a print
  style fix.

**S-2 · Repeated element ids across copies.** **RULED (a) as recommended,
2026-12-20; amends PS-7.** Every id inside a copy must be
unique to that copy.
- (a) **An id scope in the viewer**: the graph clip path and the block-number
  label take their id from a per-copy prefix (React's `useId` or a prop). This
  amends PS-7 ("nothing is added to the viewer") by a few bytes of the student
  shell, under the standing yes to small raises. It also fixes any other page
  that ever shows two viewers. A guard: a 2-copy print has no repeated id,
  mutation-tested.
- (b) The print route rewrites every id and every reference to it
  (`url(#…)`, `href`, `aria-*`) per copy after rendering. The viewer stays
  untouched, but this breaks silently the day the viewer adds a new kind of
  reference.
- (c) One iframe per copy. Isolated, but 30 documents, with the margin-box
  rules repeated in each.
- **Recommend:** (a).

**S-3 · The code's size and the scan copy's margin wait for the paper half.**
**Open.**
Version 1 at level M is settled. Two things are not, and both need real
paper (the author's home printer, ruled 2026-12-21): the module size (0.4, 0.5 or 0.6 mm, from the ladder page), and how
far from the paper's edge the page code must sit to survive the printer and a
staple (the edge pages). The answer sets a minimum top margin for scan copies
(the margin box is only as tall as the margin) and may move the page code to
the top-right corner, away from the staple.
- **Recommend:** yes, nothing on either is built before the scan comes back.
- **Home printer, not the copier (ruled 2026-12-21).** A home printer is
  probably no better than the school copier, so codes that read off its
  paper should read off the copier's. To lean the test toward the hard case:
  one run in draft or toner-saving mode, at 100% scale; a scan at 200 dpi
  black-and-white as well as the default (or, with no scanner, a phone
  document scan plus plain photos). The edge pages are printer-specific: a
  copier may clip a different band, so the edge answer carries over least,
  and S-3 picks a margin with room to spare.
- **Slice 1 acceptance:** codes printed at S-3's size read off a stack
  scanned on the real school copier, edge codes included.

## Build order, if all yes

**Before slice 1, a spike on real paper**, measured, not assumed:
- print coded pages, scan them on the school copier at its usual settings and
  photograph them on a phone, and measure how reliably the codes read, at what
  size. **Open: waits on the author's home-printer print and scan of
  `code-ladder.pdf` (ruled 2026-12-21, S-3); the school copier moves to
  slice 1's acceptance.**
- whether `@page` margin boxes put a code and the form letter on every page in
  the browsers teachers use (PS-6, PS-7). **Done:** Chrome yes, Firefox no,
  Safari no (27.3, the author's print; S-1); whether the margin survives the printer's edge
  is on the code-ladder sheet.
- a 30-copy print of the heaviest catalogue activity (PS-3). **Done:** one job
  is fine on the author's Mac; the real dialog on a school machine is a
  slice 1 acceptance check.
- that each copy starts on a new page when printed single-sided. **Done:** yes.

**A sample scan of the code-ladder sheet (home printer, ruled 2026-12-21) is
the one input this pass cannot do without.** Slice 1 starts after the paper half and the author's ruling on S-3
(S-1 and S-2 were ruled 2026-12-20).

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
