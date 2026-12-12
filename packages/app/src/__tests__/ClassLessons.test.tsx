// @vitest-environment jsdom
// =============================================================================
// ClassLessons.test.tsx — the teacher's Lessons page (0128, NL-1, NL-2, NL-5,
// NL-7). Bound to what is SENT and what is RENDERED; the server's rules are
// verify-0128's.
// =============================================================================

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { CLASS_LESSONS_RPC as RPC } from '../lib/classLessonsRpc';
import { CHECK_IN_POLL_MS } from '../lessons/CheckIns';
import { draftProblem, finishedWords, parseLessonPaste, type ClassCheckIns, type ClassLesson } from '../lib/classLessons';

const h = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('../lib/supabase', () => ({ supabase: { rpc: h.rpc } }));
vi.mock('../lib/clientErrors', () => ({}));
vi.mock('../components/ArchivedClassGate', () => ({ default: ({ children }: { children: unknown }) => children }));
vi.mock('../components/TeacherNav', () => ({ TeacherNav: () => null }));
vi.mock('../lib/classes', () => ({ listClasses: async () => [{ id: 'c1', name: '11NUM' }, { id: 'c2', name: '11NUB' }] }));
vi.mock('../lib/classActivities', () => ({
    listTeacherClassActivities: async () => [{ classId: 'c1', activityId: 'a1', title: 'Decimals', published: true }],
    listPublishedActivities: async () => [
        { id: 'a1', title: 'Decimals' },
        { id: 'a2', title: 'Rounding' },
    ],
}));

import ClassLessonsPage, { countLine } from '../routes/ClassLessons';
import { forgetLoads } from '../lib/useLoad';

const lesson = (id: string, over: Partial<ClassLesson> = {}): ClassLesson => ({
    id, label: id, title: `Lesson ${id}`, source_line: null, check_in: false, done: 0, ticked: 0, marks: 0, activities: [], ...over,
});
const TWO = { students: 28, lessons: [lesson('1'), lesson('2')] };
let answers: Record<string, unknown>;
const sent = (fn: string) => h.rpc.mock.calls.filter((c) => c[0] === fn).map((c) => c[1]);

beforeEach(() => {
    localStorage.clear();
    forgetLoads();
    answers = { [RPC.list]: TWO, [RPC.checkIns]: { lessons: [], rows: [] } };
    h.rpc.mockReset();
    h.rpc.mockImplementation(async (fn: string, args: { p_class_id?: string }) => {
        const a = answers[`${fn}:${args?.p_class_id}`] ?? answers[fn];
        return a instanceof Error ? { data: null, error: { message: a.message } } : { data: a ?? null, error: null };
    });
});
afterEach(cleanup);
const page = () =>
    render(
        <MemoryRouter initialEntries={['/classes/c1/lessons']}>
            <Routes>
                <Route path="/classes/:classId/lessons" element={<ClassLessonsPage />} />
            </Routes>
        </MemoryRouter>,
    );

describe('reading a pasted list (NL-2)', () => {
    const read = (line: string) => {
        const { label, title, source_line } = parseLessonPaste(line)[0]!;
        return [label, title, source_line];
    };
    it.each([
        ['9 Fractions + − × ÷ | Workbook p19', ['9', 'Fractions + − × ÷', 'Workbook p19']],
        ['MC1: Number check', ['MC1', 'Number check', '']],
        ['12a. Ratio', ['12a', 'Ratio', '']],
        ['3 - Ordering decimals', ['3', 'Ordering decimals', '']],
        ['3D shapes', ['', '3D shapes', '']],
        ['Rounding', ['', 'Rounding', '']],
        ['0\tPlace value\tBoard\tp4', ['0', 'Place value', 'Board · p4']],
        ['\tWarm up', ['', 'Warm up', '']],
    ])('%s', (line, out) => expect(read(line)).toEqual(out));
    it('skips blank lines, and names a line that can’t be added', () => {
        expect(parseLessonPaste('1 One\r\n\r\n2 Two\n')).toHaveLength(2);
        expect(draftProblem(parseLessonPaste('5\t')[0]!)).toBe('needs a title');
        expect(draftProblem({ label: '1', title: 'x'.repeat(121), source_line: '', check_in: false })).toMatch(/over 120/);
    });
});

describe('the counts (NL-5)', () => {
    it('never calls a tick done', () => {
        const a = [{ activity_id: 'a', title: 'A', available: true }];
        expect(countLine({ done: 12, ticked: 0, check_in: false, activities: a }, 28)).toBe('12 of 28 done');
        expect(countLine({ done: 12, ticked: 3, check_in: false, activities: a }, 28)).toBe('12 of 28 done · 3 ticked');
        expect(countLine({ done: 0, ticked: 9, check_in: false, activities: [] }, 28)).toBe('9 of 28 ticked');
        expect(countLine({ done: 4, ticked: 0, check_in: true, activities: a }, 28)).toBe('4 of 28 checked in');
    });
});

describe('the list', () => {
    it('reorders by sending the whole order, and shows what comes back', async () => {
        page();
        answers[RPC.reorderList] = { students: 28, lessons: [lesson('2'), lesson('1')] };
        fireEvent.click(await screen.findByRole('button', { name: 'Move down: 1 · Lesson 1' }));
        await waitFor(() => expect(sent(RPC.reorderList)).toEqual([{ p_class_id: 'c1', p_lesson_ids: ['2', '1'] }]));
        await waitFor(() =>
            expect(within(screen.getByRole('list', { name: 'Lessons' })).getAllByRole('heading').map((x) => x.textContent)).toEqual(['2 · Lesson 2', '1 · Lesson 1']),
        );
    });

    it('says before adding that a new activity joins the class; one already there does not', async () => {
        page();
        const pick = await screen.findByLabelText('Add an activity to 1 · Lesson 1');
        await within(pick).findByRole('option', { name: 'Rounding' });
        await waitFor(() => expect(within(pick).getByRole('group', { name: 'In this class' }).textContent).toBe('Decimals'));
        fireEvent.change(pick, { target: { value: 'a1' } });
        expect(screen.queryByText(/also adds it to the class/)).toBeNull();
        fireEvent.change(pick, { target: { value: 'a2' } });
        expect(screen.getByText(/also adds it to the class/)).toBeTruthy();
        answers[RPC.setActivities] = TWO;
        fireEvent.click(screen.getByRole('button', { name: 'Add to 1 · Lesson 1' }));
        await waitFor(() => expect(sent(RPC.setActivities)).toEqual([{ p_lesson_id: '1', p_activity_ids: ['a2'] }]));
    });

    it('edits a lesson, check-in included', async () => {
        page();
        fireEvent.click(await screen.findByRole('button', { name: 'Edit: 1 · Lesson 1' }));
        const card = document.querySelector('[data-lesson="1"]') as HTMLElement;
        fireEvent.change(within(card).getByLabelText('Lesson name'), { target: { value: 'Fractions' } });
        fireEvent.click(within(card).getByRole('checkbox'));
        answers[RPC.update] = TWO;
        fireEvent.click(within(card).getByRole('button', { name: 'Save' }));
        await waitFor(() =>
            expect(sent(RPC.update)).toEqual([{ p_lesson_id: '1', p_label: '1', p_title: 'Fractions', p_source_line: '', p_check_in: true }]),
        );
    });

    it('asks before deleting, and names the student marks that go', async () => {
        answers[RPC.list] = { students: 28, lessons: [lesson('1', { marks: 3 })] };
        page();
        fireEvent.click(await screen.findByRole('button', { name: 'Delete: 1 · Lesson 1' }));
        const dialog = await screen.findByRole('alertdialog');
        expect(dialog.textContent).toContain('3 students’ ticks and check-ins');
        expect(sent(RPC.remove)).toEqual([]);
        answers[RPC.remove] = { students: 28, lessons: [] };
        fireEvent.click(within(dialog).getByRole('button', { name: 'Delete lesson' }));
        await waitFor(() => expect(sent(RPC.remove)).toEqual([{ p_lesson_id: '1' }]));
    });

    it('a refused write says why and shows the server’s list again', async () => {
        page();
        answers[RPC.reorderList] = new Error('reorder_mismatch');
        fireEvent.click(await screen.findByRole('button', { name: 'Move down: 1 · Lesson 1' }));
        expect((await screen.findByRole('alert')).textContent).toContain('changed somewhere else');
        await waitFor(() => expect(sent(RPC.list).length).toBe(2));
    });
});

describe('an empty list', () => {
    beforeEach(() => {
        answers[`${RPC.list}:c1`] = { students: 28, lessons: [] };
    });
    it('shows what a paste was read as, and adds it whole', async () => {
        page();
        fireEvent.change(await screen.findByLabelText(/One lesson per line/), { target: { value: '9 Fractions | p19\nMC1 Check' } });
        expect(screen.getByRole('table').textContent).toContain('Fractions');
        answers[RPC.add] = TWO;
        fireEvent.click(screen.getByRole('button', { name: 'Add 2 lessons' }));
        await waitFor(() =>
            expect(sent(RPC.add)).toEqual([
                { p_class_id: 'c1', p_lessons: [
                    { label: '9', title: 'Fractions', source_line: 'p19', check_in: false },
                    { label: 'MC1', title: 'Check', source_line: '', check_in: false },
                ] },
            ]),
        );
    });
    it('a copy says how many activities it adds to this class first', async () => {
        answers[`${RPC.list}:c2`] = { students: 1, lessons: [
            lesson('1', { activities: [{ activity_id: 'a1', title: 'Decimals', available: true }, { activity_id: 'a2', title: 'Rounding', available: true }] }),
            lesson('2', { activities: [{ activity_id: 'a2', title: 'Rounding', available: true }, { activity_id: 'a3', title: 'Hidden', available: false }] }),
        ] };
        page();
        const from = await screen.findByLabelText('Or copy from');
        await within(from).findByRole('option', { name: '11NUB' });
        fireEvent.change(from, { target: { value: 'c2' } });
        expect(await screen.findByText('This also adds 1 activity to this class, so students can see it.')).toBeTruthy();
        answers[RPC.copy] = TWO;
        fireEvent.click(screen.getByRole('button', { name: 'Copy 2 lessons' }));
        await waitFor(() => expect(sent(RPC.copy)).toEqual([{ p_from_class_id: 'c2', p_to_class_id: 'c1' }]));
    });
});

describe('ready to check in (NL-7)', () => {
    const row = (student_id: string, name: string, state: 'open' | 'ready' | 'not_yet' | 'done', ago: number | null) => ({
        lesson_id: 'm', student_id, name, state, finished_at: ago === null ? null : new Date(Date.now() - ago * 60_000).toISOString(),
    });
    const data: ClassCheckIns = {
        lessons: [{ id: 'm', label: 'MC1', title: 'Number check', activity_id: 'a1' }],
        rows: [row('s1', 'Aroha', 'ready', 5), row('s2', 'Ben', 'ready', 60), row('s3', 'Cara', 'not_yet', 90), row('s4', 'Dev', 'open', null)],
    };
    beforeEach(() => {
        answers[RPC.list] = { students: 4, lessons: [lesson('m', { check_in: true })] };
        answers[RPC.checkIns] = data;
        answers[RPC.setCheckIn] = { ...data, rows: [row('s1', 'Aroha', 'ready', 5), row('s2', 'Ben', 'done', 60), data.rows[2], data.rows[3]] };
    });

    it('lists who is waiting, longest first, with their answers', async () => {
        page();
        await screen.findByRole('heading', { name: 'Ready to check in (2)' });
        expect([...document.querySelectorAll('[data-ready]')].map((x) => (x as HTMLElement).dataset.ready)).toEqual(['s2', 's1']);
        expect(screen.getByText(/finished 1 h ago/)).toBeTruthy();
        expect(screen.getByRole('link', { name: /See answers: Ben/ }).getAttribute('href')).toBe('/classes/c1/progress/s2/a1');
    });

    it('Checked in and Not yet send the mark, and Undo clears it', async () => {
        page();
        fireEvent.click((await screen.findAllByRole('button', { name: /^Checked in: Ben/ }))[0]!);
        await screen.findByRole('heading', { name: 'Ready to check in (1)' });
        fireEvent.click(screen.getByRole('button', { name: /^Not yet: Aroha/ }));
        await waitFor(() => expect(sent(RPC.setCheckIn)).toHaveLength(2));
        await waitFor(() => expect((screen.getAllByRole('button', { name: /^Undo: Cara/ })[0] as HTMLButtonElement).disabled).toBe(false));
        fireEvent.click(screen.getAllByRole('button', { name: /^Undo: Cara/ })[0]!);
        await waitFor(() =>
            expect(sent(RPC.setCheckIn)).toEqual([
                { p_lesson_id: 'm', p_student_id: 's2', p_mark: 'checked_in' },
                { p_lesson_id: 'm', p_student_id: 's1', p_mark: 'not_yet' },
                { p_lesson_id: 'm', p_student_id: 's3', p_mark: null },
            ]),
        );
    });

    it('a student who did it on paper can be checked in', async () => {
        page();
        fireEvent.click(await screen.findByRole('button', { name: /^Checked in: Dev/, hidden: true }));
        await waitFor(() => expect(sent(RPC.setCheckIn)).toEqual([{ p_lesson_id: 'm', p_student_id: 's4', p_mark: 'checked_in' }]));
    });

    it('Hide names takes every name off the page, labels included', async () => {
        page();
        await screen.findByRole('heading', { name: 'Ready to check in (2)' });
        fireEvent.click(screen.getByRole('switch', { name: 'Hide names' }));
        expect(document.body.innerHTML).not.toMatch(/Aroha|Ben|Cara|Dev/);
        expect(document.body.textContent).toContain('Student 1');
    });

    it('asks again every 15 s, and a poll sent before a check-in cannot undo it', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        try {
            page();
            await screen.findByRole('heading', { name: 'Ready to check in (2)' });
            const before = sent(RPC.list).length;
            let answerPoll!: () => void;
            let answerMark!: () => void;
            h.rpc.mockImplementation((fn: string) => {
                if (fn === RPC.setCheckIn) return new Promise((r) => (answerMark = () => r({ data: answers[fn], error: null })));
                if (fn === RPC.checkIns) return new Promise((r) => (answerPoll = () => r({ data, error: null })));
                return Promise.resolve({ data: answers[fn] ?? null, error: null });
            });
            fireEvent.click(screen.getAllByRole('button', { name: /^Checked in: Ben/ })[0]!);
            await act(() => vi.advanceTimersByTimeAsync(CHECK_IN_POLL_MS * 1.5)); // sent after the mark, read before it saved
            expect(answerPoll).toBeTypeOf('function');
            await act(async () => answerMark());
            await screen.findByRole('heading', { name: 'Ready to check in (1)' });
            await act(async () => answerPoll());
            expect(screen.getByRole('heading', { name: 'Ready to check in (1)' })).toBeTruthy();
            expect(sent(RPC.list).length).toBeGreaterThan(before); // the counts follow
        } finally {
            vi.useRealTimers();
        }
    });

    it('keeps focus on the button pressed while its row stays, else the heading', async () => {
        page();
        const dev = await screen.findByRole('button', { name: /^Checked in: Dev/, hidden: true });
        dev.focus();
        fireEvent.click(dev);
        await waitFor(() => expect((dev as HTMLButtonElement).disabled).toBe(false));
        expect(document.activeElement).toBe(dev);
        fireEvent.click(document.querySelector('[data-ready="s1"] button')!);
        await waitFor(() => expect(sent(RPC.setCheckIn)).toHaveLength(2));
    });

    it('a class with no check-in lesson never polls', async () => {
        answers[RPC.list] = TWO;
        page();
        await screen.findByText('1 · Lesson 1');
        expect(sent(RPC.checkIns)).toEqual([]);
    });
});

it('says how long ago, in days after a day', () => {
    const now = new Date('2026-12-13T12:00:00Z');
    expect(finishedWords('2026-12-13T11:56:00Z', now)).toBe('finished 4 min ago');
    expect(finishedWords('2026-12-12T11:00:00Z', now)).toBe('finished 1 day ago');
    expect(finishedWords(null, now)).toBe('');
});
