// =============================================================================
// serialize.ts — Bridge between Tiptap JSON and ActivityDocument
// -----------------------------------------------------------------------------
// The only place in the codebase that translates between the two formats.
// The editor produces Tiptap JSON; the viewer and the server read
// ActivityDocument; serialize translates between them. Nothing on the student
// path imports anything Tiptap. (The editor's extensions DO import
// @activity/schema for constants and types; this comment said they never did,
// and named the renderer, deleted at S9 Drop 4.)
//
// Two directions:
//   tiptapToActivity — used at save / publish time
//   activityToTiptap — used when loading an existing activity into the editor
//
// Phase 1 scope: paragraph, heading, math_block, bullet_list, ordered_list
// (block-level) + text-with-marks, math_inline (inline-level). Stage 13.5
// adds fill_in_blank block plus blank inline tokens. Stage 13.5 Drop 2c
// extends blank serialization to include hint + mistakeFeedback.
//
// Inline alphabet split:
//   - tiptapInlineToActivity / activityInlineToTiptap: standard inline
//     (text + math_inline). Used by paragraph, heading.
//   - tiptapFillInBlankInlineToActivity / activityFillInBlankInlineToTiptap:
//     wider alphabet adding blank tokens. Used by fill_in_blank only.
//   This mirrors the schema's split (InlineNode vs FillInBlankInline) so
//   types narrow correctly at each call site — paragraph can't accidentally
//   carry a blank, and fill_in_blank's blanks are typed.
//
// IDs: ActivityDocument blocks have UUIDs; Tiptap doesn't. tiptapToActivity
// generates fresh UUIDs on every call (including for blanks). Structural
// identity is preserved across round trips, but the IDs themselves are not
// stable. Phase 4 collaboration will require stable IDs; that's a separate
// problem.
// =============================================================================

import { canonicalHttpsUrl } from '../editor/starterKitOptions';
import type {
    ActivityDocument,
    ActivityMeta,
    ReferencePanel,
    CalculatorTool,
    Block,
    BlockLabel,
    InlineNode,
    FillInBlankInline,
    BlankToken,
    Mark,
    DefinitionMark,
    DefinitionBlock,
    SimpleMarkType,
    Section,
    BulletListBlock,
    OrderedListBlock,
    ListItem,
    FillInBlankBlock,
    TableBlock,
    TableCell,
    TableColumnAlign,
    Row,
    Column,
    ImageBlock,
    MathBlock,
    MathPrompt,
    InlineMathNode,
    InteractiveGraphBlock,
    NumberLineBlock,
    DataPlotBlock,
    MultipleChoiceBlock,
    MultipleChoiceOption,
    MatchingBlock,
    MatchingItem,
    MatchingTarget,
    OrderingBlock,
    OrderingItem,
    LearningObjectivesBlock,
    WorkedExampleBlock,
    WorkedExampleChild,
    FadedWorkedExampleBlock,
    FadedWorkedExampleChild,
    SelfExplanationBlock,
    ShortAnswerBlock,
    PhotoResponseBlock,
    EssayBlock,
    GraphFigureBlock,
    ChartBlock,
    VideoBlock,
    GuideBlock,
    TeacherGuide,
} from '@activity/schema';
import {
    stampVideoStaleness,
    SectionDol,
    GUIDE_BLOCK_TYPES,
    // The runtime union, aliased because `Block` is already imported as a type
    // above. LABELED_BLOCK_TYPES is computed from its options — see below.
    Block as BlockSchema,
    GRAPH_FIGURE_CAPTION_MAX,
    CropRect,
    SIMPLE_MARK_TYPES,
    InlineNode as InlineNodeSchema,
    MathPrompt as MathPromptSchema,
    DefinitionBlock as DefinitionBlockSchema,
    upgradeDefinitionMark,
    WordCountHint,
    RubricCriterion,
    type Rubric,
    type CalloutBlock,
    type CalloutVariant,
    createInteractiveGraphBlock,
    createGraphFigureBlock,
    createNumberLineBlock,
    createDataPlotBlock,
    createMultipleChoiceOption,
    createMatchingItem,
    createMatchingTarget,
    type CorrespondenceBlock,
    type TargetColumn,
    createOrderingItem,
    ChoiceImage,
    ChoiceGraph,
} from '@activity/schema';
import { videoAttrsComplete, type VideoAttrs } from './videoFence';
import { stampDolRetake } from './dolRules';
import type { JSONContent } from '@tiptap/react';
import type { ChartAttrs } from './chartFence';
import { emptyPlaceholders } from '../editor/mathPromptSync';

// Canonical inline content (rich text + inline math) as the schema models it.
// Used for the rich popover fields — blank hint, mistake feedback, problem
// solution — which the editor stores as InlineNode[] and serialize sanitizes
// against the schema at save time (see sanitizeInlineNodes below). Re-exported
// from this bridge module so editor components can name the type without
// importing @activity/schema directly.
export type InlineNodes = InlineNode[];

// Simple (attribute-free) Tiptap marks the schema accepts. Tiptap marks not
// listed here (e.g. 'strike', 'link') are silently dropped. The 'definition'
// mark carries attributes and is handled separately in extractMarks.
const SUPPORTED_SIMPLE_MARKS: ReadonlySet<SimpleMarkType> = new Set(SIMPLE_MARK_TYPES);

// Attrs-stored rich inline content (choice text/feedback, solutions, blank
// hints, mistake feedback) is written by the nested mini-editors in canonical
// InlineNode[] form — but the attr itself is untyped JSON, so anything that
// writes attrs directly (an importer, a hand-crafted payload) can store the
// wrong shape, and downstream consumers (activityInlineToTiptap, the renderer)
// assume the canonical one. Sanitize with the real schema: validate each node,
// drop malformed entries, keep the rest (the ChoiceImage/ChoiceGraph posture).
// Parsing also fills the `marks` default, so entries that omitted it come out
// canonical rather than crashing `node.marks` consumers.
//
// Every drop is warned: before sanitize existed, a malformed shape failed the
// whole-document save gate loudly and the stored draft survived; a silent drop
// here would turn the same class of bug into invisible content loss on the
// next autosave.
function sanitizeInlineNodes(raw: unknown): InlineNode[] {
    if (!Array.isArray(raw)) return [];
    const nodes: InlineNode[] = [];
    for (const node of raw) {
        const parsed = InlineNodeSchema.safeParse(node);
        if (parsed.success) nodes.push(parsed.data);
        else {
            console.warn(
                '[serialize] Dropping malformed inline node:',
                JSON.stringify(node),
            );
        }
    }
    return nodes;
}

// Model A: read + validate a math node's `prompts` attr (untyped Tiptap JSON)
// into schema-valid MathPrompts, dropping malformed entries — mirrors
// sanitizeInlineNodes. Emitted only when non-empty (the caller gates), so a
// plain equation carries no `prompts` key (byte-identity; MA-D8).
function readMathPrompts(node: JSONContent): MathPrompt[] {
    const raw = node.attrs?.prompts;
    if (!Array.isArray(raw)) return [];
    const out: MathPrompt[] = [];
    for (const entry of raw) {
        const parsed = MathPromptSchema.safeParse(entry);
        if (!parsed.success) continue;
        // The retired 'exact-form' saves as 'form' (form-grading FG-8).
        out.push(
            parsed.data.equivalence === 'exact-form'
                ? { ...parsed.data, equivalence: 'form' }
                : parsed.data,
        );
    }
    return out;
}

// Mistake-feedback entries ({match, feedback, misconceptionId?}) for blanks and
// graph blocks share one drop rule: a non-string or empty match, or feedback
// that sanitizes away to nothing, makes the entry unusable — drop it, keep the
// rest. One helper so the two call sites can't drift. The optional
// misconceptionId is an opaque tag — carried when it is a non-empty string,
// dropped (entry kept) otherwise; the schema owns its length cap.
function sanitizeMistakeFeedback(
    raw: unknown,
): Array<{ match: string; feedback: InlineNode[]; misconceptionId?: string }> {
    if (!Array.isArray(raw)) return [];
    return (raw as unknown[]).flatMap((entry) => {
        if (!entry || typeof entry !== 'object') return [];
        const e = entry as {
            match?: unknown;
            feedback?: unknown;
            misconceptionId?: unknown;
        };
        if (typeof e.match !== 'string' || e.match.length === 0) return [];
        const feedback = sanitizeInlineNodes(e.feedback);
        const bound =
            typeof e.misconceptionId === 'string' && e.misconceptionId.length > 0;
        // Empty feedback used to make an entry unusable, so it was dropped. A
        // BOUND entry is still useful with no prose: `!21 :: mis.x` records the
        // misconception and shows the student the generic ✗, which is a legal
        // authored form. Dropping it here discarded the binding silently — the
        // exact data-loss shape this arc exists to end.
        if (feedback.length === 0 && !bound) return [];
        return [
            {
                match: e.match,
                feedback,
                ...(typeof e.misconceptionId === 'string' &&
                e.misconceptionId.length > 0
                    ? { misconceptionId: e.misconceptionId }
                    : {}),
            },
        ];
    });
}

// Same posture for definition-mark popover content, which is a DefinitionBlock
// sequence (docs/design/definition-rich-content.md) — the reference panel's
// content blocks minus columns, callout, and anything gradeable.
//
// `raw` is normalized through the SCHEMA's upgrade helper first, so a Tiptap
// attr still carrying the pre-block shape (an inline array, and/or the old
// separate `image` attr) is interpreted exactly as a stored document would be.
// That matters during an editor session opened before the migration, and it
// means there is one definition of what an old mark means, not two.
function sanitizeDefinitionContent(
    raw: unknown,
    rawImage: unknown,
): DefinitionBlock[] {
    const upgraded = upgradeDefinitionMark({
        type: 'definition',
        content: raw,
        ...(rawImage === undefined || rawImage === null
            ? {}
            : { image: rawImage }),
    });
    const blocks = (upgraded as { content?: unknown }).content;
    if (!Array.isArray(blocks)) return [];
    const out: DefinitionBlock[] = [];
    for (const block of blocks) {
        const parsed = DefinitionBlockSchema.safeParse(block);
        if (parsed.success) out.push(parsed.data);
        else {
            console.warn(
                '[serialize] Dropping malformed definition content block:',
                JSON.stringify(block),
            );
        }
    }
    return out;
}

// =============================================================================
// Tiptap → ActivityDocument
// =============================================================================

export function tiptapToActivity(
    tiptap: JSONContent,
    meta: ActivityMeta,
    referencePanel?: ReferencePanel,
    calculator?: CalculatorTool,
    teacherGuide?: TeacherGuide,
): ActivityDocument {
    if (tiptap.type !== 'doc') {
        throw new Error(
            `tiptapToActivity: expected root type 'doc', got '${tiptap.type}'`,
        );
    }

    const doc: ActivityDocument = {
        schemaVersion: 2,
        meta,
        sections: splitTiptapRowsIntoSections(tiptap.content ?? []),
    };
    stampVideoStaleness(doc.sections, meta);
    // A DoL's retake is re-decided from the page as it is now (GUI amendment
    // D-5, dol-retake.md): an edit that takes the seeded numbers out of the
    // primary item must not keep a retake that re-asks the same numbers.
    stampDolRetake(doc.sections);
    // The reference panel is authored on its own surface (Drop C) and carried
    // as separate state, NOT encoded in the main editor's Tiptap doc — so it
    // arrives here as an argument, not parsed out of `tiptap`. Pass it through
    // verbatim when present so a load→save cycle preserves it; omit it entirely
    // when absent (the schema field is .optional(), and documents without a
    // panel stay structurally identical). This is what closes the latent
    // drop-bug where any stored panel was discarded on the next save.
    if (referencePanel) doc.referencePanel = referencePanel;
    // Calculator config (an activity-level scaffold, parallel to referencePanel)
    // is likewise carried as separate editor state, not encoded in the Tiptap
    // doc. Pass through verbatim when present; omit when absent so documents
    // without a calculator stay structurally identical.
    if (calculator) doc.calculator = calculator;
    // The teacher guide (D50, teacher-guides.md) is the same kind of carried
    // state: authored in its own drawer editor, never in the main Tiptap doc.
    // Dropping this argument on any save path deletes the guide silently.
    if (teacherGuide) doc.teacherGuide = teacherGuide;
    return doc;
}

// Slice the editor's strict-grid tree into schema Sections. The editor tree IS
// the stored rows-of-columns model now (the strict-grid migration): doc =
// (sectionBreak | row)+, so every top-level node is either a section marker or a
// `row`. This is near-passthrough — a `sectionBreak` opens a new Section, every
// other node is a `row` mapped straight through by tiptapRowToActivity. (Row and
// Column construction lives HERE, in tiptapRowToActivity/tiptapColumnToActivity,
// which the shared block converters never touch — those also serve
// worked-example / faded / reference-panel children that are block+, not rows.)
// The old bare-block collapse (consecutive top-level blocks → one 1-col Row) is
// gone: the editor already carries the rows, so there is nothing to coalesce.
function splitTiptapRowsIntoSections(nodes: JSONContent[]): Section[] {
    const sections: Section[] = [];
    const startsWithBreak = nodes[0]?.type === 'sectionBreak';

    let current: Section = startsWithBreak
    ? sectionFromBreak(nodes[0]!)
    : { id: crypto.randomUUID(), isCheckpoint: false, rows: [] };

    for (let i = startsWithBreak ? 1 : 0; i < nodes.length; i++) {
        const node = nodes[i]!;
        if (node.type === 'sectionBreak') {
            sections.push(current);
            current = sectionFromBreak(node);
        } else if (node.type === 'row') {
            current.rows.push(tiptapRowToActivity(node));
        }
        // Any other top-level node is impossible under the strict-grid doc
        // schema (a leaf block only exists inside a column); ignore defensively.
    }

    sections.push(current);
    return sections;
}

function sectionFromBreak(node: JSONContent): Section {
    const rawTitle = node.attrs?.title as string | null | undefined;
    const section: Section = {
        id: crypto.randomUUID(),
        isCheckpoint: Boolean(node.attrs?.isCheckpoint),
        rows: [],
    };
    if (typeof rawTitle === 'string' && rawTitle.length > 0) {
        section.title = rawTitle;
    }
    // Stored only when on (no default in the schema): an absent key and
    // `false` mean the same thing, and writing `false` everywhere would change
    // every saved document.
    if (node.attrs?.pageBreak === true) section.pageBreak = true;
    // The DoL marker (D65): carried verbatim on the break. A PENDING marker
    // (the importer's `{ pending: true }`, left when a paste had no
    // `dol_skills:`) is stored as a DoL with no skills (ruling 2026-11-13), so
    // the teacher keeps it and publishing refuses it until a skill is picked —
    // it used to be dropped, publishing the section as a plain checkpoint.
    // (The batch importer refuses such a file before it gets here.)
    const rawDol = node.attrs?.dol as { pending?: unknown } | null | undefined;
    const dol = SectionDol.safeParse(
        rawDol && rawDol.pending === true ? { skills: [], retake: false } : rawDol,
    );
    if (dol.success) section.dol = dol.data;
    return section;
}

// The block types that carry a per-block `label` (numbering/label decouple).
// Both serialize directions attach/read the label centrally for exactly these.
//
// ⚠ DERIVED FROM THE SCHEMA, NOT HAND-MAINTAINED — and that change is the whole
// point (DX review D2, 2026-08-20). This was a literal set of eight names, read
// by BOTH save directions, with no test binding it to anything. Add `label` to
// a ninth block type and forget to type its name here and the failure is
// silent and maximally confusing: the settings drawer offers "Number on the
// page", the author picks "None", and the next autosave discards it. Every test
// stays green, and it surfaces as a worksheet printing a number on a question
// somebody deliberately unnumbered.
//
// That is the same defect shape that caused the viewer-numbering slice in the
// first place — the renderer's "any new numbered block type must join this
// list" was forgotten twice. A set the schema computes cannot be forgotten.
const LABELED_BLOCK_TYPES: ReadonlySet<string> = new Set(
    BlockSchema.def.options
        .filter((option) => 'label' in option.shape)
        .map((option) => option.shape.type.def.values[0] as string),
);

// Read a node's `label` attr into a schema BlockLabel, applying the same
// omit-when-default discipline as the block's other optional fields: auto (or an
// empty custom text) → undefined, so absent === auto and round-trip equality
// holds for the common numbered case.
function readLabelAttr(node: JSONContent): BlockLabel | undefined {
    const raw = node.attrs?.label as
        | { mode?: unknown; text?: unknown }
        | null
        | undefined;
    if (!raw || typeof raw.mode !== 'string') return undefined;
    if (raw.mode === 'none') return { mode: 'none' };
    if (raw.mode === 'custom') {
        const text = typeof raw.text === 'string' ? raw.text.trim() : '';
        if (text.length > 0) return { mode: 'custom', text };
    }
    return undefined; // auto / empty → omit
}

// Post-process: attach the label from the Tiptap node onto the parsed block, for
// labeled block types only (a paragraph has no label attr, so this is a no-op).
function applyLabelFromNode(block: Block, node: JSONContent): void {
    if (!LABELED_BLOCK_TYPES.has(block.type)) return;
    const label = readLabelAttr(node);
    if (label) (block as { label?: BlockLabel }).label = label;
}

// Post-process: write the block's label onto the Tiptap node's attrs, for labeled
// types only. Omit-when-absent (like the schema's optional-no-default `label`):
// a block with no label leaves the attr off, so display equations and untouched
// blocks round-trip byte-identically. The node's own default (null = auto) fills
// it in when Tiptap materializes the node.
function applyLabelToNode(block: Block, node: JSONContent): void {
    if (!LABELED_BLOCK_TYPES.has(block.type)) return;
    const label = (block as { label?: BlockLabel }).label;
    if (!label) return;
    if (!node.attrs) node.attrs = {};
    node.attrs.label = label;
}

export function tiptapBlockToActivity(node: JSONContent): Block | null {
    const block = tiptapBlockToActivityRaw(node);
    if (block) applyLabelFromNode(block, node);
    return block;
}

function tiptapBlockToActivityRaw(node: JSONContent): Block | null {
    switch (node.type) {
        case 'paragraph':
            return {
                id: crypto.randomUUID(),
                type: 'paragraph',
                content: tiptapInlineToActivity(node.content ?? []),
                ...alignOf(node),
            };

        case 'heading': {
            const raw = node.attrs?.level;
            const level = raw === 1 || raw === 2 || raw === 3 ? raw : 1;
            return {
                id: crypto.randomUUID(),
                type: 'heading',
                level,
                content: tiptapInlineToActivity(node.content ?? []),
                ...alignOf(node),
            };
        }

        case 'mathBlock': {
            // Model A: emit in-equation gaps only when present (optional-no-
            // default, so a plain equation stays byte-identical). See MA-D8. The
            // draft latex still embeds the answers (author-visible); EMPTY the
            // placeholders here so the published/student latex never carries them.
            const rawLatex = (node.attrs?.latex as string | undefined) ?? '';
            const prompts = readMathPrompts(node);
            const block: MathBlock = {
                id: crypto.randomUUID(),
                type: 'math_block',
                latex: prompts.length > 0 ? emptyPlaceholders(rawLatex) : rawLatex,
            };
            if (prompts.length > 0) block.prompts = prompts;
            // Worked-solution reveal (mirrors fill_in_blank): carry only when
            // non-empty so a plain equation round-trips byte-identically.
            const mathSolution = sanitizeInlineNodes(node.attrs?.solution);
            if (mathSolution.length > 0) block.solution = mathSolution;
            applySizingAttrs(block, node);
            return block;
        }

        case 'bulletList':
            return tiptapBulletListToActivity(node);

        case 'orderedList':
            return tiptapOrderedListToActivity(node);

        case 'interactiveGraph':
            return tiptapInteractiveGraphToActivity(node);
        case 'numberLine':
            return tiptapNumberLineToActivity(node);
        case 'dataPlot':
            return tiptapDataPlotToActivity(node);
        case 'multipleChoice':
            return tiptapMultipleChoiceToActivity(node);
        case 'matching':
            return tiptapMatchingToActivity(node);
        case 'correspondence':
            return tiptapCorrespondenceToActivity(node);
        case 'ordering':
            return tiptapOrderingToActivity(node);
        case 'fillInBlank':
            return tiptapFillInBlankToActivity(node);

        case 'learningObjectives':
            return tiptapLearningObjectivesToActivity(node);
        case 'workedExample':
            return tiptapWorkedExampleToActivity(node);
        case 'graphFigure':
            return tiptapGraphFigureToActivity(node);
        case 'chart':
            return tiptapChartToActivity(node);
        case 'video':
            return tiptapVideoToActivity(node);
        case 'fadedWorkedExample':
            return tiptapFadedWorkedExampleToActivity(node);
        case 'selfExplanation':
            return tiptapSelfExplanationToActivity(node);
        case 'shortAnswer':
            return tiptapShortAnswerToActivity(node);
        case 'essay':
            return tiptapEssayToActivity(node);
        case 'photoResponse':
            return tiptapPhotoResponseToActivity(node);

        case 'callout':
            return tiptapCalloutToActivity(node);

        case 'table':
            return tiptapTableToActivity(node);

        case 'image':
            return tiptapImageToActivity(node);

        default:
            console.warn(
                `[serialize] Skipping unsupported Tiptap block: ${node.type}`,
            );
            return null;
    }
}

// Coerce an untrusted `variant` attr to the schema enum; an unknown/absent value
// falls back to 'info' (mirrors the Callout node's own parseHTML coercion), so a
// hand-edited or stale attr never fails the whole-document parse.
function coerceCalloutVariant(raw: unknown): CalloutVariant {
    return raw === 'info' ||
        raw === 'warning' ||
        raw === 'success' ||
        raw === 'note'
        ? raw
        : 'info';
}

function tiptapCalloutToActivity(node: JSONContent): CalloutBlock {
    return {
        id: crypto.randomUUID(),
        type: 'callout',
        variant: coerceCalloutVariant(node.attrs?.variant),
        content: tiptapInlineToActivity(node.content ?? []),
    };
}

// The editor-mappable child block types a worked example may contain — mirrors
// the schema's WorkedExampleChild union and the WorkedExample node's content
// expression. Used to narrow tiptapBlockToActivity's Block|null result.
const WORKED_EXAMPLE_CHILD_TYPES = new Set<Block['type']>([
    'paragraph',
    'heading',
    'math_block',
    'image',
    'bullet_list',
    'ordered_list',
]);

function tiptapLearningObjectivesToActivity(
    node: JSONContent,
): LearningObjectivesBlock {
    return {
        id: crypto.randomUUID(),
        type: 'learning_objectives',
        title:
            (node.attrs?.title as string | undefined) ?? 'Learning objectives',
        // Each objective is one paragraph child; its inline run is the item.
        items: (node.content ?? [])
            .filter((n) => n.type === 'paragraph')
            .map((p) => tiptapInlineToActivity(p.content ?? [])),
    };
}

function tiptapWorkedExampleToActivity(node: JSONContent): WorkedExampleBlock {
    return {
        id: crypto.randomUUID(),
        type: 'worked_example',
        title: (node.attrs?.title as string | undefined) ?? 'Worked example',
        content: (node.content ?? [])
            .map(tiptapBlockToActivity)
            .filter(
                (b): b is WorkedExampleChild =>
                    b !== null && WORKED_EXAMPLE_CHILD_TYPES.has(b.type),
            ),
    };
}

// A faded worked example admits everything a worked example does, PLUS
// fill_in_blank (the faded steps). Mirrors the schema's FadedWorkedExampleChild
// union and the FadedWorkedExample node's content expression.
const FADED_WORKED_EXAMPLE_CHILD_TYPES = new Set<Block['type']>([
    ...WORKED_EXAMPLE_CHILD_TYPES,
    'fill_in_blank',
]);

function tiptapFadedWorkedExampleToActivity(
    node: JSONContent,
): FadedWorkedExampleBlock {
    return {
        id: crypto.randomUUID(),
        type: 'faded_worked_example',
        title: (node.attrs?.title as string | undefined) ?? 'Guided practice',
        // Absent (older docs) or any non-false value → labels on.
        showStepLabels: node.attrs?.showStepLabels !== false,
        content: (node.content ?? [])
            .map(tiptapBlockToActivity)
            .filter(
                (b): b is FadedWorkedExampleChild =>
                    b !== null && FADED_WORKED_EXAMPLE_CHILD_TYPES.has(b.type),
            ),
    };
}

function tiptapSelfExplanationToActivity(node: JSONContent): SelfExplanationBlock {
    const block: SelfExplanationBlock = {
        id: crypto.randomUUID(),
        type: 'self_explanation',
        prompt: tiptapInlineToActivity(node.content ?? []),
    };
    const placeholder = (node.attrs?.placeholder as string | undefined)?.trim();
    if (placeholder) block.placeholder = placeholder;
    return block;
}

// The two teacher-only answer fields short_answer and essay share (answer-key
// slice, ruling E2). Attrs-stored rich inline content, sanitized with the real
// schema exactly like every other attrs-stored InlineNode[] in this file.
//
// THIS FUNCTION IS THE TRAP THE ENG REVIEW PINNED (E5.1). The design pass's
// original premise died on precisely this seam: `problem` had no editor
// mapping, so an imported problem block was silently DELETED by the first
// autosave (the type left the schema 2026-11-27). Fields are lost the same way — an importer can write an `answer:`
// attr the fence tests happily assert on, and if serialize does not read it
// back, the teacher's answer key evaporates the first time the editor saves,
// with nothing anywhere going red. Both directions or neither; the round-trip
// tests in serialize.test.ts are what prove it.
//
// Omitted when empty rather than written as `[]`: the schema makes both fields
// optional, and an empty array would make "the author wrote no answer" and "the
// author wrote an answer that sanitized down to nothing" indistinguishable to
// the answer-key extractor's fallback chain.
function readAnswerFields(
    node: JSONContent,
): { answer?: InlineNode[]; solution?: InlineNode[] } {
    const answer = sanitizeInlineNodes(node.attrs?.answer);
    const solution = sanitizeInlineNodes(node.attrs?.solution);
    return {
        ...(answer.length > 0 ? { answer } : {}),
        ...(solution.length > 0 ? { solution } : {}),
    };
}

function tiptapShortAnswerToActivity(node: JSONContent): ShortAnswerBlock {
    const block: ShortAnswerBlock = {
        id: crypto.randomUUID(),
        type: 'short_answer',
        prompt: tiptapInlineToActivity(node.content ?? []),
        ...readAnswerFields(node),
        ...readAnswerSpace(node),
    };
    const placeholder = (node.attrs?.placeholder as string | undefined)?.trim();
    if (placeholder) block.placeholder = placeholder;
    const rubric = sanitizeRubric(node.attrs?.rubric);
    if (rubric) block.rubric = rubric;
    return block;
}

// photo_response (media submissions slice 2): short_answer's teacher-only
// fields, plus maxPhotos — written only when it is 2 or 3, so the default (1)
// serializes without the field.
function tiptapPhotoResponseToActivity(node: JSONContent): PhotoResponseBlock {
    const block: PhotoResponseBlock = {
        id: crypto.randomUUID(),
        type: 'photo_response',
        prompt: tiptapInlineToActivity(node.content ?? []),
        ...readAnswerFields(node),
        ...readAnswerSpace(node),
    };
    const max = node.attrs?.maxPhotos;
    if (max === 2 || max === 3) block.maxPhotos = max;
    const rubric = sanitizeRubric(node.attrs?.rubric);
    if (rubric) block.rubric = rubric;
    return block;
}

/** The printed box height (S2): carried only when set, so a block the teacher
 *  never sized serializes exactly as before. */
function readAnswerSpace(node: JSONContent): { workSpace?: number } {
    const raw = node.attrs?.workSpace;
    return typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 ? { workSpace: raw } : {};
}

// Attrs-stored rubric → schema shape. Sanitized PER CRITERION (not whole-rubric
// safeParse) so one half-built criterion — e.g. a label cleared mid-edit when an
// autosave fires — costs only that criterion, never the teacher's whole rubric.
// The rubric is dropped only when no valid criterion remains (the schema
// requires min 1).
function sanitizeRubric(raw: unknown): Rubric | undefined {
    if (!raw || typeof raw !== 'object') return undefined;
    const rawCriteria = (raw as { criteria?: unknown }).criteria;
    if (!Array.isArray(rawCriteria)) return undefined;
    const criteria = rawCriteria.flatMap((c) => {
        const parsed = RubricCriterion.safeParse(c);
        if (!parsed.success) {
            console.warn('[serialize] Dropping malformed rubric criterion:', c);
            return [];
        }
        return [parsed.data];
    });
    return criteria.length > 0 ? { criteria } : undefined;
}

function tiptapEssayToActivity(node: JSONContent): EssayBlock {
    const block: EssayBlock = {
        id: crypto.randomUUID(),
        type: 'essay',
        prompt: tiptapInlineToActivity(node.content ?? []),
        ...readAnswerFields(node),
        ...readAnswerSpace(node),
    };
    const placeholder = (node.attrs?.placeholder as string | undefined)?.trim();
    if (placeholder) block.placeholder = placeholder;
    // wordMin / wordMax → wordCountHint (only positive integers; omit an empty
    // hint). A schema safeParse drops an inverted range on publish.
    const min = numOrUndefined(node.attrs?.wordMin);
    const max = numOrUndefined(node.attrs?.wordMax);
    if (min !== undefined || max !== undefined) {
        const hint = WordCountHint.safeParse({
            ...(min !== undefined ? { min } : {}),
            ...(max !== undefined ? { max } : {}),
        });
        if (hint.success) block.wordCountHint = hint.data;
    }
    const rubric = sanitizeRubric(node.attrs?.rubric);
    if (rubric) block.rubric = rubric;
    return block;
}

function numOrUndefined(raw: unknown): number | undefined {
    return typeof raw === 'number' && Number.isInteger(raw) && raw > 0
        ? raw
        : undefined;
}

function tiptapImageToActivity(node: JSONContent): ImageBlock {
    // An empty src is the editor's UNFILLED PLACEHOLDER, and it is KEPT (UI
    // review G-2, option A, 2026-12-05) the way an empty blank is: the draft
    // holds the block the teacher made, the schema allows exactly '', and the
    // pre-publish check refuses it until it has a picture. (A non-empty but
    // malformed URL still fails the schema's URL check.)
    const src = (node.attrs?.src as string | undefined)?.trim() ?? '';

    const block: ImageBlock = {
        id: crypto.randomUUID(),
        type: 'image',
        src,
        alt: (node.attrs?.alt as string | undefined) ?? '',
    };

    // caption is optional — only carry it when non-empty so round-trip equality
    // holds for images without one.
    const rawCaption = node.attrs?.caption;
    if (typeof rawCaption === 'string' && rawCaption.trim().length > 0) {
        block.caption = rawCaption.trim();
    }

    applySizingAttrs(block, node);

    // Crop + srcAspect — stored BOTH-OR-NEITHER (docs/design/image-crop.md).
    // Carry them only when the crop is a valid in-bounds rect AND srcAspect is
    // positive; otherwise neither, so an uncropped image round-trips identically
    // (CR-INV-both). CropRect.safeParse enforces the x+w≤1 / y+h≤1 bounds.
    const crop = CropRect.safeParse(node.attrs?.crop);
    const rawSrcAspect = node.attrs?.srcAspect;
    if (crop.success && typeof rawSrcAspect === 'number' && rawSrcAspect > 0) {
        block.crop = crop.data;
        block.srcAspect = rawSrcAspect;
    }

    return block;
}

// Sizing fragment (width fraction + align) shared by the sizable blocks
// (image, math_block today). Omit-when-default both ways: width only in
// (0, 1], align only 'left'/'right' (absent = center) — so round-trip
// equality holds for unsized blocks and malformed attrs can't widen the
// schema's bounds.
function applySizingAttrs(
    block: { width?: number; align?: 'left' | 'center' | 'right' },
    node: JSONContent,
): void {
    const rawWidth = node.attrs?.width;
    if (typeof rawWidth === 'number' && rawWidth > 0 && rawWidth <= 1) {
        block.width = rawWidth;
    }
    const rawAlign = node.attrs?.align;
    if (rawAlign === 'left' || rawAlign === 'right') {
        block.align = rawAlign;
    }
}

function tiptapRowToActivity(node: JSONContent): Row {
    // Tri-state grid-lines override. The editor stores 'inherit' | 'on' | 'off'
    // in attrs.gridLines; anything unexpected (or absent) falls back to
    // 'inherit' so a malformed attr can't widen the schema enum.
    const rawGridLines = node.attrs?.gridLines;
    const gridLines =
        rawGridLines === 'on' || rawGridLines === 'off' ? rawGridLines : 'inherit';

    const columns = (node.content ?? [])
        .filter((c) => c.type === 'column')
        .map(tiptapColumnToActivity)
        // A column must hold at least one block (block+). Drop any that ended up
        // empty (every child unmappable) so the row still validates; if every
        // column dropped, seed one so Row.columns.min(1) holds.
        .filter((col) => col.blocks.length > 0);
    if (columns.length === 0) {
        columns.push({
            id: crypto.randomUUID(),
            blocks: [{ id: crypto.randomUUID(), type: 'paragraph', content: [] }],
        });
    }

    return { id: crypto.randomUUID(), gridLines, columns };
}

function tiptapColumnToActivity(node: JSONContent): Column {
    const column: Column = {
        id: crypto.randomUUID(),
        // Row/Column are not members of the Block union, so tiptapBlockToActivity
        // (which only knows leaf blocks) can never yield one here — the "columns
        // don't nest" invariant is now structural, not a filtered exclusion.
        blocks: (node.content ?? [])
        .map(tiptapBlockToActivity)
        .filter((b): b is Block => b !== null),
    };

    const rawWidth = node.attrs?.width;
    if (typeof rawWidth === 'number' && rawWidth > 0) {
        column.width = rawWidth;
    }

    // Reserved work-space floor (rem). Positive numbers only, same
    // omit-when-absent discipline as width.
    const rawMinHeight = node.attrs?.minHeight;
    if (typeof rawMinHeight === 'number' && rawMinHeight > 0) {
        column.minHeight = rawMinHeight;
    }

    return column;
}

function tiptapFillInBlankToActivity(node: JSONContent): FillInBlankBlock {
    const block: FillInBlankBlock = {
        id: crypto.randomUUID(),
        type: 'fill_in_blank',
        content: tiptapFillInBlankInlineToActivity(node.content ?? []),
        skills: Array.isArray(node.attrs?.skills)
        ? (node.attrs.skills as unknown[]).filter(
            (s): s is string => typeof s === 'string',
        )
        : [],
    };

    // solution is optional in the schema — stored as canonical InlineNode[] in
    // the Tiptap attrs (written by the nested mini-editor). Sanitize rather
    // than pass through. Only carry it when non-empty so the saved document
    // doesn't accrue a phantom empty key and round-trip equality holds for
    // problems without a solution.
    const solution = sanitizeInlineNodes(node.attrs?.solution);
    if (solution.length > 0) {
        block.solution = solution;
    }

    // workSpace is optional (absent = inherit the activity print default). Only
    // carry a non-negative number; null/absent leaves the key off so round-trip
    // equality holds for problems with no per-problem override.
    const rawWorkSpace = node.attrs?.workSpace;
    if (typeof rawWorkSpace === 'number' && rawWorkSpace >= 0) {
        block.workSpace = rawWorkSpace;
    }

    // The per-block `label` is attached centrally by applyLabelFromNode (the
    // dispatcher wrapper), shared by every labeled block type.
    return block;
}

function tiptapMultipleChoiceToActivity(node: JSONContent): MultipleChoiceBlock {
    const attrs = node.attrs ?? {};

    // Choices come through as the canonical schema shape (the NodeView writes
    // them that way). Sanitize each entry structurally; drop malformed ones.
    // The NodeView disables removal below two choices, but pad defensively so
    // a hand-crafted or damaged payload still yields a schema-valid block
    // instead of dropping the teacher's work at save time.
    const rawChoices = Array.isArray(attrs.choices) ? attrs.choices : [];
    const choices: MultipleChoiceOption[] = [];
    for (const raw of rawChoices as unknown[]) {
        if (!raw || typeof raw !== 'object') continue;
        const c = raw as {
            id?: unknown;
            content?: unknown;
            correct?: unknown;
            feedback?: unknown;
            misconceptionId?: unknown;
            image?: unknown;
            graph?: unknown;
        };
        const option: MultipleChoiceOption = {
            id:
                typeof c.id === 'string' && c.id.length > 0
                    ? c.id
                    : crypto.randomUUID(),
            content: sanitizeInlineNodes(c.content),
            correct: c.correct === true,
        };
        const feedback = sanitizeInlineNodes(c.feedback);
        if (feedback.length > 0) {
            option.feedback = feedback;
        }
        // Opaque misconception tag — carried only when it is a non-empty
        // string, so a choice that never bound one serializes without a
        // phantom key. The schema owns the length cap.
        // Opaque misconception tag — carried only when it is a non-empty
        // string, so a choice that never bound one serializes without a
        // phantom key. The schema owns the length cap.
        if (
            typeof c.misconceptionId === 'string' &&
            c.misconceptionId.length > 0
        ) {
            option.misconceptionId = c.misconceptionId;
        }
        // Optional figures: validate with the real schemas (same "drop
        // malformed, keep the rest" posture as the row-level sanitize) so a
        // half-authored figure never poisons the whole save.
        const image = ChoiceImage.safeParse(c.image);
        if (c.image !== undefined && image.success) option.image = image.data;
        const graph = ChoiceGraph.safeParse(c.graph);
        if (c.graph !== undefined && graph.success) option.graph = graph.data;
        choices.push(option);
    }
    while (choices.length < 2) {
        choices.push(createMultipleChoiceOption());
    }

    const block: MultipleChoiceBlock = {
        id: crypto.randomUUID(),
        type: 'multiple_choice',
        prompt: tiptapInlineToActivity(node.content ?? []),
        choices,
        multiSelect: attrs.multiSelect === true,
        // Omitted when off, so a question that never touched this setting
        // serializes exactly as it did before the flag existed (D17A).
        ...(attrs.lockChoiceOrder === true ? { lockChoiceOrder: true } : {}),
        skills: Array.isArray(attrs.skills)
            ? (attrs.skills as unknown[]).filter(
                  (s): s is string => typeof s === 'string',
              )
            : [],
    };

    // Optional fields — carried only when meaningful, same omit-when-absent
    // discipline as fill-in-blank.
    const solution = sanitizeInlineNodes(attrs.solution);
    if (solution.length > 0) {
        block.solution = solution;
    }
    // S3: the question's hint, only when there is one.
    const hint = sanitizeInlineNodes(attrs.hint);
    if (hint.length > 0) block.hint = hint;
    const rawWorkSpace = attrs.workSpace;
    if (typeof rawWorkSpace === 'number' && rawWorkSpace >= 0) {
        block.workSpace = rawWorkSpace;
    }

    return block;
}

// Shared row sanitizer for matching items/targets (the MC-choice pattern:
// sanitize structurally, validate figures with the real Zod schemas, drop
// malformed pieces, keep the rest).
function sanitizeMatchSides(raw: unknown): Array<MatchingItem | MatchingTarget> {
    const sides: Array<MatchingItem | MatchingTarget> = [];
    if (!Array.isArray(raw)) return sides;
    for (const entry of raw as unknown[]) {
        if (!entry || typeof entry !== 'object') continue;
        const s = entry as {
            id?: unknown;
            content?: unknown;
            image?: unknown;
            graph?: unknown;
        };
        const side: MatchingItem = {
            id:
                typeof s.id === 'string' && s.id.length > 0
                    ? s.id
                    : crypto.randomUUID(),
            content: sanitizeInlineNodes(s.content),
        };
        const image = ChoiceImage.safeParse(s.image);
        if (s.image !== undefined && image.success) side.image = image.data;
        const graph = ChoiceGraph.safeParse(s.graph);
        if (s.graph !== undefined && graph.success) side.graph = graph.data;
        sides.push(side);
    }
    return sides;
}

function tiptapMatchingToActivity(node: JSONContent): MatchingBlock {
    const attrs = node.attrs ?? {};

    // Items/targets come through as the canonical schema shape (the NodeView
    // writes them that way); pad defensively to the schema minimum so a
    // damaged payload still yields a valid block instead of dropping the
    // teacher's work at save time (the MC pattern).
    const items = sanitizeMatchSides(attrs.items);
    while (items.length < 2) items.push(createMatchingItem());
    const targets = sanitizeMatchSides(attrs.targets);
    while (targets.length < 2) targets.push(createMatchingTarget());

    // Key: keep only entries whose item AND target actually exist (the
    // NodeView enforces this live — this is the save-boundary backstop).
    const itemIds = new Set(items.map((i) => i.id));
    const targetIds = new Set(targets.map((t) => t.id));
    const key: Record<string, string> = {};
    const rawKey =
        attrs.key && typeof attrs.key === 'object' && !Array.isArray(attrs.key)
            ? (attrs.key as Record<string, unknown>)
            : {};
    for (const item of items) {
        const t = rawKey[item.id];
        if (typeof t !== 'string' || !targetIds.has(t)) continue;
        if (!itemIds.has(item.id)) continue;
        key[item.id] = t;
    }

    const block: MatchingBlock = {
        id: crypto.randomUUID(),
        type: 'matching',
        prompt: tiptapInlineToActivity(node.content ?? []),
        items,
        targets,
        key,
        skills: Array.isArray(attrs.skills)
            ? (attrs.skills as unknown[]).filter(
                  (s): s is string => typeof s === 'string',
              )
            : [],
    };

    const solution = sanitizeInlineNodes(attrs.solution);
    if (solution.length > 0) {
        block.solution = solution;
    }
    // S3: the question's hint, only when there is one.
    const hint = sanitizeInlineNodes(attrs.hint);
    if (hint.length > 0) block.hint = hint;
    const rawWorkSpace = attrs.workSpace;
    if (typeof rawWorkSpace === 'number' && rawWorkSpace >= 0) {
        block.workSpace = rawWorkSpace;
    }

    return block;
}

function tiptapCorrespondenceToActivity(node: JSONContent): CorrespondenceBlock {
    const attrs = node.attrs ?? {};

    const items = sanitizeMatchSides(attrs.items);
    while (items.length < 2) items.push(createMatchingItem());

    // Target columns: sanitize each column's shell + its cards; pad to the
    // schema minimums (2 columns of 2 cards) so a damaged payload still saves.
    const rawColumns = Array.isArray(attrs.targetColumns)
        ? (attrs.targetColumns as unknown[])
        : [];
    const targetColumns: TargetColumn[] = [];
    for (const raw of rawColumns) {
        if (!raw || typeof raw !== 'object') continue;
        if (targetColumns.length >= 3) break; // schema max
        const c = raw as { id?: unknown; header?: unknown; targets?: unknown };
        const targets = sanitizeMatchSides(c.targets);
        while (targets.length < 2) targets.push(createMatchingTarget());
        targetColumns.push({
            id:
                typeof c.id === 'string' && c.id.length > 0
                    ? c.id
                    : crypto.randomUUID(),
            header: sanitizeInlineNodes(c.header),
            targets,
        });
    }
    while (targetColumns.length < 2) {
        targetColumns.push({
            id: crypto.randomUUID(),
            header: [],
            targets: [createMatchingTarget(), createMatchingTarget()],
        });
    }

    // Key: keep only cells whose item, column AND target all exist (the
    // save-boundary backstop, matching's pattern per axis).
    const itemIds = new Set(items.map((i) => i.id));
    const key: Record<string, Record<string, string>> = {};
    const rawKey =
        attrs.key && typeof attrs.key === 'object' && !Array.isArray(attrs.key)
            ? (attrs.key as Record<string, unknown>)
            : {};
    for (const item of items) {
        const rawRow = rawKey[item.id];
        if (!rawRow || typeof rawRow !== 'object' || Array.isArray(rawRow)) {
            continue;
        }
        const row: Record<string, string> = {};
        for (const column of targetColumns) {
            const t = (rawRow as Record<string, unknown>)[column.id];
            if (
                typeof t === 'string' &&
                column.targets.some((target: { id: string }) => target.id === t) &&
                itemIds.has(item.id)
            ) {
                row[column.id] = t;
            }
        }
        if (Object.keys(row).length > 0) key[item.id] = row;
    }

    const block: CorrespondenceBlock = {
        id: crypto.randomUUID(),
        type: 'correspondence',
        prompt: tiptapInlineToActivity(node.content ?? []),
        items,
        targetColumns,
        key,
        skills: Array.isArray(attrs.skills)
            ? (attrs.skills as unknown[]).filter(
                  (s): s is string => typeof s === 'string',
              )
            : [],
    };

    const solution = sanitizeInlineNodes(attrs.solution);
    if (solution.length > 0) {
        block.solution = solution;
    }
    const rawWorkSpace = attrs.workSpace;
    if (typeof rawWorkSpace === 'number' && rawWorkSpace >= 0) {
        block.workSpace = rawWorkSpace;
    }

    return block;
}

function tiptapOrderingToActivity(node: JSONContent): OrderingBlock {
    const attrs = node.attrs ?? {};

    const rawItems = Array.isArray(attrs.items) ? attrs.items : [];
    const items: OrderingItem[] = [];
    for (const raw of rawItems as unknown[]) {
        if (!raw || typeof raw !== 'object') continue;
        const i = raw as { id?: unknown; content?: unknown };
        items.push({
            id:
                typeof i.id === 'string' && i.id.length > 0
                    ? i.id
                    : crypto.randomUUID(),
            content: sanitizeInlineNodes(i.content),
        });
    }
    while (items.length < 2) items.push(createOrderingItem());

    const block: OrderingBlock = {
        id: crypto.randomUUID(),
        type: 'ordering',
        prompt: tiptapInlineToActivity(node.content ?? []),
        items,
        skills: Array.isArray(attrs.skills)
            ? (attrs.skills as unknown[]).filter(
                  (s): s is string => typeof s === 'string',
              )
            : [],
    };

    const solution = sanitizeInlineNodes(attrs.solution);
    if (solution.length > 0) {
        block.solution = solution;
    }
    // S3: the question's hint, only when there is one.
    const hint = sanitizeInlineNodes(attrs.hint);
    if (hint.length > 0) block.hint = hint;
    const rawWorkSpace = attrs.workSpace;
    if (typeof rawWorkSpace === 'number' && rawWorkSpace >= 0) {
        block.workSpace = rawWorkSpace;
    }

    return block;
}

function tiptapInteractiveGraphToActivity(node: JSONContent): InteractiveGraphBlock {
    const attrs = node.attrs ?? {};
    const fresh = createInteractiveGraphBlock();
    const block: InteractiveGraphBlock = {
        id: crypto.randomUUID(),
        type: 'interactive_graph',
        // The prompt is the node's editable inline content (text + inline math).
        prompt: tiptapInlineToActivity(node.content ?? []),
        // axisConfig / interaction always come populated from the node's attr
        // defaults; fall back to the factory shape if a hand-crafted payload
        // dropped them. The schema Zod-validates on the save boundary.
        axisConfig: (attrs.axisConfig as InteractiveGraphBlock['axisConfig']) ?? fresh.axisConfig,
        interaction: (attrs.interaction as InteractiveGraphBlock['interaction']) ?? fresh.interaction,
        allowNoSolution: Boolean(attrs.allowNoSolution),
        noSolutionCorrect: Boolean(attrs.noSolutionCorrect),
        // Built-in mistake classifiers default ON (absent attr = true).
        builtinFeedback: attrs.builtinFeedback !== false,
        mistakeFeedback: sanitizeMistakeFeedback(attrs.mistakeFeedback),
        skills: Array.isArray(attrs.skills)
            ? (attrs.skills as unknown[]).filter((s): s is string => typeof s === 'string')
            : [],
        // Graded stimuli. The batch importer converts through THIS function,
        // so a field not copied here never reaches a document.
        stimulus: Array.isArray(attrs.stimulus)
            ? (attrs.stimulus as InteractiveGraphBlock['stimulus'])
            : [],
    };
    // The description belongs to a shown figure: the stimulus of a graded
    // graph, or the whole board of a show-only one. With neither, a kept
    // description would still be announced ("The graph shows: …").
    if (
        typeof attrs.stimulusAlt === 'string' &&
        attrs.stimulusAlt.trim() !== '' &&
        (block.stimulus.length > 0 || block.interaction.type === 'display')
    ) {
        block.stimulusAlt = attrs.stimulusAlt;
    }
    // Optional solution — carry only when non-empty so round-trip equality holds
    // for graphs without one (same pattern as fill-in-blank).
    const solution = sanitizeInlineNodes(attrs.solution);
    if (solution.length > 0) {
        block.solution = solution;
    }
    applySizingAttrs(block, node);
    return block;
}

// Static graph figure (reference-panel content). Axis + drawables ride as
// structured attrs, factory fallback for hand-crafted payloads that dropped
// them — the schema Zod-validates on the save boundary, same posture as
// interactive_graph.
function tiptapGraphFigureToActivity(node: JSONContent): GraphFigureBlock {
    const attrs = node.attrs ?? {};
    const fresh = createGraphFigureBlock();
    const block: GraphFigureBlock = {
        id: crypto.randomUUID(),
        type: 'graph_figure',
        axis: (attrs.axis as GraphFigureBlock['axis']) ?? fresh.axis,
        drawables: Array.isArray(attrs.drawables)
            ? (attrs.drawables as GraphFigureBlock['drawables'])
            : [],
        // Y7 geometry (ER-1). The batch importer converts through THIS
        // function, so a field not copied here never reaches a document.
        // plane: only an explicit false turns it off; toScale: only an
        // explicit true turns it on; alt only when non-empty.
        plane: attrs.plane !== false,
        toScale: attrs.toScale === true,
    };
    if (typeof attrs.alt === 'string' && attrs.alt.trim() !== '') block.alt = attrs.alt;
    // Trimmed and capped here as well as at import: the schema refuses a
    // caption over the limit, and a refused block takes the document's save.
    if (typeof attrs.caption === 'string' && attrs.caption.trim() !== '') {
        block.caption = attrs.caption.trim().slice(0, GRAPH_FIGURE_CAPTION_MAX);
    }
    applySizingAttrs(block, node);
    return block;
}

// Static statistics chart (Y7 charts). The node carries ONE `data` attr — the
// ChartAttrs the ```chart fence parses to — so this copies it field by field
// into the block. A node with no usable data (a hand-crafted payload) is
// dropped rather than stored: the schema would refuse it at the save boundary
// and take the whole document's save with it.
function tiptapVideoToActivity(node: JSONContent): VideoBlock | null {
    const data = (node.attrs?.data ?? null) as Partial<VideoAttrs> | null;
    // An unfinished card (the editor's form, mid-fill) is dropped: the card says so.
    if (!videoAttrsComplete(data)) return null;
    return {
        id: crypto.randomUUID(),
        type: 'video',
        title: data.title,
        url: data.url,
        ...(data.captions ? { captions: data.captions } : {}),
        ...(data.recordedAgainst ? { recordedAgainst: data.recordedAgainst } : {}),
        pauses: data.pauses.map((pause) => ({ ...pause })),
        // Replaced by stampVideoStaleness once the whole section exists.
        stale: true,
        ...(data.display ? { display: data.display } : {}),
    };
}

function tiptapChartToActivity(node: JSONContent): ChartBlock | null {
    const data = (node.attrs?.data ?? null) as Partial<ChartAttrs> | null;
    if (!data || !Array.isArray(data.categories) || !Array.isArray(data.series)) return null;
    if (data.categories.length === 0 || data.series.length === 0) return null;
    const block: ChartBlock = {
        id: crypto.randomUUID(),
        type: 'chart',
        chart: data.chart ?? 'bar',
        categories: [...data.categories],
        series: data.series.map((s) => ({
            ...(s.name ? { name: s.name } : {}),
            values: [...s.values],
        })),
    };
    if (data.title) block.title = data.title;
    if (data.xLabel) block.xLabel = data.xLabel;
    if (data.yLabel) block.yLabel = data.yLabel;
    if (data.alt) block.alt = data.alt;
    if (typeof data.yMax === 'number') block.yMax = data.yMax;
    if (typeof data.yStep === 'number') block.yStep = data.yStep;
    applySizingAttrs(block, node);
    return block;
}

function tiptapNumberLineToActivity(node: JSONContent): NumberLineBlock {
    const attrs = node.attrs ?? {};
    const fresh = createNumberLineBlock();
    const block: NumberLineBlock = {
        id: crypto.randomUUID(),
        type: 'number_line',
        // The prompt is the node's editable inline content (text + inline math).
        prompt: tiptapInlineToActivity(node.content ?? []),
        // config / interaction come populated from the node's attr defaults; fall
        // back to the factory shape if a hand-crafted payload dropped them. The
        // schema Zod-validates on the save boundary.
        config: (attrs.config as NumberLineBlock['config']) ?? fresh.config,
        interaction: (attrs.interaction as NumberLineBlock['interaction']) ?? fresh.interaction,
        skills: Array.isArray(attrs.skills)
            ? (attrs.skills as unknown[]).filter((s): s is string => typeof s === 'string')
            : [],
    };
    // Optional solution — carry only when non-empty so round-trip equality holds
    // for number lines without one (same pattern as the graph block).
    const solution = sanitizeInlineNodes(attrs.solution);
    if (solution.length > 0) {
        block.solution = solution;
    }
    applySizingAttrs(block, node);
    return block;
}

function tiptapDataPlotToActivity(node: JSONContent): DataPlotBlock {
    const attrs = node.attrs ?? {};
    const fresh = createDataPlotBlock();
    const block: DataPlotBlock = {
        id: crypto.randomUUID(),
        type: 'data_plot',
        // The prompt is the node's editable inline content (caption for display).
        prompt: tiptapInlineToActivity(node.content ?? []),
        data: Array.isArray(attrs.data)
            ? (attrs.data as unknown[]).filter((n): n is number => typeof n === 'number')
            : fresh.data,
        config: (attrs.config as DataPlotBlock['config']) ?? fresh.config,
        interaction: (attrs.interaction as DataPlotBlock['interaction']) ?? fresh.interaction,
        // Seeded dataset reference (R4) — optional, additive; absent means a
        // literal dataset exactly as before.
        ...(typeof attrs.dataVar === 'string' && attrs.dataVar.length > 0
            ? { dataVar: attrs.dataVar }
            : {}),
        skills: Array.isArray(attrs.skills)
            ? (attrs.skills as unknown[]).filter((s): s is string => typeof s === 'string')
            : [],
    };
    // A parse that yielded no numbers falls back to the factory dataset so the
    // schema's `data` min-length invariant always holds.
    if (block.data.length === 0) block.data = fresh.data;
    const solution = sanitizeInlineNodes(attrs.solution);
    if (solution.length > 0) {
        block.solution = solution;
    }
    applySizingAttrs(block, node);
    return block;
}

function tiptapBulletListToActivity(node: JSONContent): BulletListBlock {
    return {
        id: crypto.randomUUID(),
        type: 'bullet_list',
        items: (node.content ?? [])
        .map(tiptapListItemToActivity)
        .filter((i): i is ListItem => i !== null),
    };
}

function tiptapOrderedListToActivity(node: JSONContent): OrderedListBlock {
    return {
        id: crypto.randomUUID(),
        type: 'ordered_list',
        items: (node.content ?? [])
        .map(tiptapListItemToActivity)
        .filter((i): i is ListItem => i !== null),
    };
}

function tiptapListItemToActivity(node: JSONContent): ListItem | null {
    if (node.type !== 'listItem') {
        console.warn(`[serialize] Unexpected node inside list: ${node.type}`);
        return null;
    }

    const item: ListItem = {
        id: crypto.randomUUID(),
        content: [],
    };
    const children: Array<BulletListBlock | OrderedListBlock> = [];
    let paragraphSeen = false;

    for (const child of node.content ?? []) {
        if (child.type === 'paragraph') {
            if (!paragraphSeen) {
                item.content = tiptapInlineToActivity(child.content ?? []);
                paragraphSeen = true;
            }
        } else if (child.type === 'bulletList') {
            children.push(tiptapBulletListToActivity(child));
        } else if (child.type === 'orderedList') {
            children.push(tiptapOrderedListToActivity(child));
        }
    }

    if (children.length > 0) item.children = children;
    return item;
}

export function tiptapInlineToActivity(content: JSONContent[]): InlineNode[] {
    return content
    .map(tiptapInlineNodeToActivity)
    .filter((n): n is InlineNode => n !== null);
}

function tiptapInlineNodeToActivity(node: JSONContent): InlineNode | null {
    switch (node.type) {
        case 'text':
            return {
                type: 'text',
                text: node.text ?? '',
                marks: extractMarks(node.marks),
            };

        case 'mathInline': {
            const rawLatex = (node.attrs?.latex as string | undefined) ?? '';
            const prompts = readMathPrompts(node);
            const inlineMath: InlineMathNode = {
                type: 'math_inline',
                latex: prompts.length > 0 ? emptyPlaceholders(rawLatex) : rawLatex,
            };
            if (prompts.length > 0) inlineMath.prompts = prompts;
            return inlineMath;
        }

        case 'hardBreak':
            return { type: 'hard_break' };

        default:
            console.warn(
                `[serialize] Skipping unsupported Tiptap inline: ${node.type}`,
            );
            return null;
    }
}

function tiptapFillInBlankInlineToActivity(
    content: JSONContent[],
): FillInBlankInline[] {
    return content
    .map(tiptapFillInBlankInlineNodeToActivity)
    .filter((n): n is FillInBlankInline => n !== null);
}

function tiptapFillInBlankInlineNodeToActivity(
    node: JSONContent,
): FillInBlankInline | null {
    if (node.type === 'blank') {
        return tiptapBlankToActivity(node);
    }
    return tiptapInlineNodeToActivity(node);
}

function tiptapBlankToActivity(node: JSONContent): BlankToken | null {
    // An empty answer is KEPT (UI review G-2): the draft holds the blank the
    // teacher made, and the pre-publish check refuses it until it has one.
    const answer = (node.attrs?.answer as string | undefined) ?? '';

    const acceptableRaw = node.attrs?.acceptableAnswers;
    const acceptableAnswers = Array.isArray(acceptableRaw)
    ? acceptableRaw.filter((v): v is string => typeof v === 'string')
    : [];

    const rawId = node.attrs?.id;
    const id =
    typeof rawId === 'string' && rawId.length > 0
    ? rawId
    : crypto.randomUUID();

    // Build the BlankToken with required + optional fields. hint and
    // mistakeFeedback are optional in the schema — only include them when
    // non-empty so the saved document doesn't carry phantom undefined keys
    // and round-trip equality is preserved for blanks without those fields.
    const result: BlankToken = {
        type: 'blank',
        id,
        answer,
        acceptableAnswers,
        // Order-independent grouping flag. Authored via the blank's NodeView;
        // absent/falsy attr → false (the common, ungrouped case).
        interchangeableWithPrevious:
            node.attrs?.interchangeableWithPrevious === true,
    };

    // "Match case" (S1): a TEXT blank only, and only when on, so every other
    // blank serializes without a phantom key.
    if (
        node.attrs?.caseSensitive === true &&
        node.attrs?.answerType !== 'numeric' &&
        node.attrs?.answerType !== 'math'
    ) {
        result.caseSensitive = true;
    }

    // Numeric answer mode: carried only when set so text blanks (the common
    // case, and every pre-existing document) serialize without phantom keys.
    // Tolerance rides only with numeric — a stray tolerance on a text blank
    // is meaningless and is dropped here.
    if (node.attrs?.answerType === 'numeric') {
        result.answerType = 'numeric';
        const rawTolerance = node.attrs?.tolerance;
        if (
            typeof rawTolerance === 'number' &&
            isFinite(rawTolerance) &&
            rawTolerance >= 0
        ) {
            result.tolerance = rawTolerance;
        }
        // Unit-bearing blank: numeric-only, carried only when set (like
        // tolerance) so pre-existing blanks serialize without phantom keys.
        const rawUnit = node.attrs?.unit;
        if (typeof rawUnit === 'string' && rawUnit.length > 0) {
            result.unit = rawUnit;
            const rawAlts = node.attrs?.acceptableUnits;
            if (Array.isArray(rawAlts)) {
                const alts = rawAlts.filter(
                    (u): u is string => typeof u === 'string' && u.length > 0,
                );
                if (alts.length > 0) result.acceptableUnits = alts;
            }
        }
    } else if (node.attrs?.answerType === 'math') {
        // Math answer mode (Model B): expression-equivalence grading. Tolerance
        // and equivalence ride only when set — value-mode is the default and
        // serializes as an absent field.
        result.answerType = 'math';
        const rawTolerance = node.attrs?.tolerance;
        if (
            typeof rawTolerance === 'number' &&
            isFinite(rawTolerance) &&
            rawTolerance >= 0
        ) {
            result.tolerance = rawTolerance;
        }
        // 'form' ({{===…}}, D60). The retired 'exact-form' (an old draft's
        // attr) is saved as 'form' — FG-8, widening-only.
        if (
            node.attrs?.equivalence === 'form' ||
            node.attrs?.equivalence === 'exact-form'
        ) {
            result.equivalence = 'form';
        }
    }

    // hint and each mistakeFeedback entry's feedback are stored as canonical
    // InlineNode[] in the Tiptap attrs (the nested mini-editor writes them in
    // that form); sanitize rather than pass through. Only carry them when
    // non-empty so round-trip equality holds for blanks without them.
    const hint = sanitizeInlineNodes(node.attrs?.hint);
    if (hint.length > 0) {
        result.hint = hint;
    }

    const cleaned = sanitizeMistakeFeedback(node.attrs?.mistakeFeedback);
    if (cleaned.length > 0) {
        result.mistakeFeedback = cleaned;
    }

    return result;
}

/** S6-a: a paragraph's or heading's alignment, only when not left. */
function alignOf(node: JSONContent): { align?: 'center' | 'right' } {
    const a = node.attrs?.textAlign;
    return a === 'center' || a === 'right' ? { align: a } : {};
}

function extractMarks(
    marks?: Array<{ type: string; attrs?: Record<string, unknown> | null }>,
): Mark[] {
    if (!marks) return [];
    const out: Mark[] = [];
    for (const m of marks) {
        if (m.type === 'definition') {
            // Attribute-carrying mark. `content` is a canonical
            // DefinitionBlock[] (the definition dialog writes it that way);
            // sanitize rather than pass through. A pre-migration attr shape —
            // inline content and/or a separate `image` — is normalized by the
            // same schema helper stored documents go through (D7: the image
            // became a trailing image block). Keep the mark only if it carries
            // content. glossaryKey (a course-glossary entry id, set by the batch
            // importer — docs/design/glossary.md R9) is carried if set.
            const content = sanitizeDefinitionContent(
                m.attrs?.content,
                m.attrs?.image,
            );
            if (content.length === 0) continue;
            const mark: DefinitionMark = { type: 'definition', content };
            const glossaryKey = m.attrs?.glossaryKey;
            if (typeof glossaryKey === 'string' && glossaryKey.length > 0) {
                mark.glossaryKey = glossaryKey;
            }
            out.push(mark);
        } else if (m.type === 'link') {
            // S7: https only — anything else keeps its text and loses the link.
            const href = canonicalHttpsUrl(m.attrs?.href);
            if (href) out.push({ type: 'link', href });
        } else if (SUPPORTED_SIMPLE_MARKS.has(m.type as SimpleMarkType)) {
            out.push({ type: m.type } as Mark);
        }
    }
    return out;
}

// =============================================================================
// ActivityDocument → Tiptap
// =============================================================================

export function activityToTiptap(doc: ActivityDocument): JSONContent {
    return {
        type: 'doc',
        content: emitSectionsAsTiptapBlocks(doc.sections),
    };
}

function emitSectionsAsTiptapBlocks(sections: Section[]): JSONContent[] {
    const out: JSONContent[] = [];

    sections.forEach((section, index) => {
        const hasMetadata =
        (section.title !== undefined && section.title !== '') ||
        section.isCheckpoint ||
        section.pageBreak === true ||
        section.dol !== undefined;
        const isFirst = index === 0;
        if (!isFirst || hasMetadata) {
            out.push(sectionBreakNode(section));
        }
        for (const row of section.rows) {
            // Strict grid: every Row emits a `row` node (1-col stack rows AND
            // multi-col regions alike). The old 1-col unwrap-to-bare-blocks is
            // gone — the editor tree carries the rows directly, so the stored
            // shape round-trips verbatim.
            out.push(activityRowToTiptap(row));
        }
    });

    return out;
}

function sectionBreakNode(section: Section): JSONContent {
    return {
        type: 'sectionBreak',
        attrs: {
            title: section.title ?? null,
            isCheckpoint: section.isCheckpoint,
            ...(section.pageBreak ? { pageBreak: true } : {}),
            ...(section.dol ? { dol: section.dol } : {}),
        },
    };
}

function activityBlockToTiptap(block: Block): JSONContent | null {
    const node = activityBlockToTiptapRaw(block);
    if (node) applyLabelToNode(block, node);
    return node;
}

function activityBlockToTiptapRaw(block: Block): JSONContent | null {
    switch (block.type) {
        case 'paragraph':
            return {
                type: 'paragraph',
                ...(block.align ? { attrs: { textAlign: block.align } } : {}),
                content: activityInlineToTiptap(block.content),
            };

        case 'heading':
            return {
                type: 'heading',
                attrs: { level: block.level, ...(block.align ? { textAlign: block.align } : {}) },
                content: activityInlineToTiptap(block.content),
            };

        case 'math_block':
            return {
                type: 'mathBlock',
                attrs: {
                    latex: block.latex,
                    // Model A: only when present, so a plain equation's attrs are
                    // unchanged (the attr defaults to []).
                    ...(block.prompts && block.prompts.length > 0
                        ? { prompts: block.prompts }
                        : {}),
                    // Worked solution — omit-when-absent so display equations and
                    // untouched blocks round-trip byte-identically.
                    ...(block.solution && block.solution.length > 0
                        ? { solution: block.solution }
                        : {}),
                    ...sizingTiptapAttrs(block),
                },
            };

        case 'bullet_list':
            return activityBulletListToTiptap(block);

        case 'ordered_list':
            return activityOrderedListToTiptap(block);

        case 'fill_in_blank':
            return activityFillInBlankToTiptap(block);

        case 'learning_objectives':
            return activityLearningObjectivesToTiptap(block);

        case 'worked_example':
            return activityWorkedExampleToTiptap(block);

        case 'graph_figure':
            return {
                type: 'graphFigure',
                attrs: {
                    id: block.id,
                    axis: block.axis,
                    drawables: block.drawables,
                    // ER-1: the reverse of tiptapGraphFigureToActivity.
                    plane: block.plane !== false,
                    toScale: block.toScale === true,
                    ...(block.alt ? { alt: block.alt } : {}),
                    ...(block.caption ? { caption: block.caption } : {}),
                    ...sizingTiptapAttrs(block),
                },
            };

        case 'video': {
            const data: VideoAttrs = {
                title: block.title,
                url: block.url ?? '',
                ...(block.captions ? { captions: block.captions } : {}),
                ...(block.recordedAgainst ? { recordedAgainst: block.recordedAgainst } : {}),
                pauses: block.pauses.map((pause) => ({ ...pause })),
                stale: block.stale,
                ...(block.display ? { display: block.display } : {}),
            };
            return { type: 'video', attrs: { id: block.id, data } };
        }

        case 'chart': {
            // The reverse of tiptapChartToActivity.
            const data: ChartAttrs = {
                chart: block.chart,
                ...(block.title ? { title: block.title } : {}),
                ...(block.xLabel ? { xLabel: block.xLabel } : {}),
                ...(block.yLabel ? { yLabel: block.yLabel } : {}),
                ...(block.alt ? { alt: block.alt } : {}),
                categories: [...block.categories],
                series: block.series.map((s) => ({
                    ...(s.name ? { name: s.name } : {}),
                    values: [...s.values],
                })),
                ...(block.yMax !== undefined ? { yMax: block.yMax } : {}),
                ...(block.yStep !== undefined ? { yStep: block.yStep } : {}),
            };
            return { type: 'chart', attrs: { id: block.id, data, ...sizingTiptapAttrs(block) } };
        }

        case 'faded_worked_example':
            return activityFadedWorkedExampleToTiptap(block);

        case 'self_explanation':
            return {
                type: 'selfExplanation',
                attrs: {
                    id: block.id,
                    placeholder: block.placeholder ?? '',
                },
                content: activityInlineToTiptap(block.prompt),
            };

        // `answer` / `solution` ride as attrs in CANONICAL InlineNode[] form
        // (not converted to Tiptap inline shape) because nothing in the editor
        // edits them — E10 ships read-only display — and readAnswerFields reads
        // the same shape straight back. Converting them would introduce a
        // lossy leg for no gain; the day an editing UI lands, it edits this
        // canonical form the way the popover fields already do.
        case 'short_answer':
            return {
                type: 'shortAnswer',
                attrs: {
                    id: block.id,
                    placeholder: block.placeholder ?? '',
                    rubric: block.rubric ?? null,
                    answer: block.answer ?? null,
                    solution: block.solution ?? null,
                    workSpace: block.workSpace ?? null,
                },
                content: activityInlineToTiptap(block.prompt),
            };

        case 'photo_response':
            return {
                type: 'photoResponse',
                attrs: {
                    id: block.id,
                    maxPhotos: block.maxPhotos === 2 || block.maxPhotos === 3 ? block.maxPhotos : null,
                    rubric: block.rubric ?? null,
                    answer: block.answer ?? null,
                    solution: block.solution ?? null,
                    workSpace: block.workSpace ?? null,
                },
                content: activityInlineToTiptap(block.prompt),
            };

        case 'essay':
            return {
                type: 'essay',
                attrs: {
                    id: block.id,
                    placeholder: block.placeholder ?? '',
                    wordMin: block.wordCountHint?.min ?? null,
                    wordMax: block.wordCountHint?.max ?? null,
                    rubric: block.rubric ?? null,
                    answer: block.answer ?? null,
                    solution: block.solution ?? null,
                    workSpace: block.workSpace ?? null,
                },
                content: activityInlineToTiptap(block.prompt),
            };

        case 'image':
            return {
                type: 'image',
                attrs: {
                    id: block.id,
                    src: block.src,
                    alt: block.alt,
                    caption: block.caption ?? '',
                    ...sizingTiptapAttrs(block),
                    // crop + srcAspect ride together (both-or-neither); a schema
                    // block only ever has both or neither, so spread as a pair.
                    ...(block.crop && typeof block.srcAspect === 'number'
                        ? { crop: block.crop, srcAspect: block.srcAspect }
                        : {}),
                },
            };

        case 'interactive_graph':
            return activityInteractiveGraphToTiptap(block);

        case 'number_line':
            return activityNumberLineToTiptap(block);

        case 'data_plot':
            return activityDataPlotToTiptap(block);

        case 'multiple_choice':
            return activityMultipleChoiceToTiptap(block);

        case 'matching':
            return activityMatchingToTiptap(block);

        case 'correspondence':
            return activityCorrespondenceToTiptap(block);

        case 'ordering':
            return activityOrderingToTiptap(block);

        case 'callout':
            return {
                type: 'callout',
                attrs: { id: block.id, variant: block.variant },
                content: activityInlineToTiptap(block.content),
            };

        case 'table':
            return activityTableToTiptap(block);

        default: {
            const _exhaustive: never = block;
            return _exhaustive;
        }
    }
}

function activityLearningObjectivesToTiptap(
    block: LearningObjectivesBlock,
): JSONContent {
    // Each item becomes one paragraph child. The node's content spec is
    // `paragraph+`, so seed an empty paragraph when there are no items.
    const paragraphs: JSONContent[] = block.items.map((item) => ({
        type: 'paragraph',
        content: activityInlineToTiptap(item),
    }));
    return {
        type: 'learningObjectives',
        attrs: { id: block.id, title: block.title },
        content: paragraphs.length > 0 ? paragraphs : [{ type: 'paragraph' }],
    };
}

function activityWorkedExampleToTiptap(
    block: WorkedExampleBlock,
): JSONContent {
    const children = block.content
        .map(activityBlockToTiptap)
        .filter((n): n is JSONContent => n !== null);
    // Content expression requires at least one block; seed an empty paragraph
    // if every child was unmappable (or the body is empty).
    return {
        type: 'workedExample',
        attrs: { id: block.id, title: block.title },
        content: children.length > 0 ? children : [{ type: 'paragraph' }],
    };
}

function activityFadedWorkedExampleToTiptap(
    block: FadedWorkedExampleBlock,
): JSONContent {
    const children = block.content
        .map(activityBlockToTiptap)
        .filter((n): n is JSONContent => n !== null);
    // Content expression requires at least one block; seed an empty paragraph
    // if every child was unmappable (or the body is empty).
    return {
        type: 'fadedWorkedExample',
        attrs: {
            id: block.id,
            title: block.title,
            showStepLabels: block.showStepLabels,
        },
        content: children.length > 0 ? children : [{ type: 'paragraph' }],
    };
}

function activityRowToTiptap(row: Row): JSONContent {
    return {
        type: 'row',
        // gridLines always carries through (the schema defaults it to 'inherit',
        // so it's never undefined) — the editor's gridLines attr mirrors the
        // schema tri-state 1:1.
        attrs: { id: row.id, gridLines: row.gridLines },
        content: row.columns.map(activityColumnToTiptap),
    };
}

function activityColumnToTiptap(column: Column): JSONContent {
    const content = column.blocks
    .map(activityBlockToTiptap)
    .filter((n): n is JSONContent => n !== null);

    const attrs: Record<string, unknown> = {};
    if (typeof column.width === 'number') attrs.width = column.width;
    if (typeof column.minHeight === 'number') attrs.minHeight = column.minHeight;

    // The editor's `column` content expression is `(...)+` — a cell must hold
    // at least one block. If every block was unmappable (callout/problem
    // currently serialize to null) or the cell is empty, seed an empty
    // paragraph so the node is valid in the editor.
    return {
        type: 'column',
        attrs,
        content: content.length > 0 ? content : [{ type: 'paragraph' }],
    };
}

// Reverse of applySizingAttrs: schema sizing fragment → Tiptap attrs.
// Omit-when-unset (the same pattern as column.width) so round-trip equality
// holds for unsized blocks; Tiptap fills missing attrs with its declared
// defaults (null) on load anyway. align 'center' maps to absent — the
// attribute-free default on both sides.
function sizingTiptapAttrs(block: {
    width?: number;
    align?: 'left' | 'center' | 'right';
}): Record<string, unknown> {
    const attrs: Record<string, unknown> = {};
    if (typeof block.width === 'number') attrs.width = block.width;
    if (block.align === 'left' || block.align === 'right') attrs.align = block.align;
    return attrs;
}

function activityBulletListToTiptap(block: BulletListBlock): JSONContent {
    return {
        type: 'bulletList',
        content: block.items.map(activityListItemToTiptap),
    };
}

function activityOrderedListToTiptap(block: OrderedListBlock): JSONContent {
    return {
        type: 'orderedList',
        content: block.items.map(activityListItemToTiptap),
    };
}

function activityListItemToTiptap(item: ListItem): JSONContent {
    const content: JSONContent[] = [
        {
            type: 'paragraph',
            content: activityInlineToTiptap(item.content),
        },
    ];
    for (const child of item.children ?? []) {
        content.push(
            child.type === 'bullet_list'
        ? activityBulletListToTiptap(child)
        : activityOrderedListToTiptap(child),
        );
    }
    return {
        type: 'listItem',
        content,
    };
}

function activityFillInBlankToTiptap(block: FillInBlankBlock): JSONContent {
    return {
        type: 'fillInBlank',
        attrs: {
            id: block.id,
            solution: block.solution ?? null,
            skills: block.skills,
            workSpace: block.workSpace ?? null,
            // `label` is attached centrally by applyLabelToNode (dispatcher wrapper).
        },
        content: activityFillInBlankInlineToTiptap(block.content),
    };
}

function activityMultipleChoiceToTiptap(block: MultipleChoiceBlock): JSONContent {
    return {
        type: 'multipleChoice',
        attrs: {
            id: block.id,
            // Canonical schema shape passes straight through (the NodeView
            // edits it in place).
            choices: block.choices,
            multiSelect: block.multiSelect,
            lockChoiceOrder: block.lockChoiceOrder === true,
            solution: block.solution ?? null,
            hint: block.hint ?? null,
            skills: block.skills,
            workSpace: block.workSpace ?? null,
        },
        content: activityInlineToTiptap(block.prompt),
    };
}

function activityMatchingToTiptap(block: MatchingBlock): JSONContent {
    return {
        type: 'matching',
        attrs: {
            id: block.id,
            // Canonical schema shapes pass straight through (the NodeView
            // edits them in place).
            items: block.items,
            targets: block.targets,
            key: block.key,
            solution: block.solution ?? null,
            hint: block.hint ?? null,
            skills: block.skills,
            workSpace: block.workSpace ?? null,
        },
        content: activityInlineToTiptap(block.prompt),
    };
}

function activityCorrespondenceToTiptap(
    block: CorrespondenceBlock,
): JSONContent {
    return {
        type: 'correspondence',
        attrs: {
            id: block.id,
            items: block.items,
            targetColumns: block.targetColumns,
            key: block.key,
            solution: block.solution ?? null,
            skills: block.skills,
            workSpace: block.workSpace ?? null,
        },
        content: activityInlineToTiptap(block.prompt),
    };
}

function activityOrderingToTiptap(block: OrderingBlock): JSONContent {
    return {
        type: 'ordering',
        attrs: {
            id: block.id,
            items: block.items,
            solution: block.solution ?? null,
            hint: block.hint ?? null,
            skills: block.skills,
            workSpace: block.workSpace ?? null,
        },
        content: activityInlineToTiptap(block.prompt),
    };
}

function activityInteractiveGraphToTiptap(block: InteractiveGraphBlock): JSONContent {
    return {
        type: 'interactiveGraph',
        attrs: {
            id: block.id,
            axisConfig: block.axisConfig,
            interaction: block.interaction,
            allowNoSolution: block.allowNoSolution,
            noSolutionCorrect: block.noSolutionCorrect,
            builtinFeedback: block.builtinFeedback,
            mistakeFeedback: block.mistakeFeedback,
            solution: block.solution ?? null,
            skills: block.skills,
            // The reverse of tiptapInteractiveGraphToActivity.
            stimulus: block.stimulus ?? [],
            ...(block.stimulusAlt ? { stimulusAlt: block.stimulusAlt } : {}),
            ...sizingTiptapAttrs(block),
        },
        content: activityInlineToTiptap(block.prompt),
    };
}

function activityNumberLineToTiptap(block: NumberLineBlock): JSONContent {
    return {
        type: 'numberLine',
        attrs: {
            id: block.id,
            config: block.config,
            interaction: block.interaction,
            solution: block.solution ?? null,
            skills: block.skills,
            ...sizingTiptapAttrs(block),
        },
        content: activityInlineToTiptap(block.prompt),
    };
}

function activityDataPlotToTiptap(block: DataPlotBlock): JSONContent {
    return {
        type: 'dataPlot',
        attrs: {
            id: block.id,
            data: block.data,
            ...(block.dataVar ? { dataVar: block.dataVar } : {}),
            config: block.config,
            interaction: block.interaction,
            solution: block.solution ?? null,
            skills: block.skills,
            ...sizingTiptapAttrs(block),
        },
        content: activityInlineToTiptap(block.prompt),
    };
}

export function activityInlineToTiptap(content: InlineNode[]): JSONContent[] {
    return content.map(activityInlineNodeToTiptap);
}

function activityInlineNodeToTiptap(node: InlineNode): JSONContent {
    switch (node.type) {
        case 'text':
            return node.marks.length > 0
            ? {
                type: 'text',
                text: node.text,
                marks: node.marks.map((m) =>
                    m.type === 'link'
                        ? { type: 'link', attrs: { href: m.href } }
                        : m.type === 'definition'
                        ? {
                              type: 'definition',
                              attrs: {
                                  content: m.content,
                                  ...(m.glossaryKey
                                      ? { glossaryKey: m.glossaryKey }
                                      : {}),
                              },
                          }
                        : { type: m.type },
                ),
            }
            : { type: 'text', text: node.text };

        case 'math_inline':
            return {
                type: 'mathInline',
                attrs: {
                    latex: node.latex,
                    ...(node.prompts && node.prompts.length > 0
                        ? { prompts: node.prompts }
                        : {}),
                },
            };

        case 'hard_break':
            return { type: 'hardBreak' };
    }
}

// ---------------------------------------------------------------------------
// Table — the flatten/unflatten pair (docs/design/table-block.md R5 / 1B)
// ---------------------------------------------------------------------------
// The editor wraps each cell's inline content in a `tableCellPara` node so that
// prosemirror-tables sees the BLOCK content its selection, paste and repair
// paths are written against. The schema holds the inline run directly. These
// two functions are the whole of that difference: the wrapper is minted going
// in and flattened away coming out, so the stored shape is exactly
// `content: FillInBlankInline[]` and nothing downstream ever learns the editor
// has a wrapper at all.
//
// A cell's content is therefore the ONE place in this file where a node is
// created that has no schema counterpart. If a round-trip ever leaks a
// `tableCellPara` into a stored document, this pair is where to look.

/** Editor cell → the schema's inline run, wrapper removed. */
function tiptapTableCellToActivity(cell: JSONContent): FillInBlankInline[] {
    const inline = (cell.content ?? []).flatMap((child) =>
        // Tolerant of a missing wrapper (a hand-built fixture, a paste the
        // schema repaired): take the child's own content when it is the
        // wrapper, and the child itself when it is already inline.
        child.type === 'tableCellPara' ? (child.content ?? []) : [child],
    );
    return tiptapFillInBlankInlineToActivity(inline);
}

function tiptapTableToActivity(node: JSONContent): TableBlock {
    const rows = (node.content ?? [])
        .filter((row) => row.type === 'tableRow')
        .map((row) => ({
            id: crypto.randomUUID(),
            cells: (row.content ?? [])
                .filter((cell) => cell.type === 'tableCell')
                .map((cell) => ({
                    id: crypto.randomUUID(),
                    content: tiptapTableCellToActivity(cell),
                })),
        }));

    const block: TableBlock = {
        id: crypto.randomUUID(),
        type: 'table',
        headerRow: node.attrs?.headerRow !== false,
        headerColumn: node.attrs?.headerColumn === true,
        showCellLabels: node.attrs?.showCellLabels !== false,
        rows,
    };

    // Optional-no-default, like every other carried-through field: only emit
    // the key when the document actually has alignment, so a table authored
    // without it re-serializes byte-identically.
    const aligns = node.attrs?.columnAligns;
    if (Array.isArray(aligns)) {
        const valid = aligns.filter(
            (a): a is TableColumnAlign =>
                a === 'left' || a === 'center' || a === 'right',
        );
        if (valid.length > 0) block.columnAligns = valid;
    }
    return block;
}

/** Schema table → editor nodes, wrapper minted. */
function activityTableToTiptap(block: TableBlock): JSONContent {
    const cellNode = (cell: TableCell): JSONContent => {
        const inline = activityFillInBlankInlineToTiptap(cell.content);
        return {
            type: 'tableCell',
            content: [
                // Omit `content` on an empty cell rather than sending `[]`:
                // Tiptap materializes the empty wrapper itself, and an explicit
                // empty array is a shape the round-trip comparison would have
                // to special-case.
                inline.length > 0
                    ? { type: 'tableCellPara', content: inline }
                    : { type: 'tableCellPara' },
            ],
        };
    };

    // THE TWO EMPTY-SHAPE GUARDS. The schema admits `rows: []` and a row with
    // no cells (authored-empty is a teacher mid-edit, not corruption — the same
    // posture the grading walk takes). The EDITOR's content expressions do not:
    // `table` is `tableRow+` and a row is `tableCell+`, so an empty one is not
    // a valid ProseMirror document and throws on mount. Seeding a minimal shape
    // is the existing precedent for exactly this (see the column-cell seeding
    // below), and it is why a stored empty table opens as a 1x1 rather than
    // taking the editor down.
    const rows =
        block.rows.length > 0
            ? block.rows
            : [{ id: crypto.randomUUID(), cells: [] }];

    return {
        type: 'table',
        attrs: {
            id: block.id,
            headerRow: block.headerRow,
            headerColumn: block.headerColumn,
            showCellLabels: block.showCellLabels,
            ...(block.columnAligns && block.columnAligns.length > 0
                ? { columnAligns: block.columnAligns }
                : {}),
        },
        content: rows.map((row) => ({
            type: 'tableRow',
            content: (row.cells.length > 0
                ? row.cells
                : [{ id: crypto.randomUUID(), content: [] }]
            ).map(cellNode),
        })),
    };
}

function activityFillInBlankInlineToTiptap(
    content: FillInBlankInline[],
): JSONContent[] {
    return content.map(activityFillInBlankInlineNodeToTiptap);
}

function activityFillInBlankInlineNodeToTiptap(
    node: FillInBlankInline,
): JSONContent {
    if (node.type === 'blank') {
        return activityBlankToTiptap(node);
    }
    return activityInlineNodeToTiptap(node);
}

function activityBlankToTiptap(node: BlankToken): JSONContent {
    // Required attrs always emitted. Optional fields (hint, mistakeFeedback,
    // width) only included when present so round-trip equality is preserved
    // for blanks without those fields. acceptableAnswers always emitted
    // (even when empty) for round-trip exactness with Tiptap's stored attrs.
    const attrs: Record<string, unknown> = {
        id: node.id,
        answer: node.answer,
        acceptableAnswers: node.acceptableAnswers,
        // Always emitted (like acceptableAnswers) for round-trip exactness with
        // the NodeView's stored attr.
        interchangeableWithPrevious: node.interchangeableWithPrevious,
        // Always emitted — the Tiptap attr defaults to 'text', so absent schema
        // field → 'text' keeps editor JSON stable across round trips.
        answerType: node.answerType ?? 'text',
    };
    if (node.caseSensitive === true) attrs.caseSensitive = true;
    if (node.tolerance !== undefined) attrs.tolerance = node.tolerance;
    if (node.unit !== undefined) attrs.unit = node.unit;
    if (node.acceptableUnits !== undefined) {
        attrs.acceptableUnits = node.acceptableUnits;
    }
    // Math equivalence: only 'form' is stored (value is the default and maps
    // to an absent attr, keeping round-trip equality for value-mode blanks).
    // A stored 'exact-form' (retired, FG-8) loads as 'form'.
    if (node.equivalence === 'form' || node.equivalence === 'exact-form') {
        attrs.equivalence = 'form';
    }
    if (node.hint !== undefined) attrs.hint = node.hint;
    if (node.mistakeFeedback !== undefined) {
        attrs.mistakeFeedback = node.mistakeFeedback;
    }

    return {
        type: 'blank',
        attrs,
    };
}

// =============================================================================
// Reference panel ⇄ Tiptap
// =============================================================================
// The reference panel is a FLAT list of content blocks (no sections, no section
// breaks) authored on its own constrained editor surface (ReferencePanelEditor).
// These bridge that editor's Tiptap doc and the schema's ReferencePanel.blocks,
// reusing the same per-block converters as the main document — only the
// section-splitting layer is absent.
//
// The panel TITLE is not part of the Tiptap doc (it's a separate field on the
// disclosure), so it's threaded through tiptapToReferencePanel as an argument
// and omitted when blank — matching the schema's optional title and keeping
// round-trip equality for untitled panels.

// =============================================================================
// Definition content <-> Tiptap
// -----------------------------------------------------------------------------
// A definition's content is a DefinitionBlock[] — a curated subset of Block
// (docs/design/definition-rich-content.md) — authored in the definition dialog,
// which is a Tiptap editor like the reference panel's. These two functions are
// the bridge, and they reuse the SAME per-block converters the body and panel
// use, so a paragraph means the same thing everywhere.
//
// Two shape differences from Block are handled here rather than in the shared
// converters:
//   - DefinitionBlock ids are OPTIONAL (nothing addresses them, and the schema's
//     legacy upgrades must mint nothing). activityBlockToTiptap wants an id, so
//     one is minted on the way IN — at edit time, which is not a determinism
//     path — and whatever comes back out is kept.
//   - The union is narrower. Every block coming back is validated against
//     DefinitionBlock and dropped if it does not belong, so a paste of, say, a
//     callout cannot smuggle an unsupported block into a definition.
export function definitionContentToTiptap(
    content: DefinitionBlock[],
): JSONContent {
    return {
        type: 'doc',
        content: content
            .map((block) =>
                activityBlockToTiptap(
                    (block.id === undefined
                        ? { ...block, id: crypto.randomUUID() }
                        : block) as Block,
                ),
            )
            .filter((n): n is JSONContent => n !== null),
    };
}

export function tiptapToDefinitionContent(
    tiptap: JSONContent,
): DefinitionBlock[] {
    const out: DefinitionBlock[] = [];
    for (const node of tiptap.content ?? []) {
        const block = tiptapBlockToActivity(node);
        if (block === null) continue;
        const parsed = DefinitionBlockSchema.safeParse(block);
        if (parsed.success) out.push(parsed.data);
        else {
            console.warn(
                '[serialize] Dropping a block that is not valid definition content:',
                block.type,
            );
        }
    }
    return out;
}

export function referencePanelToTiptap(panel: ReferencePanel): JSONContent {
    return {
        type: 'doc',
        content: panel.blocks
        .map(activityBlockToTiptap)
        .filter((n): n is JSONContent => n !== null),
    };
}

export function teacherGuideToTiptap(guide: TeacherGuide): JSONContent {
    return {
        type: 'doc',
        content: guide.blocks
        .map((b) => activityBlockToTiptap(b))
        .filter((n): n is JSONContent => n !== null),
    };
}

/**
 * The guide's Tiptap doc (the drawer editor, or the importer's fence output)
 * → the schema field, or `undefined` when there is nothing to keep.
 *
 * Prose only (TG-1): any block outside GUIDE_BLOCK_TYPES is dropped here, so
 * the stored field can never hold what the schema forbids. Empty paragraphs
 * are dropped too — an editor holding one blank line is "no guide", and the
 * field stays ABSENT (R11), never `{ blocks: [] }`.
 */
export function tiptapToTeacherGuide(tiptap: JSONContent): TeacherGuide | undefined {
    const blocks = (tiptap.content ?? [])
    .map(tiptapBlockToActivity)
    .filter((b): b is Block => b !== null)
    .filter((b): b is GuideBlock => GUIDE_BLOCK_TYPES.has(b.type))
    .filter((b) => !(b.type === 'paragraph' && b.content.length === 0));
    return blocks.length > 0 ? { blocks } : undefined;
}

export function tiptapToReferencePanel(
    tiptap: JSONContent,
    title?: string,
): ReferencePanel {
    const blocks = (tiptap.content ?? [])
    .map(tiptapBlockToActivity)
    .filter((b): b is Block => b !== null);
    const trimmed = title?.trim();
    return trimmed ? { title: trimmed, blocks } : { blocks };
}
