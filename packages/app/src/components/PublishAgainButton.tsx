// =============================================================================
// PublishAgainButton.tsx — a hidden activity's "Publish again" on a class's
// activity list (0117, E-2 H-6). Lazy: most class pages have no hidden row.
// =============================================================================

import { useState } from 'react';
import { setActivityHidden } from '../lib/activityHide';

export default function PublishAgainButton({
    activityId,
    title,
    onDone,
    onError,
}: {
    activityId: string;
    title: string;
    onDone: () => Promise<void>;
    onError: (message: string) => void;
}) {
    const [busy, setBusy] = useState(false);
    return (
        <button
            type="button"
            disabled={busy}
            onClick={async () => {
                setBusy(true);
                try {
                    await setActivityHidden(activityId, false);
                    await onDone();
                } catch (err) {
                    onError(`Couldn't publish “${title}” again: ${err instanceof Error ? err.message : String(err)}`);
                } finally {
                    setBusy(false);
                }
            }}
            aria-label={`Publish ${title} again`}
            className="text-sm font-medium text-muted underline underline-offset-2 transition hover:text-strong disabled:opacity-50"
        >
            {busy ? 'Publishing…' : 'Publish again'}
        </button>
    );
}
