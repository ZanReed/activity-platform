// =============================================================================
// classTeacher.ts — class helpers only the teacher's Classes screens use
// -----------------------------------------------------------------------------
// Kept out of lib/classes.ts on purpose: students' Home loads that file, and
// its journey budget should not pay for the teacher's roster and join board.
// =============================================================================

import { rpc } from './db';
import { supabase } from './supabase';
import { SCHOOL_ACCOUNT } from './authProviders';

/**
 * Each class's count of current students (removed ones excluded), in one read:
 * PostgREST counts the embedded class_members rows, and the removed_at filter
 * applies to the count (checked against the local stack, 2026-11-15). RLS
 * scopes it to the teacher's own classes. Classes the answer leaves out have
 * no count, and the card shows none.
 */
export async function countActiveStudents(): Promise<Map<string, number>> {
    const { data, error } = await supabase
        .from('classes')
        .select('id, class_members(count)')
        .is('class_members.removed_at', null);
    if (error) throw new Error(error.message);
    const out = new Map<string, number>();
    for (const r of (data ?? []) as { id: string; class_members?: { count: number }[] }[]) {
        const n = r.class_members?.[0]?.count;
        if (typeof n === 'number') out.set(r.id, n);
    }
    return out;
}

/** One of the teacher's classes and its current students (removed excluded). */
export interface ClassRoster {
    id: string;
    name: string;
    students: ReadonlySet<string>;
}

/**
 * Every class of the teacher's with its current students' ids, in one read
 * (the embedded class_members rows, removed ones filtered, as above). Responses
 * filters its queue by class with it (schema-shortlist.md S4): the queue rows
 * carry no class, and a student can be in two classes.
 */
export async function listClassRosters(): Promise<ClassRoster[]> {
    const { data, error } = await supabase
        .from('classes')
        .select('id, name, archived_at, class_members(student_id)')
        .is('deleted_at', null)
        .is('class_members.removed_at', null)
        .order('name');
    if (error) throw new Error(error.message);
    return ((data ?? []) as { id: string; name: string; archived_at?: string | null; class_members?: { student_id: string }[] }[]).map((c) => ({
        id: c.id,
        // 0116: archived classes stay in the Responses filter (marking goes
        // on), named so last year's 9A is not mistaken for this year's.
        name: c.archived_at ? `${c.name} (archived)` : c.name,
        students: new Set((c.class_members ?? []).map((m) => m.student_id)),
    }));
}

/** The words a teacher posts for students. One definition, tested. */
export function joinInstructions(className: string, code: string, url: string): string {
    return `To join ${className}: open ${url} and sign in with your ${SCHOOL_ACCOUNT}. The class code is ${code}.`;
}

// ---- Archiving a class (0116, E-3) — teacher screens only, so here -----------

/** An archived class on My classes' "Archived classes" list (0116, E-3). */
export interface ArchivedClass {
    id: string;
    name: string;
    archivedAt: string;
}

/** The teacher's archived classes, most recently archived first (0116). */
export async function listArchivedClasses(): Promise<ArchivedClass[]> {
    const { data, error } = await supabase
        .from('classes')
        .select('id, name, archived_at')
        .not('archived_at', 'is', null)
        .order('archived_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).flatMap((r) =>
        r.archived_at === null ? [] : [{ id: r.id, name: r.name, archivedAt: r.archived_at }],
    );
}

/** Archive or un-archive a class (0116, E-3) through the audited RPC.
 *  Returns when it was archived, or null once un-archived. */
export async function setClassArchived(classId: string, archived: boolean): Promise<string | null> {
    const { data, error } = await rpc('set_class_archived', { p_class_id: classId, p_archived: archived });
    if (error) throw new Error(error.message);
    return data?.archived_at ?? null;
}

/** When the class was archived, or null if it is open (ClassProgress's
 *  banner). Optional: a failed read shows no banner, never holds the page. */
export async function classArchivedAt(classId: string): Promise<string | null> {
    const { data, error } = await supabase
        .from('classes')
        .select('archived_at')
        .eq('id', classId)
        .maybeSingle()
        .retry(false);
    if (error) throw new Error(error.message);
    return data?.archived_at ?? null;
}
