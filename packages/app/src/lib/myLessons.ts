// =============================================================================
// myLessons.ts — the STUDENT's side of a class's lesson list (0128,
// docs/design/numeracy-lesson-list.md NL-3…NL-7, NL-10)
// -----------------------------------------------------------------------------
// Read by Home (one row per class), the lesson list page and the unit tracker.
// Small on purpose: Home downloads it. The teacher's half is classLessons.ts.
// The server decides what is finished and what is next; this only words it, and
// the words never say "behind" or "late" (NL-10).
// =============================================================================

import { rpcOrThrow } from './db';
import { MY_LESSONS_RPC } from './myLessonsRpc';

/** Only a check-in lesson is ever `ready` (work finished, not checked in yet)
 *  or `not_yet` (the teacher wants to go over it). */
export type LessonState = 'open' | 'ready' | 'not_yet' | 'done';

export interface MyLesson {
    id: string;
    label: string;
    title: string;
    source_line: string | null;
    check_in: boolean;
    state: LessonState;
    ticked: boolean;
    /** Nothing in it to open, so the student says when it is done (NL-5). */
    can_tick: boolean;
    activities: { activity_id: string; title: string }[];
}

export interface MyClassLessons {
    class_name: string;
    /** The first lesson not done; null when all are. */
    next_id: string | null;
    lessons: MyLesson[];
}

/** Home's row for one class that has a list. */
export interface NextLesson {
    class_id: string;
    next: { id: string; label: string; title: string; state: LessonState } | null;
    activity_ids: string[];
}

export function lessonName(l: { label: string; title: string }): string {
    return l.label ? `${l.label} · ${l.title}` : l.title;
}

/** What a waiting check-in says to the student (NL-6, NL-7). */
export const CHECK_IN_WORDS = {
    ready: 'Check in with your teacher',
    not_yet: 'Your teacher wants to go over this with you',
} as const;

/** Home's one line for a class (NL-10). */
export function nextLessonLine(next: NextLesson['next']): string {
    if (!next) return 'All lessons done';
    if (next.state === 'ready' || next.state === 'not_yet') return `${CHECK_IN_WORDS[next.state]}: ${lessonName(next)}`;
    return `Next up: ${lessonName(next)}`;
}

export const fetchNextLessons = (): Promise<NextLesson[]> => rpcOrThrow(MY_LESSONS_RPC.nextLessons);

export const fetchMyLessons = (classId: string): Promise<MyClassLessons> =>
    rpcOrThrow(MY_LESSONS_RPC.myList, { p_class_id: classId });

export const tickLesson = (lessonId: string, on: boolean): Promise<MyClassLessons> =>
    rpcOrThrow(MY_LESSONS_RPC.tick, { p_lesson_id: lessonId, p_on: on });
