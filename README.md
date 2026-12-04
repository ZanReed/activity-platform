# activity-platform

The monorepo for the activity platform. Four packages (a fifth, the published-page renderer, was deleted at the S9 cutover):

- **`@activity/schema`** — TypeScript types and Zod validators (`zod/mini`, since review E1) for the document tree and submission responses. The bottom of the dependency graph; depends on nothing but Zod. No DOM, no React, no I/O.
- ~~`@activity/renderer`~~ — **DELETED at S9 Drop 4 (2026-08-14).** The pure HTML-string renderer and its published-page runtime served the pre-viewer world; both parity gates (grading corpus + print) passed to `@activity/viewer` before the deletion. Nothing renders published HTML anymore — students open the viewer at `/a/:id`.
- **`@activity/graph-kit`** — The shared graphing kit (Phase 2.7): expression evaluation (math.js), MathLive input, JSXGraph board, regression. Consumed from the workspace by the viewer and the editor as an app-bundled lazy Vite chunk (the R2 summon path died with published pages at S9). DOM TypeScript, but no React and no Supabase.
- **`@activity/app`** — The React + Vite + Tiptap editor and dashboard. Depends on `@activity/schema` and `@activity/graph-kit` (editor preview); talks to Supabase.
- **`@activity/viewer`** — THE student surface: the single block registry (per-type metadata: checked-state family, sanitize spec, numbering, print, analytics key — guard-enforced against the schema union; the a11y stories sit test-side in `tests/a11yStories.ts`), the React components + container shell behind `/a/:id`, the design-token layer, the print layer, the local-first store, and the SERVER side (answer-key sanitizer + grading engine, shipped to Edge Functions as committed bundles). Depends on `@activity/schema` + React.

For where the build *is* and what's in flight, see `STATE.md`; for where it's going, see `ROADMAP.md`. This README is durable orientation only — it deliberately does not track build status, so it can't drift out of date the way a status list does.

## Requirements

- Node 20+ (for `crypto.randomUUID()` and modern ES features)
- pnpm 11+ (workspace support; `pnpm approve-builds` is needed once for the esbuild postinstall)

## Getting started

```bash
cd activity-platform
pnpm install
pnpm test
```

`pnpm test` runs the suites for all four packages. Exact test counts drift as the suite grows, so they aren't pinned here — what matters is that every package's suite passes. Test locations follow a fixed convention:

- `@activity/schema` — `tests/` (public-API tests) and `src/__tests__/` (unit tests)
- `@activity/graph-kit` — `tests/`
- `@activity/app` — `src/__tests__/`
- `@activity/viewer` — `tests/` (the registry + token guard suites)

### Running the app

The editor/dashboard needs Supabase credentials before it can start:

```bash
cp packages/app/.env.local.example packages/app/.env.local
# fill in the Supabase URL + anon key (see the comments in the file);
# VITE_DISTRICT_HINT (optional) steers Google's account picker on student
# sign-ins — see the example file's comments
pnpm --filter @activity/app dev        # Vite dev server on http://localhost:5173
```

Sign-in is Google OAuth, allowlist-only in Phase 1 — your email must be in the
`allowlist` table (the dev seed `supabase/migrations/0004_seed_dev.sql`
adds it; `scripts/seed-test-data.sql` and the `seed-e2e-*.sql` scripts create
sample activities/submissions). The editor playground at `/playground` and the
`/dev/*` harnesses need no Supabase data and are the fastest way to poke at
editor behavior (dev builds only).

### Playtesting without signing in (local stack)

`pnpm playtest` runs the whole app against a **local** Supabase stack with real
data, so teacher and student features can be tried end to end without Google
sign-in and without touching the live project. Needs Docker and the Supabase
CLI (`supabase start` once).

```bash
pnpm playtest              # reset + seed the local DB, then serve functions + app
pnpm playtest --no-reset   # keep what you did last time; just serve
pnpm playtest:seed         # reset + seed only
```

The seed applies every migration, imports the catalogue
(`~/activity-catalogue-pilot`, override with `--catalogue`) with every
registry from `../curriculum-repo` (`--curriculum`), publishes it all, and
builds one class (teacher + six students; accounts in
`packages/app/src/dev/playtestAccounts.json`) with mixed practice on, a
number-facts check open and a Today activity set. The app opens on
`http://localhost:5173` in `--mode playtest` (`packages/app/.env.playtest`)
with a **"Playtest as" bar** in the bottom-left corner: click a person to
switch. Student checks go through the real local `check-activity`, so the
teacher's progress, misconception and response views show what you just did.
It shares the stack with the `integration` e2e lane — re-seed after running
that lane.

**No Docker? Replay a recording.** On the bar, **● Record a scenario**, play
through as anyone, then **Save scenario**: every response the local stack gave
is written to `packages/app/playtest-scenarios/<name>.json`. Then

```bash
pnpm playtest:replay       # the app with NO backend, answered from a scenario
```

runs the app against an address nothing listens on and answers every request
from the scenario you pick on the bar (switch people the same way). Requests
replay in recorded order, so "before the check / after the check" both show.
Limits: writes change nothing, and an answer you never gave while recording
falls back to the closest recorded one (the bar counts these as *approximate*;
the console names them). Recordings never contain passwords.

Guarded by `scripts/tests/playtest-guards.test.mjs` (local or dead URLs only;
nothing from either mode reaches a production build; no scenario holds a
password).

## Common commands

| Command | What it does |
|---|---|
| **`pnpm verify`** | **Everything CI's `check` job gates on, in one command** — typecheck, lint, test, build, perf budgets, budget script tests, and both bundle-drift checks. Run this before pushing; "green here" means "green in CI's check job". `--bail` stops at the first failure. It does NOT cover the browser jobs, and says so when it passes. |
| `pnpm test` | Run all package tests once |
| `pnpm test:watch` | Re-run tests on file change |
| `pnpm typecheck` | Type-check all packages without emitting |
| `pnpm lint` | Lint all packages (currently the app) |
| `pnpm build` | Build all packages |
| `pnpm bundle:viewer-server` | Bundle the read-API server code → `supabase/functions/_shared/viewer-server.bundle.js`. **CI regenerates and diffs this** — a schema or sanitize change that does not commit the new bundle fails the build. |
| `pnpm bundle:grading-server` | Bundle the grading engine → `supabase/functions/_shared/grading-server.bundle.js`. **Also diffed by CI**, same rule. |
| `node scripts/check-perf-budget.mjs` | The S8 size gates against the built SPA (needs `pnpm build` first). Budgets + reasoning: `scripts/perf-budgets.mjs`. |
| `node --test scripts/tests/*.test.mjs` | The root-script guard suite (perf budgets, e2e origins, supabase stub pin, verify-runner, data-map coverage). |
| `pnpm deploy:get-activity` | Redeploy `get-activity` with the required `--no-verify-jwt` flag baked in (run `bundle:viewer-server` first) |
| `pnpm deploy:check` | Redeploy `check-activity` — no flag; `verify_jwt` stays true (run `bundle:grading-server` first) |
| `pnpm playtest` | Playtest the whole app as a teacher or a student against a seeded LOCAL Supabase stack — no sign-in, never the live project (see "Playtesting without signing in" above) |
| `pnpm playtest:replay` | The same with no backend at all: replays a scenario recorded from `pnpm playtest` |
| `pnpm clean` | Remove all `dist/` directories |
| `pnpm print:linux` | **CI's `print-gates` job on your machine, screenshot baselines included** — runs `PRINT_BASELINES=1 playwright test print-` inside the Playwright Linux image (tag = the installed `@playwright/test`), against a copy of your working tree (tracked + untracked, never ignored files, so no `.env.local`). Needs Docker running. Returns only `packages/app/test-results-print-linux/` (its own folder; a shared checkout's `test-results/` is left alone). `-- print-baselines` narrows it; `-- print-baselines --update-snapshots=all` copies regenerated `-linux.png` files back. Native arch by default, read from the Docker daemon (arm64 on Apple silicon); `--amd64` emulates CI's x86-64, much slower. Header of `scripts/print-linux.mjs` has the detail. |
| `pnpm --filter @activity/app test:e2e:print` | The print gates (rules · pagination · answer key) without Docker. Screenshot baselines are Linux-authoritative and skip here by design (S5-7) — use `pnpm print:linux` for them. |
| `pnpm --filter @activity/app test:e2e:<lane>` | One Playwright lane: `editor` (200+ /playground specs, reuses your dev server) · `student` (signed-in stubs, own pinned-env server) · `sw` (built worker via preview) · `perf` (throttled timings, same preview) · `a11y` (axe + the four real-browser gap rows, student dev server) · `integration` (real local Supabase stack — needs Docker; see the lane's preflight) |

(`deploy:publish`, `deploy:ingest`, `deploy:feedback`, and `deploy:train` died at S9 Drops 1+3 with their functions — publish is a direct RPC and the anonymous submission wire is demolished. Two functions remain.)

Single-package commands work too:

```bash
pnpm --filter @activity/schema test
```

## Repo layout

Moved here from STATE.md at the 2026-08-18 drift audit: this is durable
orientation, and STATE is a snapshot that gets replaced every session — a tree
living there rots quietly between rewrites.

```
activity-platform/
├── docs/
│   ├── design/        — feature designs captured ahead of implementation
│   ├── DECISIONS.md   — architecture decisions + reasoning
│   ├── HISTORY.md     — archived completed-work logs
│   └── COLLABORATION.md — working-with-the-author notes
├── packages/
│   ├── schema/        — Zod types, document model, factories, fonts registry
│   ├── viewer/        — @activity/viewer: block registry + components + sanitize/server + grading engine + fixtures + print layer
│   ├── graph-kit/     — @activity/graph-kit: shared graphing kit + /scorers + /static-svg pure subpaths
│   ├── grading-worker/ — @activity/grading-worker: the AI-grading pull worker CLI (teacher-session auth, claim/submit RPCs, local-LLM inference; see its README for the operator runbook)
│   └── app/           — Vite + React 19 + TS + Tailwind v4 + React Router v7 (editor, dashboard, viewer routes, print)
├── supabase/
│   ├── migrations/    — numbered SQL migrations (applied set = `supabase migration list`)
│   └── functions/     — get-activity, check-activity, photo-handoff, sweep-work-photos, _shared/ (cors.ts + the generated viewer-server/grading-server bundles)
├── scripts/           — the two Edge Function bundlers (viewer-server/grading-server), verify-* SQL/JS + the verify runner, the batch importer, scripts/tests/ drift guards
└── ...root configs
```

## Architecture invariants

Three rules. Violating any of them rots the architecture.

**The schema package never imports from the viewer or the app.** Its dependencies are Zod and nothing else. If you find yourself reaching for `katex` or `react` or anything DOM-shaped from inside `packages/schema`, stop and reconsider.

**Server-side viewer code (`packages/viewer/src/server/`) never touches the DOM and never binds components.** The sanitize/grading path runs in Deno Edge Functions from committed bundles; component bindings live client-side only (`registry/bindings.ts`) — the size ceilings in `scripts/perf-budgets.mjs` are the guard that a rendering engine never sneaks into a server bundle, and its `SERVER_BUNDLE_LEDGER` turns a jump of more than 15% (either way) red until a ledger row records it.

**Adding a new block type is mechanical, but it touches every package — and more places than the obvious ones.** The multiple-choice block shipped missing two of these (couldn't be placed in columns, wasn't indexed there — fixed in `3ffb6d4`), so the checklist below is deliberately exhaustive, and the starred items are enforced by structural guard tests that fail until you do them.

*Schema:* a new file under `packages/schema/src/blocks/`, registered in `blocks/index.ts`'s discriminated union AND re-exported from `src/index.ts` (the package barrel enumerates its exports — a type missing there is invisible to every consumer); a factory in `packages/schema/src/factories.ts`. **Schemas are written in `zod/mini`'s functional style** (`z.optional(z.string())`, `z.array(X).check(z.minLength(1))`, `z._default(X, v)`, `z.guid()` for ids) and import `* as z` from the package's own `src/zod.ts`, never from `zod` or `zod/mini` directly: zod's own `z` namespace makes esbuild keep all of zod (~700 KB) in both Edge Function bundles. A zod function the package has not used before is added to `zod.ts`'s list. ★ `scripts/tests/schema-zod-import.test.mjs` enforces the import rule; ★ `schema/tests/zod-golden.test.ts` holds parse results recorded under zod 3, so a schema change that alters what an existing document parses to goes red (re-record only for a deliberate change). *(The old ★ `ColumnCellBlock` step is GONE: columns stopped being a block at the universal-container arc, so `Column.blocks` is `Block[]` and every new block type is column-legal in the schema for free. The EDITOR half of that star is still real — see below.)*

*(The renderer's add-a-block-type steps died with the package at S9 Drop 4. `isNumberedBlock` lives in `@activity/schema` `block-predicates.ts`; its editor mirror is `problemNumberAt` in `app/src/editor/problemNumbering.ts` — these two must still agree, guarded by `schema/tests/block-predicates.test.ts`.)*

*Editor* (review C2 closed 2026-12-01, [design](docs/design/c2-editor-block-registry.md); every ★ fails a test or the typecheck until it is done): ★ the type's node name in `editor/blockNodes.ts`'s `BLOCK_NODE` (keyed by the schema union, so `pnpm typecheck` fails until it is there; the `Column` content expression and `problemNumbering.ts`'s numbering bridge derive from it, and `blockTypeGuards.test.ts` checks the name is the node the serializer emits). The node lands in the same commit as the schema type: an entry whose extension is not registered makes the editor's schema throw; a Tiptap extension under `editor/extensions/` (plus a NodeView under `editor/nodeViews/` for a block that renders interactively), added to `editor/editorExtensions.ts`; ★ an entry in `editor/slashMenuItems.ts`, which feeds the slash menu, the toolbar's "+ Insert", the "Add a block" window and the style picker (guard: `__tests__/blockMenuCoverage.test.ts` runs every item's command and fails until some item inserts the new node); ★ its thumbnail in `editor/blockThumbnails.tsx` (`blockThumbnails.test.tsx`, keyed by the item's title); ★ a `blockControlsRegistry` entry in `editor/blockControls.ts` for its command bar and settings drawer (`blockTypeGuards.test.ts`: no insertable node is without a bar); ★ styling of its own in `editor/editor.css` (guard: `e2e/block-styles.e2e.ts` in the editor lane inserts every block and fails until the new one matches at least one class or attribute rule that a paragraph and most other blocks do not); ★ both directions in `lib/serialize.ts` (document → editor is a compile-time `never`; editor → document is `blockTypeGuards.test.ts`, whose `representativeBlock` switch also needs a case); if the block may appear there, the `ReferencePanelEditor.tsx` / `TeacherGuideEditor.tsx` lists (★ `panelGuideRosters.test.tsx`) and the worked examples' content expressions (★ `blockTypeGuards.test.ts`, "containers keep every child").

*Print + server (the places the table block taught us, 2026-08-21 — `git show --stat 76e0831 38d755e ec7ba14 a54d391`):* the print treatment in `packages/viewer/src/registry/printExpectations.ts` and the print CSS in `src/styles/viewer.css` (guarded by the `structure/*` rows in `packages/app/e2e/print-rules.e2e.ts`, which assert COMPUTED style — the only guard class that survives a package deletion); the answer-key extractor types in `src/answer-key/types.ts`; the grading walk in `src/server/grading/walk.ts` + its `corpus.ts` case (a block whose children can hold blanks must be walked or its blanks are silently ungraded); the wire-leak fixture in `src/fixtures/leakFixture.ts`; the Linux print baseline under `packages/app/e2e/print-baselines.e2e.ts-snapshots/` (read it before pinning it); a row in `scripts/perf-budgets.mjs` if the block pulls a new heavy lib; and **both bundles regenerated and committed** (`pnpm bundle:viewer-server`; `pnpm bundle:grading-server` when `server/grading/*` moved) — CI fails on drift. Importer: a row in `lib/importFormatRegistry.ts`, a `FENCE_PARSERS` row in `lib/mdImport/fenceTable.ts` (it does not compile without both), and the fence's keys and options in `lib/mdImport/fenceGrammar.ts` (+ `importFormatRegistry.test.ts`, the lockstep guard between the importer, the copy-paste prompt and `docs/markdown-import-format.md`).

*App plumbing (review C2):* ★ the teacher answer index `lib/answerText.ts` `BLOCK_FAMILY`, which must file items exactly as the viewer's `container/blockIndex.ts` does; ★ `lib/bankImport.ts`'s `REFUSED_BLOCKS` / `GRADED_BLOCKS`, classified against the registry's `family` (both in `blockTypeGuards.test.ts`); ★ an `analyticsLabels.ts` label (checked against the registry keys); a row in `lib/guiSurfaces.ts` and, if the importer gains a fence, `lib/capabilityFacts.ts`'s `JOIN` (★ `guiSurfaces.test.ts` / `capabilityFacts.test.ts`; then the curriculum pin bump, CLAUDE.md). ★ `__tests__/editorRoundTrip.test.ts` then fails until the new type survives document → editor → document. The importer half is under *Print + server* above. *(The old `buildActivityIndex` + Submissions dashboard steps died at S9 Drop 3. A full `editorBlockRegistry` was weighed and declined at C2: DECISIONS.md → "Editor block touch points: guards, not a registry".)*

*Viewer (`packages/viewer`, THE student path):* ★ a registry entry in `src/registry/registry.ts` declaring family, numbering, category, sanitize spec, print treatment (guard: `viewer/tests/registry.test.ts`, which fails until every schema block type has an entry and the declarations agree with `block-predicates.ts`); ★ for interactive blocks, an a11y story in `viewer/tests/a11yStories.ts` (test-side so the prose stays out of the student shell; the same test requires it); a new binding is `lazy` unless named in `viewer/tests/eagerBlocks.ts` with a reason; ★ an authored fixture in `src/fixtures/index.ts`, one per interaction variant (guard: `viewer/tests/fixtures.test.ts`); a React component in `src/blocks/` bound to the registry entry via `binding`, at which point the family conformance suite starts running against it automatically (`viewer/tests/conformance/`). If the block carries answer-key fields, the sanitize spec is what strips them — the wire-level leak suite (`viewer/tests/sanitize.test.ts`) will fail until it does. Analytics needs no extra step: the registry entry's `analyticsKey` (plus any declared interaction variants) IS the census key, and `viewer/tests/census.test.ts` derives its required roster from the registry, so it fails alongside the two guards above until the entry and fixture exist. Start from `packages/viewer/README.md`, which is the five-minute version of this paragraph.

The pattern in `problem.ts` / `fill-in-blank.ts` (schema) plus the viewer's `FillInBlank` registry entry + component, and `MathInline` (editor), is the canonical reference; CLAUDE.md keeps the standing constraints (bundle re-generation, deploy ordering).

## Quick example

```typescript
import {
  createEmptyDocument,
  createParagraphBlock,
  ActivityDocument,
} from '@activity/schema';

// Build a document
const doc = createEmptyDocument({ title: 'Logarithms warm-up' });
const intro = createParagraphBlock();
intro.content = [{ type: 'text', text: 'Solve: log_2(8) = ?', marks: [] }];
doc.sections[0]!.rows[0]!.columns[0]!.blocks = [intro];

// Validate (always do this before persisting user-facing input)
const result = ActivityDocument.safeParse(doc);
if (!result.success) throw new Error('Invalid document');

// The validated document is what publish snapshots into activity_versions;
// students see it rendered by @activity/viewer's components at /a/:id.
// (Static HTML rendering died with @activity/renderer at the S9 cutover.)
```

## Project status

This README intentionally does not track build status — that is what `STATE.md` is for, and the previous version of this section rotted precisely because it tried to. For the current stage breakdown and what's in flight, read `STATE.md`; for the long-term phase plan, `ROADMAP.md`. In broad strokes: the platform is a Supabase-backed editor + live viewer — teachers author and publish (a version snapshot via RPC), students open `/a/:id` under district Google SSO, and checking is server-authoritative; `STATE.md` names the active goal.

## Edge Functions

The `supabase/functions/` directory holds the Deno Edge Functions; `supabase/config.toml` lists every one with its `verify_jwt` flag. `get-activity` is the viewer read API (anonymous meta + authenticated sanitized content; `--no-verify-jwt`), and `check-activity` is the server-authoritative grading endpoint for the signed-in viewer (`verify_jwt:true`). Since 0095 two more serve photos of working: `photo-handoff` (a phone sends a photo under a 10-minute code; the second `--no-verify-jwt` function) and `sweep-work-photos` (deletes expired photos; service role only). Publishing needs no function at all — it is a direct `publish_activity` RPC from the app. (The S9 cutover deleted `publish-activity`, `ingest-submission`, and `get-feedback` with the published-page world; there is no `upload-image` function either — the editor uploads images directly to the `activity-images` Supabase Storage bucket under an RLS INSERT policy.) See `supabase/functions/README.md` for setup and deploy instructions.

Server-side code reaches the functions as committed bundles in `_shared/`: `pnpm bundle:viewer-server` (read-API sanitizer) and `pnpm bundle:grading-server` (grading engine). Re-run the relevant bundler after changing its source — CLAUDE.md maps which sources feed which bundle. CI (`.github/workflows/ci.yml`) runs `typecheck → lint → test → build` on every PR and on pushes to `main` (feature-branch pushes are covered by their PR run) and regenerates both bundles, failing if either committed bundle is stale — so a forgotten re-bundle is caught before deploy rather than shipping silently.
