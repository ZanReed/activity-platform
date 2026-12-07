# Edge Functions

The two Deno Edge Functions that back the viewer. **The directory listing is the
source of truth for what exists** — exactly `get-activity`, `check-activity`,
`sweep-work-photos` (since 0093, 2026-11-18) and `photo-handoff` (since 0095), plus `_shared/`. Per-function deploy flags are declared in
[`../config.toml`](../config.toml) (policy P6 — the CLI reads it on deploy).

> **Rewritten 2026-08-22.** The previous version of this file documented the
> Phase-1 world — `publish-activity`, `ingest-submission`, `get-feedback`, the
> renderer bundle, the R2 graph-kit upload — all of which died at S9 Drops 1–4
> (2026-08-14) and the D-13 R2 teardown (2026-08-15). It carried a tombstone
> promising a rewrite "at the Drop 4 doc sweep" for eight days. `git log` has
> the old text if a static-HTML surface ever returns.

## Functions

| Function | Purpose | `verify_jwt` | Deploy |
|---|---|---|---|
| `get-activity` | The viewer read API (S2): anonymous title/teacher meta for the pre-auth interstitial (`get_activity_public_meta`, `get_class_public_meta`; rate-limited), authenticated **open** (`open=1`, efficiency item 5, 2026-12-07: ONE request answering the current version's document, or `kind: 'unchanged'` when the device's `have_version`/`have_rev` copy is current; always `no-store`), and — kept for tabs loaded before `open`, removed on the O5 trigger in [one-request-open-and-check.md](../../docs/design/one-request-open-and-check.md) — the old resolve of the current published version (`get_published_activity`) and version-keyed content with immutable headers. Every document comes upgraded + sanitized from the durable per-version cache (`activity_version_reads`, 0017). Its cache-fill path also writes the analytics census (`write_version_census`, 0026 — fail-safe: a missing RPC withholds the cache row and still serves a 200). | **`false`** — the ONLY anonymous function; the platform's gate would 401 the no-Authorization meta branch before the function ran | `pnpm bundle:viewer-server` first, then `pnpm deploy:get-activity` (bakes in `--no-verify-jwt`) |
| `check-activity` | The S4 grading endpoint: server-authoritative section checks for the signed-in viewer. Authorizes through `get_activity_version_for_check` (caller-scoped; metadata only), grades with the bundled engine, records through `record_check` (service-role only — it takes verdicts as an argument). Answers never reach the client pre-check. **A check group goes as ONE `mode: 'batch'` request** (efficiency item 6, 2026-12-07, [one-request-open-and-check.md](../../docs/design/one-request-open-and-check.md) B1–B7): one authorization and one document read, then each section through the same grade-and-record step, `record_check` per section, per-section results; whole-batch refusals carry `details.mode: 'batch'`. Bodies are read up to 1 MB; every other mode is held to 256 KB after parsing, and each batch entry to 256 KB. | **`true`** — a check is always made by a signed-in student, so the platform gate is a free first line of defense. **Never add `--no-verify-jwt`.** | `pnpm bundle:grading-server` first, then `pnpm deploy:check` |
| `sweep-work-photos` | Removes the BYTES of students' work photos once their `work_photos` rows are gone (0093; media-submissions.md §6.4). Storage objects cannot be deleted in SQL (`protect_objects_delete`), so it drains `work_photo_deletions` and orphan objects through the Storage API, and `work_photo_deletions_done` clears only keys whose object really left. **Dry-run unless the body is `{"dryRun": false}`.** Refuses any request whose `x-sweep-token` is not its `SWEEP_WORK_PHOTOS_TOKEN` secret (set with `supabase secrets set`; locally from `supabase/local-test-secrets` via `pnpm serve:functions`). Plain fetch, no supabase-js, no `_shared/` import. NOT ARMED (migrations/README → After the migrations are applied). | `true` | `pnpm deploy:sweep` |
| `photo-handoff` | The phone's way in for "Use my phone" (0095; media-submissions.md §4.1, MS-24): a phone with **no sign-in** peeks (title + question prompt, never the student) and uploads a photo with the 43-character code from the Chromebook's QR. All logic is in `handler.ts` (pure; tested under Node by `scripts/tests/photo-handoff.test.mjs`); `jpegStrip.ts` removes every metadata segment server-side. Service-role calls only (`handoff_peek` / `handoff_reserve` / `handoff_confirm` / `handoff_release`), each re-deriving the student from the code's hash. Plain fetch, no supabase-js. End-to-end proof: the H rows of `verify-student-work-e2e.mjs`. | **`false`** (the second no-sign-in function; author-ruled MS-24) | `pnpm deploy:photo-handoff` (after 0095) |

Publishing needs no function: it is a direct `publish_activity` RPC from the
app (`usePublish`), snapshotting the draft into `activity_versions`. Image
upload needs no function either: the editor writes straight to the
`activity-images` Storage bucket under 0019's RLS INSERT policy (which calls
`can_edit_activity` as the caller); the bucket's mime/size limits are the
server-side validation (`scripts/verify-image-storage.sql`).

## Shared code (`_shared/`)

- **`cors.ts`** — CORS helper (preflight, JSON + error response builders).
  Hand-written. Reads `ALLOWED_ORIGINS` (comma-separated exact origins; `*`
  when unset).
- **`viewer-server.bundle.js`** — **auto-generated, do not edit.** `pnpm
  bundle:viewer-server` from `packages/viewer/src/server/` (upgrade-on-read +
  the answer-key sanitizer + serve shuffles + `SANITIZER_REV`). Imported by
  `get-activity`. Re-run after any change to schema or the viewer's
  sanitize/registry source; a sanitize-spec change moves `SANITIZER_REV`, which
  orphans stale read-cache rows once the new function is live.
- **`grading-server.bundle.js`** — **auto-generated, do not edit.** `pnpm
  bundle:grading-server` (the grading engine + graph-kit's pure `/scorers`
  subpath — never the package barrel, which would pull MathLive; the build
  enforces a size ceiling). Imported by `check-activity`. Re-run after any
  change to `packages/viewer/src/server/`, the grading engine, schema, or the
  scorers.

The two bundles are deliberately separate: the read path must never pay the
grader's cold start. **CI regenerates both and fails on drift**
(`.github/workflows/ci.yml`), so a source change without its re-bundled commit
cannot merge. Ceilings live in `scripts/perf-budgets.mjs`
(`VIEWER_SERVER_MAX_KIB`, `GRADING_SERVER_MAX_KIB`); read current sizes with
`wc -c _shared/*.bundle.js` rather than trusting a number written here.

### ⚠ Never put a DIRECTORY-PREFIX alias to `_shared/` in a function's `deno.json`

```jsonc
// DON'T — this uploads ALL of _shared/ with every deploy
{ "imports": { "@/shared/": "../_shared/" } }
```

The CLI resolves a folder prefix by uploading the **whole directory**, not the
files the function imports. On 2026-08-03 (three bundles, ~7 MB) that exceeded
the request limit and `get-activity` failed to deploy with `413 request entity
too large`. Every function imports by relative path (`../_shared/cors.ts`), so
the alias was pure upload weight. Diagnostic if it recurs: the deploy log lists
the assets it uploads; a function should list only what it imports
(`get-activity` listing `grading-server.bundle.js` is the tell).

## Environment

`SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` are
auto-injected by the Edge runtime — both functions read only those three plus
the optional `ALLOWED_ORIGINS`. No other secrets exist. (The R2 secrets the
old functions needed are dead; unsetting them on the dashboard and shrinking
`ALLOWED_ORIGINS` are the remaining author-side D-13 steps — STATE.md.)

```bash
supabase secrets set ALLOWED_ORIGINS="https://your-spa-domain.com"
```

## Deploy ordering rules (from CLAUDE.md — restated, not replaced)

1. **Migration before function.** If a function change calls a NEW database
   function, apply the migration first (`get-activity` v8 shipped ahead of 0026
   once; its census call was designed to fail safe, so the blast radius was a
   withheld cache row rather than a 500). The reverse order is never needed.
2. **Bundle, commit, then deploy** — the committed bundle is what CI diffs.
3. **Verify live flags after every deploy** with the platform advisor's
   `list_edge_functions`, reading `verify_jwt` per function. `config.toml` is
   the intent; if the live flag disagrees, the deploy is the bug. This proves
   the FLAGS only — prove the CODE as below.

### Verifying a deploy

`list_edge_functions` proves flags, never code: a genuine deploy on
2026-08-23 left `version`, `updated_at` and `ezbr_sha256` all unchanged, so
a number that did not move is not evidence either way (CLAUDE.md; the story
is in docs/HISTORY.md → "Moved out of CLAUDE.md 2026-11-29" →
"version-as-proof trap"). `get_edge_function` cannot read the large bundles
(it errored 3/3 on `check-activity`'s 2.6 MB), so:

1. Make a temp dir holding **only a copy of `supabase/config.toml`** — the
   CLI writes into the linked project and will otherwise overwrite repo source.
2. From there: `supabase functions download <slug> --remote=<ref> --use-api`.
3. `shasum -a 256` the downloaded `_shared/*.bundle.js` and the repo's copy.
   Byte-identical means the deployed artifact IS the committed file.
4. Cross-check by grepping a marker unique to the change (a bumped constant,
   a new identifier) and the ABSENCE of a string the old version had.

## Debugging: mapping a live stack trace

The two server bundles carry **code only**. Their source maps are written to
`dist/server-maps/` (gitignored, outside `supabase/functions/`, so never
deployed or committed; `scripts/lib/server-bundle-output.mjs`, efficiency
item 8, 2026-12-07). Until then each map was inline: 77–83% of the bundle,
downloaded and parsed on every cold start.

To map a trace from a live function:

1. Find the commit it runs: the commit whose `_shared/*.bundle.js` is
   byte-identical to the deployed one ("Verifying a deploy" above; STATE
   records each hash-verified deploy).
2. Rebuild that commit's map. esbuild is deterministic, so this is the exact
   map for the deployed code:
   `git worktree add /tmp/at <commit> && cd /tmp/at && pnpm install && pnpm bundle:grading-server`
   (or `bundle:viewer-server`), then read
   `dist/server-maps/grading-server.bundle.js.map`. Check the rebuilt bundle
   hashes the same as the deployed one before trusting the map, and
   `git worktree remove /tmp/at` when done. (A commit from before 2026-12-07
   builds its map INLINE, at the end of the bundle, and writes no
   `dist/server-maps/`.)
3. Look up the trace's line and column in the map with any source-map reader,
   e.g. `SourceMapConsumer.originalPositionFor` from the `source-map` npm
   package (not a repo dependency: install it in a scratch folder). The map
   carries its sources inline, so it stands alone.

Often the map is not needed: the bundle is unminified, and esbuild writes a
`// packages/…/file.ts` comment before each module, so the nearest such
comment above the trace's line names the source file.

## How these functions authorize (and the grants they depend on)

Both functions build two clients: a **user-scoped** client (anon key + the
request's `Authorization` header → the `authenticated` role) for the RPCs whose
own `can_read_activity`/parentage checks are the real authorization, and an
**admin** (service-role) client for the privileged writes.

- `get-activity`: anonymous branch → `get_activity_public_meta` /
  `get_class_public_meta` as `anon` (the deliberate 0017 exception — title +
  teacher name only; 0021 refuses email-shaped names). Authenticated branch →
  `get_published_activity` as the caller. Cache reads/writes on
  `activity_version_reads` and `write_version_census` use the service role
  (that table is service-role only).
- `check-activity`: `get_activity_version_for_check` as the caller (refuses a
  version belonging to a different activity — `verify-0020.sql` A2); grading
  runs in the function against the RAW version content fetched with the service
  role; `record_check` is granted to `service_role` **only**, so a student
  cannot write themselves a row of `correct` through PostgREST
  (`verify-0020.sql` B1).

Implication: recreating one of these RPCs re-grants EXECUTE to
`PUBLIC`/`anon`/`authenticated` by default, so the migration must re-apply the
revoke/grant stanza (0009, 0028, 0032). Redeploying a function never changes
grants — those live in the database, and `pnpm verify:auth --target live`
re-runs the registered regression set (`scripts/verify-runner.mjs`).

## Testing locally

```bash
supabase start
supabase functions serve get-activity --no-verify-jwt
```

Swap in `check-activity` (without `--no-verify-jwt`) to serve that one. To serve
EVERY function with each one's config.toml flag and the sweep's local token,
run `pnpm serve:functions` instead (`sweep-work-photos` answers 500 without
its `SWEEP_WORK_PHOTOS_TOKEN`; the local value lives in
`supabase/local-test-secrets`, never live). The
local stack mirrors production (same Postgres, Auth, Storage); only the URL
differs (`http://127.0.0.1:54321`). The e2e **integration** lane targets that
stack; the **stub** lanes deliberately sit on `127.0.0.1:54399`, an address
nothing listens on (`packages/app/e2e/helpers/e2eOrigins.ts`).
