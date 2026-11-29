# TODOS

Deferred work items with enough context to pick up cold. Durable backlog lives in
ROADMAP.md; this file is for concrete, near-term follow-ups surfaced during reviews.

## Whole-repo code review 2026-11-26 — findings logged, nothing ranked or built

The log is [docs/reviews/2026-11-26-code-review.md](docs/reviews/2026-11-26-code-review.md);
it is not restated here. Section A is defects (a box-plot question can never be
marked; graphs are not restored or frozen faithfully; a server throw arrives
with no CORS headers; the grading queue is cut at 1,000 rows). Section B is
security and hygiene (the R2 backup is tracked in the public repo; dependency
advisories; database error text reaches students). C–E are structural debt,
efficiency and missed platform updates. Its section G is a suggested order
only: ranking is the author's.

## A shell file that fails to load leaves a blank page (filed 2026-11-30, review E1)
Measured in the E1 Vite comparison (cold first visit, one asset request failed by the test): when the entry chunk (Vite 6) or any one of the 19 shell files (Vite 8) fails, `#root` stays EMPTY. No error boundary, no update notice, no retry: all of that code lives in the files that failed. Chromium keeps a failed module URL failed for the page (a later `import()` of it is refused without a request), so only a reload recovers. A 20 s stall shows blank for the stall, then renders. **Wanted:** a tiny inline script in `index.html` that notices the app never mounted (e.g. a module `error` event on the entry/modulepreload links, or no mount mark after N seconds) and shows a plain message with a **Refresh** button — never an automatic reload (the no-reload-under-a-working-user rule; a student may be on a worksheet already open in another tab). **Budget:** inline in `index.html`, so it is not in any JS chunk the shell row measures; it costs bytes in `index.html` itself (precached by the service worker; the "precache bytes" row covers it, cap 100 KB) — keep it a few hundred bytes and give it a row if it grows. **Trigger: before Vite 8 is revisited** (author ruling 2026-11-30: stay on Vite 6 until this exists); it also fixes today's Vite 6 blank page when the entry fails. Ready to reapply afterwards: Vite 8 is commit `e3b21e31` (reverted by `217a7216`) plus the dedupe fix already on main (`bd2318a8`); its sw-lane helper fix is not written yet — `e2e/sw/kit-chunk.e2e.ts` `lazyChunk()` must read `import()` sites from every shell chunk, not the entry only — and the perf lane's D4 row would need the author's re-wording.

## React Compiler lint rules (filed 2026-11-29, review E1)
eslint-plugin-react-hooks 7's `recommended` adds the React Compiler rules (`refs`, `set-state-in-effect`, `immutability`, `purity`, `static-components`, …). Turned on, they report 17 errors in the viewer alone, on components that work today; fixing them changes shipped components, so E1 kept the two rules react-hooks 5 had (`rules-of-hooks` error, `exhaustive-deps` warn), named in both `eslint.config.js` files. **Trigger: adopting the React Compiler, or the next pass over the viewer's effects.** Then turn the rules on package by package and fix each site with a test.

## Review C4 built 2026-11-28 — what the real-board and touch lanes left open

Record: [the review log](docs/reviews/2026-11-26-code-review.md) → C4 and A7. Four items the lanes FOUND and did not fix, because each changes what a student meets and is the author's call. Each has a parked row (`test.fixme`) or a named gap, so none lives only here.

1. **A scroll that starts on a data plot edits it (touch).** Measured with real gestures in Chromium: a finger scrolling the page over a dot plot adds a dot, over a histogram sets a bar, over a box plot moves the nearest handle to the finger. The page scrolls; the answer changes. Cause: all three act on `pointerdown`, before a tap can be told from a scroll (`graph-kit/src/data-plot-board.ts`). Proposed: for a touch, act when the finger LIFTS without having moved or been cancelled; a box-plot handle is dragged only when the finger lands on it, with sideways drags kept for the board (`touch-action: pan-y`). A mouse keeps today's behaviour. Parked row: `e2e/touch/canvas-touch.e2e.ts` → "scrolling past a data plot changes nothing on it". **Trigger: before the first class uses a data plot on iPads or touchscreen Chromebooks.**
2. ~~**Maths chunk: a retry Chromium honours.**~~ — **BUILT 2026-11-28, not pushed.** Cost +855 B gz of shell; the author raised the fixed ceiling 158.7 → 159.6 for it the same day (offered a reserve rung instead). The maths chunk and its stylesheet are fetched again under `?retry=n` (`viewer/src/lazy/retryableChunk.ts`) on ONE page-wide schedule (2 s, 5 s, 15 s, then the Refresh notice); the stale-chunk recovery now decides a task later and leaves a failure the schedule claimed alone, so a dropped request no longer reloads the page. **WebKit has the same trap and its error names no URL** (measured), so the URL comes from the specifier the build writes into the importer, not the error. Proven in Chromium by `e2e/sw/math-chunk.e2e.ts` (three rows, each mutation-tested red) and once by hand in WebKit (green). The data-plot, maths-prompt and calculator loaders share the helper: their NEXT call retries under a new URL (no schedule, no claim). A subagent review found two defects, fixed before commit: the graph and number-line importers end `.then(n=>n.D)` (the widget lives in a shared chunk), so a URL retry returned the wrong module — they are now refused a URL retry; and a blip dropping both the script and the stylesheet claimed only one failure, so the other reloaded the page — each half now claims its own (fourth e2e row, mutation-tested). **Left, each with a trigger:**
   - ~~*Graph and number line get no URL retry*~~ — DONE 2026-11-29: the retry reads the shared chunk through its export key, and the canvas blocks + maths-gap hosts retry the mount on the maths schedule, then offer Try again (review log → A7, "The rest of the student surface's lazy loads").
   - ~~*A kit chunk's STYLESHEET dependency*~~ — none exists (2026-11-29: no kit chunk has a CSS dependency in the build). **Still open, the same shape one level up: a lazy BLOCK's stylesheet** (Video, PhotoResponse): after a dropped CSS request the retry brings the block back unstyled. The fix (re-attach the named stylesheet under `?retry=n`) measured +61 B of shell, over the 159.9 ceiling with ~4 B left. Trigger: a report of an unstyled video block, or the next shell rung.
   - *The recovery no longer cancels Vite's event*, so a fire-and-forget import with no catch raises an unhandled rejection on a fresh-page stale-chunk reload. Expect a few new error-log rows from that moment; harmless.
   - *A failed shared dependency is not revived by a new URL* (MEASURED 2026-11-29 in Chromium: the importer under `?retry=1` still rejects without a request). KaTeX has none; graph-kit and lazy-block chunks do, so that case ends in the Refresh notice. Only a rewrite of the chunk's imports could fix it (not worth it). Trigger: a "graph never loaded" report from a class.
   - ~~*React.lazy block components*~~ — DONE 2026-11-29 (`resolveComponent.ts`, the maths schedule). **Left:** the glossary dialog, photo hand-off panel and superscript tray still keep a rejection (opened on demand; a refresh restores them). Trigger: a report of one that would not open.
   - *The Refresh notice's words* ("This page has been updated") are wrong when the network, not a deploy, ran out the maths schedule. The action is right. Author's call on the copy.
   - *KaTeX fonts*: LEFT, with evidence (2026-11-29): one dropped font file is covered by KaTeX's own woff2 → woff → ttf list (measured: the face loaded); only all three dropping leaves the face failed for the page, drawn in a fallback. Trigger: a report of odd-looking maths.
   - *The sessionStorage-less profile* (below): the maths no longer triggers its reload, so that loop is gone for maths; it stands for the other chunks.
3. **A graph and a number line each have a dead tab stop.** The block's wrapper and the kit's host inside it are both `tabindex=0, role=application`; arrow keys on the wrapper do nothing, so a keyboard student presses Tab twice per board. (For a data plot the wrapper was the ONLY stop and it was dead: fixed 2026-11-28 by forwarding keys.) The clean fix is one stop per board, which changes the tab order, the focus ring's element and the a11y lane's selectors. It belongs with the "canvas keyboard stops" design question (STATE → Backlog). **Trigger: that design pass.**
4. **The touch lane's WebKit half is local only.** `touch-chromium` runs in CI; `touch-webkit` needs a WebKit install with system packages on the runner that nobody has watched pass. `pnpm --filter @activity/app test:e2e:touch` runs both. **Trigger: the next time the lane goes red locally and green in CI, or a spare hour.**

Also noted, not filed as work: the stale-chunk reload still runs unguarded in a browser profile with no session storage (an earlier, tested choice: `swRegistration.test.ts` → "still reloads when sessionStorage is unavailable"). With the maths preload firing at open, that profile can loop on a chunk that keeps failing. No such profile is known among students.

## ~~B4 legacy check key~~ — DONE 2026-11-28

Retired early, not on its two-week trigger: live had no check in 19 days and one student account, so no open tab could hold an old key. `isCheckKey` is UUID-only; the old test row now proves the refusal. A check saved in flight with an old key is refused once, then the store mints a UUID.

## Shared data loading (review C5) — RULED 2026-11-27 (yes to all 11); slices 1 and 4 LIVE, slices 2 and 3 BUILT

Design and rulings: [shared-data-loading.md](docs/design/shared-data-loading.md). Slice 1
(`useLoad` + `LoadStatus`, the progress pages on it) and slice 4 (the teacher-only error log,
0107) are built. Left, each with its trigger:
- ~~Apply 0107 live, then push~~ — DONE 2026-11-27 (the UI reached `main` minutes before 0107
  was applied; reports in that window were swallowed 404s). `verify-0107` 5/5 and
  `verify-cron-jobs` 5/5 live. **Still owed:** one real failure on a teacher screen, read back
  from `client_errors` (the live B-block proved the writer as a teacher inside a rollback).
- ~~Slice 2 — lists remember and refresh~~ — BUILT 2026-11-27 (our own hook kept over SWR;
  Activities, Classes, Bank + the 7 class-list screens; flag ratchet at 46). Remaining screens
  move onto `useLoad` when next touched; lower `FLAG_CEILING` in `loadRatchet.test.ts` each time.
  **Watch:** the re-read on arrival can reorder Activities ~300 ms after a back-navigation (the
  remembered list, then the fresh one by `updated_at`); accepted by decision 5, revisit if a
  teacher misclicks a row because of it.
- ~~Slice 3 — the ~80 silent catches~~ — BUILT 2026-11-27 (35 teacher reads report via
  `leaveOut`; 61 silent, each with its reason; ratchet in `loadRatchet.test.ts`). The student-screen
  row there is a written list of 9 files (P4: derive it from `clientErrors.test.tsx`'s
  `NOT_TEACHER` roster if it ever drifts).
- **Reading the log:** one saved query for now (newest first, grouped by route + source). A
  small panel only if the query gets read weekly.

## Editor helpers read `editor.view` before it exists (found 2026-11-27) — LEFT FOR LATER

**Trigger:** the next change to `Editor.tsx`'s mount path or to either host
below, OR a "Something went wrong on this page." report from the real editor —
whichever comes first. Author ruled 2026-11-27: file it, don't build it now.

- **What:** `editor/components/TableToolbarHost.tsx` (reads `editor.view.dom`
  in an effect) and `editor/components/DefinitionPopoverHost.tsx` (reads the
  selection's `marks`, null) assume the Tiptap view is mounted. Under React
  StrictMode's dev double-effect run, Tiptap 3 destroys and re-creates the
  editor; anything that shifts effect timing then has these effects run
  against an editor with no view, and the page hits the error boundary.
- **How it surfaced:** fixing `/playground`'s dev-only React warning ("Can't
  perform a React state update on a component that hasn't mounted yet", from
  `Editor.tsx`'s `onCreate` → the page's `setJson` during its first render).
  Two versions of that fix (replay the first report after mount; drop it)
  each crashed `/playground` on a DIRECT load: the editor lane went 192 red,
  one spec 4/4 red with the change vs 4/4 green at HEAD. Even adding a bare
  mount effect to `Playground.tsx` was enough. Reverted; the warning remains,
  harmless.
- **Fix shape:** guard both hosts until the view exists (Tiptap's
  `editor.isInitialized` / try `editor.view` and bail; re-run on the editor's
  `create` event), THEN make Playground drop its pre-mount report. Re-run the
  editor lane (`pnpm --filter @activity/app test:e2e:editor`, `.env.local`
  moved aside) and load `/playground?empty=1` directly, not by client nav.
- **Production risk:** likely low — StrictMode's double run is dev-only — but
  not proven.

## ~~SQL response-family arrays miss `photos`~~ — CLOSED 2026-11-29, correct by design

Both holders read only judged verdicts and a photo is always `recorded`; the premise is now a guard
(`response-families.test.mjs` → "the known gap is inert"). Record: review log → C6. Left as a proposal:
one SQL helper returning the family list, at the next migration that restates either holder.

## Database snapshot and types (review C1) — RULED 2026-11-26 (yes to D1–D8); ALL FIVE slices BUILT

[docs/design/database-snapshot-and-types.md](docs/design/database-snapshot-and-types.md). Built:
slice 1, the RPC argument test (`scripts/tests/rpc-arguments.test.mjs`); slice 2, the shared parser
(`scripts/lib/migrations.mjs`, `scripts/lib/rpc-calls.mjs`) under all four migration readers, and the
generated [docs/function-index.md](docs/function-index.md) (`pnpm db:index`, drift-tested). Moving
the row-set guard fixed its arity-keyed overloads; the embed-hint test moved from the app's vitest suite
to `scripts/tests/postgrest-hints.test.mjs` and no longer counts prose like "constraint below" as a
constraint. Slices 3–5 are ruled but NOT queued (ranking is the author's):
- **Seven other tests still read the migrations by hand** (Fable review 2026-11-26):
  `manually-graded-types`, `rate-ceiling`, `migrations-index`,
  `retention-windows`, `glossary-cap` (scripts/tests) and `authContract.test.ts`, `edgeFunctions.test.ts`
  (app). `dol-optional-gradeable` was reading 0094's superseded body (a lowercase string search missed 0096's
  `CREATE OR REPLACE FUNCTION public.…`); FIXED 2026-11-26, it now reads the live body through the
  parser's `functionBody`. The other seven were not checked one by one for the same miss. Trigger for moving them: the next time one
  of them goes wrong, or its function is restated.
- **Slice 3 BUILT 2026-11-26:** `pnpm db:types` (local stack → `packages/db-types/database.types.ts` +
  its Deno copy, sha256-stamped), `scripts/tests/db-types.test.mjs` (stamp, copies, and the generated
  signatures vs the parser: 216 functions, exact), `pnpm db:types:live-diff` (live matched main at 0106;
  signatures only — not bodies, RLS or grants). The generator refuses a local stack whose applied
  migrations differ from the files in content (Fable review: version-only checking let stale types
  through). Cost: any migration edit, even a comment, needs a Docker regeneration before CI is green.
  Nothing imports the types yet — that is slice 4.
- **Slice 4 BUILT 2026-11-26:** `SupabaseClient<Database>`; every app call through `lib/db.ts`
  (`rpc()`, `rpcOrThrow()` replacing four local helpers); 41 jsonb shapes in `lib/dbShapes.ts` with
  `@shape-as-of` stamps (`scripts/tests/db-rpc.test.mjs`); result casts 94 → 77, ratcheted. The FIRST
  stamps record the shapes the app already relied on, not a key-by-key re-read of each body. Left:
  77 `data as X` casts (as files are touched), and the table writes that cast an ActivityDocument to Json.
- **Slice 5 BUILT 2026-11-26:** worker client and viewer seams typed through `@activity/db-types/rpc`;
  `packages/viewer/src/server/dbPorts.check.ts` checks the server ports' row types against the schema at
  compile time (bundles byte-identical). **Edge Functions typechecked 2026-11-26 (author: "yes, add it"):** CI runs `deno check` with the
  check-only `scripts/deno-check/deno.json` (Deno v2.9.8); check-activity's and get-activity's clients were
  `EdgeClient` until D5 (2026-11-28) moved them to `createRestClient`, typed the same way as photo-handoff's and sweep's fetch helpers.
  It found and fixed three real type gaps (a served-orderings cast, two `Uint8Array` bodies). A select
  typo on a port field typed `unknown` passes the type check (SelectQueryError fits `unknown`), so
  `db-types.test.mjs` also checks every Edge Function `.select()` column by name. **Redeployed 2026-11-26** (author's request): all four
  live, every deployed file byte-identical to main (downloaded and hashed), `verify_jwt` true for
  check-activity and sweep-work-photos, false for get-activity and photo-handoff; the type-only `_shared`
  files are not in the deployed source, as expected.

## Walkthrough checks owed (2026-11-21 → 24 session)

**Trigger: the author's walkthrough.** Each is a look, not a build; a finding files its own entry.
- **The ² ³ tray on an iPad / Safari.** It moved to the top layer (899be466, Popover API); the e2e lanes are Chromium only. Check a blank in a table's last column.
- **A checked maths answer's colour.** Since MathLive 0.111.4 (6447fe69) the answer TEXT stays the ink colour; only the box outline and glow turn green/red. 0.109.2 coloured the text too, and 0.111.4 no longer lets us. Decide whether the outline alone is enough.
- **Where a non-checkpoint section is checked.** A leading section with no checkpoint is checked by the NEXT checkpoint's button ("Check these 2 sections"); the author looked for feedback in section 1 and found none. Possible: a line at the end of such a section saying where it is checked. Per-blank instant feedback was considered and TABLED (author: section checks are the better pedagogy).

## Stress test 2026-11-20 — what the AI route and print got wrong (author: "build it")

A fresh model, given ONLY the "Copy AI prompt" text, wrote an activity using
every feature ([docs/walkthrough/](docs/walkthrough/)). It was imported in the
playtest and printed to PDF (worksheet, answer key, greyscale). **Fixed the
same day:** the prompt's three-backtick outer fence (it swallowed the first
inner fence, so every AI paste lost its ```meta settings; prompt now asks for
````markdown and the importer unwraps any 4+ backtick fence), and the Print
view printing in a 260px strip (the hidden sidebar's grid track; S5.5 T4).
Everything below is open. **Trigger: the author's ruling on this list** (most
are prompt wording; the importer/print items are code).

**Silently wrong for students — all 9 FIXED 2026-11-20 (author: "the 9
student-facing ones"):** table-cell blanks with `|`; repeated match options
(one card now); data-plot build questions now show "Data: …" (on screen too —
they never showed the dataset); one-column rows print as block (Chromium's
paged grid overprinted); seeded `mean`/`min`/`max` keys now evaluate — **this
was also a live grading bug: every such question graded wrong** (needs the
`check-activity` redeploy); list spellings kept (`1.50`, new optional
`list.text`, needs the `get-activity` redeploy); maths in example titles;
show-only graph `alt:` names the board; editor mounts bail when their
container is gone (dev-only StrictMode race; prod build had 0 errors).
**Left from that work — FIXED 2026-11-20:** `median`, `mode`, `sum`, `std`,
`variance` evaluate (population SD; mode = smallest of ties; the importer warns
on `mode(<sample>)`); `==` blanks naming a sample grade (the prompt still steers
statistics to numeric blanks, since `==` evaluates what the student types); the
calculator and student-side graph mounts handle a container gone mid-load
(student mounts reject `HostDetachedError`, the viewer stays quiet only when it
cancelled); multi-column rows print as flex with each column's weight carried
(`--activity-column-grow`). **The three tiny items — closed 2026-11-21:** answer keys print a seeded value
to the decimals the author spelled (3 × 1.50 → 4.50, display only; DoL and
bank maps keep the shortest form); the `mode(<sample>)` check is one shared
helper (seedRules.ts), and DoL and bank seed fences already REFUSE `sample`,
now pinned by tests; the "figure row no longer stacks on a wide-margin page"
item was not real: Chromium evaluates `(max-width: 41rem)` against the whole
sheet (816px Letter), so that rule never fired on paper before the flex
change either (measured). **Left, filed with no trigger yet:** stacking
figure rows on a wide-margin page would need a container query; a `\gap{}`
answer naming a seed variable gets no warning; the settings drawer does not
run the `mode(<sample>)` check; a stored title loses `\$`.

**The prompt wording — FIXED 2026-11-20 (author: "fix the prompt-wording
findings too"):** the prompt is now MARKDOWN_IMPORT_SHARED (embedded verbatim
by the catalogue prompt) + a teacher-only tail (`unit:`, `minutes:`, never a
`mis.*` id), so the catalogue builder is no longer taught `unit:`/`minutes:`
(the test now scans the whole composed prompt) and teachers are no longer
taught invented ids (the catalogue section teaches the graph and unit-outcome
binding forms instead). The tables and `feedback: immediate` contradictions
are gone, and the triage's one-line clarifications (checkpoint placement, unit: order, bins, quartiles and the rest) are in the prompt.

**Print also showed:** page 1 is the title alone (the reference sheet starts
page 2); ~33 pages for a 40-minute sheet at `work: 2`; Fig captions sit
right-aligned; roman-numeral labels in a correspondence sit on their own line.

## GUI gaps — features with no way to insert or manage them in the app (audit + rule, author 2026-11-12)

The rule is in CLAUDE.md ("EVERY FEATURE SHIPS WITH A GUI"). The roster is
`packages/app/src/lib/guiSurfaces.ts`, and `guiSurfaces.test.ts` requires one
`## GUI gap — \`<id>\`` heading below for every row marked `gap`, and none for a
closed one. **When you build a gap's GUI: change its row to `slash`/`file` and
delete its heading here, in the same commit.** Each gap has a trigger, not a
slot (the 2026-10-02 rule); the author ranks them. Scope is a teacher's own
activities and Bank copies: a file-backed activity is still edited in its `.md`,
and the importer's hand-edit refusal stays as it is.

The audit found these already covered (no action): charts, figures (shape list,
segment arrow, figure source), graph settings incl. free vectors and
transform-a-curve, graded stimuli ("Shown with the question"), teacher guide,
reference panel, quiz/exam types, definitions, the ² ³ tray.
**No gap is open** (2026-11-12): all three the audit found are built.
**Closed:** `dol_retake` (2026-11-12 — the section break's DoL checkbox and
panel; dol-retake.md → "GUI amendment 2026-11-12"). `seeded_data` (2026-11-12 — the drawer's panel; seeded-data.md →
"GUI amendment 2026-11-12"). `video` (2026-11-12 — the card's form, the placement reasons and
"This video matches the lesson as it is now"; design doc → "Amendment
2026-11-12").

## GUI sweep 2026-11-12 — fields only an import can set (author: "do the GUI sweep first")

The capability roster (guiSurfaces.ts) checks one row per capability, so it can't
see an import-only FIELD inside a covered block. This sweep read every authored
schema field against the editor's controls (two read-only agents, key claims
re-checked by grep). Not triggered wishes: under the 2026-11-12 rule each is a
debt. Ranked by what a teacher meets first; each gets its own short design pass.
**Items 3–8 BUILT 2026-11-13** on the author's rulings
([gui-sweep-rulings.md](docs/design/gui-sweep-rulings.md) → "As built"); item 9
ruled "Figure source counts". Nothing open from it: the "Try again" label (T1) and
the DoL pass prefill reading only level `A` were both fixed 2026-11-19.

1. ✅ **Misconception ids — BUILT 2026-11-12** (misconception-sensors.md →
   "GUI amendment 2026-11-12"). Also fixed: editing a blank's mistake feedback
   in the app dropped its bindings.
2. ✅ **Tables — BUILT 2026-11-12** (table-block.md → "GUI amendment
   2026-11-12"): a toolbar for rows, columns and alignment; settings for
   headers, cell letters and numbering. Also fixed: a table's settings could
   never open, and the editor never showed its headers.
3. **Short answer / essay:** the model answer and worked solution are
   view-only in the editor (FreeResponseView's `<details>`).
4. **Maths gaps:** acceptable answers, equivalence and tolerance can be set on
   the FIRST gap only (MathPromptControls: `prompts[0]`, "single-gap v1").
5. **Graph accessibility:** `interactive_graph.stimulusAlt` has no control.
6. **Correspondence:** no settings drawer, so its solution is view-only and
   numbering / work space have no control.
7. **Seeded data plot:** `data_plot.dataVar` (`data: {name}`) has no control,
   so the seeded-variables panel can declare a dataset nothing in the app
   can plot.
8. **DoL rubric levels** (A/M/E on rubric lines): RubricEditor has no level.
9. **Graph figure** alt / caption / plane / to-scale are editable only as
   fence text in "Figure source" — the author rules whether that counts.
   Inside an interactive graph, geometry marks are view-only and a segment
   can't be set dashed (a text edit keeps it).
10. Already filed: the activity's `skill` / `supporting_skills` / `chain_role`
    and `meta.skills` (the ORPHAN FIELD entry, CURRICULUM-ARCHITECTURE §1).

**Not gaps (no action):** ids and stamps; `number` and per-block `skills`
(declared, nothing writes them); fixed defaults no one authors
(`minorTicksPerStep`, `snapToTick` / `maxFrequency` on data plots, a vector's
0.1 tolerance, figure `showGrid`); width/align declared on chart, maths and
graph figure but set by nothing; a definition's `glossaryKey` (it comes from
the course glossary).

## UI review 2026-11-13 — friction, data loss and missing features (author: "full review of our features")

Three read-only code reviews (editor, teacher screens, student screens) plus a
click-through in `pnpm playtest`; each item below was re-read in the code, or
measured in the browser, before it was filed. Nothing here repeats a heading
already in this file. Ranked inside each group; the author picks the order.

**A. Work can be lost without warning**
1. ✅ BUILT (G-1). **Sign-out wipes unchecked answers.** `signOutEverything()`
   (`lib/studentAuth.ts`) purges local + session storage, i.e. the viewer's
   buffered answers and queued offline checks. The 30-minute idle sign-out
   and Home's "Sign out" never say so, while the offline banners promise the
   work is "saved on this device". Shared-device wiping is by design (S6-6);
   the missing part is telling the student, or checking/sending first.
2. ✅ BUILT for blanks (G-2; an empty image placeholder still drops). **An empty blank or image vanishes on save.** `insertBlankAndEdit` inserts
   `answer: ''`; clicking away keeps it empty; `serialize.ts`
   (`tiptapBlankToActivity`) drops it with a console warning. The chip stays
   on screen until reload. Same for an image with no src.
3. ✅ BUILT (G-3). **Republish has no confirm.** `ActivityEditor.tsx` `onClick={publish}`.
   On the new version every section starts unchecked, locked and DoL included
   (checks are per version, 0040/0060). (Corrected 2026-11-13: unchecked
   answers are NOT lost — S6-9 keeps a student on the version they started.)
4. ✅ BUILT (G-4). **Release all graded** (`ActivityResponses.tsx` `releaseAll`) — one click,
   no confirm, no un-release; a failure part-way replaces the queue with the
   load-error message.
5. ✅ BUILT 2026-11-13 (G-5/G-6, 0086): **Delete a class** — confirm with
   counts, Undo, Recently deleted + Restore. **Delete an activity** — confirm
   when it is in a class; Recently deleted + Restore (30-day purge shown).
6. ✅ BUILT (G-7). **"New code"** replaces a class join code in one click (`Classes.tsx`).
7. ✅ BUILT (G-8). Two tabs on one activity overwrite each other (autosave has no version
   check); a failed save has no retry, no `role="alert"`, no online listener.

**B. Teachers publish broken questions without knowing**
8. ✅ BUILT (G-2 + B-1/B-2: refusals for empty blanks, no correct choice, unmatched items/cells, unanswered maths gaps, DoL skill count; listed with Show me). **No pre-publish check.** `usePublish` only Zod-parses. Each block's own
   warning (MC with no correct choice, matching, gaps) is never gathered.
9. ✅ BUILT (B-3/B-4: badge + "Check before publishing"). **Graphs and number lines start with a made-up answer**
   (`InteractiveGraph.ts:342` `[[0,0]]`, `NumberLine.ts:50` `[5]`) and no
   "answer not set" cue; a text blank chip has no "needs an answer" marker
   (maths gaps do).
10. ✅ BUILT (G-3 "No changes", F-4 "Changed since publish"). No "unpublished changes" state: the header always shows green
    "Published vN"; "Republish" with nothing changed shows a red
    "Publish failed: Nothing to publish".
11. ✅ BUILT (B-5). Imported meta notes are hidden on an unpublished activity (the notes box
    sits inside the `isPublished || success` block, `ActivityEditor.tsx` ~859).
12. ✅ BUILT (B-6). Drawer values that fail validation (min words > max, negative work space)
    stay shown but are dropped on save.

**C. Dead ends and missing feedback**
13. ✅ BUILT (C-1). **No catch-all route** — any mistyped URL is a blank page (checked in the
    browser) for teachers and students.
14. ✅ BUILT (C-2). Student activity-load failure has no way home and shows raw error text;
    `unauthenticated` offers "Try again" (same session) instead of sign-in.
    A failed join has no retry or sign-in button.
15. ✅ BUILT (C-3). After a check the student sees "Checked." — no tally of how they did.
16. ✅ BUILT (C-4/C-5). On a phone the viewer's two sticky bars cover a third of the screen
    (top bar 173 px + check footer 103 px of 812, measured). Status banners
    (idle prompt, storage full, stale version) are NOT sticky, so a student
    scrolled down never sees them.
17. ✅ BUILT (C-6; job health → local weekly task). Teacher Analytics shows ops text ("run `pnpm backfill:census`", "stale
    cache rows swept") and groups by block kind, not question.
18. ✅ BUILT (C-7/C-8). Progress / Analytics / Responses each say "Back to editor" and don't
    link to each other; "Today" lives behind a link called "Practice".
19. ✅ FIXED (with G-5). Stale copy: "Once student sign-in opens/launches" (`Classes.tsx` ~152, ~874).
20. ✅ BUILT (C-9). "+ Blank" says "at the cursor" but inserts at the end of the line
    (`FillInBlankView.tsx`).
21. ✅ BUILT (C-10). Block delete is one click on a hover icon; no Undo/Redo buttons anywhere.

**D. Accessibility and touch**
22. ✅ BUILT (D-1). Answer inputs lack `autoCapitalize/autoCorrect/spellCheck="off"`
    (`viewer/blocks/BlankInput.tsx`); join-code inputs have them.
23. ✅ BUILT (D-2). Locked/DoL Check drops keyboard focus to the body when the confirm opens.
24. ✅ BUILT (D-3; reverses 6.1A). Every result pill is its own live region (a 10-blank check = 10+ announcements).
25. ✅ BUILT (D-4/D-5/D-6). Editor: B/I/U/sub/sup buttons have no names or `aria-pressed`; the slash
    menu has no listbox roles; block reorder is drag-only in the UI (⌘⇧↑/↓ is
    undocumented); roster "Remove" buttons don't name the student.
26. ✅ BUILT (D-7; cell height still rem, below). Jargon: "rem", "Checkpoint", "DoL" (hover-only explanation), the
    "```figure fence" wording, raw misconception ids.

**E. Features teachers and students would expect (none started unless noted)**
- ✅ BUILT (E-1): Export progress to CSV (grades from the grading panel not included).
- One "to grade" inbox across activities (chips exist per class cell).
- Hide/unpublish without deleting (E-2); ✅ rename a class (E-1); archive a
  class at year end (E-3); ✅ duplicate my own activity (E-1). (Recently deleted: built, G-5/G-6.)
- ✅ BUILT (E-1): Already-copied marker in the Bank (re-adding makes duplicates).
- Student: past attempts / score per activity; completion panel linking to
  the next activity or the unit tracker; unchecked work following the
  student across devices.
- ✅ BUILT (E-1): Paste or drop a screenshot into the editor (suspected: no paste/drop
  handler; images only via the file picker).
- Due dates / scheduling — the author wants due dates (2026-11-13, "still a
  good feature to have"); see "Due dates" below.

**Group A: BUILT 2026-11-13** ([ui-review-group-a.md](docs/design/ui-review-group-a.md)
→ "As built"; 0086 must be applied live before the push). **The filter bar:
BUILT 2026-11-13** ([activity-list-filters.md](docs/design/activity-list-filters.md)).
**Group B: BUILT 2026-11-13** ([ui-review-group-b.md](docs/design/ui-review-group-b.md)
→ "As built"). **Group C: BUILT 2026-11-13** ([ui-review-group-c.md](docs/design/ui-review-group-c.md)
→ "As built"; items 13–18, 20, 21; app + viewer only, no migration or
deploy). C-6's job-health reader is a local weekly task (below). **Group D: BUILT 2026-11-13**
([ui-review-group-d.md](docs/design/ui-review-group-d.md) → "As built"; items
22–26; app + viewer only, no migration or deploy). **Group E: E-1 + E-8 BUILT 2026-11-13**
([ui-review-group-e.md](docs/design/ui-review-group-e.md) → "As built"; app
only). The rest of group E is below, each with its trigger.

## Group E follow-ons (ruled 2026-11-13, "Yes to all")

- **E-7 Due dates — BUILT 2026-11-13** ([due-dates.md](docs/design/due-dates.md) → "As built"; 0087 must be applied live before the push). Filed from its rulings, each with a trigger:
  - **One date for several activities at once.** Trigger: a teacher sets the same date on 4+ activities in one sitting.
  - **A date per student (extensions).** Trigger: a teacher asks to give one student more time.
  - **A cross-class "due this week" page.** Trigger: a teacher with more than one class asks for one (v1: each class card's count).
  - **Due dates on the student's other surfaces** (the unit tracker, Today, the activity's top bar). Trigger: a student or teacher looks for the date there.
- **E-2 Hide an activity without deleting it + E-3 archive a class** — one
  migration, after due dates: an RPC setting the unused `archived` status
  (students get the "not available" page, class rows the "No longer
  published" dead row, "Publish again" restores the last version) and
  `classes.archived_at` (leaves the main list for an "Archived classes" view,
  join code stops, students stop seeing it; work stays). **Trigger:** due
  dates' design pass is done.
- **E-4 One grading inbox across activities** — a cross-activity RPC.
  **Trigger:** a teacher has written answers waiting in more than one
  activity at once.
- **E-5 Student past attempts / score / "what next"** — its own design pass
  (whether students see scores is a pedagogy call). **Trigger:** after due
  dates, since "what next" and "what's due" share the Home row.
- **E-6 Unchecked work across devices** — new server-side student data
  (table, retention, compliance pack, counsel). **Trigger:** students using
  more than one device for the same activity.
- **Make a copy of a Bank copy** (found by the E-1 review). Hidden for now:
  a client insert can't carry `copied_from_*` (the provenance guard), so the
  copy would lose its DoL pass / targeted practice / unit tracker / glossary
  links to the original and could be listed as the teacher's own (BK-12).
  Needs a DEFINER `copy_own_activity` RPC that carries provenance.
  **Trigger:** a teacher asks to duplicate an activity they got from the
  Bank.
- **A catalogue activity's copy has no skills** (E-1 ruled it a plain
  editable activity): its DoL checks as an ordinary section, so no DoL pass,
  no practice, not on the unit tracker — with no hint in the UI. **Trigger:**
  a teacher assigns a copy instead of the original and asks why its DoL
  isn't tracked.

## Column cell height still reads in rem (found building D-7, 2026-11-13)

D-7 moved the three work-space fields to lines. The column cell-height control
(`CellHeightControl.tsx`: "Cell: 8rem ▾", presets in rem, "Minimum cell height
in rem") was not one of the three ruled, and still shows rem. Same fix:
lines on screen via `remToLines`, rem stored (schema `Column.minHeight`).
**Trigger:** the next design pass that touches columns, or a teacher asking
what "rem" means.

## Analytics job health: a LOCAL weekly task (C-6, RULED 2026-11-13)

C-6 took the nightly-job line off the teacher Analytics page. The weekly
CI-health routine can't read it (cloud, no connectors on purpose), so the
author ruled (a): a LOCAL scheduled task, `analytics-job-health`
(~/.claude/scheduled-tasks/, Mondays 08:15 NZ, after the CI routine). It runs
one read-only SELECT through the Supabase connector — last
`analytics_job_runs` row (< 36 h = OK), both cron jobs active, failed runs in
`cron.job_run_details`, and any `prune_*` job scheduled (red flag). It runs
only while the desktop app is open (a missed Monday runs on next launch). It
is saved in Auto mode, so the read-only rule lives in its prompt; the
connector itself could write.

## The unit-test network guard can miss a late request (found 2026-11-13)

3db660ff went red in CI (26 ActivityResponses tests: "this test attempted a
network call") while local `pnpm verify` was green on the same tree: the
results header's new title read was unmocked. A direct `vitest run` of the
file failed locally too, so the guard works when the call lands inside the
test; under verify's parallel load it most likely landed after the test
finished and went unattributed. Fixed at the leak (lib/activityTitle.ts,
stubbed in the two Responses suites). **Trigger:** the next time a leak is
green locally and red in CI — then make the guard fail the FILE (afterAll)
for any refused call, not only the test in flight. Not re-proven: why
verify's run missed it.

## Per-question analytics (C-6 follow-on, filed 2026-11-13)

Analytics groups by question TYPE because the nightly census counts block
kinds, not block ids. A per-question breakdown ("Q4: 12 of 30 right") needs
the census to record block ids — a migration plus a rollup change.
**Trigger:** a teacher asks which question their class got wrong, with
students checking (class progress shows per-student answers already).

## "Ask my teacher" (S9, 0090) — the cleanup (armed) and the later wishes (filed 2026-11-16)

- ~~`prune_help_requests` (0090) — arming~~ **ARMED 2026-11-17** (author's yes; live dry run that day: 0 rows). Nightly at 03:45 UTC; `verify-0090` pins the one job.
- **A teacher-set cleanup window for help requests** (author, 2026-11-17: "it will probably end up being shorter"). A per-class number of days, chosen by the teacher on the class card, that a request is kept, **at most 30** (the ruled, counsel-facing ceiling; longer needs its own ruling). The prune reads each class's own window. **Trigger:** a teacher or school asks for a shorter window, or the author sets a shorter default. **Shape when it fires:** `classes.help_keep_days` (1–30, default 30), the class-card control (GUI rule), the prune by class, retention-policy + data-map rows, and a verify row per boundary.
- **A reason list** (ST-1 ii: "I don't get the question" / "I tried and I'm
  still wrong" / "I don't know how to start"). **Trigger:** teachers ask
  "stuck on what?". An enum column; no free text.
- **A count badge on every teacher page, and realtime push** (ST-5 iii, ST-6
  ii). **Trigger:** a teacher reports the 15 s poll, or a list only on Class
  Progress, as too slow. That is the realtime arc's trigger (STATE).
- **Asking from mixed practice / number facts.** **Trigger:** a teacher asks
  for it where "Who to see first" already shows evidence.
- **A free-text note.** **Trigger:** a school asks. Needs its own moderation,
  under-13 and counsel pass.

## A quiz day in the period planner (C-188, filed 2026-11-14)

The curriculum side's `quiz.slot`: on a quiz day the printed quiz's
`quiz.duration_min` (12) REPLACES the day's sprint and mixed-practice minutes
(§17). It isn't added on top. The planner (PP-6) has no quiz day: a quiz isn't an
activity row, and `quiz.duration_min` isn't mirrored here. **Trigger:** a
teacher plans a quiz into a day, or the first quiz file reaches the catalogue.
**Shape, when it fires:** a "Quiz day" mark on a day card (stored per class and
day), with `quiz.duration_min` read from the graph mirror, never a copy (D25).
It needs its own design pass and the GUI rule.

## ✅ FIXED 2026-11-19 (its trigger fired: the next change to `Classes.tsx`): a student on /classes saw the teacher's card controls

Found 2026-11-14 by the Fable review of "Present today". Nothing leaked (the
server refused every action), but the page looked broken. A student now gets
"This page is for teachers." and a link to their own home (which lists their
classes); teachers, admins and a still-loading role see the page as before.
`Classes.test.tsx` → "a student on /classes" (mutation-tested).

## Tell teachers when the privacy policy changes — BUILT 2026-11-20 (notice only)

Built as the author ruled ("notice only", 2026-11-20): a class whose
`assertionTextVersion` ≠ `POLICY_VERSION` shows one line on its Classes card,
"The privacy policy changed on <date>. Review it, then confirm the age
statement again", linking to `/privacy` and opening the existing re-confirm
form. It never blocks the class and clears when the teacher re-confirms
(`Classes.test.tsx`, mutation-tested both ways). The date is the version
string's prefix (`policyChangedOn`, pinned by `privacy.version.test.ts`).

**Still open, each with its trigger:**
1. Should a class whose teacher hasn't re-confirmed within N days stop
   admitting new students by join code? **Trigger:** a policy change that a
   school says must be accepted before new students join.
2. Should students see anything? **Trigger:** a change that alters what is
   collected from students themselves (not only teacher-side).

## Due dates (author, 2026-11-13)

Wanted by the author even though the HoD asked to hold the wider planning work.
**TRIGGER: group A is built (author: "group A first"). Then its own design pass,
before any code.** Things the pass must settle:
- **Where the date lives.** 0001's unused `assignments` table already carries
  `due_at`, but classes now hold activities through the class-activity rows
  (the "Added 13 Nov" list), not through `assignments`. One date per class
  per activity is the likely home. Reviving `assignments` instead is a
  decision, not a default.
- **What a student sees.** "Due Fri" on the Home row, a due-soon order, and
  overdue wording that doesn't shame.
- **What a teacher sees.** Progress columns flag late, and a "due this week"
  view.
- **Whether a due date ever locks anything.** Recommended: no, only a label.
- **How it fits the period planner** ("BUILD ORDER" → the period planner design pass: future-dated
  Today rows)
  without two scheduling models.
- **Time zones.** A due date is a date in the class's timezone (the per-teacher
  timezone ruling).

## Lifting the teacher-paste block on ```video (amendment V-6, 2026-11-12)

A teacher's markdown paste still drops a ```video fence with a warning
(`ImportOptions.catalogue`), and the teacher's copy-paste prompt doesn't teach it.
The editor can now insert one, so the block is no longer what keeps clips
catalogue-only. **TRIGGER:** a teacher pastes an assistant-drafted lesson with a
clip and loses it, or asks to.

## One "this activity comes from a file" banner for every editing panel (S-6, 2026-11-12)

The editor can't tell a catalogue (file-backed) activity from a teacher's own:
its load query reads no `source_key`. Editing one in the app is refused at the
next import, by name, so nothing is lost silently, but the teacher only finds
out then. A shared banner (load `source_key`, show it once above the editor and
in the drawer) would warn first, for every panel the GUI rule adds. **TRIGGER:**
the first time an import refuses a file because of an app edit.

## Playtest browser sweep 2026-11-12 — the findings still open

The first signed-in browser pass over ~30 features (`pnpm playtest`, local
stack). FIXED same day: Responses showed a section UUID (1acc0861); a revised
written answer said "Reviewed by your teacher" (15f458ab); glossary entries
split mid-sentence (4b30bdb5). FIXED 2026-11-13 (author rulings on 1 and 3):
an open facts snapshot no longer hides the Practice page (a banner leads to
it); `ext.*` DoL targets show names (`--external-prereq-registry`); the
optional DoL explanation badges "Optional"; a revised optional answer is
named in the Responses note; a faded example's answers are "part 1/2", not
"Q4"/"Q4"; first tries have a stable tie order; "Next:" never offers a done
activity; My activities caps tag chips at 12 like the Bank. Still open:

1. ✅ **"✗ Try again" in one-try places — FIXED 2026-11-19** (ruling T1,
   [gui-sweep-rulings.md](docs/design/gui-sweep-rulings.md) → "As built"):
   "Not quite" unless the section can be checked again.
2. **Content:** bank item t1 (`rate.unit-rate.md`) has no `solution:` though
   the intro promises working after every answer — curriculum side.

**Not reached with the playtest:** the video form and table toolbar (menus
don't open in the in-app browser — Playwright), first-and-last repeat, the
Bank stranger path, AI pre-fill (needs seeded suggestions), the DoL pass tick
(no catalogue rubric has levels). **Can't be:** Google sign-in, school
devices, live-only cron/prunes, paper.

## Bank copies lose teaching order in My activities (Fable review of the Bank unit add, 2026-11-15)

A Bank copy has no `source_path` (0054 never copies it), so My activities sorts a unit's copies by `updated_at`, newest first (`activityGrouping.ts` compareForOutline). The Bank's Add unit copies last lesson first, so a freshly added unit reads in teaching order, but the order is not durable: a copy the teacher already had sorts by its own older date (a partial unit add shows L1, L3, L2), and editing or republishing any copy moves it to the top of its unit. A durable fix would carry a sort key across the copy (for example the source's position in its chain, stamped by `copy_bank_activity`) — a migration, so not built with the add. **Trigger:** a teacher teaching from Bank copies reports the unit out of order, or reorders copies by hand.

## A per-unit "Republish unit" link (R-7, "Republish changed", 2026-11-12)

My activities has "Republish changed (N)" in its header (`lib/bulkRepublish.ts`,
`components/RepublishDialog.tsx`, rulings R-1..R-7): every published activity
with unpublished changes, listed by unit, untickable, quizzes and exams skipped.
A link beside each unit's "List unit in the Bank" was ruled NOT NOW: the
header list already covers one unit by unticking the rest. **TRIGGER:** a
teacher republishing one unit at a time finds the untick list too long.

## A `sample` variable has no upper bound on its size (Fable review, 2026-11-12)

`sample 5000000 of 1..99999999` passes the importer, the drawer's panel and the
schema (`SeedVarSpec`), and every serve then derives and substitutes millions of
numbers. The panel truncates its sample line, but serve and grade don't. A cap
belongs in the shared rule AND the schema refine: a schema change means
`pnpm bundle:viewer-server` + `bundle:grading-server` and both redeploys, so it
is the author's call. **TRIGGER:** a statistics chain drafts a dataset bigger
than ~50, or any sample over a few hundred appears anywhere.

## Writing a seeded DoL in the app (GUI amendment D-4, 2026-11-12)

The section break's DoL panel marks and unmarks a DoL, picks its skills, and
carries an existing seed's tables untouched. It can't WRITE a DoL's own numbers
(the bank grammar: drawn and derived names, `where dol:`): the tables are
enumerated at import and the fence text isn't stored, so a DoL made in the app
has one attempt and no retake. Building it means storing the fence source (a
schema change, both bundles, both redeploys) and enumerating on edit.
**TRIGGER:** a teacher asks for a retake on a DoL they wrote.

### Not a capability row, so not in the test: the activity's skill and chain role

`primary_skill` / `chain_role` / `consolidates_chain` are import-only too. That is
the existing "`skills` is an ORPHAN FIELD AT BOTH GRAINS" entry below (§1 of
CURRICULUM-ARCHITECTURE ALIGNMENT); its trigger stands. Under the rule, once a
teacher-authored activity can take part in mixed practice or the unit tracker,
those fields need a control.

### Exempt (curriculum-owned, mirrored one way): visible, not editable

Practice banks (Bank preview), the course glossary, chain hook pools (the
/chains page; teachers mark hooks used), the fact-scope and sprint settings, and
the chain/skill registries. If one of these has nowhere a teacher can SEE it,
that is a gap under decision 1 — none found 2026-11-12.

## Efficiency audit 2026-10 — the open items (filed 2026-10-18; walked one by one with the author)

Report: `docs/reviews/2026-10-efficiency-audit.md` on [PR #3](https://github.com/ZanReed/activity-platform/pull/3) (open — merge it and this link becomes the file). **Done and live:** 0063 (timezone), 0064 (#1 #2 #3 #10 #11-indexes), the small fixes (#4 #7 #8 #12 #13 #15) and the Edge Function supabase-js pin. Live data has one student, so every cost below is argued or measured on seeded data, not felt yet. Status per item: OPEN / RULED (with the ruling) / BUILT / DROPPED.

1. **#5 Viewer redraws every block on each keystroke** — BUILT 2026-10-18 (store copies only the touched answer map; per-question selector hooks; container subscribes to sections only; `BlockSlot` memo; guard `render-scope.test.tsx`, 1 of 60 blocks per keystroke). Was OPEN. Whole-state store subscription (`ViewerContainer.tsx:238`) + whole-state context (`container/context.tsx:87-127`, 14 `useViewer()` readers). 60 block renders per keystroke at 60 blocks; est. 25–30 ms input lag on a 4× throttled Chromebook. Fix = per-item selector hooks; `memo(BlockSlot)` alone does nothing. Own small arc.
2. **#6 Number-facts reads judge the whole class, then keep one student** — BUILT 2026-10-18 as option (a′), migration 0065 (a student parameter on the one judging function; entry 151 → 15 ms, overview 2,986 → 244 ms at 60 × 15, identical output). The REPETITION is not fixed — see the next entry. Was OPEN. `fact_probe_judged` (0045:325) is called 3–4× per entry via `fact_sprint_log`/`fact_sprint_families` (0050); the overview runs families once per member (≈3 s at 30 students × 15 probes, extrapolated). Fix = a per-student judged variant or one judged CTE passed down; must keep verify-0050 §B's judgment bond. Own arc.
   - **(c) FILED, with a trigger: judge once per request in the practice reads.** After 0065 each call is per-student and cheap, but one practice entry still calls `fact_sprint_log` 3–4 times (via `fact_sprint_build` → families and state, state → families, start → families; 0050:448/549/552/893) and the teacher overview still runs families once per student (linear now: 244 ms at 60 × 15). The fix is one judged CTE / log passed down and the overview built in one grouped pass — a rewrite of most of 0050/0051 that verify-0050 holds tightly. **Trigger:** a measured practice entry over ~100 ms or an overview over ~1 s on live data (re-run the 0065 seeded timing against the class size of the day), or a teacher reporting a slow number-facts page.
3. **#9 Reopening an activity re-downloads a document the device holds** — BUILT 2026-10-18 (decisions 1–8): resolve + content carry `serve_rev` (server/serveRev.ts: API + schema + SERVE_TRANSFORM_REV + SANITIZER_REV); a reopen reuses the per-student device copy only on an exact (version, serve_rev) match; the content URL carries `&serve_rev=`, closing the appendix's HTTP-cache key gap. Live once `get-activity` is redeployed. Shell +0.2 KiB → 156.6; the author accepted it and retired the 156.5 stop line (limit = the 158 cap). Was OPEN, needs a design pass. Skip `fetchContent` when the resolved version matches the saved copy (`readClient.ts:192-212`, `saveCachedDocument`). Open questions: a saved copy outlives a `SANITIZER_REV` bump (so does today's year-long browser cache — the appendix's content-cache-key item, same question); seeded activities are `no-store` on purpose for shared devices.
4. **#14 Serial round trips in the Edge Functions, no region pin** — region pin BUILT 2026-10-18 (decisions 1–8); the restore `Promise.all` DROPPED. Measured from Auckland: unpinned functions run in Sydney (`ap-southeast-2`) against the Ohio DB (`us-east-2`), ~200 ms per serial DB call; pinned, the browser crosses once and DB calls are local — break-even at one call, ~400 ms saved per check (3 calls). With the pin the `Promise.all` would save ~2 ms, not worth a speculative read in the authorization-ordered handler. Built: `FUNCTION_REGION` + `edgeFunctionUrl()` (`lib/edgeFunctions.ts`, `?forceFunctionRegion=us-east-2`, no CORS change) at all four call sites; `readClient` accepts a base URL with a query; guards `edgeFunctionUrls.test.ts` (sweep + builder) and the restore e2e row, both mutation-tested. Fable review: no P0/P1; applied M1 (the sweep also refuses `supabase.functions`), L2 (whitespace-tolerant sweep) and L5 (the pin can't be overridden). **Not run:** the integration lane, because local `supabase functions serve` hung at setup on 2026-10-19. The hosted handlers already answer pinned requests (a live 404 from get-activity with the pin), so run the lane once the local edge runtime starts. App-only, so no deploy. **LOG-VERIFIED 2026-11-12:** the live site's student calls on 2026-11-09 (a signed-in student account, iPhones in Auckland and Wellington) were 10 of 10 pinned (`?forceFunctionRegion=us-east-2`), every one answered `x-sb-edge-region: us-east-2` from `us-east-2.edge-runtime.supabase.com`, all 200. Nothing unpinned in that window. Record: DECISIONS.md → "Edge Functions pinned to the database region".
5. **Challenge: merge resolve + content into one conditional GET** — OPEN, reverses DECISIONS "Read API S2". One fewer invocation + preflight per first open; most of the reopen win is available from item 3 without it.
6. **Challenge: batch a grouped check into one request** — OPEN, reverses flow-modes 3A/8A. Mostly invocation cost under scale, not felt by a student. Doc drift either way: flow-modes R1 says "sequenced", `store.ts:527-537` runs in parallel.
7. **#11 (second half) nightly recompute re-aggregates 30 days of every active version** — OPEN. Narrowing it must re-check verify-0036 §G / OV-6 (the width also covers the late-commit window). Own careful arc.
8. **Below the line** — OPEN, small: inline source maps are 77% of both server bundles (dropping them means re-baselining the bundle caps in `perf-budgets.mjs`); `ActivityEditor` re-renders the whole route per keystroke (~0.5–1 ms prod; `taxonomy={{…}}` defeats `memo`); `list_bank` detoasts each version 3× (0056).
9. **Appendix items** — OPEN: ~~any signed-in user can force the ~820 ms timezone fallback with a junk `PATCH /rest/v1/users`~~ CLOSED by 0100 (no client UPDATE on `users`); DECISIONS contradicts itself on isolate reuse (a module-scope `BOOT_ID` log would settle it, and it sizes items 4 and 6); the check-latency ruling's numbers predate the 2.95 MB grading bundle; `strandedNotice` (`StudentViewer.tsx:288`) is never reset.
10. **Skipped at review:** the teacher version cache (`lib/versionContent.ts`) has no size cap — tab-lifetime by design; revisit only if a teacher session is seen holding many MB.

## ✅ FIXED 2026-11-20 (0100): a client UPDATE on `users` died with "infinite recursion detected in policy" (found 2026-10-18, building 0063)

**Fixed by ruling "no client writes" (author, 2026-11-20):** 0100 drops `users_update_self` and revokes client UPDATE on `users`; a client update now fails with 42501, deliberately. A recursion-only fix was rejected because the failure was the only thing keeping `teacher_caps_exempt`, `deleted_at`, `educator_attested_at` and `display_name` out of a client's reach. `verify-0100` (red before, green after, locally). **LIVE 2026-11-20:** verify-0100 5/5 and verify-0099 6/6 on live. Original entry:

`set local role authenticated; update users set timezone = … where id = auth.uid()` fails on the local stack with `infinite recursion detected in policy for relation "users"` — `users_update_self`'s WITH CHECK (0006) re-selects `users`. **Nothing in the app hits it today:** the app's only `users` writes go through SECURITY DEFINER RPCs (`set_public_name`, the signup trigger), and `SessionContext`/`bank.ts` only select. **Trigger:** the first feature that writes a `users` column straight from the client (a timezone picker is the likely one) — fix the policy first (a definer helper for the role/tier pin), or write through an RPC like `set_public_name`. Not verified on live (read-only session); reproduce with verify-0063's fixture.

## verify-0036 §C (row E, "ledger row wrong … reconciliation pair") is red on the LOCAL stack (2026-10-18)

Found while verifying 0063. **Not 0063:** the same section, run against the pre-0063 `recompute_check_rollup_days` from 0036 inside a rolled-back transaction, fails the same way, and every rollup COUNT in §E passes — only `checks_below_watermark = rolled_checks_total` fails. Hypothesis (untested): the local database holds `section_checks` rows the roll does not count (e2e/seed residue — e.g. activities with no owner join, or rows outside the fixture's window), and the pair counts the whole table. Per the red-row rule, test that before filing it under "fixtures": count the local rows below the watermark that the roll skipped, and say which. **Live is GREEN** (verify-0036 20/20 after 0063, 2026-10-18), which supports the local-data hypothesis.

## ✅ FIXED (author's bug, 2026-10-14): teacher navigation between Activities and Classes

Cause: there was no shared teacher navigation. Each page wrote its own back link, so /classes linked nowhere and /activities linked only to the Bank; Home was the only page linking to all of them. Fixed with `components/TeacherNav.tsx` (My activities · My classes · Activity Bank, current page marked, Sign out) on /activities, /classes and /bank only. Author ruled 2026-10-14: the editor and its sub-pages keep their own back links, with no bar; the Bank's "← My activities" and the Activities page's "Activity Bank" link were removed as duplicates. Guard: `__tests__/TeacherNav.test.tsx` renders the REAL pages; it was mutation-tested (removing the bar from Classes turned 3 rows red).

## Student restore: follow-ups from the Fable review (2026-10-15)

Restore + progress (S1–S3/S5) shipped with F1, F4 and F6 fixed (0060). Three findings wait on a trigger:

- **F2: a restore that lands after the student typed into ONE member of a check group.** Restore correctly skips the typed section (D4), but the group then reads "Checked 1 of 2 — one part didn't send" with a Retry, which misdescribes it. In `locked` mode the Retry gets a 409 and the typed section can never be restored on that device (its local answer keeps it "touched"). Fix sketch: on a `section_locked` 409, re-run restore for that section without the untouched guard (the server says it is immutable), and let group status tell "landed by restore" from "landed by this press". **Trigger:** a locked-mode activity is assigned to a class, or a student reports a part that "didn't send" after reopening.
- **F3: restore mode has no rate ceiling of its own.** It costs a chain RPC, one read, a raw-document read and a re-grade per section (≤ 200 sections), and record_check's 60/min counter never sees it. Sign-in is required. Fix sketch: cap `sectionIds` to the document's section count after the read, or count restores in the same per-student window. **Trigger:** check-activity load or cost shows restore calls out of proportion to opens, or any multi-district rollout.
- **F5: a very long section list could exceed URL limits.** Theoretical now that restore uses an RPC body; recheck if a read ever goes back to a GET with `in.(…)`. **Trigger:** none expected; fold into F3's cap.

## ✅ Shell CSS cap — RAISED 15 → 16.5 on 2026-10-15 (ruling D1)

This entry said the stylesheet sat 38 bytes under a 15.0 KiB cap (2026-10-14). The author raised the cap to 16.5 the next day (`scripts/perf-budgets.mjs`, `SHELL_CSS_GZ_KIB`). Read the live number with `node scripts/check-perf-budget.mjs`; this entry no longer carries one.

## Unit matching is case-blind: `mm` ≡ `Mm`, `mg` ≡ `Mg`, `mL` ≡ `ML` (superscript arc, SU-5, 2026-10-16)

**What:** `normalizeUnit` (packages/viewer/src/server/grading/units.ts) lowercases both sides, so a unit that differs from another only by case cannot be told apart: millimetre/megametre, milligram/megagram, millilitre/megalitre. **Why it is fine today:** no catalogue file or live activity distinguishes units by case (read 2026-10-16); students type casually and Chromebooks auto-capitalize. **Trigger:** the first authored unit (or `unit-wrong` mistake) that differs from another accepted or mistake unit ONLY by case, e.g. a water-supply activity in megalitres (ML). **Then:** rule between a case-sensitive list of known SI prefixes and an author opt-in; either is a grading-bundle change and a `check-activity` redeploy. **Context:** docs/design/superscript-units.md → SU-5.



## Adding activities to a class: the two deferred items (assign-to-class.md, ruled 2026-10-14)

A1–A6 are BUILT (see the doc's "As built"). Three items wait on a trigger:

- **A4(b): students' Home grouped by unit, in teaching order.** Today the Home is newest first (DR-1), and a unit add is sent last-first so it reads in teaching order (A4(a)). A single activity added later sits on top. **Trigger:** a class has two or more units on its Home and students report not finding the current one. Needs a `list_class_activities` change plus a migration, and it reverses DR-1, so it needs a design pass.
- **A8: pick any set of activities and add them to a class in one go** (filed 2026-11-15, author: "skip it for now"). A whole unit already goes in from its header's Add to class; this is checkboxes on the rows and an "Add N to a class" bar reusing `AddToClassPanel`, which already takes several targets. **Trigger:** a teacher needs a set that is not one unit (say, three activities from two units) and adds them one by one.
- **A7: publish from the Activities list without opening the editor.** **Trigger:** a teacher has to open more than one draft in a row only to publish it for a class. Bank copies are published when they are copied, so today this only affects the teacher's own drafts.

## THE AUTHOR'S TEST QUEUE — build run of 2026-10-04

One entry per issue the author reports while testing a hand-off: what he saw, where, and the fix or the open question. Worked through together between items.

**Findings, 2026-10-04 (charts hand-off; the author pasted the test activity):**

- ✅ **The green "#" after a numeric blank.** Seen in the editor after `{{=1}}`. It was the numeric-mode marker (`.blank-chip.is-numeric::after`, there since numeric blanks shipped; git has no commit that ever removed it). REMOVED: the mode stays on the chip's hover tooltip and in its popover.
- ✅ **No form to edit a chart.** Only "Chart source" existed (Q8 had ruled source-only). BUILT: "Edit chart" opens a form (type, title, axis labels, a categories × series grid with add/remove, axis top and step, screen-reader description). Fields commit on blur or Enter; a value the chart cannot hold snaps back. `ChartForm.tsx`, guarded by `chart-source.e2e.ts`.
- ✅ **"+" between two blocks put a columns block at the BOTTOM.** Cause: every block of a single-column run lives in one stack row, and `insertColumns` (and `insertSectionBreak`, same fault) inserted "after the row holding the caret". FIXED: the stack is split at the selection (`stackSplitAt` in `strictGrid.ts`). ⚠ This also changes the slash-menu path: a columns block or section break typed mid-run now lands below the CURRENT block, not below the whole run.
- ✅ **"Split into columns" did nothing from a "+" strip.** Cause: the selection there is a seam, which sits on no block, so the command found no target and returned false. FIXED: the target is the block just below the seam (the one above it at the end of a column).
- Student view: reported fine after the deploys.

**Findings, 2026-10-04 (graded-stimuli hand-off):**

- ✅ **"The import failed"** (graph 1 came in as plain text; graph 2 had no shown shapes). NOT an importer fault: the tab was running the previous build. The live site served the new code and the current importer reads the activity cleanly. Cause and fix: the stale-shell entry ("Service worker: recover from a stale shell").
- ✅ **"Whenever I tab out I lose all work."** Cause: supabase-js re-announces the stored session each time the tab becomes visible (a new object, same user, same token); the student viewer keyed its content load, read client and STORE on that object, so every return to the tab re-fetched the activity and rebuilt the worksheet. An hourly token refresh did the same. FIXED: `SessionContext` keeps the same object unless the user or token changed (`sameSession`), and `StudentViewer` keys on the user id and reads the token through a ref. Guard: `e2e/student/tab-return.e2e.ts` (red before: 6 extra loads over 3 returns).
- ✅ **CONFIRMED FIXED by the author 2026-10-04** ("it's no longer refreshing now"; "the pop up about refreshing is working too"). **"When I switch tabs on a student activity the browser still reloads"** (reported after the tab-return fix was pushed). Three candidates, in order of likelihood: (1) the tab was still the PRE-fix build (a tab opened before `d8f4168` keeps the old code until it is reloaded once); (2) the stale-shell rule reloaded a page that had been opened but not clicked or typed in — with a new build landing every hour of this run, returning to the tab found one. FIXED in the follow-up: an untouched page is reloaded only in its first 10 seconds (`FRESH_LOAD_MS`); after that it gets the notice, guarded by a sw-lane row; (3) the BROWSER discarding a background tab (Chrome's Memory Saver), which reloads the page with no involvement from the app. NEEDS THE AUTHOR: after one manual reload on the new build, does it still happen, and does the tab show a full page load (spinner in the tab, address bar flicker) or only the worksheet redrawing?
- ✅ **A blank in a narrow column takes a whole line and ran past the column edge** (student view, "The scale factor is ____ ." in a three-column row; 2026-10-04). Overflow FIXED that day (`max-width: 100%`). The width: the author chose option 2 (2026-10-05) — an UNSIZED NUMERIC blank is 8 characters on screen (`viewer/src/blocks/blankSize.ts`, both render sites; guard `blank-size.test.tsx`). An authored width wins; text and math blanks and print are unchanged. `answerType` was already served (an earlier note here that the viewer could not know a blank is numeric was WRONG — `InlineContent` was dropping it). No number keypad on phones: a unit-bearing numeric blank needs letters, and the unit is stripped.
- ✅ The cut-off message: the author said to ignore it (2026-10-04). Item 5's test activity: "all seemed good", apart from the narrow-column blank above.

**Findings, 2026-10-05 (numeric-blank width hand-off; author screenshot):**

- ✅ **The 8-character numeric blank still wraps in a third-width column** (author screenshot 2026-10-05). The default IS applied, but a third-width column has about 5 characters left after "The scale factor is"; the 8 was chosen without measuring a real column. FIXED with the author's option 1: an unsized numeric blank STARTS at 4 characters and GROWS as the student types (one character of room past the value, cap 20; `blankSize.ts`). Measured in the real viewer CSS in a 205 px column: at 8 the blank wraps, at 4 all three of his sentences keep the blank on line 1, and "60 km/h" grows to fit. Known and accepted: words after a growing blank can reflow as the student types (their own keystrokes, not a page change).

**Findings, 2026-10-05 (number-facts demo hand-off):**

- ✅ **A fact's text was cut off: "3/4 = __ as a decimal"** (the author named it). Cause: the expression never wraps, and long prompts only dropped to ONE smaller fixed size; at desktop width that prompt needed 505 px in a 384 px box. FIXED: the expression is measured before paint and its font-size scaled to fit, re-measured on resize (`FactRunner.tsx`, CR-21). Guard: `facts-demo.e2e.ts` asserts every demo prompt fits its box at desktop, phone and short-wide sizes (red before the fix, and red again at 1–2 px over until the fit re-measured).
- ✅ **Tell the student they can type or use the keypad, whichever they are comfortable with.** It was said only as a hint under the first warm-up number. ADDED to the intro card: "You can type on your keyboard or tap the number keys on the screen, whichever you are more comfortable with. Stick with the one you start with." ⚠ This is the SAME intro a real class sees (the demo is the real runner), and it adds a line to the copy DR-6 ruled; the "stick with one" half stays because the typing baseline is per input method (DR-13).
- The demo's teacher view: the author saw it and found it readable.
- ✅ **CONFIRMED by the author 2026-10-05** ("it all looks great now retest successful"): the long fact fits and the intro line reads well, on the live demo.

**Findings, 2026-10-05 (throwaway-class run on the live site):**

- ✅ **"This result should be recorded as fluent"** (a student at 61.63 a minute, 55 of 65 quick and right, shown as "Needs strategy"). NOT a calculation bug — read from the live attempts: 58 of 65 right is 89.2% accuracy, and the curriculum side's item 13 puts accuracy FIRST (below 90% is "needs strategy" however quick). The DEFECT was the screen: it showed the label and the speed but never the accuracy, so the label could not be explained. FIXED: each name in "Who needs what" carries its own numbers ("58 of 65 right (89%)"), the panel says accuracy comes first, and a student's row detail gives right / wrong-or-too-slow / skipped. Percentages round DOWN, so 89.2% never reads as 90%.
- ✅ **The grouping is per fact family at 80%** (the author, 2026-10-05: first "85%", then "make it granular and make the bar 80%", then four numbered choices — practice-blocks.md → "Per-family grouping"). BUILT: migration 0046 + the results screen; relayed as B-66 to B-70; the curriculum side's PR #36 (accuracy 0.9 → 0.8, new registry revision `a88cb430…`) is verified on its branch and waits for the author's merge. ALL DONE 2026-10-05: 0046 applied and verified on live; their PR #36 merged at `2577836`; revision `a88cb430…` mirrored (receipt B-72). Checks opened before the mirror keep 90%.
- ✅ **A two-part check for the long years — LIVE 2026-10-05** (the author: "for grade 10 the test becomes very lengthy and overwhelming … a part 1 and a part 2"; ruled T-1 to T-6, practice-blocks.md). Year 7 stays 40; Year 8 is 42 + 40; Years 9–10 are 42 + 56 at 8 questions a family. Their PR #37 merged (`fe0d051`), 0047 applied and verified on live, revision `d0144e8d…` mirrored and read back (receipt B-75). Checks opened before the mirror stay single-part.
- ✅ **CONFIRMED by the author 2026-10-06**, after a new snapshot on the live site: "tested great result happy with how this new system works all looks good" — per-family grouping at 80% and the two-part check both accepted.
- **Cleanup owed after 0046:** `fact_probe_stat` still returns the superseded per-student `group` and class `groups` (kept so the page live at apply time did not break). **Trigger: the next migration that touches `fact_probe_stat`** — remove both, and the `group`/`groups` fields from `lib/factProbe.ts`.

**Findings, 2026-10-06 (the author, on the live home page):**

- ✅ **A signed-out student had no way to sign in.** The home page offered only a class-code field and the teacher link, so a student who had already joined and opened the site without their code was stuck (his words: "a dumb but serious issue"). FIXED: a "Sign in with Google" button under "Already joined a class?" on the signed-out page. It goes to Google and back to Home; the account's role decides what they see, and it admits no one (an account nobody has admitted gets the same onboarding card as before). The teacher link now reads "I'm a teacher · sign in or get started" (`SignedOutLanding.tsx`, `LANDING_COPY`). Guard: `SignedOutLanding.test.tsx` (red when the door was pointed at the teacher route). ✅ CONFIRMED by the author 2026-10-06 ("tested the sign in button it works"). The wording and the position stay his to change.
- ✅ **The daily facts practice — CONFIRMED by the author 2026-10-06** on the live site ("tested the daily fact activity and it worked too"). No finding reported against it.

**Findings, 2026-10-06 (the class age statement hand-off):**

- ✅ **CONFIRMED by the author** ("1-5 all good"): the two age statements on New class, the statement on each class card, "Change age confirmation", the reworded /privacy page at `2026-10-06-draft-4`, and dark mode. No finding.

**Open questions raised by the build (not yet findings):**

- **Charts — thousands separator.** Built as a thin space from five digits up (`1500`, `12 000`); the design said only "thousands separator". Change if the NZ convention he teaches differs.
- **Charts — a chart beside its question.** A ```chart inside a ```columns column is not built (no ruling). Trigger: the first drafted statistics activity that wants the question beside the chart.
- **Charts — students DRAW the bars or the time series (D8 slice 2).** Not built; a separate capability with its own id. **TRIGGER (curriculum side, C-47): `chain.stats.data-displays` is next to be drafted.** It WILL cap drafts: `stats.display.categorical` is "Read, draw and choose bar graphs" and `stats.display.time-series` is "Read and draw time-series graphs"; until then those items are read / choose / complete. Their "choose the display" mc (`mis.timeseries.joins-categories`) also wants charts as CHOICES, which belongs to the side-by-side figures item.
- **Charts — per-series colour.** Dropped from the schema (no authoring surface). Trigger: an activity whose text refers to a series by colour.
- **Shell — live sign-out.** The auth-js stubs are proven by the lanes; one live Google sign-in and sign-out on the deployed app is the remaining check.

## ✅ FIXED 2026-11-15 (Enter-to-check trigger fired): A `locked` activity leaves the blank's ² ³ tray open beside a frozen answer (found 2026-10-23, mixed practice slice 3)

**Fixed:** `BlankInput` closes the tray when the field turns read-only (`blank-enter.test.tsx`, mutation-tested). Enter itself was ruled to move to the next blank and then FOCUS Check, never press it, so Enter no longer freezes a field under the cursor. The Chromium e2e row the fix shape asked for was not added; the unit test covers the read-only flip, which is the same event in jsdom and Chromium (no blur either way).


Chromium fires no `blur` when a focused input becomes disabled, and `BlankInput`'s tray closes only on blur. So any path that freezes a section while the cursor is in a blank (Enter-to-check, or a check fired from a queue) leaves the tray up, inert, beside the frozen answer. A mouse click on "Check and lock" moves focus to the button first, so it does not happen there. Mixed practice works around it in its runner: focus moves to the question heading before Check, and `mixed-practice.e2e.ts` asserts the tray is gone (mutation-tested). **Trigger:** the next viewer slice that touches `BlankInput` or the freeze, or a report from a locked quiz. Fix shape: close the tray when the field becomes disabled (or when its section's phase freezes), guarded by a Chromium e2e row.

## Mixed practice: three items filed by its eng review (2026-10-19; [mixed-practice.md](docs/design/mixed-practice.md))

- **Gradebook export (ER-8). TRIGGER FIRED; RULED 2026-11-20**
  ([gradebook-export.md](docs/design/gradebook-export.md), GB-1..GB-13). The
  old line here, "no grades export exists", was wrong from 2026-11-13: E-1's
  class progress CSV existed, without hand grades, DoL or practice scores. The
  ruled design extends that file with all three.
- **"Mark as taught" for paper-only lessons (ER-10, reversed by C-145).**
  Taught = EACH STUDENT'S own first check, so a lesson run on paper never
  enters anyone's pool. A mark applies to the students present, never the roll.
  **Trigger:** a teacher reports a paper-only lesson missing from practice.
- **A catch-up surface for missed activities (C-145 point 4).** An absent
  student gets no practice on a skill until they check its activity; v1 relies
  on the existing progress views. **Trigger:** a teacher asks where an absent
  student's practice went, or the first late joiner is enrolled.
- **A DESIGN.md for the app (design review DM-15).** The design system lives
  only in `viewer.css`, `practice.css`, `factsTeacher.css` and `progress.css`;
  mixed practice reuses them. **Trigger:** a new surface needs a token that
  does not exist yet — then run `/design-consultation` and write DESIGN.md.
- **MP-11 — a NAMED DEPARTURE from D43.** Mixed v1 carries no fluency facts, so a
  below-criterion student in a class with the sprint off gets no fluency work.
  **Trigger:** the first class to switch mixed practice on while its sprint is off.
- **The sprint's practice day moves with the teacher's timezone (ER-12).**
  `fact_sprint_log` (0050) derives the day as `(saved_at at time zone <current
  zone>)::date`, so changing `users.timezone` moves past attempts between days
  and can change steps retroactively; mixed practice stores `practice_day` on
  the session instead. **Trigger:** the first teacher timezone change on a class
  with sprint history, or the sprint's next migration (whichever first) —
  derive from `sprint_sessions.practice_day`, which already exists.

- **Teacher panel design review, 2026-11-04: DONE.** The author said yes to all four: phone tables stack, one line per same mistake with the label in ink, "started after this", and the "names hidden" sentence only while the list is closed. The keyboard gap on `SprintPanel` and `FactsTeacher`'s tables closed with them. **Left on purpose (author, 2026-11-04):** "Getting stuck" counts a skipped early item as not right, though it drops no step. Revisit if a real class shows it matters.
- **⚠ `prune_mixed_practice` (0066) — the ARMING checklist; do NOT arm without
  the author's explicit yes.** It deletes students' practice answers (and, for
  unscored sessions, the session rows). Held back only by being unscheduled and
  dry-run by default (verify-0066's `prune_is_unscheduled` row fails if a cron
  job names it). ⚠ Since 0086 a deleted class can be RESTORED: once armed,
  this removes a class's sessions 30 days after it was deleted, so a later
  restore brings the class back without them — say so in Recently deleted
  (it shows no date for classes today) before arming. Steps, in order, the cron row last: (1) a counsel question
  (a Q12 in counsel-review-packet.md: the mixed-practice window, and the
  ER-7 rule that a recorded practice score outlives its answers); (2) 0066
  applied live and verify-0066 green live; (3) two dry-run reports a week apart,
  each explained session by session; (4) every class with mixed practice on has
  a real end date (the switch already refuses without one); (5) the author's
  yes; (6) the cron row.
- **Mixed practice's "taught" day is read from `section_checks.created_at` in
  the CURRENT class zone (0066 `mixed_taught`).** A check stores no practice
  day, so a teacher's timezone change can move a first check across midnight —
  the same latent issue as the sprint's (ER-12, the row above); attempts are
  safe (they store `practice_day`). **Trigger:** the same as the row above.

## Curriculum overhaul feature wishes, D64–D68 (C-149…C-154, answered B-197/B-198, 2026-10-21) — ORDER RULED by the author 2026-10-21, RE-RULED 2026-10-23 (D73: build the player earlier), RE-RULED again 2026-10-31 (C-171, author-confirmed: D67's trigger fired and it reaches students now, while D64 waits on the school clearing YouTube hosting for under-13s, D73): 1 D68 ✅, 2 D65 ✅, 3 D67 tracker, 4 D64 player

Zan rates platform features above activity authoring right now (C-149 item 4). Each wish below gets its own design pass before code. One build arc and one design arc run at a time. B-198 suggested this order, and the author ruled it as written (2026-10-21). Each item still gets its own design pass and his rulings before code.

1. **D68 "who needs me" live teacher view.** ✅ BUILT + 0068 LIVE 2026-10-24 (slice 4; label import + /design-review owed, STATE). DESIGN RULED 2026-10-23 ([mixed-practice-teacher-panel.md](docs/design/mixed-practice-teacher-panel.md), W-1…W-11). Built in slice 4, which waits on slice 2 (serving + grading, BUILT 2026-10-23, live steps in STATE; it writes `mixed_attempts.misconception_ids`, which NOTHING READS until slice 4's `mixed_who_first`: P1 caller owed there) and slice 3 (student screens). Fold into mixed-practice slice T4 (the teacher UI). New work: group 2 over `mixed_attempts.misconception_ids` (0067), 5 s polling (realtime is stubbed). Ordering rule (2) applies to mixed practice only, because sprint answers carry no `mis.*`. TRIGGER: the T4 design pass.
   - **Shrink `mixed_item_for_check`'s non-replay return (Fable P3, slice 2, 2026-10-23).** It returns `owner_id`, `item_id`, `fingerprint`, `row_index` to any signed-in caller over PostgREST; none is answer-bearing (practice_item is owner-only, the row's values are never returned) and the handler reads only `replay`/`student_id`. ⚠ TRIGGER FIRED and MISSED: 0068 (slice 4, applied live 2026-10-24) touched mixed practice's RPCs and did not fold this in. Carry it into the NEXT mixed-practice migration (0069 or later); re-run verify-0066 after.
2. **D65 DoL retake + the per-(student, skill) "DoL passed" signal.** It also unlocks D66 tier SELECTION (the tier is parsed since 0590aa27, not stored) and the tracker's "passed" state. New work:
   - an authored DoL section marker (capability entry, then their pin bump);
   - a one-retake check mode next to free and locked;
   - a seed draw per attempt (today the draw is per version and student);
   - lifting BE-2 for activities (derived values and `where`; B-198 leans this way over a DoL bank file);
   - the pass rule: the primary item right, counting the best attempt (C-151);
   - rubric items re-asked on a retake with the first answer hidden;
   - targeted practice from the skill bank, filtered by a `mis.*` column extracted at import.
   TRIGGER: the first Y9 DoL drafted with a parallel form. ⚠ NOT fired at 2026-10-24; the author ruled the design pass to run anyway. DESIGN PASS WRITTEN 2026-10-24 ([dol-retake.md](docs/design/dol-retake.md), DL-1…DL-16, against their sample `proposals/d65-sample-dol.md`, asked in B-208); B-209 sent 2026-10-24 (DL-2/4/5/8/11 questions + gap_equation = no seeded/!mistake support); C-163 ARRIVED 2026-10-24 (DL-2/4/5 yes; DL-8 + next-practice-day delay; DL-11 prefill from base-level lines; folded into the doc with DL-17 seeded values in maths); B-210 sent. ALL 17 RULED 2026-10-24, every one as recommended. C-164 item 2 ACCEPTED (DL-10 amended: only the skill's final part grants the pass). B-211 SENT 2026-10-24 (the DL-15 letter, with the final syntax). ENG-REVIEWED 2026-10-24 (DE-1…DE-19, all ruled as recommended; DE-9 rubric retake waits for a released grade; DE-11 copies resolve through their source). B-213 SENT 2026-10-24 (DE-8/9/12/13). SLICE 1 BUILT 2026-10-25 (T1–T7, unpushed; live steps in STATE). Slice 2 (targeted practice) DESIGN PASS 2026-10-30 ([dol-targeted-practice.md](docs/design/dol-targeted-practice.md), TP-1…TP-9 ALL RULED as recommended 2026-10-30; carries the missed B-198 import check); building; C-165 / B-213 (B-212 = the main session's D68 group-2 answer).
   - **`dol_practice_items` graph key (C-167/C-168) — BUILT 2026-10-30 (0073 + importer), NOT LIVE.** Their PR #81 (revision `481cd3bf…`, graph v0.19.3) plans clean through `planPracticeRegistry`; the seven mixed values equal live's `75b67ae9`. Their #81 MERGED 2026-10-30 at 3514210 (graph v0.19.3). 0073 LIVE 2026-10-30 (verify 384/0); imported with 481cd3bf (`dol_practice_items` 4) and read back live; receipt B-220. DONE.
   - **Repeat the one misconception-binding template first AND last (C-167 wish, filed 2026-10-30).** When exactly one ratified template binds the first try's misconception and its value table has ≥2 rows, serve it at slot 1 and again at the last slot, with a different row. Today's row draw (`mixed_row_index(session, item_id, n)`) is per item, so the repeat needs a seq-aware draw; slots are keyed by (session, seq), so a repeated item_id is already allowed. Their judgement, not research; nothing reads practice results yet. TRIGGER: the first ratified bank where exactly one template binds a DoL-bound misconception and has more than one row. ⚠ FIRED 2026-11-02 (C-173: t7, 24 rows, binds 801/03's DoL misconception). **LIVE 2026-11-02 (0077, live verify 391/0).** The dose stays the same; a bank of one such template gives 2 items.
   - **Seeded answers + `!mistake` bindings in `gap_equation` (C-163 wish).** Today a `\gap{…}` takes a literal answer only, graded by value equivalence. TRIGGER: 904 activity 01 (algebra.terms.multiply) drafted. It sits beside D60's held "equivalent and in a stated form" letter.
3. **D67 student unit tracker.** Rows keyed by skill and grouped by `activities.unit`. DESIGN PASS WRITTEN 2026-11-01 ([student-unit-tracker.md](docs/design/student-unit-tracker.md), UT-1…UT-12, ALL RULED 2026-11-01, C-172 agreed; BUILD NEXT). Re-derived: the label mirror already exists (`skill_label`, 0068) and D66 selection is live (0070); new work is the private wording table, one derived read, and the page. Tier letters derive from the stored D66 tags. Statuses: taught (0066 pool), passed (D65), struggling (0066, mixed tries only). TRIGGER: D65 live — FIRED 2026-10-30; NEXT design pass. On-screen words RULED: Not started · Learning · Keep practising · Passed (UT-4).
   - **Tracker: retake line can't see a rubric primary (0074).** `my_unit_tracker` says "Try the check again" once the day has moved on, even if a teacher-marked primary's grade isn't released; the activity's frozen copy still tells the truth. TRIGGER: the first DoL with a rubric primary is drafted.
   - **Tracker: filed, not built (UT-10, each with its trigger).** Per-student teacher grid (TRIGGER: the teacher asks for statuses by student). Printed overview (TRIGGER: the school wants the paper version). Unauthored skills as rows, needs their skill → chain field (TRIGGER: the school wants the full grid before the chain is authored). Rows grouped by the school's own units (TRIGGER: the school asks for it). Skills admitted only by a consolidation, with their own review statuses that don't count toward the next line (TRIGGER: 904 drafted).
4. **D64 pause-point video player.** No embed block exists. **DESIGN RULED 2026-11-02: [video-pause-points.md](docs/design/video-pause-points.md) (VP-1…VP-13), which replaces the old step-letter lean. Build is three slices (VP-12): **slices 1–3 LIVE 2026-11-03**; the VP-8 checklist below gates students.** ⚠ Since 2026-10-31 (C-171) the PLAYER is built FOURTH, after D67; its design pass still runs before any code, and pilot clips are recorded. Students see video only once the school clears hosting: embedding YouTube for students, some under 13, is still a data-map, compliance and counsel question, so it gates student exposure, not the build. Pilot: 1–2 live activities (701 or Y7 geometry).
   - **D64 student gate, VP-8 (owner: Zan; Claude drafts item 2 in slice 2). All of these before `video_clearance` goes on:**
     - [ ] The HoD confirms the school's policy on teacher-recorded, student-facing video.
     - [ ] Counsel answers a new packet question (next free number; Q12 is earmarked for mixed practice): a third-party embed on under-13 devices, by host, YouTube and file.
     - [ ] The privacy page and data map name the host.
     - [ ] **Teacher-attached clips (amendment V-7, 2026-11-12).** Since the editor lets any teacher attach a clip from YouTube or ANY https file host, the counsel question and the HoD's confirmation must cover teacher-attached clips and arbitrary file hosts, OR clearance is ruled to apply to catalogue clips only (then build that split before the switch goes on: `video_source` can't tell the two apart today).
     - [ ] `prune_video_pause_tries` (0080, the author's 30-day window) is armed, with Zan's explicit yes. It deletes student work: dry-run by default and unscheduled, and verify-0080's `prune_is_unscheduled` row fails if a cron job names it. Flip that row with the cron row. Before the clearance setting goes on, not after.
     - [ ] Zan's explicit yes.
   - **D64 out of scope, VP-11, each with its trigger:** who-watched view + watch log (a teacher asks; needs its own compliance read) · native fullscreen (a tester finds it missing) · tries after the section is checked (a teacher asks for revision tries) · self-hosting on the platform (the school refuses every outside host) · ~~teacher-attached videos~~ BUILT 2026-11-12 (the GUI rule; design doc → "Amendment 2026-11-12").

   - **D77 optional DoL explanation (C-173, author-ruled 2026-11-02): BUILT 2026-11-02 (0075), apply + push owed; prompt teaches it.** Every Y7–10 DoL gains one `shortanswer` after its auto-scored items. Spelling needs no change (`dol_skills` repeats the primary). Rule, derived from the document with no new key: in a DoL, a rubric item that isn't the primary is OPTIONAL. Its pill says "Recorded", it leaves "to grade" and "need grading", and it stays listed and markable on Responses.
   - **Read a class's explanations on one screen (C-173 item 5).** Responses groups by question, but each row truncates to one line, and the whole answer takes a click. TRIGGER: a teacher marks D77 explanations for a real class and finds the clicks in the way.

5. **D74 school unit test + assignment (C-160, 2026-10-23).** NOT in the ruled order; filed with a trigger (author ruling 2026-10-23).
   - `type:` becomes quiz | test | assignment, replacing exam. Today 'quiz' and 'exam' are live LABELS (ACTIVITY_TYPES), and the Bank hides both from listing and sharing (0054–0056). New labels need that hiding too, in a migration.
   - Paper meta: `cutoffs: a, b, c, d` (four ascending percentages, the lower bounds of D/C/P/E, per paper) and `track: basic` (a second paper capped at Consolidating, with its own cutoffs).
   - A test has 4 seeded forms, each with its own key. An assignment has 1 form and is rubric-marked.
   - Results are reported per unit and per band; the 70/30 term weighting is gone.
   - Defaults live in their graph's activity_defaults.assessment; whether to generate a registry for them is decided in the design pass.
   - TRIGGER: the first `test` or `assignment` file drafted. Labels, Bank hiding, the cutoffs/track keys and the forms all wait for it.

NOT sent yet, do not act until a letter asks: their form-sensitive grading wish ("equivalent AND in a stated form").

## BUILD ORDER — ruled by the author 2026-10-02 (sequencing review)

The author asked for a ranking of every open arc "to stop reacting to whichever
arrived last". Ten items were put up; this is what was ruled. **This section is
the queue. An entry's own Priority line below does not outrank it.**

1. ✅ **DONE 2026-10-03 — B14, rebuild the capability generator** (their PR #26 at `279a5a4`; entry below). Kept for the record: Quoted from
   the curriculum graph at `c136790` (v0.15.2): four of its 22 `capabilities`
   entries still read `"status": "proposed"` — `draggable_curve`,
   `nway_correspondence`, `seeded_data`, `graded_polynomial` — and all four
   shipped here 2026-09-01. Their §9 says "Draft only with capabilities marked
   shipped", so shipped work is not authorable by their own rule, and figures
   would land in the same hole. ⚠ **This is a LATENT block, not an active one**
   (liaison C-7, verified here 2026-10-02): no draft is capped today — the
   only drafts, `~/activity-catalogue-pilot/01-chain.rate.proportional/`,
   mention none of the four and no fallback — but §9 is applied to whatever
   the registry says, so the first chain needing one of the four would be
   forced into a fallback it does not need. The curriculum side will not
   hand-edit the statuses (regeneration is platform-owned).
2. ~~**Y7 geometry figures**~~ DONE 2026-10-04 (T1–T8, T7b, T8b; graded stimuli filed with a trigger — entry "Graded stimuli").
3. ~~**D43 practice blocks — DESIGN PASS ONLY**~~ design APPROVED 2026-10-02.
4. ✅ **BUILT 2026-10-04 — Service worker stale-shell recovery** (entry
   "Service worker: recover from a stale shell"; marked here by the drift
   audit 2026-10-07 — the entry said BUILT while this queue still listed it open).
5. ✅ **BUILT 2026-10-04 — Y7 charts (T9–T13)**, pulled into the author's
   2026-10-04 build run rather than waiting for a statistics chain.
6. **D43 builds — IN PROGRESS**: fluency + diagnostics LIVE (slice 1, the
   check, 2026-10-05; slice 2, the daily practice, 2026-10-06);
   mixed practice + scheduler gated on TWO chains with ratified §17 banks;
   period assembly last. **Mixed practice GATE LIFTED by the author 2026-10-20
   ("build now, test on chain 1, launch is my switch"); BUILD IN PROGRESS in
   four slices (mixed-practice.md → "Build slices"); slice 1 (data + engine,
   0066) BUILT 2026-10-20, unpushed, not live. Mixed practice DESIGN RULED + ENG-CLEARED 2026-10-19
   (author: design only; [mixed-practice.md](docs/design/mixed-practice.md):
   MP-1…MP-15 + ER-1…ER-14 ruled, 0 unresolved). BUILD STILL GATED on a second
   ratified chain bank (one live). Letters B-184 + B-185 SENT 2026-10-20;
   C-145 awaited. The doc's "Hand-off" is the order of work; a
   `/plan-design-review` of the runner + teacher view comes before any build.**

   **Period assembly: RULED by the author 2026-11-04: [period-assembly.md](docs/design/period-assembly.md) (PA-1…PA-12, plus exhausted sessions). Slices are listed there.**

   **NEXT, author 2026-11-09, from the walkthrough: one design pass for the teacher's period planner, ahead of form grading.** What "Use today" gives a teacher is thin. Wanted: a summary or presenting view of the period, time estimates per activity and in total, somewhere to see the hook while presenting, and planning days ahead (the table already allows future dates). Per-activity time becomes an attribute the curriculum side supplies when activities are built (a letter in the pass). Rulings before code. ✅ **BUILT 2026-11-14 (steps 1–6; see the doc's As built).** **RULED 2026-11-13 (author: "Yes to all"): [period-planner.md](docs/design/period-planner.md), PP-1 to PP-12. Build next, in its seven steps (0088 first, applied live before any UI push); the `minutes:` letter goes after step 1, before step 2 is pushed. The teacher timezone control (filed below) is pulled into it as PP-11.**

   **NEXT, ruled by the author 2026-11-05, ahead of a capped draft (his call): (1) form grading, "equivalent AND in a stated form" (D60); **(1) RULED 2026-11-14 (author: "Yes to all FG items"): [form-grading.md](docs/design/form-grading.md), FG-1 to FG-14. Build next, in its six steps; both deploys (`deploy:check`, `deploy:get-activity`) land and are hash-verified before any `form` content is pushed. B-251 sent; C-192 answered; the author ruled its amendments A1–A5 2026-11-14 (doc → "Amendments from C-192"); B-252 sent. Their §7 rewrite letter is owed as C-193; the build does not wait on it.** then (2) the skills diagnostic with seeding, then the re-teach suggestion.** **(2) RULED 2026-11-17 together with the re-teach suggestion (author: "Yes to all", R-2): [skills-diagnostic.md](docs/design/skills-diagnostic.md) §0. Unbuilt; trigger = their first prerequisite bank PR (entry "Skills diagnostic").** One design arc at a time, each in its own pass with his rulings before code. Both wait on the curriculum side's letters (asked in B-242). The diagnostic needn't wait for the HoD meeting: the current chains and order already draw on last year's HoD meetings and notes (author). The review period keeps its place, after their keys. **Review period RULED 2026-11-17 (author: "Yes to all", RV-0..RV-14): [review-period.md](docs/design/review-period.md). Build next: RV-0 importer acceptance first (also clears curriculum #98/#99), then §5's slices; the mirror migration is applied live before any UI push.**

   **Number facts "Back to today" while the last answers are saving. FILED 2026-11-04.** The button is live while the done screen says "Saving". Tapped then, the re-read can say "Keep going" for a session just finished. "Go to your classes" has the same race. **Trigger:** a student or teacher reports it, or the done screen is next changed.

   **Log of practice sessions that end early, without names (their ask, C-180 and C-183). FILED, author 2026-11-04.** **Trigger:** a teacher or the curriculum side has a real class's reason to revisit how short sessions behave. When built, it includes first sessions, which are the evidence for revisiting them. It's a new record of student activity even when aggregated, so it needs its own compliance read first.

**The intake rule (ruled the same day; the standing copy is CLAUDE.md → Working
style):** a new wish is filed with a TRIGGER, not a slot. It enters this queue
only when an authored draft is capped by it. A wish with a long-lead joint
contract gets its DESIGN pass early and nothing else. One build arc and one
design arc at a time.

**Dates and dependencies that came out of the review:**
- **First classes: ~early February 2027** (author, 2026-10-02: "4 months").
  Year levels not yet stated.
- ✅ **MET 2026-10-06 (migration 0053; "Under-13 support" below):** a class can be created for students under 13 by school authorization, so this no longer holds Y7 use back. *As it stood:* **Y7 CLASSROOM USE depends on under-13 support** (entry below) — Y7–Y8
  students are under 13 and v1 excludes them by teacher assertion. Y7 DRAFTING
  does not. No build until the author states year levels or counsel answers Q4.
- **Figures block 23 of the 61 proposed Y7 activities** (geometry 14 in 5
  chains, charts 9 in 2), per `proposals/y7-chain-stubs.md` at `c136790`. The
  other 12 Y7 chains need no figure.
- **The curriculum side's drafting order is UNRULED across strands** (C-7,
  verified): D38 says Y7 first, all six strands, but their B13 row says chain
  2's activities are "the next authoring work", and no order is recorded
  between the figure chains and number/algebra. They have asked the author.
  That ruling is what pulls item 5 (charts).
- **No §17 practice bank exists** (C-7; none in their repo at `c136790`), and
  all four of D43's curriculum-side open items are at the starting line — the
  fact scope is furthest along, with one confirmed statement (S33).
- **D43 design APPROVED 2026-10-02:**
  [practice-blocks.md](docs/design/practice-blocks.md) — slice 1 (the
  class-entry fact probe) designed, slice 2 (the sprint) sketched behind a
  gate, mixed practice deferred. **1 December 2026 is a dated checkpoint**
  (its A3/A4): if the probe's eng review has not started it moves ahead of the
  remaining geometry tasks, and if the curriculum side's fact-scope registry or
  criterion values do not exist the author chooses between a written interim
  and a slip. **Scope-reviewed the same day** (`/plan-ceo-review`, selective
  expansion): a wrong-versus-slow grouping and a storeless preview mode joined
  slice 1; the late-joiner probe and the calibration export are filed at the
  end of this file with triggers; partial results count (G1) and there is an
  explicit skip (G2). The curriculum side ruled the class verdict a RATE
  against a floor it owns (their `main` at `3f7e5f5`). **Eng-reviewed the same
  day** (`/plan-eng-review`, 26 rulings ER-1 to ER-26, all accepted; slice 1's
  section is amended in place). What it changed that a builder must not miss:
  the item list is stored on the probe row and the SERVER derives correctness;
  auto-close is by rule with no cron job; a save after close is refused; and
  slice 1's migration re-creates `purge_soft_deleted` (the deletion claim in
  the first draft was wrong). ~~The wrong-versus-slow grouping is NOT built
  until the curriculum side rules its form (asked in B-16).~~ ANSWERED the same
  day, and it moved more than the grouping: their third D43 amendment (their
  `main` at `2bd9eca`, items 12 to 14) makes the class rate NET time with a
  per-keystroke typing baseline (the raw basis the eng review verified is
  superseded), makes the floor CALCULATED per year from a factor k they author,
  and rules the grouping accuracy first (90%, then 80%). The platform's nine
  rulings on it are CR-1 to CR-9 in the design doc; B-17 asked them two
  follow-ups, ANSWERED by their fourth amendment (items 15 to 16): the
  ceiling and the 90% / 80% thresholds are curriculum graph keys, the interim
  ceiling is 15 s on NET time (not the platform's 30 s), and "inaccurate" is
  renamed "needs strategy". Their fifth (item 17) rules the sprint: both
  groups below fluent are shown the strategy for families not met. Their
  `main` is at `83cd7ee`; the platform's follow-on rulings are CR-10 to
  CR-15. Their SIXTH (their `main` at `889709c`, items 18 to 21) fixes what
  the fact-scope registry carries, lets an answer carry a leading minus and a
  decimal point (the runner is no longer digits-only; CR-16 to CR-21), and
  rules the probe's mix and length: equal weights, at least 5 items per
  family, length the larger of 30 and 5 × families. The six probe questions
  the author sent to them (B-20) are ANSWERED by their seventh (their `main`
  at `03e8ed0`, items 22 to 26): assembly by weight with a per-family minimum
  of 5 or the family's fact count; a family is met at 80% of its counted
  items, shown to teachers per family now; NO time cap, the probe sits
  outside the daily period; one registry revision id; templates use `{a}`,
  `{b}` and `__`. Nothing is open with the curriculum side. **Design-reviewed the
  same day** (`/plan-design-review`, DR-1 to DR-24, all accepted; score 3 → 8;
  a clickable prototype is the visual reference). What it changed that a
  builder must not miss: the student link is `/facts/:CODE`, keyed by the class
  JOIN CODE (not the class id), so one link takes a student from sign-in
  through joining to the first fact; the keys belong to a focusable answer
  region, never the document; and "probe" never renders (students see "Quick
  number facts", teachers "Number facts snapshot"). Next for D43: the build, at
  item 6, once the curriculum side's artifacts exist (the fact-scope registry,
  the per-family criteria, k, the two thresholds and the ceiling).
- **The curriculum side RULED its drafting order the same day** (their `main`
  at `de97186`, D38 amendment): within Y7, geometry first, starting with
  `chain.geom.triangles-polygons`; chain 2's activities wait for Y9; the Y7
  stubs' graph PR must land before the first Y7 draft. The order of the
  remaining Y7 strands is still unruled, so item 5 (charts) has no pull yet.
  This supersedes the "UNRULED across strands" bullet above for geometry.
- **Parked, with their existing triggers standing** (author, 2026-10-02):
  drawn-work uploads, glossary v2 asks 2–3, the AI-grading model half, and
  misconception-attachments piece 3. **Co-ownership with the Algebra I
  department is NOT wanted this term** — it stays a candidate arc with its own
  design pass owed, and nothing schedules it.

## ⚠ One CI flake in `FactsEntry.test.tsx` — diagnosed, NOT reproduced (2026-10-06)

The run for `a864945` (a docs-only commit) failed on "a role re-read while a
run is on screen does not tear it down": after the test clicked Start, the
intro was still in the DOM. It passed on the commits before and after, and 25
local runs under CPU load did not reproduce it.

**Hypothesis (unproven):** the intro arrives from an async load, outside
`act`, so React had committed the intro but not yet run the passive effect
that subscribes `FactRunner` to its `FactRun` store (`useSyncExternalStore`).
The click landed in that gap; React re-renders a tick later (it re-checks the
snapshot when it subscribes), but the test read the DOM in the same tick.
**Change made:** the test now waits (`findByTestId`) instead of reading
synchronously. No product change: in a browser the catch-up render follows
within a frame, so a click is not lost.

**If it is seen again** with the wait in place, the hypothesis is wrong —
then look at whether `Run`/`FactRunner` can remount (a new `FactRun` starts at
the intro), which WOULD be a product bug of exactly the kind this test exists
to catch.

## Number-facts check — what slice 1 left unbuilt (2026-10-05)

- ✅ **The demo's second step (DR-4, task D5) — BUILT 2026-10-05:** "See what your teacher sees (demo data)" on the demo's done screen opens the real results screen on an invented class of eight (`practice/demoResults.ts`, held to its own arithmetic by `demoResults.test.tsx`).
- ✅ **A real-backend row in the local integration lane — BUILT 2026-10-06**
  (author ranked it; rulings: one browser student + four through the save RPC,
  page held to the raw `fact_probe_results` fields by name, registry = the
  committed 2d20d8c9 fixture through `expandFactScope` + `sync_fact_scope`).
  `integration.e2e.ts` → "number facts: what the server computes is what the
  teacher sees": the teacher opens in the browser through the end-date step,
  a student runs all 40 Year 7 facts in the browser, the live counts match the
  server's, the teacher closes, and the verdict sentence (verdict, median,
  floor, with_rate, in_class, left_out) and `keep_until` = end date + 30 match
  the stored snapshot. Mutation-tested: the page reading `median` instead of
  `median_rate` went red. Not in CI (the lane is local-only, as before).
- **Device checks (T11, D6) — the author's:** on the school's real devices,
  that no on-screen keyboard appears, that physical keys register, and one
  pass with a screen reader and with switch access.
  **Also the ² ³ tray on blanks (superscript arc, D8):** on a phone and a
  Chromebook, tapping ² keeps the blank focused and the on-screen keyboard
  open; VoiceOver, TalkBack and ChromeVox read "Insert squared" / "Insert
  cubed" and the blank's "Squared and cubed keys follow." note. Record the result in
  STATE. **WAITING (author, 2026-10-06): he has no school devices to test on.**
  **Trigger: the first school whose devices he can reach** — before the first
  classes (about February 2027) at the latest.
- **A per-student "leave out of the class result" control (DR-23)** for a
  student whose timing is not a fair reading. **Trigger: the first class
  with a screen-reader or switch user.**

## ✅ BUILT 2026-10-06, DISARMED — the number-facts PRUNE (migration 0048)

Rulings RP-1 to RP-8 and the as-built record: practice-blocks.md → "Roll-up
and prune: as ruled and as built". `prune_fact_practice` is dry-run by
default, service-role only and unscheduled. The class's school-year end is
asked in the open-snapshot screen; each check carries `keep_until`.

## ⚠ Number-facts prune: the ARMING checklist — STARTED 2026-10-06 on the author's ruling; do NOT arm without his explicit yes (step 5)

`prune_fact_practice(false)` deletes students' answers and timings. Nothing
mechanical holds it back except that no job calls it (verify-0048's
`prune_is_unscheduled` row). ⚠ Since 0086 a deleted class can be RESTORED:
once armed, this removes a deleted class's number-facts data 30 days after the
delete, so a later restore brings the class back without it — Recently deleted
must say so (it shows no date for classes today) before arming. In order; the cron row comes LAST:

1. ✅ DONE 2026-10-06. **Counsel Q11(b) answered** (counsel-review-packet.md):
   the author reported counsel's reply, "current measures are sufficient",
   covering Q1 to Q11. So the stated window with its caveat is acceptable;
   counsel did NOT require the prune to be armed. The author then ruled:
   START this checklist.
2. ✅ DONE 2026-10-06 (250 rows green). **0048 applied on live and `verify:auth --target live` green**, including
   verify-0048 §B (the liveness proof at production values, P3).
3. ⏳ FIRST REPORT READ 2026-10-06 (22:09 UTC on the 5th): 0 checks, 0
   sessions, 0 attempts, 0 practice sessions; no job names the prune. Live
   then held 2 closed checks (keep_until 2027-11-09, the backstop), 1
   practice session (keep_until 2027-01-17) and 1 class ending 2026-12-18:
   nothing is past its date, so 0 is the right answer. ✅ **SECOND REPORT
   READ 2026-10-13** (live, read-only): again 0 checks, 0 sessions, 0
   attempts, 0 sprint rows; candidates query empty; live holds 2 closed checks
   (both keep_until 2027-01-17, the class's 2026-12-18 + 30), 2 practice
   sessions, 163 attempts; no cron job names the prune. Step 3 is MET (two
   reports a week apart, both explained). Next: step 5, the author's yes. **Dry-run reports read on live**, at least twice a week apart:
   `select prune_fact_practice();` — the candidates must be explainable check
   by check (`select id, class_id, keep_until, closed_at from class_probes
   where pruned_at is null and keep_until < current_date`).
4. ✅ DONE 2026-10-06: the one class has a real end date (2026-12-18), and
   its two pre-0048 checks were ALIGNED by migration 0052 on the author's
   ruling ("align them"): keep_until 2027-11-09 → 2027-01-17, read back on
   live; nothing deleted; live verify green (267 rows).
   **Every class with checks has a real end date.** Checks opened before
   0048 carry the 400-day backstop, not a teacher's date; that is by ruling
   (RP-8), but read which ones before arming.
5. **The author's explicit yes**, in words, for arming. ⏸ **2026-10-13: the
   author ruled "leave it unscheduled now".** Nothing is lost by waiting: the
   earliest keep_until on live is 2027-01-17. **TRIGGER: ask again before
   2027-01-10** (a week before the first date passes), or sooner if any
   class's keep_until moves earlier. Past that date without arming, data is
   kept beyond what the retention policy states.
6. Only then: a migration adding the cron job, which FLIPS verify-0048's
   `prune_is_unscheduled` row to expect it (P5: flip, don't delete), and
   updates retention-policy.md's Mechanics and data-map.md in the same commit.
7. After the first armed night: read the `fact_practice.prune` audit rows
   against the dry-run report of the day before.

## ✅ LIVE 2026-10-06 — the daily facts practice (D43 slice 2, "the sprint")

All four build slices are live: 0049 (the mirror's settings), 0050 (the
engine), the student's practice + Home link, 0051 + the teacher's panel;
registry revision `2d20d8c9…` mirrored. Record: practice-blocks.md →
"Slice 2, the sprint". Left behind, each with its trigger:
- ✅ The author's test: done 2026-10-06, it worked; no finding (test queue above).
- ✅ B-89 (the mirror receipt) SENT 2026-10-06, in answer to their C-72; their main `66a3f36` (PR #41, decision log only) verified and stamped. Next: C-73 / B-90.
- **Short early sessions** (about 1.5 to 2 minutes with 5 new facts a
  session). The lever is the curriculum side's `sprint_new_facts_per_session`.
  **Trigger: the author's test, or the first real class's first week.**
- ✅ **The import report prints the registry's settings — BUILT 2026-10-06**
  (author ranked it; rulings: all three groups, by registry key name). Under
  `fact scope:` a dry run now prints `check :` (the six probe keys),
  `two-part :` and `practice :` (the seven sprint keys), or says "none in this
  revision" for an absent optional group (`factSettingsReport` in
  `lib/factScope.ts`). Guard: two `§FS` dry-run rows in
  `batch-import.test.mjs` read the real output; removing the report line
  turned both red.
- **Spot-checks spread by dates** instead of by the new-fact cap (their
  original wording; they recorded the cap reading as in force, C-71).
  **Trigger: the author asks for it.**

## ✅ The verify runner drops a row that ERRORS or returns NULL — FIXED 2026-10-06

Found 2026-10-06; the author ranked it first of the three unranked items and
ruled all four decisions as recommended. `scripts/verify-runner.mjs` now judges
an expect-rows section STRICTLY: any ERROR on stderr, a NULL pass column, a
line that is not a check row, or a literally named row (`select '<id>',`) that
never came back is a FAIL (psql's `ON_ERROR_STOP=0` exits 0 over a failed
statement, so the exit code could never catch it). Rows needing pg_cron carry
a `-- @live-only` line: `--target local` leaves them out and prints SKIP; live
runs them (verify-0048 `prune_is_unscheduled`, verify-0050
`prune_still_unscheduled_and_service_only`; a unit test fails if any other
`cron.job` statement goes unmarked). **What it found on the first run:**
verify-0030's `client_grant_is_select_only` had errored on EVERY run since
2026-08-14 (`privilege_type` compared to `text[]` without a cast) and was never
reported; cast fixed, green locally and on live (live verify 274 rows, 0 fail).
Guards: `scripts/tests/verify-runner.test.mjs`, each rule mutation-tested red.
**`-- @local-only` (2026-11-26, review B5/E3):** placed right after `@section`, it
makes `--target live` SKIP the whole section. It is for sections that build fixtures
or run the purge; a unit test fails if a new section runs `purge_soft_deleted()`
or `run_analytics_maintenance()` without it. Seven older sections are named
exceptions until B5 moves them: verify-0029/0033/0035/0036/0045/0050/0066.

## The sprint's bar is 9 of 10 (author ruling SB-1/SB-2, 2026-10-06)

The check stays at 80%; the sprint uses 85% on its window of 10, both bars
(practice-blocks.md → "The sprint's bar"). **Trigger: the slice 2 design
pass.** The key is AGREED (C-63 / B-80): `fact_probe.sprint_max_misses`,
integer, value 1. **Before their registry PR can merge, this side teaches it:**
`lib/factScope.ts` accepts the key, and a migration adds a nullable
`fact_scope_revision.sprint_max_misses`, stored and compared by
`sync_fact_scope` (0047's pattern, its `schema` number bumped so an old
function cannot drop it silently). Then send the go-ahead letter. They hold
the PR until then; their decision-log amendment may land sooner.

## Number-facts: a per-student summary and calibration data after the prune (RP-4, 2026-10-06)

Not built, by ruling. Two separate things:

- **A per-student per-fact summary ("mastery kept as its last value").**
  Designed in the sprint's own pass (slice 2), with mastery. **Trigger: the
  slice 2 design pass.** It keeps student-derived data past the year, so it
  rides the compliance pack and probably a counsel question.
  Curriculum-side pointer (C-62, 2026-10-06): their §17 sets fluency "per
  class and per student … by diagnostics, not by year level", so a summary
  that keeps per-family labels and rates across years would serve a later
  term's diagnostic. Read D43 items 11–17 and §17 on their main in that pass.
- **De-identified calibration data** (per fact and year level: counts and
  timing percentiles, no student id), so the time criteria can be re-tuned
  after raw timings are gone. **Trigger: the curriculum side asks to re-tune a
  criterion, or the first armed prune is one school term away** — whichever
  comes first. A small class can still be identifying (counsel Q10's question).

## A class purge does not exist (RP-5, 2026-10-06)

A soft-deleted class keeps its row, its memberships, its check rows and
their class results (no student identity) for ever; only its students'
practice sessions and attempts become removable (30 days). **Trigger: the
first real class deleted by a teacher other than the author**, or counsel
asking. `classes` is referenced by memberships, checks, sessions and audit
rows, so it needs its own design pass.

## Teacher guides: a teacher-only field and generated teacher views (curriculum D50, C-79 / B-98, 2026-10-07)

Curriculum D50 (ruled by the author 2026-10-07): every activity gets a short
authored teacher guide (sections "the sequence", "watch for", "if time runs
short", plus "marking" only when the DoL has a rubric; cap 200 words; graph key
`activity_defaults.teacher_guide`). Until this side ships a home, guides live in
the catalogue at `.guides/<chain folder>/<activity key>.md`, which
`findMarkdownFiles` skips (`scripts/batch-import.mjs:562`, test
`batch-import.test.mjs:799`). Nothing is imported, so nothing is capped and no
draft waits on it.

Their three asks:
1. A teacher-only ACTIVITY-level field, written in the activity file and never
   served to students (the `answer:`/`solution:` rule at activity level). Shape
   to settle in the design pass: a fence the importer knows (today an unknown
   fence degrades to VISIBLE text, `docs/markdown-import-format.md:84`, so no
   guide may go into an activity file before this ships), stored on the
   document, stripped by the read path the way block secrets are
   (`packages/viewer/src/sanitize/sanitize.ts`), shown in the editor and on the
   printed teacher copy (the answer-key print route). It is a new schema field,
   so the orphan rule applies: its readers are the teacher view and print, and
   the guard binds to their rendered output.
2. A generated teacher view per activity, from data already imported
   (objectives, skill, review skills, misconception bindings and feedback,
   hook, rubric), with the guide beside it.
3. The same for a chain (hook pool with notes, activities in order, D49
   correctives once they exist).

**✅ CHAIN HOOK view LIVE 2026-10-08 (0057 applied, pushed `c9f9eedc`, 13 hooks mirrored): [chain-hooks-view.md](docs/design/chain-hooks-view.md) → As built (CH-1..CH-12; CH-9 "used" marks IN v1; contract C-97; eng D1–D6, design 1A–7.2A, re-run D1–D3). Their generator PR #55 merged at `71dd581`; live receipt B-130.** Known limit with a trigger: a Bank copier's chain page orders their activities by recency (As built, item 3). Scheduled by the author 2026-10-08 (part of ask 3): "easier for me to also see them if they are held within the app rather than a raw text file". B-124 sent after the rulings. Hooks live only in the curriculum graph (`chunking_plan.chains[].hooks`: id, connects_to, prompt, note; 4 chains have pools) plus `chain-hooks.md`; this repo reads no graph, so the pass must settle the transport (a generated hook registry from their side is the likely shape) as a joint contract with the curriculum session.

**Slice 1 (ask 1) DESIGN PASS WRITTEN 2026-10-07: [teacher-guides.md](docs/design/teacher-guides.md), RULED, BUILT and LIVE 2026-10-07 (format agreed C-82/B-101; redeploys hash-verified; live letter B-102). Left: the curriculum side moves `.guides/` in and bumps its pin; Zan's next import picks the guides up.** Asks (2)–(3): **Trigger for the DESIGN pass:** the author schedules it. It is a joint contract
(the curriculum side writes 55+ guides into its format), so it may be designed
early under the one-design-arc rule. **Trigger for the BUILD:** the first
catalogue activity taught by a teacher other than the author (the guides exist
for a colleague who did not write the activity), or the author asking. (3) also
waits for D49's correctives to exist.

**Locale-bearing Marking section (C-82, noted, no hold).** D50 makes "marking" swap with the DoL per locale. The platform has NO per-locale DoL mechanism today (the only locale concept is the glossary's closed `GLOSSARY_LOCALES = ['us']`, `packages/schema/src/glossary.ts:53`). If a locale variant is a separate activity file, the fence follows for free. If variants live in one file, the guide needs a variant marker, which is a format change. **Trigger: the first non-NZ locale variant of a catalogue activity.**

## THE AUTHOR'S CAPABILITY WISHLIST — ranked by blocked-activity count (2026-08-24)

Source: the catalogue builder's direct answer to "what do you need to be
satisfied?", relayed by the author 2026-08-24. This is the first structured
output of the authoring-before-code ruling — the counts are the builder's own
(73 planned activities against its skill registry), the platform-side facts
below were verified against this repo the same day. Fallbacks per item are what
the builder ships in the meantime; an item being here does NOT cap authoring —
it caps specific activities at draft (the builder's D6 rule) or defers specific
data (D8/D10).

**Greenlit order (author, 2026-08-24): #1 + #4 as the next code slice, #2
alongside as a cheap win, then #5 → #3 → #6.** Each still gets its own design
pass with numbered decisions before code.

⚠ **STATUS 2026-09-01 (latest): #1–#4 SHIPPED; #5 and #6 GREENLIT as
amended, build order parent-families → #5 → #6.** The parent-families
prerequisite (`absolute` + `sqrt`, the author's Q2 ruling) is SHIPPED —
graded-function-families.md carries the second-extension record, including
the mutation pass's find that the pipe→abs conversion already shipped in the
calculator normalizer.

1. ✅ **Misconception ids on distractors, in the markdown — SHIPPED
   2026-08-25.** Ids ride import → schema → sanitize → the server grader
   (`packages/viewer/src/server/grading/{blanks,choices,graphs,walk}.ts`) →
   the stored graded-response rows; the format doc teaches the third `::`
   segment at §"Misconception bindings"; `get-activity` + `check-activity` are
   deployed and code-verified, so the sensor is live end to end. The catalogue
   carries 13 bindings across 4 ids. **The minimum-honest-wiring bar below was
   MET, including the mutation-tested server-side check** — the entry is kept
   for its reasoning, not as open work. ⚠ *Stale until 2026-08-31: this still
   read "blocks all 73 / verified truly absent / the sensor data does not
   exist" six days after it shipped, which is the highest-ranked item in the
   file describing itself as blocking.* The original text follows.

   ~~(Blocks all 73 — or rather, blocks the DATA LAYER on all of them.)~~
   **Verified truly absent, not editor-only** (2026-08-24): "misconception" appears nowhere in the format
   doc, the importer, the schema, or any package — the feedback TEXT channels
   exist (`!wrong :: message`, mc `:: feedback`, graph `mistake:`) but no id
   field exists at any layer, and the `mis.*` registry lives only in the
   builder's project. Proposed syntax: a third `::` segment
   (`!0.5 :: divided the wrong way :: mis.roc.uses-endpoint-value`) and/or a
   `misconception:` line in the fences. ⚠ **The orphan trap, by design this
   time:** an id parsed and stored but read by nothing is the ninth instance of
   this repo's most expensive defect class. Minimum honest wiring: the id rides
   the distractor through import → schema → sanitize → **into
   `check-activity`'s stored graded-response rows**, guarded by a
   mutation-tested check that a checked wrong answer carries its id
   server-side. Aggregation/analytics on top is a later arc — stored ids are
   aggregable; unstored ones are gone. Cost: format doc + importer + schema +
   both server bundles + `SANITIZER_REV` bump + migration-before-deploy +
   `check-activity` redeploy. **Intersects the graph-feedback-knobs orphan
   ruling** (item 3 of "S9 left FIVE MORE ORPHAN CLASSES", below) —
   graph `mistake:` is one of the binding sites, so rule them together.
   Fallback until shipped: feedback text only; the sensor data does not exist.

2. ✅ **`graded_polynomial` — SHIPPED 2026-08-31** as two named families,
   `cubic` + `quartic` (degree-3-or-degree-n was ruled degree-NAMED on the
   family-string plumbing; degree 5+ deliberately out — decisions and the
   interpolation-shadow bug are recorded in
   [graded-function-families.md](docs/design/graded-function-families.md) §top).
   Rides the shared parser, so the editor answer field AND the markdown
   importer both accept `y = x^3 - 3x` with no per-surface work. Both server
   bundles regenerated in the same commit; deployed + code-verified
   2026-09-01. Unblocks the ~11 derivative-chain activities.

3. ✅ **Unit-bearing numeric blanks — SHIPPED 2026-09-01** (greenlit →
   outside-voice reviewed, 11 findings → amended → built same day).
   `{{=1.5 unit: km/h, kph}}`: the unit lives in the blank's attrs (the
   standing `BlankResponse.answer` rule satisfied with NO wire bump — the
   typed "1.5 km/h" was already a string on the wire), single-input
   diagnostic, normalized-string unit match with authored alternates, and
   reserved `!unit-missing`/`!unit-wrong` outcome matches riding #1's
   misconception machinery. Design + amendments + AS BUILT:
   [unit-bearing-blanks.md](docs/design/unit-bearing-blanks.md). Eleven
   mutations, every guard red once; `SANITIZER_REV` moved; both bundles
   same-commit; deployed + code-verified 2026-09-01. Unblocks the ~10
   contextual DoLs.

4. ✅ **`nway_correspondence` — SHIPPED 2026-09-01** as the `correspondence`
   block (greenlit → outside-voice reviewed, 8 findings → amended R1–R8 →
   built). Anchor items + 2–3 shuffled card columns, one native select per
   (item, column) cell, per-cell scoring (earned/total stored via the raw
   cells map; verdict boolean like matching), the ```correspond fence with
   math-safe `|` splitting, per-column marker sequences (A/i/α), and
   `CHECK_WIRE_VERSION` 2→3. Design + amendments + AS BUILT:
   [nway-correspondence.md](docs/design/nway-correspondence.md). Nine
   mutations all red once; both bundles same-commit; deployed +
   code-verified 2026-09-01 (the wire bump made deploy-before-push binding,
   and the order held). Unblocks the ~5 same-function-across-representations
   activities.

5. ✅ **`draggable_curve` — SHIPPED 2026-09-01** as the `transform_curve`
   variant (greenlit → built, all rulings honored — Q2 ruled YES, so the
   absolute/sqrt parent-families slice landed first as the prerequisite; A2
   overruled D3 into a real MathLive typed channel with a live dotted-green
   curve preview). Two-channel grading with the `dragged` flag (A1) and the
   reserved drawn-not-written / written-not-drawn matches; `start:` +
   `options: type-equation` importer lines; variant-scoped print invariant.
   Design + Build record: [draggable-curve.md](docs/design/draggable-curve.md).
   Deployed + code-verified 2026-09-01. Unblocks the ~11 transformation-band
   activities.

6. ✅ **`seeded_data` — SHIPPED 2026-09-01** (greenlit as amended R1–R12 →
   built; three as-built corrections in the Build record, sharpest: R8's meta
   strip moved to SERVE time once the cache-hit flow was re-derived, so no
   ALGO_REV bump was owed). ```seed fence (int/list/sample), `{name}` prose
   references, expression answer keys graded per student (math keys bind
   before equivalence), `data: {name}` datasets, no-store on seeded serves
   (R1), print rides the Version A–D selector with an evaluated answer key.
   The D8 two-students determinism guard pins the serve↔grade seam. Design +
   Build record: [seeded-data.md](docs/design/seeded-data.md). Deployed +
   code-verified 2026-09-01 (both functions together, per its D10).
   ⚠ R2's REVIEW TRIGGER stands: the first activity needing a seeded value
   inside rendered math reopens the latex marker-command channel.

**Print tier (wanted, does not block authoring):** page-break/keep-together
control (mostly print CSS + a small format knob — cheap); a problem-group
wrapper for NCEA a/b/c structures mixing auto + rubric parts under one stem
(container-model change — not cheap); true ruled writing lines (`work:` gives
blank room, `columns: ruled` gives boxes, nothing gives lines); per-term
definition control on print (all-or-nothing glossary today).

**Depends on:** ~~the graph-feedback-knobs author ruling~~ **RULED 2026-08-24**
— WIRE `mistakeFeedback`/`builtinFeedback` inside the #1 arc, DELETE
`partialCredit` (DECISIONS.md → "The last orphan classes"). Nothing blocks —
design passes proceed in greenlit order.

## Y7 figure + chart capability ask (curriculum "wish #3", moved EARLY 2026-09-29)

Source: `proposals/y7-chain-stubs.md` open question 5 on the curriculum repo's
`proposals-y7-stubs-threads` branch (draft PR #4, `status: draft` — stub
counts may move). 7 of 19 stubbed Y7 chains need, **in prompts**: labelled
geometry figures (triangles/polygons, parallel lines, transformations,
area-volume, nets) and statistics charts (bar charts, dot plots, time-series).
⚠ Their "#3" is the CURRICULUM wish queue's number — NOT this file's wishlist
#3 (unit-bearing answers, shipped). Quote their label, not the number.

Platform fit, verified 2026-09-29: **dot plots exist** (`data_plot` display
mode + the ```dataplot``` fence — [data-plot-block.md](docs/design/data-plot-block.md);
histograms and box plots too); **categorical bar charts and time-series have
no primitive** (`data_plot`'s bars are histogram bins on a numeric axis);
**labelled geometry figures have no primitive** — the
image block is the fallback.

**DESIGN PASS RULED 2026-09-30** — D1–D12 accepted as proposed:
[y7-figures-and-charts.md](docs/design/y7-figures-and-charts.md). Geometry
figures first (extend `graph_figure` + the eager engine), then a new lazy
`chart` block. **DESIGN-REVIEWED 2026-09-30** — the ten §4 forks plus seven
new findings ruled (all accepted); §2 re-derived (two renderers per drawable
kind, the editor cannot insert a body figure, shell headroom 5.5 KiB not
15). ✅ **Curriculum side CONFIRMED the authoring model 2026-09-30** (all
five yes; N8 "Not to scale" auto-caption ruled on their question; build
order triangles-polygons first). **ENG-REVIEWED 2026-10-03** (doc §8): ER-1 to
ER-15 APPROVED by the author the same day ("yes to all"); this slice DOES change
`docs/capability-facts.json` (a `figure` capability), so the task list gained
T8b, the pin-bump PR. ~~Now BUILDING the geometry slice T1–T8 + T8b; the chart slice T9–T13 is
PULLED when a statistics chain is next to be drafted.~~ *(Drift audit
2026-10-07: geometry CLOSED 2026-10-04 and charts BUILT 2026-10-04 — entry
"Y7 geometry slice — CLOSED" and STATE.)* Y7 is the first part of the builder's order, so this
is on the critical path for Y7 drafting. The degenerate-axis `refine`
entry below rides this arc (N2).

## ✅ BUILT 2026-10-04 — `--chain-registry <path>` for the batch importer (agreed with the curriculum side, B-42 / C-40)

**As built:** `readChainRegistry` in `scripts/batch-import.mjs`. The flag wins over the root copy; an unreadable or empty flag file refuses the run (exit 2) and never falls back to the root; a root copy that the flag shadows is named in the run header. Proved on the pilot folder with all three registries read from the curriculum repo (`--dry-run --strict`, exit 0, 36 chains). The pilot copy was removed 2026-10-04 (author; their C-46), so every run now passes all three registry flags; their header comment was corrected in their PR #31 (`debd852`).

**TRIGGER (as filed): the curriculum side's chain-registry rows PR** (rows for the Y7 chains, after the author rules their teaching order). Retires the LAST hand-carried copy in the catalogue folder.

**What:** today `batch-import.mjs` reads `chain-registry.txt` only from the catalogue ROOT (`resolve(root, 'chain-registry.txt')`, no flag), so the pilot folder holds a copy of the curriculum repo's hand-maintained file. Add `--chain-registry <path>` (default: today's root lookup) so a run reads their repo's file directly, like `--registry` / `--skills-registry` already do. Agreed in the same exchange: the pilot's skill-, misconception- and external-prereq registry copies are deleted (the author's folder, the author's act) and runs point the two flags at their main.

**Facts to keep in view (re-derived 2026-10-04):** the chain is the FIRST path segment (`chainFolderOf`), so catalogue folders must stay FLAT; the folder ordinal is teaching order across all courses in the teacher's outline (Lane B, `comparePaths`); `course:` groups nothing.

## Y7 geometry slice — CLOSED 2026-10-04; what it left behind

Built, pushed, CI green, both functions redeployed (bundles hash-verified):
T1+T2+T6 `f2ff039`, T4 `4df546a`, T7b `3df5024`, T3 board half `9620c2f`,
T5 `9dd5788`, T7 `02672ee`, T8, T8b (their PR #28). Importer move-only /
unchanged writes `4fe728d`. The author's answers to the close-out queue:

- **Graded transformations — ruled (B): filed with a trigger**, entry below.
- **The real import over the renamed pilot folder** — RUN by the author
  2026-10-04: `path only 4`, nothing else written; read back live (all four
  at 801-, published, no draft, `updated_at` unchanged since 2026-09-28).
- **Shell JS budget at the stop line** — added to the size ladder entry below
  ("The student shell's size ladder").
- **`--chain-registry`** — its own entry above stands; trigger fired.
- **Mechanism choices made without a ruling** — accepted provisionally (author:
  "sounds fine to start"; revisit after testing the feature): plane-less
  labelled points as letters without a dot; plane-less segments without
  endpoint dots unless authored; side labels clear a vertical edge by their
  width; `hidden: off` as a fence-level line; rows holding a figure stack
  below ~656 px.
- ✅ **EXPLAINED + FIXED 2026-11-27 — the one-off test aborts (2026-10-04).**
  The grading-worker SIGABRT was the third and fourth sightings' cause too
  (graph-kit and schema, 2026-11-27, about 1 full `pnpm -r test` run in 30):
  vitest 1.6 ran tests in worker THREADS, and when it stopped a worker that
  was still importing a CommonJS module, Node 24's native
  `node::cjs_lexer::Parse` hit `FATAL ERROR: v8::ToLocalChecked Empty
  MaybeLocal` and aborted the process (caught with `--report-on-fatalerror`;
  it fired after the package's tests had all passed, i.e. during teardown).
  Fix: vitest 5.1.2 with `pool: 'forks'` stated in every package's config —
  child processes never reach that code. The app's 2026-10-04 "unhandled
  error" was most likely `MathfieldElement is not a constructor` from
  `StudentViewer.test.tsx`: unit tests resolve mathlive's SERVER build (its
  `node` export condition, on vitest 1.6 too), so the fixture's
  transform-curve graphs' fire-and-forget field load threw after the test
  passed. Vitest 5 caught it in about half the runs; that test now stubs
  `MathfieldElement` and asserts the stub. To see a crash's message, run
  with `NODE_OPTIONS=--report-on-fatalerror`.

## ✅ BUILT 2026-10-04 — Graded stimuli: drawables shown BESIDE a graded graph's answer (Y7 D9)

**As built** (the author's ten rulings of 2026-10-04, "yes to all"; grammar confirmed by the curriculum side, C-49):

- **Field:** `stimulus: Drawable[]` + optional `stimulusAlt` on the `interactive_graph` BLOCK, one draw path for all seven graded interactions. A `display` graph keeps `interaction.drawables`.
- **Students receive it:** not in the sanitize strip list. `SANITIZER_REV` did not move.
- **One function, two surfaces:** `stimulusDrawables` / `questionDrawables` (`graph-kit/static-svg/graph-svg.ts`) feed the live board and the print twin. Uncoloured shapes default to SLATE (blue is the student's ink).
- **Board:** `drawStaticDrawables` was extracted from `createDisplayBoard`; both graded boards call it before creating handles.
- **Importer:** `show:` lines in a ```graph fence try today's grammar first and fall back to the figure grammar over all the lines (names, marks). A bad line is skipped, reported, and rides the figure channel (batch skips the file). `expression` and `cuboid` are refused beside an answer. `alt:` is a new optional line.
- **Editor:** a "Shown with the question" list on every graded graph; the author board and the preview draw it.
- **Not built, by ruling:** letters on the image points after the check (trigger below); a check that the stimulus gives the answer away.
- **P10 corrections:** vertical lines already imported (`show: line x = 2 dashed` stores a `vertical` curve), so nothing was needed there; and `mistake:` on a points answer already matched as a set with a `:: mis.*` binding (C-49's requirement d), now pinned by a grading test beside a stimulus.
- **Capability facts unchanged** (no new fence), so no pin bump. The catalogue prompt was regenerated: refresh its pointer stamp on the boundary page.
- **Guards:** `viewer/tests/components/interactive-graph-stimulus.test.tsx` (five mutations, all red), `app/e2e/student/graph-stimulus.e2e.ts` (the live board; red with the draw call removed), `graph-kit/tests/stimulus-drawables.test.ts`, `app/src/__tests__/graphStimulus.test.ts`.

**Left behind, each with its trigger:**
- **Letters on the image points after the check** (Q10's "letters appear post-check"). Needs labels in the answer key and through the check response: a second schema change. TRIGGER: an authored transformations activity where the unlabelled reveal confuses which vertex went where.
- ✅ **LIVE 2026-10-10 — An arrowhead on a segment** (a translation vector; curriculum C-49, nice to have; the arrowhead D4 deferred). ⏩ **TRIGGER FIRED 2026-10-08 (C-102: 714 transformations is being drafted) and the author ruled BUILD IT BEFORE THE DRAFTS COME BACK.** Next: a DESIGN PASS (joint: the line syntax is curriculum-facing; B-132 told them a proposal is coming, so hold vector items or use the text + plain segment fallback). Re-derived 2026-10-08, the starting facts:
  - **Schema:** `SegmentDrawable` (`packages/schema/src/graph-primitives.ts:260`) has from/to, optional `endpoints` (dots, absent = none), `style` dashed, colour. A new field, for example `arrow`, needs BOTH Edge Function bundles (they embed zod), so redeploy get-activity + check-activity (learning `importer-output-passes-through-serialize`).
  - **Grammar:** the figure fence `segment A B dashed` (`packages/app/src/lib/figureFence.ts:325`). The likely syntax is a flag word beside `dashed`, with the head at the SECOND point. `show:` lines beside a graded answer use the same grammar.
  - **Two renderers** (learning `two-renderers-per-drawable-kind`): the static SVG `renderSegment` (`graph-kit/src/static-svg/graph-svg.ts:582`) can reuse `arrowAt` (`:298`); the board `case 'segment'` (`graph-kit/src/board.ts:2082`) can reuse the ray arrow path (`drawArrow`).
  - **Decisions to surface:** the syntax word; head at one end only, or both; endpoint dots on an arrowed segment; the editor (a toggle, or round-trip only); the prompt regen (`pnpm prompt:catalogue` + the Notion pointer stamp); whether `docs/capability-facts.json` moves (if it does, the pin-bump PR on their side).
  - **RULED by the author 2026-10-09 (design pass, no code yet):** 0A correct the prompt's false "built-in hints on by default" line (both prompts; regen + stamp; the editor's no-op auto-feedback toggle filed for the built-in slice, not removed). 1A flag word `arrow` beside `dashed`. 2A head at the SECOND point only. 3A no endpoint dots on an arrowed segment, either renderer. 4A `SegmentDrawable.arrow: boolean` optional (singular, unlike ray/curve `arrows`). 5A filled-triangle head in `figure-marks.ts`, tip exactly on the point, shaft stops at the head's base, both renderers. 6A both grammars read `arrow`, AND fix the coordinate-form `show: segment (a,b) (c,d) dashed` drop (proven 2026-10-08: `parseShowDrawable`'s segment branch discards style, no warning); figure-source round-trips it. 7A an `arrow` checkbox on the editor's segment row. 8A no vector labels/column notation (use `text`; filed with trigger "a draft is capped by column notation"). **9B — ALSO a GRADED vector: students draw one.** Its own decisions (V1–V7) are surfaced; `plot_segment` cannot carry it (its wire canonicalises point order, so direction is lost), and a new graph interaction is a new capability row (precedent: `draggable_curve`), so `docs/capability-facts.json` WILL move → the B14 pin-bump PR. 10A screen and print agree on "no dots unless authored" for plain segments — COUNT the affected live activities first; a non-zero list goes to the author before changing anything (two-renderer disagreement: `graph-svg.ts:462` defaults closed dots on a plane, `board.ts:2091` draws none).
  - **9B's own decisions RULED 2026-10-09 ("yes to all unless the curriculum side has pushback"):** V1A a NEW interaction `plot_vector` (two handles, tail then head, live arrow; no shape chooser, no dot styles). V2A two answer forms per item: FIXED `answer: vector (1,1) to (4,3)` (tail and head both right) and FREE `answer: vector 3, 2` (displacement, anywhere); build only the form(s) 714 needs if the curriculum side says so. V3A authored `mistake:` in the same syntax (reversed `vector (4,3) to (1,1)`, swapped components `vector 2, 3`) with `:: mis.*`; NO built-in hints (X3). V4A reuse the segment handle mechanics; the order drawn IS the answer. V5A boolean score shape. V6A same rules as every graded graph: student sheet = grid + `show:` stimulus, answer key draws the arrow, teacher review shows the student's arrow, `show:` allowed beside a vector answer. V7A one arc, TWO drops: Drop 1 display arrow (1–8, 10; both redeploys, prompt regen, stamp); Drop 2 `plot_vector` (both redeploys, capability-facts row + B14 pin-bump PR after OUR push, prompt regen). **Joint syntax sent as B-134 (2026-10-09) for agreement; no code until they answer.** **C-104 AGREED (2026-10-09, Zan confirmed via them):** syntax as proposed; build FREE vectors ONLY (`answer: vector dx, dy`; FIXED dropped, V2 narrowed); components may be negative/zero/decimal (`mistake: vector -3, -2` = reversed, `vector 2, 3` = swapped; grading tests for both); scored on displacement (head − tail) within the point tolerance; capability id `draw_vector` (their prose in the pin-bump PR); they draft now, place nothing using `arrow`/`vector` until each drop's live letter; ruling-10 count includes the pilot. Platform proposal in B-135, author to confirm: `vector 0, 0` refused at import (undrawable). **Build is UNBLOCKED.** Also proven 2026-10-09 for C-104: figure-fence coordinate segments keep `dashed` (710 02/03: importer and live activity_versions both 8/15 and 10/10) — only ````graph` `show:` coordinate segments drop it.
  - **DROP 1 BUILT 2026-10-09 (local, unpushed; deploys owed — STATE → Pending author actions).** `SegmentDrawable.arrow`; `segmentArrow()` in `figure-marks.ts` (solid face, tip ON `to`, shaft stops at the base, ≤ half the segment, scales with the unit); static `renderSegment` + board `case 'segment'` both draw it, neither draws dots on an arrowed segment; ruling 10 applied in `renderSegment` (dots only when authored) — the live count was ZERO (all 155 live segments are in plane-less figures; positive-control query) and the pilot has no `show:`/`graph:`/`answer:` segments; both grammars read `arrow`, and the coordinate `show: segment … dashed` drop is fixed; figure-source round-trips `arrow`; the editor row has an `arrow` checkbox (open/closed hidden while on) and a row TEXT edit now keeps `dashed` + `arrow` (it dropped `dashed` too — same family, found here); both prompts + the format doc teach it and carry ruling 0's correction; `docs/capability-facts.json` UNCHANGED (no pin bump); both bundles regenerated (marker: `arrow: external_exports.boolean().optional()`). Guards, each mutation-tested red: viewer `graph-figure.test.tsx` (rendered SVG: head, no dots, shaft short of tip; no default dots on a plane), graph-kit `board-segment-arrow.test.ts` (recording fake board — the first unit harness for board drawables) + `figure-marks.test.ts`, app `graphStimulus.test.ts` (incl. markdown → serialize → schema → `sanitizeActivityDocument`), `figureFence`/`figureSource`/`drawableText` tests, `DrawableListEditor.segment.test.tsx`. Seen in the dev viewer on both renderers (board stimulus + MC choice figure; tips land on the points to the pixel).
  - **DROP 2 BUILT 2026-10-09 (local; deploys + push owed — STATE).** `plot_vector` interaction (`vectors: [{dx, dy, tolerance 0.1}]`, max one); `parseVector`/`formatVector` in `formula.ts` (zero vector and brackets refused), `scoreVector` (displacement, drawn order, never sorted), vector mistake matcher; server grading + `selectGraphMistake`; sanitize strips `interaction.vectors` (SANITIZER_REV `3-14401abc` → `3-1fa22562`, leak fixture carries it); the student board draws a live arrow from figure-marks' `segmentArrow` (`vectorBetweenHandles`), the author board the same; the answer key prints one placement (centred, tail on the grid); importer `answer: vector dx, dy` and it REFUSES a non-vector `mistake:` on a vector question (it could never fire); editor: "Draw a vector" in the picker, drag or type `vector dx, dy`, vector mistake validation; capability row `draw_vector` (facts file CHANGED → pin bump); prompts + doc teach it. Guards mutation-tested red: leak strip, drawn-order (a sorted scorer), importer mistake validation; plus `vector.test.ts`, the grading-section free-vector block, the import → serialize → sanitize → grade end to end and the editor round-trip. Seen in the dev viewer (live arrow follows a drag; print shows grid + stimulus only). ⚠ The new fixture instance changes the `interactive-graph` Linux print baseline (CI's print gate will fail until it is regenerated — STATE has the order).
  - **C-103 answered (B-133, 2026-10-08):** the authored `mistake:` + binding always fires; built-in classifiers never reach students (X3). Proven importer → serialize → `gradeSection`.
- **Dev-only console error, pre-existing:** inserting any graded graph in the dev editor logs "JSXGraph: HTML container element 'gk-answer-N' not found" (a StrictMode double-mount: the first author board's host is removed before its async mount runs). Seen with and without a stimulus; production builds do not double-mount. Not fixed here.

*The entry as filed:*

**TRIGGER: `chain.geom.transformations` is next to be drafted** (the same
trigger as the side-by-side figures entry below). Design pass may run early
(joint: the `show:`-beside-`answer:` grammar is curriculum-facing).

**Why:** D9 grades transformations as "plot the image vertices" over a SHOWN
pre-image and mirror line, and Q10 assumed a graded ```graph already accepts
`show:` drawables beside `answer:`. It does not (re-derived 2026-10-04,
P10): `parseGraphFence` drops such lines with "show lines alongside an
answer aren't drawn yet (coming with graded stimuli)"; no graded interaction
in `schema/src/blocks/interactive-graph.ts` carries drawables (only
`display`, whose comment calls a stimulus-with-answer "additive, later");
and the student viewer never mounts a display board.

**What it takes:** a stimulus drawables field on graded `interactive_graph`
(sanitize keeps it — question material); the graded boards in
`graph-question.ts` draw it (the board already draws every mark kind, T3);
the print twin draws it on the STUDENT sheet (`questionDrawables`); the
importer accepts `show:` beside `answer:` through `figureFence.ts` (ER-11;
annotation lines skip-with-warning, ER-12a, and count as figure problems);
editor rows; both bundles + both deploys. Scoring is unchanged (labels never
reach `plot_point`).

## ✅ BUILT 2026-10-10 (author: "do this", folded into their drift run) — Publish the figure grammar as data (curriculum C-107 (b))

**As built:** `prose_facts.figure_grammar` in `docs/capability-facts.json`, from figureFence.ts's own `LINE_KINDS` / `FIGURE_FALLBACK_KINDS` / `FIGURE_REFUSED_KINDS` / `FIGURE_SETTINGS` / `FIGURE_FLAGS`, guarded in capabilityFacts.test.ts (probes + flag source scan, mutation-tested). A figure-grammar change now moves the facts file → their capability-drift job → pin bump. Unpushed at 5d902a78; shape sent as B-142.

*The entry as filed:*

**What:** the curriculum side's new `check_figures.py` keeps its own copy of the ```figure grammar (line kinds + flags). Nothing machine-readable is published: `LINE_KINDS` in `packages/app/src/lib/figureFence.ts` is code-only, the flags are read per case (`flag('dashed')`, `flag('arrow')`, …), and a figure line the grammar does not own falls back to `parseShowDrawable` (so `line` / `curve` / `ray` are accepted and `expression` is refused — proven 2026-10-10, and their copy was missing all four). Their ask: generate it into `docs/capability-facts.json` as a `prose_facts` entry so a pin bump carries it (the `graded_curve_families` pattern). Cost: small, but every figure-grammar change then moves the facts file and needs a pin bump.

**Trigger:** the next change to the figure grammar (a new line kind or flag), or a drift between their copy and ours found in a dry run. Queueing it is the author's call (CLAUDE.md, "a new wish gets a trigger, not a slot").

## A DISPLAY-ONLY number line (curriculum C-134 item 3, 2026-10-12)

A number line that SHOWS a decimal sitting between two ticks, with nothing to answer, for worked examples. Today ```numberline is always graded. **Count: 2 places**, both in the 701 place-value chain: 01's "0.45 or 0.5" worked example, and 03's "3.47 to the nearest tenth". **Trigger: the 701 chain's activity PR** (their drafts are waiting on the glossary, PR #71, and on Zan screening the hooks). Zan ranks it. Graded decimal-step lines already work since the B-160 tick-step fix: 01 can plot 1.09, 1.1, 1.15 and 1.2 on 1..1.3 step 0.01, and 03 can plot 5.82 on 5.8..5.9 step 0.01. Zan decides whether those go in.

## Seeded money shows cents (curriculum C-129 item 3, 2026-10-12)

A seeded value renders as its shortest number, so `list 3.00, 3.60` shows "$3.6". NZ money is always written to two decimal places once cents appear. Chain 1's banks show only whole dollars, so nothing is broken today. **Trigger: the first bank or activity that shows a seeded NON-whole money amount** (likely the 701 number-strand cash rounding). Zan ranks it. Their spelling idea, for the design pass: render a list value as AUTHORED (`3.60` stays "3.60"), with a per-variable display form for derived values. ⚠ That touches `formatSeedValue` (in both server bundles), so it costs both redeploys. Until it fires, their drafts keep seeded money to whole dollars, or ask for a typed amount graded by value.

**✅ Done 2026-10-12:** the bank cross-check fixtures were re-copied at their `df65b40` (PR #69 merged): t4 plus the three new failing fixtures.

## Vector labels in column notation (arrowhead ruling 8, 2026-10-09)

**What:** a typeset column vector (3 over 2) beside a vector. Ruled OUT of the arrowhead arc: authors label with `text` lines ("3 right, 2 up", "(3, 2)"). The static renderer has no maths layout, so this is its own arc.

**Trigger:** a drafted file is capped by needing column notation (not merely nicer with it).

## The editor's "auto-feedback" toggle does nothing a student sees (ruling 0, 2026-10-09)

**What:** `GraphSettings.tsx` offers a built-in-hints checkbox (`builtinFeedback`, chip "auto-feedback off"), but the server never runs the built-in classifiers (X3, 2026-08-25; `selectGraphMistake`), so the toggle is a no-op for students. The prompts were corrected 2026-10-09; the toggle was deliberately LEFT — removing or relabelling it is a UX call for the built-in slice.

**Trigger:** the built-in-hints slice (the UX pass X3 deferred to), or a teacher reporting the toggle "doesn't work". That slice must also pin C-103's case: an authored `mistake:` beats a built-in, binding kept.

## Choice figures that differ only in SIZE are not answerable by screen reader (curriculum C-89 note, 2026-10-07)

**What:** act.geom.angle-sums' DoL angle-estimate item has three choice figures whose alt texts must be identical (the choice-figure alt rule forbids naming the size, or the alt gives the answer away). A screen-reader user therefore cannot answer it. Not a defect in the rule; a real gap in what an estimate-by-eye item can offer non-visually. Options for the design: an accessible alternative item per such question (authored), or a per-choice non-revealing description (hard to make non-revealing).

**Trigger:** the next accessibility pass on choice figures, or the first student who needs it. No action asked by the curriculum side.

## ✅ BUILT 2026-10-04 — Side-by-side figures for "which one?" items (curriculum C-35 wish)

**As built** (the author's eleven rulings, "yes to all", decision 6 as amended; syntax confirmed by the curriculum side in C-50 with three conditions, all met):

- **Syntax:** `figure: A` in a ```columns column: the text after the colon is the figure's `caption` (new field on `graph_figure`, at most 12 characters, authored not derived). A standalone ```figure takes `caption: A`. Rows with a figure column may have 2, 3 or 4 columns; 5+ is a figure problem; two figures in a row with the same caption (case-insensitive) is a figure problem.
- **Legibility is DERIVED, not stored:** the container publishes each column's share of the row (`ColumnShareContext`, `layoutStyles.ts`); `GraphFigure` multiplies by its own width fraction and asks `figureLabelScale` (graph-kit): above 0.4 → 1×; above 0.29 → 1.3×; else 1.75×. Marks scale with the labels (figure-marks' `unit`), and a plane-less figure is inset so enlarged labels are not clipped. At three and four per row a `plane: on` figure draws the grid and axes with NO tick labels (C-50: these items are judged by shape and by counting squares).
- **Measured in a browser:** four per row at 1280px, the smallest label is ≥ 9.5px (5.9px with the scale off).
- **Narrow screens:** a four-figure row goes 2×2 below 60rem (screen only, so print keeps four across), then one per row below 41rem (the existing rule).
- **`options: keep-order`** in the ```mc fence sets the existing `lockChoiceOrder`; choice feedback and `:: mis.*` bindings are untouched (pinned).
- **Accessible name:** "Figure A: " + alt. The prompt teaches that a choice figure's `alt:` describes what is drawn and never names the property asked about (C-50, condition 2).
- **Guards:** `viewer/tests/components/graph-figure.test.tsx` + `container.test.tsx` (six mutations, all red), `app/e2e/student/side-by-side-figures.e2e.ts` (red with the scale off), `app/src/__tests__/figureFence.test.ts`.

**Known and accepted:** the scale follows the COLUMN COUNT, not the rendered width, so when a four-figure row re-flows to 2×2 or one per row its labels are larger than they need to be (never smaller). The editor's own figure preview is not scaled.

**Left behind, with triggers:** charts as choices (`chart:` column) — `chain.stats.data-displays` is next to be drafted; per-choice figures INSIDE the mc — no Y7 stub needs it (C-35).

*The entry as filed:*

**SPLIT by the author 2026-10-03.** The SYNTAX half (a figure inside a
```columns segment, so a file-authored activity can put a figure beside its
question) was PULLED into the Y7 geometry slice as T7b. What stays here is
the NARROW-COLUMN half: 3–4 small figures per row legible at quarter width,
and choice letters A–D. **TRIGGER for that half: `chain.geom.transformations`
is next to be drafted.** Its design pass may run early (joint contract).

**What:** 2–4 small figures labelled A–D side by side, then a plain ```mc.
Their case: "which shows a reflection in the line?", where each choice is a
before/after pair. Four pairs on one grid crowd it, and the distractors'
spacing leaks the answer, which is where the reflect-vs-rotate
misconception lives. A milder case: area-volume same-perimeter pairs. No Y7
stub needs per-choice figures inside the mc itself (C-35).

**Re-derived 2026-10-03:**
- ```columns parses each `---` segment line by line (`parseBodyLines`); a
  ```figure fence cannot nest inside it (the inner ``` closes the outer). So
  the import grammar has no route today.
- Everything downstream is ready: Column.blocks is the full Block union, the
  viewer renders graph_figure in a column, each figure has its own `alt:` and
  "Not to scale" caption, and sizing (N6) shrinks it to the column.
- THE REAL COST IS LEGIBILITY. At quarter width (~160 px) the 400-unit viewBox
  scales to ~0.4: plane-on tick labels (11 units) come out ~4–5 px, figure
  labels (16) ~6 px. Small `plane: on` transformation pairs need a
  small-figure label scale (or no tick labels), not just a grammar route.
- Charts (D7) would ride the same route once the chart block exists.

**Design questions for the pass:** the syntax (a `figure:` segment marker
inside ```columns reusing figureFence.ts, versus a ```figures fence with
`---` dividers); the label scale at narrow widths; whether choice letters
are authored or derived; print at 2–4 per row. Accepted cost (theirs):
choice order can't shuffle when letters are fixed to columns.

## CURRICULUM-ARCHITECTURE ALIGNMENT — four gaps found 2026-08-25

**Source:** the author's `curriculum-architecture.md` (lives in the AUTHORING
project, NOT this repo — deliberately not copied here, because a second copy is
exactly the hand-carried sync its own §14.2 names as the system's known weak
point). Decision refs `D1–D17` / `§1–§16` are that document's, not this repo's.
Every claim below was checked against code on 2026-08-25, not read off the prose.

### 1. `skills` is an ORPHAN FIELD AT BOTH GRAINS — and it is the spine of the model

The document's §2.2 is *"Everything references skill ids, never activity ids."*
**This codebase cannot record a skill id at all.**

| grain | evidence |
| --- | --- |
| block | `markdownToTiptap.ts` hardcodes `skills: []` at **7 sites** (846, 1643, 1807, 1870, 3157, 3289, 3585). No markdown syntax authors one. |
| block | **Nothing in `packages/viewer/src` reads `skills`** — grep returns empty. Only `serialize.ts` round-trips it. |
| activity | `meta.skills` exists (`schema/src/document.ts:108`) but `ActivityConfigDrawer.tsx:377` says "skills UI is still deferred to Phase 2". |

⚠ **This is NOT the orphan defect class, and calling it that was wrong** (said
here first on 2026-08-25, corrected the same day). The repo has an explicit,
reasoned position: `flow-field-readers.test.mjs`'s scoping note calls `skills`
"legitimately editor-and-catalog-only" — a teacher-facing tagging field like
`tags`, which has no business rendering to students. On its own terms that is
coherent and deliberate.

**The accurate finding is narrower and still real.** `skills` is *reserved*
rather than editor-only: the block grain is hardcoded `[]` with no way to author
one, and the activity grain's UI is deferred to Phase 2. So it is declared at
both grains, authorable at NEITHER, and read by nothing. That is fine for a
tagging field nobody uses yet. It is **not** fine as the spine of a curriculum
model — and that is the gap: §2.2 needs a first-class skill-id channel, which is
a CAPABILITY to build, not a defect to fix.

**The concrete proof it is already costing something:** the document states "47
skills in the graph, **0 covered**". Four activities covering unit rate and
proportionality were published 2026-08-25. Coverage is structurally blind — and
because D3 forbids storing derived state, coverage is COMPUTED, so it will keep
confidently reporting zero rather than failing loudly.

**Do not fix this by adding a field.** Close-out rule 1: ship the consumer, or a
guard bound to RENDERED OUTPUT, and mutation-test the guard by reverting the
wiring. A skill-id channel that stops at the schema is this defect again, larger.

**Depends on:** nothing. Blocks: coverage, burndown, review selection (the
ancestors × staleness × distance × error-rate query the graph exists for).

### 2. ✅ CLOSED 2026-08-26 — `source_path` is no longer identity

Built as Lane A: identity is a declared `key:` (migration 0041), the path became
organization + teaching order, and the chain is the folder with its title in
`chain-registry.txt`. Full rulings: [curriculum-alignment.md](docs/design/curriculum-alignment.md).
The analysis below stands as the reasoning; the proposal in it was superseded on
two points — the band left the path as proposed, but the ordinal STAYED (it is
safe once identity is declared) and the chain ordinal moved into the folder name
rather than the unit title, because `unit` turned out to be student-visible in
both the on-screen header and the printed worksheet.

<details><summary>The original analysis (2026-08-25)</summary>

#### `source_path` encodes the two things the model calls DISPOSABLE and omits the one it calls PERMANENT

⚠ **NEXT ITEM — decide this while it is four files.** Path IS identity
(batch-importer D1). Current shape:

    year-8/rates-and-proportional-relationships/activity-01-unit-rate.md
    └─ band          └─ "unit"                   └─ ordinal

| segment | the model says | the problem |
| --- | --- | --- |
| `year-8` | bands are **dual and deliberately unsynced** (`band_nz`/`band_us`, D14) | privileges NZ; a skill landing at a different US grade has nowhere to go |
| `rates-and-…` | "unit" is **not one of the five entities** (skill/chain/activity/misconception/capability) | an invented level with no home in the model |
| `activity-01` | activities are **disposable** — split, rewritten, forked (D1) | splitting activity-02 forces renumbering → new `source_path` → **orphan + new row + lost published history** |

The **chain** — permanent, and the owner of both ordering and the `hooks: []`
pool — appears nowhere in the path.

**Proposed:** `chain.rate.proportional/<stable-slug>.md`, with order carried by
chain metadata rather than filename digits.

**Cost curve, which is the whole argument:** 4 renames today on activities with
`section_checks` = 0 and `submissions` = 0, versus the same operation at 150
files on rows carrying real attempt history. ⚠ **Not free even now** — a rename
orphans the row (D1/D2), so the four activities need re-publishing after.

**Interacts with #1:** if skill ids become first-class, the path scheme matters
*less*, because the chain relationship stops depending on the filesystem. Decide
#1's direction before committing to a path, but do not let that defer #2 past
the point where it is cheap.

</details>

### 3. ✅ SPLIT WRITTEN DOWN 2026-08-26 — and rule 9 moved to the builder

The ownership table is in [curriculum-alignment.md](docs/design/curriculum-alignment.md) §4.
Two rules became platform-checked (`skill:` exactly one; skill id in registry).
**Rule 9 — nothing a review item retrieves appears on the reference panel — is
now the BUILDER's**, at its own request: a rule owned by a party that has
deferred it is a rule nobody runs, and with item-level skill data in the file it
is a lookup rather than semantic overlap detection. The analysis below stands.

<details><summary>The original analysis (2026-08-25)</summary>

#### §11's validator is TWO validators, and the split is not written down

Of the document's 13 checkable rules, this repo can own about four: the `mis.*`
registry check, the id-shape warning, `--strict`, and partially
distractor-on-a-non-auto-scored-type. The rest — faded beat (hard error), DoL
shape, the chain hook count (their `hook_contract`; never restated here), the approval gate, review reach,
`planting_for` — need **chain, skill, DoL and status concepts the platform
schema does not have**. Verified 2026-08-25: no chain, no DoL, no locale, no
hook concept exists (the greps that hit were React hooks and print locale).

§11 currently reads as one set. It is two, across two systems, and rules fall
down the gap between them unless the ownership is explicit.

**One rule IS cheap here and is unbuilt on both sides:** *"nothing a review item
retrieves appears on the activity's `reference` panel"* (§15 amendment, marked
*to build*). The importer already sees the `reference` fence and the review
items in a single pass, so this is a same-document check — the only §11 rule
this repo is well placed to enforce.

</details>

### 4. ✅ CORRECTED BY THE BUILDER 2026-08-26 — the §8 grading claim

Filed, accepted, and amended on the builder's side as a note on its D8 rather
than a reopening: only the *where it computes* clause was wrong, and the half the
decision rests on (only teacher-entered grades are server-**authoritative**)
survives. The analysis below stands.

<details><summary>The original analysis (2026-08-25)</summary>

#### The document's §8 grading claim is FALSE about this platform

> "Auto-scores are **client-computed** and advisory."

Auto-scoring is **server-computed**. `gradeSection` lives in
`packages/viewer/src/server/grading/`, reaches production only via
`_shared/grading-server.bundle.js`, and is called by `check-activity`. Grepped
2026-08-25 for a client caller: **there is none.**

This is filed as a defect rather than a typo because the document is explicitly
"reference for the codebase". A session told to make the code line up with that
sentence would move grading client-side and reopen the answer-leak surface the
entire sanitize/strip design exists to close (`MATH_PROMPT_SECRET_FIELDS`,
`BLANK_SECRET_FIELDS`, `choices[].misconceptionId`).

**The second half is true and worth keeping** — *only teacher-entered grades are
server-authoritative* is a correct statement about GRADEBOOK authority. The
sentence needs splitting: auto-scores are server-computed, but they are not the
official grade. **Owner: the author, in the authoring project's doc.**

</details>

### 5. ✅ CORRECTED IN PROSE 2026-08-26 — "Review" names two different things

<details><summary>The original analysis (2026-08-25)</summary>

#### "Review" names two different things

The document: a **component inside every activity** (review → lesson → DoL).
This repo: an activity-level `role` enum, `lesson | review | practice`
(`markdownToTiptap.ts`, `asPedagogicalRole`). The four Year 8 files declare
`role: lesson` while each CONTAINS a review section — both correct under their
own vocabulary. Anyone mapping the model onto `role` will conflate them. Cheap
to fix in prose; expensive if it reaches code as an assumption.

</details>

### ✅ RATIFIED 2026-08-26 — the misconception prefix subdivision

The builder moved it from "proposed, awaiting ratification" to ratified on this
evidence.

<details><summary>The original evidence (2026-08-25)</summary>

#### Evidence FOR one of the document's open questions

§15 leaves the misconception prefix subdivision "unratified". The 13 live
bindings split `mis.rate.*` (computation) from `mis.proportional.*` (conceptual),
and distinct prefixes measurably help the manifest's near-duplicate detector
(Levenshtein ≤ 2 over the whole id) avoid false pairs. Working in practice —
that is a datapoint for keeping it, not a decision.

</details>

## Coverage overclaims for a half-built multi-part skill — NARROWED (2026-08-26)

⚠ **CORRECTION, same day: the first version of this entry conflated two
different things and over-scoped itself.** Two activities can share a primary
skill for two unrelated reasons, and only ONE of them can overclaim:

- **Multi-part** — the skill is too big for one 20–25 minute activity, so it is
  split. Part 1 alone leaves the skill half-taught, and coverage saying
  "covered" IS an overclaim.
- **Consolidation** — the chain's closing activity. It teaches no new skill; it
  interleaves the chain's skills so the student has to decide *which* applies,
  and it carries the chain's exit check. Its primary skill is the chain's
  TERMINAL skill, which an earlier activity already taught in full. **Coverage
  is correct here and always was** — the skill was covered before this activity
  existed.

So the defect is real but half the size, and the fix is unchanged: `parts:`
declared on the FIRST part, defaulting to 1. That default makes consolidation a
no-op automatically — nothing to declare, nothing to detect, no category field
needed for coverage's sake.

### The original entry

**What:** `summarizeCoverage` counts a skill as covered when any activity names
it as `skill:`. Skills deliberately span 2+ activities (the activity is the
20–25 minute scheduling unit; the skill is the curriculum unit), so a skill
reads as **covered** the moment part 1 exists, while it is not yet taught.

**Why it matters more than it looks:** the curriculum builder is deleting its
own coverage count and consuming ours as the artifact of record. A count that
overclaims is worse than two counts that disagree, because nothing is left to
disagree with it.

**Not yet a defect in the artifact** — the manifest lists every activity per
skill, so a one-part skill is visibly one file. It is the headline count that
overclaims.

**Blocked on a builder ruling** (asked 2026-08-26): declare a part count in the
meta fence (`parts: 2`), which is legal under their D3 — a part count is a fact
about INTENT, the same exception that keeps per-chain projections declared, and
it is not derivable because only the author knows whether part 2 is coming. If
they take it, the manifest gains "covered (1/2)" and the JSON gains the pair.
⚠ It cannot live in the `x_` namespace: we contractually do not read those.

**Do NOT infer completeness from the chain's activity projection** — that makes
a per-skill fact depend on a per-chain estimate.

**Candidate check, deliberately unbuilt:** warn when two activities share a
primary skill but are not adjacent in path order (a part 2 three activities from
its part 1 is misfiled, or is not a part). Offered to the builder; not invented
unilaterally for a shape they have only just described.

## The drift audit has no section for GENERATED AUTHOR-REFRESHED artifacts (2026-08-30)

**Found by the audit auditing itself (§0).** Four committed artifacts are
generated, author-refreshed, and deliberately never CI-gated:

- `docs/misconception-manifest.md`
- `docs/skill-coverage-manifest.md` · `docs/skill-coverage.json`
- `docs/catalogue-authoring-prompt.md`

**No checklist section covers any of them**, and §0's own lesson has a mirror
worth writing down: a section whose target was deleted reports "clean" forever —
and **an artifact with no section is never audited at all.**

The exposure is real and structural, not hypothetical. The catalogue lives
OUTSIDE this repo, so CI cannot regenerate these and no drift check against them
could ever pass — that is ruled and correct. The consequence is that they can go
stale against a catalogue that has moved, and nothing anywhere would say so.

**Proposed §10, cheap:** for each generated artifact, confirm it was regenerated
after the last catalogue change — compare the newest `.md` mtime in the
catalogue folder against the artifact's, exactly the staleness guard the
curriculum side built on their own side for the same reason.

⚠ **`catalogue-authoring-prompt.md` is the exception and does NOT need it** — it
is generated from code in THIS repo and is already guarded by
`catalogueAuthoringPrompt.test.ts`, which fails the build on drift. Naming it
here so a future session does not add a redundant check for it.

**Structural, so it was not applied unilaterally.** It changes the audit
checklist, and that file's own history says a checklist edited carelessly is
worse than one left alone.

## `pnpm verify` goes RED under machine contention — three timing-sensitive files (2026-08-31)

**Do not chase these as real failures.** Running vitest concurrently with
`pnpm verify` (or two verifies at once) makes three files fail nondeterministically:

```
src/__tests__/supabaseStorageKey.test.ts     (fails at file level, not a case)
src/__tests__/ActivityPrint.test.tsx         "writes ONLY meta.print…" (D20A)
src/__tests__/StudentViewer.test.tsx         "a normal load shows no banner at all"
```

**A fourth seen 2026-11-12:** `Bank.test.tsx` "offers the guide only where there
is one" (a 1 s `waitFor` on the guide text) failed once in a full `pnpm verify`
while a review agent was running tests in parallel, then passed 3/3 alone and
2/2 in two more full app runs. Same signature as the three above.

**The evidence it is contention, not a defect:**
- all three pass in isolation, exit 0;
- the whole suite passes on a quiet machine — 366 · 407 · 1419 · 1419, exit 0;
- **the failing run's `build` gate took 1461s against a normal ~18s**, which is
  the tell — the machine was saturated, not the code broken;
- the same two files did this earlier the same day, also with a background
  vitest running, and also passed in isolation.

**The trap is that they look like real regressions and are timing-shaped**, so a
session that "fixes" one will be fixing nothing and may weaken a real assertion.
Check the load and the build-gate duration before believing a red here.

**Worth a real fix eventually** — these three are the only files that behave this
way, so something in them is wall-clock dependent rather than fake-timer driven.
Finding and pinning that is a small slice; guessing at it under load is not.

**Reproduction attempted 2026-09-01, and the threshold is HIGHER than assumed:**
all three files stayed green under 16 CPU burners PLUS a concurrent full app
vitest run (StudentViewer 3× slower at 16.3s, still passing). The original red's
build gate ran ~80× slow (1461s vs 18s) — swap-level thrash, not mere CPU
contention, and not something worth inflicting on a work machine to reproduce.
Candidate wall-clock surfaces identified for whoever catches it live:
(1) both component files ride testing-library's 1s default async window
(`findAllByRole`/`waitFor` real-timer polls — StudentViewer's full-fixture
render is the suite's slowest, first to cross any threshold);
(2) `supabaseStorageKey`'s FILE-level failure shape fits an unhandled rejection
from supabase-js post-test async (GoTrue background work resolving after jsdom
teardown under extreme delay) — the two in-file assertions have no timing in
them at all. **Neither was confirmed** — if one of these reds is ever caught
live, read the actual error text before touching either file; a mitigation
shipped without that (e.g. raising `asyncUtilTimeout`) would be a guard nobody
watched fail.

⚠ And the operational half: **do not background a vitest run and then start
`pnpm verify`.** That is what produced both reds, and it is easy to do when
chasing a failure.

## ✅ Lane B — activities list sorts by catalogue path — SHIPPED 2026-08-31

**Built app-only**: no migration (0038 already carried `source_path`), no
bundle, no deploy. `comparePaths` + `sortForOutline` + `groupByUnit`'s
`orderFrom` in `packages/app/src/lib/activityGrouping.ts`; four wiring changes
in `routes/Activities.tsx`. The design record is
[activities-list-surface.md](docs/design/activities-list-surface.md) D5 (now
superseded for file-backed units) and D6 (reaffirmed, mechanism made explicit),
plus [curriculum-alignment.md](docs/design/curriculum-alignment.md) R7's AS
BUILT note.

**What this entry is kept for — the process fact, which is the durable half.**
The plan sat here for five days having PASSED an eng review. An outside voice
then found **five defects in it, every one verified against running code**, and
**two changed what got built**: group order derived from row data supersedes D6
as well as D5 (ruled a fork; D6 kept, via `orderFrom`), and the plan's
comparator was neither a total order nor a path sort. A third defect — the
group header reading `rows[0]` — meant the sort could silently relabel a
mixed-course group.

**Two of the review's own claims did not survive checking**, which is the
symmetric half of the same lesson:
- Its D7 coupling was overstated. `search`/`activeTags`/`draftsOnly` are plain
  component state with no URL param or storage, so a return from the editor
  always renders the UNFILTERED outline and D7's scroll restoration never sees
  a filtered group order. D6 stands on its own.
- Its prescribed fix for the equal-compare pairs ("default sensitivity plus a
  raw-string tie-break") credited the wrong half. Default sensitivity does not
  separate `01-x.md` from `1-x.md` — numeric collation reads both segments as
  the number 1. The tie-break is load-bearing; sensitivity buys consistent case
  ordering, which is a different property and needed its own test.

**Seven guards, all mutation-tested the day they were written — and one was
VACUOUS on the first attempt.** The case-distinctness assertion stayed green
when sensitivity was reverted to `'base'`, because the raw-string tie-break
already separated `A.md` from `a.md`. Replaced with `comparePaths('a/B.md',
'A/b.md')`, which is where sensitivity is actually observable. **That is the
second guard in two weeks to be vacuous in the documented way and only mutation
caught it.**

⚠ **The tests carry density the database does not.** This was built against 4
file-backed rows out of 51 planned parts: multi-chain units, mixed
path/no-path groups, the filtered-view group-order assertion and both
equal-compare pairs exist in fixtures and nowhere else yet. **When the corpus
reaches full size, the thing to check is whether those fixtures described it** —
the repo's standing expectation is that the corpus finds what the fixtures
cannot.

## graph-kit's legacy runtime should be deleted WHOLE, not gutted (2026-08-25)

`packages/graph-kit/src/runtime.ts` is the published-page data-attribute
runtime. **Re-verified unreachable 2026-08-25**: `attachGraphRuntime` and
`renderGraphChrome` have no callers outside graph-kit, and `runtime.ts` is not
in the package's `exports` map (only `runtime-contract` is, and only for
types). The viewer mounts widgets through `kitSurfaces.ts` instead.

The misconception arc deleted the widget's `annotateMistake`, which removed the
only in-repo WRITERS of `GraphBlockState.mistakeIndex` / `.mistakeText`. Their
READERS survive in `runtime.ts`'s feedback-render branch (authored-template
cloning + generic fallback, 4 tests in `runtime.test.ts`), plus
`chrome.mistakeTemplates` and `chrome.mistakes`/`builtinFeedback` which are now
parsed from data attributes and forwarded nowhere.

**Deliberately NOT gutted further.** That branch is coherent, well-tested code;
removing just its inputs would leave a more confusing module, not a cleaner
one, and the tests being deleted are good ones. The honest move is deleting the
legacy runtime AS A UNIT — `runtime.ts`, its contract's page-only fields, and
its tests — the same way `packages/renderer` went at S9 Drop 4. Until then, the
no-writer fields are dead fields in a dead module, which is consistent, rather
than a live declaration with no implementation.

**Depends on:** nothing. Do it whenever the legacy-runtime teardown is worth a
slice; check the `exports` map and `kitSurfaces.ts` again first, since that is
what makes the deletion safe.

## ✅ Editor cannot SHOW misconception bindings — BUILT 2026-11-12

Closed by the GUI sweep's item 1: ids are shown, picked, changed and removed at
all three sites (misconception-sensors.md → "GUI amendment 2026-11-12").

## ✅ The phantom `course`/`unit` change on every published activity — FIXED 2026-08-31

**Mechanism, verified live at the time and unchanged:** `publish_activity` sets
`draft_content = null`, the change preview computed `priorCourse` from
`existingRow.draftMeta`, and with the draft cleared it fell through to
`pipeline.DEFAULT_COURSE` and diffed the file against a default. So every
published activity reported a `course`/`unit` change on every run, forever.

**The fix:** the publish-truth COLUMNS are the second source —
`prior.course ?? existingRow.course ?? DEFAULT_COURSE` — with `course,unit`
added to the importer's select. The columns are still never WRITTEN by this
script (0037 R1); they are read only as the fallback for a draft that
publishing legitimately emptied. `DEFAULT_COURSE` survives for a genuinely new
row, the only case with neither source.

⚠ **It was NOT only cosmetic, and that only became clear while fixing it.** For
a file whose fence omits `course:`, the merge wrote `DEFAULT_COURSE`
("Algebra II") into the rebuilt draft, and the next publish would stamp that
into the column — a published Year 8 activity re-imported without a course line
came back as Algebra II. It stayed invisible because all four pilot files carry
an explicit `course:`. **The cosmetic report was the visible edge of a data
bug**, which is the argument for chasing preview noise rather than tolerating it.

**Guarded by three tests in `batch-import.test.mjs` §B**, all mutation-tested:
a published row whose file matches reports an EMPTY change list (the assertion
that would have caught it), a published row whose fence omits `course:` keeps
the column, and — the mirror image, pinned so the fix cannot be "simplified"
into always preferring the column — an UNPUBLISHED row still reads its draft.

## `{{…}}` inside `$…$` — ✅ DETECTOR SHIPPED 2026-08-26; the REPAIR is still open

⚠ **Read this header before the entry below it, which was written before the
detector existed.** The silent half is fixed: `mathAttrs` (the one function
every math surface funnels through) now warns when a constructed math node's
latex contains a blank, `--strict` fails on it, and the check lives in the
SHARED parser so a teacher pasting markdown is covered too. Mutation-tested.

**What is still open is the REPAIR** — making a blank work inside maths, which
is the capability gap: `\gap{}` grades correctly inside an equation but cannot
carry a misconception binding, so a sensor inside an equation still has no
spelling. That is a design question, not a bug fix, and the builder has filed it
as a capability wish on its side.

**Implementation note worth keeping:** the check tests the constructed node, NOT
a scan between `$` delimiters. The catalogue is full of `\$6.00`, so a
delimiter scan re-derives every escaping rule the tokenizer already applied and
false-positives on prose about money. Known false positive of the shipped shape,
stated rather than claimed away: valid TeX that doubles its braces (`x^{{2}}`).

---

### The original entry (2026-08-25)

**Found by the first real catalogue content, exactly as the authoring-first
ruling predicted.** `activity-04-proportional-consolidation.md` authored
`$k = {{=8 | !0.125 :: … :: mis.rate.ratio-inverted}}$`. A `{{…}}` inside inline
math is not extracted as a blank: the whole brace expression is absorbed into
the `mathInline` node's `latex`, with **zero warnings**.

```
{"type":"mathInline","attrs":{"latex":"k = {{=8 | !0.125 :: wrong way :: mis.rate.ratio-inverted}}"}}
```

**Three failures at once, in descending order of how bad they are:**

1. **The answer is displayed to the student.** `8` — the thing being asked for —
   renders inside the equation, along with the feedback prose and the
   misconception id. This is an answer LEAK through the importer, and the
   `\gap{}` path two lines away exists precisely because the stored equation
   must empty the gap so the answer never leaks.
2. **The item is not gradeable.** No blank node exists, so nothing is scored and
   the teacher sees no response for an item the student was asked to fill.
3. **The binding vanishes** — the sensor silently records "students didn't make
   this mistake."

**Why nothing caught it.** No importer warning; `--strict` exits 0; the
binding-manifest compile-check only inspects bindings that REACHED the
document, so a swallowed one is invisible to it. It was caught by hand, by
diffing the manifest's per-id counts against a grep of the source files — the
manifest credited `mis.rate.ratio-inverted` to two files when three carried it.

**The fix for authors (already applied to the corpus):** close the math before
the blank (`$k =$ {{=8 | …}}`, the form `activity-02` already used and the form
that works), or use `\gap{answer}` inside the math. ⚠ **`\gap{}` cannot carry a
binding** — `|`-alternates are not parsed inside math (format doc line 70), so a
mistake sensor inside an equation has no spelling today. That is a real gap, not
just a syntax preference.

**The fix for the platform (proposed, not built):** warn at import when a
`mathInline`/`math_block` `latex` contains `{{`. It is a one-line predicate over
a node the importer already constructs, and it converts a silent answer-leak
into a named warning that `--strict` fails on. Guard it against RENDERED OUTPUT
per the close-out rule, and mutation-test the guard by reverting the corpus fix.

**MEASURED — the swallow is universal across math contexts.** Every one of
these absorbs `{{=8}}` into the latex, emits a blank node for nothing, and warns
about nothing:

| context | swallowed | blank emitted | warnings |
| --- | --- | --- | --- |
| `$…$` inline · `$$…$$` display | yes | no | none |
| `worked` · `callout` · `faded` fences | yes | no | none |
| table cell · `mc` choice | yes | no | none |
| `definitions` fence | not reproduced (different storage path — recheck when fixing) | no | none |

**⚠ A FOURTH INSTANCE PREDATES THIS ARC AND IS IN PUBLISHED VERSIONS, NOT JUST
A DRAFT.** `unit-3/unit-rate.md:49` (authored 2026-08-21) held
`$$\frac{4.50}{3} = {{=1.50}}$$` inside its `faded` fence. Verified live
2026-08-25: **all three `activity_versions` snapshots (v1–v3, last 2026-08-22)
carry it**, and those are what `get-activity` serves at `/a/:id`:

    {"type": "math_block", "latex": "\\frac{4.50}{3} = {{=1.50}}"}

**The sanitizer structurally cannot help here, and that is the point.** It
strips `prompts[].answer` on `PROMPT_CARRIER_TYPES` (`registry.ts` →
`MATH_PROMPT_SECRET_FIELDS`). A swallowed blank produces **no `prompts` array at
all** — the answer sits in `latex`, which is content, not a secret field. So
every layer downstream of the importer is working correctly and the answer still
reaches the student. Compare the repaired row, where `\gap{}` puts the answer
where the sanitizer can reach it:

    "latex": "\\frac{4.50}{3} = \\placeholder[g72277e2…]{}"
    "prompts": [{"id": "g72277e2…", "answer": "1.50"}]

**Measured blast radius: zero.** `section_checks` = 0 and `submissions` = 0 for
this activity — no student ever engaged with it. The published page is reachable
by link, but nothing was seen.

**The draft is fixed (re-imported 2026-08-25); the PUBLISHED versions are not.**
A re-import updates `draft_content` only. Clearing this needs an author
republish from the app, which snapshots a clean v4. Until then v3 is what the
share link serves.

**Depends on:** nothing — this is a standalone importer warning.

## Misconception id RENAMES have no alias path to stored rows (2026-08-25)

`import:batch`'s registry check catches a taxonomy rename in the FILES on next
import, but `section_checks.verdicts` rows keep the old id string forever —
a rename fragments the longitudinal data. Ruled: **no mechanism until the
first real rename happens AND the rollup exists to consume an alias map**
(building one now is the orphan pattern). The rollup-spec amendment (eng
review X1, this arc's T5) must name aliasing as a design input so the rollup's
misconception dimension doesn't foreclose it. **Depends on:** the check-rollup
amendment arc.

## Does MathLive's post-mount focus grab affect a real student? (2026-08-22)

**What was observed:** on a worksheet carrying a gap-bearing `math_block`,
MathLive takes focus once while its element upgrades — nothing in this repo asks
it to (`mountMathPrompts` sets value/readOnly/prompts and never calls `focus()`).
Confirmed by the a11y lane's own instrumentation in CI run 32500013923: a Tab
walk reached the Check control and, by the time Enter landed, focus had moved to
`math-field`.

**Why it is probably NOT a user-facing bug:** the grab happens during the mount
settle, milliseconds after the block appears. A student's first Tab comes later.
The test only collided with it because it starts a ~76-stop walk the instant the
page is usable.

**Why it is still worth a look:** "probably" is doing work in that paragraph, and
focus theft is a serious a11y defect when it is real. A keyboard user who lands
on a slow connection, or who tabs immediately, could plausibly be inside the
window. The cheap check is to watch `document.activeElement` across a real
worksheet load on a throttled profile and see whether it ever moves without
input.

**⚠ The a11y row that used to sit over this no longer would.** `gap 2 — the full
keyboard path` now presses Enter on the Check LOCATOR (which focuses first), so
it proves reachability and activation but not focus stability. That was the right
call for the row — focus stability across a 76-stop walk is not an a11y property
— but it means nothing in the suite would notice this regressing.

**Depends on:** nothing.

## ~~The static-SVG engine's palette is light-only~~ ✅ VIEWER FIXED 2026-08-24 — the EDITOR half remains

**The blocking question is answered, by measurement.** The entry said "⚠ Verify
`var()` actually resolves in a presentation attribute in the target browsers
before committing to it." It does (Chromium, 2026-08-24):

```
stroke="var(--gk-svg-grid, rgb…)"     var set   → resolves to the variable
stroke="var(--gk-svg-missing, #cbd5e1)" var unset → falls back to #cbd5e1
```

**What shipped.** `graph-svg.ts`'s three palette constants became
`var(--gk-svg-{grid,axis,label}, <today's hex>)`. **The fallback is the exact
paper value, so a consumer that defines nothing renders byte-identically** —
which is what let the viewer opt in without touching print, the editor, or any
future caller. The viewer's `tokens.css` now declares all three as colour
ROLES (so the token guard forces every theme block to have an opinion): light =
the paper values, print = forced back to them, dark = **grid dropped to
`#1e293b`**.

**The defect that fixes:** the grid measured 12:1 on dark against axes at
3.75:1 — a reference grid shouting four times louder than the data drawn on it.
Neither number was a contrast FAILURE; only their ORDER was wrong.

**Guarded relatively, because a threshold could not have caught it.**
`dark-contrast.e2e.ts`'s graph row now asserts `contrast(grid) <
contrast(axis)` plus a `> 1.1` floor so "quieter" cannot become invisible.
Mutation-proven: revert the dark grid to the paper value → the row fails
naming the rule. Print lane re-run: 69 passed, paper unchanged.

**⚠ STILL OPEN — THE EDITOR, and it is bigger than it looks.** `tokens.css` is
imported by **StudentViewer, ActivityPrint and DevViewer only** (measured
2026-08-24). The editor's `GraphFigureView` preview and `MultipleChoiceView`
thumbnails never load the token layer at all, so they keep the paper palette in
dark mode — a teacher authoring in dark sees chrome the student does not get.

**Where to start:** decide whether the editor should import
`@activity/viewer/tokens.css` (simple, but pulls the whole viewer token layer
into the editor bundle — check the shell budget) or declare just the three
`--gk-svg-*` roles in the app's own CSS (cheaper, but forks the vocabulary and
the token guard will not see the copy). **Depends on:** nothing. Not urgent —
both student-facing surfaces are correct.

## The matching interaction the registry already claims — drag / select-then-place (2026-08-22)

Filed by the choice-figures design review (D5/A3) as the honest fix it decided
NOT to ship in that slice.

**Two divergences, one arc.** (1) `registry.ts:280` declares matching's a11y
story as *"Pointer drag with a keyboard select-then-place grammar underneath:
target cards are focusable, Space/Enter lifts, arrows choose a dock, Space/Enter
places, Escape cancels. Every move narrates to a visually-hidden aria-live
region."* `Matching.tsx` implements a plain `<select>` and says so in its own
header. **The registry describes an interaction that does not exist** — the same
declaration-without-implementation class as the orphan fields, one level up.
(2) Once per-choice figures ship, the `<select>` becomes actively bad for the
question type matching exists for: a graph target means read the bank, memorise
"graph B", scroll to the item, open a dropdown, pick "B".

**Worth knowing before starting:** the paper experience is already fine (write
the letter on the line), so this is a SCREEN-only fix — do not let it grow into
a print change. Targets are shuffled client-side with a block-id seed
(`Matching.tsx:56`) and letters derive from rendered position, so any new
interaction must keep both properties or the letters stop matching the bank.

**Depends on:** the choice-figures slice landing first (it makes the case
concrete and adds the fixtures a drag interaction would need to test against).

## ✅ CLOSED 2026-10-04 (Y7 T13) — Reject a degenerate axis window at the authoring surfaces (eng review 2026-08-23, ruling 6A follow-on)

**Closed by the Y7 geometry slice's T1**, quoted from `packages/schema/src/graph-primitives.ts`:
`export const AxisConfig = AxisConfigShape.refine((a) => a.xMax > a.xMin && a.yMax > a.yMin, { message: 'The axis window is empty: the maximum must be greater than the minimum on both axes.' })`.
The editor half is `useAxisWindowGuard` + `AxisWindowError` (`editor/components/axisWindow`), and the viewer names the leftover case `degenerate-axis`. The "grid louder than the data on dark" nit is a separate, still-open item.

*The entry as filed:*

**What:** A zod `refine` on `AxisConfig` (`xMax > xMin`, `yMax > yMin`) plus an
inline error in the editor's axis NumCells and a warning from the importer's
`axis:` line, so a teacher cannot publish a window the engine refuses to draw.

**Why:** `renderGraphSvg` returns `''` for a degenerate window
(`graph-svg.ts:513`). The graph-figure convergence slice makes the VIEWER show
"Figure unavailable" in that case (ruling 6A) — a net, not a fix. The schema
accepts the bad window, the editor's four NumCells do not cross-validate, and the
importer parses four numbers without ordering them.

**Pros:** one rule in the schema covers every block that carries an axis
(`interactive_graph`, `number_line`, `graph_figure`, choice graphs).
**Cons:** a SCHEMA change — both server bundles regenerate and `get-activity`
is owed a redeploy; and any document already holding a bad window would fail
to parse on the read path, so check the corpus first (`jsonb_path_exists` over
`$.** ? (@.xMin >= @.xMax)`).

**Depends on:** ride the next schema-changing slice; never stand alone.
**Where to start:** `packages/schema/src/graph-primitives.ts` (AxisConfig),
the axis NumCells in `packages/app/src/editor/components/`, and
`parseChoiceGraph` / the `axis:` branch in `markdownToTiptap.ts` (~2470).

## Measure the calculator's default size against a real viewport (2026-08-23)

The successor to a ruling that was wrong. The design review measured "two open
panels occlude 68% of a Chromebook viewport" and concluded only one tool may be
open at a time. **The 68% is the calculator ALONE** (640 − 206 = 434 ≈ its own
418px + margin) — closing a second panel recovers nothing. The lever is SIZE,
not count.

The kit declares 30rem × 26rem for graphing (min 24rem × 20rem). On a 640px
viewport that is roughly two thirds of the screen. Worth knowing: the kit
already carries `@container gkcal (max-width: 23rem)` (`calculator.ts:944`)
which **can never fire** while `min-width: 24rem` stands — compaction machinery
that exists and is unreachable.

**Depends on:** nothing any more — ✅ **UNBLOCKED 2026-08-23**, the calculator
slice landed, so there is a real student surface to measure against. (Guessing
before it existed is what produced the wrong ruling.) Note the sheet work
already handled the <480px case; what is left is the DESKTOP default height on
a short laptop viewport.

## ~~verify-0036's behavioural matrix is a 3.5-hour-a-day flake on live~~ ✅ FIXED 2026-08-24

**Section E now ESTABLISHES its watermark instead of inheriting one** — the
idiom section G in the same file already used. Two lines, inside the
transaction the section already rolls back.

**What it was.** The roll's scope is `[analytics_rolled_boundary(), now()-5min)`.
E called `run_analytics_maintenance()` against whatever boundary the database
happened to carry. Live cron is `30 3 * * *` stamping `now()-5min`, and the
fixtures are dated `date_trunc('day', now()) - 1 day + 10h/20h/22h` — so at UTC
midnight the fixtures jumped a day forward and landed ahead of the boundary
(**passing**), and at 03:30 the cron re-stamped past them (**failing**, `got
0 / 0`) for the next 20.5 hours. Green ~15% of the day.

**Why that was worse than a permanent red:** "N green nights of a non-drifting
reconciliation pair" is a BLOCKING step before `prune_section_checks` may be
armed. A scheduler running inside the pass window would have produced N green
nights that meant nothing. ⚠ **Any green nights recorded before 2026-08-24 are
not evidence — the check could not distinguish a working rollup from a skipped
one outside 00:00–03:30 UTC.**

**Why not re-date the fixtures:** `v_d0/v_d1/v_d2` are chosen so 20:00 UTC is a
Chicago afternoon but an Auckland MORNING of the next date. That day-split IS
section D's subject and the reason the author's US/NZ timezone question has an
answer. Chasing the watermark with the instants would have destroyed it.

**Proven, not argued:**
- The live failure was REPRODUCED ON DEMAND locally by advancing the local
  watermark past the fixtures — the exact message, `expected 1 Chicago day /
  3 checks, got 0 / 0`.
- Mutation 1: remove the rewind under that advanced watermark → fails.
- Mutation 2: rewind to AFTER the fixtures (`v_d2 + 1h`) instead of before →
  fails. So the VALUE is load-bearing, not just the presence of the lines.
- **Proven on LIVE** by running section C with the watermark deliberately set
  to `now()` — the worst case — inside a rolled-back transaction: PASS E,
  PASS F, PASS G, then the designed `EXPECTED ROLLBACK`. A green live run in
  the old pass window would have proved nothing; this does.
- **Residue: none, on both databases.** Live afterwards: 0 checks, 0 rollup
  rows, 0 fabricated ledger rows, and the watermark byte-identical at
  `2026-08-23 03:25:00.100469+00`. The local simulation row was identified by
  `notes is null` and removed.

**Full suites after the fix: local 168/0, live 168/0.**

Also amended: the `v_d0/v_d1/v_d2` comment claimed the instants were "valid at
ANY runtime, year-round". That is true of the DAY KEYS and was never true of
their relationship to the watermark — two different properties, one comment,
read as promising both.

## The a11y GAP-2 row — ✅ WIDENED 2026-11-13 (the Tab budget had zero headroom; the extra stop's source is NOT identified)

**The blocker was never the bug — it was that nobody was watching.** The row
has flaked twice (run 31852826598, and locally 2026-08-22) and both times went
green again before anyone read the instrumentation, so it stayed unfixable for
weeks. `expect(reachedInput).toBe(true)` tells you `false` and nothing else.

**Fixed 2026-08-24:** the Tab walk now RECORDS where focus actually landed at
every step and puts the tail of that trail into the assertion message, so a
failure diagnoses itself — in CI, with nobody watching. Playwright keeps the
message in the report and the trace.

Verified by forcing a failure rather than waiting for one:

```
Error: Check must be reachable by Tab alone. Focus trail (last 12 stops):
  div#gk-answer-5 «interactive_graph»
  button «interactive_graph»
  ...
  div.viewer-graph__canvas «interactive_graph»
(25 stops walked, budget 117)
```

**✅ WIDENED 2026-11-13, and the hypothesis below was WRONG.** Logging a PASSING
run's trail showed the walk to Check takes exactly 93 stops against a budget
of 93: it always finished on its last allowed press. The budget ("focusable
elements + 40") undercounts real Tab stops (the interactive graph alone makes
~37), so one extra stop on a slow run failed it. Lazy mounting was not the
cause (`openWorksheet` already waits for every lazy type's marker). The bound
is now `3 × focusables + 40` (~2× headroom, still derived and finite); the
file passed 66/66 over three repeats. The trail logging stays. **Still open,
low priority:** WHICH stop is occasionally extra (some widget sometimes takes
one more Tab). If a student-facing keyboard bug is ever suspected there,
diff a passing trail against a long one; the headroom only stops the row
failing on it.

**⚡ SIGHTED 2026-11-13** (full local run of the chromium+student+sw+a11y
lanes, shell-size branch; 1 of 442 failed, the row passed 3/3 when re-run
alone against the same dist). The trail ended **`(93 stops walked, budget 93)`**:
the walk did not get lost, it RAN OUT OF BUDGET. Its last stops were
`number_line` button → 3× `data_plot` canvas → `math_block` math-field →
`fill_in_blank` input + 2 tray keys → `table` input + 2 tray keys → `table`
input. Hypothesis to test first: the budget is computed from the stops present
when the walk starts, and the lazy blocks (number_line, data_plot, math_block)
add stops after that under load, so a slow run is short of budget by exactly
the stops that mounted late. Next step: compute the budget after every lazy
block has mounted (or re-derive it inside the walk), then force a late mount
to confirm the row goes red without the fix.

**Was open until then:** one real sighting. The next flake is now self-documenting —
**read the failure message, do not re-run first.** A re-run is what destroyed
the evidence both previous times.

**Noticed in passing:** the trail is dominated by `interactive_graph` stops,
which is direct evidence for the separate "Canvas blocks add ~17 keyboard
stops" entry below — that entry can now be measured from any failing run of
this one rather than by hand.

## P8 boomerang — the multi-station duration datapoints (moved out of STATE 2026-08-24)

**P8 boomerang — still uncollected, deliberately.** The duration datapoints for a multi-station apply day were voided by construction for the 0027 run (two password resets, a pooler lockout, no Docker, an unplanned migration mid-station, a materially faster author across the run). **The slot stays open for the NEXT representative multi-station day.**

**Why it moved here:** a deliberately-open measurement slot is open work, not
current status. P8 ("review-time promises go on a tracked checklist with an
owner slice, never only in prose") is the policy that says so about itself.

## `answerFeedback: 'immediate'` — deferred out of the flow-modes slice (2026-08-24)

Filed by [activity-flow-modes.md](docs/design/activity-flow-modes.md) R3/T2.
The author ruled it in (Q1: "auto-check when the group is complete"); the eng
review's outside voice showed it cannot be built inside that slice, and the
author accepted the deferral. **The field stays in the schema; `on_check` is
the only live value**; the editor greys the option, the importer warns, and
`docs/markdown-import-format.md` says "reserved — not yet active".

**Three things it needs that do not exist**, and they are the design work, not
the implementation:

1. **A COMMIT SEAM.** All eleven input components write to the store per
   keystroke (`store.ts` setters); there is no blur/commit concept to hang
   "the completing item committed" on. Building one is a cross-cutting edit of
   every block. Ruling 4A already settled the semantics — fire on COMMIT,
   never on input — so the seam is what is missing, not the rule.
2. **A CLIENT-SIDE "answered".** Only the server scorers know what answered
   means and they disagree by kind (`grading/graphs.ts` wants "placed them
   *all*", and the client cannot know "all" because the sanitizer strips the
   expected count). An ordering left in served order never "has a value".
3. **A BOUNDED RE-FIRE RULE.** After one auto-check, does the next edit
   re-fire? Once = no feedback on corrections. Every commit = the row-per-edit
   cost the deferral exists to avoid. Nobody has designed the middle.

**Already settled for it, do not re-derive:** `immediate` + `locked` is REFUSED
at authoring (T1) — the server sees one check request either way and cannot
tell an auto-check from a deliberate press, so it could not treat them
differently even if we wanted it to. The importer refuses the combination
today and the editor cannot produce it.

**The expiry mechanism exists**: `scripts/tests/flow-field-readers.test.mjs`
asserts `answerFeedback` has NO reader under `packages/viewer/src`. The day
this slice starts, that guard goes red and names the three surfaces whose
"reserved" copy has to come down with it. **Do not delete the assertion to make
it pass — move the field into `MUST_BE_READ`.**

**Depends on:** the commit seam, which is its own cross-cutting slice.

## A teacher unlock for `locked` activities (2026-08-24, flow modes T3)

There is **no unlock in v1** — not for the student, not for the teacher. A
republish mints a new version and every student starts clean on it; that is
the only unlock there is, and it resets the whole class. The eng review named
this a P1-class gap and the author accepted shipping without it, on the
grounds that `locked` is wanted "sparingly". The copy is honest about it: the
button reads "Check and lock" and confirms with "You won't be able to change
your answers after this."

**The realistic first request is a single student**, not a class: someone
checked the wrong section, or a Chromebook froze mid-answer. Republishing to
fix one student is the wrong tool by two orders of magnitude.

**What it would take:** a teacher-side RPC that deletes (or supersedes) one
student's `section_checks` rows for one (version, section), which is the FIRST
teacher-facing write that destroys student work — so it belongs with the
check-prune's arming discipline, not beside it. ⚠ Read
`prune_section_checks`'s entry before designing this; it is the only other
thing in this repo that deletes student work, and its whole story is about how
a "disarmed" mechanism stops being disarmed.

**Owner slice:** teacher grading (the `section_checks`-bound entry near the
bottom of this file). **Depends on:** a ruling on whether an unlock deletes
the attempt or records a new one — the analytics rollup reads these rows, and
"deleted" and "superseded" are different facts to it.

## S9 left FIVE MORE ORPHAN CLASSES — **ALL FIVE FIXED** (drift audit §9)

⚠ *Header corrected 2026-08-25: it read "FOUR FIXED, ONE OPEN" after item 5 was
fixed 2026-08-24 — the item was ticked and the tally was not. What IS still open
is the "Minor, same class" list at the foot of this entry, which nothing has ever
closed. A tally maintained separately from the items it counts will drift; the
ticks are the truth.*

The 2026-08-22 full audit swept **every** field in `packages/schema/src` (~180)
against the viewer's rendering set and the grading server. Everything below has
an editor control, an importer key, or a present-tense schema comment — and NO
student-facing consumer. **One cause for all five: the implementation lived in
`packages/renderer` / the published-page runtime and died at S9 Drop 4
(2026-08-14), while the declarations, the editor knobs and the design docs'
"✅ live" statuses survived.** The S9 claims-grep (P5) walked the renderer's
guards; it never walked the schema's comments or the editor's controls.

**Each needs a ruling — wire it (with a guard bound to rendered output) or
delete it end to end (schema + editor control + importer key + doc).** Ranked by
what reaches paper/screen as CONTENT LOSS first:

1. ~~**Choice and item figures never render**~~ — ✅ **FIXED 2026-08-22** (`b8c5fac` + `900fe51`): [choice-figures-and-nested-lists.md](docs/design/choice-figures-and-nested-lists.md) — `MultipleChoiceOption.image`/`.graph`,
   `MatchingItem.image`/`.graph`, `MatchingTarget.image`/`.graph`
   (`multiple-choice.ts:63-64`, `matching.ts:42-51`). The editor authors them
   (`MultipleChoiceView.tsx`), the importer accepts `graph: <spec>` and a
   per-choice `![alt](url)` (`markdownToTiptap.ts` ~1542), and
   `MultipleChoice.tsx`/`Matching.tsx` render only `.content`. A "which graph
   shows…" question publishes with blank choices, on screen AND on paper. No
   viewer fixture carries one, so no test could notice. **Print-affecting.**
2. ~~**Nested lists drop their children**~~ — ✅ **FIXED 2026-08-22**, same doc — `ListItem.children` (`list.ts:25`;
   also `DefinitionListItem.children`). `serialize.ts` emits them from Tiptap's
   native nesting; `BulletList.tsx`/`OrderedList.tsx` map `items[].content`
   only. Any indented sub-list a teacher types is flattened for students.
   **Print-affecting.**
3. ~~**The interactive-graph feedback knobs are inert end to end**~~ ✅
   **RESOLVED 2026-08-25** — `partialCredit` DELETED; `mistakeFeedback` +
   `builtinFeedback` WIRED in `server/grading/graphs.ts` (`selectGraphMistake`),
   which makes `graph-kit/src/mistakes.ts` production-reachable for the first
   time. The paragraph below is the 2026-08-22 finding, kept as the record of
   what was wrong; **every present-tense claim in it is now false.** One
   deliberate exception: the builtin classifier TEXT is still unwired (X3 —
   student-visible nudges need their own UX pass), so `builtinFeedback` remains
   authored-but-unread until that slice. Original finding:
   `partialCredit`, `builtinFeedback`, graph-level `mistakeFeedback`
   (`interactive-graph.ts:237-260`, all described in the present tense). The
   registry strips them for students, `server/grading/graphs.ts` reads neither,
   and `scoreGraphBlock` returns a boolean. The only readers are graph-kit's
   `runtime.ts` (the dead data-attribute contract — `attachGraphRuntime` has no
   caller outside graph-kit) and a client-side check path the viewer never
   invokes, which makes `graph-kit/src/mistakes.ts` (the classifier catalogue)
   production-unreachable. `GraphSettings.tsx` still exposes all of it.
   Contrast: BLANK-level `mistakeFeedback` IS live (`grading/blanks.ts`).
4. ~~**The student calculator no longer exists**~~ — ✅ **FIXED 2026-08-23**:
   [floating-tool-cluster.md](docs/design/floating-tool-cluster.md) (plan +
   AS-BUILT). `ActivityDocument.calculator` (`document.ts:305-347`) is read by
   `ToolCluster` in the viewer, mounted from `StudentViewer` (never from
   `ViewerContainer`, so it cannot leak into the print preview). The perf
   question this entry flagged resolved as a non-issue: summon is on CLICK, so
   a student who never opens it pays 0 bytes, and no budget row moved. The
   FEATURE SCOPE behind the wiring was ruled first — DECISIONS.md → "Calculator
   feature scope" (intersections/intercepts OUT; cross-row definitions MINIMUM
   only, shipped as T11).
5. ~~**Section checkpoints and the activity flow modes**~~ — ✅ **FIXED
   2026-08-24**: [activity-flow-modes.md](docs/design/activity-flow-modes.md)
   (plan + AS BUILT). `isCheckpoint` and `submissionMode` drive the check
   GROUPS and the server-enforced lock (migration 0040); `activityType` is a
   printed + on-screen label; `revisionMode` and `gradingMode` were DELETED
   end to end. `answerFeedback` stays declared but deliberately unread —
   `immediate` is deferred to its own slice (its entry is below), and
   `scripts/tests/flow-field-readers.test.mjs` fails if that deferral ever
   ends silently. **That guard is the one this entry asked for**, scoped to
   the flow fields by name rather than to every schema field (a whole-schema
   version would go red on `skills`, which is legitimately editor-only, and
   the fix for that is a skip list — forbidden by the data-map precedent).

**Minor, same class:** `ShortAnswerBlock.placeholder` (`free-response.ts:101` —
`Essay.tsx` and `SelfExplanation.tsx` honour theirs, `ShortAnswer.tsx` does not);
`RubricCriterion.description` (written by `RubricEditor.tsx`, read by neither
`ReleasedFeedbackCard.tsx` nor the teacher grading surface);
`inlineBlankSecrets` registry key (declared on 4 entries, `sanitize.ts` strips
blank secrets recursively regardless — over-strip, safe direction, guarded only
declaration-to-declaration in `registry.test.ts`).

**Comment claims with no code beside them** (fix with the ruling they belong
to): `registry.ts:37-38` + `FillInBlank.tsx:11` say `hint` survives
sanitization as "a pre-check affordance the student may open" — nothing in the
viewer reads `blank.hint` pre-check (not a leak; the stated reason is fiction);
`document.ts:81-85` "the runtime defaults a missing answerFeedback to
'immediate'"; `graph-kit/src/index.ts:7,75,98,126,261` and `inline.ts:328`
cite published pages / the runtime sidecar / `RUNTIME.md`.

**The guard this entry asked for now exists, PARTLY** —
`scripts/tests/flow-field-readers.test.mjs`, written with item 5. It covers the
FLOW fields, not every schema field, and the scoping is deliberate: a
whole-schema version goes red on `skills` (legitimately editor-and-catalog-only)
on day one, and the only way to keep it green is a skip list — which the
data-map precedent forbids, because the list becomes the thing people edit
instead of the code. ⚠ **So item 3 and the "Minor, same class" fields below are
still guarded by NOTHING but this list.** Extending the guard to them means
naming their scope the same way, one ruling at a time.

**Depends on:** ~~author rulings per item (wire / delete)~~ **RULED 2026-08-24**
(DECISIONS.md → "The last orphan classes"): item 3 splits —
`mistakeFeedback` + `builtinFeedback` are WIRE, implemented inside the
misconception arc (wishlist #1, one design pass covers both);
`partialCredit` is DELETE. The "Minor, same class" fields and the comment
claims still want their own small rulings.

## ~~TWO MORE ORPHAN FIELDS — `hasConfidenceRating` and `allowTargetReuse`~~ ✅ DELETED 2026-08-25 (`8e2a1f3`)

Found by the drift audit's §9 sweep run across **every** schema field rather
than only the new ones. Same class as the `number` override below, and the same
question: **wire it or delete it.**

**RULED 2026-08-24 (DECISIONS.md → "The last orphan classes"): DELETE, both,
end-to-end** — schema fields, editor controls, the wire's confidence slot, and
every comment citing them (P5). Execution folds into the misconception arc's
schema commit (or a small slice ahead of it) so one bundle-regen +
`get-activity` redeploy covers everything.

✅ **DONE 2026-08-25** — both deleted end to end in `8e2a1f3` (schema ×7 block
types, the editor's toggle and reuse field, `submission.ts`'s confidence slot
and `ConfidenceLevel`, serialize both directions, the importer's `confidence`
and `reuse` fence options, seeds, e2e). Deletion-pinning tests assert the keys
are STRIPPED rather than merely absent, so an old stored document still parses.
⚠ One thing the 2026-08-22 finding understated: `allowTargetReuse` was NOT
inert — the editor's MatchingView and serialize enforced one-to-one when it was
off, a promise the student surface never kept. Many-to-one is now always
allowed, everywhere.

**1. `hasConfidenceRating` — on SEVEN block types, with nothing anywhere that
renders it.** The schema describes it in the present tense ("students see a
3-point confidence selector (unsure / think_so / certain) … before checking"),
and `submission.ts`'s wire still carries a per-blank confidence. The
implementation was the RENDERER's and died at S9 Drop 4.

⚠ **The repo already half-knows this.** `printExpectations.ts:728` records that
eng review A10 (2026-08-06) deleted the `structure/section-confidence` print row
because "the viewer has no section-confidence feature — the string 'confidence'
appears nowhere in viewer source outside this file". That review removed the
print assertion and left the seven schema fields, the editor's settings control,
and the wire standing. Whichever way this goes, it should go all the way this
time.

**2. `allowTargetReuse` (matching) — inert in both directions.** The viewer's
Matching component never restricts docking a target twice, and the grader never
reads the flag (the key is `itemId → targetId`, so many-to-one already scores
correctly). So `true` enables nothing and `false` forbids nothing. Off by
default and the permissive behaviour is the safe one, which is why it has cost
nothing — but it is an authored knob that does not do what it says.

**Not orphans, checked and cleared in the same sweep:** `tickStep`, `binWidth`,
`minorTicksPerStep`, `snapToTick`, `maxFrequency`, `correctVertices`,
`minOverlap` (all consumed by graph-kit and/or the grading server — my first
pass flagged them only because the sweep's directory list omitted those
packages), and block-level `skills`, whose schema comment declares the deferral
honestly rather than implying a consumer.

## Editor open remainders (moved out of STATE 2026-08-22)

Pre-rewrite deferrals that lived only in STATE's "completed arc" section —
which is replaced every session, so they were one rewrite from vanishing.
Roughly priority-ordered; none gates anything.

1. **Focus mode** — needs a caret-tracking ProseMirror plugin; off-by-default,
   wants its own design + eng pass.
2. **Input-parity / a11y touch pass** — touch needs a real device; `/` covers
   the keyboard floor today. (Related: the canvas-blocks tab-stop entry below.)
3. **Slice 6.5 smart-defaults** — net-new unvalidated heuristics; own spike.
4. **⌘⇧↑/↓ keyboard-reorder settle** — snap-motion follow-up (debounce design).
   Also filed separately below as its own entry.
5. **Chip open:** the slash menu dies under synthetic keyboard input once a
   query char follows `/` — humans unaffected, so this is a test-harness
   hazard rather than a user bug. **Papercut:** the gutter "+" can overlap the
   drag grip's lower half on a short block.

## Image crop — the viewer does not honour it in the body OR in definitions (drift audit 2026-10-07)

**Two findings, one mechanism; FILED, not fixed** (each needs a browser lane to guard against rendered output, which the audit could not run).

1. **Definition images (§9 orphan, print-affecting).** `DefinitionImageBlock` (and `DefinitionMathBlock`) in `packages/schema/src/inline.ts` carry `crop`, `srcAspect` and `width`/`align`; the definition dialog mounts the full Image extension, so teachers can set them and `serialize.ts` stores them. The ONE renderer for definition content, `GlossaryBlock` in `packages/viewer/src/print/DefinitionGlossary.tsx`, emits a bare `<img src alt>` and passes only `latex` for math — so the on-screen popover, the glossary dialog and the printed appendix all show the UNCROPPED figure at full width. `docs/design/definition-rich-content.md` (lines ~30, 92, 271) still promises otherwise (not edited; annotate when fixed).
2. **Body images, suspected.** `blocks/Image.tsx` implements a crop as an inline `width: (100/crop.w)%` plus negative margins inside an `overflow:hidden` window, but `.viewer-image__img { max-width: 100% }` (screen, `viewer.css` ~602, and the print rule ~2200) caps that width. Reduced model in Chromium 2026-10-07: a `width:200%` image inside a 400px window under `max-width:100%` renders at **400px**, not 800, so the window shows a shifted, uncropped image. Not yet confirmed on a real cropped activity — do that first (`/a/:id` with a cropped image, screen and print preview).

**Likely fix:** one shared crop helper used by both renderers, plus `max-width: none` on the cropped `<img>` inside the window. **Guard:** an e2e row asserting the cropped image's computed width exceeds its window (screen and print), mutation-tested by removing the `max-width` override. Also: `blocks/Image.tsx` emits `data-align` that no CSS selects (alignment comes from `data-block-align`), and `FreeResponseAnswerKey.tsx` tells the teacher to "mark it against the rubric" on a printed key that never prints the rubric.

**Trigger:** now for (2) if confirmed (student-visible); (1) the first catalogue definition carrying a cropped figure.

## A general walk-descent guard for nested-content blocks

**What:** A fixture-driven guard asserting that every registered block type's authored in-band ids
(blank tokens, math gaps) equal what the four walks actually return — the general form of the
table-specific quartet in [table-block.md](docs/design/table-block.md) §7 (Q1–Q3).

**Why:** `looksLikeBlockArray` ([blockIndex.ts:107](packages/viewer/src/container/blockIndex.ts))
descends into nested content only while the nested records DON'T carry both an `id` and a `type`.
Give a future block's sub-records a `type` and three of the four walks silently skip it: the
sanitizer still strips (it never stops), so nothing leaks — the answer is simply **never graded**.
`walk.ts`'s header calls that "the worst kind" of failure. The table arc pins its own case; nothing
pins the next one, and PDF import plus any grouped-question type will both meet this.

**Pros:** turns a silent tripwire into a build failure, once, for every future type.
**Cons:** the general version needs a real fixture-roster harness — more than a one-line assertion.

**Where to start:** the table quartet, once Slice 1 lands — it is this guard's worked example.
Then generalize over `registeredBlockTypes` × the authored fixtures.

**Depends on:** the table block's Slice 1.

## ✅ RENDER DONE 2026-08-21 — the two dead print fields now reach paper; the IMPORT SYNTAX is what remains

**✅ The render half shipped.** `blockStyle` emits `--print-work-space` on the block wrapper, and
`ViewerContainer` emits `data-grid-lines="true"` on a row whose tri-state resolves on. Four e2e specs
run green in a real browser (per-problem override with its non-vacuity pair, ruled `on`, ruled
`inherit`, and the unruled negative). **No print baselines moved** — verified rather than assumed: no
fixture authors either field, so both features are inert on every baseline.

**⏭ WHAT REMAINS: the import syntax, and it has an open design fork.** `work:` is a clean fence key
for ```mc / ```match / ```order — but **`fill_in_blank` has no fence.** It is produced by a `{{…}}`
inside a paragraph, so there is nowhere to hang a key, and it is the most common numbered problem on
a worksheet. Shipping `work:` on three of the four types would give the format a confusing contract
("works everywhere except the one you use most"). Candidate shapes, none chosen:
(a) a trailing `work: 4` line that attaches to the PREVIOUS block — a new grammar concept the format
does not have; (b) an inline suffix in the blank spec — wrong scope, since workSpace is a block
property and a paragraph can hold several blanks; (c) leave fill_in_blank to the activity-level ⚙
default and document the asymmetry. **Decide before building.**

The ```columns `ruled` option is independent and has no fork — it can ship on its own.

**⚠ AND A NAMING TRAP WORTH READING BEFORE PROMISING THIS TO ANYONE: `gridLines` is not ruled
writing lines.** It draws a BOX with dividers between cells — "boxed regions to write in or cut out
on paper", in the retired renderer's own words. Notebook-style horizontal lines to write ON do not
exist anywhere in this codebase. If that is what someone asked for, it is a separate (small) print
treatment — most likely a repeating gradient over the reserved work space — and it needs its own
authored option, which means a schema change and the usual bundle regeneration.

**The evidence, all verified 2026-08-21 by reading the render path:**
- **`workSpace` per block** — declared on `fill-in-blank.ts:43`, `ordering.ts:44`, `matching.ts:77`
  and `multiple-choice.ts`. The print CSS at
  [viewer.css:1234](packages/viewer/src/styles/viewer.css) *says* "A single problem can override the
  work space with its own value; that is ordinary custom-property inheritance, not a special case."
  **Nothing in `blocks/` or `registry/` ever sets `--print-work-space` on a block.** The comment
  describes behaviour that does not exist (policy P11 — a comment asserting coverage is a claim).
  What DOES render: the activity-level `print.workSpace` default, and `Column.minHeight`.
- **`gridLines` per row** — `Row.gridLines` (layout.ts:64), read by the editor Toolbar and
  round-tripped by serialize. `ViewerContainer.tsx:346` emits `data-row-id`, `data-column-count` and
  a grid style **and no grid-lines attribute**; no CSS anywhere resolves it. The importer hardcodes
  `'inherit'` at four sites, so nothing could set it anyway.

**Why this keeps happening — the generalisable part.** Both implementations were the renderer's, and
died with `packages/renderer` at S9 Drop 4. The schema field and the editor control survived, so the
contract still reads as honoured. This is the **third** instance this month: `numbered` (fixed by the
viewer-numbering slice), `LABELED_BLOCK_TYPES`, and now these two. **When a package is deleted, its
surviving DECLARATIONS need a consumer audit** — and the guard must bind to OUTPUT, because a guard
comparing two declarations outlives the implementation.

**What it needs (why it is a slice, not a task):**
1. Viewer: set `--print-work-space` on the block wrapper when a block authors `workSpace` — the same
   shared wrapper the numbering slice used, so it is declared once rather than per type.
2. Viewer: emit a row grid-lines attribute + print CSS resolving `'inherit'` against
   `meta.print.gridLines`, `'on'`/`'off'` overriding.
3. `printExpectations` rows bound to computed style for both. Note `structure/reserved-work-space`
   already EXISTS as a bare `{id, rule}` with no `expect` — it is a rule with no test, which is how
   this stayed invisible.
4. **Print baselines will move** — a Linux regeneration author station (the V7 precedent).
5. THEN the import syntax (a `work:` key on the problem fences, a `ruled` option on ```columns).

**Do not ship the import syntax first.** A fence key feeding a field nothing renders is exactly the
trap this entry documents.

**Cost note:** no schema change (both fields exist), so **no bundle regeneration and no Edge Function
deploy** — sanitize is a strip-list, not an allowlist, so both fields already survive to the student
surface untouched. It ships via Pages like any SPA change.

**Depends on:** nothing. Surfaced while scoping the print-gap feedback (2026-08-21); the import-syntax
half was the original ask and is blocked on steps 1–3.

## Page breaks and keep-together (author feedback #2, 2026-08-21)

**What:** No import syntax and no per-instance control to force a page break or
hold a block together. You cannot put the exit ticket / DoL on its own printed
page, or stop a worked example splitting across a fold. `{checkpoint}` is a
SECTION break, not a page break.

**Already investigated (2026-08-21) so the next session does not re-derive it:**
- `Section` is `{ id, title, isCheckpoint, rows }` (`schema/src/document.ts:35`).
  **`pageBreak: boolean` is a natural sibling to `isCheckpoint`.**
- `.viewer-section` already carries an explicit `break-before: auto` with the
  comment *"explicit: flow naturally, never force a page"* (`viewer.css`) — the
  one line to flip.
- The import syntax extends an EXISTING parser feature: the `{checkpoint}`
  heading tag becomes `## Title {checkpoint, pagebreak}`.
- **Keep-together is mostly already there** — `break-inside: avoid` is declared
  per block type on the registry's PrintSpec and asserted by
  `printExpectations`'s `spec/break-inside` row. What is missing is a
  per-INSTANCE override, which may not be wanted at all.

**Cost:** a schema change, so **both server bundles regenerate and a
`get-activity` redeploy is owed** — and note the subtle one: zod `.object()`
STRIPS unknown keys, so a published document carrying `pageBreak` would LOSE it
on the read path until the new function is live. That is the migration-before-
deploy rule wearing a different hat.

**Also needs:** a `structure/page-break` roster entry + e2e (the roster
cross-check refuses a declared id with no spec), and print baselines may move.

## Per-term definition printing (author feedback #6, 2026-08-21)

**What:** The only print path for `[[term]]` pop-ups is the ACTIVITY-WIDE
`printDefinitionGlossary` toggle — an end-of-worksheet appendix, all or nothing.
There is no way to author one term to print inline, or as a margin note. Since
the vocabulary work has the author marking every term, a per-term or margin
option would matter.

**Already investigated (2026-08-21):** `print.printDefinitionGlossary` is a bare
boolean on `PrintConfig`, rendered by `viewer/src/print/DefinitionGlossary.tsx`
and gated in `ViewerContainer.tsx:416`. Definition popovers are `display:none`
in print, which is why the appendix exists at all.

**Why this one wants a DESIGN PASS before an eng review, unlike page breaks:**
"margin note" is a real layout question on a two-column-capable worksheet, not a
boolean. Where does the margin come from — the `@page` margin (currently
0.5in and author-configurable), a reserved gutter, or a footnote-style block at
the section end? Each answers a different pedagogical need, and the cheapest
version (inline expansion on first use) may cover most of it.

**Depends on:** nothing. Both of these were ranked Tier 2 in the 2026-08-21
print-gap triage — a small schema field plus CSS plus import syntax.

## The print baselines' 1% tolerance may be absorbing real layout changes (2026-08-20)

**What:** `print-baselines.e2e.ts` compares with `maxDiffPixelRatio: 0.01`. On a 992-px-wide
snapshot that is roughly ten thousand pixels of slack — enough, apparently, to absorb a 40px number
gutter on a sparse block.

**The evidence:** the viewer-numbering slice put a number on twelve block types. Regenerating the
baselines changed **three** images (`fill_in_blank`, `problem`, `ordering`). The other nine came back
byte-identical, twice, from two independent CI runs. Yet the number demonstrably renders on that
exact route: the DOM assertion added to that suite passes 22/22 in CI, and `numbering/prints` passes
on the variant route. So the render is right and the images did not move.

**Why that matters:** a baseline is supposed to catch what the written rules do not name — "a
collapsed margin, an overlapping figure, a heading that lost its weight" (the suite's own words). If
a 40px structural change can pass under the threshold, the suite is less sensitive than it reads,
and the failure mode is silent: it goes on passing while the page drifts.

**Worth checking first (cheap, and it may dissolve the item):** run the generate job with
`--update-snapshots=all` so the artifact contains CI's ACTUAL render for every type, rather than the
checked-out file for the ones judged unchanged. That is the one observation this investigation never
managed to make — every artifact so far returns the committed image for unchanged files, so nobody
has actually SEEN what Linux draws for `multiple_choice`. If those renders do contain numbers, the
tolerance is the culprit and lowering it (or asserting per-block geometry) is the fix.

**Depends on:** nothing. Not urgent — numbering itself is guarded by two DOM assertions that no
tolerance can absorb, which is why the slice shipped without resolving this.

## `data-block-type` is emitted TWICE per block, and it keeps costing time (2026-08-20)

**What:** the container's wrapper ([ViewerContainer.tsx:456](packages/viewer/src/container/ViewerContainer.tsx))
and most block components' own roots BOTH carry `data-block-type`. `[data-block-type="X"]` therefore
matches two nested elements, and "the block" is ambiguous in every selector built on it.

**Why record it rather than tolerate it:** it cost time four separate times in one session. The print
harness already carries a paragraph explaining that BLOCK_ROOT is ambiguous "by construction" and
tries every candidate; a live browser check for a nested-gutter leak matched the wrapper and briefly
looked like a real bug; and the new `numbering/prints` rule failed on its first run purely because
variant scoping targets the component root (which carries `data-variant`) while the number lives on
the wrapper. Each was resolved in minutes — which is the point. It is a recurring tax, not a one-off.

**Options:** (a) drop the attribute from component roots and let the wrapper own it — smallest
change, but touches every component and the many selectors assuming the inner one; (b) give the
wrapper a distinct `data-block-wrapper` and narrow existing selectors deliberately; (c) leave it and
keep paying, which is defensible since the harness already compensates and nothing is broken.

**Depends on:** nothing, but it wants a quiet slice — the print gate, the a11y lane and several
component tests all select on this attribute, so the blast radius is wide even though the change is
shallow.

## The `number` override is an ORPHAN FIELD — wire it or delete it (eng review D9, 2026-08-20)

**What:** `number: z.number().int().positive().optional()` sits on 8 block schemas
([fill-in-blank.ts:38](packages/schema/src/blocks/fill-in-blank.ts) + 7 others) and **nothing writes it.**
Decide whether to wire it end to end or remove it.

**The evidence, all verified 2026-08-20:**
- The dead renderer honoured it — `const num = block.number ?? ctx.problemNumber;`
- **The editor's walk ignores it** — `problemNumberAt` returns a running count and never reads
  `node.attrs.number`. So the two surviving surfaces already disagreed.
- `serialize.ts` emits it in neither direction; there is no editor control and no importer key.
  **No document currently in the database can carry it.**

**The unresolved sub-question, which is the reason this is not a five-minute job:** what does a manual
number do to the questions AFTER it? The renderer relabelled one question and let the count carry on
underneath (`number: 12` on question 1 yields a sheet reading 12, 2, 3, 4 — self-contradicting). The
alternative is that it restarts the count (12, 13, 14), which is the only semantics that serves the
real use case: **continuity across the ~150-activity catalogue**, where activity 2 should carry on
from where activity 1 stopped. Deleting the field instead is a schema change with the usual
unconditional bundle regeneration.

**Depends on:** nothing. Cut from the viewer numbering slice at D5 so the slice could ship without
adopting an authoring feature nobody had asked for.

## The document walk is duplicated FIVE times — extract `forEachTopLevelBlock` (eng review D10, 2026-08-20)

**What:** The same 4-deep `sections → rows → columns → blocks` loop is written by hand in:
[blockIndex.ts:189](packages/viewer/src/container/blockIndex.ts),
[answer-key/extract.ts:198](packages/viewer/src/answer-key/extract.ts),
[print/printShuffle.ts:90](packages/viewer/src/print/printShuffle.ts),
[sanitize/sanitize.ts:356](packages/viewer/src/sanitize/sanitize.ts), and now
`numbering/numbering.ts`. `census.ts`, `server/grading/walk.ts` and `servedOrder.ts` touch `.rows` too.

**Why it waited:** one of those call sites is **the sanitizer** — the module that keeps answer keys
away from students. Extracting a shared iterator drags the leak suites and both server bundles into
whatever slice does it, which is a poor trade for saving four lines of `for`. The numbering slice
deliberately wrote the fifth copy rather than take that blast radius (D6).

**How to do it when it is worth doing:** its own structural commit with nothing else in flight —
never structural and behavioural change in the same breath. Extract, migrate all callers, re-run the
leak suites, regenerate both bundles, verify `SANITIZER_REV` is unmoved.

**Depends on:** a quiet moment with no schema change in flight.

## Canvas blocks add ~17 keyboard stops — Check sits 76 tabs in (S9 Drop 5 follow-up)

**What:** On the fixture worksheet (every block type, all lazy blocks mounted), a
student tabbing from the top of the document reaches the first blank at stop 3 and
the section's **Check** button at stop **76**. The canvas blocks contribute ~17 of
those: 12 `viewer-graph__canvas` + 3 `viewer-data-plot__canvas` + 2
`viewer-number-line__canvas`, and JSXGraph adds further focusable descendants.

**Why it is only a finding, not a bug:** every one of those stops has an accessible
name, so it is not a WCAG violation and axe is clean — the a11y lane passes. It is a
UX question, not a conformance one.

**Why it was invisible until now:** the a11y lane's axe scan ran against the
PRE-mount DOM (the lazy tier renders nothing at all until its chunk resolves), so
nobody had ever measured the mounted tab order. Made deterministic 2026-08-14; the
measurement above is from that mounted state.

**The actual question when this is picked up:** how should a canvas block expose its
handles to the keyboard? Options run from a single roving-tabindex entry point per
board (one stop, arrow keys within) to a skip-link past the canvas. That is a design
pass, deliberately NOT smuggled into a CI-green commit (author-ruled 2026-08-14).

**Watch item:** `e2e/a11y/student-surfaces.e2e.ts` derives its Tab budget from the
page's focusable count, so adding block types will not silently re-fail the row —
but a large jump in that count is the signal this got worse.

## Settle on ⌘⇧↑/↓ keyboard reorder (debounced)

**What:** Tag `BlockReorderShortcuts` (⌘⇧↑/↓) into the stage-6 SettleMotion flow with a
debounce, so a keyboard-moved block settles at its FINAL resting position only.

**Why:** Stage 6's settle is meta-tag opt-in (eng-review ruling T2-1, 2026-07-21), and the
keyboard reorder chord was deliberately left untagged: each keypress is a delete+insert, so
holding the chord to walk a block five slots would fire five back-to-back settles (a
strobe). Untagged is the safe v1 default — but it means keyboard-first users get no
placement confirmation while mouse users (drag) and inserters do. Parity gap.

**The design problem:** "animate only the final position" needs stopped-moving detection —
e.g. a trailing debounce (~250ms after the last reorder transaction for the same block,
apply the settle decoration), or animate on chord keyup. Neither is trivial inside a PM
plugin; that's why it was split out rather than built into stage 6.

**Depends on:** stage 6's SettleMotion extension landing first (the meta contract +
`block-settle-move` keyframe it would reuse).

**Where to start:** `packages/app/src/editor/extensions/BlockReorderShortcuts.ts` (the
chord commands) + the SettleMotion plugin's meta contract. The move keyframe
(`block-settle-move`, bounce-only, no opacity dip) already exists by then.

**Context:** surfaced by /plan-eng-review's outside-voice pass on 2026-07-21 while
reviewing the stage-6 snap-motion plan (finding 4: the reorder chord has the same
transaction signature as a drag move).

## Doc-level seam zones between multi-column rows

**What:** A second insert-zone kind at the DOC level covering the horizontal gap between
two adjacent multi-column rows (or a multi-col row and a sectionBreak), inserting a fresh
1-col row at that position.

**Why:** The shipped insert-zones seam model (eng-review ruling 2A, 2026-07-23) is
column-interior only — a strip above every block inside a column plus one at each column's
end. That covers every gap EXCEPT multi-col-row ↔ multi-col-row adjacency, which stays
grip-menu-only ("Add row below"). Deliberate: one zone kind keeps the mental model pure
("this strip = a block lands here, into this column"); doc-level zones would put a
second, different landing semantic (new row) behind an identical-looking strip.

**Pros:** closes the last insert-affordance coverage hole. **Cons:** dual semantics in
one UI — the exact ambiguity 2A was chosen to avoid; needs a visual differentiator.

**Depends on:** the v1 insert zones shipping first; real dogfooding or teacher feedback
actually hitting the gap (rare layout).

**Where to start:** the InsertZones extension's `insertZonePositions` helper
(`packages/app/src/editor/strictGrid.ts`) — doc-level positions are the ones it
deliberately does not emit; `StrictGridNormalize` re-coalesce rules decide what a
doc-level insert normalizes into.

**Context:** surfaced by /plan-eng-review on 2026-07-23 while reviewing the persistent
insert-zones feature (issue 2 / ruling 2A).

## Batched staleness-status RPC (`get_branch_source_statuses(uuid[])`)

**What:** A batch variant of Drop 2′'s `get_branch_source_status(branch_id)` so the
Activities/library view resolves every branched card's staleness in one round-trip.

**Why:** v1 ships the per-card RPC — a deliberate N+1 accepted because branch counts are
single-digit (eng-review ruling D10, 2026-07-24). The batch variant is additive (no surface
break) and only earns its keep at scale.

**Trigger:** any user's branch count passes ~15, or library render is measurably slow.

**Where to start:** the `get_branch_source_status` definer RPC in the Drop 2′ migration —
same owner-only gating, `= any(p_ids)` + per-row degradation instead of a single lookup.

**Context:** surfaced by /plan-eng-review on 2026-07-24 (Activity Bank arc, performance
review finding 4-1).

## Orphaned-image garbage collection (activity-images bucket)

**What:** A cleanup job that diffs `activity-images` Storage objects against the image `src`s
actually referenced in activity documents and deletes the unreferenced ones.

**Why:** The bucket has no DELETE path by design (0019: INSERT-only policy), so every replaced or
abandoned upload lives in a public bucket forever. Same residue the R2 era had — but Storage
counts against Supabase's 1GB free-tier quota, which R2's 10GB never made anyone think about.
A slow clock, but a real one.

**Cons / why not now:** Needs real design — image refs live inside JSONB in BOTH
`activities.draft_content` AND `activity_versions.content`, and until the S9 cutover, old
published R2 pages also reference uploads. A naive GC deletes images that published pages still
show.

**Depends on:** S9 cutover (single source of truth for references). Service-role side (the only
role that can delete).

**Context:** surfaced by /plan-eng-review 2026-07-31 (direct-to-Storage upload review, TODO ask 1).

## Upload progress indicator (blocked on a policy-design amendment)

**What:** A progress bar during image upload in the editor popovers (ImageEditPopover,
DefinitionEditPopover).

**Why:** Visible-state UX for large images (repo UX priority: visible state indicators). The
10MB cap keeps uploads short on school networks, so this is polish, not pain.

**⚠️ The trap this entry exists to disarm:** this is NOT a UI-only task. supabase-js's standard
`upload()` has no progress callback; progress requires the TUS resumable protocol, and TUS needs
UPDATE (and possibly SELECT) policies on `activity-images` that 0019 deliberately omits — the
absence of an UPDATE policy is what makes objects overwrite-proof today (DECISIONS.md →
"Direct-to-Storage image upload"). Whoever picks this up is amending the bucket's security
posture first and adding a progress bar second.

**Context:** surfaced by /plan-eng-review 2026-07-31 (outside-voice finding 7, TODO ask 2).

## Teacher grading bound to `section_checks` (the S4 deferral's owner)

**What:** Make student free-text captured by the viewer's check flow gradable by a teacher, and
readable back by the student. Four pieces: (1) how `grades` keys onto checks — a nullable
`check_id` with an exactly-one-of constraint against the existing `submission_id`, or a
checks-native grading table; (2) the **attempts-vs-latest-response decision**; (3)
`get_my_released_feedback(activity_id)`; (4) the dashboard UI binding.

**Why:** S4 records every check into `section_checks` (responses + verdicts + feedback shown),
so free-text answers are CAPTURED — but nothing can grade them and
`CheckService.fetchReleasedFeedback` honestly returns `graded:false` until this lands. The
student-facing "Recorded ✓ — your teacher will review" copy stays true only because this slice
is scheduled. It must land before any real classroom use of the viewer.

**⚠️ Why it was deliberately CUT from S4** (eng review 2026-08-01, cross-model tension T2): a
`unique(check_id, block_id)` written during S4 would have frozen the attempts-vs-latest question
BEFORE the UX that answers it. Under a formative check loop a student produces MANY
`section_checks` rows per section, each re-snapshotting their free text. Does the teacher grade
an attempt, or the latest response per block? That is a grading-UX question, and deciding it
with the UI in front of you is the whole point of the deferral. Freezing the FK first buys a
second migration.

**Second open question the deferral inherits:** released feedback is keyed by BLOCK id, but a
republish mints all-new block ids (the same premise that made S4 grade the served version).
Feedback graded against version N is unrenderable by a client viewing version N+1. The
version-pinning insight was applied to grading and not yet to readback.

**Depends on:** S4 shipping `section_checks` (migration 0020) — DONE 2026-08-01, so this is unblocked.

**⏸ Deliberately parked (author, 2026-08-01): NOT pressing, because there are no
teachers using the system yet.** That is the whole reason it can wait — the
captured free text is accumulating safely in `section_checks.responses` and
nothing is being lost. What changes the urgency is the first real teacher: at
that moment "Recorded ✓ — your teacher will review" becomes a promise the
product cannot keep, and this slice is what keeps it.

**⚠ S9 amendment (2026-08-12, eng review OV-5/OV-6):** the S9 cutover plan
([s9-cutover.md](docs/design/s9-cutover.md) D-6) RETIRES the Phase 2.6 surface this
entry would have re-pointed: the Submissions dashboard route is deleted, `grades`
rows are wiped with the anonymous-wire test data, and `get-feedback` is deleted —
**and was discovered to have NEVER worked** (every success return passed its
arguments to `jsonResponse` swapped, so the body served was the literal `200`;
released feedback never reached a published page). Consequence for pickup: this
slice rebuilds against `section_checks` with NO working reference implementation —
do not port `get-feedback`'s "behavior"; there is none. The Phase 2.6 rubric UI
components remain in git history for salvage.

**Where to start:** `supabase/migrations/0010_grades.sql` (the `submission_id`-keyed table +
`can_grade_submission` helper + the dual-path RLS precedent already written for the assignment
world), and the Phase 2.6 teacher grading UI (side-by-side + Needs-grading filter) that will be
re-pointed.

**Context:** surfaced by /plan-eng-review 2026-08-01 (S4 review, outside-voice findings 5+6 →
ruled tension T2, TODO ask 1). Full rulings: the S4 section of
`~/.gstack/projects/ZanReed-activity-platform/user-main-design-20260728-components-as-data.md`.

## The check-rollup ARMING arc — ✅ ROLLUP BUILT (0036); only the ARMING FLIP remains

**⚡ STATUS 2026-08-16 (late): the build half is DONE and committed.** Migration **0036** ships the
two rollup tables, `users.timezone` + the IANA-validating guard trigger, `run_analytics_maintenance`
v2 (sweep → self-heal → roll → stamp + reconciliation pair), `rebuild_check_rollup`,
`purge_soft_deleted` v4, and `get_activity_analytics` v2. verify-0036 is **20/20**; the full local
suite is **145/2** (the 2 are the documented fresh-DB seeded-data preconditions). **Everything
below the checklist is now HISTORY of how it was ruled — the live work is the checklist alone.**

⚠ **THE GATE'S CHARACTER CHANGED, and this is the one thing a future session must not misread.**
0035's gate was mechanical: nothing wrote `rolled_through`, so arming was inert. **0036 writes it
nightly.** The prune is now held disarmed by exactly two things — **it is not scheduled**, and its
**`p_dry_run` default is true**. Scheduling `prune_section_checks(false)` now DELETES ROWS. The
inert-by-construction era is over; from here the checklist is the only guard.

**What remains:** apply 0036 live → watch the ledger for N green nights → work the arming
checklist below → the author flips the cron command to `prune_section_checks(false)`.

🚫 **NEW BLOCKING STEP — MISCONCEPTIONS MUST ROLL UP BEFORE ARMING (eng review X1,
2026-08-25).** The misconception-sensors arc records a `misconceptionIds` array on wrong
answers, stored inside `section_checks.verdicts`. **Those ids live almost exclusively on
NON-latest attempts** — a misconception appears when the student is wrong, and the latest
attempt is usually the corrected one. `prune_section_checks` deletes precisely the rows that
are not in `section_checks_latest`, so arming as currently specified **deletes the
misconception dataset and keeps the rows that carry none of it.** Neither rollup table has a
misconception dimension: `check_item_rollup_daily` is verdict counts only
(`verdicts_all / correct_all / incorrect_all / recorded_all / students`), so nothing survives
the prune to carry the signal.

**Do not arm until a misconception aggregate exists and has been running long enough to
cover the window the prune will delete.** Design decisions still open (they belong to the
rollup amendment, not to this checklist): whether the dimension is a third table keyed
`(version, day, item_id, misconception_id)` or an additional grain on the existing item
table; how the array is unnested (one row per id — a wrong answer with two ids counts once
for each); and how a taxonomy RENAME is handled at read time, since stored rows keep the old
string forever (see the id-rename TODO). Everything else in this arc's design is inherited,
not re-derived — but this dimension was never in it.

🚫 **ARMING BLOCKER — FIRST TRIES (0062, first-try-view.md FT-9, author-ruled 2026-10-18).** The
activity page's "First tries" panel and the answer panel's First try switch read ATTEMPT 1 of each
section — precisely the superseded rows `prune_section_checks` deletes. Arming as specified empties
that panel for every question a student re-checked. Before arming: either the prune keeps
`attempt_number = 1`, or first-try counts (per version × item × answer group, with right-now) roll
up first; then re-run verify-0062.

🔁 **A SECOND READER OF THOSE ROWS (class progress, 0061, 2026-10-17).** The teacher's
"Common misconceptions" panel (`class_misconceptions`, docs/design/class-progress-view.md D7/D8)
counts students who showed a misconception on ANY attempt ("ever") — read straight from
`section_checks.verdicts`, superseded attempts included. Arming the prune shrinks every "ever"
count to what the latest attempts still carry, and the panel's "N showed it · M still do" would
silently become "M showed it · M still do". The misconception aggregate above must therefore
also serve that panel (or the panel must read it) before arming — add it to the arming
checklist's verification step, and re-run verify-0061 after.

🔁 **TWO MORE READERS OF THOSE ROWS (code review 2026-11-26, E3; not a suggestion to arm).**
(1) **`mixed_taught`** (0066:477-487, the mixed-practice pool): a skill's *taught day* is the
`min(created_at)` over the student's `section_checks` for that activity. Pruning the superseded
attempts deletes the earliest rows, so the taught day moves LATER for every re-checked activity,
and the spacing the pool schedules from moves with it. (2) **The DoL attempt count**:
`my_dol_state` (0070:401, restated at 0072:320) reports `attempts` as `count(*)` of the student's
rows for the section and derives `retake_open` and the retake day from the EARLIEST remaining row.
`record_check` (latest body 0070:179) also checks the cap by `count(*)`, but its insert loop
(0070:296-312) numbers by `max(attempt_number) + 1` and refuses past the cap, so the server stays
correct. Pruning attempt 1 of a two-try DoL would make the screen show one attempt and offer a
retake (dated from attempt 2) that the server then refuses with `section_locked`. Rubric-graded
DoLs are kept by the prune (0035 clause 2), so this hits DoLs without a rubric. Before arming:
keep every DoL section's rows, or move `my_dol_state` to `max(attempt_number)` and the first
try's date; and `mixed_taught` must read a kept first-check day. Then re-run verify-0066,
verify-0070 and verify-0072.

**Trigger for ARMING:** real check growth on the `analytics_job_runs.section_check_rows` ledger
(still 0 as of 2026-08-16 — 11 runs, all zero). No date; read the ledger. Building the rollup
early was the author's deliberate call (momentum + every ruling fresh); arming has no such
argument and waits for real data.

**Two tracked follow-ons this arc deliberately did NOT build (P1 tracked-debt form, OV-5/OV-7):**
- **The daily-trend surface** is the production reader for `check_rollup_daily.students` and
  `check_item_rollup_daily.students_all`. Those columns ship with no reader today and are kept
  anyway because per-day distinct students is the ONE figure that cannot be recomputed
  retroactively once pruning runs. **No RPC may ever offer their SUM** (uniques don't compose;
  `hll` is unavailable on Supabase, checked 2026-08-16).
- ✅ **BUILT 2026-11-14 (period planner PP-11, step 3):** `components/TimezoneControl.tsx` on My classes, through 0088's `set_my_timezone`; the name control stays filed. *Original entry:* **A teacher timezone control.** `users.timezone` had no editing surface, so every teacher but
  the author (set by 0036's email-keyed UPDATE) gets the `America/Chicago` default baked into
  their rolled day keys. Bundle it with the deferred **"how your name appears to students"**
  control — same `users` self-edit family, same tiny RLS-covered write. ⚠ Ordering matters: a
  zone correction after arming can only re-day the in-horizon window (older days are frozen),
  so the control is worth more BEFORE a second teacher accumulates history.

**THE RULINGS BELOW ARE ALL BUILT INTO 0036** (eng review 2026-08-16 Part I D2–D12, Part II
D2-II–D7-II + OV-1..9; full trail in
[check-retention-and-rollup.md](docs/design/check-retention-and-rollup.md) §5 + §II). Kept as the
record of WHY the schema looks like it does — read them before changing it, not before building it:
- **Item grain, two single-grain tables** (`check_rollup_daily` per version/day: checks, students;
  `check_item_rollup_daily` per version/day/item: verdict counts, students). `census_key` resolved
  at READ time via `activity_version_items` so a re-census re-attributes rolled history. FKs
  CASCADE from activities AND versions; 0026 §B's no-student-identifier assertion extends to both;
  zero RLS, DEFINER reads, **activity-scoped ownership gates only** (0035's header states this as
  a checkable claim).
- **The rollup rides `run_analytics_maintenance()`** (no third cron job): sweep → roll → advance
  watermark, `rolled_through` written coalesce-forward on EVERY ledger row.
- **MVCC watermark lag ≥ 5 min**, honestly framed: it shrinks (not closes) the in-flight-transaction
  hole; state the bound and consider `idle_in_transaction_session_timeout`.
- **Per-teacher timezone:** `users.timezone` (IANA text), default `America/Chicago`, the author's
  row set to `Pacific/Auckland`; `analytics_day(ts, zone)` keyed on the activity OWNER's zone (the
  platform spans the US and New Zealand — no single constant works). ⚠ **Validate the zone**: it is
  user-editable text in the nightly job's path — check against `pg_timezone_names` at write AND
  exception-guard to the default in the job (one bad row must not kill the nightly run — the 0022
  failure class), with an invalid-zone verify row.
- **Split-day re-rolls:** every owner-zone day spans ≥2 nightly runs (03:30 UTC is mid-afternoon
  NZ); delete-then-insert per (version, day) must recompute the FULL day from raw rows, so
  `PRUNE_HORIZON` (30d, floor 7d — the bond in 0035) must stay ≫ the day-completion lag. Verify
  row: a day split across two runs. Re-derive the cron hour while here.
- **Purge v4:** `purge_soft_deleted` is NEVER blocked by the watermark (retention outranks
  analytics); it reports unrolled-destroyed counts **on a ledger row**, never the NOTICE (0026
  established notices are unreadable).
- **`rebuild_check_rollup(p_from date)`:** rebuild ≡ incremental, including after a re-census;
  every shape decision stays reversible until arming.
- **Per-key `students` becomes latest-grounded at arming** (no code change — the live query over
  surviving rows already computes it); the deliverable is the panel-copy disclosure. Daily
  `students` columns are per-day trend figures; **no RPC may offer their sum** (uniques don't
  compose; `hll` is unavailable on Supabase, checked 2026-08-16).
- **`*_latest` is NEVER rolled** — it stays live-computable forever (F2); the rollup carries the
  flow family only, and `get_activity_analytics` v2 reads rolled + raw across a single-sourced
  `>=`/`<` boundary.

**THE ARMING CHECKLIST — the live work** (also in 0035's header):
1. ✅ rollup built (0036, committed 2026-08-16) · 2. ⏭ **0036 applied live** (pending author) ·
3. ⏭ backfill — no separate step: **the first nightly run after 0036 IS the backfill** (it rolls
everything below the watermark; trivially empty at 0 checks) · 4. ⏭ watermark advancing for **≥ N
green nights, read off `analytics_job_runs` rows, not the cron registration (P3)**, with the
**reconciliation pair not drifting between runs** (`checks_below_watermark` vs
`rolled_checks_total` — movement is the signal, not the absolute) · 4b. ⏭ **every reader of
superseded attempts answered** (the blockers above: misconceptions, first tries 0062, class
misconceptions 0061, `mixed_taught` 0066, the DoL attempt count 0070/0072) · 5. ⏭ verify-0035 + verify-0036
re-run live · 6. ✅ **counsel packet Q10 answered** 2026-10-06 (the author reported counsel's
reply to the whole packet: "current measures are sufficient"; n=1 aggregates surviving a purge
were asked 2026-08-16). This arc is NOT started by that: the author started only the
number-facts prune's checklist · 7. ⏭ `PRUNE_HORIZON` re-checked against real split-day lag · 8. ⏭ **cron flipped to
`prune_section_checks(false)`** — the first genuinely destructive act in this whole arc.

**✅ P5 debt — DISCHARGED by 0036**, where each retired guard said to discharge it: 0036's header
names and supersedes 0026:106 and 0022's header (applied migrations are immutable, so the
supersession is recorded rather than edited); verify-0035 §A's `rolled_through_never_written`
became a **scoping** assertion (`rolled_through` on `job_name='analytics'` rows only); and
verify-0035 §I **inverted** — the fixture is now rolled before the prune, so `*_all` is UNCHANGED
across it. That delta of zero, asserted where the honest loss used to be, is the arc's promise.

**Depends on (for ARMING):** 0036 applied live; real classroom traffic — the one thing neither
2026-08-16 review could have, and the reason step 8 waits.

**Where to start:** [check-retention-and-rollup.md](docs/design/check-retention-and-rollup.md)
(§4 checklist, §5 + §II rulings), then **0036's header** (its "design tension carried visibly"
block explains the horizon clamp — the single most important invariant to not break), then
`scripts/verify-0036.sql` §C for the fixture idiom.

**Context:** the original entry (2026-08-01, S4 review) waited months on the attempts-vs-latest
ruling; teacher-grading G2 ruled it 2026-08-15, the 2026-08-16 eng review ruled the rollup's shape,
and its outside voice overturned "build the rollup now" into "prune disarmed now, rollup at arming"
(D10) — the frame this entry now records.

## The remaining ~380 ms LaTeX-fallback window (S5-2 residual, halved not closed)

**What:** A student still sees readable-LaTeX fallback for roughly **380 ms** after the
worksheet becomes interactive, and a browser-menu Ctrl+P inside that window prints the
fallback rather than typeset math.

**What already happened (do not redo it):** S8 T7 shipped preload-on-math-detect — the
KaTeX fetch now starts the instant the served document is known to contain math instead of
waiting for a math component to mount. That took the window from ~737 ms to ~382 ms and
cost nothing in shell size. Full reasoning and the before/after table: DECISIONS.md →
"Preload math on detect, rather than eager-loading it".

**The only lever left is eager loading, and it is expensive.** KaTeX is 75.2 KiB gz against
a 168.1 KiB gz shell — about **+45% first load** on every math-bearing page — and it would
amend ruling D16, which exists to protect Chromebook load time. Deliberately NOT taken: a
sub-half-second window that only bites if a student reaches for Ctrl+P in the first moment
is not worth that, especially on the school hardware D16 protects.

**Trigger to revisit:** a teacher or student actually reports printing raw LaTeX, OR the
shell gets enough lighter (see the 168→150 KiB entry below) that 75 KiB stops being a
meaningful share of first load.

**Where to start:** `packages/viewer/src/inline/mathPreload.ts` (detection + preload) and
the `loading` tier in `packages/viewer/src/registry/bindings.ts`. Re-measure with
`pnpm --filter @activity/app exec playwright test --project=perf` — the spec prints the
fallback-window number directly.

**Context:** original residual from /plan-eng-review 2026-08-01 (S5 ruling S5-2); reframed
from a binary into three options by the S8 outside voice (2026-08-05, ruling D7); option 3
built and measured the same day.

## A DELTA guard for the two Edge Function bundles (2026-08-23)

**The problem, measured rather than argued.** `VIEWER_SERVER_MAX_KIB` (1500) and
`GRADING_SERVER_MAX_KIB` (4000) are ABSOLUTE ceilings, and `perf-budgets.mjs`
says plainly what they are for: *"every real leak has been enormous — the two
above were 3x and 23x the ceiling"* and *"if it jumps by a multiple, something is
importing a component."* They are order-of-magnitude tripwires, not budgets.

They still catch the two enormous incidents. **They no longer catch the smallest
of the three recorded ones.** Tested 2026-08-23 against the actual figures:

| recorded incident | viewer (964/1500) | grading (2535/4000) |
|---|---|---|
| component-tree leak (2.8 MB) | CAUGHT | CAUGHT |
| graph-binding leak (21 MB) | CAUGHT | CAUGHT |
| **MathLive via the barrel (~1 MB)** | CAUGHT | **MISSED** — 2535 + 1024 = 3559 < 4000 |

That third one is real, not hypothetical: CLAUDE.md records it happening
(*"importing scorers through the barrel put 1 MB of MathLive into the grading
Edge Function (caught by the bundle's size ceiling)"*). It was caught **because
the bundle was smaller then**. Grading has since grown legitimately into the
headroom that caught it — so the guard weakened without anyone changing it, which
is the "a budget that can only ever loosen is a fossil" concern running in the
other direction.

**DO NOT FIX THIS BY TIGHTENING THE CAP.** Grading legitimately grows when
grading gains capability; a tight absolute ceiling there creates friction for
real work and would be re-raised on its first legitimate collision, which is how
a cap becomes meaningless. The absolute ceilings are correctly calibrated for
what they do.

**The idea: a DELTA row.** Fail when a committed bundle grows more than ~15-20%
in a single commit, regardless of absolute headroom. A leak is a step change; a
legitimate feature is incremental. This catches the 1 MB class at ANY bundle
size, which is exactly the property the absolute cap loses as the bundle grows.

**What has to be decided before building it (do not skip these):**
1. **Where does the baseline live?** The committed bundle in git HEAD is the
   obvious answer and needs no new state — `git show HEAD:<bundle> | wc -c`
   against the working copy. Cheap, and it makes the check a diff property
   rather than a stored number that can rot.
2. **What about legitimate step changes?** This slice shrank both bundles 82 KiB
   at once, and a future one could add as much. The guard needs a documented
   override path, and the override must be a deliberate, explained commit — the
   same discipline the SANITIZER_REV pin uses.
3. **Does it belong in `perf-budgets.mjs` at all?** That file's two structures
   (CHUNK_LEDGER, absence rows) are both about the built SPA. A delta check over
   committed files is a different shape and may want to live with the bundle
   drift checks in `verify-local.mjs` instead.
4. **Mutation-test it.** A delta guard that has never been seen to fire is the
   vacuity class this repo keeps finding — and note the trap this slice already
   demonstrated: an unreferenced import gets tree-shaken away, so the mutation
   has to USE what it imports.

**Depends on:** nothing. **Not urgent** — the standing subpath rule in CLAUDE.md
(*"Import graph-kit SUBPATHS, never the package barrel"*) exists precisely
because of the incident this would re-catch, and it is the first line of defense.
This is the second.

## Five dormant editor papercuts (moved out of STATE 2026-08-23)

They sat in STATE's "Open questions" for weeks. **None blocks anything**, and
STATE is a "where am I" snapshot with a ~150-line budget, so a list that never
changes belongs here. Recorded with enough context to act without archaeology.

1. **Empty `fill_in_blank` drag-handle attachment** — whether
   `definingForContent: true` changed the handles-only-on-non-empty behaviour is
   UNVERIFIED. Re-test during a drag-reorder pass. Minor.
2. **Blank popover: one-click switch between chips** — a deferred design
   decision, no data loss either way. Needs its own pass: FocusTrap and
   selection are entangled here, which is why it was deferred rather than done.
3. **Section metadata panel** — `SectionBreakView`'s inline title/checkpoint UI
   is adequate; an editor-level panel stays optional. Do not build it because it
   "feels missing".
4. **Responsive `--blank-width` sizing** — deferred from Stage 11.
5. **Post-success edit edge case** — the locked/single paths briefly
   write-then-remove the persistence blob. Wasteful but CORRECT; low priority.

**Depends on:** nothing. Each is independent.

## The student shell's size ladder — TARGET MET (2026-08-23), ladder open

> ⚖ **2026-11-13: THE CAP IS FIXED AT 158.7 AND A SPEND METER REPLACES CAP RULINGS (author, [shell-size-review.md](docs/design/shell-size-review.md)).** Tier A built: a11y story prose moved test-side, `@supabase/functions-js` stubbed, `sideEffects` declared on viewer + graph-kit, Vite's modulepreload polyfill off. **162,470 → 159,049 B gz (158.66 → 155.32 KiB)**, the `SHELL_JS_ANCHOR` in `scripts/perf-budgets.mjs`. The allowance under the ceiling is drawn down by `SHELL_SPEND` rows; crossing the ceiling needs a reserve rung. **The reserve, in order:** R6 (lazy static figure engine, ~5 est., re-opens Y7 ER-9), R5 (Home + JoinClass lazy, −4.7 measured, needs a path-based preload), R7 (rare blocks lazy, ~3, Table stays eager). The "no cheap rung left" line under rung 3 below was wrong: the review found 3.4 KiB of code no student ran.
>
> ⚖ **2026-10-30: CAP 158 → 158.5 (author cap ruling).** D65 slice 2 (targeted practice between DoL tries) measured **158.063** — the viewer's offer + DoL state ~0.14, the lazy `/a/:id/practice/:versionId` route ~0.12. A per-module sourcemap attribution of the entry found no cheap rung (largest app/viewer modules: graph-svg 12.6, StudentViewer 10.9, registry 10.7, ViewerContainer 10.1, Home 7.8 KiB raw — all first paint). The rule stands: the next addition over 158.5 gets a rung or another explicit ruling. Recorded beside `SHELL_JS_GZ_KIB`.
>
> ⚖ **2026-10-18: THE 156.5 STOP LINE IS RETIRED (author ruling).** Item 3 (reopen reuse, audit #9) took the shell to **156.6**, 0.1 over the stop line, with no cheap rung left (rung 3 below). The author accepted 156.6 and moved the working limit to the **158 cap**: eager additions are now judged against the cap itself, so there is no early-warning margin — the next one that crosses 158 fails `check-perf-budget` outright, and the answer then is a rung or an explicit cap ruling, never a quiet raise. Recorded in `scripts/perf-budgets.mjs` beside `SHELL_JS_GZ_KIB`.
>
> ✅ **2026-10-18: RUNG 3 SHIPPED — react-router's production build + two lazy Home screens.** The shell had drifted from 151.82 (rung 2) to **157.9** — past the 156.5 stop line with nothing flagging it — and the viewer render fix (audit #5) needed ~0.3 more. A fresh sourcemap attribution (with the viewer fix in, 158.2): react-dom 53.4, auth-js 22.2 (GoTrueClient alone 17.4), react-router 11.6 (its DEVELOPMENT build — the package's exports never select `dist/production` in library mode), app code 19.2, postgrest + supabase-js + functions-js 7.5, viewer/figures/glossary the rest. Shipped: the `activity:react-router-production` plugin (build only; −0.5) and `SignedOutLanding` + `PendingOnboarding` lazy from Home (−1.1). **157.9 → 156.3 KiB gz**; with the viewer fix 156.4 (measured), 0.1 under the stop line. Guards (mutation-tested): a `build is free of react-router's development build` row and two `shell leaves out …` rows (absent from the entry AND present in a lazy chunk). **There is no cheap rung left:** what remains is React, auth-js's single client class, and the router itself — every candidate now trades correctness or upgrade risk for bytes. The trigger below still governs.

> ✅ **2026-10-04: RUNG 2 SHIPPED — auth-js's never-executed modules.** The
> shell had reached the Y7 stop line (156.445 of 156.5 KiB, ER-9; cap 158.0).
> A fresh sourcemap attribution found three modules GoTrueClient imports
> statically and this app never runs: the WebAuthn ceremony, web3 (ethereum)
> sign-in, and the service-role admin API. They are replaced by stubs in
> `packages/app/src/lib/supabase-stubs/auth-*.ts`, wired by the
> `activity:auth-js-dead-modules` plugin in `vite.config.ts` (a plugin, not an
> alias: the imports are relative). **156.48 → 151.82 KiB gz.** The cap stays
> 158 and the stop line stays 156.5, so about 4.7 KiB is free for eager
> additions. ⚠ The admin stub is NOT inert: ordinary `signOut()` goes through
> `this.admin.signOut`, so that one method is kept verbatim. Guards: three
> absence rows in `scripts/perf-budgets.mjs`, the unit rows in
> `supabaseStubs.test.ts`, and `supabase-stub-pin.test.mjs` (all three
> mutation-tested by disabling the plugin). Read the live number with
> `node scripts/check-perf-budget.mjs`.
>
> **The attribution at this rung (gz, approximate, 2026-10-04):** react-dom 53,
> auth-js 29 → 22, react-router 11, viewer blocks 8, app routes + lib 11,
> viewer container 5, postgrest 5, graph-kit static-svg + figure marks 5.5.
> Stale by construction after the next slice; re-derive before rung 3.

**⚖ THE ~150 KiB gz TARGET IS MET.** Two rungs shipped: slice 1 (the Supabase
sub-clients, 2026-08-18) and rung 1 (the zod audit, 2026-08-23). **Do not read a
byte figure out of this entry** — it has now produced stale numbers in two
consecutive drift audits, because the writing races the shipping and the writing
loses. **`node scripts/check-perf-budget.mjs` prints every row with its cap; the
caps and their reasoning live in `scripts/perf-budgets.mjs`.** That is the only
current source, and this entry deliberately no longer competes with it.

**⚑ WHAT IS ACTUALLY OPEN.** Both shell rows sit inside the ~10% headroom policy
again, so nothing forces a rung right now. The remaining candidates are listed
below and are NOT ranked — slice 1's own rule applies: each shipped slice changes
the composition of the entry chunk, so run a FRESH sourcemap attribution before
picking one (P10). The list was derived against a shell two slices heavier and is
stale by construction.

**⚑ THE TRIGGER, unchanged and still not a byte count:** a real measurement on
real school hardware showing the SHELL is the bottleneck (the field-measurement
entry in this file). The 2026-08-18 ruling's reasoning — timing already beats its
targets with room, and the shell is not what a student waits on — was never
refuted; it was simply overtaken when the budget rows tightened. Its fourth point
still holds and is the one to carry forward: **slice 1 and rung 1 were both
uniquely cheap because they deleted code that never executed** (dead sub-clients;
an import that was never a parse). Every rung left trades correctness or blast
radius for bytes.

**SHIPPED — slice 1, the Supabase sub-clients (2026-08-18):**
[shell-slim-supabase.md](docs/design/shell-slim-supabase.md). `@supabase/realtime-js`
(+ phoenix) and `@supabase/storage-js` (+ iceberg-js) are aliased to inert stubs; the
one storage caller, `lib/uploadImage.ts`, makes its two calls as raw `fetch`.
**177.6 → 156.4 KiB gz (−21.2), and the cap tightened 185 → 172 in the same slice**
(ruling R6 — a cap left at 185 over a 156 shell is 18% slack, i.e. the fossil this
file's own budget policy warns about). Guarded by four absence rows in
`scripts/check-perf-budget.mjs` and by `scripts/tests/supabase-stub-pin.test.mjs`.

**⏰ THE PARK EXPIRED 2026-08-23 and rung 1 SHIPPED the same day** — the entry
above is the current state; this line is kept only to record that the park had a
trigger and the trigger fired (both shell rows fell under the ~10% policy at once,
and the CSS row had no lever left, so the JS ladder was the only one). Rung 1 then
took the shell under the 150 target. ⚠ The numbers that stood here were stale
within hours of being written — see the entry above for why this section no longer
carries any.

**THE LADDER'S REMAINING RUNGS** (ruling R7 — each is its own slice,
deliberately NOT folded into slice 1; and see the stale-list warning above):
1. ~~**The zod audit.**~~ ✅ **SHIPPED 2026-08-23** —
   [shell-slim-zod.md](docs/design/shell-slim-zod.md) (design + AS-BUILT).
   **Entry chunk 160.5 → 143.2 KiB gz (−17.3), zod absent from the shell**, and
   `SHELL_JS_GZ_KIB` tightened 172 → 158 in the same commit per ruling R6.
   **P1A's ~150 KiB target is MET.** ⚠ The description that stood here was
   WRONG — it said the offline-restore path was parse-bearing. The student path
   contains ZERO zod parses; zod was IMPORT cost, not validation cost. Two
   conditions were needed and neither was sufficient alone: extracting
   `tableBlankIds` out of a zod schema module, and `sideEffects: false`. The
   trust-posture question the old text imagined is real, separate, and filed
   below.
2. **The router.** react-router v7's data APIs cost more than this app's route table
   needs; a swap is mechanical but touches every route file.
3. **Preact/compat.** Largest single win and largest blast radius (Tiptap, floating-ui
   and the whole editor ride on React); measure before believing.
4. **auth-js itself** (27.1 KiB gz, the biggest single line in the attribution). NOT a
   candidate the way realtime was: it runs constantly — session restore, refresh, the
   OAuth round trip. Hand-rolling it would be re-implementing security-relevant code
   the platform maintains. Listed for completeness, not as a plan.

**The measured position at the park (2026-08-18, both axes, re-measured against
`647fb8b~1` rather than quoted):** entry chunk **626.4 → 547.1 KiB raw** and
**177.6 → 156.4 KiB gz** — −79.3 raw, −21.2 gz. Raw is recorded on purpose: gz is what
the school Wi-Fi carries, raw is what a CPU-bound Chromebook has to parse, and this
project's throttling model says the second one is the half that hurts. ~6.4 KiB gz
separates the shell from the P1A sketch.

**Why the remainder is not slack:** the entry chunk is react-dom + react-router +
auth-js/postgrest + the viewer's eager block tier + StudentViewer + Home. The 3 MB of
editor weight already left in the S8 split.

**How to know if it worked:** `node scripts/check-perf-budget.mjs` prints the number
every run; lower `SHELL_JS_GZ_KIB` in `scripts/perf-budgets.mjs` deliberately when it
drops, so the win is locked in rather than silently re-spent. Slice 1 did exactly that
— do the same, in the same commit as the shrink.

**Context:** surfaced during the S8 build (2026-08-05) when calibration met the P1A
sketch; outside-voice finding 7 predicted the gap before it was measured. Slice 1's
attribution (2026-08-18, sourcemap-decoded) replaced the folklore 168 number with a
real per-library table — re-derive the same way before picking rung 2.

## Integration lane in CI (S9 Drop 5 deferral, DX ruling P6)

**What:** The `integration` Playwright lane (real `supabase start` stack, real
trigger/RLS/RPCs/Edge Functions — `packages/app/e2e/integration/`) is
LOCAL-ONLY by ruling: CI would need Docker-in-Actions + a supabase stack per
run, which the verify-runner's no-live-DB-in-CI posture deliberately avoided.

**Trigger to adopt:** the first regression that the integration lane catches
locally but CI missed, OR the first post-cutover slice that touches
auth/RLS/RPC surfaces — at that point the lane has proven it earns its CI
minutes; wire it as a separate workflow job with `supabase/setup-cli` +
`supabase start`, keyed E2E_INTEGRATION=1.

**Where to start:** `.github/workflows/ci.yml` (the e2e job's shape),
`packages/app/playwright.config.ts` (the integration project),
`supabase/config.toml` (local stack config). The lane's preflight prints its
own prerequisites. *(A second copy of this entry, "Integration e2e lane into
CI (post-S9)", was merged here 2026-08-23; its context: S9 DX review
2026-08-12 Pass 6 ruling P6, s9-cutover.md §9.)*

**Until then:** run `pnpm --filter @activity/app test:e2e:integration` before
cutover-adjacent pushes; the preflight prints named fixes on a cold machine
(verified 2026-08-14 — Docker-less run produced the exact fix text).

## Question parameterization — different numbers per printed version

**What:** Templated question variants: the same authored question with per-version
parameter values ("solve 3x + 5 = 20" vs "solve 4x + 7 = 31"), so randomized print
versions (S5.5) differ in CONTENT, not just arrangement.

**Why:** S5.5's version feature shuffles arrangement only (MC choice order, matching
bank, ordering items). A teacher fighting copying gets far more from different numbers.
The author asked for this during the S5.5 eng review and explicitly deferred it as its
own arc (ruling D5, 2026-08-03).

**What it needs (why it's an arc, not a task):** schema for parameter definitions and
constraints; per-instance answer computation (the answer key must be derived, not
authored, for parameterized blanks/MC); editor UI for authoring templates; grading
implications if parameterized activities ever meet the live check path; print-version
seeds extended to select parameter instantiations deterministically.

**Depends on:** S5.5 shipped (version selector + deterministic seeds are the natural
substrate). Wants its own design pass + eng review.

**Context:** surfaced in the S5.5 /plan-eng-review (2026-08-03) when the author asked
whether "versions" meant different questions; ruled out-of-slice, captured here.

## Batch print: all versions + answer keys in one job

**What:** A "Print all versions" action producing ONE print job containing Version
1..N sheets (optionally each version's answer key appended), instead of N separate
print-dialog runs.

**Why:** A teacher printing 3 versions for a class runs 3–6 print dialogs today
(version × key). Real time-saver once versions see classroom use.

**How (sketch):** sequential `window.print()` calls are browser-blocked; the workable
shape is a composed multi-version document — render each version's worksheet
(offscreen, same capture path the foldable uses post-S5.5), concatenate into one
printable document with per-version page breaks. The foldable's compose/iframe
machinery is the pattern.

**Depends on:** S5.5's version feature shipping AND seeing real use — demand-triggered.

**Context:** surfaced in the S5.5 /plan-eng-review (2026-08-03, decision D22).

## Editor load path and the schema upgrade seam

**What:** When the first real schema migration lands in `packages/schema/src/upgrade.ts`,
check the EDITOR's activity-load path runs the upgrade seam before parsing drafts.

**Why:** S5.5 wires the seam into the teacher print route (ruling D23, 2026-08-03), but
the editor loads drafts the same direct way. Zero impact today (zero migrations exist);
the day migration #1 lands, an un-upgraded old draft would fail the editor's parse.

**Where to start:** the editor's load in `packages/app/src/routes/ActivityEditor.tsx`
(or wherever draft_content is parsed) — mirror what the S5.5 print route does.

**Depends on:** the first schema migration existing. Until then this is a no-op.

**Context:** surfaced in the S5.5 /plan-eng-review (2026-08-03, decision D23).

## Field measurement of student-interactive on real Chromebooks (post-S9, compliance-gated)

**What:** Collect real-user timings of the `performance.mark('student-interactive')`
mark (landing with S8) from actual student devices, once the compliance posture
allows it.

**Why:** S8's throttled lab lane is a proxy; the mark was deliberately designed so
lab and field speak the same vocabulary (S8 ruling D2/R2 — the mark contract is
additive-only precisely so historical comparison survives). Real Chromebook numbers
are the ground truth the lab run approximates.

**Hard gate:** this is data collection from students. The backlog already rules that
behavioral telemetry waits until (a) the census cannot answer a concrete question AND
(b) the compliance pack is amended. Performance timing is thinner than behavioral
telemetry but it is still collection — the same two-part gate applies. Do NOT ship
quiet student telemetry as a perf-slice side effect.

**Where to start:** the mark already exists (S8, viewer instrumentation); collection
would be a small beacon + an amendment to docs/compliance/. Scope the retention and
aggregation before any write path exists.

**Depends on:** S9 cutover (students on the viewer at scale) + the compliance-pack
amendment.

**Context:** surfaced in the S8 /plan-eng-review long-term audit (2026-08-05, T1
ruling; rulings in the gstack design doc → S8 section).

## Privacy-guard content hash (after the compliance-pack rewrite)

**What:** Strengthen the compliance-pack guard from string-presence (`toContain`) to a
content hash over the student-facing pack files + the rendered `Privacy.tsx` text,
pinned beside `POLICY_VERSION` — so wording and version can only move together.

**Why:** The current guard asserts presence only, and the S1 audit found the
assertion-text tests are tautologies (they compare the constant to itself) — a material
wording edit without a version bump passes everywhere, which defeats
`assertion_text_version`'s entire purpose (distinguishing wording generations on the
legal record). The 2026-08-06 eng review ruled the first real POLICY_VERSION bump
(B10/B11); after that rewrite the wording is finally load-bearing enough to deserve a
real guard.

**⚠ Sequencing (the reason this is a TODO and not part of the rewrite):** land it
AFTER the D2/D3 pack rewrite — hashing the current text would pin the drift the rewrite
exists to fix. Kept out of the rewrite commit itself so the legal-wording diff stays
reviewable by the author without mechanical guard noise (eng review D23).

**Bonus in the same visit:** delete the tautology tests (`classes.test.ts:108` and
friends) the hash guard supersedes; add a one-line howto in the test for re-pinning the
hash on a deliberate wording change (the friction is the feature).

**Where to start:** the presence-only guard the privacy-version test already runs;
`packages/app/src/lib/policyVersion.ts`; `docs/compliance/*.md`.

**Context:** eng review 2026-08-06 (D23), from s1-retro audit findings 9/12.

## Drop the dormant `assignments` table (Classroom-integration arc)

**What:** Drop `assignments` (and its indexes/policies) when the Phase 3
Google-Classroom arc re-derives assignment shapes.

**Why:** The table has ZERO app consumers (grep-verified 2026-08-09: nothing in
packages/app or packages/viewer references it), carries Google-Classroom text-id
columns from a never-built integration sketch, and after S9 Drop 3 its last SQL
consumer (the ingest RPC's token→assignment lookup) dies too. Dead schema misleads
every future reader — but dropping it touches `submissions` FKs, which the parked
teacher-grading slice hasn't ruled on, so S9 deliberately leaves it dormant
(s9-cutover.md D-2: "leave assignments dormant").

**Pros:** removes a whole dead subsystem from the schema. **Cons:** FK surgery on
`submissions`; pointless to do before the Classroom arc decides what replaces it.

**Depends on:** S9 Drop 3 landed; owned by the Phase 3 Classroom-integration arc.

**Where to start:** `supabase/migrations/0001_initial_schema.sql:150-169` (the
table), `0009:255` (index), `0002:169-176`/`0013:166-172` (policies);
`submissions.assignment_id` FK.

**Context:** S9 eng review 2026-08-12 (recon + D-2 ruling; TODO ask 2).

## Student Home cross-class recency cue ("New this week")

**What:** A recency indicator on the student Home activities list — e.g. a quiet
"New" marker on rows added in the last ~7 days — so a student in many classes can
find today's work without scanning every class section.

**Why:** The S9 Drop 2 design ruled per-class newest-first as the complete v1
answer (DR-11, 2026-08-13): students launch with 1–2 classes, and an unvalidated
recency heuristic would be decoration. Past ~3 classes the scan cost becomes
real; this entry is the named lever so the gap is a decision, not a bug report.

**Trigger:** real multi-class usage exists (students in 3+ classes with active
sharing), or a student/teacher asks how to find "what's new".

**Pros:** one glance answers "what's new"; no layout change (a marker on
existing rows). **Cons:** "new since when?" needs a definition (added-at age vs
last-visit tracking — the latter is new per-student state); an age-based marker
lies to a student who already did the work.

**Where to start:** `packages/app/src/routes/Home.tsx` (StudentHome list rows);
`list_class_activities` already returns `added_at`, so an age-based v1 needs no
schema change. The design record is docs/design/s9-cutover.md §10 (DR-11) + the
v2 board annotations.

**Context:** S9 Drop 2 design review 2026-08-13 (issue 11 / OV-23b; ruled 11A —
record v1 as deliberate + name the lever).

## Cap-lifting admin surface for attested teachers (0033 R3 follow-on)

**What:** A way to raise or clear the self-serve teacher caps without hand-written
SQL. Migration 0033 caps an attested (non-allowlist) teacher at **5 classes and
50 members per class**; `users.teacher_caps_exempt` lifts both. Today the author
lifts it with a one-row UPDATE.

**Why it is here and not still in §7:** the caps are LIVE and they bind a real
person the first time an outside teacher hits one. §7 deferred the UI on "waits
for the second real teacher", which is correct — what that reasoning does not
cover is the moment BEFORE the UI exists, when a legitimate teacher is blocked
mid-lesson and the only remedy is the author at a SQL prompt. That is a support
path, not a feature, and it should be a known one.

**Trigger:** the first attested teacher who is not the author — i.e. the first
time `teacher_caps_exempt` matters to somebody who cannot edit the database.

**Where to start:** the caps are enforced in 0033's audited create/join paths;
`scripts/verify-0033.sql` has the liveness rows that fire both caps at production
values, so any change has a working proof harness already. The interim runbook is
one UPDATE on `users.teacher_caps_exempt` — worth writing into the support notes
before it is needed rather than during.

**Watch:** lifting a cap is the one action that converts a self-attested stranger
into an unbounded teacher. Whatever the surface becomes, it should stay an author
action with an audit row, not a self-service button.

**Context:** docs/design/admission-model.md §5b R3 + §7; eng review OV-9.

## ✅ BUILT 2026-10-06 (0053) — Under-13 use by school authorization; the age gate and school-consent enrollment (D7) NOT built, by ruling

⚠ **TRIGGER FIRED 2026-10-06, and the premise below has moved.** The author
reported that counsel answered the whole packet ("current measures are
sufficient") AND, asked directly, that **counsel cleared under-13 use**. No
written opinion is in the repo. So the question is no longer whether a
consent mechanism must be built, but what in the product and the pack still
says "13 or older": the class-creation assertion (`ASSERTION_TEXT`), the
privacy policy's "Who can use this", the school-authorization template's §2,
and DECISIONS → "The 13+ floor". That design pass ran and was ruled (U-1 to U-4, below). The
text below is the entry as it stood before counsel's answer.

**RULED by the author 2026-10-06 (four numbered questions):**
- **U-1** At class creation the teacher confirms ONE of two statements, and
  the choice is recorded with the date and policy version: "Every student in
  this class is 13 or older." or "This class includes students under 13, and
  my school has authorized their use of this platform."
- **U-2** An existing class's teacher can re-confirm with the other
  statement; the new choice is recorded and the change is audited.
- **U-3** Nothing behaves differently for an under-13 class now. The mark is
  recorded only; any later difference gets its own ruling.
- **U-4** Claude drafts the reworded privacy notice and school-authorization
  template; NOTHING changes in the product until the author approves the
  text. POLICY_VERSION is bumped with it.
**State: APPROVED AS WRITTEN and BUILT 2026-10-06** (the author: "approved
as written, build it"). Migration 0053 (`classes.includes_under_13`,
`create_class` with the choice, `reconfirm_class_age` with an audit row),
verify-0053, the two-choice form and the card's "Change age confirmation",
the privacy page + notice + template + README, POLICY_VERSION
`2026-10-06-draft-4`, data-map draft-20, DECISIONS → "Under-13 use, by
school authorization". ✅ 0053 applied by the author 2026-10-06, live verify
green (273 rows), the page pushed. ✅ CONFIRMED by the author 2026-10-06 on
the live site ("1-5 all good": the two-choice form, an under-13 class's
card, re-confirming Algebra 1, the /privacy wording and version, dark mode). Guards mutation-tested: four on
the functions, four on the form and card. NOT built, by ruling: a birthdate
gate, parent consent, any different behaviour for an under-13 class.

**What:** The arc that would let a class with students under 13 use the platform:
a student-facing age gate (the Khan-style birthdate-before-anything pattern) plus
a school-consent enrollment mechanism that actually carries COPPA's school-consent
exception, rather than excluding under-13s outright.

**Why it is here:** v1 excludes under-13 use entirely, and the ONLY thing carrying
that exclusion is the teacher's per-class "every student in this class is 13 or
older" assertion. Students are never asked their age. That is a real dependency on
a teacher's accuracy, disclosed in the pack, and it is the single most likely thing
for counsel to push back on (it is Q4 of the counsel packet). If the answer comes
back "teacher assertion is not enough", this stops being a deferred arc and becomes
required work — so it needs an entry that a session can pick up cold.

**Trigger:** the D24 counsel read answering Q4 against the current design, OR a
teacher asking for a 6th/7th-grade class. ⚠ **Named dependency since 2026-10-02
(author-ruled):** the Y7 catalogue is being drafted for students who are under
13, so Y7 CLASSROOM USE depends on this arc even though Y7 drafting does not —
and D43's per-student mastery would make the stored record longitudinal. First
classes are ~early February 2027; the year levels are the fact that fires this.

**Scope sketch (not a design):** birthdate gate before auth; a parent-consent
branch for independent learners; school-consent enrollment for school users; the
compliance pack rewritten around consent rather than exclusion; the
`school-authorization-template.md` checkbox that currently reads "not available in
v1" becomes live. Gimkit's and Khan's published wording are the closest models —
both were read and quoted in the design doc.

**Do NOT half-build it.** The current posture is coherent (exclude, say so
plainly). A birthdate gate WITHOUT the consent mechanism behind it would collect
ages from children while still refusing them, which is worse than either end state.

**Context:** docs/design/admission-model.md §5a D7 + §7; docs/compliance/
counsel-review-packet.md Q4.

## Signable DPA template for the first district

**What:** A data-processing agreement the author can actually put in front of a
district, rather than assembling one under time pressure during a first adoption
conversation.

**Why it is here:** Illinois SOPPA, NY Ed Law 2-d and their siblings require
signed per-district agreements for school-directed services — this is statutory,
not a nicety, and no gate design avoids it. §7 defers the template to "the first
district that asks (with counsel)", which is the right sequencing but a bad
surprise: the first district that asks will be mid-conversation, and the delay is
visible to them. The cheap version of this is to know, before that call, which
regime applies and what the template must contain.

**Trigger:** ~~the D24 counsel read~~ **FIRED and answered (2026-10-06):** counsel's
"current measures are sufficient" covered Q7, so on-demand sequencing stands. The
trigger is now **the first district conversation**. In the meantime, the
teacher-facing [school-authorization-template.md](docs/compliance/school-authorization-template.md)
is what a school without its own DPA signs. It was refreshed 2026-11-20
(teacher-download clause, policy draft-5). The DPA's jurisdiction (NZ Privacy
Act 2020 or a US state regime) is decided with that first school and counsel.

**Where to start:** `docs/compliance/school-authorization-template.md` is the
teacher-facing half and already exists; the DPA is the district-facing half and
does not. The SDPC registry is the usual source of standard forms. This one is
genuinely counsel-led — the repo-side contribution is the data map, which is
current as of 0033 and is what a DPA's schedule is built from.

**Context:** docs/design/admission-model.md §5 item 5 + §7; docs/compliance/
counsel-review-packet.md Q7.

## Student feedback discoverability (the promise's second half)

**What:** A quiet indicator on the student Home / activity list when released teacher feedback
exists that the student hasn't seen — e.g. a "Feedback" marker on the activity row.

**Why:** The teacher-grading slice's readback is pull-only: a student only finds released
feedback by spontaneously reopening a finished worksheet. The outside voice's sharpest strategic
point (2026-08-15): "Recorded — your teacher will review" completes in PRACTICE only when the
review's OUTPUT is findable. Without this, released feedback mostly goes unread.

**Design-together constraint:** "unread" needs either a seen-marker (new per-student state) or an
age heuristic — the same fork as the "Student Home cross-class recency cue" entry above (DR-11).
Design the two indicators together; two separate marker systems on the same list rows is the
twin-drift class.

**Trigger:** the first real released feedback (i.e. the teacher-grading slice live with a real
class), or the recency-cue entry's own trigger firing — whichever first.

**Where to start:** `list_class_activities` (0030) already returns the student's rows; a derived
"has unread released feedback" flag is a join against `check_grades.released_at`. The no-new-state
v1 is age-based ("released since your last check"), which lies less than it sounds because
re-checking is the natural reaction to reading feedback.

**Context:** docs/design/teacher-grading.md (Why-now + G5); outside-voice finding #14, ruled
2026-08-15 (TODO, not slice scope).

## Retire the `submissions` table (the last 0029 survivor)

**What:** A housekeeping migration dropping `submissions` (and its 0005/0007 attempt machinery),
removing purge_soft_deleted's step 2, and running the P5 citation audit over everything that
names the table.

**Why:** 0029 kept `submissions` + `grades` empty "for the parked teacher-grading slice to
re-decide." That slice re-decided 2026-08-15: grading is checks-native, `grades` +
`can_grade_submission` die in 0034 — which leaves `submissions` with NO future consumer: an
empty table with live RLS whose only remaining reader is the purge function.

**Why NOT bundled into 0034 (author-ruled 2026-08-15):** dropping it means rewriting
`purge_soft_deleted` a third time — blast radius on the nightly cron — and it sits nowhere on
the grading slice's path. The purge function deserves its own careful commit.

**Trigger:** 0034 applied live + one green nightly purge run after it (proving nothing re-keyed
onto submissions).

**Where to start:** 0029's header (what deliberately survived and why), 0022+0029 for the purge
function's history, `scripts/verify-*` for every row that asserts the table exists. Remember the
0009 discipline: the FK-covering indexes die with it.

**Context:** teacher-grading eng review 2026-08-15 (G1 scoping + TODO ruling); 0029's D-6 note.

## ✅ Activities list surface — search/sort/grouping — SHIPPED (closed 2026-08-31)

**All of D3–D11 is built**, verified against
[Activities.tsx](packages/app/src/routes/Activities.tsx) on 2026-08-31:
grouped-by-unit outline (D3), recent strip (D4), unit order (D5 — now
superseded by catalogue path for file-backed units, Lane B), filters hide empty
groups (D6), scroll restoration (D7, `useScrollMemory`), flat separated rows
(D8), `/`-search (D9), the a11y spec (D10), the drafts chip (D11). Design
record: [activities-list-surface.md](docs/design/activities-list-surface.md).

⚠ *This entry read "`Activities.tsx` is a flat unsorted `<ul>`" until
2026-08-31, long after the outline shipped.* It is the second stale entry found
in the same pass as wishlist #1 — both were found by ANSWERING "what is left",
not by an audit, which is worth noting given the audit ran the day before.

**What actually survives, and it is the untested part:** pagination or
virtualization. The outline has never rendered more than a few dozen rows; the
~150 the catalogue push will create is still a claim. **Depends on:** the
corpus reaching a size that tests it — i.e. dogfooding, not a slice.

## Refresh capability-inventory.md against the post-registry importer (ride Drop 2)

**What:** Update [docs/capability-inventory.md](docs/capability-inventory.md): §1's fence count (says 13, is 16 — `callout`/`reference`/`definitions` landed), §2.11 (`callout` is no longer editor-only), §4.B's importable-gaps list, and — once the taxonomy arc's Drop 2 lands — the new `meta` fence (which §3 currently declares impossible: "no activity-level settings are expressible in pasted markdown").

**Why:** The doc presents itself as code-derived truth with file:line citations; the 2026-08-18 taxonomy eng review had to re-verify its claims against code because several had silently gone stale. Stale citations are worse than no doc (the repo's own stale-diagram principle; P11 for coverage claims).

**Context:** Pin the refresh to the taxonomy arc's Drop 2 commit (the `meta` import fence), which touches the same three artifacts (parser/prompt/format doc) — refreshing before that commit would need doing twice. See [activity-taxonomy.md](docs/design/activity-taxonomy.md) §3.

**Effort:** S
**Priority:** P3
**Depends on:** taxonomy arc Drop 2 (the `meta` fence).

## React "state update on a not-yet-mounted component" from both editors' onCreate

**What:** Both Tiptap editors call a React state setter from `onCreate`, which Tiptap fires during the render phase — before React has committed the mount. Every first mount of an editor route logs `Can't perform a React state update on a component that hasn't mounted yet. This indicates that you have a side-effect in your render function…`. Decide whether to fix it or to record it as accepted, but stop leaving it unexplained.

**Why:** It is a real React warning on the primary authoring surface, and right now nobody knows whether it is benign. That ambiguity is the cost: the next person to see it in the console has to re-derive the whole thing before they can rule out that it is the cause of whatever they are actually debugging. (Found 2026-08-18 during the taxonomy slice's browser verification; **confirmed pre-existing** by checking out the pre-slice files and reproducing the identical warning, so it is not taxonomy fallout.)

**Context — the exact source, already traced, do not re-derive:**
- Stack bottoms out at `packages/app/src/editor/ReferencePanelEditor.tsx:128-130` — `onCreate: ({ editor }) => { onUpdate(editor.getJSON()); }` → `handlePanelUpdate` in ActivityEditor → `setPanelJson`.
- `packages/app/src/editor/Editor.tsx:107-109` has the **identical shape** (`onCreate` → `onUpdate?.` → `setTiptapJson`), so this is not dev-bench-only — it fires on the real `/activity/:id` route too. Reproduce on `/dev/config-drawer`, which is the cheapest surface (no auth, no Supabase).
- It warns **once per lazy chunk's first mount**: revisiting the route after the chunk is warm logs nothing, which is why it is easy to miss and why a naive "reload and check" shows a clean console.

**⚠ The trap — this is NOT a free "move it to useEffect":** that `onCreate` call is load-bearing for the autosave baseline. `changeKey` gates on `panelJson` precisely so the fingerprint settles only once BOTH editors have reported their loaded content (see the comment on `handlePanelUpdate`). Deferring the first report to an effect changes WHEN the baseline settles, and getting it wrong produces either a spurious load-time save or a missed first edit. Any fix needs the autosave baseline tests (and `activityChangeKey.test.ts`) to stay green, plus a check that opening an activity and immediately closing it still writes nothing.

**Pros:** Removes a real warning from the primary authoring surface; makes the console trustworthy again for debugging real defects.
**Cons:** Touches the autosave baseline settle, which is delicate and has bitten before; the warning appears to be cosmetic today, so the fix carries more risk than the symptom.

**Effort:** S (investigate + decide) / M (if the fix touches the baseline)
**Priority:** P3
**Depends on:** None.

## Answer/solution editing UI in FreeResponseView

**What:** Inline-content editors for the `answer`/`solution` fields on short_answer/essay blocks (E10 of the answer-key review ships READ-ONLY display only).

**Why:** Until it exists, fixing an answer typo = edit the .md file → re-import. Correct while the markdown corpus is the source of truth; a wall the moment an activity is authored editor-natively with no backing file (a future co-teacher without a markdown workflow — the Activity Bank's multi-author future).

**Pros:** Self-contained in-app authoring of answer keys.
**Cons:** An InlineNode editing surface — real editor work — building a second authoring path while the file-based one is primary.

**Context:** The fields ride Tiptap attrs (the rubric pattern); T2 of the review's task list adds the attrs + read-only display. **Trigger to build:** editor-native authoring of free-response answers becomes a real path.

**Effort:** M · **Priority:** P3 · **Depends on:** answer-key slice T2 (attrs + serialize round-trip).

## ✅ DONE 2026-10-03 — Rebuild generate-capabilities.mjs against the current schema (B14)

**CLOSED:** our side `b03fe2a`; their PR #26 merged at `279a5a4` (graph v0.17.2, pin = `b03fe2a`, eighth CI step green). Ruling of record: their "D27 amendment (2026-10-03)". The standing pin-bump duty is in CLAUDE.md → Standing constraints. Follow-up below (the prose-flag regex).

<details><summary>Original entry and the design-pass record</summary>


**What:** The capability-registry generator (lives in the `curriculum/` workspace, not this repo) is two schema generations stale and FROZEN behind a schema gate (exit 3 on any graph ≥ v0.11.2, added 2026-09-09 at the curriculum side's request). Rebuild it so its derived-field output matches the post-D27 shape: no `grading.authoritative` per entry, and a fence join covering `correspond`/`table`/`seed`/`meta` (and whatever the registry holds by then).

**Why:** §9 of the authoring principles bounds what can be authored by this registry; a stale regeneration would reassert `client-advisory` — false about this platform — in the machine-readable region D25 made authoritative. Platform-owned under the regeneration rule (it derives from THIS repo's schema + importFormatRegistry).

**Context:** Boundary item B14 on the Curriculum → Platform Notion page (their freeze + verification-gap write-up); the curriculum repo's README records the exclusion. Once rebuilt, it JOINS github.com/ZanReed/curriculum under CI — the curriculum side has already agreed. Remove the B14 gate only as part of this rebuild.

**Effort:** M · **Priority:** ~~P3~~ ~~NEXT — item 1 of the BUILD ORDER (author, 2026-10-02)~~ DONE 2026-10-03; reasons at the top of this file · **Depends on:** nothing.

**DESIGN PASS 2026-10-03 — all seven items approved by the author; ASK-BACK B-30 sent, awaiting C-30. Build nothing until they answer Q1–Q4.**
1. Split: this repo generates + commits `docs/capability-facts.json` (per id: `status`, `grading.{scoring, captures_response, score_shape}`, plus prose-check facts such as graded families) under a drift test; the curriculum repo gets a Python checker that fetches it from our `main` and fails CI on any derived-field disagreement. (Their CI cannot import our TS; the old generator could not join as written.)
2. Derived fields ours, authored fields (`label`, `medium`, `affords`, `constraints`, `grading.note`) theirs; prose contradicted by a fact is FLAGGED, never failed or edited.
3. The four status flips land in ONE curriculum PR with their prose rewrite.
4. Fence join: `correspond` → `nway_correspondence` (`per_pair`, or `per_cell` if they rule it); `table` → new capability (scoring none); `seed` → `seeded_data` (scoring none, a data source like `definition`); `meta` exempt ("settings, not a capability"); `draggable_curve` = graph `transform_curve`; `graded_polynomial` = `cubic` + `quartic` families.
5. Shape gate replaces the version gate (unknown or missing derived field → fail).
6. Retire the old `~/Project folder/curriculum/generate-capabilities.mjs`, leaving a pointer.
7. Order: their answers → our facts script + committed file + drift test + one mutation (stale file goes red) → pre-merge notice with the values → their PR (checker + flips + prose) → stamps.

**C-30 (2026-10-03) accepted all four, with changes:** their CI gates against a PINNED copy of our `docs/capability-facts.json` (our commit + sha256 beside it), never our live `main`; a SCHEDULED workflow there reports drift; a pin bump that changes a derived field gets a pre-merge notice, and we may open pin-bump PRs. `per_cell` is a new score_shape (8 values); `table` is a new capability. Rulings to be recorded in their decision log (asked in B-31).
**OUR SIDE BUILT 2026-10-03:** `packages/app/src/lib/capabilityFacts.ts` (join + derivation + problems), `pnpm facts:capabilities` → `docs/capability-facts.json`, `capabilityFacts.test.ts` (11 tests; three mutations each went red once: stale file, dropped `table`, a family the schema lacks). The file agrees with their graph on all 18 already-shipped entries; it differs only in the four flips + `table`. **Next:** push → pre-merge notice (B-32) with the values → their PR (Python checker, pinned copy, scheduled drift workflow, flips, `table`, `per_cell`, their prose) → stamps → promote the pin-bump duty to CLAUDE.md once the checker is live.


</details>

## B14 follow-up: the checker's prose-flag regex misses real stale prose

**What:** `scripts/check_capabilities.py` (curriculum repo) flags prose matching `graph grades|up to (linear|quadratic|cubic)`. At PR #26 it missed three stale claims the curriculum side then fixed by hand: `graph.constraints` ("grades only five families", "Cubic+ can be shown, not graded"), `dataplot.constraints` ("Dataset is a literal — no randomness or sampling"), and §9's "literal datasets". Widen it (e.g. any graded-family word NOT in `prose_facts.graded_curve_families` near "grade"; "literal"/"no randomness" when `seeded_data` is shipped).

**Why:** report-only, so low stakes — but a flag that misses three of three is not doing its job.

**Trigger:** the NEXT pin-bump PR (the checker lives in their repo; the regex rides that PR). Also there: their pre-existing `definition` flag (prose never names the ```definitions fence) — their call; they chose to leave it.

**Effort:** S · **Priority:** P3 · **Depends on:** a pin bump.

## AI grading: suggestion-quality panel in ActivityAnalytics (E3, deferred from the ai-grading-assist review)

**What:** Surface per-rev suggestion quality (confirmed-unchanged / edited / rejected rates, abstain rate, misconception precision once measured) as a panel in the existing ActivityAnalytics route.

**Why:** The capture columns ship with the pilot migration; the surface is deferred until real edit-rate data exists to design against.

**Context:** docs/design/ai-grading-assist.md §5.3 + Review record E3 disposition. Same route family and data source as the S7 analytics surface.

**Effort:** M (human) / S (CC) · **Priority:** P3 · **Depends on:** pilot producing ≥1 rev of real telemetry.

## AI grading: standing blind-sample audit on batch-confirm (E5; mechanism found by voice review)

**What:** A sampled fraction of queue rows occasionally presents WITHOUT the pre-fill; the teacher's blind grade is compared against the suppressed suggestion — a continuous mini-agreement-study guarding edit-rate telemetry against automation bias.

**Why:** Post-batch-confirm, confirmed-unchanged conflates "model right" with "rubber-stamped"; this is the audit that keeps the standing quality signal honest. Voice review found it rides the existing `study`-flag machinery (S effort, no new surface).

**Context:** docs/design/ai-grading-assist.md Review record, taste item T1 — ACCEPTED at the final gate (author, 2026-09-25); this entry is the implementation pointer.

**Effort:** S / S · **Priority:** P2 · **Depends on:** batch-confirm UX shipping (itself gated on D7 numbers + external-teacher reaction).

## AI at authoring time + feedback-only drafting (opportunities surfaced by the ai-grading-assist review)

**What:** Two zero-student-data AI features, separate from grading assist: (a) authoring-time AI drafting rubrics, level descriptors, anchor exemplars, and `answer:`/`solution:` keys; (b) AI drafting only `general_feedback` prose against a teacher-entered score.

**Why:** Both attack marking/authoring pain with no compliance footprint and no worker infrastructure; (a) directly raises the key quality the grading assist depends on. Recorded as complementary opportunities, not replacements — the review kept grading assist as the ratified direction.

**Context:** docs/design/ai-grading-assist.md Review record (outside voice F6, absorbed).

**Effort:** each S–M / S · **Priority:** P3 · **Depends on:** nothing; candidates for a light slice whenever grading-assist learnings suggest which pays first.

## AI grading: two decisions parked at the D11 promotion (eng review, 2026-09-25)

**What:** (a) Claim-enumeration scaling — the pending-work query is a latest-check × jsonb walk across all a teacher's activities per worker poll; pilot-fine, but the platform-side worker makes it standing DB load. Decide bounded claim scope (`section_checks.created_at` watermark) vs a 0036-pattern materialized pending signal. (b) Service worker host — a pull loop cannot live in an Edge Function; name where the platform-side worker runs.

**Why:** Both are promotion-time decisions deliberately NOT taken in the pilot drop (§3b EH-9/EH-16 of the design doc). Parked here so they are decisions, not 2am discoveries; the RPC identity seam (`p_teacher_id` for service_role) already lands in the pilot migration so neither forces a refactor.

**Context:** docs/design/ai-grading-assist.md §3b EH-9, EH-16; §7a.

**Effort:** decisions M / S · **Priority:** P3 · **Depends on:** first named external teacher / `platform_api` arc opening.

## ✅ BUILT 2026-10-04 — Service worker: recover from a stale shell after a deploy (found live 2026-09-26)

**As built** (author rulings 2026-10-04). The chunk-404 reload and the stale-document reload already existed; the gap was a tab held open across a deploy that fails at NOTHING (the worker checked for a new version only at page load and answered old chunks from its cache). Hit live: an editor tab ran the previous importer and turned a valid ```graph fence into plain text.
- **Update checks while open:** every 15 minutes and each time the tab becomes visible (`scheduleUpdateChecks`).
- **No reload under someone working (author ruling):** a new build only raises the `UpdateNotice` bar ("This page has been updated… Refresh now / Later") once the page is IN USE: a key or pointer press, or simply open for more than 10 seconds (`FRESH_LOAD_MS` — reading counts). The page reloads itself only when the update lands in the first seconds of an untouched visit.
- **Guards:** `e2e/sw/update-under-open-tab.e2e.ts` serves a copy of dist, changes its `sw.js` on disk and returns to the tab (three rows; red with the checks removed, red with always-reload); unit rows in `swRegistration.test.ts`.
- **The chunk-404 path follows the same rule (author: yes, 2026-10-04):** when a lazy chunk no longer exists on the server and the page is in use, `installStaleChunkRecovery` raises the notice and does not reload; the control stays dead until the user refreshes. An untouched, freshly loaded page still reloads once.

*The entry as filed:*

**What:** After a Cloudflare deploy, a browser holding the old SW shell can request purged hashed chunks — every route click fails ("can't open anything") until a hard refresh. Add chunk-load-failure recovery: catch vite's `preloadError` / failed lazy imports, force an SW update + one guarded automatic reload (sessionStorage one-shot against loops), and a red→green row in the sw e2e lane.

**Why:** The author hit this the day the queue-UI deploy landed; a hard refresh fixed it. Every student with the app open across a deploy is exposed to the same dead-end, and students won't know the hard-refresh incantation.

**Context:** `packages/app/vite.config.ts` (VitePWA: autoUpdate, precache index.html, CacheFirst `/assets/`), registration in `main.tsx`, lane `packages/app/e2e/sw/`. A spawn-task chip for this exists in the app; this entry is the durable copy.

**Effort:** S / S · **Priority:** P2 · **Depends on:** nothing.

## Glossary: five follow-ons the author listed and did not assume into scope (glossary /autoplan, 2026-09-27)

**What:** (E1) an A–Z index rail beside the default list; (E2) recently-viewed terms (session-local); (E3) read-aloud / pronunciation on a term; (E4) editor parity — the teacher previews the same popover from the editor; (E5) looked-up-terms analytics.

**Why:** Each is real value (E3 for ESL students, E5 as formative signal — the vocabulary version of the misconception sensors). The author's §3 said none is assumed into scope; the review deferred all five rather than cutting them.

**Context:** docs/design/glossary.md §3 and the CEO 0G table. E1 earns its place around ~200 terms (search already filters in one keystroke). E3 needs its own a11y/audio pass. E4 needs a viewer surface inside the editor (none today). E5 MUST ride the 0036 rollup pattern — never a hot-path counter (standing rule).

**Effort:** E1 S/S · E2 S/S · E3 M/M · E4 M/M · E5 M/M · **Priority:** P3 · **Depends on:** the glossary arc shipped; E5 on the first real student lookups.

## Glossary scope when co-ownership lands (glossary /autoplan, 2026-09-27)

**What:** Decide whether `glossary_entry` stays keyed `(owner_id, term_id)` or gains a course/collection scope when a second teacher co-owns catalogue activities.

**Why:** The store is owner-keyed (the 2026-06-19 tenant ruling). Under department co-ownership one course glossary would otherwise fragment into per-owner copies or need mirroring N times. A speculative `scope_id` column was REJECTED now (house rule: no speculative schema fields); this is the recorded input for the co-ownership arc's own design pass — the same precedent 0042 set for its owner predicate.

**Context:** docs/design/glossary.md Review record (CEO F5); migration 0043; `glossary_for_activity` resolves the owner from the activity, so re-pointing is a one-function change.

**Effort:** decision M / S · **Priority:** P3 · **Depends on:** the co-ownership arc's design pass.

## ✅ DONE 2026-10-07 — `--registry` is ambiguous beside `--skills-registry` and `--glossary` (glossary DX review, 2026-09-27)

**What:** Rename `pnpm import:batch --registry` to `--misconception-registry`, keeping `--registry` as a deprecated alias that prints one warning. DONE: parseArgs, `usageText()`, the header comment and every message now say the new name; the alias works and warns once per run on stderr. The W-11 parity row now asserts both spellings and matches whole flags (a bare `includes` let `--registry` be satisfied by `--skills-registry`).

**Why:** With three input files the bare `--registry` no longer says which registry. Renaming a shipped flag was out of the DX-polish scope of the glossary review.

**Context:** `scripts/batch-import.mjs` parseArgs + `usage()`; the W-11 flag↔usage parity test will cover the alias.

**Effort:** S / S · **Priority:** P3 · **Depends on:** nothing.

## A stale comment rides the NEXT server-bundle regeneration (glossary close-out, 2026-09-27)

**What:** Rewrite the `DefinitionMark` header comment in `packages/schema/src/inline.ts` (above `glossaryKey: z.string().optional()`): it still calls `glossaryKey` "reserved for the Phase 4 tenant glossary store (resolved at publish)… unused in Phase 2" and cites the dead renderer / `RUNTIME.md`. Since 0043 + the importer (`5c64be5`), `glossaryKey` is a `glossary_entry.term_id` set by the batch importer, and `content` is a BAKED copy the viewer replaces with the live row (glossary.md R9/L3/EN-4).

**Why not now:** both committed Edge Function bundles embed this file's comments verbatim, so a comment-only edit forces `pnpm bundle:viewer-server` + `bundle:grading-server` — and then the committed bundles stop hash-matching the DEPLOYED ones, which is this repo's primary deploy proof (CLAUDE.md, the sha256 method). A proof that reads "mismatch" over a comment teaches people to ignore it.

**Fold it into:** the next change that regenerates either bundle for a real reason (same commit, zero extra deploy). The three sibling comments (serialize.ts, Definition.ts, print/definitions.ts) were fixed in the close-out commit — they are not in a bundle.
**Priority:** P3 · **Owner:** whichever slice next touches `packages/schema` or `viewer/src/server`.

## Glossary v2 — two format asks from the curriculum side (their page, 2026-09-28; D40)

Filed by the curriculum builder with the v1 glossary (`glossary.md`, curriculum `f1faa07`). Their v2 ask 1 (typographic dashes fold to a hyphen in `termKey`) SHIPPED 2026-09-28 in `foldWithMap`. The other two need design, not just code — do them as one small arc with its own design pass and a curriculum-side ruling, the W-2 pattern.

**2. Scope variants to their locale.** Today a `us:` variant matches `[[…]]` and search in every display mode (the gate ruled cross-list display, D9). Their real case: *standard form* is the US name for a line's general form and the NZ name for scientific notation, so D40 omits that variant rather than let a US alias shadow an NZ word. Fixing it means resolution and search must know the viewer's locale — which only exists once the deferred per-teacher variant toggle (D9's other fork) does. **Decide together with that toggle**; until then the curriculum side's omission is the correct workaround. Touches `resolveTerm`, `buildGlossaryIndex` names, the importer (which has no locale today — a batch import would need the course's locale), and the variant-collision rule in `lib/glossaryFile.ts`.

**3. Same-locale aliases (`aka:`).** So `[[turning point]]` finds *vertex* and `[[chord]]` finds *secant line* with no second entry. A NEW header key is a format change: the curriculum side's CI (`scripts/check_glossary.py`, D40) and our loader both change, and the design must say whether an alias is displayed (a "also called" line?) or only matched, whether it counts as a name for the collision rule (it must), and whether cross-links fire on aliases. The author ruled both names acceptable "for now"; this is the lever for later.

**Effort:** 2 M/M (blocked on the toggle design) · 3 S/M · **Priority:** P3 · **Depends on:** a real authoring case that the workaround cannot absorb.

## Period kinds (their D49, `activity_defaults.year_plan`) — five wishes, FILED WITH TRIGGERS (C-77, 2026-10-06)

**What:** the curriculum side plans the year in six period kinds (activity, review, corrective, assessment, transfer, buffer; their §18: the teacher places every period, the platform may suggest, never schedule). Wishes they will point at from the boundary page after PR #46 merges: (1) a full-period mixed "review period" (D43's scheduler run longer and further back); (2) bank items retrievable by misconception id, and a corrective session routing each student to the corrective for their flagged ids, or the chain's discrimination items if none; ~~(3) a termly cumulative-test session from a separate item pool~~ **WITHDRAWN by their D51 (C-85, 2026-10-07): replaced by the printed exam, see "Printed exams and quizzes (their D51)" below**; (4) a way to mark a transfer task; (5) most optional, a teacher year view reading `year_plan`. Read the key from their graph, not this row.

**Cost reading given to them (B-95), not a ruling:** marking a transfer task is cheaper as a third `chain_role` value than as a new activity kind. `chain_role` is an importer-validated meta value read only for coverage (no column), so the change is the importer enum, the coverage rule (a transfer task is never a part), and the authoring prompt. A new kind would be the `pedagogical_role` enum (0037): a migration and a Bank-visible label.

**Claude's recommendations (the author asked, 2026-10-06; his to overrule).** Build as little new machinery as possible; four of the five reuse something that exists.
1. **Review period = mixed practice with two parameters, not a new engine.** Same scheduler, a session length (a full period) and a look-back (whole year, not the current chain). Built INSIDE the mixed-practice slice, so it rides that gate.
2. **Corrective routing = derive, don't capture.** Every stored check already keeps the misconception ids that fired (`section_checks.verdicts.misconceptionIds`, written by the grader). A corrective session reads a student's flagged ids for the chain from those rows, picks bank items tagged with those ids, and falls back to the chain's discrimination items. Needs: bank items carrying `mis.*` tags (their §17 contract), the attachments mirror (TODOS → "AI grading: consume misconception-attachments.txt", which then gets a second consumer), and one read RPC. ⚠ When `prune_section_checks` is armed, flags older than its horizon disappear; the corrective must read inside that window or keep a rolled-up flag.
3. ~~**Cumulative test = an ordinary authored activity, no new session type.**~~ **Superseded by D51 (2026-10-07): the test is a printed exam; see that section.** Original reading kept for the record: `submissionMode: locked` already gives one attempt (0040); the separate item pool is curriculum-side authoring. Platform cost: none beyond a way to label it an assessment (see 4). Build nothing until one is drafted.
4. **Transfer marking (and the test label) = new `chain_role` values, not a new activity kind.** `chain_role: transfer` (and, if the test needs marking, `assessment`): the importer enum, the coverage rule (neither counts as a part) and the authoring prompt. No migration. Keep `pedagogical_role` (0037, the Bank's label) unchanged.
5. **Year view = not now.** §18 says the teacher places every period; the platform may only suggest. When asked for, a read-only view of a class's activities grouped by period kind, with the suggestion as text, never a schedule.

**Order, if the gate opens:** 1 with mixed practice → 2 (needs banks + attachments) → 4 when the first transfer task or test is drafted → 3 needs nothing → 5 on request.

**Trigger:** (1)–(3) need §17 banks, which no chain has, and they sit behind mixed practice's gate (two chains with ratified banks). They enter the BUILD ORDER only when an authored draft is capped by one. (4) fires when the first transfer task is drafted. (5) waits for the author to ask. Ranking is the author's.

## Activity Bank follow-ons (0054, 2026-10-07)

- **The Bank's listing flag is client-writable, so the curator check is UI-only (found 2026-10-08, chain-hook eng review, outside voice #3; author ruled D6 = file it).** **What:** a teacher can list any activity they own in the Bank, a Bank copy included, by writing `activities.visibility = 'public'` directly, skipping `is_bank_lister()` and the "a copy can never be listed" rule in `set_activity_listing` (`0055_bank_authors.sql:111-116`); `list_bank` shows it because it filters on `visibility` (`0055:193`). **Why:** BK-3/BK-12 ruled that only allowlisted colleagues list and copies never list; today that holds by convention. The update policy is row-level only (`0013_student_identity.sql:152-157`). **Pros:** about three lines, because the chain-hook build adds a client-role guard trigger on `activities` (D4, the `users_timezone_guard` pattern, `0036:64-95`); refuse client-role changes to `visibility` in it. No app code writes `visibility` directly (it goes through `set_activity_listing`). **Cons:** one more guarded column, plus a re-run of verify-0054/0055. **Context:** two verify rows: a forged `visibility` write is refused, and the curator RPC still lists and unlists. **Depends on:** the D4 trigger (docs/design/chain-hooks-view.md → R3). **Trigger:** the chain-hook build lands (the trigger then exists), or a second allowlisted lister is added, whichever comes first.
- **A teacher pressing Check on someone else's published activity is recorded against it.** `check-activity` takes the caller's id with no role or ownership check (`packages/viewer/src/server/check-activity-handler.ts:387`), so any signed-in teacher who opens `/a/:id` and checks adds rows to the OWNER's Responses (unnamed, non-roster). Predates the Bank; the Bank's preview avoids it by rendering in print mode. Fix options: refuse non-student callers in check-activity (grading bundle + redeploy), or record but exclude teacher-role rows from the owner's views. **Trigger: the first stray teacher row seen in a Responses page, or before the Bank link goes to teachers at scale.**
- **"Newer version in the Bank" notice (BK-9).** Provenance is stored (`copied_from_version_id`); nothing reads it yet. **Trigger: the author republishes a fix that teachers' copies need.**
- **Listing by other teachers (BK-3).** v1 lists only caps-exempt teachers. Opening it needs curation, reporting and attribution design. **Trigger: a teacher other than the author asks to share their own activity.**
- **Attribution (BK-10).** Cards say "Activity Bank"; a personal name waits for the "how your name appears" control (STATE backlog). **Trigger: that control ships.**

## Printed exams and quizzes (their D51, pre-merge notice C-85, answered B-107, 2026-10-07)

**What:** a printed, supervised exam per term and a short quiz about every two weeks, authored as seeded templates, printed in a fixed number of forms with a key per form, own item pools, one skill per item (`x_item_skills`, an `x_` key, so dropped today), marked by hand. Graph key `activity_defaults.assessment` (the platform reads no `activity_defaults` key). Read the key from their graph, not this row.

**Already built (B-107 cites it):** per-form fixed seeds and per-form keys = the print route's Version selector (`printSeed(activityId, k)`, `packages/viewer/src/print/printShuffle.ts:110`; ActivityPrint values + key per version), capped at 4 versions (A–D); the header row (name/date/period/class/score + custom labels); explicit `calculator:` (never inferred from course).

**Gaps, each with its trigger:**
- **The assessment KIND** (their (a)): no `type:`/`role:` value fits. **✅ LIVE 2026-10-07 (`ead5c005`, pushed, both redeploys hash-verified, letter B-112). RULED YES by the author (C-86, 2026-10-07): new `activityType` values `quiz` and `exam`** (document field, `type:` already imported, prints its label; no migration), not `chain_role` and not `role:`. Their D51 ruling 12 records that no file is imported with them before they ship. Build = schema enum + importer `metaEnum` list + `activityTypeLabel` + drawer select + format doc/prompts (prompt:catalogue, capability facts unaffected). **Trigger: before the first assessment file is drafted.**
- **Form label on EVERY page** (today once, in the heading) and more than 4 forms if their `forms` value exceeds 4; **a cover page**; **marks beside each item** (no per-item marks field exists; only rubric maxPoints); **a page break before the calculator section** (= TODOS "Page breaks and keep-together", designed, unbuilt). **Trigger: the first drafted quiz or exam.** One design pass for all four.
- ~~**Hidden until released** (ask 2)~~ **REPLACED (C-86, D51 ruling 12): assessments are printed from the draft and never published or shared; OV-9 stands. A gate is needed only for on-screen testing, which D51 does not design.** Original reading: CONFLICTS with OV-9 "share = discovery, published = open" (`packages/app/src/lib/classActivities.ts:4-7`): any signed-in student can open any published activity by id. A print-only assessment needs no student access at all (print reads the draft), so the zero-build answer is "never publish or share it". A real gate is a security design + author ruling. **Trigger: an assessment that students must take on screen.**
- **Scan grading** (ask 5): `docs/design/photo-grading.md` (design only, 2026-06-16; its pipeline references are stale since S9, re-derive per P10). **Trigger: the author asks.**
- **Per-student practice record by skill** (ask 6): nothing built (number-facts has its own, RP-4). Needs skill-tagged practice, i.e. §17 banks + mixed practice. **Trigger: mixed practice's gate.**
- **Corrective completion per student and misconception** (ask 7): nothing built; depends on D49 wish (2) (corrective routing). **Trigger: the first corrective drafted.**
- **Teacher-chosen random form seeds** (author idea, 2026-10-07): today a form's seed is `print:<activityId>:v<k>` — fixed, derivable by anyone who knows the activity id. For a fully seeded quiz, let the teacher draw fresh random seeds per class sitting (stored server-side, never in the document) so a copied template plus the public seeding code cannot reproduce that class's numbers or key; the scan code then names the form AND its seed, so ask 5 grades against the right key. Note: it protects NUMERIC items; a multiple-choice or worded item still leaks its key to anyone holding the template. **Trigger: the first fully seeded quiz drafted (same design pass as the print layout).**
- **`x_item_skills` imported** (for 5/6): **Trigger: whichever of 5/6 is built first.**

## AI grading: consume misconception-attachments.txt (curriculum PR #5; platform slice after their merge)

**⚠ Mapping moved 2026-10-06 (their C-76, main `85b19ca`):** read `misconception-attachments.txt` at `85b19ca` or later (sha256 `9d0b6ba1…0622`), not an older copy. Four skills moved, and the rows for the three skills retired into their `skill-ids-retired.txt` are gone. The "79 pairs" count below predates it.

**What:** Three pieces, in order: (1) a small migration replacing `misconception_registry.skill` (nullable text, NULL on all 35 live rows, zero code readers — verified 2026-10-01) with `skills text[] not null default '{}'` + verify rows; (2) an importer pass mirroring `misconception-attachments.txt` pairs (`skill.id   mis.id`, comment-and-line grammar, 79 pairs at review) into that column on every `import:batch` run, fail-soft like the registry mirror; (3) the grading worker's prompt builder filters registry entries to the item's skill — which first needs the claim payload to EXPOSE the item's skill (activity-level `skill:` meta → claim item), a small 0042-family RPC addition.

**Why:** Completes EH-7's skill-attachment half (docs/design/ai-grading-assist.md §3b): today the prompt carries ALL registry entries; skill-filtered entries are the D5 quality lever. Format review passed 2026-10-01 (record on the boundary page): every pair resolves against both registries; many-to-many confirmed (26 of 35 multi-skill), which is why the single `skill` column dies.

**Context:** github.com/ZanReed/curriculum PR #5 (open, CI green, awaiting author merge); boundary page review row 2026-10-01; scripts/batch-import.mjs `syncMisconceptionRegistry` (the pattern + its return=representation lesson); packages/grading-worker/src/promptBuilder.ts.

**Effort:** S–M / S · **Priority:** P3 (model half parked until the GPU box; no urgency before it) · **Depends on:** PR #5 merged.

## Graded uploads of drawn student work (curriculum wish, 2026-10-01 — "the endgame for drawn work")

**What:** Students draw on paper (nets first), photograph/scan, upload; the grader interprets the drawing against a rubric and pre-fills the teacher's queue. Author-raised via the curriculum side's Y7 start table; named drivers: Phase 3's Y7 nets (S82 — currently narrowed to "identify and complete" because drawings can't be graded) and the statistics chains' "draw" items.

**Why:** Unlocks item types the curriculum currently designs AROUND. Not greenfield: docs/design/photo-grading.md already rules the pattern (model pre-grades → teacher reviews → never authoritative; machine confidence never reuses student confidence), ROADMAP 2.8 covers the upload/media half, and the 0042 suggestion store + confirm flow is the live grading machinery it rides — this wish is largely the composition of three existing pieces plus vision-model evaluation.

**Context:** boundary page change-log row 2026-10-01; docs/design/photo-grading.md; ROADMAP 2.8; docs/design/ai-grading-assist.md (the suggestion/confirm rails). Vision grading needs its own model validation (the E2b/golden-run discipline, visual edition) and its own compliance row (student photos may capture more than the drawing — hands, desks, names on pages).

**Effort:** L / M · **Priority:** P3 (non-urgent by the wishers' own framing) · **Depends on:** Y7 figure/chart arc (nets rendering comes first), and realistically the AI-grading model half unparking (same GPU/hosted question).

## Practice blocks — D43 / §17 wish set (curriculum, 2026-10-02) — NEEDS A DESIGN PASS BEFORE ANY CODE

**What:** Six wishes, posted as pointer rows on the Curriculum → Platform page under "Practice blocks: D43 and §17 (2026-10-02)": two practice session types (`practice.fluency`, `practice.mixed`) separate from activities; a spacing scheduler that places confusable skills together; a per-student, per-fact fluency engine that treats wrong and slow answers differently; parametric practice items; diagnostic sessions (class-entry with a termly re-run, late-joiner) plus the class recommendation; period assembly (activities + practice blocks). **Read the rules from the artifacts, not this row:** `decision-log-additions.md` D43 and `authoring-principles.md` §17 at github.com/ZanReed/curriculum `c136790` (graph v0.15.2).

**Why:** D43 rules that an activity is capped and the period is no longer its unit, so roughly half of every period is unplanned until practice blocks exist. This is the curriculum's answer to the ROADMAP's own "retrieval practice and spaced practice … out of scope until Phase 4+" line — it pulls that forward.

**Context (known overlaps; re-derive at kickoff, P10):** ROADMAP 2.5a/2.5b (authoring-time and runtime parametric templates — the importer has no template syntax today); the Activity Bank's existing `role: practice` label (a DIFFERENT thing — an activity role, not a practice block); per-student mastery is new student-derived personal data → `docs/compliance/data-map.md` + `retention-policy.md` ride the migration (CLAUDE.md rule); the analytics rollup/census machinery (0036) is the nearest existing per-student aggregate. Curriculum-side still open per D43: the fact scope per year, the fluency criterion for non-multiplication facts, a Y7 entry bank, and §17 banks for chains already drafted — so the BANK CONTRACT (item format) is a joint question to settle early on the boundary pages, not assume.

**Design:** [practice-blocks.md](docs/design/practice-blocks.md) — APPROVED 2026-10-02 (slices 1–2; mixed practice, the diagnostic's skill half and period assembly get their own pass). The curriculum side answered the eight joint questions in their decision log (`de97186`, D43 amendment); the "still open" list in **Context** above is superseded by that entry and by the doc's Open Questions.

**Effort:** XL (an arc, several slices) · **Priority:** RANKED 2026-10-02 — design APPROVED (BUILD ORDER item 3); slices 1–2 LIVE 2026-10-05/06; remaining builds in the order fluency + diagnostics → mixed practice (gated on two chains with ratified banks) → period assembly (item 6) · **Depends on:** a design pass (`/office-hours` → `/plan-ceo-review` for scope, then `/plan-eng-review`), and the curriculum side's bank contract.

## Flaky under load: `Bank.test.tsx` "offers the guide only where there is one, and shows its text" (2026-11-18)

A `waitFor` timeout, seen twice in six runs of the app suite, each time with typecheck and lint running beside it (inside `pnpm verify`, or in parallel). Every run of `pnpm -r test` on its own passed. It is unrelated to the change being verified (the review re-try path). STATE's one-off list asks for the name when a flake recurs: this is the name. **Trigger:** it fails in CI, or a third time locally; then raise that test's `waitFor` timeout or find what it waits on.

## Flaky in CI: `ActivityResponses.test.tsx` "J and K step through the list as shown, but not while typing" (2026-11-17)

Failed once in CI (run 44076217749, main 5449b0be, a STATE-only commit): `expected '' to contain 'maya@school.example'` at line 701, inside a `waitFor`. The DOM dump shows the list rendered with no row selected yet, so the J keypress landed before the handler was ready, or the selection read ran first. It passes locally and on every other CI run. Same family as the `Bank.test.tsx` flake above: a `waitFor` racing the render. **Trigger:** a second CI failure; then wait for the list's keyboard handler (or the first row's selection) before pressing J, rather than raising the timeout.

## Review period: copy and edge cases left after slice 5 (2026-11-18)

From slice 5's review (review-period.md → "As built — slice 5"). None is wrong behaviour; each is wording. **Trigger:** a student or teacher is confused by one, or the next review-period change touches these screens.
- **After a finished review, the student's screens say "practice" again.** The `done_today` card reads "You've done today's practice", and Today's row flips from "Review" to "Practice … Done ✓". This is because 0091's preview sends `review: false` once the review is done. Fixing it needs a `reviewed` flag on the preview (a migration).
- **"Finish here" on a part-answered review shows "Review done" with "Practise again" under it.** Tapping it resumes the rest of the review: right behaviour, odd words. The mirror case: finishing an old daily practice on a review day says "Practice done", and "Practise again" then starts the review.
- **A review stopped with every planned question answered and a re-try still waiting resumes as "You stopped at question N of N"** (`lib/mixedPractice.ts` nextSeq). Pre-existing since slice 4.

## Skills diagnostic, with seeding, and the re-teach suggestion (RULED 2026-11-17, unbuilt)

⚠ **Mirroring trap (review-slice-3b finding, 2026-11-18):** once 60e36b25 is mirrored without the diagnostic keys, `sync_mixed_settings` refuses the same revision with more keys. The build needs a fresh curriculum revision, or a migration that lets a revision gain keys. See review-period.md → slice 3b.

**What:** a start-of-term skills check per class, made of bank items on each chain's `diagnostic_skills`. A secure skill is seeded into mixed practice (step 2, due in 7–13 days). A gap suggests the skill's Developing-tier lesson, which the teacher can give to some students only (R-3: a per-student list on the class's activity). A seeded skill that is wrong on its first two tries is paused and flagged. Design and rulings: [skills-diagnostic.md](docs/design/skills-diagnostic.md) §0 (R-1..R-4 and SD-*, author "Yes to all").

**Trigger:** the curriculum side's first prerequisite bank PR (C-194: no date; D55 amendment item 4). The gap half also needs a drafted Developing lesson (702–708: none yet).

**Owed before the migration goes live:** a counsel question on the new store of student answers (SD-11, like Q10 / Q11(b)), and the prune's arming checklist (disarmed, `prune_is_unscheduled` row).

**Effort:** L (five slices, §6, plus R-3's per-student list) · **Priority:** BUILD ORDER item 6, after form grading · **Depends on:** the `diagnostic_skills` registry key and the two item keys from the curriculum side; the importer accepting `ext.*` bank skills.

## Practice blocks: an individual probe for a late joiner (scope review, 2026-10-02 — DEFERRED by the author)

**What:** Let a teacher open a fact probe for ONE named student, shown beside the class's last snapshot. It is the facts half of D43's late-joiner diagnostic; the skills half waits for practice banks.

**Why:** In the approved design a student who joins after the class probe closed gets no fluency reading until next term. Deferred, not cut: no student has joined late yet, and the intake rule says a wish gets a trigger.

**Context:** [practice-blocks.md](docs/design/practice-blocks.md) → Probe lifecycle. It adds a per-student scoping dimension to `class_probes`, which every lifecycle rule (one open probe per class, the snapshot, the minimum-students count) then has to handle.

**Effort:** S–M / S · **Priority:** P3 · **Trigger:** a student joins a class after its probe has closed · **Depends on:** practice-blocks slice 1 shipped.

## Practice blocks: a calibration export of raw fact attempts (scope review, 2026-10-02 — DEFERRED by the author)

**What:** An author-run script producing per-fact-family response-time distributions (raw and net of the typing baseline) with NO student identifiers, readable by the curriculum side.

**Why:** Raw attempts are kept for the school year on the stated ground that they recalibrate the fluency criterion (D43 calls the 3-second target a working definition). Until this exists, that retention reason has no reader — the P1 rule (a primitive is not delivered until something calls it) applied to a retention window.

**Context:** [practice-blocks.md](docs/design/practice-blocks.md) → premise 5 and "Roll-up and prune". Shape it against real data, which is why it waits.

**Effort:** S / S · **Priority:** P2 once triggered · **Trigger:** the first real probe closes · **Depends on:** practice-blocks slice 1 shipped.

## Practice blocks: leave one student out of the class result (design review, 2026-10-02 — filed with a trigger)

**What:** A per-student control on the snapshot's results that leaves a student out of the class median, with the reason kept on the row.

**Why:** The clock starts when a fact is painted, before a screen reader has finished speaking it, so a student using a screen reader or switch access is measured slow by construction. Slice 1 only SAYS so on the results screen (DR-23).

**Pros:** The class verdict stops carrying a reading the teacher knows is unfair. **Cons:** A new stored flag, an audit row, and one more thing the snapshot at close has to fix in place; one student rarely moves a median of thirty.

**Context:** [practice-blocks.md](docs/design/practice-blocks.md) → "Design review", DR-23, and "Responsive and accessibility". Decide at pickup whether it also suits a student with a known accommodation who uses no assistive technology.

**Effort:** S / S · **Priority:** P3 · **Trigger:** the first class that includes a student using a screen reader or switch access, or the first teacher who asks · **Depends on:** practice-blocks slice 1 shipped.
