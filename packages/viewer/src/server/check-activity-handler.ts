// =============================================================================
// server/check-activity-handler.ts — the section-check request handler (S4 T4)
// -----------------------------------------------------------------------------
// The transport layer over `gradeSection`. Same shape as get-activity-handler:
// the handler never touches supabase-js or Deno, it consumes injected ports, so
// the Deno entry point is thin wiring and every branch below is unit-testable.
//
// THE ORDER OF OPERATIONS IS THE SECURITY DESIGN, not bureaucracy:
//
//   preflight ─► method ─► auth present ─► AUTHORIZATION CHAIN ─► validate
//        ─► load raw doc ─► grade ─► record ─► respond
//                                        │
//   The chain runs BEFORE the document is fetched, and it runs as the CALLER
//   (the user's JWT is passed through) so the DATABASE decides, not this file.
//   It proves three things at once: the caller is authenticated, the activity
//   is published and not deleted, and the requested version BELONGS to that
//   activity. That last one is not a formality — solutions are returned for
//   every block in a checked section, and "responses ⊆ section" is vacuously
//   true for an EMPTY responses map, so without the parentage check a request
//   carrying a foreign versionId would come back with that activity's entire
//   solution set. The eng review's outside voice found this; it is the reason
//   the handler resolves authorization before it reads anything.
//
// The raw document is read with the SERVICE-ROLE client, and it must only ever
// be read after the chain above has passed. `activity_versions.content` is the
// unsanitized document — answer keys included — so the ordering here is the
// difference between a grading service and an answer-key API.
// =============================================================================

import { UpgradeError, upgradeActivityDocument } from '@activity/schema';
import {
  CHECK_WIRE_VERSION,
  MAX_BATCH_SECTIONS,
  emptySectionResponses,
  type BatchEntryResult,
  type CheckRequest,
  type RestoredSection,
  type RestoreRequest,
  type SectionCheckResult,
  type SectionResponses,
  type DolCheckState,
} from '../check/wire.js';
import {
  gradeSection,
  MalformedDocumentError,
  PhotosMismatchError,
  responsesInSection,
  SectionNotFoundError,
} from './grading/index.js';
import type { CorsKit, DbResult } from './get-activity-handler.js';
import { rpcFailure } from './rpcStatus.js';
import { jwtSub } from './jwt.js';
import { dolAllowance, findDolSection } from '../sanitize/dolForm.js';
import { dolPrimary, primaryCorrect, seedContextFor } from './dol.js';
import { UUID_RE } from './uuid.js';
import { readCappedBody } from './cappedBody.js';
import { createPracticeHandlers, type DolPracticeDb, type PracticeDb } from './practice-handler.js';
import { createVideoPauseHandler, type VideoPauseDb } from './video-pause-handler.js';

// UUID_RE is imported (server/uuid.ts, G2): this file's strict shape is now
// THE shape — the read handler adopted it rather than staying looser.

/** Hard ceiling on a single check request. A section is a handful of questions;
 * anything approaching this is not a worksheet. Enforced before parsing so a
 * huge body is never materialized into objects — by a counting reader, not the
 * client's `content-length` (B4: a chunked body has none). */
export const MAX_BODY_BYTES = 256 * 1024;

/** A grouped check (item 6, B4) carries up to MAX_BATCH_SECTIONS sections, so
 * its body may be larger: this is the ceiling read before parsing, for every
 * request. After parsing, every OTHER mode is held to MAX_BODY_BYTES as before,
 * and each batch entry is held to MAX_BODY_BYTES measured as its own JSON. */
export const MAX_BATCH_BODY_BYTES = 1024 * 1024;

/** Most points (or parts) one graph answer may carry. A box plot has five
 * handles and a dot plot one per value; a drawn curve sends tens. */
const MAX_GRAPH_POINTS = 1000;
const MAX_GRAPH_PARTS = 50;

/**
 * The idempotency key (B4). REQUIRED, and a UUID — what the store mints since
 * 2026-11-27. Everything else is refused: a missing key, `''`, an arbitrary
 * string — replay is keyed on (student, key) alone, so a shared or empty key
 * replays an unrelated check's verdicts. The store's older
 * `<base36 time>-<counter>-<base36 random>` shape was accepted for a while for
 * open tabs; it was retired on 2026-11-28, when live showed no check in 19
 * days (one student account). A check saved in flight with an old key is
 * refused once, and the store drops the key and mints a UUID for the retry.
 */
export function isCheckKey(value: unknown): value is string {
  return typeof value === 'string' && UUID_RE.test(value);
}

/** Hard ceiling on item count across all response categories. */
const MAX_ITEMS = 500;

/** Longest single free-text answer we will store. An essay block is long; a
 * megabyte is an attack on the row, not an answer. */
const MAX_FREE_TEXT_LENGTH = 100_000;
// maxPhotos tops out at 3 (MS-4); the grader enforces each block's own number.
const MAX_PHOTOS_PER_BLOCK = 3;

// ---- Ports ------------------------------------------------------------------

export interface VersionForCheckRow {
  version_id: string;
  version_num: number;
  is_current: boolean;
  current_version_id: string;
}

export interface RecordCheckResult {
  check_id: string;
  attempt_number: number;
  verdicts: unknown;
  replayed: boolean;
  /** 0070: the student holds the pass for the skill this DoL can pass. */
  dol_passed?: boolean;
}

export interface CheckActivityDb {
  /** `get_activity_version_for_check` as the CALLER — the authorization chain.
   * The user's Authorization header is passed through so the DB enforces the
   * rule; this handler never decides who may check what. */
  versionForCheck(
    authHeader: string,
    activityId: string,
    versionId: string,
  ): Promise<DbResult<VersionForCheckRow>>;
  /** Raw (unsanitized) version content, SERVICE ROLE. Only ever called after
   * versionForCheck has succeeded. */
  readVersion(versionId: string): Promise<DbResult<{ content: unknown }>>;
  /** The `photos` map a recorded check STORED (slice 2b), service role: 0094's
   * trigger rewrites a ref retention already removed to `{id, removed: true}`,
   * and this is how the student hears about it. Read only for a check that
   * named photos. Optional so a port without it degrades to silence, never to
   * a failed check. */
  checkPhotos?(checkId: string): Promise<DbResult<{ responses: unknown }>>;
  /** `record_check`, SERVICE ROLE (the RPC is not callable by authenticated —
   * it takes verdicts as an argument). */
  recordCheck(args: {
    studentId: string;
    activityId: string;
    versionId: string;
    sectionId: string;
    responses: SectionResponses;
    verdicts: SectionCheckResult['items'];
    idempotencyKey: string | null;
    /**
     * This activity's `submissionMode` is `locked`, so a section that already
     * has a row for this (student, version) must be refused (T1).
     *
     * ⚠ DERIVED BY THE SERVER FROM THE STORED DOCUMENT, never received from
     * the client. The eng review originally ruled the opposite — the client
     * would send `lock: true` and the server would honour it — and the outside
     * voice pointed out the obvious: a flag the student's browser sends is a
     * flag the student's browser can omit. Nothing in the wire changed; the
     * handler reads `meta.submissionMode` off the raw document it already
     * loads.
     */
    locked: boolean;
    /**
     * How many sections this version has (0059, student-experience review
     * D3). Every section sits in a check group and every member section of a
     * pressed group is recorded, so "distinct checked sections = this number"
     * is "finished". Derived here from the raw document, like `locked`; null
     * only for a document with no sections (the column refuses 0).
     */
    sectionTotal: number | null;
    /**
     * The DoL section's rules (0070, D65), all DERIVED HERE from the stored
     * document like `locked` — never received from the client. Absent for any
     * other section.
     */
    dol?: {
      maxAttempts: 1 | 2;
      /** The form this request was graded against (DE-4). */
      expectedAttempt: number;
      /** The primary item is teacher-marked (DE-9). */
      rubricPrimary: boolean;
      /** The handler's verdict on the primary block (DE-7). */
      primaryCorrect: boolean;
    };
  }): Promise<DbResult<RecordCheckResult>>;
  /**
   * The CALLER's latest check per section on one version (restore, S3): the
   * Deno wiring calls `my_latest_checks` (0060) with the caller's JWT, which
   * returns ONE row per section, own rows by auth.uid() (a class TEACHER's RLS
   * policy would otherwise admit their students' rows; verify-0060 B4). The
   * handler still keeps the highest attempt per section and drops any section
   * it did not ask for, so a port that returned more cannot widen the answer.
   */
  ownLatestChecks(
    authHeader: string,
    studentId: string,
    versionId: string,
    sectionIds: string[],
  ): Promise<DbResult<OwnCheckRow[]>>;
  /** `my_dol_state` (0070) AS THE CALLER — restore's DoL state (DE-1). */
  dolState(
    authHeader: string,
    args: { activityId: string; versionId: string; sectionId: string; rubricPrimary: boolean },
  ): Promise<DbResult<DolStateRow>>;
  /** `video_source` (0078) as the caller: a clip's pause check asks the same gate. */
  videoSource: VideoPauseDb['videoSource'];
  /** `record_video_pause_try` (0079), SERVICE ROLE. */
  recordPauseTry: VideoPauseDb['recordPauseTry'];
}

/** my_dol_state's answer (0070). */
export interface DolStateRow {
  attempts: number;
  retake_open: boolean;
  passed: boolean;
}

/** What one section's grade-and-record step produced (single check or one
 *  batch entry). */
export type SectionOutcome =
  | { ok: true; body: Record<string, unknown> }
  | { ok: false; status: number; message: string; details?: Record<string, unknown> };

/** One stored check, as restore reads it back. */
export interface OwnCheckRow {
  section_id: string;
  attempt_number: number;
  responses: unknown;
  verdicts: unknown;
}

export interface CheckActivityHandlerDeps {
  db: CheckActivityDb;
  /** Mixed practice's ports (D43 slice 2, practice-handler.ts). */
  practice: PracticeDb & DolPracticeDb;
  cors: CorsKit;
  /** Recomputes the serve-time `ordering` permutation for this student, so the
   * grader can tell an untouched list from a deliberate arrangement. Injected
   * because it needs the same seeded shuffle the read path applied. */
  servedOrderings?: (args: {
    document: unknown;
    versionId: string;
    studentId: string;
    sectionId: string;
    /** D65: the DoL's form key, when grading the DoL section. */
    seedKey?: string;
  }) => Record<string, string[]>;
}

/** DL-8: withhold the DoL's worked solutions while a retake is still
 *  possible and the DoL is not passed. A failed state read (passed unknown)
 *  withholds — the safe direction. */
/**
 * A DoL's STORED verdicts with today's feedback (author ruling 2026-11-16, no
 * hints in a DoL). A check recorded before that ruling stored the hint in its
 * feedback; restore and replay return stored rows verbatim, so the verdict is
 * kept and the feedback is taken from a fresh grade, which carries none.
 */
export function dolItemsWithoutHints(
  stored: SectionCheckResult['items'],
  fresh: SectionCheckResult['items'],
): SectionCheckResult['items'] {
  const out: SectionCheckResult['items'] = {};
  for (const [id, item] of Object.entries(stored)) {
    const rest = { ...item };
    delete rest.feedback;
    const now = fresh[id]?.feedback;
    out[id] = now ? { ...rest, feedback: now } : rest;
  }
  return out;
}

export function withholdSolutions(dol: DolCheckState): boolean {
  return !dol.passed && dol.attempts < dol.allowance;
}

// ---- Request validation -----------------------------------------------------
// Deliberately hand-written rather than a schema library: this runs on every
// check, the shape is a handful of string-keyed maps, and the failure messages
// below are the ones a client developer reads. Each rejection is a 400 — a
// malformed request is never graded, and never recorded.

export interface ValidationFailure {
  message: string;
  code: string;
}

function isStringRecord(value: unknown): value is Record<string, string> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  return Object.values(value).every((v) => typeof v === 'string');
}

function isStringArrayRecord(
  value: unknown,
): value is Record<string, string[]> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  return Object.values(value).every(
    (v) => Array.isArray(v) && v.every((s) => typeof s === 'string'),
  );
}

function isNestedStringRecord(
  value: unknown,
): value is Record<string, Record<string, string>> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  return Object.values(value).every(isStringRecord);
}

function countItems(responses: SectionResponses): number {
  return (
    Object.keys(responses.blanks).length +
    Object.keys(responses.choices).length +
    Object.keys(responses.matches).length +
    Object.keys(responses.correspondences).length +
    Object.keys(responses.orderings).length +
    Object.keys(responses.freeText).length +
    Object.keys(responses.graphs).length +
    Object.keys(responses.photos).length
  );
}

const isPointList = (v: unknown): boolean =>
  Array.isArray(v) &&
  v.length <= MAX_GRAPH_POINTS &&
  v.every(
    (p) =>
      Array.isArray(p) &&
      p.length === 2 &&
      typeof p[0] === 'number' &&
      typeof p[1] === 'number',
  );

const optional = (v: unknown, ok: (v: unknown) => boolean): boolean =>
  v === undefined || ok(v);

/** The wire's GraphWork, to the depth the grader reads it unguarded. */
function isGraphWorkShape(value: unknown): boolean {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const w = value as Record<string, unknown>;
  const isNum = (v: unknown) => typeof v === 'number';
  const isStr = (v: unknown) => typeof v === 'string';
  const isBool = (v: unknown) => typeof v === 'boolean';
  return (
    typeof w.interaction === 'string' &&
    isPointList(w.points) &&
    optional(w.noSolution, isBool) &&
    optional(w.dragged, isBool) &&
    optional(w.equation, isStr) &&
    optional(w.shape, isStr) &&
    optional(w.endpointStyles, (v) => Array.isArray(v) && v.length <= 2 && v.every(isStr)) &&
    optional(w.domain, (v) => {
      if (v === null || typeof v !== 'object' || Array.isArray(v)) return false;
      const d = v as Record<string, unknown>;
      return (
        optional(d.minX, isNum) &&
        optional(d.maxX, isNum) &&
        optional(d.minStyle, isStr) &&
        optional(d.maxStyle, isStr)
      );
    }) &&
    optional(
      w.parts,
      (v) =>
        Array.isArray(v) &&
        v.length <= MAX_GRAPH_PARTS &&
        v.every((part) => {
          if (part === null || typeof part !== 'object' || Array.isArray(part)) return false;
          const p = part as Record<string, unknown>;
          return optional(p.points, isPointList) && optional(p.strict, isBool) && optional(p.side, isStr);
        }),
    )
  );
}

/** Three levels of string record: id → { id → { id → string } }. */
function isDoublyNestedStringRecord(
  value: unknown,
): value is Record<string, Record<string, Record<string, string>>> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  return Object.values(value).every(isNestedStringRecord);
}

/** Validate the item-id-keyed response maps of a check (shared by a section
 * check and a practice check: one shape, one set of ceilings). */
export function validateResponses(
  r: unknown,
): { ok: true; responses: SectionResponses } | { ok: false; failure: ValidationFailure } {
  const fail = (message: string, code: string) =>
    ({ ok: false as const, failure: { message, code } });
  if (r === null || typeof r !== 'object' || Array.isArray(r)) {
    return fail('responses must be an object', 'bad_responses');
  }
  const raw = r as Record<string, unknown>;
  const responses: SectionResponses = {
    blanks: {},
    choices: {},
    matches: {},
    correspondences: {},
    orderings: {},
    freeText: {},
    graphs: {},
    photos: {},
  };

  if (raw.blanks !== undefined) {
    if (!isStringRecord(raw.blanks)) {
      return fail('responses.blanks must map id → string', 'bad_blanks');
    }
    responses.blanks = raw.blanks;
  }
  if (raw.choices !== undefined) {
    if (!isStringArrayRecord(raw.choices)) {
      return fail('responses.choices must map id → string[]', 'bad_choices');
    }
    responses.choices = raw.choices;
  }
  if (raw.matches !== undefined) {
    if (!isNestedStringRecord(raw.matches)) {
      return fail('responses.matches must map id → {item → target}', 'bad_matches');
    }
    responses.matches = raw.matches;
  }
  if (raw.correspondences !== undefined) {
    if (!isDoublyNestedStringRecord(raw.correspondences)) {
      return fail(
        'responses.correspondences must map id → {item → {column → target}}',
        'bad_correspondences',
      );
    }
    responses.correspondences = raw.correspondences;
  }
  if (raw.orderings !== undefined) {
    if (!isStringArrayRecord(raw.orderings)) {
      return fail('responses.orderings must map id → string[]', 'bad_orderings');
    }
    responses.orderings = raw.orderings;
  }
  if (raw.freeText !== undefined) {
    if (!isStringRecord(raw.freeText)) {
      return fail('responses.freeText must map id → string', 'bad_free_text');
    }
    for (const text of Object.values(raw.freeText)) {
      if (text.length > MAX_FREE_TEXT_LENGTH) {
        return fail('A free-text answer is too long', 'free_text_too_long');
      }
    }
    responses.freeText = raw.freeText;
  }
  if (raw.graphs !== undefined) {
    if (raw.graphs === null || typeof raw.graphs !== 'object') {
      return fail('responses.graphs must be an object', 'bad_graphs');
    }
    // MINIMAL SHAPE ONLY (B4): the fields the grader dereferences without a
    // guard. Whether the work MATCHES the served question stays the grader's
    // call (it dispatches on the served interaction). Without this, `points:
    // 5` threw inside a scorer and came back as a 500 logged as a grader bug.
    for (const work of Object.values(raw.graphs as Record<string, unknown>)) {
      if (!isGraphWorkShape(work)) {
        return fail('responses.graphs must map id → graph work', 'bad_graphs');
      }
    }
    responses.graphs = raw.graphs as SectionResponses['graphs'];
  }

  if (raw.photos !== undefined) {
    // id → [{ id }], ids only (wire v4). Normalized to exactly { id }: a
    // client-sent `removed` (or anything else) never reaches the stored row —
    // only 0094's trigger writes `removed`. The per-block count is checked
    // against the document by the grader; this ceiling only bounds the parse.
    const photos = raw.photos;
    if (photos === null || typeof photos !== 'object' || Array.isArray(photos)) {
      return fail('responses.photos must map id → [{ id }]', 'bad_photos');
    }
    const out: SectionResponses['photos'] = {};
    for (const [blockId, refs] of Object.entries(photos as Record<string, unknown>)) {
      if (!Array.isArray(refs) || refs.length > MAX_PHOTOS_PER_BLOCK) {
        return fail('responses.photos must map id → [{ id }]', 'bad_photos');
      }
      const ids: { id: string }[] = [];
      for (const ref of refs) {
        const id = (ref as { id?: unknown } | null)?.id;
        if (typeof id !== 'string' || !UUID_RE.test(id)) {
          return fail('a photo ref must be { id: uuid }', 'bad_photos');
        }
        ids.push({ id });
      }
      out[blockId] = ids;
    }
    responses.photos = out;
  }

  if (countItems(responses) > MAX_ITEMS) {
    return fail('Too many items in one check', 'too_many_items');
  }

  return { ok: true, responses };
}

/** Validate a parsed body into a CheckRequest, or explain why not. */
export function validateCheckRequest(
  body: unknown,
): { ok: true; request: CheckRequest } | { ok: false; failure: ValidationFailure } {
  const fail = (message: string, code: string) =>
    ({ ok: false as const, failure: { message, code } });

  if (body === null || typeof body !== 'object') {
    return fail('Body must be a JSON object', 'malformed_body');
  }
  const b = body as Record<string, unknown>;

  // The wire version is checked FIRST and reported distinctly: a mismatch means
  // a stale open tab, not a broken client, and the viewer maps this code to
  // "refresh to continue" rather than its generic failure state.
  if (b.wireVersion !== CHECK_WIRE_VERSION) {
    return fail(
      `Unsupported wire version ${String(b.wireVersion)}; expected ${CHECK_WIRE_VERSION}`,
      'wire_version_mismatch',
    );
  }
  if (typeof b.activityId !== 'string' || !UUID_RE.test(b.activityId)) {
    return fail('activityId must be a UUID', 'bad_activity_id');
  }
  if (typeof b.versionId !== 'string' || !UUID_RE.test(b.versionId)) {
    return fail('versionId must be a UUID', 'bad_version_id');
  }
  if (typeof b.sectionId !== 'string' || b.sectionId.length === 0) {
    return fail('sectionId is required', 'bad_section_id');
  }
  if (!isCheckKey(b.idempotencyKey)) {
    return fail('idempotencyKey must be a UUID', 'bad_idempotency_key');
  }
  if (b.form !== undefined && (b.form !== 1 && b.form !== 2)) {
    return fail('form must be 1 or 2', 'bad_form');
  }

  const checked = validateResponses(b.responses);
  if (!checked.ok) return checked;
  const responses = checked.responses;

  return {
    ok: true,
    request: {
      wireVersion: CHECK_WIRE_VERSION,
      activityId: b.activityId,
      versionId: b.versionId,
      sectionId: b.sectionId,
      responses,
      idempotencyKey: b.idempotencyKey,
      ...(b.form === 2 ? { form: 2 } : {}),
    },
  };
}

/** Most sections a restore may name: a section is a page of a worksheet, and
 * no activity approaches this. */
const MAX_RESTORE_SECTIONS = 200;

/** Validate a parsed body into a RestoreRequest, or explain why not. */
export function validateRestoreRequest(
  body: unknown,
): { ok: true; request: RestoreRequest } | { ok: false; failure: ValidationFailure } {
  const fail = (message: string, code: string) =>
    ({ ok: false as const, failure: { message, code } });
  if (body === null || typeof body !== 'object') {
    return fail('Body must be a JSON object', 'malformed_body');
  }
  const b = body as Record<string, unknown>;
  if (b.wireVersion !== CHECK_WIRE_VERSION) {
    return fail(
      `Unsupported wire version ${String(b.wireVersion)}; expected ${CHECK_WIRE_VERSION}`,
      'wire_version_mismatch',
    );
  }
  if (typeof b.activityId !== 'string' || !UUID_RE.test(b.activityId)) {
    return fail('activityId must be a UUID', 'bad_activity_id');
  }
  if (typeof b.versionId !== 'string' || !UUID_RE.test(b.versionId)) {
    return fail('versionId must be a UUID', 'bad_version_id');
  }
  if (
    !Array.isArray(b.sectionIds) ||
    b.sectionIds.length === 0 ||
    b.sectionIds.length > MAX_RESTORE_SECTIONS ||
    !b.sectionIds.every((id) => typeof id === 'string' && id.length > 0 && id.length <= 200)
  ) {
    return fail('sectionIds must be a non-empty list of section ids', 'bad_section_ids');
  }
  return {
    ok: true,
    request: {
      wireVersion: CHECK_WIRE_VERSION,
      mode: 'restore',
      activityId: b.activityId,
      versionId: b.versionId,
      sectionIds: [...new Set(b.sectionIds as string[])],
    },
  };
}

/** A stored responses blob, with every category present. Rows written before
 * a category existed (correspondences, 2026-09) lack it; the grader expects
 * all of them. */
function normalizeStoredResponses(raw: unknown): SectionResponses {
  const r = (raw !== null && typeof raw === 'object' ? raw : {}) as Partial<SectionResponses>;
  return { ...emptySectionResponses(), ...r };
}

/** The version's section count (0059 section_total), or null for none. */
function sectionCountOf(doc: unknown): number | null {
  const sections = (doc as { sections?: unknown } | null)?.sections;
  return Array.isArray(sections) && sections.length > 0 ? sections.length : null;
}

// jwtSub is imported (server/jwt.ts, G2) — this file's byte-identical
// jwtSubject copy is gone; see the leaf for the no-verification reasoning.

// ---- The handler -------------------------------------------------------------

export function createCheckActivityHandler(
  deps: CheckActivityHandlerDeps,
): (req: Request) => Promise<Response> {
  const { db, cors } = deps;
  const practice = createPracticeHandlers({
    practice: deps.practice,
    cors,
    servedOrderings: deps.servedOrderings,
  });
  const videoPause = createVideoPauseHandler({ db, cors, servedOrderings: deps.servedOrderings });

  /**
   * RESTORE (student-experience review S3; eng review findings 1–2, D4–D7).
   *
   *   chain (as caller) ─► raw doc (service role, only now) ─► seed ─►
   *   the caller's OWN latest row per requested section ─► for each: the
   *   stored verdicts + the solutions that check unlocked, recomputed by
   *   grading the stored responses against the seeded document
   *
   * The same order as a check, for the same reason: the raw document holds
   * answer keys, so nothing is read until the database has said this caller
   * may check this version. Solutions come ONLY from sections the caller has a
   * row for, so this returns nothing a real check did not already show them.
   * The stored verdicts are returned as recorded (like an idempotent replay):
   * re-grading would show the student a different verdict from the one their
   * teacher sees if the grader has changed since. Nothing is written — no
   * attempt, no rate count.
   */
  async function handleRestore(
    req: Request,
    authHeader: string,
    body: unknown,
  ): Promise<Response> {
    const validated = validateRestoreRequest(body);
    if (!validated.ok) {
      return cors.errorResponse(req, 400, validated.failure.message, {
        code: validated.failure.code,
      });
    }
    const request = validated.request;

    const {
      data: version,
      error: authError,
      status: authHttpStatus,
    } = await db.versionForCheck(authHeader, request.activityId, request.versionId);
    if (authError) {
      const failure = rpcFailure('check-activity restore', authError, authHttpStatus);
      return cors.errorResponse(req, failure.status, failure.message);
    }
    if (!version) return cors.errorResponse(req, 404, 'Not available');

    const studentId = jwtSub(authHeader);
    if (!studentId) {
      console.error('[check-activity] authorized restore carried no sub claim');
      return cors.errorResponse(req, 500, 'Could not identify the student');
    }

    const { data: rows, error: rowsError } = await db.ownLatestChecks(
      authHeader,
      studentId,
      request.versionId,
      request.sectionIds,
    );
    if (rowsError) {
      console.error('[check-activity] restore read failed:', rowsError);
      return cors.errorResponse(req, 500, 'Could not load your earlier work', {
        code: 'restore_failed',
      });
    }
    // Latest attempt per section, whatever order the port returned.
    const latest = new Map<string, OwnCheckRow>();
    for (const row of rows ?? []) {
      if (!request.sectionIds.includes(row.section_id)) continue;
      const prev = latest.get(row.section_id);
      if (!prev || row.attempt_number > prev.attempt_number) latest.set(row.section_id, row);
    }
    if (latest.size === 0) {
      return cors.jsonResponse(req, { wireVersion: CHECK_WIRE_VERSION, sections: [] });
    }

    const { data: versionRow, error: readError } = await db.readVersion(request.versionId);
    if (readError || !versionRow) {
      console.error('[check-activity] restore version read failed:', readError);
      return cors.errorResponse(req, 500, 'Could not load the activity');
    }
    let upgraded;
    try {
      upgraded = upgradeActivityDocument(versionRow.content);
    } catch (err) {
      if (err instanceof UpgradeError) {
        console.error('[check-activity] restore upgrade failed:', err);
        return cors.errorResponse(req, 500, 'Could not load the activity', {
          code: 'upgrade_failed',
        });
      }
      throw err;
    }
    const dolSection = findDolSection(upgraded.doc);

    const sections: RestoredSection[] = [];
    for (const [sectionId, row] of latest) {
      const responses = normalizeStoredResponses(row.responses);
      // D65 (DE-1d): a DoL row is rebuilt against ITS OWN form — the form of
      // a DoL attempt is its attempt number.
      const isDol = dolSection !== null && dolSection.id === sectionId;
      const ctx = seedContextFor(upgraded.doc, request.versionId, studentId, sectionId, isDol ? row.attempt_number : 1);
      let graded: SectionCheckResult;
      try {
        graded = gradeSection({
          document: ctx.doc as never,
          sectionId,
          responses,
          seedValues: ctx.seedValues,
          servedOrderings: deps.servedOrderings?.({
            document: ctx.doc,
            versionId: request.versionId,
            studentId,
            sectionId,
            ...(ctx.seedKey ? { seedKey: ctx.seedKey } : {}),
          }),
        });
      } catch (err) {
        // A row for a section this version does not have cannot happen (rows
        // are version-scoped); a broken document is the check path's 500. Either
        // way, leave this section out rather than fail the whole restore: the
        // student keeps the sections that did come back.
        console.error('[check-activity] restore could not rebuild a section', sectionId, err);
        continue;
      }
      let dol: DolCheckState | undefined;
      if (isDol) {
        // The pass and the allowance decide whether restore may show the
        // worked solutions (DL-8 applies to restore exactly as to a check).
        const primary = dolPrimary(ctx.doc, sectionId);
        const { data: state } = await db.dolState(authHeader, {
          activityId: request.activityId,
          versionId: request.versionId,
          sectionId,
          rubricPrimary: primary?.rubric === true,
        });
        dol = {
          attempts: row.attempt_number,
          allowance: dolAllowance(dolSection.dol),
          passed: state?.passed === true,
        };
      }
      sections.push({
        sectionId,
        responses,
        result: {
          ...graded,
          items: isDol
            ? dolItemsWithoutHints((row.verdicts ?? {}) as SectionCheckResult['items'], graded.items)
            : ((row.verdicts ?? {}) as SectionCheckResult['items']),
          ...(dol ? { dol, solutions: withholdSolutions(dol) ? {} : graded.solutions } : {}),
        },
      });
    }

    return cors.jsonResponse(req, { wireVersion: CHECK_WIRE_VERSION, sections });
  }

  async function handleCheckActivity(req: Request): Promise<Response> {
    const preflight = cors.handlePreflight(req);
    if (preflight) return preflight;
    if (req.method !== 'POST') {
      return cors.errorResponse(req, 405, 'Method not allowed');
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return cors.errorResponse(req, 401, 'Missing Authorization header');
    }

    // Size ceiling before parsing: a huge body must never become objects. The
    // header is the cheap early refusal; the counting reader is the bound (B4).
    const declared = Number(req.headers.get('content-length') ?? '0');
    if (declared > MAX_BATCH_BODY_BYTES) {
      return cors.errorResponse(req, 413, 'Request too large');
    }
    const bytes = await readCappedBody(req, MAX_BATCH_BODY_BYTES);
    if (bytes === 'too_big') {
      return cors.errorResponse(req, 413, 'Request too large');
    }

    let body: unknown;
    try {
      body = JSON.parse(new TextDecoder().decode(bytes));
    } catch {
      return cors.errorResponse(req, 400, 'Body must be valid JSON', {
        code: 'malformed_body',
      });
    }

    // A GROUPED CHECK (item 6): the only mode allowed past MAX_BODY_BYTES.
    const isBatch =
      body !== null && typeof body === 'object' && (body as { mode?: unknown }).mode === 'batch';
    if (isBatch) return handleBatch(req, authHeader, body);
    if (bytes.byteLength > MAX_BODY_BYTES) {
      return cors.errorResponse(req, 413, 'Request too large');
    }

    // RESTORE (S3): a different request shape on the same endpoint. It runs the
    // SAME authorization chain and seed path as a check, then returns only the
    // caller's own stored work (see handleRestore).
    if (
      body !== null &&
      typeof body === 'object' &&
      (body as { mode?: unknown }).mode === 'restore'
    ) {
      return handleRestore(req, authHeader, body);
    }
    // MIXED PRACTICE (D43 slice 2, MP-6/MP-7): the session's own authorization
    // RPCs, then the same read-after-authorize order (practice-handler.ts).
    const mode =
      body !== null && typeof body === 'object' ? (body as { mode?: unknown }).mode : undefined;
    if (mode === 'practice-start') {
      return practice.handlePracticeStart(req, authHeader, body);
    }
    if (mode === 'practice') {
      return practice.handlePracticeCheck(req, authHeader, body, validateResponses);
    }
    // DoL TARGETED PRACTICE (D65 slice 2, 0072): the same pair on its own tables.
    if (mode === 'dol-practice-start') {
      return practice.handleDolPracticeStart(req, authHeader, body);
    }
    if (mode === 'dol-practice') {
      return practice.handleDolPracticeCheck(req, authHeader, body, validateResponses);
    }

    // A CLIP'S PAUSE CHECK (D64 VP-3): one block, no section check written.
    if (mode === 'video-pause') {
      return videoPause(req, authHeader, body, validateResponses);
    }

    const validated = validateCheckRequest(body);
    if (!validated.ok) {
      return cors.errorResponse(req, 400, validated.failure.message, {
        code: validated.failure.code,
      });
    }
    const request = validated.request;

    // ---- The authorization chain, as the CALLER ---------------------------
    const {
      data: version,
      error: authError,
      status: authHttpStatus,
    } = await db.versionForCheck(authHeader, request.activityId, request.versionId);
    if (authError) {
      // 'Not available' is the RPC's single no-oracle message for missing /
      // unpublished / deleted / WRONG-PARENT. Deliberately indistinguishable.
      const failure = rpcFailure('check-activity', authError, authHttpStatus);
      return cors.errorResponse(req, failure.status, failure.message);
    }
    if (!version) return cors.errorResponse(req, 404, 'Not available');

    const studentId = jwtSub(authHeader);
    if (!studentId) {
      // The RPC accepted the token, so this is a malformed-but-valid JWT we
      // cannot key a row by. A 500 is honest: it is our problem, not theirs.
      console.error('[check-activity] authorized request carried no sub claim');
      return cors.errorResponse(req, 500, 'Could not identify the student');
    }

    // ---- Load the RAW document (service role, only now) --------------------
    const { data: versionRow, error: readError } = await db.readVersion(
      request.versionId,
    );
    if (readError || !versionRow) {
      console.error('[check-activity] version read failed:', readError);
      return cors.errorResponse(req, 500, 'Could not load the activity');
    }

    let upgraded;
    try {
      upgraded = upgradeActivityDocument(versionRow.content);
    } catch (err) {
      if (err instanceof UpgradeError) {
        console.error('[check-activity] upgrade failed:', err);
        return cors.errorResponse(req, 500, 'Could not load the activity', {
          code: 'upgrade_failed',
        });
      }
      throw err;
    }

    const outcome = await gradeAndRecord({ request, studentId, upgraded, version });
    return outcome.ok
      ? cors.jsonResponse(req, outcome.body)
      : cors.errorResponse(req, outcome.status, outcome.message, outcome.details);
  }

  /**
   * A GROUPED CHECK IN ONE REQUEST (efficiency audit item 6; design B1–B7,
   * docs/design/one-request-open-and-check.md). The security order is the
   * single check's: envelope → the authorization chain ONCE, as the caller →
   * the raw document ONCE → then each section through gradeAndRecord, in
   * DOCUMENT order, each its own record_check transaction (P2A). One section's
   * failure is that entry's `ok: false`; only an envelope error or a failure
   * common to every section fails the request, and every such refusal says
   * `details.mode: 'batch'` — what the client's fallback reads (B6): a refusal
   * WITHOUT it is an older server that does not know batches.
   */
  async function handleBatch(req: Request, authHeader: string, body: unknown): Promise<Response> {
    const refuse = (status: number, message: string, code?: string) =>
      cors.errorResponse(req, status, message, { ...(code ? { code } : {}), mode: 'batch' });
    const b = body as Record<string, unknown>;
    if (b.wireVersion !== CHECK_WIRE_VERSION) {
      return refuse(
        400,
        `Unsupported wire version ${String(b.wireVersion)}; expected ${CHECK_WIRE_VERSION}`,
        'wire_version_mismatch',
      );
    }
    if (typeof b.activityId !== 'string' || !UUID_RE.test(b.activityId)) {
      return refuse(400, 'activityId must be a UUID', 'bad_activity_id');
    }
    if (typeof b.versionId !== 'string' || !UUID_RE.test(b.versionId)) {
      return refuse(400, 'versionId must be a UUID', 'bad_version_id');
    }
    const checks = b.checks;
    if (!Array.isArray(checks) || checks.length < 2 || checks.length > MAX_BATCH_SECTIONS) {
      return refuse(400, `A batch carries 2 to ${MAX_BATCH_SECTIONS} sections`, 'bad_batch');
    }
    const sectionIds = new Set<string>();
    const keys = new Set<string>();
    for (const entry of checks) {
      if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
        return refuse(400, 'Every batch entry must be an object', 'bad_batch');
      }
      const e = entry as Record<string, unknown>;
      if (typeof e.sectionId !== 'string' || e.sectionId.length === 0) {
        return refuse(400, 'Every batch entry names a section', 'bad_batch');
      }
      if (sectionIds.has(e.sectionId) || (typeof e.idempotencyKey === 'string' && keys.has(e.idempotencyKey))) {
        return refuse(400, 'A section or key appears twice in one batch', 'duplicate_entry');
      }
      sectionIds.add(e.sectionId);
      if (typeof e.idempotencyKey === 'string') keys.add(e.idempotencyKey);
    }

    // Each entry through the single check's own validator. A bad entry fails
    // ALONE, so the store can drop that one refused key (B4 of the code
    // review) while the other sections go ahead.
    type Entry = { index: number; sectionId: string } & (
      | { request: CheckRequest }
      | { failed: BatchEntryResult }
    );
    const entries: Entry[] = (checks as Array<Record<string, unknown>>).map((e, index) => {
      const sectionId = e.sectionId as string;
      const failed = (status: number, code: string, message: string): Entry => ({
        index,
        sectionId,
        failed: { sectionId, ok: false, status, code, message },
      });
      if (new TextEncoder().encode(JSON.stringify(e)).byteLength > MAX_BODY_BYTES) {
        return failed(413, 'too_large', 'Request too large');
      }
      if (e.form !== undefined) {
        // No DoL in a batch (B1): its form and allowance belong to it alone.
        return failed(400, 'dol_not_batchable', 'The DoL is checked on its own');
      }
      const v = validateCheckRequest({
        wireVersion: CHECK_WIRE_VERSION,
        activityId: b.activityId,
        versionId: b.versionId,
        sectionId,
        idempotencyKey: e.idempotencyKey,
        responses: e.responses,
      });
      return v.ok
        ? { index, sectionId, request: v.request }
        : failed(400, v.failure.code, v.failure.message);
    });

    // ---- The authorization chain, ONCE, as the CALLER ----------------------
    const {
      data: version,
      error: authError,
      status: authHttpStatus,
    } = await db.versionForCheck(authHeader, b.activityId, b.versionId);
    if (authError) {
      const failure = rpcFailure('check-activity batch', authError, authHttpStatus);
      return refuse(failure.status, failure.message);
    }
    if (!version) return refuse(404, 'Not available');
    const studentId = jwtSub(authHeader);
    if (!studentId) {
      console.error('[check-activity] authorized batch carried no sub claim');
      return refuse(500, 'Could not identify the student');
    }

    // ---- The RAW document, ONCE (service role, only now) --------------------
    const { data: versionRow, error: readError } = await db.readVersion(b.versionId);
    if (readError || !versionRow) {
      console.error('[check-activity] batch version read failed:', readError);
      return refuse(500, 'Could not load the activity');
    }
    let upgraded: ReturnType<typeof upgradeActivityDocument>;
    try {
      upgraded = upgradeActivityDocument(versionRow.content);
    } catch (err) {
      if (err instanceof UpgradeError) {
        console.error('[check-activity] batch upgrade failed:', err);
        return refuse(500, 'Could not load the activity', 'upgrade_failed');
      }
      throw err;
    }
    const dolId = findDolSection(upgraded.doc)?.id;
    const order = new Map(
      ((upgraded.doc as { sections?: Array<{ id?: unknown }> }).sections ?? []).map((sec, i) => [sec.id, i]),
    );

    // ---- Each section, in DOCUMENT order ------------------------------------
    const results: BatchEntryResult[] = new Array(entries.length);
    const runnable = entries
      .filter((e): e is Entry & { request: CheckRequest } => 'request' in e)
      .sort((x, y) => (order.get(x.sectionId) ?? Infinity) - (order.get(y.sectionId) ?? Infinity));
    for (const e of entries) if ('failed' in e) results[e.index] = e.failed;
    for (const e of runnable) {
      if (e.sectionId === dolId) {
        results[e.index] = {
          sectionId: e.sectionId,
          ok: false,
          status: 400,
          code: 'dol_not_batchable',
          message: 'The DoL is checked on its own',
        };
        continue;
      }
      let outcome: SectionOutcome;
      try {
        outcome = await gradeAndRecord({ request: e.request, studentId, upgraded, version });
      } catch (err) {
        // The single check's last line of defence, per section: one section's
        // unexpected throw must not cost the others their verdicts.
        console.error('[check-activity] batch section threw', e.sectionId, err);
        outcome = { ok: false, status: 500, message: 'Could not check this section', details: { code: 'internal' } };
      }
      results[e.index] = outcome.ok
        ? { sectionId: e.sectionId, ok: true, result: outcome.body as unknown as SectionCheckResult }
        : {
            sectionId: e.sectionId,
            ok: false,
            status: outcome.status,
            code: typeof outcome.details?.code === 'string' ? outcome.details.code : '',
            message: outcome.message,
          };
    }
    return cors.jsonResponse(req, { wireVersion: CHECK_WIRE_VERSION, mode: 'batch', results });
  }

  /**
   * ONE SECTION, GRADED AND RECORDED — the step a single check and every entry
   * of a batch share (item 6, B1–B3), so there is no second grading path. It
   * runs only AFTER the authorization chain passed and the raw document was
   * read, both by the caller. Its result is exactly the single-check reply, or
   * the status, message and code a single check fails with.
   */
  async function gradeAndRecord(args: {
    request: CheckRequest;
    studentId: string;
    upgraded: ReturnType<typeof upgradeActivityDocument>;
    version: VersionForCheckRow;
  }): Promise<SectionOutcome> {
    const { request, studentId, upgraded, version } = args;
    const idempotencyKey = request.idempotencyKey ?? null;
    const fail = (status: number, message: string, details?: Record<string, unknown>): SectionOutcome => ({
      ok: false,
      status,
      message,
      ...(details ? { details } : {}),
    });
    const ok = (body: Record<string, unknown>): SectionOutcome => ({ ok: true, body });
    // ---- Seeded values (wishlist #6) ---------------------------------------
    // Re-derive from the SAME serveSeed symbol the read path substituted with
    // (the two-spellings rule), then grade the SUBSTITUTED document: the
    // data_plot grader computes its key from the student's own dataset (R4),
    // and outbound feedback/hints/solutions carry values, not templates (R3).
    // Answer-key expressions resolve inside gradeSection via seedValues.
    // D65: the DoL section is graded against the FORM the page names (1 or
    // 2); record_check refuses it unless that is the student's next attempt
    // (dol_form_stale), so a claimed form can never pick an easier key.
    const form = request.form ?? 1;
    const ctx = seedContextFor(upgraded.doc, request.versionId, studentId, request.sectionId, form);
    const gradedDoc = ctx.doc;
    const seedValues = ctx.seedValues;
    const dolSection = findDolSection(upgraded.doc);
    const isDol = dolSection !== null && dolSection.id === request.sectionId;

    // ---- Grade -------------------------------------------------------------
    let result: SectionCheckResult;
    // B4: the parts this section does not have are dropped BEFORE grading and
    // recording, so the stored row holds only what a teacher can see. Inside
    // the try: the walk is the grader's, and throws the grader's errors.
    let responses: SectionResponses;
    try {
      responses =
        responsesInSection(gradedDoc as never, request.sectionId, request.responses) ??
        request.responses;
      result = gradeSection({
        document: gradedDoc as never,
        sectionId: request.sectionId,
        responses,
        seedValues,
        servedOrderings: deps.servedOrderings?.({
          document: gradedDoc,
          versionId: request.versionId,
          studentId,
          sectionId: request.sectionId,
          ...(ctx.seedKey ? { seedKey: ctx.seedKey } : {}),
        }),
      });
    } catch (err) {
      if (err instanceof SectionNotFoundError) {
        // The client asked about a section this version does not have — a
        // stale tab or a bad payload, not a grading failure.
        return fail(400, 'Unknown section', {
          code: 'unknown_section',
        });
      }
      if (err instanceof PhotosMismatchError) {
        return fail(400, 'These photos don’t match this section', {
          code: 'bad_photos',
        });
      }
      if (err instanceof MalformedDocumentError) {
        // The STORED DOCUMENT is structurally broken (B8/D10) — our data, not
        // their request, so a 500 is honest. The typed code is the whole
        // point: the client maps it to its own non-retryable copy instead of
        // the generic "try again", because no number of retries fixes a
        // broken document. On today's path the upgrade step's Zod validation
        // should catch this first — reaching here means a validator gap, and
        // the problems list is the defect report.
        console.error(
          '[check-activity] malformed document',
          JSON.stringify({
            activityId: request.activityId,
            versionId: request.versionId,
            sectionId: request.sectionId,
            problems: err.problems,
          }),
        );
        return fail(500, 'This activity’s content is broken', {
          code: 'malformed_document',
        });
      }
      // A real grading bug. Fail the WHOLE check and write nothing: partial
      // verdicts would be worse than none, and a guessed one worse still. The
      // context line is what turns "a student says checking is broken" into a
      // findable defect.
      console.error(
        '[check-activity] grading failed',
        JSON.stringify({
          activityId: request.activityId,
          versionId: request.versionId,
          sectionId: request.sectionId,
          itemCount: countItems(request.responses),
        }),
        err,
      );
      return fail(500, 'Could not check this section', {
        code: 'grading_failed',
      });
    }

    // ---- Record (atomic with the response the student is about to see) -----
    //
    // THE LOCK IS DERIVED HERE, from the document we just loaded (T1). The
    // refusal itself lives inside `record_check`, after its idempotent-replay
    // lookup and in the same transaction (OV#9): a lost-response retry of the
    // locking check must REPLAY, not 409 — otherwise the one failure mode the
    // idempotency key exists for turns into a permanent lockout of work that
    // was already recorded.
    // The DoL's own allowance overrides the activity's submissionMode for
    // that one section (DL-7, DE-2).
    const locked =
      !isDol &&
      (upgraded.doc as { meta?: { submissionMode?: unknown } }).meta
        ?.submissionMode === 'locked';
    const primary = isDol ? dolPrimary(gradedDoc, request.sectionId) : null;
    const allowance = isDol ? dolAllowance(dolSection.dol) : 1;
    const { data: recorded, error: recordError } = await db.recordCheck({
      studentId,
      activityId: request.activityId,
      versionId: request.versionId,
      sectionId: request.sectionId,
      responses,
      verdicts: result.items,
      idempotencyKey,
      locked,
      sectionTotal: sectionCountOf(upgraded.doc),
      ...(isDol
        ? {
            dol: {
              maxAttempts: allowance,
              expectedAttempt: form,
              rubricPrimary: primary?.rubric === true,
              primaryCorrect: primaryCorrect(primary, result.items),
            },
          }
        : {}),
    });
    if (recordError) {
      const msg = recordError.message ?? '';
      // 409, and a code of its own. The client maps it to copy that never says
      // "try again": there is no unlock in v1 — not for the student, not for
      // the teacher — so a retry can never succeed. It is also the ONLY way a
      // second device (or a cleared buffer) discovers a lock it never saw.
      if (msg.includes('section_locked')) {
        return fail(409, 'This section is already checked and locked', {
          code: 'section_locked',
        });
      }
      if (msg.includes('rate_limited')) {
        return fail(429, 'Too many checks — slow down', {
          code: 'rate_limited',
        });
      }
      // D65: the page is a form behind (another device took the attempt, or
      // the retake opened since) — reload it; and the retake is not open yet.
      if (msg.includes('dol_form_stale')) {
        return fail(409, 'This check has changed — reload the page', {
          code: 'dol_form_stale',
        });
      }
      // 0094's trigger (media-submissions.md §3.2). photos_off: the switch went
      // off since the student added the photo. photo_not_uploaded: a ref whose
      // bytes never arrived (the client sends ids only after the upload, so
      // this is a broken or hand-built client). photo_not_yours / bad_photos:
      // tampering, or a client bug — never a retry.
      if (msg.includes('photos_off')) {
        return fail(409, 'Photo answers are turned off', {
          code: 'photos_off',
        });
      }
      if (msg.includes('photo_not_uploaded')) {
        return fail(409, 'A photo hasn’t finished uploading', {
          code: 'photo_not_uploaded',
        });
      }
      if (msg.includes('photo_not_yours') || msg.includes('bad_photos')) {
        return fail(400, 'These photos can’t be handed in here', {
          code: 'bad_photos',
        });
      }
      if (msg.includes('dol_retake_not_yet')) {
        return fail(409, 'Your retake isn’t open yet', {
          code: 'dol_retake_not_yet',
        });
      }
      // Nothing was written, so nothing is half-done; the student retries and
      // gets a complete check. Returning verdicts we failed to record would
      // make the screen and the teacher's view disagree.
      console.error('[check-activity] record_check failed:', recordError);
      return fail(500, 'Could not save this check', {
        code: 'record_failed',
      });
    }

    // A replay returns the verdicts of the ORIGINAL check, so a retried
    // request is byte-identical to the response that was lost in transit.
    const items =
      recorded?.replayed && recorded.verdicts
        ? isDol
          ? dolItemsWithoutHints(recorded.verdicts as SectionCheckResult['items'], result.items)
          : (recorded.verdicts as SectionCheckResult['items'])
        : result.items;

    // Slice 2b: photos the check named but could not hand in (0094 stored them
    // as removed) are told to the student on the block's own item. A failed
    // read costs the note, never the check.
    let itemsOut = items;
    if (Object.keys(request.responses.photos).length > 0 && recorded?.check_id && db.checkPhotos) {
      const { data: row } = await db.checkPhotos(recorded.check_id).catch(() => ({ data: null }));
      const stored = (row?.responses as { photos?: Record<string, Array<{ id?: unknown; removed?: unknown }>> } | null)?.photos ?? {};
      for (const [blockId, refs] of Object.entries(stored)) {
        const gone = (Array.isArray(refs) ? refs : [])
          .filter((r) => r?.removed === true && typeof r.id === 'string')
          .map((r) => r.id as string);
        if (gone.length > 0 && itemsOut[blockId]) {
          itemsOut = { ...itemsOut, [blockId]: { ...itemsOut[blockId]!, removedPhotos: gone } };
        }
      }
    }

    // DL-8: on the DoL, worked solutions wait until the last attempt or the
    // pass — form 1's solution is the method for form 2.
    const attempts = recorded?.attempt_number ?? form;
    const passed = recorded?.dol_passed === true;
    const dolState = isDol ? { attempts, allowance, passed } : undefined;
    return ok({
      ...result,
      ...(dolState ? { dol: dolState, solutions: withholdSolutions(dolState) ? {} : result.solutions } : {}),
      items: itemsOut,
      attemptNumber: recorded?.attempt_number,
      // The stale-version advisory (ruling S4-T5): the student keeps working
      // against the version they were served — a mid-period republish never
      // breaks a check — and the client offers a non-destructive reload.
      ...(version.is_current
        ? {}
        : { currentVersionId: version.current_version_id }),
    });
  }

  // THE LAST LINE OF DEFENCE (2026-11-26). Anything that throws past the
  // handler's own catches used to leave through Deno.serve as a bare 500 with
  // NO CORS headers, which a browser reports as a network failure: the client
  // could not tell a server bug from being offline, and nothing was logged
  // under this function's name. Now it is a typed 500 the client can read.
  return async function handleCheckActivityGuarded(req: Request): Promise<Response> {
    try {
      return await handleCheckActivity(req);
    } catch (err) {
      console.error('[check-activity] unhandled error', err);
      return cors.errorResponse(req, 500, 'Could not check this section', { code: 'internal' });
    }
  };
}
