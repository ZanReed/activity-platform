// =============================================================================
// StudentLessons.tsx — /lessons/:classId, the student's lesson list (0128;
// docs/design/numeracy-lesson-list.md NL-3…NL-7, NL-10). LAZY.
// -----------------------------------------------------------------------------
// Every lesson in the teacher's order, all of them open. Each says Done, Next up
// or nothing: never "behind" or "late". A lesson with nothing to open gets an
// "I've done this" tick. Activity statuses and due dates are Home's own reads
// and Home's own words; if one fails, the list still shows without them.
// =============================================================================

void import('../lib/clientErrors'); // the teacher-only error log, loaded beside the page (review C5 slice 4)
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import {
    isFinished,
    listClassActivities,
    listMyActivityProgress,
    progressLabel,
    type ActivityProgress,
    type StudentClassActivity,
} from '../lib/classActivities';
import { studentDueLabel } from '../lib/dueWords';
import { CHECK_IN_WORDS, fetchMyLessons, lessonName, tickLesson, type MyClassLessons, type MyLesson } from '../lib/myLessons';
import type { ViewerEntryState } from '../lib/viewerEntry';

type Load = { kind: 'loading' } | { kind: 'failed' } | { kind: 'refused' } | { kind: 'ready'; data: MyClassLessons };

export default function StudentLessons() {
    const { classId = '' } = useParams();
    const [state, setState] = useState<Load>({ kind: 'loading' });
    const [progress, setProgress] = useState<Map<string, ActivityProgress> | null>(null);
    const [due, setDue] = useState<Map<string, StudentClassActivity>>(new Map());
    const [busy, setBusy] = useState(false);
    const [tickFailed, setTickFailed] = useState<string | null>(null);
    const seq = useRef(0);

    const load = useCallback(() => {
        const mine = ++seq.current;
        setState({ kind: 'loading' });
        fetchMyLessons(classId).then(
            (data) => {
                if (mine === seq.current) setState({ kind: 'ready', data });
            },
            (err: unknown) => {
                if (mine !== seq.current) return;
                setState({ kind: /Not available/.test(err instanceof Error ? err.message : '') ? 'refused' : 'failed' });
            },
        );
        listMyActivityProgress().then(
            (rows) => setProgress(new Map(rows.map((p) => [p.activityId, p]))),
            () => setProgress(null),
        );
        listClassActivities().then(
            (rows) => setDue(new Map(rows.filter((r) => r.classId === classId).map((r) => [r.activityId, r]))),
            () => setDue(new Map()),
        );
    }, [classId]);
    useEffect(() => {
        load();
        return () => {
            seq.current++;
        };
    }, [load]);

    const tick = async (lesson: MyLesson) => {
        const mine = ++seq.current;
        setBusy(true);
        setTickFailed(null);
        try {
            const data = await tickLesson(lesson.id, !lesson.ticked);
            if (mine === seq.current) setState({ kind: 'ready', data });
        } catch (err) {
            // Refused: the teacher changed the lesson since, so trying again
            // can't work. Show the list as it is now.
            if (/has_activities|Not available/.test(err instanceof Error ? err.message : '')) load();
            else setTickFailed(lesson.id);
        } finally {
            setBusy(false);
        }
    };

    return (
        <main className="min-h-screen bg-surface">
            <div className="mx-auto max-w-3xl space-y-4 p-4">
            <Link to="/" className="text-sm text-muted underline underline-offset-2 hover:text-strong">
                Back to your classes
            </Link>
            <h1 className="text-2xl font-bold text-ink">Lessons{state.kind === 'ready' ? ` · ${state.data.class_name}` : ''}</h1>
            {state.kind === 'loading' && (
                <p role="status" className="text-muted">
                    Loading…
                </p>
            )}
            {state.kind === 'refused' && <p className="text-muted">This page isn’t available.</p>}
            {state.kind === 'failed' && (
                <div role="alert">
                    <p className="text-muted">We couldn’t load this just now.</p>
                    <button type="button" onClick={load} className="mt-2 text-sm underline underline-offset-2">
                        Try again
                    </button>
                </div>
            )}
            {state.kind === 'ready' && state.data.lessons.length === 0 && <p className="text-muted">Your teacher hasn’t added lessons yet.</p>}
            {state.kind === 'ready' && state.data.lessons.length > 0 && (
                <ol className="space-y-3" aria-label="Lessons">
                    {state.data.lessons.map((l) => {
                        const isNext = l.id === state.data.next_id;
                        const word =
                            l.state === 'done' ? 'Done' : l.state !== 'open' ? CHECK_IN_WORDS[l.state] : isNext ? 'Next up' : '';
                        return (
                            <li
                                key={l.id}
                                data-lesson-state={l.state}
                                data-next={isNext || undefined}
                                aria-current={isNext ? 'step' : undefined}
                                className={`rounded-lg border bg-canvas p-4 shadow-sm ${isNext ? 'border-2 border-ink' : 'border-line'}`}
                            >
                                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                                    <h2 className="min-w-0 text-base font-semibold text-ink">{lessonName(l)}</h2>
                                    {word ? (
                                        <span className={`text-sm ${l.state === 'done' ? 'text-muted' : 'font-medium text-ink'}`}>{word}</span>
                                    ) : null}
                                </div>
                                {l.source_line ? <p className="mt-0.5 text-sm text-muted">{l.source_line}</p> : null}
                                {l.activities.length > 0 && (
                                    <ul className="mt-2">
                                        {l.activities.map((a) => {
                                            const p = progress?.get(a.activity_id);
                                            const d = due.get(a.activity_id);
                                            const dueLabel = progress && d ? studentDueLabel(d.dueOn, d.classToday, isFinished(p)) : null;
                                            return (
                                                <li key={a.activity_id}>
                                                    <Link
                                                        to={`/a/${a.activity_id}`}
                                                        state={{ classId } satisfies ViewerEntryState}
                                                        className="flex min-h-[44px] flex-wrap items-center justify-between gap-x-3 rounded-md px-2 py-1.5 hover:bg-surface"
                                                    >
                                                        <span className="min-w-0 text-sm font-medium text-ink underline underline-offset-2">{a.title}</span>
                                                        <span className="text-xs text-muted">
                                                            {[p ? progressLabel(p) : null, p?.feedbackReleased ? 'Feedback ready' : null, dueLabel].filter(Boolean).join(' · ')}
                                                        </span>
                                                    </Link>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                )}
                                {(l.can_tick || l.ticked) && !(l.check_in && l.state === 'done') ? (
                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => void tick(l)}
                                        aria-label={`${l.ticked ? 'Undo “I’ve done this”' : 'I’ve done this'}: ${lessonName(l)}`}
                                        className="mt-2 min-h-[44px] rounded-md border border-line-strong bg-canvas px-4 text-sm font-medium text-strong hover:bg-surface disabled:opacity-50"
                                    >
                                        {l.ticked ? 'Undo “I’ve done this”' : 'I’ve done this'}
                                    </button>
                                ) : null}
                                {tickFailed === l.id ? (
                                    <p role="alert" className="mt-1 text-sm text-danger">
                                        That didn’t save. Try again.
                                    </p>
                                ) : null}
                            </li>
                        );
                    })}
                </ol>
            )}
            </div>
        </main>
    );
}
