// @vitest-environment jsdom
// DefinitionEditDialog.test.tsx — Escape and the backdrop (review C10 slice 4,
// docs/design/c10-shared-ui-pieces.md §3).
//
// Escape inside a math field only leaves the field (useMathFieldEditing calls
// preventDefault); the dialog used to cancel on ANY Escape and lose the whole
// draft. And its own comment said a rich definition is "too much work to lose
// to a misclick", yet a backdrop click discarded it.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import DefinitionEditDialog from '../editor/components/DefinitionEditDialog';

afterEach(cleanup);

const open = () => {
    const onCancel = vi.fn();
    const onSave = vi.fn();
    render(
        <DefinitionEditDialog
            term="ratio"
            initialContent={[{ id: 'p1', type: 'paragraph', content: [{ type: 'text', text: 'A comparison.', marks: [] }] } as never]}
            onSave={onSave}
            onCancel={onCancel}
        />,
    );
    const dialog = screen.getByRole('dialog', { name: 'Edit the definition of ratio' });
    return { dialog, onCancel, onSave, backdrop: dialog.parentElement! };
};

describe('DefinitionEditDialog — Escape and the backdrop', () => {
    // A math field sits in a node view (contenteditable="false"), outside the
    // editor's editable text; any element there that prevents Escape has used
    // it. (escape.test.ts covers the math-field structure itself.)
    it('an Escape something inside already used does not cancel', () => {
        const { dialog, onCancel } = open();
        const ev = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
        ev.preventDefault();
        dialog.querySelector('button')!.dispatchEvent(ev);
        expect(onCancel).not.toHaveBeenCalled();
        fireEvent.keyDown(dialog, { key: 'Escape' });
        expect(onCancel).toHaveBeenCalledTimes(1);
    });

    it('a backdrop click cancels an untouched dialog, but not one with an edit', async () => {
        const first = open();
        fireEvent.mouseDown(first.backdrop);
        expect(first.onCancel).toHaveBeenCalledTimes(1);
        cleanup();

        const { backdrop, onCancel } = open();
        const pm = document.querySelector('.ProseMirror') as HTMLElement & {
            editor?: { commands: { insertContent: (s: string) => boolean } };
        };
        expect(pm.editor).toBeDefined();
        await act(async () => {
            pm.editor!.commands.insertContent(' Two quantities.');
        });
        fireEvent.mouseDown(backdrop);
        expect(onCancel).not.toHaveBeenCalled();
    });

    // ProseMirror calls preventDefault on EVERY Escape typed in its text
    // (handled or not), so a defaultPrevented test alone made Escape in the
    // definition's text do nothing (Fable review of slice 4). keyCode 27 is
    // what makes ProseMirror's own keydown handler see it.
    it('Escape typed in the definition text still cancels', () => {
        const { dialog, onCancel } = open();
        const pm = dialog.querySelector('.ProseMirror') as HTMLElement;
        fireEvent.keyDown(pm, { key: 'Escape', keyCode: 27 });
        expect(onCancel).toHaveBeenCalledTimes(1);
    });

    // Fable review of slice 5: focusing the EDITOR on open ran a transaction,
    // and Tiptap's trailing node appended a paragraph after a last math block,
    // marking an untouched definition as changed — so the backdrop no longer
    // cancelled it. Focus now goes to the dialog itself.
    it('opens with focus on the dialog, and an untouched definition ending in math still cancels from the backdrop', async () => {
        const onCancel = vi.fn();
        render(
            <DefinitionEditDialog
                term="area"
                initialContent={[{ type: 'math_block', latex: 'A = lw' } as never]}
                onSave={() => {}}
                onCancel={onCancel}
            />,
        );
        const dialog = screen.getByRole('dialog', { name: 'Edit the definition of area' });
        expect(document.activeElement).toBe(dialog);
        await act(async () => {
            await new Promise((r) => setTimeout(r, 20));
        });
        fireEvent.mouseDown(dialog.parentElement!);
        expect(onCancel).toHaveBeenCalledTimes(1);
    });
});

