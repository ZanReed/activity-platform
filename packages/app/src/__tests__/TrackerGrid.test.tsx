// @vitest-environment jsdom
// =============================================================================
// TrackerGrid.test.tsx — the teacher's per-student tracker grid, bound to
// rendered output (UT-10, 0118; docs/design/per-student-tracker-grid.md)
// -----------------------------------------------------------------------------
// Every code draws its glyph, its colour class and its teacher word (TG-3,
// TG-4, TG-15); students and rows line up with the server's code strings
// (TG-6); the tally is its own row (TG-5); Hide names (TG-8); the empty states
// (TG-5); an archived class hides Row wording (TG-9); cells are not focus stops
// and each unit is one (TG-12). The STATUS rule itself is the server's
// (verify-0118 binds it); this file proves the page draws what it is sent.
//
// Mutation-tested 2026-12-09: swapping the passed and getting-stuck glyphs in
// STATUS_GLYPH turned "every code draws…" red; restored, green.
// =============================================================================

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import type { TrackerGrid } from '../lib/trackerGrid';
import { CLASS_LESSONS_RPC } from '../lib/classLessonsRpc';

const api = vi.hoisted(() => ({
    grid: vi.fn(),
    archived: vi.fn(async (): Promise<string | null> => null),
    wording: vi.fn(async () => []),
    lessons: vi.fn(),
    rpc: vi.fn(async (): Promise<unknown> => ({ data: null, error: { message: 'unmocked network call in a unit test' } })),
}));
vi.mock('../lib/trackerGrid', async (orig) => ({
    ...(await orig<typeof import('../lib/trackerGrid')>()),
    fetchTrackerGrid: api.grid,
    classHasLessons: api.lessons,
}));
vi.mock('../lib/classTeacher', async (orig) => ({
    ...(await orig<typeof import('../lib/classTeacher')>()),
    classArchivedAt: api.archived,
}));
vi.mock('../lib/unitTracker', async (orig) => ({
    ...(await orig<typeof import('../lib/unitTracker')>()),
    fetchClassTracker: api.wording,
}));
// No network: anything unmocked is refused at once.
vi.mock('../lib/supabase', () => ({
    supabase: { rpc: api.rpc },
}));

import TeacherTracker, { GRID_COPY } from '../routes/TeacherTracker';
import { forgetLoads } from '../lib/useLoad';

const GRID: TrackerGrid = {
    students: [
        { student_id: 'a', name: 'Aroha' },
        { student_id: 'b', name: 'Ben' },
    ],
    units: [
        {
            unit: 'Ratios',
            owner_id: 'o1',
            rows: [
                { skill_id: 's1', label: 'Compute a unit rate', wording: null, letters: ['D', 'C'] },
                { skill_id: 's2', label: 'Label two', wording: 'I can find k', letters: [] },
                { skill_id: 's3', label: 'Three', wording: null, letters: [] },
            ],
            codes: ['PSL', 'QNX'],
        },
    ],
};

function Where() {
    return <output data-testid="where">{useLocation().search}</output>;
}

function page(grid: TrackerGrid = GRID, at = '/classes/k1/tracker') {
    api.grid.mockResolvedValue(grid);
    return render(
        <MemoryRouter initialEntries={[at]}>
            <Routes>
                <Route path="/classes/:classId/tracker" element={<><TeacherTracker /><Where /></>} />
            </Routes>
        </MemoryRouter>,
    );
}

const cell = (row: HTMLElement, i: number) => row.querySelectorAll('td')[i] as HTMLTableCellElement;

beforeEach(() => {
    forgetLoads();
    localStorage.clear();
    api.archived.mockResolvedValue(null);
    api.lessons.mockResolvedValue(false);
});
afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

describe('the grid (TG-3, TG-4, TG-6, TG-15)', () => {
    it('every code draws its glyph, colour class and teacher word, aligned to students and rows', async () => {
        page();
        const table = await screen.findByRole('table');
        const aroha = within(table).getByRole('rowheader', { name: 'Aroha' }).closest('tr')!;
        const ben = within(table).getByRole('rowheader', { name: 'Ben' }).closest('tr')!;
        const look = (td: HTMLTableCellElement) => ({
            code: td.dataset.code,
            glyph: td.querySelector('[aria-hidden="true"]')!.textContent,
            words: td.querySelector('.sr-only')!.textContent,
            cls: [...td.classList].find((c) => c.startsWith('tg-') && c !== 'tg-cell'),
        });
        expect([0, 1, 2].map((i) => look(cell(aroha, i)))).toEqual([
            { code: 'P', glyph: '✓', words: 'Passed', cls: 'tg-passed' },
            { code: 'S', glyph: '▲', words: 'Getting stuck', cls: 'tg-keep_practising' },
            { code: 'L', glyph: '◐', words: 'Learning', cls: 'tg-learning' },
        ]);
        expect([0, 1, 2].map((i) => look(cell(ben, i)))).toEqual([
            // TG-15: a pass with a struggle in practice: the tick plus the triangle.
            { code: 'Q', glyph: '✓▲', words: 'Passed, getting stuck in practice', cls: 'tg-passed' },
            { code: 'N', glyph: '—', words: 'Not started', cls: 'tg-not_started' },
            // An unknown letter never reads as a pass.
            { code: 'N', glyph: '—', words: 'Not started', cls: 'tg-not_started' },
        ]);
    });

    it('column headers are the row text (wording, else label · letters); the legend names every glyph', async () => {
        page();
        const table = await screen.findByRole('table');
        expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual([
            'Student',
            'Compute a unit rate · D C',
            'I can find k',
            'Three',
        ]);
        const key = screen.getByRole('list', { name: 'Key' });
        expect(within(key).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
            '✓Passed',
            '◐Learning',
            '▲Getting stuck',
            '—Not started',
            '✓▲Passed, getting stuck in practice',
        ]);
    });

    it('the class totals are their own row, in words for a screen reader (TG-5)', async () => {
        page();
        const table = await screen.findByRole('table');
        const totals = within(table).getByRole('rowheader', { name: GRID_COPY.totals }).closest('tr')!;
        expect(cell(totals, 0).querySelector('.sr-only')!.textContent).toBe(
            '2 passed, 0 learning, 0 getting stuck, 0 not started',
        );
        expect(cell(totals, 1).querySelector('[aria-hidden="true"]')!.textContent).toBe('▲1—1');
    });

    it('cells are not focus stops; each unit scroller is exactly one (TG-12)', async () => {
        page();
        const table = await screen.findByRole('table');
        expect(table.querySelectorAll('td a, td button, td [tabindex]')).toHaveLength(0);
        const region = screen.getByRole('region', { name: 'Ratios' });
        expect(region.getAttribute('tabindex')).toBe('0');
    });
});

describe('the page around it (TG-5, TG-7, TG-8, TG-9)', () => {
    it('Hide names turns names into Student 1…n', async () => {
        page();
        await screen.findByRole('rowheader', { name: 'Aroha' });
        fireEvent.click(screen.getByRole('switch', { name: 'Hide names' }));
        expect(screen.queryByRole('rowheader', { name: 'Aroha' })).toBeNull();
        // The alias stays on the right row: Student 1 is Aroha (P S L).
        const one = screen.getByRole('rowheader', { name: 'Student 1' }).closest('tr')!;
        expect([...one.querySelectorAll('td')].map((td) => td.dataset.code)).toEqual(['P', 'S', 'L']);
        expect(screen.getByRole('rowheader', { name: 'Student 2' })).toBeTruthy();
    });

    it('no units, and a refusal, each say so (the refusal offers no Try again)', async () => {
        page({ students: GRID.students, units: [] });
        expect(await screen.findByText(/Skills appear here as you add activities/)).toBeTruthy();
        cleanup();
        forgetLoads();
        api.grid.mockReset();
        api.grid.mockRejectedValue(new Error('not_class_teacher'));
        render(
            <MemoryRouter initialEntries={['/classes/k1/tracker']}>
                <Routes><Route path="/classes/:classId/tracker" element={<TeacherTracker />} /></Routes>
            </MemoryRouter>,
        );
        expect(await screen.findByText(GRID_COPY.refused)).toBeTruthy();
        expect(screen.queryByRole('button', { name: /Try again/ })).toBeNull();
    });

    it('no students, and no passes yet, each say so', async () => {
        page({ students: [], units: [{ ...GRID.units[0]!, codes: [] }] });
        expect(await screen.findByText(GRID_COPY.noStudents)).toBeTruthy();
        expect(screen.queryByRole('table')).toBeNull();
        cleanup();
        forgetLoads();
        page({ ...GRID, units: [{ ...GRID.units[0]!, codes: ['SLN', 'NNN'] }] });
        expect(await screen.findByText(GRID_COPY.noPasses)).toBeTruthy();
    });

    it('a class with a lesson list is told why it sees fewer skills, in both views (NL-13)', async () => {
        api.lessons.mockResolvedValue(true);
        page();
        const note = await screen.findByText(GRID_COPY.listed, { exact: false });
        expect(within(note).getByRole('link', { name: GRID_COPY.listLink }).getAttribute('href')).toMatch(/^\/classes\/[^/]+\/lessons$/);
        fireEvent.click(screen.getByRole('radio', { name: GRID_COPY.wording }));
        expect(screen.getByText(GRID_COPY.listed, { exact: false })).toBeTruthy();
    });

    it('asks the server whether the class has a list', async () => {
        const { classHasLessons } = await vi.importActual<typeof import('../lib/trackerGrid')>('../lib/trackerGrid');
        for (const [lessons, has] of [[[], false], [[{ id: 'l1' }], true]] as const) {
            api.rpc.mockResolvedValueOnce({ data: { students: 0, lessons }, error: null });
            expect(await classHasLessons('k1')).toBe(has);
            expect(api.rpc).toHaveBeenLastCalledWith(CLASS_LESSONS_RPC.list, { p_class_id: 'k1' });
        }
    });

    it('a class without one, or a failed lessons read, has no note and keeps its grid', async () => {
        for (const answer of [() => Promise.resolve(false), () => Promise.reject(new Error('offline'))]) {
            api.lessons.mockImplementation(answer);
            page();
            await screen.findAllByRole('table');
            expect(document.querySelector('[data-listed-note]')).toBeNull();
            cleanup();
            forgetLoads();
        }
    });

    it('By student is the default; Row wording is one choice away and kept in the URL', async () => {
        page();
        await screen.findByRole('table');
        const wording = screen.getByRole('radio', { name: GRID_COPY.wording }) as HTMLInputElement;
        expect((screen.getByRole('radio', { name: GRID_COPY.byStudent }) as HTMLInputElement).checked).toBe(true);
        fireEvent.click(wording);
        expect(await screen.findByText(/Students see these rows/)).toBeTruthy();
        expect(screen.queryByRole('table')).toBeNull();
        expect(screen.getByTestId('where').textContent).toBe('?view=wording');
        fireEvent.click(screen.getByRole('radio', { name: GRID_COPY.byStudent }));
        expect(await screen.findByRole('table')).toBeTruthy();
        expect(screen.getByTestId('where').textContent).toBe('');
    });

    it('an archived class shows the banner and offers no Row wording, even by URL', async () => {
        api.archived.mockResolvedValue('2026-12-12T00:00:00Z');
        page(GRID, '/classes/k1/tracker?view=wording');
        expect(await screen.findByText(/Students can’t see this class/)).toBeTruthy();
        expect(await screen.findByRole('table')).toBeTruthy();
        expect(screen.queryByRole('radio', { name: GRID_COPY.wording })).toBeNull();
        // Never a flash of the editable view while the archive read was pending.
        expect(api.wording).not.toHaveBeenCalled();
    });
});
