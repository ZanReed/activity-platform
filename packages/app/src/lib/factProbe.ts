// =============================================================================
// factProbe.ts — the number-facts check's six RPCs (migration 0045)
// -----------------------------------------------------------------------------
// D43 slice 1 (docs/design/practice-blocks.md). Thin, typed wrappers: every
// rule lives in the database functions. The RPC names live in factProbeRpc.ts
// so the e2e mocks import them rather than retyping (policy P2).
//
// ⚠ Called only from the LAZY /facts and /classes/:classId/facts routes — keep
// it out of anything the shell imports.
// =============================================================================

import { rpc, rpcOrThrow } from './db';
import { FACT_PROBE_RPC } from './factProbeRpc';
import type { AttemptRecord, ProbeItem } from '../practice/factRun';
import type { Baselines } from '../practice/baseline';

export { FACT_PROBE_RPC };

// ---- the student ----------------------------------------------------------------

export interface OwnCounts {
    right: number;
    skipped: number;
    not_counted: number;
}

export type EntryState =
    | { state: 'teacher' }
    | { state: 'not_member' }
    | { state: 'none_open' }
    | { state: 'finished' | 'closed'; saved: number; total: number; counts: OwnCounts }
    | {
          state: 'ready' | 'resume';
          probe_id: string;
          total: number;
          ceiling_s: number;
          saved: number;
          next_n: number;
          counts: OwnCounts;
          baselines: Baselines;
          items: ProbeItem[];
      };

export async function fetchEntry(code: string): Promise<EntryState> {
    const { data, error } = await rpc(FACT_PROBE_RPC.entry, { p_code: code });
    if (error) throw new Error(error.message);
    return data as EntryState;
}

export interface SaveResult {
    state: 'saved' | 'closed';
    saved: number;
    finished: boolean;
}

export async function saveAttempts(
    probeId: string,
    attempts: AttemptRecord[],
    options: { baselines?: Baselines | null; finished?: boolean } = {},
): Promise<SaveResult> {
    const { data, error } = await rpc(FACT_PROBE_RPC.save, {
        p_probe_id: probeId,
        p_attempts: attempts.map((a) => ({
            n: a.n,
            typed: a.typed,
            skipped: a.skipped,
            interrupted: a.interrupted,
            rt_ms: a.rtMs,
            offset_ms: a.offsetMs,
            modality: a.modality,
        })),
        p_baselines: options.baselines ?? null,
        p_finished: options.finished ?? false,
        p_app_build: typeof __APP_BUILD__ === 'string' ? __APP_BUILD__ : null,
    });
    if (error) throw new Error(error.message);
    return data!;
}

// ---- the teacher ----------------------------------------------------------------

export type Verdict = 'below' | 'at_or_above' | 'not_enough';
export type Group = 'fluent' | 'slow' | 'needs_strategy';

export interface ClassStat {
    in_class: number;
    started: number;
    finished: number;
    with_rate: number;
    left_out: number;
    median_rate: number | null;
    floor: number;
    min_students: number;
    verdict: Verdict;
    groups: Record<Group, number>;
    closed_by?: 'teacher' | 'auto';
}

export interface FamilyReading {
    family_id: string;
    name: string;
    counted: number;
    met: number;
    status: 'met' | 'not_met' | 'not_judged';
    /** Since migration 0046: how many of `counted` were right, and the
     *  family's own label (null = not judged). Absent on a database that has
     *  not had 0046 applied — read them through familyLabel(). */
    right?: number;
    group?: Group | null;
}

/** A family's label as the page words it. 'not_met' appears only for a
 *  pre-0046 reading, which cannot say WHICH kind of not met it is. */
export type FamilyLabel = Group | 'not_met' | 'not_judged';

export function familyLabel(f: FamilyReading): FamilyLabel {
    if (f.group !== undefined) return f.group ?? 'not_judged';
    return f.status === 'met' ? 'fluent' : f.status;
}

export interface StudentRow {
    student_id: string;
    name: string;
    is_member: boolean;
    status: 'not_started' | 'in_progress' | 'finished';
    done: number;
    has_rate: boolean;
    rate: number | null;
    right: number;
    met: number;
    skipped: number;
    not_counted: number;
    counted: number;
    group: Group | null;
    typing_flag: boolean;
    families: FamilyReading[];
}

export interface ProbeInfo {
    id: string;
    class_id: string;
    join_code: string;
    year_level: number;
    opened_at: string;
    closes_at: string;
    closed_at: string | null;
    auto_closed: boolean;
    state: 'open' | 'closed';
    item_count: number;
    /** Students' answers and timings are removable after this day (0048):
     *  the class's school-year end + 30 days, at most 400 days after opening. */
    keep_until: string;
    /** When they were removed; the class result is kept. */
    pruned_at: string | null;
    /** 0122: family id → how its answers were marked, for this check's text
     *  and list families only (absent: a number family, or a database before
     *  0122). */
    answer_matches?: Record<string, 'text' | 'set'>;
    /** The check's own ceiling, and (0123) each family's effective one; a
     *  check from before 0123 has no per-family ceiling. */
    ceiling_s?: number;
    families?: { family_id: string; ceiling_s?: number }[];
}

/** How a skill is marked, as the teacher reads it (0122; GUI rule: the
 *  curriculum side's `answer_match` is not editable here, but it is shown).
 *  Number skills need no note. */
export const ANSWER_MATCH_NOTE: Record<'text' | 'set', string> = {
    // fact_answer_correct (0120): the authored string, a missing leading zero
    // accepted — so "as written", not "exactly".
    text: 'Marked as written: trailing zeros count (3.00, not 3); .5 counts as 0.5',
    // True because 0121 allows `set` only on a `factors` family (the CHECK
    // fact_scope_family_answer_match_kind): widen that, and reword this.
    set: 'A list of every factor, in any order',
};

export function answerMatchNote(match: string | null | undefined): string | null {
    return match === 'text' || match === 'set' ? ANSWER_MATCH_NOTE[match] : null;
}

/** Everything a teacher should know about how a skill is judged (0122, 0123):
 *  how it is marked, and its own time limit when it differs from the rest.
 *  Null when there is nothing to say (a number skill on the usual limit). */
export function skillNote(
    match: string | null | undefined,
    ceilingS: number | null | undefined,
    defaultCeilingS: number | null | undefined,
): string | null {
    const parts: string[] = [];
    const marked = answerMatchNote(match);
    if (marked) parts.push(marked);
    if (ceilingS != null && defaultCeilingS != null && ceilingS !== defaultCeilingS) {
        parts.push(`Time limit ${ceilingS} s (others ${defaultCeilingS} s)`);
    }
    return parts.length ? parts.join(' · ') : null;
}

export interface ProbeResults {
    probe: ProbeInfo;
    class: ClassStat;
    students: StudentRow[];
}

/** One skill (fact family) as this class has it for a year (0119, R6). */
export interface YearSkill {
    family_id: string;
    name: string;
    /** The registry's teacher group label ("Times tables"); null if none. */
    group: string | null;
    /** In the year's own scope (the baseline). */
    baseline: boolean;
    /** What the class is checked and practised on: the teacher's choice, else the baseline. */
    included: boolean;
    /** The teacher has made a choice for this skill (it applies to every year). */
    chosen: boolean;
    /** 0122: how its answers are marked (absent before 0122). */
    answer_match?: 'number' | 'text' | 'set';
    /** 0123: its own time limit (null = the usual one), and the usual one. */
    response_ceiling_s?: number | null;
    default_ceiling_s?: number;
}

export interface YearOption {
    year: number;
    description: string | null;
    adds: string[];
    /** This class's skill count for the year (its choice over the baseline, 0119). */
    families: number;
    items: number;
    /** Facts per part since migration 0047: [40], or [42, 40] for two parts. */
    parts?: number[];
    /** Every skill in the registry, as this class has it for this year (0119). */
    skills?: YearSkill[];
}

export interface ProbeSummary {
    id: string;
    year_level: number;
    opened_at: string;
    closed_at: string | null;
    auto_closed: boolean;
    state: 'open' | 'closed';
    item_count: number;
    verdict: Verdict | null;
    keep_until: string;
    pruned_at: string | null;
}

export interface ProbeOverview {
    join_code: string;
    mirrored: boolean;
    /** The class's school-year end (0048, RP-1); null until the teacher gives it. */
    school_year_ends_on: string | null;
    years: YearOption[];
    probes: ProbeSummary[];
}


export const fetchOverview = (classId: string) =>
    rpcOrThrow(FACT_PROBE_RPC.overview, { p_class_id: classId });

export const fetchResults = (probeId: string) =>
    rpcOrThrow(FACT_PROBE_RPC.results, { p_probe_id: probeId });

/** R6: switch one skill on or off for the class. The server keeps no row when
 *  the choice equals the viewed year's baseline, and refuses the last skill
 *  ('last_skill') or an archived class ('class_archived'). */
export const setClassFactSkill = (classId: string, year: number, familyId: string, included: boolean) =>
    rpcOrThrow(FACT_PROBE_RPC.setSkill, {
        p_class_id: classId,
        p_year: year,
        p_family_id: familyId,
        p_included: included,
    });

/** R6: back to the year's skills: every choice for the class cleared. */
export const resetClassFactSkills = (classId: string) =>
    rpcOrThrow(FACT_PROBE_RPC.resetSkills, { p_class_id: classId });

export const openProbe = (classId: string, yearLevel: number) =>
    rpcOrThrow(FACT_PROBE_RPC.open, { p_class_id: classId, p_year_level: yearLevel });

export const setClassYearEnd = (classId: string, endsOn: string) =>
    rpcOrThrow(FACT_PROBE_RPC.yearEnd, { p_class_id: classId, p_ends_on: endsOn });

export const closeProbe = (probeId: string) =>
    rpcOrThrow(FACT_PROBE_RPC.close, { p_probe_id: probeId });

/** The student link for a class (DR-1): typeable from the board. */
export function factsLink(origin: string, joinCode: string): string {
    return `${origin}/facts/${joinCode}`;
}
