// @vitest-environment jsdom
// =============================================================================
// Classes.test.tsx — the 3.1C assertion gate in the create-class flow
// -----------------------------------------------------------------------------
// The compliance-critical behavior: a class cannot be created until the
// teacher picks ONE of the two age statements (U-1, 2026-10-06; it was a
// single 13+ checkbox before), both render in their exact AGE_STATEMENTS
// wording, nothing is picked by default, and the choice RESETS after a
// successful create (each class is its own record — no sticky consent). An
// existing class's teacher can confirm the other statement (U-2).
// =============================================================================

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';

const h = vi.hoisted(() => {
    const listResult: { current: { data: unknown; error: unknown } } = {
        current: { data: [], error: null },
    };
    // countActiveStudents: classes?select=id,class_members(count) — rejected
    // unless a test sets it, so the cards show plain "Roster" by default.
    const countResult: { current: Promise<{ data: unknown; error: unknown }> | null } = { current: null };
    const archivedResult: { current: { data: unknown; error: unknown } } = { current: { data: [], error: null } };
    const update = vi.fn();
    const from = vi.fn((table: string) => {
        if (table === 'classes') {
            const qb: Record<string, unknown> = {
                select: () => qb,
                order: () => Promise.resolve(listResult.current),
                // Bound to its arguments: the count must leave removed students out.
                is: (column: string, value: unknown) =>
                    // 0116: listClasses reads OPEN classes only, then orders.
                    column === 'archived_at' && value === null
                        ? qb
                        : column === 'class_members.removed_at' && value === null
                        ? (countResult.current ?? Promise.reject(new Error('no count in this test')))
                        : Promise.reject(new Error(`count without the removed filter: ${column}`)),
                // 0116: the Archived classes list (archived_at not null).
                not: () => ({ order: () => Promise.resolve(archivedResult.current) }),
                // E-1 rename: update(name).eq(id).select('name').single()
                update: (patch: { name: string }) => {
                    update(patch);
                    const chain: Record<string, unknown> = {
                        eq: () => chain,
                        select: () => chain,
                        single: () => Promise.resolve({ data: { name: patch.name }, error: null }),
                    };
                    return chain;
                },
            };
            return qb;
        }
        throw new Error(`unexpected table ${table}`);
    });
    // Creation goes through the audited create_class RPC since 0027 (E-2);
    // the direct INSERT is privilege-dead, so the mock exposes rpc only.
    // Wide return type: mockImplementation swaps shapes per test (list rows
    // vs the created-class object), and never[] would reject the latter —
    // the exact TS2322 a stale local .tsbuildinfo hid until CI's cold check.
    const rpc = vi.fn(
        (): Promise<{ data: unknown; error: unknown }> =>
            Promise.resolve({ data: [], error: null }),
    );
    return { listResult, countResult, archivedResult, from, rpc, update };
});

vi.mock('../lib/supabase', () => ({
    supabase: { from: h.from, rpc: h.rpc },
}));
// G-5: restoring a class re-reads the class activities (counted here).
const ca = vi.hoisted(() => ({ list: vi.fn(async () => []) }));
vi.mock('../lib/classActivities', async (importActual) => ({
    ...(await importActual<typeof import('../lib/classActivities')>()),
    listTeacherClassActivities: ca.list,
    listPublishedActivities: async () => [],
}));
// DD-4: the class's today, for the "due this week" count.
vi.mock('../lib/dueDates', async (orig) => ({
    ...(await orig<typeof import('../lib/dueDates')>()),
    classLocalDate: vi.fn(async () => '2026-11-13'),
}));
// PP-11: the role decides whether the timezone control renders.
const sess = vi.hoisted(() => ({ role: undefined as string | undefined }));
vi.mock('../lib/SessionContext', () => ({
    useSession: () => ({
        session: { user: { id: 'teacher-1' } },
        loading: false,
        role: sess.role,
    }),
}));

import Classes from '../routes/Classes';
import { AGE_STATEMENT_PROMPT, AGE_STATEMENTS, ASSERTION_TEXT_VERSION } from '../lib/classes';
import { joinInstructions } from '../lib/classTeacher';

function renderClasses() {
    return render(
        <MemoryRouter>
            <Classes />
        </MemoryRouter>,
    );
}

function createdRpcResult() {
    return Promise.resolve({
        data: {
            id: 'c-new',
            name: 'Algebra I — Period 2',
            join_code: 'ABC234',
            expected_domain: null,
            age_assertion_at: '2026-07-28T00:00:00Z',
            assertion_text_version: ASSERTION_TEXT_VERSION,
            includes_under_13: false,
            created_at: '2026-07-28T00:00:00Z',
        },
        error: null,
    });
}

beforeEach(() => {
    h.archivedResult.current = { data: [], error: null };
    h.listResult.current = { data: [], error: null };
    h.countResult.current = null;
    h.update.mockClear();
    h.rpc.mockClear().mockImplementation(() => createdRpcResult());
});
afterEach(cleanup);

describe('Classes create flow — the age statement (U-1)', () => {
    const choices = () => screen.getAllByRole('radio') as HTMLInputElement[];

    it('renders both statements in their exact wording, with NOTHING picked by default', async () => {
        renderClasses();
        fireEvent.click(await screen.findByRole('button', { name: 'New class' }));
        expect(screen.getByText(AGE_STATEMENT_PROMPT)).toBeTruthy();
        expect(screen.getByLabelText(AGE_STATEMENTS.thirteenPlus)).toBeTruthy();
        expect(screen.getByLabelText(AGE_STATEMENTS.under13)).toBeTruthy();
        expect(choices()).toHaveLength(2);
        expect(choices().some((r) => r.checked)).toBe(false);
        expect(screen.queryByRole('checkbox')).toBeNull();
    });

    it('create is disabled until a name AND one of the statements are present', async () => {
        renderClasses();
        fireEvent.click(await screen.findByRole('button', { name: 'New class' }));
        const create = screen.getByRole('button', {
            name: 'Create class',
        }) as HTMLButtonElement;
        expect(create.disabled).toBe(true);

        fireEvent.change(screen.getByLabelText('Class name'), {
            target: { value: 'Algebra I — Period 2' },
        });
        expect(create.disabled).toBe(true); // name alone is not enough
        expect(screen.getByText('The age confirmation is required.')).toBeTruthy();

        fireEvent.click(screen.getByLabelText(AGE_STATEMENTS.thirteenPlus));
        expect(create.disabled).toBe(false);
    });

    it('a 13-or-older create sends that choice, stamps the version and RESETS the choice', async () => {
        renderClasses();
        fireEvent.click(await screen.findByRole('button', { name: 'New class' }));
        fireEvent.change(screen.getByLabelText('Class name'), {
            target: { value: 'Algebra I — Period 2' },
        });
        fireEvent.click(screen.getByLabelText(AGE_STATEMENTS.thirteenPlus));
        fireEvent.click(screen.getByRole('button', { name: 'Create class' }));

        await screen.findByText('ABC234');
        expect(h.rpc).toHaveBeenCalledWith(
            'create_class',
            expect.objectContaining({
                p_assertion_text_version: ASSERTION_TEXT_VERSION,
                p_includes_under_13: false,
            }),
        );

        // Re-open the form: the choice must NOT be remembered.
        fireEvent.click(screen.getByRole('button', { name: 'New class' }));
        await waitFor(() => {
            const fresh = screen.getAllByRole('radio') as HTMLInputElement[];
            expect(fresh.some((r) => r.checked)).toBe(false);
        });
    });

    it('a re-read that lands before the create reply does not show the class twice (review of fixes F6)', async () => {
        renderClasses();
        fireEvent.click(await screen.findByRole('button', { name: 'New class' }));
        fireEvent.change(screen.getByLabelText('Class name'), { target: { value: 'Algebra I — Period 2' } });
        fireEvent.click(screen.getByLabelText(AGE_STATEMENTS.thirteenPlus));

        // create_class commits on the server, but its reply is slow.
        let reply!: () => void;
        h.rpc.mockImplementation(() => new Promise((r) => (reply = () => r(createdRpcResult()))));
        fireEvent.click(screen.getByRole('button', { name: 'Create class' }));
        await waitFor(() => expect(h.rpc).toHaveBeenCalledWith('create_class', expect.anything()));

        // A tab-return re-read starts after the commit and lands first.
        const { data: created } = await createdRpcResult();
        h.listResult.current = { data: [created], error: null };
        const clock = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 10 * 60_000);
        try {
            act(() => {
                window.dispatchEvent(new Event('focus'));
            });
            await screen.findByText('ABC234');
            await act(async () => reply());
        } finally {
            clock.mockRestore();
        }
        await waitFor(() => expect(screen.getAllByText('ABC234')).toHaveLength(1));
        expect(screen.getAllByText('Algebra I — Period 2')).toHaveLength(1);
    });

    it('an under-13 create sends THAT choice, and the card says which statement the class carries', async () => {
        h.rpc.mockImplementation(() =>
            Promise.resolve({
                data: {
                    id: 'c-y7', name: 'Year 7 Maths', join_code: 'Y7Y7Y7', expected_domain: null,
                    age_assertion_at: '2026-10-06T00:00:00Z', assertion_text_version: ASSERTION_TEXT_VERSION,
                    includes_under_13: true, created_at: '2026-10-06T00:00:00Z',
                },
                error: null,
            }),
        );
        renderClasses();
        fireEvent.click(await screen.findByRole('button', { name: 'New class' }));
        fireEvent.change(screen.getByLabelText('Class name'), { target: { value: 'Year 7 Maths' } });
        fireEvent.click(screen.getByLabelText(AGE_STATEMENTS.under13));
        fireEvent.click(screen.getByRole('button', { name: 'Create class' }));
        await screen.findByText('Y7Y7Y7');
        expect(h.rpc).toHaveBeenCalledWith('create_class', expect.objectContaining({ p_includes_under_13: true }));
        expect(screen.getByTestId('class-age-statement').textContent).toMatch(
            /^Includes students under 13, school authorized · confirmed /,
        );
    });
});

describe('an existing class — changing the age confirmation (U-2)', () => {
    beforeEach(() => {
        h.listResult.current = {
            data: [{
                id: 'class-1', name: 'Algebra I — Period 3', join_code: 'QX7M2P', expected_domain: null,
                age_assertion_at: '2026-08-12T00:00:00Z', assertion_text_version: '2026-08-15-draft-3',
                includes_under_13: false, created_at: '2026-08-12T00:00:00Z',
            }],
            error: null,
        };
    });

    // DD-4 (docs/design/due-dates.md): the card counts what's due this week.
    it('the card says how many activities are due in the next 7 days, and links to progress', async () => {
        const row = (activityId: string, dueOn: string | null) => ({
            classId: 'class-1', activityId, title: activityId, addedAt: '2026-11-01T00:00:00Z', published: true, dueOn,
        });
        ca.list.mockResolvedValue([
            row('a-today', '2026-11-13'),
            row('a-thu', '2026-11-19'),
            row('a-next', '2026-11-20'), // 7 days out: not "this week"
            row('a-past', '2026-11-12'),
            row('a-none', null),
        ] as never);
        renderClasses();
        const link = await screen.findByRole('link', { name: /^2 due this week: / });
        expect(link.getAttribute('href')).toBe('/classes/class-1/progress');
        ca.list.mockResolvedValue([]);
    });

    // E-1 (ui-review-group-e.md): rename a class in place.
    it('Rename edits the name in place; Escape cancels; an empty name cannot be saved', async () => {
        renderClasses();
        fireEvent.click(await screen.findByRole('button', { name: /^Rename: / }));
        const input = screen.getByRole('textbox', { name: 'Class name' }) as HTMLInputElement;
        fireEvent.change(input, { target: { value: '   ' } });
        expect((screen.getByRole('button', { name: 'Save' }) as HTMLButtonElement).disabled).toBe(true);
        fireEvent.keyDown(input, { key: 'Escape' });
        expect(screen.queryByRole('textbox', { name: 'Class name' })).toBeNull();
        expect(h.update).not.toHaveBeenCalled();

        fireEvent.click(screen.getByRole('button', { name: /^Rename: / }));
        fireEvent.change(screen.getByRole('textbox', { name: 'Class name' }), { target: { value: '  Algebra 1B ' } });
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect(await screen.findByRole('button', { name: 'Rename: Algebra 1B' })).toBeTruthy();
        expect(h.update).toHaveBeenCalledWith({ name: 'Algebra 1B' });
    });

    it('the card says which statement the class carries, and re-confirming asks the server and updates it', async () => {
        h.rpc.mockImplementation(() =>
            Promise.resolve({
                data: { id: 'class-1', includes_under_13: true, age_assertion_at: '2026-10-06T01:00:00Z', assertion_text_version: ASSERTION_TEXT_VERSION },
                error: null,
            }),
        );
        renderClasses();
        const statement = await screen.findByTestId('class-age-statement');
        expect(statement.textContent).toMatch(/^All students 13 or older · confirmed /);

        fireEvent.click(screen.getByRole('button', { name: /^Change age confirmation: / }));
        const radios = screen.getAllByRole('radio') as HTMLInputElement[];
        // Nothing pre-picked, not even the statement the class carries now.
        expect(radios.some((r) => r.checked)).toBe(false);
        const confirm = screen.getByRole('button', { name: 'Confirm' }) as HTMLButtonElement;
        expect(confirm.disabled).toBe(true);

        fireEvent.click(screen.getByLabelText(AGE_STATEMENTS.under13));
        fireEvent.click(confirm);
        await waitFor(() =>
            expect(screen.getByTestId('class-age-statement').textContent).toMatch(
                /^Includes students under 13, school authorized · confirmed /,
            ),
        );
        expect(h.rpc).toHaveBeenCalledWith('reconfirm_class_age', {
            p_class_id: 'class-1',
            p_includes_under_13: true,
            p_assertion_text_version: ASSERTION_TEXT_VERSION,
        });
        expect(screen.queryByRole('radio')).toBeNull();
    });

    // TODOS → "Tell teachers when the privacy policy changes" (author
    // 2026-11-20: notice only). This class confirmed against draft-3.
    it('a class confirmed against an older policy shows the notice until its teacher confirms again', async () => {
        h.rpc.mockImplementation(() =>
            Promise.resolve({
                data: { id: 'class-1', includes_under_13: false, age_assertion_at: '2026-11-20T01:00:00Z', assertion_text_version: ASSERTION_TEXT_VERSION },
                error: null,
            }),
        );
        renderClasses();
        const notice = await screen.findByText(/^The privacy policy changed on /);
        expect(notice.closest('[data-policy-notice]')).toBeTruthy();
        const review = within(notice.closest('[data-policy-notice]') as HTMLElement).getByRole('link', { name: 'Review the privacy policy (opens in a new tab)' });
        expect(review.getAttribute('href')).toBe('/privacy');
        // It never blocks the class: the join code and every link stay.
        expect(screen.getByRole('link', { name: /^Progress: / })).toBeTruthy();

        const again = screen.getByRole('button', { name: /^Confirm the age statement again: / });
        fireEvent.click(again);
        // The button is still there, so keyboard focus is not dropped.
        expect(document.body.contains(again)).toBe(true);
        // The same form as "Change age confirmation", nothing pre-picked.
        const radios = screen.getAllByRole('radio') as HTMLInputElement[];
        expect(radios.some((r) => r.checked)).toBe(false);
        fireEvent.click(screen.getByLabelText(AGE_STATEMENTS.thirteenPlus));
        fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
        await waitFor(() => expect(screen.queryByRole('radio')).toBeNull());
        expect(h.rpc).toHaveBeenCalledWith('reconfirm_class_age', {
            p_class_id: 'class-1',
            p_includes_under_13: false,
            p_assertion_text_version: ASSERTION_TEXT_VERSION,
        });
        expect(document.querySelector('[data-policy-notice]')).toBeNull();
    });

    it('a class confirmed against the current policy shows no notice', async () => {
        h.listResult.current = {
            data: [{
                id: 'class-1', name: 'Algebra I — Period 3', join_code: 'QX7M2P', expected_domain: null,
                age_assertion_at: '2026-11-20T00:00:00Z', assertion_text_version: ASSERTION_TEXT_VERSION,
                includes_under_13: false, created_at: '2026-08-12T00:00:00Z',
            }],
            error: null,
        };
        renderClasses();
        await screen.findByTestId('class-age-statement');
        expect(document.querySelector('[data-policy-notice]')).toBeNull();
    });

    // S9 (ST-14): the class's "ask for help" switch, on by default, one click
    // through the audited RPC.
    it('says whether students can ask for help, and switches it through set_class_help', async () => {
        h.rpc.mockImplementation((() => Promise.resolve({ data: { on: false }, error: null })) as never);
        renderClasses();
        const setting = await screen.findByTestId('class-help-setting');
        expect(setting.textContent).toBe('Students can ask you for help');
        fireEvent.click(screen.getByRole('button', { name: /^Turn off asking for help: / }));
        await waitFor(() =>
            expect(screen.getByTestId('class-help-setting').textContent).toBe('Students can’t ask for help'),
        );
        expect(h.rpc).toHaveBeenCalledWith('set_class_help', { p_class_id: 'class-1', p_on: false });
        expect(screen.getByRole('button', { name: /^Turn on asking for help: / })).toBeTruthy();
    });

    // G-5 (ui-review-group-a.md): a real confirm that says what goes.
    it('Delete asks first, names the student count, and only Delete class deletes', async () => {
        h.rpc.mockImplementation(((name: string) =>
            Promise.resolve(
                name === 'list_class_members_json'
                    ? {
                          data: [
                              { student_id: 's1', display_name: 'Ava', email: 'a@x', joined_at: 'x', removed_at: null },
                              { student_id: 's2', display_name: 'Ben', email: 'b@x', joined_at: 'x', removed_at: null },
                              { student_id: 's3', display_name: 'Cal', email: 'c@x', joined_at: 'x', removed_at: '2026-10-01' },
                          ],
                          error: null,
                      }
                    : { data: null, error: null },
            )) as never);
        renderClasses();
        fireEvent.click(await screen.findByRole('button', { name: /^Delete: / }));
        const dialog = await screen.findByRole('alertdialog', { name: 'Delete Algebra I — Period 3?' });
        await waitFor(() => expect(within(dialog).getByText(/^2 students lose this class/)).toBeTruthy());
        expect(h.rpc).not.toHaveBeenCalledWith('soft_delete_class', expect.anything());
        fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
        await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
        expect(screen.getByText('Algebra I — Period 3')).toBeTruthy();

        fireEvent.click(screen.getByRole('button', { name: /^Delete: / }));
        fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete class' }));
        await waitFor(() => expect(h.rpc).toHaveBeenCalledWith('soft_delete_class', { p_class_id: 'class-1' }));

        // G-5: an undo toast, which restores through restore_class — and
        // re-reads the class activities (a class deleted before the page
        // loaded had none in the hook; Fable review).
        const toast = await screen.findByText(/^Deleted/);
        const activityReadsBefore = ca.list.mock.calls.length;
        fireEvent.click(within(toast.closest('[data-undo-toast]') as HTMLElement).getByRole('button', { name: 'Undo' }));
        await waitFor(() => expect(h.rpc).toHaveBeenCalledWith('restore_class', { p_class_id: 'class-1' }));
        await waitFor(() =>
            expect(ca.list.mock.calls.length).toBeGreaterThan(activityReadsBefore),
        );
    });

    // G-7: replacing a posted code asks first.
    it('New code asks first; Cancel keeps the code', async () => {
        h.rpc.mockImplementation((() => Promise.resolve({ data: 'NEW234', error: null })) as never);
        renderClasses();
        fireEvent.click(await screen.findByRole('button', { name: /^New code: / }));
        const dialog = await screen.findByRole('alertdialog', { name: 'Replace code QX7M2P?' });
        fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
        await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
        expect(h.rpc).not.toHaveBeenCalledWith('regenerate_join_code', expect.anything());

        fireEvent.click(screen.getByRole('button', { name: /^New code: / }));
        fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Replace code' }));
        await waitFor(() => expect(h.rpc).toHaveBeenCalledWith('regenerate_join_code', { p_class_id: 'class-1' }));
    });
});

// =============================================================================
// The shareable join link (B12's "shareable /join/:code deep link").
// The route has existed since the identity slice, but the teacher UI only ever
// copied the bare CODE — so the one thing a teacher actually posts to Google
// Classroom had to be hand-assembled, and the B14 dialog's "the old link no
// longer works" referred to a link the product never produced. These rows pin
// the link's SHAPE, because a link that does not match App.tsx's /join/:code
// route is a dead link in every classroom that already posted it.
// =============================================================================
describe('join link', () => {
    it('Copy link yields the /join/:code URL, and the code chip still yields the bare code', async () => {
        const writeText = vi.fn(() => Promise.resolve());
        Object.assign(navigator, { clipboard: { writeText } });
        h.listResult.current = {
            data: [
                {
                    id: 'class-1',
                    name: 'Algebra I — Period 3',
                    join_code: 'QX7M2P',
                    expected_domain: null,
                    age_assertion_at: '2026-08-12T00:00:00Z',
                    created_at: '2026-08-12T00:00:00Z',
                },
            ],
            error: null,
        };
        renderClasses();

        fireEvent.click(await screen.findByRole('button', { name: 'Copy link' }));
        await waitFor(() =>
            expect(writeText).toHaveBeenCalledWith(
                `${window.location.origin}/join/QX7M2P`,
            ),
        );

        // The chip is a DIFFERENT affordance on purpose: teachers read codes
        // aloud. Copying the chip must not start handing out a URL.
        fireEvent.click(screen.getByRole('button', { name: 'QX7M2P' }));
        await waitFor(() => expect(writeText).toHaveBeenLastCalledWith('QX7M2P'));
    });

    it('each class links to its progress page, beside Practice (class progress CP-1; mixed practice S4-2)', async () => {
        h.listResult.current = {
            data: [{ id: 'class-1', name: 'Algebra I — Period 3', join_code: 'QX7M2P', expected_domain: null,
                     age_assertion_at: '2026-08-12T00:00:00Z', created_at: '2026-08-12T00:00:00Z' }],
            error: null,
        };
        renderClasses();
        const link = await screen.findByRole('link', { name: /^Progress: / });
        expect(link.getAttribute('href')).toBe('/classes/class-1/progress');
        expect(screen.getByRole('link', { name: /^Today & practice: / }).getAttribute('href')).toBe('/classes/class-1/facts');
    });

    it('each class has a "Present today" button to its projector view (PP-9)', async () => {
        h.listResult.current = {
            data: [{ id: 'class-1', name: 'Algebra I — Period 3', join_code: 'QX7M2P', expected_domain: null,
                     age_assertion_at: '2026-08-12T00:00:00Z', created_at: '2026-08-12T00:00:00Z' }],
            error: null,
        };
        renderClasses();
        const link = await screen.findByRole('link', { name: 'Present today: Algebra I — Period 3' });
        expect(link.getAttribute('href')).toBe('/classes/class-1/present');
        expect(link.textContent).toBe('Present today');
    });

    it('"Present today" tells the present view it came from Classes (so Back returns here)', async () => {
        h.listResult.current = {
            data: [{ id: 'class-1', name: 'Algebra I — Period 3', join_code: 'QX7M2P', expected_domain: null,
                     age_assertion_at: '2026-08-12T00:00:00Z', created_at: '2026-08-12T00:00:00Z' }],
            error: null,
        };
        const { PRESENT_FROM_CLASSES } = await import('../lib/presentFrom');
        function Probe() {
            return <p data-testid="probe">{JSON.stringify(useLocation().state)}</p>;
        }
        render(
            <MemoryRouter initialEntries={['/classes']}>
                <Routes>
                    <Route path="/classes" element={<Classes />} />
                    <Route path="/classes/:classId/present" element={<Probe />} />
                </Routes>
            </MemoryRouter>,
        );
        fireEvent.click(await screen.findByRole('link', { name: 'Present today: Algebra I — Period 3' }));
        expect(JSON.parse((await screen.findByTestId('probe')).textContent ?? 'null')).toEqual({ from: PRESENT_FROM_CLASSES });
    });

    it('the link matches the route App.tsx registers (a mismatch is a dead posted link)', async () => {
        const { joinUrlFor } = await import('../lib/classes');
        const path = new URL(joinUrlFor('ABC123')).pathname;
        // App.tsx: <Route path="/join/:code" ... />
        expect(path).toBe('/join/ABC123');
        expect(path.split('/')[1]).toBe('join');
    });
});

describe('the timezone control (PP-11)', () => {
    afterEach(() => {
        sess.role = undefined;
    });

    it('a teacher sees it; a student never does', async () => {
        // The mock is declared zero-arg (see h.rpc above): read the name from
        // rest args so the implementation stays assignable to it.
        h.rpc.mockImplementation((...args: unknown[]) =>
            Promise.resolve(
                args[0] === 'my_timezone'
                    ? { data: { zone: 'Pacific/Auckland', is_set: true }, error: null }
                    : { data: null, error: null },
            ),
        );
        sess.role = 'teacher';
        const { unmount } = renderClasses();
        expect(await screen.findByText('Auckland')).toBeTruthy();
        unmount();
        sess.role = 'student';
        renderClasses();
        await screen.findByText('This page is for teachers.');
        await new Promise((r) => setTimeout(r, 20));
        expect(screen.queryByText(/Days follow/)).toBeNull();
    });
});

describe('a student on /classes (TODOS, filed 2026-11-14)', () => {
    afterEach(() => {
        sess.role = undefined;
        h.listResult.current = { data: [], error: null };
    });
    const CLASS = {
        id: 'class-1', name: 'Algebra I — Period 3', join_code: 'QX7M2P', expected_domain: null,
        age_assertion_at: '2026-08-12T00:00:00Z', assertion_text_version: '2026-08-15-draft-3',
        includes_under_13: false, created_at: '2026-08-12T00:00:00Z',
    };

    it('sees "This page is for teachers." and a way home, never a card with teacher controls', async () => {
        h.listResult.current = { data: [CLASS], error: null };
        sess.role = 'student';
        renderClasses();
        expect(await screen.findByText('This page is for teachers.')).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Go to your home page' }).getAttribute('href')).toBe('/');
        await new Promise((r) => setTimeout(r, 20));
        expect(screen.queryByText('Algebra I — Period 3')).toBeNull();
        expect(screen.queryByRole('button', { name: 'New class' })).toBeNull();
        expect(screen.queryByRole('button', { name: /Rename|New code|Present today/ })).toBeNull();
    });

    it('a teacher still gets the page, with the class card', async () => {
        h.listResult.current = { data: [CLASS], error: null };
        sess.role = 'teacher';
        renderClasses();
        expect(await screen.findByText('Algebra I — Period 3')).toBeTruthy();
        expect(screen.getByRole('button', { name: 'New class' })).toBeTruthy();
        expect(screen.queryByText('This page is for teachers.')).toBeNull();
    });
});

describe('the roster: count, search, removed, and the board', () => {
    const CLASS = {
        id: 'class-1', name: 'Algebra I — Period 3', join_code: 'QX7M2P', expected_domain: null,
        age_assertion_at: '2026-08-12T00:00:00Z', assertion_text_version: '2026-08-15-draft-3',
        includes_under_13: false, created_at: '2026-08-12T00:00:00Z',
    };
    const member = (i: number, removed: string | null = null) => ({
        student_id: `s${i}`, display_name: `Student Name ${i}`, email: `kid${i}@school.org`,
        joined_at: '2026-08-12T00:00:00Z', removed_at: removed,
    });
    function membersAre(list: ReturnType<typeof member>[]) {
        h.rpc.mockImplementation(((name: string) =>
            Promise.resolve(name === 'list_class_members_json' ? { data: list, error: null } : { data: null, error: null })) as never);
    }
    beforeEach(() => {
        h.listResult.current = { data: [CLASS], error: null };
    });

    it('the card counts current students; a failed count leaves the number off', async () => {
        h.countResult.current = Promise.resolve({ data: [{ id: 'class-1', class_members: [{ count: 24 }] }], error: null });
        renderClasses();
        expect(await screen.findByRole('button', { name: 'Roster (24): Algebra I — Period 3' })).toBeTruthy();
        cleanup();
        h.countResult.current = null;
        renderClasses();
        expect(await screen.findByRole('button', { name: 'Roster: Algebra I — Period 3' })).toBeTruthy();
    });

    it('opening the roster brings the count up to date', async () => {
        h.countResult.current = Promise.resolve({ data: [{ id: 'class-1', class_members: [{ count: 1 }] }], error: null });
        membersAre([member(1), member(2), member(3, '2026-10-01T00:00:00Z')]);
        renderClasses();
        fireEvent.click(await screen.findByRole('button', { name: 'Roster (1): Algebra I — Period 3' }));
        await screen.findByText('Student Name 2');
        fireEvent.click(screen.getByRole('button', { name: /^Hide roster/ }));
        expect(await screen.findByRole('button', { name: 'Roster (2): Algebra I — Period 3' })).toBeTruthy();
    });

    it('a long roster gets a search box; removed students sit under Removed (n)', async () => {
        membersAre([...Array.from({ length: 11 }, (_, i) => member(i + 1)), member(99, '2026-10-01T00:00:00Z')]);
        renderClasses();
        fireEvent.click(await screen.findByRole('button', { name: /^Roster/ }));
        const search = await screen.findByRole('searchbox', { name: 'Search the roster: Algebra I — Period 3' });
        fireEvent.change(search, { target: { value: 'kid11@' } });
        expect(screen.getAllByRole('button', { name: /^Remove Student Name/ }).map((b) => b.getAttribute('aria-label'))).toEqual([
            'Remove Student Name 11',
        ]);
        fireEvent.change(search, { target: { value: 'nobody' } });
        expect(screen.getByText('No student matches “nobody”.')).toBeTruthy();
        const removed = document.querySelector('[data-roster-removed]') as HTMLElement;
        expect(within(removed).getByText('Removed (1)')).toBeTruthy();
        expect(within(removed).getByText('Student Name 99')).toBeTruthy();
    });

    it('a short roster has no search box', async () => {
        membersAre([member(1), member(2)]);
        renderClasses();
        fireEvent.click(await screen.findByRole('button', { name: /^Roster/ }));
        await screen.findByText('Student Name 1');
        expect(screen.queryByRole('searchbox')).toBeNull();
        expect(document.querySelector('[data-roster-removed]')).toBeNull();
    });

    it('Show on board puts the code full screen; Copy instructions gives the words; Escape closes', async () => {
        const writeText = vi.fn(() => Promise.resolve());
        Object.assign(navigator, { clipboard: { writeText } });
        renderClasses();
        const open = await screen.findByRole('button', { name: 'Show on board: Algebra I — Period 3' });
        open.focus();
        fireEvent.click(open);
        const board = await screen.findByRole('dialog', { name: 'Join code for Algebra I — Period 3' });
        expect(within(board).getByText('QX7M2P')).toBeTruthy();
        expect(within(board).getByText(`${window.location.host}/join/QX7M2P`)).toBeTruthy();
        fireEvent.click(within(board).getByRole('button', { name: 'Copy instructions' }));
        await waitFor(() =>
            expect(writeText).toHaveBeenCalledWith(
                joinInstructions('Algebra I — Period 3', 'QX7M2P', `${window.location.origin}/join/QX7M2P`),
            ),
        );
        expect(joinInstructions('7A', 'AB', 'u')).toBe(
            'To join 7A: open u and sign in with your school Google account. The class code is AB.',
        );
        fireEvent.keyDown(board, { key: 'Escape' });
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        expect(document.activeElement).toBe(open);
    });
});

describe('archiving a class (0116, E-3)', () => {
    const open = {
        id: 'class-1', name: 'Algebra I — Period 3', join_code: 'QX7M2P', expected_domain: null,
        age_assertion_at: '2026-08-12T00:00:00Z', assertion_text_version: ASSERTION_TEXT_VERSION,
        includes_under_13: false, created_at: '2026-08-12T00:00:00Z',
    };

    it('Archive asks first, archives through set_class_archived, moves the class to Archived classes, and offers Undo', async () => {
        h.listResult.current = { data: [open], error: null };
        h.rpc.mockImplementation(((name: string) =>
            Promise.resolve(
                name === 'set_class_archived'
                    ? { data: { archived_at: '2026-12-12T00:00:00Z' }, error: null }
                    : { data: [], error: null },
            )) as never);
        renderClasses();
        fireEvent.click(await screen.findByRole('button', { name: 'Archive: Algebra I — Period 3' }));
        const dialog = await screen.findByRole('alertdialog', { name: 'Archive Algebra I — Period 3?' });
        expect(dialog.textContent).toContain('stop seeing this class');
        expect(dialog.textContent).toContain('400 days');
        h.archivedResult.current = { data: [{ id: 'class-1', name: open.name, archived_at: '2026-12-12T00:00:00Z' }], error: null };
        fireEvent.click(within(dialog).getByRole('button', { name: 'Archive class' }));
        await waitFor(() =>
            expect(h.rpc).toHaveBeenCalledWith('set_class_archived', { p_class_id: 'class-1', p_archived: true }),
        );
        expect(await screen.findByText('Archived classes (1)')).toBeTruthy();
        await waitFor(() => expect(screen.queryByRole('button', { name: 'Archive: Algebra I — Period 3' })).toBeNull());
        expect(screen.getByText(/Archived “Algebra I — Period 3”/)).toBeTruthy();
        expect(screen.getByText(/No open classes/)).toBeTruthy();
    });
});
