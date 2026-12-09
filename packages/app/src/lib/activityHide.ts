// =============================================================================
// activityHide.ts — hide an activity from students, and show it again (0117,
// E-2; docs/design/hide-activity-archive-class.md H-1…H-6). Teachers say
// "Hide"; the database stores the `archived` status. Both go through the
// audited set_activity_hidden RPC: `status` is not client-writable.
// =============================================================================

import { rpc } from './db';
import { supabase } from './supabase';

/** Hide (true) or show again (false). "Publish again" shows the LAST published
 *  version as it was: no new version, so students' checks line up (H-4). */
export async function setActivityHidden(activityId: string, hidden: boolean): Promise<void> {
    const { error } = await rpc('set_activity_hidden', { p_activity_id: activityId, p_hidden: hidden });
    if (error) throw new Error(hideErrorWords(error.message));
}

/** 0117's error names, in words a teacher reads. */
export function hideErrorWords(message: string): string {
    if (message.includes('not_published')) return 'Only a published activity can be hidden.';
    if (message.includes('not_hidden')) return 'This activity isn’t hidden.';
    if (message.includes('not_your_activity')) return 'This activity isn’t yours to change.';
    return message;
}

/** True when the teacher's activity is hidden. An optional read (the release
 *  confirm's note): it never holds a screen through GET retries. */
export async function isActivityHidden(activityId: string): Promise<boolean> {
    const { data, error } = await supabase
        .from('activities')
        .select('status')
        .eq('id', activityId)
        .maybeSingle()
        .retry(false);
    if (error) throw new Error(error.message);
    return data?.status === 'archived';
}

export const HIDE_COPY = {
    badge: 'Hidden',
    hide: 'Hide from students',
    publishAgain: 'Publish again',
    title: (t: string) => `Hide ${t}?`,
    body: (classes: readonly string[]) =>
        `${classes.length > 0 ? `Students in ${classes.join(', ')} see` : 'Students see'} “not available” instead of it, and it leaves their Home. Their checked work and grades are kept, and you keep every report. Publish again shows it as it was.`,
    confirm: 'Hide from students',
    hiddenToast: (t: string) => `Hidden “${t}”`,
    shownAgain: (t: string, hasDraft: boolean) =>
        `“${t}” is shown to students again, as it was when you hid it.${hasDraft ? ' Your newer edits are still a draft.' : ''}`,
    releaseWhileHidden: 'This activity is hidden from students, so they see these grades once you publish it again.',
} as const;
