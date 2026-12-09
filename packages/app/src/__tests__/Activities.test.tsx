// @vitest-environment jsdom
// =============================================================================
// Activities.test.tsx — delete-with-undo flow (design-review, 2026-07-18)
// -----------------------------------------------------------------------------
// The activity list deletes optimistically: the row soft-deletes and leaves
// the list immediately, and a toast offers a brief Undo (restore_activity).
// These tests pin that behavior — delete removes + toasts, Undo restores,
// a failed restore keeps the row deleted, and the toast self-dismisses after
// its window. First component test in the suite to mock the Supabase client;
// the query-builder + rpc mocks live in vi.hoisted so the module factory can
// close over them.
// =============================================================================

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import {
    act,
    cleanup,
    fireEvent,
    render,
    screen,
    waitFor,
    within,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router';

const h = vi.hoisted(() => {
    // The list load: from('activities').select().is().order() → this result.
    const listResult: { current: { data: unknown; error: unknown } } = {
        current: { data: [], error: null },
    };
    const from = vi.fn(() => {
        const qb: Record<string, unknown> = {
            select: () => qb,
            is: () => qb,
            order: () => Promise.resolve(listResult.current),
        };
        return qb;
    });
    const rpc = vi.fn(
        (): Promise<{ error: { message: string } | null }> =>
            Promise.resolve({ error: null }),
    );
    return { listResult, from, rpc };
});

vi.mock('../lib/supabase', () => ({
    supabase: { from: h.from, rpc: h.rpc },
}));
// The Activity Bank curator controls (0054) are mocked at lib/bank so the
// delete tests' rpc call counts stay about deleting; the curator case below
// flips the lister flag.
const bank = vi.hoisted(() => ({
    lister: { current: false },
    setActivityListing: vi.fn((...args: [string, boolean]) => Promise.resolve(void args)),
}));
vi.mock('../lib/bank', () => ({
    isBankLister: () => Promise.resolve(bank.lister.current),
    setActivityListing: bank.setActivityListing,
}));
// The unit-header hook links (0057, CH-7) are mocked at lib/chainHooks for the
// same reason as lib/bank: the rpc call counts above stay about deleting.
// Only the fetch is mocked; chainsWithHooks/chainHooksPath are the real ones.
const hooks = vi.hoisted(() => ({ fetch: vi.fn() }));
vi.mock('../lib/chainHooks', async (importActual) => ({
    ...(await importActual<typeof import('../lib/chainHooks')>()),
    fetchMyChainHooks: hooks.fetch,
}));
// The add-to-class doors (assign-to-class A1/A6) load classes on mount; this
// file is about the list itself, so the teacher has none. Their behaviour is
// AddToClass.test.tsx's job.
vi.mock('../lib/classes', () => ({ listClasses: () => Promise.resolve([]) }));
vi.mock('../lib/SessionContext', () => ({
    useSession: () => ({
        session: { user: { id: 'owner-1' } },
        loading: false,
    }),
}));

// "Republish changed": the page's rows below use the REAL candidate rules;
// only the network loop is replaced (it has its own file, bulkRepublish.test).
const repub = vi.hoisted(() => ({ many: vi.fn() }));
vi.mock('../lib/bulkRepublish', async (importActual) => ({
    ...(await importActual<typeof import('../lib/bulkRepublish')>()),
    republishMany: repub.many,
}));

// G-6: most tests have no class holding anything; one sets a membership.
const member = vi.hoisted(() => ({ current: null as null | { status?: string; classes: unknown[]; rows: unknown[] } }));
vi.mock('../components/AddToClass', async (importActual) => {
    const actual = await importActual<typeof import('../components/AddToClass')>();
    return {
        ...actual,
        useClassMembership: () => {
            const real = actual.useClassMembership();
            return member.current ? { ...real, status: 'ready', ...member.current } : real;
        },
    };
});

// The ⋯ menu's Preview renders the real viewer in print mode; here, a stand-in
// that names the activity it was asked for.
vi.mock('../components/BankPreview', () => ({
    default: ({ activityId }: { activityId: string }) => <div data-testid="preview-of">{activityId}</div>,
}));

import Activities from '../routes/Activities';

const ROWS = [
    { id: 'a1', title: 'Warm Up', status: 'draft', updated_at: '2026-07-10T00:00:00Z' },
    { id: 'a2', title: 'Review', status: 'published', updated_at: '2026-07-09T00:00:00Z' },
];

function renderList() {
    return render(
        <MemoryRouter>
            <Activities />
        </MemoryRouter>,
    );
}

beforeEach(() => {
    member.current = { classes: [], rows: [] };
    bank.lister.current = false;
    bank.setActivityListing.mockClear();
    h.listResult.current = { data: ROWS, error: null };
    h.rpc.mockClear();
    h.rpc.mockImplementation(() => Promise.resolve({ error: null }));
    hooks.fetch.mockReset();
    hooks.fetch.mockResolvedValue({ activityChains: {}, chains: {} });
});
afterEach(cleanup);

describe('deleting an activity that is in a class (G-6)', () => {
    it('asks first, names the classes, and Cancel deletes nothing', async () => {
        member.current = {
            classes: [
                { id: 'c1', name: '7A' },
                { id: 'c2', name: '7B' },
            ],
            rows: [
                { classId: 'c1', activityId: 'a2' },
                { classId: 'c2', activityId: 'a2' },
            ],
        };
        renderList();
        fireEvent.click(await screen.findByRole('button', { name: 'Delete Review' }));
        const dialog = await screen.findByRole('alertdialog', { name: 'Delete Review?' });
        expect(within(dialog).getByText(/comes off 7A’s and 7B’s Home now/)).toBeTruthy();
        expect(h.rpc).not.toHaveBeenCalledWith('soft_delete_activity', expect.anything());
        fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
        await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
        expect(h.rpc).not.toHaveBeenCalledWith('soft_delete_activity', expect.anything());

        fireEvent.click(screen.getByRole('button', { name: 'Delete Review' }));
        fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete activity' }));
        await waitFor(() =>
            expect(h.rpc).toHaveBeenCalledWith('soft_delete_activity', { p_activity_id: 'a2' }),
        );
    });

    it('before class membership has loaded, it still asks — with general wording', async () => {
        member.current = { status: 'loading', classes: [], rows: [] };
        renderList();
        fireEvent.click(await screen.findByRole('button', { name: 'Delete Warm Up' }));
        const dialog = await screen.findByRole('alertdialog', { name: 'Delete Warm Up?' });
        expect(within(dialog).getByText(/any class it’s on/)).toBeTruthy();
        expect(h.rpc).not.toHaveBeenCalledWith('soft_delete_activity', expect.anything());
    });

    it('one in no class still deletes in one click, with undo', async () => {
        renderList();
        fireEvent.click(await screen.findByRole('button', { name: 'Delete Warm Up' }));
        expect(screen.queryByRole('alertdialog')).toBeNull();
        await waitFor(() =>
            expect(h.rpc).toHaveBeenCalledWith('soft_delete_activity', { p_activity_id: 'a1' }),
        );
    });
});

describe('Recently deleted (G-6)', () => {
    it('lists deleted activities and Restore brings one back through restore_activity', async () => {
        h.rpc.mockImplementation(((fn: string) =>
            Promise.resolve(
                fn === 'list_deleted_activities_json'
                    ? { data: [{ id: 'gone', title: 'Old Quiz', deleted_at: '2026-11-10T00:00:00Z', purge_after: '2026-12-10T00:00:00Z' }], error: null }
                    : { data: null, error: null },
            )) as never);
        renderList();
        fireEvent.click(await screen.findByText('Recently deleted (1)'));
        fireEvent.click(screen.getByRole('button', { name: 'Restore activity Old Quiz' }));
        await waitFor(() => expect(h.rpc).toHaveBeenCalledWith('restore_activity', { p_activity_id: 'gone' }));
    });
});

describe('Activities delete-with-undo', () => {
    it('delete removes the row, calls soft_delete, and shows an Undo toast', async () => {
        renderList();
        await screen.findByRole('link', { name: 'Warm Up' });

        fireEvent.click(screen.getByRole('button', { name: 'Delete Warm Up' }));

        // Row leaves the list; a toast appears offering Undo.
        await screen.findByRole('button', { name: 'Undo' });
        expect(screen.queryByRole('link', { name: 'Warm Up' })).toBeNull();
        expect(h.rpc).toHaveBeenCalledWith('soft_delete_activity', {
            p_activity_id: 'a1',
        });
        // The untouched row stays.
        expect(screen.getByRole('link', { name: 'Review' })).toBeTruthy();
    });

    it('Undo restores the row via restore_activity and clears the toast', async () => {
        renderList();
        await screen.findByRole('link', { name: 'Warm Up' });
        fireEvent.click(screen.getByRole('button', { name: 'Delete Warm Up' }));
        await screen.findByRole('button', { name: 'Undo' });

        fireEvent.click(screen.getByRole('button', { name: 'Undo' }));

        await screen.findByRole('link', { name: 'Warm Up' });
        expect(h.rpc).toHaveBeenCalledWith('restore_activity', {
            p_activity_id: 'a1',
        });
        expect(screen.queryByRole('status')).toBeNull();
    });

    it('a re-read that lands before the restore reply does not show the row twice (review of fixes F6)', async () => {
        renderList();
        await screen.findByRole('link', { name: 'Warm Up' });
        fireEvent.click(screen.getByRole('button', { name: 'Delete Warm Up' }));
        await screen.findByRole('button', { name: 'Undo' });
        await waitFor(() => expect(screen.queryByRole('link', { name: 'Warm Up' })).toBeNull());

        // The restore commits on the server, but its reply is slow.
        let reply!: (v: { error: null }) => void;
        h.rpc.mockImplementation(((fn: string) =>
            fn === 'restore_activity'
                ? new Promise((r) => (reply = r))
                : Promise.resolve({ data: [], error: null })) as never);
        fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
        await waitFor(() => expect(h.rpc).toHaveBeenCalledWith('restore_activity', { p_activity_id: 'a1' }));

        // Meanwhile the teacher comes back to the tab: a re-read starts AFTER
        // the commit and lands first, already holding the row.
        const later = Date.now() + 10 * 60_000;
        const clock = vi.spyOn(Date, 'now').mockReturnValue(later);
        try {
            act(() => {
                window.dispatchEvent(new Event('focus'));
            });
            await screen.findByRole('link', { name: 'Warm Up' });
            await act(async () => reply({ error: null }));
        } finally {
            clock.mockRestore();
        }
        expect(screen.getAllByRole('link', { name: 'Warm Up' })).toHaveLength(1);
    });

    it('a failed restore keeps the row deleted and surfaces an error', async () => {
        renderList();
        await screen.findByRole('link', { name: 'Warm Up' });
        fireEvent.click(screen.getByRole('button', { name: 'Delete Warm Up' }));
        await screen.findByRole('button', { name: 'Undo' });

        // restore_activity fails (e.g. migration not deployed yet).
        h.rpc.mockImplementationOnce(() =>
            Promise.resolve({ error: { message: 'not found' } }),
        );
        fireEvent.click(screen.getByRole('button', { name: 'Undo' }));

        await screen.findByText(/is still deleted/);
        expect(screen.queryByRole('link', { name: 'Warm Up' })).toBeNull();
    });

    it('the toast self-dismisses after its window with no server call', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        try {
            renderList();
            await screen.findByRole('link', { name: 'Warm Up' });
            fireEvent.click(
                screen.getByRole('button', { name: 'Delete Warm Up' }),
            );
            await screen.findByRole('button', { name: 'Undo' });

            act(() => {
                vi.advanceTimersByTime(7100);
            });

            await waitFor(() =>
                expect(screen.queryByRole('status')).toBeNull(),
            );
            // Only the delete WROTE to the server — no restore, no re-delete.
            // (The Recently deleted list reads, G-6, are not writes.)
            const writes = (h.rpc.mock.calls as unknown as [string][]).filter(([fn]) => fn !== 'list_deleted_activities_json');
            expect(writes).toHaveLength(1);
            expect(h.rpc).toHaveBeenCalledWith('soft_delete_activity', {
                p_activity_id: 'a1',
            });
        } finally {
            vi.useRealTimers();
        }
    });

    it('a failed delete keeps the row and shows an error (no toast)', async () => {
        renderList();
        await screen.findByRole('link', { name: 'Warm Up' });

        h.rpc.mockImplementationOnce(() =>
            Promise.resolve({ error: { message: 'boom' } }),
        );
        fireEvent.click(screen.getByRole('button', { name: 'Delete Warm Up' }));

        await screen.findByText(/Couldn't delete "Warm Up"/);
        expect(screen.getByRole('link', { name: 'Warm Up' })).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
    });
});

// =============================================================================
// Tag filter (taxonomy R6) — the P1 caller for the tags column
// -----------------------------------------------------------------------------
// The tags column and its reader ship together on purpose: a write-only column
// is the meta.skills pattern (a field that round-trips everywhere and is read
// by nothing), which is exactly what the taxonomy review existed to end.
// =============================================================================

const TAGGED_ROWS = [
    {
        id: 't1',
        title: 'Factoring Practice',
        status: 'draft',
        updated_at: '2026-07-10T00:00:00Z',
        tags: ['factoring', 'word problems'],
    },
    {
        id: 't2',
        title: 'Graphing Lines',
        status: 'published',
        updated_at: '2026-07-09T00:00:00Z',
        tags: ['graphing'],
    },
    {
        id: 't3',
        title: 'Untagged Sheet',
        status: 'draft',
        updated_at: '2026-07-08T00:00:00Z',
        tags: null,
    },
];

describe('Activities filter bar (F-1…F-4)', () => {
    beforeEach(() => {
        h.listResult.current = { data: TAGGED_ROWS, error: null };
    });

    // The panel is a lazy chunk (perf budget): wait for it on first open.
    const openTopics = async () => {
        fireEvent.click(screen.getByRole('button', { name: /^Topics/ }));
        await screen.findByRole('dialog', { name: 'Filter by topic' });
    };
    const pick = (tag: string) =>
        fireEvent.click(within(screen.getByRole('dialog', { name: 'Filter by topic' })).getByLabelText(new RegExp(`^${tag} \\(`)));

    it('at rest, the whole vocabulary is ONE button with its count — no chip rows', async () => {
        renderList();
        await screen.findByRole('link', { name: 'Factoring Practice' });
        expect(screen.getByRole('button', { name: 'Topics (3) ▾' })).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'graphing' })).toBeNull();
        expect(screen.queryByRole('group', { name: 'Chosen topics' })).toBeNull();
    });

    it('a picked topic filters the list, shows as a removable chip, and ANDs with a second', async () => {
        renderList();
        await screen.findByRole('link', { name: 'Factoring Practice' });
        await openTopics();
        pick('graphing');
        expect(screen.getByRole('link', { name: 'Graphing Lines' })).toBeTruthy();
        expect(screen.queryByRole('link', { name: 'Factoring Practice' })).toBeNull();
        expect(screen.getByRole('button', { name: 'Remove topic graphing' })).toBeTruthy();
        pick('factoring');
        expect(screen.queryByRole('link', { name: 'Graphing Lines' })).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Remove topic factoring' }));
        expect(screen.getByRole('link', { name: 'Graphing Lines' })).toBeTruthy();
    });

    it('the panel finds a topic by typing, and Escape closes it', async () => {
        renderList();
        await screen.findByRole('link', { name: 'Factoring Practice' });
        await openTopics();
        const dialog = screen.getByRole('dialog', { name: 'Filter by topic' });
        fireEvent.change(within(dialog).getByLabelText('Find a topic'), { target: { value: 'word' } });
        expect(within(dialog).getByLabelText(/^word problems \(/)).toBeTruthy();
        expect(within(dialog).queryByLabelText(/^graphing \(/)).toBeNull();
        fireEvent.keyDown(dialog, { key: 'Escape' });
        expect(screen.queryByRole('dialog', { name: 'Filter by topic' })).toBeNull();
    });

    it('F-3: the search box matches topic names as well as titles', async () => {
        renderList();
        await screen.findByRole('link', { name: 'Factoring Practice' });
        fireEvent.change(screen.getByLabelText('Search activities and topics'), { target: { value: 'graphing' } });
        expect(screen.getByRole('link', { name: 'Graphing Lines' })).toBeTruthy();
        fireEvent.change(screen.getByLabelText('Search activities and topics'), { target: { value: 'word prob' } });
        expect(screen.getByRole('link', { name: 'Factoring Practice' })).toBeTruthy();
        expect(screen.queryByRole('link', { name: 'Graphing Lines' })).toBeNull();
    });

    it('F-4: Status narrows to drafts or published', async () => {
        renderList();
        await screen.findByRole('link', { name: 'Factoring Practice' });
        fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'published' } });
        expect(screen.getByRole('link', { name: 'Graphing Lines' })).toBeTruthy();
        expect(screen.queryByRole('link', { name: 'Untagged Sheet' })).toBeNull();
        fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'drafts' } });
        expect(screen.getByRole('link', { name: 'Untagged Sheet' })).toBeTruthy();
        expect(screen.queryByRole('link', { name: 'Graphing Lines' })).toBeNull();
    });

    it('filtered-to-nothing offers a way out, and clear resets every filter', async () => {
        renderList();
        await screen.findByRole('link', { name: 'Factoring Practice' });
        await openTopics();
        pick('factoring');
        pick('graphing');
        expect(screen.getByText(/No activities match/)).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Clear the filter' }));
        expect(screen.getByRole('link', { name: 'Factoring Practice' })).toBeTruthy();
        expect(screen.queryByRole('group', { name: 'Chosen topics' })).toBeNull();
    });

    it('F-6: filters come from the URL, so Back and a shared link keep them', async () => {
        render(
            <MemoryRouter initialEntries={['/activities?topic=graphing&q=lines']}>
                <Activities />
            </MemoryRouter>,
        );
        await screen.findByRole('link', { name: 'Graphing Lines' });
        expect(screen.queryByRole('link', { name: 'Factoring Practice' })).toBeNull();
        expect(screen.getByRole('button', { name: 'Remove topic graphing' })).toBeTruthy();
        expect((screen.getByLabelText('Search activities and topics') as HTMLInputElement).value).toBe('lines');
    });

    it('F-4: "Changed since publish" shows published activities with unpublished edits', async () => {
        h.listResult.current = {
            data: [
                { ...TAGGED_ROWS[1], draft_schema: '1' },
                { ...TAGGED_ROWS[0], status: 'published', draft_schema: null },
            ],
            error: null,
        };
        renderList();
        await screen.findByRole('link', { name: 'Graphing Lines' });
        fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'changed' } });
        expect(screen.getByRole('link', { name: 'Graphing Lines' })).toBeTruthy();
        expect(screen.queryByRole('link', { name: 'Factoring Practice' })).toBeNull();
    });

    it('no Topics button when nothing is tagged', async () => {
        h.listResult.current = { data: [{ ...TAGGED_ROWS[2], status: 'published' }], error: null };
        renderList();
        await screen.findByRole('link', { name: 'Untagged Sheet' });
        expect(screen.queryByRole('button', { name: /^Topics/ })).toBeNull();
    });
});

// =============================================================================
// The curriculum outline (design review D3–D11)
// -----------------------------------------------------------------------------
// The list is the teacher's year: unit groups, natural-sorted, No-unit last;
// a recent strip for resume-work; search + the Status menu; empty groups hidden
// under filters. Row order inside a group stays recency.
// =============================================================================

const OUTLINE_ROWS = [
    {
        id: 'o1', title: 'Vertex Form Exit Ticket', status: 'published',
        updated_at: '2026-08-17T00:00:00Z', tags: ['vertex form'],
        pedagogical_role: 'lesson',
        course: 'Algebra II', unit: null,
        draft_course: null, draft_unit: 'Unit 2: Quadratics',
    },
    {
        id: 'o2', title: 'Factoring Trinomials', status: 'draft',
        updated_at: '2026-08-16T00:00:00Z', tags: ['factoring'],
        pedagogical_role: 'practice',
        course: 'Algebra II', unit: null,
        draft_course: null, draft_unit: 'Unit 2: Quadratics',
    },
    {
        id: 'o3', title: 'Radical Equations', status: 'published',
        updated_at: '2026-08-15T00:00:00Z', tags: [],
        pedagogical_role: null,
        minutes: 35,
        course: 'Algebra II', unit: 'Unit 10: Radicals',
        draft_course: null, draft_unit: null,
    },
    {
        id: 'o4', title: 'Untitled activity', status: 'draft',
        updated_at: '2026-08-14T00:00:00Z', tags: null,
        pedagogical_role: null,
        course: 'Algebra II', unit: null,
        draft_course: null, draft_unit: null,
    },
];

describe('Activities curriculum outline', () => {
    beforeEach(() => {
        h.listResult.current = { data: OUTLINE_ROWS, error: null };
    });

    // PP-5 (0088): the time shows on its row when set, and nothing when not
    // (no guessed default), so the drawer field never ships without a reader.
    it('shows a row\'s time when set, and no time when not', async () => {
        renderList();
        const link = await screen.findByRole('link', { name: 'Radical Equations' });
        const row = link.parentElement!;
        expect(row.textContent).toContain('about 35 min');
        const other = screen.getByRole('link', { name: 'Factoring Trinomials' }).parentElement!;
        expect(other.textContent).not.toMatch(/min\b/);
    });

    it('groups activities under natural-sorted unit headings, No unit last', async () => {
        renderList();
        await screen.findByRole('link', { name: 'Vertex Form Exit Ticket' });
        const headings = screen
            .getAllByRole('heading', { level: 2 })
            .map((h2) => h2.textContent);
        // "Unit 2" before "Unit 10" is the natural-sort point (D5).
        expect(headings).toEqual([
            'Unit 2: Quadratics',
            'Unit 10: Radicals',
            'No unit',
        ]);
    });

    // The draft-first read: o1/o2 have unit ONLY in draft_unit (the column is
    // null because they are unpublished/edited). Grouping on the column alone
    // would file both under "No unit" — the bug this guards.
    it('groups by the DRAFT unit when the published column is still null', async () => {
        renderList();
        const quad = await screen.findByRole('heading', {
            name: 'Unit 2: Quadratics',
        });
        const section = quad.closest('section')!;
        // Each row carries a title link plus Analytics and Responses links; the
        // title is the one whose href is the bare editor route.
        const titles = within(section)
            .getAllByRole('link')
            .filter((a) => /^\/activity\/[^/]+$/.test(a.getAttribute('href') ?? ''))
            .map((a) => a.textContent);
        expect(titles).toEqual(['Vertex Form Exit Ticket', 'Factoring Trinomials']);
    });

    it('counts activities and drafts in the group heading', async () => {
        renderList();
        await screen.findByRole('link', { name: 'Vertex Form Exit Ticket' });
        const quad = screen
            .getByRole('heading', { name: 'Unit 2: Quadratics' })
            .closest('div')!;
        expect(quad.textContent).toContain('2 activities');
        expect(quad.textContent).toContain('1 draft');
    });

    it('does not name the course in headings when there is only one', async () => {
        renderList();
        await screen.findByRole('link', { name: 'Vertex Form Exit Ticket' });
        expect(
            screen.queryByRole('heading', { name: /Algebra II/ }),
        ).toBeNull();
    });

    it('renders the recently-edited strip as a labelled nav, newest first', async () => {
        renderList();
        await screen.findByRole('link', { name: 'Vertex Form Exit Ticket' });
        const nav = screen.getByRole('navigation', { name: 'Recently edited' });
        const titles = within(nav)
            .getAllByRole('link')
            .map((a) => a.getAttribute('aria-label'));
        expect(titles[0]).toBe('Vertex Form Exit Ticket — recently edited');
        // F-5: three on one line, the rest behind "+N".
        expect(titles).toHaveLength(3);
        fireEvent.click(within(nav).getByRole('button', { name: '+1' }));
        expect(within(nav).getAllByRole('link')).toHaveLength(4);
    });

    it('filters by title substring, case-insensitively', async () => {
        renderList();
        await screen.findByRole('link', { name: 'Vertex Form Exit Ticket' });
        fireEvent.change(screen.getByLabelText('Search activities and topics'), {
            target: { value: 'radical' },
        });
        expect(screen.getByRole('link', { name: 'Radical Equations' })).toBeTruthy();
        expect(screen.queryByRole('link', { name: 'Factoring Trinomials' })).toBeNull();
    });

    // D6: a filtered view shows hits, not absences.
    it('hides unit groups that have no matches under a filter', async () => {
        renderList();
        await screen.findByRole('link', { name: 'Vertex Form Exit Ticket' });
        fireEvent.change(screen.getByLabelText('Search activities and topics'), {
            target: { value: 'radical' },
        });
        const headings = screen
            .getAllByRole('heading', { level: 2 })
            .map((h2) => h2.textContent);
        expect(headings).toEqual(['Unit 10: Radicals']);
    });

    // The strip is a shortcut back into work — a filter must never empty it.
    it('leaves the recent strip intact while a filter is active', async () => {
        renderList();
        await screen.findByRole('link', { name: 'Vertex Form Exit Ticket' });
        fireEvent.change(screen.getByLabelText('Search activities and topics'), {
            target: { value: 'radical' },
        });
        const nav = screen.getByRole('navigation', { name: 'Recently edited' });
        expect(within(nav).getAllByRole('link')).toHaveLength(3);
    });

    it('Status = Drafts narrows to drafts and ANDs with search', async () => {
        renderList();
        await screen.findByRole('link', { name: 'Vertex Form Exit Ticket' });
        fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'drafts' } });
        expect(screen.getByRole('link', { name: 'Factoring Trinomials' })).toBeTruthy();
        expect(screen.queryByRole('link', { name: 'Radical Equations' })).toBeNull();

        fireEvent.change(screen.getByLabelText('Search activities and topics'), {
            target: { value: 'untitled' },
        });
        expect(screen.queryByRole('link', { name: 'Factoring Trinomials' })).toBeNull();
        expect(screen.getByRole('link', { name: 'Untitled activity' })).toBeTruthy();
    });

    it('announces the filtered count politely, and only while filtering', async () => {
        renderList();
        await screen.findByRole('link', { name: 'Vertex Form Exit Ticket' });
        expect(screen.queryByText(/of 4 shown/)).toBeNull();

        fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'drafts' } });
        const count = screen.getByRole('status');
        expect(count.getAttribute('aria-live')).toBe('polite');
        expect(count.textContent).toContain('2 of 4 shown');
    });

    it('Escape in the search box clears it', async () => {
        renderList();
        await screen.findByRole('link', { name: 'Vertex Form Exit Ticket' });
        const box = screen.getByLabelText('Search activities and topics') as HTMLInputElement;
        fireEvent.change(box, { target: { value: 'radical' } });
        fireEvent.keyDown(box, { key: 'Escape' });
        expect(box.value).toBe('');
        expect(screen.getByRole('link', { name: 'Factoring Trinomials' })).toBeTruthy();
    });

    it('`/` focuses the search box from the page body', async () => {
        renderList();
        await screen.findByRole('link', { name: 'Vertex Form Exit Ticket' });
        const box = screen.getByLabelText('Search activities and topics');
        expect(document.activeElement).not.toBe(box);
        fireEvent.keyDown(window, { key: '/' });
        expect(document.activeElement).toBe(box);
    });

    // The guard: a slash typed INTO a field must stay a slash.
    it('`/` does not steal focus while an input already has it', async () => {
        renderList();
        await screen.findByRole('link', { name: 'Vertex Form Exit Ticket' });
        const box = screen.getByLabelText('Search activities and topics') as HTMLInputElement;
        box.focus();
        const evt = new KeyboardEvent('keydown', { key: '/', cancelable: true, bubbles: true });
        window.dispatchEvent(evt);
        expect(evt.defaultPrevented).toBe(false);
    });

    it('shows the role badge only for a non-default role (R2: "Lesson" is the default)', async () => {
        renderList();
        await screen.findByRole('link', { name: 'Vertex Form Exit Ticket' });
        expect(screen.queryByText('Lesson')).toBeNull();
        expect(screen.getByText('Practice')).toBeTruthy();
        // o3/o4 are unclassified — no placeholder chrome.
        expect(screen.queryByText('Unclassified')).toBeNull();
    });
});

// =============================================================================
// LANE B — the outline orders by catalogue path
// -----------------------------------------------------------------------------
// The comparator's own properties are pinned in activityGrouping.test.ts. These
// three are the ones that must bind to RENDERED OUTPUT, because each of them
// fails through a wiring mistake the library cannot see: the grouper being
// handed the filtered array as its order source, the sort reaching the group
// header, and the row order reaching the DOM.
//
// ⚠ These fixtures carry density the live database does not have — 4
// file-backed rows out of 51 planned parts, so a multi-chain unit and a mixed
// path/no-path group exist here and nowhere else yet.
// =============================================================================

const row = (o: Record<string, unknown>) => ({
    status: 'draft',
    tags: [],
    pedagogical_role: null,
    course: 'Year 8 Mathematics',
    unit: null,
    draft_course: null,
    draft_unit: null,
    source_path: null,
    ...o,
});

// Unit "Rates" is a MIXED group: one file-backed row (which carries the unit's
// only catalogue path) and one hand-made row. "Graphs" is file-backed. A
// search for "review" keeps the hand-made Rates row and the Graphs row, and
// drops the row that gives Rates its order key.
const PATH_ROWS = [
    row({
        id: 'p1', title: 'Proportional Intro', updated_at: '2026-08-01T00:00:00Z',
        draft_unit: 'Rates', source_path: '01-chain.rate.proportional/01-a.md',
    }),
    row({
        id: 'p2', title: 'Rates Review Sheet', updated_at: '2026-08-28T00:00:00Z',
        draft_unit: 'Rates',
    }),
    row({
        id: 'p3', title: 'Graph Review Sheet', updated_at: '2026-08-02T00:00:00Z',
        draft_unit: 'Graphs', source_path: '02-chain.graph.linear/01-a.md',
    }),
];

describe('Activities outline — catalogue-path order (Lane B)', () => {
    const headings = () =>
        screen.getAllByRole('heading', { level: 2 }).map((h2) => h2.textContent);

    beforeEach(() => {
        h.listResult.current = { data: PATH_ROWS, error: null };
    });

    // Within a group, catalogue path beats recency. p2 is three weeks newer
    // than p1 and still sorts second, because it has no place in the chain.
    it('orders rows by catalogue path, path-less rows last', async () => {
        renderList();
        await screen.findByRole('link', { name: 'Proportional Intro' });
        const rates = screen.getByRole('region', { name: /Rates/ });
        const titles = within(rates)
            .getAllByRole('listitem')
            .map((li) => li.querySelector('a')?.textContent);
        expect(titles).toEqual(['Proportional Intro', 'Rates Review Sheet']);
    });

    // ── D6, bound to rendered output ────────────────────────────────────────
    // THE guard for the fork ruled on this slice. Group order is derived from
    // row data, and the grouper is called with the FILTERED array — so if its
    // order source is ever the filtered set, a search that removes the Rates
    // group's only path-bearing row relocates that group under the teacher's
    // fingers, mid-keystroke. D6 rules that group order stays stable among
    // survivors; the unfiltered outline is the stable spatial map.
    it('keeps group order stable when a filter removes a group\'s min-path row', async () => {
        renderList();
        await screen.findByRole('link', { name: 'Proportional Intro' });
        expect(headings()).toEqual(['Rates', 'Graphs']);

        fireEvent.change(screen.getByLabelText('Search activities and topics'), {
            target: { value: 'review' },
        });

        // "Proportional Intro" is gone — Rates now shows only its path-less
        // row — and the group has NOT moved.
        expect(screen.queryByRole('link', { name: 'Proportional Intro' })).toBeNull();
        expect(headings()).toEqual(['Rates', 'Graphs']);
    });

    // The recency strip must survive the outline's reordering: it reads the
    // full set and sorts for itself rather than inheriting the query's order.
    it('still shows the newest activity first in the recency strip', async () => {
        renderList();
        await screen.findByRole('link', { name: 'Proportional Intro' });
        const strip = screen.getByRole('navigation', { name: 'Recently edited' });
        const first = within(strip).getAllByRole('link')[0];
        expect(first?.textContent).toBe('Rates Review Sheet');
    });
});

// A group whose rows carry more than one course has no single course to name.
// Before Lane B the header read courseOf(group.rows[0]) — whichever course the
// sort happened to put first — so changing the sort silently relabelled it.
const MIXED_COURSE_ROWS = [
    row({
        id: 'm1', title: 'Rates A', updated_at: '2026-08-01T00:00:00Z',
        draft_unit: 'Rates', course: 'Year 8 Mathematics',
        source_path: '01-chain.rate.proportional/01-a.md',
    }),
    row({
        id: 'm2', title: 'Rates B', updated_at: '2026-08-02T00:00:00Z',
        draft_unit: 'Rates', course: 'Year 9 Mathematics',
        source_path: '01-chain.rate.proportional/02-b.md',
    }),
    row({
        id: 'm3', title: 'Graphs A', updated_at: '2026-08-03T00:00:00Z',
        draft_unit: 'Graphs', course: 'Year 9 Mathematics',
        source_path: '02-chain.graph.linear/01-a.md',
    }),
];

describe('Activities outline — the group header names a course only when there is one', () => {
    beforeEach(() => {
        h.listResult.current = { data: MIXED_COURSE_ROWS, error: null };
    });

    it('omits the course on a mixed-course group and names it on a single-course one', async () => {
        renderList();
        await screen.findByRole('link', { name: 'Rates A' });
        const headings = screen
            .getAllByRole('heading', { level: 2 })
            .map((h2) => h2.textContent);
        // Two courses in the library, so headers name the course where they
        // can. "Rates" holds both, so it names neither.
        expect(headings).toEqual(['Rates', 'Year 9 Mathematics — Graphs']);
    });
});

describe('Activities — Activity Bank markers and curator controls (0054)', () => {
    const BANK_ROWS = [
        { id: 'p1', title: 'Listed One', status: 'published', updated_at: '2026-07-10T00:00:00Z', unit: 'U', visibility: 'public', copied_from_activity_id: null },
        { id: 'p2', title: 'Unlisted One', status: 'published', updated_at: '2026-07-09T00:00:00Z', unit: 'U', visibility: 'private', copied_from_activity_id: null },
        { id: 'c1', title: 'A Copy', status: 'published', updated_at: '2026-07-08T00:00:00Z', unit: 'U', visibility: 'private', copied_from_activity_id: 'src' },
        { id: 'd1', title: 'A Draft', status: 'draft', updated_at: '2026-07-07T00:00:00Z', unit: 'U', visibility: 'private', copied_from_activity_id: null },
    ];

    it('marks listed rows and copies; a non-curator gets no listing controls', async () => {
        h.listResult.current = { data: BANK_ROWS, error: null };
        renderList();
        await screen.findAllByText('Listed One');
        // R5/R6: icons with names. A non-curator's listed row shows a static
        // marker, never a control.
        expect(screen.getAllByRole('img', { name: 'In the Activity Bank' })).toHaveLength(1);
        expect(screen.getAllByRole('img', { name: 'From the Activity Bank: this copy is yours' })).toHaveLength(1);
        expect(screen.queryByRole('button', { name: /in the Activity Bank/ })).toBeNull();
        expect(screen.queryByText('List unit in the Bank')).toBeNull();
    });

    // E-1 + its Fable review: a Bank copy can't be copied again (its link to
    // the original would be lost, and it could be listed as the teacher's own).
    it('Make a copy is on the teacher\'s own activities, not on a Bank copy', async () => {
        h.listResult.current = { data: BANK_ROWS, error: null };
        renderList();
        await screen.findAllByText('Listed One');
        expect(screen.getByRole('button', { name: 'Make a copy of Listed One' })).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Make a copy of A Draft' })).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Make a copy of A Copy' })).toBeNull();
    });

    it('a curator lists one row, or the whole unit (published rows only)', async () => {
        bank.lister.current = true;
        h.listResult.current = { data: BANK_ROWS, error: null };
        renderList();
        const listOne = await screen.findByRole('button', { name: 'List Unlisted One in the Activity Bank' });
        // drafts have no listing control
        expect(screen.queryByRole('button', { name: 'List A Draft in the Activity Bank' })).toBeNull();
        fireEvent.click(listOne);
        await waitFor(() => expect(bank.setActivityListing).toHaveBeenCalledWith('p2', true));
        bank.setActivityListing.mockClear();
        // A Bank copy never gets a List control (0055, BK-12)…
        expect(screen.queryByRole('button', { name: 'List A Copy in the Activity Bank' })).toBeNull();
        // …and with p1 and p2 listed, the unit counts as listed: the copy and
        // the draft are not part of it.
        expect(await screen.findByText('Remove unit from the Bank')).toBeTruthy();
    });
});


describe('Activities unit-header hook links (0057, CH-7, D3)', () => {
    const UNIT_ROWS = [
        { id: 'p1', title: 'Angle relationships', status: 'published', updated_at: '2026-10-08T00:00:00Z',
          unit: 'Angles and Parallel Lines', source_path: '713-chain.geom.parallel-lines/01.md' },
        { id: 'p2', title: 'Parallel lines', status: 'draft', updated_at: '2026-10-07T00:00:00Z',
          unit: 'Angles and Parallel Lines', source_path: '713-chain.geom.parallel-lines/02.md' },
        { id: 't1', title: 'Triangle sums', status: 'published', updated_at: '2026-10-06T00:00:00Z',
          unit: 'Triangles', source_path: '712-chain.geom.triangles-polygons/01.md' },
    ];
    const POOL = {
        activityChains: { p1: 'chain.geom.parallel-lines', p2: 'chain.geom.parallel-lines', t1: 'chain.geom.triangles-polygons' },
        chains: {
            'chain.geom.parallel-lines': [
                { id: 'hook.a', connects_to: [], prompt: 'A', note: 'a' },
                { id: 'hook.b', connects_to: [], prompt: 'B', note: 'b' },
            ],
        },
    };

    it('links a unit whose chain has a pool, with its count, and nothing for a unit without one', async () => {
        h.listResult.current = { data: UNIT_ROWS, error: null };
        hooks.fetch.mockResolvedValue(POOL);
        renderList();
        const link = await screen.findByRole('link', { name: 'Hooks (2)' });
        expect(link.getAttribute('href')).toBe('/chains/chain.geom.parallel-lines');
        expect(screen.getAllByRole('link', { name: /^Hooks \(/ })).toHaveLength(1);
    });

    it('CRITICAL: a failed hook read leaves the list exactly as it was — rows, delete and Undo — with no notice', async () => {
        hooks.fetch.mockRejectedValue(new Error('Could not find the function public.my_chain_hooks'));
        renderList();
        await screen.findByRole('link', { name: 'Warm Up' });
        expect(screen.getByRole('link', { name: 'Review' })).toBeTruthy();
        expect(screen.queryByRole('link', { name: /^Hooks \(/ })).toBeNull();
        expect(screen.queryByRole('alert')).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Delete Warm Up' }));
        await screen.findByRole('button', { name: 'Undo' });
        expect(h.rpc).toHaveBeenCalledWith('soft_delete_activity', { p_activity_id: 'a1' });
    });
});

describe('Activities — row anatomy (R1–R7, 2026-10-14; amends D8)', () => {
    const ROW_SET = [
        { id: 'p1', title: 'Published One', status: 'published', updated_at: '2026-07-10T00:00:00Z', unit: 'U', visibility: 'public', copied_from_activity_id: null },
        { id: 'd1', title: 'Draft One', status: 'draft', updated_at: '2026-07-09T00:00:00Z', unit: 'U', visibility: 'private', copied_from_activity_id: null },
    ];
    const rowOf = (title: string) => screen.getByRole('link', { name: title }).closest('li')!;

    it('badges only the exception: a draft says so, a published row has no status badge', async () => {
        h.listResult.current = { data: ROW_SET, error: null };
        renderList();
        await screen.findByRole('link', { name: 'Published One' });
        expect(within(rowOf('Draft One')).getByText('draft')).toBeTruthy();
        expect(within(rowOf('Published One')).queryByText('published')).toBeNull();
    });

    it('the edited date lives in the title tooltip, not the row', async () => {
        h.listResult.current = { data: ROW_SET, error: null };
        renderList();
        const link = await screen.findByRole('link', { name: 'Published One' });
        expect(link.getAttribute('title')).toMatch(/^Published One\nEdited .*2026/);
        expect(rowOf('Published One').textContent).not.toMatch(/2026/);
    });

    it('Analytics and Delete are named icon controls on every row', async () => {
        h.listResult.current = { data: ROW_SET, error: null };
        renderList();
        await screen.findByRole('link', { name: 'Published One' });
        for (const t of ['Published One', 'Draft One']) {
            const row = rowOf(t);
            const id = t === 'Published One' ? 'p1' : 'd1';
            expect(within(row).getByRole('link', { name: `Analytics for ${t}` })).toHaveAttribute('href', `/activity/${id}/analytics`);
            expect(within(row).getByRole('link', { name: `Responses for ${t}` })).toHaveAttribute('href', `/activity/${id}/responses`);
            expect(within(row).getByRole('link', { name: `Progress for ${t}` })).toHaveAttribute('href', `/activity/${id}/progress`);
            expect(within(row).getByRole('button', { name: `Delete ${t}` })).toBeTruthy();
            expect(row.textContent).not.toMatch(/Analytics|Responses|Progress|Delete/);
        }
    });

    it('a curator gets ONE Bank control per row, pressed when listed', async () => {
        bank.lister.current = true;
        h.listResult.current = { data: ROW_SET, error: null };
        renderList();
        const toggle = await screen.findByRole('button', { name: 'Remove Published One from the Activity Bank' });
        expect(toggle).toHaveAttribute('aria-pressed', 'true');
        // No separate marker beside the control.
        expect(within(rowOf('Published One')).queryByRole('img', { name: 'In the Activity Bank' })).toBeNull();
    });
});

describe('Republish changed (R-1..R-7)', () => {
    const draft = (type = 'worksheet') => ({ draft_schema: '2', draft_type: type });
    const CHANGED = [
        // Newest first, the way the real list query orders them.
        { id: 'f2', title: 'Constant k', status: 'published', updated_at: '2026-11-13T00:00:00Z', source_path: '801/02-k.md', unit: 'Rates', ...draft() },
        { id: 'f1', title: 'Unit Rates', status: 'published', updated_at: '2026-11-12T00:00:00Z', source_path: '801/01-unit-rate.md', unit: 'Rates', ...draft() },
        { id: 'm1', title: 'My Own Sheet', status: 'published', updated_at: '2026-11-11T00:00:00Z', source_path: null, unit: 'Mine', ...draft() },
        { id: 'q1', title: 'Term Quiz', status: 'published', updated_at: '2026-11-10T00:00:00Z', source_path: null, unit: 'Mine', ...draft('quiz') },
        // Never published (R-1) and published-without-draft: neither counts.
        { id: 'd1', title: 'Fresh Draft', status: 'draft', updated_at: '2026-11-09T00:00:00Z', source_path: null, ...draft() },
        { id: 'p1', title: 'Up To Date', status: 'published', updated_at: '2026-11-08T00:00:00Z', source_path: null, draft_schema: null, draft_type: null },
    ];

    beforeEach(() => {
        h.listResult.current = { data: CHANGED, error: null };
        repub.many.mockReset();
        repub.many.mockImplementation(async (ids: string[], onProgress?: (d: number, t: number) => void) => {
            ids.forEach((_, i) => onProgress?.(i + 1, ids.length));
            return ids.map((id) => ({ id, ok: true }));
        });
    });

    it('is absent when nothing is waiting', async () => {
        h.listResult.current = { data: ROWS, error: null };
        renderList();
        await screen.findByRole('link', { name: 'Warm Up' });
        expect(screen.queryByRole('button', { name: /Republish changed/ })).toBeNull();
    });

    it('counts only published activities with a draft, quizzes and exams excluded', async () => {
        renderList();
        expect(await screen.findByRole('button', { name: 'Republish changed (3)' })).toBeInTheDocument();
    });

    it('lists each by name, marks file vs app edits, and names the skipped quiz', async () => {
        renderList();
        fireEvent.click(await screen.findByRole('button', { name: 'Republish changed (3)' }));
        const dialog = await screen.findByRole('dialog');
        for (const name of ['Unit Rates', 'Constant k', 'My Own Sheet']) {
            expect(within(dialog).getByRole('checkbox', { name: new RegExp(name) })).toBeChecked();
        }
        expect(within(dialog).getByRole('checkbox', { name: /Unit Rates/ }).closest('label')).toHaveTextContent('from its file');
        expect(within(dialog).getByRole('checkbox', { name: /My Own Sheet/ }).closest('label')).toHaveTextContent('edited in the app');
        expect(within(dialog).queryByRole('checkbox', { name: /Term Quiz/ })).toBeNull();
        expect(dialog.querySelector('[data-republish-skipped]')).toHaveTextContent('Term Quiz');
        expect(within(dialog).queryByText(/Fresh Draft|Up To Date/)).toBeNull();
    });

    it('lists a unit in catalogue order, not most-recently-edited order', async () => {
        renderList();
        fireEvent.click(await screen.findByRole('button', { name: 'Republish changed (3)' }));
        const dialog = await screen.findByRole('dialog');
        const names = within(dialog).getAllByRole('checkbox').map((c) => c.closest('label')?.textContent ?? '');
        // f2 was edited later, but 801/01 comes before 801/02.
        expect(names.findIndex((n) => n.includes('Unit Rates'))).toBeLessThan(
            names.findIndex((n) => n.includes('Constant k')),
        );
    });

    it('republishes only what stays ticked, then drops them from the count', async () => {
        renderList();
        fireEvent.click(await screen.findByRole('button', { name: 'Republish changed (3)' }));
        const dialog = await screen.findByRole('dialog');
        fireEvent.click(within(dialog).getByRole('checkbox', { name: /My Own Sheet/ }));
        fireEvent.click(within(dialog).getByRole('button', { name: 'Republish 2' }));
        await within(dialog).findByText('Republished 2.');
        expect(repub.many).toHaveBeenCalledTimes(1);
        expect([...repub.many.mock.calls[0]![0]].sort()).toEqual(['f1', 'f2']);
        fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
        expect(await screen.findByRole('button', { name: 'Republish changed (1)' })).toBeInTheDocument();
    });

    it('names a failure and keeps the rest', async () => {
        repub.many.mockImplementation(async (ids: string[]) =>
            ids.map((id) => (id === 'f2' ? { id, ok: false, message: 'Nothing to publish' } : { id, ok: true })),
        );
        renderList();
        fireEvent.click(await screen.findByRole('button', { name: 'Republish changed (3)' }));
        const dialog = await screen.findByRole('dialog');
        fireEvent.click(within(dialog).getByRole('button', { name: 'Republish 3' }));
        expect(await within(dialog).findByText(/Republished 2\. 1 couldn’t be published/)).toBeInTheDocument();
        expect(within(dialog).getByText('Constant k: Nothing to publish')).toBeInTheDocument();
        fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
        expect(await screen.findByRole('button', { name: 'Republish changed (1)' })).toBeInTheDocument();
    });
});

describe('the row ⋯ menu (author ruling 2026-11-15)', () => {
    it('Preview opens the published version under its row; Hide preview closes it', async () => {
        renderList();
        fireEvent.click(await screen.findByRole('button', { name: 'More for Review' }));
        fireEvent.click(screen.getByRole('menuitem', { name: 'Preview' }));
        const preview = await screen.findByTestId('preview-of');
        expect(preview.textContent).toBe('a2');
        expect(preview.closest('li')?.textContent).toContain('Review');
        // No draft edits on this row: no unpublished-changes line.
        expect(document.querySelector('[data-preview-unpublished]')).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Hide preview' }));
        expect(screen.queryByTestId('preview-of')).toBeNull();
    });

    it('Preview warns when the activity has unpublished changes', async () => {
        h.listResult.current = {
            data: [{ id: 'a2', title: 'Review', status: 'published', updated_at: '2026-07-09T00:00:00Z', draft_schema: 3 }],
            error: null,
        };
        renderList();
        fireEvent.click(await screen.findByRole('button', { name: 'More for Review' }));
        fireEvent.click(screen.getByRole('menuitem', { name: 'Preview' }));
        await screen.findByTestId('preview-of');
        expect(document.querySelector('[data-preview-unpublished]')?.textContent).toContain('unpublished changes');
    });

    it('a draft row offers Print only', async () => {
        renderList();
        fireEvent.click(await screen.findByRole('button', { name: 'More for Warm Up' }));
        expect(screen.getAllByRole('menuitem').map((m) => m.textContent)).toEqual(['Print']);
    });
});

describe('the empty library', () => {
    it('points a new teacher at the Bank, a blank activity, and My classes', async () => {
        h.listResult.current = { data: [], error: null };
        renderList();
        const panel = await screen.findByRole('region', { name: 'No activities yet' });
        expect(within(panel).getByRole('link', { name: 'Browse the Activity Bank' })).toHaveAttribute('href', '/bank');
        expect(within(panel).getByRole('link', { name: 'My classes' })).toHaveAttribute('href', '/classes');
        expect(within(panel).getByRole('button', { name: 'Create an activity' })).toBeEnabled();
    });

    it('is not shown once there is an activity', async () => {
        renderList();
        await screen.findAllByText('Warm Up');
        expect(document.querySelector('[data-empty-library]')).toBeNull();
    });
});

describe('hiding an activity from students (0117, E-2)', () => {
    it('Hide asks first, naming the classes, hides through set_activity_hidden, and the row says Hidden', async () => {
        member.current = { classes: [{ id: 'c1', name: '7A' }], rows: [{ classId: 'c1', activityId: 'a2' }] };
        renderList();
        fireEvent.click(await screen.findByRole('button', { name: 'More for Review' }));
        fireEvent.click(await screen.findByRole('menuitem', { name: 'Hide from students' }));
        const dialog = await screen.findByRole('alertdialog', { name: 'Hide Review?' });
        expect(dialog).toHaveTextContent('Students in 7A see');
        expect(dialog).toHaveTextContent('Their checked work and grades are kept');
        expect(h.rpc).not.toHaveBeenCalledWith('set_activity_hidden', expect.anything());
        fireEvent.click(within(dialog).getByRole('button', { name: 'Hide from students' }));
        await waitFor(() =>
            expect(h.rpc).toHaveBeenCalledWith('set_activity_hidden', { p_activity_id: 'a2', p_hidden: true }),
        );
        expect(await screen.findByText('Hidden')).toBeInTheDocument();
        expect(screen.getByText(/Hidden “Review”/)).toBeInTheDocument(); // the undo toast
    });

    it('a hidden activity offers Publish again, which shows it through the same RPC', async () => {
        h.listResult.current = {
            data: [{ id: 'a3', title: 'Old quiz', status: 'archived', updated_at: '2026-07-08T00:00:00Z', current_version_id: 'v1' }],
            error: null,
        };
        renderList();
        expect(await screen.findByText('Hidden')).toBeInTheDocument();
        fireEvent.click(await screen.findByRole('button', { name: 'More for Old quiz' }));
        expect(screen.queryByRole('menuitem', { name: 'Hide from students' })).toBeNull();
        fireEvent.click(await screen.findByRole('menuitem', { name: 'Publish again' }));
        await waitFor(() =>
            expect(h.rpc).toHaveBeenCalledWith('set_activity_hidden', { p_activity_id: 'a3', p_hidden: false }),
        );
        await waitFor(() => expect(screen.queryByText('Hidden')).toBeNull());
    });
});

describe('the "Hidden from students" filter (0117, E-2 H-1)', () => {
    it('lists only hidden activities', async () => {
        h.listResult.current = {
            data: [...ROWS, { id: 'a3', title: 'Old quiz', status: 'archived', updated_at: '2026-07-08T00:00:00Z', current_version_id: 'v1' }],
            error: null,
        };
        render(
            <MemoryRouter initialEntries={['/activities?status=hidden']}>
                <Activities />
            </MemoryRouter>,
        );
        expect(await screen.findByRole('button', { name: 'More for Old quiz' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'More for Review' })).toBeNull();
        expect(screen.queryByRole('button', { name: 'More for Warm Up' })).toBeNull();
    });
});
