// =============================================================================
// store/store.ts — the viewer store seam (S3; rulings 5A/D11/2.2A)
// -----------------------------------------------------------------------------
// Subscription-shaped (ruling 5A: fetch-on-load v1, Realtime later plugs into
// the same subscribe seam) and dependency-injected: the ONLY way grading
// enters is the `CheckService` port, so every component and the conformance
// factory run against the scriptable mock until S4's real client exists.
//
// Semantics pinned here (and by tests/store.test.ts):
//   - Responses are item-id-keyed maps (wire.ts).
//   - `checkSection` snapshots CURRENT values at fire time (ruling 2.2A) —
//     the request is built synchronously when the check fires, so later edits
//     never mutate an in-flight request.
//   - Section status is a small machine: unchecked → checking → checked,
//     with 'error' recoverable back through a re-check. Failures NEVER lose
//     responses (local-first posture; T7 adds the queued-offline layer).
//   - Re-check is allowed and re-scores everything in the section (parity
//     bundle, ruling 7.1A).
//   - serialize()/hydrate() go through persistence.ts and its
//     VIEWER_STORE_SCHEMA_VERSION gate (ruling D9).
//   - S6: the store is the SINGLE authority for idempotency keys and the
//     single source of truth for queued checks (rulings S6-3 / S6-8). The
//     buffer persists what serialize() emits; the queue executor (V2) reads
//     and clears `pending` here rather than keeping a list of its own — two
//     authorities over one fact is how a section ends up showing "pending" in
//     one place and "checked" in another.
// =============================================================================

import {
  CHECK_WIRE_VERSION,
  emptySectionResponses,
  type CheckRequest,
  type CheckService,
  type GraphWork,
  type PhotoRef,
  hasLocalPhotos,
  MAX_BATCH_SECTIONS,
  type ReleasedBlockFeedback,
  type SectionCheckResult,
  type SectionResponses,
} from '../check/wire.js';
import type { CheckErrorKind } from '../client/httpCheckService.js';
import {
  emptyPersistedState,
  fingerprintResponses,
  hydrateViewerState,
  serializeViewerState,
  type InFlightCheck,
  type PendingCheck,
  type PersistedViewerState,
  type SectionStatus,
} from './persistence.js';

/** Which response ids belong to a section — the container derives this from
 * the served document and passes it at check time (the store stays
 * document-shape-agnostic). */
export interface SectionItemIds {
  blanks?: string[];
  choices?: string[];
  matches?: string[];
  correspondences?: string[];
  orderings?: string[];
  freeText?: string[];
  graphs?: string[];
  /** photo_response block ids (wire v4). */
  photos?: string[];
  /**
   * The DoL form this page was served (D65; container/blockIndex.ts sets it
   * on the DoL section only). Sent with the check (`CheckRequest.form`), and
   * the marker that tells answers from an OLDER form apart from this one's —
   * a retake starts empty (DL-9: the first answer hidden).
   */
  dolForm?: number;
}

export interface ViewerStoreState {
  /** Whose work this is (S6-1). Written into every persisted blob and checked
   * on the way back in — the shared-Chromebook guard's in-state half. */
  userId: string;
  activityId: string;
  versionId: string;
  responses: SectionResponses;
  sections: Record<string, SectionStatus>;
  /**
   * Section id → queued check intent (S6-2/S6-8). Populated when a check can't
   * be sent and drained by the queue executor (V2); the derived 'pending' UI
   * phase reads it. Persisted, so a queued check survives a closed lid.
   */
  pending: Record<string, PendingCheck>;
  /**
   * Section id → the idempotency key of a check already sent (S6-3). Persisted
   * on purpose: see the InFlightCheck doc comment for why the earlier
   * in-memory-only rule was overturned.
   */
  inFlight: Record<string, InFlightCheck>;
  /**
   * Section id → gradable block ids that CRASHED before the last check of
   * that section, so the check under-covered (D12's recordable half, wired
   * by eng review D13). RUNTIME-ONLY — deliberately absent from serialize():
   * a crash roster describes THIS render of this tab, and persisting it
   * would resurrect a stale accusation after the crash is gone. Consumers
   * today: the route's error log; later, whatever the grading-UX era decides
   * an under-covered check should DO.
   */
  shortfalls: Record<string, string[]>;
  /**
   * Set once the server tells us a newer version of this activity exists
   * (ruling S4-T5). The check STILL SUCCEEDED — the student keeps working and
   * checking against the version they were served, because a mid-period
   * republish must never break a check in progress. This only drives a passive
   * banner offering a reload; nothing here reloads on its own, which would
   * throw away in-flight work.
   */
  newerVersionId?: string;
  /**
   * Block id → released teacher feedback (0034 G5). RUNTIME-ONLY, deliberately
   * absent from serialize(): it is server truth that the teacher can revise at
   * any moment (an edit to an already-released grade goes live immediately,
   * G4), so a persisted copy would show a student feedback their teacher had
   * already changed. It is also cheap — one RPC on open.
   *
   * Populated by loadReleasedFeedback(), which never throws and never blocks
   * the worksheet: an empty map is the honest state for "not graded yet",
   * "nothing released yet", and "the call failed" alike, and the student's
   * worksheet reads identically in all three (G14).
   */
  releasedFeedback: Record<string, ReleasedBlockFeedback>;
}

export interface ViewerStore {
  getState(): ViewerStoreState;
  subscribe(listener: () => void): () => void;

  setBlank(id: string, value: string): void;
  setChoices(blockId: string, choiceIds: string[]): void;
  setMatch(blockId: string, itemId: string, targetId: string | null): void;
  setCorrespondence(
    blockId: string,
    itemId: string,
    columnId: string,
    targetId: string | null,
  ): void;
  setOrdering(blockId: string, itemIds: string[]): void;
  setFreeText(blockId: string, text: string): void;
  /** Replace a graph-family block's work (wire v2). The component owns the
   * geometry; the store just holds it. */
  setGraphWork(blockId: string, work: GraphWork): void;
  /** Replace a photo block's list of photo ids (wire v4). */
  setPhotos(blockId: string, refs: readonly PhotoRef[]): void;
  /** A waiting photo uploaded: replace its device id with the server's. */
  swapPhoto(blockId: string, localId: string, serverId: string): void;

  /** One batched check for the section's CURRENT values (2.2A). Resolves when
   * the status transition has landed; never throws — failures surface as the
   * section's 'error' status. */
  checkSection(sectionId: string, items: SectionItemIds): Promise<void>;

  /**
   * D65: the page was served DoL form `items.dolForm`. If what the store holds
   * for that section (buffered answers, a checked result, a queued or
   * in-flight check) belongs to an EARLIER form, drop it: a retake starts with
   * empty inputs and no verdicts (DL-9). A no-op otherwise, so it is safe to
   * call on every render of the index.
   */
  startDolForm(sectionId: string, items: SectionItemIds): void;

  /**
   * Check a CHECK GROUP: every section since the previous checkpoint (R1).
   *
   * N RPCs, not one (ruling 3A) — `section_checks` is per-section and the
   * server's atomic unit is the section, so a group is a composition rather
   * than a new wire shape. They fire CONCURRENTLY: the synchronous prelude of
   * each `checkSection` runs before any await, so every member reaches
   * 'checking' in the same commit batch — which is what makes the `locked`
   * freeze happen at PRESS rather than at fire (OV#19).
   *
   * AMENDED 2026-12-07 (efficiency audit item 6, design B1–B7): when the check
   * service can batch, the READY members (two or more; no photo still
   * uploading, no DoL) go as ONE request, chunks of MAX_BATCH_SECTIONS, and
   * every result lands in one update. Each member still runs checkSection's
   * own before and after steps (fireSection / withCheckSuccess /
   * withCheckFailure), so keys, the queue and the fingerprint are unchanged,
   * and an older server ('unsupported') gets the same members singly, same
   * keys.
   *
   * Fires exactly the sections it is GIVEN. Retry passes only the unlanded
   * members (`groupStatus().unlanded`); a deliberate re-check in `free` mode
   * passes all of them and re-scores the whole group, which is what re-checking
   * has always meant (7.1A).
   *
   * Never throws — each member's failure surfaces as that section's status, and
   * the group's phase is DERIVED from them (container/checkGroups.ts). A member
   * that 429s mid-group therefore reads as 'partial', not as a failed group.
   */
  checkGroup(
    sectionIds: readonly string[],
    itemsBySection: Readonly<Record<string, SectionItemIds>>,
  ): Promise<void>;

  /** Record that a section's last check under-covered (crashed gradable
   * blocks sent no response). Runtime-only state — see ViewerStoreState. */
  recordShortfall(sectionId: string, crashedBlockIds: string[]): void;

  /**
   * Read released teacher feedback for this activity (0034 §E) into state.
   * NEVER throws and never rejects — the service degrades a failed read to an
   * empty result, and this resolves either way. Callers do not need to handle
   * failure, because there is no failure state to show a student: feedback
   * that could not be fetched is indistinguishable, on the page, from feedback
   * that was never released.
   */
  loadReleasedFeedback(): Promise<void>;

  /**
   * Forget a queued check without running it. The one caller today is the
   * queue executor, when the served document no longer contains the section
   * (a republish removed it) — firing blind would grade ids that don't exist.
   * V6's republish boot path is the other expected user.
   */
  dropPendingCheck(sectionId: string): void;

  /**
   * Bring back the student's OWN earlier checks for the named sections
   * (student-experience review S3; eng review D4, D7). Asks the check
   * service's restore mode, then merges ONLY into sections that are still
   * untouched when the answer arrives (`isSectionUntouched`, re-evaluated at
   * merge time): a section the student typed into, checked, or queued in the
   * meantime is never overwritten. Never creates a pending check or an
   * in-flight key, and never throws. 'nothing' covers "the service has no
   * restore" and "nothing came back that could be merged".
   */
  restoreSections(
    sectionIds: string[],
    itemsBySection: Readonly<Record<string, SectionItemIds>>,
  ): Promise<RestoreOutcome>;

  /** Persistence bridge (D9). hydrate() ignores payloads for a different
   * activity/version and version-mismatched blobs (null path). */
  serialize(): string;
  hydrate(raw: string | null | undefined): boolean;
}

export type RestoreOutcome = 'restored' | 'nothing' | 'failed' | 'unauthenticated';

/** A thrown error that says the session is gone (a CheckError of kind
 *  'unauthenticated', or the app read's tagged Error): Fable F4. */
export function isUnauthenticatedError(err: unknown): boolean {
  return (err as { kind?: unknown } | null)?.kind === 'unauthenticated';
}

export const RESPONSE_CATEGORIES = [
  'blanks',
  'choices',
  'matches',
  'correspondences',
  'orderings',
  'freeText',
  'graphs',
  'photos',
] as const satisfies ReadonlyArray<keyof SectionItemIds & keyof SectionResponses>;

/**
 * A section restore may fill (eng review D4, contract (1) as amended by D7):
 * no answer in any of its item ids, no check result, nothing queued, nothing
 * in flight. "Touched" is any of those, because each one is the student's own
 * newer work or intent, and the device copy wins section by section.
 */
export function isSectionUntouched(
  state: Pick<ViewerStoreState, 'responses' | 'sections' | 'pending' | 'inFlight'>,
  sectionId: string,
  items: SectionItemIds,
): boolean {
  const status = state.sections[sectionId];
  if (status !== undefined && status.phase !== 'unchecked') return false;
  if (state.pending[sectionId] !== undefined) return false;
  if (state.inFlight[sectionId] !== undefined) return false;
  for (const category of RESPONSE_CATEGORIES) {
    const answered = state.responses[category] as Record<string, unknown>;
    for (const id of items[category] ?? []) {
      if (answered[id] !== undefined) return false;
    }
  }
  return true;
}

export interface ViewerStoreOptions {
  /** The signed-in student. Required: a store that doesn't know whose work it
   * holds cannot enforce the shared-device guard. */
  userId: string;
  activityId: string;
  versionId: string;
  checkService: CheckService;
  /** Mints idempotency keys. Injected so tests are deterministic and so the
   * store never reaches for a global (crypto is absent in some runtimes). */
  newCheckId?: () => string;
}

function pick<T>(
  source: Record<string, T>,
  ids: string[] | undefined,
): Record<string, T> {
  const out: Record<string, T> = {};
  for (const id of ids ?? []) {
    const value = source[id];
    if (value !== undefined) out[id] = value;
  }
  return out;
}

export function createViewerStore(options: ViewerStoreOptions): ViewerStore {
  const { checkService } = options;
  // OVERTURNED 2026-08-02 (ruling S6-3). This used to be a module-local map,
  // documented as "deliberately NOT persisted" on the reasoning that a key
  // only matters while a request is in flight in this tab. That reasoning
  // missed the dominant Chromebook failure: request sent → Wi-Fi drops →
  // response lost → lid closes. With an in-memory key, reopening mints a fresh
  // one and the retry records a SECOND attempt for one piece of work. The key
  // now lives in state and therefore in the buffer, so that retry is a replay
  // against S4-B2's idempotency index. Cleared on success, so a deliberate
  // re-check still creates a new attempt.
  const newCheckId =
    options.newCheckId ??
    (() => {
      // A UUID: check-activity requires one since review B4 (2026-11-27) —
      // replay is keyed on (student, key) alone, so a key must never repeat.
      // crypto.randomUUID is in every browser the viewer supports and in Node;
      // the fallback (a v4 from Math.random) covers a test or SSR runtime
      // without it.
      const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
      if (typeof c?.randomUUID === 'function') return c.randomUUID();
      const hex = (n: number) =>
        Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join('');
      const variant = '89ab'[Math.floor(Math.random() * 4)];
      return `${hex(8)}-${hex(4)}-4${hex(3)}-${variant}${hex(3)}-${hex(12)}`;
    });
  let state: ViewerStoreState = {
    userId: options.userId,
    activityId: options.activityId,
    versionId: options.versionId,
    responses: emptySectionResponses(),
    sections: {},
    pending: {},
    inFlight: {},
    shortfalls: {},
    releasedFeedback: {},
  };
  const listeners = new Set<() => void>();

  function commit(next: ViewerStoreState): void {
    state = next;
    for (const listener of listeners) listener();
  }

  /**
   * Replace ONE answer map, keeping every other map — and every other entry in
   * this one — the same object (efficiency audit 2026-10 #5). This used to
   * structuredClone ALL responses on every keystroke, so every answer on the
   * page got a new identity and every block reading its own answer
   * re-rendered (tests/components/render-scope.test.tsx). Each setter below
   * builds a fresh value for the entry it changes; nothing is mutated in place.
   */
  function setResponse<K extends keyof SectionResponses>(
    category: K,
    write: (current: SectionResponses[K]) => SectionResponses[K],
  ): void {
    // Every category is present: a blob from before one existed is filled
    // at hydrate (persistence.ts, normalizePersisted).
    const current = state.responses[category];
    commit({ ...state, responses: { ...state.responses, [category]: write(current) } });
  }

  /** What a fired check carries from before its request to after it. */
  interface FiredCheck {
    request: CheckRequest;
    keyedResponses: SectionResponses;
    answersChangedWhileQueued: boolean;
  }

  /**
   * THE BEFORE-THE-REQUEST HALF OF A CHECK, shared by a single check and every
   * member of a batch (item 6): the key, the fire-time snapshot, the photo
   * wait, and the 'checking' + in-flight commit. Returns null when the section
   * joined the queue behind a photo still uploading (it never fires now).
   */
  function fireSection(sectionId: string, items: SectionItemIds): FiredCheck | null {
    // IDEMPOTENCY KEY LIFECYCLE (S4-B2). A key is minted when a check first
    // fires and KEPT until that check succeeds, so a retry after a lost
    // response replays the recorded attempt instead of minting a second one.
    // Once a check succeeds the key is cleared, so a deliberate RE-check gets
    // a fresh key — which is correct: re-checking is meant to create a new
    // attempt, and only the failed-and-retried case should collapse.
    //
    // Without this, the 3-4 s cold start measured on Edge is enough for a
    // student to give up and press Check again, and the teacher would see two
    // attempts for one piece of work.
    const idempotencyKey = state.inFlight[sectionId]?.checkId ?? newCheckId();

    // Fire-time snapshot (2.2A): built synchronously from CURRENT values.
    const firedResponses: SectionResponses = {
      blanks: pick(state.responses.blanks, items.blanks),
      choices: pick(state.responses.choices, items.choices),
      matches: pick(state.responses.matches, items.matches),
      correspondences: pick(
        state.responses.correspondences,
        items.correspondences,
      ),
      orderings: pick(state.responses.orderings, items.orderings),
      freeText: pick(state.responses.freeText, items.freeText),
      graphs: pick(state.responses.graphs, items.graphs),
      // Ids only: `local` and `key` are the device's business.
      photos: Object.fromEntries(
        Object.entries(pick(state.responses.photos, items.photos)).map(([id, refs]) => [
          id,
          refs.map((r) => ({ id: r.id })),
        ]),
      ),
    };
    // A PHOTO STILL WAITING TO UPLOAD IS A DELAY, LIKE OFFLINE (slice 2b).
    // The check never goes without it: on a locked, quiz or DoL section a
    // photo that missed its check could never be handed in. The check joins
    // the queue exactly as an offline one does, and the queue fires it once
    // the uploader has swapped every waiting photo for a server id. The
    // fingerprint is taken from the full refs (by `key`), so the swap is not
    // read as the student changing their answer.
    // The answers as the drift check compares them: photos with their keys.
    const keyedResponses: SectionResponses = {
      ...firedResponses,
      photos: pick(state.responses.photos, items.photos),
    };
    if (hasLocalPhotos(state.responses.photos, items.photos)) {
      commit({
        ...state,
        sections: { ...state.sections, [sectionId]: { phase: 'pending' } },
        pending: {
          ...state.pending,
          [sectionId]: state.pending[sectionId] ?? {
            fingerprint: fingerprintResponses(keyedResponses),
          },
        },
      });
      return null;
    }

    const request: CheckRequest = {
      wireVersion: CHECK_WIRE_VERSION,
      activityId: state.activityId,
      versionId: state.versionId,
      sectionId,
      idempotencyKey,
      responses: firedResponses,
      ...(items.dolForm !== undefined ? { form: items.dolForm } : {}),
    };
    // The key and what it was fired against are recorded BEFORE the await:
    // if the tab dies mid-request, the buffer already holds enough to make
    // the next attempt a replay rather than a second attempt.
    commit({
      ...state,
      sections: { ...state.sections, [sectionId]: { phase: 'checking' } },
      inFlight: {
        ...state.inFlight,
        [sectionId]: {
          checkId: idempotencyKey,
          fingerprint: fingerprintResponses(keyedResponses),
        },
      },
    });
    // Was this section waiting in the queue? If so, compare what we are
    // about to send against what the student had when they pressed Check —
    // that difference is the whole basis of the 2.2A notice.
    const queued = state.pending[sectionId];
    const answersChangedWhileQueued =
      queued !== undefined &&
      queued.fingerprint !== fingerprintResponses(keyedResponses);
    return { request, keyedResponses, answersChangedWhileQueued };
  }

  /** The state after a check of this section SUCCEEDED (pure: the caller
   *  commits, once per check or once per batch). */
  function withCheckSuccess(
    s: ViewerStoreState,
    sectionId: string,
    result: SectionCheckResult,
    fired: FiredCheck,
  ): ViewerStoreState {
    const { answersChangedWhileQueued } = fired;
    const remainingInFlight = { ...s.inFlight };
    delete remainingInFlight[sectionId];
    const remainingPending = { ...s.pending };
    delete remainingPending[sectionId];
    // The stale-version advisory rides the successful response; it never
    // turns a good check into a failure.
    const advisory = (result as { currentVersionId?: string })
      .currentVersionId;
    return {
      ...s,
      ...(advisory && advisory !== s.versionId
        ? { newerVersionId: advisory }
        : {}),
      sections: {
        ...s.sections,
        [sectionId]: {
          phase: 'checked',
          result,
          ...(answersChangedWhileQueued
            ? { answersChangedWhileQueued: true }
            : {}),
        },
      },
      // Success clears the key: the next Check is a NEW attempt, which is
      // what re-checking means. Only the failed-and-retried case collapses.
      inFlight: remainingInFlight,
      // ...and it leaves the queue: this check happened.
      pending: remainingPending,
    };
  }

  /** The state after a check of this section FAILED (pure, like the above). */
  function withCheckFailure(
    s: ViewerStoreState,
    sectionId: string,
    err: unknown,
    fired: FiredCheck,
  ): ViewerStoreState {
    const { keyedResponses } = fired;
    // Responses are untouched — only the section status records the
    // failure (2.1A "Couldn't check — try again", non-blaming). The key is
    // deliberately NOT cleared: the next attempt is a retry of this check.
    const kind = (err as { kind?: CheckErrorKind }).kind;
    if (!kind) {
      // An untyped failure is not a check outcome — it is a BUG in the
      // service or the store, and this catch is about to dress it up as a
      // friendly "couldn't check". Log it so it stays findable; without
      // this, a TypeError in the client is indistinguishable from the
      // server being down. (Learned the hard way: a missing import in a
      // test surfaced only as "the banner didn't render".)
      console.error('[viewer] check failed with an untyped error', err);
    }

    // OFFLINE IS NOT A FAILURE, IT IS A DELAY (TV3-A). The request never
    // reached the server, so there is nothing to report and nothing for
    // the student to fix — the check joins the queue and fires on its own
    // when the network returns. Every other failure IS a failure the
    // student should see, with the 2.1A retry affordance.
    //
    // The fingerprint recorded here is what they had WHEN THEY PRESSED
    // CHECK. It is not re-taken later: the whole point is to notice that
    // the answers moved between then and the eventual fire.
    if (kind === 'offline') {
      return {
        ...s,
        sections: { ...s.sections, [sectionId]: { phase: 'pending' } },
        pending: {
          ...s.pending,
          [sectionId]:
            s.pending[sectionId] ??
            { fingerprint: fingerprintResponses(keyedResponses) },
        },
      };
    }

    // B4: the server refused the KEY itself (a key minted before the
    // server required UUIDs, persisted mid-flight). Keeping it would make
    // every later Check of this section resend it and fail the same way,
    // across reloads; dropping it lets the next Check mint a fresh one.
    const refusedKey = (err as { code?: string }).code === 'bad_idempotency_key';
    return {
      ...s,
      sections: {
        ...s.sections,
        [sectionId]: {
          phase: 'error',
          message: err instanceof Error ? err.message : 'Check failed',
          ...(kind ? { kind } : {}),
        },
      },
      ...(refusedKey
        ? {
            inFlight: (() => {
              const next = { ...s.inFlight };
              delete next[sectionId];
              return next;
            })(),
          }
        : {}),
      // A reachable-but-failing server means this check is NOT queued:
      // retrying forever against a 500 would spin, and 2.1A gives the
      // student an explicit Retry instead. Dropping the queue entry is how
      // a section stops claiming it will check itself later.
      pending: (() => {
        const next = { ...s.pending };
        delete next[sectionId];
        return next;
      })(),
    };
  }

  /** A check of these items may have made released feedback stale. */
  function touchesReleasedFeedback(items: SectionItemIds): boolean {
    // Released feedback carries the server's `stale` flag: the graded
    // answer (text, or the ordered photo ids) compared with the LATEST check's.
    // A re-check that sent an answer with feedback on it can change that, so
    // read it again (one RPC, and only then). Without this the card kept
    // "Reviewed" and dropped its "you've revised" note until a reload (playtest
    // sweep 2026-11-12). Photos too (0096, MS-18).
    return [...(items.freeText ?? []), ...(items.photos ?? [])].some((id) => state.releasedFeedback[id]);
  }

  // Named rather than returned inline so `checkGroup` can compose
  // `checkSection` without `this` — a destructured `const { checkGroup } =
  // store` would otherwise lose its receiver and throw.
  const store: ViewerStore = {
    getState: () => state,

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    setBlank(id, value) {
      setResponse('blanks', (m) => ({ ...m, [id]: value }));
    },
    setChoices(blockId, choiceIds) {
      setResponse('choices', (m) => ({ ...m, [blockId]: [...choiceIds] }));
    },
    setMatch(blockId, itemId, targetId) {
      setResponse('matches', (m) => {
        const placed = { ...(m[blockId] ?? {}) };
        if (targetId === null) delete placed[itemId];
        else placed[itemId] = targetId;
        return { ...m, [blockId]: placed };
      });
    },
    setCorrespondence(blockId, itemId, columnId, targetId) {
      setResponse('correspondences', (m) => {
        const block = { ...(m[blockId] ?? {}) };
        const row = { ...(block[itemId] ?? {}) };
        if (targetId === null) delete row[columnId];
        else row[columnId] = targetId;
        if (Object.keys(row).length === 0) delete block[itemId];
        else block[itemId] = row;
        return { ...m, [blockId]: block };
      });
    },
    setOrdering(blockId, itemIds) {
      setResponse('orderings', (m) => ({ ...m, [blockId]: [...itemIds] }));
    },
    setFreeText(blockId, text) {
      setResponse('freeText', (m) => ({ ...m, [blockId]: text }));
    },
    setPhotos(blockId, refs) {
      // In the student's order. An empty list is removed rather than kept, so
      // "no photo" and "never touched" read the same everywhere (restore's
      // untouched test, the fingerprint, the check payload). The client-only
      // `local` and `key` survive here; the fire-time snapshot strips them.
      setResponse('photos', (m) => {
        const next = { ...m };
        if (refs.length === 0) delete next[blockId];
        else
          next[blockId] = refs.map((r) => ({
            id: r.id,
            ...(r.local ? { local: true } : {}),
            ...(r.key ? { key: r.key } : {}),
          }));
        return next;
      });
    },
    swapPhoto(blockId, localId, serverId) {
      // The uploader's one write: a waiting photo is now in Storage. A ref the
      // student removed meanwhile is simply not found, and nothing changes.
      const refs = state.responses.photos[blockId];
      if (!refs?.some((r) => r.id === localId && r.local)) return;
      setResponse('photos', (m) => ({
        ...m,
        [blockId]: (m[blockId] ?? []).map((r) =>
          r.id === localId && r.local ? { id: serverId, key: r.key ?? localId } : r,
        ),
      }));
    },
    setGraphWork(blockId, work) {
      // Cloned on the way IN: the caller's widget keeps its own object.
      setResponse('graphs', (m) => ({ ...m, [blockId]: structuredClone(work) }));
    },

    async checkSection(sectionId, items) {
      const fired = fireSection(sectionId, items);
      if (!fired) return;
      let result: SectionCheckResult;
      try {
        result = await checkService.checkSection(fired.request);
      } catch (err) {
        commit(withCheckFailure(state, sectionId, err, fired));
        return;
      }
      commit(withCheckSuccess(state, sectionId, result, fired));
      if (touchesReleasedFeedback(items)) void store.loadReleasedFeedback();
    },

    startDolForm(sectionId, items) {
      const form = items.dolForm;
      if (form === undefined) return;
      const status = state.sections[sectionId];
      const done = status?.phase === 'checked' ? status.result.dol?.attempts : undefined;
      // The section holds an EARLIER form's work exactly when its checked
      // result records fewer attempts than this form's number. (A check still
      // queued is left alone: it is sent with this page's form, and
      // record_check refuses it if that is not the student's next attempt.)
      if (done === undefined || done >= form) return;
      const responses = { ...state.responses };
      for (const category of RESPONSE_CATEGORIES) {
        const ids = items[category] ?? [];
        if (ids.length === 0) continue;
        const next = { ...(responses[category] as Record<string, unknown>) };
        for (const id of ids) delete next[id];
        (responses as Record<string, unknown>)[category] = next;
      }
      const sections = { ...state.sections };
      delete sections[sectionId];
      const pending = { ...state.pending };
      delete pending[sectionId];
      const inFlight = { ...state.inFlight };
      delete inFlight[sectionId];
      commit({ ...state, responses, sections, pending, inFlight });
    },

    async checkGroup(sectionIds, itemsBySection) {
      // ONE REQUEST FOR THE GROUP (efficiency audit item 6; design B1–B7,
      // docs/design/one-request-open-and-check.md). Every member goes through
      // the SAME before and after steps a single check does (fireSection,
      // withCheckSuccess / withCheckFailure), so idempotency keys, the offline
      // queue, the 2.2A fingerprint and the shortfall roster behave exactly as
      // for a section checked alone. Only the request is shared.
      //
      // Sorted first, exactly as checkSection would one by one: a member whose
      // photo is still uploading joins the queue (never fired now — on a
      // locked section a photo that missed its check could never be handed
      // in). A DoL member (only ever a group of its own, DE-2) and any group
      // the service cannot batch go as single checks, as before.
      const batchable = !!checkService.checkSections &&
        !sectionIds.some((id) => itemsBySection[id]?.dolForm !== undefined);
      // NOTHING IS AWAITED before every member has its status (OV#19): each
      // checkSection / fireSection below commits synchronously before its own
      // first await, so a `locked` group freezes at PRESS, as it always has.
      const ready: string[] = [];
      const queued: Promise<void>[] = [];
      for (const id of sectionIds) {
        if (hasLocalPhotos(state.responses.photos, itemsBySection[id]?.photos)) {
          queued.push(store.checkSection(id, itemsBySection[id] ?? {}));
        } else {
          ready.push(id);
        }
      }
      if (!batchable || ready.length < 2) {
        // checkSection never rejects, so this never rejects either.
        await Promise.all([...queued, ...ready.map((id) => store.checkSection(id, itemsBySection[id] ?? {}))]);
        return;
      }

      // Chunks of MAX_BATCH_SECTIONS (B4); a lone leftover goes singly.
      const chunks: string[][] = [];
      for (let i = 0; i < ready.length; i += MAX_BATCH_SECTIONS) {
        chunks.push(ready.slice(i, i + MAX_BATCH_SECTIONS));
      }
      await Promise.all([
        ...queued,
        ...chunks.map(async (chunk) => {
          if (chunk.length < 2) {
            await Promise.all(chunk.map((id) => store.checkSection(id, itemsBySection[id] ?? {})));
            return;
          }
          const fired = new Map<string, FiredCheck>();
          for (const id of chunk) {
            const f = fireSection(id, itemsBySection[id] ?? {});
            if (f) fired.set(id, f);
          }
          const members = [...fired.keys()];
          type Outcome = { sectionId: string; result: SectionCheckResult } | { sectionId: string; error: unknown };
          // The SAME requests singly — the answers fired at PRESS, the same
          // keys — for an older server ('unsupported', B5/B6) or a chunk that
          // shrank below two (a member queued behind a photo meanwhile).
          const singly = (): Promise<Outcome[]> =>
            Promise.all(
              members.map(async (id): Promise<Outcome> => {
                try {
                  return { sectionId: id, result: await checkService.checkSection(fired.get(id)!.request) };
                } catch (error) {
                  return { sectionId: id, error };
                }
              }),
            );
          let outcomes: Outcome[];
          if (members.length < 2) {
            outcomes = await singly();
          } else {
            try {
              const outcome = await checkService.checkSections!({
                wireVersion: CHECK_WIRE_VERSION,
                mode: 'batch',
                activityId: state.activityId,
                versionId: state.versionId,
                checks: members.map((id) => {
                  const r = fired.get(id)!.request;
                  return { sectionId: id, idempotencyKey: r.idempotencyKey!, responses: r.responses };
                }),
              });
              outcomes = outcome.kind === 'unsupported' ? await singly() : outcome.results;
            } catch (err) {
              // A whole-request failure (offline, signed out, …): every member
              // takes it.
              outcomes = members.map((id) => ({ sectionId: id, error: err }));
            }
          }
          // Every result in ONE update: the group never shows half-landed
          // states in between (OV#14's group-scoped reveal reads the whole).
          let next = state;
          let feedbackTouched = false;
          const answered = new Set<string>();
          for (const r of outcomes) {
            const f = fired.get(r.sectionId);
            if (!f || answered.has(r.sectionId)) continue;
            answered.add(r.sectionId);
            if ('result' in r) {
              next = withCheckSuccess(next, r.sectionId, r.result, f);
              if (touchesReleasedFeedback(itemsBySection[r.sectionId] ?? {})) feedbackTouched = true;
            } else {
              next = withCheckFailure(next, r.sectionId, r.error, f);
            }
          }
          // A member the server did not answer for is a failure we can see,
          // never a section stuck in 'checking'.
          for (const id of members) {
            if (!answered.has(id)) {
              next = withCheckFailure(
                next,
                id,
                Object.assign(new Error('The server did not answer for this part.'), { kind: 'unknown' }),
                fired.get(id)!,
              );
            }
          }
          commit(next);
          if (feedbackTouched) void store.loadReleasedFeedback();
        }),
      ]);
    },

    recordShortfall(sectionId, crashedBlockIds) {
      commit({
        ...state,
        shortfalls: { ...state.shortfalls, [sectionId]: [...crashedBlockIds] },
      });
    },

    async loadReleasedFeedback() {
      // The try/catch is belt-and-suspenders: httpCheckService already degrades
      // a failed read to an empty result (G14), and the mock cannot fail. This
      // catch exists so a THIRD implementation of the port — a future realtime
      // source, a test double someone writes in a hurry — cannot reintroduce a
      // throw on the student's read path by forgetting the contract.
      let result;
      try {
        result = await options.checkService.fetchReleasedFeedback(state.activityId);
      } catch {
        return;
      }
      if (!result?.blocks) return;
      commit({ ...state, releasedFeedback: { ...result.blocks } });
    },

    async restoreSections(sectionIds, itemsBySection) {
      const restore = options.checkService.restoreChecked;
      if (!restore || sectionIds.length === 0) return 'nothing';
      let result;
      try {
        result = await restore.call(options.checkService, {
          wireVersion: CHECK_WIRE_VERSION,
          mode: 'restore',
          activityId: state.activityId,
          versionId: state.versionId,
          sectionIds,
        });
      } catch (err) {
        return isUnauthenticatedError(err) ? 'unauthenticated' : 'failed';
      }
      if (!result || result.wireVersion !== CHECK_WIRE_VERSION) return 'failed';

      // Merge against the state AS IT IS NOW, not as it was when the request
      // left: the student may have typed while it was out (D4).
      const responses = structuredClone(state.responses);
      const sections = { ...state.sections };
      let merged = 0;
      for (const restored of result.sections ?? []) {
        if (!sectionIds.includes(restored.sectionId)) continue;
        const items = itemsBySection[restored.sectionId];
        if (!items || !isSectionUntouched(state, restored.sectionId, items)) continue;
        // D65: an attempt of an EARLIER DoL form never fills this form's
        // inputs (DL-9) — the retake starts empty.
        const doneAttempts = restored.result.dol?.attempts;
        if (items.dolForm !== undefined && doneAttempts !== undefined && doneAttempts < items.dolForm) continue;
        // Only ids this document declares for this section: a stored row can
        // never smuggle an answer into another section's input.
        for (const category of RESPONSE_CATEGORIES) {
          const from = (restored.responses?.[category] ?? {}) as Record<string, unknown>;
          const into = responses[category] as Record<string, unknown>;
          for (const id of items[category] ?? []) {
            if (from[id] !== undefined) into[id] = structuredClone(from[id]);
          }
          (responses as unknown as Record<string, unknown>)[category] = into;
        }
        sections[restored.sectionId] = { phase: 'checked', result: restored.result };
        merged += 1;
      }
      if (merged === 0) return 'nothing';
      commit({ ...state, responses, sections });
      return 'restored';
    },

    dropPendingCheck(sectionId) {
      if (state.pending[sectionId] === undefined) return;
      const pending = { ...state.pending };
      delete pending[sectionId];
      const sections = { ...state.sections };
      // The derived phase goes with it — a section that is no longer queued
      // must stop saying it will check itself later.
      if (sections[sectionId]?.phase === 'pending') delete sections[sectionId];
      commit({ ...state, pending, sections });
    },

    serialize() {
      const persisted: PersistedViewerState = {
        ...emptyPersistedState(state.userId, state.activityId, state.versionId),
        responses: structuredClone(state.responses),
        checked: Object.fromEntries(
          Object.entries(state.sections).flatMap(([id, status]) =>
            status.phase === 'checked' ? [[id, status.result]] : [],
          ),
        ),
        pending: structuredClone(state.pending),
        inFlight: structuredClone(state.inFlight),
      };
      return serializeViewerState(persisted);
    },

    hydrate(raw) {
      // The user check happens inside hydrateViewerState — passing the id here
      // means a foreign blob is refused even if it somehow arrived under this
      // user's key (the key scheme is the other, independent layer).
      const persisted = hydrateViewerState(raw, state.userId);
      if (!persisted) return false;
      // A blob from another activity or version never hydrates — a republish
      // means fresh state (the version-keyed content changed under it). The
      // queue's boot path (V6) handles the republish case deliberately, by
      // deciding which version to RENDER; it never smuggles old responses into
      // a new version's store, where the block ids wouldn't match anyway.
      if (
        persisted.activityId !== state.activityId ||
        persisted.versionId !== state.versionId
      ) {
        return false;
      }
      // The 'pending' phase is DERIVED, so it has to be rebuilt here rather
      // than persisted as its own field. Order matters: a section that was
      // queued outranks a stale 'checked' result from an earlier check,
      // because the queued fire is the one the student is still waiting on.
      const sections: Record<string, SectionStatus> = Object.fromEntries(
        Object.entries(persisted.checked).map(([id, result]) => [
          id,
          { phase: 'checked', result } as SectionStatus,
        ]),
      );
      for (const sectionId of Object.keys(persisted.pending)) {
        sections[sectionId] = { phase: 'pending' };
      }
      commit({
        ...state,
        responses: structuredClone(persisted.responses),
        sections,
        pending: structuredClone(persisted.pending),
        inFlight: structuredClone(persisted.inFlight),
      });
      return true;
    },
  };
  return store;
}
