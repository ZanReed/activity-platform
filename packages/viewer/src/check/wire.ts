// =============================================================================
// check/wire.ts — the section-check wire contract (S3 ruling D11; freezes R1)
// -----------------------------------------------------------------------------
// THE contract-freeze artifact between lane B (viewer, S3) and lane A (grading
// RPC, S4). The viewer's store calls a `CheckService`; S3 ships the scriptable
// mock (./mock.ts), S4 ships the real implementation — BOTH import these types
// from HERE. If S4 needs a different shape, it changes this file and the
// compiler surfaces every affected consumer; the mock can never silently
// become its own divergent spec.
//
// Ruled semantics this file encodes:
//   - Responses are ITEM-ID-KEYED, never positional (ruling R1): `ordering`
//     and `matching` are served permuted per student (serve-time shuffle; the
//     authored order IS the answer key), so a positional wire would grade
//     exactly the shuffled blocks wrong. Ids come from the sanitized document.
//   - Response categories are PARALLEL MAPS, mirroring the submission wire's
//     standing rule ("don't widen answer to a union — a new category gets its
//     own map").
//   - Check granularity is the SECTION (ruling P2A: one batched RPC per
//     section check, atomic).
//   - The result carries SOLUTIONS: the sanitizer strips `solution` from the
//     served document, and the server reveals it only after a section check
//     (Q2B / family-spec rule 4). Without this channel the unlock could never
//     happen — the client does not have the content.
//   - `recorded`-family items get verdict 'recorded' (never correct/incorrect
//     — family-spec: a student must not read auto-grading into a captured
//     free-text answer). Released teacher feedback arrives via
//     `fetchReleasedFeedback` (the get-feedback precedent), NOT via check.
//
// v2 (V9) adds `graphs`, the geometric-input category shared by
// interactive_graph / number_line / data_plot. Designed WITH the kit-backed
// exemplar rather than ahead of it, and deliberately NOT a copy of the old
// submission wire's GraphResponse: that shape carries `correct` (and
// `earned`/`total`), computed client-side in the published page because the
// answer key was baked into the HTML. Under Q2B the client has no answer key
// and no opinion about correctness, so the student→server direction carries
// WORK ONLY. Verdicts travel the other way, in CheckItemResult.
// =============================================================================

import type {
  SanitizedActivityDocument,
  SanitizedInlineNode,
} from '../sanitize/sanitized-types.js';

/** Bump on any incompatible change to the request/result shapes. S4's RPC
 * must accept the version it was built against — the mock and the store stamp
 * it into every request. */
// v2 → v3 (correspondence, wishlist #4): adds the `correspondences` response
// map. Exact-match versioning (no tolerance window): a v2 client against a v3
// server gets the version-mismatch refusal and its "refresh to continue" copy.
// v3 → v4 (media submissions slice 2, media-submissions.md §3.2): adds the
// `photos` map. Same exact-match rule: the push of a v4 app and the deploy of a
// v4 check-activity happen together, outside NZ and US school hours (T7), and
// an open v3 page gets "refresh to continue" on its next check (MS-21).
export const CHECK_WIRE_VERSION = 4;

// ---- Responses (student → server) ------------------------------------------

/** Item-id-keyed response maps for one section. Every key is an id from the
 * SERVED (sanitized) document; values are the student's current input at
 * check time (ruling 2.2A: checks grade CURRENT values at fire time). */
export interface SectionResponses {
  /** blank id (or in-equation gap id, `g`+hex) → typed value. Math blanks
   * store the ascii-math mirror form (MA-D3) — same as today's wire. */
  blanks: Record<string, string>;
  /** multiple_choice block id → selected choice id(s). */
  choices: Record<string, string[]>;
  /** matching block id → { item id → target id } for placed pairs. */
  matches: Record<string, Record<string, string>>;
  /** correspondence block id → { item id → { column id → target id } } for
   * docked cells (wire v3). WORK ONLY, like every map here — earned/total
   * never travel client → server. */
  correspondences: Record<
    string,
    Record<string, Record<string, string>>
  >;
  /** ordering block id → item ids in the student's arrangement. NEVER
   * positions: the served order differs per student. */
  orderings: Record<string, string[]>;
  /** free-text block id (self_explanation / short_answer / essay) → text. */
  freeText: Record<string, string>;
  /** graph-family block id → the student's geometric work (wire v2). */
  graphs: Record<string, GraphWork>;
  /** photo_response block id → the photos the student added, in their order
   * (wire v4). IDS ONLY: the server builds the object key from the check's own
   * activity, the caller's uid and the id, so a ref cannot point at another
   * student's or another activity's photo. A blob saved before v4 has none;
   * the viewer fills it at hydrate (store/persistence.ts), the server at parse. */
  photos: Record<string, PhotoRef[]>;
}

/** One photo on the wire. `removed` is written by the SERVER only (0094's
 * trigger), on a ref whose photo retention has already deleted; a client never
 * sends it, and the handler drops anything but `id`.
 *
 * `local` and `key` are CLIENT-ONLY (slice 2b) and never leave the device: the
 * store's fire-time snapshot sends `{ id }` alone. A `local` ref's id is the
 * device's own id for a photo still waiting to upload (its JPEG is in the
 * photo store); the uploader swaps it for the server's id. `key` is stable
 * across that swap, so the queued-check fingerprint does not read an upload as
 * the student changing their answer. */
export interface PhotoRef {
  id: string;
  removed?: boolean;
  local?: boolean;
  key?: string;
}

/** Whether any of a section's photo questions still holds a photo waiting to
 *  upload. A check never fires while one does (slice 2b). */
export function hasLocalPhotos(
  photos: SectionResponses['photos'],
  blockIds: readonly string[] | undefined,
): boolean {
  return (blockIds ?? []).some((id) => (photos[id] ?? []).some((r) => r.local === true));
}

/** What a student built on a graphing surface. Mirrors the geometry the old
 * submission wire stored, MINUS every grading field — see the v2 note above.
 * One shape across the three graph-family blocks (a number line is a 1-D graph
 * and a data plot is a categorical one), because the server dispatches on the
 * served block's interaction type, which it already knows. */
export interface GraphWork {
  /** The served interaction type ('plot_point', 'build_histogram', …) — lets
   * the grader validate that the work matches the question it was served. */
  interaction: string;
  /** Every point/handle the student placed, in graph units. 1-D surfaces use
   * [x, 0]; categorical plots use [binIndex, height]. */
  points: [number, number][];
  /** The student chose "cannot be graphed" (blocks with allowNoSolution).
   * `points` may legitimately be empty when this is true. */
  noSolution?: boolean;
  /** Domain-restricted curves (rays, segments, intervals): endpoint positions
   * and their open/closed styles. */
  domain?: {
    minX?: number;
    minStyle?: 'open' | 'closed';
    maxX?: number;
    maxStyle?: 'open' | 'closed';
  };
  /** Per-object work for multi-object questions (inequality systems, "graph
   * both lines"). Absent for single-object questions. */
  parts?: Array<{
    points?: [number, number][];
    strict?: boolean;
    side?: string;
  }>;
  /** plot_ray / plot_segment: the shape the student chose. ADDITIVE (S4) —
   * added when server-side grading revealed that the two linear-piece
   * interactions were sending geometry the grader could not score. The kit has
   * always produced it (`GraphResponseData.shape`); the check wire simply
   * dropped it, because the wire was designed against the point/curve
   * interactions where it doesn't exist.
   *
   * Absent means NOT CHOSEN, which the grader must treat as unanswered rather
   * than defaulting — "the student didn't pick a direction" and "the student
   * picked the wrong direction" are different marks. */
  shape?: 'ray_positive' | 'ray_negative' | 'segment';
  /** transform_curve: the typed equation, as the math field's ascii-math
   * mirror (the MA-D3 precedent — the server parses it with the shared
   * formula parser). ADDITIVE (the `shape` rule): absent means the typed
   * channel is unanswered, never a default. */
  equation?: string;
  /** transform_curve: true once the student has actually MOVED a handle.
   * ADDITIVE, and load-bearing (design A1): the equation field forces the
   * widget to emit, and the emit carries the seed positions — which sit on
   * the parent curve. Without this flag a type-only student would be scored
   * as having DRAWN the parent. Absent = not dragged. */
  dragged?: boolean;
  /** plot_ray / plot_segment: open/closed choices for the endpoints the chosen
   * shape actually shows — `[endpointStyle]` for a ray, `[lesserStyle,
   * greaterStyle]` for a segment, absent/empty when no shape is chosen.
   *
   * These are ANSWER CONTENT, not presentation: "2 ≤ x < 7" and "2 < x < 7"
   * are different answers to the same question, exactly as they are for
   * number_line's plot_interval (which is why that one already carries its
   * styles in `domain`). */
  endpointStyles?: Array<'open' | 'closed'>;
}

export function emptySectionResponses(): SectionResponses {
  return {
    blanks: {},
    choices: {},
    matches: {},
    correspondences: {},
    orderings: {},
    freeText: {},
    graphs: {},
    photos: {},
  };
}

export interface CheckRequest {
  wireVersion: typeof CHECK_WIRE_VERSION;
  activityId: string;
  versionId: string;
  sectionId: string;
  responses: SectionResponses;
  /**
   * Client-minted idempotency key (S4). ADDITIVE and optional, so no version
   * bump: a client that omits it simply gets no replay protection.
   *
   * The store mints one when a check first fires and reuses it while that check
   * is being retried, so a response lost in transit replays the recorded
   * attempt instead of minting a second one. Edge cold starts were measured at
   * 3-4 s — long enough for a student to give up and press Check again, which
   * would otherwise show their teacher two attempts for one piece of work. A
   * deliberate RE-check gets a fresh key, because that genuinely is a new
   * attempt.
   */
  idempotencyKey?: string;
  /**
   * The DoL form this page was served (D65, DL-6): 1, or 2 on a retake.
   * ADDITIVE and optional — absent means 1, so a client from before the
   * retake still checks. Never trusted for the answer key: the server grades
   * against the form it names and `record_check` refuses a form that is not
   * the student's next attempt (`dol_form_stale`, DE-4).
   */
  form?: number;
}

/**
 * Restore: give a student back their OWN earlier checks (student-experience
 * review S3, eng review D4–D7, 2026-10-15). Additive, same wire version — a
 * different request shape on the same endpoint, told apart by `mode`.
 *
 * The client names the sections it is missing; the server returns, for each
 * one the caller has checked on this version, their latest stored responses
 * and verdicts plus the solutions those checks unlocked (recomputed through the
 * caller's serve seed — solutions are never stored). A section the caller has
 * not checked is simply absent from the answer, so this can never reveal a
 * solution a real check would not have. It never records an attempt.
 */
export interface RestoreRequest {
  wireVersion: typeof CHECK_WIRE_VERSION;
  mode: 'restore';
  activityId: string;
  versionId: string;
  sectionIds: string[];
}

export interface RestoredSection {
  sectionId: string;
  /** The latest checked attempt's responses, exactly as recorded. */
  responses: SectionResponses;
  /** Stored verdicts + recomputed solutions — the shape a check returns. */
  result: SectionCheckResult;
}

export interface RestoreResult {
  wireVersion: typeof CHECK_WIRE_VERSION;
  sections: RestoredSection[];
}

// ---- Results (server → student) --------------------------------------------

/** 'recorded' is the terminal verdict for the free-text family — captured for
 * the teacher, never judged. */
export type ItemVerdict = 'correct' | 'incorrect' | 'recorded';

export interface CheckItemResult {
  verdict: ItemVerdict;
  /** Server-selected feedback (authored hint / mistakeFeedback / per-choice
   * feedback — ruling 2.1A). Absent = mark-only, the designed default. */
  feedback?: SanitizedInlineNode[];
  /** The matched distractors' misconception bindings (opaque `mis.*` tags from
   * the author's registry), present only on an `incorrect` verdict whose
   * matched mistake/choice carries one. Additive-optional — no wire bump.
   *
   * A LIST because one item can demonstrate several misconceptions at once: a
   * multi-select student who ticks two mapped distractors demonstrated both,
   * and a single-string shape would drop one silently AND force a dual-shape
   * migration once rows existed (eng review A1). Blanks and graphs emit one
   * element; the field is absent, never empty, when nothing matched.
   *
   * Stored verbatim with the verdicts row (S4-B4), which is what makes the
   * misconception signal aggregable; the client may ignore it. */
  misconceptionIds?: string[];
  /** photo_response only (slice 2b): ids of photos this check named but could
   * not hand in, because retention had already removed them (0094 stores them
   * as `{id, removed: true}`). Additive-optional: absent when every photo went
   * in. The block tells the student and drops them from the answer. */
  removedPhotos?: string[];
}

export interface SectionCheckResult {
  wireVersion: typeof CHECK_WIRE_VERSION;
  sectionId: string;
  /** Keyed by the SAME item ids the request's responses used. */
  items: Record<string, CheckItemResult>;
  /** block id → the solution content the sanitizer stripped, revealed by the
   * server after this section check (Q2B unlock). Only blocks in this section
   * appear; absence = that block has no solution or it stays locked. */
  solutions: Record<string, SanitizedInlineNode[]>;
  /**
   * Present only on the DoL section (D65). `solutions` is EMPTY while a
   * retake is still possible and the DoL is not passed (DL-8): form 1's worked
   * solution is the method for form 2.
   */
  dol?: DolCheckState;
}

/** The DoL's state after a check or restore (D65). */
export interface DolCheckState {
  /** Attempts recorded on this version, this one included. */
  attempts: number;
  /** 1, or 2 when the DoL offers a retake. */
  allowance: 1 | 2;
  /** The student holds the pass for this DoL's skill. */
  passed: boolean;
}

// ---- Mixed practice (D43; mixed-practice.md MP-6/MP-7, slice 2) ------------
// Two more request shapes on the same endpoint, told apart by `mode`, same
// wire version (additive). The session, its items and their numbers are the
// SERVER's choice (ER-1): a client names a class to start, and a session id +
// slot to check, never an item or a row.

/** Plan (or resume) today's session. `start: false` is the start card's
 * preview: it says how many questions a session would hold and writes
 * nothing; `start: true` writes the session (DM-12: nothing is painted until
 * Start). */
export interface PracticeStartRequest {
  wireVersion: typeof CHECK_WIRE_VERSION;
  mode: 'practice-start';
  classId: string;
  start: boolean;
}

/** One try at one planned question (MP-9: the first try is the only try).
 * `skip: true` records a skipped question (DM-10) and carries no responses. */
export interface PracticeCheckRequest {
  wireVersion: typeof CHECK_WIRE_VERSION;
  mode: 'practice';
  sessionId: string;
  seq: number;
  responses: SectionResponses;
  skip?: boolean;
}

/**
 * The correct answers, released ONLY with a recorded try (author ruling
 * 2026-10-23, slice 2): DM-10's "The answer is 5 cups" needs them, and most
 * bank items carry no worked solution. The one try is already spent when
 * these leave (ER-9), so they reveal nothing a student could still use.
 * Blanks: the first accepted answer with the student's numbers filled in, and
 * its unit. Multiple choice: the correct choice ids. Other block types state
 * no answer in words; the client shows the working instead.
 */
export interface PracticeAnswers {
  blanks: Record<string, { answer: string; unit?: string }>;
  choices: Record<string, string[]>;
}

/** What a checked question shows (DM-10), at check time and on resume. */
export interface PracticeItemResult {
  /** Every graded part right on the first try. */
  correct: boolean;
  skipped: boolean;
  /** The verdicts AS RECORDED (a replay never re-grades, ER-9). */
  items: Record<string, CheckItemResult>;
  solutions: Record<string, SanitizedInlineNode[]>;
  answers: PracticeAnswers;
}

export interface PracticeCheckResult extends PracticeItemResult {
  wireVersion: typeof CHECK_WIRE_VERSION;
  seq: number;
  /** true ⇒ this slot was already tried; this is that try, not a new one. */
  replayed: boolean;
  /** A review session only (0091, RV-5): the re-try this wrong answer earned,
   * to serve after `afterSeq` (the item it follows in serving order). A
   * replay of that answer hands back the same re-try. */
  retry?: PracticeRetry;
}

/** A re-try appended mid-session (0091): served like any planned question. */
export interface PracticeRetry {
  item: PracticeServedItem;
  afterSeq: number;
}

/** One planned question as served: sanitized, the student's numbers filled
 * in, choices and orderings shuffled for this slot. One section (DM-19).
 * `result` is present only for a question already tried (DM-6 resume). */
export interface PracticeServedItem {
  seq: number;
  document: SanitizedActivityDocument;
  result?: PracticeItemResult;
  /** A re-try only (0091): the seq of the question it re-asks. Never scored. */
  retryOf?: number;
}

export interface PracticeSession {
  sessionId: string;
  practiceDay: string;
  planned: number;
  graded: boolean;
  scoreRight: number;
  scoreAnswered: number;
  finished: boolean;
  /** A review-period session (0091). Its items are in serving order, re-tries
   * included. */
  review?: boolean;
  items: PracticeServedItem[];
}

/** start_mixed_session's states (0066 G1), passed through. */
export type PracticeStartState =
  | 'resume'
  | 'ready'
  | 'started'
  | 'nothing_taught'
  | 'nothing_due'
  | 'done_today';

export interface PracticeStartResult {
  wireVersion: typeof CHECK_WIRE_VERSION;
  state: PracticeStartState;
  /** Sessions finished today before this one (DM-7). */
  doneToday: number;
  /** The class's "Record a practice score" switch (DM-12). For a session in
   * hand, `session.graded` is the one fixed at its start (ER-7). */
  graded: boolean;
  itemsPerSession: number;
  /** `ready` only: how many questions a session would hold. */
  planned?: number;
  /** `resume` and `started` only. */
  session?: PracticeSession;
  /** 0091: today is a review day and this start is (or resumes) the review. */
  review?: boolean;
  /** A review only: the session's size from the period (C-196 §1). */
  capacity?: number;
  /** A review only: fewer questions than review_min_fill of `capacity`. */
  thin?: boolean;
}

// ---- DoL targeted practice (D65 slice 2; dol-targeted-practice.md) -----------
// Two more modes, the practice pair's shapes. The session belongs to a DoL
// version, not a class; it is never scored (TP-5), so no score fields.

/** Start (or resume) the targeted practice for one DoL version. */
export interface DolPracticeStartRequest {
  wireVersion: typeof CHECK_WIRE_VERSION;
  mode: 'dol-practice-start';
  activityId: string;
  versionId: string;
}

/** start_dol_practice's states (0072 §C), passed through. */
export type DolPracticeStartState = 'resume' | 'started' | 'nothing_to_practise';

export interface DolPracticeSession {
  sessionId: string;
  planned: number;
  finished: boolean;
  items: PracticeServedItem[];
}

export interface DolPracticeStartResult {
  wireVersion: typeof CHECK_WIRE_VERSION;
  state: DolPracticeStartState;
  session?: DolPracticeSession;
}

/** One try at a targeted-practice slot: the practice check's shape. */
export interface DolPracticeCheckRequest extends Omit<PracticeCheckRequest, 'mode'> {
  mode: 'dol-practice';
}

// ---- A clip's pause check (D64 VP-3) ----------------------------------------

/** One try at the faded block a clip stopped at. It writes no section check. */
export interface VideoPauseRequest {
  wireVersion: typeof CHECK_WIRE_VERSION;
  mode: 'video-pause';
  activityId: string;
  versionId: string;
  blockId: string;
  responses: SectionResponses;
}

/** Right or wrong for the whole block, and never the answers. `empty`: nothing
 *  answered, so no try. `already_checked`: the section's check has run. */
export interface VideoPauseResult {
  wireVersion: typeof CHECK_WIRE_VERSION;
  state: 'right' | 'wrong' | 'empty' | 'already_checked';
  /** One entry per wrong item with mistake feedback. Often empty (VP-3). */
  feedback?: SanitizedInlineNode[][];
}

// ---- Released teacher feedback (recorded family, D15) -----------------------

/** One scored rubric criterion, as the student sees it. */
export interface ReleasedCriterion {
  criterionId: string;
  earned: number;
  /** Denormalized at grade time (0034 §C), so the rubric's maximum travels
   * with the score. */
  maxPoints: number;
  /** The criterion's name and its description of full credit, read at READ
   * time from the rubric of the version that was graded (0115) — the one
   * place the student read opens the document, for these two text fields
   * only. Absent when that rubric has no such line (or no description). */
  label?: string;
  description?: string;
  /** PLAIN TEXT in v1 (0034 G3): the teacher types prose, React escapes it,
   * and there is no inline-node payload to sanitize. Rich feedback is a
   * future additive change to this field, not a reinterpretation of it. */
  feedbackText?: string;
}

export interface ReleasedBlockFeedback {
  feedbackText?: string;
  criteria: ReleasedCriterion[];
  /** Which attempt the teacher actually graded. */
  attemptNumber: number;
  /** The version the graded work belonged to. When it is not the served
   * version, the block ids do not correspond and the viewer says so instead of
   * mapping (G6: tag, don't map). */
  activityVersionId: string;
  /** The student's TEXT changed after this was graded (G2). Never "a newer
   * check exists" — re-checking to retry auto-graded blanks is a designed
   * feature and would otherwise flag every revision that never happened. */
  stale: boolean;
  /** false ⇒ the grading account is gone (0034's SET NULL); the card says
   * "a former teacher" rather than naming nobody. */
  hasGrader: boolean;
}

export interface ReleasedFeedbackResult {
  /** graded=false ⇒ nothing released yet.
   *
   * ⚠ It is ALSO what a FAILED read returns. That is deliberate (G14): this
   * call is the one new network dependency on the student's read path, and the
   * offline-reopen guarantee (S9 Drop 5) must survive it being unreachable. A
   * throw here would take down a worksheet the student can otherwise use. */
  graded: boolean;
  /** free-text block id → released teacher feedback. */
  blocks: Record<string, ReleasedBlockFeedback>;
}

// ---- A grouped check in one request (efficiency audit item 6) --------------
// docs/design/one-request-open-and-check.md, B1–B7 (ruled 2026-12-07). A check
// GROUP of two or more ready sections goes to check-activity as ONE request;
// the server authorizes and reads the document once, then grades and records
// each section on its own (record_check per section, P2A). A lone section, the
// offline queue, a section whose photo is still uploading and the DoL (always
// its own group) keep the single CheckRequest. ADDITIVE: no wire bump (B7).

/** Most sections one batch carries (B4); the client splits a bigger group. */
export const MAX_BATCH_SECTIONS = 20;

/** One section of a batch: a CheckRequest without the shared fields. No
 *  `form`: a DoL is never batched. */
export interface BatchCheckEntry {
  sectionId: string;
  idempotencyKey: string;
  responses: SectionResponses;
}

export interface BatchCheckRequest {
  wireVersion: typeof CHECK_WIRE_VERSION;
  mode: 'batch';
  activityId: string;
  versionId: string;
  checks: BatchCheckEntry[];
}

/** One section's outcome on the wire: exactly the single-check reply, or the
 *  status and code a single check would have failed with. */
export type BatchEntryResult =
  | { sectionId: string; ok: true; result: SectionCheckResult }
  | { sectionId: string; ok: false; status: number; code: string; message: string };

export interface BatchCheckResult {
  wireVersion: typeof CHECK_WIRE_VERSION;
  mode: 'batch';
  /** In request order. */
  results: BatchEntryResult[];
}

/** What the client port hands the store: per-section results with failures
 *  already typed (a CheckError, read by `kind`/`code` like a thrown one), or
 *  'unsupported' — a server older than batch, so the store falls back to
 *  single checks (B5/B6). */
export type BatchCheckOutcome =
  | { kind: 'unsupported' }
  | {
      kind: 'results';
      results: Array<
        | { sectionId: string; result: SectionCheckResult }
        | { sectionId: string; error: Error & { kind?: string; code?: string } }
      >;
    };

// ---- The port ---------------------------------------------------------------

/** The seam between the viewer store and grading. S3: ./mock.ts. S4: the real
 * batched RPC client, implementing THIS interface. */
export interface CheckService {
  checkSection(request: CheckRequest): Promise<SectionCheckResult>;
  fetchReleasedFeedback(activityId: string): Promise<ReleasedFeedbackResult>;
  /** Optional: only the live student surface restores (S3). Previews, print
   * and the mock leave it out, and the store treats its absence as "nothing to
   * restore". */
  restoreChecked?(request: RestoreRequest): Promise<RestoreResult>;
  /** Optional: a grouped check in one request (item 6). Throws a typed error
   * for a whole-request failure (offline, signed out, …), exactly as
   * checkSection does. Absent (the mock, previews) ⇒ the store sends singles. */
  checkSections?(request: BatchCheckRequest): Promise<BatchCheckOutcome>;
}
