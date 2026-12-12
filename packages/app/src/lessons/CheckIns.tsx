// =============================================================================
// lessons/CheckIns.tsx — "Ready to check in" on a class's Lessons page (NL-7,
// 0128; docs/design/numeracy-lesson-list.md)
// -----------------------------------------------------------------------------
// Who has finished a check-in lesson and is waiting, longest first; the teacher
// presses Checked in (their Next up moves on) or Not yet (it stays, and they are
// told the teacher wants to go over it). Both can be undone, and any student can
// be checked in from the full list, because some do the check on paper.
//
// Polls like "Asking for you" (progress/HelpStrip.tsx): every 15 s through the
// shared loop, never in a hidden tab. A poll sent before a check-in was saved
// is dropped, whenever it answers, so it can't put the student back.
// =============================================================================

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { usePoll } from '@activity/viewer/poll';
import {
    fetchCheckIns,
    finishedWords,
    lessonErrorMessage,
    setCheckIn,
    type CheckInRow,
    type ClassCheckIns,
} from '../lib/classLessons';
import { lessonName } from '../lib/myLessons';
import { pseudonyms } from '../lib/classProgress';
import { BTN, LINK } from './styles';

export const CHECK_IN_POLL_MS = 15_000;

const STATE_WORDS: Record<CheckInRow['state'], string> = {
    open: 'Not finished',
    ready: 'Ready',
    not_yet: 'Not yet',
    done: 'Checked in',
};

export function CheckIns({
    classId,
    version,
    hideNames,
    onChanged,
}: {
    classId: string;
    /** The check-in lessons' ids, joined: a new one shows now, and none means
     *  nothing to poll for. */
    version: string;
    hideNames: boolean;
    /** A check-in changes the list's counts. */
    onChanged: () => void;
}) {
    const [data, setData] = useState<ClassCheckIns | null>(null);
    const [busy, setBusy] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const seq = useRef(0);
    const landed = useRef(0);
    const headingRef = useRef<HTMLHeadingElement>(null);
    const classRef = useRef(classId);
    classRef.current = classId;
    // After a mark, focus stays on its button; if the row went, the heading.
    const pressed = useRef<HTMLButtonElement | null>(null);
    useEffect(() => {
        if (busy || !pressed.current) return;
        (pressed.current.isConnected ? pressed.current : headingRef.current)?.focus();
        pressed.current = null;
    }, [busy]);
    const land = useCallback((mine: number, d: ClassCheckIns) => {
        if (mine < landed.current) return;
        landed.current = mine;
        setData(d);
    }, []);
    useEffect(() => {
        setData(null);
        landed.current = ++seq.current;
        return () => {
            landed.current = ++seq.current;
        };
    }, [classId]);

    usePoll(
        async (live) => {
            const mine = ++seq.current;
            // Silent on failure, like HelpStrip: the loop backs off and the
            // page keeps its last list.
            const d = await fetchCheckIns(classId);
            if (live()) land(mine, d);
        },
        { enabled: version !== '', everyMs: CHECK_IN_POLL_MS },
        [classId, version],
    );

    const alias = useMemo(
        () => pseudonyms((data?.rows ?? []).map((r) => ({ student_id: r.student_id, name: r.name })) as Parameters<typeof pseudonyms>[0]),
        [data],
    );
    if (!version || !data || data.lessons.length === 0) return null;

    const lessons = new Map(data.lessons.map((l) => [l.id, l]));
    const nameOf = (r: CheckInRow) => (hideNames ? (alias.get(r.student_id) ?? 'Student') : r.name);
    const waiting = data.rows
        .filter((r) => r.state === 'ready')
        .sort((a, b) => (a.finished_at ?? '').localeCompare(b.finished_at ?? ''));
    const goingOver = data.rows.filter((r) => r.state === 'not_yet');

    const mark = async (r: CheckInRow, to: 'checked_in' | 'not_yet' | null, button: HTMLButtonElement) => {
        const key = `${r.lesson_id}:${r.student_id}`;
        if (busy) return;
        setBusy(key);
        setError(null);
        pressed.current = button;
        try {
            const saved = await setCheckIn(r.lesson_id, r.student_id, to);
            if (classRef.current !== classId) return; // another class is on screen now
            // Newer than every poll already sent.
            land(++seq.current, saved);
            onChanged();
        } catch (err) {
            setError(lessonErrorMessage(err));
        } finally {
            setBusy(null);
        }
    };
    const button = (r: CheckInRow, to: 'checked_in' | 'not_yet' | null, words: string) => (
        <button
            type="button"
            className={BTN}
            disabled={busy !== null}
            aria-label={`${words}: ${nameOf(r)}, ${lessonName(lessons.get(r.lesson_id)!)}`}
            onClick={(e) => void mark(r, to, e.currentTarget)}
        >
            {words}
        </button>
    );
    const answers = (r: CheckInRow) => {
        const id = lessons.get(r.lesson_id)?.activity_id;
        return id ? (
            <Link
                to={`/classes/${classId}/progress/${r.student_id}/${id}`}
                className={LINK}
                aria-label={`See answers: ${nameOf(r)}, ${lessonName(lessons.get(r.lesson_id)!)}`}
            >
                See answers
            </Link>
        ) : null;
    };

    return (
        <section className="mt-4 rounded-lg border border-line bg-canvas p-4 shadow-sm" aria-labelledby="check-ins-title" data-check-ins>
            <h2 id="check-ins-title" ref={headingRef} tabIndex={-1} className="text-base font-semibold text-ink outline-none">
                Ready to check in ({waiting.length})
            </h2>
            <p className="sr-only" aria-live="polite">
                {waiting.length > 0 ? `${waiting.length} ready to check in` : ''}
            </p>
            {waiting.length === 0 ? (
                <p className="mt-1 text-sm text-muted">Nobody is waiting.</p>
            ) : (
                <ul className="mt-2 divide-y divide-line">
                    {waiting.map((r) => (
                        <li key={`${r.lesson_id}:${r.student_id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2" data-ready={r.student_id}>
                            <span className="min-w-0 flex-1 text-sm text-ink">
                                <span className="font-medium">{nameOf(r)}</span>
                                <span className="block text-xs text-muted">
                                    {lessonName(lessons.get(r.lesson_id)!)} · {finishedWords(r.finished_at)}
                                </span>
                            </span>
                            {answers(r)}
                            {button(r, 'checked_in', 'Checked in')}
                            {button(r, 'not_yet', 'Not yet')}
                        </li>
                    ))}
                </ul>
            )}
            {goingOver.length > 0 && (
                <>
                    <h3 className="mt-3 text-sm font-semibold text-ink">To go over ({goingOver.length})</h3>
                    <ul className="mt-1 divide-y divide-line">
                        {goingOver.map((r) => (
                            <li key={`${r.lesson_id}:${r.student_id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2" data-not-yet={r.student_id}>
                                <span className="min-w-0 flex-1 text-sm text-ink">
                                    <span className="font-medium">{nameOf(r)}</span>
                                    <span className="block text-xs text-muted">{lessonName(lessons.get(r.lesson_id)!)}</span>
                                </span>
                                {answers(r)}
                                {button(r, 'checked_in', 'Checked in')}
                                {button(r, null, 'Undo')}
                            </li>
                        ))}
                    </ul>
                </>
            )}
            {error && (
                <p role="alert" className="mt-2 text-sm text-danger">
                    {error}
                </p>
            )}
            <details className="mt-3">
                <summary className="cursor-pointer text-sm font-medium text-muted">Everyone, including checks done on paper</summary>
                {data.lessons.map((l) => {
                    const rows = data.rows.filter((r) => r.lesson_id === l.id);
                    return (
                        <div key={l.id} className="mt-3">
                            <h3 className="text-sm font-semibold text-ink">
                                {lessonName(l)} · {rows.filter((r) => r.state === 'done').length} of {rows.length} checked in
                            </h3>
                            <ul className="mt-1 divide-y divide-line">
                                {rows.map((r) => (
                                    <li key={r.student_id} className="flex flex-wrap items-center gap-x-3 py-1.5">
                                        <span className="min-w-0 flex-1 text-sm text-ink">{nameOf(r)}</span>
                                        <span className="text-xs text-muted">{STATE_WORDS[r.state]}</span>
                                        {r.state === 'done' ? button(r, null, 'Undo') : button(r, 'checked_in', 'Checked in')}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    );
                })}
            </details>
        </section>
    );
}
