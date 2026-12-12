// =============================================================================
// classLessons.ts — the TEACHER's side of a class's lesson list (0128,
// docs/design/numeracy-lesson-list.md NL-1, NL-2, NL-7)
// -----------------------------------------------------------------------------
// Every write returns the list as the server now holds it, so the page never
// guesses a result. The rules (caps, who may write, when a lesson is finished)
// are the server's; this names its refusals and reads a pasted list.
// =============================================================================

import { rpcOrThrow } from './db';
import { CLASS_LESSONS_RPC } from './classLessonsRpc';
import { waitedWords } from './classHelp';
import type { LessonState } from './myLessons';

export interface LessonActivity {
    activity_id: string;
    title: string;
    /** False while students can't open it: it doesn't count (NL-4). */
    available: boolean;
}

export interface ClassLesson {
    id: string;
    label: string;
    title: string;
    source_line: string | null;
    check_in: boolean;
    /** Students finished by checked work, or checked in. */
    done: number;
    /** Students finished by their own tick alone (NL-5: never called done). */
    ticked: number;
    /** Students with a tick or a check-in, which deleting the lesson removes. */
    marks: number;
    activities: LessonActivity[];
}

export interface ClassLessons {
    students: number;
    lessons: ClassLesson[];
}

export interface CheckInRow {
    lesson_id: string;
    student_id: string;
    name: string;
    state: LessonState;
    finished_at: string | null;
}

export interface ClassCheckIns {
    lessons: { id: string; label: string; title: string; activity_id: string | null }[];
    rows: CheckInRow[];
}

export interface LessonDraft {
    label: string;
    title: string;
    source_line: string;
    check_in: boolean;
}

export const MAX_LESSONS = 100;
export const LIMITS = { label: 12, title: 120, source_line: 200 } as const;

export const fetchClassLessons = (classId: string): Promise<ClassLessons> =>
    rpcOrThrow(CLASS_LESSONS_RPC.list, { p_class_id: classId });

export const fetchCheckIns = (classId: string): Promise<ClassCheckIns> =>
    rpcOrThrow(CLASS_LESSONS_RPC.checkIns, { p_class_id: classId });

export const addLessons = (classId: string, lessons: LessonDraft[]): Promise<ClassLessons> =>
    rpcOrThrow(CLASS_LESSONS_RPC.add, { p_class_id: classId, p_lessons: lessons as unknown as object });

export const updateLesson = (lessonId: string, d: LessonDraft): Promise<ClassLessons> =>
    rpcOrThrow(CLASS_LESSONS_RPC.update, {
        p_lesson_id: lessonId,
        p_label: d.label,
        p_title: d.title,
        p_source_line: d.source_line,
        p_check_in: d.check_in,
    });

export const deleteLesson = (lessonId: string): Promise<ClassLessons> =>
    rpcOrThrow(CLASS_LESSONS_RPC.remove, { p_lesson_id: lessonId });

export const reorderLessons = (classId: string, ids: string[]): Promise<ClassLessons> =>
    rpcOrThrow(CLASS_LESSONS_RPC.reorderList, { p_class_id: classId, p_lesson_ids: ids });

export const setLessonActivities = (lessonId: string, ids: string[]): Promise<ClassLessons> =>
    rpcOrThrow(CLASS_LESSONS_RPC.setActivities, { p_lesson_id: lessonId, p_activity_ids: ids });

export const copyLessons = (fromClassId: string, toClassId: string): Promise<ClassLessons> =>
    rpcOrThrow(CLASS_LESSONS_RPC.copy, { p_from_class_id: fromClassId, p_to_class_id: toClassId });

export const setCheckIn = (
    lessonId: string,
    studentId: string,
    mark: 'checked_in' | 'not_yet' | null,
): Promise<ClassCheckIns> =>
    rpcOrThrow(CLASS_LESSONS_RPC.setCheckIn, { p_lesson_id: lessonId, p_student_id: studentId, p_mark: mark });

/**
 * One lesson per line (NL-2). Copied from a spreadsheet, the columns are label,
 * title, where the work is. Typed, a short leading number or code is the label
 * ("9 Fractions", "MC1: Number check") and anything after " | " is where the
 * work is. The page shows what was read before anything is added.
 */
export function parseLessonPaste(text: string): LessonDraft[] {
    return text
        .split(/\r?\n/)
        .filter((line) => line.trim() !== '')
        .map((line) => {
            const cells = line.split('\t').map((c) => c.trim());
            if (cells.length > 1) {
                // A blank first column is a lesson with no label.
                const [label = '', title = '', ...rest] = cells;
                return { label, title, source_line: rest.filter(Boolean).join(' · '), check_in: false };
            }
            const bar = line.indexOf('|');
            const head = (bar === -1 ? line : line.slice(0, bar)).trim();
            const source_line = bar === -1 ? '' : line.slice(bar + 1).trim();
            const m = /^(\d{1,3}[a-z]?|[A-Z]{1,4} ?\d{1,3})(?:[.):]\s*|\s+[-–—·]\s+|\s+)(\S.*)$/.exec(head);
            return { label: m?.[1] ?? '', title: m?.[2] ?? head, source_line, check_in: false };
        });
}

/** Why a line can't be added, or null. The server holds the same limits. */
export function draftProblem(d: LessonDraft): string | null {
    if (!d.title.trim()) return 'needs a title';
    if (d.label.trim().length > LIMITS.label) return `label is over ${LIMITS.label} characters`;
    if (d.title.trim().length > LIMITS.title) return `title is over ${LIMITS.title} characters`;
    if (d.source_line.trim().length > LIMITS.source_line) return `“where the work is” is over ${LIMITS.source_line} characters`;
    return null;
}

export function lessonErrorMessage(err: unknown): string {
    const m = err instanceof Error ? err.message : '';
    if (/too_many_lessons/.test(m)) return `A list holds up to ${MAX_LESSONS} lessons.`;
    if (/too_many_activities/.test(m)) return 'A lesson holds up to 12 activities.';
    if (/not published/.test(m)) return "That activity isn't published any more, so it can't be added.";
    if (/reorder_mismatch/.test(m)) return 'The list changed somewhere else. It has been refreshed; try again.';
    if (/list_not_empty/.test(m)) return 'This class already has lessons, so nothing was copied.';
    if (/not_a_check_in/.test(m)) return "That lesson isn't a check-in any more.";
    if (/not_in_class/.test(m)) return "That student isn't in this class any more.";
    if (/not_class_teacher/.test(m)) return 'You can only change your own classes.';
    return "That didn't save. Check your connection, then try again.";
}

/** "4 min ago", "3 days ago": how long since the student finished. */
export function finishedWords(iso: string | null, now: Date = new Date()): string {
    if (!iso) return '';
    const hours = (now.getTime() - new Date(iso).getTime()) / 3_600_000;
    if (hours >= 24) {
        const days = Math.floor(hours / 24);
        return `finished ${days} day${days === 1 ? '' : 's'} ago`;
    }
    const w = waitedWords(iso, now);
    return w === 'just now' ? 'finished just now' : `finished ${w} ago`;
}
