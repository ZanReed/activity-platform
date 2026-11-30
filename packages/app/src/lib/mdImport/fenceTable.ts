// fenceTable.ts — FENCE_PARSERS, the one fence dispatch.
// Part of the paste/batch markdown importer; the public entry is lib/markdownToTiptap.ts.
// Split out of that file by review C9 (docs/design/c9-importer-fence-table.md); the code is unchanged.

import { parseChartFence } from '../chartFence';
import { parseFigureFence } from '../figureFence';
import type { FenceTag } from '../importFormatRegistry';
import { parseVideoFence } from '../videoFence';
import type { JSONContent } from '@tiptap/react';
import { parseCorrespondFence, parseMatchFence, parseMcFence, parseOrderFence } from './fences/choice';
import { parseColumnsFence } from './fences/columns';
import { parseFreeResponseFence } from './fences/freeResponse';
import { parseDataPlotFence, parseGraphFence, parseNumberLineFence, parseShowDrawable } from './fences/plots';
import { parseDefinitionsFence, parseMetaFence, parseReferenceFence, parseSeedFence, parseTeacherGuideFence } from './fences/sideChannels';
import { parseTableFence } from './fences/table';
import { parseCalloutFence, parseExplainFence, parseFadedFence, parseObjectivesFence, parseWorkedFence } from './fences/teaching';
import { rawTextParagraph } from './inline';
import type { Ctx } from './model';

// =============================================================================
// FENCE_PARSERS — the one fence dispatch (review C9)
// -----------------------------------------------------------------------------
// One row per registered fence tag, keyed by the registry's own FenceTag type
// (importFormatRegistry.ts): a parser without a registry row, or a row without
// a parser, does not compile. mapBlock calls `body` for a fence in the body;
// tokensToBlocks' pre-pass calls `prePass` (the side channels that describe
// the whole activity) before any body block is mapped. Any other tag gets the
// "isn't imported yet" warning in mapBlock.
// =============================================================================

interface FenceParser {
    /** What the fence contributes to the body (a side channel returns [] once parsed). */
    readonly body: (src: string, ctx: Ctx) => JSONContent[];
    /** Read before any body block maps, in document order. */
    readonly prePass?: (src: string, ctx: Ctx) => void;
}

/** A parsed block, or the fence's own text as a paragraph when it did not parse. */
function orText(block: JSONContent | null, src: string): JSONContent[] {
    return block ? [block] : [rawTextParagraph(src)];
}

const FENCE_PARSERS = {
    graph: { body: (src, ctx) => orText(parseGraphFence(src, ctx), src) },
    mc: { body: (src, ctx) => orText(parseMcFence(src, ctx), src) },
    match: { body: (src, ctx) => orText(parseMatchFence(src, ctx), src) },
    correspond: { body: (src, ctx) => orText(parseCorrespondFence(src, ctx), src) },
    order: { body: (src, ctx) => orText(parseOrderFence(src, ctx), src) },
    dataplot: { body: (src, ctx) => orText(parseDataPlotFence(src, ctx), src) },
    numberline: { body: (src, ctx) => orText(parseNumberLineFence(src, ctx), src) },
    objectives: { body: (src, ctx) => orText(parseObjectivesFence(src, ctx), src) },
    explain: { body: (src, ctx) => orText(parseExplainFence(src, ctx), src) },
    worked: { body: (src, ctx) => orText(parseWorkedFence(src, ctx), src) },
    faded: { body: (src, ctx) => orText(parseFadedFence(src, ctx), src) },
    shortanswer: { body: (src, ctx) => orText(parseFreeResponseFence(src, ctx, 'shortAnswer', 'Short-answer block'), src) },
    essay: { body: (src, ctx) => orText(parseFreeResponseFence(src, ctx, 'essay', 'Essay block'), src) },
    photo: {
        body: (src, ctx) => {
            if (ctx.photoRefused) {
                ctx.warnings.add('Photo question: photo answers are open only to pilot teachers for now, so this one was left out.');
                return [];
            }
            return orText(parseFreeResponseFence(src, ctx, 'photo', 'Photo question'), src);
        },
    },
    columns: { body: (src, ctx) => orText(parseColumnsFence(src, ctx), src) },
    table: { body: (src, ctx) => orText(parseTableFence(src, ctx), src) },
    callout: { body: (src, ctx) => orText(parseCalloutFence(src, ctx), src) },
    definitions: {
        prePass: parseDefinitionsFence,
        body: (src, ctx) => {
            // Already consumed by the pre-pass in tokensToBlocks. Like
            // ```reference this is a SIDE CHANNEL — it contributes no body
            // blocks. Degrade to plain text only if nothing parsed at all,
            // so a malformed fence is still visible to the teacher.
            return ctx.definitions.size > 0
                ? []
                : [rawTextParagraph(src)];
        },
    },
    meta: {
        prePass: parseMetaFence,
        body: (src, ctx) => {
            // Already consumed by the pre-pass in tokensToBlocks. The
            // PUREST side channel in this file: it contributes no body
            // blocks, no panel blocks, and no mark content — it describes
            // the activity. Degrade to plain text only when nothing parsed
            // at all, so a malformed fence stays visible to the teacher
            // instead of vanishing (the ```definitions precedent).
            return ctx.meta ? [] : [rawTextParagraph(src)];
        },
    },
    seed: {
        prePass: parseSeedFence,
        body: (src, ctx) => {
            // Already consumed by the pre-pass (a ```meta-class side
            // channel — it declares variables, contributes no blocks).
            // Degrade to plain text only when nothing parsed at all.
            // The DoL's own fence (D65) is answer-bearing: it must NEVER
            // degrade into a visible paragraph.
            if (ctx.dolSeedSrc !== undefined && src === ctx.dolSeedSrc) return [];
            return ctx.meta?.seedVars && ctx.meta.seedVars.length > 0
                ? []
                : [rawTextParagraph(src)];
        },
    },
    figure: {
        body: (src, ctx) => {
            // Y7 geometry figure (figureFence.ts). A body-level graph_figure.
            // A fence with nothing drawable produces NO block and never the
            // raw fence as text (ER-12b): an eleven-year-old must not see
            // fence source.
            const fig = parseFigureFence(src, (line) => parseShowDrawable(line));
            for (const p of fig.problems) {
                ctx.warnings.add(p);
                ctx.figureProblems.push(p);
            }
            if (!fig.attrs) return [];
            return [{ type: 'graphFigure', attrs: { id: crypto.randomUUID(), ...fig.attrs } }];
        },
    },
    chart: {
        body: (src, ctx) => {
            // Y7 statistics chart (chartFence.ts). A body-level chart block.
            // Its problems ride the figure channel on purpose: a skipped
            // series is a chart showing the wrong data, and a question
            // about that chart is then a wrong question — the same reason
            // a figure problem skips the file in a batch run (ER-13).
            // Like a figure, a fence with nothing drawable produces NO
            // block, never the raw fence as text.
            const parsed = parseChartFence(src);
            for (const p of parsed.problems) {
                ctx.warnings.add(p);
                ctx.figureProblems.push(p);
            }
            if (!parsed.attrs) return [];
            return [{ type: 'chart', attrs: { id: crypto.randomUUID(), data: parsed.attrs } }];
        },
    },
    video: {
        body: (src, ctx) => {
            // D64 catch-up clip. Its problems ride the figure channel, so a
            // batch run skips the file: a wrong pause map stops a student
            // at the wrong moment. finalizeVideos checks where it sits.
            const refusal = ctx.bankSection
                ? 'Video: a practice bank can\'t have a clip.'
                : ctx.catalogue
                  ? null
                  : 'Video: clips can only be added through the catalogue importer, so this one was left out.';
            const parsed = refusal ? { attrs: null, problems: [refusal] } : parseVideoFence(src);
            for (const p of parsed.problems) {
                ctx.warnings.add(p);
                ctx.figureProblems.push(p);
            }
            if (!parsed.attrs) return [];
            return [{ type: 'video', attrs: { id: crypto.randomUUID(), data: parsed.attrs } }];
        },
    },
    'teacher-guide': {
        prePass: parseTeacherGuideFence,
        body: () => {
            // Side channel, consumed in the pre-pass: zero body blocks,
            // and NEVER a degraded paragraph — this text is teacher-only.
            return [];
        },
    },
    reference: {
        body: (src, ctx) => {
            // Side channel: the fence's blocks land in ctx.refPanelBlocks
            // (the activity's reference panel), NOT the body — so a
            // successful parse contributes zero body blocks here.
            if (parseReferenceFence(src, ctx)) return [];
            return [rawTextParagraph(src)];
        },
    },
} satisfies Record<FenceTag, FenceParser>;

// If the registry's rows lost `as const`, FenceTag would widen to `string` and
// the `satisfies` above would accept any table at all. This line then fails to
// compile.
const FENCE_TAG_IS_A_LITERAL_UNION: string extends FenceTag ? never : true = true;
void FENCE_TAG_IS_A_LITERAL_UNION;

/** The table row for a fence's info string, if the tag is registered. */
export function fenceParser(info: string): FenceParser | undefined {
    // An own property only, so `constructor` / `__proto__` stay unregistered.
    // (hasOwnProperty.call, not Object.hasOwn: that needs Safari 15.4+.)
    return Object.prototype.hasOwnProperty.call(FENCE_PARSERS, info) ? FENCE_PARSERS[info as FenceTag] : undefined;
}
