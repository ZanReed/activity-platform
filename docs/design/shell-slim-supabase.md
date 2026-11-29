# Shell slimming I — the Supabase sub-clients a student never runs

> **Doc status (checked 2026-11-30): SHIPPED.** Shipped 2026-08-18. Read it as the design record: where it and the code differ, the code wins, and STATE.md says what is live now.

**Status:** ✅ **SHIPPED 2026-08-18** (`647fb8b`, app-only; CI-green at run 32048169054). Entry chunk
**177.6 → 156.4 KiB gz**, cap tightened 185 → 172. **As-built deltas — including two of this
plan's own claims that measurement overturned — are in the AS BUILT section at the bottom;
read it before citing anything above.** The ladder was then PARKED by the author the same day
(TODOS.md). *(Was: ENG-REVIEWED 2026-08-18 — CLEAR (AMENDED), build next.)* D2 full slice · D3 fail-loud ·
D4 four accepts · **D5-II raw-fetch rewrite of R2** · D6 the eight-finding honesty bundle. The
outside voice found two severe defects in this plan's own claims (a fictional e2e row cited as
the safety net; `storage` misread as a getter) and the simpler R2 — report at end.
**Owns:** the first slice of the "168 → 150 KiB" TODOS entry, re-derived against a real
attribution (2026-08-18) instead of the folklore number.
**DX questions are FOLDED INTO this review** (alias visibility, upgrade fragility, fail-loud
quality, vitest parity — §5). A separate `/plan-devex-review` is deliberately not run unless the
eng pass surfaces a contested DX fork.

---

## 1. The measured reality (P10 — attribution 2026-08-18, sourcemap-decoded)

Entry chunk 177.2 KiB gz. The relevant lines:

| Component | KiB gz | Student-session executions |
|---|---|---|
| `@supabase/auth-js` | 27.1 | constantly (session restore, refresh) — **stays** |
| `@supabase/realtime-js` + `phoenix` | 15.3 | **zero** — no `.channel()` call site exists in the workspace |
| `@supabase/storage-js` + `iceberg-js` | 7.4 | **zero on the boot path** — storage is used by exactly one file (`uploadImage.ts`), imported only by editor popovers that live in lazy chunks; iceberg-js is storage-js's own dependency |
| `@supabase/postgrest-js` + core | 6.3 | constantly (every authed read) — stays |
| `@supabase/functions-js` | 0.6 | zero, but too small to pay for stub surface — stays (YAGNI) |

**Why the dead weight is in the entry at all:** `SupabaseClient.ts` imports every sub-client
statically and constructs realtime in its constructor. Bundling follows imports, not usage —
construction laziness is irrelevant. So the fix must be at MODULE level: vite `resolve.alias`.

**The internal contract a stub must honor** (read from `supabase-js@2.105.3` source, the
version installed): the client calls `this.realtime.setAuth(token)` on **every auth event**
(sign-in, token refresh, sign-out) — a stub that throws there breaks login. It exposes
`channel` / `getChannels` / `removeChannel` / `removeAllChannels`, all with zero workspace call
sites. `uploadImage.ts` needs exactly `storage.from(bucket).upload(...)` and `.getPublicUrl(...)`,
and already fetches the session itself.

**Prior art this plan stands on:** `supabase.ts` is already a lazy Proxy (the S3 DX review's
outside voice shaped that); the budget already has grep-based absence rows (`shell is free of
katex/mathlive/jsxgraph/prosemirror`); `MATHLIVE_VERSION` is the version-guard precedent (build
fails when the pin drifts from the installed package).

## 2. Proposed rulings (the review's agenda)

**R1 — Stub `@supabase/realtime-js` via `resolve.alias` (−15.3: realtime 8.4 + phoenix 6.9,
which only realtime imports).** The stub's `RealtimeClient`: constructor accepts and ignores
options; `setAuth(_token?)` is a **silent no-op with an OPTIONAL parameter** (called on every
auth event — and OV-11 found the SIGNED_OUT path calls it zero-arg, `SupabaseClient.ts:620`);
the four channel methods **fail loud** with a message naming (a) the alias in `vite.config.ts`,
(b) this doc, and (c) the realtime-push backlog arc as the deliberate path to un-stubbing.
⚠ **The stub's export surface is the PACKAGE INDEX's, not just what SupabaseClient.ts calls**
(OV-3): supabase-js's `dist/index.mjs` does `export * from '@supabase/realtime-js'` and
re-exports named symbols (`StorageApiError` from storage-js, similarly) — rollup HARD-ERRORS on
a missing named export, so both stubs export the full re-exported name surface as inert shells. Audit
`dist/index.mjs`, not only `SupabaseClient.ts`. Nothing in the app can hit the throwing paths
today — proven by grep and pinned by test (R5).

**R2 — Storage goes RAW FETCH; storage-js is DELETED from the app (−7.4 from the entry, and
the popover chunk shrinks too). REWRITTEN at review (OV-5/D5-II; the original "direct
StorageClient in the lazy chunk" fell to its own delivery mechanism).** `uploadImage.ts` makes
exactly two storage calls: the upload becomes one `fetch` POST to
`storage/v1/object/activity-images/{key}` and `getPublicUrl` becomes the string concatenation
it always was. **Both required headers are explicit: `apikey: <anon key>` AND `Authorization:
Bearer <session token>`** — the original plan sent only the Bearer token, and the missing
`apikey` was the review's severe finding 1 (supabase-js's `fetchWithAuth` adds it invisibly;
raw fetch makes it impossible to lose silently). `friendlyStorageError` keys on status codes.
The global alias stubs `@supabase/storage-js` for supabase-js's own import — and OV-2
(severe finding 2) corrected the mechanism: **`storage` is NOT a getter; SupabaseClient
assigns `new StorageClient(...)` in its constructor**, so the stub is a CLASS whose
constructor is throw-free (it runs at every client creation) and whose `.from()` fails loud.
The rejected alternative (deep-import the real storage-js in uploadImage) is recorded in the
review report: it required an exact-match alias regex, an app-level dependency at a second
independently-resolved version, and types the deep path does not export — the plumbing was
riskier than owning two boring HTTP calls against a versioned public API.

**R3 — functions-js stays.** 0.6 KiB does not pay for another stub's fragility surface.

**R4 — The dependency pin goes EXACT and version-guarded.** `^2.105.3` floats; the stub mirrors
version-specific internals (`setAuth` on auth events is an implementation detail, not API). Pin
`2.105.3` exact, and add a guard test asserting the installed version equals the pin the stub
was audited against, failing with "re-audit the stub surface against SupabaseClient.ts, then
bump both" — the MATHLIVE_VERSION discipline, applied where the same hazard lives.

**R5 — The regression net, HONEST EDITION (the original "mostly free" claim was RETRACTED at
review — OV-6/OV-7, a P9-class vacuity caught before it shipped).**
- ⚠ **The "free net" was fiction:** every existing auth/session test `vi.mock`s
  `../lib/supabase`, so the real client — and therefore the stub — never executes in them.
  Vitest inheriting the alias (automatic — no separate vitest config exists) proves module
  RESOLUTION doesn't break, nothing more.
- **V1 is therefore the sole unit proof of the auth-event path, and it must be real:** construct
  a real `createClient` (fake URL, no network), then `auth.signOut({ scope: 'local' })` — which
  fires SIGNED_OUT through the genuine `_listenForAuthEvents` wiring into the stub's zero-arg
  `setAuth()` (the exact path OV-11 flagged). No mocks anywhere on that line.
- ⚠ **The student e2e lane does NOT prove the auth-event path either** (OV-7): its harness
  deliberately injects far-future-expiry sessions so tokens never refresh mid-spec, and
  session restore emits INITIAL_SESSION, which the client's listener ignores. The lane proves
  stub construction + boot. If no existing spec clicks sign-out in-page, ONE gains that click
  (checked at build time, not assumed).
- Fail-loud rows: `supabase.channel()` and `supabase.storage.from()` (NOT bare `.storage` —
  OV-2: property access returns the stub instance) throw messages containing the R1/R2
  pointers.
- **Budget absence rows need a NEW structure** (OV-8): a `CHUNK_LEDGER` row that matches no
  chunk FAILS by design (the vacuity guard), and realtime/phoenix genuinely leave the bundle —
  so `perf-budgets.mjs` gains an absence-only marker list, with markers drawn from LIBRARY
  INTERNALS (phoenix wire strings, storage-js error strings), never package names: the
  surviving SupabaseClient code legitimately contains `'realtime/v1'`, `.channel(`, and
  `'storage/v1'` as string literals.
- **Integration-lane row for the upload** (OV-1, severe): no e2e storage row exists today —
  the original plan's "existing editor e2e upload row" was asserted without checking. The real
  proof is a new `e2e/integration/` row against the real local stack: raw-fetch upload with
  both headers → 200 → public URL fetchable. This is the row that would have caught the
  missing-apikey bug.
- **Dev-mode parity** (OV-9): Vite prebundles supabase-js with esbuild in dev, where
  transitive-dependency aliasing is a known gotcha — if dev doesn't apply the alias, the whole
  "first signal is the runtime throw in dev" story silently evaporates while prod stays
  stubbed. `optimizeDeps` handling + one dev-server verification step, recorded not assumed.

**R6 — The cap TIGHTENS in the same slice (anti-fossil).** Expected landing ≈ 154–155 KiB gz.
The 185 cap was set as "measured 168 + ~10%"; leaving it at 185 over a ~155 shell is 19% slack —
a budget that has quietly stopped protecting. New cap = measured post-slice + the same ~10%
(≈ 170, exact number from the tool at build time), with the gate-9 ledger note updated. The
150-KiB TODOS target is then within one further slice (the zod audit), or close enough to
re-judge whether it still matters.

**R7 — What this slice deliberately does NOT do:** no zod/schema work (own audit, own slice —
the parse-bearing offline-restore path needs real thought); no router swap; no Preact; no
touching auth-js. Each is recorded in the TODOS entry as the ladder's next rungs, cheapest
first.

## 3. Failure modes

| Codepath | Failure | Handling / visibility |
|---|---|---|
| Sign-in/refresh/sign-out | supabase-js calls a realtime method the stub lacks | R4's exact pin makes the surface auditable; R5(a) exercises the real auth path against the stub in unit; the student e2e lane proves it end to end |
| Future feature calls `.channel()` | Silent nothing (worst case) | Fail-loud throw naming the alias, this doc, and the un-stub path — asserted by R5(b) |
| Image upload | Direct StorageClient misses a header/option `supabase.storage` used to add | The editor e2e lane's upload row; friendlyStorageError already wraps failures user-visibly |
| supabase-js upgrade | Internals shift under the stub | R4's version-guard test fails the build with re-audit instructions before any runtime break |
| A dev greps for "why is realtime broken" | Alias invisible in source | The stub file's header + the throw message both name `vite.config.ts`; CLAUDE.md gets one line under standing constraints (the alias exists, where, why) |

## 4. Verification matrix (authored with the build, the standing method)

| Row | Proves |
|---|---|
| V1 | **The sole real unit proof of the auth-event path (OV-6):** real `createClient`, real `auth.signOut({scope:'local'})` → SIGNED_OUT through genuine listener wiring → the stub's zero-arg `setAuth()` — no throw, no mocks on that line |
| V2 | `supabase.channel('x')` throws; message names vite.config.ts AND this doc AND the backlog arc |
| V3 | `supabase.storage.from('x')` throws (`.from()`, not property access — OV-2: `storage` is constructor-assigned, so the property returns the stub instance); message names uploadImage's raw-fetch path |
| V4 | **Integration-lane upload row (OV-1 — new, against the real local stack):** raw-fetch upload with `apikey` + `Bearer` headers → 200 → public URL fetchable. Plus the unit seam on uploadImage's header construction |
| V5 | Version guard: installed supabase-js === the audited pin; failure message instructs re-audit of `SupabaseClient.ts` AND `dist/index.mjs` (OV-3's blind spot, closed permanently) |
| V6 | Budget: entry gz under the TIGHTENED cap; **absence-only marker rows** (new structure — OV-8) for realtime/phoenix/storage-js/iceberg, markers drawn from library internals, never package names |
| V7 | The full existing app unit suite green under the inherited alias — honestly framed as proving module resolution, not stub behavior (OV-6) |
| V8 | ~~storage-js placement in the popover chunk~~ **DIED with D5-II** — raw fetch deletes storage-js from every chunk, so the both-sides assertion collapses into V6's absence row |
| V9 | **Dev-mode parity (OV-9):** the dev server serves the stub, not the prebundled real module — verified once with the dev server running, recorded in the slice's evidence |
| V10 | If no e2e spec clicks sign-out in-page, one student-lane spec gains the click (OV-7) — the only e2e moment the stub's auth path actually fires |

## 5. The folded DX questions — ALL ANSWERED IN REVIEW (2026-08-18, D2–D4)

1. **Alias visibility — RULED (D4): four pointers, one truth.** Stub file headers, the throw
   messages, one CLAUDE.md standing-constraints line, AND a pointer comment in `supabase.ts`
   (the file a developer opens first). All four point AT the single definition in
   `vite.config.ts`, so they cannot drift apart in substance — only in existence, which V2/V3
   partially pin (the throw messages are asserted).
2. **Upgrade ergonomics — ACCEPTED (D4):** "re-audit two files, bump two constants" is the
   priced tax for −23 KiB. The version guard makes forgetting impossible rather than the tax
   optional.
3. **Fail-loud vs fail-lazy — RULED fail-loud (D3).** The sync `channel()` API makes
   transparent laziness impossible without a queueing fake whose first user would be its first
   tester. A documented wall for a caller that does not exist; the realtime-push backlog arc is
   the designed un-stubbing moment.
4. **Vitest parity — DISSOLVED by inspection:** the app has no separate vitest config, so
   vitest reads `vite.config.ts` by default. The alias's single home IS `vite.config.ts`;
   test parity is automatic, not configured.

**5bis — the review pass's own finding (D4.3), named honestly: the alias lies to TypeScript.**
Aliasing is runtime-only; the compiler still types `supabase.channel()` and `supabase.storage`
as fully working. A developer's first signal is the runtime throw (in dev, on first render of
the offending path), not a red squiggle. ACCEPTED rather than fought — a `.d.ts` override
battling supabase-js's own types is disproportionate to the risk. This is the one caveat every
pointer in item 1 must state.

## 6. Tasks

**W1** stubs + alias + uploadImage direct client · **W2** exact pin + version-guard test ·
**W3** V1–V7 (V6 = budget rows + cap tighten + ledger note) · **W4** docs: CLAUDE.md line,
TODOS ladder update, STATE, this doc's as-built deltas · **W5** full local suite + e2e lanes ·
**W6** commit; no migration, no deploy, no bundle regeneration (app-only — Cloudflare Pages
auto-deploys on the author's push).

## GSTACK REVIEW REPORT

| Review | Trigger | Why | Runs | Status | Findings |
|--------|---------|-----|------|--------|----------|
| Eng Review | `/plan-eng-review` | Auth-adjacent stub + vendored-internals alias (required) | 1 | CLEAR (AMENDED) | D1 target · D2 full slice · D3 fail-loud · D4 four accepts (incl. the type-level lie) · **outside voice: 11 findings, 2 SEVERE** — OV-1 (the plan's cited e2e upload row does not exist; the missing `apikey` header would have 401'd uploads) and OV-2 (`storage` is constructor-assigned, not a getter) → D5-II rewrote R2 to raw fetch (storage-js deleted from the app), D6 folded the eight-finding honesty bundle (V1 real-client proof, absence-only budget structure, dev-parity check, export-surface audit, e2e honesty). OV-10/11 verified the non-issues (Edge bundles immune, types erased, SW inert). |
| Design Review | `/plan-design-review` | UI/UX gaps | 0 | Not warranted | Zero pixels; stated per the standing rule |
| DX Review | `/plan-devex-review` | Developer experience | 0 | **Folded into eng** (§5, by design) | All four DX questions answered in-review: visibility (four pointers, one truth), upgrade tax (priced + guarded), fail-loud (D3), vitest parity (dissolved — inherits vite.config). Held in reserve; no contested DX fork emerged |
| CEO Review | `/plan-ceo-review` | Scope & strategy | 0 | — | Scope was the user's explicit lever-1 selection |

- **CROSS-MODEL:** The outside voice (fresh subagent) again overturned same-day work — this time
  the review's OWN plan-side claims rather than a ruling: the R2 safety net was fiction (P11),
  the R5 free net was vacuous (P9 — every auth test mocks the client), and the simpler R2 (raw
  fetch) beat the reviewed one on every axis. Fifth consecutive review where the outside voice
  changed the shipped shape.
- **VERDICT:** ENG CLEARED (amended in place) — ready to implement W1–W6 as amended (R2 = raw
  fetch; V-matrix V1–V10 with V8 dead). Expected landing ≈ 154 KiB gz; cap tightens to
  measured + ~10% in the same slice.

NO UNRESOLVED DECISIONS

---

# AS BUILT — 2026-08-18

W1–W6 shipped as amended. **177.6 → 156.4 KiB gz entry chunk (−21.2), cap tightened
185 → 172.** The deltas below are the places the plan and reality parted; everything
not listed shipped as written.

## The plan's one wrong claim, and the row that caught it

**§5 item 4 — "Vitest parity — DISSOLVED by inspection" — was WRONG, and it was
load-bearing.** The inspection was half right: the app has no separate vitest config, so
vitest does read `vite.config.ts`. What it misses is that **vitest EXTERNALIZES
`node_modules` by default** and loads those packages through Node's own resolver, which
knows nothing about `resolve.alias`. So supabase-js's internal
`import '@supabase/realtime-js'` kept resolving to the REAL package under vitest — V1,
V2 and V3 would all have passed while exercising the vendor library instead of the stub.

That is the exact P9 shape this review was already alert to (the R5 "free net" retraction
was the same failure one layer up), which is why V1's file opens with an anti-vacuity row
— `the alias is actually in force` — asserting that `client.realtime` has the stub's
member set and not the real client's. **It went red on first run.** Fix:
`test.server.deps.inline: ['@supabase/supabase-js']` in `vite.config.ts`, which puts the
one aliased package through Vite's transform pipeline. Both facts are now written where
the mistake was made — a comment block on the `test` key.

*Secondary:* the obvious way to type that block — `defineConfig` from `vitest/config` —
does not work here. vitest 1.6 types it against **vite 5** while the app builds on
**vite 6**, so it rejects the whole plugin array with a variance error. One narrow,
commented cast instead of a second config file, so the alias keeps one home.

> **Superseded 2026-11-27:** on vitest 5.1.2 (typed against vite 6) the cast is gone;
> `vite.config.ts` imports `defineConfig` from `vitest/config` and the `test` block is
> type-checked. Still one config file, so the alias still has one home.

## Verification matrix — as run

| Row | Result |
|---|---|
| V1 | ✅ Real `createClient` + real `signOut({scope:'local'})` → SIGNED_OUT → the stub's **zero-arg** `setAuth()`. `toHaveBeenCalledWith()` asserts the zero-arg shape OV-11 flagged. Plus the one-arg / null shapes for the SIGNED_IN and refresh paths. |
| V2 | ✅ `supabase.channel()` throws through the app's lazy Proxy, message contains `vite.config.ts`, the doc path, and "Realtime push arc". The other three channel methods walled too. |
| V3 | ✅ `supabase.storage.from()` throws; **bare `supabase.storage` explicitly asserted NOT to throw** (OV-2 — it is constructor-assigned and runs for every client, student sessions included). |
| V4 | ✅ Unit: 17 rows on the real request shape (both headers, `x-upsert:false`, **no** hand-set `Content-Type`, the multipart body). Integration: a new row in `e2e/integration/`, 9/9 green against the local stack — **and it corrected the finding it was written to prove; see below.** |
| V5 | ✅ `scripts/tests/supabase-stub-pin.test.mjs`, 4 rows: exact pin (no caret), each stub's `AUDITED AGAINST:` line agrees with it, the INSTALLED version agrees, **and the alias still exists in `vite.config.ts`** (a 4th row the plan did not ask for — the first three all pass if the alias silently vanishes). |
| V6 | ✅ Cap tightened to 172; four **absence-only** rows added as a third structure, `ABSENT_FROM_BUILD`. Budgets: 12 → 16, all pass. |
| V7 | ✅ Full suite green under the inherited alias — 340 / 384 / 1139 / **1092** unit + **50** script tests. Framed honestly: with `deps.inline` this now proves rather more than module resolution, but still nothing the mocked auth suites were ever going to prove. |
| V8 | (dead with D5-II, as planned) |
| V9 | ✅ **Dev parity holds with NO `optimizeDeps` change** — Vite 6's dep optimizer honors `resolve.alias` when prebundling. Verified in a real browser against the running dev server: `import('/src/lib/supabase.ts')` → `channel()` and `storage.from()` both threw the stub messages, `'connect' in realtime === false`. Recorded rather than assumed, per OV-9. |
| V10 | ✅ **No new spec needed — checked, not assumed.** `e2e/student/failure-matrix.e2e.ts` → "signing out leaves nothing behind" already clicks the in-page Sign out button in the student lane, so the SIGNED_OUT → `setAuth()` path does fire there. (`e2e/sw/service-worker.e2e.ts` clicks it too.) |

## The absence rows needed a third structure, and their markers were proven present first

`ABSENT_FROM_BUILD` could not be folded into either existing list: `CHUNK_LEDGER` FAILS a
row matching no chunk (correct for a payload that is supposed to exist, fatal for one
that just left), and `SHELL_FORBIDDEN_MARKERS` reads only the entry chunk — so a library
returning inside the lazy image-popover chunk would pass. The new rows scan every chunk
and fail on any match.

**Every marker was verified PRESENT in a pre-slice build before being trusted** (alias
removed, rebuilt, grepped: each matched exactly one chunk), then absent after. That run
also confirmed OV-8's warning empirically: `realtime/v1`, `storage/v1` and `x-upsert` all
still appear in surviving code, so all three are unusable as markers — and
`postgres_changes` had to be dropped as well, because the realtime stub itself exports
that enum value. A structural test now enforces the rule mechanically: each marker is
run against a sample of surviving supabase-js and app code and must NOT match.

Both new absence rows have had their red path fired (P3): a returning library in the
entry chunk, and one in a lazy chunk.

## R2 as built — the wire, exactly

The multipart body mirrors what storage-js 2.105.3 sends for a Blob: a `cacheControl`
field, then the file under the **empty** field name. Two details worth keeping:

* **`contentType` was never a header on that path.** storage-js only sets a
  `content-type` header for the non-Blob branch; for a File it rides as the multipart
  part's own type, which is what the bucket's `allowed_mime_types` check reads. So
  dropping it is not a behavior change — and setting `Content-Type` on the request by
  hand would actively break the upload, since only the browser knows the boundary.
* **`getPublicUrl` never made a request.** It was `encodeURI(url + '/object/public/' +
  bucket + '/' + key)`, string-building. Same construction now, one dependency fewer.

`friendlyStorageError` gained a **401** case: a hand-built request is the one that can be
rejected by the gateway (expired token, or the missing `apikey`), a failure supabase-js's
client could never produce here. Two new supporting rows cover a non-JSON error body (a
proxy 502 is HTML) and a dead network.

## ⚠ SEVERE FINDING 1's PREMISE IS WRONG — measured, not argued

The review's first severe finding said the missing `apikey` header "would have 401'd
uploads": supabase-js's `fetchWithAuth` attaches it invisibly, so a hand-built
Bearer-only request was assumed to die at the API gateway before Storage ran. **It does
not.** The integration row's first liveness probe fired exactly that request against the
real local stack and got **200 with a real object written** — the gateway accepts the
user JWT as the credential.

The finding's *conclusion* survives intact (send `apikey` explicitly; a header the vendor
client adds behind your back is precisely what a raw rewrite loses), and the code does.
Its *reasoning* does not, and it mattered: a liveness probe built on that premise would
have failed on a correct implementation, and the second time that happened someone would
have deleted the probe rather than the belief.

**What is actually load-bearing is the session token**, and behind it 0019's
`to authenticated` INSERT policy. The probe now fires THAT refusal — same bucket, same key
shape, no `Authorization` header — and asserts a specific auth status rather than merely
"not 200" (a 404 from a mistyped URL would satisfy the loose form; an earlier draft of the
probe did drop the bucket segment and would have passed vacuously).

Hosted-gateway behavior is **unverified** — checking it means writing an object to the
author's production Storage, which is the author's call, not a session's. The header stays
regardless.

The rest of the row: the real `uploadImage` module is imported **from the page**, so it
runs through the same dev server with the alias in force; the returned public URL is then
fetched **from Node with no headers at all**, which is what proves the string we now build
by hand addresses the object we just wrote.

## W5 — the lanes as run, including one red that is not ours

* **Unit + script tests:** all green (see V7).
* **e2e, all lanes in one run:** 282 passed / 2 failed / 22 skipped.
* **The 2 failures are `e2e/sw/service-worker.e2e.ts`'s two offline-reopen rows** ("a
  student who lost the network still gets their worksheet"; "with no saved copy, offline
  fails honestly rather than hanging"). **They fail IDENTICALLY on a clean `main`** —
  stashed the whole slice, re-ran the sw lane alone, same two rows, same locators. So they
  are a pre-existing local/environment failure of the real-server-stop specs on this
  machine, not a regression from this slice. CI's last run (31999243137) was 73/0.
  Recorded rather than waved past; whoever picks it up should start from the fact that it
  reproduces with the working tree clean.
* **Integration lane:** 9/9 against `supabase start` — including the new upload row, and
  including a full `supabase db reset` replay of every migration.
* One incidental note from V9's dev-server session: `/playground` logs a React
  "state update on a component that hasn't mounted" warning in dev. Unrelated to this
  slice (nothing here touches React), unverified against `main`, noted only so the next
  reader does not attribute it to the stubs.

## Numbers

* Plan predicted ≈154–155 KiB gz landing; actual **156.4**. The plan's baseline (177.2)
  was also 0.4 low against the tool. Both within measurement drift, neither worth chasing.
* Cap = 156.4 × 1.1 ≈ **172**.
* Stub export surfaces, from the audit: **realtime-js 9 names** (supabase-js does
  `export *`, so the whole package index is contract); **storage-js 2** (`StorageClient`,
  `StorageApiError` — no `export *`, only those two are imported by name and only
  `StorageApiError` is re-exported).
* Suite deltas: app unit 1078 → 1092, script tests 43 → 50, perf budgets 12 → 16.
