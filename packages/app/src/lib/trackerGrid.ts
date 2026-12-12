// =============================================================================
// trackerGrid.ts — the teacher's per-student tracker grid (migration 0118)
// -----------------------------------------------------------------------------
// docs/design/per-student-tracker-grid.md (TG-3, TG-4, TG-5, TG-6, TG-15).
// The server decides every status (tracker_statuses, the same helper the
// student page reads); this file only turns its one-letter codes into the
// teacher's words and glyphs.
//
// ⚠ Teacher-only. Imported by routes/TeacherTracker.tsx (its own lazy chunk),
// never by lib/unitTracker.ts or the student's page: the grid must not ride
// into a student's download (TG-7).
// =============================================================================

import { rpcOrThrow } from './db';
import type { TrackerStatus } from './unitTracker';
import { UNIT_TRACKER_RPC } from './unitTrackerRpc';

/** P passed · Q passed AND getting stuck in practice (TG-15) · S getting
 *  stuck · L learning · N not started. Written by tracker_statuses. */
export type GridCode = 'P' | 'Q' | 'S' | 'L' | 'N';

export interface GridRow {
    skill_id: string;
    label: string;
    wording: string | null;
    letters: string[];
}

export interface GridUnit {
    unit: string;
    owner_id: string;
    rows: GridRow[];
    /** One string per student, in `students` order; one letter per row. */
    codes: string[];
}

export interface GridStudent {
    student_id: string;
    name: string;
}

export interface TrackerGrid {
    students: GridStudent[];
    units: GridUnit[];
}

/** TG-3, ruled: the teacher's words. Same keys as the student's TRACKER_WORDS,
 *  so a fifth status fails to typecheck in both. */
export const TEACHER_TRACKER_WORDS: Record<TrackerStatus, string> = {
    not_started: 'Not started',
    learning: 'Learning',
    keep_practising: 'Getting stuck',
    passed: 'Passed',
};

/** TG-4, ruled: four SHAPES, so the meaning survives grayscale and a mono printer. */
export const STATUS_GLYPH: Record<TrackerStatus, string> = {
    passed: '✓',
    learning: '◐',
    keep_practising: '▲',
    not_started: '—',
};

/** Legend order: furthest along first. */
export const LEGEND_ORDER: readonly TrackerStatus[] = ['passed', 'learning', 'keep_practising', 'not_started'];

/** TG-15: a pass the student page shows plainly; the teacher also sees the struggle. */
export const PASSED_STUCK_WORDS = 'Passed, getting stuck in practice';

const CODE_STATUS: Record<GridCode, TrackerStatus> = {
    P: 'passed',
    Q: 'passed',
    S: 'keep_practising',
    L: 'learning',
    N: 'not_started',
};

/** A student's code on a row. An unknown or missing letter reads as N, never as a pass. */
export function codeAt(unit: GridUnit, studentIndex: number, rowIndex: number): GridCode {
    const c = unit.codes[studentIndex]?.[rowIndex];
    return c === 'P' || c === 'Q' || c === 'S' || c === 'L' ? c : 'N';
}

export function statusOf(code: GridCode): TrackerStatus {
    return CODE_STATUS[code];
}

/** What a cell says to a screen reader and in its tooltip. */
export function cellWords(code: GridCode): string {
    return code === 'Q' ? PASSED_STUCK_WORDS : TEACHER_TRACKER_WORDS[CODE_STATUS[code]];
}

export type Tally = Record<TrackerStatus, number>;

/** TG-5: the class's counts on one row (Q counts as passed). */
export function tally(unit: GridUnit, rowIndex: number, students: number): Tally {
    const t: Tally = { passed: 0, learning: 0, keep_practising: 0, not_started: 0 };
    for (let i = 0; i < students; i++) t[statusOf(codeAt(unit, i, rowIndex))] += 1;
    return t;
}

export function tallyWords(t: Tally): string {
    return LEGEND_ORDER.map((s) => `${t[s]} ${TEACHER_TRACKER_WORDS[s].toLowerCase()}`).join(', ');
}

/** True when no student has a pass anywhere (TG-5's empty-Passed note). */
export function noPassesYet(grid: TrackerGrid): boolean {
    return grid.units.every((u) => u.codes.every((c) => !/[PQ]/.test(c)));
}

/** Throws an Error carrying the server's message, so useLoad can tell 0118's
 *  `not_class_teacher` refusal from a network failure (lib/loadFailure.ts). */
export function fetchTrackerGrid(classId: string): Promise<TrackerGrid> {
    return rpcOrThrow(UNIT_TRACKER_RPC.grid, { p_class_id: classId });
}

/** Whether the class has a lesson list, which narrows its tracker (NL-13, 0129).
 *  Its own one-liner, not lib/classLessons.ts: a module shared with the Lessons
 *  page becomes a chunk of its own, and its name costs the student shell bytes. */
export async function classHasLessons(classId: string): Promise<boolean> {
    return (await rpcOrThrow('class_lessons', { p_class_id: classId })).lessons.length > 0;
}
