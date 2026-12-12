# Year 11 Numeracy: a class's lesson list (design pass, 2026-12-12)

> **Doc status (checked 2026-12-13): PARTLY SHIPPED.** All 14 decisions are ruled as recommended (author, 2026-12-12 and 2026-12-13). NL-6 is PROVISIONAL until the HoD answers. Slices 1 to 3 (NL-1 to NL-7, NL-10, NL-12) are built; 0128 was applied live and `main` pushed on 2026-12-13. The tracker filter (NL-13, 0129) was applied live the same day. The checkpoint role (NL-8, NL-9) is not built.

**Source:** the department's "Numeracy Key Skills, Term 1 Weeks 1–5" sheet
(Year 11, lessons 0–20), read through the coverage map the curriculum side
checked on 2026-12-12. The map lists four platform requests: student-paced
release, department lesson labels, a video slot per activity, and a checkpoint
across chains that gates a check-in with the teacher. The curriculum session
sent them as notice, not as a numbered letter. The author asked for this pass
the same day.

**How the class runs (author, 8 Dec, from the map):** live teaching for each
concept, then self-paced work. Students mark as they go from the platform, the
workbook, the textbook or the board. A short video per concept is for students
who were away. The department's lesson order stays.

**In one paragraph.** Three of the four requests are one missing thing: a class
has a pile of activities and no ordered list of lessons. This pass designs that
list, with the school's own lesson names, a "Next up" for each student, and
check-in points. The fourth, video, is already built and waits on permissions,
not code.

## What exists (read in the code and the live database, 2026-12-12)

| Request | Today | So the gap is |
|---|---|---|
| Student-paced release | **Nothing is held back.** Every activity in a class is open from the moment it is added (0030). Order is "a suggestion, never a gate" (PA-6), and published means open to any admitted student with the link (OV-9 in [s9-cutover.md](s9-cutover.md)). | Order and "what's next". Home lists newest first, with due work on top (`orderForHome`). |
| Lesson labels | `class_activities` is keyed `(class_id, activity_id)` and holds a due date. No label, no position. A unit is one chain folder. | All of it. |
| Video per activity | Built (0078–0080): a clip stops at pause points. `video_clearance` is off, so students see none. No published activity has a clip. | The VP-8 checklist, and one mismatch (NL-11). |
| Checkpoint across chains | A DoL section names a skill per item. A consolidation belongs to one chain. Nothing records that a teacher checked in with a student. | The activity's marker, and the check-in. |

**Facts that shape the decisions:**

1. **Most lessons have no activity yet.** Four published activities bear on this
   block: decimals, powers of ten, rounding and unit rates. The map needs
   about 18. In early February most lessons will be workbook-only.
2. **One activity can serve several lessons.** `number.place-value.decimals`
   sits under lessons 1, 3 and 4. A label on the class's activity row could not
   say that, because the row exists once.
3. **Students would see "Year 7 Mathematics".** The viewer's top bar
   (`StudentViewer.tsx`) and the printed heading (`PrintDocumentLayer.tsx`)
   show the activity's `course:`. The four files say Year 7 or Year 8. The map
   says a band is a label, not a schedule, but a Year 11 student would read it.
4. **A checkpoint that names a `skill:` can break that skill's pass.**
   `dol_pass_skill` (0070) counts every catalogue activity with that primary
   skill as one of its parts, unless `consolidates_chain` is set. A checkpoint
   outside a chain folder gets no `consolidates_chain`, even marked
   `chain_role: consolidation`. The count then exceeds the registry's, and the
   skill's own DoL stops granting passes, and nothing says so:
   the importer files it as a consolidation, so its "too many parts" warning
   doesn't fire either.
5. **The unit tracker shows whole units.** Giving the class `rate.unit-rate`
   also shows the rest of the rates chain as "Not started" (UT-2), though it
   isn't in this course.

## Decisions

### The lesson list

**NL-1 · One new thing per class: an ordered list of lessons.** Each lesson has
a short label ("9"), a title ("Fractions + − × ÷"), an optional line for where
the work is ("Workbook p19 · see board"), and zero or more of the class's
activities in order. A lesson can also be marked as a check-in point (NL-6).
- An activity can sit in more than one lesson (fact 2). A lesson can have none
  (fact 1).
- *Alternative:* a label and a position on `class_activities`. Smaller, but it
  can do neither of those.
- **Recommend:** yes, as two teacher-written tables.

**NL-2 · The teacher writes it in the app, and can paste it.** A Lessons page
per class: add, rename, reorder (up and down buttons, as in the planner),
remove, and attach activities. Pasting one lesson per line fills the list,
because 20 lessons typed one by one is a poor first hour. "Copy from another of
my classes" covers a second class.
- The wording is the school's. It stays on the platform, like tracker wording
  (UT-5), and never goes to the curriculum repo.
- Attaching an activity that isn't in the class adds it to the class, through
  the same audited step as "Add to class". The page says so, because it puts
  the activity on students' Home. Only published activities can be attached.
  Copying a list to another class says how many activities it will add.
- *Not in v1:* sharing a list with another teacher. Trigger: a second numeracy
  teacher wants to use it.
- **Recommend:** yes.

### Moving through it

**NL-3 · "Student-paced" means everything is open and "Next up" moves by
itself.** Next up is the first lesson in the list the student hasn't finished.
They can open any lesson at any time.
- *Alternative (b):* each lesson opens when the one before is finished. Finished
  means checked, not correct, so a student can click through. It also blocks
  someone who was away for lesson 3 from joining lesson 5 with the class.
- *Alternative (c):* the teacher opens lessons. That is what the request asks
  to move away from.
- **Recommend:** (a), everything open. It keeps PA-6 and OV-9.

**NL-4 · When a lesson is finished.** When every activity in it is finished, by
the rule Home already uses (`isFinished`: every section checked, on this version
or an earlier one). Unmarked written answers don't hold a student up.
- An activity in two lessons counts in both. Finishing decimals in lesson 1
  therefore finishes lesson 3 as well, if that is all lesson 3 holds. That is
  honest about the work, but the list would skip lesson 3. The fix is content:
  give each lesson its own activity, or put the workbook pages on it (NL-5).
- **Only activities a student can open count.** A hidden, deleted or unpublished
  one is skipped. A lesson with none left behaves as a workbook lesson, so it
  can't hold Next up forever.
- **Recommend:** yes.

**NL-5 · Students can tick off workbook lessons.** A lesson with no activity
gets an "I've done this" tick, which the student can undo. Without it, Next up
would stop at the first workbook lesson, which in February is most of them.
- The tick is the student's word. The teacher's view says "ticked", not "done",
  so it never looks like checked work.
- A lesson with activities offers no tick. One with both activities and workbook
  pages counts its activities only.
- **A tick already made keeps counting** if the lesson later gains an activity,
  which will happen all term as activities are written. The new activity shows
  as not started inside the lesson. Adding an activity to a lesson that was
  finished by checking does reopen it.
- *Alternative:* Next up skips lessons with no activity. Nothing new is stored,
  but the list then ignores most of the course.
- **Recommend:** the tick.

### Check-ins

**NL-6 · What "gate" means. ⚠ This one changes the substance, so please check
it with your HoD.** A student reaches MC1, finishes it, and their Next up
becomes "Check in with your teacher". It stays there until the teacher records
the check-in.
- **(a) A signpost.** Next up waits. Later lessons still open if the student
  goes to them.
- **(b) A lock.** Later lessons refuse to open until the check-in. It would
  have to be enforced by the server, for this class only. It ends "published
  means open", and a student who finishes while the teacher is busy has
  nothing to do.
- **(c) Hidden on the list only.** It looks like a lock, but a shared link opens
  the activity. Not recommended, because it would promise a lock that isn't
  there.
- **Recommend:** (a). If the department needs students stopped, the answer is
  (b), as a separate design.

**NL-7 · What the teacher does.** The Lessons page has a "Ready to check in"
list: who, which check-in, how long ago they finished, and a link to their
answers. Two buttons: **Checked in**, which moves their Next up on, and **Not
yet**, which keeps the student there and shows them
"Your teacher wants to go over this with you". There is nothing to redo on the
platform: the teacher goes over it, then presses Checked in.
- The teacher can undo either. They can also check in a student who did the MC
  on paper.
- No note field. A written comment about a student needs its own compliance
  read. Trigger: a teacher asks for one.
- The list refreshes every 15 seconds while visible, like "Asking for you".
- **Recommend:** yes.

**NL-8 · The MC is an authored activity, made by the curriculum side.** Each MC
covers skills from several chains, scored automatically plus one explanation
(their D77).
- *Alternative:* build it from the practice banks, as a review period does. Only
  one chain (rates) has a bank, and a review runs on a class day, not when a
  student is ready.
- It must not count as a part of any skill (fact 4). **Recommend** a third
  `chain_role` value, `checkpoint`: no `skill:`, no chain, never a part, and the
  importer refuses a checkpoint that declares `skill:`. This is a joint
  contract, so it goes in the letter (NL-14).
- The importer should also refuse a consolidation outside a chain folder, which
  has the same silent effect today. Small, and worth doing first.
- **An MC grants no passes.** A pass still comes only from a skill's own DoL
  (DL-10). The result informs the check-in.

**NL-9 · How many tries at an MC.** Three shapes exist:
- *An ordinary activity:* unlimited tries, with solutions shown after the first
  check. Too loose for a mastery check.
- *Locked:* one try, and no teacher unlock exists (TODOS, filed with a trigger).
- *A DoL section:* one try, or two on different days when the first item has
  seeded numbers. It records a skill per item, so the check-in can say "missed:
  ordering negatives". It has no hints, and "Ask my teacher" is off there.
- **Recommend:** the DoL section with **one try**. With two, solutions stay
  hidden until the second is used, and a checkpoint has no pass to release them
  (no `skill:`, NL-8). With one, the student sees the solutions after checking
  and brings the result to the check-in. The importer refuses a checkpoint that
  would offer a second try.
- A checkpoint offers no targeted practice, because that reads the activity's
  one skill. The build must check the DoL screens don't offer it.

### What students see

**NL-10 · Home and the list.** On Home, a class with a lesson list shows one
row, "Next up: 6 · Rounding", and a link to "All lessons". The full list is its
own page, loaded only when opened. Activities in no lesson stay listed on Home
as now, with due dates. A class without a list doesn't change.
- Each lesson on the list reads Done, Next up or nothing. Never "behind" or
  "late".
- **One "next", not four.** Home already has "Continue" (the last activity
  opened), Today has the day's plan, and the tracker has its own "Next up" in
  catalogue order, which would disagree with the department's. For a class with
  a list, the tracker's line goes away. Continue stays, because it means "back
  to where you were", and Today stays the teacher's plan for the day.
- **Cost (corrected 2026-12-13):** Home is a lazy route, so its row is not in the
  student shell. Only the new page's route entry is, and the shell has about 5
  bytes left. Measure it; a raise needs the author.
- **Recommend:** yes.

**NL-11 · Video: nothing to build, but start the permissions now.** Students see
no clip until every VP-8 item is done: the HoD confirms the school's policy,
counsel answers, the privacy page and data map name the host, the
teacher-attached clips question is settled, the clip-answer cleanup is armed
with your yes, and you say yes. That is the longest wait in this block.
- **Mismatch:** a clip needs at least one pause, each stopping at a worked
  example with gaps that comes after it. A plain "watch this" video won't play.
  *Recommend* keeping the rule: one pause is enough, and it makes the student
  do something.
- A clip belongs to an activity, so a workbook-only lesson can't hold one.
  Trigger: the first video recorded for a lesson with no activity.

**NL-12 · Students never see a year level. RULED 2026-12-12.** The author: a
year label mainly makes students feel bad if they "aren't up to par", and
"teacher facing its okay to keep it".
- **Students:** the activity's top bar and the printed heading drop a leading
  "Year N" from the course line, so "Year 7 Mathematics" reads "Mathematics".
  Done where it is displayed, so nothing needs republishing.
- **Teachers keep it:** the course in My activities and the Bank, and the year
  in the number facts check.
- **The curriculum side doesn't change:** folder numbers and year bands stay, so
  there is nothing to ask them.
- **One edge:** the number facts live page is a teacher page headed "facts up to
  Year 8". It keeps the year under this ruling, but a class sees it if it is
  projected. Trigger to change it: a teacher projects that page.

- **As built:** one function, `studentMetaLine` (viewer), writes the line for both
  places. It drops a leading "Year 7", "Yr 7" or "Y7", with a stream letter
  ("Year 10A") or a range ("Years 7 and 8"). A year later in the name, or typed
  into a title or unit, still shows. No live activity had one on 2026-12-12.

**NL-13 · Keep the tracker to the course.** For a class with a lesson list, the
unit tracker and the teacher's grid show only skills that have an activity in
the list (fact 5). Other classes don't change. This amends UT-2 for those
classes.
- **Recommend:** yes, as the last slice.

**NL-14 · One letter, after you rule.** It tells the curriculum side what the
four requests became, and asks: the `checkpoint` role;
whether one try suits their MCs; which activity each of lessons 1, 3 and 4
should use; and which of the missing activities come first. Without the file marker and the MC files,
check-in points still work for paper MCs.
- **Recommend:** yes.

## Data and compliance

- **Teacher-written, no student data:** `class_lesson` (class, position, label,
  title, source line, check-in flag) and `class_lesson_activity`, which points
  at `class_activities`. Removing an activity from the class therefore removes
  it from its lessons.
- **Student data, one new table:** `class_lesson_mark` (lesson, student, kind,
  who marked, when) for the student's tick, "Checked in" and "Not yet". It needs
  a data-map row and a retention row in the same commit. Proposed:
  the same life as checked work, which goes when the student's account is
  purged, 400 days after their last class ends. It also goes when the lesson or
  class is deleted for good. So there is no new cleanup to arm. If a teacher's
  account is purged, the mark stays and "who marked" goes blank.
- "Finished" and "Next up" are worked out on each read, never stored.
- All writes go through audited functions. A student can write only their own
  tick, only in a class they belong to. The teacher of the class writes the
  rest.
- Names on the Lessons page follow "Hide names", so it can go on a projector.

## Build order, if all yes

First classes are in early February 2027.

1. **Years off what students see (NL-12, ruled).** Small, on its own.
2. **The list (NL-1 to NL-5, NL-10).** One migration, the teacher's Lessons
   page, the
   student's list, the Home row and the tracker's line.
3. **Check-ins (NL-6, NL-7).** Works with paper MCs from day one.
4. **The checkpoint role (NL-8, NL-9).** After their reply. The importer change
   goes live before the first MC file is imported.
5. **The tracker (NL-13).**

Slices 1 to 3 need nothing from the curriculum side.

## As built (slices 2 and 3, 2026-12-13)

Migration 0128; `routes/ClassLessons.tsx` and `lessons/CheckIns.tsx` (teacher,
`/classes/:classId/lessons`), `routes/StudentLessons.tsx` (`/lessons/:classId`).
The one rule for done, waiting and next is `class_lesson_states`; verify-0128
checks it against Home's own progress read. Choices made while building:

- **Home keeps two kinds of lesson activity on its own list:** unfinished work
  with a due date, and work with feedback ready. Hiding either would lose the
  student's only sign of it.
- **Any student can be checked in,** not only those who finished on screen,
  because some do the check on paper. Every mark can be undone.
- A class holds up to 100 lessons, and a lesson up to 12 activities.
- Copying a list works only into a class with no lessons.
- If the lesson read fails, Home and the tracker look as they did before.

**Slice 5, the tracker (NL-13), 0129.** One function changed,
`unit_tracker_rows`, so the student's page, the teacher's grid and the wording
page agree. The teacher's page says why fewer skills show, with a link to the
lessons. What the rule means in the odd cases:

- A list with no activities yet shows no skills, so a class on workbook lessons
  has an empty tracker until one is added.
- A hidden activity keeps its skill, as it does in a class without a list.
- A consolidation brings no skill of its own.
- No status is lost. Put the activity back in a lesson and its row returns.

## Not in this pass

- **Number facts for Year 11.** The check offers Years 7 to 10 only (0119), so a
  Year 11 class picks a lower year and switches skills on or off. No fact family
  covers fraction operations, ratio or percentage of an amount. That is a
  registry question for the curriculum side.
- **"Write your question before you ask me."** "Ask my teacher" sends no text,
  by ruling (ST-1). The sentence starter stays on paper.
- **The Folens tests.** They stay on paper.
- **Dates on lessons.** Due dates and the planner keep doing that. A lesson list
  has no calendar.

## Review

An independent Fable review on 2026-12-12 checked this draft against the code.
It found five major gaps, all folded in: the MC's tries and solutions (NL-9),
the silent half of fact 4, ticks that would have been lost (NL-5), lessons whose
activities can't be opened (NL-4), and competing "next" lines (NL-10). Its minor
findings are in NL-2, NL-7 and the retention line.
