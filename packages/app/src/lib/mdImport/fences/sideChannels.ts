// fences/sideChannels.ts — the side channels: reference panel content, ```teacher-guide, ```reference, ```seed, ```meta, ```definitions.
// Part of the paste/batch markdown importer; the public entry is lib/markdownToTiptap.ts.
// Split out of that file by review C9 (docs/design/c9-importer-fence-table.md); the code is unchanged.

import { MAX_ACTIVITY_MINUTES } from '../../activityMinutes';
import { everyKeyHandled, matchDirective, type ReaderKey } from '../directives';
import { FENCE_GRAMMAR, readerKeys } from '../fenceGrammar';
import { normalizeTags } from '../../normalizeTags';
import { asPedagogicalRole } from '../../pedagogicalRole';
import { listSpecFromText, literalSeedSyntax, modeOfSampleNames, modeOfSampleWarning, seedReferenceFindings, type SeedVarProblem, seedVarProblems } from '../../seedRules';
import { tiptapToDefinitionContent } from '../../serialize';
import { parseWorkSpace } from '../../workSpaceUnits';
import { ACTIVITY_TYPES, type SeedVarSpec, type SeedVar as SeedVarType } from '@activity/schema';
import type { JSONContent } from '@tiptap/react';
import { DEFAULT_CHOICE_AXIS, EMPTY_WINDOW, parseShowDrawable } from './plots';
import { BODY_BULLET, BODY_HEADING, BODY_IMAGE, BODY_ORDERED, extractMath, fenceBodyBlock, fenceInline, headingBlockFrom, imageBlockFrom, listBlockFrom, MATH_CLOSE, MATH_OPEN, unescapeMarkdown } from '../inline';
import { type Ctx, type ImportedMeta, nest } from '../model';

// ```reference fence — content for the activity's REFERENCE PANEL (the
// summonable resources window students consult while working + the print-top
// box). A side channel: blocks accumulate on ctx.refPanelBlocks and the fence
// contributes nothing to the body. Line grammar:
//   title: Formula sheet          panel title (first authored title sticks)
//   $$…$$                         a displayed equation
//   - item  /  1. item            consecutive lines group into one list
//   # / ## / ### Heading          a heading (three levels)
//   ![alt](https://…)             an image
//   axes: -5..5, -5..5            window for the NEXT figure (default ±10)
//   graph: <show-spec>            a drawable, in the shared show:/choice
//                                 grammar (point/line/curve/segment/ray/region)
//   anything else                 a paragraph ($inline$ math ok; {{…}} stays
//                                 literal — panel content is never gradeable)
//
// CONSECUTIVE graph: lines draw on ONE shared grid (option B, author-ruled):
// "these two lines are parallel" needs both lines on the same figure. Any
// other line ends the figure; a later graph: run starts a new one. Same
// "lines that touch merge" spirit as the paragraph rule.
//
// Returns false (→ the whole fence degrades to plain text) only when NOTHING
// in it parsed to a block; a bad graph:/axes: line warns and is skipped so one
// typo never sinks a whole formula sheet.
// The shared LINE GRAMMAR behind the ```reference and ```definitions fences.
// One implementation, not two: a formula sheet and a rich definition accept the
// same vocabulary ($$…$$, list runs, #-headings, images, graph: runs, axes:),
// so a teacher — or an AI writing to the format doc — learns it once.
//
// `surface` prefixes the warnings ("Reference sheet: …" / "Definition: …") so a
// message still says which fence it came from.
export function parseContentLines(
    src: string,
    ctx: Ctx,
    surface: string,
): { blocks: JSONContent[]; title: string | undefined } {
    const blocks: JSONContent[] = [];
    let title: string | undefined;

    // Pending run state. A list run and a figure run are mutually exclusive
    // (any line that isn't part of the run flushes it).
    let list: { type: 'bulletList' | 'orderedList'; items: JSONContent[][] } | null = null;
    let figure: { drawables: Record<string, unknown>[] } | null = null;
    // Window for the NEXT figure, set by an axes: line; consumed by the run it
    // precedes, then back to the default.
    let pendingAxis: typeof DEFAULT_CHOICE_AXIS | null = null;

    const flushList = (): void => {
        if (!list) return;
        blocks.push(listBlockFrom(list.type, list.items));
        list = null;
    };
    const flushFigure = (): void => {
        if (!figure) return;
        if (figure.drawables.length > 0) {
            blocks.push({
                type: 'graphFigure',
                attrs: {
                    id: crypto.randomUUID(),
                    axis: pendingAxis ?? DEFAULT_CHOICE_AXIS,
                    drawables: figure.drawables,
                },
            });
        }
        figure = null;
        pendingAxis = null;
    };

    for (const rawLine of src.split('\n')) {
        const line = rawLine.trim();
        if (!line) {
            flushList();
            flushFigure();
            continue;
        }

        const directive = matchDirective(line, FENCE_GRAMMAR.reference);
        if (directive?.key === 'title') {
            flushList();
            flushFigure();
            const v = unescapeMarkdown(directive.value);
            if (v && title === undefined) title = v;
            continue;
        }

        if (directive?.key === 'axes') {
            flushList();
            flushFigure();
            const a = /^(-?[\d.]+)\s*\.\.\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\.\.\s*(-?[\d.]+)$/.exec(
                directive.value,
            );
            if (!a) {
                ctx.warnings.add(
                    `${surface}: axes must look like "-5..5, -5..5" — the line was skipped.`,
                );
                continue;
            }
            if (!(Number(a[2]) > Number(a[1])) || !(Number(a[4]) > Number(a[3]))) {
                ctx.warnings.add(`${surface}: ${EMPTY_WINDOW} — the line was skipped.`);
                continue;
            }
            pendingAxis = {
                ...DEFAULT_CHOICE_AXIS,
                xMin: Number(a[1]),
                xMax: Number(a[2]),
                yMin: Number(a[3]),
                yMax: Number(a[4]),
            };
            continue;
        }

        if (directive?.key === 'graph') {
            flushList();
            const r = parseShowDrawable(directive.value);
            if (!r.ok) {
                ctx.warnings.add(
                    `${surface}: ${r.message} — the graph line was skipped.`,
                );
                continue;
            }
            if (r.drawable.kind === 'expression') {
                ctx.warnings.add(
                    `${surface}: a graph figure can’t use “expression” (it needs the calculator) — the line was skipped.`,
                );
                continue;
            }
            figure = figure ?? { drawables: [] };
            figure.drawables.push(r.drawable);
            continue;
        }

        // Anything below is a non-figure block line.
        flushFigure();

        const bullet = BODY_BULLET.exec(line);
        const ordered = bullet ? null : BODY_ORDERED.exec(line);
        if (bullet || ordered) {
            const type = bullet ? 'bulletList' : 'orderedList';
            const text = (bullet?.[1] ?? ordered?.[1] ?? '').trim();
            if (!list || list.type !== type) {
                flushList();
                list = { type, items: [] };
            }
            list.items.push(fenceInline(text, ctx, false));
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

        blocks.push(fenceBodyBlock(line, ctx, false));
    }
    flushList();
    flushFigure();
    return { blocks, title };
}

// The ```teacher-guide fence (curriculum D50; docs/design/teacher-guides.md
// TG-2). Its body is ORDINARY markdown — the guides are written as plain
// `## heading` / paragraph / `- bullet` text, wrapped lines and all — so it
// goes through the real block parser, not the reference fence's one-line-
// per-block grammar (which would split every wrapped line into its own
// paragraph). Then it is narrowed to prose: anything else is dropped with a
// warning naming it. Section names, order and the word cap are the
// curriculum's to check (check_guides.py), deliberately not restated here.
const GUIDE_TIPTAP_TYPES = new Set([
    'paragraph',
    'heading',
    'mathBlock',
    'bulletList',
    'orderedList',
]);

export function parseTeacherGuideFence(src: string, ctx: Ctx): void {
    if (ctx.teacherGuideBlocks) {
        ctx.warnings.add(
            'Teacher guide: only one ```teacher-guide fence per activity — the later one was ignored.',
        );
        return;
    }
    // Lift the fence's maths into the SHARED span table (the fenceInline
    // pattern): the outer extractMath skipped this text as a code fence.
    const base = ctx.spans.length;
    const { text, spans } = extractMath(src);
    ctx.spans.push(...spans);
    const remapped = text.replace(
        new RegExp(`${MATH_OPEN}(\\d+)${MATH_CLOSE}`, 'g'),
        (_, i: string) => `${MATH_OPEN}${base + Number(i)}${MATH_CLOSE}`,
    );
    // A child context: its own warnings (prefixed below) and no side channels
    // of its own — a fence nested in a guide is not a reference sheet.
    const child: Ctx = {
        ...ctx,
        warnings: new Set(),
        refPanelBlocks: [],
        figureProblems: [],
        proseOnly: true,
    };
    const mapped = ctx.mapBlocks(nest(ctx.parseBlock(remapped)), child);
    for (const w of child.warnings) ctx.warnings.add(`Teacher guide: ${w}`);
    const kept: JSONContent[] = [];
    const dropped = new Set<string>();
    for (const block of mapped) {
        if (GUIDE_TIPTAP_TYPES.has(block.type ?? '')) kept.push(block);
        else dropped.add(block.type ?? 'unknown');
    }
    if (dropped.size > 0) {
        ctx.warnings.add(
            `Teacher guide: only headings, paragraphs, lists and maths are kept — dropped: ${[...dropped].sort().join(', ')}.`,
        );
    }
    if (kept.length === 0) {
        ctx.warnings.add('Teacher guide: the fence had no text to keep.');
        return;
    }
    ctx.teacherGuideBlocks = kept;
}

export function parseReferenceFence(src: string, ctx: Ctx): boolean {
    const { blocks, title } = parseContentLines(src, ctx, 'Reference sheet');
    if (blocks.length === 0) {
        ctx.warnings.add(
            'Reference sheet: needs at least one content line — imported as plain text.',
        );
        return false;
    }
    ctx.refPanelBlocks.push(...blocks);
    if (title && ctx.refPanelTitle === undefined) ctx.refPanelTitle = title;
    return true;
}

// The ```definitions fence — rich vocabulary definitions, referenced from the
// body by [[term]]. Entries are separated by a `---` line and headed by
// `term: <word>`; the rest of each entry is the shared line grammar above.
//
// This is the block-capable half of the definition import story; the inline
// `[[term :: definition]]` form is unchanged and still right for a one-liner.
// See docs/design/definition-rich-content.md §6.
//
// Parsed in a PRE-PASS over the token list (collectDefinitionFences), before any
// body block is mapped, so a [[term]] reference resolves no matter whether it
// appears above or below the fence.
// The ```meta fence — activity-level metadata (taxonomy arc Drop 2).
//
// Plain `key: value` lines, no nesting, no runs — deliberately the simplest
// grammar in this file, because it is the one an AI writes on EVERY paste and
// the one a teacher is most likely to hand-edit:
//
//     ```meta
//     title: Factoring Trinomials
//     course: Algebra I
//     unit: Quadratics
//     tags: factoring, vertex form, word problems
//     role: lesson
//     ```
//
// Tags normalize through normalizeTags — the SAME function the drawer's chip
// input uses, which is the whole point of that function existing (R5). A second
// normalization here would fragment the vocabulary between the two write paths
// the arc created, which is exactly the failure the single-function rule exists
// to prevent.
//
// Unknown keys warn rather than fail: the fence is metadata, and a typo'd key
// must never cost the author the body content in the same paste.
/**
 * Read one enum-valued meta key, or warn and skip. Values are matched
 * case-insensitively with spaces/hyphens folded to underscores, so an author
 * (or an AI) writing "Exit Ticket" lands on `exit_ticket` rather than being
 * told off for formatting.
 */
function metaEnum<T extends string>(
    key: string,
    raw: string,
    allowed: readonly T[],
    ctx: Ctx,
): T | undefined {
    const value = raw.toLowerCase().replace(/[\s-]+/g, '_');
    if ((allowed as readonly string[]).includes(value)) return value as T;
    ctx.warnings.add(
        `Meta: ${key} “${raw}” isn’t one of ${allowed.join(', ')} — it was skipped.`,
    );
    return undefined;
}

// ```seed — seeded per-student variables (wishlist #6, R7): strictly flat
// `name: spec` lines, one variable each. Specs (D2):
//   a: int 2..9
//   p: list 1.50, 1.75, 2.25, 2.50
//   data: sample 8 of 55..99
// Bad lines warn and are skipped (the meta-fence posture) — the D7 cross-
// checks below catch a declaration that ends up missing.
/** `int 2..9`, `list 1.5, 2`, `sample 8 of 55..99` → a spec, or null when unreadable. */
function parseSeedSpecText(spec: string): SeedVarSpec | null {
    const intM = /^int\s+(-?\d+)\s*\.\.\s*(-?\d+)$/.exec(spec);
    if (intM) return { kind: 'int', min: Number(intM[1]), max: Number(intM[2]) };
    const sampleM = /^sample\s+(\d+)\s+of\s+(-?\d+)\s*\.\.\s*(-?\d+)$/.exec(spec);
    if (sampleM) return { kind: 'sample', n: Number(sampleM[1]), min: Number(sampleM[2]), max: Number(sampleM[3]) };
    const listM = /^list\s+(.+)$/.exec(spec);
    // Keeps the author's spellings (1.50) for display; values stay numbers.
    if (listM) return listSpecFromText(listM[1] ?? '');
    return null;
}

function seedProblemForFence(name: string, kind: SeedVarSpec['kind'], problem: SeedVarProblem): string {
    switch (problem.code) {
        case 'name-shape':
            return `\u201c${name}\u201d \u2014 variable names are lowercase letters/digits/underscores, starting with a letter. Skipped.`;
        case 'name-reserved':
            return `\u201c${name}\u201d is a reserved name (math constant/function, or x/y). Pick another. Skipped.`;
        case 'name-duplicate':
            return `\u201c${name}\u201d is declared twice \u2014 kept the first declaration.`;
        case 'range-order':
            return `\u201c${name}\u201d \u2014 ${kind} min must be \u2264 max. Skipped.`;
        case 'sample-too-many':
            return `\u201c${name}\u201d \u2014 sample asks for ${problem.n} distinct values from a range of ${problem.range}. Skipped.`;
        case 'list-not-numbers':
            return `\u201c${name}\u201d \u2014 list values must all be numbers. Skipped.`;
    }
}

export function parseSeedFence(src: string, ctx: Ctx): void {
    const meta: ImportedMeta = ctx.meta ?? {};
    const vars: SeedVarType[] = [...(meta.seedVars ?? [])];
    const warn = (msg: string): void => { ctx.warnings.add('Seed: ' + msg); };
    const problem = (msg: string): void => {
        ctx.seedProblems.push(msg);
        warn(msg);
    };
    if (ctx.bankSection) {
        problem('a ```seed fence inside a bank template — a bank declares its variables once, in the file\u2019s own ```seed fence.');
        return;
    }
    for (const rawLine of src.split('\n')) {
        const line = rawLine.trim();
        if (line === '') continue;
        // Practice-bank grammar (PB-6), refused in activities until an authored
        // activity needs it (BE-2). Checked BEFORE the name-line parse: `where
        // t6: …` doesn't match it, and `where: …` would otherwise read as a
        // variable called "where".
        if (/^where\b[^:]*:/.test(line)) {
            problem(`\u201c${line}\u201d \u2014 \`where\` constraints work only in practice banks for now; an activity can\u2019t use them yet.`);
            continue;
        }
        if (/^[A-Za-z_][A-Za-z0-9_]*\s*:\s*=/.test(line)) {
            problem(`\u201c${line}\u201d \u2014 derived variables (\`name: = expression\`) work only in practice banks for now; an activity can\u2019t use them yet.`);
            continue;
        }
        const m = /^([A-Za-z_][A-Za-z0-9_]*)\s*:\s*(.*)$/.exec(line);
        if (!m) { warn(`\u201c${line}\u201d isn\u2019t a \`name: spec\` line and was skipped.`); continue; }
        const name = m[1] ?? '';
        const specText = (m[2] ?? '').trim();
        const spec = parseSeedSpecText(specText);
        // The rules are shared with the settings drawer's panel (seedRules.ts);
        // the first problem is reported, worded for a file author.
        const found = seedVarProblems(name, spec ?? { kind: 'int', min: 0, max: 0 }, vars.map((v) => v.name))[0];
        const nameProblem = found && found.code.startsWith('name-');
        if (!spec && !nameProblem) {
            warn(`\u201c${name}: ${specText}\u201d \u2014 specs are \u201cint MIN..MAX\u201d, \u201clist v1, v2, \u2026\u201d, or \u201csample N of MIN..MAX\u201d. Skipped.`);
            continue;
        }
        if (found) {
            warn(seedProblemForFence(name, spec?.kind ?? 'int', found));
            continue;
        }
        vars.push({ name, spec: spec! });
    }
    if (vars.length > 0) {
        meta.seedVars = vars;
        ctx.meta = meta;
    }
}

// Seed and blank syntax that would print as written, whatever any fence
// declares (Fable print stress pass F19). Over the WHOLE body, DoL section
// included: its own seed fence does not make `\seed{c+d}` a name.
export function warnLiteralSeedSyntax(blocks: JSONContent[], ctx: Ctx): void {
    const literal = literalSeedSyntax(blocks);
    for (const expr of literal.seedExpressions) {
        ctx.warnings.add(
            `Seed: \\seed{${expr}} — \\seed takes one variable name, so this prints as red source. Declare the value in the \`\`\`seed fence (\`name: = ${expr}\`) and write \\seed{name}.`,
        );
    }
    for (const blank of literal.literalBlanks) {
        ctx.warnings.add(
            `“${blank}” will print as written: answer blanks work only in fill-in text, not in a choice, prompt or list. For a computed value, declare it in the \`\`\`seed fence (\`name: = expression\`) and write {name}.`,
        );
    }
}

// The D7/R2/R3 cross-checks: every reference resolves, every declaration is
// used, no reference hides inside latex, and seeded blanks don't carry
// literal numeric mistake matchers (seed-dependent noise). Warnings only —
// the batch importer's --strict turns them into failures, which is the fence.
export function validateSeedReferences(blocks: JSONContent[], ctx: Ctx): void {
    const declared = (ctx.meta?.seedVars ?? []).map((v) => v.name);
    // The checks are shared with the settings drawer's panel (seedRules.ts);
    // this side words them for a file author.
    const f = seedReferenceFindings(blocks, declared, blocks.length > 0);
    if (declared.length === 0) {
        // No fence: a brace-shaped reference is probably a forgotten ```seed.
        if (f.undeclaredText.length > 0) {
            ctx.warnings.add(
                `Seed: found {${f.undeclaredText.join('}, {')}} in the text but no \`\`\`seed fence \u2014 students would see the braces literally.`,
            );
        }
        return;
    }
    for (const name of f.undeclaredText) {
        ctx.warnings.add(`Seed: {${name}} isn\u2019t declared in the \`\`\`seed fence \u2014 it will render literally.`);
    }
    for (const name of f.undeclaredData) {
        ctx.warnings.add(`Seed: data variable \u201c${name}\u201d isn\u2019t declared in the \`\`\`seed fence.`);
    }
    for (const name of f.bareInMaths) {
        // R2: {a} inside math is a brace group, so the letter would render.
        ctx.warnings.add(
            `Seed: {${name}} appears inside math ($\u2026$) \u2014 a bare {name} in maths is a brace group, so students would see the letter. Write \\seed{${name}} inside the dollars instead.`,
        );
    }
    for (const name of f.unused) {
        ctx.warnings.add(`Seed: \u201c${name}\u201d is declared but nothing references it.`);
    }
    for (const match of f.literalMatchers) {
        // R3: a literal numeric matcher on a seeded blank fires for one seed.
        ctx.warnings.add(
            `Seed: mistake matcher \u201c${match}\u201d is a literal number on a seeded blank \u2014 write it as an expression over the variables so it matches every student\u2019s own values.`,
        );
    }
    for (const { name, answer } of f.unboundInGap) {
        // A gap answer whose seed name the grader won't bind marks everyone wrong.
        ctx.warnings.add(
            `Seed: the \\gap answer \u201c${answer}\u201d means \u201c${name}\u201d, but inside an equation a multi-letter name reads as separate letters (even as \\seed{${name}}), so it is never replaced by each student\u2019s value and every student would be marked wrong. Rename the variable to one letter, or use a {{=${name}}} blank outside the maths.`,
        );
    }
    // A `sample` draws DISTINCT values, so mode() of one has no real answer
    // (2026-11-20). Blanks AND math gaps; the rule and its wording live in seedRules.
    const samples = (ctx.meta?.seedVars ?? []).filter((v) => v.spec.kind === 'sample').map((v) => v.name);
    for (const name of modeOfSampleNames(blocks, samples)) ctx.warnings.add(modeOfSampleWarning(name));
}

const isMetaKey = (key: string): key is ReaderKey<typeof FENCE_GRAMMAR.meta> =>
    readerKeys(FENCE_GRAMMAR.meta).includes(key);

export function parseMetaFence(src: string, ctx: Ctx): void {
    const meta: ImportedMeta = ctx.meta ?? {};
    for (const rawLine of src.split('\n')) {
        const line = rawLine.trim();
        if (line === '') continue;
        const m = /^([A-Za-z_]+)\s*:\s*(.*)$/.exec(line);
        if (!m) {
            ctx.warnings.add(
                `Meta: “${line}” isn’t a \`key: value\` line and was skipped.`,
            );
            continue;
        }
        const key = (m[1] ?? '').toLowerCase();
        const value = (m[2] ?? '').trim();
        // The RESERVED NAMESPACE, checked before every other arm including the
        // empty-value guard: `x_*` is the curriculum builder's own metadata
        // (which review items target which skills, and so on). We store
        // nothing, read nothing and validate nothing — we only agree not to
        // warn, so that the .md can stay the single source of truth for an
        // activity instead of growing a sidecar file. Recorded rather than
        // dropped: see ImportedMeta.reservedKeys for why silence alone is the
        // wrong default.
        if (key.startsWith('x_')) {
            meta.reservedKeys = [...new Set([...(meta.reservedKeys ?? []), key])];
            continue;
        }
        if (value === '') {
            ctx.warnings.add(`Meta: “${key}:” had no value and was skipped.`);
            continue;
        }
        if (!isMetaKey(key)) {
            ctx.warnings.add(
                `Meta: “${key}” isn’t a recognized key (${FENCE_GRAMMAR.meta.directives.join(', ')}, and — for catalogue files — ${FENCE_GRAMMAR.meta.catalogueDirectives.join(', ')}) and was skipped.`,
            );
            continue;
        }
        switch (key) {
            case 'title':
                meta.title = value;
                break;
            case 'course':
                meta.course = value;
                break;
            case 'unit':
                meta.unit = value;
                break;
            case 'key':
                // Row IDENTITY, not document content. Carried out to the batch
                // importer and dropped everywhere else — a paste into the app
                // has no row to identify, so this key is inert there.
                meta.sourceKey = value;
                break;
            case 'skill': {
                // Exactly one primary skill (the curriculum model's rule: an
                // activity targets exactly one). A comma here is the author
                // reaching for the plural key, so name it rather than silently
                // taking the whole string as one id.
                if (value.includes(',')) {
                    ctx.warnings.add(
                        `Meta: skill “${value}” lists more than one id — an activity targets exactly ONE primary skill. Put the others in “supporting_skills”. Ignored.`,
                    );
                    break;
                }
                meta.primarySkill = value;
                break;
            }
            case 'minutes': {
                // PP-5: whole minutes, 1–120. Out of range or not a whole
                // number is named and ignored, never clamped: a clamped 120
                // would put a made-up figure on a teacher's plan.
                const n = /^\d+$/.test(value) ? Number(value) : NaN;
                if (!(n >= 1 && n <= MAX_ACTIVITY_MINUTES)) {
                    ctx.warnings.add(
                        `Meta: minutes “${value}” must be a whole number from 1 to ${MAX_ACTIVITY_MINUTES}. Ignored.`,
                    );
                    break;
                }
                meta.minutes = n;
                break;
            }
            case 'chain_role': {
                const v = metaEnum(
                    'chain role', value,
                    ['part', 'consolidation'] as const, ctx,
                );
                if (v) meta.chainRole = v;
                break;
            }
            case 'dol_skills': {
                // D65 DL-1: the DoL's skills, in item order; the first is the
                // primary item's and must equal `skill:` (dolImport checks).
                const ids = value.split(',').map((s) => s.trim()).filter((s) => s !== '');
                if (ids.length > 0) meta.dolSkills = ids;
                break;
            }
            case 'dol_rubric_levels': {
                // D65 DL-11: one level per primary-rubric line, in order.
                const levels = value.split(',').map((s) => s.trim()).filter((s) => s !== '');
                if (levels.length > 0) meta.dolRubricLevels = levels;
                break;
            }
            case 'supporting_skills': {
                const ids = [...new Set(
                    value.split(',').map((s) => s.trim()).filter((s) => s !== ''),
                )];
                if (ids.length > 0) meta.supportingSkills = ids;
                break;
            }
            case 'skills':
                // NAMED, not swept into the default arm. `skill` and `skills`
                // differ by one character and carry different meanings, and the
                // plural is the likelier typo — it would leave the activity with
                // no primary skill at all, which is why the plural key is spelled
                // `supporting_skills` instead.
                ctx.warnings.add(
                    'Meta: “skills” isn’t a key — the primary skill is “skill” (exactly one) and any others go in “supporting_skills”. Ignored.',
                );
                break;
            case 'tags': {
                const tags = normalizeTags(value.split(','));
                // Accumulate across fences and across repeated tags: lines,
                // matching how ```reference blocks append rather than replace.
                if (tags.length > 0) {
                    meta.tags = normalizeTags([...(meta.tags ?? []), ...tags]);
                }
                break;
            }
            case 'submissionmode':
            case 'submission': {
                const v = metaEnum(
                    'submission mode', value,
                    ['single', 'locked', 'free'] as const, ctx,
                );
                if (v) meta.submissionMode = v;
                break;
            }
            // ⚰ RETIRED KEYS, named rather than swept into the default arm's
            // "isn't a recognized key". A file written against the old format
            // deserves a sentence that says what happened to its setting, not
            // one implying a typo. `revision:` governed resubmission after a
            // final submit — and there is no submit — and `grading:` was never
            // a fence key at all, but it is listed in the same breath in the
            // docs it is being removed from (R4).
            case 'revisionmode':
            case 'revision':
            case 'gradingmode':
            case 'grading':
                ctx.warnings.add(
                    `Meta: “${key}” was removed — re-checking is governed by “submission” (free / locked / single), and grading is decided per question by what kind it is. Ignored.`,
                );
                break;
            case 'type':
            case 'activitytype': {
                const v = metaEnum(
                    'activity type', value,
                    ACTIVITY_TYPES,
                    ctx,
                );
                if (v) meta.activityType = v;
                break;
            }
            case 'feedback':
            case 'answerfeedback': {
                const v = metaEnum(
                    'answer feedback', value,
                    ['immediate', 'on_check'] as const, ctx,
                );
                if (!v) break;
                // `immediate` is RESERVED, not active (R3). Accepted so a file
                // written for it keeps parsing, but the author is told plainly
                // rather than left to discover it from behaviour.
                if (v === 'immediate') {
                    ctx.warnings.add(
                        'Meta: feedback “immediate” is reserved and not active yet — this activity will behave as “on_check” (correctness appears when the student checks).',
                    );
                }
                meta.answerFeedback = v;
                break;
            }
            case 'calculator': {
                const v = metaEnum(
                    'calculator', value,
                    ['off', 'scientific', 'graphing'] as const, ctx,
                );
                if (v) meta.calculatorMode = v;
                break;
            }
            case 'work':
            case 'workspace': {
                // Lines, inches, centimetres, millimetres or bare rem — see
                // lib/workSpaceUnits.ts for why the fence takes all of them and
                // why the doc leads with lines (ruling D6).
                const rem = parseWorkSpace(value);
                if (rem === null) {
                    ctx.warnings.add(
                        `Meta: work “${value}” isn’t an amount of space — try “3 lines”, “1in”, “2.5cm” or a plain number of rem. Ignored.`,
                    );
                    break;
                }
                meta.workSpace = rem;
                break;
            }
            case 'role': {
                const role = asPedagogicalRole(value.toLowerCase());
                if (role) meta.pedagogicalRole = role;
                else
                    ctx.warnings.add(
                        `Meta: role “${value}” isn’t one of lesson, review or practice — it was skipped.`,
                    );
                break;
            }
            default:
                everyKeyHandled(key);
        }
    }
    // ⚠ REFUSED COMBINATION (T1), checked after the whole fence because key
    // order is the author's. `immediate` means the viewer auto-checks; `locked`
    // means the first check of a section freezes it and the server refuses a
    // second. Together they would freeze a student's work the instant they
    // finished typing an answer — and the server has no way to tell an
    // auto-check from a deliberate press, so it could not treat the two
    // differently even if we wanted it to. The feedback setting yields, because
    // it is the reserved one.
    if (meta.answerFeedback === 'immediate' && meta.submissionMode === 'locked') {
        ctx.warnings.add(
            'Meta: feedback “immediate” cannot be combined with submission “locked” — automatic checking would lock each section the moment it was answered. Feedback was left as “on_check”.',
        );
        meta.answerFeedback = 'on_check';
    }
    if (Object.keys(meta).length > 0) ctx.meta = meta;
}

export function parseDefinitionsFence(src: string, ctx: Ctx): void {
    // Split on a line that is exactly `---`. (markdown-it never sees these —
    // they are inside a fence — so there is no thematic-break ambiguity.)
    const entries: string[] = [];
    let current: string[] = [];
    for (const rawLine of src.split('\n')) {
        if (/^\s*---\s*$/.test(rawLine)) {
            entries.push(current.join('\n'));
            current = [];
            continue;
        }
        current.push(rawLine);
    }
    entries.push(current.join('\n'));

    for (const entry of entries) {
        if (!entry.trim()) continue;
        // The term: line heads the entry; everything else is content.
        let term: string | undefined;
        const bodyLines: string[] = [];
        for (const rawLine of entry.split('\n')) {
            const m = matchDirective(rawLine.trim(), FENCE_GRAMMAR.definitions);
            if (m?.key === 'term' && term === undefined) {
                term = m.value;
                continue;
            }
            bodyLines.push(rawLine);
        }
        if (!term) {
            ctx.warnings.add(
                'Definitions: an entry with no "term:" line was skipped.',
            );
            continue;
        }
        const { blocks } = parseContentLines(
            bodyLines.join('\n'),
            ctx,
            'Definition',
        );
        if (blocks.length === 0) {
            ctx.warnings.add(
                `Definitions: “${term}” has no definition text — the entry was skipped.`,
            );
            continue;
        }
        // Tiptap-shaped blocks become canonical DefinitionBlock[] through the
        // SAME validated converter the dialog uses, so a block outside the
        // definition subset (a callout, a question) cannot slip in here either.
        const content = tiptapToDefinitionContent({
            type: 'doc',
            content: blocks,
        });
        if (content.length === 0) {
            ctx.warnings.add(
                `Definitions: “${term}” had no content a definition can hold — the entry was skipped.`,
            );
            continue;
        }
        const key = term.toLowerCase();
        if (ctx.definitions.has(key)) {
            ctx.warnings.add(
                `Definitions: “${term}” is defined more than once — the first entry was kept.`,
            );
            continue;
        }
        ctx.definitions.set(key, content);
        ctx.definitionTerms.set(key, term);
    }
}
