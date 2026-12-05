# Drift audit

Compare what the documents claim against what the code does, and the documents against each other. The output is a ranked findings report (confirmed drift first, then long-term risks), NOT fixes — fix mechanical items only when the author says to, and bring structural items to discussion. This skill encodes the 2026-07-10 audit method that found stale version constants, "not implemented" status lines on shipped features, and superseded architecture sketches.

> **⚠ REWRITTEN 2026-08-17, and the reason is this skill's own cautionary tale.** The original checklist audited `packages/renderer`, `packages/renderer/RUNTIME.md`, `ingest-submission`, `bundle:renderer`, `STORAGE_SCHEMA_VERSION`, the wire-version ladder, and `_shared/graph-kit-manifest.ts` — **every one of them deleted at S9 (2026-08-14) or the D-13 R2 teardown (2026-08-15)**. Three of its eight sections pointed at nothing, which is worse than pointing at nothing loudly: **a section with no target reports "clean" forever.** The 2026-08-17 audit found this only because it read the checklist against the repo before running it. Hence §0 below.

## When to run this (added 2026-08-22 — the schedule question, answered)

**Not every session.** The temptation is real and the failure mode is worse than
the drift: most sessions produce none, so an audit that reports "clean" eight
times running stops being read carefully — and the ninth, the one with a finding,
gets skimmed. Same dynamic as a flaky test. This audit also costs ~30 tool calls,
live database reads and a full `pnpm verify`; spending that after a five-call
session buys nothing.

**The cheap half runs every session instead.** CLAUDE.md's *Session close-out* is
four questions scoped to what that session CHANGED — new schema field, touched
migration/deploy/constant, deleted anything, STATE still honest. That is where
most drift is cheapest to catch, because it is caught at the moment it is
created.

**Run THIS, in full, on a trigger:**

- **After any package, file, or feature DELETION.** The highest-yield trigger by
  far, and the one this skill exists to remember: S9 deleted `packages/renderer`
  and left five docs citing `RUNTIME.md` (two with broken links), three sections
  of this checklist pointing at nothing, and four schema fields whose
  implementation had gone.
- **After a schema change lands** — a new block type or field is the moment the
  §9 orphan class is created.
- **Before another person touches the repo.** Every doc this finds stale is one
  they would have believed.
- **When a session ends with several unrelated arcs** (the 2026-08-22 case: a
  four-slice feature, a CI change, two flake fixes and an incident).
- **Otherwise roughly every two weeks**, as a floor rather than a rhythm.

**2026-08-23 — the trigger list earned its keep, in the newest way yet.** The run
after a two-slice session found FIVE drift items and **every one had been created
in that same session**, hours earlier: four docs and one SOURCE comment saying
the reference panel's screen surface was dead or deferred, written before the
slice that shipped it. Nothing in the older repo had drifted at all. Two of the
five were in a paragraph that a PREVIOUS audit had already corrected once. So the
highest-yield trigger is not only DELETION — it is **any session that both
changes reality and writes about it**, because the writing races the shipping and
the docs lose. Corollary for the report: rank self-created drift first; it is the
freshest, the most confidently wrong, and the least likely to be caught by
anyone else.

**The audit should be getting CHEAPER.** Every finding converted into a guard
bound to output is a section that stops producing findings. If a run keeps
surfacing the same class, that is a signal the guards are not being written — not
that the audit needs running more often. Watch for the half-fix in particular: on
2026-08-22 §9 found `hasConfidenceRating`, which eng review A10 had already
half-acted-on in August (it deleted the print row and left the schema fields, the
editor control and the wire). **A finding that gets half-acted-on comes back.**

## Ground rules

- Precedence when sources disagree: **code > STATE.md > ROADMAP.md** (ROADMAP's own charter says so). A doc contradicting code is drift in the doc, not a bug in the code.
- "Mechanical" fixes (safe to apply on request): stale constants/sizes, status lines, pointers, annotations. "Structural" issues (discuss first): checklist gaps, budget trends, process hazards.
- When fixing a doc that pins a number the code owns, **prefer pointing at the source over re-pinning** ("run `node scripts/check-perf-budget.mjs`; caps live in `scripts/perf-budgets.mjs`") so it cannot rot again. STATE.md carried three different entry-chunk numbers in two of its own rows before this rule was applied there.
- **Annotate, never rewrite, a doc that describes retired infrastructure.** A shipped feature's design doc is also a historical record of how it shipped. Add a dated `> ⚠ INFRASTRUCTURE ANNOTATION` block above the status line naming what died and where the live mechanism is now; leave the original text intact. Four design docs got this treatment on 2026-08-17 (R2 kit hashes, `ingest-submission`, `publish-activity`, `upload:graph-kit`).
- **Verify against the live schema/platform, not against migration filenames.** The 2026-08-17 audit's biggest find (a student-name column undocumented since 0001) was invisible to diff-reading and obvious to an `information_schema` sweep.

## Checklist

Work through each item; skip none silently — say "clean" per section in the report.

**0. Audit this checklist first (the S9 lesson).** Before running anything, confirm every file, script, and constant named below still exists (`ls`, `grep`, `git log -1 -- <path>`). A section whose target was deleted must be reported as a finding about THIS SKILL, not silently skipped and not reported as "clean". Fix the checklist in the same pass if the author agrees.

**1. Version constants and version stamps.** Read the truth from source, then grep every doc that quotes it:
- `ACTIVITY_SCHEMA_VERSION` — `packages/schema/src/upgrade.ts` (the document model's version, bumped by an upgrade path; read the value from the file, this bullet pinned it until 2026-11-30).
- `SANITIZER_REV` — `packages/viewer/src/sanitize/sanitize.ts`. **It is COMPUTED** (`SANITIZER_ALGO_REV` + an fnv1a hash of the spec material), so the check is *inverted*: no doc may pin a literal rev **UNGUARDED**. ⚠ **Corrected 2026-08-21** — this bullet used to say "no doc may pin a literal rev; a doc quoting one is drift by construction", and that produced a phantom finding. The repo pins the value ON PURPOSE in `packages/viewer/tests/printShuffle.test.ts` so a move cannot happen accidentally (a moved rev means both bundles regenerate and a `get-activity` redeploy is owed). A value quoted alongside that guard, or recorded in HISTORY as an observation, is not drift. An unguarded literal in a live doc still is.
- `POLICY_VERSION` — `packages/app/src/lib/policyVersion.ts` (in-product, student/teacher-facing).
- **Doc-local compliance stamps** — `docs/compliance/retention-policy.md` and `data-map.md` each carry their own `draft-N`. These are deliberately separate from `POLICY_VERSION`, and unifying them is **counsel packet Q8**. Check all three are internally consistent and that the divergence is still explicitly recorded rather than accidental.
- `MATHLIVE_VERSION` — pinned in `packages/graph-kit/src/mathlive-setup.ts` (⚠ this bullet said `packages/app/src/lib/mathlive-setup.ts` until the 2026-08-24 §0 pass — a ⚰ path that has never existed, do not look for it) and **self-guarding**: `packages/app/vite.config.ts`'s `activity:mathlive-fonts` plugin fails the BUILD if the pin drifts from the installed package. Note the guard exists; do not re-verify by hand.
- ⚰ **Dead, do not look for:** `STORAGE_SCHEMA_VERSION`, the published-page wire ladder, `ingest-submission`'s accepted-versions list. `packages/schema/src/submission.ts` still defines wire schemaVersions **1–9** (this bullet said "1–3" until the 2026-08-22 run read the file) for the `submissions` table (**dropped by 0114**, 2026-12-04) — flag any doc that presents that ladder as a live contract.

**2. Bundle sizes and budgets.** `scripts/perf-budgets.mjs` is the ONE home for every ceiling, with its reasoning. Two families:
- **Edge Function bundles:** `VIEWER_SERVER_MAX_KIB` / `GRADING_SERVER_MAX_KIB` vs the committed `supabase/functions/_shared/*.bundle.js` (`wc -c`). CI guards staleness and, since 2026-12-04, a >15% jump from `SERVER_BUNDLE_LEDGER` (`server-bundle-ledger.test.mjs`), not ceiling values — that is this audit's job.
- **Built SPA:** `node scripts/check-perf-budget.mjs` prints every row with its
  cap. ⚠ **DO NOT PIN THE ROW COUNT HERE — this bullet has now circulated a stale
  one twice** (it said 12, then 16; the 2026-08-23 run read 18 after the zod
  ledger + shell-absence rows landed). A checklist that warns about stale figures
  while carrying one is the exact failure §0 exists for. Read the count from the
  run; the caps and their reasoning live in `scripts/perf-budgets.mjs`.
- Flag anything within ~15% of its cap: the budget ladder should be *scheduled*, not discovered mid-feature. **Read the current numbers from `node scripts/check-perf-budget.mjs`; do not pin one here.** This bullet pinned "156.4 KiB" from 2026-08-18 until the 2026-08-21 audit found it reading 157.4 — a checklist that warns about circulating stale figures, circulating a stale figure. The shell-slim ladder is PARKED (TODOS.md names the one trigger to resume). Prefer flagging a row that has MOVED toward its cap since the last audit over a raw percentage — the headroom policy is ~10%, so a freshly-calibrated row always sits near 90% and a raw threshold flags every healthy row. DECISIONS: "a budget that can only ever loosen is a fossil."
- **`index.html modulepreloads the shell` reading `0/0` is CORRECT under Vite 6**: the shell is the entry chunk alone, so there is nothing to preload. The row exists for Vite 8 (~18 shell chunks); see its comment in `check-perf-budget.mjs` before reporting it as vacuous (nearly a false positive, 2026-11-30).

**3. Design-doc status banners.** Since 2026-11-30 every `docs/design/*.md` opens, right under its `# ` title, with ONE line: `> **Doc status (checked YYYY-MM-DD): <STATUS>.** <what is true now>`. STATUS is one of SHIPPED, PARTLY SHIPPED, RULED, NOT BUILT, DESIGN ONLY, SUPERSEDED, REFERENCE. `scripts/tests/design-doc-status.test.mjs` already checks the FORM (the banner exists, the value is one of the six, links resolve, a SUPERSEDED banner links its successor, a doc naming an S9-dead mechanism says so). It cannot check the banner is TRUE, so that is this section's job:
- **Read the banner, not the old status lines under it.** Those are kept as written, as the record, and many are stale by now ("Nothing is built", "unpushed"). The grep for four spellings of `Status:` that this section used to carry is retired with them; do not bring it back.
- **Check each banner's claim against STATE, TODOS, the doc's own "As built" sections and git.** Re-derive; the banner is a claim (P11). Look hardest at the non-SHIPPED values (PARTLY SHIPPED, RULED, NOT BUILT, DESIGN ONLY), since those are the ones a later slice silently makes false, and at a checked date older than the doc's last commit (`git log -1 -- <doc>`).
- **Banners written in the same session are the likeliest to be wrong.** The 2026-11-30 audit, run hours after the banners went in, found two of them off: `review-period.md` said "slices 2–5" when all five were built, and `media-submissions.md` said "live for pilot classes" while `photo_clearance` was still off. Same lesson as 2026-08-23: the writing races the shipping.
- **REFERENCE docs have no ship status by design** (`ux-lens.md` is a review instrument; `checked-state-families.md` and `curriculum-alignment.md` are standing contracts). Do not report them as status-less: three audits did, before the banner existed.
- **"Cites a dead mechanism" is NOT drift when recording the death is the doc's job.** `s9-cutover.md` specifies the deletions, `manual-grading.md` is SUPERSEDED, and `strict-grid-editor.md` makes a NEGATIVE claim ("NO `publish-activity` redeploy"). The banner's S9 sentence covers the rest. Ask what a sentence is DOING (asserting the mechanism is live, or recording that it died) and annotate only the first kind.
- A shipped doc carries an as-built-deltas note where the implementation diverged (pattern: `vocabulary-definitions.md`, `interactive-graph-block.md`). Never delete a superseded doc that other docs cite.
- **When you fix one, rewrite the banner and its checked date in the same commit** (CLAUDE.md → Doc map). Leave the old status lines alone.

**4. ROADMAP annotations.** Shipped items get ✅/strikethrough in the at-a-glance table and phase bodies (policy 2026-07-11: light sweep at ship time, not annotation-free). Architecture sketches contradicted by the as-built shape get a correction note pointing at the design doc, so later phases (2.8/2.9 cite earlier patterns as precedent) build against reality. ROADMAP's pre-2026-07-28 phases predate the components-as-data rewrite — check its own warning banner still says so.

**5. STATE.md internal consistency.** STATE is session-appended and rots inward:
- Older "Current focus" narratives instructing something a newer line or Status-by-area row says was retired.
- **The same fact stated twice with different numbers** (three entry-chunk figures, 2026-08-17). Prefer deleting both and pointing at the tool.
- **Standing rules parked in "Pending author actions" belong in CLAUDE.md** — STATE sections get *replaced* every session, so a prohibition living there is a prohibition with an expiry date. The prune-arming rule was found this way.
- Check STATE against its WORD budget (`scripts/tests/state-budget.test.mjs` — read its header; the ~150-line rule is dead, and this bullet still cited it until the 2026-10-07 §0 pass).

**6. Deploy-state and migration sync.**
- `supabase/config.toml` is the authoritative per-function `verify_jwt` record; confirm it lists exactly the functions in `supabase/functions/` and that its prose header does not contradict its own entries (its opener claimed "three anonymous functions" against two entries until 2026-08-17); it recurred 2026-11-30, when the header still called `get-activity` "the one anonymous function" eleven days after `photo-handoff` became the second). STATE's Status-by-area row for the functions had the same stale count: a row that COUNTS functions or cron jobs is drift waiting to happen, so point it at `config.toml` / `cron.job` instead.
- Verify live FLAGS with `list_edge_functions` — read the `version` field, NOT
  the `entrypoint_path` suffix beside it (that misread produced a false
  "verified live" stamp twice). ⚠ **But `version` does NOT prove the code
  changed, and 2026-08-23 is the third generation of this trap:** a successful
  `deploy:get-activity` left `version` 24, `updated_at` byte-identical and
  `ezbr_sha256` unchanged, and an audit concluded "not deployed" twice on that
  evidence before grepping the deployed source and finding the change live.
  **To verify CODE, `get_edge_function` and grep for a marker unique to the
  change** — a bumped constant, a new identifier, plus the ABSENCE of a string
  the old version carried. Treat an unmoved version as no information at all.
- `supabase/migrations/README.md`'s index is GUARDED since 2026-10-07 (`scripts/tests/migrations-index.test.mjs` — it had stopped at 0043 while 0044–0053 landed). The guard checks a row EXISTS, not what it says: read the newest rows against their migration headers.
- Migrations named in docs vs `supabase/migrations/`; migration *ranges* claimed by the compliance pack (see §7).
- ⚰ **Dead:** kit-manifest sync, R2 upload ordering, ingest-before-republish. Nothing uploads anywhere.

**7. Compliance pack currency.** Read by counsel, not by tests — and the pack fell three migrations behind before 2026-08-17.
- **Guarded now:** `scripts/tests/data-map-coverage.test.mjs` sweeps migrations for person-referencing columns and fails if a table is undocumented or `data-map.md`'s stated migration range falls behind. `retention-windows.test.mjs` pins retention-policy's windows against migration SQL.
- **NOT guarded, so check by hand:** whether `retention-policy.md` has a row for every new table holding or summarizing student data, and whether any factual claim about production has expired. The 2026-08-17 audit caught it asserting "no rollup advances a watermark today" hours before a cron made that false.
- Cross-check live counts a doc states as fact (`execute_sql`) — the pack asserted "no real personal names are stored" after one had been.

**8. Cross-references, guards, and README durability.**
- Every `DECISIONS →`, `HISTORY →`, and design-doc link in STATE resolves to a real file/heading. A scripted check that matches `→ "Heading"` reports a FALSE miss when STATE wraps the quoted heading across two lines (2026-11-30: "Calculator feature scope"); join the lines before matching.
- Run the drift-guard tests: `node --test scripts/tests/*.test.mjs` — **read the count from the run, never from here** (this bullet pinned 54, STATE pinned 73, the run on 2026-08-22 said 98) plus the app-side lockstep guards (`markdownImportPrompt`, `blockTypeGuards`, `importFormatRegistry`).
- Test counts quoted in STATE vs actual `pnpm test`.
- README deliberately carries no build status — confirm none crept in. Its CI paragraph describes a *mechanism*, which is durable and fine. Confirm the add-a-block-type checklist still matches the real wiring surface.

**9. Declarations without consumers (added 2026-08-21 — the highest-yield sweep this repo has).**
FIVE instances in two weeks, all the same shape: a schema field or registry
declaration survives, its implementation does not, and the suite stays green
because the guard compares two DECLARATIONS rather than checking output.

| what declared it | what had died | found by |
|---|---|---|
| registry `numbered: 'always'` (8 types) | the renderer's `isNumberedBlock` | the viewer-numbering slice |
| `LABELED_BLOCK_TYPES` | — (hand-maintained list) | the answer-key slice |
| block `workSpace` (4 types) | the renderer's per-block emit | the print-gap triage |
| `Row.gridLines` | the renderer's `data-grid-lines` | the print-gap triage |
| `**bold**` in fence bodies | never existed; the doc promised it | **printing a page** |

The sweep: for each field in `packages/schema/src/blocks/*.ts` and each key in
the viewer registry, grep for a **rendering** consumer — `packages/viewer/src/blocks/`,
`container/`, or the print CSS. A field read only by the editor, only by
`serialize.ts`, or only by its own tests is a candidate. Two of the five above
reached PAPER, so weight print-affecting fields first.

**2026-08-22 — the sweep run over EVERY field, not only the new ones, found FIVE
more classes (choice `image`/`graph`, `ListItem.children`, the graph feedback
knobs, `ActivityDocument.calculator`, `isCheckpoint` + the flow modes — docs/HISTORY.md
"S9 left FIVE MORE ORPHAN CLASSES").** One cause: the implementation died with
the renderer/runtime, the declarations did not. So after any DELETION, the
claims-grep (P5) must also walk (a) `packages/schema/src` comments in the
present tense, (b) the editor's controls (`ActivityConfigDrawer`, `*Settings`,
NodeViews) and (c) importer keys — each one is a declaration that can outlive
its consumer. Run the full-field sweep, not the new-field sweep, on the
deletion trigger.

**The tell that this class is present:** a source comment describing behaviour
in the present tense with no code beside it (`packages/viewer/src/styles/viewer.css` — the 2026-08-22 §0 pass found this skill naming `src/viewer.css`, a path that does not exist — said "a single problem
can override the work space" for four months while nothing set the property).
Grep comments for "can override", "is honoured", "resolves to" and check each.

**When you find one, the fix is not just wiring it** — the guard must bind to
OUTPUT, or it re-rots. `scripts/tests/batch-import.test.mjs` §A (bundles and
RUNS the pipeline) and the `structure/*` rows in `print-rules.e2e.ts` (assert
computed style) are the patterns; a grep-for-the-import-string test is not.

**10. Generated, author-refreshed artifacts (added 2026-12-05; the gap is
recorded in docs/HISTORY.md → "The drift audit has no section for GENERATED
AUTHOR-REFRESHED artifacts").** §0's mirror image: a section whose target died
reports "clean" forever, and **an artifact with no section is never audited at
all.** These three are written by `pnpm import:batch` (a `--dry-run` writes
them too):
- `docs/misconception-manifest.md`
- `docs/skill-coverage-manifest.md`
- `docs/skill-coverage.json`

CI can never regenerate them, because the catalogue lives outside this repo,
and must never gate them (CLAUDE.md → Doc map rules this for the two coverage
files; the misconception manifest's own header says "do not add one"). So
nothing says when they have gone stale.

**Their inputs are wider than the catalogue `.md` files, so no date check can
clear them.** They also move when: a catalogue file is deleted or renamed (no
mtime changes), the `--skills-registry` file changes, an activity is published
or unpublished live (the coverage files count published parts), or the importer
code in this repo changes (`batchImportPipeline.ts` is bundled on every run).
Do not short-circuit on dates; regenerate and diff.

1. **Regenerate**, exactly as the author normally does: `pnpm import:batch
   <folder> --owner <email> --dry-run`, with their usual registry flags (a
   missing `--skills-registry` alone rewrites the coverage files), their usual
   `--owner`, and `.env.supabase` pointing at the LIVE project (a different
   owner or database flips every `published` value). Ask the author for the
   folder and flags; do not guess between candidate folders.
   `BATCH_IMPORT_OUTPUT_ROOT` must be UNSET (it sends all three files outside
   the repo). A dry run writes no rows; it reads, and calls the sync RPCs with
   `p_apply: false`.
2. **Prove the write happened before trusting the diff.** The output must
   contain both `manifest written to` and `coverage written to`. Many refusals
   (missing env, unreadable or refused registry, duplicate keys, refused
   mirror) exit before the write, and an empty diff after one of those is NOT
   clean. Also read the run's skipped/unreadable-file lines: a skipped file
   drops out of both artifacts and shows up as a removal that is not drift.
3. **Diff, record, restore.** `git diff --stat` on the three files. Empty, with
   step 2 satisfied → clean. Non-empty → a finding: show the diff stat and name
   which input moved (catalogue edit, deletion, registry, publish state,
   importer code). Then `git checkout --` the three files unless the author
   says keep: this checkout is shared by parallel sessions, and a dirty
   snapshot gets swept into someone else's commit.

**Could not run** (no catalogue folder, no service-role key, a cloud session):
report §10 as NOT RUN with the reason. Never report it as clean.

⚠ **Not `docs/catalogue-authoring-prompt.md`.** It is also generated, but from
code in THIS repo, and `catalogueAuthoringPrompt.test.ts` already fails the
build on drift. The same goes for `docs/function-index.md`
(`function-index.test.mjs`) and `docs/capability-facts.json`
(`capabilityFacts.test.ts`). If a NEW generated, author-refreshed artifact
appears, add it to the list above in the commit that creates it.

## Report format

Lead with a one-paragraph TLDR (clean / N findings). Then:
- **Confirmed drift** — doc says X, code/reality says Y, with `file:line`, ranked by blast radius. **CLAUDE.md first** (it steers every AI session), then anything counsel reads, then STATE, then design docs.
- **Long-term risks** — trends and process hazards, each with a concrete recommendation.
- End by offering to apply the mechanical fixes as one docs commit, leaving structural items for discussion.

**Report your own false positives.** If a finding dissolves on closer reading, say so in the report rather than quietly dropping it — a checklist that produces phantom findings gets trusted less than one that admits them, and the phantom usually points at a real gap in the *method* (the `**Status:` grep, 2026-08-17).
