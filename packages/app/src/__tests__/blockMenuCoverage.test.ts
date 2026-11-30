// @vitest-environment jsdom
// =============================================================================
// blockMenuCoverage.test.ts — every insertable node can be inserted from a menu
// -----------------------------------------------------------------------------
// Review C2 (docs/design/c2-editor-block-registry.md, decision 2). The slash
// menu, the toolbar's "+ Insert", the "Add a block" window and the style
// picker all read slashMenuItems; a node with no item there can be placed only
// by pasting or importing, which is not a GUI (CLAUDE.md, "EVERY FEATURE SHIPS
// WITH A GUI"). Graph figure was in that state in the main editor until Y7 T7.
//
// Bound to output: each item's REAL command runs on a headless editor and the
// nodes it added are recorded, so an item that inserts the wrong node does not
// count for the right one. The roster is read from the live schema (what the
// `column` node accepts), as in blockTypeGuards.test.ts — no hand list.
// Two starting blocks (a paragraph, then a heading), so "Paragraph" and the
// list and heading transforms visibly add the node they make (the liveness
// row pins "Paragraph" and "Fill in the blank" to their own items).
// =============================================================================

import { beforeAll, describe, expect, it } from 'vitest';
import { Editor, getSchema, type JSONContent } from '@tiptap/core';
import { buildEditorExtensions } from '../editor/editorExtensions';
import {
    isPickableBlock,
    slashMenuItems,
    type SlashMenuItem,
} from '../editor/slashMenuItems';
import { stackDocJSON } from '../editor/strictGrid';

const pmSchema = getSchema(buildEditorExtensions());
const insertable = Object.values(pmSchema.nodes)
    .filter((t) => pmSchema.nodes.column!.contentMatch.matchType(t) !== null)
    .map((t) => t.name);

// Only blocks placed directly in a column, and never an empty paragraph: the
// side effects of an insert are exactly those (StrictGridNormalize's trailing
// row of one empty paragraph, a new column's filler, a container's default
// children such as the faded example's own fillInBlank step). Counting every
// descendant let "Faded worked example" stand in for "Fill in the blank", and
// fifteen items stand in for "Paragraph" (Fable review, slice 1).
function counts(editor: Editor): Map<string, number> {
    const out = new Map<string, number>();
    editor.state.doc.descendants((node, _pos, parent) => {
        if (parent?.type.name !== 'column') return;
        if (node.type.name === 'paragraph' && node.content.size === 0) return;
        out.set(node.type.name, (out.get(node.type.name) ?? 0) + 1);
    });
    return out;
}

/** The node types whose count rose when `item` ran in a doc holding `start`. */
function produced(item: SlashMenuItem, start: JSONContent): string[] {
    const element = document.createElement('div');
    document.body.append(element);
    const editor = new Editor({ element, extensions: buildEditorExtensions(), content: stackDocJSON(start) });
    try {
        let caret = -1;
        editor.state.doc.descendants((node, pos) => {
            if (caret < 0 && node.isTextblock) caret = pos + node.nodeSize - 1;
        });
        editor.commands.setTextSelection(caret);
        if (item.isEnabled && !item.isEnabled(editor)) return [];
        const before = counts(editor);
        item.command({ editor });
        return [...counts(editor)].filter(([name, n]) => n > (before.get(name) ?? 0)).map(([name]) => name);
    } finally {
        editor.destroy();
        element.remove();
    }
}

const starts: JSONContent[] = [
    { type: 'paragraph', content: [{ type: 'text', text: 'Hello' }] },
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Hello' }] },
];

/** node name → the titles of the items that inserted it */
const madeBy = new Map<string, Set<string>>();

beforeAll(() => {
    // Every item's command runs, pilot-only ones included (`pilotOnly` hides an
    // item from most teachers' menus; it does not remove it).
    for (const item of slashMenuItems) {
        for (const start of starts) {
            for (const name of produced(item, start)) {
                if (!madeBy.has(name)) madeBy.set(name, new Set());
                madeBy.get(name)!.add(item.title);
            }
        }
    }
});

describe('every insertable node can be inserted from a menu (C2)', () => {
    it('the roster and the menu are not empty (not vacuous)', () => {
        expect(insertable).toEqual(expect.arrayContaining(['paragraph', 'chart', 'video', 'table', 'photoResponse']));
        // One item, one node: the commands really ran.
        expect([...(madeBy.get('chart') ?? [])]).toEqual(['Chart']);
        expect([...(madeBy.get('video') ?? [])]).toEqual(['Video']);
        // The two a side effect could fake (see counts()).
        expect([...(madeBy.get('paragraph') ?? [])]).toEqual(['Paragraph']);
        expect([...(madeBy.get('fillInBlank') ?? [])]).toEqual(['Fill in the blank']);
    });

    it.each(insertable)('%s is inserted by some menu item', (name) => {
        expect(
            madeBy.get(name),
            `no slashMenuItems entry inserts '${name}': add one in editor/slashMenuItems.ts (it feeds every block menu)`,
        ).toBeDefined();
    });

    it('Graph figure is offered by the block pickers, not only the slash menu (Y7 T7)', () => {
        // Was figureSlashItem.test.ts's first case; the rule above now covers
        // "some item inserts it", this keeps "the pickers show that item".
        const items = slashMenuItems.filter((i) => madeBy.get('graphFigure')?.has(i.title));
        expect(items.some(isPickableBlock)).toBe(true);
    });
});
