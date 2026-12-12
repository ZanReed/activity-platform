// =============================================================================
// ClassLessons.tsx — /classes/:classId/lessons, a class's ordered lesson list
// (0128; docs/design/numeracy-lesson-list.md NL-1, NL-2, NL-5, NL-7)
// -----------------------------------------------------------------------------
// The teacher writes the list in the school's own words: add, paste a whole
// list, copy one from another class, edit, reorder, delete, and choose each
// lesson's activities. A lesson may hold none (workbook work), and one activity
// may sit in several. Choosing an activity that isn't in the class adds it to
// the class, and the page says so first, because it reaches students' Home.
//
// Nothing here locks anything (NL-3). Every write returns the list as the
// server holds it, and that is what the page shows.
// =============================================================================

void import('../lib/clientErrors'); // the teacher-only error log, loaded beside the page (review C5 slice 4)
import '../progress/progress.css'; // .cp-switch, the Hide names switch
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import ArchivedClassGate from '../components/ArchivedClassGate';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadStatus from '../components/LoadStatus';
import { TeacherNav } from '../components/TeacherNav';
import { CheckIns } from '../lessons/CheckIns';
import { BTN, FIELD, LINK } from '../lessons/styles';
import {
    addLessons,
    copyLessons,
    deleteLesson,
    draftProblem,
    fetchClassLessons,
    lessonErrorMessage,
    LIMITS,
    parseLessonPaste,
    reorderLessons,
    setLessonActivities,
    updateLesson,
    type ClassLesson,
    type ClassLessons as Lessons,
    type LessonDraft,
} from '../lib/classLessons';
import { listPublishedActivities, listTeacherClassActivities, type PublishedActivityOption } from '../lib/classActivities';
import { useClassList } from '../lib/classList';
import { lessonName } from '../lib/myLessons';
import { reloadKey, updateLoaded, useLoad } from '../lib/useLoad';
import { useHideNames } from '../progress/common';

const EMPTY: LessonDraft = { label: '', title: '', source_line: '', check_in: false };

export default function ClassLessons() {
    return (
        <ArchivedClassGate>
            <ClassLessonsPage />
        </ArchivedClassGate>
    );
}

function ClassLessonsPage() {
    const { classId = '' } = useParams();
    const classes = useClassList().data;
    const className = classes?.find((c) => c.id === classId)?.name ?? null;
    const listKey = ['classLessons', classId] as const;
    const loaded = useLoad(listKey, () => fetchClassLessons(classId), { refreshOnReturn: true });
    const list = loaded.data;
    // Either failing leaves the Add activity choice thinner; the list still works.
    const options = useLoad(['publishedActivities'], listPublishedActivities).data ?? [];
    const inClassKey = ['classActivityIds', classId] as const;
    const inClassIds = useLoad(inClassKey, async () =>
        (await listTeacherClassActivities()).filter((a) => a.classId === classId).map((a) => a.activityId),
    ).data;
    const inClass = useMemo(() => new Set(inClassIds ?? []), [inClassIds]);
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [deleting, setDeleting] = useState<ClassLesson | null>(null);
    const [hideNames, setHideNames] = useHideNames();
    const headingRef = useRef<HTMLHeadingElement>(null);

    /** Runs a write and shows the list it returns. True when it saved. */
    const write = async (fn: () => Promise<Lessons>): Promise<boolean> => {
        setBusy(true);
        setError(null);
        try {
            const next = await fn();
            updateLoaded<Lessons>(listKey, () => next);
            return true;
        } catch (err) {
            setError(lessonErrorMessage(err));
            reloadKey(listKey);
            return false;
        } finally {
            setBusy(false);
        }
    };

    const ids = useMemo(() => (list?.lessons ?? []).map((l) => l.id), [list]);
    const move = (i: number, by: number) => {
        const next = [...ids];
        [next[i], next[i + by]] = [next[i + by]!, next[i]!];
        void write(() => reorderLessons(classId, next));
    };
    const checkInVersion = (list?.lessons ?? []).filter((l) => l.check_in).map((l) => l.id).join();

    return (
        <main className="min-h-screen bg-surface p-8">
            <div className="mx-auto max-w-2xl">
                <TeacherNav />
                <Link to="/classes" className="text-sm text-muted underline underline-offset-2 hover:text-strong">
                    ← Classes
                </Link>
                <div className="mt-2 flex flex-wrap items-baseline justify-between gap-3">
                    <h1 ref={headingRef} tabIndex={-1} className="text-3xl font-bold text-ink outline-none">
                        Lessons{className ? ` · ${className}` : ''}
                    </h1>
                    {checkInVersion ? (
                        <button
                            type="button"
                            role="switch"
                            aria-checked={hideNames}
                            className="cp-switch"
                            onClick={() => setHideNames(!hideNames)}
                        >
                            <span className="cp-switch-track" aria-hidden="true" />
                            Hide names
                        </button>
                    ) : null}
                </div>
                <p className="mt-2 text-sm text-muted">
                    Students see this list in order, with a “Next up” that moves on as they finish. Every lesson stays open.
                    Once a class has lessons, its unit tracker shows only the skills of their activities, so it stays empty until a
                    lesson has one.
                </p>

                {!list ? (
                    <div className="mt-4">
                        <LoadStatus state={loaded} what="the lessons" refusedText="You can only see lessons for your own classes." />
                    </div>
                ) : (
                    <>
                        <CheckIns classId={classId} version={checkInVersion} hideNames={hideNames} onChanged={() => reloadKey(listKey)} />
                        {error && (
                            <p role="alert" className="mt-3 text-sm text-danger">
                                {error}
                            </p>
                        )}
                        {list.lessons.length === 0 ? (
                            <>
                                <p className="mt-4 text-sm text-ink">No lessons yet. Paste your list, or add them one at a time.</p>
                                <CopyList
                                    classes={(classes ?? []).filter((c) => c.id !== classId)}
                                    inClass={inClass}
                                    busy={busy}
                                    onCopy={async (from) => {
                                        if (await write(() => copyLessons(from, classId))) reloadKey(inClassKey);
                                    }}
                                />
                            </>
                        ) : (
                            <ol className="mt-4 space-y-3" aria-label="Lessons">
                                {list.lessons.map((l, i) => (
                                    <LessonCard
                                        key={l.id}
                                        lesson={l}
                                        students={list.students}
                                        first={i === 0}
                                        last={i === list.lessons.length - 1}
                                        busy={busy}
                                        options={options}
                                        inClass={inClass}
                                        onMove={(by) => move(i, by)}
                                        onSave={(d) => write(() => updateLesson(l.id, d))}
                                        onActivities={async (next) => {
                                            if (await write(() => setLessonActivities(l.id, next))) reloadKey(inClassKey);
                                        }}
                                        onDelete={() => setDeleting(l)}
                                    />
                                ))}
                            </ol>
                        )}
                        <AddLessons busy={busy} open={list.lessons.length === 0} onAdd={(ds) => write(() => addLessons(classId, ds))} />
                    </>
                )}
            </div>
            {deleting && (
                <ConfirmDialog
                    title={`Delete “${lessonName(deleting)}”?`}
                    confirmLabel="Delete lesson"
                    danger
                    onCancel={() => setDeleting(null)}
                    onConfirm={async () => {
                        await write(() => deleteLesson(deleting.id));
                        setDeleting(null);
                        headingRef.current?.focus();
                    }}
                >
                    <p>
                        Its activities stay in the class.
                        {deleting.marks > 0
                            ? ` ${deleting.marks} student${deleting.marks === 1 ? '’s tick or check-in' : 's’ ticks and check-ins'} on it will be deleted for good.`
                            : ''}
                    </p>
                </ConfirmDialog>
            )}
        </main>
    );
}

/** "12 of 28 done · 3 ticked". A tick is the student's word, so it is never
 *  counted as done (NL-5). */
export function countLine(l: Pick<ClassLesson, 'done' | 'ticked' | 'check_in' | 'activities'>, students: number): string {
    if (students === 0) return 'No students yet';
    const word = l.check_in ? 'checked in' : 'done';
    const open = l.activities.some((a) => a.available);
    const parts = [];
    if (l.check_in || open || l.done > 0) parts.push(`${l.done} of ${students} ${word}`);
    if (!l.check_in && (!open || l.ticked > 0)) parts.push(parts.length ? `${l.ticked} ticked` : `${l.ticked} of ${students} ticked`);
    return parts.join(' · ');
}

function LessonCard({
    lesson,
    students,
    first,
    last,
    busy,
    options,
    inClass,
    onMove,
    onSave,
    onActivities,
    onDelete,
}: {
    lesson: ClassLesson;
    students: number;
    first: boolean;
    last: boolean;
    busy: boolean;
    options: PublishedActivityOption[];
    inClass: ReadonlySet<string>;
    onMove: (by: number) => void;
    onSave: (d: LessonDraft) => Promise<boolean>;
    onActivities: (ids: string[]) => Promise<void>;
    onDelete: () => void;
}) {
    const [editing, setEditing] = useState(false);
    const [choice, setChoice] = useState('');
    const name = lessonName(lesson);
    const ids = lesson.activities.map((a) => a.activity_id);
    const addable = options.filter((o) => !ids.includes(o.id)).sort((a, b) => a.title.localeCompare(b.title));
    const here = addable.filter((o) => inClass.has(o.id));
    const elsewhere = addable.filter((o) => !inClass.has(o.id));
    const swap = (i: number) => {
        const next = [...ids];
        [next[i], next[i - 1]] = [next[i - 1]!, next[i]!];
        void onActivities(next);
    };

    return (
        <li className="rounded-lg border border-line bg-canvas p-4 shadow-sm" data-lesson={lesson.id}>
            {editing ? (
                <LessonForm
                    start={{ ...lesson, source_line: lesson.source_line ?? '' }}
                    submit="Save"
                    busy={busy}
                    onSubmit={async (d) => {
                        const ok = await onSave(d);
                        if (ok) setEditing(false);
                        return ok;
                    }}
                    onCancel={() => setEditing(false)}
                />
            ) : (
                <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
                    {/* A basis, so on a phone the buttons drop below the title. */}
                    <div className="min-w-0 flex-1 basis-56">
                        <h2 className="text-base font-semibold text-ink">
                            {name}
                            {lesson.check_in ? (
                                <span className="ml-2 rounded border border-line-strong px-1.5 py-0.5 text-xs font-medium text-strong">Check-in</span>
                            ) : null}
                        </h2>
                        {lesson.source_line ? <p className="text-sm text-muted">{lesson.source_line}</p> : null}
                        <p className="text-xs text-muted" data-lesson-count>
                            {countLine(lesson, students)}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                        <button type="button" className={BTN} disabled={busy || first} aria-label={`Move up: ${name}`} onClick={() => onMove(-1)}>
                            ↑
                        </button>
                        <button type="button" className={BTN} disabled={busy || last} aria-label={`Move down: ${name}`} onClick={() => onMove(1)}>
                            ↓
                        </button>
                        <button type="button" className={BTN} disabled={busy} aria-label={`Edit: ${name}`} onClick={() => setEditing(true)}>
                            Edit
                        </button>
                        <button type="button" className={BTN} disabled={busy} aria-label={`Delete: ${name}`} onClick={onDelete}>
                            Delete
                        </button>
                    </div>
                </div>
            )}

            {lesson.activities.length > 0 && (
                <ul className="mt-2 divide-y divide-line border-t border-line">
                    {lesson.activities.map((a, i) => (
                        <li key={a.activity_id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-1.5">
                            <span className={`min-w-0 flex-1 text-sm ${a.available ? 'text-ink' : 'text-muted'}`}>
                                {a.title}
                                {a.available ? '' : ' · students can’t open this now, so it doesn’t count'}
                            </span>
                            {i > 0 && (
                                <button type="button" className={LINK} disabled={busy} aria-label={`Move up: ${a.title}, in ${name}`} onClick={() => swap(i)}>
                                    ↑ Move up
                                </button>
                            )}
                            <button
                                type="button"
                                className={LINK}
                                disabled={busy}
                                aria-label={`Remove: ${a.title}, from ${name}`}
                                onClick={() => void onActivities(ids.filter((x) => x !== a.activity_id))}
                            >
                                Remove
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            {addable.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                    <select
                        className="min-w-0 max-w-full flex-1 rounded-md border border-line-strong bg-canvas px-2 py-1.5 text-sm text-ink"
                        aria-label={`Add an activity to ${name}`}
                        value={choice}
                        disabled={busy}
                        onChange={(e) => setChoice(e.target.value)}
                    >
                        <option value="">Add an activity…</option>
                        {here.length > 0 && (
                            <optgroup label="In this class">
                                {here.map((o) => (
                                    <option key={o.id} value={o.id}>
                                        {o.title}
                                    </option>
                                ))}
                            </optgroup>
                        )}
                        {elsewhere.length > 0 && (
                            <optgroup label="Not in this class yet">
                                {elsewhere.map((o) => (
                                    <option key={o.id} value={o.id}>
                                        {o.title}
                                    </option>
                                ))}
                            </optgroup>
                        )}
                    </select>
                    <button
                        type="button"
                        className={BTN}
                        disabled={busy || !choice}
                        aria-label={`Add to ${name}`}
                        onClick={() => void onActivities([...ids, choice]).then(() => setChoice(''))}
                    >
                        Add
                    </button>
                    {choice && !inClass.has(choice) ? (
                        <p className="w-full text-xs text-muted" role="status">
                            This also adds it to the class, so students can see it.
                        </p>
                    ) : null}
                </div>
            )}
        </li>
    );
}

function LessonForm({
    start,
    submit,
    busy,
    onSubmit,
    onCancel,
}: {
    start: LessonDraft;
    submit: string;
    busy: boolean;
    onSubmit: (d: LessonDraft) => Promise<boolean>;
    onCancel?: () => void;
}) {
    const [d, setD] = useState<LessonDraft>({
        label: start.label,
        title: start.title,
        source_line: start.source_line,
        check_in: start.check_in,
    });
    const titleRef = useRef<HTMLInputElement>(null);
    useEffect(() => {
        if (onCancel) titleRef.current?.focus(); // opened by Edit
    }, []); // eslint-disable-line react-hooks/exhaustive-deps
    return (
        <form
            className="space-y-2"
            onSubmit={async (e) => {
                e.preventDefault();
                if (draftProblem(d)) return;
                if ((await onSubmit(d)) && !onCancel) {
                    setD(EMPTY);
                    titleRef.current?.focus();
                }
            }}
        >
            <div className="flex gap-2">
                <label className="w-24 text-xs text-muted">
                    Number
                    <input className={FIELD} maxLength={LIMITS.label} value={d.label} onChange={(e) => setD({ ...d, label: e.target.value })} />
                </label>
                <label className="min-w-0 flex-1 text-xs text-muted">
                    Lesson name
                    <input
                        ref={titleRef}
                        className={FIELD}
                        maxLength={LIMITS.title}
                        value={d.title}
                        onChange={(e) => setD({ ...d, title: e.target.value })}
                    />
                </label>
            </div>
            <label className="block text-xs text-muted">
                Where the work is (optional)
                <input
                    className={FIELD}
                    maxLength={LIMITS.source_line}
                    placeholder="Workbook p19 · see board"
                    value={d.source_line}
                    onChange={(e) => setD({ ...d, source_line: e.target.value })}
                />
            </label>
            <label className="flex min-h-[36px] items-center gap-2 text-sm text-ink">
                <input type="checkbox" className="h-4 w-4" checked={d.check_in} onChange={(e) => setD({ ...d, check_in: e.target.checked })} />
                Students check in with me after this one
            </label>
            <div className="flex gap-2">
                <button type="submit" className={BTN} disabled={busy || draftProblem(d) !== null}>
                    {submit}
                </button>
                {onCancel && (
                    <button type="button" className={BTN} onClick={onCancel}>
                        Cancel
                    </button>
                )}
            </div>
        </form>
    );
}

/** One at a time, or a whole list pasted (NL-2). The pasted lines are shown as
 *  they were read, and nothing is added until the teacher says so. */
function AddLessons({ busy, open, onAdd }: { busy: boolean; open: boolean; onAdd: (ds: LessonDraft[]) => Promise<boolean> }) {
    const [text, setText] = useState('');
    const drafts = useMemo(() => parseLessonPaste(text), [text]);
    const problems = drafts.map(draftProblem);
    const bad = problems.filter(Boolean).length;
    return (
        <section className="mt-6 rounded-lg border border-line bg-canvas p-4 shadow-sm" aria-labelledby="add-lessons">
            <h2 id="add-lessons" className="text-base font-semibold text-ink">
                Add lessons
            </h2>
            <div className="mt-2">
                <LessonForm start={EMPTY} submit="Add lesson" busy={busy} onSubmit={(d) => onAdd([d])} />
            </div>
            <details className="mt-4" open={open || undefined}>
                <summary className="cursor-pointer text-sm font-medium text-muted">Paste a whole list</summary>
                <label className="mt-2 block text-xs text-muted">
                    One lesson per line. Add “ | ” before where the work is, or copy the columns from a spreadsheet.
                    <textarea
                        className={`${FIELD} min-h-[8rem]`}
                        placeholder={'9 Fractions + − × ÷ | Workbook p19\nMC1 Number check'}
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                    />
                </label>
                {drafts.length > 0 && (
                    <>
                        <table className="mt-2 w-full text-left text-sm text-ink">
                            <thead className="text-xs text-muted">
                                <tr>
                                    <th className="pr-3 font-medium">Number</th>
                                    <th className="pr-3 font-medium">Lesson name</th>
                                    <th className="font-medium">Where the work is</th>
                                </tr>
                            </thead>
                            <tbody>
                                {drafts.map((d, i) => (
                                    <tr key={i} className="border-t border-line align-top">
                                        <td className="py-1 pr-3">{d.label}</td>
                                        <td className="py-1 pr-3">
                                            {d.title}
                                            {problems[i] ? <span className="block text-xs text-danger">This line {problems[i]}.</span> : null}
                                        </td>
                                        <td className="py-1">{d.source_line}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <button
                            type="button"
                            className={`${BTN} mt-2`}
                            disabled={busy || bad > 0}
                            onClick={() =>
                                void onAdd(drafts).then((ok) => {
                                    if (ok) setText('');
                                })
                            }
                        >
                            Add {drafts.length} lesson{drafts.length === 1 ? '' : 's'}
                        </button>
                    </>
                )}
            </details>
        </section>
    );
}

/** NL-2: a second class. Says how many activities the copy adds, before it. */
function CopyList({
    classes,
    inClass,
    busy,
    onCopy,
}: {
    classes: { id: string; name: string }[];
    inClass: ReadonlySet<string>;
    busy: boolean;
    onCopy: (from: string) => Promise<void>;
}) {
    const [from, setFrom] = useState('');
    const loaded = useLoad(from ? ['classLessons', from] : null, () => fetchClassLessons(from));
    const source = loaded.data;
    if (classes.length === 0) return null;
    const n = source?.lessons.length ?? 0;
    const added = new Set(
        (source?.lessons ?? []).flatMap((l) => l.activities.filter((a) => a.available && !inClass.has(a.activity_id)).map((a) => a.activity_id)),
    ).size;
    return (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <label className="flex items-center gap-2 text-ink">
                Or copy from
                <select
                    className="rounded-md border border-line-strong bg-canvas px-2 py-1.5 text-sm text-ink"
                    value={from}
                    onChange={(e) => setFrom(e.target.value)}
                >
                    <option value="">another class…</option>
                    {classes.map((c) => (
                        <option key={c.id} value={c.id}>
                            {c.name}
                        </option>
                    ))}
                </select>
            </label>
            {loaded.failed ? <p className="text-danger">That class’s lessons couldn’t load.</p> : null}
            {source && n === 0 ? <p className="text-muted">That class has no lessons.</p> : null}
            {source && n > 0 ? (
                <>
                    <button type="button" className={BTN} disabled={busy} onClick={() => void onCopy(from)}>
                        Copy {n} lesson{n === 1 ? '' : 's'}
                    </button>
                    <p className="w-full text-xs text-muted">
                        {added === 0
                            ? 'No activities are added to this class.'
                            : `This also adds ${added} activit${added === 1 ? 'y' : 'ies'} to this class, so students can see ${added === 1 ? 'it' : 'them'}.`}
                    </p>
                </>
            ) : null}
        </div>
    );
}
