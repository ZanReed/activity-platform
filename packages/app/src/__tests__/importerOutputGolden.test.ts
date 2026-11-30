// =============================================================================
// importerOutputGolden.test.ts — the paste/batch importer's OUTPUT, pinned whole
// -----------------------------------------------------------------------------
// Review C9 (docs/design/c9-importer-fence-table.md) moves the importer's fence
// dispatch into a table and splits markdownToTiptap.ts. That is a refactor: the
// output for every input must stay byte-for-byte the same. The per-feature
// tests assert the fields they care about; this one compares EVERYTHING the
// importer returns (blocks, side channels, meta, warnings, problems) over a
// corpus, against a committed snapshot.
//
// The corpus:
//   1. every fenced example in docs/markdown-import-format.md (```markdown
//      examples whole; a tagged example wrapped back in its fence);
//   2. every registry example (importFormatRegistry.ts), bare and with each
//      declared option;
//   3. the repo's activity-shaped .md fixtures;
//   4. fixtures/importer-corpus/directives.md — every directive key of every
//      fence, unknown keys and options, repeated keys, option and mark case,
//      fence-info variants, and the malformed fences that degrade or warn —
//      each case also run upper-cased, indented, with spaces after the fence
//      tag, and with CRLF line ends (TRANSFORMS below).
// Each input runs under every ImportOptions flag (none, catalogue,
// bankSection, photoRefused), and the definitions case also with a glossary.
//
// Ids: the importer mints fresh UUIDs, so every UUID-shaped string is renamed
// (values AND object keys) to `#n` by first appearance in a fixed walk
// (cross-references stay meaningful). Never diff serialised ActivityDocuments (CLAUDE.md).
//
// A DELIBERATE output change regenerates the snapshot with `vitest -u` and is
// reviewed as a diff of __snapshots__/importer-output.json in the same commit.
// =============================================================================

import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import MarkdownIt from 'markdown-it';
import { beforeAll, describe, expect, it } from 'vitest';
import {
    getMarkdownImporter,
    type ImportOptions,
    type MarkdownImporter,
} from '../lib/markdownToTiptap';
import { FENCES } from '../lib/importFormatRegistry';

let convert: MarkdownImporter;
beforeAll(async () => {
    convert = await getMarkdownImporter();
});

const REPO = fileURLToPath(new URL('../../../../', import.meta.url));
const read = (rel: string): string => readFileSync(join(REPO, rel), 'utf8');

// --- 1. the format doc's examples -------------------------------------------
// The doc shows a fence's END with a "```⠀" line (a braille blank keeps it from
// closing the doc's own fence); it is display furniture, not content.
function docCases(): [string, string][] {
    const tokens = new MarkdownIt().parse(read('docs/markdown-import-format.md'), {});
    const out: [string, string][] = [];
    let n = 0;
    for (const t of tokens) {
        if (t.type !== 'fence') continue;
        n++;
        const info = t.info.trim();
        const body = t.content.replace(/^```⠀\s*\n?/m, '').replace(/\n?```⠀\s*$/m, '');
        const md = info === 'markdown' || info === 'md' || info === ''
            ? body
            : '```' + info + '\n' + body + (body.endsWith('\n') ? '' : '\n') + '```';
        out.push([`doc#${n}:${info || 'plain'}`, md]);
    }
    return out;
}

// --- 2. the registry's examples ---------------------------------------------
function registryCases(): [string, string][] {
    const fence = (tag: string, body: string) => '```' + tag + '\n' + body + '\n```';
    return FENCES.flatMap((f) => [
        [`registry:${f.tag}`, fence(f.tag, f.example)] as [string, string],
        ...(f.options ?? []).map(
            (opt) => [`registry:${f.tag}+${opt}`, fence(f.tag, `${f.example}\noptions: ${opt}`)] as [string, string],
        ),
    ]);
}

// --- 3. repo fixtures --------------------------------------------------------
const FIXTURE_FILES = [
    'scripts/leak-test-fixture.md',
    'scripts/leak-test-fixture-2.md',
    'scripts/fixtures/glossary/demo/reading-a-line.md',
    'packages/schema/tests/fixtures/published-sources/2026-11-26-dol-import.md',
    'packages/schema/tests/fixtures/published-sources/2026-11-26-dol-unseeded-import.md',
];
const BANK_DIR = 'packages/app/src/__tests__/fixtures/banks';
function fixtureCases(): [string, string][] {
    const banks = readdirSync(join(REPO, BANK_DIR))
        .filter((f) => f.endsWith('.md') && f !== 'README.md')
        .sort()
        .map((f) => join(BANK_DIR, f));
    return [...FIXTURE_FILES, ...banks].map((rel) => [`file:${rel}`, read(rel)]);
}

// --- 4. the directive corpus -------------------------------------------------
function directiveCases(): [string, string][] {
    const src = read('packages/app/src/__tests__/fixtures/importer-corpus/directives.md');
    return src
        .split(/^%%% /m)
        .filter((chunk) => chunk.trim() !== '')
        .map((chunk) => {
            const nl = chunk.indexOf('\n');
            return [`case:${chunk.slice(0, nl).trim()}`, chunk.slice(nl + 1)];
        });
}

// --- normalisation -----------------------------------------------------------
// A UUID anywhere in a string, dashed or not: a maths gap's id rides inside
// its LaTeX as `\\placeholder[g<32 hex>]`, and the same id appears dashed in
// the block's prompts, so both spellings must get the same name.
const UUID_ANYWHERE = /[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}/gi;
function normalise(value: unknown): unknown {
    const names = new Map<string, string>();
    const walk = (v: unknown): unknown => {
        if (typeof v === 'string') {
            return v.replace(UUID_ANYWHERE, (m) => {
                const k = m.replace(/-/g, '').toLowerCase();
                if (!names.has(k)) names.set(k, `#${names.size + 1}`);
                return names.get(k)!;
            });
        }
        if (Array.isArray(v)) return v.map(walk);
        if (v !== null && typeof v === 'object') {
            // Keys are walked in the importer's insertion order (deterministic)
            // and renamed too — an answer key is a map keyed by item id — then
            // written sorted.
            const entries = Object.keys(v).map(
                (k) => [walk(k) as string, walk((v as Record<string, unknown>)[k])] as const,
            );
            return Object.fromEntries(entries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
        }
        return v;
    };
    return walk(value);
}

// --- spelling variants of the directive corpus --------------------------------
// The refactor replaces ~25 hand-typed key regexes with one reader, so the
// spellings each regex tolerated (key case, leading whitespace, trailing
// spaces after the fence tag, CRLF line ends) must be pinned per fence. Each
// directive case is also run through each transform; a variant whose output
// equals the case's own is written as "= base", so a reader that tolerates one
// spelling less (or more) turns that line into a full entry and goes red.
function insideFences(md: string, edit: (line: string) => string, open?: (line: string) => string): string {
    let inFence = false;
    return md
        .split('\n')
        .map((line) => {
            if (/^(```|~~~)/.test(line)) {
                inFence = !inFence;
                return inFence && open ? open(line) : line;
            }
            return inFence ? edit(line) : line;
        })
        .join('\n');
}
const TRANSFORMS: [string, (md: string) => string][] = [
    ['upper-keys', (md) => insideFences(md, (l) => l.replace(/^(\s*)([a-z_]+):/, (_m, ws: string, k: string) => `${ws}${k.toUpperCase()}:`))],
    ['indented', (md) => insideFences(md, (l) => (l.trim() === '' ? l : `  ${l}`))],
    ['info-spaces', (md) => insideFences(md, (l) => l, (l) => `${l}   `)],
    ['crlf', (md) => md.replace(/\n/g, '\r\n')],
];

const OPTION_SETS: [string, ImportOptions][] = [
    ['default', {}],
    ['catalogue', { catalogue: true }],
    ['bankSection', { bankSection: true }],
    ['photoRefused', { photoRefused: true }],
];
const GLOSSARY: ImportOptions = {
    glossary: [
        {
            id: '00000000-0000-4000-8000-000000000001',
            term: 'Missing term',
            variants: { us: 'Absent term' },
            body: [{ type: 'paragraph', content: [{ type: 'text', text: 'From the store.' }] }],
        },
        {
            id: '00000000-0000-4000-8000-000000000002',
            term: 'Slope',
            variants: {},
            body: [{ type: 'paragraph', content: [{ type: 'text', text: 'Stored slope.' }] }],
        },
    ] as unknown as ImportOptions['glossary'],
};

function allCases(): [string, string][] {
    return [...docCases(), ...registryCases(), ...fixtureCases(), ...directiveCases()];
}

describe('importer output (golden)', () => {
    it('the corpus is non-trivial and every case name is unique', () => {
        const cases = allCases();
        expect(cases.length).toBeGreaterThan(100);
        expect(new Set(cases.map(([name]) => name)).size).toBe(cases.length);
        // Every registered fence tag appears in the corpus at least once.
        const text = cases.map(([, md]) => md).join('\n');
        for (const f of FENCES) expect(text, f.tag).toContain('```' + f.tag);
    });

    it('converts every corpus input to the pinned output', async () => {
        // One line per (input, option set). An option set whose output equals
        // the default's is written as "= default", which keeps the file small
        // without hiding a difference: a flag that starts (or stops) changing
        // the output turns that line into a full entry.
        const lines: string[] = [];
        for (const [name, md] of allCases()) {
            const sets: [string, ImportOptions][] =
                name === 'case:definitions' ? [...OPTION_SETS, ['glossary', GLOSSARY]] : OPTION_SETS;
            let base = '';
            for (const [optName, opts] of sets) {
                const json = JSON.stringify(normalise(convert(md, opts)));
                if (optName === 'default') base = json;
                const value = optName !== 'default' && json === base ? '"= default"' : json;
                lines.push(`${JSON.stringify(`${name} [${optName}]`)}: ${value}`);
            }
            if (!name.startsWith('case:')) continue;
            for (const [tName, transform] of TRANSFORMS) {
                const json = JSON.stringify(normalise(convert(transform(md), {})));
                lines.push(`${JSON.stringify(`${name} <${tName}>`)}: ${json === base ? '"= base"' : json}`);
            }
        }
        await expect('{\n' + lines.join(',\n') + '\n}\n').toMatchFileSnapshot(
            './__snapshots__/importer-output.json',
        );
    });
});
