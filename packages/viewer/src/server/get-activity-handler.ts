// =============================================================================
// server/get-activity-handler.ts — the get-activity request handler (S2)
// -----------------------------------------------------------------------------
// The full branching logic of the get-activity Edge Function, extracted here so
// it lives in the TESTED, CI-drift-guarded viewer-server bundle instead of in
// untestable Deno glue (the S2 review found the 374-line function was the most
// branch-heavy in the repo with zero automated coverage). The Deno entry point
// (supabase/functions/get-activity/index.ts) is now thin wiring: it reads env,
// builds the Supabase clients behind the `GetActivityDb` port, passes the
// _shared/cors.ts helpers behind the `CorsKit` port, and serves the handler
// this factory returns. Everything observable — status codes, error codes,
// cache headers, response envelopes — is decided HERE and pinned by
// tests/get-activity-handler.test.ts.
//
// Three GET modes on one function:
//
//   1. META (anonymous, rate-limited — ruling 3.2A):
//        GET ?activity_id=<uuid>&meta=1
//      → { title, teacher_name } and NOTHING else — the pre-auth interstitial
//        contract ("Mrs. Jafari's 'Linear Systems'" + "use your @district.org
//        account"). Same data any published page already shows publicly.
//
//   1b. CLASS META (anonymous, same limiter — S9 Drop 2, D-3/E-2):
//        GET ?join_code=<code>&meta=1
//      → { class_name } and NOTHING else — the join gate's "Join <class name>"
//        instead of the bare code. Rides THIS branch rather than a direct anon
//        PostgREST grant so the one anonymous surface keeps its request
//        shaping (E-2's rejection reason). Enumeration posture recorded in
//        0030's header (OV-4): codes ≈2^29.7, the limiter is opportunistic
//        not a guarantee, payoff is a class name, recovery is B14
//        remove-and-regenerate; revisit triggers named there.
//
//   2. RESOLVE (authenticated):
//        GET ?activity_id=<uuid>
//      → { activity_id, version_id, version_num, title } for the CURRENT
//        published version. Served `no-cache` so a republish is visible on the
//        next open (revalidate, don't re-download — same posture as the R2
//        live alias).
//
//   3. CONTENT (authenticated):
//        GET ?activity_id=<uuid>&version_id=<uuid>
//      → the UPGRADED (4A) + SANITIZED (TV4-A) document for that version, plus
//        per-student serve-time shuffles. The URL is version-keyed, so the
//        response is served `private, max-age=31536000, immutable` — the
//        browser never refetches a version it has. Only the CURRENT version is
//        served (a stale version_id 404s with code 'stale_version'; the viewer
//        re-resolves), so a republish invalidates by changing the URL, never
//        by expiring a cache.
//
//   4. OPEN (authenticated — efficiency audit item 5, ruled 2026-12-07,
//      docs/design/one-request-open-and-check.md O1–O6):
//        GET ?activity_id=<uuid>&open=1[&have_version=<uuid>&have_rev=<serve_rev>]
//      → ONE request instead of resolve + content. When the device's copy
//        (have_*) is the current version under the current SERVE_REV:
//        { kind: 'unchanged', version_id, version_num, title, serve_rev }.
//        Otherwise the CURRENT version's document, exactly as CONTENT serves
//        it, plus kind: 'document'. ALWAYS `no-store` (O3): the URL answers
//        "what is current", so the browser must never keep it; the per-student
//        device copy is the only client cache. The client never sends have_*
//        for a copy with a DoL (O4) — its form changes over time. That rule
//        is the CLIENT's (openableCachedDocument): this branch answers
//        'unchanged' without reading the document, so it cannot see a DoL.
//      RESOLVE and CONTENT stay for tabs loaded before the open client
//      shipped; they go on the O5 trigger.
//
// Pipeline (content and open modes): get_published_activity RPC as the CALLER (the DB
// enforces auth + published-only; draft content is unreachable here) →
// durable per-version cache lookup in activity_version_reads keyed by
// (version_id, SANITIZER_REV) → on miss the cache-fill path below →
// applyServeShuffles seeded `${version_id}:${user_id}` (deterministic: reloads
// never reshuffle; the cached artifact stays student-independent).
//
//   cache MISS ──► readVersion ──► upgrade ──► sanitize
//                                                 │
//                    ┌────────────────────────────┘
//                    ▼
//              writeCensus (S7) ──fails──► NO cache row: next read retries
//                    │ ok                  (self-healing; see the ordering
//                    ▼                      note at the call site)
//              upsertCache ──► deleteStaleCache (old-rev GC for this version)
//
// The analytics writes are a SIDE-CHANNEL: every one of them can fail without
// changing the student's response. A cache HIT does none of this work.
//
// Access rule (S2 decision 2): ANY authenticated user (student or teacher) may
// read the published current version of a non-deleted activity — the R2
// link-share model behind sign-in. Classes gate identity (the 13+ assertion),
// not activity access.
//
// Known residual (documented, accepted): the browser HTTP cache is per
// profile, not per account. On a shared Chromebook profile, student B can be
// served student A's cached content response — identical except the ordering
// permutation (seeded per student). No key material differs, and grading
// references item ids (order-independent), so the worst case is a cosmetic
// permutation swap; S1's signOutEverything purges viewer STORAGE, not the
// HTTP cache, and putting the user id in the URL to split cache keys would
// leak an identifier into logs for no security gain.
// =============================================================================

import { UpgradeError, upgradeActivityDocument } from '@activity/schema';
import { censusOfDocument } from '../census/census.js';
import type { VersionCensus } from '../census/census.js';
import { SANITIZER_REV, sanitizeActivityDocument } from '../sanitize/sanitize.js';
import { API_VERSION, SERVE_REV } from './serveRev.js';
import { serveSeed } from '../sanitize/serveSeed.js';
import { jwtSub } from './jwt.js';
import { UUID_RE } from './uuid.js';
import { applyServeShuffles } from '../sanitize/shuffle.js';
import { deriveSeedValues } from '../sanitize/seedValues.js';
import { substituteBySection } from '../sanitize/substitute.js';
import {
  deriveDolValues,
  dolAllowance,
  dolSeedKey,
  findDolSection,
  formToServe,
  servedDol,
  type DolServedState,
} from '../sanitize/dolForm.js';
import { dolPrimary } from './dolPrimary.js';
import { rpcFailure, type RpcErrorLike } from './rpcStatus.js';
import type { SeedVar } from '@activity/schema';
import type { SanitizedActivityDocument } from '../sanitize/sanitized-types.js';

/** Bump when the response envelope changes shape (the doc INSIDE it is
 * versioned by the schema + SANITIZER_REV, not by this). */
export { API_VERSION } from './serveRev.js';

// UUID_RE is imported (server/uuid.ts, G2): this file's loose local copy
// accepted ids the check API rejected — one shape rule now, strict.

// ---- Ports ------------------------------------------------------------------
// The handler never touches supabase-js or Deno directly; the entry point
// implements these against the real clients, tests implement them with fakes.

/** The `{ data, error, status }` shape every supabase-js query resolves to.
 * `status` and `error.code` are what rpcStatus.ts reads (review B3): the
 * entry points return supabase-js's result whole, so both arrive as-is. */
export interface DbResult<T> {
  data: T | null;
  error: RpcErrorLike | null;
  /** PostgREST's HTTP status (supabase-js `status`); absent in some fakes. */
  status?: number;
}

export interface PublishedActivityRow {
  version_id: string;
  version_num: number;
  title: string;
}

export interface GetActivityDb {
  /** `get_activity_public_meta` RPC as anon (postgres-owned DEFINER; 0017
   * documents the deliberate grant — one of exactly TWO anon RPCs since
   * 0030, with classMeta's below; verify-0017 §D + verify-0028 §A both pin
   * the roster). */
  publicMeta(
    activityId: string,
  ): Promise<DbResult<{ title: string; teacher_name: string | null }>>;
  /** `get_class_public_meta` RPC as anon (0030; the join gate's pre-auth
   * class-name lookup — the roster's SECOND anon RPC, asserted in
   * verify-0028 §A). `closed` (0116, E-3 A-5): the teacher archived it. */
  classMeta(joinCode: string): Promise<DbResult<{ name: string; closed: boolean }>>;
  /** `get_published_activity` RPC as the CALLER (Authorization header passed
   * through), so the DB enforces auth + published-only — not this handler. */
  publishedActivity(
    authHeader: string,
    activityId: string,
  ): Promise<DbResult<PublishedActivityRow>>;
  /** Cache row from activity_version_reads (service role). */
  readCache(
    versionId: string,
    sanitizerRev: string,
  ): Promise<DbResult<{ content: unknown }>>;
  /** Version row from activity_versions (service role). */
  readVersion(versionId: string): Promise<DbResult<{ content: unknown }>>;
  /** Upsert keyed (version_id, sanitizer_rev) — concurrent misses write the
   * same deterministic artifact, so last-write-wins is harmless. */
  upsertCache(row: {
    version_id: string;
    sanitizer_rev: string;
    schema_version: number;
    content: unknown;
  }): Promise<{ error: { message?: string } | null }>;
  /** Replace this version's census + item-attribution rows (S7). Idempotent:
   * the census is a pure function of an immutable version, so a re-run writes
   * identical rows. */
  writeCensus(
    versionId: string,
    census: VersionCensus,
  ): Promise<{ error: { message?: string } | null }>;
  /** Delete this version's cache rows written under any OTHER sanitizer rev —
   * the exact half of the R6(a) GC. Only this code knows the current rev, so
   * only this code can be precise about it; the scheduled job sweeps the tail
   * of versions that are never read again. */
  deleteStaleCache(
    versionId: string,
    keepRev: string,
  ): Promise<{ error: { message?: string } | null }>;
  /** `my_dol_state` (0070, D65) AS THE CALLER — the student's attempts on the
   * DoL, whether the retake is open, whether they hold the pass. Keyed on
   * auth.uid() in the SQL, never on the unverified sub (DE-1). Called only for
   * a document that HAS a DoL. */
  dolState(
    authHeader: string,
    args: { activityId: string; versionId: string; sectionId: string; rubricPrimary: boolean },
  ): Promise<DbResult<{ attempts: number; retake_open: boolean; passed: boolean; practice_available?: boolean }>>;
}

/** The _shared/cors.ts helper surface (env-reading, so it stays Deno-side). */
export interface CorsKit {
  corsHeaders(req: Request): HeadersInit;
  handlePreflight(req: Request): Response | null;
  jsonResponse(req: Request, body: unknown, init?: ResponseInit): Response;
  errorResponse(
    req: Request,
    status: number,
    message: string,
    details?: unknown,
  ): Response;
}

export interface GetActivityHandlerDeps {
  db: GetActivityDb;
  cors: CorsKit;
  /** Injectable clock for the rate limiter (tests). Defaults to Date.now. */
  now?: () => number;
}

// ---- Meta-branch rate limiting (per isolate — MEASURED AS NEARLY INERT) ----
// A sliding one-minute window per client IP.
//
// READ THIS BEFORE CHANGING THE THRESHOLD OR GIVING THIS SHARED STATE.
//
// ** A CLASSROOM IS ONE IP. ** Every student in a school sits behind the same
// NAT, so "open this link now" produces one meta request per student — 30+
// within seconds, hundreds per minute at a bell change across a campus — all
// from a SINGLE address. A per-person threshold is therefore off by ~2 orders
// of magnitude against the real topology, and this endpoint serves the PRE-AUTH
// interstitial: a 429 here is the first screen a student ever sees, before they
// can even sign in. The failure would present as "some students can't open the
// activity, others can, apparently at random" — miserable to diagnose mid-class.
// The ceiling below is deliberately generous for that reason. RAISING it is
// safe; LOWERING it toward a per-person number is the bug.
//
// This constraint is not specific to this function: per-IP limiting is the
// wrong primitive anywhere in this product, because our users arrive thirty-at-
// a-time from one address. See DECISIONS.md → "Read API S2" (rate-limit
// finding) before reaching for IP-based throttling elsewhere.
//
// MEASURED 2026-07-28 on the live deployment: 95 sequential anonymous requests
// from ONE IP produced ZERO 429s. Supabase's Edge Runtime recycles isolates
// aggressively, so this per-handler Map is empty on most requests — the
// effective limit is far looser than the constants imply, and on a distributed
// burst it is no limit at all. So this is opportunistic throttling of a single
// hot isolate, NOT a guarantee — do not describe it as one.
//
// Kept rather than deleted because it costs nothing and does blunt a runaway
// client. What it guards is the title + teacher display name of a PUBLISHED
// activity, to a caller who already holds its UUID — data every published page
// shows publicly today, with UUID enumeration infeasible.
//
// If a REAL limit is ever needed (trigger: this response starts returning
// anything richer than those two fields), it must move to shared state — a
// small DB counter table — because no in-memory scheme can work here. Port the
// SCHOOL-SAFE ceiling with it; do not reintroduce a per-person number.
//
// The authed branches are NOT rate-limited here; the JWT is their gate.

/** Join-code request shaping: 0014 mints 6 chars from a 31-char alphabet, but
 * the gate here is deliberately looser (any 4–12 alphanumerics) — the RPC's
 * normalized lookup is the real judge; this only bounces garbage before it
 * costs a round trip. Tightening this to today's mint format would turn a
 * future code-format change into a silent 400. */
export const JOIN_CODE_RE = /^[A-Za-z0-9]{4,12}$/;

export const META_WINDOW_MS = 60_000;
/** School-safe ceiling: sized for a whole campus behind one NAT at a bell
 * change, not for one person. See the topology note above. */
export const META_MAX_PER_WINDOW = 600;

export function createMetaRateLimiter(
  now: () => number = Date.now,
): (ip: string) => boolean {
  const metaHits = new Map<string, number[]>();
  return function metaRateLimited(ip: string): boolean {
    const t = now();
    const hits = (metaHits.get(ip) ?? []).filter(
      (hit) => t - hit < META_WINDOW_MS,
    );
    if (hits.length >= META_MAX_PER_WINDOW) {
      metaHits.set(ip, hits);
      return true;
    }
    hits.push(t);
    metaHits.set(ip, hits);
    // Bound the map so a scan across many IPs can't grow memory unbounded.
    if (metaHits.size > 10_000) metaHits.clear();
    return false;
  };
}

// jwtSub is imported (server/jwt.ts, G2) — it was pasted byte-identically
// into both handlers; see that leaf for the no-verification reasoning.

// ---- The handler ------------------------------------------------------------

export function createGetActivityHandler(
  deps: GetActivityHandlerDeps,
): (req: Request) => Promise<Response> {
  const { db, cors } = deps;
  const metaRateLimited = createMetaRateLimiter(deps.now ?? Date.now);

  async function handleGetActivity(req: Request): Promise<Response> {
    const preflight = cors.handlePreflight(req);
    if (preflight) return preflight;
    if (req.method !== 'GET') {
      return cors.errorResponse(req, 405, 'Method not allowed');
    }

    const url = new URL(req.url);
    const activityId = url.searchParams.get('activity_id') ?? '';
    const versionId = url.searchParams.get('version_id');
    const metaOnly = url.searchParams.get('meta') === '1';
    const joinCode = url.searchParams.get('join_code');

    // ---- 1b. CLASS META (anonymous) ---------------------------------------
    // Handled before the activity_id shape check: this branch has no
    // activity. join_code exists ONLY as a meta lookup — any other use of the
    // param is a malformed request, not a mode.
    if (joinCode !== null) {
      if (!metaOnly) {
        return cors.errorResponse(req, 400, 'join_code requires meta=1');
      }
      const code = joinCode.trim();
      if (!JOIN_CODE_RE.test(code)) {
        return cors.errorResponse(req, 400, 'join_code must be a class code');
      }
      const ip =
        req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
      // The SAME limiter instance as the activity meta branch — one anonymous
      // window per IP across both lookups (P3's liveness row fires it here).
      if (metaRateLimited(ip)) {
        return cors.errorResponse(req, 429, 'Too many requests');
      }
      const { data, error } = await db.classMeta(code);
      if (error) {
        console.error('[get-activity] class meta RPC error:', error);
        return cors.errorResponse(req, 500, 'Lookup failed');
      }
      // No row = unknown or deleted class — the DEFINITIVE negative DR-6's
      // pre-OAuth warning keys on (network failure above is the silent one).
      if (!data) return cors.errorResponse(req, 404, 'Not available');
      return cors.jsonResponse(
        req,
        // The wire-leak contract: the class NAME and nothing else, plus
        // `closed: true` for an archived class (0116, E-3 A-5), so the join
        // page says "closed" before sign-in, as join_class does after it.
        data.closed === true
          ? { api_version: API_VERSION, class_name: data.name, closed: true }
          : { api_version: API_VERSION, class_name: data.name },
        { headers: { 'Cache-Control': 'no-cache' } },
      );
    }

    if (!UUID_RE.test(activityId)) {
      return cors.errorResponse(req, 400, 'activity_id must be a UUID');
    }

    // ---- 1. META (anonymous) ----------------------------------------------
    if (metaOnly) {
      const ip =
        req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
      if (metaRateLimited(ip)) {
        return cors.errorResponse(req, 429, 'Too many requests');
      }
      const { data, error } = await db.publicMeta(activityId);
      if (error) {
        console.error('[get-activity] meta RPC error:', error);
        return cors.errorResponse(req, 500, 'Lookup failed');
      }
      if (!data) return cors.errorResponse(req, 404, 'Not available');
      return cors.jsonResponse(
        req,
        {
          api_version: API_VERSION,
          title: data.title,
          teacher_name: data.teacher_name,
        },
        { headers: { 'Cache-Control': 'no-cache' } },
      );
    }

    // ---- Auth (resolve, content and open) ------------------------------------------
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return cors.errorResponse(req, 401, 'Missing Authorization header');
    }

    const {
      data: current,
      error: rpcError,
      status: rpcHttpStatus,
    } = await db.publishedActivity(authHeader, activityId);
    if (rpcError) {
      // The RPC raises 'Not available' for missing/unpublished/deleted
      // activities; a bad/expired JWT is PostgREST's 401 (rpcStatus.ts).
      const failure = rpcFailure('get-activity', rpcError, rpcHttpStatus);
      return cors.errorResponse(req, failure.status, failure.message);
    }
    if (!current) return cors.errorResponse(req, 404, 'Not available');
    const row = current;

    const openMode = url.searchParams.get('open') === '1';

    // ---- 2. RESOLVE --------------------------------------------------------
    if (!versionId && !openMode) {
      return cors.jsonResponse(
        req,
        {
          api_version: API_VERSION,
          activity_id: activityId,
          version_id: row.version_id,
          version_num: row.version_num,
          title: row.title,
          // How this version's document is served right now (serveRev.ts): a
          // device copy is reused only when it was served under the same one.
          serve_rev: SERVE_REV,
        },
        { headers: { 'Cache-Control': 'no-cache' } },
      );
    }

    // ---- 4. OPEN: is the device's copy still the one we would serve? -------
    if (openMode) {
      if (versionId !== null) {
        return cors.errorResponse(req, 400, 'open=1 takes no version_id');
      }
      // Equality only: neither value is used for anything else, so a junk
      // value is simply "not current" and gets the document.
      if (
        url.searchParams.get('have_version') === row.version_id &&
        url.searchParams.get('have_rev') === SERVE_REV
      ) {
        return cors.jsonResponse(
          req,
          {
            api_version: API_VERSION,
            kind: 'unchanged',
            activity_id: activityId,
            version_id: row.version_id,
            version_num: row.version_num,
            title: row.title,
            serve_rev: SERVE_REV,
          },
          { headers: { 'Cache-Control': 'no-store' } },
        );
      }
    }

    // ---- 3. CONTENT (and OPEN's document) ----------------------------------
    // OPEN serves whatever is current, so it can never be stale; CONTENT names
    // a version and is checked against the current one.
    if (!openMode && !UUID_RE.test(versionId ?? '')) {
      return cors.errorResponse(req, 400, 'version_id must be a UUID');
    }
    if (!openMode && versionId !== row.version_id) {
      // Republished since resolve — the viewer re-resolves and refetches. 404
      // (not 409) so no stale-URL response is ever cacheable as content.
      return cors.errorResponse(req, 404, 'Not the current version', {
        code: 'stale_version',
        current_version_id: row.version_id,
      });
    }

    const servedVersionId = row.version_id;

    // Durable per-version cache (activity_version_reads, service-role only).
    let sanitized: SanitizedActivityDocument | null = null;
    const { data: cached, error: cacheErr } = await db.readCache(
      servedVersionId,
      SANITIZER_REV,
    );
    if (cacheErr) {
      // Cache read failure is non-fatal — fall through to the source of truth.
      console.error('[get-activity] cache read failed:', cacheErr);
    }
    if (cached) {
      sanitized = cached.content as SanitizedActivityDocument;
    }

    if (!sanitized) {
      const { data: version, error: vErr } = await db.readVersion(servedVersionId);
      if (vErr || !version) {
        console.error('[get-activity] version read failed:', vErr);
        return cors.errorResponse(req, 500, 'Version read failed');
      }
      let upgraded;
      try {
        upgraded = upgradeActivityDocument(version.content);
      } catch (err) {
        // The explicit failure state the failure-modes table promises — a
        // served 500 with a reason, never a mis-parsed document.
        console.error('[get-activity] upgrade failed:', err);
        const detail =
          err instanceof UpgradeError ? err.message : 'Upgrade failed';
        return cors.errorResponse(req, 500, 'Activity content cannot be served', {
          code: 'upgrade_failed',
          detail,
        });
      }
      sanitized = sanitizeActivityDocument(upgraded.doc);

      // ---- Analytics side-channel (S7) -----------------------------------
      // ORDER IS LOAD-BEARING: census FIRST, and the cache row is written only
      // if it succeeded (ruling S7-9).
      //
      // The cache row is what makes every later read a HIT — and a HIT does no
      // analytics work at all. So writing the cache row after a FAILED census
      // would strand this version with no census until the next SANITIZER_REV
      // bump, while every check on it aggregated as unattributed. Silent, and
      // permanent. Withholding the cache row instead means the next read is
      // another miss that retries both: the failure self-heals, and its only
      // cost is recomputing a document we already know how to recompute.
      //
      // The census itself is total (never throws — see UNKNOWN_CENSUS_KEY), so
      // what this ordering actually guards against is a transient DB failure,
      // which is exactly the kind that a retry fixes.
      let censusOk = true;
      try {
        const { error: censusErr } = await db.writeCensus(
          servedVersionId,
          censusOfDocument(upgraded.doc),
        );
        if (censusErr) {
          censusOk = false;
          console.error('[get-activity] census write failed:', censusErr);
        }
      } catch (err) {
        censusOk = false;
        console.error('[get-activity] census threw:', err);
      }

      if (censusOk) {
        const { error: upsertErr } = await db.upsertCache({
          version_id: servedVersionId,
          sanitizer_rev: SANITIZER_REV,
          schema_version: upgraded.doc.schemaVersion,
          content: sanitized,
        });
        if (upsertErr) {
          // Non-fatal: the response is already computed; the next request
          // retries.
          console.error('[get-activity] cache upsert failed:', upsertErr);
        } else {
          // This version is now cached under the CURRENT rev, so any row it
          // has under an older rev is dead weight nothing will ever read.
          const { error: gcErr } = await db.deleteStaleCache(
            servedVersionId,
            SANITIZER_REV,
          );
          if (gcErr) {
            console.error('[get-activity] stale-cache GC failed:', gcErr);
          }
        }
      }
    }

    const userId = jwtSub(authHeader) ?? 'anonymous';
    const baseSeed = serveSeed(servedVersionId, userId);

    // ---- The DoL (D65, DE-1) ----------------------------------------------
    // The form a student sees is decided HERE, from their own state read as
    // the caller: form 1 until attempt 1; form 1, FROZEN, until the retake
    // opens; form 2 after. The DoL section shuffles and draws with that
    // form's key; the grader recomputes the same (server/dol.ts).
    const dol = findDolSection(sanitized);
    let dolServed: DolServedState | null = null;
    if (dol) {
      const primary = dolPrimary(sanitized, dol.id);
      const { data: state, error: stateErr } = await db.dolState(authHeader, {
        activityId,
        versionId: servedVersionId,
        sectionId: dol.id,
        rubricPrimary: primary?.rubric === true,
      });
      if (stateErr || !state) {
        // Serving a guessed form could show form 2 a day early or hide a
        // student's recorded attempt; a retryable error is the honest answer.
        console.error('[get-activity] my_dol_state failed:', stateErr);
        return cors.errorResponse(req, 500, 'Could not load your check', { code: 'dol_state_failed' });
      }
      const allowance = dolAllowance(dol.dol);
      dolServed = {
        allowance,
        attempts: state.attempts,
        form: formToServe(allowance, state.attempts, state.retake_open),
        retakeOpen: state.retake_open,
        passed: state.passed,
        markFirst: primary?.rubric === true,
        practiceAvailable: state.practice_available === true,
      };
    }
    // serveSeed, imported (G1): the grading side recomputes this student's
    // arrangement from the SAME symbol — two spellings agreeing by luck was
    // the s2 retro's sharpest seam finding.
    let served = applyServeShuffles(
      sanitized,
      baseSeed,
      dol && dolServed ? { [dol.id]: dolSeedKey(baseSeed, dolServed.form) } : undefined,
    );

    // Seeded values (wishlist #6, D4): the cached artifact is the TEMPLATE
    // (meta passes through sanitize untouched, so its seedVars survive the
    // cache); this walk is what makes it a student's document, and it runs
    // beside the shuffle — per-request, outside SANITIZER_REV (R10). The
    // grader re-derives from the SAME serveSeed symbol.
    const seedVars =
      (served.meta as { seedVars?: SeedVar[] } | undefined)?.seedVars ?? [];
    // Every DoL document is per-student and time-varying (its form, its
    // retake state), so it is never cacheable either (DE-1b).
    const isSeeded = seedVars.length > 0 || dol !== null;
    if (isSeeded) {
      const values = seedVars.length > 0 ? deriveSeedValues(seedVars, baseSeed) : {};
      served = substituteBySection(
        served,
        values,
        dol && dolServed
          ? { id: dol.id, values: deriveDolValues(dol.dol, baseSeed, dolServed.form) }
          : undefined,
      );
      // R8 as built: the SPECS never reach a client — a list variable's
      // values enumerate candidate answers. Stripped here at serve time (the
      // cache needs them; the student does not), guarded by a response-bound
      // test rather than by this comment.
      const restMeta = { ...(served.meta as Record<string, unknown>) };
      delete restMeta.seedVars;
      served = { ...served, meta: restMeta } as typeof served;
      // DE-6: the DoL's seed table holds every answer value, and its skill
      // ids stay off the student wire — the section carries only the
      // student's DoL state.
      if (dol && dolServed) {
        const state = dolServed;
        served = {
          ...served,
          sections: served.sections.map((sec) =>
            (sec as { id?: string }).id === dol.id ? servedDol(sec as { dol?: unknown }, state) : sec,
          ),
        } as typeof served;
      }
    }

    return new Response(
      JSON.stringify({
        api_version: API_VERSION,
        ...(openMode ? { kind: 'document' } : {}),
        activity_id: activityId,
        version: {
          id: servedVersionId,
          num: row.version_num,
          schema_version: served.schemaVersion,
        },
        title: row.title,
        serve_rev: SERVE_REV,
        activity: served,
      }),
      {
        status: 200,
        headers: {
          ...cors.corsHeaders(req),
          'Content-Type': 'application/json',
          // Version-keyed URL → immutable. private: student content never lands
          // in shared caches. A republish changes the URL via resolve, so this
          // never needs to expire.
          //
          // EXCEPT seeded activities (R1): the URL is user-independent, so on
          // a SHARED browser profile an immutable cached response would hand
          // student B student A's numbers — and the server would grade B
          // against B's. no-store, unconditionally, for exactly those.
          //
          // And every OPEN response (O3): its URL is not version-keyed.
          'Cache-Control': isSeeded || openMode
            ? 'no-store'
            : 'private, max-age=31536000, immutable',
        },
      },
    );
  }

  // THE LAST LINE OF DEFENCE (2026-11-26). Anything that throws past the
  // handler's own catches used to leave through Deno.serve as a bare 500 with
  // NO CORS headers, which a browser reports as a network failure: the client
  // could not tell a server bug from being offline, and nothing was logged
  // under this function's name. Now it is a typed 500 the client can read.
  return async function handleGetActivityGuarded(req: Request): Promise<Response> {
    try {
      return await handleGetActivity(req);
    } catch (err) {
      console.error('[get-activity] unhandled error', err);
      return cors.errorResponse(req, 500, 'Could not load this activity', { code: 'internal' });
    }
  };
}
