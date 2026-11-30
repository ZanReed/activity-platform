// =============================================================================
// UndoToasts.tsx — the floating undo toasts (review C10 slice 6, docs/design/
// c10-shared-ui-pieces.md §4). One stack, bottom-left in the thumb zone, for a
// page's committed deletes and removals; lib/useUndo owns the window.
//
// The stack is ONE live region that is always on the page, so each new row is
// read once (a role=status row inserted with its text is not reliably read).
// The Undo button is never `disabled` while its request runs (that would drop
// focus to the page); it says so and ignores the press (useUndo runs one at a
// time). Every row has ✕, a failed one too.
// =============================================================================

import type { UndoState } from '../lib/useUndo';

export default function UndoToasts({ state }: { state: UndoState }) {
    return (
        <div aria-live="polite" className="fixed bottom-4 left-4 z-50 flex flex-col gap-2" data-undo-toasts>
            {state.items.map((u) => (
                <div
                    key={u.id}
                    {...state.rowProps(u.id)}
                    data-undo-toast
                    className="flex items-center gap-3 rounded-lg bg-primary px-4 py-2.5 text-sm text-white shadow-lg"
                >
                    {u.phase === 'failed' ? (
                        <span className="max-w-[16rem]">{u.failedLabel}</span>
                    ) : (
                        <>
                            <span className="max-w-[16rem] truncate">{u.label}</span>
                            <button
                                type="button"
                                aria-disabled={u.phase === 'restoring'}
                                onClick={() => state.undo(u.id)}
                                className="font-medium text-blue-300 underline-offset-2 hover:text-blue-200 hover:underline"
                            >
                                {u.phase === 'restoring' ? 'Undoing…' : 'Undo'}
                            </button>
                        </>
                    )}
                    <button
                        type="button"
                        onClick={() => state.dismiss(u.id)}
                        aria-label="Dismiss"
                        className="text-faint transition hover:text-white"
                    >
                        ✕
                    </button>
                </div>
            ))}
        </div>
    );
}
