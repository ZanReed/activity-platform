// =============================================================================
// check-client.test.ts — the client side of checking (S4 T8)
// -----------------------------------------------------------------------------
// Three things the student actually experiences, none of which the server can
// guarantee on its own:
//
//   1. FAILURES ARE DISTINGUISHABLE. A stale tab, an expired session, an
//      offline blip and a broken grader must not collapse into one "try again",
//      because retrying fixes exactly one of them. `kind` is the whole
//      vocabulary a retry decision derives from (the write-only `retryable`
//      boolean that used to ride along was deleted 2026-08-06, A15).
//   2. A RETRY DOES NOT COST AN ATTEMPT. The idempotency key survives a failed
//      check and is reused; a deliberate re-check gets a fresh one.
//   3. A REPUBLISH DOES NOT BREAK A CHECK. The advisory rides a SUCCESSFUL
//      response; it must never turn a good check into an error.
// =============================================================================

import { describe, expect, it, vi } from 'vitest';
import { isCheckKey } from '../src/server/check-activity-handler.js';
import { UUID_RE } from '../src/server/uuid.js';
import {
  CheckError,
  checkErrorFor,
  createHttpCheckService,
} from '../src/client/httpCheckService.js';
import { createViewerStore } from '../src/store/store.js';
import {
  CHECK_WIRE_VERSION,
  type BatchCheckRequest,
  type CheckRequest,
  type CheckService,
  type SectionCheckResult,
} from '../src/check/wire.js';
import { TEST_USER_ID } from './helpers/ids.js';

const ACTIVITY = 'a1';
const VERSION = 'v1';

function okResult(over: Partial<SectionCheckResult> = {}): SectionCheckResult {
  return {
    wireVersion: CHECK_WIRE_VERSION,
    sectionId: 's1',
    items: {},
    solutions: {},
    ...over,
  };
}

// ---- the error taxonomy ------------------------------------------------------

describe('check failures are distinguishable', () => {
  it('reads the code from the REAL server body shape (details.code)', () => {
    // REGRESSION PIN. `_shared/cors.ts` errorResponse emits
    //   { error: "…", details: { code: "…" } }
    // and this mapping used to read `body.code` — top level. The result was a
    // stale tab falling through to the generic un-retryable 'unknown', so a
    // student saw a dead end instead of "reload". Both the client and the
    // handler unit tests passed, because both were written against the same
    // wrong assumption; only the live E2E saw the real bytes.
    const err = checkErrorFor(400, {
      error: 'Unsupported wire version 99; expected 2',
      details: { code: 'wire_version_mismatch' },
    });
    expect(err.kind).toBe('stale_client');
    expect(err.message).toMatch(/reload/i);
  });

  it('surfaces the server message from `error`, the key the helper uses', () => {
    const err = checkErrorFor(422, { error: 'responses.blanks must map id → string' });
    expect(err.message).toContain('responses.blanks');
  });

  it('still honours a top-level code, so a helper change cannot silently re-break it', () => {
    const err = checkErrorFor(400, { code: 'wire_version_mismatch' });
    expect(err.kind).toBe('stale_client');
  });

  it.each([
    [401, {}, 'unauthenticated'],
    [403, {}, 'unauthenticated'],
    [404, {}, 'unavailable'],
    [429, {}, 'rate_limited'],
    [500, {}, 'server_error'],
    [503, {}, 'server_error'],
  ])('maps %s to %s', (status, body, kind) => {
    const err = checkErrorFor(status as number, body);
    expect(err.kind).toBe(kind);
  });

  it('prefers the server code over the status for a rate limit', () => {
    expect(checkErrorFor(400, { code: 'rate_limited' }).kind).toBe('rate_limited');
  });

  it('maps malformed_document to its own kind, out of the retryable 500 bucket', () => {
    // The D29 amendment: the server sends B8's typed failure as a 500, and
    // the bare-status arm would dress that as retryable server_error — a
    // student pressing Retry forever against broken stored data. The code
    // must win over the status, in the real nested body shape.
    const err = checkErrorFor(500, {
      error: 'This activity’s content is broken',
      details: { code: 'malformed_document' },
    });
    expect(err.kind).toBe('malformed_document');
  });

  it('treats an unrecognised 4xx as OUR bug', () => {
    // A student cannot fix a malformed request, so inviting them to try again
    // would be a lie dressed as help.
    const err = checkErrorFor(422, { message: 'nope' });
    expect(err.kind).toBe('unknown');
  });

  it('reports a network failure as offline', async () => {
    const service = createHttpCheckService({
      checkUrl: 'https://x.test/check',
      getAccessToken: () => 'token',
      fetchImpl: (() => Promise.reject(new TypeError('failed to fetch'))) as never,
    });
    await expect(
      service.checkSection({
        wireVersion: CHECK_WIRE_VERSION,
        activityId: ACTIVITY,
        versionId: VERSION,
        sectionId: 's1',
        responses: {
          blanks: {}, choices: {}, matches: {}, correspondences: {}, orderings: {}, freeText: {}, graphs: {}, photos: {},
        },
      }),
    ).rejects.toMatchObject({ kind: 'offline' });
  });

  it('reports a missing session without calling the network at all', async () => {
    const fetchImpl = vi.fn();
    const service = createHttpCheckService({
      checkUrl: 'https://x.test/check',
      getAccessToken: () => null,
      fetchImpl: fetchImpl as never,
    });
    await expect(
      service.checkSection({} as CheckRequest),
    ).rejects.toBeInstanceOf(CheckError);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('treats a grader on a different wire version as a stale tab', async () => {
    const service = createHttpCheckService({
      checkUrl: 'https://x.test/check',
      getAccessToken: () => 'token',
      fetchImpl: (async () =>
        new Response(JSON.stringify({ ...okResult(), wireVersion: 99 }), {
          status: 200,
        })) as never,
    });
    await expect(
      service.checkSection({} as CheckRequest),
    ).rejects.toMatchObject({ kind: 'stale_client' });
  });
});

// ---- idempotency -------------------------------------------------------------

/** A CheckService whose outcome the test drives, recording every request. */
function scriptedService(): CheckService & {
  calls: CheckRequest[];
  failNext: (err: unknown) => void;
} {
  const calls: CheckRequest[] = [];
  let pendingFailure: unknown = null;
  return {
    calls,
    failNext(err) {
      pendingFailure = err;
    },
    async checkSection(request) {
      calls.push(structuredClone(request));
      if (pendingFailure) {
        const err = pendingFailure;
        pendingFailure = null;
        throw err;
      }
      return okResult({ sectionId: request.sectionId });
    },
    async fetchReleasedFeedback() {
      return { graded: false, blocks: {} };
    },
  };
}

describe('a retry must not cost a student an extra attempt', () => {
  it('reuses the SAME idempotency key when a failed check is retried', async () => {
    // Cold starts were measured at 3-4 s — long enough for a student to give up
    // and press Check again. Without a stable key their teacher sees two
    // attempts for one piece of work.
    const service = scriptedService();
    const store = createViewerStore({
      userId: TEST_USER_ID,
      activityId: ACTIVITY,
      versionId: VERSION,
      checkService: service,
    });

    service.failNext(new CheckError('offline', 'nope'));
    await store.checkSection('s1', {});
    await store.checkSection('s1', {});

    expect(service.calls).toHaveLength(2);
    expect(service.calls[0]!.idempotencyKey).toBeDefined();
    expect(service.calls[1]!.idempotencyKey).toBe(service.calls[0]!.idempotencyKey);
    // B4: check-activity refuses a key that is not a UUID (or the pre-B4
    // shape), so the store's default key is held to the SERVER's own rule.
    expect(isCheckKey(service.calls[0]!.idempotencyKey)).toBe(true);
    expect(UUID_RE.test(service.calls[0]!.idempotencyKey!)).toBe(true);
  });

  it('drops a key the server refused (B4), so the next Check mints a fresh one', async () => {
    const service = scriptedService();
    const store = createViewerStore({
      userId: TEST_USER_ID,
      activityId: ACTIVITY,
      versionId: VERSION,
      checkService: service,
    });
    service.failNext(checkErrorFor(400, { details: { code: 'bad_idempotency_key' } }));
    await store.checkSection('s1', {});
    await store.checkSection('s1', {});
    expect(service.calls).toHaveLength(2);
    expect(service.calls[1]!.idempotencyKey).not.toBe(service.calls[0]!.idempotencyKey);
  });

  it('mints a FRESH key for a deliberate re-check after success', async () => {
    // Re-checking is meant to create a new attempt (parity 7.1A), so collapsing
    // it into the previous one would lose the student's revision history.
    const service = scriptedService();
    const store = createViewerStore({
      userId: TEST_USER_ID,
      activityId: ACTIVITY,
      versionId: VERSION,
      checkService: service,
    });

    await store.checkSection('s1', {});
    await store.checkSection('s1', {});

    expect(service.calls[1]!.idempotencyKey).not.toBe(
      service.calls[0]!.idempotencyKey,
    );
  });

  it('keys are per section, so two sections never share an attempt', async () => {
    const service = scriptedService();
    const store = createViewerStore({
      userId: TEST_USER_ID,
      activityId: ACTIVITY,
      versionId: VERSION,
      checkService: service,
    });
    await store.checkSection('s1', {});
    await store.checkSection('s2', {});
    expect(service.calls[0]!.idempotencyKey).not.toBe(
      service.calls[1]!.idempotencyKey,
    );
  });

  it('generates unique keys without depending on crypto being present', async () => {
    const service = scriptedService();
    const store = createViewerStore({
      userId: TEST_USER_ID,
      activityId: ACTIVITY,
      versionId: VERSION,
      checkService: service,
    });
    for (let i = 0; i < 25; i++) await store.checkSection(`s${i}`, {});
    const keys = new Set(service.calls.map((c) => c.idempotencyKey));
    expect(keys.size).toBe(25);
  });
});

// ---- the failure kind reaches the UI -----------------------------------------

describe('the store records WHICH failure happened', () => {
  it('carries the kind and retryability into section status', async () => {
    const service = scriptedService();
    const store = createViewerStore({
      userId: TEST_USER_ID,
      activityId: ACTIVITY,
      versionId: VERSION,
      checkService: service,
    });
    service.failNext(new CheckError('stale_client', 'out of date'));
    await store.checkSection('s1', {});

    expect(store.getState().sections.s1).toMatchObject({
      phase: 'error',
      kind: 'stale_client',
    });
  });

  it('keeps every response intact when a check fails', async () => {
    const service = scriptedService();
    const store = createViewerStore({
      userId: TEST_USER_ID,
      activityId: ACTIVITY,
      versionId: VERSION,
      checkService: service,
    });
    store.setBlank('b1', '42');
    service.failNext(new CheckError('server_error', 'boom'));
    await store.checkSection('s1', { blanks: ['b1'] });

    expect(store.getState().responses.blanks.b1).toBe('42');
  });
});

// ---- the stale-version advisory ---------------------------------------------

describe('a mid-period republish never breaks a check (ruling S4-T5)', () => {
  it('records the newer version WITHOUT failing the check', async () => {
    const service: CheckService = {
      async checkSection(request) {
        return {
          ...okResult({ sectionId: request.sectionId }),
          currentVersionId: 'v2',
        } as SectionCheckResult;
      },
      async fetchReleasedFeedback() {
        return { graded: false, blocks: {} };
      },
    };
    const store = createViewerStore({
      userId: TEST_USER_ID,
      activityId: ACTIVITY,
      versionId: VERSION,
      checkService: service,
    });

    await store.checkSection('s1', {});
    const state = store.getState();

    // The check SUCCEEDED. The advisory is additional information, not an error.
    expect(state.sections.s1?.phase).toBe('checked');
    expect(state.newerVersionId).toBe('v2');
  });

  it('does not flag the version the student is already on', async () => {
    const service: CheckService = {
      async checkSection(request) {
        return {
          ...okResult({ sectionId: request.sectionId }),
          currentVersionId: VERSION,
        } as SectionCheckResult;
      },
      async fetchReleasedFeedback() {
        return { graded: false, blocks: {} };
      },
    };
    const store = createViewerStore({
      userId: TEST_USER_ID,
      activityId: ACTIVITY,
      versionId: VERSION,
      checkService: service,
    });
    await store.checkSection('s1', {});
    expect(store.getState().newerVersionId).toBeUndefined();
  });

  it('stays silent when the server sends no advisory', async () => {
    const service = scriptedService();
    const store = createViewerStore({
      userId: TEST_USER_ID,
      activityId: ACTIVITY,
      versionId: VERSION,
      checkService: service,
    });
    await store.checkSection('s1', {});
    expect(store.getState().newerVersionId).toBeUndefined();
  });
});

// ---- released feedback (0034 G5/G14) ----------------------------------------
// The degrade rows are CRITICAL, not thorough: this call is the only network
// dependency this slice adds to the student's read path, and the offline-reopen
// guarantee S9 Drop 5 made true for the first time has to survive it failing.
describe('fetchReleasedFeedback', () => {
  const OPTS = { checkUrl: 'https://x.test/check', getAccessToken: () => 'token' };

  it('maps PostgREST rows into the wire shape', async () => {
    const service = createHttpCheckService({
      ...OPTS,
      releasedFeedback: async () => [
        {
          block_id: 'b1',
          criteria: [{ criterionId: 'c1', earned: 3, maxPoints: 4, feedback: 'clear' }],
          general_feedback: 'Nice reasoning.',
          graded_at: '2026-08-15T00:00:00Z',
          attempt_number: 2,
          activity_version_id: 'v1',
          has_grader: true,
          stale: false,
        },
      ],
    });
    const result = await service.fetchReleasedFeedback('a1');
    expect(result.graded).toBe(true);
    expect(result.blocks.b1?.feedbackText).toBe('Nice reasoning.');
    expect(result.blocks.b1?.criteria[0]).toMatchObject({
      criterionId: 'c1', earned: 3, maxPoints: 4, feedbackText: 'clear',
    });
    expect(result.blocks.b1?.attemptNumber).toBe(2);
    expect(result.blocks.b1?.hasGrader).toBe(true);
  });

  it('CRITICAL: a failing read degrades to ungraded, never a throw', async () => {
    const service = createHttpCheckService({
      ...OPTS,
      releasedFeedback: async () => {
        throw new Error('network is gone');
      },
    });
    await expect(service.fetchReleasedFeedback('a1')).resolves.toEqual({
      graded: false,
      blocks: {},
    });
  });

  it('CRITICAL: no source configured is ungraded, not a crash', async () => {
    const service = createHttpCheckService(OPTS);
    await expect(service.fetchReleasedFeedback('a1')).resolves.toEqual({
      graded: false,
      blocks: {},
    });
  });

  it('drops malformed criteria instead of rendering NaN at a student', async () => {
    const service = createHttpCheckService({
      ...OPTS,
      releasedFeedback: async () => [
        {
          block_id: 'b1',
          criteria: [{ criterionId: 'c1', earned: 'oops', maxPoints: null }],
          general_feedback: null,
          graded_at: '2026-08-15T00:00:00Z',
          attempt_number: 1,
          activity_version_id: 'v1',
          has_grader: false,
          stale: true,
        } as never,
      ],
    });
    const result = await service.fetchReleasedFeedback('a1');
    expect(result.blocks.b1?.criteria).toEqual([]);
    expect(result.blocks.b1?.stale).toBe(true);
    expect(result.blocks.b1?.hasGrader).toBe(false);
  });
});

// =============================================================================
// checkSections — a grouped check in one request (item 6, B5/B6). An older
// server's refusal is 'unsupported' (the store then sends singles); the new
// server marks every whole-batch refusal `details.mode: 'batch'`, so a real
// refusal is never mistaken for an older server.
// =============================================================================
describe('checkSections (item 6)', () => {
  const batchReq: BatchCheckRequest = {
    wireVersion: CHECK_WIRE_VERSION,
    mode: 'batch',
    activityId: ACTIVITY,
    versionId: VERSION,
    checks: [
      { sectionId: 's1', idempotencyKey: 'k1', responses: {} as never },
      { sectionId: 's2', idempotencyKey: 'k2', responses: {} as never },
    ],
  };
  const service = (status: number, body: unknown) =>
    createHttpCheckService({
      checkUrl: 'https://edge.test/check-activity',
      getAccessToken: () => 'tok',
      fetchImpl: (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch,
    });

  it('an older server (400 bad_section_id or 413, no batch marker) is UNSUPPORTED, not an error', async () => {
    for (const [status, body] of [
      [400, { error: 'sectionId is required', details: { code: 'bad_section_id' } }],
      [413, { error: 'Request too large' }],
    ] as const) {
      await expect(service(status, body).checkSections!(batchReq)).resolves.toEqual({ kind: 'unsupported' });
    }
  });

  it('a refusal the batch handler MARKED is a real error, typed (never a fallback)', async () => {
    await expect(
      service(400, { error: 'x', details: { code: 'wire_version_mismatch', mode: 'batch' } }).checkSections!(batchReq),
    ).rejects.toMatchObject({ kind: 'stale_client' });
    await expect(
      service(400, { error: 'x', details: { code: 'duplicate_entry', mode: 'batch' } }).checkSections!(batchReq),
    ).rejects.toMatchObject({ kind: 'unknown' });
  });

  it('other whole-request failures throw as a single check would', async () => {
    await expect(service(401, { error: 'x' }).checkSections!(batchReq)).rejects.toMatchObject({ kind: 'unauthenticated' });
    await expect(service(500, { error: 'x', details: { mode: 'batch' } }).checkSections!(batchReq)).rejects.toMatchObject({
      kind: 'server_error',
    });
    const offline = createHttpCheckService({
      checkUrl: 'https://edge.test/check-activity',
      getAccessToken: () => 'tok',
      fetchImpl: (async () => {
        throw new TypeError('Failed to fetch');
      }) as unknown as typeof fetch,
    });
    await expect(offline.checkSections!(batchReq)).rejects.toMatchObject({ kind: 'offline' });
  });

  it('per-section results: successes pass through, failures typed from their own status and code', async () => {
    const out = await service(200, {
      wireVersion: CHECK_WIRE_VERSION,
      mode: 'batch',
      results: [
        { sectionId: 's1', ok: true, result: okResult({ sectionId: 's1' }) },
        { sectionId: 's2', ok: false, status: 409, code: 'section_locked', message: 'locked' },
      ],
    }).checkSections!(batchReq);
    expect(out.kind).toBe('results');
    const results = out.kind === 'results' ? out.results : [];
    expect(results[0]).toMatchObject({ sectionId: 's1', result: { sectionId: 's1' } });
    expect(results[1]).toMatchObject({ sectionId: 's2', error: { kind: 'locked', code: 'section_locked' } });
  });

  it('an entry marked ok with no result is that entry\'s error, never a crash', async () => {
    const out = await service(200, {
      wireVersion: CHECK_WIRE_VERSION,
      mode: 'batch',
      results: [{ sectionId: 's1', ok: true }],
    }).checkSections!(batchReq);
    expect(out.kind === 'results' && out.results[0]).toMatchObject({ sectionId: 's1', error: { kind: 'unknown' } });
  });

  it('a 200 we cannot read is "unknown", never "this page is out of date"', async () => {
    const svc = createHttpCheckService({
      checkUrl: 'https://edge.test/check-activity',
      getAccessToken: () => 'tok',
      fetchImpl: (async () => new Response('<html>oops</html>', { status: 200 })) as unknown as typeof fetch,
    });
    await expect(svc.checkSections!(batchReq)).rejects.toMatchObject({ kind: 'unknown' });
  });

  it('a 200 that is not a batch reply is an error, not a silent success', async () => {
    await expect(
      service(200, { wireVersion: CHECK_WIRE_VERSION, sectionId: 's1', items: {} }).checkSections!(batchReq),
    ).rejects.toMatchObject({ kind: 'unknown' });
  });
});
