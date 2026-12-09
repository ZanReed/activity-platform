// =============================================================================
// ClassActivitiesPanel.tsx — "On students' Home" (S9 Drop 2, board frames 3a/3b)
// -----------------------------------------------------------------------------
// The teacher side of the content surface, built verbatim from the v2 board:
//
//  * ONE verb system (DR-2): Add / Remove; the section header says where the
//    rows GO ("On students' Home") — placement language, never access
//    language (OV-9: share = discovery, published = open).
//  * The list MIRRORS the student list's ordering (DR-1: newest first,
//    tiebreak (added_at, activity_id)) — a deliberate verification
//    affordance: what the teacher sees IS what students see, in order.
//  * Count = COMMITTED rows only (DR-3); every mutation refetches the shared
//    page-level data, so the count and the picker can never drift from the
//    server.
//  * Remove is CONFIRMED, not optimistic (DR-5): the row becomes an undo-row
//    only after the RPC succeeds; an undo failure shows honest copy in the
//    row, which then expires like any other (lib/useUndo, review C10 slice 6).
//  * Dead rows (DR-7): a shared-then-unpublished/deleted activity renders
//    muted with "No longer published — students don't see this" + Remove —
//    self-healing, and it explains any count divergence from the student view.
//
// The data is loaded ONCE per Classes-page mount (all classes, one query) and
// shared down; this panel filters its class's rows. The disclosure-open
// loading/error states (DR-9a) render from that shared status.
// =============================================================================

import { classLocalDate, daysUntil, dueWords, setClassActivityDue } from '../lib/dueDates';
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
// 0117 (E-2): a hidden row's Publish again, loaded only when a hidden row shows.
const PublishAgainButton = lazy(() => import('./PublishAgainButton'));
import { groupByUnit, sortForOutline } from '../lib/activityGrouping';
import { useUndo } from '../lib/useUndo';
import {
    addActivitiesToClass,
    formatListDate,
    isNotPublishedError,
    listPublishedActivities,
    listTeacherClassActivities,
    shareActivityToClass,
    unshareActivityFromClass,
    type PublishedActivityOption,
    type TeacherClassActivity,
} from '../lib/classActivities';


// A picker value that names a whole unit rather than one activity. Activity
// ids are UUIDs, so this prefix can never collide with one.
const UNIT_VALUE_PREFIX = 'unit:';

// The DR-9 copy, exported so RTL rows assert the ruled strings, never retyped.
export const ADD_FAILED_COPY = "Couldn't add just now — try again.";
export const ADD_REFUSED_COPY =
    "This activity can't be added — it's no longer published. Check it in your Activities list.";
export const REMOVE_FAILED_COPY = "Couldn't remove just now — try again.";
export const UNDO_FAILED_COPY = "Couldn't restore — add it again below.";
export const DEAD_ROW_COPY = "No longer published — students don't see this";
/** 0117 (E-2 H-6): a hidden activity's row — it can come back. */
export const HIDDEN_ROW_COPY = "Hidden — students don't see this";
export const READ_FAILED_COPY = "We couldn't load this just now.";
export const EMPTY_COPY =
    "No activities yet. Add one below and it appears on your students' Home.";
export const ALL_ADDED_COPY =
    'All your published activities are already in this class. Publish another to add it.';
export const NONE_PUBLISHED_COPY =
    "You haven't published any activities yet. Publish one and it'll be ready to add.";

export type TeacherActivitiesStatus = 'loading' | 'ready' | 'error';

export interface TeacherActivitiesData {
    status: TeacherActivitiesStatus;
    rows: TeacherClassActivity[];
    options: PublishedActivityOption[];
    /** The teacher's classes' today, 'YYYY-MM-DD' (0087; one zone for all of
     *  a teacher's classes), or null until known / when there are no rows. */
    today: string | null;
    reload: () => Promise<void>;
}

/**
 * The page-level data hook (one pair of queries for ALL classes — counts on
 * every card, rows + picker in every panel). Classes.tsx owns the instance.
 */
export function useTeacherClassActivities(): TeacherActivitiesData {
    const [status, setStatus] = useState<TeacherActivitiesStatus>('loading');
    const [rows, setRows] = useState<TeacherClassActivity[]>([]);
    const [options, setOptions] = useState<PublishedActivityOption[]>([]);
    const [today, setToday] = useState<string | null>(null);

    const reload = useCallback(async () => {
        try {
            const [nextRows, nextOptions] = await Promise.all([
                listTeacherClassActivities(),
                listPublishedActivities(),
            ]);
            setRows(nextRows);
            setOptions(nextOptions);
            setStatus('ready');
            // Due labels — and "That day has passed" on a teacher's FIRST
            // date — need the class's day (DD-6). One read for the page: all
            // of a teacher's classes share their zone (fact_class_zone).
            const first = nextRows[0];
            if (first) {
                classLocalDate(first.classId).then(setToday, () => setToday(null));
            }
        } catch {
            setStatus('error');
        }
    }, []);

    useEffect(() => {
        void reload();
    }, [reload]);

    return { status, rows, options, today, reload };
}

export default function ClassActivitiesPanel({
    classId,
    data,
}: {
    classId: string;
    data: TeacherActivitiesData;
}) {
    const rows = data.rows.filter((r) => r.classId === classId);
    const addedIds = new Set(rows.map((r) => r.activityId));
    const options = data.options.filter((o) => !addedIds.has(o.id));
    // Grouped by unit in teaching order, like My activities (assign-to-class
    // A5): the flat newest-first list made a teacher recall which titles a
    // unit holds. A unit with 2+ not-yet-added activities also offers
    // "Add whole unit"; the unfiled group is not a unit and does not.
    const groups = groupByUnit(sortForOutline(options), { orderFrom: data.options });

    const [selected, setSelected] = useState('');
    const [adding, setAdding] = useState(false);
    const [addError, setAddError] = useState<string | null>(null);
    const [removeError, setRemoveError] = useState<string | null>(null);
    const [removingId, setRemovingId] = useState<string | null>(null);
    const [announce, setAnnounce] = useState('');
    const selectRef = useRef<HTMLSelectElement | null>(null);
    // The undo window (lib/useUndo, review C10 slice 6): 7 s, paused while the
    // row is hovered or holds focus, one undo at a time; when a focused row
    // goes, focus goes to the Add select (DR-14 — that handoff never ran in
    // the hand-rolled copy).
    const undo = useUndo(selectRef);

    const handleAdd = async () => {
        if (!selected) return;
        setAdding(true);
        setAddError(null);
        try {
            if (selected.startsWith(UNIT_VALUE_PREFIX)) {
                const key = selected.slice(UNIT_VALUE_PREFIX.length);
                const ids = groups.find((g) => g.key === key)?.rows.map((r) => r.id) ?? [];
                const result = await addActivitiesToClass(classId, ids);
                await data.reload();
                if (result.failed.length > 0) {
                    setAddError(result.refused ? ADD_REFUSED_COPY : ADD_FAILED_COPY);
                    return;
                }
                setSelected('');
                setAnnounce(`Added ${result.added.length}.`);
                selectRef.current?.focus();
                return;
            }
            await shareActivityToClass(classId, selected);
            await data.reload();
            setSelected('');
            setAnnounce('Added.');
            selectRef.current?.focus();
        } catch (err) {
            // Selection preserved on failure (DR-9c) so retry is one click.
            setAddError(isNotPublishedError(err) ? ADD_REFUSED_COPY : ADD_FAILED_COPY);
        } finally {
            setAdding(false);
        }
    };

    const handleRemove = async (row: TeacherClassActivity) => {
        setRemovingId(row.activityId);
        setRemoveError(null);
        try {
            await unshareActivityFromClass(classId, row.activityId);
            await data.reload();
            // CONFIRMED remove (DR-5): the undo-row appears only now. Said ONCE,
            // from the live region already on the page (the row also used to
            // be role=status and said it a second time).
            setAnnounce(`“${row.title}” removed. Undo available.`);
            undo.offer({
                id: row.activityId,
                label: row.title,
                failedLabel: UNDO_FAILED_COPY,
                restore: async () => {
                    await shareActivityToClass(classId, row.activityId);
                    await data.reload();
                },
            });
        } catch {
            setRemoveError(REMOVE_FAILED_COPY);
        } finally {
            setRemovingId(null);
        }
    };

    if (data.status === 'loading') {
        return (
            <p className="mt-3 flex items-center gap-2 text-sm text-muted" role="status" data-panel-loading>
            <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-line-strong border-t-ink" aria-hidden="true" />
            Loading…
            </p>
        );
    }
    if (data.status === 'error') {
        return (
            <p className="mt-3 text-sm text-muted">
            {READ_FAILED_COPY}{' '}
            <button
            type="button"
            onClick={() => void data.reload()}
            className="font-medium text-ink underline underline-offset-2"
            >
            Try again
            </button>
            </p>
        );
    }

    return (
        <div className="mt-3">
        <span aria-live="polite" role="status" className="sr-only">
        {announce}
        </span>
        <h3 className="text-sm font-semibold text-ink">On students&apos; Home</h3>
        {rows.length === 0 && undo.items.length === 0 ? (
            options.length === 0 && data.options.length === 0 ? null : (
                <p className="mt-1 text-sm text-muted">{EMPTY_COPY}</p>
            )
        ) : (
            <ul className="mt-1">
            {rows.map((row) => (
                <li
                key={row.activityId}
                className="ml-3 flex min-h-[44px] items-center justify-between gap-3 border-l-2 border-line py-1.5 pl-3"
                >
                <span
                title={row.title}
                className={`min-w-0 truncate text-sm font-medium ${
                    row.published ? 'text-ink' : 'text-muted line-through'
                }`}
                >
                {row.title}
                </span>
                <span className="flex shrink-0 items-center gap-3">
                <span className="text-xs text-muted">
                {row.published ? `Added ${formatListDate(row.addedAt)}` : row.hidden ? HIDDEN_ROW_COPY : DEAD_ROW_COPY}
                </span>
                {row.hidden && (
                    <Suspense fallback={null}>
                    <PublishAgainButton
                    activityId={row.activityId}
                    title={row.title}
                    onDone={() => data.reload()}
                    onError={(msg) => setRemoveError(msg)}
                    />
                    </Suspense>
                )}
                {row.published && (
                    <DueControl row={row} today={data.today} onSaved={() => void data.reload()} />
                )}
                <button
                type="button"
                onClick={() => void handleRemove(row)}
                disabled={removingId === row.activityId}
                // D-6: named per row, so a list of activities isn't a column
                // of identical "Remove" buttons to a screen reader.
                aria-label={`Remove ${row.title}`}
                className="text-sm font-medium text-muted underline underline-offset-2 transition hover:text-strong disabled:cursor-not-allowed disabled:opacity-50"
                >
                Remove
                </button>
                </span>
                </li>
            ))}
            </ul>
        )}
        {removeError && <p className="mt-1 text-sm text-danger" role="alert">{removeError}</p>}
        {undo.items.map((u) => (
            <div
            key={u.id}
            data-undo-row
            {...undo.rowProps(u.id)}
            className="ml-3 mt-1 flex min-h-[44px] items-center justify-between gap-3 border-l-2 border-line bg-surface py-1.5 pl-3 pr-2 text-sm text-muted"
            >
            {u.phase === 'failed' ? (
                <>
                <span>{u.failedLabel}</span>
                <button
                type="button"
                aria-label="Dismiss"
                onClick={() => undo.dismiss(u.id)}
                className="text-muted hover:text-ink"
                >
                ✕
                </button>
                </>
            ) : (
                <>
                <span>&ldquo;{u.label}&rdquo; removed.</span>
                {/* aria-disabled, not disabled, while it runs: a disabled
                    button drops focus to the page. useUndo ignores the
                    second press. */}
                <button
                type="button"
                aria-disabled={u.phase === 'restoring'}
                onClick={() => undo.undo(u.id)}
                className="font-medium text-ink underline underline-offset-2"
                >
                {u.phase === 'restoring' ? 'Undoing…' : 'Undo'}
                </button>
                </>
            )}
            </div>
        ))}
        <h3 className="mt-4 text-sm font-semibold text-ink">Add an activity</h3>
        {data.options.length === 0 ? (
            <p className="mt-1 text-sm text-muted">{NONE_PUBLISHED_COPY}</p>
        ) : options.length === 0 ? (
            <p className="mt-1 text-sm text-muted">{ALL_ADDED_COPY}</p>
        ) : (
            <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <select
            ref={selectRef}
            aria-label="Choose a published activity"
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
            disabled={adding}
            className="min-h-[44px] max-w-full rounded-md border border-line-strong bg-canvas px-2.5 py-2 text-sm text-ink"
            >
            <option value="">Choose a published activity…</option>
            {groups.map((g) => (
                <optgroup key={g.key} label={g.unit ?? 'No unit'}>
                {g.unit !== null && g.rows.length > 1 && (
                    <option value={`${UNIT_VALUE_PREFIX}${g.key}`}>
                    Add whole unit ({g.rows.length})
                    </option>
                )}
                {g.rows.map((o) => (
                    <option key={o.id} value={o.id}>
                    {o.title}
                    {o.publishedAt ? ` — published ${formatListDate(o.publishedAt)}` : ''}
                    </option>
                ))}
                </optgroup>
            ))}
            </select>
            <button
            type="button"
            onClick={() => void handleAdd()}
            disabled={!selected || adding}
            className="min-h-[44px] rounded-md border border-line-strong bg-canvas px-4 text-sm font-medium text-ink transition hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50"
            >
            {adding ? 'Adding…' : 'Add'}
            </button>
            </div>
        )}
        {addError && <p className="mt-1 text-sm text-danger">{addError}</p>}
        <p className="mt-2 text-xs text-muted">
        Added activities appear on your students&apos; Home. Anyone with the link
        can also open a published activity.
        </p>
        </div>
    );
}

/**
 * DD-2 (docs/design/due-dates.md): a row's due date — "No due date" or
 * "Due Fri", which opens a date field with Save, Clear and Cancel. A date that
 * has passed is allowed (a teacher may be recording one) and says so.
 */
function DueControl({
    row,
    today,
    onSaved,
}: {
    row: TeacherClassActivity;
    today: string | null;
    onSaved: () => void;
}) {
    const [draft, setDraft] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    // Closing the field puts focus back on the button that opened it.
    const buttonRef = useRef<HTMLButtonElement | null>(null);
    const close = () => {
        setDraft(null);
        requestAnimationFrame(() => buttonRef.current?.focus());
    };
    const save = async (value: string | null) => {
        setSaving(true);
        setError(null);
        try {
            await setClassActivityDue(row.classId, row.activityId, value);
            close();
            onSaved();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Could not save the date.');
        } finally {
            setSaving(false);
        }
    };
    if (draft === null) {
        return (
            <button
                ref={buttonRef}
                type="button"
                onClick={() => setDraft(row.dueOn ?? today ?? '')}
                aria-label={`${row.dueOn ? `Due ${today ? dueWords(row.dueOn, today) : row.dueOn}` : 'No due date'}: change for ${row.title}`}
                className="text-xs font-medium text-muted underline underline-offset-2 transition hover:text-strong"
                data-due-control
            >
                {row.dueOn ? `Due ${today ? dueWords(row.dueOn, today) : row.dueOn}` : 'No due date'}
            </button>
        );
    }
    const passed = draft !== '' && today !== null && daysUntil(draft, today) < 0;
    return (
        <span className="flex flex-wrap items-center gap-2 text-xs" role="group" aria-label={`Set the due date: ${row.title}`}>
            <input
                type="date"
                value={draft}
                autoFocus
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key === 'Escape') close();
                }}
                aria-label={`Due date for ${row.title}`}
                className="rounded-md border border-line-strong bg-canvas px-1.5 py-0.5 text-xs text-ink"
            />
            <button
                type="button"
                disabled={saving || draft === ''}
                onClick={() => void save(draft)}
                className="rounded-md bg-primary px-2 py-0.5 font-semibold text-white disabled:opacity-60"
            >
                {saving ? 'Saving…' : 'Save'}
            </button>
            {row.dueOn && (
                <button type="button" disabled={saving} onClick={() => void save(null)} className="font-medium text-muted underline underline-offset-2">
                    Clear
                </button>
            )}
            <button type="button" onClick={close} className="font-medium text-muted underline underline-offset-2">
                Cancel
            </button>
            {passed && <span className="text-muted">That day has passed.</span>}
            {error && <span className="text-danger" role="alert">{error}</span>}
        </span>
    );
}
