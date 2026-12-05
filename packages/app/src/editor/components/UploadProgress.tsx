// ============================================================================
// UploadProgress — how much of an image upload has gone (2026-12-05).
// ----------------------------------------------------------------------------
// A native <progress>: the browser gives it role="progressbar" and its
// aria-valuenow / aria-valuemax, so no hand-written ARIA can drift from what is
// drawn. With no fraction yet (the request is open but the browser has not
// reported the body) it renders WITHOUT a value, which is the indeterminate
// state — honest about not knowing, rather than a bar stuck at 0.
//
// Every upload surface in the editor uses this one component: the image
// popover, the definition popover, the paste/drop toast and the answer-choice
// figure slot. Fractions come from lib/uploadImage.ts's onProgress.
//
// NO NEW CSS. The shell stylesheet sits at its cap (scripts/perf-budgets.mjs),
// so this uses the native control plus utility classes the sheet already has.
// ============================================================================

export function UploadProgress({
    fraction,
    className = 'w-full',
}: {
    /** 0–1 once the browser has reported the body; null before that. */
    fraction: number | null;
    className?: string;
}) {
    return (
        <progress
            className={className}
            max={1}
            {...(fraction === null ? {} : { value: fraction })}
            aria-label="Upload progress"
            // Never a live region of its own: the paste/drop toast that holds
            // it is role="status", and each new value must not be re-announced.
            aria-live="off"
            data-upload-progress
        />
    );
}
