// =============================================================================
// ArchiveClassesDialog.tsx — the year-end "Archive classes…" dialog (0116,
// E-3 A-8; docs/design/hide-activity-archive-class.md). Lists the teacher's
// open classes with checkboxes. A class whose school-year end (0048, set on
// its practice pages) has passed comes pre-ticked; the rest start unticked.
// Nothing ever archives on a date: NZ and US school years end months apart,
// and only the teacher knows which classes are finished.
// =============================================================================

import { useState } from 'react';
import ConfirmDialog from './ConfirmDialog';
import type { ClassInfo } from '../lib/classes';

/** The device's date as YYYY-MM-DD (the teacher's own day; a pre-tick only). */
function localToday(now = new Date()): string {
    const p = (n: number) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

/** Pre-ticked: the class's school year has ended (its last day has passed). */
export function yearHasEnded(c: Pick<ClassInfo, 'schoolYearEndsOn'>, today = localToday()): boolean {
    return c.schoolYearEndsOn !== null && c.schoolYearEndsOn < today;
}

export const ARCHIVE_COPY = {
    title: 'Archive classes',
    body: 'Archived classes leave this list. Students stop seeing them and their join codes stop working. Their work is kept, and you can still open each class’s progress and grades, or un-archive it.',
    dormancy: 'A student in no other class is removed after 400 days if they have no checked work.',
    noneTicked: 'Tick at least one class to archive.',
    confirm: (n: number) => (n === 0 ? 'Archive classes' : n === 1 ? 'Archive 1 class' : `Archive ${n} classes`),
    // One class, from its card (A-6/A-9): the end-of-year tidy-up; nothing is deleted.
    oneTitle: (name: string) => `Archive ${name}?`,
    oneBody: (students: number | undefined) =>
        `${students === undefined ? 'Its students' : students === 1 ? 'Its 1 student' : `Its ${students} students`} stop seeing this class, and its join code stops working. Their work is kept, and you can still open its progress and grades, or un-archive it.`,
    oneConfirm: 'Archive class',
} as const;

/** The card's Archive confirm (one class). Lazy, beside the year-end dialog. */
export function ArchiveClassDialog({
    name,
    students,
    onCancel,
    onConfirm,
}: {
    name: string;
    students: number | undefined;
    onCancel: () => void;
    onConfirm: () => Promise<void>;
}) {
    return (
        <ConfirmDialog title={ARCHIVE_COPY.oneTitle(name)} confirmLabel={ARCHIVE_COPY.oneConfirm} onCancel={onCancel} onConfirm={onConfirm}>
            <p>{ARCHIVE_COPY.oneBody(students)}</p>
            <p className="mt-2 text-xs text-muted">{ARCHIVE_COPY.dormancy}</p>
        </ConfirmDialog>
    );
}

export default function ArchiveClassesDialog({
    classes,
    onCancel,
    onConfirm,
}: {
    classes: readonly ClassInfo[];
    onCancel: () => void;
    /** Archives the ticked classes; a thrown error is shown in the dialog. */
    onConfirm: (ids: string[]) => Promise<void>;
}) {
    const [ticked, setTicked] = useState<ReadonlySet<string>>(
        () => new Set(classes.filter((c) => yearHasEnded(c)).map((c) => c.id)),
    );
    const toggle = (id: string) =>
        setTicked((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    // Counted against the list as it is now: after a partial failure the
    // archived ones have left `classes` but may still be in `ticked`.
    const count = classes.filter((c) => ticked.has(c.id)).length;
    return (
        <ConfirmDialog
            title={ARCHIVE_COPY.title}
            confirmLabel={ARCHIVE_COPY.confirm(count)}
            onCancel={onCancel}
            onConfirm={async () => {
                if (count === 0) throw new Error(ARCHIVE_COPY.noneTicked);
                // In the list's order, so a partial failure names a predictable rest.
                await onConfirm(classes.filter((c) => ticked.has(c.id)).map((c) => c.id));
            }}
        >
            <p>{ARCHIVE_COPY.body}</p>
            <p className="mt-2 text-xs text-muted">{ARCHIVE_COPY.dormancy}</p>
            <fieldset className="mt-3">
                <legend className="sr-only">Classes to archive</legend>
                <ul className="max-h-64 space-y-1 overflow-y-auto">
                    {classes.map((c) => (
                        <li key={c.id}>
                            <label className="flex min-h-11 items-center gap-2 text-sm text-ink">
                                <input
                                    type="checkbox"
                                    checked={ticked.has(c.id)}
                                    onChange={() => toggle(c.id)}
                                    data-archive-pick={c.id}
                                />
                                <span className="min-w-0 truncate">{c.name}</span>
                                {yearHasEnded(c) && (
                                    <span className="shrink-0 text-xs text-muted">school year ended</span>
                                )}
                            </label>
                        </li>
                    ))}
                </ul>
            </fieldset>
        </ConfirmDialog>
    );
}
