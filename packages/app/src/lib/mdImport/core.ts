// core.ts — the entry points (getMarkdownImporter, getGlossaryFileParser), the pre-pass and the block mapper.
// Part of the paste/batch markdown importer; the public entry is lib/markdownToTiptap.ts.
// Split out of that file by review C9 (docs/design/c9-importer-fence-table.md); the code is unchanged.

import { DOL_PENDING, finalizeDol } from '../dolImport';
import { tiptapToDefinitionContent } from '../serialize';
import { finalizeVideos } from '../videoImport';
import { type DefinitionBlock, termKey } from '@activity/schema';
import type { JSONContent } from '@tiptap/react';
import { parseContentLines, validateSeedReferences, warnLiteralSeedSyntax } from './fences/sideChannels';
import { alignsFromTokenTable, escapeBlankPipesOnTableLines, parseTableTokens } from './fences/table';
import { fenceParser } from './fenceTable';
import { BLANK_PATTERN, blockFromInline, collectText, extractMath, findInline, headingLevel, inlineSchemaContent, joinWrappedProse, mapInline, maskBlankSpecs, mathAttrs, parseHeadingTag, plainText, protectBlankBodies, rawTextParagraph, restoreBlankSentinels, sectionBreakNode, SOLE_DISPLAY_RE, stripMarkdownFence, textRun } from './inline';
import { attrGet, type Ctx, type GlossaryCtx, type GlossaryImportReport, type GlossaryShadow, type ImportGlossaryEntry, type ImportOptions, type ImportResult, type MarkdownImporter, type MathSpan, type MdToken, nest, type TokNode } from './model';

// =============================================================================
// Public API — lazy-loaded, cached importer
// =============================================================================

let importerPromise: Promise<MarkdownImporter> | null = null;
let glossaryParserPromise: Promise<GlossaryFileParser> | null = null;

interface MdLike {
    parse(src: string, env: object): unknown;
    parseInline(src: string, env: object): unknown;
}

let mdPromise: Promise<MdLike> | null = null;
function getMd(): Promise<MdLike> {
    if (!mdPromise) {
        mdPromise = import('markdown-it').then(
            ({ default: MarkdownIt }) => new MarkdownIt({ html: false, linkify: false }),
        );
    }
    return mdPromise;
}

function inlineParser(md: MdLike): (line: string) => MdToken[] {
    return (line) => {
        // parseInline returns one 'inline' token whose children are the real
        // inline stream mapInline already knows how to walk.
        const parsed = md.parseInline(line, {}) as unknown as MdToken[];
        return parsed[0]?.children ?? [];
    };
}

// Resolves to a synchronous (markdown → ImportResult) function. markdown-it is
// dynamic-imported and the parser constructed once, then memoised — repeated
// calls (live preview + final import) reuse the same instance and never re-pay
// the import cost.
export function getMarkdownImporter(): Promise<MarkdownImporter> {
    if (!importerPromise) {
        importerPromise = getMd().then((md) => {
            return (markdown: string, options?: ImportOptions): ImportResult => {
                // Unwrap a whole-paste ```markdown fence (LLM safety net), then
                // pull math out of the RAW source first (see extractMath) so LaTeX
                // backslashes/underscores survive markdown-it's CommonMark
                // escaping, then protect escaped `\[[` (see protectEscapedBrackets),
                // then parse the placeholdered text.
                const { text, spans } = extractMath(stripMarkdownFence(markdown));
                const tokens = md.parse(
                    protectEscapedBrackets(protectBlankBodies(escapeBlankPipesOnTableLines(text))),
                    {},
                ) as unknown as MdToken[];
                return restoreBlankSentinels(restoreEscapedBrackets(
                    tokensToBlocks(
                        tokens,
                        spans,
                        inlineParser(md),
                        (text) => md.parse(text, {}) as unknown as MdToken[],
                        options,
                    ),
                ));
            };
        });
    }
    return importerPromise;
}

// ---- The course glossary FILE (docs/design/glossary.md W-2, R3) ------------------
// The curriculum side's glossary is ```definitions fences in the SAME grammar a
// worksheet's own fence uses, plus header lines at the head of each entry:
//
//     id: gradient          REQUIRED — the entry's permanent identity
//     term: gradient        the display term
//     us: slope             a locale variant (D9); v1 knows only `us`
//
// This is the RAW parse only: it finds the fences, splits entries, reads the
// header run and builds each body with the fence's own line grammar. Every
// RULE (id required and well-formed, duplicates, collisions, caps, the closed
// locale set) lives in lib/glossaryFile.ts, where it can name a line and a fix.

export interface ParsedGlossaryEntry {
    /** 1-based line of the entry's first line in the file. */
    readonly line: number;
    /** Header values by key, lower-cased keys, first occurrence wins. */
    readonly headers: ReadonlyMap<string, { value: string; line: number }>;
    readonly body: DefinitionBlock[];
    /** Body text existed but held nothing a definition can carry. */
    readonly emptyBody: boolean;
    /** The fence grammar's own degradations for this entry's body. */
    readonly warnings: readonly string[];
}

export interface ParsedGlossaryFile {
    readonly fences: number;
    readonly entries: readonly ParsedGlossaryEntry[];
}

export type GlossaryFileParser = (markdown: string) => ParsedGlossaryFile;

// A header line: `id:`, `term:`, or a two-letter locale key. The run of these
// at the head of an entry is its header; the first other line starts the body.
const GLOSSARY_HEADER = /^\s*(id|term|[a-z]{2})\s*:\s*(.*)$/i;

export function getGlossaryFileParser(): Promise<GlossaryFileParser> {
    if (!glossaryParserPromise) {
        glossaryParserPromise = getMd().then((md) => (markdown: string) => {
            const tokens = md.parse(markdown, {}) as unknown as MdToken[];
            const entries: ParsedGlossaryEntry[] = [];
            let fences = 0;
            for (const token of tokens) {
                if (token.type !== 'fence' || (token.info ?? '').trim() !== 'definitions') continue;
                fences += 1;
                // map[0] is the opening ``` line (0-based); content starts below it.
                const firstLine = (token.map?.[0] ?? 0) + 2;
                const lines = token.content.split('\n');
                let chunk: { start: number; lines: string[] } = { start: firstLine, lines: [] };
                const chunks: { start: number; lines: string[] }[] = [];
                lines.forEach((raw, i) => {
                    if (/^\s*---\s*$/.test(raw)) {
                        chunks.push(chunk);
                        chunk = { start: firstLine + i + 1, lines: [] };
                    } else {
                        chunk.lines.push(raw);
                    }
                });
                chunks.push(chunk);
                for (const c of chunks) {
                    const lead = c.lines.findIndex((l) => l.trim() !== '');
                    if (lead === -1) continue;
                    const headers = new Map<string, { value: string; line: number }>();
                    let i = lead;
                    for (; i < c.lines.length; i += 1) {
                        const m = GLOSSARY_HEADER.exec(c.lines[i] ?? '');
                        if (!m) break;
                        const key = (m[1] ?? '').toLowerCase();
                        if (!headers.has(key)) {
                            headers.set(key, { value: (m[2] ?? '').trim(), line: c.start + i });
                        }
                    }
                    const bodySource = c.lines.slice(i).join('\n');
                    const ctx: Ctx = {
                        warnings: new Set(),
                        spans: [],
                        refPanelBlocks: [],
                        figureProblems: [],
                        seedProblems: [],
                        definitions: new Map(),
                        definitionTerms: new Map(),
                        inline: inlineParser(md),
                        parseBlock: (text) => md.parse(text, {}) as unknown as MdToken[],
                        mapBlocks,
                    };
                    const { blocks } = parseContentLines(
                        protectEscapedBrackets(joinWrappedProse(bodySource)),
                        ctx,
                        'Definition',
                    );
                    const body =
                        blocks.length > 0
                            ? tiptapToDefinitionContent({ type: 'doc', content: blocks })
                            : [];
                    const restored = restoreEscapedBrackets({ blocks: [], warnings: [...ctx.warnings] });
                    entries.push({
                        line: c.start + lead,
                        headers,
                        body: restoreEscapedBrackets({
                            blocks: body as unknown as JSONContent[],
                            warnings: [],
                        }).blocks as unknown as DefinitionBlock[],
                        emptyBody: bodySource.trim() !== '' && body.length === 0,
                        warnings: restored.warnings,
                    });
                }
            }
            return { fences, entries };
        });
    }
    return glossaryParserPromise;
}

// ---- The escaped literal `\[[…]]` (W-13, EN-16) ------------------------------
// A backslash before `[[` means "these brackets are text, not a reference".
// markdown-it UNESCAPES `\[` to `[` before DEFINITION_SUB ever sees the text
// token, so the escape has to be honoured on the RAW source, the way
// extractMath honours `\$`: the three characters become one private-use
// sentinel that no regex here matches, and the finished result swaps it back.
// Code (a code span, a fenced code block) keeps the author's backslash — in
// code, `\[[` means exactly those three characters.
const ESCAPED_BRACKETS = String.fromCharCode(0xe002);
const ESCAPED_BRACKETS_RE = new RegExp(ESCAPED_BRACKETS, 'g');

function protectEscapedBrackets(src: string): string {
    return src.replace(/\\\[\[/g, ESCAPED_BRACKETS);
}

function restoreEscapedBrackets(result: ImportResult): ImportResult {
    // A text node's TEXT is prose, where the escape has done its job and the
    // brackets are literal. Code text, and every other string (latex, attrs,
    // meta values, warnings), keeps exactly what the author typed.
    const restore = (value: unknown, inCode: boolean): unknown => {
        if (typeof value === 'string') {
            return value.replace(ESCAPED_BRACKETS_RE, '\\[[');
        }
        if (Array.isArray(value)) return value.map((v) => restore(v, inCode));
        if (value === null || typeof value !== 'object') return value;
        const node = value as Record<string, unknown>;
        const marks = Array.isArray(node.marks) ? (node.marks as { type?: unknown }[]) : [];
        const code =
            inCode || node.type === 'codeBlock' || marks.some((m) => m?.type === 'code');
        const out: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(node)) {
            out[k] =
                k === 'text' && node.type === 'text' && typeof v === 'string' && !code
                    ? v.replace(ESCAPED_BRACKETS_RE, '[[')
                    : restore(v, code);
        }
        return out;
    };
    return restore(result, false) as ImportResult;
}

// The inner text of every [[…]] in a run of source text. Global twin of
// DEFINITION_SUB, used only by the glossary pre-pass.
const DEFINITION_SCAN = /\[\[([^[\]]+)\]\]/g;

function glossaryPrePass(tokens: MdToken[], ctx: Ctx, store: readonly ImportGlossaryEntry[]): void {
    const glossary: GlossaryCtx = {
        store,
        localKeys: new Set(),
        localContent: new Map(),
        references: [],
        seen: new Set(),
        localDefinitions: [],
    };
    ctx.glossary = glossary;
    const addLocal = (term: string, body: DefinitionBlock[]): void => {
        const key = termKey(term);
        if (!key || glossary.localKeys.has(key)) return;
        glossary.localKeys.add(key);
        glossary.localContent.set(key, body);
        glossary.localDefinitions.push({ term, body });
    };
    for (const [lower, body] of ctx.definitions) {
        const term = ctx.definitionTerms.get(lower) ?? lower;
        addLocal(term, body);
    }
    // Inline `[[x :: y]]` definitions anywhere: paragraph text (math already
    // lifted into placeholders, so inlineSchemaContent resolves it) and fence
    // bodies (raw — the term is enough there; a body we cannot build here
    // still makes the term LOCAL, which is what "local wins" needs).
    const visit = (list: MdToken[]): void => {
        for (const token of list) {
            const source = token.content ?? '';
            if (token.type === 'inline' || token.type === 'fence') {
                for (const m of source.matchAll(DEFINITION_SCAN)) {
                    const inner = m[1] ?? '';
                    const idx = inner.indexOf('::');
                    if (idx === -1) continue;
                    const term = inner.slice(0, idx).trim();
                    const defText = inner.slice(idx + 2).trim();
                    if (!term || !defText) continue;
                    const content =
                        token.type === 'inline' ? inlineSchemaContent(defText, ctx) : [];
                    addLocal(
                        term,
                        content.length > 0
                            ? ([{ type: 'paragraph', content }] as DefinitionBlock[])
                            : [],
                    );
                }
            }
            if (token.children) visit(token.children);
        }
    };
    visit(tokens);
}

// Canonical JSON for comparing two definition bodies: sorted keys (a live
// store row comes back from jsonb with its keys reordered) and no `id`s (the
// fence parser mints a fresh block id every run). Either difference alone
// would call every shadow DIVERGENT.
function canonical(value: unknown): string {
    if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
    if (value !== null && typeof value === 'object') {
        const obj = value as Record<string, unknown>;
        return `{${Object.keys(obj)
            .filter((k) => obj[k] !== undefined && k !== 'id')
            .sort()
            .map((k) => `${JSON.stringify(k)}:${canonical(obj[k])}`)
            .join(',')}}`;
    }
    return JSON.stringify(value);
}

function glossaryReport(glossary: GlossaryCtx): GlossaryImportReport {
    const shadows: GlossaryShadow[] = [];
    for (const local of glossary.localDefinitions) {
        const key = termKey(local.term);
        const entry = glossary.store.find(
            (e) =>
                !e.retired &&
                [e.term, ...Object.values(e.variants)].some(
                    (name) => typeof name === 'string' && termKey(name) === key,
                ),
        );
        if (!entry) continue;
        shadows.push({
            term: local.term,
            id: entry.id,
            identical: local.body.length > 0 && canonical(local.body) === canonical(entry.body),
        });
    }
    return { references: glossary.references, shadows };
}

function tokensToBlocks(
    tokens: MdToken[],
    spans: MathSpan[],
    inline: (text: string) => MdToken[],
    parseBlock: (text: string) => MdToken[],
    options?: ImportOptions,
): ImportResult {
    const ctx: Ctx = {
        warnings: new Set(),
        spans,
        refPanelBlocks: [],
        figureProblems: [],
        seedProblems: [],
        ...(options?.bankSection ? { bankSection: true as const } : {}),
        ...(options?.catalogue ? { catalogue: true as const } : {}),
        ...(options?.photoRefused ? { photoRefused: true as const } : {}),
        definitions: new Map(),
        definitionTerms: new Map(),
        inline,
        parseBlock,
        mapBlocks,
    };
    // Pre-pass: collect every ```definitions fence before mapping any body
    // block, so [[term]] resolves in either direction. Scanning markdown-it's
    // TOKENS (not the raw source) means fence detection is exactly what the
    // real parse will do — no second, divergent fence regex.
    // The ```meta fence rides the SAME pre-pass, for a different reason than
    // definitions: metadata describes the whole activity, so it must not depend
    // on where in the paste the author happened to put the fence.
    let inDol = false;
    for (let t = 0; t < tokens.length; t++) {
        const token = tokens[t]!;
        if (token.type === 'heading_open') {
            // Track whether the fences that follow sit inside the DoL section:
            // sections open ONLY at tagged headings (`{checkpoint}`,
            // `{pagebreak}`), so a plain heading changes nothing.
            const tag = parseHeadingTag((tokens[t + 1]?.content ?? '').trim());
            if (tag) inDol = tag.dol;
            continue;
        }
        const info = (token.info ?? '').trim();
        if (token.type !== 'fence') continue;
        if (info === 'seed' && inDol && !ctx.bankSection) {
            if (ctx.dolSeedSrc !== undefined) {
                ctx.seedProblems.push('the DoL section has two ```seed fences — declare its variables in one.');
            }
            ctx.dolSeedSrc = token.content;
            continue;
        }
        // definitions, meta, seed and teacher-guide (their FENCE_PARSERS rows
        // carry a prePass). ```seed rides it for one more reason than ```meta:
        // the dataplot fence resolves `data: {name}` against the declarations,
        // so they must exist before any body block maps. ```teacher-guide is
        // activity-level like ```meta, so position in the file does not
        // matter (convention: last).
        fenceParser(info)?.prePass?.(token.content, ctx);
    }
    if (options?.glossary) glossaryPrePass(tokens, ctx, options.glossary);
    const blocks = mapBlocks(nest(tokens), ctx);
    warnEmptyPageBreaks(blocks, ctx);
    let dolProblems: string[] = [];
    if (!ctx.bankSection) {
        for (const p of finalizeVideos(blocks, ctx.meta?.activityType, ctx.meta?.submissionMode, [ctx.refPanelBlocks, ctx.teacherGuideBlocks ?? []])) {
            ctx.warnings.add(p);
            ctx.figureProblems.push(p);
        }
        const activityVars = new Set((ctx.meta?.seedVars ?? []).map((v) => v.name));
        const dol = finalizeDol({
            blocks,
            skills: ctx.meta?.dolSkills,
            rubricLevels: ctx.meta?.dolRubricLevels,
            primarySkill: ctx.meta?.primarySkill,
            seedSrc: ctx.dolSeedSrc,
            activityVars,
        });
        dolProblems = dol.problems;
        for (const w of [...dol.problems, ...dol.warnings]) ctx.warnings.add(w);
        // The activity-level checks skip the DoL section when it carries its
        // own seed: its names are checked against ITS fence by dolImport.
        const scoped = dol.dolRange && dol.dolVars.size > 0
            ? [...blocks.slice(0, dol.dolRange[0]), ...blocks.slice(dol.dolRange[1])]
            : blocks;
        validateSeedReferences(scoped, ctx);
        warnLiteralSeedSyntax(blocks, ctx);
    }
    const result: ImportResult = { blocks, warnings: [...ctx.warnings] };
    if (dolProblems.length > 0) result.dolProblems = dolProblems;
    if (ctx.figureProblems.length > 0) result.figureProblems = [...ctx.figureProblems];
    if (ctx.seedProblems.length > 0) result.seedProblems = [...ctx.seedProblems];
    if (ctx.refPanelBlocks.length > 0) {
        result.referencePanel = ctx.refPanelTitle
            ? { title: ctx.refPanelTitle, blocks: ctx.refPanelBlocks }
            : { blocks: ctx.refPanelBlocks };
    }
    if (ctx.teacherGuideBlocks) result.teacherGuide = { blocks: ctx.teacherGuideBlocks };
    if (ctx.meta) result.meta = ctx.meta;
    if (ctx.glossary) result.glossary = glossaryReport(ctx.glossary);
    return result;
}

// A single token node can expand to zero, one, or several blocks (a blockquote
// unwraps to its inner blocks; a blank-bearing list flattens to one fillInBlank
// per item), so every block mapper returns an array and we flatten.
function mapBlocks(nodes: TokNode[], ctx: Ctx): JSONContent[] {
    const out: JSONContent[] = [];
    for (const node of nodes) {
        for (const block of mapBlock(node, ctx)) out.push(block);
    }
    return out;
}

function mapBlock(node: TokNode, ctx: Ctx): JSONContent[] {
    switch (node.token.type) {
        case 'heading_open':
            return [mapHeading(node, ctx)];
        case 'paragraph_open':
            return mapParagraphBlocks(node, ctx);
        case 'bullet_list_open':
            return mapList(node, 'bulletList', ctx);
        case 'ordered_list_open':
            return mapList(node, 'orderedList', ctx);

        case 'fence': {
            const tag = (node.token.info ?? '').trim();
            const parser = fenceParser(tag);
            if (parser) return parser.body(node.token.content, ctx);
            // Name the tag. An unrecognized fence is nearly always a REAL
            // authoring intent the importer does not carry yet, and "Code
            // blocks aren't supported" sends the author looking for a code
            // block they never wrote. Deliberately NOT a dispatch branch per
            // tag: every tag the importer handles is a FENCE_PARSERS row, which
            // only compiles beside a registry row (review C9).
            {
                ctx.warnings.add(
                    tag.length > 0
                        ? `The \`\`\`${tag} fence isn’t imported yet — imported as plain ` +
                              'text, with any answers hidden.'
                        : 'Code blocks aren’t supported yet — imported as plain text.',
                );
            }
            return [rawTextParagraph(node.token.content)];
        }
        case 'code_block':
            ctx.warnings.add(
                'Code blocks aren’t supported yet — imported as plain text.',
            );
            return [rawTextParagraph(node.token.content)];

        case 'blockquote_open':
            ctx.warnings.add(
                'Block quotes aren’t supported yet — imported as plain paragraphs.',
            );
            // Unwrap: emit the quote's inner blocks directly.
            return mapBlocks(node.children, ctx);

        case 'table_open': {
            // A real table since the import slice (R11). The masked degrade this
            // replaced is gone — but note what it BOUGHT: every pipe table
            // written against the frozen contract while the block was still
            // being built is upgraded in place by re-running the importer, with
            // no re-authoring, because the structure never left the .md file.
            const table = parseTableTokens(node, ctx);
            if (table) {
                // markdown-it consumes the delimiter row and re-emits its
                // colons as `style="text-align:…"` on each cell — so the bare
                // path reads alignment from those attrs while the fence path
                // reads the colons directly. Same GFM rule, two spellings of
                // it; tableFormsAgree pins that they land on the same answer.
                const aligns = alignsFromTokenTable(node);
                if (aligns) {
                    (table.attrs as Record<string, unknown>).columnAligns = aligns;
                }
                return [table];
            }
            ctx.warnings.add(
                'Table: could not read any rows — imported as plain text.',
            );
            return [
                {
                    type: 'paragraph',
                    content: textRun(maskBlankSpecs(collectText(node))),
                },
            ];
        }

        case 'html_block':
            ctx.warnings.add('Raw HTML isn’t supported — imported as plain text.');
            return [rawTextParagraph(node.token.content)];

        case 'hr':
            // Thematic break — no editor equivalent; drop quietly.
            return [];

        default:
            return [];
    }
}

/** A `{pagebreak}` section with nothing in it prints as a page holding only
 *  its heading (print stress test 2026-12-07, #16): three back to back cost
 *  three sheets. Warned, never refused — the author may mean it. */
function warnEmptyPageBreaks(blocks: readonly JSONContent[], ctx: Ctx): void {
    blocks.forEach((node, i) => {
        if (node.type !== 'sectionBreak' || node.attrs?.pageBreak !== true) return;
        // Empty only when the next thing is ANOTHER page break or the end: a
        // plain section after it shares its page (Fable review 2026-12-08).
        const next = blocks[i + 1];
        if (next !== undefined && !(next.type === 'sectionBreak' && next.attrs?.pageBreak === true)) return;
        const title = typeof node.attrs?.title === 'string' ? `“${node.attrs.title}”` : 'A section';
        ctx.warnings.add(`${title} starts a new printed page but has nothing in it, so it prints as a page holding only its heading.`);
    });
}

function mapHeading(node: TokNode, ctx: Ctx): JSONContent {
    const inline = findInline(node);
    const plain = inline ? plainText(inline.children ?? []) : '';

    // A trailing tag ({checkpoint}, {pagebreak}, or both) → a section break,
    // not a heading block.
    const tag = parseHeadingTag(plain);
    if (tag) {
        const node = sectionBreakNode(tag.title, tag.checkpoint, tag.pageBreak);
        // `{checkpoint dol}` (D65): a pending marker dolImport finalizes.
        if (tag.dol) node.attrs = { ...node.attrs, dol: { ...DOL_PENDING } };
        return node;
    }

    return {
        type: 'heading',
        attrs: { level: headingLevel(node.token.tag) },
        content: inline ? mapInline(inline.children ?? [], ctx, false) : [],
    };
}

// A paragraph can yield several blocks: a whole-paragraph $$…$$ is a display
// math block; an inline image lifts out into its own image block (block-level
// per the schema), so the paragraph is split around it into text-paragraph(s)
// and image block(s), in document order.
function mapParagraphBlocks(node: TokNode, ctx: Ctx): JSONContent[] {
    const inline = findInline(node);
    if (!inline) return [];
    const children = inline.children ?? [];

    // A paragraph that is solely a display-math placeholder → a mathBlock.
    const sole = SOLE_DISPLAY_RE.exec(plainText(children).trim());
    const soleSpan = sole ? ctx.spans[Number(sole[1])] : undefined;
    if (soleSpan?.display) {
        return [{ type: 'mathBlock', attrs: mathAttrs(soleSpan.latex, ctx) }];
    }

    const out: JSONContent[] = [];
    let buffer: MdToken[] = [];
    const flush = () => {
        if (buffer.length === 0) return;
        const content = mapInline(buffer, ctx, !ctx.proseOnly);
        if (content.length > 0) out.push(blockFromInline(content));
        buffer = [];
    };
    for (const tok of children) {
        if (tok.type === 'image') {
            flush();
            const img = imageBlock(tok, ctx);
            if (img) out.push(img);
        } else {
            buffer.push(tok);
        }
    }
    flush();
    return out;
}

function imageBlock(tok: MdToken, ctx: Ctx): JSONContent | null {
    const src = (attrGet(tok, 'src') ?? '').trim();
    if (src.length === 0) {
        ctx.warnings.add('An image with no URL was skipped.');
        return null;
    }
    // markdown-it stores the alt text on the image token's `content`.
    return {
        type: 'image',
        attrs: { id: crypto.randomUUID(), src, alt: tok.content ?? '', caption: '' },
    };
}

// =============================================================================
// Lists
// -----------------------------------------------------------------------------
// "Paste a numbered list of problems and get problem blocks" (ROADMAP.md:48) is
// the core use case, so a list whose items contain blanks flattens to one
// fillInBlank per item (the list marker is dropped — a problem isn't a list
// item in this model). A list with no blanks stays an ordinary nested list.
// =============================================================================

function mapList(
    node: TokNode,
    listType: 'bulletList' | 'orderedList',
    ctx: Ctx,
): JSONContent[] {
    if (!ctx.proseOnly && subtreeHasBlank(node)) return flattenListToProblems(node, ctx);
    return [
        {
            type: listType,
            content: listItems(node).map((item) => mapListItem(item, ctx)),
        },
    ];
}

function flattenListToProblems(node: TokNode, ctx: Ctx): JSONContent[] {
    const out: JSONContent[] = [];
    for (const item of listItems(node)) {
        const para = item.children.find((c) => c.token.type === 'paragraph_open');
        const inline = para ? findInline(para) : null;
        const content = inline ? mapInline(inline.children ?? [], ctx, true) : [];
        if (
            item.children.some(
                (c) =>
                    c.token.type === 'bullet_list_open' ||
                    c.token.type === 'ordered_list_open',
            )
        ) {
            ctx.warnings.add(
                'Nested list items under a problem were dropped on import.',
            );
        }
        out.push(blockFromInline(content));
    }
    return out;
}

function mapListItem(item: TokNode, ctx: Ctx): JSONContent {
    const content: JSONContent[] = [];
    for (const child of item.children) {
        if (child.token.type === 'paragraph_open') {
            const inline = findInline(child);
            content.push({
                type: 'paragraph',
                content: inline ? mapInline(inline.children ?? [], ctx, false) : [],
            });
        } else if (child.token.type === 'bullet_list_open') {
            for (const b of mapList(child, 'bulletList', ctx)) content.push(b);
        } else if (child.token.type === 'ordered_list_open') {
            for (const b of mapList(child, 'orderedList', ctx)) content.push(b);
        }
    }
    // A listItem must hold at least one block (mirrors serialize.ts).
    if (content.length === 0) content.push({ type: 'paragraph' });
    return { type: 'listItem', content };
}

function listItems(node: TokNode): TokNode[] {
    return node.children.filter((c) => c.token.type === 'list_item_open');
}

function subtreeHasBlank(node: TokNode): boolean {
    const re = new RegExp(BLANK_PATTERN);
    const visit = (n: TokNode): boolean => {
        if (n.token.type === 'inline' && re.test(n.token.content)) return true;
        return n.children.some(visit);
    };
    return visit(node);
}
