// =============================================================================
// importFormatRegistry.test.ts — anti-drift guard binding the registry to reality
// -----------------------------------------------------------------------------
// importFormatRegistry.ts is the machine-readable index of the import surface.
// This test makes it TRUE by binding it four ways so it can't silently drift
// from the code or the docs:
//
//   registry ↔ dispatch — the importer's FENCE_PARSERS table is keyed by the
//       registry's FenceTag type (compile time, both directions); at run time
//       every registered tag reaches a parser and any other tag is refused.
//   registry ↔ grammar — `directives`, `refused` and `options` are copied
//       from the importer's own grammar (mdImport/fenceGrammar.ts), which the
//       parser reads through readDirectives / readOptions. Each declared key
//       must change the converter's output, each refused key must warn, and an
//       undeclared option word must be refused. (These replaced a scan of the
//       parser's source text, review C9; the `no-solution-correct` /
//       `no-builtin-feedback` case the capability inventory found, an option
//       the parser takes that the registry omits, can no longer be written.)
//   registry ↔ converter (behavioral) — each fence's minimal `example` actually
//       imports to its `blockType` with no warning; each declared option is
//       accepted (no "unknown option"); each blank modifier's example imports a
//       `blank` node.
//   registry ↔ prompt + doc — every fence tag and option appears in the AI
//       prompt and the human doc, and every key in its fence's own doc
//       section and its prompt, so a real capability can't go untaught.
//
// Blank-modifier PROMPT coverage (the distinct sigils) is bound separately by
// markdownImportPrompt.test.ts's CLAIMS; here blanks get behavioural coverage.
// =============================================================================

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';
import type { JSONContent } from '@tiptap/react';
import {
    getMarkdownImporter,
    type MarkdownImporter,
} from '../lib/markdownToTiptap';
import { MARKDOWN_IMPORT_AI_PROMPT } from '../lib/markdownImportPrompt';
import { CATALOGUE_AUTHORING_PROMPT } from '../lib/catalogueAuthoringPrompt';
import { FENCES, BLANK_MODIFIERS } from '../lib/importFormatRegistry';
import { FENCE_GRAMMAR } from '../lib/mdImport/fenceGrammar';

let convert: MarkdownImporter;
beforeAll(async () => {
    convert = await getMarkdownImporter();
});

const DOC = readFileSync(
    fileURLToPath(
        new URL('../../../../docs/markdown-import-format.md', import.meta.url),
    ),
    'utf8',
);

function flatten(blocks: JSONContent[]): JSONContent[] {
    const out: JSONContent[] = [];
    const walk = (n: JSONContent) => {
        out.push(n);
        (n.content ?? []).forEach(walk);
    };
    blocks.forEach(walk);
    return out;
}
const hasType = (blocks: JSONContent[], type: string): boolean =>
    flatten(blocks).some((n) => n.type === type);

// The first `definition` mark anywhere in the imported blocks. The ```definitions
// fence is proved through this — it emits no blocks of its own.
const findDefinitionMark = (
    blocks: JSONContent[],
): { attrs?: Record<string, unknown> } | null => {
    for (const node of flatten(blocks)) {
        for (const mark of (node.marks ?? []) as {
            type?: string;
            attrs?: Record<string, unknown>;
        }[]) {
            if (mark.type === 'definition') return mark;
        }
    }
    return null;
};

const fence = (tag: string, body: string): string =>
    '```' + tag + '\n' + body + '\n```';

// =============================================================================
// registry ↔ dispatch (review C9) — the importer's FENCE_PARSERS table is keyed
// by the registry's FenceTag type, so a parser without a row, or a row without
// a parser, does not compile. That replaced a scan of the parser's source for
// `node.token.info === '<tag>'`. What the compiler cannot see is checked here:
// every registered tag reaches a parser at run time, and any other tag gets
// the "isn't imported yet" warning.
// =============================================================================

const UNREGISTERED = /fence isn’t imported yet/;

describe('registry ↔ dispatch', () => {
    it.each(FENCES)('```$tag reaches its parser', (f) => {
        // An empty body still goes through the tag's own parser: whatever it
        // says, it never says the tag is unknown.
        const opts = f.catalogueOnly ? { catalogue: true as const } : {};
        for (const body of ['', 'zz unparseable zz']) {
            const { warnings } = convert(fence(f.tag, body), opts);
            expect(warnings.filter((w) => UNREGISTERED.test(w)), f.tag).toEqual([]);
        }
    });

    it.each(['python', 'graphs', 'MC', 'constructor', '__proto__', 'toString'])(
        '```%s is not a registered fence',
        (tag) => {
            const { warnings } = convert(fence(tag, 'x'));
            expect(warnings.some((w) => UNREGISTERED.test(w)), warnings.join(' | ')).toBe(true);
        },
    );
});

// =============================================================================
// registry ↔ grammar (review C9) — keys and options are the parser's own list
// =============================================================================
// FENCES copies `directives`, `refused` and `options` from mdImport/fenceGrammar.ts,
// and the parser reads keys only through readDirectives(src, grammar) and
// options only through readOptions(value, grammar.options) — except the
// `ownLoop` fences, which keep their own line loops but match keys through
// matchDirective with the same grammar. So the parser cannot read a key the
// registry omits. The other direction (a declared key the parser ignores) is
// a type error in the switch-based fences (everyKeyHandled) and is checked
// here from the converter's side for all: each declared key must CHANGE the
// output compared with the same line misspelled.

describe('registry ↔ grammar (keys and options)', () => {
    it('every grammar tag is a registered fence', () => {
        const tags = new Set(FENCES.map((f) => f.tag));
        for (const tag of Object.keys(FENCE_GRAMMAR)) expect(tags.has(tag), tag).toBe(true);
    });

    // Prepend so a key that only counts on a segment's first line (columns'
    // figure:) is still exercised. The misspelling is undone in the JSON
    // before comparing, so only a difference in how the line was READ counts.
    const readCases = FENCES.flatMap((f) =>
        [...(f.directives ?? []), ...(f.catalogueDirectives ?? []), ...(f.refused ?? [])].map((key) => ({
            tag: f.tag,
            key,
            f,
        })),
    );
    it.each(readCases)('$tag reads its $key: line', ({ f, key }) => {
        // A definitions fence emits nothing until the body refers to a term.
        const after = f.definitions ? '\n\nThe [[probe]] here.' : '';
        const opts = f.catalogueOnly ? { catalogue: true as const } : {};
        const asKey = convert(fence(f.tag, `${key}: probe\n${f.example}`) + after, opts);
        const asText = convert(fence(f.tag, `zz${key}: probe\n${f.example}`) + after, opts);
        expect(
            JSON.stringify(asKey).replace(/"#?[0-9a-f-]{36}"/g, '"id"'),
            `${f.tag} treats "${key}:" exactly like any other text line — the parser does not read it`,
        ).not.toBe(JSON.stringify(asText).split(`zz${key}`).join(key).replace(/"#?[0-9a-f-]{36}"/g, '"id"'));
    });

    const refusedCases = FENCES.flatMap((f) => (f.refused ?? []).map((key) => ({ tag: f.tag, key, f })));
    it.each(refusedCases)('$tag warns that $key: does not apply', ({ f, key }) => {
        const { warnings } = convert(fence(f.tag, `${f.example}\n${key}: 2`));
        // Its OWN warning: meta's generic "isn't a recognized key" also quotes
        // the key, and would pass for any word at all.
        expect(warnings.some((w) => w.includes(`${key}:`) || w.includes(`“${key}”`)), warnings.join(' | ')).toBe(true);
        expect(warnings.filter((w) => w.includes('isn’t a recognized key')), warnings.join(' | ')).toEqual([]);
    });

    const optionLines = FENCES.filter((f) => f.directives?.includes('options'));
    it.each(optionLines)('$tag refuses an option word it does not declare', (f) => {
        const { warnings } = convert(fence(f.tag, `${f.example}\noptions: zz-not-an-option`));
        expect(warnings.some((w) => /unknown option/i.test(w) && w.includes('zz-not-an-option')), warnings.join(' | ')).toBe(true);
    });
});

// =============================================================================
// registry ↔ converter (behavioral)
// =============================================================================

describe('registry ↔ converter (behavioral)', () => {
    it.each(FENCES)(
        '$tag: the example imports to $blockType with no warnings',
        (f) => {
            // A catalogue-only fence has its own conversion: see the VP-10 row (paste only, V-6).
            if (f.catalogueOnly) {
                const result = convert(
                    `## Lesson {checkpoint}\n\n${fence(f.tag, f.example)}\n\n${fence('faded', 'title: One\nx = {{4}}')}`,
                    { catalogue: true },
                );
                expect(hasType(result.blocks, f.blockType)).toBe(true);
                expect(result.warnings).toEqual([]);
                return;
            }
            // The definitions fence contributes NO blocks anywhere — its
            // content reaches the document only through a [[term]] mark, so
            // probe it by referencing the term from a body paragraph.
            if (f.definitions) {
                const result = convert(
                    fence(f.tag, f.example) + `\n\nThe [[${f.probeTerm}]] here.`,
                );
                const mark = findDefinitionMark(result.blocks);
                expect(
                    mark,
                    `${f.tag} example did not produce a resolvable [[${f.probeTerm}]] mark`,
                ).not.toBeNull();
                expect(
                    hasType(
                        (mark?.attrs?.content ?? []) as JSONContent[],
                        f.blockType,
                    ),
                    `${f.tag} definition content did not include ${f.blockType}`,
                ).toBe(true);
                expect(result.warnings).toEqual([]);
                return;
            }
            // The meta fence contributes NO blocks anywhere — not even inside
            // a mark. Its example must land every key it names in
            // ImportResult.meta, and must leave the body untouched.
            if (f.meta) {
                const result = convert(fence(f.tag, f.example));
                expect(result.blocks).toEqual([]);
                expect(result.referencePanel).toBeUndefined();
                expect(
                    result.meta,
                    `${f.tag} example produced no ImportResult.meta`,
                ).toBeDefined();
                expect(Object.keys(result.meta ?? {}).length).toBeGreaterThan(0);
                expect(result.warnings).toEqual([]);
                return;
            }
            // The teacher-guide fence routes to ImportResult.teacherGuide and
            // contributes nothing to the body.
            if (f.guide) {
                const result = convert(fence(f.tag, f.example));
                expect(result.blocks).toEqual([]);
                expect(
                    hasType(result.teacherGuide?.blocks ?? [], f.blockType),
                    `${f.tag} example did not produce ${f.blockType} in teacherGuide`,
                ).toBe(true);
                expect(result.warnings).toEqual([]);
                return;
            }
            const result = convert(fence(f.tag, f.example));
            // A panel fence routes its blocks to the referencePanel side
            // channel (and contributes nothing to the body).
            const blocks = f.panel
                ? (result.referencePanel?.blocks ?? [])
                : result.blocks;
            if (f.panel) expect(result.blocks).toEqual([]);
            expect(
                hasType(blocks, f.blockType),
                `${f.tag} example did not produce ${f.blockType}`,
            ).toBe(true);
            expect(result.warnings).toEqual([]);
        },
    );

    const optionCases = FENCES.flatMap((f) =>
        (f.options ?? []).map((opt) => ({ tag: f.tag, example: f.example, opt })),
    );
    it.each(optionCases)(
        '$tag accepts option "$opt" (no unknown-option warning)',
        ({ tag, example, opt }) => {
            const { warnings } = convert(
                fence(tag, example + '\noptions: ' + opt),
            );
            expect(warnings.some((w) => /unknown option/i.test(w))).toBe(false);
        },
    );

    it.each(BLANK_MODIFIERS)('blank modifier $syntax imports a blank node', (m) => {
        expect(hasType(convert(m.example).blocks, 'blank')).toBe(true);
    });
});

// =============================================================================
// registry ↔ prompt + doc (documented)
// =============================================================================

// Region slices. A whole-document `toContain` is satisfied by ANY single
// mention, so it cannot see a fence that is taught in its own section while a
// LIST elsewhere still describes the world before it existed — which is exactly
// how ```definitions drifted: the DEFINITIONS section taught it, and the OTHER
// section's allowlist simultaneously forbade it. Scoping each assertion to the
// region that has to stay complete is what makes that class of contradiction
// visible.
//
// Each slice asserts it actually found its region, so rewording an anchor fails
// loudly instead of silently turning the guard vacuous (the same failure mode).
function slice(src: string, startMark: string, endMark: string, label: string): string {
    const start = src.indexOf(startMark);
    const end = src.indexOf(endMark, start + startMark.length);
    if (start === -1 || end === -1) {
        throw new Error(
            `Could not locate the ${label} region (anchors: "${startMark}" … "${endMark}"). ` +
                'If the wording moved, re-point this slice — do not delete the assertion.',
        );
    }
    return src.slice(start, end);
}

// The prompt's OTHER section: "…any code block inside the activity other than
// ```a, ```b, … — only the single outer block … are allowed". This is phrased as
// a PROHIBITION, so a model follows it over a permissive section elsewhere. It
// must name every fence the parser accepts.
const PROMPT_FENCE_ALLOWLIST = slice(
    MARKDOWN_IMPORT_AI_PROMPT,
    'other than ```',
    'are allowed',
    "prompt's allowed-fences list",
);

// The doc's quick-reference table — the "what can I write?" index a teacher
// scans. A fence missing here is invisible to anyone who doesn't read to the end.
const DOC_QUICK_REFERENCE = slice(
    DOC,
    '## Quick reference',
    '## Rules that matter',
    "doc's quick-reference table",
);

describe('registry ↔ prompt + doc (documented)', () => {
    const TEACHER_FENCES = FENCES.filter((f) => !f.catalogueOnly);
    const CATALOGUE_FENCES = FENCES.filter((f) => f.catalogueOnly);

    it.each(TEACHER_FENCES)('$tag fence is taught in the prompt and the doc', (f) => {
        const fenced = '```' + f.tag;
        expect(MARKDOWN_IMPORT_AI_PROMPT).toContain(fenced);
        expect(DOC).toContain(fenced);
    });

    it.each(CATALOGUE_FENCES)('$tag is taught to the catalogue, never to a teacher', (f) => {
        const fenced = '```' + f.tag;
        expect(CATALOGUE_AUTHORING_PROMPT).toContain(fenced);
        expect(DOC).toContain(fenced);
        expect(MARKDOWN_IMPORT_AI_PROMPT).not.toContain(fenced);
    });

    // The three region-scoped bindings. Each would have caught the
    // ```definitions drift that the whole-document assertions above could not.
    it.each(TEACHER_FENCES)(
        "$tag is named in the prompt's allowed-fences list",
        (f) => {
            expect(
                PROMPT_FENCE_ALLOWLIST,
                `the prompt teaches \`\`\`${f.tag} somewhere but its allowed-fences list omits it — ` +
                    'the two instructions contradict, and the list is the one phrased as a prohibition',
            ).toContain('```' + f.tag);
        },
    );

    it.each(FENCES)('$tag has a row in the doc quick-reference table', (f) => {
        expect(
            DOC_QUICK_REFERENCE,
            `\`\`\`${f.tag} is missing from the quick-reference table`,
        ).toContain('```' + f.tag);
    });

    it.each(FENCES)('$tag has its own section heading in the doc', (f) => {
        // Headings read "## Callout blocks (```callout fence)" — shortanswer and
        // essay share one ("(```shortanswer / ```essay fences)"), so match the
        // tag inside a heading line rather than a fixed suffix.
        const headings = DOC.split('\n').filter(
            (l) => l.startsWith('## ') && l.includes('fence'),
        );
        expect(
            headings.some((h) => h.includes('```' + f.tag)),
            `no "## … (\`\`\`${f.tag} fence)" section in the doc`,
        ).toBe(true);
    });

    const optionCases = FENCES.flatMap((f) =>
        (f.options ?? []).map((opt) => ({ tag: f.tag, opt })),
    );
    it.each(optionCases)('$tag option "$opt" is named in the prompt', ({ opt }) => {
        expect(MARKDOWN_IMPORT_AI_PROMPT).toContain(opt);
    });

    // Each key in its fence's OWN doc section (the "## … (```tag fence)"
    // section, up to the next "## "), not anywhere in the doc: the prompt's
    // copy inside the doc named hint: while three fence sections did not.
    const docSection = (tag: string): string =>
        DOC.split(/\n(?=## )/)
            .filter((sec) => {
                const heading = sec.split('\n')[0] ?? '';
                return heading.startsWith('## ') && heading.includes('```' + tag) && heading.includes('fence');
            })
            .join('\n');
    // A key is named as `key:` in prose, or as `key` in a table row's first
    // cell (the meta section's key tables). Not as part of a longer word:
    // x_dol_skills: must not count for dol_skills. (Known limit: meta's `key`
    // is also matched by the prose "`key: value` lines".)
    const namesKey = (text: string, key: string): boolean =>
        new RegExp(`(?<![\\w])${key}:|^\\| \`${key}\` \\|`, 'm').test(text);
    const keyCases = FENCES.flatMap((f) => [
        ...(f.directives ?? []).map((key) => ({ tag: f.tag, key, f, catalogueKey: false })),
        ...(f.catalogueDirectives ?? []).map((key) => ({ tag: f.tag, key, f, catalogueKey: true })),
    ]);
    it.each(keyCases)('$tag key "$key:" is named in its doc section and its prompt', ({ f, key, catalogueKey }) => {
        expect(namesKey(docSection(f.tag), key), `the doc's ${f.tag} section never names ${key}:`).toBe(true);
        const prompt = f.catalogueOnly || catalogueKey ? CATALOGUE_AUTHORING_PROMPT : MARKDOWN_IMPORT_AI_PROMPT;
        expect(namesKey(prompt, key), `the prompt never names ${key}:`).toBe(true);
    });
});
