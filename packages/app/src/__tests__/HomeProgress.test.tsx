// @vitest-environment jsdom
// =============================================================================
// HomeProgress.test.tsx — the student Home says what is done (S1/S2, 0059)
// -----------------------------------------------------------------------------
// The walkthrough finding: a student could not tell what they had finished.
// Home now reads my_activity_progress and shows one status per activity. The
// label rule is a table (progressLabel); the Home rows pin the wiring, and the
// degraded path: a failed progress read keeps every activity, with its date.
// =============================================================================

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { progressLabel, type ActivityProgress } from '../lib/classActivities';

const h = vi.hoisted(() => ({
    progress: { current: [] as unknown[] | Error },
}));

// 0128: no class here has a lesson list (StudentLessons.test.tsx covers one).
vi.mock('../lib/myLessons', async (orig) => ({
    ...(await orig<typeof import('../lib/myLessons')>()),
    fetchNextLessons: async () => [],
}));
vi.mock('../lib/SessionContext', () => ({
    useSession: () => ({
        session: { user: { id: 'stu-1', email: 'stu@school.org', user_metadata: { full_name: 'Mere Paki' } } },
        loading: false,
        role: 'student',
        roleStatus: 'ready',
        retryRole: vi.fn(),
    }),
}));
vi.mock('../lib/studentAuth', () => ({
    signOutEverything: vi.fn(),
    watchIdleSignOut: () => ({ stop: () => {} }),
}));
vi.mock('../lib/classes', () => ({
    listMyClasses: async () => [{ classId: 'c1', name: '7B', joinedAt: '2026-09-01T00:00:00Z', factsCode: null }],
}));
vi.mock('../lib/classActivities', async (importActual) => ({
    ...(await importActual<typeof import('../lib/classActivities')>()),
    listClassActivities: async () => [
        { classId: 'c1', activityId: 'a-done', title: 'Integers 1', addedAt: '2026-10-10T00:00:00Z' },
        { classId: 'c1', activityId: 'a-half', title: 'Integers 2', addedAt: '2026-10-11T00:00:00Z' },
        { classId: 'c1', activityId: 'a-none', title: 'Integers 3', addedAt: '2026-10-12T00:00:00Z' },
    ],
    listMyActivityProgress: async () => {
        if (h.progress.current instanceof Error) throw h.progress.current;
        return h.progress.current;
    },
}));

const { default: Home } = await import('../routes/Home');

const p = (over: Partial<ActivityProgress>): ActivityProgress => ({
    activityId: 'x',
    sectionsTotal: null,
    sectionsChecked: 0,
    earlierChecked: false,
    earlierDone: false,
    feedbackReleased: false,
    ...over,
});

describe('progressLabel — what a student reads (S1, D3, S3)', () => {
    it.each([
        ['nothing checked', p({}), 'Not started'],
        ['some of the current version', p({ sectionsTotal: 4, sectionsChecked: 2 }), 'In progress (2 of 4)'],
        ['all of the current version', p({ sectionsTotal: 4, sectionsChecked: 4 }), 'Done ✓'],
        ['checks with no total (before 0059): never guessed done', p({ sectionsChecked: 4 }), 'Started'],
        ['only an older, finished version', p({ earlierChecked: true, earlierDone: true }), 'Done (earlier version)'],
        ['only an older, unfinished version', p({ earlierChecked: true }), 'Started (earlier version)'],
        ['the current version outranks the older one', p({ sectionsTotal: 3, sectionsChecked: 1, earlierDone: true, earlierChecked: true }), 'In progress (1 of 3)'],
    ])('%s', (_name, input, label) => {
        expect(progressLabel(input)).toBe(label);
    });
});

function renderHome() {
    return render(
        <MemoryRouter>
            <Home />
        </MemoryRouter>,
    );
}

beforeEach(() => {
    h.progress.current = [];
});
afterEach(cleanup);

describe('Home shows a status per activity (S2)', () => {
    it('Done, in progress, not started — and Feedback ready', async () => {
        h.progress.current = [
            { activityId: 'a-done', sectionsTotal: 2, sectionsChecked: 2, earlierChecked: false, earlierDone: false, feedbackReleased: true },
            { activityId: 'a-half', sectionsTotal: 3, sectionsChecked: 1, earlierChecked: false, earlierDone: false, feedbackReleased: false },
            { activityId: 'a-none', sectionsTotal: null, sectionsChecked: 0, earlierChecked: false, earlierDone: false, feedbackReleased: false },
        ];
        renderHome();
        const row = async (title: string) => (await screen.findByRole('link', { name: new RegExp(title) }));
        expect(within(await row('Integers 1')).getByText('Done ✓ · Feedback ready')).toBeInTheDocument();
        expect(within(await row('Integers 2')).getByText('In progress (1 of 3)')).toBeInTheDocument();
        expect(within(await row('Integers 3')).getByText('Not started')).toBeInTheDocument();
    });

    it('a failed progress read keeps every activity, with its date', async () => {
        h.progress.current = new Error('offline');
        renderHome();
        const link = await screen.findByRole('link', { name: /Integers 2/ });
        expect(within(link).getByText(/^Added /)).toBeInTheDocument();
        expect(screen.queryByText('Not started')).toBeNull();
    });
});

describe('Continue and Hide done (2026-11-15)', () => {
    beforeEach(() => {
        window.localStorage.clear();
        h.progress.current = [
            p({ activityId: 'a-done', sectionsTotal: 2, sectionsChecked: 2 }),
            p({ activityId: 'a-half', sectionsTotal: 2, sectionsChecked: 1 }),
        ];
    });
    afterEach(() => window.localStorage.clear());

    it('offers the activity last opened on this device while it is unfinished', async () => {
        window.localStorage.setItem('student-last-opened:stu-1', 'a-half');
        const { container } = renderHome();
        const card = await waitFor(() => {
            const el = container.querySelector('[data-continue]');
            if (!el) throw new Error('no card yet');
            return el;
        });
        expect(card).toHaveAttribute('href', '/a/a-half');
        expect(card).toHaveTextContent('Integers 2');
    });

    it('the Continue card carries its class to the viewer (E-5, R8a)', async () => {
        window.localStorage.setItem('student-last-opened:stu-1', 'a-half');
        function Landed() {
            const state = useLocation().state as { classId?: string } | null;
            return <p data-testid="landed">{state?.classId ?? 'none'}</p>;
        }
        const { container } = render(
            <MemoryRouter>
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/a/:activityId" element={<Landed />} />
                </Routes>
            </MemoryRouter>,
        );
        const card = await waitFor(() => {
            const el = container.querySelector('[data-continue]');
            if (!el) throw new Error('no card yet');
            return el;
        });
        fireEvent.click(card);
        expect(await screen.findByTestId('landed')).toHaveTextContent('c1');
    });

    it('offers nothing when the last one is finished, or another student opened it', async () => {
        window.localStorage.setItem('student-last-opened:stu-1', 'a-done');
        window.localStorage.setItem('student-last-opened:someone-else', 'a-half');
        const { container } = renderHome();
        await screen.findByText('Integers 1');
        await screen.findByText(/Done ✓/);
        expect(container.querySelector('[data-continue]')).toBeNull();
    });

    it('Hide done folds finished work away, says how much, and is remembered', async () => {
        renderHome();
        fireEvent.click(await screen.findByRole('button', { name: 'Hide done' }));
        expect(screen.queryByText('Integers 1')).toBeNull();
        expect(screen.getByText('1 done activity hidden')).toBeInTheDocument();
        expect(window.localStorage.getItem('student-home-hide-done:stu-1')).toBe('1');
        cleanup();
        renderHome();
        expect(await screen.findByRole('button', { name: 'Show done' })).toHaveAttribute('aria-pressed', 'true');
    });

    it('a finished activity with feedback ready is never hidden', async () => {
        h.progress.current = [p({ activityId: 'a-done', sectionsTotal: 2, sectionsChecked: 2, feedbackReleased: true })];
        window.localStorage.setItem('student-home-hide-done:stu-1', '1');
        renderHome();
        expect(await screen.findByText('Integers 1')).toBeInTheDocument();
    });
});

describe('an activity opened from Home carries its class (E-5, R8a)', () => {
    function Landed() {
        const state = useLocation().state as { classId?: string } | null;
        return <p data-testid="landed">{state?.classId ?? 'none'}</p>;
    }
    it("the class row's link passes the class id to the viewer", async () => {
        render(
            <MemoryRouter>
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/a/:activityId" element={<Landed />} />
                </Routes>
            </MemoryRouter>,
        );
        fireEvent.click(await screen.findByRole('link', { name: /Integers 2/ }));
        expect(await screen.findByTestId('landed')).toHaveTextContent('c1');
    });
});
