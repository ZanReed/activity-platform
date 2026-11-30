// model.ts — the importer's types: the public ImportResult / ImportOptions / ImportedMeta, the token tree and the mapping context.
// Part of the paste/batch markdown importer; the public entry is lib/markdownToTiptap.ts.
// Split out of that file by review C9 (docs/design/c9-importer-fence-table.md); the code is unchanged.

import type { PedagogicalRole } from '../pedagogicalRole';
import type { ActivityMeta, DefinitionBlock, GlossaryVariants, SeedVar as SeedVarType } from '@activity/schema';
import type { JSONContent } from '@tiptap/react';

// Minimal structural view of a markdown-it token — only the fields the mapper
// reads. Defined locally (rather than importing markdown-it's Token type) so
// the pure mapper stays independent of the library's type surface and the
// runtime stays the only place that touches markdown-it.
export interface MdToken {
    type: string;
    tag: string;
    nesting: -1 | 0 | 1;
    content: string;
    markup: string;
    info: string;
    children: MdToken[] | null;
    attrs: [string, string][] | null;
    // Source line range [start, end) (0-based). Present on block tokens.
    map?: [number, number] | null;
}

export function attrGet(tok: MdToken, name: string): string | null {
    if (!tok.attrs) return null;
    for (const [k, v] of tok.attrs) if (k === name) return v;
    return null;
}

export interface ImportResult {
    // Block-level Tiptap nodes, ready to hand to editor.insertContent(). Empty
    // when the input has no importable content.
    blocks: JSONContent[];
    // Content authored via ```reference fences, destined for the activity's
    // REFERENCE PANEL (the summonable resources window + print-top box), not
    // the body. Flat block-level Tiptap nodes in the reference-panel editor's
    // alphabet; the caller appends them to the panel's Tiptap doc. Absent when
    // the paste had no reference fence. Multiple fences accumulate; the first
    // authored title wins (the caller only applies it to an untitled panel).
    referencePanel?: { title?: string; blocks: JSONContent[] };
    // The activity's TEACHER GUIDE, from a ```teacher-guide fence (curriculum
    // D50, docs/design/teacher-guides.md). A side channel like ```reference:
    // the fence contributes no body blocks. Prose only — headings, paragraphs,
    // lists, display maths; anything else in the fence is dropped with a
    // warning, and `{{…}}` stays literal. Teacher-only: the read API deletes
    // the field. Absent when the paste had no guide fence (or nothing in it
    // survived).
    teacherGuide?: { blocks: JSONContent[] };
    // Activity-level metadata authored via a ```meta fence — the taxonomy arc's
    // Drop 2. A THIRD kind of side channel: like ```definitions it contributes
    // no blocks anywhere, and unlike ```reference it does not even carry
    // content — it describes the activity rather than filling it.
    //
    // Absent when the paste had no meta fence. The caller applies these
    // NEVER-CLOBBER (ruling D16): a key lands only where the activity has no
    // value yet, and anything skipped is reported back as a warning so the
    // author is never silently ignored. Tags are the exception — they union,
    // because adding a tag can't destroy one.
    meta?: ImportedMeta;
    // Deduplicated, human-readable notes about anything that degraded (a code
    // fence flattened to text, a link's URL dropped, etc.). The dialog surfaces
    // these so the teacher knows what to fix by hand.
    warnings: string[];
    // Present ONLY when the caller passed `options.glossary` (the batch
    // importer). How every `[[term]]` reference resolved, and which of the
    // activity's own definitions shadow a course-glossary entry — the raw
    // material of the importer's glossary report (docs/design/glossary.md R2,
    // R4). Unresolved references are reported HERE rather than in `warnings`,
    // because the batch importer prints them in their own labelled block
    // (W-11) and locates them in the file (W-7).
    glossary?: GlossaryImportReport;
    // Present ONLY when a ```figure or ```chart fence had a problem: a skipped
    // or refused line, a missing alt: (figure) or title: (chart), or a fence
    // with nothing drawable. Charts joined this channel 2026-10-04 (Y7 geometry,
    // ER-13 as amended 2026-10-03). The same text is in `warnings`, so the paste
    // dialog shows it and still imports; the BATCH importer reads this typed
    // channel instead and skips the file in every run, strict or not — in a
    // geometry activity the marks are the answer, so a dropped mark is a wrong
    // question, not a cosmetic warning. Never derived by matching warning text.
    figureProblems?: string[];
    // Present ONLY when the ```seed fence holds a form ACTIVITIES do not
    // support yet: a derived variable (`k: = a / b`) or a `where` line. Both
    // are practice-bank grammar (PB-6), banks-only until an authored activity
    // needs one (eng review BE-2, agreed by the curriculum side in C-127).
    // Also in `warnings` for the paste dialog; the batch importer reads this
    // typed channel and SKIPS the file in every run, strict or not — a
    // dropped constraint would serve numbers the author ruled out.
    seedProblems?: string[];
    // Present ONLY when the `{checkpoint dol}` section is wrong (D65,
    // lib/dolImport.ts): an item/skill count mismatch, a DoL seed that can't be
    // enumerated, a variable crossing the DoL boundary. Also in `warnings`;
    // the batch importer reads this typed channel and SKIPS the file in every
    // run — a wrong DoL would record wrong passes.
    dolProblems?: string[];
}

/**
 * One course-glossary entry the batch importer resolves `[[term]]` against —
 * from the `--glossary` file, or the owner's live ACTIVE store rows.
 */
export interface ImportGlossaryEntry {
    readonly id: string;
    readonly term: string;
    readonly variants: GlossaryVariants;
    readonly body: readonly DefinitionBlock[];
    readonly retired?: boolean;
}

/**
 * The importer's options seam (EN-17). The paste-markdown dialog passes
 * nothing and behaves exactly as it always has: activity-local definitions
 * only, and the old fence-only unresolved warning.
 */
export interface ImportOptions {
    readonly glossary?: readonly ImportGlossaryEntry[];
    /**
     * Set by the practice-bank importer (docs/design/practice-banks.md BE-5)
     * when converting ONE template section. The bank's ```seed fence lives in
     * the bank file, not the section, so the activity seed cross-checks would
     * report every `{name}` as undeclared; the bank path runs its own
     * per-template reference checks instead. A ```seed fence inside a section
     * is itself a seed problem.
     */
    readonly bankSection?: true;
    /** Set by the batch importer. A ```video fence is refused without it (VP-10, kept for pastes by amendment V-6). */
    readonly catalogue?: true;
    /** Set by the paste dialog for a teacher who is not a photo pilot (0099, ruled 2026-11-19): a ```photo fence is left out, with a warning. */
    readonly photoRefused?: true;
}

export interface GlossaryReference {
    /** The reference as authored, trimmed. */
    readonly text: string;
    readonly resolution: 'local' | 'store' | 'none';
    /** The store entry's id, for a store resolution. */
    readonly id?: string;
    /** "Did you mean" (W-8), for an unresolved reference. */
    readonly suggestion?: string;
}

export interface GlossaryShadow {
    /** The activity-local term. */
    readonly term: string;
    /** The store entry it hides in this activity (R15). */
    readonly id: string;
    /** Same body as the store's — the local copy is safe to delete. */
    readonly identical: boolean;
}

export interface GlossaryImportReport {
    /** One per distinct reference text per resolution, in document order. */
    readonly references: readonly GlossaryReference[];
    readonly shadows: readonly GlossaryShadow[];
}

/**
 * What a ```meta fence can carry. Every field optional: a fence naming only
 * `tags:` is valid and common.
 *
 * course/unit are DOCUMENT fields (they reach the activities row at publish,
 * stamped by publish_activity); tags/pedagogicalRole are ROW-native. The fence
 * deliberately hides that split — an author writing markdown should not have to
 * know which storage layer a label lives in. See docs/design/activity-taxonomy.md.
 */
export interface ImportedMeta {
    /**
     * The activity's name. Applied only to a still-untitled activity (the
     * never-clobber rule), so re-pasting never renames work you have named.
     * Without this key every imported activity lands as "Untitled activity"
     * and is renamed by hand — the dominant cost when importing a catalogue.
     */
    title?: string;
    course?: string;
    unit?: string;
    tags?: string[];
    /**
     * CATALOGUE-ONLY FIELDS (`key`, `skill`, `supporting_skills`, `x_*`).
     *
     * These four are parsed here so the ONE meta parser stays the one meta
     * parser, and they are read ONLY by scripts/batch-import.mjs. None of them
     * reaches `ActivityMeta`: applyImportedMeta merges named fields explicitly,
     * so a field it does not name cannot leak into the document — which is the
     * property that keeps `key` (row identity) out of a document a teacher can
     * paste, and keeps skill ids off the student wire.
     *
     * sourceKey is the activity's PERMANENT identity (`key:`), matched on by
     * the importer ahead of the file path. Minted once, never reused.
     */
    sourceKey?: string;
    /** Seeded per-student variables (wishlist #6), authored via a ```seed
     *  fence. Document meta — they land on ActivityMeta.seedVars. */
    seedVars?: SeedVarType[];
    /** The one primary skill this activity targets (`skill:`). Validated
     *  against the author's registry by the batch importer, never here. */
    primarySkill?: string;
    /** Additional skills the activity touches (`supporting_skills:`). */
    supportingSkills?: string[];
    /** The DoL's skills in item order (`dol_skills:`, D65). Finalized onto the
     *  `{checkpoint dol}` section by dolImport — never reaches ActivityMeta. */
    dolSkills?: string[];
    /** One level per primary-rubric line (`dol_rubric_levels:`, D65 DL-11). */
    dolRubricLevels?: string[];
    /**
     * The activity's role WITHIN ITS CHAIN (`chain_role:`) — `part` (default)
     * or `consolidation`.
     *
     * ⚠ THREE ROLE-ISH KEYS NOW EXIST AND THEY ARE THREE DIFFERENT AXES. The
     * taxonomy ruling that separated the first two calls the naming "the whole
     * collision fix", so state the third plainly rather than let a reader infer
     * it:
     *   role        lesson | review | practice        the Bank's trust label
     *   type        worksheet | exit_ticket | …       presentation format
     *   chain_role  part | consolidation              position in its chain
     * A consolidation is still `role: lesson` — its DoL travels inside it and
     * it is day-of-teaching content.
     *
     * Why the platform reads it at all, when the curriculum function is
     * otherwise none of its business: coverage, and since D71 the practice
     * pool. A consolidation names the last skill it discriminates as primary
     * (its chain's terminal skill, or mid-chain under D24 as amended) but does
     * not teach it, so counting it as a part would report a fully-taught skill
     * as "1 of 2". Position in the chain is never read.
     */
    chainRole?: 'part' | 'consolidation';
    /**
     * About how long a typical class takes over the whole activity, review
     * through DoL, in whole minutes (`minutes:`, 1–120; period planner PP-5,
     * agreed with the curriculum side in C-188). A ROW column
     * (`activities.minutes`), never document meta: the batch importer writes it
     * NOT_CONTENT, and a paste fills it only when the activity has none.
     */
    minutes?: number;
    /**
     * Names of `x_*` keys seen and deliberately ignored. The importer prints
     * these as a per-run receipt: the namespace is unvalidated BY DESIGN (it
     * carries the curriculum builder's own item-level data, which this platform
     * stores nothing of), so a typo like `x_reivew_skills` is otherwise
     * invisible forever. The receipt is that namespace's only sensor.
     */
    reservedKeys?: string[];
    pedagogicalRole?: PedagogicalRole;
    // Activity-level SETTINGS. Every one of these was editor-only before, so
    // an imported activity arrived needing a drawer visit to become what its
    // author already knew it was ("this is an exit ticket, answers hidden
    // until check, no calculator"). Flat enums only — the nested knobs
    // (calculator restrictions, print layout, typography) stay editor-only
    // until something actually demands them.
    submissionMode?: ActivityMeta['submissionMode'];
    activityType?: ActivityMeta['activityType'];
    answerFeedback?: ActivityMeta['answerFeedback'];
    /**
     * Blank hand-working space below EVERY problem, in rem — the activity-wide
     * `print.workSpace` default, same unit and same meaning as ⚙ → Print →
     * "Work space per problem (lines)" (shown in lines since D-7; stored rem).
     *
     * THE FIRST NESTED KNOB THIS FENCE REACHES, and deliberately so. The
     * taxonomy slice drew the line at "flat enums only — the nested knobs
     * (calculator restrictions, print layout, typography) stay editor-only
     * until something actually demands them". Authoring a ~150-activity
     * printable catalogue is that demand: without it every sheet imports with
     * zero writing room and needs a ⚙ visit before it can be handed out, which
     * is the same per-activity tax the `title` key was added to remove.
     *
     * Scoped tightly on purpose — this is ONE number out of PrintConfig's ten
     * fields, not the print object. Per-PROBLEM overrides stay editor-only
     * (ruled 2026-08-21: most problems want the same room, and the one type
     * that needs a per-problem key — fill_in_blank — has no fence to hang it
     * on). Revisit if uniform spacing starts costing more than it saves.
     */
    workSpace?: number;
    // The MODE, not a built tool: keeping this a flat string leaves
    // ImportedMeta a plain data bag, and lets the merge layer construct the
    // CalculatorTool from the schema factory (so restriction defaults are
    // never re-listed here). 'off' is distinct from absent — it lets an author
    // say "no calculator on this one" explicitly.
    calculatorMode?: 'off' | 'scientific' | 'graphing';
}

export type MarkdownImporter = (markdown: string, options?: ImportOptions) => ImportResult;

// =============================================================================
// Token stream → nested tree
// -----------------------------------------------------------------------------
// markdown-it emits a FLAT token stream with nesting markers (+1 open, -1
// close, 0 self-contained). Rebuild the nesting first so the mapper can recurse
// over a real tree instead of juggling an index cursor.
// =============================================================================

export interface TokNode {
    token: MdToken;
    children: TokNode[];
}

export function nest(tokens: MdToken[]): TokNode[] {
    const rootChildren: TokNode[] = [];
    const stack: TokNode[] = [{ token: ROOT_TOKEN, children: rootChildren }];
    for (const token of tokens) {
        const top = stack[stack.length - 1]!;
        if (token.nesting === 1) {
            const node: TokNode = { token, children: [] };
            top.children.push(node);
            stack.push(node);
        } else if (token.nesting === -1) {
            if (stack.length > 1) stack.pop();
        } else {
            top.children.push({ token, children: [] });
        }
    }
    return rootChildren;
}

const ROOT_TOKEN: MdToken = {
    type: 'root',
    tag: '',
    nesting: 0,
    content: '',
    markup: '',
    info: '',
    children: null,
    attrs: null,
};

export interface MathSpan {
    latex: string;
    display: boolean;
}

export interface ImportedMathPrompt {
    id: string;
    answer: string;
    acceptableAnswers: string[];
    equivalence?: 'form';
}

// =============================================================================
// Block mapping
// =============================================================================

export interface Ctx {
    warnings: Set<string>;
    // ```figure problems, ALSO added to warnings (see ImportResult.figureProblems).
    figureProblems: string[];
    // ```seed forms activities refuse (see ImportResult.seedProblems).
    seedProblems: string[];
    // The DoL section's own ```seed fence source (D65 DL-4), found by the
    // pre-pass: a seed fence after a `{checkpoint dol}` heading and before the
    // next checkpoint heading. Parsed with the BANK grammar by dolImport.
    dolSeedSrc?: string;
    // The bank importer's per-section conversion (ImportOptions.bankSection).
    bankSection?: true;
    catalogue?: true;
    photoRefused?: true;
    // Math spans lifted from the raw source (see extractMath), indexed by the
    // placeholder number the mapper re-expands.
    spans: MathSpan[];
    // Reference-panel content accumulated from ```reference fences (a side
    // channel — the fence contributes NO body blocks). Blocks append across
    // fences; the first authored title sticks.
    refPanelBlocks: JSONContent[];
    refPanelTitle?: string;
    // The ```teacher-guide fence's blocks (pre-pass), undefined until a fence
    // supplies some. The FIRST fence wins; a second warns.
    teacherGuideBlocks?: JSONContent[];
    // True while mapping a teacher guide: blanks stay literal text (a guide is
    // never gradeable), so a `{{…}}` neither becomes a fillInBlank nor turns a
    // list into problems.
    proseOnly?: boolean;
    // markdown-it's BLOCK parse, for the one fence whose body is ordinary
    // markdown rather than a line grammar (```teacher-guide).
    parseBlock: (text: string) => MdToken[];
    // The block mapper itself, for that same fence: the guide's markdown maps
    // through the importer's own mapBlocks. Passed in, like parseBlock, so the
    // fence parsers never import the module that dispatches to them.
    mapBlocks: (nodes: TokNode[], ctx: Ctx) => JSONContent[];
    // Vocabulary definitions collected from ```definitions fences, keyed by the
    // lower-cased term. Filled in a PRE-PASS over the token list so a [[term]]
    // reference in the body resolves regardless of whether the fence sits above
    // or below it. See parseDefinitionsFence.
    definitions: Map<string, DefinitionBlock[]>;
    // The authored spelling of each `definitions` key (the key is lower-cased).
    definitionTerms: Map<string, string>;
    // Activity metadata from a ```meta fence, filled in the same PRE-PASS as
    // definitions. Undefined until a fence supplies something.
    meta?: ImportedMeta;
    /**
     * markdown-it's INLINE parse, as a narrow seam.
     *
     * Fence bodies are parsed line by line by this file rather than by
     * markdown-it, so until 2026-08-21 they never saw an emphasis token and
     * `**bold**` reached the document as four literal asterisks — in ```columns,
     * ```worked, ```faded, ```reference and ```definitions alike, while the doc
     * promised bold/italic/code in all of them. Handing the line back to the
     * real inline parser is what makes the promise true, and reuses mapInline
     * so a fence and a paragraph mean exactly the same thing by `**x**`.
     *
     * A function rather than the MarkdownIt instance: this is the only thing
     * the mapper needs, and a whole parser on the context invites a second,
     * divergent parse somewhere down the line.
     */
    inline: (text: string) => MdToken[];
    // Course-glossary resolution — present only when the caller passed
    // `options.glossary` (the batch importer). See makeDefinition.
    glossary?: GlossaryCtx;
}

export interface GlossaryCtx {
    readonly store: readonly ImportGlossaryEntry[];
    /** termKey of EVERY activity-local definition — fence entries AND inline
     * `[[x :: y]]` ones (EN-3), filled by the pre-pass. */
    readonly localKeys: Set<string>;
    /** Local bodies by termKey, for a reference resolved to a local definition
     * under a different name ([[slope]] beside a local "gradient"). */
    readonly localContent: Map<string, DefinitionBlock[]>;
    readonly references: GlossaryReference[];
    readonly seen: Set<string>;
    /** Every local definition, in document order — the shadow report. */
    readonly localDefinitions: { term: string; body: DefinitionBlock[] }[];
}
