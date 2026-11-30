// =============================================================================
// fenceGrammar.ts — which `key:` lines and `options:` words each fence reads
// -----------------------------------------------------------------------------
// The ONE list of the importer's fence grammar (review C9,
// docs/design/c9-importer-fence-table.md). The importer matches keys only
// through readDirectives / matchDirective (directives.ts) with these lists, and
// options only through readOptions(value, grammar.options): no parser has a
// hand-typed key regex. So a key not declared here is not read. The other
// direction is held too: a fence that switches over its keys ends in
// everyKeyHandled(dkey), a type error if a declared key has no case; the rest
// are held by importFormatRegistry.test.ts ("reads its key: line").
// (The `graph:` inside a choice or a match side is choice TEXT syntax, not a
// fence key, and stays in the choice parser.)
//
// importFormatRegistry.ts copies `directives` and `options` from here onto
// each FENCES row; importFormatRegistry.test.ts holds every
// declared key and option to the converter, the doc and the prompts.
//
// Kept apart from the registry on purpose: the importer ships in a lazy chunk,
// and the registry's summaries and examples are not needed there.
//
//   directives  keys the fence reads, taught in its doc section and prompt.
//   catalogueDirectives  keys taught only in the catalogue prompt.
//   aliases     other accepted spellings of a taught key. Not taught.
//   refused     keys the fence RECOGNISES only to warn that they do not apply
//               (a `words:` target on a short answer, meta's retired keys). Not taught.
//   options     words its `options:` line accepts. An `options` directive with
//               an empty list means the key is reserved: any word is refused.
//   ownLoop     true where the parser keeps its own line loop because its
//               grammar is not plain `key: value` lines (segments split by
//               `---`, blank-line-sensitive bodies). It still matches its
//               keys through matchDirective with this grammar.
//
// seed reads free `name: spec` lines, so it has no fixed keys. meta keeps its
// own loop for its `x_` namespace and its `key :` spacing, but a key outside
// this list is refused before its switch, and the switch ends in
// everyKeyHandled. Its "isn't a recognized key" warning lists these keys.
//
// figure, chart and video are absent: each grammar lives in its own module
// (figureFence.ts, chartFence.ts, videoFence.ts) with its own guards.
// =============================================================================

export interface FenceGrammar {
    readonly directives: readonly string[];
    /** Keys taught only to catalogue authors (the catalogue prompt), never a teacher. */
    readonly catalogueDirectives?: readonly string[];
    /** Other spellings the reader accepts for a taught key. Read, never taught. */
    readonly aliases?: readonly string[];
    readonly refused?: readonly string[];
    readonly options?: readonly string[];
    readonly ownLoop?: true;
}

const QUESTION = ['prompt', 'solution'] as const;

export const FENCE_GRAMMAR = {
    graph: {
        directives: ['axes', 'prompt', 'answer', 'show', 'options', 'mistake', 'start', 'alt'],
        // type-equation (transform_curve, design #5): with a start: line, adds
        // the typed equation channel to the drag answer.
        options: ['allow-no-solution', 'no-solution-correct', 'no-builtin-feedback', 'type-equation'],
    },
    numberline: { directives: ['prompt', 'answer', 'axis', 'solution', 'options'], options: [] },
    dataplot: {
        directives: ['prompt', 'data', 'axis', 'answer', 'show', 'solution', 'options'],
        options: [],
    },
    // keep-order: the choices stay in the order written (the letters of
    // figures above the question; "all of the above").
    mc: { directives: [...QUESTION, 'hint', 'options'], options: ['keep-order'] },
    match: { directives: [...QUESTION, 'hint', 'options'], options: [] },
    correspond: { directives: [...QUESTION, 'columns', 'options'], options: [] },
    order: { directives: [...QUESTION, 'hint', 'options'], options: [] },
    objectives: { directives: ['title'] },
    worked: { directives: ['title'], ownLoop: true },
    faded: { directives: ['title'], ownLoop: true },
    explain: { directives: ['starter'] },
    shortanswer: {
        directives: ['starter', 'prompt', 'answer', 'solution', 'rubric'],
        refused: ['photos', 'words'],
    },
    essay: {
        directives: ['starter', 'prompt', 'answer', 'solution', 'words', 'rubric'],
        refused: ['photos'],
    },
    photo: {
        directives: ['prompt', 'answer', 'solution', 'photos', 'rubric'],
        refused: ['starter', 'words'],
    },
    // ROW-level, not question-level: ruled / unruled set the gridLines
    // tri-state ('on' / 'off'), the boxed regions a student writes in or cuts
    // out. Absent = 'inherit', so the activity-wide ⚙ toggle governs.
    columns: { directives: ['figure', 'options'], options: ['ruled', 'unruled'], ownLoop: true },
    table: { directives: ['header'] },
    callout: { directives: ['variant'] },
    reference: { directives: ['title', 'axes', 'graph'], ownLoop: true },
    'teacher-guide': { directives: [], ownLoop: true },
    definitions: { directives: ['term'], ownLoop: true },
    seed: { directives: [], ownLoop: true },
    meta: {
        directives: ['title', 'course', 'unit', 'tags', 'role', 'type', 'submission', 'feedback', 'calculator', 'work', 'minutes'],
        catalogueDirectives: ['key', 'skill', 'supporting_skills', 'chain_role', 'dol_skills', 'dol_rubric_levels'],
        aliases: ['submissionmode', 'activitytype', 'answerfeedback', 'workspace'],
        // skills: one letter from skill, and means something else. revision /
        // grading (and their *mode spellings): removed keys, still named.
        refused: ['skills', 'revision', 'revisionmode', 'grading', 'gradingmode'],
        ownLoop: true,
    },
} as const satisfies Record<string, FenceGrammar>;

export type GrammarTag = keyof typeof FENCE_GRAMMAR;

/** Every key a fence's reader recognises: taught, catalogue-taught, aliases, refused. */
export function readerKeys(grammar: FenceGrammar): readonly string[] {
    return [
        ...grammar.directives,
        ...(grammar.catalogueDirectives ?? []),
        ...(grammar.aliases ?? []),
        ...(grammar.refused ?? []),
    ];
}
