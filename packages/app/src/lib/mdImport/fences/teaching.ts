// fences/teaching.ts — the teaching fences: ```objectives, ```explain, ```callout, ```worked, ```faded.
// Part of the paste/batch markdown importer; the public entry is lib/markdownToTiptap.ts.
// Split out of that file by review C9 (docs/design/c9-importer-fence-table.md); the code is unchanged.

import { matchDirective, readDirectives } from '../directives';
import { FENCE_GRAMMAR } from '../fenceGrammar';
import type { JSONContent } from '@tiptap/react';
import { fenceInline, parseBodyLines, unescapeMarkdown, unescapeMarkdownForMathText } from '../inline';
import type { Ctx } from '../model';

// ```objectives fence — a titled learning-objectives list (learning_objectives
// block). `title:` is optional (defaults to "Learning objectives"); every other
// non-empty line is one objective (inline; $math$ ok). A leading list marker
// (-, *, 1.) is stripped so a pasted markdown list Just Works.
export function parseObjectivesFence(src: string, ctx: Ctx): JSONContent | null {
    let title = 'Learning objectives';
    const items: JSONContent[] = [];

    for (const { line, key: dkey, value } of readDirectives(src, FENCE_GRAMMAR.objectives)) {
        if (dkey === 'title') {
            const v = unescapeMarkdown(value);
            if (v) title = v;
            continue;
        }

        const body = line.replace(/^(?:[-*]|\d+[.)])\s+/, '').trim();
        if (!body) continue;
        items.push({ type: 'paragraph', content: fenceInline(body, ctx, false) });
    }

    if (items.length === 0) {
        ctx.warnings.add(
            'Learning objectives block: needs at least one objective — imported as plain text.',
        );
        return null;
    }

    return { type: 'learningObjectives', attrs: { id: '', title }, content: items };
}

// ```explain fence — an ungraded self-explanation prompt (self_explanation
// block). Non-directive lines form the prompt (joined); an optional `starter:`
// line sets the textarea placeholder.
export function parseExplainFence(src: string, ctx: Ctx): JSONContent | null {
    let placeholder = '';
    const promptLines: string[] = [];

    for (const { line, key: dkey, value } of readDirectives(src, FENCE_GRAMMAR.explain)) {
        if (dkey === 'starter') {
            placeholder = value;
            continue;
        }
        promptLines.push(line);
    }

    if (promptLines.length === 0) {
        ctx.warnings.add(
            'Self-explanation block: needs a prompt — imported as plain text.',
        );
        return null;
    }

    return {
        type: 'selfExplanation',
        attrs: { id: '', placeholder },
        content: fenceInline(promptLines.join(' '), ctx, false),
    };
}

// ```callout fence — a tinted note box (callout block). An optional `variant:`
// line picks info / warning / success / note (default info; `tip` → success,
// `warn` → warning as friendly aliases); every other non-blank line joins into
// the inline body ($math$ ok). Content is inline only (the schema's callout body
// is InlineNode[]), so lines join with a space rather than becoming blocks.
const CALLOUT_VARIANTS: Record<string, string> = {
    info: 'info',
    warning: 'warning',
    warn: 'warning',
    success: 'success',
    note: 'note',
    tip: 'success',
};
export function parseCalloutFence(src: string, ctx: Ctx): JSONContent | null {
    let variant = 'info';
    const bodyLines: string[] = [];

    for (const { line, key: dkey, value } of readDirectives(src, FENCE_GRAMMAR.callout)) {
        if (dkey === 'variant') {
            const raw = value.toLowerCase();
            const mapped = CALLOUT_VARIANTS[raw];
            if (mapped) variant = mapped;
            else if (raw)
                ctx.warnings.add(
                    `Callout block: unknown variant “${raw}” (use info, warning, success, or note) — used info.`,
                );
            continue;
        }
        bodyLines.push(line);
    }

    if (bodyLines.length === 0) {
        ctx.warnings.add(
            'Callout block: needs body text — imported as plain text.',
        );
        return null;
    }

    return {
        type: 'callout',
        attrs: { id: '', variant },
        content: fenceInline(bodyLines.join(' '), ctx, false),
    };
}

// ```worked / ```faded fences — a worked example (or its faded, fill-in
// variant). `title:` optional; every other line is one body block via
// fenceBodyBlock. Worked disallows blanks (a {{…}} stays literal — the example
// shows the answer); faded allows them, so a {{…}} line becomes a fill-in step.
function parseExampleFence(
    src: string,
    ctx: Ctx,
    nodeType: 'workedExample' | 'fadedWorkedExample',
    defaultTitle: string,
    allowBlanks: boolean,
    label: string,
): JSONContent | null {
    let title = defaultTitle;
    // Strip this fence's own directive lines, then hand the rest to the shared
    // body grammar (list runs, #-headings, images, $$math$$, blanks). `title:`
    // stays here because an example's LAST title wins while a panel's FIRST one
    // sticks — folding that into the grouper would be a behaviour change
    // wearing a refactor's clothes.
    const body: string[] = [];
    const grammar = nodeType === 'workedExample' ? FENCE_GRAMMAR.worked : FENCE_GRAMMAR.faded;
    for (const rawLine of src.split('\n')) {
        const line = rawLine.trim();
        const t = matchDirective(line, grammar);
        if (t?.key === 'title') {
            // Rendered by MathText, so `\$` stays (see unescapeMarkdownForMathText).
            const v = unescapeMarkdownForMathText(t.value);
            if (v) title = v;
            continue;
        }
        body.push(line);
    }
    const blocks = parseBodyLines(body, ctx, allowBlanks, label);

    if (blocks.length === 0) {
        ctx.warnings.add(
            label + ': needs at least one body line — imported as plain text.',
        );
        return null;
    }

    return { type: nodeType, attrs: { id: '', title }, content: blocks };
}

export function parseWorkedFence(src: string, ctx: Ctx): JSONContent | null {
    return parseExampleFence(
        src,
        ctx,
        'workedExample',
        'Worked example',
        false,
        'Worked example block',
    );
}

export function parseFadedFence(src: string, ctx: Ctx): JSONContent | null {
    return parseExampleFence(
        src,
        ctx,
        'fadedWorkedExample',
        'Guided practice',
        true,
        'Faded worked example block',
    );
}
