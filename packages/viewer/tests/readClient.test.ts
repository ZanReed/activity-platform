// =============================================================================
// readClient.test.ts — the viewer's data source (S3 route)
// -----------------------------------------------------------------------------
// Weighted toward the two things the client exists to get right: the
// stale-version retry (a student stuck on a replaced version looks like a
// caching bug, not a missing retry) and the error taxonomy the failure-state
// UI switches on. A wrong `kind` sends a signed-in student to a sign-in screen,
// or tells a student with an unpublished activity that they are offline.
// =============================================================================

import { describe, expect, it, vi } from 'vitest';
import { ViewerLoadError, createReadClient } from '../src/index.js';

const BASE = 'https://edge.test/get-activity';
const ACTIVITY = 'aaaaaaaa-0000-4000-8000-000000000001';
const V1 = 'bbbbbbbb-0000-4000-8000-000000000001';
const V2 = 'cccccccc-0000-4000-8000-000000000002';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

function client(
  handler: (url: string, init?: RequestInit) => Promise<Response>,
  token: string | null = 'tok',
) {
  const calls: string[] = [];
  const fetchImpl = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    calls.push(String(url));
    return handler(String(url), init);
  });
  return {
    calls,
    fetchImpl,
    api: createReadClient({
      baseUrl: BASE,
      getAccessToken: () => token,
      fetchImpl: fetchImpl as unknown as typeof fetch,
    }),
  };
}

describe('meta (anonymous, ruling 3.2A)', () => {
  it('reads title + teacher name and sends NO Authorization header', async () => {
    let sentAuth: unknown = 'unset';
    const { api } = client(async (_url, init) => {
      sentAuth = (init?.headers as Record<string, string>)?.Authorization;
      return json(200, { title: 'Linear Systems', teacher_name: 'Kia Jafari' });
    });

    expect(await api.fetchMeta(ACTIVITY)).toEqual({
      title: 'Linear Systems',
      teacherName: 'Kia Jafari',
    });
    // The pre-auth screen must work for a signed-OUT student.
    expect(sentAuth).toBeUndefined();
  });

  it('works with no token at all', async () => {
    const { api } = client(
      async () => json(200, { title: 'T', teacher_name: null }),
      null,
    );
    await expect(api.fetchMeta(ACTIVITY)).resolves.toEqual({
      title: 'T',
      teacherName: null,
    });
  });
});

// An OLDER server (before `open`, item 5) answers `open=1` as a RESOLVE —
// these stubs do exactly that — so load() finishes the old two-step way and
// keeps its stale-version retry until the old modes go (O5).
describe('older server: the stale-version retry (a republish mid-load)', () => {
  it('follows the server’s current_version_id and returns the NEW content', async () => {
    const { api, calls } = client(async (url) => {
      if (url.includes('version_id=') === false) {
        return json(200, { version_id: V1, version_num: 1, title: 'T' });
      }
      if (url.includes(V1)) {
        return json(404, {
          error: 'Not the current version',
          details: { code: 'stale_version', current_version_id: V2 },
        });
      }
      return json(200, {
        title: 'T',
        version: { id: V2, num: 2 },
        activity: { schemaVersion: 2, sections: [] },
      });
    });

    const served = await api.load(ACTIVITY);
    expect(served.versionId).toBe(V2);
    expect(served.versionNum).toBe(2);
    // resolve → stale content → current content. It does NOT re-resolve.
    expect(calls).toHaveLength(3);
  });

  it('does not loop: a second stale answer surfaces as an error', async () => {
    const { api } = client(async (url) => {
      if (!url.includes('version_id=')) {
        return json(200, { version_id: V1, version_num: 1, title: 'T' });
      }
      return json(404, {
        error: 'Not the current version',
        details: { code: 'stale_version', current_version_id: V2 },
      });
    });
    await expect(api.load(ACTIVITY)).rejects.toBeInstanceOf(ViewerLoadError);
  });

  it('a plain 404 is NOT retried — it is unavailable', async () => {
    const { api, calls } = client(async (url) =>
      url.includes('version_id=')
        ? json(404, { error: 'Not available' })
        : json(200, { version_id: V1, version_num: 1, title: 'T' }),
    );
    await expect(api.load(ACTIVITY)).rejects.toMatchObject({ kind: 'unavailable' });
    expect(calls).toHaveLength(2);
  });
});

describe('error taxonomy (what the failure UI switches on)', () => {
  it('401 → unauthenticated', async () => {
    const { api } = client(async () => json(401, { error: 'Missing Authorization header' }));
    await expect(api.resolve(ACTIVITY)).rejects.toMatchObject({
      kind: 'unauthenticated',
    });
  });

  it('no token → unauthenticated, without a request', async () => {
    const { api, fetchImpl } = client(async () => json(200, {}), null);
    await expect(api.resolve(ACTIVITY)).rejects.toMatchObject({
      kind: 'unauthenticated',
    });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('404 → unavailable (unpublished, deleted, or no access — no oracle)', async () => {
    const { api } = client(async () => json(404, { error: 'Not available' }));
    await expect(api.resolve(ACTIVITY)).rejects.toMatchObject({ kind: 'unavailable' });
  });

  it('upgrade_failed → unservable', async () => {
    const { api } = client(async () =>
      json(500, {
        error: 'Activity content cannot be served',
        details: { code: 'upgrade_failed', detail: 'v1 unsupported' },
      }),
    );
    await expect(api.fetchContent(ACTIVITY, V1)).rejects.toMatchObject({
      kind: 'unservable',
    });
  });

  it('a transport failure → offline, distinctly from any HTTP status', async () => {
    const { api } = client(async () => {
      throw new TypeError('Failed to fetch');
    });
    await expect(api.resolve(ACTIVITY)).rejects.toMatchObject({ kind: 'offline' });
  });

  it('a non-JSON error body still fails with its status, not a parse error', async () => {
    const { api } = client(async () => new Response('<html>502</html>', { status: 502 }));
    const err = await api.resolve(ACTIVITY).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ViewerLoadError);
    expect((err as ViewerLoadError).kind).toBe('unservable');
    expect((err as ViewerLoadError).status).toBe(502);
  });

  it('a malformed 200 is an error, not a half-rendered worksheet', async () => {
    const { api } = client(async () => json(200, { title: 'T' })); // no `activity`
    await expect(api.fetchContent(ACTIVITY, V1)).rejects.toMatchObject({
      kind: 'unknown',
    });
  });
});

describe('auth wiring', () => {
  it('sends the CURRENT token on every authed request (refresh-safe)', async () => {
    const tokens = ['first', 'second'];
    const seen: string[] = [];
    const api = createReadClient({
      baseUrl: BASE,
      getAccessToken: () => tokens.shift() ?? null,
      fetchImpl: (async (_u: string, init?: RequestInit) => {
        seen.push((init?.headers as Record<string, string>).Authorization ?? '');
        return json(200, { version_id: V1, version_num: 1, title: 'T' });
      }) as unknown as typeof fetch,
    });
    await api.resolve(ACTIVITY);
    await api.resolve(ACTIVITY);
    expect(seen).toEqual(['Bearer first', 'Bearer second']);
  });
});

// =============================================================================
// ONE request to open (efficiency audit item 5, O1–O4). load() sends `open=1`
// naming the device's copy; the server answers with the document or
// 'unchanged'. The device copy is shown only when the server says it is the
// current version under the current serve revision.
// =============================================================================
describe('open: one request, the device copy when it is still current', () => {
  const REV = '1.2.1.3-abc.def'; // dotted on purpose: serve_rev contains dots
  const DOC = { schemaVersion: 2, sections: [] };
  const NEW_DOC = { schemaVersion: 2, sections: [{ id: 's-new' }] };
  const savedCopy = (versionId: string, serveRev = REV) => ({
    activityId: ACTIVITY,
    versionId,
    versionNum: 1,
    title: 'Old title',
    document: DOC as never,
    serveRev,
  });
  /** The real server's open logic: unchanged on an exact (version, rev) match. */
  const openServer = (current: string, rev: string) => async (url: string) => {
    const p = new URL(url).searchParams;
    expect(p.get('open')).toBe('1');
    if (p.get('have_version') === current && p.get('have_rev') === rev) {
      return json(200, { kind: 'unchanged', version_id: current, version_num: 3, title: 'New title', serve_rev: rev });
    }
    return json(200, { kind: 'document', activity: NEW_DOC, title: 'New title', version: { id: current, num: 3 }, serve_rev: rev });
  };

  it('first open (no copy): ONE request, no have_*, the document', async () => {
    const { api, calls } = client(openServer(V1, REV));
    const served = await api.load(ACTIVITY, { have: () => null });
    expect(calls).toHaveLength(1);
    const p = new URL(calls[0]!).searchParams;
    expect(p.has('have_version')).toBe(false);
    expect(p.has('have_rev')).toBe(false);
    expect(p.has('version_id')).toBe(false);
    expect(served).toMatchObject({ versionId: V1, versionNum: 3, title: 'New title', serveRev: REV });
    expect(served.document).toEqual(NEW_DOC);
  });

  it('reopen with a current copy: ONE request, the device copy, the current title', async () => {
    const { api, calls } = client(openServer(V1, REV));
    const served = await api.load(ACTIVITY, { have: () => savedCopy(V1) });
    expect(calls).toHaveLength(1);
    const p = new URL(calls[0]!).searchParams;
    expect(p.get('have_version')).toBe(V1);
    expect(p.get('have_rev')).toBe(REV); // the dotted rev travels whole
    expect(served.document).toBe(DOC);
    expect(served.title).toBe('New title'); // renamed without a republish
    expect(served.versionNum).toBe(3);
  });

  it('a copy of an older version, or under an older rev: ONE request, the new document', async () => {
    for (const copy of [savedCopy(V2), savedCopy(V1, 'old.rev')]) {
      const { api, calls } = client(openServer(V1, REV));
      const served = await api.load(ACTIVITY, { have: () => copy });
      expect(calls).toHaveLength(1);
      expect(served.document).toEqual(NEW_DOC);
      expect(served.versionId).toBe(V1);
    }
  });

  it('a copy saved before serve revisions is never named', async () => {
    const { api, calls } = client(openServer(V1, REV));
    const noRev: Partial<ReturnType<typeof savedCopy>> = { ...savedCopy(V1) };
    delete noRev.serveRev;
    await api.load(ACTIVITY, { have: () => noRev as ReturnType<typeof savedCopy> });
    expect(new URL(calls[0]!).searchParams.has('have_version')).toBe(false);
  });

  it('"unchanged" about a copy we did not name is never shown: it asks for the document', async () => {
    let n = 0;
    const { api, calls } = client(async () => {
      n += 1;
      return n === 1
        ? json(200, { kind: 'unchanged', version_id: V2, version_num: 9, title: 'T', serve_rev: REV })
        : json(200, { kind: 'document', activity: NEW_DOC, title: 'T', version: { id: V2, num: 9 }, serve_rev: REV });
    });
    const served = await api.load(ACTIVITY, { have: () => savedCopy(V1) });
    expect(calls).toHaveLength(2);
    expect(new URL(calls[1]!).searchParams.has('have_version')).toBe(false);
    expect(served.document).toEqual(NEW_DOC);
    expect(served.versionId).toBe(V2);
  });

  it('"unchanged" naming our version under ANOTHER rev is not trusted either', async () => {
    let n = 0;
    const { api, calls } = client(async () => {
      n += 1;
      return n === 1
        ? json(200, { kind: 'unchanged', version_id: V1, version_num: 3, title: 'T', serve_rev: 'other.rev' })
        : json(200, { kind: 'document', activity: NEW_DOC, title: 'T', version: { id: V1, num: 3 }, serve_rev: 'other.rev' });
    });
    const served = await api.load(ACTIVITY, { have: () => savedCopy(V1) });
    expect(calls).toHaveLength(2);
    expect(served.document).toEqual(NEW_DOC);
  });

  it('a have hook that throws costs only the reuse, never the open', async () => {
    const { api, calls } = client(openServer(V1, REV));
    const served = await api.load(ACTIVITY, {
      have: () => {
        throw new Error('storage exploded');
      },
    });
    expect(calls).toHaveLength(1);
    expect(new URL(calls[0]!).searchParams.has('have_version')).toBe(false);
    expect(served.document).toEqual(NEW_DOC);
  });

  it('an unknown kind is an error, not a half-rendered worksheet', async () => {
    const { api } = client(async () => json(200, { kind: 'mystery', version_id: V1 }));
    await expect(api.load(ACTIVITY)).rejects.toMatchObject({ kind: 'unknown' });
  });

  it('no hook (the Bank preview): one request, the document', async () => {
    const { api, calls } = client(openServer(V1, REV));
    const served = await api.load(ACTIVITY);
    expect(calls).toHaveLength(1);
    expect(served.document).toEqual(NEW_DOC);
  });
});

describe('older server (no open mode): finishes the old two-step way', () => {
  const REV = '1.2.1.3-abc';
  const DOC = { schemaVersion: 2, sections: [] };
  const savedCopy = (versionId: string) => ({
    activityId: ACTIVITY,
    versionId,
    versionNum: 1,
    title: 'Old title',
    document: DOC as never,
    serveRev: REV,
  });
  // A pre-`open` server ignores open/have_* and answers as RESOLVE.
  const oldServer = (serveRev: string | undefined) => async (url: string) =>
    url.includes('version_id=')
      ? json(200, { activity: DOC, title: 'T', version: { id: V1, num: 1 }, ...(serveRev ? { serve_rev: serveRev } : {}) })
      : json(200, { version_id: V1, version_num: 3, title: 'New title', ...(serveRev ? { serve_rev: serveRev } : {}) });

  it('the resolved version is the device copy: no content request, current title', async () => {
    const { api, calls } = client(oldServer(REV));
    const served = await api.load(ACTIVITY, { have: () => savedCopy(V1) });
    expect(calls).toHaveLength(1);
    expect(served.document).toBe(DOC);
    expect(served.title).toBe('New title');
  });

  it('otherwise downloads, and the content URL carries the serve revision', async () => {
    const { api, calls } = client(oldServer(REV));
    await api.load(ACTIVITY, { have: () => savedCopy(V2) });
    expect(calls).toHaveLength(2);
    expect(calls[1]).toContain(`version_id=${V1}`);
    expect(calls[1]).toContain(`serve_rev=${REV}`);
  });

  it('a server without serve revisions never reuses', async () => {
    const { api, calls } = client(oldServer(undefined));
    await api.load(ACTIVITY, { have: () => savedCopy(V1) });
    expect(calls).toHaveLength(2);
    expect(calls[1]).not.toContain('serve_rev');
  });
});

describe('a base URL that already carries a query (the app pins the region, audit #14)', () => {
  it('appends the request parameters after it, keeping both', async () => {
    const calls: string[] = [];
    const api = createReadClient({
      baseUrl: `${BASE}?forceFunctionRegion=us-east-2`,
      getAccessToken: () => 'tok',
      fetchImpl: (async (url: string) => {
        calls.push(String(url));
        return String(url).includes('meta=1')
          ? json(200, { title: 'T', teacher_name: null })
          : json(200, { version_id: V1, version_num: 1, title: 'T' });
      }) as unknown as typeof fetch,
    });
    await api.fetchMeta(ACTIVITY);
    await api.resolve(ACTIVITY);
    expect(calls).toHaveLength(2);
    for (const call of calls) {
      // One '?', and the server reads the request's own parameters.
      expect(call.split('?')).toHaveLength(2);
      const params = new URL(call).searchParams;
      expect(params.get('forceFunctionRegion')).toBe('us-east-2');
      expect(params.get('activity_id')).toBe(ACTIVITY);
    }
  });
});
