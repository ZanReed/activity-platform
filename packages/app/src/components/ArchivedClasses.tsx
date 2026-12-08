// =============================================================================
// ArchivedClasses.tsx — My classes' "Archived classes" list (0116, E-3;
// docs/design/hide-activity-archive-class.md A-6). Closed by default, beside
// Recently deleted, and absent when nothing is archived. Each row opens the
// class's progress (read-only for students' sake: they can't see the class)
// and can be un-archived; a failed un-archive says so on its row.
// =============================================================================

import { Link } from 'react-router';
import { useState } from 'react';
import { dayMonthYear } from '../lib/dates';
import type { ArchivedClass } from '../lib/classTeacher';

export default function ArchivedClasses({
    items,
    studentCounts,
    onUnarchive,
}: {
    items: readonly ArchivedClass[];
    studentCounts: ReadonlyMap<string, number>;
    onUnarchive: (id: string) => Promise<void>;
}) {
    const [busy, setBusy] = useState<string | null>(null);
    const [failed, setFailed] = useState<Record<string, string>>({});
    if (items.length === 0) return null;
    return (
        <details className="mt-8 rounded-lg border border-line bg-canvas p-4" data-archived-classes>
            <summary className="cursor-pointer text-sm font-medium text-strong">
                Archived classes ({items.length})
            </summary>
            <p className="mt-2 text-xs text-muted">
                Students can’t see these classes, and their join codes don’t work. Their work is kept.
            </p>
            <ul className="mt-3 divide-y divide-line">
                {items.map((c) => {
                    const n = studentCounts.get(c.id);
                    return (
                        <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
                            <span className="min-w-0">
                                <span className="block truncate text-sm text-ink">{c.name}</span>
                                <span className="block text-xs text-muted">
                                    Archived {dayMonthYear(c.archivedAt)}
                                    {n !== undefined ? ` · ${n} student${n === 1 ? '' : 's'}` : ''}
                                </span>
                                {failed[c.id] && (
                                    <span className="block text-xs text-danger" role="alert">
                                        Couldn’t un-archive: {failed[c.id]}
                                    </span>
                                )}
                            </span>
                            <span className="flex items-center gap-3">
                                <Link
                                    to={`/classes/${c.id}/progress`}
                                    aria-label={`Open progress: ${c.name}`}
                                    className="text-sm font-medium text-muted underline underline-offset-2 hover:text-strong"
                                >
                                    Open
                                </Link>
                                <button
                                    type="button"
                                    disabled={busy !== null}
                                    aria-label={`Un-archive class ${c.name}`}
                                    onClick={async () => {
                                        setBusy(c.id);
                                        try {
                                            await onUnarchive(c.id);
                                        } catch (err) {
                                            setFailed((f) => ({ ...f, [c.id]: err instanceof Error ? err.message : String(err) }));
                                        } finally {
                                            setBusy(null);
                                        }
                                    }}
                                    className="min-h-11 rounded-md border border-line-strong bg-canvas px-3 text-sm font-medium text-strong hover:bg-surface disabled:opacity-50"
                                >
                                    {busy === c.id ? 'Un-archiving…' : 'Un-archive'}
                                </button>
                            </span>
                        </li>
                    );
                })}
            </ul>
        </details>
    );
}
