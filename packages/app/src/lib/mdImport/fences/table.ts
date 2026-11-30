// fences/table.ts — tables: the ```table fence and bare pipe tables.
// Part of the paste/batch markdown importer; the public entry is lib/markdownToTiptap.ts.
// Split out of that file by review C9 (docs/design/c9-importer-fence-table.md); the code is unchanged.

import { readDirectives } from '../directives';
import { FENCE_GRAMMAR } from '../fenceGrammar';
import type { JSONContent } from '@tiptap/react';
import { fenceInline, findInline, mapInline, MATH_SCAN } from '../inline';
import { attrGet, type Ctx, type TokNode } from '../model';

// =============================================================================
// Tables — a bare GFM pipe table, and the ```table fence for a moved header axis
// -----------------------------------------------------------------------------
// Plan + rulings: docs/design/table-block.md R11 (frozen 2026-08-21, amended by
// T2). Two authored forms, and the reason there are two:
//
//   A BARE PIPE TABLE is the syntax authors already type, GitHub already
//   renders, and markdown-it already parses — so it is the normal way to write
//   one and needs no fence at all.
//
//   THE ```table FENCE exists because GFM cannot say "the headers run down the
//   LEFT". Algebra tables are as often transposed (x down the side, y across)
//   as not, and the a11y naming needs to know which axis carries the labels.
//   `header: row | column | both | none` says it; everything else about the
//   fence body is the same pipe syntax.
//
// TWO ENTRY POINTS, ONE CELL PIPELINE. The bare form arrives as markdown-it
// tokens (thead/tbody/tr/td with inline children already parsed); the fence
// form arrives as raw text, because a fence body is opaque to markdown-it. So
// the ROW/CELL delimiting differs and the CELL CONTENT path does not: both end
// at mapInline/fenceInline with blanks enabled, which is what keeps `**bold**`,
// `$math$` and `{{answer}}` meaning the same thing inside a cell as outside
// one. tableFormsAgree in the test file pins that the two produce identical
// output for identical content — the guard against the two paths drifting.
// =============================================================================

/** GFM's delimiter row: `|---|:--:|---:|`. Its colons are the alignment. */
const DELIMITER_ROW_RE = /^\s*\|?\s*:?-{1,}:?\s*(\|\s*:?-{1,}:?\s*)*\|?\s*$/;

/**
 * Split one pipe row into its cell texts.
 *
 * `\|` is GFM's escape for a literal pipe inside a cell, so the split is on
 * pipes NOT preceded by a backslash, and the escape is removed afterwards —
 * otherwise a cell reading "a \| b" would become two cells and silently
 * re-shape the table.
 */
function splitPipeRow(line: string): string[] {
    const trimmed = line.trim().replace(/^\|/, '').replace(/\|\s*$/, '');
    // A `|` inside a `{{…}}` blank (its alternates, `?hint`, `!mistake`) or
    // inside `$…$` math (`$|x|$`) is THAT construct's, never a cell boundary
    // (stress test 2026-11-20: `{{=14 | !12 :: …}}` became two cells, the
    // answer shown as text and ungraded). The bare-table path gets the same
    // rule from escapeBlankPipesOnTableLines + extractMath before markdown-it.
    const guarded = cellGuardedRanges(trimmed);
    const cells: string[] = [];
    let start = 0;
    for (let i = 0; i < trimmed.length; i++) {
        if (trimmed[i] !== '|' || trimmed[i - 1] === '\\') continue;
        if (guarded.some(([a, b]) => i > a && i < b)) continue;
        cells.push(trimmed.slice(start, i));
        start = i + 1;
    }
    cells.push(trimmed.slice(start));
    return cells.map((cell) => cell.replace(/\\\|/g, '|').trim());
}

/** `{{…}}` blank spans on one line (no nesting — a blank body forbids braces). */
const LINE_BLANK_RE = /\{\{[^{}\n]*\}\}/g;

/**
 * Index ranges [start, end) on a pipe row whose `|` characters belong to a
 * blank or a math span rather than to the table. Code spans are NOT guarded:
 * GFM splits a code span on `|` too, and the two table forms must agree.
 */
function cellGuardedRanges(line: string): [number, number][] {
    const ranges: [number, number][] = [];
    const code: [number, number][] = [];
    for (const m of line.matchAll(MATH_SCAN)) {
        const at = m.index ?? 0;
        if (m[1] !== undefined) code.push([at, at + m[0].length]);
        else ranges.push([at, at + m[0].length]);
    }
    for (const m of line.matchAll(LINE_BLANK_RE)) {
        const at = m.index ?? 0;
        if (code.some(([a, b]) => at >= a && at < b)) continue;
        ranges.push([at, at + m[0].length]);
    }
    return ranges;
}

/**
 * The BARE-table half of the cell rule above. markdown-it splits a GFM row on
 * every unescaped `|`, so on any line that could be a table row (it carries a
 * `|` outside its blanks), each `|` INSIDE a `{{…}}` is given GFM's own escape,
 * `\|`, before the parse. markdown-it removes that escape again — in a cell and
 * in ordinary prose alike — so the blank arrives with its alternates intact,
 * exactly as the hand-escaped spelling always did. Fenced code blocks (every
 * ``` fence, ```table included) and inline code are left alone: a fence body
 * is opaque to markdown-it and its own line grammar decides what `|` means.
 */
export function escapeBlankPipesOnTableLines(src: string): string {
    let fence: { char: string; len: number } | null = null;
    return src
        .split('\n')
        .map((line) => {
            const marker = /^\s{0,3}(`{3,}|~{3,})/.exec(line);
            if (marker) {
                const run = marker[1]!;
                if (!fence) {
                    fence = { char: run[0]!, len: run.length };
                    return line;
                }
                if (run[0] === fence.char && run.length >= fence.len && line.trim() === run) {
                    fence = null;
                }
                return line;
            }
            if (fence || !line.includes('{{')) return line;
            if (!line.replace(LINE_BLANK_RE, '').includes('|')) return line;
            const code = [...line.matchAll(/(`+)[\s\S]*?\1/g)].map(
                (m): [number, number] => [m.index ?? 0, (m.index ?? 0) + m[0].length],
            );
            return line.replace(LINE_BLANK_RE, (blank, at: number) =>
                code.some(([a, b]) => at >= a && at < b)
                    ? blank
                    : blank.replace(/(?<!\\)\|/g, '\\|'),
            );
        })
        .join('\n');
}

/**
 * A table cell that still holds half a blank — `{{` with no `}}`, or the
 * reverse — is a blank the row split cut in two. The split above should make
 * that impossible for a well-formed blank; this is the net under it, so a
 * broken cell is NAMED rather than imported as silent, ungraded text.
 */
function warnHalfBlankCell(cell: string, ctx: Ctx): void {
    const rest = cell.replace(LINE_BLANK_RE, '');
    if (rest.includes('{{') || rest.includes('}}')) {
        ctx.warnings.add(
            `Table: the cell “${cell.trim()}” holds an unclosed {{…}} blank — it imported as plain text. Close it as {{answer}} inside one cell.`,
        );
    }
}

/** Per-column alignment from a delimiter row, or null when it carries none. */
function alignsFromDelimiter(line: string): ('left' | 'center' | 'right')[] | null {
    const cells = splitPipeRow(line);
    let authored = false;
    const aligns = cells.map((cell) => {
        const left = cell.startsWith(':');
        const right = cell.endsWith(':');
        if (left || right) authored = true;
        if (left && right) return 'center' as const;
        if (right) return 'right' as const;
        return 'left' as const;
    });
    // NO colons anywhere → the author expressed no alignment, so the attr stays
    // absent and the table re-serializes byte-identically (the schema's
    // optional-no-default discipline).
    return authored ? aligns : null;
}

/** Per-column alignment for a BARE table, from markdown-it's own cell attrs. */
export function alignsFromTokenTable(
    node: TokNode,
): ('left' | 'center' | 'right')[] | null {
    let firstRow: TokNode | null = null;
    const findRow = (n: TokNode) => {
        if (firstRow) return;
        if (n.token.type === 'tr_open') {
            firstRow = n;
            return;
        }
        n.children.forEach(findRow);
    };
    findRow(node);
    if (!firstRow) return null;

    let authored = false;
    const aligns: ('left' | 'center' | 'right')[] = [];
    for (const cell of (firstRow as TokNode).children) {
        if (cell.token.type !== 'th_open' && cell.token.type !== 'td_open') continue;
        const style = attrGet(cell.token, 'style') ?? '';
        if (style.includes('text-align:center')) {
            aligns.push('center');
            authored = true;
        } else if (style.includes('text-align:right')) {
            aligns.push('right');
            authored = true;
        } else {
            // markdown-it emits `text-align:left` for `:---` and NO style at
            // all for `---`, so an explicit left is authored and a bare one is
            // not — which is what keeps an unaligned table's attr absent.
            if (style.includes('text-align:left')) authored = true;
            aligns.push('left');
        }
    }
    return authored ? aligns : null;
}

/** The header axis a ```table fence asked for. */
interface TableHeaderAxis {
    headerRow: boolean;
    headerColumn: boolean;
}

/** Build the editor node from already-resolved cell content. */
function tableNode(
    rows: JSONContent[][][],
    axis: TableHeaderAxis,
    aligns: ('left' | 'center' | 'right')[] | null,
): JSONContent {
    // RECTANGULAR, always. GFM drops cells past the header's width and pads
    // short rows, and this format has no merged cells at all (they are not
    // supported and not planned), so a ragged table is always an authoring
    // slip rather than an intent.
    const width = Math.max(...rows.map((cells) => cells.length), 1);
    return {
        type: 'table',
        attrs: {
            id: '',
            headerRow: axis.headerRow,
            headerColumn: axis.headerColumn,
            showCellLabels: true,
            ...(aligns ? { columnAligns: aligns.slice(0, width) } : {}),
        },
        content: rows.map((cells) => ({
            type: 'tableRow',
            content: Array.from({ length: width }, (_, i) => {
                const content = cells[i] ?? [];
                return {
                    type: 'tableCell',
                    content: [
                        content.length > 0
                            ? { type: 'tableCellPara', content }
                            : { type: 'tableCellPara' },
                    ],
                };
            }),
        })),
    };
}

/**
 * A bare GFM pipe table, from markdown-it's own token tree.
 *
 * The inline content of every cell is already parsed here, so this walks
 * tokens rather than text and hands each cell's children to mapInline with
 * blanks LIVE — a `{{9.00}}` in a cell is a blank exactly as it is in prose.
 */
export function parseTableTokens(node: TokNode, ctx: Ctx): JSONContent | null {
    const rows: JSONContent[][][] = [];
    let sawHeader = false;

    const visitRow = (rowNode: TokNode) => {
        const cells: JSONContent[][] = [];
        for (const cellNode of rowNode.children) {
            if (cellNode.token.type !== 'th_open' && cellNode.token.type !== 'td_open') {
                continue;
            }
            const inline = findInline(cellNode);
            if (inline) warnHalfBlankCell(inline.content, ctx);
            cells.push(inline ? mapInline(inline.children ?? [], ctx, true) : []);
        }
        if (cells.length > 0) rows.push(cells);
    };

    const walk = (n: TokNode) => {
        if (n.token.type === 'thead_open') sawHeader = true;
        if (n.token.type === 'tr_open') {
            visitRow(n);
            return;
        }
        n.children.forEach(walk);
    };
    walk(node);

    if (rows.length === 0) return null;
    // markdown-it only parses a table WITH a delimiter row, and GFM requires the
    // row above it to be the header — so a bare pipe table always has one.
    return tableNode(rows, { headerRow: sawHeader, headerColumn: false }, null);
}

/**
 * The ```table fence: the same pipe syntax, plus a `header:` axis.
 *
 * Alignment is read here (not in the token path) because the fence body is raw
 * text: markdown-it never saw the delimiter row, so its colons are ours to
 * interpret. The bare form gets its alignment the same way — see the caller.
 */
export function parseTableFence(src: string, ctx: Ctx): JSONContent | null {
    let axis: TableHeaderAxis = { headerRow: true, headerColumn: false };
    let aligns: ('left' | 'center' | 'right')[] | null = null;
    const rows: JSONContent[][][] = [];

    for (const { line, key: dkey, value: rawValue } of readDirectives(src, FENCE_GRAMMAR.table)) {
        if (dkey === 'header') {
            const value = rawValue.toLowerCase();
            if (value === 'row') axis = { headerRow: true, headerColumn: false };
            else if (value === 'column') axis = { headerRow: false, headerColumn: true };
            else if (value === 'both') axis = { headerRow: true, headerColumn: true };
            else if (value === 'none') axis = { headerRow: false, headerColumn: false };
            else
                ctx.warnings.add(
                    `Table block: unknown header “${value}” (use row, column, both, or none) — used row.`,
                );
            continue;
        }

        // The delimiter row is a SEPARATOR, never content: it carries the
        // alignment and then disappears, exactly as it does in a bare table.
        if (DELIMITER_ROW_RE.test(line) && line.includes('-')) {
            aligns = alignsFromDelimiter(line);
            continue;
        }

        if (!line.includes('|')) {
            ctx.warnings.add(
                `Table block: “${line}” is not a table row (rows look like “| a | b |”) — ignored.`,
            );
            continue;
        }

        rows.push(
            splitPipeRow(line).map((cell) => {
                warnHalfBlankCell(cell, ctx);
                return fenceInline(cell, ctx, true);
            }),
        );
    }

    if (rows.length === 0) {
        ctx.warnings.add('Table block: needs at least one row — imported as plain text.');
        return null;
    }
    return tableNode(rows, axis, aligns);
}
