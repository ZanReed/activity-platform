// =============================================================================
// store/persistence.ts — the persisted viewer shape (S3 ruling D9; S6 rulings
// S6-1 / S6-3)
// -----------------------------------------------------------------------------
// The runtime's STORAGE_SCHEMA_VERSION discipline, re-derived for the viewer
// BEFORE any persisted shape ships (rather than retrofitted at S6, which is
// exactly the bolt-on the old rule existed to prevent):
//
//   - Any incompatible change to `PersistedViewerState` (or anything nested in
//     it — responses, section status, pending/in-flight checks) BUMPS
//     `VIEWER_STORE_SCHEMA_VERSION`, AND ships a migration from every earlier
//     version in the same change. A blob holds unsent work: unchecked
//     answers, queued checks, the in-flight idempotency keys (S6-3) and photos
//     waiting to upload. A refused blob is overwritten by the student's next
//     keystroke, so "fresh state on a mismatch" would silently lose all of it
//     on every open device (review C10, 2026-12-01). The version-pin test in
//     viewer/tests/persistence.test.ts goes red on a bump until it is
//     rewritten around that migration.
//   - `hydrateViewerState` returns null on corruption, on a version it cannot
//     read, or on a foreign user — never a mis-read of incompatible data.
//   - A NEW response category is not a bump: `normalizePersisted` fills any
//     category a blob lacks (correspondences and photos were added that way),
//     so the rest of the viewer reads `responses` exactly as typed.
//
// WHY THIS IS STILL VERSION 1 AFTER S6 ADDED THREE FIELDS (ruling S6-1):
// nothing had ever WRITTEN a blob — the buffer that persists this shape ships
// in the same slice that added the fields. Bumping to 2 would pin a migration
// scenario that cannot occur and imply a v1 population that never existed.
// The gate itself is unchanged and load-bearing from here on.
//
// IDENTITY IS PART OF THE SHAPE, not just the storage key (ruling S6-1).
// School Chromebooks are shared hardware; the key scheme in buffer.ts scopes
// blobs per user, and this file refuses a foreign blob a second time on the
// way in. Two independent layers, because the failure they prevent — student B
// resuming student A's work under B's identity — is silent.
// =============================================================================

import {
  emptySectionResponses,
  type SectionResponses,
} from '../check/wire.js';
import type { SectionCheckResult } from '../check/wire.js';
import type { CheckErrorKind } from '../client/httpCheckService.js';

/** Bump on ANY incompatible persisted-shape change, with a migration in the
 * same change (header). Never bumped yet. */
export const VIEWER_STORE_SCHEMA_VERSION = 1;

export type SectionStatus =
  | { phase: 'unchecked' }
  | { phase: 'checking' }
  /**
   * The student pressed Check with no way to reach the server (TV3-A). DERIVED
   * from `pending` — never written on its own — so there is exactly one answer
   * to "is this section queued?" even after a reload rebuilds the UI.
   */
  | { phase: 'pending' }
  | {
      phase: 'checked';
      result: SectionCheckResult;
      /**
       * This check was queued, and the answers changed between queueing and
       * firing (ruling 2.2A). Drives "Checked your latest answers" so a student
       * who kept working during the outage isn't left wondering which version
       * of their work got graded.
       *
       * Deliberately NOT persisted: it explains a transition the student just
       * lived through, and a reload is a new context where it would read as
       * noise. Only `result` survives into the buffer.
       */
      answersChangedWhileQueued?: boolean;
    }
  | {
      phase: 'error';
      message: string;
      /** Which failure this was (S4 T8) — the one field a future retry
       * affordance decides from. (A `retryable` boolean used to ride along:
       * derived, copied, persisted, read by nothing — deleted 2026-08-06,
       * A15. Removing an optional field narrows the shape compatibly, so no
       * STORAGE version bump: old blobs carrying it still hydrate.) */
      kind?: CheckErrorKind;
    };

/**
 * A check the student asked for that could not be sent (ruling S6-2). It holds
 * INTENT, never a frozen request: when the queue fires it re-reads the
 * section's CURRENT values (2.2A), so answers edited during the outage are the
 * ones graded.
 *
 * `fingerprint` is what the responses looked like when the student pressed
 * Check. If it differs at fire time the UI shows "Checked your latest answers"
 * — the student gets told their later edits are what got graded, rather than
 * silently receiving a verdict on work they have since changed.
 */
export interface PendingCheck {
  fingerprint: string;
}

/**
 * The idempotency key of a check that was actually sent (ruling S6-3).
 *
 * THIS PERSISTS, AND THAT IS A DELIBERATE OVERTURN of the earlier in-memory-
 * only rule. The reasoning that made "never persist a key" look right assumed
 * a key only matters while a request is in flight in THIS tab. On a Chromebook
 * the common failure is: request sent → Wi-Fi drops → response lost → lid
 * closes. On reopen an in-memory key is gone, so the retry mints a new one and
 * the server records a SECOND attempt for one piece of student work. Persisting
 * the key makes that retry a replay (the server returns the stored result),
 * which is exactly what S4-B2's idempotency index was built for.
 *
 * The key is cleared on success, so a deliberate re-check still creates a new
 * attempt — only the failed-and-retried case collapses.
 */
export interface InFlightCheck {
  checkId: string;
  /** Responses as fired. Lets a replayed result be compared against current
   * values, so a stale-but-successful replay can still raise the 2.2A notice. */
  fingerprint: string;
}

export interface PersistedViewerState {
  schemaVersion: number;
  /** Whose work this is. Checked against the session on hydrate (S6-1). */
  userId: string;
  activityId: string;
  versionId: string;
  responses: SectionResponses;
  /** Only terminal 'checked' results persist — 'checking'/'error' are
   * transitional UI states that must never be resurrected from storage. */
  checked: Record<string, SectionCheckResult>;
  /** Section id → queued check intent (S6-2). */
  pending: Record<string, PendingCheck>;
  /** Section id → the key of a check already sent (S6-3). */
  inFlight: Record<string, InFlightCheck>;
}

export function emptyPersistedState(
  userId: string,
  activityId: string,
  versionId: string,
): PersistedViewerState {
  return {
    schemaVersion: VIEWER_STORE_SCHEMA_VERSION,
    userId,
    activityId,
    versionId,
    responses: emptySectionResponses(),
    checked: {},
    pending: {},
    inFlight: {},
  };
}

/**
 * Stable summary of a section's responses, used to detect "the student edited
 * their answers between queueing a check and it firing".
 *
 * Key order is sorted so an unchanged set of answers always fingerprints the
 * same, regardless of the order the student happened to fill them in — without
 * that, the drift notice would fire constantly and mean nothing.
 */
export function fingerprintResponses(responses: SectionResponses): string {
  // A photo fingerprints by its stable client `key` when it has one (slice
  // 2b): the uploader swapping a waiting photo's device id for the server's is
  // not the student changing their answer.
  const photos = Object.fromEntries(
    Object.entries(responses.photos).map(([id, refs]) => [id, refs.map((r) => r.key ?? r.id)]),
  );
  return JSON.stringify({ ...responses, photos }, (_key, value: unknown) => {
    if (
      typeof value === 'object' &&
      value !== null &&
      !Array.isArray(value)
    ) {
      const entries = Object.entries(value as Record<string, unknown>).sort(
        ([a], [b]) => (a < b ? -1 : a > b ? 1 : 0),
      );
      return Object.fromEntries(entries);
    }
    return value;
  });
}

export function serializeViewerState(state: PersistedViewerState): string {
  return JSON.stringify({ ...state, schemaVersion: VIEWER_STORE_SCHEMA_VERSION });
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * null on missing, corrupt, version-mismatched, or FOREIGN-USER input — the
 * caller starts fresh. Never widens: an unknown future version is a mismatch,
 * not a guess.
 *
 * `expectedUserId` is optional so the function stays pure and directly
 * testable, but every production caller passes it — the store does, and the
 * buffer's key scheme is the other half of the same guard.
 */
export function hydrateViewerState(
  raw: string | null | undefined,
  expectedUserId?: string,
): PersistedViewerState | null {
  if (!raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isPlainRecord(parsed)) return null;
  const candidate = parsed as Partial<PersistedViewerState>;
  if (candidate.schemaVersion !== VIEWER_STORE_SCHEMA_VERSION) return null;
  if (
    typeof candidate.userId !== 'string' ||
    candidate.userId.length === 0 ||
    typeof candidate.activityId !== 'string' ||
    typeof candidate.versionId !== 'string' ||
    !isPlainRecord(candidate.responses) ||
    !isPlainRecord(candidate.checked) ||
    !isPlainRecord(candidate.pending) ||
    !isPlainRecord(candidate.inFlight)
  ) {
    return null;
  }
  // The second identity layer (the storage key is the first). A blob that
  // belongs to someone else is never readable, even if it arrives under a key
  // that says otherwise.
  if (expectedUserId !== undefined && candidate.userId !== expectedUserId) {
    return null;
  }
  return normalizePersisted(candidate as PersistedViewerState);
}

/** Fill every response category the blob lacks (or holds as a non-record)
 * with an empty map. Blobs written before a category existed have none of it;
 * this is the one place that knows, so no read site guards a required map.
 * The server's `normalizeStoredResponses` does the same for stored rows.
 *
 * A key this build does not know is KEPT, and written back on the next save:
 * it is a category a newer build added, read here by a tab still running this
 * one (or after a rollback), and dropping it would lose that work. */
function normalizePersisted(state: PersistedViewerState): PersistedViewerState {
  const stored = state.responses as unknown as Record<string, unknown>;
  const filled = Object.fromEntries(
    Object.keys(emptySectionResponses()).map((category) => {
      const map = stored[category];
      return [category, isPlainRecord(map) ? map : {}];
    }),
  );
  const responses = { ...stored, ...filled } as unknown as SectionResponses;
  return { ...state, responses };
}
