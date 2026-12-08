// fences/choice.ts — the choice fences: ```mc, ```correspond, ```match, ```order.
// Part of the paste/batch markdown importer; the public entry is lib/markdownToTiptap.ts.
// Split out of that file by review C9 (docs/design/c9-importer-fence-table.md); the code is unchanged.

import { everyKeyHandled, readDirectives, readOptions } from '../directives';
import { FENCE_GRAMMAR } from '../fenceGrammar';
import { splitMisconceptionBinding, suspectWarning } from '../../misconceptionBinding';
import type { InlineNode } from '@activity/schema';
import type { JSONContent } from '@tiptap/react';
import { type DEFAULT_CHOICE_AXIS, parseChoiceGraph } from './plots';
import { graphPromptContent, schemaInlineContent } from '../inline';
import type { Ctx } from '../model';

// ```mc fence — the multiple-choice DSL. One statement per line:
//   prompt: What is $2 + 2$?          (question text; $inline$ math ok)
//   ( ) 3 :: Check your addition.     (a choice; optional "::" feedback)
//   (x) 4                             (x marks a correct choice)
//   solution: Add the ones.           (optional worked solution)
//   hint: Count again.                (optional; shown after a wrong check)
// Parens ( ) author a single-answer question; square brackets [ ] author
// "select all that apply". Mixing is tolerated: ANY square bracket — or more
// than one correct choice — makes the block multi-select (a single-select
// question with two right answers is unanswerable on radios).
export function parseMcFence(src: string, ctx: Ctx): JSONContent | null {
    const fail = (msg: string): null => {
        ctx.warnings.add(
            'Multiple-choice block: ' + msg + ' — imported as plain text.',
        );
        return null;
    };

    let prompt = '';
    let solution: InlineNode[] | null = null;
    let hint: InlineNode[] | null = null;
    let sawSquare = false;
    let keepOrder = false;
    const choices: {
        id: string;
        content: InlineNode[];
        correct: boolean;
        feedback?: InlineNode[];
        image?: { src: string; alt: string };
        graph?: { axis: typeof DEFAULT_CHOICE_AXIS; drawables: Record<string, unknown>[] };
    }[] = [];

    for (const { line, key: dkey, value } of readDirectives(src, FENCE_GRAMMAR.mc)) {
        const choiceMatch = /^([([])\s*([xX]?)\s*[)\]]\s*(.*)$/.exec(line);
        if (choiceMatch) {
            sawSquare = sawSquare || choiceMatch[1] === '[';
            const correct = (choiceMatch[2] ?? '') !== '';
            let body = (choiceMatch[3] ?? '').trim();
            let feedback: InlineNode[] | undefined;
            let misconceptionId: string | undefined;
            const sep = body.indexOf('::');
            if (sep !== -1) {
                // The choice text ends at the FIRST `::`; everything after it
                // is the feedback tail, which may itself end in a binding.
                const binding = splitMisconceptionBinding(body.slice(sep + 2));
                body = body.slice(0, sep).trim();
                if (binding.suspect) {
                    ctx.warnings.add(
                        suspectWarning('Multiple-choice block', binding.suspect),
                    );
                }
                misconceptionId = binding.misconceptionId;
                if (binding.text) {
                    feedback = schemaInlineContent(binding.text, ctx);
                }
            }
            // A `graph: <show-spec>` choice is a static graph FIGURE (ChoiceGraph)
            // — "which graph shows …" — instead of text/image. Reuses the ```graph
            // show: vocabulary; default axis; the graph IS the choice.
            let image: { src: string; alt: string } | undefined;
            let graph:
                | { axis: typeof DEFAULT_CHOICE_AXIS; drawables: Record<string, unknown>[] }
                | undefined;
            const graphMatch = /^graph:\s*(.+)$/i.exec(body);
            if (graphMatch) {
                graph =
                    parseChoiceGraph(
                        graphMatch[1]!.trim(),
                        ctx,
                        'Multiple-choice block',
                    ) ?? undefined;
                body = '';
            } else {
                // Optional per-choice image: markdown ![alt](url) anywhere in the
                // choice text (feedback already split off above). Extracted into
                // the option's figure slot; a choice may be image-only. An
                // unparseable URL stays as literal text so the author notices.
                body = body
                    .replace(
                        /!\[([^\]]*)\]\(([^)]+)\)/,
                        (whole, alt: string, src: string) => {
                            const url = src.trim();
                            try {
                                new URL(url);
                            } catch {
                                return whole;
                            }
                            image = { src: url, alt: alt.trim() };
                            return '';
                        },
                    )
                    .trim();
            }
            if (!body && !image && !graph)
                return fail('a choice line needs answer text');
            choices.push({
                id: crypto.randomUUID(),
                content: schemaInlineContent(body, ctx),
                correct,
                ...(feedback ? { feedback } : {}),
                ...(misconceptionId ? { misconceptionId } : {}),
                ...(image ? { image } : {}),
                ...(graph ? { graph } : {}),
            });
            continue;
        }

        if (dkey === undefined) {
            return fail(
                `unrecognized line "${line}" (choices look like "( ) text" or "(x) text")`,
            );
        }
        switch (dkey) {
            case 'prompt':
                prompt = value;
                break;
            case 'solution':
                if (value) solution = schemaInlineContent(value, ctx);
                break;
            case 'hint':
                // S3: shown after a wrong check (schema-shortlist.md).
                if (value) hint = schemaInlineContent(value, ctx);
                break;
            case 'options': {
                const { words, unknown } = readOptions(value, FENCE_GRAMMAR.mc.options);
                if (unknown[0]) return fail(`unknown option "${unknown[0]}"`);
                // keep-order: the choices stay in the order written, on screen
                // and in printed versions (the block's existing
                // lockChoiceOrder). For choices whose ORDER carries meaning:
                // the letters of figures above the question, "all of the
                // above".
                if (words.includes('keep-order')) keepOrder = true;
                break;
            }
            default:
                everyKeyHandled(dkey);
        }
    }

    if (choices.length < 2) return fail('needs at least two choice lines');
    const correctCount = choices.filter((c) => c.correct).length;
    if (correctCount === 0) {
        return fail('mark the correct choice with (x)');
    }
    const multiSelect = sawSquare || correctCount > 1;

    return {
        type: 'multipleChoice',
        attrs: {
            id: '',
            choices,
            multiSelect,
            solution,
            ...(hint ? { hint } : {}),
            skills: [],
            workSpace: null,
            ...(keepOrder ? { lockChoiceOrder: true } : {}),
        },
        content: graphPromptContent(prompt, ctx),
    };
}

// Pull an optional markdown image — ![alt](url) — out of a match-line side,
// returning the remaining text. Same contract as the mc choice image: an
// unparseable URL stays as literal text so the author notices; a side may be
// image-only.
function extractSideImage(body: string): {
    text: string;
    image?: { src: string; alt: string };
} {
    let image: { src: string; alt: string } | undefined;
    const text = body
        .replace(/!\[([^\]]*)\]\(([^)]+)\)/, (whole, alt: string, src: string) => {
            const url = src.trim();
            try {
                new URL(url);
            } catch {
                return whole;
            }
            image = { src: url, alt: alt.trim() };
            return '';
        })
        .trim();
    return image ? { text, image } : { text };
}

// ```match fence — the matching DSL. One statement per line:
//   prompt: Match each equation to its slope.
//   y = 2x = 2                 (item = its correct option)
//   y = -x -> -1               ("->" also splits — use it when both sides
//                               contain "=")
//   = 0                        (option-only line: a distractor)
//   solution: Read off the x coefficient.
//
// The separator is the LAST unescaped " = " on the line (so equation items
// like "y = 2x + 1 = A" split before the final term), or the FIRST " -> "
// when present (which always wins — the unambiguous spelling). "\=" escapes
// a literal equals. A markdown image ![alt](url) on either side becomes that
// side's figure. Students see the options shuffled with letters assigned by
// the platform — letters are never authored.
// Split one ```correspond line on `|` OUTSIDE `$…$` spans (R6), so a cell can
// hold `$|x - 3|$`. Cells come back trimmed; a leading empty cell marks a
// distractor row (the line began with `|`).
function splitPipeCells(line: string): string[] {
    const cells: string[] = [];
    let current = '';
    let inMath = false;
    for (const ch of line) {
        if (ch === '$') inMath = !inMath;
        if (ch === '|' && !inMath) {
            cells.push(current.trim());
            current = '';
        } else {
            current += ch;
        }
    }
    cells.push(current.trim());
    return cells;
}

export function parseCorrespondFence(src: string, ctx: Ctx): JSONContent | null {
    const fail = (msg: string): null => {
        ctx.warnings.add(
            'Correspondence block: ' + msg + ' — imported as plain text.',
        );
        return null;
    };

    let prompt = '';
    let solution: InlineNode[] | null = null;
    type Side = {
        id: string;
        content: InlineNode[];
        image?: { src: string; alt: string };
        graph?: {
            axis: typeof DEFAULT_CHOICE_AXIS;
            drawables: Record<string, unknown>[];
        };
    };
    type Column = { id: string; header: InlineNode[]; targets: Side[] };

    const buildSide = (raw: string): Side | null => {
        // `graph: <show-spec>` cards work exactly as in ```match.
        const graphMatch = /^\s*graph:\s*(.+)$/i.exec(raw);
        if (graphMatch) {
            const graph = parseChoiceGraph(
                graphMatch[1]!.trim(),
                ctx,
                'Correspondence block',
            );
            if (graph) return { id: crypto.randomUUID(), content: [], graph };
        }
        const { text, image } = extractSideImage(raw);
        if (!text && !image) return null;
        return {
            id: crypto.randomUUID(),
            content: schemaInlineContent(text, ctx),
            ...(image ? { image } : {}),
        };
    };

    let columns: Column[] | null = null;
    const items: Side[] = [];
    const key: Record<string, Record<string, string>> = {};

    for (const { line, key: dkey, value } of readDirectives(src, FENCE_GRAMMAR.correspond)) {
        if (dkey !== undefined) {
            switch (dkey) {
                case 'prompt':
                    prompt = value;
                    break;
                case 'solution':
                    if (value) solution = schemaInlineContent(value, ctx);
                    break;
                case 'columns': {
                    const headers = splitPipeCells(value).filter(
                        (h) => h.length > 0,
                    );
                    if (headers.length < 2 || headers.length > 3) {
                        return fail(
                            'columns: needs two or three |-separated headers ' +
                                '(a 2-column match is a ```match fence)',
                        );
                    }
                    columns = headers.map((header) => ({
                        id: crypto.randomUUID(),
                        header: schemaInlineContent(header, ctx),
                        targets: [],
                    }));
                    break;
                }
                case 'options': {
                    const unknown = readOptions(value, FENCE_GRAMMAR.correspond.options).unknown[0];
                    if (unknown) return fail(`unknown option "${unknown}"`);
                    break;
                }
                default:
                    everyKeyHandled(dkey);
            }
            continue;
        }

        if (!columns) {
            return fail(
                'the columns: line must come before the rows ' +
                    '(columns: Graph | Table | Description)',
            );
        }

        const cells = splitPipeCells(line);
        if (cells.length === 1) {
            return fail(
                `unrecognized line "${line}" (rows are |-separated: ` +
                    'item | card | card…; a distractor row starts with |)',
            );
        }

        if (cells[0] === '') {
            // Distractor row: extra cards per column, no key. Empty cell = no
            // card for that column.
            const extras = cells.slice(1);
            for (let ci = 0; ci < columns.length; ci++) {
                const cell = extras[ci];
                if (cell === undefined || cell === '') continue;
                const card = buildSide(cell);
                if (!card) return fail(`a distractor card is empty ("${line}")`);
                columns[ci]!.targets.push(card);
            }
            continue;
        }

        // Item row: anchor + one keyed card per column.
        if (cells.length !== columns.length + 1) {
            return fail(
                `row "${line}" has ${cells.length - 1} cards but there are ` +
                    `${columns.length} columns`,
            );
        }
        const item = buildSide(cells[0]!);
        if (!item) return fail(`a row needs item text ("${line}")`);
        const row: Record<string, string> = {};
        for (let ci = 0; ci < columns.length; ci++) {
            const cell = cells[ci + 1]!;
            if (cell === '') {
                return fail(
                    `row "${line}" leaves a card cell empty — every item ` +
                        'needs one card per column',
                );
            }
            const card = buildSide(cell);
            if (!card) return fail(`a card cell is empty ("${line}")`);
            columns[ci]!.targets.push(card);
            row[columns[ci]!.id] = card.id;
        }
        items.push(item);
        key[item.id] = row;
    }

    if (!columns) return fail('needs a columns: line');
    if (items.length < 2) return fail('needs at least two item rows');
    for (let ci = 0; ci < columns.length; ci++) {
        if (columns[ci]!.targets.length < 2) {
            return fail(`column ${ci + 1} needs at least two cards`);
        }
    }

    return {
        type: 'correspondence',
        attrs: {
            id: '',
            items,
            targetColumns: columns,
            key,
            solution,
            skills: [],
            workSpace: null,
        },
        content: graphPromptContent(prompt, ctx),
    };
}

/**
 * What a student SEES on a matching card, as a comparable string: its inline
 * content (whitespace runs collapsed, so `x  + 1` and `x + 1` are one card),
 * its image by URL, and its graph. Two cards with the same fingerprint are
 * indistinguishable on the page, so they must be one card.
 */
function sideFingerprint(side: {
    content: unknown;
    image?: { src: string };
    graph?: unknown;
}): string {
    return JSON.stringify(
        [side.content, side.image?.src ?? null, side.graph ?? null],
        (_k, v: unknown) => (typeof v === 'string' ? v.replace(/\s+/g, ' ') : v),
    );
}

export function parseMatchFence(src: string, ctx: Ctx): JSONContent | null {
    const fail = (msg: string): null => {
        ctx.warnings.add('Matching block: ' + msg + ' — imported as plain text.');
        return null;
    };

    let prompt = '';
    let solution: InlineNode[] | null = null;
    let hint: InlineNode[] | null = null;
    type Side = {
        id: string;
        content: InlineNode[];
        image?: { src: string; alt: string };
        graph?: { axis: typeof DEFAULT_CHOICE_AXIS; drawables: Record<string, unknown>[] };
    };
    const items: Side[] = [];
    const targets: Side[] = [];
    const key: Record<string, string> = {};
    // ONE CARD PER DISTINCT OPTION (stress test 2026-11-20). Several items may
    // share one option, and the key pairs item → card ID — so writing the same
    // option on two pair lines used to mint two identical-looking cards, and a
    // student who picked the "wrong" twin was marked wrong. An option whose
    // content, image and graph match an earlier one reuses that card; a
    // distractor that repeats a real option collapses into it the same way.
    const targetByFingerprint = new Map<string, Side>();
    const addTarget = (side: Side): Side => {
        const fp = sideFingerprint(side);
        const existing = targetByFingerprint.get(fp);
        if (existing) return existing;
        targetByFingerprint.set(fp, side);
        targets.push(side);
        return side;
    };

    const buildSide = (raw: string): Side | null => {
        const cleaned = raw.replace(/\\=/g, '=');
        // A `graph: <show-spec>` side is a static graph FIGURE (ChoiceGraph) —
        // "match the graph to its equation". Because a graph formula contains `=`,
        // prefer `->` as the pair separator on a graph line (y = 2x -> slope 2).
        const graphMatch = /^\s*graph:\s*(.+)$/i.exec(cleaned);
        if (graphMatch) {
            const graph = parseChoiceGraph(
                graphMatch[1]!.trim(),
                ctx,
                'Matching block',
            );
            if (graph) return { id: crypto.randomUUID(), content: [], graph };
            // parseChoiceGraph warned; fall through and treat as plain text.
        }
        const { text, image } = extractSideImage(cleaned);
        if (!text && !image) return null;
        return {
            id: crypto.randomUUID(),
            content: schemaInlineContent(text, ctx),
            ...(image ? { image } : {}),
        };
    };

    for (const { line, key: dkey, value } of readDirectives(src, FENCE_GRAMMAR.match)) {
        if (dkey !== undefined) {
            switch (dkey) {
                case 'prompt':
                    prompt = value;
                    break;
                case 'solution':
                    if (value) solution = schemaInlineContent(value, ctx);
                    break;
                case 'hint':
                    // S3: shown after a wrong check (schema-shortlist.md).
                    if (value) hint = schemaInlineContent(value, ctx);
                    break;
                case 'options': {
                    const unknown = readOptions(value, FENCE_GRAMMAR.match.options).unknown[0];
                    if (unknown) return fail(`unknown option "${unknown}"`);
                    break;
                }
                default:
                    everyKeyHandled(dkey);
            }
            continue;
        }

        // Option-only line (a distractor): "= 0" or "-> 0".
        const distractor = /^(?:=|->)\s*(.+)$/.exec(line);
        if (distractor) {
            const side = buildSide(distractor[1] ?? '');
            if (!side) return fail('a distractor line needs option text');
            addTarget(side);
            continue;
        }

        // Pair line. "->" wins when present; otherwise split on the LAST
        // unescaped " = " so equation-shaped items keep their equals signs.
        let leftRaw: string;
        let rightRaw: string;
        const arrow = line.indexOf(' -> ');
        if (arrow !== -1) {
            leftRaw = line.slice(0, arrow);
            rightRaw = line.slice(arrow + 4);
        } else {
            // Mask each escaped "\=" with a same-length sentinel so it can't be
            // chosen as the split point, while splitAt still indexes the original
            // line. A private-use codepoint (not a NUL byte \u2014 NUL made the whole
            // file read as binary to grep/rg) that teachers can't type.
            const splitAt = line.replace(/\\=/g, '\uE000\uE000').lastIndexOf(' = ');
            if (splitAt === -1) {
                return fail(
                    `unrecognized line "${line}" (pairs look like "item = option"; ` +
                        'distractors start with "=")',
                );
            }
            leftRaw = line.slice(0, splitAt);
            rightRaw = line.slice(splitAt + 3);
        }
        const item = buildSide(leftRaw);
        const target = buildSide(rightRaw);
        if (!item || !target) {
            return fail(`a pair line needs text on both sides ("${line}")`);
        }
        items.push(item);
        key[item.id] = addTarget(target).id;
    }

    if (items.length < 2) return fail('needs at least two "item = option" lines');
    if (targets.length < 2) {
        return fail(
            'needs at least two different options (every item names the same one — add a distractor line such as "= 0")',
        );
    }

    return {
        type: 'matching',
        attrs: {
            id: '',
            items,
            targets,
            key,
            solution,
            ...(hint ? { hint } : {}),
            skills: [],
            workSpace: null,
        },
        content: graphPromptContent(prompt, ctx),
    };
}

// ```order fence — the ordering DSL. One item per line, LISTED ORDER =
// CORRECT ORDER (students see them shuffled); leading list markers ("1.",
// "2)", "-") are tolerated decoration and stripped:
//   prompt: Put the steps in order.
//   1. Subtract 3 from both sides
//   2. Divide both sides by 2
//   3. Check the solution
//   solution: Undo operations in reverse.
export function parseOrderFence(src: string, ctx: Ctx): JSONContent | null {
    const fail = (msg: string): null => {
        ctx.warnings.add('Ordering block: ' + msg + ' — imported as plain text.');
        return null;
    };

    let prompt = '';
    let solution: InlineNode[] | null = null;
    let hint: InlineNode[] | null = null;
    const items: { id: string; content: InlineNode[] }[] = [];

    for (const { line, key: dkey, value } of readDirectives(src, FENCE_GRAMMAR.order)) {
        if (dkey !== undefined) {
            switch (dkey) {
                case 'prompt':
                    prompt = value;
                    break;
                case 'solution':
                    if (value) solution = schemaInlineContent(value, ctx);
                    break;
                case 'hint':
                    // S3: shown after a wrong check (schema-shortlist.md).
                    if (value) hint = schemaInlineContent(value, ctx);
                    break;
                case 'options': {
                    const unknown = readOptions(value, FENCE_GRAMMAR.order.options).unknown[0];
                    if (unknown) return fail(`unknown option "${unknown}"`);
                    break;
                }
                default:
                    everyKeyHandled(dkey);
            }
            continue;
        }

        const body = line.replace(/^(?:\d+[.)]|-)\s+/, '').trim();
        if (!body) return fail('an item line needs text');
        const content = schemaInlineContent(body, ctx);
        // An image-only item: images are not read inside an item, so it would
        // import, and print, as an empty box (Fable print stress pass F19).
        if (content.length === 0) {
            ctx.warnings.add(
                `Ordering block: item “${body.length > 60 ? body.slice(0, 57) + '…' : body}” has no text left — images are not read in ordering items, so it imports EMPTY. Describe the picture in words.`,
            );
        }
        items.push({ id: crypto.randomUUID(), content });
    }

    if (items.length < 2) return fail('needs at least two item lines');

    return {
        type: 'ordering',
        attrs: {
            id: '',
            items,
            solution,
            ...(hint ? { hint } : {}),
            skills: [],
            workSpace: null,
        },
        content: graphPromptContent(prompt, ctx),
    };
}
