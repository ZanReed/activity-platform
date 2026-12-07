# Activity flow modes — wiring the checkpoint orphan class

> **Doc status (checked 2026-11-30): SHIPPED.** Live since 2026-08-24; read its AS BUILT section first. Read it as the design record: where it and the code differ, the code wins, and STATE.md says what is live now. Any published page, R2 step, `publish-activity`, `ingest-submission` or `STORAGE_SCHEMA_VERSION` it names died at S9 (2026-08-14) and is history.

**Status:** ✅ **SHIPPED AND LIVE 2026-08-24** — every task including F11 is landed, green, mutation-proven, and verified against the live project. **⚠ READ "AS BUILT" AT THE BOTTOM BEFORE THE PLAN ABOVE IT: five things changed shape at build time and two guards were vacuous on their first draft.** Originally: ENG-REVIEWED + DESIGN-REVIEWED 2026-08-24 — ready to build. Eng: 8 findings + 20 from the outside voice, 4 tensions ruled. Design: 3/10 → 9/10, 8 decisions, 0 unresolved. **Read "What the eng review changed" before the rulings above it; two of the six author rulings were reversed on evidence.** Filed from TODOS → "S9
left FIVE MORE ORPHAN CLASSES", item 5 (the last content-shaped one).

## Why now

Six authored knobs describe how an activity FLOWS for a student and **not one
is read by the viewer or the server** (verified 2026-08-23: `isCheckpoint` has
zero consumers outside fixtures and serialize tests; `submissionMode`,
`revisionMode`, `gradingMode`, `activityType`, `answerFeedback` appear in zero
files under `packages/viewer/src`). The schema describes all six in the present
tense. The editor's config drawer, the importer's ```meta fence, the
`{checkpoint}` heading marker and the format doc all write them.

The author is about to write ~150 activities and wants the system to carry
every expected feature BEFORE that corpus exists, so it is authored against
real behaviour rather than against fiction. **1 of the 3 pilot files already
uses `{checkpoint}`** (`unit-3/unit-rate.md:20`).

The implementations lived in `packages/renderer`'s runtime
(`runtime/checkpoints.ts`, `runtime/blanks.ts`, `runtime/submission.ts`,
recoverable at `11002cf^`) and died at S9 Drop 4. They are the precedent for
SEMANTICS; they are not portable code, because of the one architectural fact
that shapes everything below.

## The fact that shapes the design: grading moved to the server

The renderer scored **client-side** — answer keys were baked into the
published HTML, so "score this blank on blur" was free and "Submit" was a
POST of already-computed results. The viewer is the opposite by design
(DECISIONS → S4): **answers never reach the client**; every verdict is a
`check-activity` round-trip that writes a `section_checks` row (responses +
verdicts + `attempt_number`), and those rows feed the analytics rollup and
the (disarmed) prune.

Consequences, each of which decides a knob below:

- There is **no "submit"** in the viewer. A check is the only act and the
  only record. "Single submit at the end" can only mean "one check, at the
  end, covering everything".
- "Immediate feedback on blur" means **a server round-trip and a durable row
  per blur**, not a local comparison.
- "Resubmit after final submit" has no referent: without a submit there is
  nothing to re-do except check again, which `submissionMode` already
  governs.

## What the eng review changed (2026-08-24) — read this first

The review's own four findings built MORE server machinery (a wire flag, a
migration, an atomic-span question). The outside voice then showed the
central one was porous and the second was unbuildable as ruled, and the
author accepted both. Net: the slice got SMALLER and more honest.

| # | Before | After | Why |
|---|---|---|---|
| T1 | server refuses a check carrying `lock:true` (1A); migration 0040 stores it (2A); wire bump | **server DERIVES the lock from `meta.submissionMode`** — in `locked`, the first check of a section locks it: any later check for that (student, version, section) is refused. No flag, no column, no wire bump. | a flag the student sends is a flag the student can omit |
| T1 → Q6 | `immediate` + `locked`: auto-check, never auto-freeze | **the combination is REFUSED at authoring** (importer warns, editor greys) | the server cannot tell an auto-check from a press, so Q6 was unenforceable |
| T2 | `immediate` = auto-check on completion (R3), built now | **DEFERRED to its own slice.** The field stays; `on_check` is the only live value; the editor greys `immediate`; the format doc says so. | no commit seam exists (11 components write per keystroke); no client-side "answered" predicate for graphs (sanitizer strips the expected count) or orderings (served order never "has a value"); re-fire semantics reintroduce row-per-edit |
| T3 | (unstated) | **there is no unlock; republish unlocks every student** (new version → new rows). Documented as the v1 fact; a teacher unlock primitive is filed against the teacher-grading slice. | a lock with no unlock is a P1-class gap and must be written down |
| T4 | Q5: "the shortfall path refuses the check" | **that path does not exist** (`ViewerContainer.tsx:224-233` fires unconditionally, then reports). In `locked`, a group containing a crashed gradable block **does not fire** and the button says why. `free`/`single` keep fire-then-report. | freezing around an ungraded block loses an answer |
| 4A | auto-check fires on commit, per input kind | superseded with R3 (deferred); it is the design constraint for that slice | — |
| 7A | integration row proves write-then-refuse | **stands**, now proving the derived lock against a real stack | P3 |

Superseded review rulings, kept so nobody re-derives them: **1A, 2A, 4A**.
Standing: **3A** (client composes N RPCs), **5A** (fold over DocumentIndex),
**6A** (schema comment rewritten), **7A**, **8A** (fan-out accepted; panel
figure renamed "section checks"). *(3A and 8A REVERSED 2026-12-07 by efficiency item 6: one batch request per group, still one `record_check` per section; the "section checks" figure still counts sections.)*

## The rulings (as reviewed)

### R1 — A checkpoint is where checking happens; everything since the last one is checked there

Today: a Check button on every section, each checking only itself.

Proposed: `isCheckpoint` gates the button. A checkpoint section's Check
covers **every section since the previous checkpoint, inclusive** — the
"check group". **The end of the activity is always a checkpoint**, so
trailing sections are never orphaned and a document with no `{checkpoint}`
at all degrades to exactly one Check at the end.

```
  [Warm up]            ← no button
  [Reading a rate table {checkpoint}]
  [Your turn]          ← a heading INSIDE the checkpoint section, not a new one
                       ← Check here covers Warm up + Reading + Your turn
  [Practice]
  [Exit]               ← end of activity = implicit checkpoint: Check covers both
```

Why this rule and not the renderer's: the renderer let non-checkpoint
sections wait for the final Submit. There is no Submit, so without this rule
a non-checkpoint section's questions would **never be checked** — the
free-text in them never recorded, the blanks never graded — silently. That
is the defect class this repo keeps paying for. "Everything since the last
checkpoint" is also what a teacher means when they type `{checkpoint}`: "stop
here and check".

Mechanics: the client fires one `checkSection` per covered section
(P2A's one-atomic-RPC-per-section stands; a group is N of them, fired in
parallel — `Promise.all` in the viewer store's `checkGroup` (corrected
2026-12-04; this line said "sequenced") — with one combined status line). `section_checks` is unchanged. Whether the
server should instead accept a span is an eng-review question, not a
blocker.

*(AMENDED 2026-12-07 — efficiency audit item 6, [one-request-open-and-check.md](one-request-open-and-check.md) B1–B7, ruled by the author: the server now accepts the group. A group of two or more ready members goes as ONE `mode: 'batch'` request; the server authorizes and reads once, then records each section in its own `record_check` (P2A stands) and answers per section, so 'partial' and its Retry are unchanged. A lone section, the offline queue, a photo still uploading and the DoL still go singly.)*

### R2 — `submissionMode` collapses to two real behaviours

| value | meaning in the viewer | status |
|---|---|---|
| `free` (default) | checkpoints per R1; a group may be re-checked any number of times | today's behaviour, now scoped to checkpoints |
| `locked` | checkpoints per R1; **inputs in a group freeze the moment its check fires** | NEW — author wants it, "used sparingly" |
| `single` | no mid-activity checkpoints; the end-of-activity Check is the only one | = R1 with every `isCheckpoint` ignored |

`locked` mechanics: **freeze at PRESS time** (amended from "fire time" by
OV#19). An offline press is queued, not fired; under the old wording the
student could keep editing and the freeze would land minutes later
mid-keystroke when the queue drained, grading whatever was current (2.2A).
Freezing at press means the queued check grades exactly the frozen values,
and the 2.2A "answers changed while queued" notice can never apply to a
locked group. The viewer already has the idiom — a
`<fieldset disabled>` wrapping the worksheet for `readOnly` — so a frozen
group is a per-section disabled fieldset, no per-input threading.

**Freeze only on a check that actually fired (Q5 ruled).** A shortfall — the
existing "N questions couldn't be checked" path — refuses the check and
freezes nothing; a freeze on a partial check would trap the student with no
way to fix what was skipped. After a real freeze the group's Check button is
gone and the status line says "Checked — locked".

**The button says "Check" everywhere (Q4 ruled)** — mid-activity and at the
end. One verb, one meaning; the status line says what was covered. "Finish"
was rejected because it implies a submit that does not exist.

**`locked` IS enforced, by the server, from the document (T1).** The handler
already loads the raw document; in `locked` mode it refuses a check for a
section that already has a row for this (student, version). The refusal is a
new `CheckErrorKind: 'locked'` with its own copy, and receiving it freezes
the group client-side — which is also how a SECOND DEVICE (or a cleared
buffer) learns about a lock it never saw (OV#8): the student presses Check,
gets "already checked and locked", and the inputs freeze. The refusal lives
INSIDE `record_check`, after the idempotent-replay lookup and in the same
transaction (OV#9): a lost-response retry of the locking check must replay,
not 409.

**There is no unlock (T3).** Not for the student, not for the teacher. A
republish mints a new version and every student starts clean on it — that is
the only unlock in v1, it unlocks everyone, and the copy on a locked group
says "can't be undone". A teacher unlock is filed in TODOS against the
teacher-grading slice.

**Solutions are revealed per GROUP, not per section (OV#14).** Each section's
result carries its own `solutions`; under 3A a half-landed group would show
section 1's worked solutions while section 2 is still editable. The container
gates the reveal on the whole group having landed.

**`single` is redundant under R1 and kept for authoring convenience (OV#12).**
With "everything since the last checkpoint" and "the end is always a
checkpoint", `single` ≡ `free` with every `{checkpoint}` ignored, and the
former "one shot, final is final" cell is spelled `locked` with no markers.
The format doc says exactly that.

### R3 — `answerFeedback: 'immediate'` is DEFERRED to its own slice (T2 reversed Q1)

Q1 ruled "auto-check when the group is complete". The outside voice showed
that cannot be built inside this slice:

- **No commit seam.** All eleven input components write to the store per
  keystroke (`setBlank`, `setFreeText`, … `store.ts:120-127`); there is no
  blur/commit concept to hang "the completing item committed" on. Building it
  is a cross-cutting edit of every block.
- **No client-side "answered".** Only the server scorers know what answered
  means, and they disagree by kind (`grading/graphs.ts:286`: "placed them
  *all*" — the client cannot know "all" because the sanitizer strips the
  expected count). An ordering left in served order never "has a value".
- **Re-fire.** After one auto-check, does the next edit re-fire? Once = no
  feedback on corrections; every commit = the row-per-edit cost R3 existed to
  avoid. Needs a bounded re-arm rule nobody has designed.

**Ruled (T2): the field stays; `on_check` is the ONLY live value.** The editor
greys `immediate`; the format doc marks it "reserved — not yet active"; the
importer accepts it with a warning. Filed in TODOS with the three design
constraints above plus two the review already settled for it: fire on COMMIT,
never on input (4A); and **`immediate` + `locked` is refused at authoring**
(T1) because the server cannot distinguish an auto-check from a press.

The schema comment's claim that "the runtime defaults a missing
answerFeedback to 'immediate'" (`document.ts:82-86`) is ruled DEAD with the
runtime (OV#20); the viewer treats missing as `on_check`.

### R4 — `revisionMode` and `gradingMode` are DELETED in this slice (Q2 ruled)

- `revisionMode` has no referent (no submit; re-checking is already
  `submissionMode`'s job). Deferring keeps a knob whose description can never
  become true.
- `gradingMode` is **derived, not authored**: the server already records
  free-text as "Recorded — your teacher will review" and grades everything
  else, purely from block types. `'manual'` on an all-MC activity would be a
  lie; `'auto'` on an essay would be ignored. The teacher-grading slice will
  need per-BLOCK grading metadata (its own design says so); an activity-level
  enum is the wrong grain and would have to be deleted then anyway.

Deleting is a schema change → both server bundles regenerate in the same
commit, a `get-activity` redeploy is owed (pending author action), and the
importer's ```meta fence, the format doc, the AI prompt, and the config
drawer each lose two keys (`revision:`, and there was never a `grading:` key
— confirm with the importFormatRegistry guard). Old drafts that still carry
the fields parse fine: zod `.object()` strips unknown keys, so they vanish on
next save. `SANITIZER_REV` does not move (it hashes block sanitize specs, not
meta) — verify rather than assume.

### R5 — `activityType` becomes a LABEL, printed and on screen (Q3 ruled)

The schema says it "drives presentation: an exit_ticket renders as a
single-page focused layout; a worksheet renders with full section
navigation". The viewer has ONE layout and NO section navigation, so there is
nothing for it to drive. It is not the catalog facet either — that is
`pedagogical_role` (0037), and `pedagogicalRole.ts:9` explicitly says they
are different things.

The author's question — "is this just covered by the modes?" — was the right
one. Flow is covered by R1/R2. **Ruled: `activityType` is rendered as a label**
— "Exit ticket" / "Warm-up" / "Review" beside the title where `course`/`unit`
already render, on screen and on paper (`worksheet`, the default, renders
nothing: it is the unmarked case). The schema comment's "drives presentation
… section navigation" sentence is rewritten to say what it now does. Anything
more is a layout design pass that nothing is asking for.

## What stays untouched

- `section_checks`, `check-activity`, the grading walk, the sanitizer:
  **no schema or server change** for R1/R2. R4 is the only schema change and
  it is a deletion.
- The importer's `{checkpoint}` grammar and the ```meta keys for `submission`
  and `feedback` — they already write the right fields.
- Print: checkpoints are a screen concept; the worksheet prints the same.

## Guards (the part that outlives the slice)

Every one bound to RENDERED OUTPUT or to a real RPC, never to a declaration:

1. **Check buttons exist only where R1 says** — component test over a
   fixture document with `[plain, checkpoint, plain, plain]` sections asserts
   exactly two buttons (the checkpoint, the end), and that the checkpoint's
   click fires `checkSection` for sections 1 AND 2.
2. **`single` hides every mid button** — same fixture, `submissionMode:
   'single'`, one button.
3. **`locked` freezes** — after a fired check, every input in the group is
   inside a disabled fieldset and the button is gone; after a refused check
   (shortfall), nothing is frozen. Mutation-test: remove the freeze, watch it
   go red.
4. **`free` does not freeze** — the regression pin for today's behaviour.
5. **No section is ever un-checkable — bound to RENDERED OUTPUT, not the
   fold** (OV#16: a property test over a fold that assigns by construction
   proves nothing). The guard renders the fixture document and asserts that
   the set of Check buttons in the DOM, × the section ids each one fires for,
   covers `doc.sections` exactly. Mutation: drop the implicit end checkpoint
   and watch the trailing sections go uncovered.
6. **a11y** — a frozen group announces its state once; the a11y lane's
   post-check scan already runs, extend it to a locked document.
7. **Flow-field reachability** (P1 family) — scoped to the FLOW fields
   (`isCheckpoint`, `submissionMode`, `answerFeedback`, `activityType`), each
   asserted to have a reader under `viewer/src`. NOT every `meta` field
   (OV#17): `skills` is legitimately editor/catalog-only and would go red on
   day one; a skip list is forbidden by the data-map precedent, so the scope
   is named instead.
8. **Server lock, live** (7A) — an integration-lane row: check a section in a
   `locked` document, check it again, assert the 409 and that NO second row
   was written; then assert a lost-response replay of the first check (same
   idempotency key) does NOT 409.
9. **Partial group** — one member RPC fails; assert the status names the
   pending section, solutions are NOT revealed, Retry fires only that section.
10. **Locked + crashed block** — the button is disabled with the explanation;
    no RPC fires; nothing freezes (T4).

## Rulings record (author, 2026-08-23)

| Q | Ruling | Folded into |
|---|---|---|
| Q1 | `immediate` = auto-check when the group is complete | R3 |
| Q2 | delete `revisionMode` + `gradingMode` now | R4 |
| Q3 | `activityType` is a printed + on-screen label | R5 |
| Q4 | the button reads "Check" everywhere | R2 |
| Q5 | `locked` never freezes on a refused check | R2 |
| Q6 | `immediate` + `locked`: auto-check, never auto-freeze | R3 |

**Eng review 2026-08-24** (8 findings; outside voice 20): T1 reversed Q6 and
1A/2A; T2 reversed Q1 (R3 deferred); T3 named the unlock gap; T4 amended Q5.
3A, 5A, 6A, 7A, 8A stand. Every OV finding is either folded into a ruling
above or into the task list below (OV#13 editor warning, OV#14 solutions
gating, OV#15 rate ceiling, OV#18 deletion blast radius, OV#19 freeze at
press, OV#20 dead fallback).

Earlier, in conversation: checkpoint semantics are not precious (the three
pilot files exist only to test features); `locked` is wanted "sparingly";
everything the system will support must exist before the ~150-file corpus
is authored, so it is written against real behaviour.

## The student-facing design (design review 2026-08-24, D1–D8)

The eng review settled the mechanics. This settles what a student SEES, which
the plan had left almost entirely unspecified (3/10 at intake). Calibrated
against the viewer's existing tokens and `statusLabel`'s copy doctrine — the
failure KIND decides the sentence, and never tell a student to retry when
retrying cannot work (`ViewerContainer.tsx:116-140`).

### D1 — A check group is a VISIBLE region, not an inference

R1 removes the Check button from most sections. Without a visual boundary a
student scrolls past two buttonless sections and reasonably concludes their
work there is not counted.

```
 ┌─ region rule (subtle left border, --vw-color-line) ─────────────┐
 │  Warm up                    ← no button, visibly inside         │
 │  Reading a rate table       ← no button, visibly inside         │
 │  ────────────────────────────────────────────────────────────   │
 │  [ Check these 3 sections ]   status line                       │
 └─────────────────────────────────────────────────────────────────┘
```

**Not a card.** A rule plus grouped background, no border-box, no radius, no
shadow — app-UI rules: calm surface hierarchy, minimal chrome, cards only when
the card IS the interaction. The button names its scope so the region and the
words agree.

### D2 — The five new states, in `statusLabel`'s voice

| State | What the student sees | Notes |
|---|---|---|
| group checked (`free`) | "Checked." | today's sentence, unchanged |
| group checked (`locked`) | "Checked and locked. You can't change these answers." | states the irreversibility once, at the moment it becomes true |
| lock refused (server 409) | "Already checked and locked." | new `CheckErrorKind: 'locked'`. **Never "try again"** — retrying cannot work, and today this case would fall through to exactly that |
| partial group | "Checked 2 of 3 — one part didn't send." + Retry | names what is pending; solutions stay hidden until the group completes |
| locked + crashed block | button disabled: "One question can't be checked yet." | T4: no RPC fires, nothing freezes |
| offline press (`locked`) | "Locked. Will check when you're back online." | freeze is immediate (press-time), the check follows |

### D3 — In `locked` mode, the button tells the truth and asks first

Q4 ruled "Check" everywhere. **Amended for `locked` only:** the same word for
a safe repeatable action and a one-way door is the design error. The eng review
confirmed there is NO unlock — not for the student, not for the teacher.

- Button reads **"Check and lock"**.
- Pressing it opens a confirm: *"Check and lock these 3 sections? You won't be
  able to change your answers after this."* → Cancel / Check and lock.
- `free` and `single` keep the plain "Check" with no confirm.

### D4 — `activityType` is text in the meta line, not a badge

`Algebra II · Unit 3 · Exit ticket` — same type, same colour token as the
course/unit line that already renders there, on screen and on paper.
`worksheet` (the default) renders nothing. No chip, no colour, no radius: a
badge is ornamental chrome on a surface whose job is the questions, and it
would be meaningless in grayscale.

### D5 — A frozen group reads as RECORDED, not BROKEN

`<fieldset disabled>` alone inherits the browser's grey, which is the visual
language of "unavailable" — a student who deliberately locked their work
should feel completion, not breakage.

- Inputs keep ink at reduced emphasis (`--vw-color-ink-muted`), **not** browser grey.
- The region rule from D1 stays; the footer carries D2's locked sentence.
- No new component. Tokens named here so the engineer cannot inherit the default.

### D6 — Focus and announcement on freeze

Disabling the fieldset the student is standing in drops focus to the body.

- The group's status region takes `tabindex="-1"` and **receives focus** on freeze.
- `aria-live="polite"` announces "Checked and locked. 3 sections."
- A row in the a11y lane pins it (that lane already scans the post-check worksheet).

### D7 — Sticky group footer under 768px

A three-section group on a 375px screen puts the only button two screens away.
Under 768px the group's footer (button + status) pins to the bottom of the
viewport while the student is inside that group, releasing when it scrolls
past. 44px touch target. No change at Chromebook width and above; print is
unaffected (footers do not print).

### D8 — A locked group DOES reveal its solutions

Same as `free`. The lock is a commitment device, and the worked explanation is
what the student gets for committing; withholding it would make locking purely
punitive at the moment they are most invested. (Still group-scoped per the eng
review — a half-landed group reveals nothing until every member lands.)

## Implementation Tasks

Sequenced. T1–T3 are pure and testable before anything renders; T7 must be
applied live before T6 deploys.

- [x] **F1 (P1, human: ~2h / CC: ~10 min)** — viewer/container — `checkGroups(index, submissionMode)`: a pure fold over `DocumentIndex.sections` (5A). End of document is always a checkpoint; `single` ignores every flag.
  - Files: `packages/viewer/src/container/blockIndex.ts` (or a sibling in `container/`)
  - Verify: `pnpm --filter @activity/viewer exec vitest run tests/blockIndex.test.ts`
- [x] **F2 (P1, human: ~1 day / CC: ~30 min)** — viewer/store — `checkGroup`: fires member sections in parallel, aggregates phase (`checking` / `checked` / `partial`), Retry re-fires only unlanded members (3A). Freeze at PRESS in `locked` (OV#19). Group-scoped solution reveal (OV#14).
  - Files: `packages/viewer/src/store/store.ts`, `queue.ts`, `persistence.ts`
  - Verify: `tests/store.test.ts` — partial failure, retry, offline queue, regression pin for `free` re-check
- [x] **F3 (P1, human: ~2 days / CC: ~50 min)** — viewer/container — render Check per GROUP inside a **visible region** (D1: rule + grouped background, NOT a card); locked freeze via a per-group `<fieldset disabled>` styled as RECORDED not disabled (D5); the `locked` refusal freezes on arrival; locked+crashed disables the button with D2's copy (T4)
  - Files: `packages/viewer/src/container/ViewerContainer.tsx`, `styles/viewer.css`
  - Verify: component tests + `pnpm --filter @activity/app exec playwright test --project=student`
- [x] **F3b (P1, human: ~half day / CC: ~20 min)** — viewer/container — the `locked` confirm step (D3): button reads "Check and lock", confirm before firing; `free`/`single` unchanged
  - Verify: component test — Cancel fires no RPC and freezes nothing
- [x] **F3c (P1, human: ~half day / CC: ~20 min)** — viewer/container — focus + announcement on freeze (D6): status region `tabindex="-1"`, receives focus, `aria-live="polite"`
  - Files: `ViewerContainer.tsx`, `packages/app/e2e/a11y/student-surfaces.e2e.ts`
  - Verify: `pnpm --filter @activity/app exec playwright test --project=a11y`
- [x] **F3d (P2, human: ~1 day / CC: ~30 min)** — viewer/styles — sticky group footer under 768px (D7), 44px target, releases when the group scrolls past
  - Verify: `resize_window` to 375px in the student lane; print unaffected
- [x] **F4 (P1, human: ~half day / CC: ~20 min)** — viewer/server — derive the lock from `meta.submissionMode`; refuse a second check inside `record_check`, after the replay lookup, same transaction (T1, OV#9). New `CheckErrorKind: 'locked'`.
  - Files: `packages/viewer/src/server/check-activity-handler.ts`, `wire.ts`, `httpCheckService.ts`
  - Verify: `tests/check-activity-handler.test.ts`; **no** `CHECK_WIRE_VERSION` bump (OV#11 — nothing new is sent)
- [x] **F5 (P1, human: ~half day / CC: ~20 min)** — supabase — migration **0040**: `record_check` grows the refusal. ⚠ `CREATE OR REPLACE` with a changed signature creates a SECOND overload with default PUBLIC EXECUTE — drop the old signature, re-`revoke`/`grant` (0020:336-339), and re-run verify-0020's grant assertion (OV#10).
  - Files: `supabase/migrations/0040_*.sql`, `scripts/verify-0040.sql`
  - Verify: `pnpm --filter @activity/app test:e2e:integration` (7A) — write, refuse, replay-does-not-refuse
- [x] **F6 (P1, human: ~half day / CC: ~20 min)** — schema — delete `revisionMode` + `gradingMode`; rewrite the flow-mode comment block to this contract (6A); kill the `immediate` default-fallback claim (OV#20)
  - Files: `packages/schema/src/document.ts`
  - **Blast radius beyond the obvious four (OV#18):** `scripts/batch-import.mjs:321` (untyped merge — typecheck will NOT catch it), `scripts/seed-e2e-locked.sql`, `seed-test-data.sql`, `applyImportedMeta.ts`, `importMetaSummary.ts`, `factories.ts`, `SectionBreak.ts:10-11`, `docs/design/manual-grading.md`, `capability-inventory.md`
  - Verify: `pnpm bundle:viewer-server && pnpm bundle:grading-server` committed same commit; assert `SANITIZER_REV` unmoved
- [x] **F7 (P1, human: ~2h / CC: ~10 min)** — authoring — importer: drop `revision:`/`grading:`; warn on `feedback: immediate` (reserved) and REFUSE `immediate` + `locked` (T1). Editor: remove the two controls, grey `immediate`, and **fix the now-false locked warning** at `ActivityEditor.tsx:838-844` (OV#13 — R1 makes every section checkable, and the leading implicit section can never be a checkpoint, so it would fire on most documents).
  - Files: `packages/app/src/lib/markdownToTiptap.ts`, `components/ActivityConfigDrawer.tsx`, `routes/ActivityEditor.tsx`, `lib/importFormatRegistry.ts`
  - Verify: `pnpm --filter @activity/app test` incl. the importFormatRegistry lockstep guard
- [x] **F8 (P2, human: ~2h / CC: ~10 min)** — viewer — `activityType` as TEXT in the existing meta line (D4: `Algebra II · Unit 3 · Exit ticket`, no badge/chip/colour), screen + print; `worksheet` renders nothing (R5)
  - Files: `ViewerContainer.tsx`, `styles/viewer.css`, `registry/printExpectations.ts`
  - Verify: a print row + `playwright test print-rules`
- [x] **F9 (P1, human: ~1 day / CC: ~40 min)** — tests — guards 1–10, each mutation-proven; the rendered-output coverage guard (5) is the load-bearing one
- [x] **F9b (P1, human: ~half day / CC: ~20 min)** — tests — the D2 copy table is pinned: one assertion per state string, so the vocabulary cannot fracture in implementation
- [x] **F10 (P2, human: ~2h / CC: ~10 min)** — docs — format doc (`single` ≡ `free`+no markers; `locked`+no markers = one-shot; `immediate` reserved), analytics panel figure → "section checks" (8A), data-map if 0040 touches columns, DECISIONS entry, TODOS: file `immediate` + the teacher unlock (T3)
- [x] **F11 (P1, AUTHOR) — DONE 2026-08-24; verified live, see AS BUILT** — apply **0040 live**, THEN `pnpm deploy:check`. Ordering is the standing rule; the SPA push follows (OV#10's sequence — no wire bump means no forced reload)

## Failure modes

| Path | Failure | Test | Handling | Student sees |
|---|---|---|---|---|
| group check | one member RPC fails | F2 | partial phase; Retry | "2 of 3 checked" + Retry; no solutions revealed |
| locked | second check attempt | F4/F5 | 409 `locked` | "Already checked — this section is locked" + freeze |
| locked | lost-response retry | F5 | replay, no 409 | verdicts, as if first time |
| locked | second device | F4 | 409 on first press | freeze + explanation (the only discovery path) |
| locked | crashed gradable block | F3 | button disabled | "One question can't be checked yet" |
| locked | offline press | F2 | freeze at press, queue fires | frozen immediately; verdicts on reconnect |
| fan-out | 60-row/60s ceiling (OV#15) | F2 | existing 429 path | ⚠ a 429 mid-group is a partial lock — F2 must surface it as partial, not as failure |
| R4 | old doc carries dead fields | F6 | zod strips | nothing |

No critical gaps: every path has a test and a handler; none is silent.

## NOT in scope

- Section NAVIGATION (a per-section sidebar/stepper) — `activityType`'s
  original promise; nothing asks for it.
- Per-blank server checks — R3's reason.
- Teacher grading, released feedback, attempts UI — the parked slice.
- Print changes — none; checkpoints are screen-only by construction (the
  `activityType` label is the one exception and it prints as plain text, D4).
- **A student-facing unlock, and a teacher unlock** — there is none in v1;
  republish is the only unlock and it resets every student. Filed in TODOS.
- **A badge/chip component** — rejected at D4; the system has none and this
  did not earn the first one.
- **Section navigation** — `activityType`'s original promise; still nothing
  asks for it, and D1's region gives the structure a student actually needs.

## What already exists (reused, not rebuilt)

- **`DocumentIndex`** (`blockIndex.ts:187`) — ordered sections with their
  checkable item ids. F1 folds it; no new walk (5A).
- **Per-section idempotency + the offline queue** (`store.ts:275-300`,
  `queue.ts`) — makes 3A's retry safe without a transaction boundary.
- **`<fieldset disabled>`** (`ViewerContainer.tsx:349-355`) — the freeze
  mechanism already exists for `readOnly`; F3 applies it per group.
- **`record_check`'s replay lookup** (0020:239-253) — F4's refusal sits
  behind it, so a retry replays rather than 409s.
- **The `{checkpoint}` grammar and the ```meta keys** — already write the
  right fields; only `revision:`/`grading:` are removed.
- **`statusLabel`'s copy doctrine** (`ViewerContainer.tsx:116-140`) — D2's five
  sentences extend it rather than starting a second vocabulary.
- **The `--vw-*` token set** — D1 and D5 name existing tokens; no new ones.
- **The a11y lane's post-check scan** — D6's row extends a scan that exists.
- **`.viewer-section__footer/check/status`** — the group footer is these,
  re-scoped; no new component.

## Worktree parallelization

| Step | Modules | Depends on |
|---|---|---|
| F1 | `viewer/src/container/` | — |
| F2 | `viewer/src/store/` | F1 |
| F3 | `viewer/src/container/`, `styles/` | F2 |
| F4 | `viewer/src/server/` | — |
| F5 | `supabase/` | F4 |
| F6 | `packages/schema/` | — |
| F7 | `packages/app/src/` | F6 |
| F8 | `viewer/src/container/`, `registry/` | F6 |

**Lane A:** F1 → F2 → F3 (sequential; shared viewer render path)
**Lane B:** F4 → F5 (independent — server + supabase)
**Lane C:** F6 → F7 (independent — schema + app authoring)

**Execution:** launch A, B, C in parallel; converge on F9 (tests), then F10.
**Conflict flag:** F3 and F8 both touch `ViewerContainer.tsx` and
`viewer.css` — same lane or sequence them, do not run in parallel worktrees.

## GSTACK REVIEW REPORT

| Review | Trigger | Why | Runs | Status | Findings |
|--------|---------|-----|------|--------|----------|
| CEO Review | `/plan-ceo-review` | Scope & strategy | 0 | — | — |
| Codex Review | `/codex review` | Independent 2nd opinion | 0 | — | — |
| Eng Review | `/plan-eng-review` | Architecture & tests (required) | 1 | CLEAR (PLAN) | 8 issues + 20 outside-voice, 0 critical gaps, 4 tensions ruled |
| Design Review | `/plan-design-review` | UI/UX gaps | 1 | CLEAR (FULL) | score: 3/10 → 9/10, 8 decisions |
| DX Review | `/plan-devex-review` | Developer experience gaps | 0 | — | — |

- **CROSS-MODEL:** the eng review's outside voice overturned that review's own central ruling (a server-enforced lock flag the student controls → derive the lock from the document), deleting a wire bump, a migration column and a persistence problem; it also deferred `immediate` for want of a commit seam. The design review then reversed one author ruling (Q4's "Check everywhere") for `locked` only, because the same word cannot serve a repeatable action and a one-way door.
- **VERDICT:** ENG + DESIGN CLEARED — ready to implement.

NO UNRESOLVED DECISIONS

---

# AS BUILT (2026-08-24)

**This section outranks everything above it.** Every task is landed, green and
live; five things changed shape at build time, two guards were vacuous on
their first draft, and one real regression was found in another package.

Commits, in order: `596e36b` (F1+F2) · `d945fba` (F3/F3b/F3c/F3d) · `ab43a64`
(F4+F5) · `dba4d1c` (F6/F7/F8) · `c83c065` (guards 6+8) · `da30642` (guard 7).

## What changed shape from the plan

| # | Plan said | Built | Why |
|---|---|---|---|
| 1 | F3: "locked freeze via a per-group `<fieldset disabled>`" | **freeze is PER SECTION** | The plan's own OV#15 calls a 429 mid-group "a PARTIAL LOCK", and guard 9 requires Retry to fire only the unlanded member. Both cannot be true of a whole-group freeze: the sections that recorded a row are locked server-side and must go inert, while the one that wrote nothing must stay editable or Retry cannot work. D5's mechanism and D1's region are unchanged. |
| 2 | D4: the label joins "the course/unit line that already renders there" on screen | **the screen line had to be CREATED** | On paper `PrintWorksheetHeading` renders `course · unit`; on screen the top bar rendered the TITLE ONLY. There was no line to join. Paper is exactly as ruled; the screen half adds `course · unit · type` to the top bar at the muted token and meta type size, from the same `activityTypeLabel`. |
| 3 | D1: the group is a visible region | **suppressed for a ONE-section group** | D1's reason is a student scrolling past several buttonless sections. A lone section with its own footer already reads as its own scope, and bracketing it is ornament. This is also what keeps a document with no `{checkpoint}` looking exactly as it did before the slice. |
| 4 | Guard 7: reachability over `isCheckpoint`, `submissionMode`, `answerFeedback`, `activityType` | **`answerFeedback` is asserted UNREAD** | R3 defers `immediate`, so the viewer's correct behaviour is to read nothing. Requiring a reader would have forced a fake one. Inverting the assertion made the guard two-directional: red if the wired fields are re-orphaned, red if the deferral silently ends. |
| 5 | F3b: "pressing it opens a confirm" | **the confirm is INLINE, not `window.confirm`** | A native dialog is unstyleable, needs a global stubbed to test, and steals focus to a surface the a11y lane cannot scan. |

## The two vacuous guards, and how they were caught

Both by MUTATION, neither by a passing suite — which is what the rule is for.

1. **The OV#14 solution gate.** The first draft of "a partial group does NOT
   reveal solutions" scripted a check service returning `solutions: {}`, so
   "no `.viewer-solution` is rendered" was true whether or not the gate
   existed. Deleting the gate outright left it green. The service now always
   returns a real worked answer and the test asserts BOTH directions — hidden
   while partial, present once the group completes.
2. **Guard 7 itself.** The first draft matched a bare token, so replacing
   `doc.meta.submissionMode ?? 'free'` with the literal `'free'` — an unwiring
   that hands every student the default flow regardless of what their teacher
   authored — left it green, because `checkGroups.ts` takes `submissionMode`
   as a PARAMETER and the name still appeared. It now requires a property
   access.

A third near-vacuity was avoided by measurement rather than by luck:
`field.disabled` is `false` inside a disabled fieldset — in jsdom **and in
every real browser**, because the IDL property reflects the control's own
attribute. The freeze guards assert `:disabled`.

## Regression found in another package

The per-section freeze fieldset moved rows one level deeper in the DOM, and
`packages/app/src/lib/foldable/capture.ts` selects flow items with
`.viewer-section > *`. It began returning the fieldset as one giant
unsplittable flow item, which would have paginated an entire section onto one
panel of the foldable print layout. Caught by that file's own tests the day the
fieldset landed. The selector now steps through the fieldset and says why.

## What was verified, and how

Not deferred to the author — all of this ran here:

- `pnpm verify` — all 8 check-job gates.
- **integration lane 10/10** with `supabase db reset` replaying all 40
  migrations, so **0040 is proven against a real Postgres**, not just written.
- `scripts/verify-0040.sql` against that database: **7 PASS, 0 FAIL**.
- `scripts/verify-0020.sql` re-run after the signature change: **23 PASS, 0
  FAIL**, including D1 (record_check grants exclude authenticated/anon/PUBLIC)
  and D2 (DEFINER + pinned search_path) — the two that catch a botched
  `create or replace` leaving a PUBLIC-executable overload.
- print lane **69 passed** · student lane **45 passed** · a11y lane **14
  passed** (13 + guard 6).
- `SANITIZER_REV` measured before and after: **`2-59a68ddc` both times**,
  unmoved as R4 predicted. Verified, not assumed.

## Mutation ledger

Every guard was mutation-tested once. Reverted after each.

| Mutation | Result |
|---|---|
| drop the implicit end checkpoint | 8 fold rows + **36 component rows** fail, including every guard-5 shape in all three modes |
| freeze at fire instead of press | 3 store rows fail |
| remove the `partial` precedence | 3 rows fail (incl. OV#15's 429 row) |
| never freeze (F3) | 4 rows fail |
| remove T4's locked+crashed block | 2 rows fail |
| remove the OV#14 group gate | 1 row fails *(after the guard was fixed — see above)* |
| remove the D3 confirm | 3 rows fail |
| read the lock from the CLIENT body | 2 handler rows fail |
| fold the 409 into the generic 500 | 2 handler rows fail |
| **move 0040's lock BEFORE the replay lookup** | the integration row fails with its own message — OV#9's entire argument, executable |
| delete the freeze-focus effect | the a11y row fails on `toBeFocused()`, in a real browser |
| drop the `exit_ticket` label | 2 rows fail |
| label `worksheet` (mark the unmarked case) | 4 rows fail |
| unwire every `submissionMode` reader | guard 7 fails |
| unwire every `isCheckpoint` reader | guard 7 fails |
| viewer starts reading `answerFeedback` | guard 7 fails |
| `revisionMode` returns to the schema | guard 7 fails |

⚠ Two mutations initially "failed to fail" for an HONEST reason worth
recording: `submissionMode` and `isCheckpoint` each have **two independent
readers** (the container and the server; `blockIndex` and the fold), so cutting
one left the other. The mutations were incomplete, not the guards.

## ✅ F11 — SHIPPED AND VERIFIED LIVE (2026-08-24)

The author applied 0040 and ran `pnpm deploy:check`. Verified against the live
project afterwards:

- `schema_migrations` = **40**, max `0040`; `record_check` carries `p_locked`
  with **exactly one overload**.
- `check-activity` **v19 → v20**, `ezbr_sha256` `18c59d9…` → `c1f4d77…`,
  `verify_jwt` still `true`. ⚠ The version moving is not the proof; the proof
  is the **deployed entrypoint diffed byte-identical against HEAD**, including
  the `p_locked: args.locked` line added by this slice.
- **verify-0040 live: 7 PASS, 0 FAIL**, including B2 (the locking check's own
  retry replays instead of 409ing).
- **verify-0020 D1/D2/D3 live: pass**, and `service_role` is the only
  non-postgres grantee — the half a signature change could have broken.
- **Residue: none.** `section_checks` = 0 before and 0 after.

⚠ **Two honest gaps, neither blocking:** the live verify-0040 run was a faithful
TRANSCRIPTION of the file's assertions (the MCP path returns no `RAISE NOTICE`,
so counts came back through a temp table) — the canonical run is the file via
`pnpm verify:auth --target live`; and verify-0020's BEHAVIOURAL half was not
re-run after 0040 rewrote the function body. Both are in STATE → Pending.

## Still open
- **`answerFeedback: 'immediate'`** — filed in TODOS with its three blocking
  design constraints and its expiry mechanism.
- **A teacher unlock (T3)** — filed in TODOS against the teacher-grading
  slice, with the warning to read `prune_section_checks` first.
