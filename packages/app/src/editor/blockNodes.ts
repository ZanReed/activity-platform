// =============================================================================
// blockNodes — each schema block type's editor node (review C2, decision 5;
// docs/design/c2-editor-block-registry.md §3c).
// -----------------------------------------------------------------------------
// The one place the two spellings meet: the schema's snake_case `type` and the
// editor's camelCase ProseMirror node name. Keyed by the schema union, so a new
// block type fails `pnpm typecheck` here until it names its node, which is
// earlier than any test.
//
// Derived from it:
//   - the `column` node's content expression (extensions/Columns.ts), in THIS
//     ORDER: ProseMirror fills a new column with the first alternative, so
//     `paragraph` stays first (blockTypeGuards.test.ts pins it);
//   - problemNumbering.ts's PM_NAME_TO_SCHEMA_TYPE (the numbered ones).
// A schema type and its editor node now land in the SAME commit: an entry here
// whose node is not registered in editorExtensions.ts makes the column's
// content name an unknown node, and building the editor's schema throws (the
// editor does not load, and every test that builds it fails).
//
// Not derived from it, on purpose: the extension list (guarded by that throw),
// the reference panel's and teacher guide's constrained lists, the worked
// examples' children, the menu items, thumbnails, command bars and serializer
// cases (each guarded by its own test). The design doc §3c says why.
//
// Types only from the schema: this file adds no runtime import to the editor.
// =============================================================================

import type { Block } from '@activity/schema';

export const BLOCK_NODE = {
    paragraph: 'paragraph',
    heading: 'heading',
    math_block: 'mathBlock',
    bullet_list: 'bulletList',
    ordered_list: 'orderedList',
    fill_in_blank: 'fillInBlank',
    image: 'image',
    interactive_graph: 'interactiveGraph',
    number_line: 'numberLine',
    data_plot: 'dataPlot',
    multiple_choice: 'multipleChoice',
    matching: 'matching',
    correspondence: 'correspondence',
    ordering: 'ordering',
    learning_objectives: 'learningObjectives',
    worked_example: 'workedExample',
    faded_worked_example: 'fadedWorkedExample',
    self_explanation: 'selfExplanation',
    short_answer: 'shortAnswer',
    essay: 'essay',
    photo_response: 'photoResponse',
    callout: 'callout',
    graph_figure: 'graphFigure',
    chart: 'chart',
    table: 'table',
    video: 'video',
} as const satisfies Record<Block['type'], string>;

/** The `column` node's content: every block node, one or more. */
export const COLUMN_CONTENT = `(${Object.values(BLOCK_NODE).join(' | ')})+`;
