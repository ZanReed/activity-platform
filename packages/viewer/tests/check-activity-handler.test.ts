// =============================================================================
// check-activity-handler.test.ts — branch pins for the check endpoint (S4 T4)
// -----------------------------------------------------------------------------
// The S2 handler's 29 branch pins are the model. Every branch that can return
// something other than a graded section is pinned here, because each one is a
// different thing going wrong for a student mid-lesson and they must not be
// confusable: a stale tab, a malformed payload, a foreign version, a rate
// ceiling, and a real server bug all look identical from the outside unless the
// status and code separate them.
//
// The security pins are ORDERING pins as much as status pins. `authorizationRan`
// / `documentWasRead` record whether each port was touched, so the suite can
// assert that the raw document — answer keys and all — is never fetched before
// the authorization chain has passed, and never at all when it fails. A handler
// that returned the right 404 *after* reading the document would pass a
// status-only test and still be wrong.
// =============================================================================

import { describe, expect, it, vi } from 'vitest';
import {
  createCheckActivityHandler,
  MAX_BODY_BYTES,
  validateCheckRequest,
  validateRestoreRequest,
    type CheckActivityDb,
    type OwnCheckRow,
} from '../src/server/check-activity-handler.js';
import { findSection, inventorySection, MalformedDocumentError } from '../src/server/grading/walk.js';
import type { SectionResponses } from '../src/check/wire.js';

// The ONE mocked module in this file, and only as a pass-through with an
// override hook. The malformed_document branch cannot be reached through the
// real path today: the handler Zod-validates via upgradeActivityDocument
// before grading, so no STORABLE content trips the walk's integrity gate —
// which is exactly why the branch exists (defense in depth for the day a
// validator gap opens). A dormant safeguard still needs its liveness proof
// (P3), so the override fires it once; every other test runs the real engine.
const gradingOverride = vi.hoisted(() => ({
  gradeSection: null as ((...args: never[]) => unknown) | null,
}));
vi.mock('../src/server/grading/index.js', async (importOriginal) => {
  const real = await importOriginal<
    typeof import('../src/server/grading/index.js')
  >();
  return {
    ...real,
    gradeSection: (...args: never[]) =>
      gradingOverride.gradeSection
        ? gradingOverride.gradeSection(...args)
        : (real.gradeSection as (...a: never[]) => unknown)(...args),
  };
});
import type { CorsKit } from '../src/server/get-activity-handler.js';
import { jwtSub as jwtSubject } from '../src/server/jwt.js';
import { CHECK_WIRE_VERSION } from '../src/check/wire.js';
import { authoredFixtureDocument } from '../src/fixtures/index.js';

const doc = authoredFixtureDocument() as unknown as {
  sections: Array<{ id: string }>;
};
const sectionId = doc.sections[0]!.id;

const ACTIVITY = '11111111-1111-4111-8111-111111111111';
const VERSION = '22222222-2222-4222-8222-222222222222';
const OTHER_VERSION = '33333333-3333-4333-8333-333333333333';
const STUDENT = '44444444-4444-4444-8444-444444444444';
const KEY = '55555555-5555-4555-8555-555555555555';

/** A real-shaped JWT: header.payload.signature, payload carrying `sub`. */
function jwt(sub: string = STUDENT): string {
  const payload = btoa(JSON.stringify({ sub })).replace(/=+$/, '');
  return `Bearer header.${payload}.signature`;
}

const cors: CorsKit = {
  corsHeaders: () => ({}),
  handlePreflight: (req) => (req.method === 'OPTIONS' ? new Response(null, { status: 204 }) : null),
  jsonResponse: (_req, body, init) =>
    new Response(JSON.stringify(body), { status: 200, ...init }),
  // MIRRORS supabase/functions/_shared/cors.ts EXACTLY:
  //   { error: message, details?: <details> }
  // It used to spread `details` at the top level, which is not what the real
  // helper does — and that divergence hid a live bug: the client read
  // `body.code`, the server nested it at `body.details.code`, so the
  // stale-client mapping could never fire in production. Both sides passed
  // their own tests because both were written against the same wrong
  // assumption. A double that does not match the real thing is worse than no
  // double at all.
  errorResponse: (_req, status, message, details) =>
    new Response(
      JSON.stringify({ error: message, ...(details ? { details } : {}) }),
      { status },
    ),
};

const unreachable = async (): Promise<never> => {
  throw new Error('a section check reached a practice port');
};
const practiceUnreachable = {
  startMixedSession: unreachable,
  mixedItemForCheck: unreachable,
  readSnapshots: unreachable,
  readAttempts: unreachable,
  recordAttempt: unreachable,
  startDolPractice: unreachable,
  dolItemForCheck: unreachable,
  readDolSnapshots: unreachable,
  readDolAttempts: unreachable,
  recordDolAttempt: unreachable,
};

interface Harness {
  handler: (req: Request) => Promise<Response>;
  authorizationRan: () => boolean;
  documentWasRead: () => boolean;
  recorded: () => unknown[];
}

function harness(
  over: Partial<CheckActivityDb> = {},
  opts: { isCurrent?: boolean; submissionMode?: string } = {},
): Harness {
  let authRan = false;
  let docRead = false;
  const records: unknown[] = [];

  const db: CheckActivityDb = {
    versionForCheck: async () => {
      authRan = true;
      return {
        data: {
          version_id: VERSION,
          version_num: 1,
          is_current: opts.isCurrent ?? true,
          current_version_id: opts.isCurrent === false ? OTHER_VERSION : VERSION,
        },
        error: null,
      };
    },
    readVersion: async () => {
      docRead = true;
      return {
        data: {
          content: opts.submissionMode
            ? { ...doc, meta: { ...(doc as { meta?: object }).meta, submissionMode: opts.submissionMode } }
            : doc,
        },
        error: null,
      };
    },
    ownLatestChecks: async () => ({ data: [], error: null }),
    videoSource: async () => ({ data: [], error: null }),
    recordPauseTry: async () => ({ data: { recorded: true }, error: null }),
    dolState: async () => ({ data: { attempts: 0, retake_open: false, passed: false }, error: null }),
    recordCheck: async (args) => {
      records.push(args);
      return {
        data: {
          check_id: 'c1',
          attempt_number: 1,
          verdicts: null,
          replayed: false,
        },
        error: null,
      };
    },
    ...over,
  };

  return {
    // Section checks never touch the practice ports (practice-handler.test.ts
    // owns those); a call here is a routing bug, so it throws.
    handler: createCheckActivityHandler({ db, cors, practice: practiceUnreachable }),
    authorizationRan: () => authRan,
    documentWasRead: () => docRead,
    recorded: () => records,
  };
}

function post(body: unknown, headers: Record<string, string> = {}): Request {
  return new Request('https://edge.test/check-activity', {
    method: 'POST',
    headers: { Authorization: jwt(), ...headers },
    body: JSON.stringify(body),
  });
}

function validBody(over: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    wireVersion: CHECK_WIRE_VERSION,
    activityId: ACTIVITY,
    versionId: VERSION,
    sectionId,
    responses: { blanks: {} },
    idempotencyKey: KEY,
    ...over,
  };
}

describe('transport', () => {
  it('answers a CORS preflight without touching anything', async () => {
    const h = harness();
    const res = await h.handler(
      new Request('https://edge.test/check-activity', { method: 'OPTIONS' }),
    );
    expect(res.status).toBe(204);
    expect(h.authorizationRan()).toBe(false);
  });

  it('rejects a non-POST method', async () => {
    const h = harness();
    const res = await h.handler(
      new Request('https://edge.test/check-activity', { method: 'GET' }),
    );
    expect(res.status).toBe(405);
  });

  it('rejects a missing Authorization header before reading anything', async () => {
    const h = harness();
    const res = await h.handler(
      new Request('https://edge.test/check-activity', {
        method: 'POST',
        body: JSON.stringify(validBody()),
      }),
    );
    expect(res.status).toBe(401);
    expect(h.documentWasRead()).toBe(false);
  });

  it('rejects an oversized body without parsing it', async () => {
    const h = harness();
    const res = await h.handler(
      new Request('https://edge.test/check-activity', {
        method: 'POST',
        headers: { Authorization: jwt(), 'content-length': String(10 * 1024 * 1024) },
        body: JSON.stringify(validBody()),
      }),
    );
    expect(res.status).toBe(413);
    expect(h.authorizationRan()).toBe(false);
  });

  it('rejects a body that is not JSON', async () => {
    const h = harness();
    const res = await h.handler(
      new Request('https://edge.test/check-activity', {
        method: 'POST',
        headers: { Authorization: jwt() },
        body: 'not json at all',
      }),
    );
    expect(res.status).toBe(400);
  });
});

describe('the authorization chain (ruling S4-B1)', () => {
  it('refuses a version belonging to a DIFFERENT activity, and never reads the document', async () => {
    // THE probe. Solutions come back for every block in a checked section, and
    // "ids ⊆ section" is vacuously true for empty responses — so if a foreign
    // versionId got past this, an empty request would return that activity's
    // entire solution set. The DB says 'Not available'; what this pins is that
    // the handler stops there rather than reading the raw document anyway.
    const h = harness({
      versionForCheck: async () => ({
        data: null,
        error: { message: 'Not available' },
      }),
    });
    const res = await h.handler(post(validBody({ versionId: OTHER_VERSION })));
    expect(res.status).toBe(404);
    expect(h.documentWasRead()).toBe(false);
  });

  it('gives the same 404 for a draft, a deleted, and a missing activity — no oracle', async () => {
    for (const message of ['Not available', 'Not available', 'Not available']) {
      const h = harness({
        versionForCheck: async () => ({ data: null, error: { message } }),
      });
      const res = await h.handler(post(validBody()));
      expect(res.status).toBe(404);
      expect(await res.json()).toMatchObject({ error: 'Not available' });
    }
  });

  it('maps an expired or invalid JWT to 401', async () => {
    const h = harness({
      versionForCheck: async () => ({
        data: null,
        error: { message: 'JWT expired', code: 'PGRST303' },
        status: 401,
      }),
    });
    expect((await h.handler(post(validBody()))).status).toBe(401);
  });

  it('maps an unexpected RPC failure to 500, not to a denial', async () => {
    // A database hiccup must not read as "you may not check this" — the
    // student would blame themselves and the teacher would blame the content.
    const h = harness({
      versionForCheck: async () => ({
        data: null,
        error: { message: 'connection reset' },
      }),
    });
    expect((await h.handler(post(validBody()))).status).toBe(500);
  });

  it('runs authorization BEFORE reading the raw document', async () => {
    const order: string[] = [];
    const h = harness({
      versionForCheck: async () => {
        order.push('authorize');
        return {
          data: {
            version_id: VERSION,
            version_num: 1,
            is_current: true,
            current_version_id: VERSION,
          },
          error: null,
        };
      },
      readVersion: async () => {
        order.push('read');
        return { data: { content: doc }, error: null };
      },
    });
    await h.handler(post(validBody()));
    expect(order).toEqual(['authorize', 'read']);
  });
});

describe('request validation', () => {
  it('reports a wire-version mismatch with its own code, not a generic error', () => {
    // A stale open tab after a wire bump. The viewer maps this to
    // "refresh to continue" rather than "something went wrong".
    const result = validateCheckRequest({ ...validBody(), wireVersion: 99 });
    expect(result.ok).toBe(false);
    expect(result.ok === false && result.failure.code).toBe('wire_version_mismatch');
  });

  it.each([
    ['activityId', { activityId: 'not-a-uuid' }, 'bad_activity_id'],
    ['versionId', { versionId: 'nope' }, 'bad_version_id'],
    ['sectionId', { sectionId: '' }, 'bad_section_id'],
    ['responses', { responses: 'a string' }, 'bad_responses'],
    ['blanks', { responses: { blanks: { a: 5 } } }, 'bad_blanks'],
    ['choices', { responses: { choices: { a: 'not-an-array' } } }, 'bad_choices'],
    ['matches', { responses: { matches: { a: { b: 7 } } } }, 'bad_matches'],
    [
      'correspondences (non-string leaf)',
      { responses: { correspondences: { a: { b: { c: 7 } } } } },
      'bad_correspondences',
    ],
    [
      'correspondences (flat map)',
      { responses: { correspondences: { a: { b: 'target' } } } },
      'bad_correspondences',
    ],
    ['orderings', { responses: { orderings: { a: [1, 2] } } }, 'bad_orderings'],
    ['freeText', { responses: { freeText: { a: [] } } }, 'bad_free_text'],
  ])('rejects a malformed %s', (_label, over, code) => {
    const result = validateCheckRequest({ ...validBody(), ...over });
    expect(result.ok).toBe(false);
    expect(result.ok === false && result.failure.code).toBe(code);
  });

  it('rejects an absurd item count', () => {
    const blanks: Record<string, string> = {};
    for (let i = 0; i < 600; i++) blanks[`b${i}`] = 'x';
    const result = validateCheckRequest({ ...validBody(), responses: { blanks } });
    expect(result.ok === false && result.failure.code).toBe('too_many_items');
  });

  it('rejects a free-text answer that is an attack rather than an essay', () => {
    const result = validateCheckRequest({
      ...validBody(),
      responses: { freeText: { a: 'x'.repeat(200_000) } },
    });
    expect(result.ok === false && result.failure.code).toBe('free_text_too_long');
  });

  it('accepts a well-formed request and defaults every absent category', () => {
    const result = validateCheckRequest(validBody());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.request.responses.choices).toEqual({});
    expect(result.request.responses.graphs).toEqual({});
    expect(result.request.responses.correspondences).toEqual({});
  });

  it('accepts a well-formed correspondences map (item → column → target)', () => {
    const result = validateCheckRequest(
      validBody({
        responses: { correspondences: { block: { item: { col: 'target' } } } },
      }),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.request.responses.correspondences).toEqual({
      block: { item: { col: 'target' } },
    });
  });

  it('never grades or records a rejected request', async () => {
    const h = harness();
    const res = await h.handler(post(validBody({ wireVersion: 99 })));
    expect(res.status).toBe(400);
    expect(h.authorizationRan()).toBe(false);
    expect(h.recorded()).toHaveLength(0);
  });
});

describe('grading failures', () => {
  it('turns an unknown section into a 400, not a 500', async () => {
    const h = harness();
    const res = await h.handler(post(validBody({ sectionId: 'no-such-section' })));
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ details: { code: 'unknown_section' } });
  });

  it('fails the WHOLE check and records nothing when grading throws', async () => {
    // A real server bug. Partial verdicts would be worse than none, and a
    // guessed one worse still — so nothing is written and the student sees the
    // designed "couldn't check" state with every answer intact.
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const h = harness({
      readVersion: async () => ({ data: { content: { sections: 'broken' } }, error: null }),
    });
    const res = await h.handler(post(validBody()));
    expect(res.status).toBe(500);
    expect(h.recorded()).toHaveLength(0);
    // The context line is what makes this findable from a log rather than from
    // a student complaint.
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  it('maps a structurally broken document to 500 + malformed_document, recording nothing', async () => {
    // B8/D10: the typed failure the client maps to its own non-retryable
    // copy. Distinct from grading_failed on purpose — "our data is broken"
    // and "the grader crashed" want different follow-ups, and the problems
    // list in the log line is the defect report.
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    gradingOverride.gradeSection = () => {
      throw new MalformedDocumentError(['block b1: choices is not an array']);
    };
    try {
      const h = harness();
      const res = await h.handler(post(validBody()));
      expect(res.status).toBe(500);
      expect(await res.json()).toMatchObject({
        details: { code: 'malformed_document' },
      });
      expect(h.recorded()).toHaveLength(0);
      expect(spy).toHaveBeenCalledWith(
        '[check-activity] malformed document',
        expect.stringContaining('choices is not an array'),
      );
    } finally {
      gradingOverride.gradeSection = null;
      spy.mockRestore();
    }
  });

  it('reports a document that cannot be loaded as 500', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const h = harness({
      readVersion: async () => ({ data: null, error: { message: 'gone' } }),
    });
    expect((await h.handler(post(validBody()))).status).toBe(500);
    spy.mockRestore();
  });
});

describe('recording', () => {
  it('passes the graded verdicts and the student id to record_check', async () => {
    const h = harness();
    await h.handler(post(validBody()));
    const [record] = h.recorded() as Array<{ studentId: string; verdicts: unknown }>;
    expect(record!.studentId).toBe(STUDENT);
    expect(record!.verdicts).toBeDefined();
  });

  it('maps the rate ceiling to 429 with its own code', async () => {
    const h = harness({
      recordCheck: async () => ({
        data: null,
        error: { message: 'rate_limited: check rate ceiling reached' },
      }),
    });
    const res = await h.handler(post(validBody()));
    expect(res.status).toBe(429);
    expect(await res.json()).toMatchObject({ details: { code: 'rate_limited' } });
  });

  it('refuses to return verdicts it failed to record', async () => {
    // Returning a mark the teacher will never see makes the student's screen
    // and the teacher's view disagree about what happened.
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const h = harness({
      recordCheck: async () => ({ data: null, error: { message: 'disk on fire' } }),
    });
    const res = await h.handler(post(validBody()));
    expect(res.status).toBe(500);
    expect(await res.json()).toMatchObject({ details: { code: 'record_failed' } });
    spy.mockRestore();
  });

  it('forwards an idempotency key so a retry replays instead of double-counting', async () => {
    const h = harness();
    await h.handler(post(validBody({ idempotencyKey: KEY })));
    const [record] = h.recorded() as Array<{ idempotencyKey: string | null }>;
    expect(record!.idempotencyKey).toBe(KEY);
  });

  // B4 (2026-11-27): replay is keyed on (student, key) alone, so a missing,
  // empty or shared key would replay an unrelated check. A UUID is required;
  // the store's pre-B4 shape is accepted for open tabs during the transition.
  it.each([
    ['missing', undefined],
    ['empty', ''],
    ['an arbitrary string', 'attempt-abc'],
    ['a number', 7],
  ])('refuses a %s idempotency key with 400 before authorizing', async (_label, key) => {
    const h = harness();
    const res = await h.handler(post(validBody({ idempotencyKey: key })));
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ details: { code: 'bad_idempotency_key' } });
    expect(h.authorizationRan()).toBe(false);
  });

  it('refuses the pre-B4 client key shape (retired 2026-11-28) and records nothing', async () => {
    const h = harness();
    const res = await h.handler(post(validBody({ idempotencyKey: 'mi1b2c3d-4-k9x8w7v6' })));
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ details: { code: 'bad_idempotency_key' } });
    expect(h.recorded()).toHaveLength(0);
  });

  // -------------------------------------------------------------------------
  // record_check round-trip over the EXTENDED schema (answer-key slice, T6)
  // -------------------------------------------------------------------------
  // A CRITICAL regression pin, and the reason it is critical is the deploy
  // shape: the schema change rides into the GRADING bundle as well as the read
  // one, and a document the grader refuses is a live 500 on every check of
  // every section that contains one of these blocks — not a degraded render, a
  // hard failure in front of a class. The walk's invariant checker rejects a
  // block whose `solution` is not an array, so a field arriving in an
  // unexpected SHAPE is exactly the failure mode with a path to production.
  it('accepts a document carrying the new answer/solution fields', async () => {
    const { ActivityDocument, createEmptyDocument } = await import('@activity/schema');
    const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
    const blocks = [
      {
        id: id(1),
        type: 'short_answer',
        prompt: [{ type: 'text', text: 'Explain.', marks: [] }],
        answer: [{ type: 'text', text: 'Because 2(m+n).', marks: [] }],
        solution: [{ type: 'text', text: 'Factor the 2 out.', marks: [] }],
      },
      {
        id: id(2),
        type: 'essay',
        prompt: [{ type: 'text', text: 'Argue.', marks: [] }],
        answer: [{ type: 'text', text: 'Either side, defended.', marks: [] }],
      },
    ];
    // Parsed, so this is a REAL document — a hand-built shape that only looks
    // valid would test the grader against a document that cannot exist.
    const doc = ActivityDocument.parse({
      ...JSON.parse(JSON.stringify(createEmptyDocument({ title: 'Answer key' }))),
      sections: [
        {
          id: id(9),
          isCheckpoint: false,
          rows: blocks.map((block, i) => ({
            id: id(20 + i),
            gridLines: 'inherit',
            columns: [{ id: id(30 + i), blocks: [block] }],
          })),
        },
      ],
    });

    const h = harness({
      readVersion: async () => ({ data: { content: doc }, error: null }),
    });

    const res = await h.handler(
      post(validBody({ sectionId: id(9), responses: { freeText: { [id(1)]: 'my answer' } } })),
    );
    expect(res.status).toBe(200);
    expect(h.recorded()).toHaveLength(1);

    // The `solution` reaches the student through the RESPONSE (walk.ts's
    // generic collection), while the `answer` reaches nobody — the two fields
    // have different release rules and this is the wire where both are visible.
    const body = JSON.stringify(await res.json());
    expect(body).toContain('Factor the 2 out.');
    expect(body).not.toContain('Because 2(m+n).');
    expect(JSON.stringify(h.recorded())).not.toContain('Because 2(m+n).');
  });

  it('returns the ORIGINAL verdicts on a replay, not a fresh grading', async () => {
    // A retried request must be byte-identical to the response that was lost,
    // otherwise a slow cold start can change a student's marks.
    const original = { 'blank-1': { verdict: 'correct' } };
    const h = harness({
      recordCheck: async () => ({
        data: {
          check_id: 'c1',
          attempt_number: 1,
          verdicts: original,
          replayed: true,
        },
        error: null,
      }),
    });
    const res = await h.handler(post(validBody({ idempotencyKey: KEY })));
    expect((await res.json()).items).toEqual(original);
  });
});

describe('seeded grading glue (wishlist #6)', () => {
  // The walk-level D8 guard lives in seeded-grading.test.ts; THIS pins the
  // handler half: seedVars on the stored meta actually reach the derivation
  // (seeded by versionId + the JWT sub), and the graded document is the
  // SUBSTITUTED one. A handler that forgot to derive would grade the typed
  // value against the literal template string and mark every student wrong.
  const seededDoc = {
    schemaVersion: 2,
    meta: {
      title: 'T',
      seedVars: [{ name: 'a', spec: { kind: 'int', min: 2, max: 9 } }],
    },
    sections: [
      {
        id: sectionId,
        title: 'S',
        rows: [
          {
            id: '99999999-9999-4999-8999-999999999999',
            columns: [
              {
                id: '88888888-8888-4888-8888-888888888888',
                blocks: [
                  {
                    id: '77777777-7777-4777-8777-777777777777',
                    type: 'fill_in_blank',
                    content: [
                      { type: 'text', text: 'Twice {a}: ' },
                      {
                        type: 'blank',
                        id: '66666666-6666-4666-8666-666666666666',
                        answer: '2*a',
                        answerType: 'numeric',
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  };

  async function checkWith(answer: string): Promise<Record<string, unknown>> {
    const h = harness({
      readVersion: async () => ({ data: { content: seededDoc }, error: null }),
    });
    const res = await h.handler(
      post(validBody({ responses: { blanks: { '66666666-6666-4666-8666-666666666666': answer } } })),
    );
    expect(res.status).toBe(200);
    return (await res.json()) as Record<string, unknown>;
  }

  it("grades against the STUDENT's derived value, not the template or another seed", async () => {
    const { deriveSeedValues } = await import('../src/sanitize/seedValues.js');
    const { serveSeed } = await import('../src/sanitize/serveSeed.js');
    const own = deriveSeedValues(
      [{ name: 'a', spec: { kind: 'int', min: 2, max: 9 } }],
      serveSeed(VERSION, STUDENT),
    );
    const right = await checkWith(String(2 * (own.a as number)));
    expect(
      (right.items as Record<string, { verdict: string }>)['66666666-6666-4666-8666-666666666666']?.verdict,
    ).toBe('correct');
    // The literal template expression must NOT be the accepted answer.
    const literal = await checkWith('2*a');
    expect(
      (literal.items as Record<string, { verdict: string }>)['66666666-6666-4666-8666-666666666666']?.verdict,
    ).toBe('incorrect');
  });
});

describe('the stale-version advisory (ruling S4-T5)', () => {
  it('omits currentVersionId while the served version is current', async () => {
    const h = harness({}, { isCurrent: true });
    const res = await h.handler(post(validBody()));
    expect(await res.json()).not.toHaveProperty('currentVersionId');
  });

  it('advertises the newer version WITHOUT refusing the check', async () => {
    // A mid-period republish must never break a check in progress: the student
    // keeps working against the version they were served, and the client
    // offers a non-destructive reload.
    const h = harness({}, { isCurrent: false });
    const res = await h.handler(post(validBody()));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ currentVersionId: OTHER_VERSION });
  });
});

describe('jwtSubject', () => {
  it('reads the sub claim', () => {
    expect(jwtSubject(jwt('abc'))).toBe('abc');
  });

  it.each([['Bearer nonsense'], ['Bearer a.b'], ['']])(
    'returns null for a token it cannot read (%s)',
    (header) => {
      expect(jwtSubject(header)).toBeNull();
    },
  );

  it('refuses to identify a student it cannot name, rather than guessing', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const h = harness();
    const res = await h.handler(post(validBody(), { Authorization: 'Bearer a.b' }));
    expect(res.status).toBe(500);
    expect(h.recorded()).toHaveLength(0);
    spy.mockRestore();
  });
});

// -----------------------------------------------------------------------------
// B9 (eng-review 2026-08-06): solutions are transient — released, never stored.
// -----------------------------------------------------------------------------
describe('the solutions channel is absent from the persisted row (B9)', () => {
  it('releases solutions in the response and keeps them OUT of record_check', async () => {
    // The leak fixture: every solution populated with the RELEASABLE sentinel.
    const { RELEASABLE, STR, fullyLoadedDocument } = await import(
      '../src/fixtures/leakFixture.js'
    );
    const leakDoc = fullyLoadedDocument() as unknown as {
      sections: Array<{ id: string }>;
    };
    const h = harness({
      readVersion: async () => ({ data: { content: leakDoc }, error: null }),
    });

    const res = await h.handler(
      post(validBody({ sectionId: leakDoc.sections[0]!.id })),
    );
    expect(res.status).toBe(200);

    // Release fired — the scan below cannot pass vacuously.
    const responseJson = JSON.stringify(await res.json());
    expect(responseJson).toContain(RELEASABLE);

    // The persisted row: one record, carrying NO solution content and no
    // answer material. section_checks rows live ~400 days; every re-check
    // mints another — solutions riding along would multiply stored bytes for
    // a year-plus per formative loop (s4-audit missed-12).
    expect(h.recorded()).toHaveLength(1);
    const persisted = JSON.stringify(h.recorded());
    expect(persisted).not.toContain(RELEASABLE);
    expect(persisted).not.toContain(STR);
  });
});

// -----------------------------------------------------------------------------
// F4 — the server-derived lock (T1, OV#9)
// -----------------------------------------------------------------------------
describe('the lock is DERIVED from the stored document, never received', () => {
  it('passes locked=false for a `free` activity', async () => {
    const h = harness();
    const res = await h.handler(post(validBody()));
    expect(res.status).toBe(200);
    expect((h.recorded()[0] as { locked: boolean }).locked).toBe(false);
  });

  it('passes locked=true for a `locked` activity', async () => {
    const h = harness({}, { submissionMode: 'locked' });
    const res = await h.handler(post(validBody()));
    expect(res.status).toBe(200);
    expect((h.recorded()[0] as { locked: boolean }).locked).toBe(true);
  });

  it('IGNORES a client-sent lock flag entirely — the OV#8 reason this ruling exists', async () => {
    // A student's browser can omit any flag it is asked to send, so the flag
    // is not a control. Both directions are pinned: a client claiming
    // `locked: true` on a free activity gets false, and a client omitting it
    // (or sending false) on a locked activity still gets true.
    const free = harness();
    await free.handler(post({ ...validBody(), locked: true, lock: true }));
    expect((free.recorded()[0] as { locked: boolean }).locked).toBe(false);

    const strict = harness({}, { submissionMode: 'locked' });
    await strict.handler(post({ ...validBody(), locked: false, lock: false }));
    expect((strict.recorded()[0] as { locked: boolean }).locked).toBe(true);
  });

  it('maps the RPC refusal to 409 with its own code', async () => {
    const h = harness(
      {
        recordCheck: async () => ({
          data: null,
          error: { message: 'section_locked' },
        }),
      },
      { submissionMode: 'locked' },
    );
    const res = await h.handler(post(validBody()));
    expect(res.status).toBe(409);
    const body = (await res.json()) as { details?: { code?: string } };
    expect(body.details?.code).toBe('section_locked');
  });

  it('the refusal is NOT dressed as a rate limit or a server error', async () => {
    const h = harness(
      {
        recordCheck: async () => ({
          data: null,
          error: { message: 'section_locked' },
        }),
      },
      { submissionMode: 'locked' },
    );
    const res = await h.handler(post(validBody()));
    expect(res.status).not.toBe(429);
    expect(res.status).not.toBe(500);
  });

  it('a REPLAY of the locking check still succeeds — the RPC returns it, not a refusal', async () => {
    // The refusal lives inside record_check AFTER its replay lookup (OV#9).
    // Modelled here at the port: a replayed row comes back as data, and the
    // handler must return the original verdicts rather than a 409.
    const h = harness(
      {
        recordCheck: async () => ({
          data: {
            check_id: 'c1',
            attempt_number: 1,
            verdicts: { 'item-1': { verdict: 'correct' } },
            replayed: true,
          },
          error: null,
        }),
      },
      { submissionMode: 'locked' },
    );
    const res = await h.handler(post(validBody()));
    expect(res.status).toBe(200);
    const body = (await res.json()) as { items: Record<string, unknown> };
    expect(body.items['item-1']).toEqual({ verdict: 'correct' });
  });
});

// -----------------------------------------------------------------------------
// 0059 — the section total rides every check (student-experience review D3)
// -----------------------------------------------------------------------------
describe('every check carries the version section total (0059)', () => {
  it('passes the stored document\'s section count to record_check', async () => {
    const h = harness();
    const res = await h.handler(post(validBody()));
    expect(res.status).toBe(200);
    expect((h.recorded()[0] as { sectionTotal: number }).sectionTotal).toBe(doc.sections.length);
  });
});

// -----------------------------------------------------------------------------
// RESTORE (student-experience review S3; eng review findings 1-2, D4-D7)
// -----------------------------------------------------------------------------
// The security shape is the check's: the chain runs first, the raw document is
// read only after it passes, solutions come only from sections the CALLER has a
// row for, and nothing is ever written.
describe('restore: a student gets their own checked work back', () => {
  function restoreBody(over: Record<string, unknown> = {}): Record<string, unknown> {
    return {
      wireVersion: CHECK_WIRE_VERSION,
      mode: 'restore',
      activityId: ACTIVITY,
      versionId: VERSION,
      sectionIds: [sectionId],
      ...over,
    };
  }

  it('validates the request shape before touching anything', async () => {
    const h = harness();
    for (const bad of [
      restoreBody({ sectionIds: [] }),
      restoreBody({ sectionIds: 'x' }),
      restoreBody({ versionId: 'nope' }),
      restoreBody({ wireVersion: 1 }),
    ]) {
      const res = await h.handler(post(bad));
      expect(res.status).toBe(400);
    }
    expect(h.authorizationRan()).toBe(false);
    expect(h.documentWasRead()).toBe(false);
    expect(validateRestoreRequest(restoreBody({ sectionIds: ['a', 'a'] }))).toMatchObject({
      ok: true,
      request: { sectionIds: ['a'] },
    });
  });

  it('runs the authorization chain first, and reads nothing when it fails', async () => {
    let asked = false;
    const h = harness({
      versionForCheck: async () => ({ data: null, error: { message: 'Not available' } }),
      ownLatestChecks: async () => {
        asked = true;
        return { data: [], error: null };
      },
    });
    const res = await h.handler(post(restoreBody()));
    expect(res.status).toBe(404);
    expect(asked).toBe(false);
    expect(h.documentWasRead()).toBe(false);
  });

  it('asks only for the CALLER\'s own rows, by their id, for the named sections', async () => {
    const calls: unknown[][] = [];
    const h = harness({
      ownLatestChecks: async (...args) => {
        calls.push(args);
        return { data: [], error: null };
      },
    });
    const res = await h.handler(post(restoreBody({ sectionIds: [sectionId, 'other'] })));
    expect(res.status).toBe(200);
    expect(calls).toHaveLength(1);
    expect(calls[0]!.slice(1)).toEqual([STUDENT, VERSION, [sectionId, 'other']]);
    // Nothing to restore → the raw document is never even loaded.
    expect(await res.json()).toEqual({ wireVersion: CHECK_WIRE_VERSION, sections: [] });
    expect(h.documentWasRead()).toBe(false);
  });

  it('returns the latest attempt\'s responses and STORED verdicts, with solutions, and records nothing', async () => {
    const { RELEASABLE, fullyLoadedDocument } = await import('../src/fixtures/leakFixture.js');
    const leakDoc = fullyLoadedDocument() as unknown as { sections: Array<{ id: string }> };
    const s0 = leakDoc.sections[0]!.id;
    const rows: OwnCheckRow[] = [
      { section_id: s0, attempt_number: 1, responses: { blanks: { old: 'first' } }, verdicts: { old: { verdict: 'incorrect' } } },
      { section_id: s0, attempt_number: 2, responses: { blanks: { kept: 'second' } }, verdicts: { kept: { verdict: 'correct' } } },
    ];
    const h = harness({
      readVersion: async () => ({ data: { content: leakDoc }, error: null }),
      ownLatestChecks: async () => ({ data: rows, error: null }),
    });
    const res = await h.handler(post(restoreBody({ sectionIds: [s0] })));
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      sections: Array<{ sectionId: string; responses: { blanks: Record<string, string> }; result: { items: unknown; solutions: unknown } }>;
    };
    expect(body.sections).toHaveLength(1);
    const restored = body.sections[0]!;
    expect(restored.sectionId).toBe(s0);
    expect(restored.responses.blanks).toEqual({ kept: 'second' });
    // The verdicts the teacher sees, not a re-grade.
    expect(restored.result.items).toEqual({ kept: { verdict: 'correct' } });
    // The solutions that check unlocked came back.
    expect(JSON.stringify(restored.result.solutions)).toContain(RELEASABLE);
    expect(h.recorded()).toHaveLength(0);
  });

  it('never returns a section the caller has no row for, nor one they did not ask for', async () => {
    const { RELEASABLE, fullyLoadedDocument } = await import('../src/fixtures/leakFixture.js');
    const one = fullyLoadedDocument() as unknown as { sections: Array<{ id: string }> };
    // A second REAL section (the fixture has one), so a leak cannot hide behind
    // "that section does not exist".
    const leakDoc = { ...one, sections: [...one.sections, { ...one.sections[0]!, id: 'aaaaaaaa-0000-4000-8000-0000000000cc' }] };
    const [first, second] = leakDoc.sections.map((sec) => sec.id) as [string, string];
    const read = (rows: OwnCheckRow[]) =>
      harness({
        readVersion: async () => ({ data: { content: leakDoc }, error: null }),
        ownLatestChecks: async () => ({ data: rows, error: null }),
      });
    const row = (id: string): OwnCheckRow => ({ section_id: id, attempt_number: 1, responses: {}, verdicts: {} });

    // (a) Asks for both, has a row only for the first: the second is absent.
    let res = await read([row(first)]).handler(post(restoreBody({ sectionIds: [first, second] })));
    let body = (await res.json()) as { sections: Array<{ sectionId: string }> };
    expect(body.sections.map((x) => x.sectionId)).toEqual([first]);
    expect(JSON.stringify(body)).toContain(RELEASABLE);

    // (b) Asks for the first only; the port also hands back a row for the
    //     second (a real section): it must not be returned.
    res = await read([row(first), row(second)]).handler(post(restoreBody({ sectionIds: [first] })));
    body = (await res.json()) as { sections: Array<{ sectionId: string }> };
    expect(body.sections.map((x) => x.sectionId)).toEqual([first]);
  });

  it('rebuilds solutions through the CALLER\'s seed', async () => {
    const { deriveSeedValues } = await import('../src/sanitize/seedValues.js');
    const { serveSeed } = await import('../src/sanitize/serveSeed.js');
    const spec = [{ name: 'a', spec: { kind: 'int' as const, min: 2, max: 9 } }];
    const own = deriveSeedValues(spec, serveSeed(VERSION, STUDENT)).a as number;
    const blockId = '77777777-7777-4777-8777-777777777777';
    const seededDoc = {
      schemaVersion: 2,
      meta: { title: 'T', seedVars: spec },
      sections: [{
        id: sectionId, title: 'S',
        rows: [{ id: '99999999-9999-4999-8999-999999999999', columns: [{ id: '88888888-8888-4888-8888-888888888888', blocks: [{
          id: blockId, type: 'fill_in_blank',
          content: [{ type: 'text', text: 'Twice {a}: ' }, { type: 'blank', id: '66666666-6666-4666-8666-666666666666', answer: '2*a', answerType: 'numeric' }],
          solution: [{ type: 'text', text: 'The value was {a}.' }],
        }] }] }],
      }],
    };
    const h = harness({
      readVersion: async () => ({ data: { content: seededDoc }, error: null }),
      ownLatestChecks: async () => ({
        data: [{ section_id: sectionId, attempt_number: 1, responses: { blanks: {} }, verdicts: {} }],
        error: null,
      }),
    });
    const res = await h.handler(post(restoreBody()));
    expect(res.status).toBe(200);
    const text = JSON.stringify(await res.json());
    expect(text).toContain(`The value was ${own}.`);
    expect(text).not.toContain('{a}');
  });

  it('says so when the read fails, without recording anything', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const h = harness({
      ownLatestChecks: async () => ({ data: null, error: { message: 'boom' } }),
    });
    const res = await h.handler(post(restoreBody()));
    expect(res.status).toBe(500);
    expect(await res.json()).toMatchObject({ details: { code: 'restore_failed' } });
    expect(h.recorded()).toHaveLength(0);
    spy.mockRestore();
  });
});

// ---- Photo answers (wire v4; media submissions slice 2) ---------------------
// The handler's half of §3.2: SHAPE against the stored document (a photo block
// of this section, at most maxPhotos, ids only). Ownership, upload and the
// switch are 0094's trigger — verify-0094 proves those against record_check.
describe('photo answers', () => {
  type RawBlock = { id: string; type: string; maxPhotos?: number };
  const blocks = (doc as unknown as {
    sections: Array<{ rows: Array<{ columns: Array<{ blocks: RawBlock[] }> }> }>;
  }).sections.flatMap((sec) => sec.rows.flatMap((r) => r.columns.flatMap((c) => c.blocks)));
  const photoBlock = blocks.find((b) => b.type === 'photo_response')!;
  const otherBlock = blocks.find((b) => b.type === 'short_answer')!;
  // The photo question has its own fixture section (fixtures/index.ts).
  const photoSection = (doc as unknown as { sections: Array<{ id: string }> }).sections[1]!.id;
  const P1 = '55555555-5555-4555-8555-555555555551';
  const P2 = '55555555-5555-4555-8555-555555555552';
  const P3 = '55555555-5555-4555-8555-555555555553';
  const photos = (map: Record<string, unknown>) => validBody({ sectionId: photoSection, responses: { photos: map } });

  it('the fixture section has a two-photo block to check against', () => {
    expect(photoBlock.maxPhotos).toBe(2);
  });

  it.each([
    ['a list, not a map', { responses: { photos: [] } }],
    ['a ref with no id', { responses: { photos: { a: [{}] } } }],
    ['an id that is not a uuid', { responses: { photos: { a: [{ id: 'IMG_0042.jpg' }] } } }],
    ['four refs (above any block’s maximum)', { responses: { photos: { a: [{ id: P1 }, { id: P2 }, { id: P3 }, { id: P1 }] } } }],
  ])('rejects %s as bad_photos before reading anything', (_label, over) => {
    const result = validateCheckRequest({ ...validBody(), ...over });
    expect(result.ok === false && result.failure.code).toBe('bad_photos');
  });

  it('passes ids only to record_check: a client-sent `removed` never survives', async () => {
    const h = harness();
    const res = await h.handler(post(photos({ [photoBlock.id]: [{ id: P1, removed: true, name: 'x' }] })));
    expect(res.status).toBe(200);
    const [record] = h.recorded() as Array<{ responses: { photos: unknown } }>;
    expect(record!.responses.photos).toEqual({ [photoBlock.id]: [{ id: P1 }] });
  });

  it('records a photo answer as `recorded` — never judged', async () => {
    const h = harness();
    const res = await h.handler(post(photos({ [photoBlock.id]: [{ id: P1 }, { id: P2 }] })));
    const body = (await res.json()) as { items: Record<string, { verdict: string }> };
    expect(body.items[photoBlock.id]).toEqual({ verdict: 'recorded' });
  });

  it('an empty list is an unanswered photo question, not an answer', async () => {
    const h = harness();
    const res = await h.handler(post(photos({ [photoBlock.id]: [] })));
    const body = (await res.json()) as { items: Record<string, unknown> };
    expect(body.items[photoBlock.id]).toBeUndefined();
  });

  it.each([
    ['more photos than the block allows', () => ({ [photoBlock.id]: [{ id: P1 }, { id: P2 }, { id: P3 }] })],
    ['photos under a block that is not a photo question', () => ({ [otherBlock.id]: [{ id: P1 }] })],
    ['photos under an id this section does not have', () => ({ [P3]: [{ id: P1 }] })],
  ])('refuses %s with 400 bad_photos and records nothing', async (_label, map) => {
    const h = harness();
    const res = await h.handler(post(photos(map())));
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ details: { code: 'bad_photos' } });
    expect(h.recorded()).toEqual([]);
  });

  it.each([
    ['photos_off', 409, 'photos_off'],
    ['photo_not_uploaded', 409, 'photo_not_uploaded'],
    ['photo_not_yours', 400, 'bad_photos'],
    ['bad_photos', 400, 'bad_photos'],
  ])('maps the trigger’s %s to %i %s', async (raised, status, code) => {
    const h = harness({
      recordCheck: async () => ({ data: null, error: { message: raised } }),
    });
    const res = await h.handler(post(photos({ [photoBlock.id]: [{ id: P1 }] })));
    expect(res.status).toBe(status);
    expect(await res.json()).toMatchObject({ details: { code } });
  });
});

describe('photos retention had removed (slice 2b)', () => {
  type RawBlock = { id: string; type: string };
  const blocks = (doc as unknown as {
    sections: Array<{ rows: Array<{ columns: Array<{ blocks: RawBlock[] }> }> }>;
  }).sections.flatMap((sec) => sec.rows.flatMap((r) => r.columns.flatMap((c) => c.blocks)));
  const photoBlock = blocks.find((b) => b.type === 'photo_response')!;
  const photoSection = (doc as unknown as { sections: Array<{ id: string }> }).sections[1]!.id;
  const KEPT = '55555555-5555-4555-8555-555555555561';
  const GONE = '55555555-5555-4555-8555-555555555562';
  const body = validBody({ sectionId: photoSection, responses: { photos: { [photoBlock.id]: [{ id: KEPT }, { id: GONE }] } } });

  it('names them on the block’s item, read back from the stored row', async () => {
    const reads: string[] = [];
    const h = harness({
      checkPhotos: async (checkId) => {
        reads.push(checkId);
        return { data: { responses: { photos: { [photoBlock.id]: [{ id: KEPT }, { id: GONE, removed: true }] } } }, error: null };
      },
    });
    const res = await h.handler(post(body));
    const out = (await res.json()) as { items: Record<string, { verdict: string; removedPhotos?: string[] }> };
    expect(reads).toEqual(['c1']);
    expect(out.items[photoBlock.id]).toEqual({ verdict: 'recorded', removedPhotos: [GONE] });
  });

  it('reads nothing back for a check that named no photos', async () => {
    const reads: string[] = [];
    const h = harness({ checkPhotos: async (id) => (reads.push(id), { data: null, error: null }) });
    await h.handler(post(validBody()));
    expect(reads).toEqual([]);
  });

  it('a failed read back costs the note, never the check', async () => {
    const h = harness({ checkPhotos: async () => { throw new Error('down'); } });
    const res = await h.handler(post(body));
    expect(res.status).toBe(200);
  });
});


// ---------------------------------------------------------------------------
// B4 (review 2026-11-26): the row's size is bounded by the server, not a header
// ---------------------------------------------------------------------------
describe('B4 — what a check row can hold', () => {
  /** A body with NO content-length (a stream is sent chunked). */
  function chunked(text: string): Request {
    const bytes = new TextEncoder().encode(text);
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        for (let at = 0; at < bytes.length; at += 64 * 1024) {
          controller.enqueue(bytes.slice(at, at + 64 * 1024));
        }
        controller.close();
      },
    });
    return new Request('https://edge.test/check-activity', {
      method: 'POST',
      headers: { Authorization: jwt() },
      body: stream,
      // @ts-expect-error -- `duplex` is required by undici for a stream body
      duplex: 'half',
    });
  }

  it('refuses a chunked body over the cap with 413, though it declares no length', async () => {
    const h = harness();
    const huge = JSON.stringify(
      validBody({ responses: { blanks: { x: 'y'.repeat(MAX_BODY_BYTES + 1) } } }),
    );
    const req = chunked(huge);
    expect(req.headers.get('content-length')).toBeNull();
    const res = await h.handler(req);
    expect(res.status).toBe(413);
    expect(h.authorizationRan()).toBe(false);
  });

  it('reads a chunked body under the cap normally', async () => {
    const h = harness();
    const res = await h.handler(chunked(JSON.stringify(validBody())));
    expect(res.status).toBe(200);
  });

  it('records only the parts this section has — unknown keys are dropped', async () => {
    const h = harness();
    const section = findSection(doc as never, sectionId)!;
    const inv = inventorySection(section);
    const realBlank = inv.blankGroupsByBlock[0]?.keys[0]?.id;
    expect(realBlank, 'the fixture section has a blank').toBeTruthy();
    const res = await h.handler(
      post(
        validBody({
          responses: {
            blanks: { [realBlank!]: '4', 'not-in-this-section': 'z'.repeat(1000) },
            freeText: { 'nor-this': 'essay' },
            choices: { ghost: ['a'] },
          },
        }),
      ),
    );
    expect(res.status).toBe(200);
    const [record] = h.recorded() as Array<{ responses: SectionResponses }>;
    expect(record!.responses.blanks).toEqual({ [realBlank!]: '4' });
    expect(record!.responses.freeText).toEqual({});
    expect(record!.responses.choices).toEqual({});
  });

  it.each([
    ['points is not a list', { interaction: 'plot_point', points: 5 }],
    ['a point is not a pair', { interaction: 'plot_point', points: [[1]] }],
    ['a coordinate is a string', { interaction: 'plot_point', points: [['1', 2]] }],
    ['no interaction', { points: [] }],
    ['parts is an object', { interaction: 'plot_point', points: [], parts: {} }],
    ['domain is a number', { interaction: 'plot_ray', points: [], domain: 3 }],
    ['too many points', { interaction: 'plot_point', points: Array.from({ length: 1001 }, () => [0, 0]) }],
  ])('refuses malformed graph work (%s) with 400 bad_graphs, not a 500', async (_label, work) => {
    const h = harness();
    const res = await h.handler(post(validBody({ responses: { graphs: { g: work } } })));
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ details: { code: 'bad_graphs' } });
    expect(h.authorizationRan()).toBe(false);
  });

  it('accepts well-formed graph work of every optional shape', async () => {
    const h = harness();
    const work = {
      interaction: 'plot_segment',
      points: [[1, 2], [3, 4]],
      noSolution: false,
      dragged: true,
      equation: 'y=x',
      shape: 'segment',
      endpointStyles: ['open', 'closed'],
      domain: { minX: 1, minStyle: 'open', maxX: 3, maxStyle: 'closed' },
      parts: [{ points: [[0, 0]], strict: true, side: 'above' }],
    };
    const res = await h.handler(post(validBody({ responses: { graphs: { g: work } } })));
    expect(res.status).toBe(200);
  });
});

// =============================================================================
// A GROUPED CHECK IN ONE REQUEST (efficiency audit item 6, B1–B7). One
// authorization, one document read, then each section through the SAME
// grade-and-record step a single check uses, in document order, each its own
// record_check. Per-section results; only an envelope error fails the request,
// and every whole-request refusal says details.mode 'batch' (the client's
// fallback reads its ABSENCE as "an older server").
// =============================================================================
describe('batch mode (item 6)', () => {
  // The authored fixture has two sections; a third, empty one makes the
  // three-way rows possible without inventing block ids.
  const doc3 = structuredClone(doc) as unknown as { sections: Array<Record<string, unknown>> };
  doc3.sections.push({ ...doc3.sections[1], id: '66666666-6666-4666-8666-666666666666', title: 'Third', rows: [] });
  const ids = doc3.sections.map((s) => s.id as string);
  const harness3 = (over: Partial<CheckActivityDb> = {}) =>
    harness({ readVersion: async () => ({ data: { content: doc3 }, error: null }), ...over });
  const key = (n: number) => `55555555-5555-4555-8555-${String(n).padStart(12, '0')}`;
  const entry = (sid: string, n: number, over: Record<string, unknown> = {}) => ({
    sectionId: sid,
    idempotencyKey: key(n),
    responses: { blanks: {} },
    ...over,
  });
  const batch = (checks: unknown[], over: Record<string, unknown> = {}) => ({
    wireVersion: CHECK_WIRE_VERSION,
    mode: 'batch',
    activityId: ACTIVITY,
    versionId: VERSION,
    checks,
    ...over,
  });
  type BatchBody = {
    mode?: string;
    results: Array<{ sectionId: string; ok: boolean; status?: number; code?: string; result?: Record<string, unknown> }>;
    details?: { code?: string; mode?: string };
  };

  it('the fixture has the three sections these rows need', () => {
    expect(ids.length).toBeGreaterThanOrEqual(3);
  });

  it('authorizes and reads ONCE, records each section, and fails a section alone', async () => {
    let auths = 0;
    let reads = 0;
    const h = harness({
      versionForCheck: async () => {
        auths += 1;
        return { data: { version_id: VERSION, version_num: 1, is_current: true, current_version_id: VERSION }, error: null };
      },
      readVersion: async () => {
        reads += 1;
        return { data: { content: doc3 }, error: null };
      },
      recordCheck: async (args) => {
        if (args.sectionId === ids[1]) return { data: null, error: { message: 'section_locked' } };
        if (args.sectionId === ids[2]) return { data: null, error: { message: 'rate_limited: check rate ceiling reached' } };
        return { data: { check_id: 'c1', attempt_number: 3, verdicts: null, replayed: false }, error: null };
      },
    });
    const res = await h.handler(
      post(batch([entry(ids[0]!, 1), entry(ids[1]!, 2), entry(ids[2]!, 3), entry('extra', 4, { idempotencyKey: 'not-a-uuid' })])),
    );
    expect(res.status).toBe(200);
    const b = (await res.json()) as BatchBody;
    expect(b.mode).toBe('batch');
    expect(auths).toBe(1);
    expect(reads).toBe(1);
    // In REQUEST order, each with what a single check would have said.
    expect(b.results.map((r) => [r.sectionId, r.ok, r.status ?? 200, r.code ?? ''])).toEqual([
      [ids[0], true, 200, ''],
      [ids[1], false, 409, 'section_locked'],
      [ids[2], false, 429, 'rate_limited'],
      ['extra', false, 400, 'bad_idempotency_key'],
    ]);
    // The attempt number is the DATABASE's, per section — never the client's.
    expect(b.results[0]!.result!.attemptNumber).toBe(3);
  });

  it('a batch entry\'s result is byte-identical to the single check of the same request (one path)', async () => {
    const single = await (await harness().handler(post(validBody({ sectionId: ids[0], idempotencyKey: key(1) })))).json();
    const viaBatch = (await (await harness().handler(post(batch([entry(ids[0]!, 1), entry(ids[1]!, 2)])))).json()) as BatchBody;
    expect(viaBatch.results[0]!.result).toEqual(single);
  });

  it('records in DOCUMENT order whatever the request order', async () => {
    const h = harness3();
    await h.handler(post(batch([entry(ids[2]!, 3), entry(ids[0]!, 1), entry(ids[1]!, 2)])));
    expect(h.recorded().map((r) => (r as { sectionId: string }).sectionId)).toEqual([ids[0], ids[1], ids[2]]);
  });

  it('a retried batch replays what landed and records only what did not (keys per section)', async () => {
    const landed = new Map<string, number>([[key(1), 1]]);
    const sent: string[] = [];
    let next = 1;
    const h = harness({
      recordCheck: async (args) => {
        const k = args.idempotencyKey!;
        sent.push(k);
        if (landed.has(k)) {
          return { data: { check_id: 'c', attempt_number: landed.get(k)!, verdicts: null, replayed: true }, error: null };
        }
        next += 1;
        landed.set(k, next);
        return { data: { check_id: 'c', attempt_number: next, verdicts: null, replayed: false }, error: null };
      },
    });
    const b = (await (await h.handler(post(batch([entry(ids[0]!, 1), entry(ids[1]!, 2)])))).json()) as BatchBody;
    expect(b.results.map((r) => r.result!.attemptNumber)).toEqual([1, 2]);
    // Every section went to record_check WITH its own key: the replay is the database's.
    expect(sent).toEqual([key(1), key(2)]);
  });

  it('one section that fails to GRADE fails alone; the others land', async () => {
    const real = await vi.importActual<typeof import('../src/server/grading/index.js')>('../src/server/grading/index.js');
    gradingOverride.gradeSection = (...args: never[]) => {
      const a = args[0] as unknown as { sectionId: string };
      if (a.sectionId === ids[1]) throw new Error('grader bug');
      return (real.gradeSection as (...x: never[]) => unknown)(...args);
    };
    try {
      const h = harness3();
      const b = (await (await h.handler(post(batch([entry(ids[0]!, 1), entry(ids[1]!, 2), entry(ids[2]!, 3)])))).json()) as BatchBody;
      expect(b.results.map((r) => [r.ok, r.code ?? ''])).toEqual([
        [true, ''],
        [false, 'grading_failed'],
        [true, ''],
      ]);
      expect(h.recorded()).toHaveLength(2);
    } finally {
      gradingOverride.gradeSection = null;
    }
  });

  it('envelope errors fail the request and SAY batch (what the fallback reads)', async () => {
    const cases: Array<[unknown, string]> = [
      [batch([entry(ids[0]!, 1)]), 'bad_batch'], // one section is a single check
      [batch(Array.from({ length: 21 }, (_, i) => entry(`s${i}`, i))), 'bad_batch'],
      [batch([entry(ids[0]!, 1), entry(ids[0]!, 2)]), 'duplicate_entry'],
      [batch([entry(ids[0]!, 1), entry(ids[1]!, 1)]), 'duplicate_entry'],
      [batch([entry(ids[0]!, 1), entry(ids[1]!, 2)], { wireVersion: 999 }), 'wire_version_mismatch'],
    ];
    for (const [body, code] of cases) {
      const h = harness();
      const res = await h.handler(post(body));
      expect(res.status, code).toBe(400);
      expect(((await res.json()) as BatchBody).details, code).toEqual({ code, mode: 'batch' });
      expect(h.authorizationRan(), code).toBe(false);
    }
  });

  it('a failure common to every section (not available) fails the request, saying batch', async () => {
    const h = harness({ versionForCheck: async () => ({ data: null, error: null }) });
    const res = await h.handler(post(batch([entry(ids[0]!, 1), entry(ids[1]!, 2)])));
    expect(res.status).toBe(404);
    expect(((await res.json()) as BatchBody).details?.mode).toBe('batch');
    expect(h.documentWasRead()).toBe(false);
  });

  it('a DoL form is never batched: that entry is refused, the rest land', async () => {
    const h = harness();
    const b = (await (await h.handler(post(batch([entry(ids[0]!, 1), entry(ids[1]!, 2, { form: 1 })])))).json()) as BatchBody;
    expect(b.results.map((r) => [r.ok, r.code ?? ''])).toEqual([[true, ''], [false, 'dol_not_batchable']]);
  });

  it('what an OLDER server says to a batch body: 400 bad_section_id, no batch marker (pins B6)', () => {
    const v = validateCheckRequest(batch([entry(ids[0]!, 1), entry(ids[1]!, 2)]));
    expect(v.ok).toBe(false);
    expect(!v.ok && v.failure.code).toBe('bad_section_id');
  });

  it('size: a batch may exceed 256 KB in total; one entry may not; a single check still may not', async () => {
    // Two free-text answers of 75,000 characters each: under the 100,000 a
    // single answer may be, ~150 KB per entry, ~300 KB per batch. (Fable
    // review: one 150,000-character answer made this row pass for the wrong
    // reason — free_text_too_long, not the size cap.)
    const pad = (n: number) => ({ blanks: {}, freeText: { x: 'a'.repeat(n / 2), y: 'b'.repeat(n / 2) } });
    const big = await harness().handler(
      post(batch([entry(ids[0]!, 1, { responses: pad(150_000) }), entry(ids[1]!, 2, { responses: pad(150_000) })])),
    );
    expect(big.status).toBe(200); // ~300 KB in total, each entry under 256 KB
    const b = (await big.json()) as BatchBody;
    expect(b.results.map((r) => [r.ok, r.code ?? ''])).toEqual([[true, ''], [true, '']]);

    const one = (await (
      await harness().handler(post(batch([entry(ids[0]!, 1, { responses: pad(MAX_BODY_BYTES) }), entry(ids[1]!, 2)])))
    ).json()) as BatchBody;
    expect(one.results[0]).toMatchObject({ ok: false, status: 413, code: 'too_large' });

    const single = await harness().handler(post(validBody({ responses: pad(300_000) })));
    expect(single.status).toBe(413);
    // Every other mode keeps its 256 KB cap too.
    const restore = await harness().handler(
      post({ mode: 'restore', wireVersion: CHECK_WIRE_VERSION, activityId: ACTIVITY, versionId: VERSION, sectionIds: [], pad: 'x'.repeat(300_000) }),
    );
    expect(restore.status).toBe(413);
    // Over the 1 MB read cap: refused before parsing, so WITHOUT the batch
    // marker — the client then sends singles, each under its own cap.
    const huge = await harness().handler(post(batch([entry(ids[0]!, 1, { junk: 'x'.repeat(1_100_000) }), entry(ids[1]!, 2)])));
    expect(huge.status).toBe(413);
    expect(((await huge.json()) as BatchBody).details?.mode).toBeUndefined();
  });

  it('an unknown section, or a record that THROWS, fails that entry alone', async () => {
    const h = harness({
      recordCheck: async (args) => {
        if (args.sectionId === ids[1]) throw new Error('connection reset');
        return { data: { check_id: 'c', attempt_number: 1, verdicts: null, replayed: false }, error: null };
      },
    });
    const unknown = '77777777-7777-4777-8777-777777777777';
    const b = (await (await h.handler(post(batch([entry(ids[0]!, 1), entry(ids[1]!, 2), entry(unknown, 3)])))).json()) as BatchBody;
    expect(b.results.map((r) => [r.sectionId, r.ok, r.code ?? ''])).toEqual([
      [ids[0], true, ''],
      [ids[1], false, 'internal'],
      [unknown, false, 'unknown_section'],
    ]);
  });

  it('a replay returns the ORIGINAL verdicts, per section (two posts, same keys)', async () => {
    const stored = new Map<string, { attempt: number; verdicts: unknown }>();
    let attempts = 0;
    const h = harness({
      recordCheck: async (args) => {
        const k = args.idempotencyKey!;
        const hit = stored.get(k);
        if (hit) return { data: { check_id: 'c', attempt_number: hit.attempt, verdicts: hit.verdicts, replayed: true }, error: null };
        attempts += 1;
        stored.set(k, { attempt: attempts, verdicts: { stored: { verdict: 'incorrect' } } });
        return { data: { check_id: 'c', attempt_number: attempts, verdicts: null, replayed: false }, error: null };
      },
    });
    const body = batch([entry(ids[0]!, 1), entry(ids[1]!, 2)]);
    const first = (await (await h.handler(post(body))).json()) as BatchBody;
    const again = (await (await h.handler(post(body))).json()) as BatchBody;
    expect(again.results.map((r) => r.result!.attemptNumber)).toEqual(first.results.map((r) => r.result!.attemptNumber));
    expect(again.results.map((r) => r.result!.items)).toEqual([
      { stored: { verdict: 'incorrect' } },
      { stored: { verdict: 'incorrect' } },
    ]);
    expect(attempts).toBe(2); // two sections, one attempt each — the retry added none
  });

  it('the stale-version advisory rides EACH result, as on a single check', async () => {
    const h = harness({}, { isCurrent: false });
    const b = (await (await h.handler(post(batch([entry(ids[0]!, 1), entry(ids[1]!, 2)])))).json()) as BatchBody;
    expect(b.results.map((r) => r.result!.currentVersionId)).toEqual([OTHER_VERSION, OTHER_VERSION]);
  });
});
