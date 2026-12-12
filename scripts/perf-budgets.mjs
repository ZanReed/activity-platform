// =============================================================================
// scripts/perf-budgets.mjs — every size budget in this repo, with its reasoning
// -----------------------------------------------------------------------------
// S8 ruling D5 (option C): ONE home for every size number, so a budget bump is
// a one-file diff whose comment explains itself in review. Before this, ceilings
// lived inline in three bundler scripts; they were migrated here WITH their full
// rationale, because a number separated from its story is a number the next
// session either fears or bumps casually. The bundler scripts still print their
// own failure messages — only the numbers and their reasoning moved.
//
// A `node --test` pin (scripts/tests/perf-budgets.test.mjs) asserts the three
// migrated ceilings still equal their pre-migration values. That test exists
// because CI's bundle-drift guards check bundle STALENESS, not ceiling VALUES:
// a typo during this migration would silently loosen a deploy guard, and
// nothing else in the system would notice (S8 ruling D8).
//
// ZERO DEPENDENCIES, deliberately. Root scripts cannot import from packages/*
// under pnpm's strict node_modules (learned the hard way: a root script that
// imported @supabase/supabase-js died on ERR_MODULE_NOT_FOUND at first run).
// This file is plain ESM data with no imports at all.
// =============================================================================

// -----------------------------------------------------------------------------
// PART 1 — Edge Function bundle ceilings (migrated from the bundler scripts)
// -----------------------------------------------------------------------------

/**
 * Published-page runtime, inlined into every published activity.
 *
 * (RUNTIME_SIZE_TARGET / RUNTIME_SIZE_CEILING stood here until S9 Drop 4 —
 * the published-page runtime's 40/60 KiB pair, self-declared to retire "at S9
 * when published pages die". They did. The invariant they encoded lives on in
 * the surviving budgets: heavy capability stays in lazy chunks, never in the
 * always-parsed path.)
 */

/**
 * Read-API (get-activity) server bundle — client-code leak guard.
 *
 * The read API imports the registry for its sanitize specs. When component
 * BINDINGS lived on those registry entries, this bundle silently absorbed the
 * entire component tree: 888 KiB → 2.8 MB once the exemplars were bound, then
 * 21 MB once the graph binding pulled in JSXGraph and MathLive. A read API that
 * renders nothing was about to ship with a graphing engine inside it.
 *
 * Components now bind in registry/bindings.ts, which only client code imports.
 * SIZE is the guard, deliberately: substring-matching for 'react' or 'mathlive'
 * false-positives on the comments this deliberately-unminified bundle keeps,
 * while every real leak is enormous — the two above were 3x and 23x the
 * ceiling. Raise this only alongside a deliberate, explained growth in what the
 * read path legitimately needs.
 */
// LOWERED 1500 -> 250 on 2026-12-07 (efficiency item 8, option A): the inline
// source map left the bundle (lib/server-bundle-output.mjs), so the code alone
// measures 221,309 B (216.1 KiB). 250 sits just past the ledger's ±15% band
// below (254,505 B = 248.5 KiB), so a step trips the ledger, which names the
// row to add, before this ceiling; any closer and the ledger's message could
// never fire. Still far below the 888 KiB → 2.8 MB → 21 MB leak this exists for.
export const VIEWER_SERVER_MAX_KIB = 250;

/**
 * Grading (check-activity) server bundle.
 *
 * This bundle legitimately carries the math engine, so it is BIGGER than the
 * read path's by design. The ceiling still matters for two reasons: cold start
 * is on the interactive path (a student is waiting on the Check button), and
 * the failure mode the read bundle already hit once — a client component tree
 * leaking in through a registry import and taking JSXGraph and MathLive with it
 * — applies here identically. That regression went 888 KiB → 2.8 MB → 21 MB
 * before anyone noticed, which is why size is the guard rather than
 * substring-matching: every real leak has been enormous, while substring checks
 * false-positive on the comments this deliberately-unminified bundle keeps.
 *
 * Raise this only alongside a deliberate, explained growth in what grading
 * needs. If it jumps by a multiple, something is importing a component.
 */
// LOWERED 4000 -> 810 on 2026-12-07 (efficiency item 8, option A): without the
// inline source map the code measures 717,210 B (700.4 KiB). 810 sits just
// past the ledger's ±15% band (824,791 B = 805.5 KiB), for the same reason as
// the viewer's. The 1 MB of MathLive that once slipped in through the graph-kit
// barrel would now be more than a doubling, not a step inside the headroom.
export const GRADING_SERVER_MAX_KIB = 810;

/**
 * THE SIZE-JUMP LEDGER for the two server bundles (docs/HISTORY.md "A DELTA guard for
 * the two Edge Function bundles (2026-08-23)", author ruling 2026-12-04).
 *
 * The two ceilings above are order-of-magnitude tripwires, and grading has
 * grown legitimately into the headroom that once caught 1 MB of MathLive
 * arriving through the graph-kit barrel (2535 + 1024 KiB now fits under
 * 4000). A leak is a STEP; a feature is incremental. So each bundle carries
 * its recorded size, and a bundle more than SERVER_BUNDLE_JUMP_PCT away from
 * it, EITHER way, is red (scripts/lib/server-bundle-ledger.mjs):
 *   - growth past the band is how a leak looks — check the imports first;
 *   - a shrink past the band must be banked, or the room it leaves is where
 *     the next leak hides (the shell meter's anti-fossil rule).
 * A deliberate jump adds a `spend` row { date, change, bytes } and moves
 * `baselineBytes` by the same amount, IN THE SAME COMMIT — the SHELL_SPEND
 * discipline; server-bundle-ledger.test.mjs asserts baseline = anchor + Σ
 * spend, so the ledger cannot be skipped. Drift inside the band needs no row:
 * the comparison is against the ledger, not the last commit, so small changes
 * still add up to a red that asks for one.
 *
 * Sizes are BYTES ON DISK of the committed file: CODE ONLY since 2026-12-07,
 * when the source map moved out of the bundle (lib/server-bundle-output.mjs;
 * until then the map was inline and 77–83% of these numbers). Fired by both bundle
 * scripts (so `pnpm bundle:*`, CI's two "bundle is up to date" steps and
 * `pnpm verify`'s drift gates) and by the script tests over the committed files.
 */
export const SERVER_BUNDLE_JUMP_PCT = 15;
export const SERVER_BUNDLE_LEDGER = {
    viewer: {
        file: 'supabase/functions/_shared/viewer-server.bundle.js',
        anchor: { date: '2026-12-04', bytes: 1312487, note: 'ledger opened (after the manually-graded key rewording)' },
        spend: [
            {
                date: '2026-12-07',
                change: 'Efficiency item 8, option A: the inline source map leaves the bundle (written to dist/server-maps/, never deployed). At HEAD the bundle measured 1,321,924 B and the code alone 221,309 B, so the map was 1,100,615 B (83%); the row also absorbs +9,437 B of in-band growth since the anchor (items 5 and 6, page breaks)',
                bytes: -1091178,
            },
        ],
        baselineBytes: 221309,
    },
    grading: {
        file: 'supabase/functions/_shared/grading-server.bundle.js',
        anchor: { date: '2026-12-04', bytes: 3496535, note: 'ledger opened (after the manually-graded key rewording)' },
        spend: [
            {
                date: '2026-12-07',
                change: 'Efficiency item 8, option A: the inline source map leaves the bundle (written to dist/server-maps/, never deployed). At HEAD the bundle measured 3,528,805 B and the code alone 717,210 B, so the map was 2,811,595 B (80%); the row also absorbs +32,270 B of in-band growth since the anchor (items 5 and 6, page breaks)',
                bytes: -2779325,
            },
        ],
        baselineBytes: 717210,
    },
};

// -----------------------------------------------------------------------------
// PART 2 — Built SPA budgets (new in S8)
// -----------------------------------------------------------------------------
// All values below were CALIBRATED against the first build after the S8 route
// split (2026-08-05), not guessed. Method: `pnpm --filter @activity/app build`,
// then read dist/.vite/manifest.json for the entry and gzip each artifact.
//
// Headroom policy: caps sit ~10% above the measured value. Tight enough that
// the regressions these exist to catch (an eagerly-imported graph kit, a
// widened precache glob, the editor rejoining the shell) fail immediately;
// loose enough that one legitimately-added eager block does not turn CI red on
// an unrelated PR. Re-measure and re-set when a deliberate change moves them —
// do not nudge a cap to make a red build green without saying why in the diff.

/** Where the built SPA lands, relative to the repo root. */
export const APP_DIST_DIR = 'packages/app/dist';

/**
 * The student shell — the entry chunk and its static-import closure, gzipped
 * file by file (review E1, 2026-11-29: under Vite 6 the closure is the entry
 * alone; Vite 8 splits shared code out of it into modulepreloaded chunks).
 *
 * S8 ruling D4 makes the entry chunk exactly what a student downloads before
 * first paint: StudentViewer and Home are statically imported in App.tsx while
 * every teacher and dev route is lazy. So this number IS the student's
 * first-fetch cost on school Wi-Fi, not a proxy for it.
 *
 * CALIBRATION HONESTY (S8, outside-voice finding 7): ruling P1A sketched
 * "~≤150 KiB gz". The measured post-split reality is 168.1 KiB gz, and the
 * gap is not slack — it is react-dom + react-router + supabase-js + the
 * viewer's eager block tier + the two eager routes, which is what a live-API
 * student viewer costs. The cap below is therefore a REGRESSION PIN at the
 * real number, not a claim that the 150 target was met. Getting to 150 would
 * take deliberate work (a lighter auth client is the obvious lever) and is
 * recorded in TODOS.md rather than pretended away here.
 *
 * Measured 2026-08-05: 168.1 KiB gz (cap was 185).
 *
 * TIGHTENED 2026-08-18 — shell-slimming slice 1, ruling R6 (anti-fossil).
 * The lever the paragraph above predicted got pulled: supabase-js's realtime
 * and storage sub-clients are aliased to inert stubs (docs/design/
 * shell-slim-supabase.md), which took the shell from 177.6 to 156.4 KiB gz —
 * 21.2 KiB of code no student session ever executed. Leaving the cap at 185
 * over a 156 shell would have been 18% slack: a budget that has quietly
 * stopped protecting anything, which is precisely the fossil this file's own
 * "a budget that can only ever loosen is a fossil" line warns about. New cap
 * is the same ~10% headroom policy applied to the new measurement:
 * 156.4 × 1.1 ≈ 172.
 *
 * Measured 2026-08-22: 158.5 KiB gz.
 *
 * TIGHTENED AGAIN 2026-08-23 — shell-slimming rung 1 (the zod audit), ruling R6
 * once more. ⚠ **P1A's ~150 KiB target is MET**, so the paragraph above — "not a
 * claim that the 150 target was met", "getting to 150 would take deliberate
 * work" — is now history rather than status. It is left standing because it
 * records what was true when the pin was set, and because the lever it named
 * (a lighter auth client) is still the NEXT one, not this one.
 *
 * What moved: `tableBlankIds` left blocks/table.ts, and @activity/schema
 * declared `sideEffects: false`. Together — and ONLY together, each was
 * measured a no-op alone — zod left the entry chunk entirely:
 * **160.5 → 143.2 KiB gz, −17.3.** zod was never validation cost on the student
 * path (nothing there parses; readClient and documentCache both cast); it was
 * pure import cost. Design + measurements: docs/design/shell-slim-zod.md.
 *
 * New cap = the same ~10% policy on the new measurement: 143.2 × 1.1 ≈ 158.
 *
 * ⚠ AND THAT NUMBER IS A TRAP FOR A SKIMMER, so read it twice: 158 is almost
 * exactly the PRE-slice measurement recorded two lines up (158.5 on 08-22). The
 * cap did move — 172 → 158 — and it moved because the SHELL shrank to 143.2.
 * A cap that equals a former measurement is a coincidence of arithmetic here,
 * not a leftover.
 *
 * RUNG 2, 2026-10-04 — auth-js's never-executed modules (WebAuthn, web3, the
 * admin API) replaced by stubs: 156.48 → 151.82 KiB gz. The geometry slice had
 * spent the headroom above (143.2 → 156.4, figures and the glossary being
 * eager by ruling). ⚠ THE CAP DID NOT MOVE, and that is deliberate rather than
 * forgotten: the ~10% policy on 151.82 gives ≈ 167, which is ABOVE 158, and a
 * cap is never raised to follow a policy. 158 over 151.82 is 4% headroom (measured as built: 151.82) —
 * tighter than the policy, so not a fossil (R6). The working stop line for
 * eager additions stays 156.5 (Y7 ER-9; TODOS → "The student shell's size
 * ladder").
 *
 * RUNG 3, 2026-10-18 — the shell had drifted to 157.9 with no flag, and the
 * viewer render fix (audit #5) needed ~0.3 more. react-router's production
 * build for `vite build` (−0.5) and the signed-out landing + pending
 * onboarding made lazy from Home (−1.1): 157.9 → 156.3 KiB gz. Cap unchanged
 * (158); stop line unchanged (156.5).
 *
 * ⚖ THE STOP LINE IS RETIRED — author ruling 2026-10-18. The reopen reuse
 * (audit #9) took the shell to 156.6, 0.1 over 156.5, with no cheap rung left
 * (TODOS → the size ladder: what remains is React, auth-js's one client
 * class and the router). The author accepted it and moved the working limit
 * TO THE CAP: eager additions are now judged against 158 itself. That means
 * there is no early-warning margin any more — the next addition that crosses
 * 158 fails this budget outright, and the answer then is a rung (or a
 * deliberate cap ruling), never a quiet raise.
 *
 * ⚖ CAP RULING 158 → 158.5 — author, 2026-10-30. D65 slice 2 (targeted
 * practice between DoL tries) measured 158.063: the viewer's offer + DoL
 * state ~0.14 and the lazy /a/:id/practice/:versionId route ~0.12 (its lazy
 * declaration, the Route, and the chunk's preload list). A per-module byte
 * attribution of the entry found no cheap rung — what remains is first-paint
 * code (StudentViewer, ViewerContainer, registry, Home, JoinClass) plus the
 * libraries rung 3 already named. The rule is unchanged: the next addition
 * that crosses 158.5 gets a rung or another explicit ruling.
 *
 * ⚖ CAP RULING 158.5 → 158.6 — author, 2026-11-04. Period assembly's student
 * list (PA-5, PA-7) measured 158.533, 34 bytes over: the viewer's "← Today"
 * link is ~19 of them, and without it the build was still over at 158.514. No
 * rung found at this size; a rebuild's gzip noise is about the same. The rule
 * is unchanged: the next addition that crosses 158.6 gets a rung or a ruling.
 *
 * ⚖ CAP RULING 158.6 → 158.7 — author, 2026-11-12. The released-feedback fix
 * (a re-checked written answer no longer wears "Reviewed by your teacher"; the
 * store re-reads feedback after such a check) measured 158.621 under CI's
 * build env, 22 bytes over; main sat at 158.598, 2 bytes under, so any eager
 * change would have crossed. No rung searched at this size. Measure with CI's
 * env (`pnpm verify`): a build from .env.local reads ~47 bytes heavier. The
 * rule is unchanged: the next addition that crosses 158.7 gets a rung or a
 * ruling.
 *
 * ⚖ A FIXED CEILING — author ruling 2026-11-13 (docs/design/shell-size-review.md
 * D2, policy P-1). The +0.1 rulings above are OVER. Tier A of the review
 * (a11y prose out of the registry, functions-js stubbed, sideEffects on viewer
 * and graph-kit, no modulepreload polyfill) took the shell 162,470 → 159,049
 * bytes gz (158.66 → 155.32 KiB), and the cap stayed at 158.7: the ~3.3 KiB
 * between them is the ALLOWANCE that SHELL_SPEND below draws down. This number
 * no longer moves by ruling. Changing it takes a design pass that names what
 * the bytes buy and which reserve rung would undo it; a slice that would cross
 * it brings a rung from the reserve in the same slice (P-3; the reserve, ranked,
 * is §2 of the review: R6 figure engine, R5 Home + JoinClass, R7 rare blocks).
 * perf-budgets.test.mjs pins the value.
 *
 * ⚖ CEILING RULING 158.7 → 159.6 — author, 2026-11-28. The maths retry under
 * a new URL (viewer/src/lazy/retryableChunk.ts, its schedule in
 * inline/math.ts, the stale-chunk recovery's claim check) measured +855 B gz
 * under CI's env, with 182 B left under 158.7. WHAT THE BYTES BUY: one dropped
 * request on school Wi-Fi no longer leaves every equation as raw LaTeX until a
 * reload (Chromium and WebKit refuse to fetch a failed URL again), and no
 * longer reloads an untouched page. They must be eager: the retry runs exactly
 * when a lazy fetch has just failed. Offered a reserve rung (R6/R7) instead,
 * the author chose to raise the ceiling. The next addition that crosses 159.6
 * gets a rung or a ruling.
 *
 * ⚖ CEILING RULING 159.6 → 159.9 — author, 2026-11-29. Review B2's security
 * update react-router 7.15.0 → 7.18.2 (the smallest release that clears its
 * six advisories) measured +459 B gz under CI's env against the recorded
 * baseline: about +294 B is react-router itself (a 7.15.0 rebuild of the same
 * tree measured +165 B), the rest is in-band drift already on main (+141 B
 * there). It landed at 163,641 B, 211 B over 159.6. WHAT THE BYTES BUY: the
 * patched router (only the open-redirect fix, GHSA-wrjc, applies to this
 * declarative-mode SPA; the other five are Framework/RSC/SSR-only). Offered
 * holding at 7.15.0 with the advisories recorded as known, or offsetting
 * savings, the author chose to raise the ceiling. 7.18.7 would cost +811 B;
 * later react-router patches are E1's, with this cap in mind. Headroom left:
 * 96 B, under the 256 B spend band, so the next in-band drift can cross the
 * ceiling before the meter asks for a row. (The 24 B between the 7.15.0
 * rebuild's +165 B and main's +141 B is chunk-name churn from the other
 * dependency updates; not separately measured.) The next addition that
 * crosses 159.9 gets a rung or a ruling.
 */
// RAISED 159.9 -> 160.4 on 2026-12-08 (author: "allow for any overhead
// increase"), at 164,158 B measured: the Fable print stress fixes F2–F10 and
// the fixes from their review — graph-kit's label fitting (chart, number
// line, graph axes) and the table's measured shrink-to-fit, all in the
// shell's static closure. 160.4 -> 160.9 the same day (same ruling) at
// 164,732 B, for Fable print batches 1–2 (F11–F22); 160.9 -> 161.0 the same
// day (same ruling) at ~164,804 B for the three rulings (F12b histogram scale,
// F13 label width), inside the ledger's ±256 B band; the author kept it
// when asked ("Keep both raises", 2026-12-08). 161.0 -> 161.2 the same day
// (the standing overhead ruling) at 164,990 B for the fifth run's R5-1/R5-2;
// 161.2 -> 161.4 on 2026-12-09 (same ruling) at 165,245 B for the sixth run.
// 161.4 -> 161.5 on 2026-12-09 (the standing overhead ruling, confirmed by the
// author for this change: "Raise both") at ~165,347 B: E-3's closed-class join
// message (0116) — one copy string and a classifier branch in lib/authMessages.ts
// plus its wire string in authContract.json, both in the shell; +102 B,
// inside the ±256 B spend band. Offered instead: the generic join error.
// 161.5 -> 161.6 on 2026-12-09 (author: "Raise both") at ~165,378 B: UT-10's
// teacher tracker page (0118) is lazy-loaded from UnitTracker.tsx and imports
// its wording view, so the student tracker chunk is both lazy and statically
// imported and Rollup reaches its exports through a namespace: `.then(n=>n.a)`
// on the entry's two tracker imports, +26 B raw / +19 B gz. The shell sat 5 B
// under 161.5 before it; every decoupling tried cost the shell more (a lazy
// route of its own +80 B; split shared chunks). Inside the ±256 B spend band.
// 161.6 -> 161.7 on 2026-12-10 (author: "Yes, raise it") at 165,482 B: the
// walkthrough's "Your answers here are checked further down" line under a
// section with no Check of its own, +87 B gz in ViewerContainer (the shell);
// main measured 165,395 B, 4 B short of fitting. A smaller helper saved 1 B.
// 161.7 -> 162.1 on 2026-12-11 (author's standing yes to small size raises,
// 2026-12-11) at 165,988 B: Microsoft sign-in (docs/design/microsoft-sign-in.md)
// — signIn(provider), signInAgain, the remembered provider and SignInButtons on
// the landing page and the viewer gate, both in the shell; +506 B gz.
// 162.1 -> 162.2 on 2026-12-12 (the same standing yes) for the /account route
// entry in App.tsx (Sign-in methods, D3-A): +19 B gz over a shell that had 2 B
// left. Inside the spend band, so no SHELL_SPEND row.
// 162.2 -> 162.4 on 2026-12-13 (the same standing yes) at 166,277 B: the two
// lesson-list routes in App.tsx (/classes/:classId/lessons and /lessons/:classId,
// 0128), about +190 B gz. Both pages are lazy; only their entries are here.
// 162.4 -> 162.5 on 2026-12-13 (the same standing yes) at 166,299 B: no new
// shell code. 162.4 left 20 B, and renaming lazy chunks (their hashes are in
// the entry) moves the total by about 25 B, so an edit to any lazy page could
// fail it. Inside the spend band, so no SHELL_SPEND row.
export const SHELL_JS_GZ_KIB = 162.5;

/**
 * THE SPEND METER (review D3, policy P-2): the shell's EXACT gz bytes under
 * CI's build env, and the ledger that explains every byte since the anchor.
 *
 * check-perf-budget.mjs fails when the measured shell is more than
 * SHELL_SPEND_BAND_BYTES ABOVE the baseline ("record the spend") or more than
 * that BELOW it ("record the saving"; R6's anti-fossil rule, enforced). The fix
 * either way is one commit that adds a SHELL_SPEND row and moves
 * SHELL_JS_BASELINE_BYTES by the same amount. perf-budgets.test.mjs asserts
 * baseline = anchor + Σ spend, so the ledger cannot be skipped.
 *
 * Builds are deterministic per commit, so the band only has to absorb
 * legitimate tiny edits (a renamed variable, a reworded aria-label), not runner
 * noise. Measure under CI's env: `pnpm verify` builds with it. A build from
 * .env.local inlines a different Supabase URL and key, so the meter reports
 * itself n/a there rather than lying.
 *
 * A spend row is { date, change, bytes }: `bytes` is the signed delta in gz
 * bytes, `change` says what bought it (name the slice or design pass).
 */
export const SHELL_JS_ANCHOR = {
    date: '2026-11-13',
    bytes: 159049,
    note: 'shell-size review tier A (R1–R4) landed; ceiling fixed at 158.7',
};
export const SHELL_SPEND = [
    {
        date: '2026-11-13',
        change: 'R5: Home + JoinClass lazy, preloaded by URL from index.html and awaited before first render (reserve rung D7, pulled early by the author)',
        bytes: -4601,
    },
    {
        date: '2026-11-13',
        change: 'UI review G-1: the viewer\'s idle warning becomes a lazy fixed bar naming what sign-out clears (the loader + its plain offline fallback stay in the shell; the bar, its count and the sign-out confirm are lazy)',
        bytes: 255,
    },
    {
        date: '2026-11-13',
        change: 'UI review C-2/C-3 (+ ~130 B of group-A/B drift inside the band since): the viewer\'s failure card gets a way back, Sign in again and a folded Details; a checked group says how it went (right / marked, written apart); the catch-all route entry (the not-found page itself is lazy)',
        bytes: 487,
    },
    {
        date: '2026-11-13',
        change: 'UI review group C, Fable review fixes: the check tally counts questions left blank ("· 2 left blank"); a pinned banner sits under the measured top bar (ResizeObserver) instead of over it; join\'s Sign in again opens the account picker',
        bytes: 301,
    },
    {
        date: '2026-11-13',
        change: 'UI review D-1…D-3 + review fix: blanks turn off autocorrect/spellcheck; the lock/DoL confirm moves focus to Cancel, Escape cancels, focus returns; the DoL status line carries the tally (pills are no longer live regions — that part shrank)',
        bytes: 287,
    },
    {
        date: '2026-11-14',
        change: 'Form grading (D60) steps 2–3 (+ in-band drift): a math gap shows the feedback its check returns (the FG-5 "equal, but not in the form" line), in the display-maths block, which the shell carries',
        bytes: 270,
    },
    {
        date: '2026-11-15',
        change: 'In-band drift from the 2026-11-15 shortlist batches 1–4 (253 B: chiefly batch 1\'s lock confirm counting blank answers, which lives in the viewer the shell carries, plus hash-name churn), crossed by batch 5 (6 B: the Bank and empty-library changes are lazy route code)',
        bytes: 259,
    },
    {
        date: '2026-11-15',
        change: 'Student shortlist batch 7: the viewer top bar\'s "N of M answered" + Next (with the shared answered helper), A− / A+ text size, reopening where the student left off, Enter moving between blanks, the tray closing on freeze, and math-gap anchors',
        bytes: 1630,
    },
    {
        date: '2026-11-16',
        change: 'S9 "Ask my teacher" (0090): the viewer\'s groupAside footer slot, StudentViewer\'s one help-state read with a single retry, and the lazy loader for the button (the button, its ask/withdraw calls and the teacher side are all lazy); plus ~220 B of in-band drift from S6–S8 (alignment, highlight, links)',
        bytes: 661,
    },
    {
        date: '2026-11-18',
        change: 'Media submissions slice 2 (photo_response): the photo seam set by StudentViewer, the lazy binding, the wire-v4 `photos` map through the store (setPhotos, fire-time pick, blockIndex) and the registry/answer-key/DoL entries; the capture, re-encode and upload code and the block\'s CSS are all in the lazy chunk',
        bytes: 276,
    },
    {
        date: '2026-11-18',
        change: 'Media submissions slice 2b (offline photos): the store\'s waiting-photo model (swapPhoto, the check that queues while a photo is local, keyed fingerprints), the queue\'s store subscription and its dropped-rerun fix, the container\'s pending line and missing-photo confirm, the photo-refused copy, the buffer\'s waiting-photo scan, and sign-out\'s photo-store wipe and warning; the IndexedDB store and the uploader are in the lazy photo chunk (checked: none of their code is in the entry)',
        bytes: 863,
    },
    {
        date: '2026-11-18',
        change: 'Media submissions slice 2c (phone QR handoff): the lazy /h route (its import, its preload entry, the Route element) and the PHOTO_HANDOFF_PATH constant in the shell seam; the QR panel, its encoder (uqr) and the phone page are all lazy chunks (checked: the encoder is only in PhotoHandoffPanel-*.js)',
        bytes: 259,
    },
    {
        date: '2026-11-20',
        change: 'Stress-test student fixes: maths in worked/faded example titles (MathText + splitMathText, and mathPreload seeing titles), a build data plot shows its "Data: …" line, a show-only graph is named by its alt, seed list values print as authored (seedText) and seeded mean/min/max evaluate (argument-list binding, shared with the grader)',
        bytes: 508,
    },
    {
        date: '2026-11-26',
        change: 'Code-review defect fixes: a failed maths load is tried again (whenMathReady and its three callers), the section-frozen context that locks graphs in a locked section, the block index naming a gradable block the wire cannot carry, and the answered count reading the grader-bonded graph rule; the graph, number-line and data-plot blocks and the kit are lazy chunks. Measured against the recorded baseline, so it includes any in-band drift since 2026-11-20',
        bytes: 333,
    },
    {
        date: '2026-11-26',
        change: 'Review defect A2, second pass: the seam\'s whole-work restore for the graph and number line (toGraphRestore, toNumberLineRestore) and its echo flag, useFollowStored (a mounted widget remounts when the store changes under it) and the inline maths gaps\' use of it; the graph, number-line, data-plot and math blocks themselves are lazy chunks',
        bytes: 637,
    },
    {
        date: '2026-11-26',
        change: 'Review A2 follow-up (bounded curves, systems): the seam routes a served system to the kit\'s system boards, narrows their per-part work and restores it, plus the narration of a system\'s lines; the boards themselves are in the lazy kit chunk',
        bytes: 288,
    },
    {
        date: '2026-11-26',
        change: 'Review C5: the route-level error boundary (AppErrorBoundary) around every route — a render throw shows a Refresh button instead of a blank page and takes focus; it must be eager, since a lazy net cannot catch the chunk that failed to load',
        bytes: 311,
    },
    {
        date: '2026-11-26',
        change: 'Review D1 (graph-kit subpaths): each kit seam and the preload import its own widget instead of the barrel, so the preload tracks kit types per document and Vite\'s preload map names each widget\'s chunks. +148 B measured against main with the two seam files swapped back; the other 106 B is in-band drift already on main (measured 162179 there)',
        bytes: 254,
    },
    {
        date: '2026-11-28',
        change: 'Maths retry under a new URL (review A7 follow-up): the lazy-chunk retry helper (a new-URL retry read from the importer\'s own source, a fresh <link> for a failed stylesheet, the claim, one bounded schedule), the maths load on it, the stale-chunk recovery deciding a task later and leaving a claimed failure alone, and the kit loaders wrapped (22 B of the total), measured against the recorded baseline. Ceiling raised 158.7 → 159.6 by author ruling the same day',
        bytes: 855,
    },
    {
        date: '2026-11-29',
        change: 'Review B2 security update: react-router 7.15.0 → 7.18.2 (about +294 B; a 7.15.0 rebuild of the same tree measured +165 B), measured against the recorded baseline, so it includes the +141 B of in-band drift already on main. Ceiling raised 159.6 → 159.9 by author ruling the same day',
        bytes: 459,
    },
    {
        date: '2026-11-29',
        change: 'Lazy-chunk retry follow-up (review A7): a shared-chunk widget (graph, number line) retried under a new URL through its export key (~+43 B), a failed kit preload claimed for the mount\'s retry (~+8 B), and every lazy block component on the maths retry schedule (~+18 B); the rest is in-band drift. Under the 159.9 ceiling with about 4 B left; no ruling needed',
        bytes: 92,
    },
    {
        date: '2026-11-29',
        change: 'Review E1 offset (author: "find offsetting savings first"): two modules the shell touched kept lazy-only code in the entry (top-level calls and module-level state are kept as possible side effects, so tree-shaking could not separate the halves). viewer blocks/kitSurfaces.ts split — the five retryable kit loaders and the calculator surface (what kitPreload and ToolCluster need) move to blocks/kitLoaders.ts; the graph/number-line/data-plot/maths-prompt surfaces and their restore code now ride the lazy kit chunks (~-1.5 KB). schema glossary.ts split — term resolution, search, suggestion and cross-links (the glossary dialog\'s and the importer\'s half) move to glossary-tools.ts, a lazy chunk fetched beside the dialog (~-1.25 KB). No journey moved. Measured with the eslint-10 dead-store fixes in the tree (their own effect is chunk-hash churn, +7 B)',
        bytes: -2697,
    },
    {
        date: '2026-12-07',
        change: 'Page breaks (TODOS "Page breaks and keep-together", option A): the section carries data-page-break (never on the first section), and printVars sets --print-columns only above one column, because a one-column multicol print root swallowed every page break. Measured against the recorded baseline, so it includes any in-band drift since 2026-11-29 (review C4 items 1 and 3, calculator T10). Under the 159.9 ceiling; no ruling needed',
        bytes: 271,
    },
    {
        date: '2026-12-07',
        change: 'One request to open (efficiency audit item 5, docs/design/one-request-open-and-check.md O1–O6): readClient.load sends one `open` request naming the device copy (openableCachedDocument: newest by save time, never a DoL copy, findDolSection now in the shell), distrusts an "unchanged" it did not ask about, and KEEPS the old resolve + content path as the fallback for a server older than `open` (removed with the old modes on the O5 trigger). Measured against the recorded baseline. Under the 159.9 ceiling; no ruling needed',
        bytes: 557,
    },
    {
        date: '2026-12-07',
        change: 'One request per check group (efficiency audit item 6, docs/design/one-request-open-and-check.md B1–B7): the store splits a check into fireSection / withCheckSuccess / withCheckFailure and checkGroup batches the ready members (photo members queued, chunks of 20, one store update, the press-time requests singly for an older server); httpCheckService.checkSections with the marker-gated fallback and per-entry error typing. Measured against the recorded baseline. Under the 159.9 ceiling (about 1 KiB left); no ruling needed',
        bytes: 875,
    },
    {
        date: '2026-12-08',
        change: 'Print stress test fixes of 2026-12-08 together (docs/walkthrough/print-stress-findings.md): measured +409 B over the 2026-12-07 baseline once the idle-time eager image hook (#1, print/idleEager.ts in Image / ChoiceFigure / glossary) landed; the earlier commits of the day each stayed inside the band. Not attributed module by module.',
        bytes: 409,
    },
    {
        date: '2026-12-08',
        change: 'Fable print stress fixes F2–F10 (docs/walkthrough/print-stress-findings.md): label fitting in graph-kit chart-svg / number-line-svg / graph-svg (F2–F4), Table.tsx measuring its unbroken width for the print shrink (F5), MathBlock keeping its static render for print (F7), shared useMathHtml (F1)',
        bytes: 723,
    },
    {
        date: '2026-12-08',
        change: 'Fable review of F2–F10: x end labels never overprint a neighbour, fineStep subdivides 1-2-5, chart/number-line margins from every tick, Table.tsx re-measures at the print media change and excludes state pills, MathBlock marks data-print-static',
        bytes: 287,
    },
    {
        date: '2026-12-08',
        change: 'Fable print batches 1–2: graph-kit figure label box (F11), chart title wrap / hyphen breaks / staggered labels / value-label thinning (F15), data-plot tick thinning (F12), faded-example step numbering (F21), the "Answer key" label (F22); the key-maths typesetting (F20) is its own lazy chunk',
        bytes: 574,
    },
    {
        date: '2026-12-08',
        change: 'Fifth print stress run R5-1/R5-2 (and the F12b/F13 rulings since the last row): tables decide their print shrink under print styles with a beforeprint fallback; ViewerContainer marks figure-only rows',
        bytes: 258,
    },
    {
        date: '2026-12-09',
        change: 'Sixth print stress run: a table that cannot fit prints at the 6pt floor (Table.tsx three-way decision); a heading lifted to travel with the figure row it introduces (ViewerContainer keepHeadingWithFigures)',
        bytes: 255,
    },
    {
        date: '2026-12-09',
        change: 'Catch-up row, measured 2026-12-10 under CI env: E-3 closed-class join message (0116, lib/authMessages.ts) and UT-10 tracker namespace imports (0118); both recorded in the SHELL_JS_GZ_KIB notes but never added here',
        bytes: 150,
    },
    {
        date: '2026-12-10',
        change: 'Walkthrough 2026-12-10 (ruled A): "Your answers here are checked further down" under a section with no Check of its own (ViewerContainer hasQuestions + the line)',
        bytes: 87,
    },
    {
        date: '2026-12-11',
        change: 'Microsoft sign-in (docs/design/microsoft-sign-in.md): lib/auth.ts signIn(provider) / signInAgain / the remembered provider, lib/authProviders.ts and SignInButtons on the landing page, the sign-in-failed card and the viewer gate. Ceiling raised 161.7 → 162.1 under the author\'s standing yes to small size raises',
        bytes: 506,
    },
    {
        date: '2026-12-13',
        change: 'Class lesson lists (docs/design/numeracy-lesson-list.md, 0128): two lazy route entries in App.tsx, about 190 B; the other 99 B is the spend already inside the band on 2026-12-12 (the /account route, NL-12). Ceiling raised 162.2 → 162.4 under the same standing yes',
        bytes: 289,
    },
];
export const SHELL_JS_BASELINE_BYTES = 166277;
export const SHELL_SPEND_BAND_BYTES = 256;

/**
 * The student shell's CSS, gzipped — a SEPARATE row on purpose.
 *
 * One combined JS+CSS cap lets CSS growth hide under JS headroom (and the
 * reverse), so a Tailwind regression could double the stylesheet while the
 * combined number still passed. Two rows, two answers.
 *
 * Measured 2026-08-05: 11.3 KiB gz (cap set at 14).
 *
 * RAISED 14 -> 15 on 2026-08-23, at 13.13 KiB measured (6.6% headroom, under
 * the ~10% policy). Set from measurement + policy — slice 1's rule in reverse,
 * which tightened the JS cap 185 -> 172 the day it shrank the shell. 16 was
 * refused: ruling R6 calls 18% slack a fossil.
 *
 * THE FULL REASONING IS IN docs/DECISIONS.md -> "The shell CSS cap", including
 * the two things a future reader will otherwise re-derive: that the stylesheet
 * has no slim left (measured — 743 rules, 12 repeated bodies, zero editor CSS
 * in the student entry), and that lazily loading @media print (~2.05 KiB gz,
 * 15% of this row) was REFUSED because Ctrl+P bypasses PrintButton's readiness
 * barrier by design. Not restated here: one home per fact.
 *
 * RAISED 15 -> 16.5 on 2026-10-14 (author ruling D1), at 15.02 KiB measured
 * (9.9% headroom, inside the ~10% policy). The student review's S4/S6/S7/S8
 * went over by 21 bytes after trimming to the minimum, and the progress work
 * (S2/S5) adds more student-surface CSS. Reasoning in DECISIONS.md, same entry.
 *
 * TIGHTEN THIS AGAIN the moment anything shrinks it, in the same commit, the
 * way slice 1 did.
 */
// RAISED 16.5 -> 16.75 on 2026-11-15 (author approved), at 16.58 KiB
// measured: the student top bar's A− / A+ and Next, the forced-colours rules
// for blank verdicts, Ctrl+P keeping the paper at its own size, and the new
// utility classes batches 5–7 added to the one Tailwind sheet.
// RAISED 16.75 -> 16.8 on 2026-11-20 (author approved), at 16.755 KiB
// measured (17,157 B; main sat at 17,152, exactly the old cap): the print rule
// that makes a one-column row a block, so a pushed chart no longer has the next
// section's heading and questions printed over it (stress test 2026-11-20).
// RAISED 16.8 -> 16.85 on 2026-12-07 (author approved, option A), at 17,214
// B measured with the rule's first form (17,212 B as committed; main sat at
// 17,203, exactly the old cap): +11 B for the print rule that starts a section
// the author marked on a new page (`[data-page-break] { break-before: page }`).
// RAISED 16.85 -> 16.9 on 2026-12-08 (under the author's overnight go-ahead
// for the print stress test fixes; flagged in STATE for review), at 17,263 B
// measured after trimming (+9 B over): graph_figure kept whole, the glossary
// picture cap, the numbered-block grid's minmax(0, 1fr). Paid for in part by
// removing a print copy of .viewer-image__img's all-media max-width, folding
// the bank label into the break-after list, and :where()-ing the check-group
// bracket instead of out-specifying it.
// TIGHTENED 16.9 -> 16.85 on 2026-12-08, the same day, at 17,243 B measured
// (11 B under): retiring the worksheet-wide print column count (stress test
// #17) took back 20 of the 51 B the overnight fixes added, enough to fit the
// old cap again. The raise above is undone.
// RAISED 16.85 -> 16.9 on 2026-12-08 (author approved), at 17,265 B measured
// (+11 B over): the print-stress residual fixes — a matching / correspondence
// prompt kept with its bank, and a body picture capped at 6in on paper
// (sharing the glossary picture's rule).
// RAISED 16.9 -> 17.0 on 2026-12-08 (author: "allow for any overhead
// increase"), at 17,358 B measured: Fable print stress fixes — tables shrink
// to their column (F5), long words wrap in choices (F6), the header label
// wraps (F9), picture choices drop to one column when narrow (F10). 17.0 ->
// 17.1 the same day (same ruling): print blanks never wider than their column,
// columns and ordering text wrap long words, figures capped at 6in (F14, F16,
// F17), faded-example asides unnumbered (F21). 17.1 -> 17.2 the same day
// (same ruling): the fifth run's fixes — a figure row kept whole (R5-2),
// picture choices two to a row with the letter above (R5-3). 17.2 -> 17.3 on
// 2026-12-09 (same ruling): the 6pt table floor and the heading-with-figures
// group from the sixth run.
export const SHELL_CSS_GZ_KIB = 17.3;

/**
 * Service-worker precache budgets (S8 ruling D10; TODO ruling D19).
 *
 * S6 ruling S6-11 restricted the precache to the navigation document and
 * nothing else: every asset filename is content-hashed and therefore immutable,
 * so CacheFirst at runtime gives the same offline result while downloading
 * exactly what the student actually opened. Nothing ENFORCED that ruling — one
 * careless `globPatterns` edit in vite.config.ts silently re-inflates every
 * student's first visit to multi-MB over school Wi-Fi, and nobody notices until
 * a classroom complains.
 *
 * Two rows because they catch different mistakes: the COUNT catches a widened
 * glob (today 1 entry; a recursive js glob would be ~200), and the BYTES catch
 * a few-entries-but-enormous precache (globbing just the entry chunk would be
 * one extra entry and ~600 KB).
 *
 * Bytes are summed from the dist files the manifest lists — never parsed out of
 * Workbox's own generated bookkeeping, which changes shape between versions.
 *
 * Measured 2026-08-05: 1 entry, 984 bytes.
 */
export const PRECACHE_MAX_ENTRIES = 3;
export const PRECACHE_MAX_BYTES = 100 * 1024;

/**
 * The heavy-chunk ledger — weight that must stay OUT of the student shell and
 * must not balloon where it lives.
 *
 * MATCHED BY CONTENT, NOT FILENAME (S8, outside-voice finding 4). Rollup names
 * chunks after facade modules, so a refactor can rename, merge, or split them;
 * a filename-prefix row would then either match nothing (loud, fine) or — much
 * worse — keep matching a chunk after the weight it was pinning moved somewhere
 * else, silently measuring the wrong thing. Each row instead identifies its
 * payload by a marker only that library's own code contains, and sums EVERY
 * chunk that matches. If ProseMirror weight shifts between two chunks, the sum
 * is unchanged and the row keeps its meaning.
 *
 * Markers are matched against source with asset-path string literals stripped
 * first (see stripAssetSpecifiers) — otherwise every chunk "contains mathlive"
 * because the module-preload map lists `assets/mathlive.min-<hash>.js`.
 *
 * Measured 2026-08-05 (summed gz): katex 75.2 · mathlive 264.0 ·
 * jsxgraph 239.1 · prosemirror 265.2 (two chunks).
 *
 * prosemirror RE-MEASURED 2026-08-21: 265.9 → 281.1 when the table block
 * adopted @tiptap/extension-table (+15.2 for the kit plus this slice's own
 * nodes). The cap did NOT move, and that was a ruling rather than an oversight:
 * docs/design/table-block.md's R6 gated adoption on this measurement and
 * pre-committed what to do with the answer — under ~10 KiB of remaining
 * headroom, either raise the cap deliberately or split tables into a
 * lazily-registered chunk.
 *
 * 10.9 KiB survives, so neither fired — but it is a HAIR over the line, and
 * this row has never run this close before. Two things follow. The @tiptap/*
 * family must be bumped together (CLAUDE.md), so the next family bump is the
 * one to measure BEFORE, not after. And the next editor feature that reaches
 * for a ProseMirror plugin should expect to spend the remaining margin, at
 * which point the lazy-chunk branch of R6 is the answer that was already
 * chosen — it does not need re-deciding, only doing.
 *
 * ⚠ RE-MEASURED 2026-11-12: 291.7 of 292 (0.3 KiB left). The tables GUI
 * amendment's toolbar crossed the cap (292.3) and was moved into its own lazy
 * chunk (TableToolbar.tsx) to come back under — the R6 branch, applied to the
 * new code only. Every editor/* module rides this row (the editor chunk
 * contains the `.ProseMirror` marker), so the NEXT editor feature will cross
 * it. That feature's design pass decides between lazy-loading its own UI the
 * same way and raising this cap with a written reason; it is not a surprise.
 *
 * ⚖ RETIRED AS THE EDITOR'S GROWTH GATE — shell-size review T6, ruled
 * 2026-11-13. The paragraph above is history. This row summed every chunk
 * holding the ProseMirror marker, the editor's own app code included, so
 * every editor feature crossed it. The editor is now gated by
 * TEACHER_JOURNEYS → `journey: editor` (what a teacher downloads to open it,
 * cap ~10% over measurement), and this row goes back to its first job:
 * proving the marker is LIVE, which the shell pin (`shell is free of
 * prosemirror`) and every journey's `forbid: ['prosemirror']` depend on.
 * Measured 2026-11-13 after T2/T3: 253.1 (it was 291.7). The cap is set LOOSE
 * on purpose (320, ~26% over) and is exempt from the ~10% anti-fossil rule,
 * because tightening it would recreate the gate T6 retired. It should fire only
 * on a vendor-sized jump (a second copy of ProseMirror, a Tiptap family bump
 * that doubles it). An editor feature that crosses it while `journey: editor`
 * passes raises this cap; it does not slim the feature.
 */
export const CHUNK_LEDGER = [
    {
        name: 'katex',
        // KaTeX's own error type and DOM builder — never a filename.
        marker: /KaTeX parse error|katexHtmlToDom/,
        maxGzKiB: 85,
        why: 'Math typesetting. Lazy per ruling D14; eager-loading it is the open S8/T7 question.',
    },
    {
        name: 'mathlive',
        marker: /MathfieldElement/,
        maxGzKiB: 290,
        why: 'The math INPUT field. Reaches published pages only inside the lazily-summoned graph kit (never the base runtime), and the grading server must never see it at all.',
        // ⚠ HEADROOM RULED, not overlooked (author, 2026-09-02): the wishlist
        // arc moved this row 231.4 → 282.1 gz (the transform_curve equation
        // field pulled a second MathLive entry path into the kit chunks) and
        // the 2026-09-02 drift audit flagged the ~3% headroom. The author's
        // call: HOLD the cap at 290 — the raise-vs-slim decision is made by
        // the first feature that would actually cross it, with this comment as
        // the tripwire's context. An audit re-reading ~97% here is reading a
        // recorded decision, not discovering a new risk.
    },
    {
        name: 'jsxgraph',
        marker: /JXG\.|JSXGraph/,
        maxGzKiB: 265,
        why: 'The graphing board. Lazy by ruling D16 (eager statics, lazy heavies) — a graph-bearing page pays for it, every other page does not.',
    },
    {
        name: 'prosemirror',
        marker: /ReplaceError|ProseMirror/,
        maxGzKiB: 320,
        why: 'The editor. A student must never download this; it is the single biggest reason the S8 route split exists. NOT the editor growth gate since T6 (journey: editor is); loose on purpose, see the note above.',
    },
    {
        name: 'zod',
        // The CLASS NAME, assigned as a STRING LITERAL (`this.name="ZodError"`),
        // so it survives minification — minifiers rewrite identifiers, never
        // string contents. NOT the package name: a bare /zod/i already matches a
        // chunk with no zod in it, because our own serialize.ts logs "failed Zod
        // validation" and that warning rides ImagePopoverHost. That is the
        // MARKERS-FROM-INTERNALS trap below, armed by our own prose.
        marker: /ZodError/,
        maxGzKiB: 18,
        // zod/mini ships no messages; packages/schema/src/zod.ts configures
        // English, and the package's `sideEffects` list must name that file or
        // the bundler drops the call (it did, in E1's first build: the ledger
        // read 13.2 KiB and every "Details" line would have said "Invalid
        // input"). This marker is in zod's English locale only.
        mustContain: { marker: /Invalid input: expected /, what: "zod's English messages" },
        // ⚠ HOW TO MUTATION-TEST THIS ROW, because the obvious way is VACUOUS
        // and was measured so on 2026-08-23. Adding an UNREFERENCED
        // `import { ActivityDocument } from '@activity/schema'` to a shell file
        // leaves the row GREEN — `sideEffects: false` lets rollup drop the
        // import outright, so nothing enters the bundle and the "mutation"
        // proves nothing. The import must be USED (call `.safeParse` on
        // something) before the row goes red. A guard verified the lazy way
        // here would be a guard that has never been seen to fire.
        why: 'Schema validation. It belongs to the EDITOR — serialize, publish, import and the print preview all parse; the student path parses nothing (readClient and documentCache both cast). It sat in the student shell until 2026-08-23 because one value import in block-predicates.ts reached a module that builds zod schemas at load time. This row caps it where it actually lives and, via SHELL_FORBIDDEN_MARKERS below, asserts it never comes back. See docs/design/shell-slim-zod.md.',
    },
    {
        name: 'mathjs',
        // typed-function's own error strings (mathjs's dispatch layer); no app
        // or package source says either.
        marker: /No signatures provided|Too many arguments in function/,
        // Measured 2026-11-13: 43.3 KiB gz, one chunk (graph-kit's evaluate).
        maxGzKiB: 48,
        why: 'The expression evaluator behind graph-kit scorers and seeded answers. Lazy everywhere a student or dashboard does not evaluate; the teacher dashboards load it only to seed one student (shell-size review T4).',
    },
];

/**
 * Markers that must NOT appear in the student shell.
 *
 * The complement of the ledger: the ledger caps each heavy payload where it
 * lives, and this asserts none of them lives in the entry chunk. Together they
 * are the enforcement of ruling D16 — a block moved from the lazy tier to the
 * eager tier fails HERE, loudly, at the moment it lands.
 */
export const SHELL_FORBIDDEN_MARKERS = CHUNK_LEDGER.map(({ name, marker }) => ({
    name,
    marker,
}));

/**
 * Payloads that must be absent from the ENTIRE BUILD, not merely the shell.
 *
 * A THIRD STRUCTURE, and it needs to be (2026-08-18, shell-slimming slice 1,
 * outside-voice finding OV-8). The two above cannot express this:
 *   * CHUNK_LEDGER FAILS a row that matches no chunk — by design, because a
 *     ledger row exists to cap a payload that is supposed to be there. Adding
 *     "realtime-js" as a ledger row would fail the moment the slice succeeded.
 *   * SHELL_FORBIDDEN_MARKERS only looks at the entry chunk, so it would keep
 *     passing if the stub were dropped and storage-js reappeared inside the
 *     lazy image-popover chunk instead.
 * These libraries are gone from the app ENTIRELY — @supabase/realtime-js and
 * @supabase/storage-js resolve to inert stubs via resolve.alias in
 * packages/app/vite.config.ts, and phoenix and iceberg-js were only ever their
 * transitive dependencies. So the assertion is: zero chunks, anywhere.
 *
 * MARKERS COME FROM LIBRARY INTERNALS, NEVER PACKAGE NAMES — the trap this row
 * set is built to avoid. The SURVIVING supabase-js code legitimately contains
 * the string literals 'realtime/v1', 'storage/v1' and `.channel(`, and the
 * app's own uploadImage.ts sends an 'x-upsert' header; every one of those
 * would make an absence row cry wolf forever. Each marker below was verified
 * PRESENT in a pre-slice build (2026-08-18, alias removed, rebuilt, grepped:
 * every one matched exactly one chunk) and ABSENT after — a row that has never
 * been seen to match is a row that proves nothing.
 *
 * ⚠ AND THE HONEST CAVEAT: an absence row cannot self-verify the way a ledger
 * row can. If the alias silently vanished AND the marker rotted, this would go
 * on passing. The alias's existence is therefore pinned separately, by
 * scripts/tests/supabase-stub-pin.test.mjs — read the two together.
 */
export const ABSENT_FROM_BUILD = [
    {
        name: '@supabase/realtime-js',
        // Two of realtime-js's own error/log strings. Not 'realtime/v1' — that
        // literal lives in SupabaseClient, which stays.
        marker: /API key is required to connect to Realtime|Newly joined presences/,
        why: 'Websocket client for a feature with zero call sites. Stubbed by resolve.alias; un-stub at the realtime-push backlog arc.',
    },
    {
        name: '@supabase/phoenix',
        // Phoenix wire message names — nothing else in the world says these.
        marker: /phx_ref_prev|phx_join/,
        why: "realtime-js's only dependency. It leaves when realtime-js leaves; this row proves it actually did.",
    },
    {
        name: '@supabase/storage-js',
        // A private method name and an error class name, both preserved
        // through minification (property names are not mangled).
        marker: /_removeEmptyFolders|StorageUnknownError/,
        why: 'The app talks to Storage with one hand-built request in lib/uploadImage.ts instead. Stubbed by resolve.alias.',
    },
    {
        name: '@supabase/functions-js',
        // The relay-error header name and its error message; neither is in
        // the stub or in lib/edgeFunctions.ts (which shares forceFunctionRegion,
        // so that string would match a correct build).
        marker: /x-relay-error|Relay Error invoking the Edge Function/,
        why: 'Zero call sites: Edge Functions are called with plain fetch through lib/edgeFunctions.ts (functions.invoke sends x-region, which CORS refuses). Stubbed by resolve.alias (shell-size review R2).',
    },
    {
        name: 'yjs (via @tiptap/y-tiptap)',
        // Two of yjs's own error strings; the stub carries neither.
        marker: /Yjs was already imported|Unexpected content type/,
        why: 'No live co-editing: extension-drag-handle reaches y-tiptap only when a y-sync plugin exists, and none is installed. Stubbed by resolve.alias (shell-size review TR3); ~31 KiB gz of the editor.',
    },
    {
        name: 'iceberg-js',
        marker: /X-Iceberg-Access-Delegation|CommitStateUnknownException/,
        why: "storage-js's dependency — an Apache Iceberg client, on a path that uploads PNGs.",
    },
    // Rung 2 (2026-10-04): auth-js's never-executed modules, replaced by the
    // activity:auth-js-dead-modules plugin. Each marker is a string that lives
    // ONLY in the replaced file — GoTrueClient keeps its own WebAuthn and web3
    // wording ('Browser does not support WebAuthn', 'window.ethereum'), so
    // those would match a correct build.
    {
        name: '@supabase/auth-js lib/webauthn',
        marker: /Cancelling existing WebAuthn API call|rpId is required for WebAuthn/,
        why: 'The passkey ceremony. The app signs in with Google OAuth only.',
    },
    {
        name: '@supabase/auth-js lib/web3/ethereum',
        marker: /Invalid SIWE message field/,
        why: 'Sign-in with a crypto wallet. No call site.',
    },
    {
        name: '@supabase/auth-js GoTrueAdminApi',
        marker: /\/admin\/generate_link|\/admin\/users/,
        why: 'The service-role admin API. A browser must never hold the key it needs; the stub keeps signOut, which ordinary sign-out routes through.',
    },    // Shell-slimming rung 3 (2026-10-18): react-router's DEVELOPMENT build.
    // Its exports send every bundler to dist/development; the
    // activity:react-router-production plugin points `vite build` at the
    // identical dist/production twin (ENABLE_DEV_WARNINGS false). The marker
    // is a dev-only warning string: present in every chunk build of the
    // development build, dead code (and so gone) in the production one.
    // Mutation-tested by making the plugin pass 'react-router' through (a
    // build that still typechecks — deleting the plugin call fails tsc first
    // and measures the OLD dist): the row went red, shell 156.3 → 156.8.
    {
        name: "react-router's development build",
        marker: /You can provide a way better UX than this/,
        why: 'Dev-only warnings and the default error screen hint, ~0.5 KiB gz in the student shell. The activity:react-router-production plugin in vite.config.ts selects the production build.',
    },
];

/**
 * Modules moved OUT of the student shell into lazy chunks (rung 3, 2026-10-18).
 *
 * Two checks per row, both required: the marker is ABSENT from the entry chunk
 * (a stray static import pulled it back), and PRESENT in some other chunk — so
 * a marker that rotted (the string was renamed) fails loudly instead of
 * passing forever. Markers are strings from the component's own markup: the
 * copy it renders lives in lib/authMessages.ts, which stays in the shell.
 */
export const SHELL_EVICTED = [
    {
        name: 'the signed-out landing (SignedOutLanding)',
        marker: /landing-code/,
        why: 'A signed-in student on the way to a worksheet never sees it; Home loads it lazily.',
    },
    {
        name: 'pending-account onboarding (PendingOnboarding)',
        marker: /data-onboarding/,
        why: 'Only a brand-new account with no role sees it; Home loads it lazily.',
    },
    // Shell-size review R5 (2026-11-13): the two routes besides the worksheet
    // that a student lands on. Lazy, and preloaded by URL from index.html
    // (vite.config.ts → activity:route-preload; the preload rows below pin it).
    {
        name: 'the Home route (Home.tsx)',
        marker: /data-list-loading/,
        why: 'A worksheet link never shows Home. A visit to / preloads it beside the entry.',
    },
    {
        name: 'the join route (JoinClass.tsx)',
        marker: /You're joining a class/,
        why: 'Only a join link shows it. A visit to /join/… preloads it beside the entry.',
    },
    // Review C5 slice 1 (2026-11-27, shared-data-loading.md decision 3): the
    // teacher screens' loader. The student side keeps its own. Two markers, one
    // per module, so either one alone reaching the entry chunk fails:
    // LoadStatus's attribute, useLoad's console prefix, and the error log's
    // RPC name (lib/clientErrors.ts, slice 4).
    {
        name: 'the teacher loader (useLoad + LoadStatus)',
        marker: /data-load-status|\[load\] |report_client_error/,
        why: 'Teacher screens only (decision 3): the student viewer, Home and the practice screens keep their own loaders.',
    },
];

/**
 * TEACHER JOURNEYS — what each teacher route downloads beyond the shell
 * (shell-size review §8, rulings T1 + T5, 2026-11-13).
 *
 * The teacher problem is not creep but LEAKS: one static import across a
 * feature line drags a heavy library into a route that never runs it. The
 * review found every big teacher cost had that shape: the Bank imported
 * lib/serialize.ts for one guide helper (MathLive and mathjs came with it,
 * 301 KiB gz) and the print page imported its settings form from
 * ActivityConfigDrawer.tsx (the drawer's editors came with it, 684 KiB gz).
 *
 * A journey = the route's chunk plus its STATIC import closure from
 * dist/.vite/manifest.json, minus the chunks the shell already loaded. Each
 * row has two guards:
 *   - `maxGzKiB`, deliberately COARSE (~10% over the 2026-11-13 measurement):
 *     teachers are on staff devices with a warm cache, and the editor moves
 *     most days, so this is no byte meter (ruling T9). It catches a library
 *     joining a route, not a feature growing.
 *   - `forbid`, the rows doing the real work: CHUNK_LEDGER names whose code
 *     must not be anywhere in the journey. A ledger marker is live by
 *     construction (its ledger row fails when the marker matches nothing), so
 *     an absence here cannot rot into a vacuous pass.
 *   - `lazyOut` (optional): app modules made lazy for this journey, each
 *     checked like SHELL_EVICTED: ABSENT from the journey and PRESENT in some
 *     other chunk, so a renamed marker fails instead of passing forever. For
 *     cuts too small for the coarse cap to notice (the import dialog's 40 KiB
 *     is inside the editor's 10%).
 * `route` is the manifest key (relative to packages/app); a renamed route
 * fails as a vacuity error rather than silently dropping its row.
 *
 * Measured 2026-11-13, CI env, after T1: editor 761.8, print 78.0,
 * progress 80.0, responses 79.0, activities 43.9, classes 8.2, bank 5.3.
 * T2 (y-tiptap stubbed) + T3 (import dialog lazy), same day: editor
 * 761.8 → 690.4, and its cap tightened 840 → 760 in that commit.
 * T4 (seeding loaded on demand), same day: responses 79.0 → 33.8, progress
 * 80.0 → 34.9 (caps 87/88 → 37/38), answer panel row added.
 */
export const TEACHER_JOURNEYS = [
    // Two STUDENT rows ride this list since R5 (2026-11-13): Home and JoinClass
    // left the shell, so what a visit to / or /join/… costs beyond the entry is
    // now a journey like any other. Measured 6.5 and 5.2 KiB gz.
    {
        name: 'home (student landing)',
        route: 'src/routes/Home.tsx',
        // 8 → 8.25 (2026-11-13, due dates DD-3): the Home row's due label,
        // its order, and waiting for progress to settle (dueWords.ts 0.3 KiB,
        // shared with the teacher pages). Measured just over 8.0; no library.
        // 8.25 → 8.75 (2026-11-15, author approved): the "Continue where you
        // left off" card and Hide done (with its per-class count). Measured
        // 8.5; the prefs module it reads is shared with the viewer, so no
        // library crossed in.
        // 8.75 → 8.8 (2026-11-26, author: "keep the paging and raise the
        // caps"): review A5 pages the teacher's class-activity read, which
        // PostgREST cut at 1,000 rows with no error. Measured 8.742 → 8.757,
        // the loop in classActivities.ts (shared with this chunk); no library.
        // 8.8 → 9.1 (2026-11-28, author's ruling: "Raise the three caps"):
        // review C10's one date formatter, lib/dates.ts, a shared 0.4 KiB gz
        // chunk replacing small inline copies in dueWords + classActivities.
        // Measured 8.757 → 9.0; no library.
        // 9.1 → 9.2 (2026-12-09, author: "Raise both"): 9,314 B → 9,325 B with
        // no module of this journey changed — the chunk-hash text in its
        // import lines moved when UT-10 (0118) changed other chunks. It sat
        // 4 B under 9.1.
        // 9.2 → 9.7 (2026-12-13, the author's standing yes to small size
        // raises): the "Next up" row for a class with a lesson list, what it
        // takes off Home's list, and lib/myLessons.ts (0128, NL-10). Measured
        // 9,901 B; no library.
        maxGzKiB: 9.7,
        forbid: ['prosemirror', 'mathlive', 'mathjs', 'katex'],
        why: 'The signed-in landing for students and teachers. Preloaded by URL from index.html; must stay a list, never a heavy library.',
    },
    {
        name: 'join (student)',
        route: 'src/routes/JoinClass.tsx',
        maxGzKiB: 7,
        forbid: ['prosemirror', 'mathlive', 'mathjs', 'katex'],
        why: 'A join link: one form. Preloaded by URL from index.html.',
    },
    {
        name: 'editor',
        route: 'src/routes/ActivityEditor.tsx',
        maxGzKiB: 760,
        forbid: [],
        lazyOut: [
            {
                name: 'the markdown import dialog',
                // Its title id; the dialog's own markup, nowhere else.
                marker: /import-md-title/,
                why: 'TR4: the importer + AI prompt text load when the dialog opens (the Import button warms them on hover/focus).',
            },
        ],
        why: 'The editor legitimately carries Tiptap, MathLive, KaTeX and mathjs. Its cap catches a NEW library, not a new feature.',
    },
    {
        name: 'print',
        route: 'src/routes/ActivityPrint.tsx',
        maxGzKiB: 86,
        forbid: ['prosemirror', 'mathlive'],
        why: 'Print renders through the viewer. Its settings form lives in components/PrintSettingsBody.tsx so the drawer (and its editors) stays out (TR2).',
    },
    {
        name: 'bank',
        route: 'src/routes/Bank.tsx',
        // 7 → 7.25 (2026-11-13): the filter bar (F-1…F-6) put the shared topic
        // helpers in the Bank's chunk and left it exactly at 7.0; build-wide
        // identifier churn from group C pushed it 88 B over. The bar's open
        // panel is already lazy; nothing Bank-only grew.
        // 7.25 → 7.5 (2026-11-13, UI review E-1): "In your library" — the
        // teacher's own copies read (listMyBankCopies), the marker link and
        // the inline "Add another?" ask. ~170 B, all Bank-only; no library
        // crossed into the chunk.
        // 7.5 → 8.75 (2026-11-15, author approved): adds stay on the page
        // ("Added · Open it") and each unit heading gets "Add unit" with its
        // ask, progress, stop-on-failure and done lines. Measured 8.4; all
        // Bank-only code, no library crossed in.
        // 11 → 11.5 (2026-11-27, author: "yes, raise them"): review C5 slice 3 — the screen's optional reads report through lib/loadFailure.ts (leaveOut, a 0.5 KiB gz chunk). Measured 11.0, on the old cap.
        // 8.75 → 11 (2026-11-27, author: "yes, raise them"): review C5 slice 2 put the screen on lib/useLoad.ts
        // (one shared copy per key; 1.75 KiB gz) and components/LoadStatus.tsx (0.6). Both are
        // shared chunks: a teacher downloads them once per visit, but a journey counts them on
        // its first visit. Measured 10.8.
        maxGzKiB: 11.5,
        forbid: ['prosemirror', 'mathlive'],
        why: 'The Bank list is cards and filters. The guide panel loads serialize.ts and the guide editor lazily (TR1).',
    },
    {
        name: 'activities',
        route: 'src/routes/Activities.tsx',
        // 50 → 50.5 (2026-11-27, author: "yes, raise them"): review C5 slice 3 — the screen's optional reads report through lib/loadFailure.ts (leaveOut, a 0.5 KiB gz chunk). Measured 50.0, on the old cap.
        // 48 → 50 (2026-11-27, author: "yes, raise them"): review C5 slice 2 put the screen on lib/useLoad.ts
        // (one shared copy per key; 1.75 KiB gz) and components/LoadStatus.tsx (0.6). Both are
        // shared chunks: a teacher downloads them once per visit, but a journey counts them on
        // its first visit. Measured 49.7.
        maxGzKiB: 50.5,
        forbid: ['prosemirror', 'mathlive'],
        why: 'A teacher landing page: a list, no editor.',
    },
    {
        name: 'classes',
        route: 'src/routes/Classes.tsx',
        // 10 → 12.5 on 2026-11-13 (R5): TeacherNav and the class helpers it
        // shares with Home left the shell when Home went lazy, so Classes now
        // fetches them itself (8.2 → 11.1). A cost moved, not a leak.
        // 12.5 → 14.25 (2026-11-13): UI review E-1 (rename a class, D-6 row
        // names) and due dates DD-2/DD-4 (each row's due control, the class's
        // today, "N due this week"; dueDates + dueWords 0.67 KiB). Measured
        // 14.0: every added chunk is the feature's own, none crossed a line.
        // 14.25 → 14.5 (2026-11-14, author: "yes, raise it"): HEADROOM, not
        // growth. Main measured 14.245 and the same code 14.233–14.253
        // across rebuilds — the chunk hash names inside import specifiers
        // move the gzip total by ~0.02 — so the cap failed at random.
        // 14.5 → 14.6 (2026-11-26, author: "keep the paging and raise the
        // caps"): review A5's paged class-activity read. Measured 14.502
        // (main, already over locally) → 14.531; the same loop, no library.
        // 14.6 → 17.5 (2026-11-27, author: "yes, raise them"): review C5 slice 2 put the screen on lib/useLoad.ts
        // (one shared copy per key; 1.75 KiB gz) and components/LoadStatus.tsx (0.6). Both are
        // shared chunks: a teacher downloads them once per visit, but a journey counts them on
        // its first visit.
        // Also lib/classList.ts (the shared class list). Measured 17.1.
        // 17.5 → 17.8 (2026-11-28, author's ruling: "Raise the three caps"):
        // review C10's shared lib/dates.ts chunk. Measured 17.6.
        // 17.8 → 18.8 (2026-12-01, author: "Raise to 18.8"): review C10 slice
        // 6, the one undo window — lib/useUndo.ts (0.8 KiB gz) and
        // components/UndoToasts.tsx, shared chunks with Activities (which fell
        // 50.5 → 47.9 in the same slice). Measured 18.7. Offered instead:
        // lazy-loading the class panel (a refactor outside the slice).
        // 18.8 → 19.5 (2026-12-09, author: "Raise both"): E-3 archive a class
        // (0116) — each card's Archive, the Archived classes list read on load,
        // the undo/un-archive wiring and the empty-state line. The dialogs and
        // the list are lazy. Measured 19.4 under CI's env. Offered instead:
        // lazy-loading the archive writes (~0.2–0.3 KiB), not taken.
        // 19.5 → 19.75 (2026-12-09, author: "Raise to 19.75"): E-2 hide an
        // activity (0117) — the class panel's "Hidden — students don't see
        // this" row (its Publish again button is lazy) and the hidden flag on
        // each class row. Measured 19.6 under CI's env.
        maxGzKiB: 19.75,
        forbid: ['prosemirror', 'mathlive'],
        why: 'A list of classes, no editor.',
    },
    {
        name: 'responses',
        route: 'src/routes/ActivityResponses.tsx',
        // 37 → 38 (2026-11-15, author: "yes, raise and commit"): Hide names,
        // Next to grade and the unsaved-grade prompt (teacher-grading.md D8)
        // measured 36.9 → 37.6. Already trimmed once: Hide names reads the
        // flag directly instead of loading progress/common (−1.3 KiB).
        // 38 → 38.6 (2026-11-26, author: "Yes, raise it"): a Save patches its
        // row in place instead of re-reading the whole queue (review A5
        // follow-up; queuePatch.ts, the onSaved guards, re-read when nothing
        // is left to grade). Measured 37.960 → 38.494 before the last rule;
        // no library. Kept OUT of the shell: imported from grading.ts it cost
        // the shell +0.22 KiB.
        // 38.6 → 38.7 (2026-11-27, author: "Yes, raise it"): the read path's
        // fold now also turns a stored `problem` block into a paragraph
        // (upgrade.ts retireShapes, the problem + blank-width retirement,
        // review C3). Measured 38.6025, 2.6 bytes over; the two folds were
        // already merged into one walk to save space. No library.
        // 38.7 → 39.5 (2026-11-27, author: "yes, raise them"): review C5 slice 3 — the screen's optional reads report through lib/loadFailure.ts (leaveOut, a 0.5 KiB gz chunk).
        // It did not load the reporter before. Measured 39.1.
        maxGzKiB: 39.5,
        forbid: ['prosemirror', 'mathlive', 'mathjs'],
        why: 'A dashboard of the whole class: it never seeds (studentId null), so it must not reach the evaluator (T4) or the editor.',
    },
    {
        name: 'progress',
        route: 'src/routes/ActivityProgress.tsx',
        // 38 → 39 (2026-11-27, author: "yes, raise them"): review C5 slice 2 grew
        // lib/useLoad.ts (the shared store) by ~0.6 KiB gz. Measured 38.7.
        // 39 → 39.4 (2026-11-28, author's ruling: "Raise the three caps"):
        // review C10's shared lib/dates.ts chunk. Measured 39.3.
        // 39.4 → 39.6 (2026-12-08, author: "allow for any overhead
        // increase"): the Fable print stress fixes in its shared chunks.
        // 39.6 → 39.8 the same day (same ruling): F13's column-width helper.
        // The author kept it when asked ("Keep both raises", 2026-12-08).
        // 39.8 → 40 (2026-12-13, the standing yes): no module of this page
        // changed; the Lessons page shares its loading code, so the bundler
        // split LoadStatus and useLoad into chunks of their own. Measured 39.9.
        maxGzKiB: 40,
        forbid: ['prosemirror', 'mathlive', 'mathjs'],
        why: 'A dashboard, as for responses.',
    },
    {
        name: 'answer panel',
        route: 'src/progress/AnswerPanel.tsx',
        maxGzKiB: 33,
        forbid: ['prosemirror', 'mathlive', 'mathjs'],
        why: "One student's answers. It seeds, but loads the seeding code (and mathjs) only when the activity has seed variables or a DoL section (T4-2), via loadSeeding() in lib/answerText.ts.",
    },
];

/**
 * STUDENT KIT JOURNEYS — what a student downloads to MOUNT one graph-kit
 * widget (review D1, 2026-11-26).
 *
 * Until 2026-11-26 every kit seam in packages/viewer/src/blocks/kitSurfaces.ts
 * (and the preload) imported the @activity/graph-kit BARREL, which re-exports
 * the math-prompt mount, so a data plot downloaded MathLive and mathjs it
 * never runs. The seams now import subpaths; these rows hold that on the BUILT
 * chunks, where the claim is actually true or false (the source half is
 * scripts/tests/graph-kit-barrel.test.mjs, repo-wide).
 *
 * A row = the static closure of each listed graph-kit module, minus the shell.
 * `modules[0]` is the module the seam imports; the rest are what its mount
 * fetches at once (the board). The check FAILS AS VACUOUS unless modules[0] is
 * a dynamic import of the shell's own entry chunk: if the seam went back to the
 * barrel, this module would still be built (the editor uses it) and its row
 * would stay clean while students loaded the barrel again. A module is found
 * by its manifest key `../graph-kit/src/<name>.ts`, or by its chunk `name` when
 * rollup shares it with the editor (`_graph-question-<hash>.js`).
 *
 * `forbid` names keys of STUDENT_KIT_LIBRARIES, not CHUNK_LEDGER rows, because
 * the ledger's MathLive marker (/MathfieldElement/) also matches OUR code: the
 * graph chunk's lazy `import('mathlive')` for transform_curve's equation field
 * destructures that name. These markers are the libraries' own strings, and
 * each must match some chunk in the build, so a rotted marker fails rather
 * than reporting "absent" forever.
 *
 * What each widget legitimately needs (measured 2026-11-26): the graph needs
 * mathjs (its board draws curves and the equation preview parses with it) and
 * loads MathLive only when a transform_curve equation field renders. The
 * number line and the data plot need neither. A maths answer box needs
 * MathLive and not mathjs. The calculator needs both and has no row.
 *
 * Measured 2026-11-26, CI env (gz KiB beyond the shell). Before → after:
 * graph 550.6 → 309.5, number line 544.0 → 244.9, data plot 307.0 → 6.4,
 * maths answer box 303.3 → 225.7. Caps are ~10% over "after", coarse like the
 * teacher rows: JSXGraph (239.1) dominates two of them and has its own row.
 */
export const STUDENT_KIT_LIBRARIES = {
    // MathLive's own console prefix, a template literal that survives
    // minification; only mathlive.min contains it.
    mathlive: /MathLive \d+\.\d+\.\d+:/,
    mathjs: CHUNK_LEDGER.find((r) => r.name === 'mathjs').marker,
    jsxgraph: CHUNK_LEDGER.find((r) => r.name === 'jsxgraph').marker,
};

export const STUDENT_KIT_JOURNEYS = [
    {
        name: 'graph',
        modules: ['graph-question', 'board'],
        maxGzKiB: 340,
        forbid: ['mathlive'],
        why: 'An interactive graph. mathjs and JSXGraph are its own; MathLive loads only when a transform_curve equation field renders.',
    },
    {
        name: 'number line',
        modules: ['number-line-question', 'number-line-board'],
        maxGzKiB: 270,
        forbid: ['mathlive', 'mathjs'],
        why: 'A 1-D board. It shares only host-attached.ts with the graph question; importing graph-question.ts again would bring mathjs back.',
    },
    {
        name: 'data plot',
        modules: ['data-plot-question', 'data-plot-board'],
        // RAISED 7 → 7.75 on 2026-12-05 (author approved), at 7.04 KiB measured:
        // the touch-scroll fix (TODOS → Review C4, item 1) adds +665 B gz to the
        // board — act-on-lift taps, the box-plot handle's sideways gate and
        // cancel restore. ~10% headroom over the measured size, as elsewhere.
        maxGzKiB: 7.75,
        forbid: ['mathlive', 'mathjs', 'jsxgraph'],
        why: 'An SVG dot plot, histogram or box plot: no board engine and no maths library.',
    },
    {
        name: 'maths answer box',
        modules: ['math-prompt-mount'],
        maxGzKiB: 248,
        forbid: ['mathjs'],
        why: 'MathLive input fields. Grading is on the server, so the evaluator never loads here.',
    },
];

/**
 * Strip string literals that merely NAME another chunk, so content matching
 * cannot false-positive on them.
 *
 * Vite writes a module-preload map and dynamic `import("./katex-<hash>.js")`
 * calls into the entry chunk. A naive substring search for "katex" or
 * "mathlive" therefore reports a hit on a chunk that contains no such code —
 * which would make the shell pin fail on a correct build and, worse, teach
 * everyone that the pin cries wolf. Verified against the real 2026-08-05 build:
 * every "PRESENT" marker in the entry chunk was one of these specifiers.
 */
export function stripAssetSpecifiers(source) {
    return source
        .replace(
            /["'`][^"'`]{0,120}?assets\/[A-Za-z0-9._-]+\.(?:js|css)[^"'`]{0,20}?["'`]/g,
            '""',
        )
        .replace(/["'`]\.{0,2}\/[A-Za-z0-9._-]+\.(?:js|css)["'`]/g, '""');
}

// -----------------------------------------------------------------------------
// PART 3 — Throttled lab-run timing (S8 rulings D2 / D3 / R1 / R3)
// -----------------------------------------------------------------------------

/**
 * The performance marks the viewer stamps. THIS IS A CONTRACT (ruling R2).
 *
 * These names are keyed on by the perf lane, by the committed measurement
 * history, and (post-S9) by any field measurement on real Chromebooks. Treat
 * them exactly like the runtime's data-attribute contract: ADD new marks
 * freely, never rename or remove an existing one. A rename silently breaks
 * every historical comparison — the numbers keep flowing, they just stop
 * meaning the same thing, which is worse than an outage.
 */
export const MARKS = {
    /** A signed-out student can act on the pre-auth screen (ruling 3.2A). */
    preAuthInteractive: 'student-interactive:pre-auth',
    /** A signed-in student can answer the first section of the worksheet. */
    worksheetInteractive: 'student-interactive:worksheet',
    /** Math in the served document has finished typesetting (feeds T7). */
    mathRendered: 'student-interactive:math-rendered',
};

/**
 * Chromebook-class throttling for the lab run.
 *
 * A school Chromebook is CPU-bound far more than it is bandwidth-bound, which
 * is why the CPU multiplier matters more than the megabits here. These are a
 * deliberate, documented approximation — the point is a STABLE relative
 * baseline that catches regressions, not a claim to reproduce any specific
 * device. Real-device numbers are a separate, compliance-gated exercise
 * (TODOS.md → field measurement).
 */
export const THROTTLE = {
    cpuSlowdownMultiplier: 4,
    downloadKbps: 5 * 1024,
    uploadKbps: 1.5 * 1024,
    latencyMs: 150,
};

/**
 * The calibrated timing target, in milliseconds, per mark.
 *
 * null = NOT YET CALIBRATED. The perf lane records the number every run
 * regardless; these get set from a real run and then serve as the baseline the
 * delta warning compares against (ruling R3 — deltas compare against THIS
 * committed number, never against a previous CI artifact, because artifacts
 * expire and a comparison that silently stops working is worse than none).
 */
/*
 * CALIBRATION RULE (eng-review 2026-08-06, amending "from a real run"): each
 * target is the MEDIAN OF ≥5 green CI runs of the perf lane — never a single
 * run (one shared-runner sample inside known runner variance would make the
 * derived 2x ceiling flaky), and never a local darwin number (different
 * machine). ARMED 2026-08-09 per the A3 amendment; RECALIBRATED 2026-08-14
 * per the gate-9/D-12 post-cutover re-measure the rule itself names: medians
 * of the five green post-cutover CI runs in STATE's ledger (31791526509,
 * 31795715961, 31796358508, 31803968894, 31805589675 — pre-auth
 * 1024/944/1009/992/969, worksheet 1163/1089/1144/1135/1096, math
 * 1844/1807/1812/1844/1792). The shift from the armed values (969/1118/1828)
 * is under ±2.5% on every mark — scatter, not a regression; the S9 content
 * surface's 1.0 KiB entry cost did not move the timing floor. Prior ledger
 * (2026-08-07/09 runs) archived in HISTORY. Local darwin numbers were never
 * used (a Mac number in a Linux gate would be dishonest). Recalibrate by the
 * same rule: median of ≥5 green runs.
 */
export const TIMING_TARGET_MS = {
    [MARKS.preAuthInteractive]: 992,
    [MARKS.worksheetInteractive]: 1135,
    [MARKS.mathRendered]: 1812,
};

/**
 * How much slower than target is a HARD failure (ruling D3 + R1).
 *
 * Sizes are the iron gates: identical on every machine, so a red is always
 * real. Timing wobbles with shared-runner load, and a gate that cries wolf
 * gets re-run until green — which trains everyone to ignore the gate that
 * matters. So timing hard-fails only at this generous multiple, which runner
 * variance cannot plausibly reach but the catastrophic case (someone makes the
 * graph kit eager) blows straight through.
 *
 * The ceiling is DERIVED, never written down as a second number (ruling R1):
 * recalibrating means editing the target above, and the ceiling follows.
 * RECALIBRATE: after the S9 cutover, after any deliberate shell perf work, and
 * at drift-audit cadence. A budget that can only ever loosen is a fossil.
 */
export const TIMING_CEILING_MULTIPLE = 2;

/** Derived hard ceiling for a mark, or null when the mark is uncalibrated. */
export function timingCeilingMs(mark) {
    const target = TIMING_TARGET_MS[mark];
    return target == null ? null : target * TIMING_CEILING_MULTIPLE;
}
