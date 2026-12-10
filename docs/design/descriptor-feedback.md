# Descriptor feedback on practice (design pass, 2026-12-10)

> **Doc status (checked 2026-12-10): RULED, NOT BUILT.** Ruled 2026-12-10 (see "Rulings" just below): practice feedback stays right/wrong; no practice-derived level is built (the curriculum side's C-209 recommendation, adopted by the author); DF-12 (E-5) is ruled; its (a) link is built (2026-12-10). Sections 3–9 are the design record the rulings answer.

**The ask (author, 2026-12-10, after talking to the Head of Department):** give students feedback on
non-graded work in the five NZ refreshed-curriculum descriptors (**Emerging, Developing,
Consolidating, Proficient, Exceeding**), instead of or alongside today's "checked" and tallies. This
pass also settles **E-5** (TODOS → "Group E follow-ons"; [ui-review-group-e.md](ui-review-group-e.md)
E-5), whose trigger (due dates, E-7) has fired: E-7 was built on 2026-11-13.

## Rulings (author, 2026-12-10)

The author agreed with the curriculum side's recommendation in their C-209 (drafted in answer to
B-270). This section supersedes the recommendations in §3 wherever they differ.

- **R1. Practice feedback stays right or wrong.** Each question keeps its right/wrong mark and each
  sitting keeps its count. No descriptor word goes on a question, a section or a practice sitting.
- **R2. No practice-derived level is built (C-209 option (a)).** Descriptors come only from unit
  tests (D74), as the curriculum's ruling 10 is written. DF-2 … DF-11 and DF-13 are **filed, not
  built**.
- **R3. Option (c), students seeing a level, is declined**, even behind a teacher switch. A level on a
  child's practice is feedback about the self rather than the task (Kluger & DeNisi 1996; Hattie &
  Timperley 2007; Butler 1988). The unit tracker's per-skill statuses are the students'
  skill-by-skill picture.
- **R4. Option (b) is pre-agreed, and nothing is built until its trigger.** The shape:
  - teacher only, never students, never a report;
  - worded about the questions with the tier code ("secure on P-tier questions"), never a
    descriptor word;
  - only on skills whose DoL is passed. Where no pass-granting DoL is live for a skill (DE-10),
    the skill shows nothing;
  - the count shows beside it ("4 of 5 first tries, 2 days"), with the minimum count set from the
    live row count (DF-3's slice 0).

  **Trigger:** the department answers D69 yes (practice or DoL evidence informs the band) **and** a
  live row count shows enough first tries per skill per tier.
- **R5. A D66 tier is not a stand-in for a descriptor.** Tier codes (D, C, P, E) never render as
  descriptor words anywhere, teacher views included. DF-5's descriptor-word branch is withdrawn.
- **R6. Strand reaches a registry on a trigger.** The curriculum side adds each skill's resolved
  reporting strand to a mirrored registry once the school sets its first 2027 reporting window
  (DF-11's trigger). Until then it lives only in their graph.
- **R7. DoL rubric words stay A, M, E.** The author asks the HoD which words the department's junior
  rubrics use. If they have their own (for example N/A/M/E), that becomes a school-band locale by a
  new letter. The curriculum side fixes its five `x_dol_rubric_levels:` drafts.
- **R8. E-5 (DF-12) as recommended: (a) yes, (b) yes, (c) stays filed.**
  - (a) The completion panel gets a "See your progress" link (Home's name for the unit tracker
    page, `/progress/:classId`) when the student arrived from a class. **Built 2026-12-10**: the
    class id rides in router state (`lib/viewerEntry.ts`) from Home's rows and Continue card, the
    Today page and the tracker's next link. A DoL-practice round trip or a re-sign-in drops it, and
    the panel then shows only "Back to my classes". The "Up next: …" half stays filed with its
    trigger.
  - (b) No score and no level on Home.
  - (c) Past attempts stay filed, with the trigger "a student or teacher asks to see an earlier
    check of a section".

## 1. What the scale is, and what the curriculum side has already ruled

Read from the curriculum repo (read only, never edited from here):

- **The national rule** (`docs/research-school-assessment-2026-10.md`). From 2026, Years 0–10 maths
  is reported at least twice a year on the five descriptors. A descriptor is judged against the
  year-level Progress Markers in six strands. Proficient is the end-of-year goal, and being below
  Proficient mid-year can still be on track. **From 1 Jan 2027** the report must show progress by
  strand. The Ministry and NZCER both say the descriptor is **an overall teacher judgement from
  several sources**, and that published thresholds are "not automatic cut scores".
- **D51 ruling 7** (`decision-log-additions.md` ~2163). Every Y7–10 skill resolves to one reporting
  strand: its own `strand` if it declares one, otherwise its thread's. Each assessment comes with a
  class results sheet that has one column per strand.
- **D51 ruling 10, the grading defaults** (~2196). "**Practice is never graded.** That covers
  activities, DoLs, banks, mixed practice and homework." The ruling also says "How a school grades
  is its own call": these are *defaults*. The platform has already acted on that sentence. MP-9
  (amended) shipped a per-class **graded** toggle for mixed practice (`set_mixed_settings(p_graded)`,
  0066). When it is on, the student sees "Practice score: r of n" (`practice/MixedDone.tsx`), and
  [mixed-practice.md](mixed-practice.md) records that the curriculum side was told, not asked.
- **D51 ruling 11** (~2213). The link between practice and quiz results is shown to students, with
  their practice record beside each quiz score.
- **D66** (~2602; built here as 0070 §H). Every bank template carries `tier: D | C | P | E`, the
  school scheme's tier, stored as `practice_item.tier`. Students are served D and C templates; P and
  E are added after the skill's DoL pass (`mixed_tier_ok`), **or when no pass-granting DoL for the
  skill is live (DE-10)**. **No tier is Emerging.** Untagged templates are never filtered.
- **D74** (~2707). The reportable instrument is the school's printed unit test. Its band comes from
  four `cutoffs:` percentages on the paper's meta, and a `track: basic` paper is capped at
  Consolidating. This platform has **not** shipped `cutoffs:` or `track:`, and it stores **no
  unit-test marks**.
- **D69, parked "for the HoD meeting"** (`open-questions.md` ~122). *Should part of a reported band
  come from mastery (best DoL results), and not only the unit test?* The HoD's suggestion sits next
  to this question, which is still open on their side.

**The tension to name up front.** A descriptor attached to practice reads as a grade, and the 80%
practice target only works when mistakes cost nothing. This design meets that tension in four ways:
by wording, which describes **the level of the questions a student succeeds at**, not the student
(DF-5); by audience, with the teacher seeing it first (DF-7); by keeping it off Home (DF-12b); and by
asking the curriculum side (§9).

## 2. What the platform has today (checked against the code)

| Surface | What the student sees | Where |
|---|---|---|
| Section check | "Checked: 4 of 6 right · 2 left blank · 1 written answer goes to your teacher" (C-3) | `viewer/src/container/ViewerContainer.tsx` |
| DoL check | "Passed: 5 of 6 right." or not passed | same file, the DoL line |
| Activity top bar | "k of n sections checked" (S5) | `routes/StudentViewer.tsx` |
| Activity end | Completion panel: "All sections checked ✓ / Your teacher can see your work. / Back to my classes" | `StudentViewer.tsx` ~1046 |
| Home | Not started · Started · In progress (k of n) · Done ✓ · Started / Done (earlier version) | `lib/classActivities.ts` `progressLabel` |
| Unit tracker | Per skill: Not started · Learning · Keep practising · Passed; plus each unit's next step | `tracker_statuses` (0118, the one status rule), `lib/unitTracker.ts` |
| Mixed practice end | "You got r of n right." and, if graded, "Practice score: r of n" | `practice/MixedDone.tsx` |
| DoL targeted practice end | "You tried k of n, r right." | `routes/DolPractice.tsx` |
| DoL rubric | The level **word** (A/M/E, or the teacher's own) appears on the teacher's marking screen only. **But** released feedback shows each rubric line's earned/max with its label and description (0115), so a released rubric shows which levels were met. | `ActivityResponses.tsx`; `viewer/src/blocks/ReleasedFeedbackCard.tsx` |

What the data **can** support honestly:

- **Mixed-practice first tries on tier-tagged templates.** `mixed_attempts` (keyed
  `(session_id, seq)`) joins `mixed_session_items` (`owner_id`, `item_id`, `fingerprint`), which
  joins `practice_item (owner_id, item_id).tier`. That's two hops. Re-try rows (`retry`, 0091) are
  excluded, as `mixed_recent` already does. Review-period sessions count. Discrimination items
  (no single skill) are excluded. A served row whose `fingerprint` no longer matches the current
  template has changed since (the fingerprint covers the tier), so it's excluded rather than read at
  a tier it wasn't served at. Retired templates drop out.
- **DoL pass per skill** (`dol_pass`).

What it **cannot** support honestly:

- **A section or activity check.** Lesson sections carry no tier, and "4 of 6 right" on one section
  isn't evidence for a descriptor.
- **DoL targeted practice.** It's one session per DoL version, 4 items, offered only after one
  failed try (so D/C only), and chosen to hit the student's shown misconception (a biased sample).
  Its table is ruled "never scored, never read by mixed practice or the teacher panel" (TP-2/TP-7,
  0072). This design keeps that ruling.
- **Emerging.** No tier is tagged Emerging. "Not yet secure at D" can't tell Emerging apart from
  "not practised enough".
- **Above C before the DoL pass.** By D66 a student isn't served P/E before the pass (where a DoL is
  live). Before the pass, the reading can only say D or C, and it partly restates the pass. Its
  real information is D vs C before the pass and P vs E after it.
- **Strand.** No strand field reaches this repo (no registry, mirror or importer carries one).
- **Untagged banks** (chain 1's Y8 bank; D66 item 2). Many tries, no reading.
- **The reportable descriptor.** It comes from the unit test plus the teacher's judgement, and
  neither is here.
- **Volume is unknown.** Spaced mixed practice serves roughly one item per skill per session, so
  enough tries at one tier on one skill may take weeks. Most cells could read "Not enough yet". This
  must be measured on live rows before any numbers are ruled (DF-3).

## 3. Decisions (author's yes/no per item)

**Author ruling (2026-12-10): "For the practice, right or wrong is the correct feedback."** The
per-question and per-sitting feedback on practice stays right/wrong plus its count. No descriptor
word ever replaces or joins it. **Whether a per-skill reading over time (DF-2 … DF-7) is wanted at all is
handed to the curriculum side (author, 2026-12-10)** in letter B-270 (§9). DF-2 … DF-11 and DF-13
were held until they ruled; see "Rulings" (R2–R8) for the outcome.

**DF-1. "Non-graded content" means mixed-practice bank items on tier-tagged templates.**
*Recommended:* the reading comes from mixed practice (daily blocks and reviews) only. It does not
come from lesson sections (no tiers; they keep the C-3 tally), number facts (fluency, no tiers),
written answers, or DoL targeted practice (TP-2/TP-7 stands, §2).
*Cost:* none to decide.

**DF-2. The unit is the skill.** *Recommended:* one reading per (student, skill), on that skill's
tracker row. Not per section or activity (no tier, too little evidence), and not per strand yet
(DF-11). *Cost:* the per-skill reading is what a strand summary would later aggregate.

**DF-3. The derivation: the highest tier the student is secure at, from recent first tries.
Measure before ruling the numbers.**
*Recommended rule, in one function that is the one place the rule lives (like `tracker_statuses`,
and separate from it):* a student is **secure** at tier T on a skill when, among their most recent
**N** first tries at that skill's T templates, at least **M** were tried, on at least **2 different
days**, and **≥ 80%** were right. 80% is the curriculum's own practice target. The reading is the
highest secure tier, and it counts only if every lower tier the student has *tried* is also secure.
Below the floor the reading is "Not enough yet". The window is recent, so a reading can go down: it
describes current practice, not a record.
**Before N and M are ruled:** one read-only count on live rows (how many student × skill × tier
cells would clear M = 3, 5, 8 tries over 2 days, at today's practice volume). This is a SQL query in
a build session, not a feature. If almost nothing clears, the feature isn't ready, and that's worth
knowing before any UI.
*Cost:* about half an hour for the count. Then one definer function plus a verify script (every tier
boundary, the 2-day rule, the floor, retry and fingerprint exclusion, and a mutation test of the 80%
line), about a day.

**DF-4. The platform never writes "Emerging" about a student.** *Recommended:* evidence below D is
"Still building Developing questions" for the student and "below D so far" for the teacher. The
teacher decides the descriptor. *Cost:* none. It is the label that does the most harm when wrong,
and the data can't support it (§2).

**DF-5. Wording names the questions, not the child, and uses tier letters until B-270 Q2 is
answered.** *Recommended:*
- Slice 1 (teacher only) shows **tier letters** ("secure at C").
- The student wording, if slice 2 is ruled, depends on the curriculum's answer to whether a D66 tier
  is a fair stand-in for the descriptor of the same name. If yes: "You're getting **Consolidating**
  questions right". If no, or until they answer: "You're getting **level C** questions right". The
  descriptor words are the report's own vocabulary, and students will read them as the report.
- Never "You are Consolidating", never colour alone, and never on Home.
- The tracker's help panel carries the school's sentence once: "Proficient is the goal by the end of
  the year. Below it in the middle of the year can still be on track. Your teacher decides your
  level on your report."

*Cost:* copy work, plus one guard binding the words to rendered output.

**DF-6. One scale per row: the reading sits beside the tracker status and never replaces it.**
*Recommended:* the four statuses stay the **process** line (what to do next). The reading is a
second phrase on the same row ("Passed · level P questions right"). The two are **not** consistent
by construction:
- P/E is served without a pass where no pass-granting DoL is live (DE-10).
- A teacher can untick a pass.

So "Learning · level P questions right" can happen. That's honest, and the row shows both. The help
panel says P and E open "after your DoL, if your class has one", not unconditionally. The DoL stays
pass/not-pass for the student. **A/M/E:** the level word stays teacher-only, but released rubric
lines are student-visible (§2). For Y9–10 DoLs, the curriculum side choosing descriptor words in
`dol_rubric_levels:` (renamed from `x_dol_rubric_levels:`; the importer ignores every `x_*` key,
and five old drafts still use the old spelling) would make the released lines match. That's a
question in B-270, not a change here.
*Cost:* none beyond DF-5.

**DF-7. Who sees it: the teacher first, students on a class switch, parents never from here.**
*Recommended:*
- **Teacher (slice 1):** the per-student tracker grid (UT-10, `class_tracker_grid`) gains the
  reading per cell, and each cell explains itself: tries, days, % right per tier, "untagged bank" or
  "not enough yet".
- **Student (slice 2):** off by default, turned on per class by the teacher (a class-settings switch,
  the `help_requests_on` pattern), so the department can pilot it with one class.
- **Parents:** no platform surface. The school report is the parent channel.

*Cost:* slice 2 adds one class column and one audit op (a migration that names no person).

**DF-8. Print.** *Recommended:* screen-only, like the tracker. If the teacher's grid is ever printed,
the reading prints as words, never colour alone. *Cost:* none now.

**DF-9. Accessibility.** *Recommended:* the reading is plain text inside the row's existing
accessible name. The ladder in the help panel is an ordered list. There's no new live region,
because the reading changes between visits, never under the student's hand. *Cost:* one row in the
tracker's a11y test.

**DF-10. The GUI rule: show the tier on the bank preview.** *Recommended:* the tier is
curriculum-owned mirror data, so it's exempt from editing (the `practice_bank` row in
`lib/guiSurfaces.ts` is already exempt), but it must be **visible**. Today it isn't:
`lib/practiceBank.ts` doesn't select `tier`, and `BankPreview` / `BankItemPreview` never show it.
Add the letter to the preview in slice 1, so a teacher can see why a cell reads C. No `capabilityFacts`
`JOIN` entry is needed for display only. *Cost:* about an hour, plus a rendered-output guard.

**DF-11. Strand reporting (2027): a later arc, design only, with a trigger.** *Recommended:* out of
scope now. The statutory strand descriptor is the teacher's judgement from the unit test plus other
evidence, and neither is here. Later, the platform could give the teacher a **per-strand evidence
summary** (the strand's skills × readings). **Trigger:** the curriculum side ships each skill's
resolved `strand` in a registry we mirror (B-270 Q3), AND the school sets its first 2027 reporting
window. *Cost:* none now. Later: a mirror column, a summary read, a teacher screen, and possibly a
stored teacher judgement, which is new student data (§6).

**DF-12. Settle E-5.**
- **(a) Completion panel → what next.** *Recommended: build a link, not a read.* The viewer route is
  `/a/:activityId` and has no class. One activity can sit in several classes or none (a share link),
  and `my_unit_tracker` needs a class id and doesn't say which unit an activity is in. So the panel
  gets a "See your unit tracker" link **only when the student arrived from a class** (the class id
  passed with the link from Home or Today, as "Back to Today" already knows its origin). Naming the
  next activity ("Up next: …") would need a class-and-unit lookup inside the shell-imported
  `StudentViewer`, against about 1 KiB of shell budget. File that half with the trigger "students
  finish an activity and don't know where to go (teacher report)".
  *Cost:* about half a day for the link and its guard, no migration, a shell-size check.
- **(b) A score on Home, or only "Done ✓".** *Recommended: no score and no reading on Home.* Home
  stays a to-do list. The tally lives in the activity, the reading on the tracker. *Cost:* none.
- **(c) Past attempts.** *Recommended: stays filed*, with its trigger rewritten: "a student or
  teacher asks to see an earlier check of a section". Nothing pulls it now.
- With (a) built and (b) ruled, the E-5 entry in TODOS closes. Its closed text moves word for word to
  HISTORY, and (a)'s "Up next" half and (c) stay as open lines with their triggers.

**DF-13. Ruling 11's "practice beside the quiz score".** *Recommended: not now.* Quiz and test marks
aren't in the platform. It's filed under DF-11's trigger. *Cost:* none now.

## 4. Pedagogy and wording risks

- **Labelling after too little evidence.** DF-3's floor and the live-row count, plus DF-4.
- **Practice becoming graded.** Controlled by DF-5's wording, DF-12(b), DF-7's teacher-first slice,
  and B-270 Q1. The graded toggle (MP-9) shows the platform already treats ruling 10 as a default.
  The reading is softer than a score: it names no total and no percentage to the student.
- **A reading that goes down.** It's honest, but it can sting. The student wording never announces a
  drop. The teacher sees why.
- **Reading this as the report.** The help panel and the teacher grid both say that this is practice
  evidence and that the teacher decides the report.
- **The selection confound.** Before a pass, the reading can't exceed C (§2). Students and teachers
  shouldn't read "level C" as "stuck at C" when P simply hasn't opened. The help panel says so.

## 5. Phasing

- **Slice 0 (½ hour, read only):** the live-row count (DF-3). If cells don't clear the floor, stop
  here and report.
- **Slice 1, teacher only:**
  - DF-3's function, behind the teacher grid (DF-7);
  - tier letters on the bank preview (DF-10);
  - DF-12(a)'s tracker link.

  It needs one migration (the function plus its verify, `pnpm db:index`, `pnpm db:types`) and stores
  no new student data. The HoD and the author look at real readings for some weeks and tune N and M.
- **Slice 2, students:** the class switch plus student wording (DF-5/7/9), after B-270 is answered
  and the HoD has seen slice 1.
- **Later arc (DF-11's trigger):** the strand evidence summary, and possibly a stored teacher
  judgement.

## 6. Compliance

- **Slices 1–2 derive on read** from rows the data map already lists (`mixed_attempts`,
  `mixed_session_items`, `practice_item`, `dol_pass`), the same posture as `draft-86` (0118). The
  migration's commit carries a data-map note ("adds NO personal-data column; a derived reading,
  nothing written"). Retention is unchanged.
- **However**, a derived level label about a child is a new *kind* of disclosure even though nothing
  is stored. It goes on the counsel packet's list as an information item, not a blocker.
- **The class switch** names no person. Who flipped it is an `audit_log` `class.update` row.
- **A stored teacher judgement** (the DF-11 arc) **is** new student data: a table, retention, the
  data map, the retention policy, counsel. It isn't designed here.
- `prune_mixed_practice` (0066) is **not armed**. Once armed, evidence older than its window goes,
  which matches a recent-window reading. Its arming checklist should note that the reading depends on
  these rows. DoL practice rows aren't read (DF-1).

## 7. What changes nowhere

The C-3 tally, the DoL pass/not-pass, `tracker_statuses` (still the only place a status is decided;
the reading is a separate function, not a fifth status), number facts, the mixed-practice graded
toggle, the DoL targeted-practice rulings (TP-2/TP-7), and the teacher's rubric marking.

## 8. Open items for the build session

- Run the slice-0 count before writing the function.
- Confirm how the class id reaches `StudentViewer` from Home and Today (DF-12a), and measure the
  shell delta.

## 9. Drafted letter to the curriculum side (for the author to send)

> **B-270 · Platform → curriculum: descriptor feedback on practice, a question for you to rule
> (HoD, 2026-12-10).** Last received: C-208.
>
> Zan's HoD suggested students get feedback on non-graded work in the five descriptors. Zan has
> ruled one part, and handed the rest to you, because it's an assessment-model question and sits
> next to your D69 (mastery in the reported band).
>
> **Ruled on our side (2026-12-10):** for practice, right or wrong is the correct feedback. Every
> question keeps its right/wrong mark and every sitting keeps its count ("You got 7 of 10 right"). No
> descriptor word goes on a question, a section or a practice sitting.
>
> **Yours to rule:** should a student or teacher see a **per-skill level built up over time** from
> practice? We can derive one honestly from only one source: mixed practice on your D66
> tier-tagged templates. For example: "the highest tier the student is currently secure at",
> meaning at least 80% right over their recent first tries at that tier, across at least 2 days.
> Our design for it is in platform `docs/design/descriptor-feedback.md`, DF-2 to DF-7. These are
> its limits:
> - It can't say Emerging, because no tier is E(merging).
> - Before the DoL pass it can't go above C, so it partly restates the pass.
> - DoL targeted practice, lesson sections and number facts give no evidence.
> - Practice volume may be too thin. We'd count live rows before building anything.
>
> Options we can see:
> - (a) none: descriptors come only from unit tests (D74), which is ruling 10 as written;
> - (b) teacher only, as evidence for the report judgement;
> - (c) teacher and students, with students seeing it only where the teacher switches it on, worded
>   about the questions ("level C questions"), never the child.
>
> Related questions, whichever you choose:
> 1. **Tier vs descriptor.** Is a D66 tier a fair stand-in for the descriptor of the same name? The
>    tiers are the school scheme's, and the descriptors are judged against Progress Markers.
> 2. **Strand in a registry.** For the 2027 by-strand requirement, would you add each skill's
>    resolved reporting strand (ruling 7's thread-or-override value) to a registry we mirror? It's
>    not needed before the school sets its first 2027 reporting window.
> 3. **DoL rubric level words for Y9–10.** Your Y9–10 DoLs use `A, M, E`, and students see released
>    rubric lines. Would descriptor words in `dol_rubric_levels:` suit the school better? (Five older
>    drafts still spell it `x_dol_rubric_levels:`, which our importer ignores as an `x_*` key.)
>
> Nothing on our side is built until you rule. The E-5 follow-ups (a tracker link on the completion
> panel, no score on Home) don't depend on this and may go ahead separately.
