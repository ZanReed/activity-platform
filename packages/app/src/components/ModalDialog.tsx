// =============================================================================
// ModalDialog.tsx — the one modal shell for teacher dialogs (review C10 slice
// 5, docs/design/c10-shared-ui-pieces.md §3)
// -----------------------------------------------------------------------------
// The backdrop + panel markup the teacher modals used to copy, on
// lib/useDialogFocus (focus in, Tab kept inside, focus back to the opener,
// keys caught even when focus has fallen to the page) and lib/escape's rule
// (an Escape something inside used is not ours; the one we act on is claimed).
//
// Every close path goes through `onClose`: Escape, a backdrop click and the
// caller's own buttons. `busy` blocks Escape and the backdrop while an action
// runs. `dirty` makes the backdrop do nothing once the dialog holds work (a
// misclick must not lose it); Escape and the caller's Cancel still close.
//
// NOT for a dialog that hosts portaled popovers or rich content (the
// definition editor, the student preview): the document fallback would take
// their Tab and Escape. Those handle focus their own way (the doc says how).
// A dialog with `aria-modal="true"` outside this file is a named exception in
// __tests__/modalDialog.test.tsx's ratchet.
// =============================================================================

import { useRef, type HTMLAttributes, type ReactNode } from 'react';
import { useDialogFocus } from '../lib/useDialogFocus';

const BACKDROP = 'fixed inset-0 z-50 flex items-center justify-center bg-ink/35 p-4';

export interface ModalDialogProps extends Omit<HTMLAttributes<HTMLDivElement>, 'role' | 'onKeyDown'> {
    onClose: () => void;
    /** An action is running: Escape and the backdrop do nothing. */
    busy?: boolean;
    /** The dialog holds work: the backdrop does nothing. */
    dirty?: () => boolean;
    /** Selector for the first focus (else the first enabled control). */
    initialFocus?: string;
    role?: 'dialog' | 'alertdialog';
    labelledBy?: string;
    label?: string;
    describedBy?: string;
    /** false: the panel IS the full-screen surface, with no backdrop. */
    backdrop?: boolean;
    backdropClassName?: string;
    children: ReactNode;
}

export default function ModalDialog({
    onClose,
    busy = false,
    dirty,
    initialFocus,
    role = 'dialog',
    labelledBy,
    label,
    describedBy,
    backdrop = true,
    backdropClassName = BACKDROP,
    className,
    children,
    ...rest
}: ModalDialogProps) {
    const ref = useRef<HTMLDivElement>(null);
    const close = () => {
        if (!busy) onClose();
    };
    const onKeyDown = useDialogFocus(ref, close, initialFocus);
    const panel = (
        <div
            {...rest}
            ref={ref}
            tabIndex={-1}
            role={role}
            aria-modal="true"
            aria-labelledby={labelledBy}
            aria-label={label}
            aria-describedby={describedBy}
            className={className}
            onKeyDown={backdrop ? undefined : onKeyDown}
        >
            {children}
        </div>
    );
    if (!backdrop) return panel;
    return (
        <div
            className={backdropClassName}
            role="presentation"
            onMouseDown={(e) => {
                if (e.target !== e.currentTarget || busy || dirty?.() === true) return;
                onClose();
            }}
            onKeyDown={onKeyDown}
        >
            {panel}
        </div>
    );
}
