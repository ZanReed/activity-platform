// =============================================================================
// TeacherTracker.tsx — the teacher's unit tracker page: By student + Row wording
// -----------------------------------------------------------------------------
// docs/design/per-student-tracker-grid.md (UT-10, TG-3…TG-13, TG-15). Its own
// chunk, loaded by UnitTracker.tsx's TeacherTracker wrapper (NOT from App.tsx:
// a lazy route of its own put its preload list into the student shell, +215 B
// measured). The student's tracker never downloads the grid, its lib or the
// archived-class read (TG-7; scripts/tests/tracker-chunk-boundary.test.mjs).
//
//   /classes/:classId/tracker               By student (the grid, default)
//   /classes/:classId/tracker?view=wording  Row wording (UT-6, unchanged)
//
// The grid is the server's: class_tracker_grid (0118) sends one letter per
// student per row, decided by tracker_statuses, the same helper the student
// page reads, so the two pages cannot disagree. This file only draws it.
// Cells are text, not links or focus stops (TG-12: a 50 × 40 grid of links is
// 2,000 Tab stops); each unit's scroller is ONE stop the arrow keys scroll.
// =============================================================================

void import('../lib/clientErrors'); // the teacher-only error log, loaded beside the page (review C5 slice 4)
import { useCallback, useId, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import LoadStatus from '../components/LoadStatus';
import { classArchivedAt } from '../lib/classTeacher';
import { clockTime, HIDE_NAMES_KEY, pseudonyms, readFlag, writeFlag } from '../lib/classProgress';
import { dayMonthYear } from '../lib/dates';
import {
    cellWords,
    classHasLessons,
    codeAt,
    fetchTrackerGrid,
    LEGEND_ORDER,
    noPassesYet,
    PASSED_STUCK_WORDS,
    STATUS_GLYPH,
    statusOf,
    tally,
    tallyWords,
    TEACHER_TRACKER_WORDS,
    type GridUnit,
    type TrackerGrid,
} from '../lib/trackerGrid';
import { rowText } from '../lib/unitTracker';
import { useLoad, type LoadState } from '../lib/useLoad';
import { TRACKER_COPY, WordingView } from './UnitTracker';
import '../styles/teacherTable.css';
import '../styles/trackerGrid.css';

// Local on purpose (see styles/trackerGrid.css's note): importing
// progress/common.tsx split the progress pages' shared chunk and cost the
// student shell 135 B. The switch reads and writes the SAME device flag as
// Class progress (TG-8), so hiding names on one page hides them on the other.
function useHideNames(): [boolean, (on: boolean) => void] {
    const [on, setOn] = useState(() => readFlag(HIDE_NAMES_KEY));
    return [
        on,
        (next: boolean) => {
            setOn(next);
            writeFlag(HIDE_NAMES_KEY, next);
        },
    ];
}

type RefreshState = Pick<LoadState<unknown>, 'loading' | 'loadedAt' | 'refreshFailed' | 'reload'>;

/** Refresh + "Updated 9:41", as progress/common.tsx's RefreshLine words it. */
function RefreshLine({ loaded }: { loaded: RefreshState }) {
    const shown = loaded.loadedAt ? clockTime(loaded.loadedAt) : null;
    return (
        <p className="mt-3 flex flex-wrap items-center gap-3 text-sm text-muted">
            <button
                type="button"
                onClick={loaded.reload}
                disabled={loaded.loading}
                className="min-h-[44px] rounded-md border border-line-strong bg-canvas px-4 font-medium text-strong hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50"
            >
                {loaded.loading ? 'Refreshing…' : 'Refresh'}
            </button>
            <span role="status">
                {loaded.refreshFailed ? `Couldn't refresh · showing ${shown ?? 'the last load'}` : shown ? `Updated ${shown}` : ''}
            </span>
        </p>
    );
}

export const GRID_COPY = {
    byStudent: 'By student',
    wording: 'Row wording',
    viewLegend: 'Show',
    intro: 'Each student’s status on each skill, the same as they see on their own progress page.',
    noStudents: 'No students in this class yet. Their statuses appear here once they join.',
    noPasses: 'No passes yet. A pass appears once a student passes a unit’s check.',
    refused: 'You can only see the tracker for your own classes.',
    totals: 'Class totals',
    student: 'Student',
    listed: 'This class has a lesson list, so only the skills of its lessons’ activities are shown.',
    listLink: 'Open the lessons',
} as const;

type View = 'grid' | 'wording';

export default function TeacherTrackerPage() {
    const { classId = '' } = useParams();
    const [params, setParams] = useSearchParams();
    // E-3 (0116, A-6): an archived class says so; A-3: its changes are hidden,
    // so the wording view is not offered there (TG-9). Wording is per teacher,
    // not per class: it is edited from any open class.
    const arch = useLoad(['classArchivedAt', classId], () => classArchivedAt(classId));
    const archivedAt = arch.data;
    // Wording is offered only once the class is KNOWN to be open: until the
    // archive read lands, a ?view=wording address renders no view at all
    // (never a flash of editable fields on an archived class). A failed read
    // falls back to the grid, which is read-only.
    const archKnown = arch.loadedAt !== null;
    const wantsWording = params.get('view') === 'wording';
    const view: View | null =
        wantsWording && !archivedAt ? (archKnown ? 'wording' : arch.failed ? 'grid' : null) : 'grid';
    // NL-13 (0129): such a class shows fewer rows than its units hold, so the
    // page says why. If this read fails the note is left out; the rows still hold.
    const listed = useLoad(['classHasLessons', classId], () => classHasLessons(classId)).data === true;
    const choose = (next: View) =>
        setParams(
            (p) => {
                const out = new URLSearchParams(p);
                if (next === 'wording') out.set('view', 'wording');
                else out.delete('view');
                return out;
            },
            { replace: true },
        );

    return (
        <main className="tg-page mx-auto max-w-6xl space-y-4 px-4 py-8">
            <Link to="/classes" className="tg-back text-sm text-muted underline underline-offset-2 hover:text-strong">
                Back to classes
            </Link>
            <h1 className="text-2xl font-bold text-ink">{TRACKER_COPY.teacherTitle}</h1>
            {archivedAt && (
                <p className="rounded-md border border-line bg-surface-2 px-3 py-2 text-sm text-strong" data-archived-banner>
                    Archived {dayMonthYear(archivedAt)}. Students can’t see this class.{' '}
                    <Link to="/classes" className="underline underline-offset-2 hover:text-ink">
                        Un-archive it from My classes
                    </Link>
                </p>
            )}
            {!archivedAt && view && <ViewSwitch view={view} onChoose={choose} />}
            {listed && (
                <p className="text-sm text-muted" data-listed-note>
                    {GRID_COPY.listed}{' '}
                    <Link to={`/classes/${classId}/lessons`} className="underline underline-offset-2 hover:text-strong">
                        {GRID_COPY.listLink}
                    </Link>
                </p>
            )}
            {view === 'grid' && <GridView classId={classId} />}
            {view === 'wording' && <WordingView classId={classId} />}
        </main>
    );
}

/** TG-7 / TG-12: a real radio group (arrow keys move between the two). */
function ViewSwitch({ view, onChoose }: { view: View; onChoose: (v: View) => void }) {
    const option = (v: View, label: string) => (
        <label className={`tg-view${view === v ? ' tg-view-on' : ''}`}>
            <input
                type="radio"
                name="tracker-view"
                value={v}
                checked={view === v}
                onChange={() => onChoose(v)}
                className="sr-only"
            />
            {label}
        </label>
    );
    return (
        <fieldset className="tg-views">
            <legend className="sr-only">{GRID_COPY.viewLegend}</legend>
            {option('grid', GRID_COPY.byStudent)}
            {option('wording', GRID_COPY.wording)}
        </fieldset>
    );
}

function GridView({ classId }: { classId: string }) {
    const loaded = useLoad(['trackerGrid', classId], () => fetchTrackerGrid(classId));
    const [hideNames, setHideNames] = useHideNames();
    const grid = loaded.data;
    const alias = useMemo(() => pseudonyms(grid?.students ?? []), [grid]);
    const nameOf = useCallback(
        (sid: string, name: string) => (hideNames ? (alias.get(sid) ?? 'Student') : name),
        [hideNames, alias],
    );

    if (!grid) return <LoadStatus state={loaded} what="the tracker" refusedText={GRID_COPY.refused} />;
    if (grid.units.length === 0) {
        return (
            <div className="rounded-lg border border-line bg-canvas p-4">
                <p className="text-muted">{TRACKER_COPY.teacherEmpty}</p>
                <RefreshLine loaded={loaded} />
            </div>
        );
    }
    return (
        <>
            <p className="text-sm text-muted">{GRID_COPY.intro}</p>
            <Legend />
            <div className="tg-controls">
                {/* TG-8: the same device flag as Class progress, so a projector
                    shows "Student 1…n" on both pages. */}
                <button
                    type="button"
                    role="switch"
                    aria-checked={hideNames}
                    className="tg-switch"
                    onClick={() => setHideNames(!hideNames)}
                >
                    <span className="tg-switch-track" aria-hidden="true" />
                    Hide names
                </button>
                <RefreshLine loaded={loaded} />
            </div>
            {grid.students.length === 0 ? (
                <p className="text-muted" data-grid-empty="students">{GRID_COPY.noStudents}</p>
            ) : (
                <>
                    {noPassesYet(grid) && (
                        <p className="text-sm text-muted" data-grid-empty="passes">{GRID_COPY.noPasses}</p>
                    )}
                    {grid.units.map((unit) => (
                        <UnitTable key={`${unit.owner_id}:${unit.unit}`} unit={unit} grid={grid} nameOf={nameOf} />
                    ))}
                </>
            )}
        </>
    );
}

/** TG-4: the word for each glyph, always on screen (and printed first). */
function Legend() {
    return (
        <ul className="tg-legend" aria-label="Key">
            {LEGEND_ORDER.map((s) => (
                <li key={s}>
                    <span className={`tg-swatch tg-${s}`} aria-hidden="true">{STATUS_GLYPH[s]}</span>
                    {TEACHER_TRACKER_WORDS[s]}
                </li>
            ))}
            <li>
                <span className="tg-swatch tg-passed" aria-hidden="true">
                    {STATUS_GLYPH.passed}
                    <span className="tg-flag">{STATUS_GLYPH.keep_practising}</span>
                </span>
                {PASSED_STUCK_WORDS}
            </li>
        </ul>
    );
}

function UnitTable({
    unit,
    grid,
    nameOf,
}: {
    unit: GridUnit;
    grid: TrackerGrid;
    nameOf: (sid: string, name: string) => string;
}) {
    const n = grid.students.length;
    const headingId = `tg-unit-${useId()}`;
    return (
        <section className="space-y-2" data-unit={unit.unit}>
            <h2 id={headingId} className="text-xl font-bold text-ink">{unit.unit}</h2>
            {/* TG-12: one Tab stop per unit; the arrow keys scroll it sideways.
                Named by the heading, so the unit is announced once. */}
            <div className="tg-scroller" tabIndex={0} role="region" aria-labelledby={headingId}>
                <table className="ft-table tg-grid">
                    <caption className="sr-only">Each student’s status on each skill</caption>
                    <thead>
                        <tr>
                            <th scope="col">{GRID_COPY.student}</th>
                            {unit.rows.map((r) => (
                                <th key={r.skill_id} scope="col" className="tg-colhead" title={rowText(r)}>
                                    <span className="tg-clamp">{rowText(r)}</span>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {/* TG-5: the class's counts, a row of its own, so a
                            student's cell never reads them out. */}
                        <tr className="tg-tally">
                            <th scope="row">{GRID_COPY.totals}</th>
                            {unit.rows.map((r, j) => {
                                const t = tally(unit, j, n);
                                return (
                                    <td key={r.skill_id} data-tally={r.skill_id}>
                                        <span aria-hidden="true">
                                            {LEGEND_ORDER.filter((s) => t[s] > 0).map((s) => (
                                                <span key={s} className="tg-count">
                                                    {STATUS_GLYPH[s]}
                                                    {t[s]}
                                                </span>
                                            ))}
                                        </span>
                                        <span className="sr-only">{tallyWords(t)}</span>
                                    </td>
                                );
                            })}
                        </tr>
                        {grid.students.map((s, i) => (
                            <tr key={s.student_id}>
                                <th scope="row">{nameOf(s.student_id, s.name)}</th>
                                {unit.rows.map((r, j) => {
                                    const code = codeAt(unit, i, j);
                                    const status = statusOf(code);
                                    const words = cellWords(code);
                                    return (
                                        <td key={r.skill_id} className={`tg-cell tg-${status}`} data-code={code}>
                                            <span aria-hidden="true" title={words}>
                                                {STATUS_GLYPH[status]}
                                                {code === 'Q' && <span className="tg-flag">{STATUS_GLYPH.keep_practising}</span>}
                                            </span>
                                            <span className="sr-only">{words}</span>
                                        </td>
                                    );
                                })}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </section>
    );
}
