// @vitest-environment jsdom
// =============================================================================
// uploadImage.test.ts — the direct-to-Storage upload client's contract
// -----------------------------------------------------------------------------
// The security gate lives server-side (0019's INSERT policy + bucket limits;
// behavioral matrix in scripts/verify-image-storage.sql). What THIS suite pins
// is the client contract any future editor rewrite must honor: the fail-fast
// guards, the key layout the policy parses ({activityId}/{uuid}.{ext}, exactly
// one folder segment), upsert:false, and the statusCode-keyed error mapping
// that keeps storage failures human-readable.
//
// REWRITTEN 2026-08-18 for the hand-built upload (shell-slimming slice 1, R2 —
// docs/design/shell-slim-supabase.md). Every behavioral row above survives
// unchanged, because none of them was ever about storage-js; what changed is
// the seam. These rows now assert the HTTP REQUEST rather than a mocked
// library call, which is strictly more contract than before:
//
//   * BOTH auth headers. supabase-js's fetchWithAuth added `apikey` invisibly;
//     a hand-built request that sends only the Bearer token is 401'd by the
//     API gateway before Storage's RLS ever runs. That missing header was the
//     review's severe finding, and this is the unit half of closing it — the
//     other half is the integration-lane row against the real local stack,
//     which is the one that would actually have caught it (a mocked fetch
//     believes whatever headers you hand it).
//   * NO manually-set Content-Type. Only the browser knows the multipart
//     boundary; setting it by hand produces a body the server cannot parse,
//     and the symptom is a confusing 400 rather than an obvious bug.
//
// MOVED TO XMLHttpRequest 2026-12-05 (upload progress): the seam is now a fake
// XHR instead of a mocked fetch. Every row above still asserts the same
// request; the progress rows at the bottom are new.
// =============================================================================

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const STORAGE_BASE = 'https://proj.supabase.co/storage/v1';
const ANON_KEY = 'anon-key-for-tests';

const h = vi.hoisted(() => ({ getSession: vi.fn() }));

vi.mock('../lib/supabase', () => ({
    supabase: { auth: { getSession: h.getSession } },
    storageBase: () => 'https://proj.supabase.co/storage/v1',
    supabaseAnonKey: () => 'anon-key-for-tests',
}));

import { uploadImage, MAX_IMAGE_BYTES } from '../lib/uploadImage';

const ACTIVITY_ID = '290f0951-1111-2222-3333-444455556666';

function makeFile(type: string, bytes = 1024, name = 'photo'): File {
    const file = new File([new Uint8Array(8)], name, { type });
    // File.size is read-only and derived from contents; building a real 11MB
    // buffer per test is wasteful, so override the getter instead.
    Object.defineProperty(file, 'size', { value: bytes });
    return file;
}

/** What the next request answers: an HTTP status + body, or no answer at all. */
type Answer = { status: number; text: string } | { fail: 'error' };

/** A Storage response, shaped the way the real API shapes it. */
function storageResponse(status: number, body: unknown): Answer {
    return { status, text: JSON.stringify(body) };
}

interface Sent {
    method: string;
    url: string;
    headers: Record<string, string>;
    body: unknown;
}

let requests: Sent[] = [];
let instances: FakeXhr[] = [];
let nextAnswer: Answer;
/** Upload progress events the fake fires before answering: [loaded, total]. */
let progressEvents: [number, number, boolean?][] = [];

/** Just enough XMLHttpRequest for the module: the calls it makes, answered
 *  asynchronously the way a real request is. */
class FakeXhr {
    status = 0;
    responseText = '';
    upload: { onprogress: ((e: ProgressEvent) => void) | null } = { onprogress: null };
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    onabort: (() => void) | null = null;
    ontimeout: (() => void) | null = null;
    private sent: Sent = { method: '', url: '', headers: {}, body: undefined };
    constructor() {
        instances.push(this);
    }
    open(method: string, url: string) {
        this.sent.method = method;
        this.sent.url = url;
    }
    setRequestHeader(name: string, value: string) {
        this.sent.headers[name] = value;
    }
    send(body: unknown) {
        this.sent.body = body;
        requests.push(this.sent);
        const answer = nextAnswer;
        const events = progressEvents;
        queueMicrotask(() => {
            for (const [loaded, total, computable = true] of events) {
                this.upload.onprogress?.({ loaded, total, lengthComputable: computable } as ProgressEvent);
            }
            if ('fail' in answer) {
                this.onerror?.();
                return;
            }
            this.status = answer.status;
            this.responseText = answer.text;
            this.onload?.();
        });
    }
}

/** The single request the module made, unpacked. */
function lastRequest() {
    const sent = requests[0];
    return {
        url: sent?.url as string,
        init: {
            method: sent?.method,
            headers: sent?.headers ?? {},
            body: sent?.body,
        } as { method?: string; headers: Record<string, string>; body: unknown },
    };
}

beforeEach(() => {
    h.getSession.mockResolvedValue({
        data: { session: { access_token: 'tok' } },
    });
    requests = [];
    instances = [];
    progressEvents = [];
    nextAnswer = storageResponse(200, { Key: 'x' });
    vi.stubGlobal('XMLHttpRequest', FakeXhr);
});
afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
});

describe('uploadImage fail-fast guards (no network)', () => {
    it('rejects a disallowed mime type before any network call', async () => {
        await expect(
            uploadImage(ACTIVITY_ID, makeFile('image/svg+xml')),
        ).rejects.toThrow(/Unsupported image type/);
        expect(requests).toHaveLength(0);
        expect(h.getSession).not.toHaveBeenCalled();
    });

    it('rejects an oversize file before any network call', async () => {
        await expect(
            uploadImage(ACTIVITY_ID, makeFile('image/png', MAX_IMAGE_BYTES + 1)),
        ).rejects.toThrow(/too large/);
        expect(requests).toHaveLength(0);
    });

    it('rejects when not signed in, before touching storage', async () => {
        h.getSession.mockResolvedValue({ data: { session: null } });
        await expect(
            uploadImage(ACTIVITY_ID, makeFile('image/png')),
        ).rejects.toThrow('Not signed in.');
        expect(requests).toHaveLength(0);
    });
});

describe('uploadImage key layout (the policy parses this — load-bearing)', () => {
    it('POSTs to {bucket}/{activityId}/{uuid}.{ext}, ext derived from mime', async () => {
        await uploadImage(ACTIVITY_ID, makeFile('image/jpeg', 2048, 'IMG 0042.JPEG'));

        expect(requests).toHaveLength(1);
        const { url, init } = lastRequest();
        expect(init.method).toBe('POST');

        // Exactly one folder segment (the activity id), then uuid.jpg — the
        // filename never leaks into the key, ext comes from the mime type.
        expect(url).toMatch(
            new RegExp(
                `^${STORAGE_BASE}/object/activity-images/${ACTIVITY_ID}/` +
                    `[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.jpg$`,
            ),
        );
    });

    it('returns the public URL for the uploaded key', async () => {
        const url = await uploadImage(ACTIVITY_ID, makeFile('image/png'));
        const key = lastRequest().url.split('/object/activity-images/')[1];
        expect(key).toBeTruthy();
        expect(url).toBe(`${STORAGE_BASE}/object/public/activity-images/${key}`);
    });
});

describe('uploadImage request shape (what supabase-js used to build for us)', () => {
    it('sends BOTH apikey and Authorization — the header that used to be invisible', async () => {
        await uploadImage(ACTIVITY_ID, makeFile('image/png'));
        const { init } = lastRequest();
        expect(init.headers.apikey).toBe(ANON_KEY);
        expect(init.headers.Authorization).toBe('Bearer tok');
    });

    it('sends x-upsert:false — a uuid key cannot collide, so a collision is a bug', async () => {
        await uploadImage(ACTIVITY_ID, makeFile('image/png'));
        expect(lastRequest().init.headers['x-upsert']).toBe('false');
    });

    it('does NOT set Content-Type — only the browser knows the multipart boundary', async () => {
        await uploadImage(ACTIVITY_ID, makeFile('image/png'));
        const keys = Object.keys(lastRequest().init.headers).map((k) => k.toLowerCase());
        expect(keys).not.toContain('content-type');
    });

    it('sends the multipart body storage-js sent: cacheControl field + the file', async () => {
        const file = makeFile('image/webp');
        await uploadImage(ACTIVITY_ID, file);
        const body = lastRequest().init.body as FormData;
        expect(body).toBeInstanceOf(FormData);
        // One year, immutable — the key carries a uuid, so bytes never change.
        expect(body.get('cacheControl')).toBe('31536000');
        // The file rides under the EMPTY field name, carrying its own type,
        // which is what the bucket's allowed_mime_types check reads.
        const sent = body.get('') as File;
        expect(sent).toBeInstanceOf(File);
        expect(sent.type).toBe('image/webp');
    });
});

describe('uploadImage storage error mapping (statusCode-keyed, not message text)', () => {
    it('maps 403 (RLS denial) to the not-authorized message', async () => {
        nextAnswer = storageResponse(403, {
                message: 'new row violates row-level security policy',
                statusCode: '403',
            });
        await expect(
            uploadImage(ACTIVITY_ID, makeFile('image/png')),
        ).rejects.toThrow('Not authorized to upload to this activity.');
    });

    it('maps 413 (bucket size limit) to the too-large message', async () => {
        nextAnswer = storageResponse(413, {
                message: 'The object exceeded the maximum allowed size',
                statusCode: '413',
            });
        await expect(
            uploadImage(ACTIVITY_ID, makeFile('image/png')),
        ).rejects.toThrow(/too large/);
    });

    it('maps 415 (bucket mime limit) to the unsupported-type message', async () => {
        nextAnswer = storageResponse(415, { message: 'mime type not supported', statusCode: '415' });
        await expect(
            uploadImage(ACTIVITY_ID, makeFile('image/png')),
        ).rejects.toThrow(/Unsupported image type/);
    });

    it('maps 401 to a session message — the failure a raw request can now have', async () => {
        // NEW with the raw-fetch rewrite: an expired token (or a dropped
        // apikey) is rejected by the gateway, which supabase-js's own client
        // could never surface here because it always attached both headers.
        nextAnswer = storageResponse(401, { message: 'Invalid JWT', statusCode: '401' });
        await expect(
            uploadImage(ACTIVITY_ID, makeFile('image/png')),
        ).rejects.toThrow(/session expired/i);
    });

    it('falls back to the HTTP status when the body carries no statusCode', async () => {
        // A gateway 403 with a bare `{message}` body must still map, or the
        // friendly text silently degrades to raw server prose.
        nextAnswer = storageResponse(403, { message: 'no' });
        await expect(
            uploadImage(ACTIVITY_ID, makeFile('image/png')),
        ).rejects.toThrow('Not authorized to upload to this activity.');
    });

    it('surfaces an unrecognized error message verbatim', async () => {
        nextAnswer = storageResponse(500, { message: 'internal error', statusCode: '500' });
        await expect(
            uploadImage(ACTIVITY_ID, makeFile('image/png')),
        ).rejects.toThrow('internal error');
    });

    it('survives a non-JSON error body instead of throwing a parse error', async () => {
        // A proxy 502 is HTML. The status still carries the meaning; a JSON
        // parse blowing up here would replace a useful message with a
        // SyntaxError.
        nextAnswer = { status: 502, text: '<html>bad gateway</html>' };
        await expect(
            uploadImage(ACTIVITY_ID, makeFile('image/png')),
        ).rejects.toThrow('Upload failed (502).');
    });

    it('says the network failed when no answer came back at all', async () => {
        // XHR's error event carries no words of its own (fetch's TypeError
        // did), so the message names what happened rather than guessing why.
        nextAnswer = { fail: 'error' };
        await expect(
            uploadImage(ACTIVITY_ID, makeFile('image/png')),
        ).rejects.toThrow('Upload failed (network error).');
    });
});

describe('uploadImage progress (the reason for XHR)', () => {
    it('reports the fraction of the body sent, in order, ending at 1', async () => {
        progressEvents = [
            [0, 400],
            [100, 400],
            [400, 400],
        ];
        const seen: number[] = [];
        await uploadImage(ACTIVITY_ID, makeFile('image/png'), (f) => seen.push(f));
        expect(seen).toEqual([0, 0.25, 1]);
    });

    it('skips events whose total the browser could not compute', async () => {
        progressEvents = [
            [50, 0, false],
            [400, 400],
        ];
        const seen: number[] = [];
        await uploadImage(ACTIVITY_ID, makeFile('image/png'), (f) => seen.push(f));
        expect(seen).toEqual([1]);
    });

    it('watches the upload only when a caller asks', async () => {
        await uploadImage(ACTIVITY_ID, makeFile('image/png'));
        expect(instances).toHaveLength(1);
        expect(instances[0]!.upload.onprogress).toBeNull();
        await uploadImage(ACTIVITY_ID, makeFile('image/png'), () => undefined);
        expect(instances[1]!.upload.onprogress).toBeTypeOf('function');
    });

    it('still rejects with the mapped error after progress reached 1', async () => {
        progressEvents = [[400, 400]];
        nextAnswer = storageResponse(403, { message: 'rls', statusCode: '403' });
        const seen: number[] = [];
        await expect(
            uploadImage(ACTIVITY_ID, makeFile('image/png'), (f) => seen.push(f)),
        ).rejects.toThrow('Not authorized to upload to this activity.');
        expect(seen).toEqual([1]);
    });
});
