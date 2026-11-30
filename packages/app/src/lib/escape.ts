// =============================================================================
// lib/escape.ts — whether an Escape was already used (review C10 slice 4;
// docs/design/c10-shared-ui-pieces.md §3, "one rule for Escape")
// -----------------------------------------------------------------------------
// The rule: a handler that USES Escape calls preventDefault; one that CLOSES
// something on Escape skips an Escape already used, and claims the one it acts
// on. `defaultPrevented` alone is the wrong test inside an editor: ProseMirror
// calls preventDefault on EVERY Escape typed in its editable text, handled or
// not (prosemirror-view `captureKeyDown`: `code == 27` returns true). So an
// Escape whose target is an editor's own editable text was not used by that
// alone. A field inside an editor that does use Escape (a math field) sits in
// a node view marked contenteditable="false", so it is not editable text, and
// its preventDefault counts (found by the Fable review of slice 4).
// =============================================================================

/** True when something inside already used this Escape. */
export function escapeUsed(e: { defaultPrevented: boolean; target: EventTarget | null }): boolean {
    if (!e.defaultPrevented) return false;
    return !typedInEditorText(e.target);
}

/** The target is an editor's editable text: the nearest element carrying a
 *  contenteditable attribute is an editor root with it set to "true". Tiptap
 *  gives every editor root (ProseMirror's view.dom) the class `tiptap`; the
 *  test reads that, not the ProseMirror class, so this tiny module (loaded by
 *  teacher list pages too) does not trip the perf guard's ProseMirror marker
 *  — it holds no editor code. */
function typedInEditorText(target: EventTarget | null): boolean {
    if (!(target instanceof Element)) return false;
    const editable = target.closest('[contenteditable]');
    return (
        editable !== null &&
        editable.getAttribute('contenteditable') === 'true' &&
        editable.classList.contains('tiptap')
    );
}
