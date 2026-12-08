// =============================================================================
// get-activity-handler.test.ts — the read-API handler branch pins (S2)
// -----------------------------------------------------------------------------
// Closes the S2 review gap: the get-activity Edge Function's glue (mode
// routing, status mapping, rate limiting, cache fallbacks, headers) had zero
// automated coverage — only the one-shot manual live pass. The handler now
// lives in this package behind DI ports, so every observable branch is pinned
// here: a "fix" that turns the stale-version 404 into a 409 (making stale
// content cacheable), loosens the error→status regex, or drops a non-fatal
// fallback breaks a test, not a classroom.
//
// The pipeline internals (upgrade, sanitize, shuffle) have their own suites;
// these tests use them as REAL implementations — only the DB and CORS ports
// are faked — so the miss path also proves the handler actually strips
// answers before caching and serving.
// =============================================================================

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MockInstance } from 'vitest';
import { createEmptyDocument, upgradeActivityDocument } from '@activity/schema';
import {
  SANITIZER_REV,
  createGetActivityHandler,
  sanitizeActivityDocument,
} from '../src/index.js';
// Module-file imports, deliberately not the barrel: these are test-only
// symbols the production bundles no longer re-export (A17).
import {
  API_VERSION,
  META_MAX_PER_WINDOW,
  META_WINDOW_MS,
  createMetaRateLimiter,
} from '../src/server/get-activity-handler.js';
import { jwtSub } from '../src/server/jwt.js';
import { RPC_FAILED_MESSAGE } from '../src/server/rpcStatus.js';
import { SERVE_REV, SERVE_TRANSFORM_REV } from '../src/server/serveRev.js';
import { createHash } from 'node:crypto';
import { mulberry32, seedFrom } from '../src/sanitize/prng.js';
import { serveSeed } from '../src/sanitize/serveSeed.js';
import { censusOfDocument } from '../src/census/census.js';
import type {
  CorsKit,
  GetActivityDb,
  SanitizedActivityDocument,
} from '../src/index.js';

// ---- Fakes ------------------------------------------------------------------

// A minimal CorsKit mirroring _shared/cors.ts shapes (body `{ error, details? }`,
// CORS marker header on every response) without its env read.
const CORS_MARKER = { 'x-test-cors': '1' };
const cors: CorsKit = {
  corsHeaders: () => ({ ...CORS_MARKER }),
  handlePreflight: (req) =>
    req.method === 'OPTIONS'
      ? new Response(null, { status: 204, headers: CORS_MARKER })
      : null,
  jsonResponse: (_req, body, init = {}) =>
    new Response(JSON.stringify(body), {
      ...init,
      headers: {
        ...CORS_MARKER,
        'Content-Type': 'application/json',
        ...(init.headers ?? {}),
      },
    }),
  errorResponse: (req, status, message, details) =>
    cors.jsonResponse(
      req,
      { error: message, ...(details ? { details } : {}) },
      { status },
    ),
};

/** A db whose every method fails the test unless the test overrides it —
 * doubles as a "this branch must not touch the db further" assertion. */
function makeDb(overrides: Partial<GetActivityDb> = {}): GetActivityDb {
  const unexpected = (name: string) => () => {
    throw new Error(`unexpected db.${name} call`);
  };
  return {
    publicMeta: vi.fn(unexpected('publicMeta')),
    classMeta: vi.fn(unexpected('classMeta')),
    publishedActivity: vi.fn(unexpected('publishedActivity')),
    readCache: vi.fn(unexpected('readCache')),
    readVersion: vi.fn(unexpected('readVersion')),
    upsertCache: vi.fn(unexpected('upsertCache')),
    writeCensus: vi.fn(unexpected('writeCensus')),
    deleteStaleCache: vi.fn(unexpected('deleteStaleCache')),
    dolState: vi.fn(unexpected('dolState')),
    ...overrides,
  };
}

// v4-shaped on purpose: the shared UUID_RE (server/uuid.ts, G2) now requires
// the version nibble + RFC variant everywhere, and a fixture id no real
// database could mint was testing a shape no client can send.
const ACTIVITY_ID = '11111111-2222-4333-8444-555555555555';
const VERSION_ID = 'aaaaaaaa-bbbb-4ccc-9ddd-eeeeeeeeeeee';
const BASE = 'https://edge.test/get-activity';

const publishedRow = {
  version_id: VERSION_ID,
  version_num: 3,
  title: 'Linear Systems',
};

/** An unverified-but-well-formed JWT whose payload carries the given sub. */
function fakeJwt(sub: string): string {
  const payload = btoa(JSON.stringify({ sub }))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `header.${payload}.signature`;
}

function metaRequest(activityId = ACTIVITY_ID, ip?: string): Request {
  return new Request(`${BASE}?activity_id=${activityId}&meta=1`, {
    headers: ip ? { 'x-forwarded-for': ip } : {},
  });
}

function authedRequest(query: string, sub = 'student-1'): Request {
  return new Request(`${BASE}?${query}`, {
    headers: { Authorization: `Bearer ${fakeJwt(sub)}` },
  });
}

async function body(res: Response): Promise<Record<string, unknown>> {
  return (await res.json()) as Record<string, unknown>;
}

// The non-fatal fallbacks log deliberately; keep test output clean and let
// individual tests assert the logging happened.
let errorSpy: MockInstance<typeof console.error>;
beforeEach(() => {
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  errorSpy.mockRestore();
});

// A valid current-version stored document for the miss path, carrying one
// answer-bearing blank so the sanitize step is observable end to end.
function storedDocWithSecret(): Record<string, unknown> {
  const doc = JSON.parse(JSON.stringify(createEmptyDocument({ title: 'T' })));
  doc.sections[0].rows = [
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
                { type: 'text', text: 'answer: ' },
                {
                  type: 'blank',
                  id: '66666666-6666-4666-8666-666666666666',
                  answer: 'SECRET_ANSWER',
                  width: 8,
                },
              ],
            },
          ],
        },
      ],
    },
  ];
  return doc;
}

/** A cached SANITIZED doc with one ordering block — the one shape whose serve
 * response varies by student, so the shuffle-seed glue is observable. */
function cachedOrderingDoc(): SanitizedActivityDocument {
  const items = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'].map(
    (text, i) => ({
      id: `item-${i}`,
      content: [{ type: 'text', text }],
    }),
  );
  return {
    schemaVersion: 2,
    meta: { title: 'T' },
    sections: [
      {
        id: 's1',
        rows: [
          {
            id: 'r1',
            columns: [
              {
                id: 'c1',
                blocks: [
                  {
                    id: 'ord-1',
                    type: 'ordering',
                    prompt: [{ type: 'text', text: 'order' }],
                    items,
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  } as unknown as SanitizedActivityDocument;
}

/** A cached SANITIZED doc that IS a seeded template: meta carries seedVars
 * (they survive sanitize — meta passes through untouched), one prose run
 * references {a}, and a data_plot draws from a sample variable. */
function cachedSeededDoc(): SanitizedActivityDocument {
  return {
    schemaVersion: 2,
    meta: {
      title: 'T',
      seedVars: [
        { name: 'a', spec: { kind: 'int', min: 2, max: 9 } },
        { name: 'data', spec: { kind: 'sample', n: 4, min: 10, max: 99 } },
      ],
    },
    sections: [
      {
        id: 's1',
        rows: [
          {
            id: 'r1',
            columns: [
              {
                id: 'c1',
                blocks: [
                  {
                    id: 'p-1',
                    type: 'paragraph',
                    content: [{ type: 'text', text: 'You bought {a} pens.' }],
                  },
                  {
                    id: 'dp-1',
                    type: 'data_plot',
                    data: [1, 2, 3],
                    dataVar: 'data',
                    prompt: [{ type: 'text', text: 'Plot {data}.' }],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  } as unknown as SanitizedActivityDocument;
}

function seededBlocks(b: Record<string, unknown>): {
  text: string;
  data: number[];
  meta: Record<string, unknown>;
} {
  const doc = b.activity as {
    meta: Record<string, unknown>;
    sections: Array<{
      rows: Array<{
        columns: Array<{
          blocks: Array<{ content?: Array<{ text: string }>; data?: number[] }>;
        }>;
      }>;
    }>;
  };
  const blocks = doc.sections[0]!.rows[0]!.columns[0]!.blocks;
  return {
    text: blocks[0]!.content![0]!.text,
    data: blocks[1]!.data!,
    meta: doc.meta,
  };
}

function orderingItemIds(b: Record<string, unknown>): string[] {
  const doc = b.activity as {
    sections: Array<{
      rows: Array<{
        columns: Array<{ blocks: Array<{ items: Array<{ id: string }> }> }>;
      }>;
    }>;
  };
  return doc.sections[0]!.rows[0]!.columns[0]!.blocks[0]!.items.map(
    (item) => item.id,
  );
}

// ---- Request plumbing -------------------------------------------------------

describe('request plumbing', () => {
  it('short-circuits OPTIONS via the CORS preflight helper', async () => {
    const handler = createGetActivityHandler({ db: makeDb(), cors });
    const res = await handler(new Request(BASE, { method: 'OPTIONS' }));
    expect(res.status).toBe(204);
  });

  it('rejects non-GET methods with 405', async () => {
    const handler = createGetActivityHandler({ db: makeDb(), cors });
    const res = await handler(new Request(BASE, { method: 'POST' }));
    expect(res.status).toBe(405);
    expect((await body(res)).error).toBe('Method not allowed');
  });

  it('rejects a malformed activity_id with 400 before any db work', async () => {
    const handler = createGetActivityHandler({ db: makeDb(), cors });
    const res = await handler(
      new Request(`${BASE}?activity_id=not-a-uuid&meta=1`),
    );
    expect(res.status).toBe(400);
    expect((await body(res)).error).toBe('activity_id must be a UUID');
  });

  it('every response carries the CORS headers', async () => {
    const handler = createGetActivityHandler({ db: makeDb(), cors });
    const res = await handler(new Request(BASE, { method: 'POST' }));
    expect(res.headers.get('x-test-cors')).toBe('1');
  });
});

// ---- META branch ------------------------------------------------------------

describe('META branch (anonymous, ruling 3.2A)', () => {
  it('serves exactly title + teacher_name, no-cache', async () => {
    const db = makeDb({
      publicMeta: vi.fn(async () => ({
        data: { title: 'Linear Systems', teacher_name: 'Kia Jafari' },
        error: null,
      })),
    });
    const handler = createGetActivityHandler({ db, cors });
    const res = await handler(metaRequest());
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('no-cache');
    expect(await body(res)).toEqual({
      api_version: API_VERSION,
      title: 'Linear Systems',
      teacher_name: 'Kia Jafari',
    });
    expect(db.publicMeta).toHaveBeenCalledWith(ACTIVITY_ID);
  });

  it('maps an RPC error to a generic 500 (no internals leak)', async () => {
    const db = makeDb({
      publicMeta: vi.fn(async () => ({
        data: null,
        error: { message: 'connection refused at 10.0.0.7' },
      })),
    });
    const handler = createGetActivityHandler({ db, cors });
    const res = await handler(metaRequest());
    expect(res.status).toBe(500);
    expect((await body(res)).error).toBe('Lookup failed');
    expect(errorSpy).toHaveBeenCalled();
  });

  it('maps a missing row to 404 Not available', async () => {
    const db = makeDb({
      publicMeta: vi.fn(async () => ({ data: null, error: null })),
    });
    const handler = createGetActivityHandler({ db, cors });
    const res = await handler(metaRequest());
    expect(res.status).toBe(404);
    expect((await body(res)).error).toBe('Not available');
  });

  it('429s one IP past the school-safe ceiling without touching the db, and keeps serving other IPs', async () => {
    let calls = 0;
    const db = makeDb({
      publicMeta: vi.fn(async () => {
        calls++;
        return { data: { title: 'T', teacher_name: null }, error: null };
      }),
    });
    const handler = createGetActivityHandler({ db, cors, now: () => 1_000_000 });
    for (let i = 0; i < META_MAX_PER_WINDOW; i++) {
      expect((await handler(metaRequest(ACTIVITY_ID, '10.0.0.1'))).status).toBe(
        200,
      );
    }
    const limited = await handler(metaRequest(ACTIVITY_ID, '10.0.0.1'));
    expect(limited.status).toBe(429);
    expect((await body(limited)).error).toBe('Too many requests');
    expect(calls).toBe(META_MAX_PER_WINDOW);
    // A classroom on another NAT is unaffected.
    expect((await handler(metaRequest(ACTIVITY_ID, '10.0.0.2'))).status).toBe(
      200,
    );
  });

  it('takes only the FIRST x-forwarded-for hop as the client IP', async () => {
    const db = makeDb({
      publicMeta: vi.fn(async () => ({
        data: { title: 'T', teacher_name: null },
        error: null,
      })),
    });
    const handler = createGetActivityHandler({ db, cors, now: () => 1_000_000 });
    for (let i = 0; i < META_MAX_PER_WINDOW; i++) {
      await handler(metaRequest(ACTIVITY_ID, '10.0.0.1, 172.16.0.9'));
    }
    // Same first hop, different proxy chain — still the same bucket.
    const limited = await handler(metaRequest(ACTIVITY_ID, '10.0.0.1, 172.16.0.10'));
    expect(limited.status).toBe(429);
  });
});

describe('createMetaRateLimiter', () => {
  it('slides its window — old hits expire after META_WINDOW_MS', () => {
    let t = 0;
    const limited = createMetaRateLimiter(() => t);
    for (let i = 0; i < META_MAX_PER_WINDOW; i++) {
      expect(limited('ip')).toBe(false);
    }
    expect(limited('ip')).toBe(true);
    t += META_WINDOW_MS + 1;
    expect(limited('ip')).toBe(false);
  });
});

// ---- Auth + RESOLVE ---------------------------------------------------------

describe('CLASS META branch (anonymous, S9 Drop 2 — D-3/E-2)', () => {
  function classMetaRequest(code = 'QX7M2P', ip?: string): Request {
    return new Request(`${BASE}?join_code=${code}&meta=1`, {
      headers: ip ? { 'x-forwarded-for': ip } : {},
    });
  }

  it('serves { api_version, class_name } and NOTHING else, no-cache (wire-leak row)', async () => {
    const db = makeDb({
      classMeta: vi.fn(async () => ({
        data: { name: 'Algebra I — Period 3', closed: false },
        error: null,
      })),
    });
    const handler = createGetActivityHandler({ db, cors });
    const res = await handler(classMetaRequest());
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('no-cache');
    // toEqual is exact: any extra key (teacher name, ids, member counts, a
    // code echo) fails this row — the name and NOTHING else.
    expect(await body(res)).toEqual({
      api_version: API_VERSION,
      class_name: 'Algebra I — Period 3',
    });
    expect(db.classMeta).toHaveBeenCalledWith('QX7M2P');
  });

  it('adds closed: true for an archived class, and nothing else (0116, E-3 A-5)', async () => {
    const db = makeDb({
      classMeta: vi.fn(async () => ({ data: { name: 'Year 9 2026', closed: true }, error: null })),
    });
    const handler = createGetActivityHandler({ db, cors });
    const res = await handler(classMetaRequest());
    expect(res.status).toBe(200);
    expect(await body(res)).toEqual({
      api_version: API_VERSION,
      class_name: 'Year 9 2026',
      closed: true,
    });
  });

  it('trims and passes the code through — normalization is the RPC contract', async () => {
    const db = makeDb({
      classMeta: vi.fn(async () => ({ data: { name: 'C', closed: false }, error: null })),
    });
    const handler = createGetActivityHandler({ db, cors });
    await handler(
      new Request(`${BASE}?join_code=${encodeURIComponent(' qx7m2p ')}&meta=1`),
    );
    expect(db.classMeta).toHaveBeenCalledWith('qx7m2p');
  });

  it('404s an unknown/deleted class — the DEFINITIVE negative DR-6 warns on', async () => {
    const db = makeDb({
      classMeta: vi.fn(async () => ({ data: null, error: null })),
    });
    const handler = createGetActivityHandler({ db, cors });
    const res = await handler(classMetaRequest());
    expect(res.status).toBe(404);
    expect((await body(res)).error).toBe('Not available');
  });

  it('maps an RPC error to a generic 500 (the client keeps its silent fallback)', async () => {
    const db = makeDb({
      classMeta: vi.fn(async () => ({
        data: null,
        error: { message: 'connection refused at 10.0.0.7' },
      })),
    });
    const handler = createGetActivityHandler({ db, cors });
    const res = await handler(classMetaRequest());
    expect(res.status).toBe(500);
    expect((await body(res)).error).toBe('Lookup failed');
    expect(errorSpy).toHaveBeenCalled();
  });

  it('400s a garbage code and join_code without meta=1, without touching the db', async () => {
    const db = makeDb();
    const handler = createGetActivityHandler({ db, cors });
    expect((await handler(classMetaRequest('%3B--drop'))).status).toBe(400);
    expect((await handler(classMetaRequest('x'))).status).toBe(400);
    expect(
      (await handler(new Request(`${BASE}?join_code=QX7M2P`))).status,
    ).toBe(400);
  });

  it('LIVENESS (P3): the shared limiter fires at production values on the join_code path', async () => {
    let calls = 0;
    const db = makeDb({
      classMeta: vi.fn(async () => {
        calls++;
        return { data: { name: 'C', closed: false }, error: null };
      }),
    });
    const handler = createGetActivityHandler({ db, cors });
    for (let i = 0; i < META_MAX_PER_WINDOW; i++) {
      expect((await handler(classMetaRequest('QX7M2P', '10.0.0.9'))).status).toBe(200);
    }
    const limited = await handler(classMetaRequest('QX7M2P', '10.0.0.9'));
    expect(limited.status).toBe(429);
    expect(calls).toBe(META_MAX_PER_WINDOW);
    // ...and it is ONE window with the activity meta branch, not a second
    // budget: the same IP is refused there too.
    const alsoLimited = await handler(metaRequest(ACTIVITY_ID, '10.0.0.9'));
    expect(alsoLimited.status).toBe(429);
  });
});

describe('auth gate + RESOLVE branch', () => {
  it('401s a missing Authorization header before any db work', async () => {
    const handler = createGetActivityHandler({ db: makeDb(), cors });
    const res = await handler(new Request(`${BASE}?activity_id=${ACTIVITY_ID}`));
    expect(res.status).toBe(401);
    expect((await body(res)).error).toBe('Missing Authorization header');
  });

  // Review B3: the status comes from what PostgREST SAYS (its HTTP status and
  // PGRST code), never from the words in the message — and a 500 never echoes
  // the database's text to the student.
  it.each([
    ['PostgREST 401 (bad signature)', { message: 'JWSInvalidSignature', code: 'PGRST301' }, 401, 401],
    ['PGRST303 with no status (expired)', { message: 'JWT expired', code: 'PGRST303' }, undefined, 401],
    ['gateway 401 with no code', { message: 'Invalid JWT' }, 401, 401],
    ['an error that merely SAYS auth', { message: 'column author_id of relation auth.users', code: '42703' }, 400, 500],
    ['a token word with no auth status', { message: 'bad auth token' }, 500, 500],
    ["our SQL's no-auth.uid() raise", { message: 'Not authorized', code: 'P0001' }, 400, 401],
    ['permission denied for table foo', { message: 'permission denied for table foo', code: '42501' }, 403, 500],
  ])('maps %s', async (_label, error, httpStatus, status) => {
    const db = makeDb({
      publishedActivity: vi.fn(async () => ({
        data: null,
        error,
        status: httpStatus,
      })),
    });
    const handler = createGetActivityHandler({ db, cors });
    const res = await handler(authedRequest(`activity_id=${ACTIVITY_ID}`));
    expect(res.status).toBe(status);
    const sent = (await body(res)).error;
    // Never the database's own words, whichever way it went.
    expect(sent).not.toBe(error.message);
    if (status === 500) expect(sent).toBe(RPC_FAILED_MESSAGE);
  });

  it('logs every non-404 RPC failure, a misrouted 401 included', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      for (const [error, httpStatus] of [
        [{ message: 'JWT expired', code: 'PGRST303' }, 401],
        [{ message: 'permission denied for table foo', code: '42501' }, 403],
      ] as const) {
        const db = makeDb({
          publishedActivity: vi.fn(async () => ({ data: null, error, status: httpStatus })),
        });
        await createGetActivityHandler({ db, cors })(authedRequest(`activity_id=${ACTIVITY_ID}`));
      }
      expect(warn).toHaveBeenCalledTimes(1);
      expect(err).toHaveBeenCalledTimes(1);
    } finally {
      warn.mockRestore();
      err.mockRestore();
    }
  });

  it('reads "Not available" as 404 even though PostgREST sends it as a 403 (42501)', async () => {
    const db = makeDb({
      publishedActivity: vi.fn(async () => ({
        data: null,
        error: { message: 'Not available', code: '42501' },
        status: 403,
      })),
    });
    const res = await createGetActivityHandler({ db, cors })(authedRequest(`activity_id=${ACTIVITY_ID}`));
    expect(res.status).toBe(404);
  });

  it('maps the RPC "Not available" raise to a 404 with the canonical message', async () => {
    const db = makeDb({
      publishedActivity: vi.fn(async () => ({
        data: null,
        error: { message: 'Not available' },
      })),
    });
    const handler = createGetActivityHandler({ db, cors });
    const res = await handler(authedRequest(`activity_id=${ACTIVITY_ID}`));
    expect(res.status).toBe(404);
    expect((await body(res)).error).toBe('Not available');
  });

  it('404s an empty RPC result (no oracle: same as unpublished)', async () => {
    const db = makeDb({
      publishedActivity: vi.fn(async () => ({ data: null, error: null })),
    });
    const handler = createGetActivityHandler({ db, cors });
    const res = await handler(authedRequest(`activity_id=${ACTIVITY_ID}`));
    expect(res.status).toBe(404);
    expect((await body(res)).error).toBe('Not available');
  });

  it('resolves the current version, served no-cache', async () => {
    const db = makeDb({
      publishedActivity: vi.fn(async () => ({
        data: publishedRow,
        error: null,
      })),
    });
    const handler = createGetActivityHandler({ db, cors });
    const res = await handler(
      authedRequest(`activity_id=${ACTIVITY_ID}`),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('no-cache');
    expect(await body(res)).toEqual({
      api_version: API_VERSION,
      activity_id: ACTIVITY_ID,
      version_id: VERSION_ID,
      version_num: 3,
      title: 'Linear Systems',
      // The served-form revision (audit #9): a device copy is reused only
      // under the same one.
      serve_rev: SERVE_REV,
    });
  });
});

// ---- CONTENT branch ---------------------------------------------------------

function contentDb(overrides: Partial<GetActivityDb> = {}): GetActivityDb {
  return makeDb({
    publishedActivity: vi.fn(async () => ({ data: publishedRow, error: null })),
    ...overrides,
  });
}

/** A cache-MISS db with the analytics side-channel wired and succeeding — the
 * shape most CONTENT tests want. Overrides land last so a test can fail one
 * leg. */
function missDb(overrides: Partial<GetActivityDb> = {}): GetActivityDb {
  return contentDb({
    readCache: vi.fn(async () => ({ data: null, error: null })),
    readVersion: vi.fn(async () => ({
      data: { content: storedDocWithSecret() },
      error: null,
    })),
    upsertCache: vi.fn(async () => ({ error: null })),
    writeCensus: vi.fn(async () => ({ error: null })),
    deleteStaleCache: vi.fn(async () => ({ error: null })),
    ...overrides,
  });
}

const contentQuery = `activity_id=${ACTIVITY_ID}&version_id=${VERSION_ID}`;

describe('CONTENT branch', () => {
  it('400s a malformed version_id', async () => {
    const handler = createGetActivityHandler({ db: contentDb(), cors });
    const res = await handler(
      authedRequest(`activity_id=${ACTIVITY_ID}&version_id=nope`),
    );
    expect(res.status).toBe(400);
    expect((await body(res)).error).toBe('version_id must be a UUID');
  });

  it('404s a stale version_id with the re-resolve envelope — NEVER a cacheable 200', async () => {
    const handler = createGetActivityHandler({ db: contentDb(), cors });
    const stale = '00000000-0000-4000-8000-000000000000';
    const res = await handler(
      authedRequest(`activity_id=${ACTIVITY_ID}&version_id=${stale}`),
    );
    expect(res.status).toBe(404);
    const b = await body(res);
    expect(b.error).toBe('Not the current version');
    expect(b.details).toEqual({
      code: 'stale_version',
      current_version_id: VERSION_ID,
    });
  });

  it('serves a cache hit without reading the version row, private+immutable', async () => {
    const db = contentDb({
      readCache: vi.fn(async () => ({
        data: { content: cachedOrderingDoc() },
        error: null,
      })),
    });
    const handler = createGetActivityHandler({ db, cors });
    const res = await handler(authedRequest(contentQuery));
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe(
      'private, max-age=31536000, immutable',
    );
    const b = await body(res);
    expect(b.api_version).toBe(API_VERSION);
    expect(b.activity_id).toBe(ACTIVITY_ID);
    expect(b.title).toBe('Linear Systems');
    expect(b.version).toEqual({
      id: VERSION_ID,
      num: 3,
      schema_version: 2,
    });
    expect(db.readCache).toHaveBeenCalledWith(VERSION_ID, SANITIZER_REV);
    expect(db.readVersion).not.toHaveBeenCalled();
    expect(db.upsertCache).not.toHaveBeenCalled();
    // The device-copy key (audit #9): the content says how it was served.
    expect(b.serve_rev).toBe(SERVE_REV);
  });

  it('shuffle seed glue: same student reloads identically; another student differs; authored order not served', async () => {
    const db = contentDb({
      readCache: vi.fn(async () => ({
        data: { content: cachedOrderingDoc() },
        error: null,
      })),
    });
    const handler = createGetActivityHandler({ db, cors });
    const a1 = orderingItemIds(await body(await handler(authedRequest(contentQuery, 'student-a'))));
    const a2 = orderingItemIds(await body(await handler(authedRequest(contentQuery, 'student-a'))));
    const b1 = orderingItemIds(await body(await handler(authedRequest(contentQuery, 'student-b'))));
    const authored = ['item-0', 'item-1', 'item-2', 'item-3', 'item-4', 'item-5'];
    expect(a1).toEqual(a2); // reload never reshuffles
    expect(b1).not.toEqual(a1); // per-student seed reaches the shuffle
    expect(a1).not.toEqual(authored); // the authored order (the key) is never served
    expect([...a1].sort()).toEqual(authored); // permutation, not mutation
  });

  it('seeded serve glue: values substitute, differ per student, reload stable; specs stripped; no-store', async () => {
    const db = contentDb({
      readCache: vi.fn(async () => ({
        data: { content: cachedSeededDoc() },
        error: null,
      })),
    });
    const handler = createGetActivityHandler({ db, cors });
    const a1 = seededBlocks(await body(await handler(authedRequest(contentQuery, 'student-a'))));
    const a2 = seededBlocks(await body(await handler(authedRequest(contentQuery, 'student-a'))));
    const b1 = seededBlocks(await body(await handler(authedRequest(contentQuery, 'student-b'))));

    // The template's reference is GONE and a real value is in its place.
    expect(a1.text).not.toContain('{a}');
    expect(a1.text).toMatch(/^You bought [2-9] pens\.$/);
    // Reload identical, other student different (the D8 property, serve half).
    expect(a1.text).toBe(a2.text);
    expect(a1.data).toEqual(a2.data);
    expect([a1.text, JSON.stringify(a1.data)]).not.toEqual([
      b1.text,
      JSON.stringify(b1.data),
    ]);
    // The data_plot serves the DRAWN sample, not the representative literal.
    expect(a1.data).toHaveLength(4);
    expect(a1.data).not.toEqual([1, 2, 3]);
    // R8 as built: the specs never reach a client — a list variable's values
    // enumerate candidate answers.
    expect(a1.meta.seedVars).toBeUndefined();
    // R1: a seeded response on a user-independent URL must never be cached by
    // a shared browser profile.
    const res = await handler(authedRequest(contentQuery, 'student-a'));
    expect(res.headers.get('Cache-Control')).toBe('no-store');
  });

  it('cache read failure is non-fatal: logs and falls through to the source of truth', async () => {
    const db = missDb({
      readCache: vi.fn(async () => ({
        data: null,
        error: { message: 'relation gone' },
      })),
    });
    const handler = createGetActivityHandler({ db, cors });
    const res = await handler(authedRequest(contentQuery));
    expect(res.status).toBe(200);
    expect(errorSpy).toHaveBeenCalledWith(
      '[get-activity] cache read failed:',
      expect.anything(),
    );
  });

  it('cache miss: upgrades, SANITIZES (the secret never reaches the wire), and upserts the sanitized artifact', async () => {
    const stored = storedDocWithSecret();
    const db = missDb({
      readVersion: vi.fn(async () => ({ data: { content: stored }, error: null })),
    });
    const handler = createGetActivityHandler({ db, cors });
    const res = await handler(authedRequest(contentQuery));
    expect(res.status).toBe(200);
    const wire = JSON.stringify(await body(res));
    expect(wire).not.toContain('SECRET_ANSWER');
    // The upserted cache row is the sanitized artifact under the current rev.
    expect(db.upsertCache).toHaveBeenCalledTimes(1);
    const row = (db.upsertCache as ReturnType<typeof vi.fn>).mock
      .calls[0]![0] as {
      version_id: string;
      sanitizer_rev: string;
      schema_version: number;
      content: unknown;
    };
    expect(row.version_id).toBe(VERSION_ID);
    expect(row.sanitizer_rev).toBe(SANITIZER_REV);
    expect(row.schema_version).toBe(2);
    expect(JSON.stringify(row.content)).not.toContain('SECRET_ANSWER');
    // The exact pipeline: parse-with-defaults (upgrade), then sanitize.
    expect(row.content).toEqual(
      sanitizeActivityDocument(upgradeActivityDocument(stored).doc),
    );
  });

  it('version read failure → 500 Version read failed', async () => {
    const db = contentDb({
      readCache: vi.fn(async () => ({ data: null, error: null })),
      readVersion: vi.fn(async () => ({
        data: null,
        error: { message: 'boom' },
      })),
    });
    const handler = createGetActivityHandler({ db, cors });
    const res = await handler(authedRequest(contentQuery));
    expect(res.status).toBe(500);
    expect((await body(res)).error).toBe('Version read failed');
  });

  it('unservable content → 500 with code upgrade_failed and the UpgradeError detail', async () => {
    const db = contentDb({
      readCache: vi.fn(async () => ({ data: null, error: null })),
      readVersion: vi.fn(async () => ({
        data: { content: { schemaVersion: 1, legacy: true } },
        error: null,
      })),
    });
    const handler = createGetActivityHandler({ db, cors });
    const res = await handler(authedRequest(contentQuery));
    expect(res.status).toBe(500);
    const b = await body(res);
    expect(b.error).toBe('Activity content cannot be served');
    expect(b.details).toMatchObject({ code: 'upgrade_failed' });
    expect(db.upsertCache).not.toHaveBeenCalled();
  });

  it('cache upsert failure is non-fatal: the computed response still ships', async () => {
    const db = missDb({
      upsertCache: vi.fn(async () => ({ error: { message: 'conflict' } })),
    });
    const handler = createGetActivityHandler({ db, cors });
    const res = await handler(authedRequest(contentQuery));
    expect(res.status).toBe(200);
    expect(errorSpy).toHaveBeenCalledWith(
      '[get-activity] cache upsert failed:',
      expect.anything(),
    );
    // The GC only runs behind a SUCCESSFUL cache write: there is no current-rev
    // row yet, so deleting the older one would throw away the only artifact.
    expect(db.deleteStaleCache).not.toHaveBeenCalled();
  });
});

// ---- Analytics side-channel (S7) --------------------------------------------
// The ordering ruling (S7-9) is the load-bearing pin here: a cache row written
// after a failed census would shadow that version's analytics forever, because
// every later read is a HIT that does no analytics work at all.

/** The serve transforms' remaining branches, for the golden row below: a
 * `list` seed variable (with a decimal value), prose with a known AND an
 * unknown placeholder, and a TWO-item ordering nested inside a worked
 * example — the childBlocks recursion and the identity-rotation guard (a fair
 * two-item shuffle lands on the authored order half the time). */
function cachedTransformEdgesDoc(): SanitizedActivityDocument {
  return {
    schemaVersion: 2,
    meta: {
      title: 'T',
      seedVars: [
        { name: 'b', spec: { kind: 'list', values: [3, 5, 7.5, 12] } },
        { name: 'n', spec: { kind: 'int', min: 1, max: 4 } },
      ],
    },
    sections: [
      {
        id: 's1',
        rows: [
          {
            id: 'r1',
            columns: [
              {
                id: 'c1',
                blocks: [
                  {
                    id: 'p-2',
                    type: 'paragraph',
                    content: [{ type: 'text', text: 'Take {b} of {n} groups; {unknown} stays.' }],
                  },
                  {
                    id: 'we-1',
                    type: 'worked_example',
                    content: [
                      {
                        id: 'ord-2',
                        type: 'ordering',
                        prompt: [{ type: 'text', text: 'order {b}' }],
                        items: ['up', 'down'].map((text, i) => ({
                          id: `two-${i}`,
                          content: [{ type: 'text', text }],
                        })),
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
  } as unknown as SanitizedActivityDocument;
}

// ---- The serve transforms' golden output (audit #9) ------------------------
// A student's device reuses a served document while SERVE_REV is unchanged.
// SERVE_REV covers the sanitizer and the schema by construction, but the
// per-student transforms (shuffle, seed values, substitution) run outside
// SANITIZER_REV (R10), so they are covered by a hand-bumped
// SERVE_TRANSFORM_REV — and THIS row is what notices when it should move.
// ---- OPEN branch (efficiency audit item 5, O1–O4) ---------------------------
// One request instead of resolve + content. The device names its copy with
// have_version + have_rev; an exact match on the current version AND SERVE_REV
// answers 'unchanged' without touching the document; anything else is the
// current version's document through the SAME pipeline content uses. Every
// open response is no-store (O3).

const openQuery = `activity_id=${ACTIVITY_ID}&open=1`;
const haveCurrent = `&have_version=${VERSION_ID}&have_rev=${encodeURIComponent(SERVE_REV)}`;

describe('OPEN branch', () => {
  it('no device copy: the current document, kind document, no-store', async () => {
    const db = contentDb({
      readCache: vi.fn(async () => ({ data: { content: cachedOrderingDoc() }, error: null })),
    });
    const res = await createGetActivityHandler({ db, cors })(authedRequest(openQuery));
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    const b = await body(res);
    expect(b.kind).toBe('document');
    expect(b.version).toEqual({ id: VERSION_ID, num: 3, schema_version: 2 });
    expect(b.serve_rev).toBe(SERVE_REV);
    expect(b.activity).toBeTruthy();
    // It served the CURRENT version — the one the RPC named.
    expect(db.readCache).toHaveBeenCalledWith(VERSION_ID, SANITIZER_REV);
  });

  it('a current device copy: unchanged, no document, no document work, no-store', async () => {
    // makeDb throws on readCache/readVersion: any document work fails the test.
    const db = contentDb();
    const res = await createGetActivityHandler({ db, cors })(authedRequest(openQuery + haveCurrent));
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    expect(await body(res)).toEqual({
      api_version: API_VERSION,
      kind: 'unchanged',
      activity_id: ACTIVITY_ID,
      version_id: VERSION_ID,
      version_num: 3,
      title: 'Linear Systems',
      serve_rev: SERVE_REV,
    });
  });

  it('a copy of another version, under another rev, or half-named: the document', async () => {
    const other = '00000000-0000-4000-8000-000000000000';
    for (const have of [
      `&have_version=${other}&have_rev=${encodeURIComponent(SERVE_REV)}`,
      `&have_version=${VERSION_ID}&have_rev=old.rev`,
      `&have_version=${VERSION_ID}`,
      `&have_rev=${encodeURIComponent(SERVE_REV)}`,
    ]) {
      const db = contentDb({
        readCache: vi.fn(async () => ({ data: { content: cachedOrderingDoc() }, error: null })),
      });
      const res = await createGetActivityHandler({ db, cors })(authedRequest(openQuery + have));
      const b = await body(res);
      expect(b.kind, have).toBe('document');
      expect(b.activity, have).toBeTruthy();
      // The CURRENT version — never the one the device named.
      expect((b.version as { id: string }).id, have).toBe(VERSION_ID);
      expect(db.readCache, have).toHaveBeenCalledWith(VERSION_ID, SANITIZER_REV);
    }
  });

  it('keeps CONTENT\'s failure codes: unservable content is 500 upgrade_failed', async () => {
    const db = missDb({
      readVersion: vi.fn(async () => ({ data: { content: { schemaVersion: 1 } }, error: null })),
    });
    const res = await createGetActivityHandler({ db, cors })(authedRequest(openQuery));
    expect(res.status).toBe(500);
    expect(((await body(res)).details as { code: string }).code).toBe('upgrade_failed');
  });

  it('a seeded document via open is still no-store, with this student\'s own values', async () => {
    const db = contentDb({
      readCache: vi.fn(async () => ({ data: { content: cachedSeededDoc() }, error: null })),
    });
    const res = await createGetActivityHandler({ db, cors })(authedRequest(openQuery));
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    const b = await body(res);
    expect(seededBlocks(b).text).not.toContain('{a}');
    expect(seededBlocks(b).meta.seedVars).toBeUndefined();
  });

  it('the document is byte-identical to CONTENT\'s, apart from kind and Cache-Control (one pipeline)', async () => {
    const mk = () =>
      contentDb({ readCache: vi.fn(async () => ({ data: { content: cachedSeededDoc() }, error: null })) });
    const viaContent = await (await createGetActivityHandler({ db: mk(), cors })(authedRequest(contentQuery))).json();
    const viaOpen = (await (await createGetActivityHandler({ db: mk(), cors })(authedRequest(openQuery))).json()) as Record<string, unknown>;
    const { kind, ...rest } = viaOpen;
    expect(kind).toBe('document');
    expect(rest).toEqual(viaContent);
  });

  it('refuses open=1 with a version_id (one request names no version)', async () => {
    const res = await createGetActivityHandler({ db: contentDb(), cors })(
      authedRequest(`${openQuery}&version_id=${VERSION_ID}`),
    );
    expect(res.status).toBe(400);
  });

  it('keeps the access rule and its statuses: no header 401, unpublished 404', async () => {
    const handler = createGetActivityHandler({
      db: makeDb({ publishedActivity: vi.fn(async () => ({ data: null, error: null })) }),
      cors,
    });
    expect((await handler(new Request(`${BASE}?${openQuery}`))).status).toBe(401);
    const res = await handler(authedRequest(openQuery + haveCurrent));
    expect(res.status).toBe(404); // never "unchanged" for something you cannot read
  });
});

describe('serve transforms vs SERVE_TRANSFORM_REV', () => {
  /** A student whose RAW two-item shuffle of ord-2 is the authored order, so
   * the identity-rotation guard has to fire for them (found, not hard-coded:
   * the guard row must not depend on a lucky student name). */
  function studentWhoseShuffleIsIdentity(): string {
    for (let i = 0; i < 200; i++) {
      const student = `student-guard-${i}`;
      const next = mulberry32(seedFrom(`${serveSeed(VERSION_ID, student)}:ord-2:items`));
      const out = [0, 1];
      const j = Math.floor(next() * 2);
      [out[1], out[j]] = [out[j]!, out[1]!];
      if (out[0] === 0) return student;
    }
    throw new Error('no identity-shuffle student in 200 tries');
  }

  it('a change to a serve transform\'s output fails here until SERVE_TRANSFORM_REV is bumped', async () => {
    const served: unknown[] = [];
    const guardStudent = studentWhoseShuffleIsIdentity();
    for (const doc of [cachedOrderingDoc(), cachedSeededDoc(), cachedTransformEdgesDoc()]) {
      const db = contentDb({ readCache: vi.fn(async () => ({ data: { content: doc }, error: null })) });
      const handler = createGetActivityHandler({ db, cors });
      for (const student of ['student-a', 'student-b', guardStudent]) {
        served.push((await body(await handler(authedRequest(contentQuery, student)))).activity);
      }
    }
    // Not vacuous: the edge fixture really reaches the branches it is for.
    for (const doc of served.slice(6) as { sections: { rows: { columns: { blocks: Record<string, unknown>[] }[] }[] }[] }[]) {
      const [para, worked] = doc.sections[0]!.rows[0]!.columns[0]!.blocks as [
        { content: { text: string }[] },
        { content: { items: { id: string }[] }[] },
      ];
      expect(para.content[0]!.text).toMatch(/^Take (3|5|7\.5|12) of [1-4] groups; \{unknown\} stays\.$/);
      // childBlocks recursion + rotation guard: never the authored order.
      expect(worked.content[0]!.items.map((i) => i.id)).toEqual(['two-1', 'two-0']);
    }
    const fingerprint = createHash('sha256').update(JSON.stringify(served)).digest('hex').slice(0, 16);
    // If this fails: a serve transform's OUTPUT changed. Bump
    // SERVE_TRANSFORM_REV in src/server/serveRev.ts (so every device copy is
    // downloaded again), then record the new fingerprint against the new rev.
    expect({ rev: SERVE_TRANSFORM_REV, fingerprint }).toEqual({
      // rev 2 (2026-11-20): list spellings; this fixture has none, so the
      // fingerprint is unchanged.
      rev: 2,
      fingerprint: '21caa950b7bb3f99',
    });
  });
});

describe('CONTENT branch — census + cache GC (S7)', () => {
  it('writes the census for the served version on a cache miss', async () => {
    const db = missDb();
    const handler = createGetActivityHandler({ db, cors });
    const res = await handler(authedRequest(contentQuery));
    expect(res.status).toBe(200);
    expect(db.writeCensus).toHaveBeenCalledTimes(1);

    const [versionId, census] = (db.writeCensus as ReturnType<typeof vi.fn>).mock
      .calls[0]! as [string, { counts: unknown[]; items: unknown[] }];
    expect(versionId).toBe(VERSION_ID);
    expect(census.counts.length).toBeGreaterThan(0);
    // Computed from the UPGRADED document — the same input the cache row is
    // sanitized from, so the two can never describe different documents.
    expect(census).toEqual(
      censusOfDocument(upgradeActivityDocument(storedDocWithSecret()).doc),
    );
  });

  it('census FIRST, then the cache row, then the stale-rev GC', async () => {
    const order: string[] = [];
    const db = missDb({
      writeCensus: vi.fn(async () => {
        order.push('census');
        return { error: null };
      }),
      upsertCache: vi.fn(async () => {
        order.push('cache');
        return { error: null };
      }),
      deleteStaleCache: vi.fn(async () => {
        order.push('gc');
        return { error: null };
      }),
    });
    const handler = createGetActivityHandler({ db, cors });
    await handler(authedRequest(contentQuery));
    expect(order).toEqual(['census', 'cache', 'gc']);
  });

  it('census write failure WITHHOLDS the cache row so the next read retries', async () => {
    const db = missDb({
      writeCensus: vi.fn(async () => ({ error: { message: 'deadlock' } })),
    });
    const handler = createGetActivityHandler({ db, cors });
    const res = await handler(authedRequest(contentQuery));

    // The student is unaffected — the document was already computed.
    expect(res.status).toBe(200);
    expect(JSON.stringify(await body(res))).not.toContain('SECRET_ANSWER');
    // ...and nothing was cached, so the miss (and the census) happen again.
    expect(db.upsertCache).not.toHaveBeenCalled();
    expect(db.deleteStaleCache).not.toHaveBeenCalled();
    expect(errorSpy).toHaveBeenCalledWith(
      '[get-activity] census write failed:',
      expect.anything(),
    );
  });

  it('a THROWN census is contained the same way (never a 500 for the student)', async () => {
    const db = missDb({
      writeCensus: vi.fn(async () => {
        throw new Error('connection reset');
      }),
    });
    const handler = createGetActivityHandler({ db, cors });
    const res = await handler(authedRequest(contentQuery));
    expect(res.status).toBe(200);
    expect(db.upsertCache).not.toHaveBeenCalled();
    expect(errorSpy).toHaveBeenCalledWith(
      '[get-activity] census threw:',
      expect.anything(),
    );
  });

  it('GC targets this version and KEEPS the current rev', async () => {
    const db = missDb();
    const handler = createGetActivityHandler({ db, cors });
    await handler(authedRequest(contentQuery));
    expect(db.deleteStaleCache).toHaveBeenCalledWith(VERSION_ID, SANITIZER_REV);
  });

  it('GC failure is non-fatal (it is dead weight, not correctness)', async () => {
    const db = missDb({
      deleteStaleCache: vi.fn(async () => ({ error: { message: 'nope' } })),
    });
    const handler = createGetActivityHandler({ db, cors });
    const res = await handler(authedRequest(contentQuery));
    expect(res.status).toBe(200);
    expect(errorSpy).toHaveBeenCalledWith(
      '[get-activity] stale-cache GC failed:',
      expect.anything(),
    );
  });

  it('a cache HIT does NO analytics work at all', async () => {
    // Deliberately wired with WORKING analytics ports rather than the throwing
    // defaults: the handler swallows a census throw by design, so a fake that
    // threw would let this assertion pass vacuously. Spies that record are the
    // only way to prove the call never happened.
    const db = missDb({
      readCache: vi.fn(async () => ({
        data: {
          content: sanitizeActivityDocument(
            upgradeActivityDocument(storedDocWithSecret()).doc,
          ),
        },
        error: null,
      })),
    });
    const handler = createGetActivityHandler({ db, cors });
    const res = await handler(authedRequest(contentQuery));
    expect(res.status).toBe(200);
    expect(db.readVersion).not.toHaveBeenCalled();
    expect(db.writeCensus).not.toHaveBeenCalled();
    expect(db.upsertCache).not.toHaveBeenCalled();
    expect(db.deleteStaleCache).not.toHaveBeenCalled();
  });

  it('an unservable document writes no census (nothing to count)', async () => {
    const db = contentDb({
      readCache: vi.fn(async () => ({ data: null, error: null })),
      readVersion: vi.fn(async () => ({
        data: { content: { schemaVersion: 1, legacy: true } },
        error: null,
      })),
    });
    const handler = createGetActivityHandler({ db, cors });
    expect((await handler(authedRequest(contentQuery))).status).toBe(500);
    expect(db.writeCensus).not.toHaveBeenCalled();
  });
});

// ---- jwtSub -----------------------------------------------------------------

describe('jwtSub (shuffle seed only — never authorization)', () => {
  it('reads sub from a well-formed token, with or without the Bearer prefix', () => {
    expect(jwtSub(`Bearer ${fakeJwt('user-42')}`)).toBe('user-42');
    expect(jwtSub(fakeJwt('user-42'))).toBe('user-42');
  });

  it('returns null on garbage, a missing payload, bad base64, or a non-string sub', () => {
    expect(jwtSub('Bearer just-a-string')).toBeNull();
    expect(jwtSub('Bearer ')).toBeNull();
    expect(jwtSub('Bearer a.!!!not-base64!!!.c')).toBeNull();
    const numericSub = `h.${btoa(JSON.stringify({ sub: 42 }))}.s`;
    expect(jwtSub(numericSub)).toBeNull();
  });
});

describe('the last line of defence (2026-11-26)', () => {
  it('a throw becomes a typed 500 that still carries the CORS headers', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const handler = createGetActivityHandler({
      db: makeDb({
        publicMeta: vi.fn(async () => {
          throw new Error('the database client blew up');
        }),
      }),
      cors,
    });
    const res = await handler(new Request(`${BASE}?activity_id=${ACTIVITY_ID}&meta=1`));
    expect(res.status).toBe(500);
    expect(res.headers.get('x-test-cors')).toBe('1');
    const json = await body(res);
    expect(json.error).toBe('Could not load this activity');
    expect(JSON.stringify(json)).not.toContain('blew up');
    expect(error).toHaveBeenCalled();
    error.mockRestore();
  });
});
