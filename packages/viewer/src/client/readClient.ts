// =============================================================================
// client/readClient.ts — the viewer's data source (S3 route)
// -----------------------------------------------------------------------------
// Talks to the get-activity Edge Function (S2). Dependency-injected the same
// way CheckService is: it takes a base URL, a token getter, and a fetch, so the
// viewer package stays free of supabase-js and every branch is testable without
// a network.
//
// Two pieces of real logic live here rather than in the route:
//
//  1. ONE REQUEST TO OPEN (efficiency audit item 5, ruled 2026-12-07,
//     docs/design/one-request-open-and-check.md). `load()` sends get-activity
//     `open=1`, naming the device's copy (have_version/have_rev) when it has a
//     usable one; the server answers with the current document, or with
//     'unchanged' when that copy is still current. A server that predates
//     `open` answers it as a RESOLVE (no `kind`), and `load()` then finishes
//     the old two-step way — so an SPA pushed before the function deploy
//     still opens activities. That fallback carries the old stale-version
//     dance (a content URL names a version; a republish in between answers
//     404 'stale_version' with the current id, followed once). It goes with
//     the server's old modes on the O5 trigger.
//
//  2. AN ERROR TAXONOMY, not raw statuses. The failure-state matrix needs to
//     tell "sign in again" from "your teacher unpublished this" from "we are
//     offline", and a route branching on numeric codes would get that subtly
//     wrong. Every failure leaves here as a ViewerLoadError with a `kind` the
//     UI can switch on exhaustively.
// =============================================================================

import type { SanitizedActivityDocument } from '../sanitize/sanitized-types.js';

export type ViewerErrorKind =
  /** No session, or it expired. The student signs in and retries. */
  | 'unauthenticated'
  /** Signed in, but this activity is not published / not available to them. */
  | 'unavailable'
  /** The server could not serve this version's content (upgrade failure). */
  | 'unservable'
  /** The request never reached the server. */
  | 'offline'
  /** Anything else, including a malformed response. */
  | 'unknown';

export class ViewerLoadError extends Error {
  readonly kind: ViewerErrorKind;
  readonly status?: number;

  constructor(kind: ViewerErrorKind, message: string, status?: number) {
    super(message);
    this.name = 'ViewerLoadError';
    this.kind = kind;
    if (status !== undefined) this.status = status;
  }
}

/** Pre-auth metadata (ruling 3.2A): title + teacher name, nothing else. */
export interface ActivityMeta {
  title: string;
  teacherName: string | null;
}

export interface ServedActivity {
  activityId: string;
  versionId: string;
  versionNum: number;
  title: string;
  document: SanitizedActivityDocument;
  /**
   * How the server served this document (server/serveRev.ts), when it said.
   * Opaque: a saved copy is reused only when it equals the current one.
   */
  serveRev?: string;
}

/** What resolve says about the activity's current version. */
export interface ResolvedVersion {
  versionId: string;
  versionNum: number;
  title: string;
  /** Absent from a server older than the served-form revision. */
  serveRev?: string;
}

export interface LoadOptions {
  /**
   * The device's newest usable copy of this activity (one with a serve
   * revision and no DoL — `openableCachedDocument`), or null. Named in the
   * open request; when the server says it is still current, it is shown
   * without downloading (efficiency audit #9 and item 5). Omit it and load
   * always downloads.
   */
  have?: () => ServedActivity | null;
}

export interface ReadClientOptions {
  /** Full URL of the get-activity function. It may already carry a query
   * string (the app pins the function's region with one, audit #14); the
   * request's own parameters are appended after it. */
  baseUrl: string;
  /** Current access token, or null when signed out. Called per request so a
   * refreshed token is picked up without rebuilding the client. */
  getAccessToken: () => Promise<string | null> | string | null;
  fetchImpl?: typeof fetch;
}

export interface ViewerReadClient {
  fetchMeta(activityId: string): Promise<ActivityMeta>;
  resolve(activityId: string): Promise<ResolvedVersion>;
  fetchContent(activityId: string, versionId: string, serveRev?: string): Promise<ServedActivity>;
  /** One `open` request: the current document, or the device copy when it is
   * still current. Falls back to resolve + content against an older server. */
  load(activityId: string, options?: LoadOptions): Promise<ServedActivity>;
}

interface ErrorBody {
  error?: string;
  details?: { code?: string; current_version_id?: string; detail?: string };
}

/** A get-activity open (or content, or old-server resolve) response body. */
interface OpenBody {
  kind?: unknown;
  activity?: unknown;
  title?: unknown;
  version?: { id?: unknown; num?: unknown };
  version_id?: unknown;
  version_num?: unknown;
  serve_rev?: unknown;
}

function documentFrom(activityId: string, versionId: string, raw: unknown): ServedActivity {
  const data = raw as OpenBody;
  if (!data.activity || typeof data.activity !== 'object' || !versionId) {
    throw new ViewerLoadError('unknown', 'Malformed content response');
  }
  return {
    activityId,
    versionId,
    versionNum: typeof data.version?.num === 'number' ? data.version.num : 0,
    title: typeof data.title === 'string' ? data.title : '',
    document: data.activity as SanitizedActivityDocument,
    ...(typeof data.serve_rev === 'string' ? { serveRev: data.serve_rev } : {}),
  };
}

function resolvedFrom(data: OpenBody): ResolvedVersion {
  return {
    versionId: data.version_id as string,
    versionNum: typeof data.version_num === 'number' ? data.version_num : 0,
    title: typeof data.title === 'string' ? data.title : '',
    ...(typeof data.serve_rev === 'string' ? { serveRev: data.serve_rev } : {}),
  };
}

/** A saved copy shown under the activity's CURRENT title and number. */
function withCurrentLabels(
  saved: ServedActivity,
  current: { title?: unknown; versionNum?: unknown; version_num?: unknown },
): ServedActivity {
  const title = typeof current.title === 'string' ? current.title : '';
  const num =
    typeof current.versionNum === 'number'
      ? current.versionNum
      : typeof current.version_num === 'number'
        ? current.version_num
        : 0;
  return { ...saved, title: title || saved.title, versionNum: num || saved.versionNum };
}

/**
 * The pre-`open` path, for a server that answered `open=1` as a RESOLVE: the
 * device copy if it is the resolved one, else content, following one
 * stale-version redirect. Deleted with the server's old modes (O5).
 */
async function twoStep(
  client: ViewerReadClient,
  activityId: string,
  resolved: ResolvedVersion,
  have: ServedActivity | null,
): Promise<ServedActivity> {
  if (have && resolved.serveRev && have.versionId === resolved.versionId && have.serveRev === resolved.serveRev) {
    return withCurrentLabels(have, resolved);
  }
  try {
    return await client.fetchContent(activityId, resolved.versionId, resolved.serveRev);
  } catch (err) {
    // The teacher republished between our resolve and our fetch. The server
    // told us the new id; take it rather than showing an error for something
    // that is not wrong.
    const body = (err as { body?: ErrorBody }).body;
    const current = body?.details?.current_version_id;
    if (
      err instanceof ViewerLoadError &&
      body?.details?.code === 'stale_version' &&
      typeof current === 'string'
    ) {
      return await client.fetchContent(activityId, current, resolved.serveRev);
    }
    throw err;
  }
}

export function createReadClient(options: ReadClientOptions): ViewerReadClient {
  const doFetch = options.fetchImpl ?? fetch;

  async function request(
    url: string,
    init: { authenticated: boolean },
  ): Promise<unknown> {
    const headers: Record<string, string> = {};
    if (init.authenticated) {
      const token = await options.getAccessToken();
      if (!token) {
        throw new ViewerLoadError('unauthenticated', 'Not signed in');
      }
      headers.Authorization = `Bearer ${token}`;
    }

    let response: Response;
    try {
      response = await doFetch(url, { headers });
    } catch {
      // Fetch rejects only on a transport failure — the student is offline or
      // the function is unreachable. NOT a 4xx/5xx, which resolve normally.
      throw new ViewerLoadError('offline', 'Could not reach the server');
    }

    if (response.ok) return await response.json();

    let body: ErrorBody = {};
    try {
      body = (await response.json()) as ErrorBody;
    } catch {
      // A non-JSON error body is still a real failure; fall through with the
      // status alone rather than masking it as a parse error.
    }

    // Attach the parsed body so load() can read `stale_version` without
    // re-reading a consumed response.
    const error = new ViewerLoadError(
      kindFor(response.status, body),
      body.error ?? `Request failed (${response.status})`,
      response.status,
    );
    (error as ViewerLoadError & { body?: ErrorBody }).body = body;
    throw error;
  }

  function kindFor(status: number, body: ErrorBody): ViewerErrorKind {
    if (status === 401) return 'unauthenticated';
    if (status === 404) return 'unavailable';
    if (body.details?.code === 'upgrade_failed') return 'unservable';
    if (status >= 500) return 'unservable';
    return 'unknown';
  }

  const url = (params: Record<string, string>) =>
    `${options.baseUrl}${options.baseUrl.includes('?') ? '&' : '?'}${new URLSearchParams(params).toString()}`;

  return {
    async fetchMeta(activityId) {
      const data = (await request(url({ activity_id: activityId, meta: '1' }), {
        authenticated: false,
      })) as { title?: unknown; teacher_name?: unknown };
      return {
        title: typeof data.title === 'string' ? data.title : '',
        teacherName:
          typeof data.teacher_name === 'string' ? data.teacher_name : null,
      };
    },

    async resolve(activityId) {
      const data = (await request(url({ activity_id: activityId }), {
        authenticated: true,
      })) as { version_id?: unknown; version_num?: unknown; title?: unknown; serve_rev?: unknown };
      if (typeof data.version_id !== 'string') {
        throw new ViewerLoadError('unknown', 'Malformed resolve response');
      }
      return {
        versionId: data.version_id,
        versionNum: typeof data.version_num === 'number' ? data.version_num : 0,
        title: typeof data.title === 'string' ? data.title : '',
        ...(typeof data.serve_rev === 'string' ? { serveRev: data.serve_rev } : {}),
      };
    },

    async fetchContent(activityId, versionId, serveRev) {
      return documentFrom(
        activityId,
        versionId,
        await request(
          // serve_rev is IGNORED by the server; it is in the URL so the browser's
          // year-long HTTP cache can never hand back a copy served under older
          // rules (the URL used to be version-keyed only).
          url({
            activity_id: activityId,
            version_id: versionId,
            ...(serveRev ? { serve_rev: serveRev } : {}),
          }),
          { authenticated: true },
        ),
      );
    },

    async load(activityId, options = {}) {
      // A failing device-copy lookup costs only the reuse, never the open.
      let have: ServedActivity | null;
      try {
        have = options.have?.() ?? null;
      } catch {
        have = null;
      }
      const usable = have && have.serveRev ? have : null;
      const data = (await request(
        url({
          activity_id: activityId,
          open: '1',
          ...(usable ? { have_version: usable.versionId, have_rev: usable.serveRev! } : {}),
        }),
        { authenticated: true },
      )) as OpenBody;

      if (data.kind === 'document') {
        return documentFrom(
          activityId,
          typeof data.version?.id === 'string' ? data.version.id : '',
          data,
        );
      }
      if (data.kind === 'unchanged') {
        if (
          usable &&
          data.version_id === usable.versionId &&
          data.serve_rev === usable.serveRev
        ) {
          // The title (and number) are the activity's CURRENT ones: a teacher
          // can rename without republishing.
          return withCurrentLabels(usable, data);
        }
        // "Unchanged" about a copy we did not name: never show the wrong
        // version. Ask again for the document itself.
        const again = (await request(url({ activity_id: activityId, open: '1' }), {
          authenticated: true,
        })) as OpenBody;
        if (again.kind === 'document') {
          return documentFrom(
            activityId,
            typeof again.version?.id === 'string' ? again.version.id : '',
            again,
          );
        }
        throw new ViewerLoadError('unknown', 'Malformed open response');
      }
      if (data.kind === undefined && typeof data.version_id === 'string') {
        // A server older than `open` answered as RESOLVE: finish the old way.
        return await twoStep(this, activityId, resolvedFrom(data), usable);
      }
      throw new ViewerLoadError('unknown', 'Malformed open response');
    },
  };
}
