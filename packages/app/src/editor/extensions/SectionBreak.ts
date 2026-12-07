import { Node, mergeAttributes } from '@tiptap/core';
import { TextSelection } from '@tiptap/pm/state';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { SectionBreakView } from '../nodeViews/SectionBreakView';
import { stackSplitAt, topLevelRowAt } from '../strictGrid';

// =============================================================================
// SectionBreak — Tiptap atom node that opens a new Section in the document.
// -----------------------------------------------------------------------------
// The `title` and `isCheckpoint` attrs are a *staging area* for the eventual
// schema-side Section.title / Section.isCheckpoint fields. The serialize layer
// (packages/app/src/lib/serialize.ts) reads these attrs off the break and
// writes them onto the Section that the break opens.
//
// First-section UX (Stage 9c, intentional): the very first Section in any
// document is implicit and inherits defaults (no title, not a checkpoint).
// If a teacher wants to title or check the first section, they insert a
// section_break at the top of the document. Stage 15 will add a proper
// activity-properties panel that covers first-section metadata alongside
// submissionMode / activityType / skills.
// =============================================================================

declare module '@tiptap/core' {
    interface Commands<ReturnType> {
        sectionBreak: {
            insertSectionBreak: () => ReturnType;
        };
    }
}

/** What the DoL panel needs about the activity (written by Editor.tsx; a
 *  NodeView has no other route to the activity row). */
export interface SectionBreakStorage {
    /** The activity is a Bank copy (copied_from_activity_id is set). */
    isCopy: boolean;
    /** The activity-level seed variable names (meta.seedVars). */
    seedNames: string[];
    /** The `sample` ones among them, with their ranges — what a data plot
     *  can draw from. */
    seedSamples: { name: string; min: number; max: number }[];
    /** Panels re-render when it changes (no transaction fires). */
    listeners: Set<() => void>;
}

export const SectionBreak = Node.create<Record<string, never>, SectionBreakStorage>({
    name: 'sectionBreak',
    // No `group` (strict grid): a sectionBreak is a top-level marker, named
    // directly by the Doc node's content expression. It is deliberately NOT in
    // the `block` group, so a `column`'s block+ content can never hold one.
    atom: true,        // no editable content slot; NodeView provides its own UI
    selectable: true,
    draggable: true,

    addStorage() {
        return { isCopy: false, seedNames: [], seedSamples: [], listeners: new Set() };
    },

    addAttributes() {
        return {
            title: {
                default: null as string | null,
                    // parseHTML/renderHTML below are used only by Tiptap's *internal* HTML
                    // serialization (clipboard, etc). The renderer package handles
                    // published-HTML output via the schema-side Section, not via these.
                    parseHTML: (el) => el.getAttribute('data-title'),
                                        renderHTML: (attrs) =>
                                        attrs.title ? { 'data-title': attrs.title } : {},
            },
            // The DoL marker (D65, docs/design/dol-retake.md). Set and cleared by
            // the section break's DoL checkbox and edited in its panel (GUI
            // amendment 2026-11-12); the seed tables ride along untouched. It
            // must stay declared: Tiptap drops any attr not declared here,
            // which would silently delete a Bank copy's DoL on its first save
            // (DE-18).
            dol: {
                default: null as unknown,
                parseHTML: () => null,
                renderHTML: () => ({}),
            },
            // Print only: this section starts on a new page (schema
            // Section.pageBreak). Declared so Tiptap keeps it across a save.
            pageBreak: {
                default: false,
                parseHTML: (el) => el.getAttribute('data-page-break') === 'true',
                renderHTML: (attrs) => (attrs.pageBreak ? { 'data-page-break': 'true' } : {}),
            },
            isCheckpoint: {
                default: false,
                    parseHTML: (el) => el.getAttribute('data-is-checkpoint') === 'true',
                                        renderHTML: (attrs) => ({
                                            'data-is-checkpoint': attrs.isCheckpoint ? 'true' : 'false',
                                        }),
            },
        };
    },

    parseHTML() {
        return [{ tag: 'div[data-section-break]' }];
    },

    renderHTML({ HTMLAttributes }) {
        return ['div', mergeAttributes(HTMLAttributes, { 'data-section-break': '' })];
    },

    addNodeView() {
        return ReactNodeViewRenderer(SectionBreakView);
    },

    addCommands() {
        return {
            // Strict grid: a sectionBreak lives only at the doc top level, so it
            // is inserted just AFTER the top-level row holding the caret (the
            // section boundary lands at row granularity). A fresh empty stack row
            // follows it so the new section has somewhere to type, and the caret
            // lands there.
            insertSectionBreak:
            () =>
            ({ state, dispatch, tr }) => {
                const breakType = state.schema.nodes.sectionBreak;
                const rowType = state.schema.nodes.row;
                const columnType = state.schema.nodes.column;
                if (!breakType || !rowType || !columnType) return false;
                // In a 1-col stack the break lands WHERE THE SELECTION IS: the
                // stack is split around it, and the blocks below become the
                // new section's content (stackSplitAt has the reasoning).
                const split = stackSplitAt(state.selection);
                const anchor = topLevelRowAt(state.selection.$from);
                let insertPos = anchor
                    ? anchor.pos + anchor.node.nodeSize
                    : state.doc.content.size;
                if (dispatch) {
                    const emptyColumn = columnType.createAndFill();
                    if (!emptyColumn) return false;
                    const stack = (blocks: readonly ProseMirrorNode[]): ProseMirrorNode =>
                        rowType.create({ id: crypto.randomUUID() }, [
                            columnType.create(null, blocks),
                        ]);
                    const newRow =
                        split && split.after.length > 0
                            ? stack(split.after)
                            : rowType.create({ id: crypto.randomUUID() }, [emptyColumn]);
                    if (split) {
                        const head = split.before.length > 0 ? [stack(split.before)] : [];
                        tr.replaceWith(split.rowPos, split.rowPos + split.row.nodeSize, [
                            ...head,
                            breakType.create(),
                            newRow,
                        ]);
                        insertPos = split.rowPos + (head[0]?.nodeSize ?? 0);
                    } else {
                        tr.insert(insertPos, [breakType.create(), newRow]);
                    }
                    // Caret into the new section's empty paragraph (past the
                    // break + into the new row/column).
                    const caret = insertPos + breakType.create().nodeSize + 2;
                    tr.setSelection(
                        TextSelection.near(
                            tr.doc.resolve(Math.min(caret, tr.doc.content.size)),
                        ),
                    );
                    dispatch(tr.scrollIntoView());
                }
                return true;
            },
        };
    },
});
