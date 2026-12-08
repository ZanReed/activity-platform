// =============================================================================
// seedRules.ts — what makes a seeded variable valid, and whether the activity
// uses its variables properly (seeded-data.md; GUI amendment 2026-11-12)
// -----------------------------------------------------------------------------
// Two writers declare variables: the ```seed fence (markdownToTiptap) and the
// settings drawer's panel (SeedVarsPanel). Both check with THESE functions, so
// they can't disagree about a valid declaration or a broken reference. Each
// returns structured findings, and each writer words them for its reader: the
// importer's messages name the fence, the panel's name the fields.
//
// The schema's SeedVars refine stays the last line of defence at save.
// =============================================================================

import type { JSONContent } from '@tiptap/core';
import { RESERVED_SEED_NAMES, type SeedVarSpec } from '@activity/schema';
// seedReferences, not freeVariables: `g(p*x - q)` refers to `g` (it is a
// product under form grading's tokenizer, and bindSeedNames binds it).
import { seedReferences as freeVariables } from '@activity/graph-kit/scorers';
// The grader's own binding, by subpath: the viewer barrel carries CSS that
// the batch importer's node build cannot load.
import { bindSeedNames } from '@activity/viewer/seed-bind';

export type SeedVarProblem =
    | { code: 'name-shape' }
    | { code: 'name-reserved' }
    | { code: 'name-duplicate' }
    | { code: 'range-order' }
    | { code: 'sample-too-many'; n: number; range: number }
    | { code: 'list-not-numbers' };

const NAME = /^[a-z][a-z0-9_]*$/;

/**
 * A `list` declaration from its comma-separated text ("1.50, 1.75, 2.25"), the
 * ONE parser both writers use. `values` are the numbers the grader binds;
 * `text` keeps the author's spellings for display ("$1.50", not "$1.5") and is
 * written only when some spelling differs from the number's own String() —
 * so an ordinary list stores exactly what it always did. A part that is not a
 * number is NaN (seedVarProblems words it), and then no `text` is written.
 */
export function listSpecFromText(raw: string): Extract<SeedVarSpec, { kind: 'list' }> {
    const parts = raw.split(',').map((v) => v.trim());
    const values = parts.map((v) => (v === '' ? Number.NaN : Number(v)));
    const spelled = values.every((v) => Number.isFinite(v)) && parts.some((t, i) => t !== String(values[i]));
    return spelled ? { kind: 'list', values, text: parts } : { kind: 'list', values };
}

/** A list declaration back as the text an author edits: their spellings when
 *  stored, else the numbers. */
export function listSpecText(spec: Extract<SeedVarSpec, { kind: 'list' }>): string {
    return (spec.text && spec.text.length === spec.values.length ? spec.text : spec.values.map(String)).join(', ');
}

/** Everything wrong with one declaration. `otherNames` are the activity's other variables. */
export function seedVarProblems(name: string, spec: SeedVarSpec, otherNames: readonly string[]): SeedVarProblem[] {
    const problems: SeedVarProblem[] = [];
    if (!NAME.test(name)) problems.push({ code: 'name-shape' });
    else if (RESERVED_SEED_NAMES.includes(name)) problems.push({ code: 'name-reserved' });
    else if (otherNames.includes(name)) problems.push({ code: 'name-duplicate' });
    if (spec.kind === 'list') {
        if (spec.values.length === 0 || spec.values.some((v) => !Number.isFinite(v))) problems.push({ code: 'list-not-numbers' });
        return problems;
    }
    if (!Number.isInteger(spec.min) || !Number.isInteger(spec.max) || spec.min > spec.max) {
        problems.push({ code: 'range-order' });
        return problems;
    }
    if (spec.kind === 'sample') {
        const range = spec.max - spec.min + 1;
        if (!Number.isInteger(spec.n) || spec.n < 1 || spec.n > range) problems.push({ code: 'sample-too-many', n: spec.n, range });
    }
    return problems;
}

export interface SeedReferenceFindings {
    /** `{name}` in text (or `\seed{name}` in maths) with no declaration. */
    undeclaredText: string[];
    /** `data: {name}` on a data plot with no declaration. */
    undeclaredData: string[];
    /** A declared name as a bare `{name}` inside maths: a brace group, so students see the letter. */
    bareInMaths: string[];
    /** Declared, but nothing references it. */
    unused: string[];
    /** A literal number as a mistake matcher on a seeded blank. */
    literalMatchers: string[];
    /** A declared name a math GAP's answer means but the grader will NOT
     *  replace with the student's value, so the gap marks every student wrong.
     *  In practice a MULTI-letter name: the equation editor reads `ab` (and
     *  `\seed{ab}`) as `a b`, two names. Each entry is the name and the stored
     *  answer. */
    unboundInGap: { name: string; answer: string }[];
}

const BRACE = /\{([a-z][a-z0-9_]*)\}/g;
const SEED_MACRO = /\\seed\{([a-z][a-z0-9_]*)\}/g;

/** Latex with every gap's `\placeholder[id]{…}` group removed (balanced braces).
 *  A gap's braces are the gap's own, not a brace group the student sees. */
export function withoutGaps(latex: string): string {
    let out = '';
    let i = 0;
    for (;;) {
        const at = latex.indexOf('\\placeholder', i);
        if (at < 0) return out + latex.slice(i);
        out += latex.slice(i, at);
        let j = at + '\\placeholder'.length;
        if (latex[j] === '[') j = latex.indexOf(']', j) + 1 || latex.length;
        if (latex[j] !== '{') {
            i = j;
            continue;
        }
        let depth = 0;
        for (; j < latex.length; j++) {
            if (latex[j] === '{') depth++;
            else if (latex[j] === '}' && --depth === 0) break;
        }
        i = j + 1;
    }
}

/**
 * The D7/R2/R3 cross-checks over a body (Tiptap JSON or the schema shape).
 * `checkUnused` is off for a body with nothing in it: a fence-first paste has
 * nothing to reference FROM, so the check would only punish that order.
 */
export function seedReferenceFindings(
    body: unknown,
    declaredNames: readonly string[],
    checkUnused: boolean,
): SeedReferenceFindings {
    const declared = new Set(declaredNames);
    const braceRefs = new Set<string>();
    const latexRefs = new Set<string>();
    const exprRefs = new Set<string>();
    const dataVarRefs = new Set<string>();
    const literalMatchers: string[] = [];
    const unboundInGap: { name: string; answer: string }[] = [];

    const visit = (node: unknown): void => {
        if (Array.isArray(node)) {
            node.forEach(visit);
            return;
        }
        if (node === null || typeof node !== 'object') return;
        const obj = node as Record<string, unknown>;
        if (obj.type === 'text' && typeof obj.text === 'string') {
            for (const m of obj.text.matchAll(BRACE)) braceRefs.add(m[1]!);
        }
        if (typeof obj.latex === 'string') {
            // `\seed{name}` is the maths spelling and substitutes at serve; a
            // BARE `{name}` in latex is a brace group and doesn't.
            for (const m of obj.latex.matchAll(SEED_MACRO)) braceRefs.add(m[1]!);
            // A gap's answer is NOT a brace group: `\gap{a}` grades on the
            // student's a (seeded gaps are supported, 2026-12-05), so the
            // gap's braces never earn the "write \seed{a}" advice.
            const bare = withoutGaps(obj.latex).replace(SEED_MACRO, '');
            for (const m of bare.matchAll(BRACE)) if (declared.has(m[1]!)) latexRefs.add(m[1]!);
        }
        if (typeof obj.dataVar === 'string') dataVarRefs.add(obj.dataVar);
        // A blank's fields ride under `attrs` in Tiptap JSON, flat in the schema shape.
        const blank = obj.type === 'blank' ? ((obj.attrs as Record<string, unknown> | undefined) ?? obj) : null;
        if (blank && typeof blank.answer === 'string' && declared.size > 0) {
            const entries = [
                blank.answer,
                ...(Array.isArray(blank.acceptableAnswers)
                    ? (blank.acceptableAnswers as unknown[]).filter((a): a is string => typeof a === 'string')
                    : []),
            ];
            const used = new Set<string>();
            for (const entry of entries) {
                for (const v of freeVariables(entry)) {
                    if (declared.has(v)) {
                        used.add(v);
                        exprRefs.add(v);
                    }
                }
            }
            if (used.size > 0 && Array.isArray(blank.mistakeFeedback)) {
                for (const mf of blank.mistakeFeedback as Array<{ match?: unknown }>) {
                    const match = typeof mf.match === 'string' ? mf.match.trim() : '';
                    if (match !== '' && Number.isFinite(Number(match))) literalMatchers.push(match);
                }
            }
        }
        // A math gap's answer (`\gap{a \times p}` → prompts[].answer) binds
        // declared names per student, like a blank's key: a reference.
        if (Array.isArray(obj.prompts) && declared.size > 0) {
            for (const prompt of obj.prompts as Array<Record<string, unknown>>) {
                const entries = [
                    prompt?.answer,
                    ...(Array.isArray(prompt?.acceptableAnswers) ? (prompt.acceptableAnswers as unknown[]) : []),
                ].filter((a): a is string => typeof a === 'string');
                for (const entry of entries) {
                    const names = freeVariables(entry);
                    for (const v of names) {
                        if (!declared.has(v)) continue; // `2x+3`: algebra, not a seed
                        // Counted only when the GRADER's binding replaces it
                        // (bindSeedNames, the same function the server runs).
                        if (bindSeedNames(entry, { [v]: 0 }) !== entry) exprRefs.add(v);
                        else unboundInGap.push({ name: v, answer: entry });
                    }
                    // A multi-letter name arrives split into single letters
                    // (`a b`): it never binds, whatever binds in its place.
                    const joined = entry.replace(/(?<![a-z_])([a-z]) (?=[a-z](?![a-z0-9_]))/g, '$1');
                    for (const v of declared) {
                        if (v.length < 2 || names.includes(v)) continue;
                        if (new RegExp(`(?<![a-z_])${v}(?![a-z0-9_])`).test(joined)) {
                            unboundInGap.push({ name: v, answer: entry });
                        }
                    }
                }
            }
        }
        for (const v of Object.values(obj)) visit(v);
    };
    visit(body);

    const referenced = new Set([...braceRefs, ...exprRefs, ...dataVarRefs]);
    return {
        undeclaredText: [...braceRefs].filter((n) => !declared.has(n)),
        undeclaredData: [...dataVarRefs].filter((n) => !declared.has(n)),
        bareInMaths: [...latexRefs],
        unused: checkUnused ? [...declared].filter((n) => !referenced.has(n)) : [],
        literalMatchers,
        unboundInGap,
    };
}

/**
 * Seed and blank syntax that reached the body as LITERAL text, so it prints
 * as written (Fable print stress pass F19): `\seed{c+d}` — the macro takes a
 * NAME, so KaTeX prints it as red source — and `{{=a*b}}` somewhere blanks are
 * not read (a multiple-choice choice, a prompt), which prints the braces.
 * Neither depends on what the seed fence declares.
 */
export function literalSeedSyntax(body: unknown): { seedExpressions: string[]; literalBlanks: string[] } {
    const seedExpressions = new Set<string>();
    const literalBlanks = new Set<string>();
    const visit = (node: unknown): void => {
        if (Array.isArray(node)) {
            node.forEach(visit);
            return;
        }
        if (node === null || typeof node !== 'object') return;
        const obj = node as Record<string, unknown>;
        if (typeof obj.latex === 'string') {
            for (const m of obj.latex.matchAll(/\\seed\{([^}]*)\}/g)) {
                if (!/^[a-z][a-z0-9_]*$/.test(m[1]!.trim())) seedExpressions.add(m[1]!);
            }
        }
        // Not an empty `{{}}` (documented as ignored), and not text in a code
        // mark, where an author is quoting the syntax rather than using it.
        const marks = Array.isArray(obj.marks) ? (obj.marks as Array<{ type?: unknown }>) : [];
        if (obj.type === 'text' && typeof obj.text === 'string' && !marks.some((m) => m?.type === 'code')) {
            for (const m of obj.text.matchAll(/\{\{[^{}]*\S[^{}]*\}\}/g)) literalBlanks.add(m[0]);
        }
        for (const v of Object.values(obj)) visit(v);
    };
    visit(body);
    return { seedExpressions: [...seedExpressions], literalBlanks: [...literalBlanks] };
}

/**
 * An editor document's top-level content, minus any DoL section that carries
 * its own seed (its names are checked against ITS tables, as the importer does).
 */
export function withoutOwnSeedDolSections(content: readonly JSONContent[]): JSONContent[] {
    const out: JSONContent[] = [];
    let skipping = false;
    for (const node of content) {
        if (node.type === 'sectionBreak') {
            const dol = node.attrs?.dol as { seed?: unknown } | null | undefined;
            skipping = Boolean(dol?.seed);
            if (skipping) continue;
        }
        if (!skipping) out.push(node);
    }
    return out;
}

/** One prompt or blank's graded strings: its answer and its acceptable answers. */
function answerStrings(holder: Record<string, unknown>): string[] {
    const out: string[] = [];
    if (typeof holder.answer === 'string') out.push(holder.answer);
    if (Array.isArray(holder.acceptableAnswers)) {
        for (const a of holder.acceptableAnswers) if (typeof a === 'string') out.push(a);
    }
    return out;
}

/**
 * The `sample` variables whose MODE an answer key asks for (2026-11-20). A
 * sample draws DISTINCT values, so every value ties and mode() is always the
 * smallest: the question has no real answer. Single-argument `mode(name)` only,
 * anywhere in the expression (`mode(s) + 1` counts); `mode(a, b)` over listed
 * values is a different question and is left alone.
 *
 * It reads every place a graded seeded expression lives — the same two the
 * grader's seeded-key pass resolves (viewer/src/server/grading/walk.ts): a
 * `blank` (fields under `attrs` in Tiptap JSON, flat in the schema shape) and
 * a math prompt (a `\gap{…}`; a `prompts` array on a math node). Only an
 * activity-level ```seed fence can declare a sample: the DoL and practice-bank
 * fences use the bank grammar, which refuses `sample` outright (BE-5), so the
 * callers are the importer's activity path and the settings drawer's
 * SeedVarsPanel (live over the editor's document).
 */
export function modeOfSampleNames(body: unknown, sampleNames: readonly string[]): string[] {
    if (sampleNames.length === 0) return [];
    const modeOf = new RegExp(`\\bmode\\s*\\(\\s*(${sampleNames.join('|')})\\s*\\)`, 'g');
    const found = new Set<string>();
    const scan = (entries: string[]): void => {
        for (const entry of entries) for (const m of entry.matchAll(modeOf)) found.add(m[1]!);
    };
    const visit = (node: unknown): void => {
        if (Array.isArray(node)) {
            node.forEach(visit);
            return;
        }
        if (node === null || typeof node !== 'object') return;
        const obj = node as Record<string, unknown>;
        if (obj.type === 'blank') scan(answerStrings((obj.attrs as Record<string, unknown> | undefined) ?? obj));
        if (Array.isArray(obj.prompts)) {
            for (const p of obj.prompts) if (p !== null && typeof p === 'object') scan(answerStrings(p as Record<string, unknown>));
        }
        for (const v of Object.values(obj)) if (v !== null && typeof v === 'object') visit(v);
    };
    visit(body);
    return [...found];
}

/** The importer's wording for a `modeOfSampleNames` finding (one wording, every caller). */
export function modeOfSampleWarning(name: string): string {
    return `Seed: mode(${name}) has no real answer — a sample’s values are all different, so every value ties and mode is always the smallest. Ask for the median, mean or range instead.`;
}
