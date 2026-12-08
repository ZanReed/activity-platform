// @vitest-environment jsdom
// =============================================================================
// ClassPlan.test.tsx — the Plan page (period planner PP-1–PP-4, PP-6, 0088)
// -----------------------------------------------------------------------------
// Bound to what is SENT (the RPC and its arguments) and to what is RENDERED
// (the days shown, the total line). The server's rules are verify-0088's.
// =============================================================================

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import {
    addDays,
    CLASS_PLAN_RPC,
    dayLabel,
    dayTotal,
    DEFAULT_SHAPE,
    planDates,
    planErrorMessage,
    shapeFrom,
    totalLine,
    type ClassPlan,
    type PlannedActivity,
} from '../lib/classPlan';

const TODAY = '2026-11-13'; // a Friday
const act = (id: string, title: string, minutes: number | null, position = 1, available = true): PlannedActivity => ({
    activity_id: id,
    title,
    minutes,
    position,
    available,
});

const h = vi.hoisted(() => ({
    rpc: vi.fn(),
    plan: null as unknown as ClassPlan,
    dueA1: null as string | null,
}));
// E-3 (0116): the archived-class gate has its own test (ArchivedClassGate.test.tsx).
vi.mock('../components/ArchivedClassGate', () => ({ default: ({ children }: { children: unknown }) => children }));
vi.mock('../lib/supabase', () => ({ supabase: { rpc: h.rpc } }));
vi.mock('../components/TeacherNav', () => ({ TeacherNav: () => null }));
vi.mock('../components/TimezoneControl', () => ({ default: () => null }));
vi.mock('../lib/classes', () => ({ listClasses: async () => [{ id: 'c1', name: '7A' }] }));
vi.mock('../lib/classActivities', () => ({
    listTeacherClassActivities: async () => [
        { classId: 'c1', activityId: 'a1', title: 'Unit rates', addedAt: '', published: true, dueOn: h.dueA1 },
        { classId: 'c1', activityId: 'a2', title: 'Graphs', addedAt: '', published: true, dueOn: '2026-11-20' },
        { classId: 'c1', activityId: 'a9', title: 'Decimals', addedAt: '', published: true, dueOn: null },
        { classId: 'c1', activityId: 'a3', title: 'Draft one', addedAt: '', published: false, dueOn: null },
        { classId: 'c2', activityId: 'a4', title: 'Other class', addedAt: '', published: true, dueOn: null },
    ],
}));
// PP-7: the hook pools and this class's marks.
const hk = vi.hoisted(() => ({
    fetch: vi.fn(),
    marks: vi.fn(),
    mark: vi.fn(async () => undefined),
    unmark: vi.fn(async () => undefined),
}));
vi.mock('../lib/chainHooks', async (orig) => ({
    ...(await orig<typeof import('../lib/chainHooks')>()),
    fetchMyChainHooks: hk.fetch,
    listHookMarks: hk.marks,
    markHookUsed: hk.mark,
    unmarkHook: hk.unmark,
}));
vi.mock('../lib/SessionContext', () => ({ useSession: () => ({ session: { user: { id: 't1' } } }) }));
vi.mock('../lib/factSprint', () => ({ fetchSprintOverview: async () => ({ on: true }) }));
vi.mock('../lib/mixedTeacher', () => ({
    fetchMixedSummary: async () => ({ on_at: null, items_per_session: null, default_items: null }),
}));

import ClassPlanPage from '../routes/ClassPlan';

beforeEach(() => {
    h.plan = {
        today: TODAY,
        limit: '2026-12-18',
        days: [{ on_date: '2026-11-16', activities: [act('a1', 'Unit rates', 30, 1), act('a2', 'Graphs', null, 2)], hook_ids: [] }],
        last_day: { on_date: '2026-11-12', activities: [act('a9', 'Decimals', 25)] },
    };
    h.dueA1 = null;
    hk.fetch.mockReset().mockResolvedValue({ activityChains: {}, chains: {} });
    hk.marks.mockReset().mockResolvedValue([]);
    hk.mark.mockClear();
    hk.unmark.mockClear();
    h.rpc.mockReset();
    h.rpc.mockImplementation(async (name: string, args?: { p_due_on?: string }) => {
        if (name === 'set_class_activity_due') {
            h.dueA1 = args?.p_due_on ?? null;
            return { data: h.dueA1, error: null };
        }
        return { data: h.plan, error: null };
    });
});
afterEach(cleanup);

function renderPage() {
    return render(
        <MemoryRouter initialEntries={['/classes/c1/plan']}>
            <Routes>
                <Route path="/classes/:classId/plan" element={<ClassPlanPage />} />
            </Routes>
        </MemoryRouter>,
    );
}

describe('the Plan page', () => {
    it('shows ten school days from the class’s today, skipping an empty weekend', async () => {
        renderPage();
        expect(await screen.findByRole('heading', { name: 'Today · Fri 13 Nov' })).toBeTruthy();
        const days = within(screen.getByRole('list', { name: 'Planned days' })).getAllByRole('heading', { level: 2 });
        expect(days).toHaveLength(10);
        expect(days.map((d) => d.textContent)).not.toContain('Sat 14 Nov');
        const last = document.querySelector('[data-last-day]') as HTMLElement;
        expect(last.textContent).toMatch(/Last time \(Thu 12 Nov\):.*Decimals/);
    });

    it('a day shows its activities, their times, and the total (unset never counted as zero)', async () => {
        renderPage();
        const card = await screen.findByRole('listitem', { name: 'Mon 16 Nov' });
        expect(within(card).getByText('about 30 min')).toBeTruthy();
        expect(within(card).getByText('time not set')).toBeTruthy();
        // Sprint on (5) + Unit rates 30; Graphs named, not zero.
        expect(within(card).getByText('About 35 min + Graphs (time not set)')).toBeTruthy();
    });

    it('Add sends set_class_plan for that day; only this class’s published activities, not already on it', async () => {
        renderPage();
        const card = await screen.findByRole('listitem', { name: 'Tue 17 Nov' });
        const select = within(card).getByLabelText('Add an activity on Tue 17 Nov') as HTMLSelectElement;
        expect([...select.options].map((o) => o.text)).toEqual(['Add activity…', 'Unit rates', 'Graphs', 'Decimals']);
        const monday = screen.getByRole('listitem', { name: 'Mon 16 Nov' });
        const mondaySelect = within(monday).getByLabelText('Add an activity on Mon 16 Nov') as HTMLSelectElement;
        // Unit rates and Graphs are already on Monday: only Decimals is left.
        expect([...mondaySelect.options].map((o) => o.text)).toEqual(['Add activity…', 'Decimals']);
        fireEvent.change(select, { target: { value: 'a2' } });
        fireEvent.click(within(card).getByRole('button', { name: 'Add' }));
        await waitFor(() =>
            expect(h.rpc).toHaveBeenCalledWith(CLASS_PLAN_RPC.set, {
                p_class_id: 'c1',
                p_on_date: '2026-11-17',
                p_activity_id: 'a2',
                p_on: true,
            }),
        );
    });

    it('up / down send the whole day’s new order; Remove and Move send their own RPCs', async () => {
        renderPage();
        await screen.findByRole('listitem', { name: 'Mon 16 Nov' });
        fireEvent.click(screen.getByRole('button', { name: 'Move Unit rates down' }));
        await waitFor(() =>
            expect(h.rpc).toHaveBeenCalledWith(CLASS_PLAN_RPC.reorder, {
                p_class_id: 'c1',
                p_on_date: '2026-11-16',
                p_activity_ids: ['a2', 'a1'],
            }),
        );
        fireEvent.click(screen.getByRole('button', { name: 'Remove Graphs' }));
        await waitFor(() =>
            expect(h.rpc).toHaveBeenCalledWith(CLASS_PLAN_RPC.set, {
                p_class_id: 'c1',
                p_on_date: '2026-11-16',
                p_activity_id: 'a2',
                p_on: false,
            }),
        );
        fireEvent.click(screen.getByRole('button', { name: 'Move Unit rates to another day' }));
        fireEvent.change(screen.getByLabelText('Move Unit rates to'), { target: { value: '2026-11-18' } });
        fireEvent.click(screen.getByRole('button', { name: 'Move' }));
        await waitFor(() =>
            expect(h.rpc).toHaveBeenCalledWith(CLASS_PLAN_RPC.move, {
                p_class_id: 'c1',
                p_from_date: '2026-11-16',
                p_activity_id: 'a1',
                p_to_date: '2026-11-18',
            }),
        );
    });

    it('a refusal is named, and the page re-reads what the server holds', async () => {
        renderPage();
        const card = await screen.findByRole('listitem', { name: 'Tue 17 Nov' });
        h.rpc.mockImplementation(async (name: string) =>
            name === CLASS_PLAN_RPC.set ? { data: null, error: { message: 'day_full' } } : { data: h.plan, error: null },
        );
        const reads = h.rpc.mock.calls.filter((c) => c[0] === CLASS_PLAN_RPC.read).length;
        fireEvent.change(within(card).getByLabelText('Add an activity on Tue 17 Nov'), { target: { value: 'a1' } });
        fireEvent.click(within(card).getByRole('button', { name: 'Add' }));
        expect((await screen.findByRole('alert')).textContent).toMatch(/6 activities at most/);
        expect(h.rpc.mock.calls.filter((c) => c[0] === CLASS_PLAN_RPC.read).length).toBeGreaterThan(reads);
    });

    it('an activity no longer available is struck through, not counted, and removable', async () => {
        h.plan.days[0]!.activities = [act('a1', 'Unit rates', 30, 1, false)];
        renderPage();
        const card = await screen.findByRole('listitem', { name: 'Mon 16 Nov' });
        expect(within(card).getByText('no longer available')).toBeTruthy();
        expect(within(card).queryByText(/About/)).toBeNull();
        expect(within(card).getByRole('button', { name: 'Remove Unit rates' })).toBeTruthy();
    });
});

describe('the Plan page: carry on and due dates (PP-2, PP-10)', () => {
    it('Carry on today puts last time’s activity on the class’s today', async () => {
        renderPage();
        fireEvent.click(await screen.findByRole('button', { name: 'Carry on Decimals today' }));
        await waitFor(() =>
            expect(h.rpc).toHaveBeenCalledWith(CLASS_PLAN_RPC.set, {
                p_class_id: 'c1',
                p_on_date: TODAY,
                p_activity_id: 'a9',
                p_on: true,
            }),
        );
    });

    it('an activity already on today is not offered again', async () => {
        h.plan.days.push({ on_date: TODAY, activities: [act('a9', 'Decimals', 25)], hook_ids: [] });
        renderPage();
        await screen.findByText('on today');
        expect(screen.queryByRole('button', { name: 'Carry on Decimals today' })).toBeNull();
    });

    it('Make it due this day sets that date; a due date already set is shown, not offered', async () => {
        renderPage();
        const card = await screen.findByRole('listitem', { name: 'Mon 16 Nov' });
        expect(within(card).getByText('Due Fri 20 Nov')).toBeTruthy(); // Graphs
        fireEvent.click(within(card).getByRole('button', { name: 'Make Unit rates due this day' }));
        await waitFor(() =>
            expect(h.rpc).toHaveBeenCalledWith('set_class_activity_due', {
                p_class_id: 'c1',
                p_activity_id: 'a1',
                p_due_on: '2026-11-16',
            }),
        );
        // The row then reads the class's due date, not the button (bound to RENDER).
        expect(await within(card).findByText('Due Mon 16 Nov')).toBeTruthy();
        expect(within(card).queryByRole('button', { name: 'Make Unit rates due this day' })).toBeNull();
    });
});

describe('the Plan page: a day’s hook (PP-7)', () => {
    const POOL = {
        activityChains: { a1: 'chain.rates' },
        chains: {
            'chain.rates': [
                { id: 'hook.r.1', connects_to: [], prompt: 'Heard already last week', note: '' },
                { id: 'hook.r.2', connects_to: [], prompt: 'Which deal is better?', note: '' },
                { id: 'hook.r.3', connects_to: [], prompt: 'Planned for Thursday', note: '' },
            ],
        },
    };

    it('offers the unit’s pool, unused first; a hook already heard is not offered; picking dates it to that day', async () => {
        hk.fetch.mockResolvedValue(POOL);
        hk.marks.mockResolvedValue([
            { hook_id: 'hook.r.1', used_on: '2026-11-05' },
            { hook_id: 'hook.r.3', used_on: '2026-11-19' },
        ]);
        renderPage();
        const card = await screen.findByRole('listitem', { name: 'Mon 16 Nov' });
        const select = (await within(card).findByLabelText('Choose a hook for Mon 16 Nov')) as HTMLSelectElement;
        expect([...select.options].map((o) => o.text)).toEqual([
            'Hook: choose…',
            'Which deal is better?',
            'Heard already last week (used Thu 5 Nov)',
            'Planned for Thursday (dated Thu 19 Nov: moves it here)',
        ]);
        // A heard hook is listed so its absence is explained, but can't be chosen.
        expect(select.options[2]!.disabled).toBe(true);
        expect(select.options[3]!.disabled).toBe(false);
        fireEvent.change(select, { target: { value: 'hook.r.2' } });
        fireEvent.click(within(card).getByRole('button', { name: 'Use' }));
        await waitFor(() => expect(hk.mark).toHaveBeenCalledWith('c1', 'hook.r.2', '2026-11-16', 't1'));
    });

    it('a day with no chained activity offers no hook', async () => {
        hk.fetch.mockResolvedValue(POOL);
        renderPage();
        const tue = await screen.findByRole('listitem', { name: 'Tue 17 Nov' });
        expect(within(tue).queryByLabelText('Choose a hook for Tue 17 Nov')).toBeNull();
    });

    it('a dated hook shows by name with "Not used"; a stray one and a second one warn', async () => {
        hk.fetch.mockResolvedValue(POOL);
        h.plan.days[0]!.hook_ids = ['hook.r.2'];
        h.plan.days.push({ on_date: '2026-11-17', activities: [act('a2', 'Graphs', 10)], hook_ids: ['hook.r.3', 'hook.r.2'] });
        renderPage();
        const mon = await screen.findByRole('listitem', { name: 'Mon 16 Nov' });
        expect(await within(mon).findByText('Which deal is better?')).toBeTruthy();
        fireEvent.click(within(mon).getByRole('button', { name: 'Not used: Which deal is better?' }));
        await waitFor(() => expect(hk.unmark).toHaveBeenCalledWith('c1', 'hook.r.2'));
        const tue = screen.getByRole('listitem', { name: 'Tue 17 Nov' });
        expect(within(tue).getAllByText('No activity from this unit on this day.')).toHaveLength(2);
        expect(within(tue).getByText(/Two hooks on one day/)).toBeTruthy();
        // The total counts the hook block once a hook is dated (2–3 min).
        expect(within(mon).getByText(/About 37–38 min/)).toBeTruthy();
    });
});

describe('the Plan page: windows and limits', () => {
    const reads = () => h.rpc.mock.calls.filter((c) => c[0] === CLASS_PLAN_RPC.read).map((c) => c[1]);

    it('reads a window around the browser, then one starting at the class’s today', async () => {
        renderPage();
        await screen.findByRole('heading', { name: 'Today · Fri 13 Nov' });
        const last = reads().at(-1) as { p_from: string; p_to: string };
        expect(last.p_from).toBe(TODAY);
        expect(last.p_to > addDays(TODAY, 13)).toBe(true); // ten school days fit
    });

    it('Go to ignores an incomplete or out-of-range date and loads a valid one', async () => {
        renderPage();
        await screen.findByRole('heading', { name: 'Today · Fri 13 Nov' });
        const input = screen.getByLabelText('Go to');
        const before = reads().length;
        fireEvent.change(input, { target: { value: '2026-11-01' } }); // before today
        fireEvent.change(input, { target: { value: '2027-06-01' } }); // past the limit
        expect(reads().length).toBe(before);
        fireEvent.change(input, { target: { value: '2026-12-01' } });
        await waitFor(() => expect((reads().at(-1) as { p_from: string }).p_from).toBe('2026-12-01'));
    });

    it('a day past the limit shows its rows (removable) but no Add', async () => {
        h.plan.limit = '2026-11-16';
        h.plan.days.push({ on_date: '2026-11-17', activities: [act('a1', 'Unit rates', 30)], hook_ids: [] });
        renderPage();
        const tue = await screen.findByRole('listitem', { name: 'Tue 17 Nov' });
        expect(within(tue).queryByRole('button', { name: 'Add' })).toBeNull();
        expect(within(tue).getByRole('button', { name: 'Remove Unit rates' })).toBeTruthy();
        expect(within(screen.getByRole('listitem', { name: 'Mon 16 Nov' })).getByRole('button', { name: 'Add' })).toBeTruthy();
    });

    it('a weekend today still has a card', async () => {
        h.plan.today = '2026-11-14';
        renderPage();
        expect(await screen.findByRole('heading', { name: 'Today · Sat 14 Nov' })).toBeTruthy();
    });

    it('reorder sends unavailable rows too (the server wants the whole day)', async () => {
        h.plan.days[0]!.activities = [act('a1', 'Unit rates', 30, 1), act('a5', 'Gone', null, 2, false), act('a2', 'Graphs', 10, 3)];
        renderPage();
        await screen.findByRole('listitem', { name: 'Mon 16 Nov' });
        fireEvent.click(screen.getByRole('button', { name: 'Move Unit rates down' }));
        await waitFor(() =>
            expect(h.rpc).toHaveBeenCalledWith(CLASS_PLAN_RPC.reorder, {
                p_class_id: 'c1',
                p_on_date: '2026-11-16',
                p_activity_ids: ['a5', 'a1', 'a2'],
            }),
        );
    });
});

describe('classPlan helpers', () => {
    it('dates: UTC arithmetic, labels, school days with planned weekends kept', () => {
        expect(addDays('2026-11-13', 3)).toBe('2026-11-16');
        expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
        expect(dayLabel('2026-11-17')).toBe('Tue 17 Nov');
        expect(planDates('2026-11-13', 3, new Set())).toEqual(['2026-11-13', '2026-11-16', '2026-11-17']);
        expect(planDates('2026-11-13', 2, new Set(['2026-11-15']))).toEqual(['2026-11-13', '2026-11-15', '2026-11-16']);
    });

    it('the total: sprint, hook, each activity and its practice; unset named', () => {
        const shape = { ...DEFAULT_SHAPE, sprintOn: true, mixedOn: true, itemsPerSession: 6 };
        const t = dayTotal({ activities: [act('a', 'A', 30), act('b', 'B', null, 2)], hook_ids: ['hook.x'] }, shape);
        // 5 + (2–3) + 30 + (6–9) + (6–9)
        expect(t).toEqual({ low: 49, high: 56, unset: ['B'] });
        expect(totalLine(t)).toBe('About 49–56 min + B (time not set)');
        expect(totalLine({ low: 0, high: 0, unset: [] })).toBeNull();
        expect(totalLine({ low: 0, high: 0, unset: ['X'] })).toBe('X (time not set)');
    });

    it('the shape comes from the mirrored period_shapes; missing reads fall back, never invent', () => {
        expect(shapeFrom(null, null)).toEqual(DEFAULT_SHAPE);
        const s = shapeFrom(
            { on: true },
            {
                on_at: '2026-11-01',
                items_per_session: 8,
                default_items: 6,
                seconds_per_item: [45, 75],
                period_shapes: { lengths: { 50: [{ kind: 'fluency', minutes: [4, 6] }, { kind: 'hook', minutes: [1, 2] }] } },
            },
        );
        // Sprint and practice use the student list's numbers (5; 60–90 s), never
        // the mirrored copies, so the plan and the student list agree.
        expect(s).toEqual({ sprintOn: true, sprint: [5, 5], mixedOn: true, itemsPerSession: 8, secondsPerItem: [60, 90], hook: [1, 2] });
    });

    it('names each refusal', () => {
        expect(planErrorMessage(new Error('past_day'))).toMatch(/read-only/);
        expect(planErrorMessage(new Error('too_far'))).toMatch(/end of the school year/);
        expect(planErrorMessage(new Error('today_full'))).toMatch(/at most/);
        expect(planErrorMessage(new Error('boom'))).toMatch(/Check your connection/);
    });
});

// ---- review periods (0091/0092; review-period.md RV-2, RV-7, RV-10, RV-14) ------

describe('a review on a day', () => {
    const previewOn = (capacity: number) => ({
        review_on: true,
        capacity,
        students: 28,
        thin: 12,
        empty: 0,
        chains: [{ chain_id: 'chain.algebra.manipulation', activities: 4 }, { chain_id: 'chain.number.integers', activities: 3 }],
    });
    const withReviews = (preview: unknown) => {
        h.plan.days.push({ on_date: '2026-11-18', activities: [], hook_ids: [], review: { focus_chains: ['chain.number.integers'], is_double: false } });
        h.rpc.mockImplementation(async (name: string, args?: { p_is_double?: boolean }) => {
            if (name === 'review_preview') {
                return { data: preview === 'on' ? previewOn(args?.p_is_double ? 36 : 33) : preview, error: null };
            }
            if (name === 'set_class_review') return { data: {}, error: null };
            return { data: h.plan, error: null };
        });
    };

    it('a day with no review offers one; it sends set_class_review for that day', async () => {
        withReviews('on');
        renderPage();
        const card = await screen.findByRole('listitem', { name: 'Tue 17 Nov' });
        fireEvent.click(within(card).getByRole('button', { name: 'Make this a review day' }));
        await waitFor(() =>
            expect(h.rpc).toHaveBeenCalledWith('set_class_review', {
                p_class_id: 'c1', p_on_date: '2026-11-17', p_on: true, p_focus_chains: [], p_is_double: false,
            }),
        );
    });

    it('a review shows its estimate, its units (ticked as stored), and sends each change', async () => {
        withReviews('on');
        renderPage();
        const card = await screen.findByRole('listitem', { name: 'Wed 18 Nov' });
        const box = await waitFor(() => {
            const b = card.querySelector('[data-day-review]') as HTMLElement | null;
            expect(b?.querySelector('[data-review-line]')?.textContent).toBe(
                'About 33 questions · fewer for 12 of 28 students (not much learned yet)',
            );
            return b!;
        });
        const integers = within(box).getByLabelText('Number integers') as HTMLInputElement;
        const algebra = within(box).getByLabelText('Algebra manipulation') as HTMLInputElement;
        expect(integers.checked).toBe(true);
        expect(algebra.checked).toBe(false);
        fireEvent.click(algebra);
        await waitFor(() =>
            expect(h.rpc).toHaveBeenCalledWith('set_class_review', {
                p_class_id: 'c1', p_on_date: '2026-11-18', p_on: true,
                p_focus_chains: ['chain.algebra.manipulation', 'chain.number.integers'], p_is_double: false,
            }),
        );
        fireEvent.click(within(box).getByLabelText('Double period'));
        await waitFor(() =>
            expect(h.rpc).toHaveBeenCalledWith('set_class_review', {
                p_class_id: 'c1', p_on_date: '2026-11-18', p_on: true,
                p_focus_chains: ['chain.number.integers'], p_is_double: true,
            }),
        );
        fireEvent.click(within(box).getByRole('button', { name: 'Remove review' }));
        await waitFor(() =>
            expect(h.rpc).toHaveBeenCalledWith('set_class_review', {
                p_class_id: 'c1', p_on_date: '2026-11-18', p_on: false, p_focus_chains: [], p_is_double: false,
            }),
        );
    });

    it('the estimate is read only for days that hold a review, for that day and its double tick', async () => {
        withReviews('on');
        renderPage();
        await screen.findByRole('listitem', { name: 'Wed 18 Nov' });
        await waitFor(() => expect(h.rpc).toHaveBeenCalledWith('review_preview', expect.anything()));
        const calls = h.rpc.mock.calls.filter(([n]) => n === 'review_preview').map(([, a]) => a);
        expect(calls).toEqual([{ p_class_id: 'c1', p_is_double: false, p_on_date: '2026-11-18' }]);
    });

    it('a stored unit the class no longer lists stays visible, so it can be unticked', async () => {
        withReviews({ review_on: true, capacity: 33, students: 1, thin: 0, empty: 0, chains: [] });
        renderPage();
        const card = await screen.findByRole('listitem', { name: 'Wed 18 Nov' });
        const integers = (await within(card).findByLabelText('Number integers')) as HTMLInputElement;
        expect(integers.checked).toBe(true);
        fireEvent.click(integers);
        await waitFor(() =>
            expect(h.rpc).toHaveBeenCalledWith('set_class_review', {
                p_class_id: 'c1', p_on_date: '2026-11-18', p_on: true, p_focus_chains: [], p_is_double: false,
            }),
        );
    });

    it('before the review settings are imported, a review says it changes nothing yet', async () => {
        withReviews({ review_on: false, chains: [] });
        renderPage();
        const card = await screen.findByRole('listitem', { name: 'Wed 18 Nov' });
        await waitFor(() =>
            expect(card.querySelector('[data-review-line]')?.textContent).toMatch(
                /start once the curriculum’s review settings are imported/,
            ),
        );
    });

    it('a failed estimate leaves the line out; the review still shows and can be removed', async () => {
        withReviews('on');
        const base = h.rpc.getMockImplementation()!;
        h.rpc.mockImplementation(async (name: string, args?: unknown) =>
            name === 'review_preview' ? { data: null, error: { message: 'boom' } } : base(name, args as never),
        );
        renderPage();
        const card = await screen.findByRole('listitem', { name: 'Wed 18 Nov' });
        const box = card.querySelector('[data-day-review]') as HTMLElement;
        expect(box).toBeTruthy();
        expect(box.querySelector('[data-review-line]')).toBeNull();
        expect(within(box).getByRole('button', { name: 'Remove review' })).toBeTruthy();
    });
});

describe('review helpers', () => {
    it('chainName reads a chain id aloud', async () => {
        const { chainName } = await import('../lib/classPlan');
        expect(chainName('chain.algebra.manipulation')).toBe('Algebra manipulation');
        expect(chainName('chain.geom.triangles-polygons')).toBe('Geom triangles polygons');
    });

    it('reviewLine: off, everyone enough, some short, nobody started', async () => {
        const { reviewLine } = await import('../lib/classPlan');
        expect(reviewLine(null)).toBeNull();
        expect(reviewLine({ review_on: false, chains: [] })).toMatch(/settings are imported/);
        const on = { review_on: true as const, capacity: 30, students: 20, thin: 0, empty: 0, chains: [] };
        expect(reviewLine(on)).toBe('About 30 questions · enough for every student');
        expect(reviewLine({ ...on, thin: 5 })).toBe('About 30 questions · fewer for 5 of 20 students (not much learned yet)');
        expect(reviewLine({ ...on, thin: 20, empty: 20 })).toBe('About 30 questions · no student has anything to review yet');
    });
});
