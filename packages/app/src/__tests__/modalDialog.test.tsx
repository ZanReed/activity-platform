// @vitest-environment jsdom
// =============================================================================
// modalDialog.test.tsx — the one modal shell (review C10 slice 5,
// docs/design/c10-shared-ui-pieces.md §3)
// -----------------------------------------------------------------------------
// Pins ModalDialog's close paths (busy blocks Escape and the backdrop; dirty
// blocks only the backdrop), the focus it takes and gives back (also when the
// opener has gone), the fallback that keeps Escape working when every button
// is disabled, and a RATCHET: no new hand-rolled modal in the app.
// =============================================================================
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ModalDialog from '../components/ModalDialog';

afterEach(cleanup);

function Harness({ busy = false, dirty, onClose }: { busy?: boolean; dirty?: () => boolean; onClose?: () => void }) {
    const [open, setOpen] = useState(false);
    return (
        <>
            <button type="button" onClick={() => setOpen(true)}>
                Open
            </button>
            {open ? (
                <ModalDialog
                    onClose={() => {
                        onClose?.();
                        setOpen(false);
                    }}
                    busy={busy}
                    {...(dirty ? { dirty } : {})}
                    labelledBy="t"
                    initialFocus="[data-second]"
                >
                    <h2 id="t">Title</h2>
                    <button type="button" disabled={busy}>
                        First
                    </button>
                    <button type="button" data-second disabled={busy}>
                        Second
                    </button>
                </ModalDialog>
            ) : null}
        </>
    );
}

const openIt = () => {
    const opener = screen.getByRole('button', { name: 'Open' });
    opener.focus();
    fireEvent.click(opener);
    return opener;
};

describe('ModalDialog', () => {
    it('labels itself, focuses initialFocus, keeps Tab inside, and Escape closes and returns focus', () => {
        render(<Harness />);
        const opener = openIt();
        const dialog = screen.getByRole('dialog', { name: 'Title' });
        expect(dialog.getAttribute('aria-modal')).toBe('true');
        const second = screen.getByRole('button', { name: 'Second' });
        expect(second).toBe(document.activeElement);
        fireEvent.keyDown(second, { key: 'Tab' });
        expect(screen.getByRole('button', { name: 'First' })).toBe(document.activeElement);
        fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(opener).toBe(document.activeElement);
    });

    it('a backdrop click closes; a click inside does not', () => {
        render(<Harness />);
        openIt();
        const dialog = screen.getByRole('dialog');
        fireEvent.mouseDown(dialog);
        expect(screen.getByRole('dialog')).toBeTruthy();
        fireEvent.mouseDown(dialog.parentElement!);
        expect(screen.queryByRole('dialog')).toBeNull();
    });

    // Every button is disabled while busy, so focus sits on the panel itself;
    // the Escape is fired there, where the dialog's own handler hears it (the
    // first version fired it on <body>, which reached nothing — Fable review).
    it('busy blocks Escape and the backdrop', () => {
        const onClose = vi.fn();
        render(<Harness busy onClose={onClose} />);
        openIt();
        const dialog = screen.getByRole('dialog');
        expect(document.activeElement).toBe(dialog);
        fireEvent.keyDown(dialog, { key: 'Escape' });
        fireEvent.mouseDown(dialog.parentElement!);
        expect(onClose).not.toHaveBeenCalled();
        expect(screen.getByRole('dialog')).toBeTruthy();
    });

    it('with focus fallen to the page, Escape still closes (the old RemoveStudentDialog lost it)', () => {
        render(<Harness />);
        openIt();
        act(() => (document.activeElement as HTMLElement).blur());
        fireEvent.keyDown(document.body, { key: 'Escape' });
        expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('dirty blocks only the backdrop; Escape still closes', () => {
        render(<Harness dirty={() => true} />);
        openIt();
        fireEvent.mouseDown(screen.getByRole('dialog').parentElement!);
        expect(screen.getByRole('dialog')).toBeTruthy();
        fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
        expect(screen.queryByRole('dialog')).toBeNull();
    });
});

// ---- the ratchet ---------------------------------------------------------------
// A modal in the app is a ModalDialog. These handle focus and keys their own
// way, each for a reason (docs/design/c10-shared-ui-pieces.md §3, "As built —
// slice 5"):
const OWN_HANDLING: Record<string, string> = {
    'components/ModalDialog.tsx': 'the shell itself',
    'components/ImportMarkdownDialog.tsx': 'focus-trap-react; the StrictMode close rule is tied to it',
    'editor/components/BlockInsertModal.tsx': 'focus-trap-react, a capture-phase Escape and a search box',
    'editor/components/DefinitionEditDialog.tsx': 'hosts portaled image popovers; the shared fallback would take their Tab and Escape (it has initial focus and Escape, no Tab loop)',
    'components/DraftPreview.tsx': 'hosts a whole student page; a focusin guard keeps the browser’s own Tab order',
    'components/WorkPhotoViewer.tsx': 'document-level keys with arrow paging, the same design as the shared fallback',
};

function sources(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) return name === '__tests__' ? [] : sources(path);
        return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
    });
}

describe('the modal ratchet', () => {
    it('no aria-modal dialog outside ModalDialog except the named ones', () => {
        const src = join(__dirname, '..');
        // A JSX attribute (aria-modal, ="true", ={expr}; not ={false} or
        // "false"), not a [aria-modal="true"] selector in a query or a word in
        // a comment.
        const declares = /\saria-modal(?:=(?!\{false\}|"false")|\s|\/?>)/;
        const found = sources(src)
            .filter((f) => declares.test(readFileSync(f, 'utf8')))
            .map((f) => relative(src, f));
        expect(found.filter((f) => !(f in OWN_HANDLING))).toEqual([]);
        // An exception whose file no longer declares one is stale: drop it.
        expect(Object.keys(OWN_HANDLING).filter((f) => !found.includes(f))).toEqual([]);
    });
});
