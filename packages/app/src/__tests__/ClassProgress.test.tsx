// @vitest-environment jsdom
// The class progress pages (0061; class-progress-view.md CP-2, CP-5, CP-7,
// CP-8, DR-1, DR-4, DR-7, DR-8, DR-10, DR-11), bound to rendered output. The
// RPC payloads are typed by the lib's own shapes, which verify-0061 asserts
// against the real functions; SQL correctness is verify-0061's, not this file's.
import { dayMonth } from '../lib/dates';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router';
import type {
    ActivityProgress,
    ClassMisconceptions,
    ClassProgress as Grid,
    ProgressCell,
} from '../lib/classProgress';

const api = vi.hoisted(() => ({
    fetchClassProgress: vi.fn(),
    fetchActivityProgress: vi.fn(),
    fetchMisconceptions: vi.fn(),
    fetchStudentWork: vi.fn(),
    fetchFirstTries: vi.fn(),
    fetchVersionContents: vi.fn(async () => new Map()),
    fetchMisconceptionDescriptions: vi.fn(async () => new Map()),
}));

vi.mock('../lib/classProgress', async (orig) => ({
    ...(await orig<typeof import('../lib/classProgress')>()),
    ...api,
}));

// NO NETWORK (found 2026-10-18): with .env.local present, an unmocked read here
// went to the LIVE project (anonymous, refused by its grant) and took ~0.5 s —
// over findBy's 1 s under load, which made "the nine states" row 10 flaky. The
// client is stubbed: any call it receives resolves at once with an error AND
// is recorded, and the progress rows assert that none happened.
const net = vi.hoisted(() => {
    const calls: string[] = [];
    const refuse = () => Promise.resolve({ data: null, error: { message: 'unmocked network call in a unit test' } });
    const chain = (name: string): unknown =>
        new Proxy(() => {}, {
            get: (_t, prop) => (prop === 'then' ? (ok: (v: unknown) => unknown) => refuse().then(ok) : chain(name)),
            apply: () => chain(name),
        });
    return {
        calls,
        supabase: {
            rpc: (name: string) => {
                calls.push(`rpc:${name}`);
                return refuse();
            },
            from: (table: string) => {
                calls.push(`from:${table}`);
                return chain(table);
            },
        },
    };
});
vi.mock('../lib/supabase', () => ({ supabase: net.supabase }));
// E-3 (0116): whether the class is archived (the banner). Open unless a test says.
const arch = vi.hoisted(() => ({ at: vi.fn(async (): Promise<string | null> => null) }));
vi.mock('../lib/classTeacher', async (orig) => ({
    ...(await orig<typeof import('../lib/classTeacher')>()),
    classArchivedAt: arch.at,
}));
// Due dates (DD-4): none unless a test sets them.
const dueMock = vi.hoisted(() => ({
    current: { byActivity: new Map<string, string>(), today: null as string | null },
}));
vi.mock('../lib/dueDates', async (orig) => ({
    ...(await orig<typeof import('../lib/dueDates')>()),
    fetchClassDue: vi.fn(async () => dueMock.current),
}));
// D65: the activity page also reads who holds the DoL pass; none unless a
// test says so.
const dol = vi.hoisted(() => ({ passes: vi.fn(async (): Promise<unknown[]> => []) }));
vi.mock('../lib/dolPass', async (orig) => ({
    ...(await orig<typeof import('../lib/dolPass')>()),
    fetchDolPassStatus: dol.passes,
}));

// S9 (0090): who is asking for help. Nobody, unless a test says so.
const help = vi.hoisted(() => ({
    fetchClassHelp: vi.fn(async (): Promise<unknown> => ({ on: true, requests: [] })),
    endHelp: vi.fn(async (): Promise<unknown> => ({ on: true, requests: [] })),
}));
vi.mock('../lib/classHelp', async (orig) => ({
    ...(await orig<typeof import('../lib/classHelp')>()),
    ...help,
}));

// T4: the seeding code loads on demand; real by default, and one test makes
// the load fail the way an open tab does after a deploy.
const seeding = vi.hoisted(() => ({ load: vi.fn() }));
vi.mock('../lib/answerText', async (orig) => {
    const real = await orig<typeof import('../lib/answerText')>();
    seeding.load.mockImplementation(real.loadSeeding);
    return { ...real, loadSeeding: seeding.load };
});

import ClassProgress from '../routes/ClassProgress';
import ActivityProgressPage from '../routes/ActivityProgress';
import ActivityResponses from '../routes/ActivityResponses';
import AnswerPanel from '../progress/AnswerPanel';
import {
    cellStatus,
    lastCheckAgo,
    leastDoneFirst,
    pseudonyms,
    safeProgressPath,
    tally,
    HIDE_NAMES_KEY,
    LEAST_DONE_KEY,
} from '../lib/classProgress';

const A1 = 'act-1';
const A2 = 'act-2';
const cell = (student_id: string, activity_id: string, extra: Partial<ProgressCell>): ProgressCell => ({
    student_id, activity_id, current_version_id: `${activity_id}-v2`,
    sections_total: 4, sections_checked: 4, earlier_checked: false, earlier_done: false,
    shown_version_id: `${activity_id}-v2`, shown_total: 4, shown_checked: 4,
    correct: 4, marked: 5, to_grade: 0, last_checked_at: '2027-02-09T09:41:00Z',
    ...extra,
});

const grid = (over: Partial<Grid> = {}): Grid => ({
    class: { id: 'class-1', name: '9 Maths B', join_code: 'ABC234' },
    students: [
        { student_id: 's1', name: 'Ana Lee' },
        { student_id: 's2', name: 'Ben Carter' },
        { student_id: 's3', name: 'Caleb Wu' },
    ],
    activities: [
        { activity_id: A1, title: 'Fractions 2', current_version_id: `${A1}-v2`, added_at: '2027-02-08T00:00:00Z' },
        { activity_id: A2, title: 'Decimals', current_version_id: `${A2}-v2`, added_at: '2027-02-01T00:00:00Z' },
    ],
    cells: [
        cell('s1', A1, { to_grade: 3 }),
        cell('s1', A2, { sections_checked: 0, sections_total: null, earlier_checked: true, shown_version_id: `${A2}-v1`, shown_total: 5, shown_checked: 2 }),
        cell('s2', A1, { sections_checked: 2, shown_checked: 2 }),
        cell('s2', A2, { sections_total: null, sections_checked: 1, shown_total: null, shown_checked: 1 }),
    ],
    last_check_at: '2027-02-09T09:41:00Z',
    ...over,
});

const noMis: ClassMisconceptions = { misconceptions: [], wrong_answers: [] };

function classPage(path = '/classes/class-1/progress') {
    return render(
        <MemoryRouter initialEntries={[path]}>
            <Routes>
                <Route path="/classes/:classId/progress" element={<ClassProgress />}>
                    <Route path=":studentId/:activityId" element={<p>panel</p>} />
                </Route>
            </Routes>
        </MemoryRouter>,
    );
}

beforeEach(() => {
    window.localStorage.clear();
    net.calls.length = 0;
    help.fetchClassHelp.mockResolvedValue({ on: true, requests: [] });
    api.fetchMisconceptions.mockResolvedValue(noMis);
    api.fetchFirstTries.mockResolvedValue({
        activity: { id: A1, title: 'Fractions 2', current_version_id: null },
        older_only: 0, no_first: 0, sections: [], items: [],
    });
});

/** The progress rows read through the mocked lib only (Responses, below, is
 * allowed its own reads; they are refused by the stub). */
const noNetwork = () => afterEach(() => expect(net.calls).toEqual([]));
afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

describe('the class grid (CP-2, DR-1, DR-9, DR-10)', () => {
    noNetwork();
    // DD-4 (docs/design/due-dates.md): the date in the header; after it, a
    // quiet marker on cells that aren't done — never on a done one.
    it('shows the due date, and marks unfinished cells once it has passed', async () => {
        dueMock.current = { byActivity: new Map([[A1, '2027-02-10']]), today: '2027-02-12' };
        api.fetchClassProgress.mockResolvedValue(grid());
        classPage();
        // The labels arrive after the grid (they load beside it).
        expect(await screen.findByRole('link', { name: 'Ben Carter, Fractions 2: started, 2 of 4 sections, not done by the due date' })).toBeTruthy();
        const done = screen.getByRole('link', { name: 'Ana Lee, Fractions 2: done, 80 percent' });
        expect(done.querySelector('[data-past-due]')).toBeNull();
        const caleb = screen.getByRole('row', { name: /Caleb Wu/ });
        expect(within(caleb).getByText('not started, not done by the due date')).toBeTruthy();
        // Decimals has no date: no marker on it.
        expect(screen.getByRole('link', { name: 'Ana Lee, Decimals: started, 2 of 5 sections, on an older version' })).toBeTruthy();
        expect(document.querySelectorAll('[data-due-head]')).toHaveLength(1);
        expect(document.querySelector('[data-due-head]')!.textContent).toBe('Due 10 Feb');
        dueMock.current = { byActivity: new Map(), today: null };
    });

    // Fable review of DD-4: the due read must never hold the grid.
    it('a due read that never answers does not hold the grid', async () => {
        const { fetchClassDue } = await import('../lib/dueDates');
        vi.mocked(fetchClassDue).mockImplementationOnce(() => new Promise(() => {}));
        api.fetchClassProgress.mockResolvedValue(grid());
        classPage();
        expect(await screen.findByRole('link', { name: 'Ana Lee, Fractions 2: done, 80 percent' })).toBeTruthy();
        expect(document.querySelector('[data-due-head]')).toBeNull();
    });

    it('before the date: the header says when, and nothing is marked', async () => {
        dueMock.current = { byActivity: new Map([[A1, '2027-02-12']]), today: '2027-02-10' };
        api.fetchClassProgress.mockResolvedValue(grid());
        classPage();
        await screen.findByRole('link', { name: 'Ana Lee, Fractions 2: done, 80 percent' });
        await waitFor(() => expect(document.querySelector('[data-due-head]')?.textContent).toBe('Due Fri'));
        expect(document.querySelectorAll('[data-past-due]')).toHaveLength(0);
        dueMock.current = { byActivity: new Map(), today: null };
    });

    it('shows each status in glyph + words, with full accessible names', async () => {
        api.fetchClassProgress.mockResolvedValue(grid());
        classPage();
        const done = await screen.findByRole('link', { name: 'Ana Lee, Fractions 2: done, 80 percent' });
        expect(done.textContent).toContain('Done 80%');
        expect(screen.getByRole('link', { name: 'Ana Lee, Decimals: started, 2 of 5 sections, on an older version' }).textContent).toContain('older');
        expect(screen.getByRole('link', { name: 'Ben Carter, Fractions 2: started, 2 of 4 sections' }).textContent).toContain('2/4');
        const unknown = screen.getByRole('link', { name: 'Ben Carter, Decimals: started, total not recorded' });
        expect(unknown.textContent).toContain('Started · ?');
        expect(unknown.getAttribute('title')).toBe('Checked before progress totals were recorded');
        // A cell without work is text, not a control.
        const caleb = screen.getByRole('row', { name: /Caleb Wu/ });
        expect(within(caleb).queryAllByRole('link')).toHaveLength(0);
        expect(within(caleb).getAllByText('not started')).toHaveLength(2);
    });

    it('leads with counts: three stats, column tallies, row totals', async () => {
        api.fetchClassProgress.mockResolvedValue(grid());
        classPage();
        await screen.findByText('Activities assigned');
        expect(screen.getByRole('columnheader', { name: /Fractions 2/ }).textContent).toContain(
            '1 done · 1 started · 1 not started',
        );
        expect(screen.getByRole('columnheader', { name: /Decimals/ }).textContent).toContain(
            '0 done · 2 started · 1 not started',
        );
        expect(within(screen.getByRole('row', { name: /Ana Lee/ })).getByText('done 1 of 2')).toBeTruthy();
    });

    it('"N to grade" names its activity and links to Responses with a ?from= back (CP-7, DR-8)', async () => {
        api.fetchClassProgress.mockResolvedValue(grid());
        classPage();
        const chip = await screen.findByRole('link', { name: '3 to grade in Fractions 2' });
        expect(chip.getAttribute('href')).toBe(
            `/activity/${A1}/responses?from=${encodeURIComponent('/classes/class-1/progress')}`,
        );
    });

    it('Hide names takes every name out of the DOM, titles and link names included (CP-5, DR-10)', async () => {
        api.fetchClassProgress.mockResolvedValue(grid());
        api.fetchMisconceptions.mockResolvedValue({
            misconceptions: [{ id: 'mis.x', description: 'Adds the tops', ever: 1, still: 1,
                activities: [{ activity_id: A1, title: 'Fractions 2' }],
                students: [{ student_id: 's2', name: 'Ben Carter', activity_id: A1, still: true }] }],
            wrong_answers: [],
        });
        const { container } = classPage();
        await screen.findByRole('link', { name: /Ana Lee, Fractions 2/ });
        const sw = screen.getByRole('switch', { name: 'Hide names' });
        expect(sw.getAttribute('aria-checked')).toBe('false');
        fireEvent.click(sw);
        expect(sw.getAttribute('aria-checked')).toBe('true');
        fireEvent.click(screen.getByRole('button', { name: /Adds the tops/ }));
        for (const name of ['Ana Lee', 'Ben Carter', 'Caleb Wu']) {
            expect(container.innerHTML).not.toContain(name);
        }
        expect(screen.getByRole('link', { name: 'Student 1, Fractions 2: done, 80 percent' })).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Student 2 · Fractions 2' })).toBeTruthy();
        expect(window.localStorage.getItem(HIDE_NAMES_KEY)).toBe('1');
    });

    // S9 (ST-5/7): the hands up, longest-waiting first, each with Done; the
    // student's cell says "Asking"; Hide names reaches the strip.
    it('lists who is asking, marks their cell, and Done takes them off', async () => {
        const ask = (id: string, studentId: string, name: string, createdAt: string) => ({
            id, studentId, name, activityId: A1, activityTitle: 'Fractions 2',
            sectionLabel: 'Warm up', createdAt,
        });
        const open = {
            on: true,
            requests: [ask('h1', 's2', 'Ben Carter', '2027-02-09T09:30:00Z'), ask('h2', 's3', 'Caleb Wu', '2027-02-09T09:35:00Z')],
        };
        help.fetchClassHelp.mockResolvedValue(open);
        help.endHelp.mockResolvedValue({ on: true, requests: [open.requests[1]!] });
        api.fetchClassProgress.mockResolvedValue(grid());
        const { container } = classPage();
        const strip = await screen.findByRole('region', { name: 'Asking for you (2)' });
        const items = within(strip).getAllByRole('listitem');
        expect(items.map((li) => li.textContent?.split('Fractions')[0])).toEqual(['Ben Carter', 'Caleb Wu']);
        expect(items[0]!.textContent).toContain('Fractions 2 · Warm up');
        await screen.findByRole('link', { name: /Ben Carter, Fractions 2/ });
        const ben = screen.getByRole('row', { name: /Ben Carter/ });
        expect(within(ben).getAllByText('Asking')).toHaveLength(1);
        expect(within(screen.getByRole('row', { name: /Ana Lee/ })).queryByText('Asking')).toBeNull();
        // Hide names: no name in the strip either.
        fireEvent.click(screen.getByRole('switch', { name: 'Hide names' }));
        expect(container.innerHTML).not.toContain('Ben Carter');
        expect(within(strip).getByRole('button', { name: 'Done: Student 2, Fractions 2' })).toBeTruthy();
        fireEvent.click(within(strip).getByRole('button', { name: 'Done: Student 2, Fractions 2' }));
        await waitFor(() => expect(screen.getByRole('region', { name: 'Asking for you (1)' })).toBeTruthy());
        expect(help.endHelp).toHaveBeenCalledWith('h1');
    });

    it('shows no strip when nobody is asking', async () => {
        api.fetchClassProgress.mockResolvedValue(grid());
        classPage();
        await screen.findByRole('link', { name: /Ana Lee, Fractions 2/ });
        expect(help.fetchClassHelp).toHaveBeenCalledWith('class-1');
        expect(document.querySelector('[data-help-strip]')).toBeNull();
        expect(screen.queryByText('Asking')).toBeNull();
    });

    it('remembers Hide names on this device', async () => {
        window.localStorage.setItem(HIDE_NAMES_KEY, '1');
        api.fetchClassProgress.mockResolvedValue(grid());
        const { container } = classPage();
        await screen.findByRole('link', { name: /Student 1, Fractions 2/ });
        expect(container.innerHTML).not.toContain('Ana Lee');
    });

    it('Least done first: fewest done, then fewest started, then name (DR-7)', async () => {
        api.fetchClassProgress.mockResolvedValue(grid());
        classPage();
        await screen.findByRole('link', { name: /Ana Lee, Fractions 2/ });
        const order = () => screen.getAllByRole('rowheader').map((th) => th.textContent);
        expect(order()).toEqual(['Ana Lee', 'Ben Carter', 'Caleb Wu']);
        fireEvent.click(screen.getByRole('checkbox', { name: 'Least done first' }));
        expect(order()).toEqual(['Caleb Wu', 'Ben Carter', 'Ana Lee']);
        expect(window.localStorage.getItem(LEAST_DONE_KEY)).toBe('1');
    });
});

describe('the nine states (DR-4)', () => {
    noNetwork();
    it('1. loading', () => {
        api.fetchClassProgress.mockReturnValue(new Promise(() => {}));
        classPage();
        expect(screen.getByRole('status').textContent).toBe('Loading…');
    });

    it('2. a failed first load says so and offers Try again', async () => {
        api.fetchClassProgress.mockRejectedValueOnce(new Error('boom')).mockResolvedValueOnce(grid());
        classPage();
        expect((await screen.findByRole('alert')).textContent).toContain("Couldn't load progress");
        fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
        expect(await screen.findByRole('link', { name: /Ana Lee, Fractions 2/ })).toBeTruthy();
    });

    it('2b. a refusal (not this teacher\'s class) says so, with no "check your connection"', async () => {
        api.fetchClassProgress.mockRejectedValue(new Error('not_class_teacher'));
        classPage();
        expect((await screen.findByRole('alert')).textContent).toBe(
            'You can only see progress for your own classes and activities.',
        );
        expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
    });

    it('3. a failed refresh keeps the grid and says what it is showing', async () => {
        api.fetchClassProgress.mockResolvedValueOnce(grid()).mockRejectedValueOnce(new Error('boom'));
        classPage();
        await screen.findByRole('link', { name: /Ana Lee, Fractions 2/ });
        fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
        await waitFor(() => expect(screen.getByText(/Couldn't refresh · showing/)).toBeTruthy());
        expect(screen.getByRole('link', { name: /Ana Lee, Fractions 2/ })).toBeTruthy();
    });

    it('4. no students: the join code with Copy', async () => {
        api.fetchClassProgress.mockResolvedValue(grid({ students: [], cells: [] }));
        classPage();
        expect(await screen.findByText('No students yet')).toBeTruthy();
        expect(screen.getByText('ABC234')).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Copy' })).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Refresh' })).toBeTruthy();
    });

    it('5. nothing assigned: a link to Activities', async () => {
        api.fetchClassProgress.mockResolvedValue(grid({ activities: [], cells: [] }));
        classPage();
        expect(await screen.findByText('Nothing assigned yet')).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Activities' }).getAttribute('href')).toBe('/activities');
        expect(screen.getByRole('button', { name: 'Refresh' })).toBeTruthy();
    });

    it('6. nobody started: the full roster of dashes and one line', async () => {
        api.fetchClassProgress.mockResolvedValue(grid({ cells: [], last_check_at: null }));
        classPage();
        expect(await screen.findByText('No one has checked any work yet.')).toBeTruthy();
        expect(screen.getAllByRole('rowheader')).toHaveLength(3);
        expect(screen.getByText('None yet')).toBeTruthy();
    });

    it('7 + 8. a student with no checks reads "—"; a NULL total reads "Started · ?"', async () => {
        api.fetchClassProgress.mockResolvedValue(grid());
        classPage();
        await screen.findByRole('link', { name: /Ana Lee, Fractions 2/ });
        expect(within(screen.getByRole('row', { name: /Caleb Wu/ })).getAllByText('—')).toHaveLength(2);
        expect(screen.getByText(/Started · \?/)).toBeTruthy();
    });

    it('9. a misconception the registry does not mirror shows its id', async () => {
        api.fetchClassProgress.mockResolvedValue(grid());
        api.fetchMisconceptions.mockResolvedValue({
            misconceptions: [{ id: 'mis.not.mirrored', description: null, ever: 7, still: 3, activities: [], students: [] }],
            wrong_answers: [],
        });
        classPage();
        expect(await screen.findByText('mis.not.mirrored')).toBeTruthy();
        expect(screen.getByText(/Unknown misconception/)).toBeTruthy();
        expect(screen.getByText('7 students showed it, 3 still do')).toBeTruthy();
    });

    it('10. an untitled section reads "Section N" on the activity page', async () => {
        const doc = (await import('@activity/schema')).createEmptyDocument();
        const vid = 'v-current';
        api.fetchActivityProgress.mockResolvedValue({
            activity: { id: A1, title: 'Fractions 2', current_version_id: vid },
            classes: [{ class_id: 'class-1', name: '9 Maths B', students: [] }],
            sections: [],
            last_check_at: null,
        } satisfies ActivityProgress);
        api.fetchMisconceptions.mockResolvedValue(noMis);
        api.fetchVersionContents.mockResolvedValue(new Map([[vid, { version_num: 1, content: doc }]]));
        render(
            <MemoryRouter initialEntries={[`/activity/${A1}/progress`]}>
                <Routes>
                    <Route path="/activity/:id/progress" element={<ActivityProgressPage />} />
                </Routes>
            </MemoryRouter>,
        );
        expect(await screen.findByText('No students in this class yet.')).toBeTruthy();
        expect(screen.getByRole('heading', { name: /9 Maths B/ }).textContent).toContain('0 done · 0 started · 0 not started');
    });
});

describe('the activity page (D5, DR-2, DR-3, DR-11)', () => {
    noNetwork();
    it('groups by class with counts, puts wrong answers above the grid, opens only the first three', async () => {
        const schema = await import('@activity/schema');
        const doc = schema.createEmptyDocument();
        const blocks = Array.from({ length: 4 }, () => {
            const b = schema.createFillInBlankBlock();
            const blank = schema.createBlankToken('1');
            b.content = [blank];
            return { b, blank };
        });
        doc.sections[0]!.rows[0]!.columns[0]!.blocks = blocks.map((x) => x.b);
        const vid = 'v-current';
        const student = (id: string, name: string, checked: number) => ({
            student_id: id, name, sections_total: 1, sections_checked: checked, earlier_checked: false, earlier_done: false,
            shown_version_id: checked > 0 ? vid : null, shown_total: checked > 0 ? 1 : null, shown_checked: checked > 0 ? checked : null,
            to_grade: 0, last_checked_at: null,
        });
        api.fetchActivityProgress.mockResolvedValue({
            activity: { id: A1, title: 'Fractions 2', current_version_id: vid },
            classes: [
                { class_id: 'c1', name: '9 Maths A', students: [student('s1', 'Ana Lee', 1)] },
                { class_id: 'c2', name: '9 Maths B', students: [student('s2', 'Ben Carter', 0)] },
            ],
            sections: [{ student_id: 's1', version_id: vid, section_id: doc.sections[0]!.id, attempts: 1, correct: 0, marked: 4, checked_at: '2027-02-09T09:41:00Z' }],
            last_check_at: null,
        } satisfies ActivityProgress);
        api.fetchMisconceptions.mockResolvedValue({
            misconceptions: [],
            wrong_answers: blocks.map((x, i) => ({
                version_id: vid, section_id: doc.sections[0]!.id, item_id: x.blank.id, wrong: 5 - i,
                answers: [{ family: 'blanks', answer: ` ${i}.75`, count: 2, misconception_ids: [] }],
            })),
        });
        api.fetchVersionContents.mockResolvedValue(new Map([[vid, { version_num: 1, content: doc }]]));
        render(
            <MemoryRouter initialEntries={[`/activity/${A1}/progress`]}>
                <Routes>
                    <Route path="/activity/:id/progress" element={<ActivityProgressPage />} />
                </Routes>
            </MemoryRouter>,
        );
        expect((await screen.findByRole('heading', { name: /9 Maths A/ })).textContent).toContain('1 done · 0 started · 0 not started');
        expect(screen.getByRole('heading', { name: /9 Maths B/ }).textContent).toContain('0 done · 0 started · 1 not started');
        const disclosures = screen.getAllByRole('button', { name: /wrong · most common/ });
        expect(disclosures.map((d) => d.getAttribute('aria-expanded'))).toEqual(['true', 'true', 'true', 'false']);
        expect(disclosures[0]!.textContent).toContain('Q1 · 5 wrong · most common: 0.75 (2)');
        // DR-3: the wrong answers come BEFORE the grid in the page.
        const wrongHead = screen.getByRole('heading', { name: 'Common wrong answers' });
        const table = screen.getAllByRole('table')[0]!;
        expect(wrongHead.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Ana Lee, Section 1: checked, 0 percent, 1 attempt' })).toBeTruthy();
    });

    it('D65 DE-16: a DoL cell reads "Passed" for a student holding the pass, whatever the latest score', async () => {
        const schema = await import('@activity/schema');
        const doc = schema.createEmptyDocument();
        doc.sections[0]!.dol = { skills: ['s.one'], retake: false };
        const vid = 'v-current';
        const student = (id: string, name: string) => ({
            student_id: id, name, sections_total: 1, sections_checked: 1, earlier_checked: false, earlier_done: false,
            shown_version_id: vid, shown_total: 1, shown_checked: 1, to_grade: 0, last_checked_at: null,
        });
        api.fetchActivityProgress.mockResolvedValue({
            activity: { id: A1, title: 'Factorising', current_version_id: vid },
            classes: [{ class_id: 'c1', name: '9 Maths A', students: [student('s1', 'Ana Lee'), student('s2', 'Ben Carter')] }],
            sections: [
                { student_id: 's1', version_id: vid, section_id: doc.sections[0]!.id, attempts: 2, correct: 0, marked: 1, checked_at: '2027-02-09T09:41:00Z' },
                { student_id: 's2', version_id: vid, section_id: doc.sections[0]!.id, attempts: 1, correct: 0, marked: 1, checked_at: '2027-02-09T09:41:00Z' },
            ],
            last_check_at: null,
        } satisfies ActivityProgress);
        api.fetchMisconceptions.mockResolvedValue(noMis);
        api.fetchVersionContents.mockResolvedValue(new Map([[vid, { version_num: 1, content: doc }]]));
        dol.passes.mockResolvedValueOnce([{ student_id: 's1', source: 'auto', passed_at: 'x' }]);
        render(
            <MemoryRouter initialEntries={[`/activity/${A1}/progress`]}>
                <Routes>
                    <Route path="/activity/:id/progress" element={<ActivityProgressPage />} />
                </Routes>
            </MemoryRouter>,
        );
        const ana = await screen.findByRole('link', { name: 'Ana Lee, Section 1: DoL passed, 2 attempts' });
        expect(ana.textContent).toContain('Passed');
        expect(screen.getByRole('link', { name: 'Ben Carter, Section 1: checked, 0 percent, 1 attempt' })).toBeTruthy();
    });
});

describe('Responses: Back to progress (DR-8)', () => {
    function responses(path: string) {
        return render(
            <MemoryRouter initialEntries={[path]}>
                <Routes>
                    <Route path="/activity/:id/responses" element={<ActivityResponses />} />
                </Routes>
            </MemoryRouter>,
        );
    }

    it('a valid ?from= replaces the way back to My activities', () => {
        responses(`/activity/${A1}/responses?from=${encodeURIComponent('/classes/class-1/progress')}`);
        const back = screen.getByRole('link', { name: '← Class progress' });
        expect(back.getAttribute('href')).toBe('/classes/class-1/progress');
    });

    it('anything else is ignored', () => {
        responses(`/activity/${A1}/responses?from=${encodeURIComponent('https://evil.example/progress')}`);
        expect(screen.getByRole('link', { name: '← My activities' })).toBeTruthy();
        expect(screen.queryByRole('link', { name: '← Class progress' })).toBeNull();
    });

    it('from the activity’s own Progress page, the Progress tab is the way back', () => {
        responses(`/activity/${A1}/responses?from=${encodeURIComponent(`/activity/${A1}/progress`)}`);
        expect(screen.getByRole('link', { name: '← My activities' })).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Progress' }).getAttribute('href')).toBe(`/activity/${A1}/progress`);
    });
});

describe('the Last check column', () => {
    noNetwork();
    it('names each student\'s newest check across activities; Not yet for none', async () => {
        api.fetchClassProgress.mockResolvedValue(
            grid({
                cells: [
                    cell('s1', A1, { last_checked_at: '2027-02-01T09:00:00Z' }),
                    cell('s1', A2, { last_checked_at: '2027-02-05T09:00:00Z' }),
                    cell('s2', A1, { last_checked_at: null }),
                ],
            }),
        );
        classPage();
        const ana = await screen.findByRole('row', { name: /Ana Lee/ });
        expect(ana.querySelector('[data-last-check] time')?.getAttribute('dateTime')).toBe('2027-02-05T09:00:00Z');
        expect(ana.querySelector('[data-last-check]')?.textContent).toBe(lastCheckAgo('2027-02-05T09:00:00Z'));
        const ben = screen.getByRole('row', { name: /Ben Carter/ });
        expect(ben.querySelector('[data-last-check]')?.textContent).toBe('Not yet');
        expect(screen.getByRole('columnheader', { name: 'Last check' })).toBeTruthy();
    });

    it('lastCheckAgo counts calendar days, then gives a date', () => {
        const now = new Date(2027, 1, 12, 8, 0);
        expect(lastCheckAgo(null, now)).toBe('Not yet');
        expect(lastCheckAgo(new Date(2027, 1, 12, 7, 0).toISOString(), now)).toBe('Today');
        expect(lastCheckAgo(new Date(2027, 1, 11, 23, 30).toISOString(), now)).toBe('Yesterday');
        expect(lastCheckAgo(new Date(2027, 1, 9, 12, 0).toISOString(), now)).toBe('3 days ago');
        // Another year names it.
        expect(lastCheckAgo(new Date(2026, 10, 3, 12, 0).toISOString(), now)).toContain('2026');
        expect(lastCheckAgo(new Date(2027, 1, 1, 12, 0).toISOString(), now)).toBe(
            dayMonth(new Date(2027, 1, 1, 12, 0)),
        );
    });
});

describe('the pure rules', () => {
    it('safeProgressPath accepts only in-app progress paths', () => {
        expect(safeProgressPath('/classes/c1/progress')).toBe('/classes/c1/progress');
        expect(safeProgressPath('/activity/a1/progress/s1')).toBe('/activity/a1/progress/s1');
        for (const bad of [null, '', 'https://x/progress', '//x/classes/progress', '/classes//progress', '/activity/a1/responses',
            '/settings/progress', '/classes/c1/progress"><script>', 'javascript:alert(1)']) {
            expect(safeProgressPath(bad)).toBeNull();
        }
    });

    it('cellStatus follows the student Home precedence (current first, else older)', () => {
        expect(cellStatus(null).kind).toBe('none');
        expect(cellStatus(cell('s', 'a', {}))).toMatchObject({ kind: 'done', percent: 80, older: false });
        expect(cellStatus(cell('s', 'a', { marked: 0, correct: 0 })).percent).toBeNull();
        expect(cellStatus(cell('s', 'a', { sections_checked: 0, shown_checked: 2, shown_total: 2 }))).toMatchObject({
            kind: 'done', older: true,
        });
        expect(cellStatus(cell('s', 'a', { sections_total: null })).kind).toBe('started_unknown');
    });

    it('pseudonyms number by name, stable under re-sorting', () => {
        const p = pseudonyms([{ student_id: 'b', name: 'Zoe' }, { student_id: 'a', name: 'amy' }]);
        expect([p.get('a'), p.get('b')]).toEqual(['Student 1', 'Student 2']);
    });

    it('leastDoneFirst keeps name order among ties', () => {
        const rows = ['x', 'y', 'z'];
        const t = { x: tally([]), y: tally([cellStatus(cell('s', 'a', {}))]), z: tally([]) } as const;
        expect(leastDoneFirst(rows, (r) => t[r as 'x' | 'y' | 'z'])).toEqual(['x', 'z', 'y']);
    });
});

describe('the answer panel (CP-3, CP-7)', () => {
    noNetwork();
    it('a blank essay has no verdict but still reads "To grade" and counts in the chip, as the grid does', async () => {
        const schema = await import('@activity/schema');
        const doc = schema.createEmptyDocument();
        const essay = schema.createEssayBlock();
        const graded = schema.createShortAnswerBlock();
        doc.sections[0]!.rows[0]!.columns[0]!.blocks = [essay, graded];
        const sid = doc.sections[0]!.id;
        api.fetchStudentWork.mockResolvedValue({
            student: { id: 's1', name: 'Ana Lee' },
            activity: { id: A1, title: 'Fractions 2', current_version_id: 'v1' },
            versions: [{ version_id: 'v1', version_num: 1, is_current: true, sections: [{
                section_id: sid, attempts: 1, attempt_number: 1, checked_at: '2027-02-09T09:41:00Z',
                // The essay was left empty: the grader wrote no verdict for it.
                responses: { freeText: { [graded.id]: 'Done.' } },
                verdicts: { [graded.id]: { verdict: 'recorded' } },
                graded_block_ids: [graded.id],
            }] }],
        });
        api.fetchVersionContents.mockResolvedValue(new Map([['v1', { version_num: 1, content: doc }]]));
        const ctx = { hideNames: false, nameOf: (_: string, n: string) => n, classId: 'class-1', closeTo: '/classes/class-1/progress' };
        render(
            <MemoryRouter initialEntries={[`/classes/class-1/progress/s1/${A1}`]}>
                <Routes>
                    <Route path="/classes/:classId/progress" element={<Outlet context={ctx} />}>
                        <Route path=":studentId/:activityId" element={<AnswerPanel />} />
                    </Route>
                </Routes>
            </MemoryRouter>,
        );
        const chip = await screen.findByRole('link', { name: '1 to grade in Fractions 2' });
        expect(chip).toBeTruthy();
        const rows = screen.getAllByRole('listitem').map((li) => li.textContent ?? '');
        expect(rows.find((r) => r.includes('(no answer)'))).toContain('To grade');
        expect(rows.find((r) => r.includes('Done.'))).toContain('Graded');
    });

    // 0097 (author ruling 2026-11-19): while photo answers are off, a photo
    // answer holding no photo is not owed; one holding photos still is.
    it.each([
        [false, '1 to grade in Fractions 2', 'Photos off'],
        [true, '2 to grade in Fractions 2', 'To grade'],
        [undefined, '2 to grade in Fractions 2', 'To grade'], // before 0097: reads as on
    ])('photos_on %s: an empty photo answer reads "%s" / "%s"', async (photosOn, chipName, emptyWord) => {
        const schema = await import('@activity/schema');
        const doc = schema.createEmptyDocument();
        const empty = schema.createPhotoResponseBlock();
        const held = schema.createPhotoResponseBlock();
        doc.sections[0]!.rows[0]!.columns[0]!.blocks = [empty, held];
        const sid = doc.sections[0]!.id;
        api.fetchStudentWork.mockResolvedValue({
            student: { id: 's1', name: 'Ana Lee' },
            activity: { id: A1, title: 'Fractions 2', current_version_id: 'v1' },
            ...(photosOn === undefined ? {} : { photos_on: photosOn }),
            versions: [{ version_id: 'v1', version_num: 1, is_current: true, sections: [{
                section_id: sid, attempts: 1, attempt_number: 1, checked_at: '2027-02-09T09:41:00Z',
                responses: { photos: { [held.id]: [{ id: 'p-1' }] } },
                verdicts: { [empty.id]: { verdict: 'recorded' }, [held.id]: { verdict: 'recorded' } },
                graded_block_ids: [],
            }] }],
        });
        api.fetchVersionContents.mockResolvedValue(new Map([['v1', { version_num: 1, content: doc }]]));
        const ctx = { hideNames: false, nameOf: (_: string, n: string) => n, classId: 'class-1', closeTo: '/classes/class-1/progress' };
        render(
            <MemoryRouter initialEntries={[`/classes/class-1/progress/s1/${A1}`]}>
                <Routes>
                    <Route path="/classes/:classId/progress" element={<Outlet context={ctx} />}>
                        <Route path=":studentId/:activityId" element={<AnswerPanel />} />
                    </Route>
                </Routes>
            </MemoryRouter>,
        );
        expect(await screen.findByRole('link', { name: chipName })).toBeTruthy();
        const rows = screen.getAllByRole('listitem').map((li) => li.textContent ?? '');
        expect(rows.find((r) => r.includes('(no answer)'))).toContain(emptyWord);
        expect(rows.find((r) => r.startsWith('Q2'))).toMatch(/Photo.*To grade/);
    });

    async function renderSeeded(doc: unknown, blockId: string, sid: string) {
        api.fetchStudentWork.mockResolvedValue({
            student: { id: 's1', name: 'Ana Lee' },
            activity: { id: A1, title: 'Fractions 2', current_version_id: 'v1' },
            versions: [{ version_id: 'v1', version_num: 1, is_current: true, sections: [{
                section_id: sid, attempts: 1, attempt_number: 1, checked_at: '2027-02-09T09:41:00Z',
                responses: { freeText: { [blockId]: 'Done.' } },
                verdicts: { [blockId]: { verdict: 'recorded' } },
                graded_block_ids: [blockId],
            }] }],
        });
        api.fetchVersionContents.mockResolvedValue(new Map([['v1', { version_num: 1, content: doc }]]));
        const ctx = { hideNames: false, nameOf: (_: string, n: string) => n, classId: 'class-1', closeTo: '/classes/class-1/progress' };
        render(
            <MemoryRouter initialEntries={[`/classes/class-1/progress/s1/${A1}`]}>
                <Routes>
                    <Route path="/classes/:classId/progress" element={<Outlet context={ctx} />}>
                        <Route path=":studentId/:activityId" element={<AnswerPanel />} />
                    </Route>
                </Routes>
            </MemoryRouter>,
        );
    }

    async function seededDoc() {
        const schema = await import('@activity/schema');
        const doc = schema.createEmptyDocument();
        const graded = schema.createShortAnswerBlock();
        doc.sections[0]!.rows[0]!.columns[0]!.blocks = [graded];
        doc.meta.seedVars = [{ name: 'a', spec: { kind: 'int' as const, min: 2, max: 9 } }];
        return { doc, blockId: graded.id, sid: doc.sections[0]!.id };
    }

    // Warm the seeding module once. Its FIRST import is a cold Vite transform:
    // ~230 ms alone, 414–1,073 ms measured inside the full suite (2026-12-09),
    // which pushed the 1 s findAll below over its default wait twice. Warming
    // keeps the assertion about WHEN the app loads it (the spy) and drops the
    // transform cost, which is the test runner's, not the app's.
    beforeAll(async () => {
        await import('@activity/viewer/seeded-print');
    }, 20_000);

    it('a seeded activity loads the seeding code, then shows the answers (T4-2)', async () => {
        seeding.load.mockClear();
        const { doc, blockId, sid } = await seededDoc();
        await renderSeeded(doc, blockId, sid);
        const rows = await screen.findAllByRole('listitem');
        expect(rows.map((li) => li.textContent ?? '').find((r) => r.includes('Done.'))).toBeTruthy();
        expect(seeding.load).toHaveBeenCalledTimes(1);
    });

    it('an unseeded activity never loads the seeding code (T4-2)', async () => {
        seeding.load.mockClear();
        const { doc, blockId, sid } = await seededDoc();
        doc.meta.seedVars = [];
        await renderSeeded(doc, blockId, sid);
        await screen.findAllByRole('listitem');
        expect(seeding.load).not.toHaveBeenCalled();
    });

    it('when the seeding code cannot load, it says refresh and shows NO answers (T4-3)', async () => {
        seeding.load.mockRejectedValueOnce(new TypeError('Failed to fetch dynamically imported module'));
        const { doc, blockId, sid } = await seededDoc();
        await renderSeeded(doc, blockId, sid);
        const alert = await screen.findByRole('alert');
        expect(alert.textContent).toContain('refresh the page');
        expect(screen.queryByText(/Done\./)).toBeNull();
    });
});

describe('an archived class (0116, E-3 A-6)', () => {
    it('shows the archived banner above the grid, and none for an open class', async () => {
        arch.at.mockResolvedValueOnce('2026-12-12T00:00:00Z');
        const { container } = classPage();
        await waitFor(() => expect(container.querySelector('[data-archived-banner]')).not.toBeNull());
        expect(container.querySelector('[data-archived-banner]')?.textContent).toContain('Students can’t see this class');
        expect(arch.at).toHaveBeenCalledWith('class-1');
        cleanup();
        const again = classPage();
        await waitFor(() => expect(arch.at).toHaveBeenCalledTimes(2));
        expect(again.container.querySelector('[data-archived-banner]')).toBeNull();
    });
});

describe('the tracker grid link (0118, UT-10 TG-7)', () => {
    it('links to the class\'s per-student tracker grid', async () => {
        classPage();
        const link = await screen.findByRole('link', { name: 'Skills by student' });
        expect(link.getAttribute('href')).toBe('/classes/class-1/tracker');
    });
});

describe('a hidden activity (0117, E-2 H-6)', () => {
    it('keeps its column, tagged "Hidden from students"; an open one has no tag', async () => {
        const g = grid();
        g.activities = g.activities.map((a, i) => (i === 0 ? { ...a, hidden: true } : a));
        api.fetchClassProgress.mockResolvedValue(g);
        const { container } = classPage();
        await waitFor(() => expect(container.querySelector('[data-hidden-head]')).not.toBeNull());
        expect(container.querySelectorAll('[data-hidden-head]')).toHaveLength(1);
        expect(container.querySelector('[data-hidden-head]')?.textContent).toBe('Hidden from students');
    });
});
