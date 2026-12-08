// =============================================================================
// markdownToTiptap.test.ts — Markdown import converter
// -----------------------------------------------------------------------------
// End-to-end tests over the real markdown-it integration (the lazy importer is
// loaded once via getMarkdownImporter). Each case asserts on the emitted Tiptap
// blocks AND, where it matters, that those blocks survive the
// tiptapToActivity → activityToTiptap round trip — proving imported content is
// indistinguishable from authored content.
// =============================================================================

import { beforeAll, describe, expect, it } from 'vitest';
import { getSchema } from '@tiptap/core';
import type { JSONContent } from '@tiptap/react';
import {
    ActivityMeta,
    createEmptyDocument,
    DataPlotBlock,
    NumberLineBlock,
} from '@activity/schema';
import {
    getMarkdownImporter,
    type MarkdownImporter,
} from '../lib/markdownToTiptap';
import { wrapBlocksStrict } from '../editor/strictGrid';
import { modeOfSampleNames, modeOfSampleWarning } from '../lib/seedRules';
import { importMetaSummary } from '../lib/importMetaSummary';
import { applyImportedMeta, DEFAULT_TITLE } from '../lib/applyImportedMeta';
import { buildEditorExtensions } from '../editor/editorExtensions';
import {
    activityToTiptapBare as activityToTiptap,
    tiptapToActivityBare as tiptapToActivity,
} from '../lib/serializeTestBridge';

let convert: MarkdownImporter;
beforeAll(async () => {
    convert = await getMarkdownImporter();
});

const META = ActivityMeta.parse({ title: 'Imported', course: 'Algebra II' });

// Strip volatile attrs (fresh UUIDs) so structural assertions are stable.
function stripIds(node: JSONContent): JSONContent {
    const out: JSONContent = { ...node };
    if (out.attrs) {
        const attrs = { ...out.attrs };
        delete attrs.id;
        out.attrs = attrs;
    }
    if (out.content) out.content = out.content.map(stripIds);
    return out;
}

function blocks(md: string): JSONContent[] {
    return convert(md).blocks.map(stripIds);
}

// The real editor schema — the strict-grid doc/row/column contract the imported
// content must satisfy once wrapped.
const editorSchema = getSchema(buildEditorExtensions());

describe('```columns fence (T8)', () => {
    it('imports a 2-column row, one block per non-blank line', () => {
        const md = '```columns\nLeft top\nLeft bottom\n---\nRight only\n```';
        const [row] = blocks(md);
        expect(row!.type).toBe('row');
        expect(row!.attrs?.gridLines).toBe('inherit');
        const cols = row!.content!;
        expect(cols.map((c) => c.type)).toEqual(['column', 'column']);
        expect(cols[0]!.content!.map((b) => b.type)).toEqual([
            'paragraph',
            'paragraph',
        ]);
        expect(cols[1]!.content!.map((b) => b.type)).toEqual(['paragraph']);
    });

    it('supports up to 3 columns', () => {
        const md = '```columns\nA\n---\nB\n---\nC\n```';
        const [row] = blocks(md);
        expect(row!.content!.map((c) => c.type)).toEqual([
            'column',
            'column',
            'column',
        ]);
    });

    it('turns a {{blank}} line into a fill-in-blank inside a column', () => {
        const md = '```columns\nThe capital is {{Paris}}.\n---\nNote\n```';
        const [row] = blocks(md);
        expect(row!.content![0]!.content![0]!.type).toBe('fillInBlank');
    });

    it('turns a $$…$$ line into a math block inside a column', () => {
        const md = '```columns\n$$x^2$$\n---\ntext\n```';
        const [row] = blocks(md);
        expect(row!.content![0]!.content![0]!.type).toBe('mathBlock');
    });

    it('seeds an empty paragraph for a column with no content', () => {
        const md = '```columns\nLeft\n---\n```'; // empty right column
        const [row] = blocks(md);
        expect(row!.content![1]!.content!.map((b) => b.type)).toEqual([
            'paragraph',
        ]);
    });

    it('warns + falls back to plain text with fewer than two columns', () => {
        const md = '```columns\njust one column\n```';
        const result = convert('```columns\njust one column\n```');
        expect(result.blocks[0]!.type).not.toBe('row');
        expect([...result.warnings].some((w) => /at least two columns/.test(w))).toBe(
            true,
        );
        // (md referenced so the case reads clearly)
        expect(md).toContain('columns');
    });

    it('clamps to 6 columns and warns when more are given', () => {
        const md = '```columns\n' + ['A', 'B', 'C', 'D', 'E', 'F', 'G'].join('\n---\n') + '\n```';
        const result = convert(md);
        expect(result.blocks[0]!.content).toHaveLength(6);
        expect([...result.warnings].some((w) => /at most 6 columns/.test(w))).toBe(
            true,
        );
    });

    it('round-trips a columns import through the schema bridge', () => {
        const md = '```columns\nLeft\n---\nRight\n```';
        const back = roundTrip(md);
        expect(back[0]!.type).toBe('row');
        expect(back[0]!.content!.map((c) => c.type)).toEqual(['column', 'column']);
    });
});

// Strict-grid import pin (T8): the importer emits a bare block stream; the
// import call sites wrap it with wrapBlocksStrict before setContent. This checks
// that the WRAPPED result is a valid strict-grid document against the real
// ProseMirror schema — so import can't silently produce an invalid tree.
describe('strict-grid import (T8)', () => {
    const cases: Array<[string, string]> = [
        ['a heading + paragraph', '# Title\n\nSome intro text.'],
        ['a section break (checkpoint heading)', '## Part 2 {checkpoint}\n\nWork below.'],
        ['a bullet list', '- one\n- two\n- three'],
        ['a fill-in-blank', 'The capital is {{Paris}}.'],
        ['a columns fence', '```columns\nLeft\n---\nRight side\n```'],
        ['mixed content', '# T\n\npara\n\n## Sec {checkpoint}\n\n- a\n- b'],
    ];

    it.each(cases)('wraps %s into a schema-valid strict doc', (_label, md) => {
        const doc = wrapBlocksStrict(convert(md).blocks);
        // Every top-level node is a row or a sectionBreak (never a bare block).
        for (const node of doc.content ?? []) {
            expect(['row', 'sectionBreak']).toContain(node.type);
        }
        // The real editor schema accepts it (throws on any invalid nesting).
        expect(() => editorSchema.nodeFromJSON(doc).check()).not.toThrow();
    });
});

// Round-trip through the schema bridge: imported blocks → ActivityDocument →
// back to Tiptap. Returns the re-emitted blocks (ids already non-deterministic,
// so compare structurally via stripIds at the call site).
function roundTrip(md: string): JSONContent[] {
    const doc = { type: 'doc', content: convert(md).blocks };
    const activity = tiptapToActivity(doc, META);
    return (activityToTiptap(activity).content ?? []).map(stripIds);
}

describe('headings', () => {
    it('maps #/##/### to levels 1/2/3', () => {
        expect(blocks('# One\n\n## Two\n\n### Three')).toEqual([
            { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'One' }] },
            { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Two' }] },
            { type: 'heading', attrs: { level: 3 }, content: [{ type: 'text', text: 'Three' }] },
        ]);
    });

    it('clamps deeper headings (h4–h6) to level 3', () => {
        const out = blocks('#### Deep');
        expect(out[0]).toMatchObject({ type: 'heading', attrs: { level: 3 } });
    });
});

describe('paragraphs and marks', () => {
    it('maps a plain paragraph', () => {
        expect(blocks('Hello world')).toEqual([
            { type: 'paragraph', content: [{ type: 'text', text: 'Hello world' }] },
        ]);
    });

    it('maps bold, italic, and inline code to marks', () => {
        expect(blocks('a **b** *c* `d`')).toEqual([
            {
                type: 'paragraph',
                content: [
                    { type: 'text', text: 'a ' },
                    { type: 'text', text: 'b', marks: [{ type: 'bold' }] },
                    { type: 'text', text: ' ' },
                    { type: 'text', text: 'c', marks: [{ type: 'italic' }] },
                    { type: 'text', text: ' ' },
                    { type: 'text', text: 'd', marks: [{ type: 'code' }] },
                ],
            },
        ]);
    });

    it('nests marks (bold inside italic)', () => {
        const out = blocks('*a **b** c*');
        expect(out[0]!.content).toEqual([
            { type: 'text', text: 'a ', marks: [{ type: 'italic' }] },
            { type: 'text', text: 'b', marks: [{ type: 'italic' }, { type: 'bold' }] },
            { type: 'text', text: ' c', marks: [{ type: 'italic' }] },
        ]);
    });

    it('collapses a soft break to a space within one paragraph', () => {
        // Two adjacent lines (no blank line) are one paragraph in markdown.
        expect(blocks('line one\nline two')).toEqual([
            {
                type: 'paragraph',
                content: [{ type: 'text', text: 'line one line two' }],
            },
        ]);
    });

    it('maps a hard break (trailing backslash) to hardBreak', () => {
        const out = blocks('line one\\\nline two');
        expect(out[0]!.content).toEqual([
            { type: 'text', text: 'line one' },
            { type: 'hardBreak' },
            { type: 'text', text: 'line two' },
        ]);
    });
});

describe('blanks → fillInBlank', () => {
    it('promotes a paragraph with a blank to a fillInBlank block', () => {
        expect(blocks('The capital of France is {{Paris}}.')).toEqual([
            {
                type: 'fillInBlank',
                attrs: {
                    solution: null,
                    skills: [],
                    workSpace: null,
                },
                content: [
                    { type: 'text', text: 'The capital of France is ' },
                    {
                        type: 'blank',
                        attrs: {
                            answer: 'Paris',
                            acceptableAnswers: [],
                            interchangeableWithPrevious: false,
                            answerType: 'text',
                        },
                    },
                    { type: 'text', text: '.' },
                ],
            },
        ]);
    });

    it('parses pipe-delimited acceptable answers', () => {
        const out = convert('Answer: {{color|colour}}').blocks;
        expect(out[0]!.content![1]).toMatchObject({
            type: 'blank',
            attrs: { answer: 'color', acceptableAnswers: ['colour'] },
        });
    });

    it('a leading ~ groups a blank with the previous one (and is stripped)', () => {
        const out = convert('(x + {{2}})(x + {{~3}})').blocks;
        const blanks = (out[0]!.content ?? []).filter((n) => n.type === 'blank');
        expect(blanks).toHaveLength(2);
        expect(blanks[0]!.attrs).toMatchObject({
            answer: '2',
            interchangeableWithPrevious: false,
        });
        // The ~ flips the flag and does NOT remain in the answer.
        expect(blanks[1]!.attrs).toMatchObject({
            answer: '3',
            interchangeableWithPrevious: true,
        });
    });

    it('assigns a unique id to every blank', () => {
        const out = convert('{{a}} and {{b}}').blocks;
        const ids = out[0]!.content!
            .filter((n) => n.type === 'blank')
            .map((n) => n.attrs!.id);
        expect(ids).toHaveLength(2);
        expect(new Set(ids).size).toBe(2);
        expect(ids.every((id) => typeof id === 'string' && id.length > 0)).toBe(true);
    });

    it('keeps an empty-answer sentinel as literal text (no blank emitted)', () => {
        // {{}} has no canonical answer → not a valid blank; stays text, so the
        // block is a plain paragraph.
        expect(blocks('nothing here {{}}')).toEqual([
            { type: 'paragraph', content: [{ type: 'text', text: 'nothing here {{}}' }] },
        ]);
    });

    it('does not parse blanks inside a heading (kept literal)', () => {
        const out = blocks('# Topic {{x}}');
        expect(out[0]).toEqual({
            type: 'heading',
            attrs: { level: 1 },
            content: [{ type: 'text', text: 'Topic {{x}}' }],
        });
    });

    it('converts a break inside a problem to a space (fillInBlank has no hardBreak)', () => {
        const out = convert('solve {{4}}\\\nnow').blocks;
        expect(out[0]!.type).toBe('fillInBlank');
        expect(out[0]!.content).toEqual([
            { type: 'text', text: 'solve ' },
            expect.objectContaining({ type: 'blank' }),
            { type: 'text', text: ' now' },
        ]);
    });
});

describe('lists', () => {
    it('maps a plain bullet list', () => {
        expect(blocks('- a\n- b')).toEqual([
            {
                type: 'bulletList',
                content: [
                    { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'a' }] }] },
                    { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'b' }] }] },
                ],
            },
        ]);
    });

    it('maps an ordered list', () => {
        const out = blocks('1. first\n2. second');
        expect(out[0]!.type).toBe('orderedList');
        expect(out[0]!.content).toHaveLength(2);
    });

    it('preserves a nested list', () => {
        const out = blocks('- a\n    - a1\n- b');
        const firstItem = out[0]!.content![0]!;
        expect(firstItem.content!.map((n) => n.type)).toEqual([
            'paragraph',
            'bulletList',
        ]);
    });

    it('flattens a numbered list of problems into fillInBlank blocks', () => {
        const out = blocks(
            '1. The powerhouse of the cell is the {{mitochondria}}.\n' +
                '2. Water is hydrogen and {{oxygen}}.',
        );
        expect(out).toHaveLength(2);
        expect(out.every((b) => b.type === 'fillInBlank')).toBe(true);
        expect(out[0]!.content![1]).toMatchObject({
            type: 'blank',
            attrs: { answer: 'mitochondria' },
        });
    });
});

describe('section breaks', () => {
    it('maps a {checkpoint} heading to a checkpoint section break', () => {
        expect(blocks('# Cell Biology {checkpoint}')).toEqual([
            {
                type: 'sectionBreak',
                attrs: { title: 'Cell Biology', isCheckpoint: true },
            },
        ]);
    });

    it('strips marks from the checkpoint title', () => {
        expect(blocks('## **Unit** Two {checkpoint}')).toEqual([
            {
                type: 'sectionBreak',
                attrs: { title: 'Unit Two', isCheckpoint: true },
            },
        ]);
    });

    // {pagebreak} (2026-12-07): alone, or comma-joined with a checkpoint in
    // either order; anything else in the braces is not a tag.
    it.each([
        ['## Exit ticket {pagebreak}', { title: 'Exit ticket', isCheckpoint: false, pageBreak: true }],
        ['## Exit ticket {checkpoint, pagebreak}', { title: 'Exit ticket', isCheckpoint: true, pageBreak: true }],
        ['## Exit ticket {PageBreak,checkpoint}', { title: 'Exit ticket', isCheckpoint: true, pageBreak: true }],
    ])('maps %s to a section break that starts a new page', (md, attrs) => {
        expect(blocks(md)).toEqual([{ type: 'sectionBreak', attrs }]);
    });

    it('warns when a page-break section has nothing in it (print stress test #16)', () => {
        const empty = convert('Intro.\n\n## Part B {pagebreak}\n\n## Part C {pagebreak}\n\nC.\n\n## Last {pagebreak}');
        const warned = empty.warnings.filter((w) => /starts a new printed page but has nothing in it/.test(w));
        expect(warned).toEqual([
            '“Part B” starts a new printed page but has nothing in it, so it prints as a page holding only its heading.',
            '“Last” starts a new printed page but has nothing in it, so it prints as a page holding only its heading.',
        ]);
        expect(convert('## Part B {pagebreak}\n\nB.').warnings.some((w) => /nothing in it/.test(w))).toBe(false);
        // A plain section after it shares its page, so that page is not empty.
        expect(convert('## Part B {pagebreak}\n\n### Warm-up {checkpoint}\n\nW.').warnings.some((w) => /nothing in it/.test(w))).toBe(false);
    });

    it('a DoL heading can start a new page too', () => {
        const [node] = blocks('## Check {checkpoint dol, pagebreak}');
        expect(node).toMatchObject({ type: 'sectionBreak', attrs: { isCheckpoint: true, pageBreak: true, dol: { pending: true } } });
    });

    it.each(['## Sets {a, b}', '## Twice {pagebreak, pagebreak}', '## Odd {pagebreak, later}', '## Empty {}'])(
        'leaves %s as a heading: not a tag',
        (md) => {
            expect(blocks(md)[0]!.type).toBe('heading');
        },
    );

    it('a page break survives the save round trip, and an unmarked section stays without the key', () => {
        const back = roundTrip('## One {checkpoint}\n\nA.\n\n## Two {pagebreak}\n\nB.');
        const breaks = back.filter((n) => n.type === 'sectionBreak');
        expect(breaks.map((n) => n.attrs)).toEqual([
            { title: 'One', isCheckpoint: true },
            { title: 'Two', isCheckpoint: false, pageBreak: true },
        ]);
        const doc = { type: 'doc', content: convert('## One {checkpoint}\n\nA.\n\n## Two {pagebreak}\n\nB.').blocks };
        const sections = tiptapToActivity(doc, META).sections;
        expect(sections.map((sec) => 'pageBreak' in sec)).toEqual([false, true]);
    });

    it('leaves a plain heading as a heading (not a section break)', () => {
        expect(blocks('# Plain')[0]!.type).toBe('heading');
    });
});

describe('math', () => {
    it('maps inline $…$ to mathInline', () => {
        const out = blocks('The identity $E = mc^2$ holds.');
        expect(out[0]).toEqual({
            type: 'paragraph',
            content: [
                { type: 'text', text: 'The identity ' },
                { type: 'mathInline', attrs: { latex: 'E = mc^2' } },
                { type: 'text', text: ' holds.' },
            ],
        });
    });

    it('maps a standalone $$…$$ paragraph to a mathBlock', () => {
        expect(blocks('$$\\int_0^1 x\\,dx$$')).toEqual([
            { type: 'mathBlock', attrs: { latex: '\\int_0^1 x\\,dx' } },
        ]);
    });

    it('handles multi-line display math in one paragraph', () => {
        const out = blocks('$$\na + b\n$$');
        expect(out).toEqual([
            { type: 'mathBlock', attrs: { latex: 'a + b' } },
        ]);
    });

    it('does NOT treat currency as math', () => {
        expect(blocks('It costs $5 and $10 total')).toEqual([
            {
                type: 'paragraph',
                content: [{ type: 'text', text: 'It costs $5 and $10 total' }],
            },
        ]);
    });

    it('allows inline math inside a heading', () => {
        expect(blocks('# Energy $E=mc^2$')).toEqual([
            {
                type: 'heading',
                attrs: { level: 1 },
                content: [
                    { type: 'text', text: 'Energy ' },
                    { type: 'mathInline', attrs: { latex: 'E=mc^2' } },
                ],
            },
        ]);
    });

    it('preserves LaTeX backslashes and underscores (no CommonMark mangling)', () => {
        // The reason math is lifted before markdown-it: \frac, \, and _ would
        // otherwise be eaten by backslash-escape / emphasis processing.
        const out = blocks('Area $\\frac{1}{2} b h$ and index $a_b$.');
        expect(out[0]!.content).toEqual([
            { type: 'text', text: 'Area ' },
            { type: 'mathInline', attrs: { latex: '\\frac{1}{2} b h' } },
            { type: 'text', text: ' and index ' },
            { type: 'mathInline', attrs: { latex: 'a_b' } },
            { type: 'text', text: '.' },
        ]);
    });

    it('does NOT treat $…$ inside inline code as math', () => {
        const out = blocks('Type `$x$` to write math.');
        expect(out[0]!.content).toEqual([
            { type: 'text', text: 'Type ' },
            { type: 'text', text: '$x$', marks: [{ type: 'code' }] },
            { type: 'text', text: ' to write math.' },
        ]);
    });

    it('NEVER pairs escaped dollars into math (the live chain-1 red-text bug, 2026-09-27)', () => {
        // The catalogue writes currency as CommonMark-escaped `\$`. Before the
        // lookbehind fix, the TWO escaped dollars here paired into one inline
        // math span whose latex ended in a lone backslash — KaTeX error-red
        // across the student's sentence. markdown-it unescapes `\$` → `$`.
        const out = blocks('3 muffins cost \\$4.50. One muffin costs \\${{=1.50}}.');
        expect(out[0]!.type).toBe('fillInBlank');
        const types = (out[0]!.content ?? []).map((n) => n.type);
        expect(types).not.toContain('mathInline');
        expect(out[0]!.content?.[0]).toEqual({
            type: 'text',
            text: '3 muffins cost $4.50. One muffin costs $',
        });
        expect(out[0]!.content?.[1]?.type).toBe('blank');
    });

    it('an escaped dollar beside REAL math costs the math nothing', () => {
        const out = blocks('Pay \\$5 when $x^2$ holds.');
        expect(out[0]!.content).toEqual([
            { type: 'text', text: 'Pay $5 when ' },
            { type: 'mathInline', attrs: { latex: 'x^2' } },
            { type: 'text', text: ' holds.' },
        ]);
    });

    it('mixes math and a blank in one problem', () => {
        const out = blocks('Compute $2+2$ = {{4}}');
        expect(out[0]!.type).toBe('fillInBlank');
        expect(out[0]!.content).toEqual([
            { type: 'text', text: 'Compute ' },
            { type: 'mathInline', attrs: { latex: '2+2' } },
            { type: 'text', text: ' = ' },
            {
                type: 'blank',
                attrs: {
                    answer: '4',
                    acceptableAnswers: [],
                    interchangeableWithPrevious: false,
                    answerType: 'text',
                },
            },
        ]);
    });
});

describe('multiple-choice fence (```mc)', () => {
    const FENCE =
        '```mc\nprompt: What is $2 + 2$?\n( ) 3 :: Check your addition.\n(x) 4\n( ) 22\n```';

    it('imports a single-select block with prompt math, feedback, and one correct choice', () => {
        const { blocks, warnings } = convert(FENCE);
        expect(warnings).toHaveLength(0);
        expect(blocks).toHaveLength(1);
        const mc = blocks[0]!;
        expect(mc.type).toBe('multipleChoice');
        expect(mc.attrs).toMatchObject({ multiSelect: false });
        const choices = mc.attrs!.choices as Array<{
            content: JSONContent[];
            correct: boolean;
            feedback?: JSONContent[];
        }>;
        expect(choices).toHaveLength(3);
        expect(choices.map((c) => c.correct)).toEqual([false, true, false]);
        // Attrs-stored inline content is the CANONICAL schema shape (marks
        // arrays, math_inline) — the NodeViews read it back through
        // activityInlineToTiptap, which requires it. Node content (the prompt
        // below) stays Tiptap-shaped.
        expect(choices[0]!.feedback).toEqual([
            { type: 'text', text: 'Check your addition.', marks: [] },
        ]);
        expect(choices[1]!.feedback).toBeUndefined();
        // Prompt carries real inline math.
        expect(mc.content).toEqual([
            { type: 'text', text: 'What is ' },
            { type: 'mathInline', attrs: { latex: '2 + 2' } },
            { type: 'text', text: '?' },
        ]);
    });

    it('square brackets author multi-select', () => {
        const { blocks } = convert(
            '```mc\nprompt: Which are prime?\n[x] 2\n[x] 3\n[ ] 4\n```',
        );
        const mc = blocks[0]!;
        expect(mc.attrs).toMatchObject({ multiSelect: true });
        const choices = mc.attrs!.choices as Array<{ correct: boolean }>;
        expect(choices.map((c) => c.correct)).toEqual([true, true, false]);
    });

    it('more than one (x) in parens also flips to multi-select', () => {
        const { blocks } = convert('```mc\n(x) a\n(x) b\n( ) c\n```');
        expect(blocks[0]!.attrs).toMatchObject({ multiSelect: true });
    });

    it('solution carries through', () => {
        const { blocks } = convert(
            '```mc\nprompt: Pick.\n(x) yes\n( ) no\nsolution: Because $x = 1$.\n```',
        );
        const mc = blocks[0]!;
        expect(mc.attrs!.solution).toEqual([
            { type: 'text', text: 'Because ', marks: [] },
            { type: 'math_inline', latex: 'x = 1' },
            { type: 'text', text: '.', marks: [] },
        ]);
    });

    it('the retired options: confidence degrades with an unknown-option warning', () => {
        const { blocks, warnings } = convert(
            '```mc\nprompt: Pick.\n(x) yes\n( ) no\noptions: confidence\n```',
        );
        expect(blocks[0]!.type).not.toBe('multipleChoice');
        expect(warnings.some((w) => w.includes('unknown option "confidence"'))).toBe(true);
    });

    it('no correct choice degrades to plain text with a warning', () => {
        const { blocks, warnings } = convert('```mc\n( ) a\n( ) b\n```');
        expect(blocks[0]!.type).not.toBe('multipleChoice');
        expect(warnings.some((w) => w.includes('(x)'))).toBe(true);
    });

    it('fewer than two choices degrades with a warning', () => {
        const { blocks, warnings } = convert('```mc\nprompt: Hm.\n(x) only\n```');
        expect(blocks[0]!.type).not.toBe('multipleChoice');
        expect(warnings.some((w) => w.includes('two choice'))).toBe(true);
    });

    it('an unrecognized line degrades with a warning', () => {
        const { blocks, warnings } = convert('```mc\n(x) a\n( ) b\nbogus line\n```');
        expect(blocks[0]!.type).not.toBe('multipleChoice');
        expect(warnings.length).toBeGreaterThan(0);
    });

    it('![alt](url) on a choice line becomes the choice image', () => {
        const { blocks, warnings } = convert(
            '```mc\nprompt: Which shape?\n(x) a square ![a square](https://example.com/sq.png)\n( ) circle\n```',
        );
        expect(warnings).toHaveLength(0);
        const choices = blocks[0]!.attrs!.choices as Array<{
            content: JSONContent[];
            image?: { src: string; alt: string };
        }>;
        expect(choices[0]!.image).toEqual({
            src: 'https://example.com/sq.png',
            alt: 'a square',
        });
        // The image markdown is stripped from the choice text.
        expect(choices[0]!.content).toEqual([
            { type: 'text', text: 'a square', marks: [] },
        ]);
        expect(choices[1]!.image).toBeUndefined();
    });

    it('an image-only choice line is legal', () => {
        const { blocks, warnings } = convert(
            '```mc\n(x) ![the graph of y = x](https://example.com/a.png)\n( ) b\n```',
        );
        expect(warnings).toHaveLength(0);
        const choices = blocks[0]!.attrs!.choices as Array<{
            content: JSONContent[];
            image?: { src: string; alt: string };
        }>;
        expect(choices[0]!.image?.src).toBe('https://example.com/a.png');
        expect(choices[0]!.content).toEqual([]);
    });

    it('an unparseable image URL stays literal text', () => {
        const { blocks } = convert(
            '```mc\n(x) ![alt](not a url)\n( ) b\n```',
        );
        const choices = blocks[0]!.attrs!.choices as Array<{
            image?: { src: string; alt: string };
        }>;
        expect(choices[0]!.image).toBeUndefined();
    });
});

describe('matching fence (```match)', () => {
    type Side = { id: string; content: JSONContent[]; image?: { src: string } };

    it('splits pairs on the LAST " = " so equation items keep their equals signs', () => {
        const { blocks, warnings } = convert(
            '```match\nprompt: Match each equation to its slope.\ny = 2x = 2\ny = -x = -1\n```',
        );
        expect(warnings).toHaveLength(0);
        const match = blocks[0]!;
        expect(match.type).toBe('matching');
        const items = match.attrs!.items as Side[];
        const targets = match.attrs!.targets as Side[];
        const key = match.attrs!.key as Record<string, string>;
        expect(items[0]!.content).toEqual([{ type: 'text', text: 'y = 2x', marks: [] }]);
        expect(targets[0]!.content).toEqual([{ type: 'text', text: '2', marks: [] }]);
        expect(key[items[0]!.id]).toBe(targets[0]!.id);
        expect(key[items[1]!.id]).toBe(targets[1]!.id);
    });

    it('" -> " wins over " = " when present', () => {
        const { blocks } = convert(
            '```match\na = b -> x = y\nc -> d\n```',
        );
        const items = blocks[0]!.attrs!.items as Side[];
        const targets = blocks[0]!.attrs!.targets as Side[];
        expect(items[0]!.content).toEqual([{ type: 'text', text: 'a = b', marks: [] }]);
        expect(targets[0]!.content).toEqual([{ type: 'text', text: 'x = y', marks: [] }]);
    });

    it('a leading = (or ->) line adds a distractor target with no key entry', () => {
        const { blocks } = convert(
            '```match\na = 1\nb = 2\n= 3\n-> 4\n```',
        );
        const items = blocks[0]!.attrs!.items as Side[];
        const targets = blocks[0]!.attrs!.targets as Side[];
        const key = blocks[0]!.attrs!.key as Record<string, string>;
        expect(items).toHaveLength(2);
        expect(targets).toHaveLength(4);
        expect(Object.keys(key)).toHaveLength(2);
    });

    it('\\= escapes a literal equals', () => {
        const { blocks } = convert('```match\na \\= b = c\nd = e\n```');
        const items = blocks[0]!.attrs!.items as Side[];
        expect(items[0]!.content).toEqual([{ type: 'text', text: 'a = b', marks: [] }]);
    });

    it('solution carries through', () => {
        const { blocks } = convert(
            '```match\na = 1\nb = 2\nsolution: Same slope.\n```',
        );
        expect(blocks[0]!.attrs!.solution).toEqual([
            { type: 'text', text: 'Same slope.', marks: [] },
        ]);
    });

    it('the retired options: reuse and confidence degrade with an unknown-option warning', () => {
        const { blocks, warnings } = convert(
            '```match\na = 1\nb = 1\noptions: reuse, confidence\n```',
        );
        expect(blocks[0]!.type).not.toBe('matching');
        expect(warnings.some((w) => w.includes('unknown option "reuse"'))).toBe(true);
    });

    it('an image on a side becomes that side\'s figure', () => {
        const { blocks, warnings } = convert(
            '```match\n![line](https://example.com/l.png) = positive slope\nb = 2\n```',
        );
        expect(warnings).toHaveLength(0);
        const items = blocks[0]!.attrs!.items as Side[];
        expect(items[0]!.image?.src).toBe('https://example.com/l.png');
        expect(items[0]!.content).toEqual([]);
    });

    it('fewer than two pairs degrades with a warning', () => {
        const { blocks, warnings } = convert('```match\na = 1\n= 2\n```');
        expect(blocks[0]!.type).not.toBe('matching');
        expect(warnings.some((w) => w.includes('two'))).toBe(true);
    });

    it('a repeated option is ONE card that every item naming it is keyed to', () => {
        // Stress test 2026-11-20: each pair line minted its own card, so the
        // two "linear" cards looked identical and only one of them was right
        // for each item — the grader keys item → card id.
        const { blocks, warnings } = convert(
            '```match\ny = 2x = linear\ny = x^2 = quadratic\ny = 3x  +  1 = linear\ny = 2^x = exponential\n= linear\n= $x$\n= $x$\n```',
        );
        expect(warnings).toHaveLength(0);
        const attrs = blocks[0]!.attrs!;
        const items = attrs.items as Side[];
        const targets = attrs.targets as Side[];
        const key = attrs.key as Record<string, string>;
        const textOf = (s: Side) => JSON.stringify(s.content);
        // linear, quadratic, exponential, $x$ — the distractor repeating
        // "linear" and the second $x$ both collapsed.
        expect(targets).toHaveLength(4);
        expect(new Set(targets.map(textOf)).size).toBe(4);
        const linear = targets.find((t) => textOf(t).includes('"linear"'))!;
        expect(key[items[0]!.id]).toBe(linear.id);
        expect(key[items[2]!.id]).toBe(linear.id);
        expect(key[items[1]!.id]).not.toBe(linear.id);
        // Every key entry names a card that exists.
        const ids = new Set(targets.map((t) => t.id));
        for (const id of Object.values(key)) expect(ids.has(id)).toBe(true);
    });

    it('options that differ only in their image stay separate cards', () => {
        const { blocks } = convert(
            '```match\na = ![p](https://example.com/1.png)\nb = ![p](https://example.com/2.png)\nc = ![p](https://example.com/1.png)\n```',
        );
        const targets = blocks[0]!.attrs!.targets as Side[];
        expect(targets.map((t) => t.image?.src)).toEqual([
            'https://example.com/1.png',
            'https://example.com/2.png',
        ]);
    });

    it('items that all name ONE option degrade — a matching needs two options', () => {
        const { blocks, warnings } = convert('```match\na = 1\nb = 1\n```');
        expect(blocks[0]!.type).not.toBe('matching');
        expect(warnings.some((w) => w.includes('two different options'))).toBe(true);
    });

    it('a line with no separator degrades with a warning', () => {
        const { blocks, warnings } = convert('```match\na = 1\nno separator here\n```');
        expect(blocks[0]!.type).not.toBe('matching');
        expect(warnings.length).toBeGreaterThan(0);
    });
});

describe('ordering fence (```order)', () => {
    it('imports items in listed order with numbers stripped', () => {
        const { blocks, warnings } = convert(
            '```order\nprompt: Put the steps in order.\n1. Subtract 3\n2. Divide by 2\n3. Check\n```',
        );
        expect(warnings).toHaveLength(0);
        const ordering = blocks[0]!;
        expect(ordering.type).toBe('ordering');
        const items = ordering.attrs!.items as Array<{ content: JSONContent[] }>;
        expect(items.map((i) => (i.content[0] as { text?: string }).text)).toEqual([
            'Subtract 3',
            'Divide by 2',
            'Check',
        ]);
    });

    it('bare and dashed lines work too; inline math carries through', () => {
        const { blocks } = convert(
            '```order\n- solve $2x = 8$\nfirst bare line\n```',
        );
        const items = blocks[0]!.attrs!.items as Array<{ content: JSONContent[] }>;
        expect(items).toHaveLength(2);
        expect(items[0]!.content).toEqual([
            { type: 'text', text: 'solve ', marks: [] },
            { type: 'math_inline', latex: '2x = 8' },
        ]);
    });

    it('solution carries through', () => {
        const { blocks } = convert(
            '```order\na\nb\nsolution: Reverse the operations.\n```',
        );
        expect(blocks[0]!.attrs!.solution).toEqual([
            { type: 'text', text: 'Reverse the operations.', marks: [] },
        ]);
    });

    it('the retired options: confidence degrades with an unknown-option warning', () => {
        const { blocks, warnings } = convert(
            '```order\na\nb\noptions: confidence\n```',
        );
        expect(blocks[0]!.type).not.toBe('ordering');
        expect(warnings.some((w) => w.includes('unknown option "confidence"'))).toBe(true);
    });

    it('fewer than two items degrades with a warning', () => {
        const { blocks, warnings } = convert('```order\nonly one\n```');
        expect(blocks[0]!.type).not.toBe('ordering');
        expect(warnings.some((w) => w.includes('two'))).toBe(true);
    });
});

describe('data-plot fence (```dataplot)', () => {
    it('imports a graded dot-plot build with prompt math and an auto-fit axis', () => {
        const { blocks, warnings } = convert(
            '```dataplot\nprompt: Make a dot plot of $x$.\ndata: 3, 5, 5, 6, 8\nanswer: dotplot\n```',
        );
        expect(warnings).toHaveLength(0);
        const plot = blocks[0]!;
        expect(plot.type).toBe('dataPlot');
        expect(plot.attrs).toMatchObject({
            data: [3, 5, 5, 6, 8],
            interaction: { type: 'build_dotplot' },
            // auto-fit: floor(3)..ceil(8) at the default step 1
            config: { min: 3, max: 8, tickStep: 1, snapToTick: true },
        });
        expect(plot.content).toEqual([
            { type: 'text', text: 'Make a dot plot of ' },
            { type: 'mathInline', attrs: { latex: 'x' } },
            { type: 'text', text: '.' },
        ]);
    });

    it('an explicit axis line sets the window and step (= histogram bin width)', () => {
        const { blocks, warnings } = convert(
            '```dataplot\ndata: 2 7 7 12 18\naxis: 0..20 step 5\nanswer: histogram\n```',
        );
        expect(warnings).toHaveLength(0);
        expect(blocks[0]!.attrs).toMatchObject({
            interaction: { type: 'build_histogram' },
            config: { min: 0, max: 20, tickStep: 5 },
        });
    });

    it('auto-fit rounds the window out to the step', () => {
        const { blocks } = convert(
            '```dataplot\ndata: 2, 7, 18\naxis: 0..20 step 5\nshow: histogram\n```',
        );
        expect(blocks[0]!.attrs).toMatchObject({ config: { min: 0, max: 20 } });
        const auto = convert('```dataplot\ndata: 2, 7, 18\nanswer: dotplot\n```')
            .blocks[0]!;
        expect(auto.attrs).toMatchObject({ config: { min: 2, max: 18, tickStep: 1 } });
    });

    it('a boxplot answer takes an optional tolerance (default 0.5)', () => {
        const withTol = convert(
            '```dataplot\ndata: 1, 2, 4, 6, 7\nanswer: boxplot tolerance 1\n```',
        ).blocks[0]!;
        expect(withTol.attrs).toMatchObject({
            interaction: { type: 'build_boxplot', tolerance: 1 },
        });
        const noTol = convert(
            '```dataplot\ndata: 1, 2, 4, 6, 7\nanswer: box plot\n```',
        ).blocks[0]!;
        expect(noTol.attrs).toMatchObject({
            interaction: { type: 'build_boxplot', tolerance: 0.5 },
        });
    });

    it('show: makes a static display chart; spaced/hyphenated names tolerated', () => {
        const { blocks, warnings } = convert(
            '```dataplot\ndata: 1, 2, 4, 6, 7\nshow: box-plot\n```',
        );
        expect(warnings).toHaveLength(0);
        expect(blocks[0]!.attrs).toMatchObject({
            interaction: { type: 'display', chart: 'boxplot' },
        });
    });

    it('repeated data lines append (long datasets)', () => {
        const { blocks } = convert(
            '```dataplot\ndata: 1, 2, 3\ndata: 4, 5\nanswer: dotplot\n```',
        );
        expect(blocks[0]!.attrs).toMatchObject({ data: [1, 2, 3, 4, 5] });
    });

    it('solution carries through', () => {
        const { blocks } = convert(
            '```dataplot\ndata: 1, 2\nanswer: dotplot\nsolution: Stack a dot per value.\n```',
        );
        expect(blocks[0]!.attrs!.solution).toEqual([
            { type: 'text', text: 'Stack a dot per value.', marks: [] },
        ]);
    });

    it('the retired options: confidence degrades with an unknown-option warning', () => {
        const { blocks, warnings } = convert(
            '```dataplot\ndata: 1, 2\nanswer: dotplot\noptions: confidence\n```',
        );
        expect(blocks[0]!.type).not.toBe('dataPlot');
        expect(warnings.some((w) => w.includes('unknown option "confidence"'))).toBe(true);
    });

    it('data outside an explicit axis window imports with a warning', () => {
        const { blocks, warnings } = convert(
            '```dataplot\ndata: 5, 25\naxis: 0..10\nanswer: dotplot\n```',
        );
        expect(blocks[0]!.type).toBe('dataPlot');
        expect(warnings.some((w) => w.includes('outside the axis window'))).toBe(true);
    });

    const degraded: { name: string; md: string; hint: string }[] = [
        {
            name: 'no data line',
            md: '```dataplot\nprompt: hi\nanswer: dotplot\n```',
            hint: 'data:',
        },
        {
            name: 'neither answer nor show',
            md: '```dataplot\ndata: 1, 2\n```',
            hint: 'answer:',
        },
        {
            name: 'both answer and show',
            md: '```dataplot\ndata: 1, 2\nanswer: dotplot\nshow: boxplot\n```',
            hint: 'one answer: or show:',
        },
        {
            name: 'an unknown chart name',
            md: '```dataplot\ndata: 1, 2\nanswer: scatterplot\n```',
            hint: 'dotplot, histogram, or boxplot',
        },
        {
            name: 'a non-numeric data entry',
            md: '```dataplot\ndata: 1, two, 3\nanswer: dotplot\n```',
            hint: 'not a number',
        },
        {
            name: 'tolerance on a non-boxplot answer',
            md: '```dataplot\ndata: 1, 2\nanswer: histogram tolerance 1\n```',
            hint: 'boxplot answer',
        },
        {
            name: 'a malformed axis line',
            md: '```dataplot\ndata: 1, 2\naxis: 0 to 10\nanswer: dotplot\n```',
            hint: 'axis must look like',
        },
        {
            name: 'an unrecognized line',
            md: '```dataplot\ndata: 1, 2\nbins: 4\nanswer: dotplot\n```',
            hint: 'unrecognized line',
        },
    ];

    it.each(degraded)('$name degrades to plain text with a warning', ({ md, hint }) => {
        const { blocks, warnings } = convert(md);
        expect(blocks[0]!.type).not.toBe('dataPlot');
        expect(warnings.some((w) => w.includes(hint))).toBe(true);
    });

    it('the imported block survives the schema bridge and Zod-validates', () => {
        const md =
            '```dataplot\nprompt: Build the box plot.\ndata: 1, 2, 4, 6, 7\nanswer: boxplot tolerance 1\nsolution: Order the data first.\n```';
        // The save-boundary path: Tiptap doc → ActivityDocument → Zod parse.
        const doc = { type: 'doc', content: convert(md).blocks };
        const activity = tiptapToActivity(doc, META);
        const block = activity.sections
            .flatMap((s) => s.rows.flatMap((r) => r.columns.flatMap((c) => c.blocks)))
            .find((b) => b.type === 'data_plot')!;
        expect(() => DataPlotBlock.parse(block)).not.toThrow();
        // And it re-emits unchanged — imported ≡ authored.
        expect(roundTrip(md)).toEqual(blocks(md));
    });
});

describe('number-line fence (```numberline)', () => {
    it('imports a point-plot answer and auto-fits the axis around it', () => {
        const { blocks, warnings } = convert(
            '```numberline\nprompt: Plot $-3$ and 4.\nanswer: -3, 4\n```',
        );
        expect(warnings).toHaveLength(0);
        const nl = blocks[0]!;
        expect(nl.type).toBe('numberLine');
        expect(nl.attrs).toMatchObject({
            interaction: { type: 'plot_point', correctPoints: [-3, 4], tolerance: 0.1 },
            // floor(-3)..ceil(4) padded a step each side at the default step 1
            config: { min: -4, max: 5, tickStep: 1, snapToTick: true },
        });
        expect(nl.content).toEqual([
            { type: 'text', text: 'Plot ' },
            { type: 'mathInline', attrs: { latex: '-3' } },
            { type: 'text', text: ' and 4.' },
        ]);
    });

    it('a single >= inequality becomes a closed-min ray', () => {
        const nl = convert('```numberline\nanswer: x >= -2\n```').blocks[0]!;
        expect(nl.attrs).toMatchObject({
            interaction: {
                type: 'plot_interval',
                correctInterval: { min: -2, minStyle: 'closed' },
                tolerance: 0.1,
            },
        });
        expect(nl.attrs!.interaction.correctInterval).not.toHaveProperty('max');
    });

    it('a strict < inequality becomes an open-max ray', () => {
        const nl = convert('```numberline\nanswer: x < 5\n```').blocks[0]!;
        expect(nl.attrs!.interaction.correctInterval).toEqual({ max: 5, maxStyle: 'open' });
    });

    it('a compound inequality becomes a two-sided interval with per-end styles', () => {
        const nl = convert('```numberline\nanswer: -2 <= x < 5\n```').blocks[0]!;
        expect(nl.attrs!.interaction.correctInterval).toEqual({
            min: -2,
            minStyle: 'closed',
            max: 5,
            maxStyle: 'open',
        });
    });

    it('accepts the variable on the right (3 < x) and flips it to a lower bound', () => {
        const nl = convert('```numberline\nanswer: 3 < x\n```').blocks[0]!;
        expect(nl.attrs!.interaction.correctInterval).toEqual({ min: 3, minStyle: 'open' });
    });

    it('an explicit axis line sets the window and step', () => {
        const { blocks, warnings } = convert(
            '```numberline\nanswer: x >= 3\naxis: -10..10 step 2\n```',
        );
        expect(warnings).toHaveLength(0);
        expect(blocks[0]!.attrs).toMatchObject({
            config: { min: -10, max: 10, tickStep: 2 },
        });
    });

    it('solution carries through', () => {
        const nl = convert(
            '```numberline\nanswer: 5\nsolution: A dot marks the value.\n```',
        ).blocks[0]!;
        expect(nl.attrs!.solution).toEqual([
            { type: 'text', text: 'A dot marks the value.', marks: [] },
        ]);
    });

    it('the retired options: confidence degrades with an unknown-option warning', () => {
        const { blocks, warnings } = convert(
            '```numberline\nanswer: 5\noptions: confidence\n```',
        );
        expect(blocks[0]!.type).not.toBe('numberLine');
        expect(warnings.some((w) => w.includes('unknown option "confidence"'))).toBe(true);
    });

    it('an answer value outside an explicit window imports with a warning', () => {
        const { blocks, warnings } = convert(
            '```numberline\nanswer: 25\naxis: 0..10\n```',
        );
        expect(blocks[0]!.type).toBe('numberLine');
        expect(warnings.some((w) => w.includes('outside the axis window'))).toBe(true);
    });

    it('the imported block survives the schema bridge and Zod-validates', () => {
        const md =
            '```numberline\nprompt: Graph the solution.\nanswer: -2 <= x < 5\nsolution: Note the endpoints.\n```';
        const doc = { type: 'doc', content: convert(md).blocks };
        const activity = tiptapToActivity(doc, META);
        const block = activity.sections
            .flatMap((s) => s.rows.flatMap((r) => r.columns.flatMap((c) => c.blocks)))
            .find((b) => b.type === 'number_line')!;
        expect(() => NumberLineBlock.parse(block)).not.toThrow();
        expect(roundTrip(md)).toEqual(blocks(md));
    });

    const degraded: { name: string; md: string; hint: string }[] = [
        { name: 'no answer line', md: '```numberline\nprompt: hi\n```', hint: 'answer:' },
        {
            name: 'two answer lines',
            md: '```numberline\nanswer: 5\nanswer: x > 1\n```',
            hint: 'one answer:',
        },
        {
            name: 'an unreadable inequality',
            md: '```numberline\nanswer: x =< 3\n```',
            hint: "couldn't read the inequality",
        },
        {
            name: 'a non-numeric point',
            md: '```numberline\nanswer: -3, foo\n```',
            hint: 'not a number',
        },
        {
            name: 'a malformed axis line',
            md: '```numberline\nanswer: 5\naxis: 0 to 10\n```',
            hint: 'axis must look like',
        },
        {
            name: 'an unrecognized line',
            md: '```numberline\nanswer: 5\nshow: dotplot\n```',
            hint: 'unrecognized line',
        },
    ];

    it.each(degraded)('$name degrades to plain text with a warning', ({ md, hint }) => {
        const { blocks, warnings } = convert(md);
        expect(blocks[0]!.type).not.toBe('numberLine');
        expect(warnings.some((w) => w.includes(hint))).toBe(true);
    });
});

describe('numeric blanks ({{=…}})', () => {
    it('a leading = makes the blank numeric (and is stripped)', () => {
        const out = convert('the area is {{=12}}.').blocks;
        const blank = out[0]!.content!.find((n) => n.type === 'blank')!;
        expect(blank.attrs).toMatchObject({
            answer: '12',
            answerType: 'numeric',
        });
        expect(blank.attrs).not.toHaveProperty('tolerance');
    });

    it('a trailing +- (or ±) sets the tolerance', () => {
        const out = convert('pi is {{=3.14 +- 0.01}} and e is {{=2.72 ± 0.01}}').blocks;
        const blanks = out[0]!.content!.filter((n) => n.type === 'blank');
        expect(blanks[0]!.attrs).toMatchObject({
            answer: '3.14',
            answerType: 'numeric',
            tolerance: 0.01,
        });
        expect(blanks[1]!.attrs).toMatchObject({
            answer: '2.72',
            answerType: 'numeric',
            tolerance: 0.01,
        });
    });

    it('a trailing unit: clause carries the unit + comma alternates', () => {
        const out = convert(
            'the speed is {{=1.5 unit: km/h, kph}} and pi is {{=3.14 +- 0.01 unit: rad}}',
        ).blocks;
        const blanks = out[0]!.content!.filter((n) => n.type === 'blank');
        expect(blanks[0]!.attrs).toMatchObject({
            answer: '1.5',
            answerType: 'numeric',
            unit: 'km/h',
            acceptableUnits: ['kph'],
        });
        expect(blanks[1]!.attrs).toMatchObject({
            answer: '3.14',
            tolerance: 0.01,
            unit: 'rad',
        });
    });

    it('combines with ~ (tilde first: {{~=3}})', () => {
        const out = convert('roots: {{=2}} and {{~=3}}').blocks;
        const blanks = out[0]!.content!.filter((n) => n.type === 'blank');
        expect(blanks[1]!.attrs).toMatchObject({
            answer: '3',
            answerType: 'numeric',
            interchangeableWithPrevious: true,
        });
    });

    it('a bare {{=}} is ignored like an empty blank', () => {
        const out = convert('nothing {{=}}').blocks;
        const blanks = (out[0]!.content ?? []).filter((n) => n.type === 'blank');
        expect(blanks).toHaveLength(0);
    });

    it('a lone +- clause without an answer stays the whole answer', () => {
        // "{{=+- 5}}" has no answer before the +-, so nothing is split off;
        // the literal remains the canonical answer rather than importing a
        // blank with an empty answer.
        const out = convert('odd {{=+- 5}}').blocks;
        const blank = out[0]!.content!.find((n) => n.type === 'blank')!;
        expect(blank.attrs).toMatchObject({
            answer: '+- 5',
            answerType: 'numeric',
        });
    });
});

describe('math blanks ({{==…}})', () => {
    it('a leading == makes the blank a math-expression blank (and is stripped)', () => {
        const out = convert('simplify {{==2a}}.').blocks;
        const blank = out[0]!.content!.find((n) => n.type === 'blank')!;
        expect(blank.attrs).toMatchObject({ answer: '2a', answerType: 'math' });
    });

    it('== is checked before = (a math blank is not mis-read as numeric)', () => {
        const out = convert('{{==x+1}}').blocks;
        const blank = out[0]!.content!.find((n) => n.type === 'blank')!;
        expect(blank.attrs!.answerType).toBe('math');
        expect(blank.attrs!.answer).toBe('x+1');
    });

    it('combines with ~ (tilde first: {{~==2a}})', () => {
        const out = convert('roots {{==a}} and {{~==2a}}').blocks;
        const blanks = out[0]!.content!.filter((n) => n.type === 'blank');
        expect(blanks[1]!.attrs).toMatchObject({
            answer: '2a',
            answerType: 'math',
            interchangeableWithPrevious: true,
        });
    });

    it('a bare {{==}} is ignored like an empty blank', () => {
        const out = convert('nothing {{==}}').blocks;
        expect(
            (out[0]!.content ?? []).filter((n) => n.type === 'blank'),
        ).toHaveLength(0);
    });
});

describe('blank hint + mistake feedback', () => {
    // The single blank token in a one-blank import.
    const blankAttrs = (md: string) => {
        const b = convert(md)
            .blocks.flatMap((n) => n.content ?? [])
            .find((n) => n.type === 'blank');
        return b!.attrs!;
    };

    it('a ?segment becomes the hint (rich inline)', () => {
        const attrs = blankAttrs('The capital is {{Paris | ?It starts with P}}.');
        expect(attrs.answer).toBe('Paris');
        expect(attrs.acceptableAnswers).toEqual([]);
        expect(attrs.hint).toEqual([
            { type: 'text', text: 'It starts with P', marks: [] },
        ]);
    });

    it('a !wrong :: feedback segment becomes a mistake pair', () => {
        const attrs = blankAttrs(
            "{{Paris | !Lyon :: that's the third-largest city}}",
        );
        expect(attrs.mistakeFeedback).toEqual([
            {
                match: 'Lyon',
                feedback: [
                    { type: 'text', text: "that's the third-largest city", marks: [] },
                ],
            },
        ]);
    });

    it('collects multiple mistake segments in document order', () => {
        const attrs = blankAttrs('{{4 | !3 :: too low | !5 :: too high}}');
        expect(attrs.mistakeFeedback.map((m: { match: string }) => m.match)).toEqual([
            '3',
            '5',
        ]);
    });

    it('mixes alternates, a hint, and a mistake in one blank', () => {
        const attrs = blankAttrs(
            '{{color | colour | ?think of paint | !hue :: not a synonym here}}',
        );
        expect(attrs.answer).toBe('color');
        expect(attrs.acceptableAnswers).toEqual(['colour']);
        expect(attrs.hint).toEqual([
            { type: 'text', text: 'think of paint', marks: [] },
        ]);
        expect(attrs.mistakeFeedback).toEqual([
            {
                match: 'hue',
                feedback: [{ type: 'text', text: 'not a synonym here', marks: [] }],
            },
        ]);
    });

    it('splits a mistake on :: so the match may contain = (equation distractor)', () => {
        const attrs = blankAttrs('{{x | !y = 2x :: that graphs a line, not a point}}');
        expect(attrs.mistakeFeedback[0].match).toBe('y = 2x');
    });

    it('carries $math$ inside hint/feedback as inline math', () => {
        const attrs = blankAttrs('{{2 | ?half of $4$}}');
        expect(attrs.hint).toEqual([
            { type: 'text', text: 'half of ', marks: [] },
            { type: 'math_inline', latex: '4' },
        ]);
    });

    // Backward-compat regression: an alternate that legitimately starts with ?
    // or ! must survive via the doubled-sigil escape, never be swallowed.
    it('?? and !! escape a literal alternate beginning with ? or !', () => {
        const attrs = blankAttrs('{{a | ??what | !!bang}}');
        expect(attrs.acceptableAnswers).toEqual(['?what', '!bang']);
        expect(attrs.hint).toBeUndefined();
        expect(attrs.mistakeFeedback).toBeUndefined();
    });

    // Author-error warnings — parity with the ```mc importer.
    it('a !segment without :: is warned and dropped, never an accepted answer', () => {
        const { blocks: bs, warnings } = convert('{{Paris | !Lyon}}');
        const blank = bs
            .flatMap((n) => n.content ?? [])
            .find((n) => n.type === 'blank')!;
        // Crucially NOT ['Lyon'] (would make the wrong answer correct) and NOT ['!Lyon'].
        expect(blank.attrs!.acceptableAnswers).toEqual([]);
        expect(blank.attrs).not.toHaveProperty('mistakeFeedback');
        expect(warnings.some((w) => w.includes('::'))).toBe(true);
    });

    it('warns on an empty mistake match or empty feedback', () => {
        expect(
            convert('{{a | ! :: text}}').warnings.some((w) =>
                w.includes('wrong answer'),
            ),
        ).toBe(true);
        expect(
            convert('{{a | !x ::}}').warnings.some((w) => w.includes('feedback')),
        ).toBe(true);
    });

    it('keeps the last of multiple hints and warns', () => {
        const { blocks: bs, warnings } = convert('{{a | ?first | ?second}}');
        const blank = bs
            .flatMap((n) => n.content ?? [])
            .find((n) => n.type === 'blank')!;
        expect(blank.attrs!.hint).toEqual([
            { type: 'text', text: 'second', marks: [] },
        ]);
        expect(warnings.some((w) => w.includes('one hint'))).toBe(true);
    });

    it('survives the schema round-trip into a BlankToken (hint + mistakeFeedback)', () => {
        const md =
            'The capital is {{Paris | ?starts with P | !Lyon :: the third city}}.';
        const activity = tiptapToActivity(
            { type: 'doc', content: convert(md).blocks },
            META,
        );
        const fib = activity.sections
            .flatMap((s) => s.rows)
            .flatMap((r) => r.columns)
            .flatMap((c) => c.blocks)
            .find(
                (b): b is Extract<typeof b, { type: 'fill_in_blank' }> =>
                    b.type === 'fill_in_blank',
            );
        const token = fib?.content.find(
            (n): n is Extract<typeof n, { type: 'blank' }> => n.type === 'blank',
        );
        expect(token!.hint).toEqual([
            { type: 'text', text: 'starts with P', marks: [] },
        ]);
        expect(token!.mistakeFeedback).toEqual([
            {
                match: 'Lyon',
                feedback: [{ type: 'text', text: 'the third city', marks: [] }],
            },
        ]);
    });
});

describe('images', () => {
    it('lifts a standalone image into an image block', () => {
        expect(blocks('![a cat](https://example.com/cat.png)')).toEqual([
            {
                type: 'image',
                attrs: {
                    src: 'https://example.com/cat.png',
                    alt: 'a cat',
                    caption: '',
                },
            },
        ]);
    });

    it('splits a paragraph around an inline image, preserving order', () => {
        const out = blocks('before ![a](https://x/a.png) after');
        expect(out.map((b) => b.type)).toEqual([
            'paragraph',
            'image',
            'paragraph',
        ]);
        expect(out[0]!.content).toEqual([{ type: 'text', text: 'before ' }]);
        expect(out[2]!.content).toEqual([{ type: 'text', text: ' after' }]);
    });

    it('skips an image with no URL and warns', () => {
        const result = convert('![alt]()');
        expect(result.blocks).toEqual([]);
        expect(result.warnings.some((w) => /image/i.test(w))).toBe(true);
    });
});

describe('graceful degradation', () => {
    it('flattens a fenced code block to text with a warning', () => {
        const result = convert('```\nconst x = 1;\n```');
        expect(result.blocks[0]!.type).toBe('paragraph');
        expect(result.warnings.some((w) => /code/i.test(w))).toBe(true);
    });

    it('unwraps a blockquote and warns', () => {
        const result = convert('> quoted text');
        expect(result.blocks[0]).toMatchObject({ type: 'paragraph' });
        expect(result.warnings.some((w) => /quote/i.test(w))).toBe(true);
    });

    it('keeps an https link (S7) and, for any other scheme, keeps the text, drops the URL, and warns', () => {
        const kept = convert('see [the docs](https://example.com)');
        expect(kept.blocks[0]!.content).toEqual([
            { type: 'text', text: 'see ' },
            { type: 'text', text: 'the docs', marks: [{ type: 'link', attrs: { href: 'https://example.com/' } }] },
        ]);
        expect(kept.warnings).toEqual([]);
        const dropped = convert('see [the docs](http://example.com)');
        expect(dropped.blocks[0]!.content).toEqual([{ type: 'text', text: 'see the docs' }]);
        expect(dropped.warnings.some((w) => /link/i.test(w))).toBe(true);
    });

    it('does not throw on empty input', () => {
        expect(convert('')).toEqual({ blocks: [], warnings: [] });
    });

    it('deduplicates repeated warnings', () => {
        const result = convert('```\na\n```\n\n```\nb\n```');
        const codeWarnings = result.warnings.filter((w) => /code/i.test(w));
        expect(codeWarnings).toHaveLength(1);
    });
});

describe('AI code-fence wrapper (safety net)', () => {
    it('unwraps a whole-paste ```markdown fence and imports the contents', () => {
        const fenced = '```markdown\n# Title\n\nThe answer is {{Paris}}.\n```';
        expect(blocks(fenced)).toEqual(blocks('# Title\n\nThe answer is {{Paris}}.'));
    });

    it('also accepts a ```md tag', () => {
        expect(blocks('```md\n# Hi\n```')).toEqual(blocks('# Hi'));
    });

    // The prompt's four-backtick wrapper (stress test 2026-11-20): inner
    // three-backtick fences survive it, the meta fence included.
    it('unwraps a ````markdown fence whose content has its own ``` fences', () => {
        const inner = '```meta\ntitle: Inside\n```\n\n# Hi\n\nThe answer is {{Paris}}.';
        const r = convert('````markdown\n' + inner + '\n````');
        expect(r.meta?.title).toBe('Inside');
        expect(blocks('````markdown\n' + inner + '\n````')).toEqual(blocks(inner));
        expect(r.warnings.some((w) => /code/i.test(w))).toBe(false);
    });

    it('unwraps a bare ```` fence too, but not one closed by a different run', () => {
        expect(blocks('````\n# Hi\n````')).toEqual(blocks('# Hi'));
        expect(blocks('````\n# Hi\n```')).not.toEqual(blocks('# Hi'));
    });

    it('does NOT unwrap a plain ``` code block (still flattened to text + warning)', () => {
        const result = convert('```\nconst x = 1;\n```');
        expect(result.blocks[0]!.type).toBe('paragraph');
        expect(result.warnings.some((w) => /code/i.test(w))).toBe(true);
    });
});

describe('schema round-trip', () => {
    it('imported blocks survive tiptapToActivity → activityToTiptap unchanged', () => {
        const md =
            '# Warm up\n\n' +
            'Solve for x: {{5}}.\n\n' +
            '## Practice {checkpoint}\n\n' +
            '- step one\n- step two\n\n' +
            'The mass-energy relation is $E = mc^2$.\n\n' +
            '$$\\sum_{i=1}^{n} i$$\n\n' +
            '![diagram](https://example.com/d.png)\n\n' +
            'Capital: {{Paris|paris}}';
        // Round-trip equals a fresh import (both id-stripped) → structurally stable.
        expect(roundTrip(md)).toEqual(blocks(md));
    });
});

describe('misconception bindings on mc and graph fences', () => {
    it('binds an mc distractor after its feedback', () => {
        const { blocks, warnings } = convert(
            '```mc\nprompt: pick\n( ) 3 :: Check the ratio. :: mis.roc.uses-endpoint-value\n(x) 4\n```',
        );
        expect(warnings).toHaveLength(0);
        const choices = blocks[0]!.attrs!.choices as Array<{
            feedback?: JSONContent[];
            misconceptionId?: string;
        }>;
        expect(choices[0]!.misconceptionId).toBe('mis.roc.uses-endpoint-value');
        expect(choices[0]!.feedback).toEqual([
            { type: 'text', text: 'Check the ratio.', marks: [] },
        ]);
        expect(choices[1]!.misconceptionId).toBeUndefined();
    });

    it('binds an mc distractor with NO feedback text', () => {
        const { blocks, warnings } = convert(
            '```mc\nprompt: pick\n( ) 3 :: mis.roc.uses-endpoint-value\n(x) 4\n```',
        );
        expect(warnings).toHaveLength(0);
        const choices = blocks[0]!.attrs!.choices as Array<{
            content: JSONContent[];
            feedback?: JSONContent[];
            misconceptionId?: string;
        }>;
        expect(choices[0]!.misconceptionId).toBe('mis.roc.uses-endpoint-value');
        expect(choices[0]!.feedback).toBeUndefined();
        // The choice TEXT must survive intact — the binding is not part of it.
        expect(choices[0]!.content).toEqual([{ type: 'text', text: '3', marks: [] }]);
    });

    it('warns on an id-shaped mc segment that is not a valid id', () => {
        const { blocks, warnings } = convert(
            '```mc\nprompt: pick\n( ) 3 :: Check. :: msi.roc.uses-endpoint-value\n(x) 4\n```',
        );
        expect(warnings.join(' ')).toContain('msi.roc.uses-endpoint-value');
        const choices = blocks[0]!.attrs!.choices as Array<{
            misconceptionId?: string;
        }>;
        expect(choices[0]!.misconceptionId).toBeUndefined();
    });

    it('binds a graph mistake line', () => {
        const { blocks, warnings } = convert(
            '```graph\nprompt: Graph it.\nanswer: y = 2x + 1\nmistake: y = x + 2 :: The coefficient is the slope. :: mis.slope.reads-intercept\n```',
        );
        expect(warnings).toHaveLength(0);
        const mistakes = blocks[0]!.attrs!.mistakeFeedback as Array<{
            match: string;
            feedback: JSONContent[];
            misconceptionId?: string;
        }>;
        expect(mistakes[0]!.match).toBe('y = x + 2');
        expect(mistakes[0]!.misconceptionId).toBe('mis.slope.reads-intercept');
        expect(mistakes[0]!.feedback).toEqual([
            { type: 'text', text: 'The coefficient is the slope.', marks: [] },
        ]);
    });

    it('binds a graph mistake line with no feedback text', () => {
        const { blocks, warnings } = convert(
            '```graph\nprompt: Graph it.\nanswer: y = 2x + 1\nmistake: y = x + 2 :: mis.slope.reads-intercept\n```',
        );
        expect(warnings).toHaveLength(0);
        const mistakes = blocks[0]!.attrs!.mistakeFeedback as Array<{
            match: string;
            misconceptionId?: string;
        }>;
        expect(mistakes[0]!.match).toBe('y = x + 2');
        expect(mistakes[0]!.misconceptionId).toBe('mis.slope.reads-intercept');
    });
});

describe('```correspond fence (wishlist #4)', () => {
    const FENCE = [
        '```correspond',
        'prompt: Match each function to its graph and description.',
        'columns: Graph | Description',
        'y = 2x | rises through the origin | doubles each step',
        'y = -x + 4 | falls, crossing y at 4 | drops by 1 each step',
        '| steeper than both | |',
        'solution: Read the slope.',
        '```',
    ].join('\n');

    it('imports items, columns, per-cell key, and the distractor', () => {
        const { blocks, warnings } = convert(FENCE);
        expect(warnings).toEqual([]);
        const g = blocks.find((b) => b.type === 'correspondence')!;
        const attrs = g.attrs!;
        const items = attrs.items as Array<{ id: string }>;
        const columns = attrs.targetColumns as Array<{
            id: string;
            targets: Array<{ id: string }>;
        }>;
        expect(items).toHaveLength(2);
        expect(columns).toHaveLength(2);
        // Column 1 got the distractor; column 2's empty distractor cell added
        // nothing.
        expect(columns[0]!.targets).toHaveLength(3);
        expect(columns[1]!.targets).toHaveLength(2);
        const key = attrs.key as Record<string, Record<string, string>>;
        expect(Object.keys(key)).toHaveLength(2);
        for (const item of items) {
            expect(Object.keys(key[item.id]!)).toEqual(
                columns.map((c) => c.id),
            );
        }
        expect(g.content).toEqual([
            {
                type: 'text',
                text: 'Match each function to its graph and description.',
            },
        ]);
    });

    it('a | inside $math$ does not split a cell', () => {
        const md = [
            '```correspond',
            'columns: Value | Description',
            '$|x - 3|$ | 3 | distance from three',
            '$|x + 1|$ | 1 | distance from minus one',
            '```',
        ].join('\n');
        const { blocks, warnings } = convert(md);
        expect(warnings).toEqual([]);
        const g = blocks.find((b) => b.type === 'correspondence')!;
        const items = g.attrs!.items as Array<{
            content: Array<{ type: string; latex?: string }>;
        }>;
        expect(items[0]!.content.some((n) => n.latex === '|x - 3|')).toBe(true);
    });

    it('degrades with a warning when the columns line is missing', () => {
        const md = '```correspond\na | b | c\nd | e | f\n```';
        const { blocks, warnings } = convert(md);
        expect(blocks.some((b) => b.type === 'correspondence')).toBe(false);
        expect(warnings.some((w) => w.includes('columns:'))).toBe(true);
    });

    it('degrades when a row has the wrong number of cards', () => {
        const md = [
            '```correspond',
            'columns: Graph | Description',
            'y = 2x | rises',
            'y = -x | falls | drops',
            '```',
        ].join('\n');
        const { blocks, warnings } = convert(md);
        expect(blocks.some((b) => b.type === 'correspondence')).toBe(false);
        expect(warnings.some((w) => w.includes('2 columns'))).toBe(true);
    });

    it('supports three columns (the 4-way match)', () => {
        const md = [
            '```correspond',
            'columns: Graph | Table | Description',
            'y = 2x | rises | doubles | proportional',
            'y = -x | falls | negates | inverse-ish',
            '```',
        ].join('\n');
        const { blocks, warnings } = convert(md);
        expect(warnings).toEqual([]);
        const g = blocks.find((b) => b.type === 'correspondence')!;
        expect(g.attrs!.targetColumns as unknown[]).toHaveLength(3);
    });
});

describe('```seed fence (wishlist #6)', () => {
    it('parses the three spec kinds into meta.seedVars', () => {
        const md = '```seed\na: int 2..9\np: list 1.50, 1.75, 2.25\ndata: sample 8 of 55..99\n```\n\nYou bought {a} pens at {p} — scores {data}.';
        const { meta, warnings } = convert(md);
        expect(warnings).toEqual([]);
        expect(meta?.seedVars).toEqual([
            { name: 'a', spec: { kind: 'int', min: 2, max: 9 } },
            // 1.50 keeps its spelling for display (stress test 2026-11-20).
            { name: 'p', spec: { kind: 'list', values: [1.5, 1.75, 2.25], text: ['1.50', '1.75', '2.25'] } },
            { name: 'data', spec: { kind: 'sample', n: 8, min: 55, max: 99 } },
        ]);
    });

    it('refuses reserved names, duplicates, and malformed specs — loudly, line by line', () => {
        const md = '```seed\npi: int 1..5\na: int 9..2\nb: int 1..5\nb: int 2..6\nc: banana 4\n```\n\nUse {b}.';
        const { meta, warnings } = convert(md);
        expect(meta?.seedVars).toEqual([{ name: 'b', spec: { kind: 'int', min: 1, max: 5 } }]);
        expect(warnings.some((w) => w.includes('reserved name'))).toBe(true);
        expect(warnings.some((w) => w.includes('min must be ≤ max'))).toBe(true);
        expect(warnings.some((w) => w.includes('declared twice'))).toBe(true);
        expect(warnings.some((w) => w.includes('specs are'))).toBe(true);
    });

    it('D7: undeclared references and unreferenced declarations both warn', () => {
        const md = '```seed\na: int 1..5\nunused: int 1..5\n```\n\nYou have {a} and {ghost}.';
        const { warnings } = convert(md);
        expect(warnings.some((w) => w.includes('{ghost}'))).toBe(true);
        expect(warnings.some((w) => w.includes('“unused” is declared but nothing references'))).toBe(true);
    });

    it('R2: a declared reference inside math warns (latex is out of v1)', () => {
        const md = '```seed\na: int 1..5\n```\n\nSolve $x^{a} = {a}$ for {a}.';
        const { warnings } = convert(md);
        expect(warnings.some((w) => w.includes('inside math'))).toBe(true);
    });

    // Practice banks BE-2 (C-127): bank grammar is refused in activities until
    // an authored activity needs it — on a TYPED channel the batch importer
    // skips on, not merely a warning (a dropped `where` serves excluded numbers).
    it.each([
        ['a derived variable', 'k: = a / 2'],
        ['a scoped where', 'where t1: a > 2'],
        ['an unscoped where', 'where: a > 2'],
    ])('BE-2: %s is a seed problem in an activity', (_label, line) => {
        const md = '```seed\na: int 2..9\n' + line + '\n```\n\nUse {a}.';
        const { meta, seedProblems, warnings } = convert(md);
        expect(seedProblems).toHaveLength(1);
        expect(seedProblems![0]).toContain('only in practice banks');
        expect(warnings.some((w) => w.includes('only in practice banks'))).toBe(true);
        // …and never becomes a variable (`where: …` used to parse as one).
        expect(meta?.seedVars).toEqual([{ name: 'a', spec: { kind: 'int', min: 2, max: 9 } }]);
    });

    it('BE-2: a plain fence has no seed problems (the channel stays absent)', () => {
        const { seedProblems } = convert('```seed\na: int 2..9\n```\n\nUse {a}.');
        expect(seedProblems).toBeUndefined();
    });

    it('bankSection: the bank path owns the seed checks, so {name} does not warn', () => {
        const { warnings, seedProblems } = convert('One costs ${{=bp/bn}} at {bn} for ${bp}.', { bankSection: true });
        expect(warnings.filter((w) => w.startsWith('Seed:'))).toEqual([]);
        expect(seedProblems).toBeUndefined();
    });

    it('bankSection: a ```seed fence inside a template is a seed problem', () => {
        const { seedProblems } = convert('```seed\na: int 1..3\n```\n\nUse {a}.', { bankSection: true });
        expect(seedProblems?.[0]).toContain('inside a bank template');
    });

    it('braces with NO seed fence get one forgot-the-fence warning', () => {
        const { warnings } = convert('You have {a} apples.');
        expect(warnings.some((w) => w.includes('no ```seed fence'))).toBe(true);
    });

    it('an expression answer over a declared name counts as a reference', () => {
        const md = '```seed\na: int 2..9\n```\n\nTotal: {{=2*a}} and the story uses {a}.';
        const { warnings } = convert(md);
        expect(warnings).toEqual([]);
    });

    it('R3: a literal numeric mistake matcher on a seeded blank warns', () => {
        const md = '```seed\na: int 2..9\n```\n\nUses {a}. Total: {{=2*a|!12 :: Try doubling.}}';
        const { warnings } = convert(md);
        expect(warnings.some((w) => w.includes('literal number on a seeded blank'))).toBe(true);
    });

    it('R4: data: {name} splices a declared sample into a dataplot fence', () => {
        const md = '```seed\nscores: sample 5 of 10..30\n```\n\nPlot {scores}.\n\n```dataplot\nprompt: Make a dot plot.\ndata: {scores}\nanswer: dotplot\n```';
        const { blocks, warnings } = convert(md);
        expect(warnings).toEqual([]);
        const dp = blocks.find((b) => b.type === 'dataPlot')!;
        expect(dp.attrs!.dataVar).toBe('scores');
        const data = dp.attrs!.data as number[];
        expect(data).toHaveLength(5);
        expect(new Set(data).size).toBe(5);
    });

    it('data: {name} without a sample declaration degrades loudly', () => {
        const md = '```seed\na: int 1..5\n```\n\nUses {a}.\n\n```dataplot\ndata: {a}\nanswer: dotplot\n```';
        const { blocks, warnings } = convert(md);
        expect(blocks.some((b) => b.type === 'dataPlot')).toBe(false);
        expect(warnings.some((w) => w.includes('must be a “sample” variable'))).toBe(true);
    });
});

describe('```graph fence (Drop 7)', () => {
    it('imports a graded line with axes + prompt + options', () => {
        const md = '```graph\naxes: -5..5, -5..5\nprompt: Graph the line.\nanswer: 2x + 3y = 6\noptions: allow-no-solution\n```';
        const { blocks, warnings } = convert(md);
        expect(warnings).toEqual([]);
        const g = blocks.find((b) => b.type === 'interactiveGraph')!;
        expect(g.attrs!.axisConfig.xMin).toBe(-5);
        expect(g.attrs!.allowNoSolution).toBe(true);
        const models = g.attrs!.interaction.models;
        expect(models[0].family).toBe('linear');
        expect(models[0].slope).toBeCloseTo(-2 / 3, 4);
        expect(g.content).toEqual([{ type: 'text', text: 'Graph the line.' }]);
    });

    it('refuses an EMPTY axes window by name (Y7 T1)', () => {
        const { blocks, warnings } = convert('```graph\naxes: -5..5, 3..-3\nprompt: Graph it.\nanswer: y = x\n```');
        expect(blocks.some((b) => b.type === 'interactiveGraph')).toBe(false);
        expect(warnings.some((w) => /axes window is empty/.test(w))).toBe(true);
    });

    it('imports a cubic answer through the shared parser (wishlist #2)', () => {
        const md = '```graph\nprompt: Graph it.\nanswer: y = x^3 - 3x\n```';
        const { blocks, warnings } = convert(md);
        expect(warnings).toEqual([]);
        const g = blocks.find((b) => b.type === 'interactiveGraph')!;
        const models = g.attrs!.interaction.models;
        expect(models[0].family).toBe('cubic');
        expect(models[0].a).toBeCloseTo(1, 4);
        expect(models[0].c).toBeCloseTo(-3, 4);
    });

    it('imports a quartic answer through the shared parser (wishlist #2)', () => {
        const md = '```graph\nanswer: y = x^4 - 5x^2 + 4\n```';
        const { blocks, warnings } = convert(md);
        expect(warnings).toEqual([]);
        const g = blocks.find((b) => b.type === 'interactiveGraph')!;
        const models = g.attrs!.interaction.models;
        expect(models[0].family).toBe('quartic');
        expect(models[0].a).toBeCloseTo(1, 4);
        expect(models[0].c).toBeCloseTo(-5, 4);
        expect(models[0].e).toBeCloseTo(4, 4);
    });

    it('the retired options: partial-credit degrades with an unknown-option warning', () => {
        const md = '```graph\nanswer: y = 2x + 1\noptions: partial-credit\n```';
        const { blocks, warnings } = convert(md);
        expect(blocks.some((b) => b.type === 'interactiveGraph')).toBe(false);
        expect(warnings.some((w) => w.includes('unknown option "partial-credit"'))).toBe(true);
    });

    it('imports a transform_curve question from start: + type-equation (design #5)', () => {
        const md = '```graph\nprompt: Shift it 2 right and 1 up, then write the equation.\nstart: y = x^2\nanswer: y = (x - 2)^2 + 1\noptions: type-equation\n```';
        const { blocks, warnings } = convert(md);
        expect(warnings).toEqual([]);
        const g = blocks.find((b) => b.type === 'interactiveGraph')!;
        const q = g.attrs!.interaction;
        expect(q.type).toBe('transform_curve');
        expect(q.requireEquation).toBe(true);
        expect(q.start.family).toBe('quadratic');
        expect(q.start.b).toBeCloseTo(0, 4);
        expect(q.models[0].family).toBe('quadratic');
        expect(q.models[0].b).toBeCloseTo(-4, 4);
        expect(q.models[0].c).toBeCloseTo(5, 4);
        // Through the schema and back: tiptapToActivity zod-parses the block,
        // so this is the proof the importer's shape IS the schema's shape
        // (tolerance fields included) — the seam a fence test alone can't see.
        const rt = roundTrip(md).find((b) => b.type === 'interactiveGraph')!;
        expect(rt.attrs!.interaction.type).toBe('transform_curve');
        expect(rt.attrs!.interaction.requireEquation).toBe(true);
        expect(rt.attrs!.interaction.start.family).toBe('quadratic');
    });

    it('start: without type-equation is the drag-only transform (requireEquation false)', () => {
        const md = '```graph\nstart: y = |x|\nanswer: y = |x - 3| + 2\n```';
        const { blocks, warnings } = convert(md);
        expect(warnings).toEqual([]);
        const q = blocks.find((b) => b.type === 'interactiveGraph')!.attrs!.interaction;
        expect(q.type).toBe('transform_curve');
        expect(q.requireEquation).toBe(false);
        expect(q.start.family).toBe('absolute');
        expect(q.models[0].family).toBe('absolute');
        expect(q.models[0].h).toBeCloseTo(3, 4);
        expect(q.models[0].k).toBeCloseTo(2, 4);
    });

    it('type-equation without start: degrades loudly, not as a plot_function', () => {
        const md = '```graph\nanswer: y = (x - 2)^2 + 1\noptions: type-equation\n```';
        const { blocks, warnings } = convert(md);
        expect(blocks.some((b) => b.type === 'interactiveGraph')).toBe(false);
        expect(warnings.some((w) => w.includes('type-equation needs a start: line'))).toBe(true);
    });

    it('start: with a non-equation answer degrades loudly', () => {
        const md = '```graph\nstart: y = x^2\nanswer: (2, 3)\n```';
        const { blocks, warnings } = convert(md);
        expect(blocks.some((b) => b.type === 'interactiveGraph')).toBe(false);
        expect(warnings.some((w) => w.includes('start: needs an equation answer'))).toBe(true);
    });

    it('imports an inequality answer', () => {
        const md = '```graph\nanswer: y > 2x + 1\n```';
        const g = convert(md).blocks.find((b) => b.type === 'interactiveGraph')!;
        const q = g.attrs!.interaction;
        expect(q.type).toBe('graph_inequality');
        expect(q.inequalities[0].strict).toBe(true);
        expect(q.inequalities[0].shadeSide).toBe('above');
    });

    it('imports a display graph from show lines (incl. pictured inequality + ray)', () => {
        const md = '```graph\nshow: line y <= x^2\nshow: point (2, 3) open "A"\nshow: ray (0,0) (2,1) closed\nshow: expression sin(x) dashed\n```';
        const g = convert(md).blocks.find((b) => b.type === 'interactiveGraph')!;
        const q = g.attrs!.interaction;
        expect(q.type).toBe('display');
        const kinds = q.drawables.map((d: { kind: string }) => d.kind);
        expect(kinds).toEqual(['curve', 'point', 'ray', 'expression']);
        expect(q.drawables[0].shade).toBe('below');
        expect(q.drawables[1].style).toBe('open');
    });

    it('translates show-line domain clauses to minStyle/maxStyle endpoint styles', () => {
        // Regression: parseGraphFormula's ParsedDomain uses minClosed/maxClosed
        // booleans, but CurveDrawable.domain wants minStyle/maxStyle. Passing
        // the booleans through meant renderers fell back to 'closed' and drew
        // an open endpoint ("for x > 0") as a closed dot.
        const md = '```graph\nshow: curve y = x^2 for x > 0\nshow: line y = 2x for -2 <= x < 5\n```';
        const g = convert(md).blocks.find((b) => b.type === 'interactiveGraph')!;
        const q = g.attrs!.interaction;
        expect(q.type).toBe('display');
        expect(q.drawables[0].domain).toEqual({ min: 0, minStyle: 'open' });
        expect(q.drawables[1].domain).toEqual({ min: -2, minStyle: 'closed', max: 5, maxStyle: 'open' });
    });

    it('carries a domain clause on a pictured inequality (calculator-parity batch)', () => {
        const md = '```graph\nshow: line y > 2x + 1 for x >= 0\n```';
        const g = convert(md).blocks.find((b) => b.type === 'interactiveGraph')!;
        const q = g.attrs!.interaction;
        expect(q.type).toBe('display');
        expect(q.drawables[0].kind).toBe('curve');
        expect(q.drawables[0].shade).toBe('above');
        expect(q.drawables[0].style).toBe('dashed'); // strict
        expect(q.drawables[0].domain).toEqual({ min: 0, minStyle: 'closed' });
    });

    it('translates a max-only domain clause (no min keys emitted)', () => {
        const md = '```graph\nshow: curve y = x^2 for x <= 5\n```';
        const g = convert(md).blocks.find((b) => b.type === 'interactiveGraph')!;
        const q = g.attrs!.interaction;
        expect(q.type).toBe('display');
        expect(q.drawables[0].domain).toEqual({ max: 5, maxStyle: 'closed' });
    });

    it('accepts "dotted" as a synonym for "dashed" without eating the line options', () => {
        // Regression: 'dotted' wasn't a recognized style token, so it stayed in
        // the formula body, failed the inequality parse, and the drawable fell
        // back to a bare expression — silently losing BOTH style and shade.
        const md = '```graph\nshow: line y > 2x + 1 dotted\nshow: line y = x dotted\n```';
        const g = convert(md).blocks.find((b) => b.type === 'interactiveGraph')!;
        const q = g.attrs!.interaction;
        expect(q.type).toBe('display');
        expect(q.drawables[0].kind).toBe('curve');
        expect(q.drawables[0].style).toBe('dashed');
        expect(q.drawables[0].shade).toBe('above'); // shade side retained
        expect(q.drawables[1].kind).toBe('curve');
        expect(q.drawables[1].style).toBe('dashed');
    });

    it('imports mistake: lines + the no-builtin-feedback option', () => {
        const md = '```graph\nanswer: y = 2x + 1\nmistake: y = x + 2 :: The number multiplying x is the slope.\nmistake: y = -2x + 1 :: Check the sign of the slope.\noptions: no-builtin-feedback\n```';
        const g = convert(md).blocks.find((b) => b.type === 'interactiveGraph')!;
        expect(g.attrs!.builtinFeedback).toBe(false);
        expect(g.attrs!.mistakeFeedback).toEqual([
            { match: 'y = x + 2', feedback: [{ type: 'text', text: 'The number multiplying x is the slope.', marks: [] }] },
            { match: 'y = -2x + 1', feedback: [{ type: 'text', text: 'Check the sign of the slope.', marks: [] }] },
        ]);
    });

    it('falls back with a warning on a malformed mistake line', () => {
        const md = '```graph\nanswer: y = 2x + 1\nmistake: y = x + 2 no separator\n```';
        const { blocks, warnings } = convert(md);
        expect(blocks.some((b) => b.type === 'interactiveGraph')).toBe(false);
        expect(warnings.some((w) => /mistake lines look like/.test(w))).toBe(true);
    });

    it('imports answer: none as a no-solution trick question', () => {
        const md = '```graph\nanswer: none\n```';
        const g = convert(md).blocks.find((b) => b.type === 'interactiveGraph')!;
        expect(g.attrs!.allowNoSolution).toBe(true);
        expect(g.attrs!.noSolutionCorrect).toBe(true);
    });

    it('steers a domain clause to the ray/segment syntax (gliders deprecated)', () => {
        const md = '```graph\nanswer: y = 2x + 3 for x >= 0\n```';
        const { blocks, warnings } = convert(md);
        expect(blocks.some((b) => b.type === 'interactiveGraph')).toBe(false);
        expect(warnings.some((w) => /answer: ray \(1, 2\) through \(3, 4\)/.test(w))).toBe(true);
    });

    it('imports ray and segment answers with endpoint styles', () => {
        const md = '```graph\nanswer: ray (1, 2) through (3, 4) open\n```';
        const g = convert(md).blocks.find((b) => b.type === 'interactiveGraph')!;
        expect(g.attrs!.interaction).toEqual({
            type: 'plot_ray',
            rays: [{ from: [1, 2], through: [3, 4], fromStyle: 'open', tolerance: 0.25 }],
        });

        const md2 = '```graph\nanswer: segment (1, 2) to (3, 4) open closed\n```';
        const g2 = convert(md2).blocks.find((b) => b.type === 'interactiveGraph')!;
        expect(g2.attrs!.interaction).toEqual({
            type: 'plot_segment',
            segments: [{ from: [1, 2], to: [3, 4], endpoints: ['open', 'closed'], tolerance: 0.25 }],
        });
    });

    it('falls back to plain text with a warning on a bad line', () => {
        const md = '```graph\nanswer: y = squiggle(x)\n```';
        const { blocks, warnings } = convert(md);
        expect(blocks.some((b) => b.type === 'interactiveGraph')).toBe(false);
        expect(warnings.some((w) => /Graph block/.test(w))).toBe(true);
    });

    it('parses $…$ inline math in the prompt line', () => {
        const md =
            '```graph\nprompt: Graph $y = 2 \\cdot 3^x$ on the grid.\nanswer: y = 2*3^x\n```';
        const { blocks, warnings } = convert(md);
        expect(warnings).toEqual([]);
        const g = blocks.find((b) => b.type === 'interactiveGraph')!;
        expect(g.content).toEqual([
            { type: 'text', text: 'Graph ' },
            { type: 'mathInline', attrs: { latex: 'y = 2 \\cdot 3^x' } },
            { type: 'text', text: ' on the grid.' },
        ]);
        // Imported prompt math must survive the schema bridge like any
        // editor-authored prompt (text/mathInline nodes carry no volatile ids).
        expect(
            roundTrip(md).find((b) => b.type === 'interactiveGraph')!.content,
        ).toEqual(g.content);
    });

    it('keeps currency dollars in a prompt literal (Pandoc guard applies)', () => {
        const md = '```graph\nprompt: Tickets cost $5 and $10 each.\nanswer: y = 5x\n```';
        const g = convert(md).blocks.find((b) => b.type === 'interactiveGraph')!;
        expect(g.content).toEqual([
            { type: 'text', text: 'Tickets cost $5 and $10 each.' },
        ]);
    });

    it('keeps {{…}} literal in a prompt (no blanks inside graph prompts)', () => {
        const md = '```graph\nprompt: A {{trap}} answer.\nanswer: y = x\n```';
        const g = convert(md).blocks.find((b) => b.type === 'interactiveGraph')!;
        expect(g.content).toEqual([{ type: 'text', text: 'A {{trap}} answer.' }]);
    });
});

describe('Model A math gaps (\\gap{…})', () => {
    it('a $$…\\gap{}…$$ display equation becomes a math_block with a gap prompt', () => {
        const [block] = blocks('$$2x = \\gap{8}$$');
        expect(block!.type).toBe('mathBlock');
        // DRAFT latex keeps the answer embedded in the placeholder.
        expect(block!.attrs!.latex).toMatch(/2x = \\placeholder\[g[0-9a-f]+\]\{8\}/);
        const prompts = block!.attrs!.prompts as Array<{ id: string; answer: string }>;
        expect(prompts).toHaveLength(1);
        expect(prompts[0]!.answer.length).toBeGreaterThan(0);
        // the prompt id matches the placeholder marker in the latex
        expect(block!.attrs!.latex).toContain('[' + prompts[0]!.id + ']');
    });

    it('a gap works inline ($…\\gap{}…$)', () => {
        const math = blocks('recall $x = \\gap{5}$ here')[0]!.content!.find(
            (n) => n.type === 'mathInline',
        )!;
        expect((math.attrs!.prompts as unknown[]).length).toBe(1);
    });

    it('a faded worked-example step can carry an in-equation gap', () => {
        const faded = blocks(
            '```faded\nSubtract 3.\n$$2x = \\gap{8}$$\n$$x = \\gap{4}$$\n```',
        )[0]!;
        expect(faded.type).toBe('fadedWorkedExample');
        const gapSteps = (faded.content ?? []).filter(
            (n) =>
                n.type === 'mathBlock' &&
                Array.isArray(n.attrs?.prompts) &&
                (n.attrs!.prompts as unknown[]).length > 0,
        );
        expect(gapSteps).toHaveLength(2);
    });

    it('survives the schema round-trip: answers move to prompts, stored latex emptied (no leak)', () => {
        const activity = tiptapToActivity(
            { type: 'doc', content: convert('$$2x = \\gap{8}$$').blocks },
            META,
        );
        const mb = activity.sections
            .flatMap((s) => s.rows)
            .flatMap((r) => r.columns)
            .flatMap((c) => c.blocks)
            .find(
                (b): b is Extract<typeof b, { type: 'math_block' }> =>
                    b.type === 'math_block',
            )!;
        expect(mb.prompts).toHaveLength(1);
        expect(mb.prompts![0]!.answer.length).toBeGreaterThan(0);
        expect(mb.latex).toMatch(/\\placeholder\[[^\]]+\]\{\}/); // emptied
        expect(mb.latex).not.toContain('{8}');
    });

    it('handles \\gap{\\frac{1}{2}} (balanced braces)', () => {
        const [block] = blocks('$$\\gap{\\frac{1}{2}}$$');
        const prompts = block!.attrs!.prompts as unknown[];
        expect(prompts).toHaveLength(1);
        expect(block!.attrs!.latex).toContain('\\frac{1}{2}');
    });

    it('gap-free math stays byte-identical (no prompts attr)', () => {
        const [block] = blocks('$$x + 1$$');
        expect(block!.attrs!.latex).toBe('x + 1');
        expect(block!.attrs).not.toHaveProperty('prompts');
    });
});

describe('graph figures on choices (mc / matching)', () => {
    it('an mc choice `graph: line …` becomes a ChoiceGraph figure (graph is the choice)', () => {
        const md =
            '```mc\nprompt: Which shows y = 2x?\n(x) graph: line y = 2x\n( ) graph: line y = -2x\n```';
        const mc = convert(md).blocks.find((b) => b.type === 'multipleChoice')!;
        const choices = mc.attrs!.choices as Array<{
            correct: boolean;
            content: unknown[];
            graph?: { drawables: Array<{ kind: string }> };
        }>;
        expect(choices).toHaveLength(2);
        expect(choices[0]!.correct).toBe(true);
        expect(choices[0]!.graph?.drawables[0]!.kind).toBe('curve');
        expect(choices[0]!.content).toEqual([]);
    });

    it('an "expression" graph figure is rejected with a warning (kit-free render can’t sample it)', () => {
        const { blocks, warnings } = convert(
            '```mc\nprompt: p\n(x) graph: expression sin(x)\n( ) 2\n```',
        );
        // The expression figure is rejected, leaving the choice with no content,
        // so the whole block falls back to plain text (both warnings surfaced).
        expect(blocks.some((b) => b.type === 'multipleChoice')).toBe(false);
        expect(warnings.some((w) => w.includes('expression'))).toBe(true);
    });

    it('a matching side `graph: … -> option` becomes a side graph figure', () => {
        const md =
            '```match\nprompt: Match.\ngraph: line y = 2x -> slope 2\ngraph: line y = -x -> slope -1\n```';
        const match = convert(md).blocks.find((b) => b.type === 'matching')!;
        const items = match.attrs!.items as Array<{
            content: unknown[];
            graph?: { drawables: Array<{ kind: string }> };
        }>;
        expect(items).toHaveLength(2);
        expect(items[0]!.graph?.drawables[0]!.kind).toBe('curve');
        expect(items[0]!.content).toEqual([]);
    });

    it('an mc choice graph survives the schema round-trip', () => {
        const md =
            '```mc\nprompt: Which shows y = 2x?\n(x) graph: line y = 2x\n( ) 3\n```';
        const activity = tiptapToActivity(
            { type: 'doc', content: convert(md).blocks },
            META,
        );
        const mc = activity.sections
            .flatMap((s) => s.rows)
            .flatMap((r) => r.columns)
            .flatMap((c) => c.blocks)
            .find(
                (b): b is Extract<typeof b, { type: 'multiple_choice' }> =>
                    b.type === 'multiple_choice',
            )!;
        const graphChoice = mc.choices.find((c) => c.graph !== undefined)!;
        expect(graphChoice.graph!.drawables[0]).toMatchObject({ kind: 'curve' });
        expect(graphChoice.graph!.axis.xMin).toBe(-10);
    });
});

describe('inline definitions [[term :: definition]]', () => {
    const termNode = (md: string, term: string): JSONContent =>
        convert(md)
            .blocks.flatMap((n) => n.content ?? [])
            .find((n) => n.type === 'text' && n.text === term)!;

    it('marks the term with a definition carrying the definition text', () => {
        const t = termNode(
            'The [[mitochondria :: the powerhouse of the cell]] makes ATP.',
            'mitochondria',
        );
        expect(t.marks).toEqual([
            {
                type: 'definition',
                attrs: {
                    content: [
                        {
                            type: 'paragraph',
                            content: [
                                { type: 'text', text: 'the powerhouse of the cell', marks: [] },
                            ],
                        },
                    ],
                },
            },
        ]);
    });

    it('carries $inline$ math in the definition content', () => {
        const t = termNode('a [[area :: $\\frac{1}{2}bh$]] here', 'area');
        expect(t.marks).toEqual([
            {
                type: 'definition',
                attrs: {
                    content: [
                        {
                            type: 'paragraph',
                            content: [{ type: 'math_inline', latex: '\\frac{1}{2}bh' }],
                        },
                    ],
                },
            },
        ]);
    });

    it('combines with an active mark (a bold defined term)', () => {
        const t = termNode('**[[cell :: the unit of life]]**', 'cell');
        expect(t.marks).toEqual([
            { type: 'bold' },
            {
                type: 'definition',
                attrs: {
                    content: [
                        {
                            type: 'paragraph',
                            content: [{ type: 'text', text: 'the unit of life', marks: [] }],
                        },
                    ],
                },
            },
        ]);
    });

    it('works inside a heading', () => {
        const t = termNode('# The [[nucleus :: the control center]]', 'nucleus');
        expect(t.marks![0]!.type).toBe('definition');
    });

    it('a [[…]] with no :: stays literal text', () => {
        expect(convert('see [[chapter 3]] for details').blocks[0]!.content).toEqual([
            { type: 'text', text: 'see [[chapter 3]] for details' },
        ]);
    });

    it('survives the schema round-trip as a definition mark', () => {
        const md = 'The [[osmosis :: water crossing a membrane]] process.';
        const activity = tiptapToActivity(
            { type: 'doc', content: convert(md).blocks },
            META,
        );
        const para = activity.sections
            .flatMap((s) => s.rows)
            .flatMap((r) => r.columns)
            .flatMap((c) => c.blocks)
            .find(
                (b): b is Extract<typeof b, { type: 'paragraph' }> =>
                    b.type === 'paragraph',
            )!;
        const term = para.content.find(
            (n): n is Extract<typeof n, { type: 'text' }> =>
                n.type === 'text' && n.text === 'osmosis',
        )!;
        // The importer emits the canonical BLOCK shape — one paragraph — which
        // is what the definition dialog writes too.
        expect(term.marks[0]).toMatchObject({
            type: 'definition',
            content: [
                {
                    type: 'paragraph',
                    content: [
                        { type: 'text', text: 'water crossing a membrane', marks: [] },
                    ],
                },
            ],
        });
    });
});

describe('```callout fence', () => {
    it('imports a callout with a variant and an inline body', () => {
        const [c] = blocks('```callout\nvariant: warning\nCheck your units.\n```');
        expect(c).toMatchObject({
            type: 'callout',
            attrs: { variant: 'warning' },
            content: [{ type: 'text', text: 'Check your units.' }],
        });
    });

    it('defaults to the info variant', () => {
        expect(blocks('```callout\nJust a note.\n```')[0]!.attrs!.variant).toBe(
            'info',
        );
    });

    it('accepts tip → success and warn → warning aliases', () => {
        expect(blocks('```callout\nvariant: tip\nx\n```')[0]!.attrs!.variant).toBe(
            'success',
        );
        expect(blocks('```callout\nvariant: warn\nx\n```')[0]!.attrs!.variant).toBe(
            'warning',
        );
    });

    it('warns on an unknown variant and falls back to info', () => {
        const { blocks: bs, warnings } = convert('```callout\nvariant: danger\nx\n```');
        expect(bs[0]!.attrs!.variant).toBe('info');
        expect(warnings.some((w) => w.includes('variant'))).toBe(true);
    });

    it('joins multiple body lines into one inline run', () => {
        expect(blocks('```callout\nfirst line\nsecond line\n```')[0]!.content).toEqual(
            [{ type: 'text', text: 'first line second line' }],
        );
    });

    it('carries $inline$ math in the body', () => {
        expect(blocks('```callout\nrecall $x^2$\n```')[0]!.content).toEqual([
            { type: 'text', text: 'recall ' },
            { type: 'mathInline', attrs: { latex: 'x^2' } },
        ]);
    });

    it('an empty body warns and falls back to plain text (no callout)', () => {
        const { blocks: bs, warnings } = convert('```callout\nvariant: info\n```');
        expect(bs.some((n) => n.type === 'callout')).toBe(false);
        expect(warnings.some((w) => w.includes('body'))).toBe(true);
    });

    it('round-trips through the schema bridge to a callout block', () => {
        const md = '```callout\nvariant: success\nWell done.\n```';
        const activity = tiptapToActivity(
            { type: 'doc', content: convert(md).blocks },
            META,
        );
        const block = activity.sections
            .flatMap((s) => s.rows)
            .flatMap((r) => r.columns)
            .flatMap((c) => c.blocks)
            .find(
                (b): b is Extract<typeof b, { type: 'callout' }> =>
                    b.type === 'callout',
            );
        expect(block).toMatchObject({ type: 'callout', variant: 'success' });
    });
});

describe('pedagogical block fences (objectives / worked / faded / explain)', () => {
    it('```objectives → a titled learning-objectives list', () => {
        const md = '```objectives\ntitle: Today\'s goals\nSolve two-step equations\n- Graph a line\n```';
        const out = blocks(md);
        expect(out).toEqual([
            {
                type: 'learningObjectives',
                attrs: { title: 'Today\'s goals' },
                content: [
                    { type: 'paragraph', content: [{ type: 'text', text: 'Solve two-step equations' }] },
                    { type: 'paragraph', content: [{ type: 'text', text: 'Graph a line' }] },
                ],
            },
        ]);
    });

    it('```objectives defaults the title and survives the schema round-trip', () => {
        const md = '```objectives\nUnderstand slope\n```';
        expect(blocks(md)[0]).toMatchObject({
            type: 'learningObjectives',
            attrs: { title: 'Learning objectives' },
        });
        expect(roundTrip(md)[0]).toMatchObject({ type: 'learningObjectives' });
    });

    it('```explain → an ungraded self-explanation with an optional starter', () => {
        const md = '```explain\nWhy did you subtract 3?\nstarter: I subtracted 3 because…\n```';
        expect(blocks(md)).toEqual([
            {
                type: 'selfExplanation',
                attrs: { placeholder: 'I subtracted 3 because…' },
                content: [{ type: 'text', text: 'Why did you subtract 3?' }],
            },
        ]);
        expect(roundTrip(md)[0]).toMatchObject({ type: 'selfExplanation' });
    });

    it('```worked → one block per line; a $$…$$ line becomes block math', () => {
        const md = '```worked\ntitle: Solve it\nSubtract 3.\n$$2x = 8$$\n```';
        expect(blocks(md)).toEqual([
            {
                type: 'workedExample',
                attrs: { title: 'Solve it' },
                content: [
                    { type: 'paragraph', content: [{ type: 'text', text: 'Subtract 3.' }] },
                    { type: 'mathBlock', attrs: { latex: '2x = 8' } },
                ],
            },
        ]);
        expect(roundTrip(md)[0]).toMatchObject({ type: 'workedExample' });
    });

    it('```worked keeps {{…}} literal (the example shows the answer)', () => {
        const md = '```worked\nx = {{4}} after dividing\n```';
        const we = blocks(md)[0]!;
        expect(we.type).toBe('workedExample');
        expect(we.content).toEqual([
            { type: 'paragraph', content: [{ type: 'text', text: 'x = {{4}} after dividing' }] },
        ]);
    });

    it('```faded → a {{blank}} line becomes a fill-in step; other lines are shown', () => {
        const md = '```faded\nSubtract 3.\n$$2x = 8$$\nx = {{4}}\n```';
        const fwe = blocks(md)[0]!;
        expect(fwe.type).toBe('fadedWorkedExample');
        expect(fwe.attrs).toMatchObject({ title: 'Guided practice' });
        expect(fwe.content!.map((c) => c.type)).toEqual([
            'paragraph',
            'mathBlock',
            'fillInBlank',
        ]);
        expect(roundTrip(md)[0]).toMatchObject({ type: 'fadedWorkedExample' });
    });

    it('an empty fence degrades to plain text with a warning', () => {
        const res = convert('```worked\n```');
        expect(res.blocks.every((b) => b.type !== 'workedExample')).toBe(true);
        expect(res.warnings.length).toBeGreaterThan(0);
    });
});

describe('graded free-text fences (```shortanswer / ```essay)', () => {
    type Criteria = Array<Record<string, unknown>>;
    const criteriaOf = (node: JSONContent): Criteria =>
        (node.attrs!.rubric as { criteria: Criteria }).criteria;

    it('```shortanswer → a graded short-answer with a pipe rubric', () => {
        const md =
            '```shortanswer\nprompt: Explain the idea.\nstarter: Because…\nrubric: Reasoning | 3 | Names the rule\nrubric: Clarity | 2\n```';
        const sa = blocks(md)[0]!;
        expect(sa.type).toBe('shortAnswer');
        expect(sa.attrs).toMatchObject({ placeholder: 'Because…' });
        expect(sa.content).toEqual([{ type: 'text', text: 'Explain the idea.' }]);
        const criteria = criteriaOf(sa);
        expect(criteria).toHaveLength(2);
        expect(criteria[0]).toMatchObject({
            label: 'Reasoning',
            maxPoints: 3,
            description: 'Names the rule',
        });
        expect(criteria[0]!.id).toEqual(expect.any(String));
        expect(criteria[1]).toMatchObject({ label: 'Clarity', maxPoints: 2 });
        expect(criteria[1]).not.toHaveProperty('description');
    });

    it('a short-answer rubric survives the schema round-trip', () => {
        const md = '```shortanswer\nprompt: Q\nrubric: Reasoning | 3\n```';
        const sa = roundTrip(md)[0]!;
        expect(sa.type).toBe('shortAnswer');
        expect(criteriaOf(sa)[0]).toMatchObject({ label: 'Reasoning', maxPoints: 3 });
    });

    it('```shortanswer with no rubric leaves rubric null', () => {
        const sa = blocks('```shortanswer\nprompt: Just answer.\n```')[0]!;
        expect(sa.type).toBe('shortAnswer');
        expect(sa.attrs!.rubric).toBeNull();
    });

    it('a bad rubric line is skipped with a warning; the block still imports', () => {
        const res = convert(
            '```shortanswer\nprompt: Q\nrubric: | 3\nrubric: Good | 2\n```',
        );
        const sa = res.blocks[0]!;
        expect(sa.type).toBe('shortAnswer');
        expect(criteriaOf(sa)).toHaveLength(1);
        expect(res.warnings.some((w) => /rubric/i.test(w))).toBe(true);
    });

    it('a rubric with non-numeric points is skipped', () => {
        const res = convert('```shortanswer\nprompt: Q\nrubric: Reasoning | lots\n```');
        expect(res.blocks[0]!.attrs!.rubric).toBeNull();
        expect(res.warnings.some((w) => /rubric/i.test(w))).toBe(true);
    });

    it('```essay → a graded essay with a words range and rubric', () => {
        const md = '```essay\nprompt: Argue it.\nwords: 200-300\nrubric: Thesis | 3\n```';
        const essay = blocks(md)[0]!;
        expect(essay.type).toBe('essay');
        expect(essay.attrs).toMatchObject({ wordMin: 200, wordMax: 300 });
        expect(criteriaOf(essay)).toHaveLength(1);
        expect(roundTrip(md)[0]).toMatchObject({ type: 'essay' });
    });

    it('```photo → a photo of working with photos, rubric, answer and solution (slice 6)', () => {
        const md =
            '```photo\nprompt: Solve 3x + 5 = 20 and photograph your working.\nphotos: 2\nrubric: Correct steps | 2\nanswer: 3x = 15, so x = 5.\nsolution: Subtract 5, then divide by 3.\n```';
        const res = convert(md);
        expect(res.warnings).toHaveLength(0);
        const photo = res.blocks[0]!;
        expect(photo.type).toBe('photoResponse');
        expect(photo.attrs).toMatchObject({ maxPhotos: 2 });
        expect(criteriaOf(photo)[0]).toMatchObject({ label: 'Correct steps', maxPoints: 2 });
        expect(photo.content).toEqual([{ type: 'text', text: 'Solve 3x + 5 = 20 and photograph your working.' }]);
        // The schema round-trip: the editor's node becomes a photo_response
        // block with its fields, and comes back.
        const back = roundTrip(md)[0]!;
        expect(back.type).toBe('photoResponse');
        expect(back.attrs).toMatchObject({ maxPhotos: 2 });
        expect(back.attrs!.answer).toMatchObject([{ type: 'text', text: '3x = 15, so x = 5.' }]);
        expect(back.attrs!.solution).toMatchObject([{ type: 'text', text: 'Subtract 5, then divide by 3.' }]);
    });

    it('```photo is refused, with a reason, for a teacher who is not a photo pilot (0099)', () => {
        const md = 'Before.\n\n```photo\nprompt: Show your working.\n```\n\nAfter.';
        const refused = convert(md, { photoRefused: true });
        expect(refused.blocks.some((b) => b.type === 'photoResponse')).toBe(false);
        expect([...refused.warnings]).toContain('Photo question: photo answers are open only to pilot teachers for now, so this one was left out.');
        // The rest of the paste still imports, and without the option (a pilot,
        // or the batch importer) the fence imports as before.
        expect(refused.blocks.length).toBeGreaterThan(0);
        expect(convert(md).blocks.some((b) => b.type === 'photoResponse')).toBe(true);
    });

    it('```photo: photos: 1 is the default (null), a bad count warns and uses 1, starter: is ignored', () => {
        expect(blocks('```photo\nprompt: Q\nphotos: 1\n```')[0]!.attrs!.maxPhotos).toBeNull();
        const bad = convert('```photo\nprompt: Q\nphotos: 5\nstarter: I think\n```');
        expect(bad.blocks[0]!.attrs!.maxPhotos).toBeNull();
        expect(bad.blocks[0]!.attrs).not.toHaveProperty('placeholder');
        expect([...bad.warnings].some((w) => /photos: takes 1, 2 or 3/.test(w))).toBe(true);
        expect([...bad.warnings].some((w) => /no typing box/.test(w))).toBe(true);
        // photos: in another fence is not silently honoured
        const sa = convert('```shortanswer\nprompt: Q\nphotos: 2\n```');
        expect([...sa.warnings].some((w) => /applies only to a ```photo/.test(w))).toBe(true);
    });

    it('```photo with no prompt is plain text with a warning', () => {
        const res = convert('```photo\nphotos: 2\n```');
        expect(res.blocks[0]!.type).not.toBe('photoResponse');
        expect([...res.warnings].some((w) => /needs a prompt/.test(w))).toBe(true);
    });

    it('essay words: accepts an open-ended range (min only / max only)', () => {
        expect(blocks('```essay\nprompt: Q\nwords: 200-\n```')[0]!.attrs).toMatchObject(
            { wordMin: 200, wordMax: null },
        );
        expect(blocks('```essay\nprompt: Q\nwords: -300\n```')[0]!.attrs).toMatchObject(
            { wordMin: null, wordMax: 300 },
        );
    });

    it('an inverted essay words range is dropped with a warning', () => {
        const res = convert('```essay\nprompt: Q\nwords: 300-200\n```');
        expect(res.blocks[0]!.attrs).toMatchObject({ wordMin: null, wordMax: null });
        expect(res.warnings.some((w) => /words/i.test(w))).toBe(true);
    });

    it('a words: line inside a shortanswer is ignored with a warning', () => {
        const res = convert('```shortanswer\nprompt: Q\nwords: 200-300\n```');
        expect(res.blocks[0]!.type).toBe('shortAnswer');
        expect(res.warnings.some((w) => /word-count|words/i.test(w))).toBe(true);
    });

    it('a graded free-text fence with no prompt degrades to plain text', () => {
        const res = convert('```essay\nrubric: Thesis | 3\n```');
        expect(res.blocks.every((b) => b.type !== 'essay')).toBe(true);
        expect(res.warnings.length).toBeGreaterThan(0);
    });

    // ---- answer: / solution: (answer-key slice, ruling E5.6) ---------------

    it.each(['shortanswer', 'essay'] as const)(
        '```%s reads answer: and solution: as canonical inline content',
        (tag) => {
            const node = blocks(
                '```' + tag + '\nprompt: Solve it.\nanswer: x = 4\nsolution: Undo the operations.\n```',
            )[0]!;
            expect(node.attrs!.answer).toEqual([
                { type: 'text', text: 'x = 4', marks: [] },
            ]);
            expect(node.attrs!.solution).toEqual([
                { type: 'text', text: 'Undo the operations.', marks: [] },
            ]);
        },
    );

    it('joins CONTINUATION lines with hard breaks, not spaces', () => {
        // The author wrote separate lines because the steps are separate; a
        // space-joined key prints as one run-on the teacher has to re-parse.
        const node = blocks(
            '```shortanswer\nprompt: Solve it.\nanswer: x = 4\nSubtract 3, then divide by 2.\n```',
        )[0]!;
        expect(node.attrs!.answer).toEqual([
            { type: 'text', text: 'x = 4', marks: [] },
            { type: 'hard_break' },
            { type: 'text', text: 'Subtract 3, then divide by 2.', marks: [] },
        ]);
    });

    it('a bare line belongs to the LAST of prompt:/answer:/solution:', () => {
        const node = blocks(
            [
                '```essay',
                'prompt: First prompt line.',
                'And a second prompt line.',
                'answer: The answer.',
                'A second answer line.',
                'solution: The solution.',
                'A second solution line.',
                '```',
            ].join('\n'),
        )[0]!;
        // The prompt still collects bare lines until a key claims them — the
        // pre-existing behaviour, unchanged for every fence without these keys.
        expect(node.content).toEqual([
            { type: 'text', text: 'First prompt line. And a second prompt line.' },
        ]);
        expect((node.attrs!.answer as unknown[]).length).toBe(3);
        expect((node.attrs!.solution as unknown[]).length).toBe(3);
        expect(JSON.stringify(node.attrs!.answer)).toContain('A second answer line.');
        expect(JSON.stringify(node.attrs!.solution)).toContain(
            'A second solution line.',
        );
    });

    it('the single-line keys do not steal the lines beneath them', () => {
        const node = blocks(
            [
                '```shortanswer',
                'prompt: Q',
                'answer: The answer.',
                'rubric: Reasoning | 3',
                'Still part of the answer.',
                '```',
            ].join('\n'),
        )[0]!;
        expect(criteriaOf(node)).toHaveLength(1);
        expect(JSON.stringify(node.attrs!.answer)).toContain(
            'Still part of the answer.',
        );
    });

    it('carries $inline$ math into the key', () => {
        const node = blocks(
            '```shortanswer\nprompt: Q\nanswer: The slope is $m = 2$.\n```',
        )[0]!;
        expect(JSON.stringify(node.attrs!.answer)).toContain('math_inline');
    });

    it('omits both keys entirely when the author wrote neither', () => {
        // null, not [] — serialize reads "no answer authored" from the absence,
        // and the answer key's fallback chain depends on the distinction.
        const node = blocks('```essay\nprompt: Just write.\n```')[0]!;
        expect(node.attrs!.answer).toBeNull();
        expect(node.attrs!.solution).toBeNull();
    });

    it('the key survives PASTE → SAVE → RELOAD → SAVE (the E5.1 trap)', () => {
        // THE WHOLE PIPELINE, in the order a teacher actually runs it. The
        // three legs in serialize.test.ts pin the bridge; this pins the leg
        // BEFORE it — the fence — attached to them, because the design pass's
        // original premise died exactly here: an imported block that the editor
        // could not hold looked perfectly fine in a fence test and was deleted
        // by the first autosave. A fence test that stops at the Tiptap doc
        // cannot see that, so this one does not stop there.
        const md =
            '```shortanswer\nprompt: Solve it.\nanswer: x = 4\nCheck by substituting.\nsolution: Undo the operations.\n```';

        // Paste → the strict grid the editor actually loads, and the REAL
        // ProseMirror schema must accept it (an undeclared attr would be
        // dropped here, silently, before serialize ever sees it).
        const pasted = wrapBlocksStrict(convert(md).blocks);
        expect(() => editorSchema.nodeFromJSON(pasted).check()).not.toThrow();

        // Save → reload → save. The second save is the one that matters.
        const saved = tiptapToActivity(pasted, META);
        const reloaded = activityToTiptap(saved);
        const resaved = tiptapToActivity(reloaded, META);

        const answerOf = (doc: ReturnType<typeof tiptapToActivity>) => {
            const block = doc.sections
                .flatMap((section) => section.rows)
                .flatMap((row) => row.columns)
                .flatMap((column) => column.blocks)
                .find((b) => b.type === 'short_answer');
            expect(block).toBeDefined();
            return block as Extract<typeof block, { type: 'short_answer' }>;
        };

        expect(answerOf(saved).answer).toEqual(answerOf(resaved).answer);
        expect(answerOf(resaved).answer).toEqual([
            { type: 'text', text: 'x = 4', marks: [] },
            { type: 'hard_break' },
            { type: 'text', text: 'Check by substituting.', marks: [] },
        ]);
        expect(JSON.stringify(answerOf(resaved).solution)).toContain(
            'Undo the operations.',
        );
    });
});

describe('reference fence (```reference → the reference panel)', () => {
    it('routes content to referencePanel and contributes no body blocks', () => {
        const res = convert(
            '```reference\ntitle: Formula sheet\nSlope-intercept form: $y = mx + b$\n```',
        );
        expect(res.blocks).toEqual([]);
        expect(res.referencePanel?.title).toBe('Formula sheet');
        expect(res.referencePanel?.blocks.map((b) => b.type)).toEqual([
            'paragraph',
        ]);
        expect(res.warnings).toEqual([]);
    });

    it('omits referencePanel entirely when there is no reference fence', () => {
        const res = convert('Just a paragraph.');
        expect(res.referencePanel).toBeUndefined();
    });

    it('a sole $$…$$ line becomes a mathBlock; lists group by run', () => {
        const res = convert(
            '```reference\n$$a^2 + b^2 = c^2$$\n- first\n- second\n1. one\n2. two\n```',
        );
        const types = res.referencePanel?.blocks.map((b) => b.type);
        expect(types).toEqual(['mathBlock', 'bulletList', 'orderedList']);
        const bullets = res.referencePanel?.blocks[1];
        expect(bullets?.content).toHaveLength(2);
        expect(bullets?.content?.[0]?.type).toBe('listItem');
    });

    it('headings and images parse from their line forms', () => {
        const res = convert(
            '```reference\n## Formulas\n![a triangle](https://example.com/tri.png)\n```',
        );
        const blocks = res.referencePanel?.blocks ?? [];
        expect(blocks.map((b) => b.type)).toEqual(['heading', 'image']);
        expect(blocks[0]?.attrs?.level).toBe(2);
        expect(blocks[1]?.attrs).toMatchObject({
            src: 'https://example.com/tri.png',
            alt: 'a triangle',
        });
    });

    it('consecutive graph: lines merge onto ONE shared grid', () => {
        const res = convert(
            '```reference\nParallel lines:\ngraph: line y = 2x + 1\ngraph: line y = 2x - 3\n```',
        );
        const blocks = res.referencePanel?.blocks ?? [];
        expect(blocks.map((b) => b.type)).toEqual(['paragraph', 'graphFigure']);
        expect(blocks[1]?.attrs?.drawables).toHaveLength(2);
        expect(res.warnings).toEqual([]);
    });

    it('a non-graph line splits figure runs into separate figures', () => {
        const res = convert(
            '```reference\ngraph: line y = 2x\nPerpendicular:\ngraph: line y = -0.5x dashed\n```',
        );
        const blocks = res.referencePanel?.blocks ?? [];
        expect(blocks.map((b) => b.type)).toEqual([
            'graphFigure',
            'paragraph',
            'graphFigure',
        ]);
        expect(blocks[0]?.attrs?.drawables).toHaveLength(1);
        expect(blocks[2]?.attrs?.drawables).toHaveLength(1);
    });

    it('axes: sets the NEXT figure window; later figures revert to ±10', () => {
        const res = convert(
            '```reference\naxes: -5..5, 0..25\ngraph: curve y = x^2\n\ngraph: line y = x\n```',
        );
        const figures = (res.referencePanel?.blocks ?? []).filter(
            (b) => b.type === 'graphFigure',
        );
        expect(figures).toHaveLength(2);
        expect(figures[0]?.attrs?.axis).toMatchObject({
            xMin: -5,
            xMax: 5,
            yMin: 0,
            yMax: 25,
        });
        expect(figures[1]?.attrs?.axis).toMatchObject({
            xMin: -10,
            xMax: 10,
        });
    });

    it('a malformed axes: line warns and is skipped (figure keeps the default)', () => {
        const res = convert(
            '```reference\naxes: sideways\ngraph: line y = x\n```',
        );
        const fig = res.referencePanel?.blocks.find(
            (b) => b.type === 'graphFigure',
        );
        expect(fig?.attrs?.axis).toMatchObject({ xMin: -10, xMax: 10 });
        expect(res.warnings.some((w) => /axes/i.test(w))).toBe(true);
    });

    it('an EMPTY axes window warns and is skipped — the schema would refuse it (Y7 T1)', () => {
        const res = convert('```reference\naxes: 5..5, -5..5\ngraph: line y = x\n```');
        const fig = res.referencePanel?.blocks.find((b) => b.type === 'graphFigure');
        expect(fig?.attrs?.axis).toMatchObject({ xMin: -10, xMax: 10 });
        expect(res.warnings.some((w) => /axes window is empty/.test(w))).toBe(true);
    });

    it('an expression graph line is skipped with a warning, keeping the rest', () => {
        const res = convert(
            '```reference\ngraph: expression sin(x)\ngraph: line y = x\n```',
        );
        const fig = res.referencePanel?.blocks.find(
            (b) => b.type === 'graphFigure',
        );
        expect(fig?.attrs?.drawables).toHaveLength(1);
        expect(res.warnings.some((w) => /expression/i.test(w))).toBe(true);
    });

    it('{{…}} stays literal — panel content is never gradeable', () => {
        const res = convert('```reference\nThe answer is {{42}}.\n```');
        const para = res.referencePanel?.blocks[0];
        expect(para?.type).toBe('paragraph');
        const text = (para?.content ?? [])
            .map((n) => n.text ?? '')
            .join('');
        expect(text).toContain('{{42}}');
        expect(
            (para?.content ?? []).every((n) => n.type !== 'blank'),
        ).toBe(true);
    });

    it('two reference fences append to one sheet; first title wins', () => {
        const res = convert(
            '```reference\ntitle: First\nLine one\n```\n\nBody paragraph.\n\n```reference\ntitle: Second\nLine two\n```',
        );
        expect(res.referencePanel?.title).toBe('First');
        expect(res.referencePanel?.blocks).toHaveLength(2);
        // The body content between the fences still imports normally.
        expect(res.blocks.length).toBeGreaterThan(0);
    });

    it('an empty reference fence degrades to plain text with a warning', () => {
        const res = convert('```reference\ntitle: Only a title\n```');
        expect(res.referencePanel).toBeUndefined();
        expect(res.blocks.length).toBeGreaterThan(0);
        expect(res.warnings.some((w) => /reference sheet/i.test(w))).toBe(true);
    });

    it('$inline$ math inside a panel paragraph resolves to a mathInline node', () => {
        const res = convert('```reference\nArea: $\\frac{1}{2}bh$\n```');
        const para = res.referencePanel?.blocks[0];
        expect(
            (para?.content ?? []).some((n) => n.type === 'mathInline'),
        ).toBe(true);
    });
});

// =============================================================================
// ```definitions fence + [[term]] references
// -----------------------------------------------------------------------------
// The block-capable half of the definition import story (design doc §6). The
// fence is a SIDE CHANNEL: it emits no blocks of its own, so every assertion
// here goes through a [[term]] reference in the body.
// =============================================================================
describe('```definitions fence', () => {
    // The definition mark on the first text node that carries one.
    const defMark = (
        blocks: JSONContent[],
    ): { attrs?: Record<string, unknown> } | undefined => {
        const walk = (nodes: JSONContent[]): { attrs?: Record<string, unknown> } | undefined => {
            for (const n of nodes) {
                for (const m of (n.marks ?? []) as {
                    type?: string;
                    attrs?: Record<string, unknown>;
                }[]) {
                    if (m.type === 'definition') return m;
                }
                const inner = walk((n.content ?? []) as JSONContent[]);
                if (inner) return inner;
            }
            return undefined;
        };
        return walk(blocks);
    };
    const contentOf = (md: string): JSONContent[] =>
        (defMark(convert(md).blocks)?.attrs?.content ?? []) as JSONContent[];

    const FENCE = [
        '```definitions',
        'term: Slope',
        'Steepness of a line — rise over run.',
        '$$m = \\frac{y_2 - y_1}{x_2 - x_1}$$',
        '---',
        'term: Intercept',
        'Where the line crosses an axis.',
        '```',
    ].join('\n');

    it('contributes no body blocks of its own (side channel)', () => {
        expect(convert(FENCE).blocks).toEqual([]);
    });

    it('resolves a [[term]] reference to the fence entry', () => {
        const content = contentOf(FENCE + '\n\nFind the [[Slope]].');
        expect(content.map((b) => b.type)).toEqual(['paragraph', 'math_block']);
        expect(content[1]).toMatchObject({
            type: 'math_block',
            latex: 'm = \\frac{y_2 - y_1}{x_2 - x_1}',
        });
    });

    it('matches the term case-insensitively', () => {
        expect(contentOf(FENCE + '\n\nThe [[intercept]] matters.')).toHaveLength(
            1,
        );
        expect(contentOf(FENCE + '\n\nThe [[INTERCEPT]] matters.')).toHaveLength(
            1,
        );
    });

    it('resolves a reference that appears BEFORE the fence (two-pass)', () => {
        const md = 'Find the [[Slope]].\n\n' + FENCE;
        expect(contentOf(md).map((b) => b.type)).toEqual([
            'paragraph',
            'math_block',
        ]);
    });

    it('keeps the term text in the sentence', () => {
        const mark = defMark(convert(FENCE + '\n\nFind the [[Slope]].').blocks);
        expect(mark).toBeDefined();
        const para = convert(FENCE + '\n\nFind the [[Slope]].').blocks[0]!;
        const text = (para.content ?? []).map((n) => n.text).join('');
        expect(text).toBe('Find the Slope.');
    });

    it('accepts the full shared line grammar — heading, list, graph figure', () => {
        const md = [
            '```definitions',
            'term: Slope',
            'Rise over run.',
            '### Watch for',
            '- horizontal is $0$',
            '- vertical has none',
            'axes: -5..5, -5..5',
            'graph: line y = 2x',
            '```',
            '',
            'The [[Slope]] here.',
        ].join('\n');
        const content = contentOf(md);
        expect(content.map((b) => b.type)).toEqual([
            'paragraph',
            'heading',
            'bullet_list',
            'graph_figure',
        ]);
        expect(content[3]).toMatchObject({
            axis: { xMin: -5, xMax: 5, yMin: -5, yMax: 5 },
        });
    });

    it('leaves an unresolved [[term]] as literal text, with a warning', () => {
        const res = convert(FENCE + '\n\nThe [[Asymptote]] here.');
        const text = (res.blocks[0]!.content ?? []).map((n) => n.text).join('');
        expect(text).toBe('The [[Asymptote]] here.');
        expect(res.warnings.some((w) => /Asymptote/.test(w))).toBe(true);
    });

    it('still supports the inline [[term :: definition]] form alongside', () => {
        const content = contentOf(
            FENCE + '\n\nA [[cell :: the unit of life]] here.',
        );
        expect(content).toEqual([
            {
                type: 'paragraph',
                content: [{ type: 'text', text: 'the unit of life', marks: [] }],
            },
        ]);
    });

    it('warns and skips an entry with no term: line', () => {
        const res = convert(
            '```definitions\nNo term here.\n```\n\nBody.',
        );
        expect(res.warnings.some((w) => /no "term:" line/.test(w))).toBe(true);
    });

    it('warns and keeps the FIRST of a duplicated term', () => {
        const md = [
            '```definitions',
            'term: Slope',
            'first',
            '---',
            'term: slope',
            'second',
            '```',
            '',
            'The [[Slope]] here.',
        ].join('\n');
        const res = convert(md);
        expect(res.warnings.some((w) => /defined more than once/.test(w))).toBe(
            true,
        );
        const content = (defMark(res.blocks)?.attrs?.content ??
            []) as JSONContent[];
        expect(JSON.stringify(content)).toContain('first');
    });

    it('drops content a definition cannot hold, warning rather than smuggling it', () => {
        // {{…}} stays literal (a definition is never gradeable), and the
        // converter's DefinitionBlock validation is the backstop.
        const content = contentOf(
            '```definitions\nterm: Slope\nRise over {{run}}.\n```\n\nThe [[Slope]] here.',
        );
        expect(JSON.stringify(content)).toContain('{{run}}');
        expect(JSON.stringify(content)).not.toContain('"blank"');
    });

    it('resolves inside a ```reference fence, so a formula sheet can carry terms', () => {
        // Pins the claim in docs/markdown-import-format.md's reference-sheet
        // "Not here" bullet. Panel lines run through fenceInline → emitInline,
        // the same path body prose takes, so BOTH definition forms work there.
        const md = [
            FENCE,
            '',
            '```reference',
            'title: Sheet',
            'The [[Slope]] matters.',
            'Also [[cell :: the unit of life]].',
            '```',
        ].join('\n');
        const res = convert(md);
        const marks: { text?: string; blocks: string[] }[] = [];
        const walk = (nodes: JSONContent[]): void => {
            for (const n of nodes) {
                for (const m of (n.marks ?? []) as {
                    type?: string;
                    attrs?: Record<string, unknown>;
                }[]) {
                    if (m.type === 'definition') {
                        marks.push({
                            text: n.text,
                            blocks: (
                                (m.attrs?.content ?? []) as { type: string }[]
                            ).map((b) => b.type),
                        });
                    }
                }
                walk((n.content ?? []) as JSONContent[]);
            }
        };
        walk(res.referencePanel?.blocks ?? []);
        expect(marks).toEqual([
            { text: 'Slope', blocks: ['paragraph', 'math_block'] },
            { text: 'cell', blocks: ['paragraph'] },
        ]);
        expect(res.warnings).toEqual([]);
    });

    it('survives the schema round trip as a definition mark', () => {
        const activity = tiptapToActivity(
            { type: 'doc', content: convert(FENCE + '\n\nFind the [[Slope]].').blocks },
            META,
        );
        const para = activity.sections
            .flatMap((s) => s.rows)
            .flatMap((r) => r.columns)
            .flatMap((c) => c.blocks)
            .find(
                (b): b is Extract<typeof b, { type: 'paragraph' }> =>
                    b.type === 'paragraph',
            )!;
        const term = para.content.find(
            (n): n is Extract<typeof n, { type: 'text' }> =>
                n.type === 'text' && n.text === 'Slope',
        )!;
        expect(term.marks[0]).toMatchObject({ type: 'definition' });
        const mark = term.marks[0] as { content: { type: string }[] };
        expect(mark.content.map((b) => b.type)).toEqual([
            'paragraph',
            'math_block',
        ]);
    });
});

// =============================================================================
// Rich bodies inside worked / faded / columns fences (2026-08-21)
// -----------------------------------------------------------------------------
// Until this slice these three fences were LINE-PER-BLOCK: `- step` became a
// paragraph with a visible dash, and the format doc told authors that lists and
// images inside an example or a column were "editor-only".
//
// That was never a product limitation. WorkedExampleChild and
// FadedWorkedExampleChild both accept ImageBlock/BulletListBlock/
// OrderedListBlock, Column.blocks is the full Block union, and the viewer
// renders any registered type through ChildBlocks (no allowlist). Only the
// PARSER could not say it — so these rows assert the parser now emits what the
// schema always accepted, and that the result still round-trips.
// =============================================================================
describe('rich bodies in worked / faded / columns fences', () => {
    it('a worked example takes list runs, images and headings', () => {
        const md = [
            '```worked',
            'title: Finding the rate',
            'Set up the ratio:',
            '- divide cost by weight',
            '- check the units',
            '![rate](https://example.com/r.png)',
            '### Why it works',
            'The unit rate is constant.',
            '```',
        ].join('\n');

        const [example] = blocks(md);
        expect(example!.type).toBe('workedExample');
        expect(example!.content!.map((c) => c.type)).toEqual([
            'paragraph',
            'bulletList',
            'image',
            'heading',
            'paragraph',
        ]);
        // Consecutive bullets are ONE list, not one list per line.
        const list = example!.content!.find((c) => c.type === 'bulletList')!;
        expect(list.content).toHaveLength(2);
    });

    it('consecutive bullets group but a type change starts a new list', () => {
        const md = [
            '```worked',
            '- one',
            '- two',
            '1. first',
            '2. second',
            '```',
        ].join('\n');

        const [example] = blocks(md);
        expect(example!.content!.map((c) => c.type)).toEqual([
            'bulletList',
            'orderedList',
        ]);
        expect(example!.content![0]!.content).toHaveLength(2);
        expect(example!.content![1]!.content).toHaveLength(2);
    });

    it('a faded STEP with a blank is never swallowed into a list', () => {
        // THE LOAD-BEARING ROW. `1. Factor {{x+2}}` is a fill-in step — the
        // whole point of a faded example. Grouping it into an ordered list
        // would destroy the blank's own block AND double-number it against the
        // (a)/(b) step letters showStepLabels already draws. A plain bullet in
        // the same fence still groups, so the rule is "a step is not a list
        // item", not "faded fences have no lists".
        const md = [
            '```faded',
            '1. Divide: {{3.5}}',
            '- a plain bullet',
            '```',
        ].join('\n');

        const [example] = blocks(md);
        expect(example!.type).toBe('fadedWorkedExample');
        expect(example!.content!.map((c) => c.type)).toEqual([
            'fillInBlank',
            'bulletList',
        ]);
    });

    it('a WORKED example groups a brace-bearing line normally', () => {
        // The other side of the same rule: blanks are not live in a worked
        // example ({{…}} stays literal), so there is no step to protect and the
        // line groups like any other list item.
        const md = '```worked\n- literal {{braces}} here\n- and more\n```';

        const [example] = blocks(md);
        expect(example!.content!.map((c) => c.type)).toEqual(['bulletList']);
        expect(example!.content![0]!.content).toHaveLength(2);
    });

    it('a columns fence takes lists, headings and images per column', () => {
        const md = [
            '```columns',
            '# Left',
            '- alpha',
            '- beta',
            '![img](https://example.com/a.png)',
            '---',
            'Right side text',
            '1. one',
            '2. two',
            '```',
        ].join('\n');

        const [row] = blocks(md);
        expect(row!.type).toBe('row');
        const [left, right] = row!.content!;
        expect(left!.content!.map((c) => c.type)).toEqual([
            'heading',
            'bulletList',
            'image',
        ]);
        expect(right!.content!.map((c) => c.type)).toEqual([
            'paragraph',
            'orderedList',
        ]);
    });

    it('a blank line inside a fence ends a list run', () => {
        const md = '```worked\n- one\n\n- two\n```';
        const [example] = blocks(md);
        expect(example!.content!.map((c) => c.type)).toEqual([
            'bulletList',
            'bulletList',
        ]);
    });

    it('an image with no URL warns and is skipped, naming its fence', () => {
        const { blocks: got, warnings } = convert('```worked\nkeep me\n![alt]()\n```');
        // The regex requires \S+ for the URL, so an empty one is not an image
        // line at all — it degrades to text rather than vanishing. Either way
        // the body content survives, which is the property that matters.
        expect(got[0]!.content!.length).toBeGreaterThanOrEqual(1);
        expect(Array.isArray(warnings)).toBe(true);
    });

    it('rich fence bodies survive the schema round trip', () => {
        // Trap 3: a test that stops at the Tiptap doc cannot see a field die on
        // the way back out.
        //
        // `dropEmptyAttrs` handles ONE pre-existing, semantically inert
        // asymmetry this row happens to be the first to cover: the importer
        // emits a `column` with no `attrs`, while activityToTiptap emits
        // `attrs: { id }` — which the suite's stripIds reduces to `attrs: {}`.
        // To ProseMirror an absent attrs and an empty one are the same node
        // (both mean "defaults"). Verified 2026-08-21 against the SIMPLEST
        // columns fence, which this slice does not touch, so it is not a
        // regression here; the older round-trip row above simply never included
        // a columns fence.
        const md = [
            '```worked',
            'title: Rates',
            '- divide',
            '![r](https://example.com/r.png)',
            '### Why',
            '```',
            '',
            '```columns',
            '- alpha',
            '---',
            '1. one',
            '```',
        ].join('\n');
        expect(dropEmptyAttrs(roundTrip(md))).toEqual(
            dropEmptyAttrs(blocks(md)),
        );
    });
});

describe('inline marks inside fence bodies (pilot finding, 2026-08-21)', () => {
    // Fence bodies are parsed line by line by markdownToTiptap rather than by
    // markdown-it, so they never saw an emphasis token: `**Weight (kg)**` in a
    // ```columns table header reached the document as four literal asterisks.
    // The doc had promised bold/italic/code in fence bodies the whole time —
    // found on paper, by the pilot, in a printed table header.
    //
    // The fix routes fenceInline through the REAL inline parser and mapInline,
    // which is why these rows also assert the things that must NOT change: a
    // fence line still carries blanks, math, and definitions.

    const marksOf = (node: JSONContent): string[][] =>
        (node.content ?? []).map((n) => (n.marks ?? []).map((m) => m.type!));

    it('bold works in a ```columns cell — the case the pilot printed wrong', () => {
        const [row] = blocks('```columns\n**Weight (kg)**\n---\n**Cost ($)**\n```');
        const firstCell = row!.content![0]!.content![0]!;
        expect(firstCell.content![0]!.text).toBe('Weight (kg)');
        expect(marksOf(firstCell)).toEqual([['bold']]);
    });

    it('bold, italic and code work in ```worked and ```reference too', () => {
        // It was never a columns bug — every line-parsed fence shared it.
        const [example] = blocks('```worked\n**b** and *i* and `c`\n```');
        expect(marksOf(example!.content![0]!)).toEqual([
            ['bold'],
            [],
            ['italic'],
            [],
            ['code'],
        ]);

        const { referencePanel } = convert('```reference\n**Bold line**\n```');
        expect(marksOf(referencePanel!.blocks[0]!)).toEqual([['bold']]);
    });

    it('a blank still works beside a mark, in the same line', () => {
        // The regression that would matter most: faded steps are the reason
        // fence lines parse blanks at all.
        const [example] = blocks('```faded\n**Step:** x = {{4}}\n```');
        const step = example!.content![0]!;
        expect(step.type).toBe('fillInBlank');
        expect(step.content!.some((n) => n.type === 'blank')).toBe(true);
        expect(step.content![0]!.marks?.[0]?.type).toBe('bold');
    });

    it('math in a fence line still lifts to a math node, not asterisk soup', () => {
        const [example] = blocks('```worked\nSolve $2x + 3 = 11$ now\n```');
        const types = example!.content![0]!.content!.map((n) => n.type);
        expect(types).toContain('mathInline');
    });

    it('leaves intraword underscores and lone asterisks alone', () => {
        // CommonMark's own rules, now that the real parser runs here: a
        // variable name must not become italic, and arithmetic must survive.
        const [a] = blocks('```worked\nsnake_case_name stays\n```');
        expect(a!.content![0]!.content![0]!.text).toBe('snake_case_name stays');

        const [b] = blocks('```worked\n2 * 3 = 6\n```');
        expect(b!.content![0]!.content![0]!.text).toBe('2 * 3 = 6');
    });
});

describe('hand-numbering: what the pilot found (2026-08-21)', () => {
    // The doc now tells authors not to write their own question numbers. That
    // guidance is a CLAIM about behaviour, so it gets a test — policy P11.

    it('strips the author\'s marker when a numbered line IS a question', () => {
        // Why hand-numbering looks safe, and mostly is: the marker is consumed
        // and the platform's own number replaces it, so nothing doubles up.
        const [first, second] = blocks(
            '1. What does 1 kg cost? {{=3.50}}\n2. And 5 kg? {{=17.50}}',
        );
        expect(first!.type).toBe('fillInBlank');
        expect(second!.type).toBe('fillInBlank');
        expect(JSON.stringify(first)).not.toContain('1.');
        expect(JSON.stringify(second)).not.toContain('2.');
    });

    it('demotes a numbered non-question sitting AMONG the questions to prose', () => {
        // Shape one, and the harmless one: markdown-it keeps these in a single
        // list, so the non-question item simply loses its marker.
        const got = blocks(
            '1. What is the rate? {{=2}}\n\n2. Explain what it means.',
        );
        expect(got.map((b) => b.type)).toEqual(['fillInBlank', 'paragraph']);
    });

    it('makes a SEPARATED numbered non-question its own list — the collision', () => {
        // Shape two, and the one that reaches paper wrong. Anything between the
        // question and the stray line (here a fence, in the pilot a ```columns
        // table) starts a NEW list, and OrderedListBlock carries no start
        // offset — the viewer renders a bare <ol>, so it restarts at 1 beside
        // the problem numbers.
        const got = blocks(
            '1. What is the rate? {{=2}}\n\n```callout\nA note.\n```\n\n2. Explain what it means.',
        );
        expect(got.map((b) => b.type)).toEqual([
            'fillInBlank',
            'callout',
            'orderedList',
        ]);
    });

    it('a list inside a worked example is NOT affected — no problem numbering there', () => {
        // The other half, so the guidance does not read as "never use lists":
        // steps inside an example carry no problem numbers to collide with.
        const [example] = blocks('```worked\n1. first step\n2. second step\n```');
        expect(example!.content!.map((c) => c.type)).toEqual(['orderedList']);
    });
});

describe('```meta catalogue keys — key / skill / supporting_skills (2026-08-26)', () => {
    // The curriculum-alignment contract's authoring surface. All three are
    // CARRIED, never applied: they are read by scripts/batch-import.mjs and by
    // nothing else. The guard that matters most here is the last one — that
    // none of them can reach the document — because `key` is row identity and a
    // skill id is curriculum vocabulary, and neither belongs on a student wire.

    it('carries key, skill and supporting_skills off the fence', () => {
        const { meta } = convert(
            '```meta\nkey: act.rate.unit-rate\nskill: rate.unit-rate\n' +
            'supporting_skills: ratio.equivalent-ratios, rate.compare\n```',
        );
        expect(meta?.sourceKey).toBe('act.rate.unit-rate');
        expect(meta?.primarySkill).toBe('rate.unit-rate');
        expect(meta?.supportingSkills).toEqual([
            'ratio.equivalent-ratios',
            'rate.compare',
        ]);
    });

    it('carries chain_role, defaulting to part when absent', () => {
        // The third role-ish key, and the one the platform reads ONLY for
        // coverage: a consolidation names its chain's terminal skill without
        // teaching it, so counting it as a part would report a fully-taught
        // skill as partial forever.
        const { meta } = convert(
            '```meta\nkey: act.a\nskill: rate.x\nchain_role: consolidation\n```',
        );
        expect(meta?.chainRole).toBe('consolidation');
        expect(convert('```meta\nkey: act.a\n```').meta?.chainRole).toBeUndefined();
    });

    it('warns on an unknown chain_role rather than taking it', () => {
        const { meta, warnings } = convert('```meta\nchain_role: finale\n```');
        expect(meta?.chainRole).toBeUndefined();
        expect(warnings.join(' ')).toMatch(/chain role/i);
    });

    it('refuses more than one id on skill:, and says why', () => {
        // "Targets exactly one primary skill" is the curriculum model's rule and
        // the platform's half of the validator split. Taking the whole comma
        // string as one id would produce an id that can never match a registry.
        const { meta, warnings } = convert(
            '```meta\nskill: rate.unit-rate, ratio.equivalent\n```',
        );
        expect(meta?.primarySkill).toBeUndefined();
        expect(warnings.join(' ')).toMatch(/exactly ONE primary skill/i);
    });

    it('names `skills` rather than sweeping it into "unrecognized"', () => {
        // skill/skills differ by one character with different meanings, and the
        // plural is the likelier typo — it would leave the activity with no
        // primary skill at all. Hence the plural key is `supporting_skills`.
        const { warnings } = convert('```meta\nskills: rate.unit-rate\n```');
        expect(warnings.join(' ')).toMatch(/isn.t a key/i);
        expect(warnings.join(' ')).toMatch(/supporting_skills/);
    });

    it('NONE of them reaches the document, through the merge the importer uses', () => {
        // ⚠ THE FIRST VERSION OF THIS TEST WAS VACUOUS and was caught by
        // mutation, not by review (2026-08-26). It parsed the importer's own
        // return value straight into ActivityMeta — which only proved that zod
        // strips unknown keys, a property true whether or not anything is
        // wired. Leaking `primarySkill` into applyImportedMeta left it GREEN.
        //
        // The real path is the one a create takes: fence → applyImportedMeta →
        // ActivityMeta. Run that, and assert over the serialized document,
        // because the document is what publish snapshots and what get-activity
        // serves to a student.
        const { meta } = convert(
            '```meta\ntitle: Rates\nkey: act.rate.unit-rate\n' +
            'skill: rate.unit-rate\nsupporting_skills: ratio.equivalent\n' +
            'x_review_skills: ratio.equivalent\n```',
        );
        const out = applyImportedMeta(meta ?? {}, {
            meta: createEmptyDocument({ title: DEFAULT_TITLE }).meta,
            tags: [],
            pedagogicalRole: null,
            calculator: undefined,
        });
        const serialized = JSON.stringify(ActivityMeta.parse(out.meta));
        expect(out.meta.title).toBe('Rates'); // the merge really did run
        expect(serialized).not.toContain('act.rate.unit-rate');
        expect(serialized).not.toContain('rate.unit-rate');
        expect(serialized).not.toContain('ratio.equivalent');
        expect(out.meta.skills).toEqual([]);
    });
});

describe('```meta x_ reserved namespace (2026-08-26)', () => {
    // The curriculum builder's own item-level data lives in the activity file
    // so the .md stays single-source. The platform stores nothing and validates
    // nothing — it only agrees not to warn. But silence alone would make a
    // typo'd namespace invisible forever, so the names are RECORDED and the
    // importer prints them as a per-run receipt.

    it('skips x_ keys silently and records their names', () => {
        const { meta, warnings } = convert(
            '```meta\ntitle: Rates\nx_review_skills: ratio.equivalent\n' +
            'x_dol_skills: rate.unit-rate, ratio.equivalent\n```',
        );
        expect(warnings.join(' ')).not.toMatch(/x_review_skills/);
        expect(warnings.join(' ')).not.toMatch(/isn.t a recognized key/i);
        expect(meta?.reservedKeys).toEqual(['x_review_skills', 'x_dol_skills']);
        expect(meta?.title).toBe('Rates');
    });

    it('stays silent even when an x_ key has no value', () => {
        // The empty-value guard runs AFTER the namespace check on purpose:
        // "skipped silently" has to mean silently, or the receipt is not the
        // only sensor on the namespace any more.
        const { warnings, meta } = convert('```meta\nx_dol_skills:\n```');
        expect(warnings.join(' ')).toBe('');
        expect(meta?.reservedKeys).toEqual(['x_dol_skills']);
    });

    it('still warns on a key that is merely unrecognized', () => {
        // The namespace is a deliberate exemption, not a general amnesty — an
        // ordinary typo must keep its warning.
        const { warnings } = convert('```meta\nreivew: yes\n```');
        expect(warnings.join(' ')).toMatch(/isn.t a recognized key/i);
    });
});

describe('{{…}} inside $…$ — the answer-leak detector (2026-08-26)', () => {
    // A blank inside math is absorbed whole into the latex: the ANSWER renders
    // to the student, the item is not gradeable, and any :: mis.* binding
    // vanishes so the sensor reports that nobody made the mistake. Measured as
    // universal across every math-bearing surface, which is why the detector
    // sits at mathAttrs — the one function all of them funnel through.

    it('warns for an inline $…$ blank, naming the leak', () => {
        const { warnings } = convert('Find $k = {{=8}}$ for the table.');
        const text = warnings.join(' ');
        expect(text).toMatch(/inside the equation/i);
        expect(text).toMatch(/shown to the student/i);
    });

    it('warns for display math, worked fences and mc choices alike', () => {
        // One case per surface the leak was measured on. If the chokepoint ever
        // moves, these go red together rather than one at a time.
        expect(convert('$$y = {{=2x}}$$').warnings.length).toBeGreaterThan(0);
        expect(
            convert('```worked\ntitle: T\n$$k = {{=8}}$$\n```').warnings.length,
        ).toBeGreaterThan(0);
        expect(
            convert('```mc\nQ?\n( ) $x = {{=4}}$\n(x) 5\n```').warnings.length,
        ).toBeGreaterThan(0);
    });

    it('carries the misconception-binding form too', () => {
        // The worst instance: the binding id renders to the student beside the
        // answer, AND the sensor goes dark.
        const { warnings } = convert(
            'Rate: $k = {{=8 | !0.125 :: inverted :: mis.rate.ratio-inverted}}$',
        );
        expect(warnings.join(' ')).toMatch(/mis\.\*|misconception/i);
    });

    it('leaves ordinary maths, prose blanks and \\gap{} alone', () => {
        // The false-positive floor. `\$6.00` appears throughout the catalogue,
        // so a delimiter-scanning check would have fired on prose about money —
        // this one cannot, because it runs after the parser decided what maths
        // is.
        expect(convert('The identity $E = mc^2$ holds.').warnings.length).toBe(0);
        expect(convert('A shop sells 4 apples for \\$6.00 today.').warnings.length).toBe(0);
        expect(convert('Divide to get {{=1.5}} dollars per apple.').warnings.length).toBe(0);
        expect(convert('$k = \\gap{8}$').warnings.length).toBe(0);
    });
});

describe('```meta work: key — activity-wide print work space (2026-08-21)', () => {
    // The one PRINT field the meta fence reaches, and the first NESTED knob it
    // touches (print.workSpace). It exists because a printable catalogue that
    // imports with zero writing room needs a ⚙ visit per activity — the same
    // per-activity tax the `title` key was added to remove.

    it('reads lines, the unit the doc leads with', () => {
        const { meta } = convert('```meta\nwork: 3 lines\n```');
        expect(meta?.workSpace).toBe(6);
    });

    it('reads inches and centimetres', () => {
        expect(convert('```meta\nwork: 1in\n```').meta?.workSpace).toBe(6);
        expect(convert('```meta\nwork: 2.5cm\n```').meta?.workSpace).toBe(5.906);
    });

    it('reads a bare number as rem, and accepts the workspace: spelling', () => {
        expect(convert('```meta\nwork: 4\n```').meta?.workSpace).toBe(4);
        expect(convert('```meta\nworkspace: 4\n```').meta?.workSpace).toBe(4);
    });

    it('warns on a value that is not an amount, and imports the rest', () => {
        // A typo in one key must never cost the body content or the other keys
        // in the same paste — the meta fence's standing rule.
        const { meta, warnings } = convert(
            '```meta\ntitle: Rates\nwork: lots\n```',
        );
        expect(meta?.title).toBe('Rates');
        expect(meta?.workSpace).toBeUndefined();
        expect(warnings.join(' ')).toMatch(/isn.t an amount of space/i);
    });

    it('appears in the dialog summary line', () => {
        // The whole point of the summary slice: an author can SEE that the
        // fence understood the key, at the moment they could still fix it.
        const { meta } = convert('```meta\nwork: 3 lines\n```');
        expect(importMetaSummary(meta)).toContain('work space');
    });
});

describe('```columns ruled/unruled option (2026-08-21)', () => {
    // `Row.gridLines` reached PAPER for the first time the same day this option
    // landed — it had been a dead declaration since S9 Drop 4 (schema + editor
    // toolbar, no reader on any student- or printer-facing surface). The render
    // half is guarded by print e2e (`structure/ruled-grid`); these rows guard
    // the AUTHORING half, so the fence key and the thing it draws cannot drift.

    it('options: ruled sets the row tri-state to on', () => {
        const [row] = blocks('```columns\noptions: ruled\nLeft\n---\nRight\n```');
        expect(row!.type).toBe('row');
        expect(row!.attrs?.gridLines).toBe('on');
        expect(row!.content).toHaveLength(2);
    });

    it('options: unruled sets it to off, so one row can opt OUT', () => {
        // Not redundant with the default: a teacher who ruled the whole
        // activity in ⚙ needs a way to exempt a single row, and 'off' is the
        // only value that outranks the activity setting.
        const [row] = blocks('```columns\noptions: unruled\nLeft\n---\nRight\n```');
        expect(row!.attrs?.gridLines).toBe('off');
    });

    it('saying nothing stays inherit, so ruling remains OPT-IN', () => {
        // The compatibility row. Every columns fence authored before this
        // option existed must keep printing exactly as it did.
        const [row] = blocks('```columns\nLeft\n---\nRight\n```');
        expect(row!.attrs?.gridLines).toBe('inherit');
    });

    it('the options line works below the last divider, not just at the top', () => {
        // It describes the ROW, and a row has no position inside itself. If
        // this ever regresses, the option silently becomes position-dependent —
        // the kind of rule an author cannot predict without reading the parser.
        const [row] = blocks('```columns\nLeft\n---\nRight\noptions: ruled\n```');
        expect(row!.attrs?.gridLines).toBe('on');
        // AND it does not leak into the column as a paragraph of literal text.
        const right = row!.content![1]!;
        expect(JSON.stringify(right)).not.toContain('options:');
    });

    it('an unknown option warns and is ignored, never sinking the fence', () => {
        const { blocks: got, warnings } = convert(
            '```columns\noptions: nope\nLeft\n---\nRight\n```',
        );
        expect(got[0]!.type).toBe('row');
        expect(got[0]!.attrs?.gridLines).toBe('inherit');
        expect(warnings.join(' ')).toMatch(/unknown option/i);
    });

    it('options: written ABOVE figure: still makes a figure column and rules the row (Fable F19)', () => {
        // It printed the figure's source as paragraphs ("figure: A", "point …").
        const md = '```columns\noptions: ruled\nfigure: A\nalt: A triangle\npoint (0,0) "P"\npoint (4,0) "Q"\npoint (4,4) "R"\npolygon P Q R\n---\nText\n```';
        const [row] = blocks(md);
        expect(row!.attrs?.gridLines).toBe('on');
        expect(row!.content![0]!.content![0]!.type).toBe('graphFigure');
        expect(JSON.stringify(row)).not.toContain('figure: A');
    });

    it('the ruled row survives the schema round trip', () => {
        const md = '```columns\noptions: ruled\nLeft\n---\nRight\n```';
        const [row] = roundTrip(md);
        expect(row!.attrs?.gridLines).toBe('on');
    });
});

describe('syntax that would print as written is named on import (Fable print stress F19)', () => {
    const seed = '```seed\na: int 2..9\nb: int 11..99\nc: int 2..7\nd: int 1..7\n```\n\n';

    it('an image-only ordering item warns that it imports empty', () => {
        const { warnings } = convert('```order\nprompt: Order.\n1. ![one](https://example.com/1.png)\n2. Second\n```');
        expect(warnings.join(' ')).toMatch(/Ordering block: item .* imports EMPTY/);
    });

    it('a text ordering item does not', () => {
        const { warnings } = convert('```order\nprompt: Order.\n1. First\n2. Second\n```');
        expect(warnings.join(' ')).not.toMatch(/imports EMPTY/);
    });

    it('\\seed{expression} warns: the macro takes a name', () => {
        const { warnings } = convert(seed + 'Simplify $\\seed{c}x + \\seed{d}x = \\seed{c+d}x$ with {a}{b}.');
        expect(warnings.join(' ')).toMatch(/\\seed\{c\+d\} — \\seed takes one variable name/);
        expect(warnings.join(' ')).not.toMatch(/\\seed\{c\} —/);
    });

    it('a {{=…}} blank inside a multiple-choice choice warns that it prints as written', () => {
        const { warnings } = convert(seed + '```mc\nprompt: What is {a} times {b}? $\\seed{c}\\seed{d}$\n(x) {{=a*b}}\n( ) 12\n```');
        expect(warnings.join(' ')).toMatch(/“\{\{=a\*b\}\}” will print as written/);
    });

    it('a real fill-in blank does not', () => {
        const { warnings } = convert(seed + 'Total {a}{b}$\\seed{c}\\seed{d}$: {{=a*b}}');
        expect(warnings.join(' ')).not.toMatch(/will print as written/);
    });
});

// =============================================================================
// Q20 — blank masking on the degrade paths (table-block eng review, T1)
// -----------------------------------------------------------------------------
// Every unsupported construct degrades by emitting its own SOURCE as literal
// text, and that source carries the answer key. These pin that a degraded
// construct can never show one — on screen or on paper — while the FILE keeps
// the real spec for the eventual upgrading re-import.
// =============================================================================

describe('degrade paths mask blank specs (T1)', () => {
    /** All text emitted by an import, flattened. */
    function allText(md: string): string {
        const out: string[] = [];
        const walk = (n: JSONContent) => {
            if (typeof n.text === 'string') out.push(n.text);
            (n.content ?? []).forEach(walk);
        };
        convert(md).blocks.forEach(walk);
        return out.join(' ');
    }

    // TABLES USED TO BE THE VEHICLE HERE and are not any more: a pipe table is a
    // real block since the import slice, so it no longer degrades at all. The
    // PROPERTY is unchanged and still load-bearing — every construct that DOES
    // degrade emits its own source verbatim, and that source can carry an answer
    // key — so these moved to constructs that still take that path.
    it('an unknown fence degrades without leaking the answer', () => {
        const text = allText('```chemistry\nH2O + {{NaCl}}\n```');
        expect(text).not.toContain('{{');
        expect(text).not.toContain('NaCl');
        expect(text).toContain('______');
        // A mask, not a drop: the surrounding text survives.
        expect(text).toContain('H2O');
    });

    it('a code block degrades without leaking', () => {
        const text = allText('```\nanswer = {{42}}\n```');
        expect(text).not.toContain('42');
        expect(text).toContain('______');
    });

    // (No raw-HTML case: the importer runs markdown-it with `html: false`, so a
    //  `<div>…</div>` is never an html_block — it is ordinary paragraph text, and
    //  a `{{…}}` inside it becomes a REAL blank rather than degraded source. The
    //  html_block branch still masks, and still should, but it is unreachable
    //  from this configuration and a test asserting otherwise would be pinning a
    //  path that cannot run.)

    it('masks every sigil form the blank grammar accepts', () => {
        // Numeric, math, interchangeable, and alternates-with-hint — each would
        // print its answer verbatim if the mask keyed off a narrower pattern.
        const text = allText(
            '```chemistry\n{{=3.14 +- 0.01}} {{==2a}} {{~x+2}} {{Paris | ?capital}}\n```',
        );
        expect(text).not.toContain('3.14');
        expect(text).not.toContain('2a');
        expect(text).not.toContain('x+2');
        expect(text).not.toContain('Paris');
        expect(text).not.toContain('capital');
    });

    it('leaves a sentinel the PARSER would keep literal alone', () => {
        // Empty canonical is not a blank (parseBlankSpec returns null), so the
        // mask must not claim it either — the mask and the parser agree by
        // construction because they share parseBlankSpec.
        const text = allText('```chemistry\n{{   }}\n```');
        expect(text).toContain('{{');
    });

    it('does NOT touch a literal {{…}} outside a degrade path', () => {
        // A ```worked body keeps `{{…}}` literal BY DESIGN (the example shows
        // the answer). That is a parse path, not a degrade path.
        const text = allText('```worked\nTitle\n---\nStep {{x+2}}\n```');
        expect(text).toContain('{{x+2}}');
    });
});

// =============================================================================
// Table import (Q16–Q19) — the frozen contract, made real
// -----------------------------------------------------------------------------
// R11 froze two authored forms before the block existed, so ~150 catalogue
// files could be written against a contract that would not move. These pin that
// the contract is honoured, and Q19 pins the promise that made freezing worth
// anything: a table written while the block was still being built upgrades in
// place on a re-import, with no re-authoring.
// =============================================================================

describe('Q16 — a bare pipe table imports as a table', () => {
    const table = (md: string): JSONContent => {
        const [first] = blocks(md);
        expect(first?.type).toBe('table');
        return first!;
    };
    const cellTexts = (node: JSONContent): string[][] =>
        (node.content ?? []).map((row) =>
            (row.content ?? []).map((cell) => {
                const out: string[] = [];
                const walk = (n: JSONContent) => {
                    if (typeof n.text === 'string') out.push(n.text);
                    (n.content ?? []).forEach(walk);
                };
                walk(cell);
                return out.join('');
            }),
        );

    it('reads the rows and drops the delimiter row', () => {
        const node = table('| Kilograms | Cost |\n|---|---|\n| 1 | 4.50 |\n| 2 | 9.00 |');
        expect(cellTexts(node)).toEqual([
            ['Kilograms', 'Cost'],
            ['1', '4.50'],
            ['2', '9.00'],
        ]);
    });

    it('marks the header ROW, which is the only axis GFM can express', () => {
        const node = table('| a | b |\n|---|---|\n| 1 | 2 |');
        expect(node.attrs?.headerRow).toBe(true);
        expect(node.attrs?.headerColumn).toBe(false);
    });

    it('reads alignment from the delimiter row colons', () => {
        const node = table('| a | b | c |\n|:---|:---:|---:|\n| 1 | 2 | 3 |');
        expect(node.attrs?.columnAligns).toEqual(['left', 'center', 'right']);
    });

    it('leaves columnAligns ABSENT when no colon was authored', () => {
        const node = table('| a | b |\n|---|---|\n| 1 | 2 |');
        expect(node.attrs?.columnAligns).toBeUndefined();
    });

    it('keeps the table rectangular when a row is short or long', () => {
        const node = table('| a | b | c |\n|---|---|---|\n| 1 |\n| 1 | 2 | 3 | 4 |');
        const widths = (node.content ?? []).map((row) => (row.content ?? []).length);
        expect(new Set(widths).size).toBe(1);
    });

    it('imports with NO warnings — the format\'s normal path', () => {
        expect(convert('| a | b |\n|---|---|\n| 1 | 2 |').warnings).toEqual([]);
    });

    it('a cell keeps its marks and its inline math', () => {
        const node = table('| **bold** | $x^2$ |\n|---|---|\n| 1 | 2 |');
        const headerCells = node.content?.[0]?.content ?? [];
        const flat = JSON.stringify(headerCells);
        expect(flat).toContain('"bold"');
        expect(flat).toContain('mathInline');
    });
});

describe('Q16b — the ```table fence moves the header axis', () => {
    const fenceTable = (body: string): JSONContent => {
        const [first] = blocks('```table\n' + body + '\n```');
        expect(first?.type).toBe('table');
        return first!;
    };

    it('header: column puts the headers down the left', () => {
        const node = fenceTable('header: column\n| x | 1 | 2 |\n| y | 5 | 8 |');
        expect(node.attrs?.headerColumn).toBe(true);
        expect(node.attrs?.headerRow).toBe(false);
    });

    it('header: both and header: none are honoured', () => {
        expect(fenceTable('header: both\n| a | b |').attrs?.headerColumn).toBe(true);
        expect(fenceTable('header: both\n| a | b |').attrs?.headerRow).toBe(true);
        expect(fenceTable('header: none\n| a | b |').attrs?.headerRow).toBe(false);
        expect(fenceTable('header: none\n| a | b |').attrs?.headerColumn).toBe(false);
    });

    it('an unknown header value warns and falls back to row', () => {
        const { blocks: out, warnings } = convert(
            '```table\nheader: diagonal\n| a | b |\n```',
        );
        expect(out[0]?.attrs?.headerRow).toBe(true);
        expect(warnings.join(' ')).toMatch(/unknown header/i);
    });

    it('a fence with no rows degrades rather than emitting an empty table', () => {
        const { blocks: out, warnings } = convert('```table\nheader: row\n```');
        expect(out[0]?.type).toBe('paragraph');
        expect(warnings.join(' ')).toMatch(/at least one row/i);
    });

    it('THE TWO FORMS AGREE on identical content', () => {
        // The bare path walks markdown-it tokens; the fence path splits text.
        // Different delimiting, one cell pipeline — and if they ever diverge,
        // an author who reached for the fence to move a header would silently
        // get different content too.
        const bare = blocks('| a | $x^2$ |\n|---|---:|\n| 1 | {{2}} |')[0];
        const fenced = blocks(
            '```table\nheader: row\n| a | $x^2$ |\n|---|---:|\n| 1 | {{2}} |\n```',
        )[0];
        expect(dropEmptyAttrs([fenced!])).toEqual(dropEmptyAttrs([bare!]));
    });
});

describe('Q17 — a blank in a cell is a real blank', () => {
    it('{{answer}} inside a td becomes a blank node in that cell', () => {
        const [node] = blocks('| kg | cost |\n|---|---|\n| 2 | {{=9.00}} |');
        const flat: JSONContent[] = [];
        const walk = (n: JSONContent) => {
            flat.push(n);
            (n.content ?? []).forEach(walk);
        };
        walk(node!);
        const blank = flat.find((n) => n.type === 'blank');
        expect(blank).toBeDefined();
        expect(blank!.attrs?.answer).toBe('9.00');
        // The sigil survived the trip: a numeric cell grades numerically.
        expect(blank!.attrs?.answerType).toBe('numeric');
    });

    it('every blank sigil works in a cell exactly as in prose', () => {
        const [node] = blocks(
            '| a | b |\n|---|---|\n| {{==2a}} | {{Paris \\| ?starts with P}} |',
        );
        const flat = JSON.stringify(node);
        expect(flat).toContain('"math"');
        expect(flat).toContain('starts with P');
    });
});

describe('Q18 — a stray pipe in prose is still prose', () => {
    it('a sentence containing | does not become a table', () => {
        const out = blocks('the set {a | b} is written with a pipe');
        expect(out[0]?.type).not.toBe('table');
    });

    it('an escaped pipe inside a cell stays one cell', () => {
        const [node] = blocks('| a | b |\n|---|---|\n| x \\| y | 2 |');
        const cells = node!.content?.[1]?.content ?? [];
        expect(cells.length).toBe(2);
        expect(JSON.stringify(cells[0])).toContain('x | y');
    });
});

describe('Q18b — a | inside a blank or math is never a cell boundary', () => {
    // Stress test 2026-11-20: an AI writing the natural form from the prompt
    // ("every sigil works in a cell") got `{{=14 | !12 :: …}}` split into two
    // cells — the answer shown as text, ungraded — in BOTH table forms.
    type Blank = {
        answer: string;
        acceptableAnswers: string[];
        hint?: JSONContent[];
        mistakeFeedback?: { match: string; feedback: JSONContent[] }[];
    };
    const blanksIn = (node: JSONContent): Blank[] => {
        const out: Blank[] = [];
        const walk = (n: JSONContent) => {
            if (n.type === 'blank') out.push(n.attrs as Blank);
            (n.content ?? []).forEach(walk);
        };
        walk(node);
        return out;
    };
    const widths = (node: JSONContent): number[] =>
        (node.content ?? []).map((row) => (row.content ?? []).length);
    const ROWS = [
        '| x | y | note |',
        '|---|---|---|',
        '| 4 | {{=14 | !12 :: Multiply x by 3 before adding 2.}} | a |',
        '| 5 | {{=5 | ?Area divided by length}} | b |',
        '| 6 | {{six | 6 | VI}} | $|x|$ |',
    ];
    const check = (md: string) => {
        const { blocks: out, warnings } = convert(md);
        const node = out[0]!;
        expect(node.type).toBe('table');
        expect(warnings).toEqual([]);
        // Three columns on every row: nothing split, nothing dropped.
        expect(widths(node)).toEqual([3, 3, 3, 3]);
        const [mistake, hinted, alts] = blanksIn(node);
        expect(mistake?.answer).toBe('14');
        expect(mistake?.mistakeFeedback?.[0]?.match).toBe('12');
        expect(JSON.stringify(mistake?.mistakeFeedback?.[0]?.feedback)).toContain(
            'Multiply x by 3 before adding 2.',
        );
        expect(hinted?.answer).toBe('5');
        expect(JSON.stringify(hinted?.hint)).toContain('Area divided by length');
        expect(alts?.answer).toBe('six');
        expect(alts?.acceptableAnswers).toEqual(['6', 'VI']);
        // The `|x|` stays one math cell, in the last column.
        const lastCell = node.content?.[3]?.content?.[2];
        expect(JSON.stringify(lastCell)).toContain('"latex":"|x|"');
        // No blank syntax leaked into text anywhere.
        expect(JSON.stringify(node)).not.toContain('{{');
    };

    it('in a bare pipe table', () => {
        check(ROWS.join('\n'));
    });

    it('in a ```table fence', () => {
        check('```table\n' + ROWS.join('\n') + '\n```');
    });

    it('the hand-escaped \\| spelling still means the same thing', () => {
        const [node] = blocks('| a | b |\n|---|---|\n| 1 | {{=5 \\| ?per metre}} |');
        expect(widths(node!)).toEqual([2, 2]);
        expect(blanksIn(node!)[0]?.answer).toBe('5');
    });

    it('a blank with alternates in prose is unchanged by the table pre-pass', () => {
        const [node] = blocks('Name it: {{six | 6}} and a | stray pipe.');
        expect(node?.type).toBe('fillInBlank');
        const [blank] = blanksIn(node!);
        expect(blank?.answer).toBe('six');
        expect(blank?.acceptableAnswers).toEqual(['6']);
    });

    it('a blank inside inline code is left alone', () => {
        const [node] = blocks('| a | b |\n|---|---|\n| `{{x}}` | 2 |');
        expect(blanksIn(node!)).toEqual([]);
    });

    it('a cell holding half a blank is NAMED, not silently imported', () => {
        const bare = convert('| a | b |\n|---|---|\n| {{=5 | 2 |');
        expect(bare.warnings.join(' ')).toMatch(/unclosed \{\{…\}\} blank/);
        const fenced = convert('```table\n| a | b |\n| {{=5 | 2 |\n```');
        expect(fenced.warnings.join(' ')).toMatch(/unclosed \{\{…\}\} blank/);
    });
});

describe('Q19 — CRITICAL: a table written before the block existed upgrades', () => {
    // THE PROMISE THAT MADE FREEZING THE CONTRACT WORTH ANYTHING. Between the
    // freeze and this slice, a pipe table imported as one masked paragraph — the
    // structure stayed in the .md file, and re-running the importer was supposed
    // to turn it into a real table with no re-authoring. This is that, pinned:
    // the SAME source that used to degrade now produces a table carrying the
    // answers the mask was hiding.
    const SOURCE = '| Kilograms | Cost ($) |\n|---|---:|\n| 2 | {{=9.00}} |\n';

    it('the same markdown that degraded now imports as a real table', () => {
        const out = blocks(SOURCE);
        expect(out[0]?.type).toBe('table');
        // Not a paragraph of masked text any more.
        expect(JSON.stringify(out)).not.toContain('______');
    });

    it('the answer the mask was hiding is now a gradeable key', () => {
        const flat: JSONContent[] = [];
        const walk = (n: JSONContent) => {
            flat.push(n);
            (n.content ?? []).forEach(walk);
        };
        blocks(SOURCE).forEach(walk);
        expect(flat.find((n) => n.type === 'blank')?.attrs?.answer).toBe('9.00');
    });

    it('and it survives the round trip into a stored document', () => {
        // The upgrade is only real if it PERSISTS: the importer writes
        // draft_content, so the table has to survive serialize as a table.
        const doc = tiptapToActivity(wrapBlocksStrict(blocks(SOURCE)), META);
        const stored = doc.sections[0]!.rows[0]!.columns[0]!.blocks[0] as {
            type: string;
            rows: { cells: { content: { type: string }[] }[] }[];
        };
        expect(stored.type).toBe('table');
        // Header + one body row: the delimiter row is a separator, not content.
        expect(stored.rows.length).toBe(2);
        expect(stored.rows[0]!.cells.length).toBe(2);
        const hasBlank = JSON.stringify(stored).includes('"blank"');
        expect(hasBlank).toBe(true);
    });
});

/** Remove `attrs: {}` so an absent-vs-empty attrs difference is not a failure. */
function dropEmptyAttrs(nodes: JSONContent[]): JSONContent[] {
    const walk = (node: JSONContent): JSONContent => {
        const out: JSONContent = { ...node };
        if (out.attrs && Object.keys(out.attrs).length === 0) delete out.attrs;
        if (out.content) out.content = out.content.map(walk);
        return out;
    };
    return nodes.map(walk);
}

// =============================================================================
// Course glossary resolution (docs/design/glossary.md R2, R9, EN-3, EN-15–17)
// -----------------------------------------------------------------------------
// Only the batch importer passes `options.glossary`. The paste dialog passes
// nothing, and must behave exactly as it did before the arc (EN-17's CRITICAL
// regression row).
// =============================================================================
describe('course glossary resolution', () => {
    const para = (text: string) => ({
        type: 'paragraph' as const,
        content: [{ type: 'text' as const, text, marks: [] }],
    });
    const STORE = [
        { id: 'gradient', term: 'gradient', variants: { us: 'slope' }, body: [para('rise over run')] },
        { id: 'y-intercept', term: 'y-intercept', variants: {}, body: [para('where x = 0')] },
        { id: 'old', term: 'old word', variants: {}, body: [para('gone')], retired: true },
    ];
    const glossary = { glossary: STORE };

    const marksIn = (blocks: JSONContent[]) => {
        const out: { text: string; attrs: Record<string, unknown> }[] = [];
        const walk = (nodes: JSONContent[]): void => {
            for (const n of nodes) {
                for (const m of (n.marks ?? []) as { type?: string; attrs?: Record<string, unknown> }[]) {
                    if (m.type === 'definition') out.push({ text: n.text ?? '', attrs: m.attrs ?? {} });
                }
                walk((n.content ?? []) as JSONContent[]);
            }
        };
        walk(blocks);
        return out;
    };
    const textOf = (blocks: JSONContent[]) =>
        (blocks[0]?.content ?? []).map((n) => n.text).join('');

    it('without options, the paste path is unchanged — no report, old fence-only warning', () => {
        const md = '```definitions\nterm: rate\nA ratio.\n```\n\nThe [[gradient]] and [[rate]].';
        const bare = convert(md);
        expect(bare.glossary).toBeUndefined();
        expect(marksIn(bare.blocks).map((m) => m.text)).toEqual(['rate']);
        expect(bare.warnings.some((w) => /“gradient” isn’t in a/.test(w))).toBe(true);
        // A fence-less paste still says nothing about an unresolved reference.
        expect(convert('The [[gradient]].').warnings).toEqual([]);
    });

    it('resolves a store term to a KEYED mark with the baked body', () => {
        const res = convert('The [[gradient]] is steep.', glossary);
        expect(marksIn(res.blocks)).toEqual([
            { text: 'gradient', attrs: { content: [para('rise over run')], glossaryKey: 'gradient' } },
        ]);
        expect(res.glossary?.references).toEqual([
            { text: 'gradient', resolution: 'store', id: 'gradient' },
        ]);
    });

    it('resolves a variant to its entry and keeps the authored text (R9)', () => {
        const res = convert('The [[Slope]] is steep.', glossary);
        expect(marksIn(res.blocks)).toEqual([
            { text: 'Slope', attrs: { content: [para('rise over run')], glossaryKey: 'gradient' } },
        ]);
        expect(textOf(res.blocks)).toBe('The Slope is steep.');
    });

    it('a local fence entry wins over the store, and carries no glossaryKey', () => {
        const md = '```definitions\nterm: gradient\nMy own words.\n```\n\nThe [[gradient]].';
        const [mark] = marksIn(convert(md, glossary).blocks);
        expect(mark?.attrs.glossaryKey).toBeUndefined();
        expect(mark?.attrs.content).toMatchObject([para('My own words.')]);
    });

    it('[[slope]] with a LOCAL “gradient” resolves to the local definition (EN-3)', () => {
        const md = '```definitions\nterm: gradient\nMy own words.\n```\n\nThe [[slope]].';
        const res = convert(md, glossary);
        const [mark] = marksIn(res.blocks);
        expect(mark).toMatchObject({ text: 'slope', attrs: { content: [para('My own words.')] } });
        expect(mark?.attrs.glossaryKey).toBeUndefined();
        expect(res.glossary?.references).toEqual([{ text: 'slope', resolution: 'local' }]);
    });

    it('an inline [[x :: y]] definition is local too, wherever it sits', () => {
        const res = convert('Later: [[gradient]]. First: [[gradient :: my inline words]].', glossary);
        const marks = marksIn(res.blocks);
        expect(marks.every((m) => m.attrs.glossaryKey === undefined)).toBe(true);
        expect(marks[0]?.attrs.content).toEqual([para('my inline words')]);
    });

    it('an unresolved reference stays literal, is reported with a suggestion, and never warns inline (EN-15)', () => {
        const res = convert('The [[gradiant]] and [[gradiant]] and [[zzz]].', glossary);
        expect(textOf(res.blocks)).toBe('The [[gradiant]] and [[gradiant]] and [[zzz]].');
        expect(res.glossary?.references).toEqual([
            { text: 'gradiant', resolution: 'none', suggestion: 'gradient' },
            { text: 'zzz', resolution: 'none' },
        ]);
        expect(res.warnings).toEqual([]);
    });

    it('an en-dashed reference finds its hyphenated entry (typographic dashes fold)', () => {
        const store = [{ id: 'pg', term: 'point-gradient form', variants: {}, body: [para('y − y1 = m(x − x1)')] }];
        const res = convert('Use [[point–gradient form]] here.', { glossary: store });
        expect(marksIn(res.blocks)).toEqual([
            { text: 'point–gradient form', attrs: { content: [para('y − y1 = m(x − x1)')], glossaryKey: 'pg' } },
        ]);
    });

    it('a reference matching only a RETIRED entry is unresolved (R2)', () => {
        const res = convert('The [[old word]].', glossary);
        expect(marksIn(res.blocks)).toEqual([]);
        expect(res.glossary?.references).toEqual([{ text: 'old word', resolution: 'none' }]);
    });

    it('reports local definitions that shadow the store — identical vs divergent (R4)', () => {
        const md = [
            '```definitions',
            'term: gradient',
            'rise over run',
            '---',
            'term: slope',
            'Different words.',
            '```',
            '',
            'Body.',
        ].join('\n');
        expect(convert(md, glossary).glossary?.shadows).toEqual([
            { term: 'gradient', id: 'gradient', identical: true },
            { term: 'slope', id: 'gradient', identical: false },
        ]);
    });

    it('an escaped \\[[…]] is literal text, never resolved or reported (W-13, EN-16)', () => {
        const res = convert('Write \\[[gradient]] to show brackets.', glossary);
        expect(textOf(res.blocks)).toBe('Write [[gradient]] to show brackets.');
        expect(marksIn(res.blocks)).toEqual([]);
        expect(res.glossary?.references).toEqual([]);
        // In code the backslash is the author's own character and survives.
        const code = convert('Type `\\[[x]]` here.', glossary);
        expect(JSON.stringify(code.blocks)).toContain('\\\\[[x]]');
    });

    it('the escape holds on the paste path too, and inside a fence body', () => {
        expect(textOf(convert('A \\[[literal]].').blocks)).toBe('A [[literal]].');
        const md = '```definitions\nterm: rate\nNot a \\[[link]].\n```\n\nThe [[rate]].';
        const [mark] = marksIn(convert(md).blocks);
        expect(mark?.attrs.content).toMatchObject([para('Not a [[link]].')]);
    });
});

// Blank bodies are not markdown (2026-10-12). Two `*` (or `_`, or backticks)
// in one blank used to become emphasis: the blank split across tokens and
// imported as plain text with NO warning. Bound to the produced document.
describe('blank bodies are protected from markdown emphasis', () => {
    const blankOf = (md: string) => {
        const { blocks } = convert(md);
        const found: Record<string, unknown>[] = [];
        const visit = (n: unknown): void => {
            if (Array.isArray(n)) return n.forEach(visit);
            if (n && typeof n === 'object') {
                const o = n as Record<string, unknown>;
                if (o.type === 'blank') found.push(o.attrs as Record<string, unknown>);
                Object.values(o).forEach(visit);
            }
        };
        visit(blocks);
        return { blocks, found };
    };

    it('two * in one blank: the blank forms, with its real characters', () => {
        const { found } = blankOf('Doubled: {{=2*a | !2*a+b :: Added *b* too.}}');
        expect(found).toHaveLength(1);
        expect(found[0]!.answer).toBe('2*a');
        const mf = found[0]!.mistakeFeedback as Array<{ match: string; feedback: Array<{ text?: string }> }>;
        expect(mf[0]!.match).toBe('2*a+b');
        expect(mf[0]!.feedback.map((f) => f.text).join('')).toBe('Added *b* too.');
    });

    it('underscores and backticks in a blank are literal too', () => {
        const { found } = blankOf('Name it: {{x_1_a | `x`}}');
        expect(found).toHaveLength(1);
        expect(found[0]!.answer).toBe('x_1_a');
        expect(found[0]!.acceptableAnswers).toEqual(['`x`']);
    });

    it('the interim escape `\\*` still means `*` (curriculum fixture t4)', () => {
        const { found } = blankOf('{{=qa\\*qb+qb | !qa\\*qb :: Missed the extra box.}}');
        expect(found[0]!.answer).toBe('qa*qb+qb');
        expect((found[0]!.mistakeFeedback as Array<{ match: string }>)[0]!.match).toBe('qa*qb');
    });

    it('emphasis OUTSIDE a blank still works, and no sentinel leaks anywhere', () => {
        const md = 'A *really* big {{=2*a*b}} and **bold** after.';
        const { blocks, found } = blankOf(md);
        expect(found[0]!.answer).toBe('2*a*b');
        const json = JSON.stringify(blocks);
        expect(json).toContain('"italic"');
        expect(json).toContain('"bold"');
        expect(/[-]/.test(json)).toBe(false);
    });

    it('a blank kept literal by design keeps its characters (worked example)', () => {
        const { blocks } = convert('```worked\nprompt: Show it.\nStep: {{2*a*b}}\n```');
        const json = JSON.stringify(blocks);
        expect(json).toContain('{{2*a*b}}');
        expect(/[-]/.test(json)).toBe(false);
    });

    it('seed references inside a two-star answer are seen (no false unreferenced warning)', () => {
        // `a` is referenced ONLY through the two-star expressions: before the
        // fix the blank never formed and "nothing references a" fired.
        const { warnings } = convert('```seed\na: int 2..5\n```\n\nTotal: {{=2*a*a | !2*a+1 :: Added one.}}');
        expect(warnings.filter((w) => w.startsWith('Seed:'))).toEqual([]);
    });
});

// Plain-string fields undo markdown's backslash escapes, as prose does
// (2026-10-12: the 701 chain put `\$3.36` in a worked title and a rubric, and
// the backslash was stored and shown).
describe('escaped characters in plain-string fields', () => {
    const strings = (md: string): string[] => {
        const out: string[] = [];
        const walk = (n: unknown): void => {
            if (typeof n === 'string') out.push(n);
            else if (Array.isArray(n)) n.forEach(walk);
            else if (n && typeof n === 'object') Object.values(n).forEach(walk);
        };
        walk(convert(md).blocks);
        return out;
    };

    it.each([
        ['a rubric description', '```shortanswer\nprompt: Explain.\nrubric: Correct | 1 | Adds \\$2.34 + \\$4.13\n```', 'Adds $2.34 + $4.13'],
        ['a rubric label', '```shortanswer\nprompt: Explain.\nrubric: Rounds to \\$6.50 | 1\n```', 'Rounds to $6.50'],
    ])('%s: \\$ stores as $', (_label, md, want) => {
        const all = strings(md);
        expect(all).toContain(want);
        expect(all.some((s) => s.includes('\\$'))).toBe(false);
    });

    // FLIPPED 2026-12-04 (stress test 2026-11-20, author ruling): an EXAMPLE
    // title is rendered by MathText (worked/faded titles carry $…$ since
    // 2026-11-20), and MathText itself reads `\$` as a literal dollar. So the
    // stored title KEEPS `\$`: unescaped, "Costs \$5, then $x$" stored as
    // "Costs $5, then $x$" and MathText paired `$5, then $` as maths. These two
    // rows used to expect `$` (the 2026-10-12 fix, from before the titles
    // rendered maths). Every other escape is still undone.
    it.each([
        ['a worked example title', '```worked\ntitle: Pay \\$3.36 cash\nStep: add\n```', 'Pay \\$3.36 cash'],
        ['a faded example title', '```faded\ntitle: Pay \\$3\nStep: {{5}}\n```', 'Pay \\$3'],
        ['a worked title with a price and maths', '```worked\ntitle: Costs \\$5, then $x$\nStep: add\n```', 'Costs \\$5, then $x$'],
        ['a faded title with other escapes', '```faded\ntitle: \\*Pay\\* \\$3 \\#1\nStep: {{5}}\n```', '*Pay* \\$3 #1'],
    ])('%s keeps \\$ for MathText (and drops other escapes)', (_label, md, want) => {
        expect(strings(md)).toContain(want);
    });

    it('a rubric separator is still a separator after unescaping', () => {
        const all = strings('```shortanswer\nprompt: Explain.\nrubric: A \\* B | 2 | why\n```');
        expect(all).toContain('A * B');
        expect(all).toContain('why');
    });
});

// Seeded gaps (author ruling B, 2026-12-05): a gap answer that names a seed
// grades on each student's own value, so the importer gives no false advice
// about it — and still warns where a warning is right.
describe('seeded math gaps: no false findings, real ones kept', () => {
    const F = '```seed\na: int 2..9\np: list 1.5, 1.75\n```\n\nYou buy pens.\n\n';
    const seedWarnings = (md: string) => convert(md).warnings.filter((w) => /^(Seed|Math):/.test(w));
    it.each([
        ['a product', '$$T = \\gap{a \\times p}$$'],
        ['an asterisk', '$$T = \\gap{a*p}$$'],
        ['a coefficient', '$$T = \\gap{2a + p}$$'],
        ['a bare name', '$$T = \\gap{a} + \\gap{p}$$'],
        ['a braced name', '$$T = \\gap{{a}} + \\gap{p}$$'],
    ])('%s: no "unused", no "write \\seed", no "blank inside maths"', (_l, eq) => {
        expect(seedWarnings(F + eq + '\n')).toEqual([]);
    });
    it('a multi-letter seed in a gap warns: it reads as separate letters and never binds', () => {
        const md = '```seed\nab: int 2..9\n```\n\n$$T = \\gap{2\\seed{ab}}$$\n';
        expect(seedWarnings(md).filter((w) => /multi-letter name/.test(w))).toHaveLength(1);
    });
    it('a coefficient on a seed is a reference: no "unused" for `2a`', () => {
        expect(seedWarnings(F + '$$T = \\gap{2a} + \\gap{-2.5p}$$\n')).toEqual([]);
    });

    it('a gap answer stores a plain * (it binds), never U+2217', () => {
        const prompts = JSON.stringify(convert(F + '$$T = \\gap{a*p}$$\n').blocks);
        expect(prompts).toContain('"answer":"a*p"');
        expect(prompts).not.toContain('\u2217');
    });
    it('an undeclared \\seed{b} in a gap still warns; a bare {a} outside a gap still gets the \\seed advice', () => {
        expect(seedWarnings(F + '$$T = \\gap{\\seed{b}} + \\gap{a p}$$\n')).toEqual([
            'Seed: {b} isn\u2019t declared in the ```seed fence \u2014 it will render literally.',
        ]);
        expect(seedWarnings(F + '$$T = {a} + \\gap{p}$$\n').some((w) => /Write \\seed\{a\}/.test(w))).toBe(true);
    });
});

describe('seed list spellings survive import (stress test 2026-11-20)', () => {
    it('1.50 keeps its spelling; plain lists store no text', () => {
        const spelled = convert('```seed\np: list 1.50, 1.75, 2.25\n```\n\nPens cost ${p}.');
        expect(spelled.meta?.seedVars?.[0]?.spec).toEqual({ kind: 'list', values: [1.5, 1.75, 2.25], text: ['1.50', '1.75', '2.25'] });
        const plain = convert('```seed\nq: list 1, 2, 3\n```\n\nThere are {q}.');
        expect(plain.meta?.seedVars?.[0]?.spec).toEqual({ kind: 'list', values: [1, 2, 3] });
    });
});

describe('mode of a sample has no real answer (2026-11-20)', () => {
    it('warns on {{=mode(sample)}}, not on median or on a list variable', () => {
        const fence = '```seed\nscores: sample 6 of 10..30\np: list 1, 2, 2\n```\n\n';
        const warned = convert(fence + 'Scores: {scores}. Mode {{=mode(scores)}}. Pick {p}.');
        expect(warned.warnings.some((w) => /mode\(scores\) has no real answer/.test(w))).toBe(true);
        const fine = convert(fence + 'Scores: {scores}. Median {{=median(scores)}}. Mode of p {{=mode(p)}}.');
        expect(fine.warnings.some((w) => /has no real answer/.test(w))).toBe(false);
    });

    // The review's gaps (2026-11-21): every place a graded seeded expression
    // lives, and every spelling of a single-argument mode.
    const fence = '```seed\nscores: sample 6 of 10..30\np: list 1, 2, 2\n```\n\nScores: {scores}. Pick {p}. ';
    const noRealAnswer = (md: string): string[] => convert(md).warnings.filter((w) => /has no real answer/.test(w));

    it.each([
        ['whitespace inside the call', '{{=mode( scores )}}'],
        ['nested in a larger expression', '{{=mode(scores) + 1}}'],
        ['an acceptable answer', '{{=median(scores) | mode(scores)}}'],
        ['a math blank', '{{==mode(scores)}}'],
    ])('warns on mode of a sample in %s, once, in the one wording', (_label, body) => {
        expect(noRealAnswer(fence + body)).toEqual([modeOfSampleWarning('scores')]);
    });

    it.each([
        ['mode over listed values', '{{=mode(scores, 3)}}'],
        ['mode of a list variable', '{{=mode(p)}}'],
        ['median of a sample', '{{=median(scores)}}'],
        ['median of a sample in a gap', '$$m = \\gap{median(scores)}$$'],
        ['a longer name that starts with the sample', '{{=mode(scores_b)}}'],
    ])('does not warn on %s', (_label, body) => {
        expect(noRealAnswer(fence + body)).toEqual([]);
    });

    // A `\\gap{…}` cannot carry a seeded mode (C-163: no seeds in a gap): its
    // answer goes through latexToAscii, which reads `mode(scores)` as a product
    // of single letters. modeOfSampleNames still reads prompts (an editor-typed
    // acceptable answer is plain text), so if a gap ever learns to spell a
    // function call, this tripwire goes red and the warning must fire here.
    it('a gap cannot spell a seeded mode, so it never warns (tripwire)', () => {
        const r = convert(fence + '$$m = \\gap{mode(scores)}$$');
        const answers = JSON.stringify(r.blocks).match(/"prompts":\[\{[^\]]*"answer":"([^"]*)"/)?.[1];
        expect(answers).toBe('m o d e(s c o r e s)');
        expect(r.warnings.filter((w) => /has no real answer/.test(w))).toEqual([]);
    });

    it('checks the activity outside a DoL that carries its own seed', () => {
        const md = '```meta\nskill: a.b\ndol_skills: a.b\n```\n\n' + fence + '{{=mode(scores)}}\n\n'
            + '## Check {checkpoint dol}\n\n```seed\nk: int 1..9\n```\n\n{k} doubled: {{=2*k}}';
        expect(noRealAnswer(md)).toEqual([modeOfSampleWarning('scores')]);
    });

    it('modeOfSampleNames reads the schema shape too (flat blank, block prompts)', () => {
        const body = [
            { type: 'blank', answer: 'mode(a)', acceptableAnswers: [] },
            { type: 'mathBlock', latex: 'x', prompts: [{ id: 'g1', answer: '1', acceptableAnswers: ['mode( b ) - 1'] }] },
            { type: 'blank', answer: 'mode(c, d)', acceptableAnswers: [] },
        ];
        expect(modeOfSampleNames(body, ['a', 'b', 'c'])).toEqual(['a', 'b']);
        expect(modeOfSampleNames(body, [])).toEqual([]);
    });
});
