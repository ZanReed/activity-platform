// inline.ts — inline content (maths spans and gaps, blanks, [[definitions]], marks, text helpers) and the shared fence-body grammar (prompt text, body lines, schema inline content).
// Part of the paste/batch markdown importer; the public entry is lib/markdownToTiptap.ts.
// Split out of that file by review C9 (docs/design/c9-importer-fence-table.md); the code is unchanged.

import { canonicalHttpsUrl } from '../../editor/starterKitOptions';
import { parseBlankSpec } from '../blankSyntax';
import { mathBlankWarnings } from '../formRules';
import { withoutGaps } from '../seedRules';
import { matchDirective } from './directives';
import { FENCE_GRAMMAR } from './fenceGrammar';
import { tiptapInlineToActivity } from '../serialize';
import { latexToAscii } from '@activity/graph-kit/math-prompt-convert';
import { mathShape } from '@activity/graph-kit/scorers';
import { type InlineNode, resolveTerm, suggestTerm, termKey } from '@activity/schema';
import type { JSONContent } from '@tiptap/react';
import { attrGet, type Ctx, type GlossaryCtx, type GlossaryReference, type ImportedMathPrompt, type MathSpan, type MdToken, type TokNode } from './model';

// =============================================================================
// Custom syntax — the two grammars the DSL adds on top of CommonMark
// =============================================================================

// Plain blank pattern (no capture names) used only for *detecting* whether a
// list subtree carries a blank. Mirrors the editor input rule's sentinel
// grammar (Blank.ts BLANK_INPUT_REGEX), un-anchored.
export const BLANK_PATTERN = '\\{\\{[^{}|]+(?:\\|[^{}|]+)*\\}\\}';

// ---- Math (handled BEFORE markdown-it) --------------------------------------
// Math is the one construct that can't be resolved purely in the mapper: LaTeX
// is full of backslashes (\,, \frac, \sum), underscores and carets that
// CommonMark's backslash-escape and emphasis rules would corrupt in the text
// tokens. So we lift $…$ / $$…$$ out of the RAW source up front, swap each for a
// Private-Use placeholder that markdown-it forwards untouched, and re-expand the
// placeholder into a math node in the mapper. A code span/fence in the same scan
// is matched and left alone, so `$x$` inside backticks is not treated as math.
export const MATH_OPEN = String.fromCharCode(0xe000);
export const MATH_CLOSE = String.fromCharCode(0xe001);

// Safety net for AI-generated input. Teachers are told to ask the model to wrap
// its whole reply in a fenced code block (so the chat shows a Copy button that
// yields raw, unrendered Markdown). The Copy button normally strips the fence,
// but if a paste arrives wrapped entirely in a ```markdown / ```md fence, unwrap
// it here. Scoped to a markdown-tagged OUTER fence so a plain ``` code block in
// the middle of content is still treated as code and flattened, not unwrapped.
// The AI prompt asks for a FOUR-backtick outer fence, since the activity's own
// fences use three and a three-backtick wrapper ends at the first of them
// (stress test 2026-11-20). Unwrapped: a ```markdown / ```md fence of any
// length, or any bare fence of four or more backticks, closed by the same run.
// A bare three-backtick block stays a code block (flattened, with a warning).
export function stripMarkdownFence(src: string): string {
    const m = /^\s*(`{3,})(markdown|md)?[^\S\n]*\n([\s\S]*?)\n\1[^\S\n]*\s*$/i.exec(src);
    if (!m) return src;
    return m[2] || m[1]!.length >= 4 ? m[3]! : src;
}

// Order matters: code spans first (so their `$` is protected), then $$display$$
// (longest delimiter), then $inline$ with a Pandoc-style guard — opening `$`
// followed by a non-space, closing `$` preceded by a non-space and not followed
// by a digit — so "$5 and $10" / "it costs $20" never read as math.
//
// ⚠ ESCAPED DOLLARS ARE NOT DELIMITERS (found live 2026-09-27): `\$` is the
// CommonMark escape — markdown-it unescapes it to a literal `$` downstream —
// and the catalogue writes currency that way throughout (`\$4.50`). Without
// the lookbehinds, "cost \$4.50. One muffin costs \${{…}}" pairs its TWO
// escaped dollars into one inline-math span whose latex ends in a lone
// backslash, and KaTeX renders the whole sentence in error-red on the
// student's page. The digit guard alone cannot catch it: the closing
// candidate there is followed by `{`, not a digit. This lift only SKIPS the
// escaped form — the unescaping stays markdown-it's job.
export const MATH_SCAN =
    /(`+)([\s\S]*?)\1|(?<!\\)\$\$([\s\S]+?)(?<!\\)\$\$|(?<!\\)\$(?=\S)([^$\n]*?\S)(?<!\\)\$(?!\d)/g;

export function extractMath(src: string): { text: string; spans: MathSpan[] } {
    const spans: MathSpan[] = [];
    const text = src.replace(
        MATH_SCAN,
        (match, codeTicks, _codeInner, display, inline) => {
            if (codeTicks !== undefined) return match; // code span/fence — leave as-is
            const latex = (display ?? inline ?? '').trim();
            if (latex.length === 0) return match;
            const i = spans.length;
            spans.push({ latex, display: display !== undefined });
            return `${MATH_OPEN}${i}${MATH_CLOSE}`;
        },
    );
    return { text, spans };
}

// ---- Model A in-equation gaps (`\gap{answer}`) ------------------------------
// A gradeable gap INSIDE a rendered equation — the natural authoring for a
// "complete the derivation" step (faded worked examples, math completion
// problems). Inside $…$ / $$…$$, `\gap{answer}` becomes a `\placeholder[id]{…}`
// gap + a schema MathPrompt. Answer-in-gap DRAFT form (the answer stays embedded
// in the placeholder here, exactly as the editor stores a live gap; serialize
// empties it on save via emptyPlaceholders so the student page never leaks it).
// The prompt's answer is ASCII (latexToAscii), matching the editor's on-edit
// reconcile; grading defaults to 'value' equivalence, so any equivalent form
// (8, 8.0, 4+4) is accepted — no alternates syntax needed. Balanced-brace scan,
// so `\gap{\frac{1}{2}}` works. `|`-alternates are deliberately NOT parsed here
// (a `|` is a real LaTeX token — |x| absolute value); richer knobs
// (acceptableAnswers, tolerance) are editor-only. ONE option is read:
// `\gap[form]{12ab}` (LaTeX's own optional-argument spelling, so it never
// collides with an answer) holds the gap to its key's FORM — equal AND in that
// form (form-grading.md FG-7). Still no `!` and no seeds in a gap (C-163).
const GAP_RE = /\\gap(?:\[([^\]]*)\])?\{/g;

function resolveMathGaps(
    latex: string,
    ctx: Ctx,
): { latex: string; prompts: ImportedMathPrompt[] } {
    if (!latex.includes('\\gap')) return { latex, prompts: [] };
    const prompts: ImportedMathPrompt[] = [];
    let out = '';
    let i = 0;
    while (i < latex.length) {
        GAP_RE.lastIndex = i;
        const m = GAP_RE.exec(latex);
        if (!m) {
            out += latex.slice(i);
            break;
        }
        const start = m.index;
        out += latex.slice(i, start);
        const option = m[1]?.trim();
        if (option !== undefined && option !== 'form') {
            ctx.warnings.add(
                `Math gap: \\gap[${option}]{…} — the only option is [form] (equal AND in the answer's form); graded as a plain gap.`,
            );
        }
        const open = start + m[0].length - 1; // index of the `{`
        let depth = 0;
        let j = open;
        for (; j < latex.length; j++) {
            if (latex[j] === '{') depth++;
            else if (latex[j] === '}') {
                depth--;
                if (depth === 0) break;
            }
        }
        if (depth !== 0) {
            // Unbalanced braces — leave the remainder literal (never throw).
            out += latex.slice(start);
            break;
        }
        const answerLatex = latex.slice(open + 1, j);
        // MathLive-safe, document-unique id (uuid hyphens are unsafe in a
        // \placeholder marker, so strip them; prefix a letter to be safe).
        const id = 'g' + crypto.randomUUID().replace(/-/g, '');
        out += '\\placeholder[' + id + ']{' + answerLatex + '}';
        const answer = latexToAscii(answerLatex).trim();
        if (answer.length > 0) {
            const form = option === 'form';
            if (form && mathShape(answer, 'key') === null) {
                ctx.warnings.add(
                    `Math gap: the form answer \\gap[form]{${answerLatex}} can't be read as maths, so no answer can ever match it.`,
                );
            }
            prompts.push({ id, answer, acceptableAnswers: [], ...(form ? { equivalence: 'form' as const } : {}) });
        } else {
            ctx.warnings.add(
                'Math gap: a \\gap{…} needs an answer inside the braces — left as an empty gap.',
            );
        }
        i = j + 1;
    }
    return { latex: out, prompts };
}

// A `{{…}}` that reached the inside of a math span. Deliberately the SAME
// grammar the blank tokenizer uses (BLANK_SUB below), because the question this
// answers is "would this have been a blank had it not been inside math" — and
// only the blank grammar can answer it.
const BLANK_INSIDE_MATH = /\{\{[^{}|]+(?:\|[^{}|]+)*\}\}/;

// The attrs for a math node (mathInline / mathBlock) built from a span's latex,
// resolving any `\gap{…}` gaps. `prompts` is emitted only when non-empty, so a
// gap-free equation re-serializes byte-identically (the schema's optional-no-
// default MathPrompt discipline).
//
// ⚠ THE ANSWER-LEAK DETECTOR LIVES HERE, and here is the whole reason it works.
// Math spans are lifted out BEFORE inline tokenization, so a `{{…}}` inside
// `$…$` never meets the blank grammar: it is absorbed whole into the latex, and
// three things fail at once and silently — the ANSWER renders to the student,
// the item is not gradeable, and any `:: mis.*` binding vanishes so the sensor
// data reports that nobody made the mistake. It was measured as universal
// across inline, display, worked, faded, callout, table cells and mc choices —
// which is exactly the set that funnels through THIS function. One predicate at
// the chokepoint covers all of them; a per-surface check would have missed the
// surface nobody thought of.
//
// Why this is not a scan between `$` delimiters (the shape first proposed): the
// catalogue is full of `\$6.00` and `\$1.50 per apple`, so a delimiter scan has
// to re-derive every escaping rule the tokenizer already applied, and a check
// that false-positives on prose about money is a check somebody turns off. By
// the time we are here, the parser has already decided what is math.
//
// KNOWN FALSE POSITIVE, stated rather than claimed away (P11): valid TeX that
// doubles its braces — `x^{{2}}` — matches the blank grammar and warns. The
// message names the rewrite. It is the right trade: the miss it prevents is a
// published answer key, and the cost it imposes is one set of braces.
export function mathAttrs(latex: string, ctx: Ctx): Record<string, unknown> {
    const { latex: resolved, prompts } = resolveMathGaps(latex, ctx);
    // Tested with the gaps' answers removed: `\gap{{a}}` is a gap whose answer
    // is `{a}` (a seeded name, 2026-12-05), not a blank left inside the maths.
    if (BLANK_INSIDE_MATH.test(withoutGaps(resolved))) {
        const snippet = latex.length > 60 ? `${latex.slice(0, 60)}…` : latex;
        ctx.warnings.add(
            `Math: “${snippet}” contains a {{…}} blank INSIDE the equation, where it is not a blank at all — the answer stays in the maths and is shown to the student, the question is not marked, and any “:: mis.*” binding is lost. Move the blank outside the $…$, or use \\gap{…} inside the equation (which grades, but cannot carry a misconception binding). If you meant literal TeX braces, write x^{2} rather than x^{{2}}.`,
        );
    }
    return prompts.length > 0 ? { latex: resolved, prompts } : { latex: resolved };
}

// Named-group subpattern for the combined inline tokenizer (emitInline). The
// blank grammar matches the editor's sentinel; the placeholder group captures a
// pre-extracted math span's index.
const BLANK_SUB =
    '\\{\\{(?<blankCanon>[^{}|]+)(?<blankAlts>(?:\\|[^{}|]+)*)\\}\\}';
const MATH_PLACEHOLDER_SUB = `${MATH_OPEN}(?<mathIdx>\\d+)${MATH_CLOSE}`;
// `[[term :: definition]]` inline vocabulary definition. `[[`/`]]` pass through
// markdown-it untouched (a bracket run with no `(url)`/reference is literal
// text), so — like blanks and math — it is resolved HERE, post-tokenization.
// The inner run forbids brackets, so definitions never nest.
const DEFINITION_SUB = '\\[\\[(?<defInner>[^\\[\\]]+)\\]\\]';

// -----------------------------------------------------------------------------
// Blank masking on the DEGRADE paths
// -----------------------------------------------------------------------------
// Every unsupported construct in this file degrades by emitting its own SOURCE
// as literal text (rawTextParagraph, and the table branch's collectText). That
// source carries the ANSWER KEY: `{{3}}` reaches the student's screen and the
// printed page verbatim. Found at the table block's eng review (2026-08-21,
// outside voice #1) on the table branch — and it is NOT table-specific. An
// unknown fence (```table, today), a code block, raw HTML, and every
// failed-parse fallback in the fence dispatch all take the same path, which is
// why the mask lives in the degrade EMITTERS rather than on the table branch.
//
// The predicate is parseBlankSpec, not the regex alone, so this masks exactly
// what the importer would have turned into a blank: a sentinel the parser keeps
// as literal text (empty canonical) stays literal here too. The regex is
// BLANK_SUB itself — the same source the live tokenizer uses, never a retyped
// copy, so the mask cannot fall behind the grammar it hides.
//
// This is a degrade-path concern ONLY. A `{{…}}` that stays literal by design
// (a ```worked example's body, where blanks are not live) never routes through
// these emitters and is untouched.
const MASKED_BLANK = '______'; // about the width of an unsized blank

export function maskBlankSpecs(text: string): string {
    return text.replace(new RegExp(BLANK_SUB, 'g'), (whole, ...rest) => {
        const groups = rest[rest.length - 1] as
            | { blankCanon?: string; blankAlts?: string }
            | undefined;
        if (typeof groups !== 'object' || groups === null) return whole;
        return parseBlankSpec(unprotectBlankText(groups.blankCanon ?? ''), unprotectBlankText(groups.blankAlts ?? ''))
            ? MASKED_BLANK
            : whole;
    });
}

function inlineMatcher(allowBlanks: boolean): RegExp {
    // Math placeholders + definitions resolve in ANY inline context; blanks only
    // where a blank is allowed (paragraphs / list items, not headings).
    const base = `(?:${MATH_PLACEHOLDER_SUB})|(?:${DEFINITION_SUB})`;
    const pattern = allowBlanks ? `(?:${BLANK_SUB})|${base}` : base;
    return new RegExp(pattern, 'g');
}

// A paragraph whose entire text is a single display-math placeholder becomes a
// block-level mathBlock (rather than an inline mathInline).
export const SOLE_DISPLAY_RE = new RegExp(`^${MATH_OPEN}(\\d+)${MATH_CLOSE}$`);

// The heading tag in full (2026-12-07): `{checkpoint}`, `{checkpoint dol}` and
// `{pagebreak}`, alone or comma-joined in either order — `## Title
// {checkpoint, pagebreak}`. Any tagged heading opens a section; only
// `checkpoint` puts a Check there, and `pagebreak` starts it on a new printed
// page. A brace group holding anything else (an unknown word, a repeat) is not
// a tag and stays in the heading's text, as an unknown `{…}` always has.
const HEADING_TAG_RE = /\s*\{([^{}]*)\}\s*$/;
export interface HeadingTag {
    title: string;
    checkpoint: boolean;
    dol: boolean;
    pageBreak: boolean;
}
export function parseHeadingTag(text: string): HeadingTag | null {
    const m = HEADING_TAG_RE.exec(text);
    if (!m) return null;
    const tag: HeadingTag = { title: text.slice(0, m.index).trim(), checkpoint: false, dol: false, pageBreak: false };
    for (const raw of m[1]!.split(',')) {
        const word = raw.trim().toLowerCase().replace(/\s+/g, ' ');
        if ((word === 'checkpoint' || word === 'checkpoint dol') && !tag.checkpoint) {
            tag.checkpoint = true;
            tag.dol = word === 'checkpoint dol';
        } else if (word === 'pagebreak' && !tag.pageBreak) {
            tag.pageBreak = true;
        } else {
            return null;
        }
    }
    return tag;
}

// A paragraph whose inline content carries a blank can't be a `paragraph`
// (blanks live only inside fillInBlank per the schema), so it becomes a
// fillInBlank block; otherwise a plain paragraph.
export function blockFromInline(content: JSONContent[]): JSONContent {
    return content.some((n) => n.type === 'blank')
        ? fillInBlankNode(content)
        : { type: 'paragraph', content };
}

function fillInBlankNode(content: JSONContent[]): JSONContent {
    // fillInBlank content is (text | mathInline | blank)* — no hardBreak. A soft
    // or hard break inside a problem statement becomes a space so the node stays
    // schema-valid in the editor; merge so the new space joins its neighbour.
    const sanitized = mergeText(
        content.map((n) =>
            n.type === 'hardBreak' ? { type: 'text', text: ' ' } : n,
        ),
    );
    return {
        type: 'fillInBlank',
        attrs: {
            id: crypto.randomUUID(),
            solution: null,
            skills: [],
            workSpace: null,
        },
        content: sanitized,
    };
}

// =============================================================================
// Inline mapping
// =============================================================================

// Walks an inline token's children, tracking the active mark stack, into Tiptap
// inline nodes. `allowBlanks` gates {{…}} parsing — true for paragraphs/list
// items (where a blank promotes the block to a fillInBlank), false for headings
// (which can't hold blanks, so the sentinel stays literal text).
export function mapInline(
    tokens: MdToken[],
    ctx: Ctx,
    allowBlanks: boolean,
): JSONContent[] {
    const out: JSONContent[] = [];
    const marks: string[] = [];
    let warnedLink = false;
    const openLinks: boolean[] = [];

    for (const tok of tokens) {
        switch (tok.type) {
            case 'text':
                emitInline(out, tok.content, marks, allowBlanks, ctx);
                break;
            case 'strong_open':
                marks.push('bold');
                break;
            case 'strong_close':
                removeLast(marks, 'bold');
                break;
            case 'em_open':
                marks.push('italic');
                break;
            case 'em_close':
                removeLast(marks, 'italic');
                break;
            case 'code_inline':
                out.push(textNode(tok.content, [...marks, 'code']));
                break;
            case 's_open':
            case 's_close':
                ctx.warnings.add('Strikethrough isn’t supported and was removed.');
                break;
            case 'softbreak':
                // CommonMark soft break renders as a space.
                emitInline(out, ' ', marks, allowBlanks, ctx);
                break;
            case 'hardbreak':
                out.push({ type: 'hardBreak' });
                break;
            case 'link_open': {
                // S7 (2026-11-15): an https link is kept; anything else keeps
                // its text and drops the address, with one warning.
                const href = canonicalHttpsUrl(attrGet(tok, 'href') ?? '');
                if (href) {
                    marks.push(`${LINK_MARK_PREFIX}${href}`);
                    openLinks.push(true);
                } else {
                    openLinks.push(false);
                    if (!warnedLink) {
                        ctx.warnings.add('Only https links are kept — kept the text, dropped the address.');
                        warnedLink = true;
                    }
                }
                break;
            }
            case 'link_close': {
                if (openLinks.pop()) {
                    for (let i = marks.length - 1; i >= 0; i--) {
                        if (marks[i]!.startsWith(LINK_MARK_PREFIX)) {
                            marks.splice(i, 1);
                            break;
                        }
                    }
                }
                break;
            }
            case 'image':
                // Paragraph images are lifted to image blocks before mapInline
                // sees them; reaching here means a heading or list item, where an
                // image block can't be placed.
                ctx.warnings.add(
                    'Images in headings or list items were skipped — put each image in its own paragraph.',
                );
                break;
            default:
                // Unknown inline (e.g. html_inline with html:false) → keep text.
                if (tok.content)
                    emitInline(out, tok.content, marks, allowBlanks, ctx);
                break;
        }
    }
    return mergeText(out);
}

// Coalesce consecutive text nodes carrying identical marks into one. markdown-it
// emits a separate text token on each side of a soft break, link, etc.; merging
// yields the compact single-run JSON the editor would have stored from authored
// content (and ProseMirror would merge on insert anyway).
function mergeText(nodes: JSONContent[]): JSONContent[] {
    const out: JSONContent[] = [];
    for (const node of nodes) {
        const prev = out[out.length - 1];
        if (
            node.type === 'text' &&
            prev &&
            prev.type === 'text' &&
            sameMarks(prev, node)
        ) {
            prev.text = (prev.text ?? '') + (node.text ?? '');
        } else {
            out.push(node.type === 'text' ? { ...node } : node);
        }
    }
    return out;
}

// ---- Blank bodies are not markdown (2026-10-12) --------------------------
// A `{{…}}` body is the blank grammar's, never markdown's. Left to markdown-it,
// two `*` (or `_`, or backticks) in one blank — `{{=2*a | !2*a+b :: …}}` —
// became emphasis, the blank was split across tokens, and it imported as
// plain text with NO warning. Found building practice banks; bank items refuse
// the symptom (bankImport.ts), and this removes the cause for every surface.
//
// The extractMath / protectEscapedBrackets pattern: on the RAW source, every
// span matching BLANK_SUB (the live tokenizer's own grammar, never a retyped
// copy) has its emphasis characters swapped for private-use sentinels, which
// markdown-it treats as ordinary text. An author's escape (`\*`, the interim
// workaround) collapses to the same sentinel, so it means what it meant.
// makeBlank unprotects its input before parseBlankSpec — answers, mistake
// matchers and feedback carry the real characters into every check — and the
// finished result swaps back anything else (a blank kept literal, a degrade
// path), so no sentinel ever reaches a document.
const BLANK_SENTINELS: Record<string, string> = {
    '*': String.fromCharCode(0xe003),
    _: String.fromCharCode(0xe004),
    '`': String.fromCharCode(0xe005),
};
const BLANK_SENTINEL_RE = new RegExp(`[${Object.values(BLANK_SENTINELS).join('')}]`, 'g');
const BLANK_SENTINEL_CHAR: Record<string, string> = Object.fromEntries(
    Object.entries(BLANK_SENTINELS).map(([c, s]) => [s, c]),
);

export function protectBlankBodies(src: string): string {
    return src.replace(new RegExp(BLANK_SUB, 'g'), (blank) =>
        blank
            .replace(/\\([*_`])/g, (_m, c: string) => BLANK_SENTINELS[c]!)
            .replace(/[*_`]/g, (c) => BLANK_SENTINELS[c]!),
    );
}

function unprotectBlankText(s: string): string {
    return s.replace(BLANK_SENTINEL_RE, (c) => BLANK_SENTINEL_CHAR[c]!);
}

export function restoreBlankSentinels<T>(value: T): T {
    if (typeof value === 'string') return unprotectBlankText(value) as T;
    if (Array.isArray(value)) return value.map(restoreBlankSentinels) as T;
    if (value === null || typeof value !== 'object') return value;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = restoreBlankSentinels(v);
    return out as T;
}

function sameMarks(a: JSONContent, b: JSONContent): boolean {
    return JSON.stringify(a.marks ?? []) === JSON.stringify(b.marks ?? []);
}

// Splits a text run on the inline sentinels — {{blank}} (when allowed) and the
// pre-extracted math placeholder — into text + atom nodes, leftmost match
// winning. A blank with an empty canonical answer is kept as literal text. Math
// placeholders resolve in any inline context (paragraphs, headings, list items);
// blanks only where allowed.
function emitInline(
    out: JSONContent[],
    text: string,
    marks: string[],
    allowBlanks: boolean,
    ctx: Ctx,
): void {
    const re = inlineMatcher(allowBlanks);
    let last = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
        const before = text.slice(last, m.index);
        if (before.length > 0) out.push(textNode(before, marks));

        const g = m.groups ?? {};
        if (g.blankCanon !== undefined) {
            const blank = makeBlank(g.blankCanon, g.blankAlts ?? '', ctx);
            out.push(blank ?? textNode(m[0], marks));
        } else if (g.mathIdx !== undefined) {
            // A display span appearing mid-text can't be a block here, so it
            // renders inline; a standalone display paragraph was already caught
            // by mapParagraphBlocks.
            const span = ctx.spans[Number(g.mathIdx)];
            out.push(
                span
                    ? { type: 'mathInline', attrs: mathAttrs(span.latex, ctx) }
                    : textNode(m[0], marks),
            );
        } else if (g.defInner !== undefined) {
            const def = makeDefinition(g.defInner, marks, ctx);
            out.push(def ?? textNode(m[0], marks));
        } else {
            out.push(textNode(m[0], marks));
        }

        last = m.index + m[0].length;
        if (re.lastIndex === m.index) re.lastIndex++; // defensive: no zero-width loop
    }
    const rest = text.slice(last);
    if (rest.length > 0) out.push(textNode(rest, marks));
}

// A `[[term :: definition]]` inline vocabulary definition → the TERM text run
// carrying a `definition` mark (alongside any active bold/italic/code) whose
// popover content is the definition text (plain text + $inline$ math via
// inlineSchemaContent; the editor's definition dialog adds richer blocks later).
// Split on the FIRST `::` (the DSL's label::detail convention). WITHOUT `::` the
// brackets are a REFERENCE to a ```definitions fence entry (see
// parseDefinitionsFence) — that is the path that carries block content. An empty
// term or definition, or an unresolved reference, keeps the literal `[[…]]`.
//
// A definition's content is a BLOCK array (schema: DefinitionBlock), so the
// inline run is wrapped in one paragraph here. The serializer would normalize an
// un-wrapped array the same way, but emitting the canonical shape directly keeps
// the importer's output identical to what the editor writes.
function makeDefinition(
    inner: string,
    marks: string[],
    ctx: Ctx,
): JSONContent | null {
    const marksList = [...new Set(marks)].map((type) => ({ type }));
    const idx = inner.indexOf('::');

    // No `::` — a REFERENCE to a ```definitions fence entry, matched
    // case-insensitively. This is the block-capable path: the fence holds
    // headings, display math, lists, figures, which an inline `::` cannot.
    // Marking stays teacher-explicit (they typed [[…]]), so the design's
    // never-auto-define guardrail holds.
    if (idx === -1) {
        const term = inner.trim();
        const content = ctx.definitions.get(term.toLowerCase());
        if (content) {
            noteReference(ctx, { text: term, resolution: 'local' });
            return {
                type: 'text',
                text: term,
                marks: [...marksList, { type: 'definition', attrs: { content } }],
            };
        }
        if (ctx.glossary) return resolveAgainstGlossary(term, marksList, ctx, ctx.glossary);
        if (term.length > 0 && ctx.definitions.size > 0) {
            ctx.warnings.add(
                `“${term}” isn’t in a \`\`\`definitions fence — the [[…]] was left as plain text.`,
            );
        }
        return null;
    }

    const term = inner.slice(0, idx).trim();
    const defText = inner.slice(idx + 2).trim();
    if (term.length === 0 || defText.length === 0) return null;
    const content = inlineSchemaContent(defText, ctx);
    if (content.length === 0) return null;
    return {
        type: 'text',
        text: term,
        marks: [
            ...marksList,
            {
                type: 'definition',
                attrs: { content: [{ type: 'paragraph', content }] },
            },
        ],
    };
}

function noteReference(ctx: Ctx, ref: GlossaryReference): void {
    const glossary = ctx.glossary;
    if (!glossary) return;
    const seenKey = `${ref.resolution}\u0000${termKey(ref.text)}`;
    if (glossary.seen.has(seenKey)) return;
    glossary.seen.add(seenKey);
    glossary.references.push(ref);
}

// A `[[term]]` with no fence entry, in a batch import that supplied a course
// glossary (docs/design/glossary.md R2, R9, EN-3). The ONE resolver decides:
// a local definition — under this name or under any name of the store entry
// this text matches — wins; else the store entry, as a KEYED mark carrying a
// baked copy of its body (L3: print and an offline first tap still have
// something to show; the viewer swaps in the live row once it loads). Nothing
// → the literal text, and a reference the importer reports and --strict
// fails on. This replaces the fence-only warning for these runs (EN-15): one
// message per unresolved reference, in the importer's own block.
function resolveAgainstGlossary(
    term: string,
    marksList: { type: string }[],
    ctx: Ctx,
    glossary: GlossaryCtx,
): JSONContent | null {
    const resolution = resolveTerm(term, glossary.localKeys, glossary.store);
    const note = (ref: GlossaryReference): void => noteReference(ctx, ref);
    if (resolution.kind === 'store') {
        const { entry } = resolution;
        note({ text: term, resolution: 'store', id: entry.id });
        return {
            type: 'text',
            text: term,
            marks: [
                ...marksList,
                {
                    type: 'definition',
                    attrs: { content: [...entry.body], glossaryKey: entry.id },
                },
            ],
        };
    }
    if (resolution.kind === 'local') {
        const content = glossary.localContent.get(resolution.localKey) ?? [];
        note({ text: term, resolution: 'local' });
        if (content.length === 0) return null;
        return {
            type: 'text',
            text: term,
            marks: [...marksList, { type: 'definition', attrs: { content } }],
        };
    }
    if (term.length > 0) {
        const candidates = glossary.store
            .filter((e) => !e.retired)
            .flatMap((e) => [e.term, ...Object.values(e.variants)])
            .filter((name): name is string => typeof name === 'string');
        const suggestion = suggestTerm(term, candidates);
        note({ text: term, resolution: 'none', ...(suggestion ? { suggestion } : {}) });
    }
    return null;
}

// parseBlankSpec (the `{{…}}` sigil grammar) + TOLERANCE_RE moved to the shared
// blankSyntax.ts so the editor's live input rule and this importer parse blanks
// identically (imported at the top). makeBlank keeps the importer's rich path
// (inlineSchemaContent, which resolves $math$ in hint/feedback and routes
// warnings to ctx).

// Build a `blank` inline node from its `{{…}}` contents. parseBlankSpec does the
// pure string parse; makeBlank routes its warnings to ctx and builds the rich
// hint / mistake-feedback inline via schemaInlineContent (the SAME canonical
// InlineNode[] shape the MC `::` importer and the editor's blank popover write,
// so serialize's sanitizeInlineNodes / sanitizeMistakeFeedback carry them
// through unchanged). Null (empty answer) → the caller keeps the sentinel as
// literal text.
function makeBlank(canonRaw: string, altsRaw: string, ctx: Ctx): JSONContent | null {
    // The body arrives sentinel-protected (protectBlankBodies); every check
    // downstream must see the author's real characters.
    const spec = parseBlankSpec(unprotectBlankText(canonRaw), unprotectBlankText(altsRaw));
    if (!spec) return null;
    for (const w of spec.warnings) ctx.warnings.add(w);
    // Math-blank checks that need the engine (FG-3's `e`, FG-4's duplicate
    // mistakes, a form key that won't parse) — importer-only, kept out of the
    // editor input rule's bundle.
    if (spec.answerType === 'math') {
        // Seed names are known here only for an activity (meta seedVars); a
        // bank template's or DoL's seed fence is read later, so their `e`
        // check runs on the bound key (formSeedFindings).
        const declared =
            ctx.bankSection || ctx.dolSeedSrc !== undefined
                ? null
                : new Set((ctx.meta?.seedVars ?? []).map((v) => v.name));
        for (const w of mathBlankWarnings(spec, declared)) ctx.warnings.add(w);
    }
    const attrs: Record<string, unknown> = {
        id: crypto.randomUUID(),
        answer: spec.canonical,
        acceptableAnswers: spec.acceptableAnswers,
        interchangeableWithPrevious: spec.interchangeableWithPrevious,
        answerType: spec.answerType,
        ...(spec.caseSensitive ? { caseSensitive: true } : {}),
        ...(spec.equivalence !== undefined ? { equivalence: spec.equivalence } : {}),
        ...(spec.tolerance !== undefined ? { tolerance: spec.tolerance } : {}),
        ...(spec.unit !== undefined ? { unit: spec.unit } : {}),
        ...(spec.acceptableUnits !== undefined
            ? { acceptableUnits: spec.acceptableUnits }
            : {}),
    };
    if (spec.hint) attrs.hint = inlineSchemaContent(spec.hint, ctx);
    if (spec.mistakes.length > 0) {
        attrs.mistakeFeedback = spec.mistakes.map((m) => ({
            match: m.match,
            feedback: inlineSchemaContent(m.feedbackText, ctx),
            ...(m.misconceptionId
                ? { misconceptionId: m.misconceptionId }
                : {}),
        }));
    }
    return { type: 'blank', attrs };
}

// A link rides the string mark list as `link:<href>` (S7), expanded here.
const LINK_MARK_PREFIX = 'link:';

function textNode(text: string, marks: string[]): JSONContent {
    const unique = [...new Set(marks)];
    return unique.length > 0
        ? {
              type: 'text',
              text,
              marks: unique.map((m) =>
                  m.startsWith(LINK_MARK_PREFIX)
                      ? { type: 'link', attrs: { href: m.slice(LINK_MARK_PREFIX.length) } }
                      : { type: m },
              ),
          }
        : { type: 'text', text };
}

// A plain (mark-free, blank-free) inline run from a string.
export function textRun(text: string): JSONContent[] {
    return text.length > 0 ? [{ type: 'text', text }] : [];
}

// =============================================================================
// Small helpers
// =============================================================================

export function findInline(node: TokNode): MdToken | null {
    const child = node.children.find((c) => c.token.type === 'inline');
    return child ? child.token : null;
}

export function headingLevel(tag: string): 1 | 2 | 3 {
    const n = Number(tag.slice(1));
    if (n <= 1) return 1;
    if (n === 2) return 2;
    return 3; // h3–h6 clamp to the editor's deepest level
}

export function sectionBreakNode(title: string, isCheckpoint: boolean, pageBreak = false): JSONContent {
    return {
        type: 'sectionBreak',
        attrs: { title: title.length > 0 ? title : null, isCheckpoint, ...(pageBreak ? { pageBreak: true } : {}) },
    };
}

// Flattened plain text of an inline token's children (marks stripped, breaks →
// space). Used for the section-break title and degraded table/HTML fallbacks.
export function plainText(tokens: MdToken[]): string {
    let s = '';
    for (const t of tokens) {
        if (t.type === 'text' || t.type === 'code_inline') s += t.content;
        else if (t.type === 'softbreak' || t.type === 'hardbreak') s += ' ';
    }
    return s;
}

// Whole-subtree plain text — walks every inline descendant. Degraded fallback
// for unsupported container blocks (tables).
export function collectText(node: TokNode): string {
    const parts: string[] = [];
    const visit = (n: TokNode) => {
        if (n.token.type === 'inline') parts.push(plainText(n.token.children ?? []));
        n.children.forEach(visit);
    };
    visit(node);
    return parts.filter((p) => p.length > 0).join(' ');
}

// A paragraph from raw multi-line text (code fence / HTML fallback), preserving
// line breaks as hardBreaks.
//
// THE ONE CHOKE POINT for degraded source, and therefore where blank specs are
// masked: every `return [rawTextParagraph(node.token.content)]` in the fence
// dispatch is a fallback emitting author source verbatim. Masking here covers
// all of them — including the ones that do not exist yet — instead of asking
// each new degrade branch to remember (see maskBlankSpecs).
export function rawTextParagraph(text: string): JSONContent {
    const lines = maskBlankSpecs(text).replace(/\n+$/, '').split('\n');
    const content: JSONContent[] = [];
    lines.forEach((line, i) => {
        if (i > 0) content.push({ type: 'hardBreak' });
        if (line.length > 0) content.push({ type: 'text', text: line });
    });
    return { type: 'paragraph', content };
}

function removeLast(arr: string[], value: string): void {
    const i = arr.lastIndexOf(value);
    if (i >= 0) arr.splice(i, 1);
}

// =============================================================================
// ```graph fence (Drop 7) — the markdown graph DSL
// -----------------------------------------------------------------------------
// One line per statement; everything after the keyword rides the SAME freeform
// parser the editor answer field uses (parseGraphFormula), so any equation
// format works here too. Example:
//
//   ```graph
//   axes: -10..10, -10..10
//   prompt: Graph the inequality.
//   answer: y > 2x + 1
//   show: point (2, 3) closed
//   options: allow-no-solution
//   ```
//
// answer forms: an equation (plot_function), an inequality (graph_inequality),
// a point list (plot_point), `region (x,y), …` (shade_region), or `none`
// (no-solution trick question, with allow-no-solution implied).
// show forms: `point (x, y) [open|closed] ["label"]`, `line/curve <equation>
// [dashed]`, `expression <formula> [dashed]`, `segment (a,b) (c,d)`,
// `ray (a,b) (c,d) [open|closed]`, `region (x,y), …`.
// No answer lines → a display (static) graph.
// The prompt: line accepts $inline$ math (the editor's prompt field is
// `(text | mathInline)*`); blanks are NOT allowed there.
// =============================================================================

// The document-level math pass never reaches a fence body (extractMath's
// code-span alternative matches the whole ```graph fence and leaves it as-is),
// so the prompt line still carries RAW $…$ here. Extract it locally, append
// the spans to the document table (remapping the fresh 0-based indices to
// global ones), and reuse the shared inline emitter.
export function graphPromptContent(raw: string, ctx: Ctx): JSONContent[] {
    return fenceInline(raw, ctx, false);
}

// Inline content from a fence line: extract its $math$, remap the span indices
// into ctx.spans, and emit inline nodes. `allowBlanks` gates {{…}} parsing —
// false for prompts/objectives (a stray {{ stays literal), true for the faded
// worked-example step lines where a blank IS the point. graphPromptContent is
// the allowBlanks=false wrapper used by the older fences.
export function fenceInline(
    raw: string,
    ctx: Ctx,
    allowBlanks: boolean,
): JSONContent[] {
    if (!raw) return [];
    const base = ctx.spans.length;
    const { text, spans } = extractMath(raw);
    ctx.spans.push(...spans);
    const remapped = text.replace(
        new RegExp(`${MATH_OPEN}(\\d+)${MATH_CLOSE}`, 'g'),
        (_, i: string) => `${MATH_OPEN}${base + Number(i)}${MATH_CLOSE}`,
    );
    // Through the REAL inline parser, then mapInline — the same walk a
    // top-level paragraph gets. Doing it here rather than hand-rolling an
    // emphasis regex is what keeps `**x**` meaning one thing across the whole
    // format; the math has already been lifted out into sentinels (private-use
    // characters markdown-it treats as ordinary text), so no LaTeX reaches
    // CommonMark escaping.
    return mapInline(ctx.inline(remapped), ctx, allowBlanks);
}

// One body block from a worked/faded fence line: a sole $$…$$ line → mathBlock;
// otherwise inline content routed by blockFromInline (a {{…}}-bearing line, when
// allowed, becomes a fillInBlank; else a paragraph). Reused by both example
// fences so worked (allowBlanks=false) and faded (true) build identically.
export function fenceBodyBlock(
    line: string,
    ctx: Ctx,
    allowBlanks: boolean,
): JSONContent {
    const mathOnly = /^\$\$([\s\S]+?)\$\$$/.exec(line);
    if (mathOnly) {
        return {
            type: 'mathBlock',
            attrs: mathAttrs((mathOnly[1] ?? '').trim(), ctx),
        };
    }
    return blockFromInline(fenceInline(line, ctx, allowBlanks));
}

// ---- The shared body-line grammar: lists, headings, images ------------------
// Five surfaces parse LINE-BASED bodies — ```worked, ```faded, ```columns,
// ```reference and ```definitions — and until 2026-08-21 only the last two
// understood list runs, headings and images. The first three turned `- step`
// into a paragraph with a visible dash, which is why the format doc said
// "lists and images inside a worked example or a column are editor-only".
//
// The capability was never missing from the PRODUCT: WorkedExampleChild and
// FadedWorkedExampleChild both accept ImageBlock/BulletListBlock/
// OrderedListBlock, Column.blocks is the full Block union, and the viewer
// renders any registered type through ChildBlocks (no allowlist). Only the
// parser could not say it.
//
// These builders are the ONE home for the regexes and the node shapes, shared
// with parseContentLines below, so the two grouping loops cannot drift into
// two dialects of the same grammar — the reference fence's own header already
// makes that argument for its two surfaces ("one implementation, not two"), and
// this extends it to all five.
export const BODY_BULLET = /^[-*]\s+(.+)$/;
export const BODY_ORDERED = /^\d+[.)]\s+(.+)$/;
export const BODY_HEADING = /^(#{1,3})\s+(.+)$/;
export const BODY_IMAGE = /^!\[([^\]]*)\]\((\S+)\)$/;

/**
 * Join hard-wrapped prose lines into one line, for GLOSSARY bodies only.
 *
 * The fence grammar makes every line its own block (markdown-import-format.md,
 * "Each line is its own block"). That is right for activity fences, where the
 * authoring prompt teaches it, and wrong for the course glossary: its agreed
 * format (glossary.md W-2) wraps prose, and the curriculum file does, so 115
 * of 117 definitions rendered split mid-sentence (playtest sweep 2026-11-12).
 * The teacher-guide fence met the same problem and left the line grammar
 * (parseTeacherGuideFence); a glossary body keeps it for its structure, so
 * only prose is joined: a line is prose unless parseContentLines would read
 * it as something else (a list item, heading, image, `$$` display maths, or
 * a title:/axes:/graph: line). A blank line still ends a paragraph.
 */
export function joinWrappedProse(src: string): string {
    const structural = (line: string): boolean =>
        BODY_BULLET.test(line) ||
        BODY_ORDERED.test(line) ||
        BODY_HEADING.test(line) ||
        BODY_IMAGE.test(line) ||
        line.startsWith('$$') ||
        matchDirective(line, FENCE_GRAMMAR.reference) !== null;
    const out: string[] = [];
    let prose = false;
    for (const raw of src.split('\n')) {
        const line = raw.trim();
        if (line && prose && !structural(line)) {
            out[out.length - 1] = `${out[out.length - 1]} ${line}`;
            continue;
        }
        out.push(raw);
        prose = line !== '' && !structural(line);
    }
    return out.join('\n');
}

export function listBlockFrom(
    type: 'bulletList' | 'orderedList',
    items: JSONContent[][],
): JSONContent {
    return {
        type,
        content: items.map((content) => ({
            type: 'listItem',
            content: [{ type: 'paragraph', content }],
        })),
    };
}

export function headingBlockFrom(m: RegExpExecArray, ctx: Ctx): JSONContent {
    return {
        type: 'heading',
        attrs: { level: (m[1] ?? '#').length },
        content: fenceInline((m[2] ?? '').trim(), ctx, false),
    };
}

export function imageBlockFrom(
    m: RegExpExecArray,
    ctx: Ctx,
    surface: string,
): JSONContent | null {
    const src = (m[2] ?? '').trim();
    if (!src) {
        ctx.warnings.add(`${surface}: an image with no URL was skipped.`);
        return null;
    }
    return {
        type: 'image',
        attrs: { id: crypto.randomUUID(), src, alt: m[1] ?? '', caption: '' },
    };
}

/**
 * Group already-directive-stripped lines into body blocks. The caller removes
 * its own `title:`-style lines first, because the surfaces disagree about them
 * (an example's last title wins; a panel's first one sticks) and unifying that
 * would be a behaviour change disguised as a refactor.
 *
 * THE ONE SUBTLE RULE — a line carrying a `{{…}}` is never a list item when
 * blanks are live. In a faded example `1. Factor {{x+2}}` is a fill-in STEP,
 * which is the whole point of the block; grouping it into an ordered list would
 * both destroy the blank's block and double-number it against the (a)/(b) step
 * letters `showStepLabels` already draws. When blanks are NOT live (a worked
 * example, where `{{…}}` stays literal text) there is no step to protect, so
 * such a line groups like any other.
 */
export function parseBodyLines(
    lines: readonly string[],
    ctx: Ctx,
    allowBlanks: boolean,
    surface: string,
): JSONContent[] {
    const blocks: JSONContent[] = [];
    let list: {
        type: 'bulletList' | 'orderedList';
        items: JSONContent[][];
    } | null = null;

    const flushList = (): void => {
        if (!list) return;
        blocks.push(listBlockFrom(list.type, list.items));
        list = null;
    };

    for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line) {
            flushList();
            continue;
        }

        const isStep = allowBlanks && line.includes('{{');
        const bullet = isStep ? null : BODY_BULLET.exec(line);
        const ordered = bullet || isStep ? null : BODY_ORDERED.exec(line);
        if (bullet || ordered) {
            const type = bullet ? 'bulletList' : 'orderedList';
            const text = (bullet?.[1] ?? ordered?.[1] ?? '').trim();
            if (!list || list.type !== type) {
                flushList();
                list = { type, items: [] };
            }
            list.items.push(fenceInline(text, ctx, allowBlanks));
            continue;
        }
        flushList();

        const heading = BODY_HEADING.exec(line);
        if (heading) {
            blocks.push(headingBlockFrom(heading, ctx));
            continue;
        }

        const image = BODY_IMAGE.exec(line);
        if (image) {
            const block = imageBlockFrom(image, ctx, surface);
            if (block) blocks.push(block);
            continue;
        }

        blocks.push(fenceBodyBlock(line, ctx, allowBlanks));
    }
    flushList();
    return blocks;
}

// Attrs-stored inline content (MC choices/feedback/solution, matching sides,
// ordering items) lives in the CANONICAL schema shape — the NodeViews write it
// that way and read it back through activityInlineToTiptap, which requires
// `marks` arrays and `math_inline` (not Tiptap's bare text / `mathInline`).
// Node content (prompts) stays Tiptap-shaped; only attrs convert here.
export function schemaInlineContent(raw: string, ctx: Ctx): InlineNode[] {
    return tiptapInlineToActivity(graphPromptContent(raw, ctx));
}

// Canonical inline content from text that has ALREADY been through the
// document-level math pass — i.e. INLINE text carrying <index> math
// placeholders, not raw $…$. Blank hint / mistake feedback live inline in a
// paragraph, so their $math$ was lifted into ctx.spans with the rest of the
// document up front; resolve those existing placeholders directly here.
// Deliberately NOT schemaInlineContent (the FENCE path) — that re-runs extractMath
// and re-bases the span indices, which double-counts a placeholder that was
// already resolved (a mid-text $x$ in a hint would point at the wrong span).
// allowBlanks is false: a blank can't nest inside another blank's feedback.
export function inlineSchemaContent(placeholdered: string, ctx: Ctx): InlineNode[] {
    const out: JSONContent[] = [];
    emitInline(out, placeholdered, [], false, ctx);
    return tiptapInlineToActivity(out);
}
// Plain-string fields — a `title:` line, a rubric criterion — never pass
// through markdown-it's inline parse, so its backslash escapes were never
// undone: `title: Pay \$3.36` stored, and showed, the backslash (found on the
// first catalogue files to put money in a title or a rubric, 701, 2026-10-12).
// Undo CommonMark's escapes (a backslash before any ASCII punctuation) for
// these fields exactly as prose gets them. Applied AFTER any field split, so a
// separator is still a separator.
const MD_ESCAPE = /\\([!-/:-@[-`{-~])/g;
export function unescapeMarkdown(s: string): string {
    return s.replace(MD_ESCAPE, '$1');
}

// EXCEPT `\$` in a field the viewer renders with MathText (a worked or faded
// example's title, which carries $…$ maths since 2026-11-20). MathText reads
// `\$` as a literal dollar itself, and only the escape keeps "Costs \$5, then
// $x$" from pairing `$5, then $` as maths (stress test 2026-11-20; ruled
// 2026-12-04). Every other escape is undone, as unescapeMarkdown does.
const MD_ESCAPE_BUT_DOLLAR = /\\([!-#%-/:-@[-`{-~])/g;
export function unescapeMarkdownForMathText(s: string): string {
    return s.replace(MD_ESCAPE_BUT_DOLLAR, '$1');
}
