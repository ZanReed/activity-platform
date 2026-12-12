// @vitest-environment jsdom
// =============================================================================
// StudentLessons.test.tsx — what a student sees of a class's lesson list (0128,
// NL-3…NL-7, NL-10): the list page, Home's one row, and the tracker's line.
// Bound to rendered output and to what is sent; the rules are verify-0128's.
// =============================================================================

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { MY_LESSONS_RPC } from '../lib/myLessonsRpc';
import type { MyClassLessons, MyLesson, NextLesson } from '../lib/myLessons';
import type { ActivityProgress, StudentClassActivity } from '../lib/classActivities';

const h = vi.hoisted(() => ({ rpc: vi.fn(), tracker: vi.fn(), rows: [] as unknown[], progress: [] as unknown[] }));
vi.mock('../lib/supabase', () => ({ supabase: { rpc: h.rpc } }));
vi.mock('../lib/clientErrors', () => ({}));
vi.mock('../lib/SessionContext', () => ({
    useSession: () => ({
        session: { user: { id: 'stu-1', email: 'stu@school.org', user_metadata: {} } },
        loading: false, role: 'student', roleStatus: 'ready', retryRole: vi.fn(),
    }),
}));
vi.mock('../lib/studentAuth', () => ({ signOutEverything: vi.fn(), watchIdleSignOut: () => ({ stop: () => {} }) }));
vi.mock('../lib/classes', () => ({
    listMyClasses: async () => [{ classId: 'c1', name: '11NUM', joinedAt: '2026-09-01T00:00:00Z', factsCode: null }],
}));
vi.mock('../lib/classActivities', async (orig) => ({
    ...(await orig<typeof import('../lib/classActivities')>()),
    listClassActivities: async () => h.rows,
    listMyActivityProgress: async () => h.progress,
}));
vi.mock('../lib/unitTracker', async (orig) => ({
    ...(await orig<typeof import('../lib/unitTracker')>()),
    fetchMyTracker: h.tracker,
}));

import StudentLessons from '../routes/StudentLessons';
import Home from '../routes/Home';
import { StudentTracker } from '../routes/UnitTracker';

const lesson = (id: string, over: Partial<MyLesson> = {}): MyLesson => ({
    id, label: id, title: `Lesson ${id}`, source_line: null, check_in: false, state: 'open', ticked: false, can_tick: false, activities: [], ...over,
});
const listed: MyClassLessons = {
    class_name: '11NUM',
    next_id: '2',
    lessons: [
        lesson('1', { state: 'done', activities: [{ activity_id: 'a1', title: 'Decimals' }] }),
        lesson('2', { can_tick: true, source_line: 'Workbook p19' }),
        lesson('3', { activities: [{ activity_id: 'a3', title: 'Rounding' }] }),
    ],
};
const act = (id: string, title: string, dueOn: string | null = null): StudentClassActivity => ({
    classId: 'c1', activityId: id, title, addedAt: '2026-11-01T00:00:00Z', dueOn, classToday: '2026-11-13',
});
const prog = (activityId: string, checked: number): ActivityProgress => ({
    activityId, sectionsTotal: 2, sectionsChecked: checked, earlierChecked: false, earlierDone: false, feedbackReleased: false,
});

let answers: Record<string, unknown>;
beforeEach(() => {
    answers = { [MY_LESSONS_RPC.myList]: listed, [MY_LESSONS_RPC.nextLessons]: [] };
    h.rows = [];
    h.progress = [];
    h.rpc.mockReset();
    h.rpc.mockImplementation(async (fn: string) =>
        answers[fn] instanceof Error ? { data: null, error: { message: (answers[fn] as Error).message } } : { data: answers[fn] ?? null, error: null },
    );
});
afterEach(cleanup);

const page = () =>
    render(
        <MemoryRouter initialEntries={['/lessons/c1']}>
            <Routes>
                <Route path="/lessons/:classId" element={<StudentLessons />} />
            </Routes>
        </MemoryRouter>,
    );
const items = async () => within(await screen.findByRole('list', { name: 'Lessons' })).getAllByRole('listitem').filter((li) => li.dataset.lessonState);

describe('the lesson list (NL-10)', () => {
    it('says Done, Next up or nothing, and every activity opens', async () => {
        page();
        const li = await items();
        expect(li[0]!.textContent).toContain('Done');
        expect(li[1]!.textContent).toContain('Next up');
        expect(li[1]!.getAttribute('aria-current')).toBe('step');
        expect(li[2]!.textContent).not.toMatch(/Done|Next up/);
        // NL-3: a later lesson is a live link, never locked.
        expect(within(li[2]!).getByRole('link', { name: /Rounding/ }).getAttribute('href')).toBe('/a/a3');
        expect(document.body.textContent).not.toMatch(/behind|late\b|locked/i);
    });

    it('offers the tick only where there is nothing to open, and sends it', async () => {
        page();
        const li = await items();
        expect(within(li[0]!).queryByRole('button')).toBeNull();
        expect(within(li[2]!).queryByRole('button')).toBeNull();
        answers[MY_LESSONS_RPC.tick] = { ...listed, next_id: '3', lessons: [listed.lessons[0], lesson('2', { can_tick: true, ticked: true, state: 'done' }), listed.lessons[2]] };
        fireEvent.click(within(li[1]!).getByRole('button', { name: /I’ve done this: 2/ }));
        await screen.findByRole('button', { name: /Undo/ });
        expect(h.rpc).toHaveBeenCalledWith(MY_LESSONS_RPC.tick, { p_lesson_id: '2', p_on: true });
        expect((await items())[2]!.textContent).toContain('Next up');
    });

    it('a failed tick says so and keeps the list', async () => {
        page();
        const li = await items();
        answers[MY_LESSONS_RPC.tick] = new Error('offline');
        fireEvent.click(within(li[1]!).getByRole('button'));
        expect((await screen.findByRole('alert')).textContent).toContain('didn’t save');
        expect(await items()).toHaveLength(3);
    });

    it('a refused tick shows the list as it is now, not “Try again”', async () => {
        page();
        const li = await items();
        answers[MY_LESSONS_RPC.tick] = new Error('has_activities');
        answers[MY_LESSONS_RPC.myList] = { ...listed, lessons: [listed.lessons[0], lesson('2', { activities: [{ activity_id: 'a5', title: 'Added since' }] })] };
        fireEvent.click(within(li[1]!).getByRole('button'));
        expect(await screen.findByRole('link', { name: /Added since/ })).toBeTruthy();
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('a check-in waits for the teacher, in words for each state (NL-6, NL-7)', async () => {
        answers[MY_LESSONS_RPC.myList] = {
            ...listed,
            next_id: 'MC1',
            lessons: [lesson('MC1', { check_in: true, state: 'ready' }), lesson('MC2', { check_in: true, state: 'not_yet' })],
        };
        page();
        const li = await items();
        expect(li[0]!.textContent).toContain('Check in with your teacher');
        expect(li[1]!.textContent).toContain('Your teacher wants to go over this with you');
    });

    it('a class they are not in is refused plainly', async () => {
        answers[MY_LESSONS_RPC.myList] = new Error('Not available');
        page();
        expect(await screen.findByText('This page isn’t available.')).toBeTruthy();
    });
});

describe('Home with a lesson list (NL-10)', () => {
    const home = () => render(<MemoryRouter><Home /></MemoryRouter>);
    const next = (n: Partial<NextLesson> = {}): NextLesson[] => [
        { class_id: 'c1', next: { id: '6', label: '6', title: 'Rounding', state: 'open' }, activity_ids: ['a1', 'a2'], ...n },
    ];
    beforeEach(() => {
        h.rows = [act('a1', 'In a lesson'), act('a2', 'In a lesson, due', '2026-11-17'), act('a9', 'Not in a lesson')];
        h.progress = [prog('a1', 0), prog('a2', 0), prog('a9', 0)];
    });

    it('shows one row, and lists only what the lessons do not hold', async () => {
        answers[MY_LESSONS_RPC.nextLessons] = next();
        home();
        const row = await screen.findByRole('link', { name: /Next up: 6 · Rounding/ });
        expect(row.getAttribute('href')).toBe('/lessons/c1');
        expect(screen.getByRole('link', { name: /Not in a lesson/ })).toBeTruthy();
        expect(screen.queryByText('In a lesson')).toBeNull();
        // Due and unfinished work is never hidden from Home.
        expect(screen.getByRole('link', { name: /In a lesson, due/ }).textContent).toContain('Due');
    });

    it('due work leaves Home once it is finished', async () => {
        h.progress = [prog('a1', 0), prog('a2', 2), prog('a9', 0)];
        answers[MY_LESSONS_RPC.nextLessons] = next();
        home();
        await screen.findByRole('link', { name: /Next up/ });
        await waitFor(() => expect(screen.queryByText('In a lesson, due')).toBeNull());
    });

    it('feedback ready stays on Home, and shows on the list (a finished lesson activity)', async () => {
        h.progress = [{ ...prog('a1', 2), feedbackReleased: true }, prog('a2', 0), prog('a9', 0)];
        answers[MY_LESSONS_RPC.nextLessons] = next();
        home();
        expect((await screen.findByRole('link', { name: /Feedback ready/ })).textContent).toContain('In a lesson');
        cleanup();
        page();
        expect((await items())[0]!.textContent).toContain('Decimals');
        await waitFor(() => expect(screen.getByRole('link', { name: /Decimals/ }).textContent).toContain('Feedback ready'));
    });

    it('Hide done is offered only when Home itself has finished work', async () => {
        h.progress = [prog('a1', 2), prog('a2', 2), prog('a9', 0)];
        answers[MY_LESSONS_RPC.nextLessons] = next();
        home();
        await screen.findByRole('link', { name: /Next up/ });
        await screen.findByText(/Not started/);
        expect(screen.queryByRole('button', { name: 'Hide done' })).toBeNull();
    });

    it('points a waiting student at the teacher, and says when all are done', async () => {
        answers[MY_LESSONS_RPC.nextLessons] = next({ next: { id: 'm', label: 'MC1', title: 'Number check', state: 'ready' } });
        home();
        await screen.findByRole('link', { name: /Check in with your teacher: MC1 · Number check/ });
        cleanup();
        answers[MY_LESSONS_RPC.nextLessons] = next({ next: null });
        home();
        await screen.findByRole('link', { name: /All lessons done/ });
    });

    it('a failed read leaves Home listing everything, as before', async () => {
        answers[MY_LESSONS_RPC.nextLessons] = new Error('no such function');
        home();
        for (const t of ['In a lesson', 'In a lesson, due', 'Not in a lesson']) expect(await screen.findByText(t)).toBeTruthy();
        expect(document.querySelector('[data-next-lesson]')).toBeNull();
    });
});

describe('the unit tracker’s line (NL-10)', () => {
    const tracker = () =>
        render(
            <MemoryRouter initialEntries={['/progress/c1']}>
                <Routes>
                    <Route path="/progress/:classId" element={<StudentTracker />} />
                </Routes>
            </MemoryRouter>,
        );
    beforeEach(() => h.tracker.mockResolvedValue([{ unit: 'Number', rows: [], next: { kind: 'up_next', activity_id: 'x', title: 'Unit rate' } }]));

    it('goes away for a class with a list, and stays for one without', async () => {
        answers[MY_LESSONS_RPC.nextLessons] = [{ class_id: 'c1', next: null, activity_ids: [] }];
        tracker();
        await screen.findByText('Number');
        await waitFor(() => expect(h.rpc).toHaveBeenCalledWith(MY_LESSONS_RPC.nextLessons, undefined));
        await new Promise((r) => setTimeout(r, 0));
        expect(screen.queryByText('Next up: Unit rate')).toBeNull();
        cleanup();
        answers[MY_LESSONS_RPC.nextLessons] = [{ class_id: 'other', next: null, activity_ids: [] }];
        tracker();
        await screen.findByText('Next up: Unit rate');
    });
});
