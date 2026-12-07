# One request to open, one request to check a group (efficiency audit items 5 and 6)

> **Doc status (checked 2026-12-07): SHIPPED.** All 14 decisions RULED as recommended by the author on 2026-12-07. **Both slices are LIVE:** slice 1 (opening, `870e6423`, get-activity v70) and slice 2 (checking, `6daec7c1`, check-activity v77). Both functions are hash-verified, and the live app's bundle carries both clients. Both were proven end to end in a real browser on 2026-12-07 (see "End-to-end proof" at the end). Still open: a timing from Auckland against live, and the O5 trigger that removes the old read modes.

**What this reverses, if ruled as recommended:**

- **DECISIONS.md → "Read API S2", first bullet** (get-activity's separate *resolve* and *content* modes). Item 5 adds one combined **open** request. The two old modes stay on the server while old tabs exist, then go.
- **activity-flow-modes.md, rulings 3A and 8A** ("the client composes N requests, one per section"; "the fan-out is accepted"). Item 6 adds one **batch** request for a check group. P2A stays: each section is still recorded in its own database transaction.

**Two separate slices.** Item 5 touches only the read path (opening an activity). Item 6 touches only the check path. They share no files except `check-activity`/`get-activity` bundle outputs, and each has its own deploy, proof and rollback. **Recommended order: item 5 first** (smaller, and it can't affect a recorded check), then item 6.

**A correction to the brief.** Neither item needs a `lib/dbShapes.ts` entry, a migration, `pnpm db:types` or `pnpm db:index`. `dbShapes.ts` describes the jsonb results of database functions that the app calls. Neither design adds or changes a database function: item 6 calls the existing `record_check` once per section. The check reply's shape lives in `packages/viewer/src/check/wire.ts`, which item 6 extends.

---

## What happens today (re-derived from the code, P10)

### Opening an activity

`StudentViewer.tsx:259` calls `readClient.load(activityId, { reuse })` (`packages/viewer/src/client/readClient.ts:227`):

1. **Resolve.** `GET get-activity?activity_id=X`. The server runs `get_published_activity` as the student and replies with `{ version_id, version_num, title, serve_rev }`, marked `no-cache`.
2. **Reuse, if possible (item 3, built 2026-10-18).** If the device saved this exact version under the same `serve_rev`, it shows that copy and stops (`reusableCachedDocument`, `store/documentCache.ts:277`). That's one request.
3. **Content.** If not, `GET get-activity?activity_id=X&version_id=V&serve_rev=R`. The server runs `get_published_activity` again, reads the cached clean copy (`activity_version_reads`), shuffles and fills in seeded numbers for this student, and replies with the document. It is marked `private, max-age=31536000, immutable` (a year in the browser cache), or `no-store` when the document has seeded numbers or a DoL.
4. **The stale-version dance.** If the teacher republished between steps 1 and 3, the server answers 404 `stale_version`. The client fetches the new version once.

**Each request needs a CORS preflight.** A browser asks permission (an `OPTIONS` request) before any cross-site request that carries a sign-in header. The browser remembers that permission **per URL**. Our CORS reply says to remember it for a day, but browsers cap that: Chrome remembers for at most two hours. Every activity has its own URLs, so a first open pays two preflights and two requests, which is **four trips across the Pacific**.

### Checking a group

`checkGroup` (`packages/viewer/src/store/store.ts:669`) runs `Promise.all` over `checkSection`. That sends one `POST check-activity` per section in the group, all at once. Each request is a full check on its own: it runs the authorization chain (`get_activity_version_for_check`, as the student), reads the raw document, grades the section, then calls `record_check`. That call derives `attempt_number` itself, applies the 60-a-minute rate ceiling, the lock and the DoL allowance, and replays a repeated idempotency key. The group's status ("Checked 1 of 2 — one part didn't send") is worked out from the separate section results (`container/checkGroups.ts`). The check URL never changes, so after the first check the browser remembers its preflight.

### Measured from Auckland today (this machine, 2026-12-07)

Eight requests to the pinned `get-activity` that each got an immediate 400 back (no sign-in and no database call, so this is the pure trip):

| | time |
|---|---|
| first request (new connection, possibly a cold function) | 1.19 s |
| each request after that, same connection | 0.21 s (range 0.209–0.322) |
| a preflight, warm | 0.25 s |

A real resolve or content request adds the in-region database time to the trip (a few to tens of milliseconds, because of the region pin).

---

## Item 5 — open an activity with one request

### The shape

```
GET get-activity?activity_id=X&open=1[&have_version=<version_id>&have_rev=<serve_rev>]
```

(Two parameters, because `serve_rev` itself contains dots. "`have`" below means the pair.)

**Which device copy is `have`.** Today's client learns the current version first and then looks for that copy. Under `open`, it has to choose before asking. The rule: the **most recently saved** copy of this activity that has a `serve_rev` and no DoL section. During the republish path (S6-9) the device can hold the pinned old version and the new one, and `loadAnyCachedDocument` returns them in storage order, not newest first. So this needs a small new helper in `store/documentCache.ts` that picks by save time. The chosen copy is held in memory for the length of the request. If an `unchanged` reply names a version different from the one sent (it shouldn't, but a bug or a race could cause it), the client asks again without `have`.

- **No `have`** (no usable device copy): the server does today's content work for the **current** version and replies `200 { api_version, kind: 'document', activity_id, version, title, serve_rev, activity }`.
- **`have` matches** the current version and `SERVE_REV`: the server replies `200 { api_version, kind: 'unchanged', activity_id, version_id, version_num, title, serve_rev }`. That's the resolve reply plus one word. The client shows its device copy with the current title, as item 3 does today.
- **`have` doesn't match**: the server sends the full document. Without `have`, the server never needs the version in advance, so the "teacher republished in between" race goes away along with the stale-version dance.

All errors keep today's statuses and codes (401, 404 `Not available`, 500 `upgrade_failed`, 500 `dol_state_failed`), so the client's error groups (`ViewerLoadError.kind`) don't change.

### What it saves

| case | today | with `open` |
|---|---|---|
| first open on this device (or after a republish, or after a `SERVE_REV` change) | 2 preflights + 2 requests ≈ **4 Pacific trips**, 2 function calls | 1 preflight + 1 request ≈ **2 trips**, 1 function call |
| reopen with a usable device copy, more than 2 h after the last open | 1 preflight + 1 request | the same |
| reopen with a usable device copy, **within 2 h** of the first open | 1 request (the resolve address is the same as on the first open, so its preflight is remembered) | 1 preflight + 1 request: the `have` values make the address new, so the browser asks permission again (about **+0.25 s** from Auckland, once per version) |
| republished between resolve and content | 3 requests | 1 |

**From Auckland, that's about 0.45 s off every first open** (two warm trips). It costs about 0.25 s on the first quick reopen of each version (decision O2 asks whether that's acceptable). It's about 1 s more when the second request today lands on a cold function. From the US it's about 2 × 30–70 ms. The first open is the most common open of all: every assigned activity is opened for the first time on every device. **Function calls on first opens halve.**

### Why the split was chosen, and whether each reason still holds

- **Cache: "resolve is `no-cache`; content is a version-keyed URL the browser keeps for a year, so it never downloads twice."** Item 3 has since given each student a copy on the device, keyed by version and `serve_rev`. That does the same job and is more exact, so the year-long browser cache is now a second, weaker copy. The `open` reply can't be kept for a year anyway: the same URL answers "what is current", and that changes when the teacher republishes. → Decision O3.
- **`no-store` for seeded documents on shared devices.** It still holds. The `open` reply is `no-store` for **every** document (O3), which is stricter.
- **CORS preflight.** The split costs one extra preflight. Merging saves one on a first open (and costs one on a quick reopen, see the table above). The `have` query parameters need **no CORS change**. An `If-None-Match` header would have to join the allow-list in `_shared/cors.ts`, and that file is shared by every function. → Decision O2.
- **`SANITIZER_REV` as the cache key.** It's unchanged. The server's read cache (`activity_version_reads`, keyed by version and `SANITIZER_REV`) works as it does today. `serve_rev` already contains `SANITIZER_REV`, so a sanitizer change still forces a fresh download.

### A gap this closes (found during this pass)

A **DoL** document changes over time for each student: which form they see, and whether their retake is open. get-activity marks it `no-store` (DE-1b), but item 3's device-copy reuse doesn't know that. A student who reopens after their retake opened is shown **form 1** from the device. They only find out when they press Check and get the 409 `dol_form_stale` "This check has changed — reload the page" (`httpCheckService.ts:223`). Nothing is graded wrongly (`record_check` refuses the stale form), but the student loses a press and sees a confusing message. Under `open`, the client never sends `have` for a copy with a DoL section, so the server always serves the current form. → Decision O4.

### Touched surfaces

- **Server:** `packages/viewer/src/server/get-activity-handler.ts` (the `open` mode, which reuses today's content pipeline as a function shared by `content` and `open`), with tests in `packages/viewer/tests/get-activity-handler.test.ts`. That includes a test bound to the response that the `unchanged` reply carries no `activity`.
- **Both server bundles**, regenerated and committed in the same commit (`pnpm bundle:viewer-server`, `pnpm bundle:grading-server`). `supabase/functions/get-activity/index.ts` doesn't change (it is thin wiring).
- **Client:** `readClient.ts` (`load` becomes one `open` call; the stale-version dance is deleted; `resolve`/`fetchContent` are kept only if a caller still needs them), `StudentViewer.tsx` (the `reuse` callback becomes a `have` value that skips DoL copies), `store/documentCache.ts` (a "newest usable copy" helper), and `components/BankPreview.tsx` (the teacher preview also calls `load`).
- **`lib/edgeFunctions.ts`:** no new constant. The function name and the region pin are unchanged.
- **E2E stub (P2):** `packages/app/e2e/helpers/studentSession.ts:273` matches `'**/functions/v1/get-activity*'`, a **retyped literal**. It must derive from `GET_ACTIVITY_FUNCTION`, as the check stub beside it already does, and serve `open` with real `have` logic. The restore lane and the reopen rows (`contentRequests` counter) are rewritten against it.
- **Docs:** DECISIONS.md (a dated amendment to "Read API S2", plus the browser-cache residual it removes), `supabase/functions/README.md` (the modes), TODOS item 5, and the S2 handler header comment.
- **Shell size:** the stale-version dance is deleted and one small branch is added. Expect about net zero against the 159.9 KiB cap; it's measured at build time.
- **No** migration, verify script, `dbShapes.ts` entry or CORS change.

### Deploy and push order (OV-7)

1. Commit the server change with both bundles regenerated. The old modes stay, so an open tab keeps working.
2. **Author:** `pnpm deploy:get-activity`, then the flag proof (`list_edge_functions`: `verify_jwt` still false, the one sanctioned exception) and the code proof (hash `_shared/viewer-server.bundle.js` from a temp folder holding only `config.toml`, plus a grep for a marker unique to this change, such as `kind: 'unchanged'`).
3. Only then, **author pushes** the client commit (Cloudflare Pages builds from `main`).
4. Removing the old modes is a later, separate change (O5).

### Proof that it works

- **Handler tests:** `open` with no `have`, a matching `have`, a wrong version, a wrong rev, a DoL document, a seeded document (`no-store`), and every error code. Each is mutation-tested: break the `have` comparison and watch the "wrong rev sends the document" row go red.
- **E2E (stub lane, port-safe):** a first open makes **exactly one** get-activity request; a reopen makes one request and downloads nothing; a DoL reopen downloads. Mutation test: make the client send `have` for a DoL copy and watch the row go red.
- **Live, before and after** (the author, in the browser's DevTools Network tab, on a fresh activity from Auckland): count get-activity requests and read the time until the document arrives on a first open. Today: 2 requests and 2 preflights. After: 1 and 1. The function logs (`function_edge_logs`) show one call per first open.

### Risks to the opening path, and the rollback

- **Every student open goes through this code.** A bug here means "can't open the activity". It's mitigated by keeping the old modes on the server: the **rollback is SPA-only** (revert the client commit and push; Cloudflare redeploys in minutes), and no function redeploy is needed.
- **`no-store` costs downloads the browser cache used to save.** Today, when there's no device copy, the year-long browser cache can still serve the document. Under `open` it downloads (tens of KB) in these cases: after a sign-out (which deletes device copies; on a shared Chromebook that's every session), on a device that can't save copies (storage full or blocked), after the browser evicts a copy, and **every teacher Bank preview** (`BankPreview.tsx:54` keeps no device copy). In exchange, the documented "student B's question order comes from student A's cached copy" residual is gone.
- **Old tabs.** A tab loaded before the push keeps calling resolve and content. The server keeps those modes until the trigger in O5 fires.

---

## Item 6 — check a group with one request

### The shape

```
POST check-activity
{ mode: 'batch', wireVersion: 4, activityId, versionId,
  checks: [ { sectionId, idempotencyKey, responses }, ... ] }

200 { wireVersion: 4, mode: 'batch',
      results: [ { sectionId, ok: true,  result: <today's single-check reply> }
               | { sectionId, ok: false, status, code, message } ] }
```

Each entry in `checks` is today's single check without the repeated activity and version. Each `result` is exactly today's reply for that section: verdicts, solutions, `attemptNumber`, removed photos, and the stale-version advisory `currentVersionId` (kept inside each result, as in a single reply, so the two modes compare byte for byte). A failed entry carries the status and code that a single check would have returned (409 `section_locked`, 429 `rate_limited`, and so on), so the group status and its copy stay as they are.

**A DoL section is never in a batch.** The DoL is always a group of its own (`checkGroups.ts:73-87`, D65 DE-2), and batches are only for groups of two or more. So the entry has no `form`, and the server refuses a DoL section as a per-entry failure. Carrying a DoL path in the batch would be grading code nothing calls (P1).

**What the server does, in order** (the security order stays the same):

1. Body cap, then parse. Then validate the **envelope**: mode, wire version, activity and version ids, 2–20 entries, no repeated `sectionId` or idempotency key. An envelope error fails the whole request with 400, and **every whole-request refusal says `details.mode: 'batch'`** (this is what B6's fallback reads).
2. Validate each entry with today's validators. A bad entry (including a refused idempotency key, `bad_idempotency_key`) becomes that entry's `ok: false`, so the store can drop that one key, as it does today (`store.ts:603-616`), and the other sections still go ahead.
3. The authorization chain **once**, as the student (one version, one activity).
4. Read and upgrade the raw document **once**.
5. For each valid section in **document order**: grade, then `record_check` (its own transaction, as today), then collect that section's result. A failure in one section becomes that entry's `ok: false`, and the loop moves on. Failures include an unknown section, photos that don't match, a grading bug, or a refusal from `record_check`.

**The body cap.** Today's 256 KB cap is checked before the body is read, so before the server knows the mode (`check-activity-handler.ts:788-796`). The pre-read cap rises to 1 MB for everything. After parsing, every non-batch mode is held back to 256 KB as today, and each batch entry is held to 256 KB measured as its own JSON. A test proves a 300 KB single check still gets 413.

**A small behaviour change in the rate ceiling.** Today's parallel requests can each pass the 60-a-minute count at the same moment and slightly overshoot it. Recorded one after another, a batch meets the ceiling exactly. It's stricter, never looser.

### What it saves

For a group of N sections:

- **Per press:** N function calls become 1, N authorization calls become 1, and N raw document reads become 1. The `record_check` calls stay at N.
- **At a bell:** 30 students pressing a 3-section checkpoint make 90 function calls today and 30 after.

**For the student's wait, about nothing.** Today's N requests travel together over one connection, so the wait is one trip plus the slowest section. After, it's one trip plus the sections done one after another inside the region, each a `record_check` of roughly 5–15 ms (an estimate; it's measured at build time, see the proof below). The one case where it is faster is when today's parallel requests start several cold functions. This item is about cost and database load as classes grow, not about speed. The audit said so; this pass agrees.

### Touched surfaces

- **Server:** `packages/viewer/src/server/check-activity-handler.ts` (the `batch` mode; the per-section grade-and-record step is pulled out of today's handler into one function that both modes call, so there is no second grading path), with tests in `packages/viewer/tests/check-activity-handler.test.ts`.
- **Wire:** `packages/viewer/src/check/wire.ts` (the `BatchCheckRequest`/`BatchCheckResult` types). `CHECK_WIRE_VERSION` is **not** bumped (B7).
- **Both server bundles**, regenerated and committed in the same commit. **Author:** `pnpm deploy:check` (stays `verify_jwt: true`).
- **Client:** the `CheckService` port gets `checkSections` (`client/httpCheckService.ts`, with a mock in the viewer's tests), and `store.ts`'s `checkGroup` uses it. **First it sorts the members, exactly as `checkSection` would one by one:** a member with a photo still uploading goes to the queue as `pending` (`store.ts:471-495`; on a locked section a photo that missed its check could never be handed in). If two or more members are left, they go as one batch; if one is left, it goes as a single check. The batched members are marked `checking` with their own idempotency keys and fingerprints before the await. After it, every result is applied in **one** store update, and released feedback is re-read at most once. N separate updates would show the group passing through partial states (the OV#14 group-scoped solution reveal) and re-read feedback N times (`store.ts:556-558`). The per-result logic is pulled out of `checkSection` so both paths share it. Offline marks every batched member `pending`, and the queue fires them **singly** later (the queue doesn't change).
- **`lib/edgeFunctions.ts`:** no change (same function, same pin).
- **E2E stub (P2):** the check stub in `studentSession.ts` already derives its path from `CHECK_ACTIVITY_FUNCTION`. It gains a `batch` branch built from the same per-section stub logic, so the two modes can't drift apart, and it counts requests per mode.
- **Integration lane** (`e2e/integration/integration.e2e.ts`, real local stack): batch rows (see the proof below).
- **Docs:** activity-flow-modes.md (R1 mechanics, plus an amendment line on 3A/8A), DECISIONS.md, `supabase/functions/README.md`, and TODOS item 6.
- **No** migration, verify script, `dbShapes.ts` entry or CORS change.

### Deploy and push order (OV-7)

1. Commit the server change with both bundles. The single mode doesn't change.
2. **Author:** `pnpm deploy:check`, then the flag proof (`verify_jwt: true`) and the code proof (hash `_shared/grading-server.bundle.js` plus a marker grep, such as `mode: 'batch'`).
3. Then **author pushes** the client commit.

### Proof that it works

- **Handler tests:** a mixed batch (one lands, one locked, one rate-limited, one with a refused key) returns per-section results in order. An envelope error fails the whole request and says `mode: 'batch'`. A DoL section in a batch is refused per entry. An old-style batch body run through today's single-check validator gets the 400 `bad_section_id` that B6's fallback expects (pins what an old server says). A retried batch replays the sections that landed (same `attemptNumber`, `replayed`) and records only the missing one. Each is mutation-tested: make one section's failure fail the batch, and the mixed row goes red.
- **A test bound to the output for "no second grading path":** the batch result for a section is byte-identical to the single-mode reply for the same request (the same fixture, both modes).
- **E2E stub lane:** a 3-section checkpoint makes **one** check request; a lone section still makes a single one; the group reads "partial" when the stub fails one entry; a locked group with one photo still uploading sends the others as a batch and the photo section only after its upload.
- **Integration lane, P3 liveness at production values:** with the real `record_check` and its 60-a-minute ceiling, a batch that crosses the ceiling returns 429 for the section that crossed it, and the sections before it land. The constants are not lowered for the test. A locked-mode group re-pressed returns `section_locked` per section. ⚠ This lane hung at local edge-runtime setup on 2026-10-19 (TODOS item 4). If it still hangs, these two rows are the author's to run, and the slice isn't counted as proved without them.
- **Live, before and after:** the function logs for one class's checkpoint (count calls per press), and the time from Check to verdict in DevTools from Auckland. Expect about the same wait and one request instead of N. **Also measured live:** the function's own run time for the largest check group in the stress-test fixture (2026-11-20), to see how close a batch comes to the platform's per-request CPU limit.

### Risks to the checking path, and the rollback

- **Every graded answer goes through this code.** The worst case is a section graded or recorded wrongly inside a batch. It's mitigated by keeping one grade-and-record function shared by both modes, and by the byte-identical test above.
- **A slow batch.** Sections now run one after another inside one function. A large group with heavy graph scoring could get close to the platform's per-request CPU limit. A batch is capped at 20 sections (B4), and the client splits a bigger group into several batches. The live run-time measurement above sizes the real risk.
- **One bad section used to cost only itself.** It still does: only an envelope error (a broken client) fails the whole request. A bad entry, or a section that fails to grade or record, fails alone.
- **Rollback:** the author redeploys the previous `check-activity`. New clients get a refusal without the batch marker (the old server answers 400 `bad_section_id`, or 413 for a batch over 256 KB) and **fall back to today's parallel single checks by themselves** (B6), so no SPA revert is needed. Reverting the client commit is the second step if wanted.

---

## The decisions (for the author's yes or no)

Each has a recommendation and its cost in plain words.

**Words used below.** A *device copy* is the document a student's browser saved the last time it opened that activity. A *preflight* is the browser asking the server "may this page send you a signed-in request?" before the real request; it costs one trip across the Pacific from New Zealand, and the browser remembers the answer for each address for up to two hours. An *idempotency key* is a random label the app puts on each Check press, so that if the reply is lost and the app retries, the server recognises the retry and returns the first answer instead of recording a second attempt. The *wire version* is a number both sides compare so an out-of-date tab is told to refresh. *P2A* is the existing rule that each section's check is saved in its own all-or-nothing database step.

### Item 5 — opening

**O1. Open an activity with one request instead of two.** Recommended: **yes**. The reply is either the full document or a short "unchanged" when the device's copy is current. *Cost:* a server change, a client change, and the e2e stub rewritten. *Gain:* about 0.45 s off every first open from New Zealand, and half the function calls on first opens.

**O2. Say "I already have version V" in the request address, not in a header.** Recommended: **yes** (`have_version` and `have_rev` parameters). The alternative is the standard web way (an `If-None-Match` header and a `304 Not Modified` reply): it needs a change to the CORS file every function shares (both functions redeployed), it leans on the browser's own cache (which students share on one Chromebook profile), and a 304 can't carry the activity's current title. *Cost:* because the address changes when the device has a copy, the first reopen of each version within two hours of opening it pays one extra preflight, about 0.25 s from New Zealand. Sending the values in a POST body instead would avoid that, but turns a read into a POST, and the gain is small. The net is still a saving.

**O3. Never keep the open reply in the browser's own cache (`no-store`); the device copy is the only saved copy.** Recommended: **yes**. *Cost:* the document (tens of KB) downloads again when there's no device copy: after a sign-out (on a shared Chromebook, every session), on a device that can't save copies, after the browser clears one, and on every teacher Bank preview. *Gain:* the documented "one student briefly sees another's question order" leftover goes away, and the server checks the student's access on every open.

**O4. A device copy with a DoL never counts as "unchanged".** Recommended: **yes**. *Cost:* a DoL reopen downloads the document (tens of KB). *Gain:* closes the gap found in this pass. Today a student whose retake has opened can be shown form 1 again and only finds out with a "reload the page" message after pressing Check.

**O5. Keep the old two-step modes on the server for a while, then remove them on a trigger.** Recommended: **yes**. The old client code (the two-step `load`, the stale-version dance) is deleted in the same build. **The trigger:** (a) nothing in the repo still calls the old modes. That roster is written into the removal change, and today it is `scripts/verify-content-path.js` and the other verify scripts that fetch content, plus the e2e specs with their own `version_id` stubs (`content-surface`, `publish`, `photo-*`, `period-today`, `integration.e2e.ts`). (b) 14 days of function logs show no get-activity request with neither `open=1` nor `meta=1`, not counting the author's own script runs. The log query must first prove the plan keeps 14 days of logs; if it keeps fewer, the window is what it keeps, run twice. *Cost:* the server keeps about 40 lines of old code for a few weeks, plus one later small change, deploy and hash proof. *Gain:* nobody's open tab breaks, and the rollback is client-only.

**O6. Fix the get-activity e2e stub to derive its address from the production constant (P2).** Recommended: **yes**, in this slice. *Cost:* small. *Gain:* the stub can no longer agree with a typo in the app (the A1 bug class).

### Item 6 — checking

**B1. A grouped Check sends one batch request.** Recommended: **yes**, for the members that are ready. A lone section, the offline queue, a section whose photo is still uploading, and the DoL (always its own group) keep the single request. *Cost:* a second request shape for one function to maintain (mitigated: both shapes share one grade-and-record step). *Gain:* N function calls per press become 1. The access check and the document read happen once, not N times.

**B2. One section's failure doesn't fail the others: the batch returns a result for each section.** Recommended: **yes**. Each section stays its own database step (P2A), which is what happens today. The group's "Checked 1 of 2 — one part didn't send" with Retry keeps working unchanged, and Retry re-sends only the sections that didn't land. Only a malformed request as a whole (a broken app) fails everything. The alternative (all or nothing) needs a new database function, a migration and its proof script, and would let one locked section block its whole group. *Cost:* none beyond B1.

**B3. No database change: the server calls today's `record_check` once per section, in document order.** Recommended: **yes**. The attempt number stays **worked out by the database for each section**, never sent by the student. Each section keeps its own idempotency key, so a batch retried after a lost reply **replays** the sections that already landed (same attempt number) and records only the missing ones. *Cost:* the sections are recorded one after another (an estimated 5–15 ms each, inside the region). *Gain:* no migration, no new types, and `record_check` is already proved by verify-0070 and later scripts.

**B4. Limits: the rate ceiling stays at 60 checks per student per minute, counted per section; a batch holds 2–20 sections; the request size limit rises to 1 MB for a batch only.** Recommended: **yes**. A 4-section batch counts as 4 checks, as today (if anything, slightly stricter). If a press crosses the ceiling, that one section gets "Too many checks — slow down" and the rest land. A group bigger than 20 is sent as several batches. Each section in a batch keeps today's limits (500 items, 256 KB). Every other request keeps its 256 KB limit. *Cost:* a client splitting rule, and one integration row that proves the ceiling fires inside a batch **at the real 60** (P3), not at a test-lowered number.

**B5. A new app falls back to today's single checks if the server doesn't understand a batch.** Recommended: **yes**. *Cost:* a small fallback path in the student app (guarded by a test so it doesn't rot). *Gain:* a deploy-order mistake can't break checking, and rolling the server back needs no app revert.

**B6. What triggers the fallback: a 400 or 413 refusal that does NOT say it came from the batch handler.** Recommended: **yes**. The new server marks every whole-batch refusal (`mode: 'batch'`). An old server can't, because it doesn't know batches. The fallback is decided per press, never remembered, and re-uses the same idempotency keys, so nothing is double-recorded. *Cost:* none beyond B5. *Gain:* a genuine refusal (an out-of-date tab, a bad key) is never mistaken for an old server, and a stuck fallback can't silently bring back N requests and spoil the measurement.

**B7. Don't bump the check wire version (`CHECK_WIRE_VERSION` stays 4).** Recommended: **yes**. A bump would make every open tab's next single check fail with "refresh to continue". The batch is a new request shape added beside the old one, so single checks are identical before and after. *Cost:* none.

### Both

**S1. Ship as two separate slices, item 5 first.** Recommended: **yes**. Each slice gets its own commits, deploy, hash proof, live measurement and Fable review. Item 5 can't touch a recorded check, so it goes first. Item 6 starts after item 5 is live and measured. *Cost:* two deploy sessions for the author instead of one.

---

## Review record

**Fable review, 2026-12-07 (design only).** It found 1 P0, 5 P1, 5 P2 and 4 P3 issues, and all are folded in above. P0: a batch would have sent a section whose photo was still uploading (now the members are sorted first). P1: the fallback had no exact trigger (B6); a whole-batch 400 broke per-section key recovery (bad entries now fail alone); the 256 KB cap is checked before the mode is known (B4); a DoL can never be in a batch (removed); `have` in the address costs a preflight on quick reopens (O2). P2: which device copy is `have`; O3's false "unpublished" gain; O5's repo roster and log retention; `currentVersionId` kept per result; one store update per batch. P3: line numbers, dots in `serve_rev`, stricter rate ceiling, plain-word definitions and split decisions. It confirmed: replay runs before the lock and the ceiling in `record_check`; the DoL device-copy gap is real; the offline-boot and republish paths survive a one-step load; the queue fires singly; locked freeze-at-press is unaffected.

---

## As built — slice 1 (item 5, opening), 2026-12-07

**Built as ruled (O1–O6), with one deliberate deviation.**

- **Server** (`get-activity-handler.ts`): the `open=1` mode is a branch before the content pipeline, and the pipeline itself is shared. It serves `row.version_id`, which is always the current version, never one the client names. The `unchanged` branch runs after the access check (`get_published_activity`), so a student who can't read the activity gets 404, never "unchanged". Every `open` reply is `no-store`. `open=1` with a `version_id` is a 400. RESOLVE and CONTENT are unchanged.
- **Client** (`readClient.ts` `load`): one `open` request naming the copy from `openableCachedDocument` (`store/documentCache.ts`: newest by save time, has a `serve_rev`, no DoL). An "unchanged" reply about a copy it didn't name is never shown; it asks again for the document. A failing device-copy lookup costs only the reuse. `reusableCachedDocument` was retired (its only caller moved).
- **Deviation from O5:** the old two-step client code was **kept, as a fallback**, not deleted. A server older than `open` answers `open=1` as a RESOLVE (no `kind`), and `load` then finishes the old way, stale-version retry included. So an SPA pushed before the function deploy still opens activities. It goes with the server's old modes. **O5's removal roster therefore also lists:** `twoStep`, `resolvedFrom` and `ResolvedVersion`'s use in `readClient.ts`; the two "older server" describe blocks in `readClient.test.ts`; the stub's resolve and content branches in `e2e/helpers/studentSession.ts`; and the scripts that call the old modes (`scripts/verify-content-path.js`, `verify-check-e2e.js`, `verify-answer-key-strip.mjs`), which must move to `open` first.
- **O4 is enforced by the client only.** The `unchanged` branch doesn't read the document, so it can't see a DoL; the handler header says so.
- **E2E (P2, O6):** `GET_ACTIVITY_ROUTE` in `studentSession.ts` is derived from `GET_ACTIVITY_FUNCTION`. Every spec that stubs get-activity now uses it (failure-matrix, dead-ends, content-surface, a11y student-surfaces), so `page.unroute` matches `page.route`. The stub serves the real server's `open` rule and counts `activityReads`.

**Guards, each mutation-tested (red when the rule broke, green restored):**

| rule | test | mutation |
|---|---|---|
| unchanged needs the current rev too | handler "another version, another rev, or half-named" | server ignores `have_rev` |
| open serves the CURRENT version | same row (`version.id`, `readCache` id) | serve the named `have_version` |
| every open reply is no-store | handler "no device copy" | drop `openMode` from Cache-Control |
| the client never trusts an "unchanged" it didn't ask about | readClient "unchanged about a copy we did not name" | drop the version check |
| a DoL copy is never named | documentCache "never names a copy with a DoL section" | drop the DoL skip |
| the newest saved copy is named | documentCache "most recently SAVED" | drop the sort (**vacuous on its first draft**: the newest was also first in storage order; the fixture was fixed and re-mutated) |
| one request per open; a DoL reopen downloads | `student/reopen.e2e.ts` | (see the run record) |

Plus: the `open` document is byte-identical to CONTENT's apart from `kind` (handler test), and `upgrade_failed`, `dol_state_failed` and seeded `no-store` are kept on `open` (handler and dol tests).

**Fable review of the code (2026-12-07):** no P0/P1. Applied: the current-version binding (the mutation above), the missing error rows, docs in the same commit, the `have` try/catch, client-only O4 noted in the handler, stale comments, the remaining retyped route literals, and tighter assertions (`have_rev` equals `SERVE_REV`; a rev-mismatch "unchanged"; a newer DoL copy skipped for an older plain one).

**Owed to go live (author), in this order (OV-7):**

1. `pnpm deploy:get-activity`.
2. Prove the flag: `list_edge_functions` shows `get-activity` with `verify_jwt: false`, as before.
3. Prove the code: hash the deployed `_shared/viewer-server.bundle.js` against the repo's (from a temp folder holding only `config.toml`), and grep for the marker `kind: "unchanged"`.
4. Push.
5. Measure before and after from Auckland: in DevTools, a first open of a fresh activity should go from 2 requests + 2 preflights to 1 + 1.

**Deploy record (2026-12-07):** the author ran `pnpm deploy:get-activity`.
- **Flag:** `list_edge_functions` shows get-activity v70 with `verify_jwt: false`; the other three functions match `config.toml`.
- **Code:** the source was downloaded from a temp folder holding only `config.toml`. The deployed `_shared/viewer-server.bundle.js` is byte-identical to `870e6423`'s (sha256 `45c8d5004baee0e037e90253bdbed74c16892af3eae17e6838256b8ae198963d`), and `index.ts`, `deno.json` and `_shared/cors.ts` are identical too. The markers are present: `kind: "unchanged"`, `have_version`, `open=1 takes no version_id`, and page breaks' `pageBreak`.
- **check-activity (for page breaks `3c026404`, same push):** deployed by the author the same day. v76, `verify_jwt: true`; its grading bundle is byte-identical to the repo's (sha256 `65d428df4e99f1542efd996a3cc43dac35a0477b774f9e9ab0cfab85d34f30da`), and `index.ts` and `cors.ts` are identical.
- **Pushed 2026-12-07; CI green at `1fc46f04`.** Still owed: the before-and-after timing from Auckland.

---

## As built — slice 2 (item 6, checking), 2026-12-07

**Built as ruled (B1–B7), with the design-review fixes.**

- **Server** (`check-activity-handler.ts`): today's grade-and-record code was moved, unchanged, into `gradeAndRecord`. The single check and every batch entry call it; the only edits are `return fail(…)` and `return ok(…)` in place of building the HTTP response. `handleBatch` works in this order:
  1. It checks the envelope: wire version, ids, 2–20 entries, no repeated section or key. A refusal says `details.mode: 'batch'`.
  2. It checks each entry with the single validator; a bad entry, a refused key or a `form` fails alone.
  3. It runs the authorization chain ONCE, as the caller, then reads and upgrades the raw document ONCE.
  4. It grades and records each section in document order, through `gradeAndRecord`. A section that throws becomes that entry's `internal`, and the DoL section's id is refused alone.

  Bodies are read up to `MAX_BATCH_BODY_BYTES` (1 MB). Every other mode is held to 256 KB after parsing, and each entry to 256 KB. A body over 1 MB is refused before it is read, so that refusal is unmarked and the client sends singles, which is also right.
- **Client:** `httpCheckService.checkSections` returns per-entry results, with failures typed by `checkErrorFor`. A 400 or 413 without the marker is `unsupported`. An entry marked ok with no result is an error, and an unreadable 200 is `unknown`. The store splits a check into `fireSection`, `withCheckSuccess` and `withCheckFailure`; the single path is the same steps in the same order. `checkGroup` sorts the members (photo still uploading → `checkSection`, so it queues), with no await before every member has its status (OV#19). It batches the ready members in chunks of 20, and a chunk of one goes singly. Every result lands in ONE commit, and released feedback is re-read at most once. On `unsupported`, it sends the **press-time** requests singly with the same keys; that was a Fable finding, since the first draft re-snapshotted the answers.
- **E2E stub:** its batch branch grades with the same `gradeOne` as its single branch. Each entry is recorded in `checkRequests` as the single check it replaces (so the existing "exactly one attempt" rows keep their meaning), plus `batchRequests`. The `olderServer` option answers as a pre-batch server does.

**Guards, each mutation-tested (red when broken, green restored):**

| rule | test | mutation |
|---|---|---|
| one store update per batch | store "never a half-landed group" | commit per result |
| the fallback reuses the keys | store "OLDER server … SAME keys" | clear the in-flight keys first |
| the fallback sends the press-time answers | store "answers fired at PRESS" | fall back through `checkSection` |
| a photo member is never batched | store "photo … queued" | drop the photo partition |
| the fallback needs the missing marker | client "a refusal the batch handler MARKED" | ignore the marker |
| one failure doesn't fail the batch | handler "fails a section alone" | refuse the batch on a section failure |
| document order | handler "DOCUMENT order" | drop the sort |
| whole-batch refusals are marked | handler "envelope errors … SAY batch" | drop the marker |
| one request per group (e2e) | `student/batch-check.e2e.ts` row 1 | never batch |
| the older-server fallback (e2e) | `student/batch-check.e2e.ts` row 2 | never treat a refusal as an older server |

Plus: a batch result is byte-identical to the single check's reply (handler); a replay returns the original verdicts across two posts; the stale-version advisory rides each result; an unknown section and a throwing record fail alone; the size caps (a real two-answer pad: the first draft of that row passed for the wrong reason, `free_text_too_long`, Fable finding); the DoL section id refused without a `form` (dol.test).

**Integration lane (real local stack, production values), first green run since it hung on 2026-10-19: 15/15.** The new rows:
- a 3-section batch records three rows with per-section attempt numbers, and the same keys replay;
- a locked group pressed again is refused per section, while the original keys still replay;
- **LIVENESS (P3):** the 60-a-minute ceiling fires INSIDE a batch. The earlier sections land, the later ones get 429 in document order, and nothing is recorded for them.

These rows were not mutation-tested, because they run against the deployed-style local functions. Their non-vacuity is asserted in-row: some sections landed and some were refused.

**Fable review of the code (2026-12-07):** no P0/P1. Applied: the size row, the DoL section-id row, the missing handler rows, the two-post replay, the press-time fallback, the photo partition without an await, a shrunken chunk sent singly, malformed-entry and unreadable-200 handling, the unmarked 1 MB refusal noted and pinned, and the stale comments and docs. Noted, not changed: a rate-limited student still causes up to 20 gradings per request before `record_check` refuses (grading runs first, as on the single path). That is worth watching beside the live run-time measurement.

**Shell:** +875 B gz, 158.9 of 159.9 KiB (spend row recorded; about 1 KiB left under the ceiling).

**Owed to go live (author), in this order (OV-7):**
1. `pnpm deploy:check`.
2. Prove the flag: `verify_jwt: true`.
3. Prove the code: hash the grading bundle, and grep for the marker `dol_not_batchable`.
4. Push.
5. Measure from Auckland: a checkpoint of several sections should show one check-activity request in DevTools instead of one per section. Also time the function's run on the largest group in the stress fixture.

**Deploy record (2026-12-07):** the author ran `pnpm deploy:check`.
- **Flag:** check-activity v77, `verify_jwt: true`; the other three functions match `config.toml`.
- **Code:** downloaded from a temp folder holding only `config.toml`. The deployed `_shared/grading-server.bundle.js` is byte-identical to `6daec7c1`'s (sha256 `973dac8d0646cd718ac4b6875cc1c28cf420bd65973315da2554dc17303b4325`), and `index.ts` and `cors.ts` are identical. The markers are present: `dol_not_batchable`, the 1 MB read cap, and page breaks' `pageBreak`.
- **Live probe:** an empty batch sent with the public anon key answers `400 {code: 'bad_batch', mode: 'batch'}`. Only the new code says that, and nothing is written.
- **Ready to push.** After the push: one check-activity request per checkpoint in DevTools, and the function's run time on a large group.

---

## End-to-end proof — both slices, 2026-12-07

**The live app carries both clients.** The pushed bundle at `activity-platform.pages.dev` (`/assets/index-O61Hplyy.js`) contains `have_version`, `mode:"batch"` and `checkSections`, and both functions are hash-verified (above). No real student traffic had arrived since the push, so the behaviour was proven in a real browser on **`pnpm playtest`**: the same code, against the seeded local stack, with its real local get-activity and check-activity. gstack's headless browser played as a student ("Fay Student"), and these are its network log and database reads:

| step | requests to the functions | result |
|---|---|---|
| first open of an activity without a DoL | one `get-activity …&open=1` | the document, 10,978 B |
| reload (the device holds the copy) | one `get-activity …&open=1&have_version=…&have_rev=1.2.2.9-7ca49671` | **228 B, `unchanged`**; the device copy was shown |
| reload of an activity WITH a DoL | one `open=1`, with no `have_*` | the full document again, by design (O4) |
| "Check these 2 sections" | **one** `POST check-activity` | both sections `checked`; `section_checks` holds two rows, attempt 1 each |

**Two things the log shows that are not defects:**
- **The doubled first request.** On a direct load, each `get-activity` call sometimes appears twice. That is React's StrictMode, which `packages/app/src/main.tsx` turns on: in the DEVELOPMENT build it runs every effect twice on purpose. A production build runs it once.
- **The `meta=1` lookup on every direct load.** Each direct page load also asks for the anonymous title lookup (`meta=1`), even when signed in. That was true before this work, so it's not part of either slice. It's worth a look if opens are ever slimmed further.

**Still open:** a before-and-after timing from Auckland against live (DevTools on a real first open). The function logs will also show each slice's shape on the first real student use: `open=1` requests, and one check-activity POST per group.
