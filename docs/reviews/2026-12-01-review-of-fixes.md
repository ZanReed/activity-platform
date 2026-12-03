# Review of the 2026-11-26 review's fixes — 2026-12-01

**Range:** `44ae27af..9d41aad2` on `main` (169 commits, the fixes logged in
[2026-11-26-code-review.md](2026-11-26-code-review.md)). Read-only: nothing
was changed or fixed. Six reviewers each read one batch at HEAD. Every finding
below was then re-checked by hand against the code at `9d41aad2`.

**Summary.** The range is in good shape:

- No finding touches answer secrecy, the client's attempt number, grants,
  RLS or `search_path`.
- The migrations (0104–0112) restate their functions faithfully.
- The C9 importer split is a pure move.
- The zod 4 swap leaves the accepted shapes and the sanitizer's stripping
  unchanged.

What the review did find:

- One product-facing defect, low impact (F1).
- Two guards made partly vacuous by changes in the range (F2, F3).
- One gap in the cron checks around the one prune with no mechanical gate (F4).
- A tail of nits.

Severity labels:

- **added**: a bug the range introduced.
- **pre-existing**: a bug that was already there.
- **nit**: low impact.

Confidence labels:

- **confirmed**: traced end to end in the code.
- **plausible**: read and reasoned, not run.

## Findings, most severe first

### F1 — The editor cannot open a stored document that still holds a `problem` block

> ✔ Fixed `faf7623f` + `10a860fc` (2026-12-04): `parseStoredDocument` (@activity/schema) folds retired shapes before the parse; the editor's draft and version loads, the Bank preview, the print merge and — by the author's ruling (option a) — both publish checks use it. A published version may therefore store a retired shape; every reader folds. A roster guard pins the remaining bare parses.
- **Severity:** added (405871dc, review C3). **Confidence:** confirmed by reading.
- **Where:** [ActivityEditor.tsx:409](../../packages/app/src/routes/ActivityEditor.tsx) (draft) and `:441` (published version).
- **What happens:** C3 removed `ProblemBlock` from the schema union. Its fold,
  `retireShapes` in [upgrade.ts:71](../../packages/schema/src/upgrade.ts), turns
  a stored problem into a paragraph, but it runs only inside
  `upgradeActivityDocument`. The editor's two load paths call
  `ActivityDocument.safeParse` on the stored JSON directly.
- **Scenario:** the draft or published version holds `{type:'problem', …}`.
  The editor shows "could not be read" / "Couldn't load the published
  version", and the teacher cannot open their activity.
  `upgrade.ts`'s header promises "the document still opens", which holds for
  the viewer, grader and print, but not for the editor.
- **Same pattern elsewhere:** `BankItemPreview.tsx:114` and
  `bulkRepublish.ts:98` parse stored documents the same unfolded way.
- **Exposure:** the commit's live query found zero such rows (0 of 71
  versions, 0 of 26 drafts). The risk is a future row from an old export, a
  bank seed or a restored backup.
- **Contrast:** C3's companion retirement, `exact-form`, was kept in the
  schema as an accepted value, so the unfolded paths still parse it.
- **Fix shape:** run `retireShapes` (or one exported "parse a stored
  document" helper) before those parses.

### F2 — The Edge Function column guard no longer sees `mixed_session_items`, and its floor hides that

> ✔ Fixed `00231613` (2026-12-04): comments stripped, every `.select(` must be scanned, count pinned at 8; a typo'd `mixed_session_items` column is red (was green).
- **Severity:** added (7d71a273, review D4). **Confidence:** confirmed.
- **Where:** [db-types.test.mjs:131](../../scripts/tests/db-types.test.mjs), floor at `:140`.
- **What happens:** the scan's regex needs `',\s*'` between `.select(`'s two
  arguments. D4 put a comment there in `readSnapshots`
  ([check-activity/index.ts:196-199](../../supabase/functions/check-activity/index.ts)),
  so that read no longer matches.
- **Why it stays green:** the scan now sees 7 of 8 reads, and the test passes
  on `seen >= 6` (its message still says "8 on 2026-11-26").
- **Scenario:** a typo'd or dropped column in exactly the select D4 changed
  stays green. P9 applies: the guard's floor was set loose enough to absorb
  the change that blinded it.
- **Fix shape:** strip comments before matching, and pin the count exactly.

### F3 — `postgrest-hints` treats a dropped constraint as live

> ✔ Fixed `0ac115aa` (2026-12-04): adds and drops applied in migration order; a dropped `activities_current_version_fk` is no longer live (old parser said live).
- **Severity:** added, partly pre-existing (1b86866a, review C1 slice 2). **Confidence:** confirmed.
- **Where:** [migrations.mjs:232-238](../../scripts/lib/migrations.mjs) `constraintNames()`.
  [migrations-lib.test.mjs](../../scripts/tests/migrations-lib.test.mjs) pins
  `drop constraint if exists old_key` → `['old_key']` as intended.
- **What happens:** every `constraint <name>` is collected, drops included.
  The range's `(?:if\s+exists\s+)?` group extended the counting to
  `drop constraint if exists X`; a plain `drop constraint X` was already counted.
- **Scenario:** a migration drops `activities_current_version_fk` without
  re-adding it. `classActivities.ts`'s
  `activity_versions!activities_current_version_fk(` embed stays green here,
  then fails live with PGRST200, the failure this guard exists to catch.
- **Fix shape:** a name is live only if its last mention is an add.

### F4 — No check stops `prune_section_checks` from being scheduled under an allowed job name

> ✔ Fixed `1046cf3e` (2026-12-04): new `@live-only` row `no_unarmed_prune_is_scheduled` reads commands; true/false proven in a rolled-back local transaction. Run live by the author 2026-12-04: 6/6 pass, including this row.
- **Severity:** pre-existing gap, widened in meaning by fa58290f's roster. **Confidence:** confirmed by reading.
- **Where:** [verify-cron-jobs.sql:51](../../scripts/verify-cron-jobs.sql) `cron_roster_is_known`.
- **What happens:** `cron_roster_is_known` checks job **names** only.
  - Five allowed names also have rows that pin their exact command.
  - `sweep-work-photos` and `sweep-work-photo-rows` are checked only by
    verify-0093, which counts jobs whose command mentions the sweep. So a job
    under one of those names running something else counts as "absent" and
    passes.
  - verify-0048, 0066 and 0080 each have a `prune_is_unscheduled` row.
    0035's `prune_section_checks` has none (`git grep` finds no cron row in
    verify-0035 or 0036).
  - CLAUDE.md calls 0035's prune the one with "no mechanical gate".
- **Scenario:** a job named `sweep-work-photos` whose command is
  `select prune_section_checks(false)` passes every verify row and deletes
  student work nightly.
- **Fix shape:** one command-based row asserting that no cron command names
  any of the four prunes.

### F5 — The client error log reads the user's role before its throttle

> ✔ Fixed `1481bd4d` + `905830cf` (2026-12-04; the second fixes a TS2454 the first shipped, caught by the print lane's `tsc -b`): one role read in flight per user; after a failure the next waits `ROLE_RETRY_MS` (10 s). Test 4f: 70 throws, one role read.
- **Severity:** nit (5f4af14f, review C5 slice 4). **Confidence:** confirmed by reading; the impact is reasoned.
- **Where:** [clientErrors.ts:109-110](../../packages/app/src/lib/clientErrors.ts) and `signedInTeacher()` at `:54-67`.
- **What happens:** `reportClientError` awaits `signedInTeacher()` before
  `admit()`. A failed role read is deliberately not cached.
- **Scenario:** while `users` reads fail (offline, a 5xx), an error thrown in
  a loop sends an uncapped `from('users').select('role')` per throw.
  `MAX_SENDS` and the one-a-minute repeat rule never apply to it. Errors that
  arrive together also start parallel reads.
- **Context:** the header's "this caps REQUESTS" holds only for the RPC.
- **Fix shape:** an `admit`-style pre-check before the role read, or one role
  read in flight per user.

### F6 — A tab-return refresh landing mid-create can show a row twice

> ✔ Fixed `82dd0a83` (2026-12-04): both prepends drop the id first; each has a test reproducing the race (red without the fix: row shown twice).
- **Severity:** nit (f4fc54a8, review C5 slice 2). **Confidence:** plausible (narrow window).
- **Where:** [Classes.tsx:778](../../packages/app/src/routes/Classes.tsx) `[info, ...prev]` and [Activities.tsx:466](../../packages/app/src/routes/Activities.tsx) `[restored, ...prev]`.
- **What happens:** `updateLoaded` drops only a read still in flight. Its
  comment at [useLoad.ts:207](../../packages/app/src/lib/useLoad.ts) assumes
  any such read started before the edit.
- **Scenario:** the create or restore RPC commits, a `refreshOnReturn` read
  starts and lands before the RPC's reply, and the prepend then adds the row
  a second time. The result is a duplicate React key and a doubled card until
  the next read.
- **Fix shape:** dedupe by id in the two prepends.

### F7 — `print:linux` wipes the shared checkout's `packages/app/test-results/` on start

> ✔ Fixed (2026-12-04, the F7/F8 commit): results land in `packages/app/test-results-print-linux/` (gitignored). Full lane run 105/105 with `test-results/` untouched (mtime unchanged).
- **Severity:** nit (b786bd3e, review D8). **Confidence:** confirmed.
- **Where:** [print-linux.mjs:204-206](../../scripts/print-linux.mjs).
- **Scenario:** a parallel session running a local Playwright lane, or about
  to read its failure traces, loses them. The folder is gitignored, so
  nothing committed is lost.

### F8 — `print:linux`'s "x86 only for baselines" guard trusts Node's arch, not Docker's

> ✔ Fixed (2026-12-04, the F7/F8 commit): the arch comes from `docker info --format '{{.Architecture}}'`; on the author's Mac the update refusal now says native arm64 and touches nothing.
- **Severity:** nit (b786bd3e). **Confidence:** plausible (logic confirmed, not run).
- **Where:** [print-linux.mjs:176-178](../../scripts/print-linux.mjs).
- **What happens:** under an x64 Node running in Rosetta on Apple silicon,
  `process.arch === 'x64'`, so `arch = 'amd64'` and `--update-snapshots`
  passes the guard. But `platform` stays null, so Docker runs the native arm64
  image.
- **Scenario:** arm64 baselines are written into the repo, the exact case the
  guard cites (`chart-print-chromium-linux.png`, 2026-12-01).
- **Fix shape:** decide from `docker info --format '{{.Architecture}}'`, or
  always pass `--platform linux/amd64` when updating.

### F9 — HelpStrip: a Done click can be outranked by a poll, and focus jumps later
- **Severity:** pre-existing (the logic predates the range; 5434ab95 kept it). **Confidence:** plausible.
- **Where:** [HelpStrip.tsx:61-66](../../packages/app/src/components/progress/HelpStrip.tsx), focus at `:88-95`.
- **What happens:** Done takes its sequence number at click time.
- **Scenario:**
  1. A poll that starts after the click, but whose read runs before
     `endHelp` commits, lands with the hand still up.
  2. Done's reply is then dropped as older, and the request stays visible for
     up to 15 s.
  3. `pendingFocus` survives, so on the next count change focus jumps to
     another Done button or `main h1`, possibly while the teacher is working
     elsewhere.

### Nits (confirmed unless marked)
- **N1 — 0107 `report_client_error`:** a `p_route` starting with `?` or `#`
  becomes `''` and violates `route`'s length check (`0107_client_errors.sql:108`).
  The app always sends `location.pathname`, so this is unreachable today.
- **N2 — `print-linux.mjs:257-267`:** a container that exits early (Node-major
  refusal, exit 3) can be reported as "tar exited …" with exit code 1. The
  exit is still non-zero. Plausible.
- **N3 — Stale comments:**
  - [vite.config.ts:252](../../packages/app/vite.config.ts) describes Vite 8's
    shell splitting, but Vite 8 was reverted (Vite 6 stays by ruling).
  - `scripts/edge-remote-imports.mjs` and `ci.yml` cite Supabase CLI 2.109's
    deploy, but the repo is on CLI 3.4.
- **N4 — `db-rpc.test.mjs:61`:** the `.rpc` pattern `(?:<[^>]*>)?` misses a
  nested generic (`.rpc<Record<string, X>>(`) outside db.ts. Plausible.
- **N5 — Graph-kit barrel guard:** it does not flag a relative
  `../../graph-kit/src/index` import from outside graph-kit. Plausible; no
  such import exists today.
- **N6 — C9's shared key matcher:** `(.*)$` without the `s` flag is slightly
  stricter than the two old checks it replaced (`/^(title|axes|graph):/i`,
  `/^options:/i`) on a value containing CR, U+2028 or U+2029. Plausible and
  negligible.
- **N7 — TODOS word ceiling:** `TODOS_WORD_CEILING = 44000` (about 1,600 words
  of slack) has no ratchet like `CAST_CEILING`'s, so "lower it after each
  cleanup" is prose only.
  - Related observation: STATE.md is 3,999 words against a 4,000 ceiling.
  - Not a defect if that is the intended design.

## Coverage — what this review does and does not vouch for

### Thorough
- **Migrations 0104–0112:** each restated function was diffed against its
  previous definition for grants, `security definer`/`search_path`, helper
  use, gates and output keys. `dbShapes.ts` keys were checked. Also covered:
  0110 and the print save's concurrency, 0112's backfill, writers, purge and
  read path, and 0111's effect on anon.
- **Server and grading (A0–A3, B3, B4, D5, D7, C4, C10 slice 1, D4 server side):**
  - answers stay out of the client before a check, including a65b9ede's new
    question-shape fields;
  - the attempt number is server-derived;
  - the caller-scoped RPC runs before any raw read;
  - the 401/404/500 mapping, timeouts versus idempotent retry, and B4's
    bounds against every shape the clients store;
  - the hydrate normaliser against old saved blobs;
  - the grading worker's D7 timeouts.
- **App shared loading and UI (C5 slices 1–4, C10 slices 2–6, A5 app half, chunk/SW recovery):**
  - `useLoad` latest-wins and the sign-out cache reset;
  - `useUndo`, `poll.ts`/`usePoll` and the poll call sites;
  - Escape and `ModalDialog` focus;
  - the grading-row patch, the print save, and the reload guard (no reload
    under a working user).
- **C9 importer (all six commits):** the fence table matches the old if-chain
  tag for tag, and the file split is a pure move (normalised-line multiset
  diff).
- **zod 4 / `zod/mini` (e82eb769):** exercised against the installed zod:
  - stripping, defaults, records, `guid`;
  - no code reads zod error shapes;
  - capabilityFacts introspection.
- **C3 and C8:** the C3 fold and the C8 tests.
- **E1 build changes:**
  - the Vite 8 revert is complete;
  - f9b7eabe's "dead stores" were checked line by line, with no behaviour change;
  - the preload dedupe, the shell splits, katex and jsxgraph use.
- **Dependencies, stubs and graph-kit subpaths:**
  - the Supabase stub alias and its guards;
  - the edge-import guard and `audit:prod`;
  - one tiptap version;
  - the graph-kit subpaths and their laziness.
- **`scripts/print-linux.mjs`:** read in full.
- **Guards added in the range:** db-rpc, rpc-arguments, response-families,
  migrations-lib, function-index, db-types, graph-kit-barrel, verify-runner,
  fetch-timeouts, check-e2e-wire, blockMenuCoverage, block-styles e2e,
  editorRoundTrip, importer golden and published-shapes. Each was run with
  `node --test` or read for vacuity. No ceiling was raised without a recorded
  ruling.

### Skimmed
- **C2 command bars and cards (38f6db11, 577cc68d, bd92a34a):**
  - read in full: `cardRequests.ts` and bd92a34a's `answerText.ts` /
    `bankImport.ts` / `ReferencePanelEditor.tsx` fixes;
  - not read line by line: the Chart/Video/GraphFigure view changes;
  - no findings.
- **5ac6e1d1 (`blockNodes.ts`):** the derivation logic was read; its claimed
  equality with the old hand-kept maps was not re-verified.
- **App call sites:** `practice-handler.ts`, `video-pause-handler.ts`,
  `dates.ts` and its call sites, `saveFailure.ts`, and the
  Activities/Classes/AddToClass undo call sites.
- **Toolchain commits:** TS 6, eslint 10, Node 24 and esbuild (package and
  lockfile only; the generated bundles were not diffed).
- **C1 slices 3–5 type-level files:** `dbPorts.check.ts`, `rpc.ts`.
- **verify-0093, verify-0110, and verify-0112 §A.**

### Not reached
- the row logic of the other changed verify scripts:
  - verify-0021…0026 and 0035;
  - verify-0066…0109;
  - verify-0104…0112 beyond the above;
  - verify-local, verify-check-e2e;
- the roughly 100 modified viewer and app component test files (mostly mock
  and harness churn);
- f1cd747c's vitest-5 test-file edits;
- the viewer-side internals of `kitPreload`/`kitSurfaces`/`inline/math.ts`
  (7ac6d9c4);
- `LoadStatus.tsx` rendering;
- the generated `*.bundle.js` and `database.types.ts`.

No tests were run against a database, and nothing live was read.

## Proposed fixes — yes or no for each

Author ruling 2026-12-04 (relayed): "Yes, all nine". Status per item below.

1. **F1:** ✔ fixed `faf7623f`, `10a860fc` (option a: publish checks fold too) — apply the `problem` fold (`retireShapes`) on the editor's draft and
   version loads, plus `BankItemPreview` and `bulkRepublish`, so a stored
   problem opens as a paragraph as `upgrade.ts` promises.
2. **F2:** ✔ fixed `00231613` — make the Edge Function column scan in `db-types.test.mjs` strip
   comments and pin the read count exactly (8), so `readSnapshots` is seen
   again.
3. **F3:** ✔ fixed `0ac115aa` — model drops in `constraintNames()` (live = last mention is an add),
   and update `migrations-lib.test.mjs`'s pinned expectation.
4. **F4:** ✔ fixed `1046cf3e` (green live 2026-12-04) — add a command-based row to `verify-cron-jobs.sql`: no cron job's
   command names any of the four prunes. This closes the gap for
   `prune_section_checks`.
5. **F8:** ✔ fixed — decide `print:linux`'s "x86 only" refusal from Docker's
   architecture, not Node's.
6. **F5:** ✔ fixed `1481bd4d`, `905830cf` — cap the client error log's role read (a pre-admit check, or one
   read in flight).
7. **F6:** ✔ fixed `82dd0a83` — dedupe by id in the Classes create and Activities restore prepends.
8. **F7:** ✔ fixed — have `print:linux` write results to its own folder instead of
   wiping `packages/app/test-results/`.
9. **N3:** ✔ fixed `d7f0f0ec` — refresh the two stale comments (Vite 8 in `vite.config.ts`; CLI
   2.109 in `edge-remote-imports.mjs`/`ci.yml`).
