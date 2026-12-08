// fences/columns.ts — the ```columns fence.
// Part of the paste/batch markdown importer; the public entry is lib/markdownToTiptap.ts.
// Split out of that file by review C9 (docs/design/c9-importer-fence-table.md); the code is unchanged.

import { parseFigureFence } from '../../figureFence';
import { matchDirective, readOptions } from '../directives';
import { FENCE_GRAMMAR } from '../fenceGrammar';
import type { JSONContent } from '@tiptap/react';
import { parseShowDrawable } from './plots';
import { parseBodyLines } from '../inline';
import type { Ctx } from '../model';

// ```columns fence — an authored multi-column (side-by-side) row. Columns are
// separated by a line that is exactly `---`; an `options:` line anywhere sets
// ROW-level properties (`ruled` / `unruled`, the gridLines tri-state); every
// other non-blank line in a segment becomes one block via parseBodyLines (a paragraph, a $$…$$ math block,
// or a {{blank}} fill-in). 2–6 columns; an empty segment seeds an empty
// paragraph (a column needs ≥1 block). Emits a strict-grid `row` node directly —
// wrapBlocksStrict passes it through at the top level while wrapping the bare
// blocks around it. Line-per-block, like ```worked/```faded (rich per-column
// content — nested lists/headings — is editor-only; the fence is for simple
// side-by-side text).
export function parseColumnsFence(src: string, ctx: Ctx): JSONContent | null {
    // `gridLines` is a ROW property, so its directive is pulled out BEFORE the
    // fence is cut into columns — an options line describes the whole row, and
    // a row has no position inside itself. Recognising it anywhere in the fence
    // is what makes `options: ruled` mean the same thing above the first `---`
    // and below the last one, which is the only behaviour an author can
    // predict without reading this function.
    //
    // The tri-state is the point, not a boolean: `ruled` forces the box ON,
    // `unruled` forces it OFF, and saying nothing stays 'inherit' so the
    // activity-wide ⚙ toggle governs. A teacher who ruled the whole activity
    // needs a way to opt ONE row out, and that is what `unruled` is for.
    let gridLines: 'inherit' | 'on' | 'off' = 'inherit';

    // Split into column segments on a `---` divider line. Only `---` ends a
    // segment; blank lines inside one are kept (and ignored by a figure).
    const segments: string[][] = [[]];
    for (const rawLine of src.split('\n')) {
        if (rawLine.trim() === '---') {
            segments.push([]);
            continue;
        }
        segments[segments.length - 1]!.push(rawLine);
    }

    // T7b (Y7 geometry, confirmed by the curriculum side in C-36): a segment
    // whose first non-blank line is `figure:` is read WHOLE as one ```figure —
    // the same grammar, no nested fence (the AI already wraps its whole reply
    // in a ``` block, so a third fence level is where drafting models fail).
    const figureProblem = (msg: string): void => {
        ctx.warnings.add(msg);
        ctx.figureProblems.push(msg);
    };
    let figureColumns = 0;
    const captions: string[] = [];
    const applyOptions = (value: string): void => {
        const { words, unknown } = readOptions(value, FENCE_GRAMMAR.columns.options);
        for (const opt of unknown)
            ctx.warnings.add(
                `Columns block: unknown option “${opt}” (use ruled or unruled) — ignored.`,
            );
        for (const opt of words) {
            if (opt === 'ruled') gridLines = 'on';
            else if (opt === 'unruled') gridLines = 'off';
        }
    };
    const columns: JSONContent[] = segments.map((lines) => {
        // The first line that is not blank and not the row's `options:` line:
        // `options: ruled` written ABOVE `figure:` is still the row's option
        // and still a figure column — read as text, the figure printed its own
        // source (Fable print stress pass F19).
        const isOptions = (l: string) => matchDirective(l.trim(), FENCE_GRAMMAR.columns)?.key === 'options';
        const first = lines.findIndex((l) => l.trim() !== '' && !isOptions(l));
        const firstKey = first === -1 ? null : matchDirective(lines[first]!.trim(), FENCE_GRAMMAR.columns);
        const marker = firstKey?.key === 'figure' ? firstKey : null;
        if (marker) {
            for (const line of lines.slice(0, first)) {
                if (isOptions(line)) applyOptions(matchDirective(line.trim(), FENCE_GRAMMAR.columns)!.value);
            }
            figureColumns++;
            // `figure: A` — the text after the colon is the figure's CAPTION
            // (side-by-side figures, 2026-10-04; confirmed by the curriculum
            // side in C-50): the letter a "which diagram?" question names, or a
            // word. It is handed to the figure parser as a `caption:` line, so
            // a standalone ```figure and a figure column share one rule.
            const captionText = marker.value;
            // An `options:` line sets the WHOLE row, so inside a figure column
            // it would be ambiguous: refused there (C-36), valid in text columns.
            const body: string[] = [];
            for (const line of lines.slice(first + 1)) {
                if (matchDirective(line.trim(), FENCE_GRAMMAR.columns)?.key === 'options') {
                    figureProblem(
                        `Columns block figure: "${line.trim()}" — options: sets the whole row, so it goes in a text column, never a figure column; the line was skipped.`,
                    );
                    continue;
                }
                body.push(line);
            }
            if (captionText !== '') body.unshift(`caption: ${captionText}`);
            const fig = parseFigureFence(body.join('\n'), (line) => parseShowDrawable(line));
            for (const problem of fig.problems) figureProblem(problem);
            if (fig.attrs?.caption) captions.push(fig.attrs.caption);
            // A column is `block+`: an undrawable figure leaves an empty
            // paragraph, never the fence source (ER-12b).
            return {
                type: 'column',
                content: fig.attrs
                    ? [{ type: 'graphFigure', attrs: { id: crypto.randomUUID(), ...fig.attrs } }]
                    : [{ type: 'paragraph' }],
            };
        }

        // A text column. `gridLines` is a ROW property, so its directive is
        // recognised in ANY text column — an options line describes the whole
        // row, and a row has no position inside itself, which is what makes
        // `options: ruled` mean the same thing above the first `---` and below
        // the last one.
        //
        // The tri-state is the point, not a boolean: `ruled` forces the box ON,
        // `unruled` forces it OFF, and saying nothing stays 'inherit' so the
        // activity-wide ⚙ toggle governs. A teacher who ruled the whole activity
        // needs a way to opt ONE row out, and that is what `unruled` is for.
        const text: string[] = [];
        for (const rawLine of lines) {
            const directive = matchDirective(rawLine.trim(), FENCE_GRAMMAR.columns);
            if (directive?.key !== 'options') {
                text.push(rawLine);
                continue;
            }
            applyOptions(directive.value);
        }
        // Column.blocks is the FULL Block union, so a column takes the same
        // body grammar an example does — lists, headings and images included.
        const blocks = parseBodyLines(text, ctx, true, 'Columns block');
        // A column's content is `block+` — seed an empty paragraph when the
        // segment held nothing.
        if (blocks.length === 0) blocks.push({ type: 'paragraph' });
        return { type: 'column', content: blocks };
    });

    // A row holding a figure column has 2, 3 OR 4 columns (was exactly 2 until
    // the small-figure label scale landed, 2026-10-04: the viewer now enlarges
    // a figure's labels to suit its share of the row). Five or more is still
    // refused — a fifth of a row is narrower than the scale was built for.
    if (figureColumns > 0 && columns.length > 4) {
        figureProblem(
            `Columns block: a row with a figure: column takes at most 4 columns (this one has ${columns.length}) — at narrower widths the figure's labels are too small to read.`,
        );
    }
    // Two figures in one row with the same caption (C-50, condition 1): the
    // question below would name both. Compared without case, so "a" and "A"
    // collide too.
    const seenCaptions = new Set<string>();
    for (const caption of captions) {
        const key = caption.toLowerCase();
        if (seenCaptions.has(key)) {
            figureProblem(
                `Columns block: two figures in this row are both captioned "${caption}" — give each figure its own letter.`,
            );
        }
        seenCaptions.add(key);
    }

    if (columns.length < 2) {
        ctx.warnings.add(
            'Columns block: needs at least two columns (divide them with a `---` line) — imported as plain text.',
        );
        return null;
    }
    if (columns.length > 6) {
        ctx.warnings.add(
            'Columns block: at most 6 columns — the extra columns were dropped.',
        );
        columns.length = 6;
    }

    return {
        type: 'row',
        attrs: { id: '', gridLines },
        content: columns,
    };
}
