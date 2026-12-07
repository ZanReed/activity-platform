// =============================================================================
// checkGroupBatch.test.ts — a grouped check in ONE request (efficiency audit
// item 6; docs/design/one-request-open-and-check.md, B1–B7, ruled 2026-12-07)
// -----------------------------------------------------------------------------
// When the check service can batch, a group of two or more READY members goes
// as one request. Each member still runs the single check's own before and
// after steps, so what has to hold is everything checkGroupStore.test.ts pins
// for the per-section path, plus:
//
//   - one request for the group; each member with its OWN key and item ids;
//   - every result lands in ONE store update (no half-landed group in between);
//   - a member's failure is that member's alone, typed as a single check's;
//   - a whole-request failure reaches every member (offline → queued);
//   - an older server ('unsupported') → the same members singly, SAME keys;
//   - a member whose photo is still uploading is queued, never batched;
//   - more than MAX_BATCH_SECTIONS → several batches, a lone leftover singly.
// =============================================================================

import { describe, expect, it } from 'vitest';
import { CheckError, createViewerStore, groupStatus } from '../src/index.js';
import type { CheckRequest, CheckService, SectionCheckResult } from '../src/index.js';
import type { BatchCheckOutcome, BatchCheckRequest } from '../src/check/wire.js';
import { MAX_BATCH_SECTIONS } from '../src/check/wire.js';
import { TEST_USER_ID } from './helpers/ids.js';

const ACTIVITY = 'aaaaaaaa-0000-4000-8000-000000000001';
const VERSION = 'bbbbbbbb-0000-4000-8000-000000000001';

const ITEMS: Record<string, { blanks?: string[]; freeText?: string[]; photos?: string[] }> = {
  s1: { blanks: ['b1'] },
  s2: { blanks: ['b2'] },
  s3: { freeText: ['essay-3'] },
};

const ok = (sectionId: string): SectionCheckResult => ({
  wireVersion: 4 as SectionCheckResult['wireVersion'],
  sectionId,
  items: {},
  solutions: {},
});

/** A batching service, scripted per section; `outcome` overrides the whole. */
function batchService(opts: {
  perSection?: Record<string, Error>;
  whole?: Error | 'unsupported';
  drop?: string[];
} = {}): CheckService & { batches: BatchCheckRequest[]; singles: CheckRequest[] } {
  const batches: BatchCheckRequest[] = [];
  const singles: CheckRequest[] = [];
  return {
    batches,
    singles,
    async checkSection(request) {
      singles.push(request);
      const e = opts.perSection?.[request.sectionId];
      if (e) throw e;
      return ok(request.sectionId);
    },
    async checkSections(request): Promise<BatchCheckOutcome> {
      batches.push(request);
      if (opts.whole === 'unsupported') return { kind: 'unsupported' };
      if (opts.whole) throw opts.whole;
      return {
        kind: 'results',
        results: request.checks
          .filter((c) => !opts.drop?.includes(c.sectionId))
          .map((c) => {
            const e = opts.perSection?.[c.sectionId];
            return e ? { sectionId: c.sectionId, error: e } : { sectionId: c.sectionId, result: ok(c.sectionId) };
          }),
      };
    },
    async fetchReleasedFeedback() {
      return { graded: false, blocks: {} };
    },
  };
}

function makeStore(service: CheckService) {
  return createViewerStore({ userId: TEST_USER_ID, activityId: ACTIVITY, versionId: VERSION, checkService: service });
}

describe('a grouped check goes as ONE request', () => {
  it('one batch, no singles; each member with its own key and its own items', async () => {
    const service = batchService();
    const store = makeStore(service);
    store.setBlank('b1', '1');
    store.setBlank('b2', '2');
    store.setFreeText('essay-3', 'because');
    await store.checkGroup(['s1', 's2', 's3'], ITEMS);
    expect(service.singles).toHaveLength(0);
    expect(service.batches).toHaveLength(1);
    const b = service.batches[0]!;
    expect(b).toMatchObject({ mode: 'batch', activityId: ACTIVITY, versionId: VERSION });
    expect(b.checks.map((c) => c.sectionId)).toEqual(['s1', 's2', 's3']);
    expect(new Set(b.checks.map((c) => c.idempotencyKey)).size).toBe(3);
    expect(b.checks[0]!.responses.blanks).toEqual({ b1: '1' });
    expect(b.checks[1]!.responses.blanks).toEqual({ b2: '2' });
    expect(b.checks[2]!.responses.freeText).toEqual({ 'essay-3': 'because' });
    for (const id of ['s1', 's2', 's3']) expect(store.getState().sections[id]?.phase).toBe('checked');
    expect(store.getState().inFlight).toEqual({}); // success clears every key
  });

  it('every result lands in ONE update: never a half-landed group', async () => {
    const store = makeStore(batchService());
    const seen: string[] = [];
    store.subscribe(() => {
      const phases = ['s1', 's2', 's3'].map((id) => store.getState().sections[id]?.phase ?? 'none');
      seen.push(phases.join(','));
    });
    await store.checkGroup(['s1', 's2', 's3'], ITEMS);
    expect(seen.at(-1)).toBe('checked,checked,checked');
    // No update ever showed some members checked while others still checking.
    expect(seen.filter((p) => p.includes('checked') && p.includes('checking'))).toEqual([]);
  });

  it('a member\'s failure is that member\'s alone, typed as a single check\'s (partial, not failed)', async () => {
    const locked = new CheckError('locked', 'This section is already checked and locked.', 409);
    const store = makeStore(batchService({ perSection: { s2: locked } }));
    await store.checkGroup(['s1', 's2', 's3'], ITEMS);
    const sections = store.getState().sections;
    expect(sections.s1?.phase).toBe('checked');
    expect(sections.s2).toMatchObject({ phase: 'error', kind: 'locked' });
    expect(sections.s3?.phase).toBe('checked');
    expect(groupStatus(['s1', 's2', 's3'], sections).phase).not.toBe('checked');
  });

  it('a refused key is dropped for THAT member only; the next press mints a fresh one', async () => {
    const refused = Object.assign(new CheckError('unknown', 'bad key', 400), { code: 'bad_idempotency_key' });
    const service = batchService({ perSection: { s2: refused } });
    const store = makeStore(service);
    await store.checkGroup(['s1', 's2'], ITEMS);
    expect(store.getState().inFlight.s2).toBeUndefined();
    expect(store.getState().sections.s1?.phase).toBe('checked');
  });

  it('offline (the whole request): every member is queued, not failed, and keeps its key', async () => {
    const service = batchService({ whole: new CheckError('offline', 'Could not reach the server.') });
    const store = makeStore(service);
    await store.checkGroup(['s1', 's2', 's3'], ITEMS);
    const st = store.getState();
    for (const id of ['s1', 's2', 's3']) {
      expect(st.sections[id]?.phase).toBe('pending');
      expect(st.pending[id]).toBeDefined();
      expect(st.inFlight[id]?.checkId).toBeTruthy();
    }
  });

  it('a retry after a failed request re-sends the SAME keys (a replay, never a second attempt)', async () => {
    const service = batchService({ whole: new CheckError('server_error', 'The grader could not be reached.', 500) });
    const store = makeStore(service);
    await store.checkGroup(['s1', 's2'], ITEMS);
    const first = service.batches[0]!.checks.map((c) => c.idempotencyKey);
    await store.checkGroup(['s1', 's2'], ITEMS);
    expect(service.batches[1]!.checks.map((c) => c.idempotencyKey)).toEqual(first);
  });

  it('an OLDER server (unsupported): the same members singly, with the SAME keys', async () => {
    const service = batchService({ whole: 'unsupported' });
    const store = makeStore(service);
    await store.checkGroup(['s1', 's2', 's3'], ITEMS);
    const batched = service.batches[0]!.checks.map((c) => [c.sectionId, c.idempotencyKey]);
    expect(service.singles.map((r) => [r.sectionId, r.idempotencyKey])).toEqual(batched);
    for (const id of ['s1', 's2', 's3']) expect(store.getState().sections[id]?.phase).toBe('checked');
  });

  it('a member whose photo is still uploading is queued, never batched; the rest go together', async () => {
    const service = batchService();
    const store = makeStore(service);
    store.setPhotos('ph', [{ id: 'local-1', local: true, key: 'local-1' }]);
    const items = { ...ITEMS, s3: { photos: ['ph'] } };
    await store.checkGroup(['s1', 's2', 's3'], items);
    expect(service.batches[0]!.checks.map((c) => c.sectionId)).toEqual(['s1', 's2']);
    expect(store.getState().sections.s3?.phase).toBe('pending');
    expect(service.singles).toHaveLength(0); // the photo section never fired
  });

  it('two ready members of three: still one batch; one ready member: a single check', async () => {
    const service = batchService();
    const store = makeStore(service);
    store.setPhotos('ph', [{ id: 'local-1', local: true, key: 'local-1' }]);
    await store.checkGroup(['s1', 's3'], { ...ITEMS, s3: { photos: ['ph'] } });
    expect(service.batches).toHaveLength(0);
    expect(service.singles.map((r) => r.sectionId)).toEqual(['s1']);
  });

  it(`more than ${MAX_BATCH_SECTIONS} members: several batches, a lone leftover singly`, async () => {
    const service = batchService();
    const store = makeStore(service);
    const ids = Array.from({ length: MAX_BATCH_SECTIONS * 2 + 1 }, (_, i) => `x${i}`);
    const items = Object.fromEntries(ids.map((id) => [id, { blanks: [`b-${id}`] }]));
    await store.checkGroup(ids, items);
    expect(service.batches.map((b) => b.checks.length)).toEqual([MAX_BATCH_SECTIONS, MAX_BATCH_SECTIONS]);
    expect(service.singles.map((r) => r.sectionId)).toEqual([ids.at(-1)]);
    expect(ids.every((id) => store.getState().sections[id]?.phase === 'checked')).toBe(true);
  });

  it('the fallback sends the answers fired at PRESS, not ones typed while the batch was out', async () => {
    const service = batchService({ whole: 'unsupported' });
    const store = makeStore(service);
    store.setBlank('b1', 'at press');
    const original = service.checkSections!.bind(service);
    service.checkSections = async (request) => {
      store.setBlank('b1', 'typed later'); // the student keeps typing meanwhile
      return original(request);
    };
    await store.checkGroup(['s1', 's2'], ITEMS);
    expect(service.singles.find((r) => r.sectionId === 's1')!.responses.blanks).toEqual({ b1: 'at press' });
  });

  it('a member the server did not answer for fails visibly, never stuck in "checking"', async () => {
    const store = makeStore(batchService({ drop: ['s2'] }));
    await store.checkGroup(['s1', 's2'], ITEMS);
    expect(store.getState().sections.s2?.phase).toBe('error');
    expect(store.getState().inFlight.s2?.checkId).toBeTruthy(); // a retry replays
  });

  it('a service without batching (the mock, previews) sends singles, as before', async () => {
    const service = batchService();
    delete (service as Partial<CheckService>).checkSections;
    const store = makeStore(service);
    await store.checkGroup(['s1', 's2'], ITEMS);
    expect(service.singles.map((r) => r.sectionId).sort()).toEqual(['s1', 's2']);
  });
});
