// =============================================================================
// ArchivedClassGate.tsx — an archived class's planning pages say so instead of
// offering changes (0116, E-3 A-3; docs/design/hide-activity-archive-class.md).
// -----------------------------------------------------------------------------
// A-3 ruled that the teacher's changes to an archived class are hidden in the
// app (the server keeps most of them open, by ruling). My classes no longer
// links to these pages for an archived class, but a bookmark or a typed URL
// still reaches them: Plan ahead, Today & practice and Present today. They
// render as usual while the one read is in flight, or if it fails (no class
// row for a student, a network drop): the gate only ever REMOVES controls.
// Progress and the teacher's unit tracker stay readable, as ruled (A-6).
// =============================================================================

import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { dayMonthYear } from '../lib/dates';
import { classArchivedAt } from '../lib/classTeacher';
import { useLoad } from '../lib/useLoad';

export default function ArchivedClassGate({ children }: { children: ReactNode }) {
    const { classId = '' } = useParams();
    // A failed read shows no notice: the page renders as usual.
    const archivedAt = useLoad(['classArchivedAt', classId], () => classArchivedAt(classId)).data;
    if (!archivedAt) return <>{children}</>;
    return (
        <main className="mx-auto max-w-2xl px-4 py-8" data-archived-gate>
            <h1 className="text-xl font-semibold text-ink">This class is archived</h1>
            <p className="mt-2 text-sm text-muted">
                Archived {dayMonthYear(archivedAt)}. Students can’t see it, so there is nothing to plan or show here.
            </p>
            <p className="mt-4 flex flex-wrap gap-4 text-sm">
                <Link to={`/classes/${classId}/progress`} className="font-medium text-ink underline underline-offset-2">
                    Open its progress
                </Link>
                <Link to="/classes" className="font-medium text-ink underline underline-offset-2">
                    Un-archive it from My classes
                </Link>
            </p>
        </main>
    );
}
