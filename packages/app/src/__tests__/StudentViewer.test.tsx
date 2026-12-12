// @vitest-environment jsdom
// =============================================================================
// StudentViewer.test.tsx — the student route's gate and failure screens
// -----------------------------------------------------------------------------
// Covers the screens a student meets when things are NOT the happy path, since
// those are the ones nobody exercises by hand:
//
//  - the pre-auth gate names the activity (3.2A) but must never print a
//    teacher's EMAIL to an anonymous page — a live check against the deployed
//    meta endpoint returned exactly that, because display_name holds whatever
//    the sign-up trigger stored;
//  - each ViewerErrorKind gets its own honest screen, and only the recoverable
//    ones offer Retry (telling a student to retry an unpublished activity is a
//    lie they will follow several times).
// =============================================================================

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
// Per-file, matching this package's convention (ImportMarkdownDialog.test.tsx):
// registers the jest-dom matchers on vitest's expect and augments its types.
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router';

const STUDENT_ID = 'dddddddd-0000-4000-8000-000000000001';
const OTHER_STUDENT_ID = 'dddddddd-0000-4000-8000-000000000002';

const h = vi.hoisted(() => ({
    /** Scriptable check response (D9 chain tests). Default: bare success. */
    check: {
        current: ((req: { sectionId: string }) => ({
            wireVersion: 2,
            sectionId: req.sectionId,
            items: {},
            solutions: {},
        })) as (req: { sectionId: string }) => unknown,
    },
    // Shaped like a real Supabase Session: `user` is NOT optional there, and a
    // double that omits it lets the route read `session.user.id` in tests that
    // would crash against the real thing.
    session: {
      current: null as
        | { access_token: string; user: { id: string } }
        | null,
    },
    meta: { current: { title: 'Linear Systems', teacherName: 'Kia Jafari' } as unknown },
    load: { current: null as unknown },
    /** Restore (S3): the student's checked section ids on the served version,
     *  every call recorded; an Error rejects the read. */
    checkedIds: { current: [] as string[] | Error },
    checkedCalls: [] as string[],
    restore: { current: null as null | ((req: { sectionIds: string[] }) => unknown) },
    restoreCalls: [] as Array<{ sectionIds: string[] }>,
}));

// MathLive under jsdom. Unit tests resolve mathlive's SERVER build (its
// `node` export condition), which has no MathfieldElement, so the fixture's
// transform-curve graphs threw "MathfieldElement is not a constructor" from
// graph-question's fire-and-forget field load: an unhandled error after the
// test had passed (about 1 run in 12 on vitest 1.6, about 1 in 2 on vitest 5,
// 2026-11-27). An inert stand-in, as graph-kit's calculator tests use; no test
// here reads the equation field.
vi.mock('mathlive', async (importOriginal) => {
  class MathfieldElement extends HTMLElement {
    static fontsDirectory: string | null = null;
    static soundsDirectory: string | null = null;
    mathVirtualKeyboardPolicy = 'manual';
    readOnly = false;
    value = '';
    getValue(): string {
      return this.value;
    }
    setValue(v: string): void {
      this.value = v;
    }
    executeCommand(): boolean {
      return true;
    }
    insert(): boolean {
      return true;
    }
  }
  if (!customElements.get('math-field')) customElements.define('math-field', MathfieldElement);
  return { ...(await importOriginal<Record<string, unknown>>()), MathfieldElement };
});
vi.mock('../lib/grading', () => ({
    fetchReleasedFeedbackRows: async () => [],
    fetchMyCheckedSectionIds: async (versionId: string) => {
        h.checkedCalls.push(versionId);
        if (h.checkedIds.current instanceof Error) throw h.checkedIds.current;
        return h.checkedIds.current;
    },
}));
// S9 (0090): "Ask my teacher". No one to ask unless a test says so.
const help = vi.hoisted(() => ({
    state: { current: { canAsk: false, open: new Set<string>(), done: new Set<string>() } },
    asks: [] as Array<[string, string]>,
}));
vi.mock('../lib/helpRequests', async (orig) => ({
    ...(await orig<typeof import('../lib/helpRequests')>()),
    fetchHelpState: async () => help.state.current,
}));
vi.mock('../lib/helpRequestsAsk', async (orig) => ({
    ...(await orig<typeof import('../lib/helpRequestsAsk')>()),
    askTeacher: async (versionId: string, sectionId: string) => {
        help.asks.push([versionId, sectionId]);
        return { ...help.state.current, open: new Set([sectionId]) };
    },
}));
vi.mock('../lib/SessionContext', () => ({
    useSession: () => ({ session: h.session.current, loading: false }),
}));
vi.mock('../lib/supabase', () => ({
    supabase: {
        auth: {
            signInWithOAuth: vi.fn(),
            // The queue's ensureSession port calls this. Omitting it would send
            // every run down the catch branch and quietly park the queue.
            getSession: async () => ({ data: { session: h.session.current } }),
        },
    },
    supabaseConfigured: true,
    // The route builds its service URLs through this (A21) — supplying it here
    // is what keeps these tests env-independent (the route never reads
    // import.meta.env itself).
    functionsBase: () => 'http://supabase.test/functions/v1',
}));
vi.mock('@activity/viewer', async (importOriginal) => {
    const actual = await importOriginal<Record<string, unknown>>();
    return {
        ...actual,
        createReadClient: () => ({
            fetchMeta: async () => {
                if (h.meta.current instanceof Error) throw h.meta.current;
                return h.meta.current;
            },
            load: async () => {
                if (h.load.current instanceof Error) throw h.load.current;
                return h.load.current;
            },
            resolve: async () => ({ versionId: 'v', versionNum: 1, title: 't' }),
            fetchContent: async () => h.load.current,
        }),
        createHttpCheckService: () => ({
            checkSection: async (req: { sectionId: string }) => h.check.current(req),
            fetchReleasedFeedback: async () => ({ graded: false, blocks: {} }),
            restoreChecked: async (req: { sectionIds: string[] }) => {
                h.restoreCalls.push(req);
                if (!h.restore.current) return { wireVersion: 3, sections: [] };
                return h.restore.current(req);
            },
        }),
    };
});

import StudentViewer from '../routes/StudentViewer';
import { upgradeActivityDocument } from '@activity/schema';
import { CHECK_WIRE_VERSION, indexDocument, sanitizeActivityDocument, ViewerLoadError } from '@activity/viewer';
import { servedFixtureDocument } from '@activity/viewer/fixtures';

function renderRoute(id = 'aaaaaaaa-0000-4000-8000-000000000001') {
    return render(
        <MemoryRouter initialEntries={[`/a/${id}`]}>
            <Routes>
                <Route path="/a/:activityId" element={<StudentViewer />} />
            </Routes>
        </MemoryRouter>,
    );
}

afterEach(() => {
    cleanup();
    h.session.current = null;
    h.meta.current = { title: 'Linear Systems', teacherName: 'Kia Jafari' };
    h.load.current = null;
    h.check.current = (req) => ({
        wireVersion: 2,
        sectionId: req.sectionId,
        items: {},
        solutions: {},
    });
});

// Bonds the stand-in above: without it, mathlive resolves to its server build
// here and this is undefined (the unhandled-error source it replaced).
it('MathLive resolves to a constructible MathfieldElement under jsdom', async () => {
    const { MathfieldElement } = await import('mathlive');
    expect(typeof MathfieldElement).toBe('function');
});

describe('pre-auth gate (ruling 3.2A)', () => {
    it('names the activity and its teacher before asking who you are', async () => {
        renderRoute();
        expect(await screen.findByText('Linear Systems')).toBeInTheDocument();
        expect(screen.getByText('Kia Jafari shared')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Sign in with Microsoft' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Sign in with Google' })).toBeInTheDocument();
    });

    it('NEVER prints an email-shaped teacher name to this anonymous page', async () => {
        h.meta.current = { title: 'Test 1', teacherName: 'teacher@school.org' };
        const { container } = renderRoute();
        expect(await screen.findByText('Test 1')).toBeInTheDocument();
        // Degrades to a neutral attribution rather than publishing an address.
        expect(screen.getByText('You were sent')).toBeInTheDocument();
        expect(container.textContent).not.toContain('@school.org');
    });

    it('still offers sign-in when the meta lookup fails', async () => {
        h.meta.current = new Error('meta down');
        renderRoute();
        expect(
            await screen.findByRole('button', { name: 'Sign in with Microsoft' }),
        ).toBeInTheDocument();
    });
});

describe('failure screens (Q3A)', () => {
    const cases = [
        ['unavailable', /isn.t available/i, false],
        ['offline', /offline/i, true],
        ['unservable', /couldn.t be opened/i, true],
        // C-2: an expired session signs in again; "Try again" retried the
        // dead session and could never work.
        ['unauthenticated', /sign in again/i, false],
    ] as const;

    for (const [kind, heading, retryable] of cases) {
        it(`${kind}: says what happened, ${retryable ? 'offers' : 'does NOT offer'} retry`, async () => {
            h.session.current = { access_token: 'tok', user: { id: STUDENT_ID } };
            h.load.current = new ViewerLoadError(kind, 'boom');
            const { container } = renderRoute();

            await waitFor(() =>
                expect(container.querySelector(`[data-failure="${kind}"]`)).not.toBeNull(),
            );
            expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument();
            const retry = screen.queryByRole('button', { name: /try again/i });
            expect(Boolean(retry)).toBe(retryable);
        });
    }

    it('never shows a raw status code as the headline', async () => {
        h.session.current = { access_token: 'tok', user: { id: STUDENT_ID } };
        h.load.current = new ViewerLoadError('unknown', 'Request failed (503)');
        renderRoute();
        const heading = await screen.findByRole('heading');
        expect(heading.textContent).not.toMatch(/\d{3}/);
    });
});

describe('local-first mount (S6 V1+V2)', () => {
    const ACTIVITY = 'aaaaaaaa-0000-4000-8000-000000000001';

    function servedActivity() {
        return {
            activityId: ACTIVITY,
            versionId: 'v1',
            versionNum: 1,
            title: 'Linear Systems',
            document: servedFixtureDocument(),
        };
    }

    /** The key the route must write under — restated from the student's side
     * so a change to the scheme has to be deliberate on both ends. */
    function bufferKeys() {
        return Object.keys(window.localStorage).filter((k) =>
            k.startsWith('activity-viewer:buffer:'),
        );
    }

    afterEach(() => window.localStorage.clear());

    /** The fixture document carries many inputs; the first one in document
     * order is stable because the fixture and its shuffle seed are fixed.
     *
     * The `act` flush is load-bearing, not ceremony. `findAllByRole` resolves
     * the moment the input is in the DOM — that is the COMMIT, not the passive
     * effect. The effect is where the route wires the local-first buffer
     * (`store.subscribe(() => buffer.save())`, StudentViewer.tsx), and the
     * served-activity fetch resolves OUTSIDE act, so the commit and that effect
     * are separate tasks — waitFor's MutationObserver can and does land between
     * them. Typing in that window updates a store nobody is subscribed to yet:
     * `save()` never runs, so `dirty` stays false, so `buffer.dispose()`'s
     * flush writes nothing (`write()` bails on `if (!dirty) return`) and the
     * assertion sees []. Invisible in a quiet suite; ~1 run in 4 under full
     * `pnpm test` load, which is where it surfaced. "Ready" therefore has to
     * mean mounted AND wired, not merely painted. */
    async function firstBlank(): Promise<HTMLElement> {
        const inputs = await screen.findAllByRole('textbox');
        await act(async () => {});
        return inputs[0]!;
    }

    it('persists the student’s work under their own key', async () => {
        h.session.current = { access_token: 'tok', user: { id: STUDENT_ID } };
        h.load.current = servedActivity();
        renderRoute();

        const input = await firstBlank();
        fireEvent.change(input, { target: { value: '42' } });

        // The debounce is real time here; the flush on unmount is what makes
        // this deterministic — and it is the same path a closing lid takes.
        cleanup();

        const keys = bufferKeys();
        expect(keys).toHaveLength(1);
        expect(keys[0]).toContain(STUDENT_ID);
        expect(window.localStorage.getItem(keys[0]!)).toContain('42');
    });

    it('restores that work when the student comes back', async () => {
        h.session.current = { access_token: 'tok', user: { id: STUDENT_ID } };
        h.load.current = servedActivity();
        renderRoute();
        const input = await firstBlank();
        fireEvent.change(input, { target: { value: '42' } });
        cleanup();

        renderRoute();
        const restored = await firstBlank();
        expect(restored).toHaveValue('42');
    });

    it('sweeps the previous student’s work off a shared machine', async () => {
        // Student A never signed out — their blob is still sitting here.
        const foreign = `activity-viewer:buffer:${OTHER_STUDENT_ID}:${ACTIVITY}:v1`;
        window.localStorage.setItem(foreign, '{"schemaVersion":1}');

        h.session.current = { access_token: 'tok', user: { id: STUDENT_ID } };
        h.load.current = servedActivity();
        renderRoute();
        await firstBlank();

        // Seeded first, then swept — an unseeded version of this test would
        // pass against an empty store and prove nothing.
        expect(window.localStorage.getItem(foreign)).toBeNull();
    });

    it('does not restore the previous student’s answers into this session', async () => {
        h.session.current = { access_token: 'tok', user: { id: OTHER_STUDENT_ID } };
        h.load.current = servedActivity();
        renderRoute();
        const input = await firstBlank();
        fireEvent.change(input, { target: { value: 'their answer' } });
        cleanup();

        // Student B sits down at the same Chromebook.
        h.session.current = { access_token: 'tok', user: { id: STUDENT_ID } };
        renderRoute();
        const fresh = await firstBlank();
        expect(fresh).toHaveValue('');
    });
});

describe('boot paths (S6 V6)', () => {
    const ACTIVITY = 'aaaaaaaa-0000-4000-8000-000000000001';

    function servedActivity(versionId = 'v1') {
        return {
            activityId: ACTIVITY,
            versionId,
            versionNum: 1,
            title: 'Linear Systems',
            document: servedFixtureDocument(),
        };
    }

    /** A buffer for `versionId` holding work the student never got graded. */
    function seedUnsentWork(versionId: string) {
        window.localStorage.setItem(
            `activity-viewer:buffer:${STUDENT_ID}:${ACTIVITY}:${versionId}`,
            JSON.stringify({
                schemaVersion: 1,
                userId: STUDENT_ID,
                activityId: ACTIVITY,
                versionId,
                responses: { blanks: { 'blank-1': '42' }, choices: {}, matches: {}, orderings: {}, freeText: {}, graphs: {} },
                checked: {},
                pending: { 'sec-1': { fingerprint: 'fp' } },
                inFlight: {},
            }),
        );
    }

    function seedCachedDocument(versionId: string) {
        window.localStorage.setItem(
            `activity-viewer:doc:${STUDENT_ID}:${ACTIVITY}:${versionId}`,
            JSON.stringify({ ...servedActivity(versionId), document: servedFixtureDocument() }),
        );
    }

    afterEach(() => window.localStorage.clear());

    it('offline with a cached copy shows the worksheet, not an error screen', async () => {
        h.session.current = { access_token: 'tok', user: { id: STUDENT_ID } };
        seedCachedDocument('v1');
        h.load.current = new ViewerLoadError('offline', 'no network');

        const { container } = renderRoute(ACTIVITY);

        // The student already knows they are offline; what they need is their
        // worksheet and their work.
        await waitFor(() =>
            expect(container.querySelector('[data-banner="offline-copy"]')).not.toBeNull(),
        );
        expect(container.querySelector('[data-failure="offline"]')).toBeNull();
        expect(await screen.findAllByRole('textbox')).not.toHaveLength(0);
    });

    it('offline with NOTHING cached still fails honestly', async () => {
        h.session.current = { access_token: 'tok', user: { id: STUDENT_ID } };
        h.load.current = new ViewerLoadError('offline', 'no network');

        const { container } = renderRoute(ACTIVITY);

        // No copy means no worksheet — inventing one would be worse.
        await waitFor(() =>
            expect(container.querySelector('[data-failure="offline"]')).not.toBeNull(),
        );
    });

    it('a republish keeps the student on THEIR version when we still have it', async () => {
        h.session.current = { access_token: 'tok', user: { id: STUDENT_ID } };
        seedUnsentWork('v1');
        seedCachedDocument('v1');
        h.load.current = servedActivity('v2'); // the teacher republished

        const { container } = renderRoute(ACTIVITY);

        await waitFor(() =>
            expect(container.querySelector('[data-banner="pinned-version"]')).not.toBeNull(),
        );
        // Their work is still on this device, not collected by the GC.
        expect(
            window.localStorage.getItem(
                `activity-viewer:buffer:${STUDENT_ID}:${ACTIVITY}:v1`,
            ),
        ).not.toBeNull();
    });

    it('a republish says so honestly when their version is gone', async () => {
        h.session.current = { access_token: 'tok', user: { id: STUDENT_ID } };
        seedUnsentWork('v1'); // work, but no cached v1 document to render
        h.load.current = servedActivity('v2');

        const { container } = renderRoute(ACTIVITY);

        await waitFor(() =>
            expect(container.querySelector('[data-banner="work-stranded"]')).not.toBeNull(),
        );
        // Preserved, not deleted: this is the case the GC exception protects.
        expect(
            window.localStorage.getItem(
                `activity-viewer:buffer:${STUDENT_ID}:${ACTIVITY}:v1`,
            ),
        ).not.toBeNull();
    });

    it('the stranded notice belongs to ONE load: moving to another activity clears it', async () => {
        // The route stays mounted across /a/:id changes (same element), so a
        // notice set by one load must be cleared when the load effect re-runs.
        const OTHER = 'aaaaaaaa-0000-4000-8000-000000000002';
        h.session.current = { access_token: 'tok', user: { id: STUDENT_ID } };
        seedUnsentWork('v1'); // work, but no cached v1 document to render
        h.load.current = servedActivity('v2');

        function GoToOther() {
            const navigate = useNavigate();
            return <button onClick={() => navigate(`/a/${OTHER}`)}>go-other</button>;
        }
        const { container } = render(
            <MemoryRouter initialEntries={[`/a/${ACTIVITY}`]}>
                <GoToOther />
                <Routes>
                    <Route path="/a/:activityId" element={<StudentViewer />} />
                </Routes>
            </MemoryRouter>,
        );
        await waitFor(() =>
            expect(container.querySelector('[data-banner="work-stranded"]')).not.toBeNull(),
        );

        // A different activity with nothing stranded on this device.
        h.load.current = { ...servedActivity('w1'), activityId: OTHER };
        fireEvent.click(screen.getByText('go-other'));

        await screen.findAllByRole('textbox');
        await waitFor(() =>
            expect(container.querySelector('[data-banner="work-stranded"]')).toBeNull(),
        );
    });

    it('a normal load shows no banner at all', async () => {
        h.session.current = { access_token: 'tok', user: { id: STUDENT_ID } };
        h.load.current = servedActivity('v1');

        const { container } = renderRoute(ACTIVITY);
        await screen.findAllByRole('textbox');

        expect(container.querySelector('[data-banner]')).toBeNull();
    });
});

// =============================================================================
// The banner dedup chain (eng review D9/D4/A15) — one owner, enumerated order.
// =============================================================================
describe('the banner dedup chain (D9/D4/A15)', () => {
    const ACTIVITY = 'aaaaaaaa-0000-4000-8000-000000000001';

    function servedActivity(versionId = 'v1') {
        return {
            activityId: ACTIVITY,
            versionId,
            versionNum: 1,
            title: 'Linear Systems',
            document: servedFixtureDocument(),
        };
    }

    function seedUnsentWork(versionId: string) {
        window.localStorage.setItem(
            `activity-viewer:buffer:${STUDENT_ID}:${ACTIVITY}:${versionId}`,
            JSON.stringify({
                schemaVersion: 1,
                userId: STUDENT_ID,
                activityId: ACTIVITY,
                versionId,
                responses: { blanks: { 'blank-1': '42' }, choices: {}, matches: {}, orderings: {}, freeText: {}, graphs: {} },
                checked: {},
                pending: { 'sec-1': { fingerprint: 'fp' } },
                inFlight: {},
            }),
        );
    }

    function seedCachedDocument(versionId: string) {
        window.localStorage.setItem(
            `activity-viewer:doc:${STUDENT_ID}:${ACTIVITY}:${versionId}`,
            JSON.stringify({ ...servedActivity(versionId), document: servedFixtureDocument() }),
        );
    }

    /** Sign in, serve, and wait until the worksheet is mounted AND wired. */
    async function bootServed() {
        h.session.current = { access_token: 'tok', user: { id: STUDENT_ID } };
        h.load.current = servedActivity();
        const view = renderRoute(ACTIVITY);
        await screen.findAllByRole('textbox');
        await act(async () => {});
        return view;
    }

    afterEach(() => window.localStorage.clear());

    it('stale-version: appears after a check reveals a newer version, as an OFFER (ported from the container by D9)', async () => {
        h.check.current = (req) => ({
            wireVersion: 2,
            sectionId: req.sectionId,
            items: {},
            solutions: {},
            currentVersionId: 'a-newer-version',
        });
        const { container } = await bootServed();

        fireEvent.click(screen.getAllByRole('button', { name: 'Check' })[0]!);

        await waitFor(() =>
            expect(container.querySelector('[data-banner="stale-version"]')).not.toBeNull(),
        );
        // Politely announced, never focus-grabbing (role=status = aria-live
        // polite) — and the reload is a BUTTON the student chooses, never
        // an automatic one.
        const banner = container.querySelector('[data-banner="stale-version"]')!;
        expect(banner.getAttribute('role')).toBe('status');
        expect(
            screen.getByRole('button', { name: /reload to get the new version/i }),
        ).toBeInTheDocument();
        // The check itself still worked — this is an offer, not a failure.
        expect(screen.getByText(/^Checked[.:]/)).toBeInTheDocument();
    });

    it('pinned beats stale: a pinned student is NEVER told to reload (the s4-retro 8 contradiction)', async () => {
        h.session.current = { access_token: 'tok', user: { id: STUDENT_ID } };
        seedUnsentWork('v1');
        seedCachedDocument('v1');
        h.load.current = servedActivity('v2'); // republished; route pins to v1
        h.check.current = (req) => ({
            wireVersion: 2,
            sectionId: req.sectionId,
            items: {},
            solutions: {},
            currentVersionId: 'v2', // every check of the pinned version says so
        });

        const { container } = renderRoute(ACTIVITY);
        await waitFor(() =>
            expect(container.querySelector('[data-banner="pinned-version"]')).not.toBeNull(),
        );
        await act(async () => {});

        fireEvent.click(screen.getAllByRole('button', { name: 'Check' })[0]!);
        await screen.findByText(/^Checked[.:]/);

        // The advisory arrived — and the chain suppresses it: reloading is
        // exactly what pinning exists to avoid.
        expect(container.querySelector('[data-banner="pinned-version"]')).not.toBeNull();
        expect(container.querySelector('[data-banner="stale-version"]')).toBeNull();
        expect(
            screen.queryByRole('button', { name: /reload to get the new version/i }),
        ).toBeNull();
    });

    it('storage-failure: quota loss is SAID, and it outranks the stale advisory (D4)', async () => {
        h.check.current = (req) => ({
            wireVersion: 2,
            sectionId: req.sectionId,
            items: {},
            solutions: {},
            currentVersionId: 'a-newer-version',
        });
        const { container } = await bootServed();

        // From here on, every buffer write hits a full device.
        const original = Storage.prototype.setItem;
        const spy = vi
            .spyOn(Storage.prototype, 'setItem')
            .mockImplementation(function (this: Storage, key: string, value: string) {
                if (key.startsWith('activity-viewer:buffer:')) {
                    const err = new Error('quota');
                    (err as { name: string }).name = 'QuotaExceededError';
                    throw err;
                }
                return original.call(this, key, value);
            });
        try {
            const input = (await screen.findAllByRole('textbox'))[0]!;
            fireEvent.change(input, { target: { value: 'my answer' } });
            // The hide flush is synchronous — no debounce to wait out.
            fireEvent(document, new Event('visibilitychange'));

            await waitFor(() =>
                expect(
                    container.querySelector('[data-banner="storage-failure"]'),
                ).not.toBeNull(),
            );
            expect(screen.getByText(/NOT being saved/)).toBeInTheDocument();

            // Now surface the stale advisory too — storage-failure still wins.
            fireEvent.click(screen.getAllByRole('button', { name: 'Check' })[0]!);
            await screen.findByText(/^Checked[.:]/);
            expect(container.querySelector('[data-banner="storage-failure"]')).not.toBeNull();
            expect(container.querySelector('[data-banner="stale-version"]')).toBeNull();
        } finally {
            spy.mockRestore();
        }
    });

    it('unavailable check: its own sentence, and NEVER "try again" (A15)', async () => {
        const { CheckError } = await import('@activity/viewer');
        h.check.current = () => {
            throw new CheckError('unavailable', 'not yours');
        };
        await bootServed();

        fireEvent.click(screen.getAllByRole('button', { name: 'Check' })[0]!);

        await screen.findByText(/isn’t available to check anymore/);
        // The taxonomy's whole point: no invitation to a retry that cannot work.
        expect(screen.queryByText(/try again/i)).toBeNull();
    });

    it('malformed_document check: non-blaming, names the teacher, NEVER "try again" (B8/D29)', async () => {
        // The server refused to grade a structurally broken document. Same
        // no-retry rule as `unavailable`: no student action fixes stored data,
        // so the generic retry sentence would be a lie dressed as help.
        const { CheckError } = await import('@activity/viewer');
        h.check.current = () => {
            throw new CheckError('malformed_document', 'content is broken', 500);
        };
        await bootServed();

        fireEvent.click(screen.getAllByRole('button', { name: 'Check' })[0]!);

        await screen.findByText(/wrong with this activity itself — not your work/);
        expect(screen.queryByText(/try again/i)).toBeNull();
    });
});

describe('the tool cluster reaches the student (calculator slice)', () => {
    // THE WIRING, and nothing else. ToolCluster's own behaviour is pinned in
    // packages/viewer/tests/components/tool-cluster.test.tsx and the kit's in
    // the browser lane; what neither can see is whether this ROUTE passes the
    // served document's calculator into it. That gap is exactly how the field
    // became an orphan in the first place — a component that works, wired to
    // nothing — so it gets its own guard on the student's side of the seam.
    const ACTIVITY = 'aaaaaaaa-0000-4000-8000-000000000001';

    function servedWith(calculator?: unknown) {
        const document = servedFixtureDocument() as Record<string, unknown>;
        if (calculator === undefined) delete document.calculator;
        else document.calculator = calculator;
        return {
            activityId: ACTIVITY,
            versionId: 'v1',
            versionNum: 1,
            title: 'Linear Systems',
            document,
        };
    }

    it('offers the summon when the teacher enabled a calculator', async () => {
        h.session.current = { access_token: 'tok', user: { id: STUDENT_ID } };
        h.load.current = servedWith({
            enabled: true,
            restrictions: { mode: 'graphing' },
        });
        renderRoute();

        expect(
            await screen.findByRole('button', { name: 'Calculator' }),
        ).toBeInTheDocument();
    });

    it('offers NOTHING on an activity with no calculator', async () => {
        // The fixture's own shape, which is every activity a teacher has not
        // opted in for. A summon here would put a calculator on the whole
        // platform's worksheets.
        h.session.current = { access_token: 'tok', user: { id: STUDENT_ID } };
        h.load.current = servedWith(undefined);
        renderRoute();

        // Wait for the worksheet itself before asserting an absence — asserting
        // "not there" against a page that has not loaded passes for the wrong
        // reason.
        await screen.findAllByRole('textbox');
        expect(
            screen.queryByRole('button', { name: 'Calculator' }),
        ).not.toBeInTheDocument();
    });

    it('offers nothing when a calculator exists but is switched off', async () => {
        h.session.current = { access_token: 'tok', user: { id: STUDENT_ID } };
        h.load.current = servedWith({ enabled: false, restrictions: {} });
        renderRoute();

        await screen.findAllByRole('textbox');
        expect(
            screen.queryByRole('button', { name: 'Calculator' }),
        ).not.toBeInTheDocument();
    });
});

describe('the activity top bar (student review S4/S6, 2026-10-14)', () => {
    afterEach(() => window.localStorage.clear());

    it('never shows the student a year level (NL-12), on screen or on paper', async () => {
        h.session.current = { access_token: 'tok', user: { id: STUDENT_ID } };
        const doc = servedFixtureDocument();
        h.load.current = {
            activityId: 'aaaaaaaa-0000-4000-8000-000000000001',
            versionId: 'v1',
            versionNum: 1,
            title: 'Decimals',
            document: {
                ...doc,
                meta: { ...doc.meta, course: 'Year 7 Mathematics', unit: 'Place Value and Decimals' },
            },
        };
        const { container } = renderRoute();
        await screen.findByRole('link', { name: '← My classes' });
        const line = 'Mathematics · Place Value and Decimals';
        expect(container.querySelector('.viewer-topbar__meta')?.textContent).toBe(line);
        expect(container.querySelector('.viewer-print-heading__meta')?.textContent).toBe(line);
    });

    it('offers a way back to Home and Print as a named icon', async () => {
        h.session.current = { access_token: 'tok', user: { id: STUDENT_ID } };
        h.load.current = {
            activityId: 'aaaaaaaa-0000-4000-8000-000000000001',
            versionId: 'v1',
            versionNum: 1,
            title: 'Linear Systems',
            document: servedFixtureDocument(),
        };
        renderRoute();
        const back = await screen.findByRole('link', { name: '← My classes' });
        expect(back).toHaveAttribute('href', '/');
        const print = screen.getByRole('button', { name: 'Print' });
        // The icon form: the word is the accessible name, not visible text.
        expect(print.querySelector('svg')).not.toBeNull();
        expect(print).toHaveAttribute('title', 'Print');
    });

    it('opened from a class\'s Today list, the way back is that list (PA-7)', async () => {
        h.session.current = { access_token: 'tok', user: { id: STUDENT_ID } };
        h.load.current = {
            activityId: 'aaaaaaaa-0000-4000-8000-000000000001',
            versionId: 'v1',
            versionNum: 1,
            title: 'Linear Systems',
            document: servedFixtureDocument(),
        };
        render(
            <MemoryRouter
                initialEntries={[{ pathname: '/a/aaaaaaaa-0000-4000-8000-000000000001', state: { back: '/practice/ABC234' } }]}
            >
                <Routes>
                    <Route path="/a/:activityId" element={<StudentViewer />} />
                </Routes>
            </MemoryRouter>,
        );
        expect(await screen.findByRole('link', { name: '← Today' })).toHaveAttribute(
            'href',
            '/practice/ABC234',
        );
    });
});

/** Two sections, one blank each, through the real sanitizer: what the restore
 *  and progress rows need, and NO graph blocks. The full fixture's graph kit
 *  keeps importing after a short test unmounts, and its late MathLive failure
 *  surfaces as an unhandled rejection that fails the run. */
function smallServedDoc() {
    const section = (n: number) => ({
        id: `aaaaaaaa-0000-4000-8000-00000000050${n}`,
        title: `Part ${n}`,
        rows: [{
            id: `aaaaaaaa-0000-4000-8000-00000000051${n}`,
            columns: [{
                id: `aaaaaaaa-0000-4000-8000-00000000052${n}`,
                blocks: [{
                    id: `aaaaaaaa-0000-4000-8000-00000000053${n}`,
                    type: 'fill_in_blank',
                    content: [
                        { type: 'text', text: 'x = ' },
                        { type: 'blank', id: `aaaaaaaa-0000-4000-8000-00000000054${n}`, answer: '3' },
                    ],
                }],
            }],
        }],
    });
    const raw = { schemaVersion: 2, meta: { title: 'Small' }, sections: [section(1), section(2)] };
    return sanitizeActivityDocument(upgradeActivityDocument(raw).doc as never);
}

describe('restore on open (student review S3; eng review D5-D7, contract (2)(3)(5))', () => {
    const ACTIVITY = 'aaaaaaaa-0000-4000-8000-000000000001';
    function served(versionId = 'v1') {
        return { activityId: ACTIVITY, versionId, versionNum: 1, title: 'Linear Systems', document: smallServedDoc() };
    }
    // The fixture's first section and its first blank: what a restore fills.
    const index = indexDocument(smallServedDoc() as never);
    const firstSection = index.sections.find((sec) => (sec.items.blanks ?? []).length > 0)!;
    const firstBlank = firstSection.items.blanks![0]!;

    beforeEach(() => {
        // A clean device: other describes leave buffers behind (the global
        // afterEach does not clear storage), and a buffer that already covers
        // every section correctly means "nothing to restore" (D7).
        window.localStorage.clear();
        h.checkedIds.current = [];
        h.checkedCalls.length = 0;
        h.restore.current = null;
        h.restoreCalls.length = 0;
    });
    afterEach(() => window.localStorage.clear());

    it('asks for the student\'s checked sections on the SERVED version (2: own rows are the SQL\'s job, verify-0060)', async () => {
        h.session.current = { access_token: 'tok', user: { id: STUDENT_ID } };
        h.load.current = served('v1');
        renderRoute(ACTIVITY);
        await waitFor(() => expect(h.checkedCalls).toEqual(['v1']));
        // Nothing checked on the server → the check function is never woken.
        expect(h.restoreCalls).toHaveLength(0);
    });

    it('fills a checked section and keeps it under THIS student\'s buffer key (5)', async () => {
        h.session.current = { access_token: 'tok', user: { id: STUDENT_ID } };
        h.load.current = served('v1');
        h.checkedIds.current = [firstSection.sectionId];
        h.restore.current = () => ({
            wireVersion: CHECK_WIRE_VERSION,
            sections: [{
                sectionId: firstSection.sectionId,
                responses: { blanks: { [firstBlank]: 'from the server' }, choices: {}, matches: {}, correspondences: {}, orderings: {}, freeText: {}, graphs: {} },
                result: { wireVersion: CHECK_WIRE_VERSION, sectionId: firstSection.sectionId, items: {}, solutions: {} },
            }],
        });
        renderRoute(ACTIVITY);
        await waitFor(() => expect(h.restoreCalls).toHaveLength(1));
        expect(h.restoreCalls[0]!.sectionIds).toEqual([firstSection.sectionId]);
        await waitFor(() =>
            expect(window.localStorage.getItem(`activity-viewer:buffer:${STUDENT_ID}:${ACTIVITY}:v1`) ?? '').toContain('from the server'),
        );
    });

    it('a pinned open (unsent work on an older version) never restores (3)', async () => {
        h.session.current = { access_token: 'tok', user: { id: STUDENT_ID } };
        window.localStorage.setItem(
            `activity-viewer:buffer:${STUDENT_ID}:${ACTIVITY}:v1`,
            JSON.stringify({
                schemaVersion: 1, userId: STUDENT_ID, activityId: ACTIVITY, versionId: 'v1',
                responses: { blanks: { 'blank-1': '42' }, choices: {}, matches: {}, orderings: {}, freeText: {}, graphs: {} },
                checked: {}, pending: { 'sec-1': { fingerprint: 'fp' } }, inFlight: {},
            }),
        );
        window.localStorage.setItem(`activity-viewer:doc:${STUDENT_ID}:${ACTIVITY}:v1`, JSON.stringify(served('v1')));
        h.load.current = served('v2');
        h.checkedIds.current = [firstSection.sectionId];
        const { container } = renderRoute(ACTIVITY);
        await waitFor(() => expect(container.querySelector('[data-banner="pinned-version"]')).not.toBeNull());
        await act(async () => {});
        expect(h.checkedCalls).toHaveLength(0);
        expect(h.restoreCalls).toHaveLength(0);
    });

    it('an expired session shows the sign-in banner, not Try again (Fable F4)', async () => {
        h.session.current = { access_token: 'tok', user: { id: STUDENT_ID } };
        h.load.current = served('v1');
        h.checkedIds.current = Object.assign(new Error('JWT expired'), { kind: 'unauthenticated' });
        const { container } = renderRoute(ACTIVITY);
        await waitFor(() => expect(container.querySelector('[data-banner="session-expired"]')).not.toBeNull());
        expect(container.querySelector('[data-banner="restore-failed"]')).toBeNull();
    });

    it('a failed read shows the banner, and Try again retries', async () => {
        h.session.current = { access_token: 'tok', user: { id: STUDENT_ID } };
        h.load.current = served('v1');
        h.checkedIds.current = new Error('offline');
        const { container } = renderRoute(ACTIVITY);
        await waitFor(() => expect(container.querySelector('[data-banner="restore-failed"]')).not.toBeNull());
        h.checkedIds.current = [];
        fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
        await waitFor(() => expect(container.querySelector('[data-banner="restore-failed"]')).toBeNull());
        expect(h.checkedCalls.length).toBe(2);
    });
});

describe('progress and the end of the activity (student review S5)', () => {
    const ACTIVITY = 'aaaaaaaa-0000-4000-8000-000000000001';
    const index = indexDocument(smallServedDoc() as never);
    const n = index.sections.length;
    function served() {
        return { activityId: ACTIVITY, versionId: 'v1', versionNum: 1, title: 'Linear Systems', document: smallServedDoc() };
    }
    function seedChecked(ids: string[]) {
        window.localStorage.setItem(
            `activity-viewer:buffer:${STUDENT_ID}:${ACTIVITY}:v1`,
            JSON.stringify({
                schemaVersion: 1, userId: STUDENT_ID, activityId: ACTIVITY, versionId: 'v1',
                responses: { blanks: {}, choices: {}, matches: {}, orderings: {}, freeText: {}, graphs: {} },
                checked: Object.fromEntries(ids.map((id) => [id, { wireVersion: CHECK_WIRE_VERSION, sectionId: id, items: {}, solutions: {} }])),
                pending: {}, inFlight: {},
            }),
        );
    }
    beforeEach(() => {
        window.localStorage.clear();
        h.checkedIds.current = [];
    });
    afterEach(() => window.localStorage.clear());

    it('says how many sections are checked, and shows no end panel before they all are', async () => {
        h.session.current = { access_token: 'tok', user: { id: STUDENT_ID } };
        h.load.current = served();
        const { container } = renderRoute(ACTIVITY);
        await waitFor(() => expect(container.querySelector('[data-progress]')).not.toBeNull());
        expect(container.querySelector('[data-progress] [role="status"]')!.textContent).toBe(
            `0 of ${n} ${n === 1 ? 'section' : 'sections'} checked`,
        );
        // One blank per section in this fixture.
        expect(container.querySelector('[data-answered]')!.textContent).toBe(` · 0 of ${n} answered`);
        expect(container.querySelector('[data-complete]')).toBeNull();
    });

    it('counts answers as the student types, and Next goes to the first empty one in an unchecked section', async () => {
        h.session.current = { access_token: 'tok', user: { id: STUDENT_ID } };
        h.load.current = served();
        seedChecked([index.sections[0]!.sectionId]); // Part 1 already checked
        const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
        const { container } = renderRoute(ACTIVITY);
        const next = await screen.findByRole('button', { name: 'Go to the next unanswered question' });
        // The restore is async: Next can render before Part 1 reads as
        // checked, and a click then lands on Part 1 (a CI flake, 2026-11-17).
        await waitFor(() =>
            expect(container.querySelector('[data-progress] [role="status"]')!.textContent).toMatch(/^1 of /),
        );
        fireEvent.click(next);
        const part2Blank = index.sections[1]!.items.blanks![0]!;
        expect((document.activeElement as HTMLElement).closest('[data-blank-id]')?.getAttribute('data-blank-id')).toBe(part2Blank);
        expect(scrollTo).toHaveBeenCalled();
        fireEvent.change(document.activeElement!, { target: { value: '3' } });
        await waitFor(() =>
            expect(container.querySelector('[data-answered]')!.textContent).toContain(`1 of ${n} answered`),
        );
        scrollTo.mockRestore();
    });

    it('A+ / A− change the text size, remembered on the device; no Next once all are checked', async () => {
        h.session.current = { access_token: 'tok', user: { id: STUDENT_ID } };
        h.load.current = served();
        seedChecked(index.sections.map((sec) => sec.sectionId));
        const { unmount } = renderRoute(ACTIVITY);
        const smaller = await screen.findByRole('button', { name: 'Smaller text' });
        expect(smaller).toBeDisabled();
        fireEvent.click(screen.getByRole('button', { name: 'Larger text' }));
        expect(document.documentElement.style.getPropertyValue('--viewer-text-scale')).toBe('1.15');
        expect(window.localStorage.getItem(`viewer-text-scale:${STUDENT_ID}`)).toBe('1');
        expect(screen.queryByRole('button', { name: 'Go to the next unanswered question' })).toBeNull();
        unmount();
        // Off the page, no teacher screen inherits it.
        expect(document.documentElement.style.getPropertyValue('--viewer-text-scale')).toBe('');
    });

    it('reopening scrolls back to the section the student last worked in', async () => {
        h.session.current = { access_token: 'tok', user: { id: STUDENT_ID } };
        h.load.current = served();
        const part2 = index.sections[1]!.sectionId;
        window.localStorage.setItem(`viewer-resume:${STUDENT_ID}:${ACTIVITY}`, part2);
        const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
        const raf = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
            cb(0);
            return 0;
        });
        renderRoute(ACTIVITY);
        await waitFor(() => expect(scrollTo).toHaveBeenCalled());
        expect(window.localStorage.getItem(`student-last-opened:${STUDENT_ID}`)).toBe(ACTIVITY);
        scrollTo.mockRestore();
        raf.mockRestore();
    });

    it('every section checked → the completion panel, with the way home', async () => {
        h.session.current = { access_token: 'tok', user: { id: STUDENT_ID } };
        h.load.current = served();
        seedChecked(index.sections.map((sec) => sec.sectionId));
        const { container } = renderRoute(ACTIVITY);
        await waitFor(() => expect(container.querySelector('[data-complete]')).not.toBeNull());
        expect(container.querySelector('[data-progress] [role="status"]')!.textContent).toContain(
            `${n} of ${n} ${n === 1 ? 'section' : 'sections'} checked`,
        );
        expect(screen.getByRole('heading', { name: 'All sections checked ✓' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Back to my classes' })).toHaveAttribute('href', '/');
        // Opened with no class (a share link): no progress link (E-5, R8a).
        expect(screen.queryByRole('link', { name: 'See your progress' })).toBeNull();
    });

    it('opened from a class → the completion panel links to that class\'s progress (E-5, R8a)', async () => {
        h.session.current = { access_token: 'tok', user: { id: STUDENT_ID } };
        h.load.current = served();
        seedChecked(index.sections.map((sec) => sec.sectionId));
        const { container } = render(
            <MemoryRouter initialEntries={[{ pathname: `/a/${ACTIVITY}`, state: { classId: 'k1' } }]}>
                <Routes>
                    <Route path="/a/:activityId" element={<StudentViewer />} />
                </Routes>
            </MemoryRouter>,
        );
        await waitFor(() => expect(container.querySelector('[data-complete]')).not.toBeNull());
        expect(screen.getByRole('link', { name: 'See your progress' })).toHaveAttribute('href', '/progress/k1');
        expect(screen.getByRole('link', { name: 'Back to my classes' })).toHaveAttribute('href', '/');
    });
});

describe('Ask my teacher (S9, ST-3/ST-10)', () => {
    const ACTIVITY = 'aaaaaaaa-0000-4000-8000-000000000001';
    const served = () => ({ activityId: ACTIVITY, versionId: 'v1', versionNum: 1, title: 'Small', document: smallServedDoc() });
    beforeEach(() => {
        window.localStorage.clear();
        h.checkedIds.current = [];
        help.asks.length = 0;
    });
    afterEach(() => {
        help.state.current = { canAsk: false, open: new Set(), done: new Set() };
        window.localStorage.clear();
    });

    it('sits in every Check footer when there is a class to ask, and asks about that group on the served version', async () => {
        help.state.current = { canAsk: true, open: new Set(), done: new Set() };
        h.session.current = { access_token: 'tok', user: { id: STUDENT_ID } };
        h.load.current = served();
        const { container } = renderRoute(ACTIVITY);
        // Wait for the WHOLE state (every footer has its button), not just the
        // first button: counting right after it appeared can race under load.
        await waitFor(() => {
            const n = container.querySelectorAll('.viewer-check-group__footer').length;
            expect(n).toBeGreaterThan(0);
            expect(screen.getAllByRole('button', { name: 'Ask my teacher' })).toHaveLength(n);
        });
        const footers = container.querySelectorAll('.viewer-check-group__footer');
        const first = footers[0]!.closest('[data-check-group]')!.querySelector('.viewer-section') as HTMLElement | null;
        fireEvent.click(screen.getAllByRole('button', { name: 'Ask my teacher' })[0]!);
        await waitFor(() => expect(help.asks).toHaveLength(1));
        expect(help.asks[0]![0]).toBe('v1');
        expect(help.asks[0]![1]).toBe(indexDocument(smallServedDoc() as never).sections[0]!.sectionId);
        expect(first).not.toBeNull();
        expect(await screen.findByText('Asked. Your teacher can see this.')).toBeTruthy();
    });

    it('is never on a DoL group (no asking during an assessment, author 2026-11-16)', async () => {
        help.state.current = { canAsk: true, open: new Set(), done: new Set() };
        h.session.current = { access_token: 'tok', user: { id: STUDENT_ID } };
        const doc = smallServedDoc() as unknown as { sections: Array<Record<string, unknown>> };
        doc.sections[1] = { ...doc.sections[1], isCheckpoint: true, dol: { allowance: 2, attempts: 0, form: 1,
            retakeOpen: false, passed: false, markFirst: false, practiceAvailable: false } };
        h.load.current = { ...served(), document: doc };
        const { container } = renderRoute(ACTIVITY);
        // Both footers rendered and the one Ask button present, in one wait: the
        // DoL group's footer can mount after the first group's button (it raced
        // under a full `pnpm verify`, 2026-11-26).
        await waitFor(() => {
            expect(container.querySelectorAll('.viewer-check-group__footer')).toHaveLength(2);
            expect(screen.getAllByRole('button', { name: 'Ask my teacher' })).toHaveLength(1);
        });
        const footers = Array.from(container.querySelectorAll('.viewer-check-group__footer'));
        expect(footers[1]!.querySelector('.viewer-ask')).toBeNull();
    });

    it('is not there when no class of the student holds the activity', async () => {
        h.session.current = { access_token: 'tok', user: { id: STUDENT_ID } };
        h.load.current = served();
        const { container } = renderRoute(ACTIVITY);
        await waitFor(() => expect(container.querySelector('.viewer-check-group__footer')).not.toBeNull());
        expect(screen.queryByRole('button', { name: 'Ask my teacher' })).toBeNull();
    });
});
