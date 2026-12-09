// =============================================================================
// ReleaseHiddenNote.tsx — the release confirm's note for a hidden activity
// (0117, E-2 H-6): released grades reach students only once it is published
// again. Loaded with the confirm, so the Responses page pays nothing for it.
// =============================================================================

import { HIDE_COPY, isActivityHidden } from '../lib/activityHide';
import { useLoad } from '../lib/useLoad';

export default function ReleaseHiddenNote({ activityId }: { activityId: string }) {
    // A failed read shows no note; the release itself is unaffected.
    const hidden = useLoad(['activityHidden', activityId], () => isActivityHidden(activityId)).data === true;
    return hidden ? <p className="mt-2" data-release-hidden-note>{HIDE_COPY.releaseWhileHidden}</p> : null;
}
