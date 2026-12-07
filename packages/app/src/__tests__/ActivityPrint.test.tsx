// @vitest-environment jsdom
// =============================================================================
// ActivityPrint.test.tsx — the teacher print route on the viewer tree (S5.5 T4)
// -----------------------------------------------------------------------------
// The route cannot be driven in a browser without a signed-in teacher, so the
// behaviour that matters is pinned here instead. Four things, in the order they
// would hurt:
//
//  1. SAVING A PRINT SETTING MUST NOT EAT EDITOR WORK (ruling D20A). The old
//     route wrote back the whole document THIS tab loaded, so a teacher with
//     the editor open in another tab could lose that work by nudging a margin
//     here — silently, no error, no trace. The regression pin puts newer
//     content in the database between load and save and asserts it survives.
//
//  2. The rendered document is SANITIZED and SHUFFLED. Components get the same
//     shape a student gets (so an answer cannot reach paper by accident), and
//     an ordering question never prints in authored order (D15A) — which for
//     that block type would be the answer key printed as the worksheet.
//
//  3. The answer key appears only when asked, and disappears again. Both
//     directions, because "it turned on" is the half that gets tested and
//     "it turned off" is the half that ships broken.
//
//  4. Content goes through the upgrade seam before validation (D23C), so the
//     first schema migration does not tell teachers their activity "could not
//     be read".
// =============================================================================

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createElement } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { ActivityDocument } from '@activity/schema';
import { authoredFixtureDocument } from '@activity/viewer/fixtures';

const ACTIVITY_ID = 'aaaaaaaa-0000-4000-8000-000000000001';

const h = vi.hoisted(() => ({
    /** What `activities` currently holds. Tests mutate it mid-flight to model a
     *  second tab writing while this page is open. */
    row: { current: null as Record<string, unknown> | null },
    /** Non-null models the activities SELECT failing outright (A12). */
    loadError: { current: null as { message: string } | null },
    version: { current: null as Record<string, unknown> | null },
    /** Every update payload that LANDED (its updated_at guard matched), in order. */
    updates: [] as Array<Record<string, unknown>>,
    /** Every guarded update that matched nothing (the row moved: C10). */
    refused: { current: 0 },
    /** Runs once, between the route's read and its write — another tab saving. */
    beforeWrite: { current: null as (() => void) | null },
    /** The document the container was handed (see the viewer mock). */
    servedDoc: { current: null as unknown },
}));

vi.mock('../lib/supabase', () => {
    const activities = () => ({
        select: () => ({
            eq: () => ({
                is: () => ({
                    maybeSingle: async () => ({
                        data: h.loadError.current ? null : h.row.current,
                        error: h.loadError.current,
                    }),
                }),
            }),
        }),
        // The real update's shape: .eq filters, then .select('updated_at').
        // An `updated_at` filter is the C10 guard: it matches only the row's
        // current token, and a landed write gets a fresh SERVER token.
        update: (payload: Record<string, unknown>) => {
            const filters: Record<string, unknown> = {};
            const builder = {
                eq: (column: string, value: unknown) => {
                    filters[column] = value;
                    return builder;
                },
                select: async () => {
                    const hook = h.beforeWrite.current;
                    h.beforeWrite.current = null;
                    hook?.();
                    const row = h.row.current;
                    if (!row || ('updated_at' in filters && filters.updated_at !== row.updated_at)) {
                        h.refused.current += 1;
                        return { data: [], error: null };
                    }
                    h.updates.push(payload);
                    const stamped = `server-${h.updates.length}`;
                    h.row.current = { ...row, ...payload, updated_at: stamped };
                    return { data: [{ updated_at: stamped }], error: null };
                },
            };
            return builder;
        },
    });
    const versions = () => ({
        select: () => ({
            eq: () => ({
                single: async () => ({ data: h.version.current, error: null }),
            }),
        }),
    });
    return {
        supabase: {
            from: (table: string) =>
                table === 'activities' ? activities() : versions(),
        },
        supabaseConfigured: true,
    };
});

// The foldable is still the renderer's iframe document until T5; building it in
// jsdom would measure nothing useful and is not what these tests are about.
vi.mock('../lib/foldable', () => ({
    buildFoldableDocument: async () => '<html></html>',
}));

// Capture the document the container is actually handed, while still rendering
// the REAL container. Needed because sanitization is not observable in the DOM:
// components read answers from the answer-key context and never from the block
// (which is D3A working), so an unsanitized document would render identically
// and leak only into memory and types. The assertion therefore has to look at
// the data, not the page.
vi.mock('@activity/viewer', async (importOriginal) => {
    const actual = await importOriginal<Record<string, unknown>>();
    const Real = actual.ViewerContainer as (props: unknown) => unknown;
    return {
        ...actual,
        ViewerContainer: (props: { document: unknown }) => {
            h.servedDoc.current = props.document;
            return createElement(Real as never, props as never);
        },
    };
});

const { default: ActivityPrint } = await import('../routes/ActivityPrint');

function authored() {
    // A real authored document, through the real schema — the same fixtures the
    // viewer's own suites use, so this route is exercised against realistic
    // content rather than a hand-made stub.
    return ActivityDocument.parse(authoredFixtureDocument());
}

function renderRoute() {
    return render(
        <MemoryRouter initialEntries={[`/activity/${ACTIVITY_ID}/print`]}>
            <Routes>
                <Route path="/activity/:id/print" element={<ActivityPrint />} />
            </Routes>
        </MemoryRouter>,
    );
}

beforeEach(() => {
    h.updates.length = 0;
    h.refused.current = 0;
    h.beforeWrite.current = null;
    h.row.current = { id: ACTIVITY_ID, title: 'T', draft_content: authored(), current_version_id: null };
    h.loadError.current = null;
    h.version.current = null;
    // The stale-build retry is session-scoped, so a spent guard would leak
    // between cases and quietly turn the reload assertions vacuous.
    window.sessionStorage.clear();
});
afterEach(cleanup);

describe('loading', () => {
    it('renders the worksheet from the draft', async () => {
        renderRoute();
        await waitFor(() =>
            expect(document.querySelector('.viewer')).not.toBeNull(),
        );
        expect(document.querySelector('.viewer')?.getAttribute('data-viewer-mode'))
            .toBe('print');
    });

    it('falls back to the published version when there is no draft', async () => {
        h.row.current = {
            id: ACTIVITY_ID, title: 'T', draft_content: null,
            current_version_id: 'vvvvvvvv-0000-4000-8000-000000000001',
        };
        h.version.current = { content: authored() };

        renderRoute();
        await waitFor(() =>
            expect(document.querySelector('.viewer')).not.toBeNull(),
        );
    });

    it('says not found when the row is invisible (a foreign id reads the same)', async () => {
        h.row.current = null;
        renderRoute();
        expect(await screen.findByText('Activity not found')).toBeInTheDocument();
    });

    // THE STALE-BUILD RETRY SITS IN FRONT OF THESE TWO (2026-08-22). A document
    // this build cannot read is FAR more often a stale build than bad data —
    // index.html is precached, so a load after a deploy that added a block type
    // runs an old schema against a valid document. So the first failure reloads
    // once, and the message below is what a teacher sees when that retry has
    // already been spent, i.e. when the content really is unreadable.
    //
    // These cases spend the guard up front so they keep testing the message.
    // The reload itself is the case after them.
    function spendStaleBuildRetry() {
        window.sessionStorage.setItem(
            'activity-viewer:reloaded-for-stale-build',
            '1',
        );
    }

    it('reports unreadable content instead of rendering a broken sheet', async () => {
        spendStaleBuildRetry();
        h.row.current = {
            id: ACTIVITY_ID, title: 'T',
            draft_content: { schemaVersion: 1, nope: true },
            current_version_id: null,
        };
        renderRoute();
        expect(
            await screen.findByText("This activity's content could not be read."),
        ).toBeInTheDocument();
    });

    it('tries ONE reload first, in case this build is simply stale', async () => {
        // The teacher-facing point of the whole mechanism: after a deploy that
        // adds a block type, a precached index.html renders a perfectly valid
        // activity unreadable. Reloading adopts the new build; telling the
        // teacher their content is broken sends them to re-author it.
        const reload = vi.fn();
        const original = Object.getOwnPropertyDescriptor(window, 'location');
        Object.defineProperty(window, 'location', {
            configurable: true,
            value: { ...window.location, reload },
        });
        try {
            h.row.current = {
                id: ACTIVITY_ID, title: 'T',
                draft_content: { schemaVersion: 1, nope: true },
                current_version_id: null,
            };
            renderRoute();
            await waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
            // And it does NOT also show the error — the page is on its way out.
            expect(
                screen.queryByText("This activity's content could not be read."),
            ).toBeNull();
        } finally {
            if (original) Object.defineProperty(window, 'location', original);
        }
    });

    it('goes through the upgrade seam, so unversioned content fails honestly (D23C)', async () => {
        // No schemaVersion at all: the seam rejects it by name rather than the
        // parser rejecting it for some deeper reason.
        spendStaleBuildRetry();
        h.row.current = {
            id: ACTIVITY_ID, title: 'T',
            draft_content: { meta: {}, sections: [] },
            current_version_id: null,
        };
        renderRoute();
        expect(
            await screen.findByText("This activity's content could not be read."),
        ).toBeInTheDocument();
    });
});

describe('what the components are handed', () => {
    it('hands the container a SANITIZED document, with no answer fields in it', async () => {
        renderRoute();
        await waitFor(() => expect(h.servedDoc.current).not.toBeNull());

        // Data, not DOM. A first version of this test checked the rendered page
        // and could not fail: components read answers from the answer-key
        // context and never from the block, so an unsanitized document renders
        // identically. That is D3A working — and exactly why the leak has to be
        // caught here, before some future component reads a field that should
        // never have been in its props.
        const secrets: string[] = [];
        const scan = (value: unknown, path: string): void => {
            if (Array.isArray(value)) {
                value.forEach((item, i) => scan(item, `${path}[${i}]`));
                return;
            }
            if (value === null || typeof value !== 'object') return;
            for (const [key, child] of Object.entries(value)) {
                // The answer-bearing field names the sanitizer strips: a blank's
                // answer, a choice's correctness, a matching key.
                if (
                    key === 'answer' ||
                    key === 'acceptableAnswers' ||
                    key === 'correct' ||
                    (key === 'key' && typeof child === 'object')
                ) {
                    secrets.push(`${path}.${key}`);
                }
                scan(child, `${path}.${key}`);
            }
        };
        scan(h.servedDoc.current, 'doc');

        expect(
            secrets,
            'answer fields reached the rendered document — the route must ' +
                'sanitize before handing it to the container',
        ).toEqual([]);

        // And nothing is marked, since no answer key was requested.
        expect(document.querySelectorAll('[data-answer-key]')).toHaveLength(0);
    });

    it('never prints an ordering question in its authored order (D15A)', async () => {
        renderRoute();
        await waitFor(() =>
            expect(document.querySelector('.viewer-ordering__list')).not.toBeNull(),
        );

        const printed = Array.from(
            document.querySelectorAll('.viewer-ordering__item'),
        ).map((li) => li.getAttribute('data-item-id'));
        const authoredOrder = (() => {
            const doc = authored();
            for (const section of doc.sections)
                for (const row of section.rows)
                    for (const column of row.columns)
                        for (const block of column.blocks)
                            if (block.type === 'ordering')
                                return block.items.map((item) => item.id);
            return [];
        })();

        expect(printed.length).toBe(authoredOrder.length);
        expect(printed).not.toEqual(authoredOrder);
    });
});

describe('the answer key, both directions', () => {
    it('appears when asked and disappears when unasked', async () => {
        const { container } = renderRoute();
        await waitFor(() =>
            expect(document.querySelector('.viewer')).not.toBeNull(),
        );

        const toggle = screen.getByLabelText(/show answers/i);
        expect(container.querySelectorAll('[data-answer-key]')).toHaveLength(0);

        toggle.click();
        await waitFor(() =>
            expect(
                container.querySelectorAll('[data-answer-key]').length,
            ).toBeGreaterThan(0),
        );

        // The direction that ships broken: turning it back OFF.
        toggle.click();
        await waitFor(() =>
            expect(container.querySelectorAll('[data-answer-key]')).toHaveLength(0),
        );
    });
});

describe('the teacher guide (D50, teacher-guides.md TG-5)', () => {
    const GUIDE_TEXT = 'GUIDE_SENTINEL watch for the inverted ratio';
    function guidedDoc() {
        const doc = authored();
        (doc as unknown as Record<string, unknown>).teacherGuide = {
            blocks: [
                {
                    id: '55555555-5555-4555-8555-555555555554',
                    type: 'paragraph',
                    content: [{ type: 'text', text: GUIDE_TEXT }],
                },
            ],
        };
        return ActivityDocument.parse(doc);
    }

    it('is page one of the ANSWER KEY only, and never in the served document', async () => {
        h.row.current = { id: ACTIVITY_ID, title: 'T', draft_content: guidedDoc(), current_version_id: null };
        const { container } = renderRoute();
        await waitFor(() =>
            expect(document.querySelector('.viewer')).not.toBeNull(),
        );
        // Student copy: no guide on the page, none in the document handed over.
        expect(container.querySelector('[data-teacher-guide]')).toBeNull();
        expect(container.textContent).not.toContain('GUIDE_SENTINEL');
        expect(JSON.stringify(h.servedDoc.current)).not.toContain('GUIDE_SENTINEL');

        screen.getByLabelText(/show answers/i).click();
        await waitFor(() =>
            expect(container.querySelector('[data-teacher-guide]')).not.toBeNull(),
        );
        const guide = container.querySelector('[data-teacher-guide]')!;
        expect(guide.textContent).toContain(GUIDE_TEXT);
        // Before the worksheet's own content, i.e. page one.
        const firstSection = container.querySelector('.viewer-section, section');
        if (firstSection) {
            expect(
                guide.compareDocumentPosition(firstSection) & Node.DOCUMENT_POSITION_FOLLOWING,
            ).toBeTruthy();
        }
        // Still never in the SERVED document: it rides a separate prop.
        expect(JSON.stringify(h.servedDoc.current)).not.toContain('GUIDE_SENTINEL');

        screen.getByLabelText(/show answers/i).click();
        await waitFor(() =>
            expect(container.querySelector('[data-teacher-guide]')).toBeNull(),
        );
    });
});

describe('seeded values on the print surface (wishlist #6, R9/D6)', () => {
    function seededDoc() {
        const doc = authored();
        (doc.meta as Record<string, unknown>).seedVars = [
            { name: 'a', spec: { kind: 'int', min: 2, max: 9 } },
        ];
        doc.sections[0]!.rows.unshift({
            id: '99999999-9999-4999-8999-999999999998',
            columns: [
                {
                    id: '88888888-8888-4888-8888-888888888887',
                    blocks: [
                        {
                            id: '77777777-7777-4777-8777-777777777776',
                            type: 'fill_in_blank',
                            content: [
                                { type: 'text', text: 'SEEDMARK You have {a} pens. Twice: ' },
                                {
                                    type: 'blank',
                                    id: '66666666-6666-4666-8666-666666666665',
                                    answer: '2*a',
                                    answerType: 'numeric',
                                    width: 6,
                                },
                            ],
                        } as never,
                    ],
                },
            ],
        } as never);
        return doc;
    }

    it('prints VALUES (not templates), reseeds per version, and evaluates the key', async () => {
        h.row.current = { id: ACTIVITY_ID, title: 'T', draft_content: seededDoc(), current_version_id: null };
        renderRoute();
        await waitFor(() => expect(document.querySelector('.viewer')).not.toBeNull());

        const marked = () =>
            Array.from(document.querySelectorAll('p, span, div')).find((el) =>
                (el.textContent ?? '').includes('SEEDMARK'),
            )?.textContent ?? '';
        // Substituted, and inside the declared range.
        const v1Text = marked();
        expect(v1Text).not.toContain('{a}');
        const v1 = Number(/You have (\d) pens/.exec(v1Text)?.[1]);
        expect(v1).toBeGreaterThanOrEqual(2);
        expect(v1).toBeLessThanOrEqual(9);

        // The answer key resolves the EXPRESSION to this printing's literal.
        screen.getByLabelText(/show answers/i).click();
        await waitFor(() =>
            expect(document.querySelectorAll('[data-answer-key]').length).toBeGreaterThan(0),
        );
        // The key fills the blank's INPUT value (not textContent) — read the
        // inputs, or this assertion is vacuous (mutation-caught: dropping the
        // key resolution left both textContent checks green).
        const keyed = Array.from(
            // The key prints its answer as text since 2026-12-08 (print stress #3).
            document.querySelectorAll<HTMLElement>('[data-answer-key="filled"]'),
        ).map((el) => el.textContent ?? '');
        expect(keyed).toContain(String(2 * v1));
        expect(keyed).not.toContain('2*a');

        // A different print VERSION is a different paper: reseeded values.
        // (Versions B–D: at least one differs from A — three independent
        // draws of an 8-wide range all landing on A's value is ~0.2%, and the
        // draw is DETERMINISTIC, so this can never flake: it either always
        // passes or the seeding broke.)
        const versionInput = screen.getByLabelText(/version/i);
        let differed = false;
        for (let v = 2; v <= 4 && !differed; v++) {
            fireEvent.change(versionInput, { target: { value: String(v) } });
            await waitFor(() => expect(marked()).not.toContain('{a}'));
            const vn = Number(/You have (\d) pens/.exec(marked())?.[1]);
            if (vn !== v1) differed = true;
        }
        expect(differed).toBe(true);
    });
});

describe('seeded aggregates + list spellings on the print surface (2026-11-20)', () => {
    // The stress test's question 72: a `sample` inside mean()/max()/min().
    // The engine has no arrays, so the bracketed bound form never evaluated
    // and the key printed "mean([62,88,…" — and a list value authored as
    // "1.50" printed "$1.5". Both read off the RENDERED page.
    function aggregateDoc() {
        const doc = authored();
        (doc.meta as Record<string, unknown>).seedVars = [
            { name: 'p', spec: { kind: 'list', values: [1.5, 1.75, 2.25], text: ['1.50', '1.75', '2.25'] } },
            { name: 'scores', spec: { kind: 'sample', n: 8, min: 55, max: 99 } },
        ];
        doc.sections[0]!.rows.unshift({
            id: '99999999-9999-4999-8999-999999999997',
            columns: [
                {
                    id: '88888888-8888-4888-8888-888888888886',
                    blocks: [
                        {
                            id: '77777777-7777-4777-8777-777777777775',
                            type: 'fill_in_blank',
                            content: [
                                { type: 'text', text: 'AGGMARK Pens at ${p} each. Scores {scores}. Mean ' },
                                {
                                    type: 'blank',
                                    id: '66666666-6666-4666-8666-666666666664',
                                    answer: 'mean(scores)',
                                    answerType: 'numeric',
                                    tolerance: 0.01,
                                    width: 6,
                                },
                                { type: 'text', text: ' range ' },
                                {
                                    type: 'blank',
                                    id: '66666666-6666-4666-8666-666666666663',
                                    answer: 'max(scores) - min(scores)',
                                    answerType: 'numeric',
                                    width: 6,
                                },
                            ],
                        } as never,
                    ],
                },
            ],
        } as never);
        return doc;
    }

    it('keys the evaluated mean and range of THIS printing, and prints the list value as written', async () => {
        h.row.current = { id: ACTIVITY_ID, title: 'T', draft_content: aggregateDoc(), current_version_id: null };
        renderRoute();
        await waitFor(() => expect(document.querySelector('.viewer')).not.toBeNull());
        const text =
            Array.from(document.querySelectorAll('p, span, div')).find((el) =>
                (el.textContent ?? '').includes('AGGMARK'),
            )?.textContent ?? '';
        // The list value keeps its trailing zero.
        expect(text).toMatch(/Pens at \$(1\.50|1\.75|2\.25) each/);
        const scores = (/Scores ([\d, ]+)\./.exec(text)?.[1] ?? '').split(',').map((s) => Number(s.trim()));
        expect(scores).toHaveLength(8);

        screen.getByLabelText(/show answers/i).click();
        await waitFor(() =>
            expect(document.querySelectorAll('[data-answer-key="filled"]').length).toBeGreaterThan(0),
        );
        const keyed = Array.from(
            // The key prints its answer as text since 2026-12-08 (print stress #3).
            document.querySelectorAll<HTMLElement>('[data-answer-key="filled"]'),
        ).map((el) => el.textContent ?? '');
        const mean = scores.reduce((a, b) => a + b, 0) / scores.length;
        // Shown to the blank's ±0.01 since 2026-12-08 (print stress #15): two
        // places when the exact mean needs more, the exact value otherwise.
        const shown = String(mean).split('.')[1]?.length ?? 0;
        expect(keyed).toContain(shown > 2 ? mean.toFixed(2) : String(mean));
        expect(keyed).toContain(String(Math.max(...scores) - Math.min(...scores)));
        expect(keyed.some((k) => /mean|max|\[/.test(k))).toBe(false);
    });
});

describe('saving a print setting (ruling D20A)', () => {
    it('writes ONLY meta.print, so a concurrent editor edit survives', async () => {
        renderRoute();
        await waitFor(() =>
            expect(document.querySelector('.viewer')).not.toBeNull(),
        );

        // A second tab saves real editor work AFTER this page loaded.
        const edited = authored();
        edited.meta.title = 'Edited in another tab';
        h.row.current = {
            id: ACTIVITY_ID, title: 'T', draft_content: edited, current_version_id: null,
        };

        // Change a print setting here. fireEvent.change rather than a raw
        // dispatch: React tracks a controlled input's value on the node, and a
        // hand-built event slips past its onChange entirely.
        const fontSize = screen.getByLabelText(/body text/i);
        fireEvent.change(fontSize, { target: { value: '13' } });

        await waitFor(() => expect(h.updates.length).toBeGreaterThan(0), {
            timeout: 4000,
        });

        const written = h.updates.at(-1)!.draft_content as {
            meta: { title: string };
        };
        // The other tab's work is still there. Before D20A this assertion
        // failed: the route wrote back the stale document it had loaded.
        expect(written.meta.title).toBe('Edited in another tab');
    });

    it('saves over a draft still holding a retired problem block, writing it folded (review of fixes F1)', async () => {
        renderRoute();
        await waitFor(() => expect(document.querySelector('.viewer')).not.toBeNull());

        // The draft as stored: a `problem` block the schema no longer accepts.
        const stored = JSON.parse(JSON.stringify(authored())) as {
            sections: { rows: { columns: { blocks: unknown[] }[] }[] }[];
        };
        const problemId = '0e0e0e0e-0e0e-4e0e-8e0e-0e0e0e0e0e0e';
        stored.sections[0]!.rows[0]!.columns[0]!.blocks.unshift({
            id: problemId,
            type: 'problem',
            number: 1,
            content: [{ type: 'text', text: 'Find the slope.', marks: [] }],
            solution: [],
        });
        h.row.current = { ...h.row.current!, draft_content: stored };

        fireEvent.change(screen.getByLabelText(/body text/i), { target: { value: '13' } });
        await waitFor(() => expect(h.updates.length).toBeGreaterThan(0), { timeout: 4000 });

        const written = h.updates.at(-1)!.draft_content as typeof stored;
        expect(written.sections[0]!.rows[0]!.columns[0]!.blocks[0]).toEqual({
            id: problemId,
            type: 'paragraph',
            content: [{ type: 'text', text: 'Find the slope.', marks: [] }],
        });
    });

    it('never overwrites an editor save that lands between its read and its write (C10)', async () => {
        renderRoute();
        await waitFor(() =>
            expect(document.querySelector('.viewer')).not.toBeNull(),
        );
        h.row.current = { ...h.row.current!, updated_at: 'server-before' };

        // The other tab saves AFTER this page re-read the row, BEFORE it wrote.
        const raced = authored();
        raced.meta.title = 'Saved mid-write in another tab';
        h.beforeWrite.current = () => {
            h.row.current = {
                ...h.row.current!, draft_content: raced, updated_at: 'server-raced',
            };
        };

        fireEvent.change(screen.getByLabelText(/body text/i), { target: { value: '13' } });
        await waitFor(() => expect(h.updates.length).toBeGreaterThan(0), { timeout: 4000 });

        // The stale write was refused, the merge ran again on the newer draft,
        // and the other tab's work survived.
        expect(h.refused.current).toBe(1);
        const written = h.updates.at(-1)!.draft_content as { meta: { title: string } };
        expect(written.meta.title).toBe('Saved mid-write in another tab');
    });

    it('builds on the CURRENT published version when there is no draft, not the one it loaded (C10)', async () => {
        renderRoute();
        await waitFor(() =>
            expect(document.querySelector('.viewer')).not.toBeNull(),
        );
        // Another tab republished since this page loaded: the draft is gone and
        // the current version is the newer content.
        const republished = authored();
        republished.meta.title = 'Republished in another tab';
        h.version.current = { content: republished };
        h.row.current = {
            ...h.row.current!, draft_content: null, current_version_id: 'v-new', updated_at: 'server-pub',
        };

        fireEvent.change(screen.getByLabelText(/body text/i), { target: { value: '13' } });
        await waitFor(() => expect(h.updates.length).toBeGreaterThan(0), { timeout: 4000 });

        const written = h.updates.at(-1)!.draft_content as { meta: { title: string } };
        expect(written.meta.title).toBe('Republished in another tab');
    });
});

// -----------------------------------------------------------------------------
// Review C7 follow-up (2026-11-29): a print-settings save that can NEVER succeed
// as it stands says why and where, on this page, in the editor's words. It used
// to throw "Print settings failed validation; not saved." and the page showed
// only "Couldn't save".
// -----------------------------------------------------------------------------
describe('a print-settings save that cannot succeed (review C7 follow-up)', () => {
    /** Break the first multiple-choice question in the draft another tab saved,
     *  and say where it sits, counted the way the sentence counts. */
    function breakFirstMultipleChoice(): { sectionNumber: number; nth: number; of: number } {
        const doc = authored() as unknown as {
            sections: Array<{ rows: Array<{ columns: Array<{ blocks: Array<Record<string, unknown>> }> }> }>;
        };
        for (const [si, section] of doc.sections.entries()) {
            const blocks = section.rows.flatMap((r) => r.columns.flatMap((c) => c.blocks));
            const mcs = blocks.filter((b) => b.type === 'multiple_choice');
            if (mcs[0]) {
                mcs[0].choices = [];
                h.row.current = { ...h.row.current!, draft_content: doc };
                return { sectionNumber: si + 1, nth: 1, of: mcs.length };
            }
        }
        throw new Error('the fixture has no multiple-choice question');
    }

    it('names the place in the DRAFT, sends the teacher to the editor, and writes nothing', async () => {
        renderRoute();
        await waitFor(() => expect(document.querySelector('.viewer')).not.toBeNull());
        const where = breakFirstMultipleChoice();

        fireEvent.change(screen.getByLabelText(/body text/i), { target: { value: '13' } });
        const alert = await screen.findByRole('alert', {}, { timeout: 4000 });

        const which = where.of > 1 ? 'the 1st Multiple choice' : 'the Multiple choice';
        expect(alert.textContent).toMatch(
            new RegExp(
                `^Print settings can’t be saved: something in ${which} in Section ${where.sectionNumber}( \\(“[^”]+”\\))? isn’t valid\\. ` +
                    'Fix or remove it in the editor, then change a setting here to save again\\.$',
            ),
        );
        // The raw path and zod's words sit under Details, not in the sentence.
        const details = document.querySelector('[data-save-failed="permanent"] details code');
        expect(details?.textContent).toMatch(/^sections\.\d+\.rows\.\d+\.columns\.\d+\.blocks\.\d+\.choices: /);
        expect(screen.queryByText("Couldn't save")).toBeNull();
        expect(h.updates).toHaveLength(0);
    });

    it('says so when the published version it would build on cannot be read', async () => {
        renderRoute();
        await waitFor(() => expect(document.querySelector('.viewer')).not.toBeNull());
        h.version.current = { content: { not: 'an activity' } };
        h.row.current = { ...h.row.current!, draft_content: null, current_version_id: 'v-bad', updated_at: 'server-pub' };

        fireEvent.change(screen.getByLabelText(/body text/i), { target: { value: '13' } });
        const alert = await screen.findByRole('alert', {}, { timeout: 4000 });
        expect(alert.textContent).toBe(
            'Print settings can’t be saved: this activity’s published version can’t be read by this version of the app. Refresh the page and try again.',
        );
        expect(h.updates).toHaveLength(0);
    });
});

// -----------------------------------------------------------------------------
// A12 (eng-review 2026-08-06): a non-owner NEVER reaches a rendered key.
// -----------------------------------------------------------------------------
// Route-level protection for the answer key is one RLS policy deep
// (s5.5-audit missed-6): RequireAuth checks session only, so a signed-in
// STUDENT can navigate here — what stops them is activities_select_own
// returning no row, after which extractAnswerKey must never have anything to
// run on. Correct design, previously untested at every level: nothing
// asserted the empty/error branches land on their screens rather than a
// rendered key.
describe('non-owner / failed load never renders a key (A12)', () => {
    it('RLS-empty load (the not-my-activity case) → not-found screen, zero key nodes', async () => {
        h.row.current = null; // RLS filters foreign rows: no row, no error
        renderRoute();
        await waitFor(() =>
            expect(screen.getByText('Activity not found')).toBeInTheDocument(),
        );
        expect(document.querySelector('.viewer')).toBeNull();
        expect(document.querySelectorAll('[data-answer-key]')).toHaveLength(0);
    });

    it('failed fetch → error screen, zero key nodes', async () => {
        h.loadError.current = { message: 'permission denied for table activities' };
        renderRoute();
        await waitFor(() =>
            expect(
                screen.getByText(/permission denied for table activities/),
            ).toBeInTheDocument(),
        );
        expect(document.querySelector('.viewer')).toBeNull();
        expect(document.querySelectorAll('[data-answer-key]')).toHaveLength(0);
    });
});
