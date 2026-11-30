// =============================================================================
// importFormatRegistry.ts — the machine-readable index of the import surface
// -----------------------------------------------------------------------------
// A declarative list of every capability the markdown importer
// (markdownToTiptap.ts) exposes: each fenced block DSL, its recognized options,
// and the inline fill-in-the-blank grammar. This is the "capability registry"
// artifact — a single structured source other tooling can read — AND the anchor
// for an anti-drift guard: importFormatRegistry.test.ts binds this list to the
// three hand-maintained artifacts so none can silently diverge.
//
//   registry  ←→  parser   the importer's FENCE_PARSERS table is keyed by this
//                          file's FenceTag type, so every fence the parser
//                          dispatches is listed here and vice-versa (compile
//                          time); `directives` / `options` are copied from the
//                          importer's grammar (mdImport/fenceGrammar.ts); every
//                          listed fence, key and option actually imports
//                          (behavioral). Review C9 replaced a scan of the
//                          parser's source text with this.
//   registry  ←→  prompt   every fence tag, option and key appears in
//                          MARKDOWN_IMPORT_AI_PROMPT (so the AI prompt teaches it),
//                          and every key in its fence's own doc section.
//
// This registry is DATA, not codegen: the prompt (markdownImportPrompt.ts) and
// the doc (docs/markdown-import-format.md) stay hand-written for prose quality;
// the registry + its test only guarantee they never OMIT or CONTRADICT a real
// capability. A new fence is a row here, a FENCE_PARSERS row in the importer
// (the build fails until both exist), and its keys in fenceGrammar.ts. See docs/capability-inventory.md §5 for the seam rationale
// and the heavier codegen/parser-consuming variants deliberately not taken here.
// =============================================================================

import { FENCE_GRAMMAR, type FenceGrammar } from './mdImport/fenceGrammar';

// A fenced block DSL — ```<tag> … ```.
export interface FenceSpec {
    // The fence info string the parser dispatches on (the importer's FENCE_PARSERS table).
    tag: string;
    // True for a fence the batch importer takes and a teacher's paste refuses.
    // It is taught in the catalogue prompt, not the teacher's.
    catalogueOnly?: boolean;
    // The Tiptap node type a successful import produces.
    blockType: string;
    // One-line human description (mirrors the prompt/doc intent).
    summary: string;
    // A MINIMAL fence BODY (no ``` lines) that imports successfully to blockType
    // with no warning — the behavioral probe the guard runs.
    example: string;
    // `options:`-line keywords this fence accepts. The guard checks each is (a)
    // accepted by the parser and (b) named in the prompt. Copied from the
    // importer's grammar (mdImport/fenceGrammar.ts), never written on a row,
    // except for figure / chart / video.
    options?: readonly string[];
    // The `key:` lines this fence reads, copied from the importer's grammar.
    // The guard checks each is read, and named in the fence's own doc section
    // and in the prompt that teaches it. Absent for figure / chart / video,
    // whose grammars live in their own modules.
    directives?: readonly string[];
    // Keys taught only in the catalogue prompt (meta's key, skill, …).
    catalogueDirectives?: readonly string[];
    // Keys the fence recognises only to warn that they do not apply to this
    // kind (`words:` on a short answer). Read, never taught.
    refused?: readonly string[];
    // True when the fence's blocks land in ImportResult.referencePanel (the
    // reference-panel side channel) instead of the body — the guard probes
    // that field for blockType.
    panel?: boolean;
    // True for the ```definitions fence, a THIRD kind of side channel: it
    // contributes no blocks anywhere. Its content reaches the document only
    // through a [[term]] mark in the body, so the guard appends a reference to
    // `probeTerm` and looks for blockType inside that mark's content.
    definitions?: boolean;
    probeTerm?: string;
    // True for the ```meta fence, a FOURTH kind of side channel: it produces
    // no blocks ANYWHERE (not even inside a mark, unlike ```definitions) —
    // it describes the activity rather than filling it, landing in
    // ImportResult.meta. The guard probes that object instead of the document.
    meta?: boolean;
    // True for the ```teacher-guide fence, a FIFTH side channel: its blocks
    // land in ImportResult.teacherGuide (teacher-only), never the body. The
    // guard probes that field for blockType.
    guide?: boolean;
}

// An inline fill-in-the-blank modifier — the `{{…}}` grammar.
export interface BlankModifierSpec {
    // The canonical syntax token, e.g. '{{=answer}}' (also asserted present in the prompt).
    syntax: string;
    summary: string;
    // A full markdown snippet that imports to a `blank` node.
    example: string;
}

// The fenced block DSLs (one entry per tag the parser dispatches — the source
// scan below keeps the count honest). `example` bodies are intentionally
// minimal — enough to import to `blockType` without a fallback/warning.
// `options` and `directives` are NOT written here: FENCES copies them from the
// importer's own grammar (mdImport/fenceGrammar.ts), the list the parser reads.
// Only figure, chart and video, whose grammars live in their own modules,
// state `options: []` by hand.
const FENCE_ROWS = [
    {
        tag: 'graph',
        blockType: 'interactiveGraph',
        summary: 'a coordinate-plane question (or a static display graph)',
        example: 'answer: y = 2x + 3',
    },
    {
        // Y7 geometry (docs/design/y7-figures-and-charts.md, T4): a static
        // labelled figure in the BODY, with point names resolved at import.
        tag: 'figure',
        blockType: 'graphFigure',
        summary: 'a labelled geometry figure (triangles, polygons, angles, parallel lines)',
        example: 'alt: A right-angled triangle ABC\npoint (0,0) "A"\npoint (4,0) "B"\npoint (0,3) "C"\npolygon A B C\nangle BAC right',
        options: [],
    },
    {
        // Y7 charts (docs/design/y7-figures-and-charts.md, T12): a static
        // statistics chart of category data. Display only.
        tag: 'chart',
        blockType: 'chart',
        summary: 'a statistics chart of category data (bar, stacked or clustered bars, time-series line) — display only',
        example: 'title: Books borrowed\ncategories: Mon, Tue, Wed\nseries: 12, 7, 15',
        options: [],
    },
    {
        // D64 (docs/design/video-pause-points.md): a catch-up clip that pauses
        // at the section's faded blocks. Catalogue only for a PASTE (VP-10, kept by amendment V-6; the editor inserts one since 2026-11-12).
        tag: 'video',
        blockType: 'video',
        summary: 'a catch-up clip that stops at each faded block below it (catalogue files only)',
        example: 'title: Comparing decimals\nurl: https://youtu.be/abc123\npause: 3:20',
        options: [],
        catalogueOnly: true,
    },
    {
        tag: 'numberline',
        blockType: 'numberLine',
        summary: 'a 1-D number-line question (plot points or graph an inequality)',
        example: 'answer: x >= 3',
    },
    {
        tag: 'dataplot',
        blockType: 'dataPlot',
        summary: 'a statistics-chart question (dot plot / histogram / box plot)',
        example: 'data: 1, 2, 3\nanswer: dotplot',
    },
    {
        tag: 'mc',
        blockType: 'multipleChoice',
        summary: 'a multiple-choice question (single or select-all)',
        example: 'prompt: Pick one\n(x) yes\n( ) no',
    },
    {
        tag: 'match',
        blockType: 'matching',
        summary: 'a matching question (items paired to options)',
        example: 'apple = fruit\ncarrot = vegetable',
    },
    {
        tag: 'correspond',
        blockType: 'correspondence',
        summary: 'an N-way match (each item pairs with one card per column)',
        example:
            'columns: Graph | Description\n' +
            'y = 2x | rises through the origin | doubles each step\n' +
            'y = -x + 4 | falls, crossing y at 4 | drops by 1 each step',
    },
    {
        tag: 'order',
        blockType: 'ordering',
        summary: 'a put-in-order question (listed order is the answer)',
        example: '1. first\n2. second',
    },
    {
        tag: 'objectives',
        blockType: 'learningObjectives',
        summary: 'a learning-objectives list',
        example: 'Solve two-step equations',
    },
    {
        tag: 'worked',
        blockType: 'workedExample',
        summary: 'a boxed worked example to study',
        example: 'Subtract 3 from both sides.',
    },
    {
        tag: 'faded',
        blockType: 'fadedWorkedExample',
        summary: 'a guided example with student-completed (blank) steps',
        example: 'x = {{4}}',
    },
    {
        tag: 'explain',
        blockType: 'selfExplanation',
        summary: 'an ungraded free-text self-explanation prompt',
        example: 'Why did that step work?',
    },
    {
        tag: 'shortanswer',
        blockType: 'shortAnswer',
        summary:
            'a graded short-answer question (optional rubric, answer key, solution)',
        // The example carries the multi-line `answer:` grammar so the guard's
        // BEHAVIOURAL probe exercises the continuation rule, not just the tag.
        example: [
            'prompt: Explain why the sum of two evens is even.',
            'answer: 2m + 2n = 2(m + n), which is a multiple of 2.',
            'So the sum is even.',
        ].join('\n'),
    },
    {
        tag: 'essay',
        blockType: 'essay',
        summary:
            'a graded essay question (optional word-count target, rubric, answer key)',
        example: [
            'prompt: Argue whether zoos do more good than harm.',
            'solution: Weigh conservation against captivity, then commit.',
        ].join('\n'),
    },
    {
        tag: 'photo',
        blockType: 'photoResponse',
        summary:
            'a photo of the student’s handwritten working, graded by the teacher (1–3 photos, rubric, answer key)',
        example: [
            'prompt: Solve 3x + 5 = 20. Show every step, then photograph your working.',
            'photos: 2',
            'rubric: Correct steps | 2',
            'answer: 3x = 15, so x = 5.',
        ].join('\n'),
    },
    {
        tag: 'columns',
        blockType: 'row',
        summary: 'a multi-column (side-by-side) row, columns divided by ---',
        example: 'left column\n---\nright column',
    },
    {
        tag: 'table',
        blockType: 'table',
        summary:
            'a table whose headers are NOT across the top (header: row | column | both | none) — a bare pipe table needs no fence',
        example: 'header: column\n| x | 1 | 2 |\n| y | 5 | {{8}} |',
    },
    {
        tag: 'callout',
        blockType: 'callout',
        summary: 'a tinted note box (info / warning / success / note)',
        example: 'variant: warning\nDouble-check your units before submitting.',
    },
    {
        tag: 'reference',
        blockType: 'graphFigure',
        summary:
            'the reference panel (a summonable formula sheet, optionally with static graph figures) — content routes to the panel, not the body',
        example: 'title: Formulas\nSlope-intercept form: $y = mx + b$\ngraph: line y = 2x + 1',
        panel: true,
    },
    {
        tag: 'teacher-guide',
        blockType: 'heading',
        summary:
            'the activity\'s TEACHER GUIDE (curriculum D50) — ordinary markdown, prose only (headings, paragraphs, lists, maths); teacher-only, never served to students; shown in the editor and on the printed answer key',
        example: '## Watch for\n- Dividing the wrong way round.',
        guide: true,
    },
    {
        tag: 'definitions',
        blockType: 'math_block',
        summary:
            'rich vocabulary definitions referenced from the body by [[term]] — entries split by ---, each headed by "term:"; use this when a definition needs an equation, a list, or a figure ([[term :: text]] still covers one-liners)',
        example:
            'term: Slope\nSteepness of a line — rise over run.\n$$m = \\frac{y_2 - y_1}{x_2 - x_1}$$',
        definitions: true,
        probeTerm: 'Slope',
    },
    {
        tag: 'seed',
        // No block type (the ```meta pattern): the fence declares per-student
        // seeded variables on ImportResult.meta.seedVars and contributes no
        // blocks. The guard probes the meta object.
        blockType: 'seed',
        summary:
            'per-student seeded variables — flat `name: spec` lines (int MIN..MAX · list v1, v2, … · sample N of MIN..MAX); prose references them as {name}, blank answers as expressions over them, a dataplot as data: {name}',
        example: 'a: int 2..9\np: list 1.50, 1.75, 2.25\nscores: sample 8 of 55..99',
        meta: true,
    },
    {
        tag: 'meta',
        // No block type: the fence contributes nothing to the document. The
        // field is required by FenceSpec, so it names the ImportResult key the
        // guard probes instead.
        blockType: 'meta',
        summary:
            'activity metadata AND settings — title, course, unit, tags, Bank role, activity type, submission mode, answer feedback, calculator, work space — as plain `key: value` lines; applied only where the activity has no value yet, so a paste never overwrites anything you set by hand',
        example:
            'title: Factoring Trinomials\ncourse: Algebra I\nunit: Quadratics\ntags: factoring, vertex form\nrole: lesson\ntype: exit_ticket\nsubmission: locked\nfeedback: on_check\ncalculator: graphing\nwork: 3 lines',
        meta: true,
    },
] as const satisfies readonly FenceSpec[];

/** Every registered fence tag. The importer's FENCE_PARSERS table is keyed by
 *  this type, so a parser without a row, or a row without a parser, does not
 *  compile (review C9). */
export type FenceTag = (typeof FENCE_ROWS)[number]['tag'];

export const FENCES: FenceSpec[] = FENCE_ROWS.map((row): FenceSpec => {
    const grammar = (FENCE_GRAMMAR as Record<string, FenceGrammar | undefined>)[row.tag];
    if (!grammar) return row;
    return {
        ...row,
        ...(grammar.options ? { options: [...grammar.options] } : {}),
        directives: [...grammar.directives],
        ...(grammar.catalogueDirectives ? { catalogueDirectives: [...grammar.catalogueDirectives] } : {}),
        ...(grammar.refused ? { refused: [...grammar.refused] } : {}),
    };
});

// The inline fill-in-the-blank grammar (parseBlankSpec in markdownToTiptap.ts).
export const BLANK_MODIFIERS: BlankModifierSpec[] = [
    {
        syntax: '{{answer}}',
        summary: 'a text blank matched by exact string',
        example: 'The capital is {{Paris}}.',
    },
    {
        syntax: '{{answer|alt}}',
        summary: 'additional accepted answers after |',
        example: 'Made of {{oxygen|O2}}.',
    },
    {
        syntax: '{{~answer}}',
        summary: 'interchangeable with the previous blank (order-independent group)',
        example: '(x + {{2}})(x + {{~3}})',
    },
    {
        syntax: '{{=answer}}',
        summary: 'a numeric blank (equivalent forms count)',
        example: 'the area is {{=12}}.',
    },
    {
        syntax: '{{=answer +- tol}}',
        summary: 'a numeric blank with an absolute tolerance',
        example: 'pi is {{=3.14 +- 0.01}}.',
    },
    {
        syntax: '{{==expr}}',
        summary: 'a math-expression blank graded by equivalence',
        example: 'simplify to {{==2a}}.',
    },
    {
        syntax: '{{===expr}}',
        summary: 'a form blank: equal AND in the answer’s form (order and spacing aside)',
        example: 'factorise 18x - 12 = {{===6(3x-2)}}.',
    },
    {
        syntax: '{{answer | ?hint}}',
        summary: 'a hint the student can open when stuck',
        example: 'The capital is {{Paris | ?It starts with P}}.',
    },
    {
        syntax: '{{answer | !wrong :: message}}',
        summary: 'targeted feedback for a specific anticipated wrong answer',
        example: "The capital is {{Paris | !Lyon :: that's the third-largest city}}.",
    },
    {
        syntax: '{{answer | ??x}}',
        summary: 'escape: an accepted answer that literally starts with ? or !',
        example: 'answer {{a | ??x}}',
    },
];
