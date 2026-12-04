// =============================================================================
// sanitize/substitute.ts — the seeded-value substitution walk (wishlist #6, D4)
// -----------------------------------------------------------------------------
// Replaces `{name}` references with a student's derived values. Runs
// per-request AFTER cache retrieval, beside the serve shuffle — deliberately
// OUTSIDE SANITIZER_REV (R10): the cached artifact is the student-independent
// TEMPLATE, and this walk is what makes it a student's document.
//
// THE SURFACE LIST (D5 as built, guarded by substitute.test.ts):
//   - every prose TEXT run (`{ type: 'text', text }`) — prompts, paragraphs,
//     choices, items: prose is prose. Built uniform rather than
//     structural-by-block because a narrower list bought nothing a student
//     could see and cost the walk a block-shape dependency.
//   - `data_plot.data` — spliced from the block's `dataVar` when that names a
//     derived sample (R4). The literal `data` stays when the name doesn't
//     resolve (fail-safe: the representative dataset serves).
//   - `\seed{name}` inside a `latex` string (D65 DL-17) — the maths-only
//     spelling, which nobody writes by accident. A BARE `{a}` in LaTeX is
//     still never touched (R2: it is a brace group, `x^{a}`), and the
//     importer warns on it.
//   - NOTHING ELSE. Answer keys are not walked here (they are stripped from
//     serve; grading evaluates them as EXPRESSIONS, not string templates).
//
// An unresolvable `{name}` stays LITERAL — the read path fails safe; the
// importer's strict gate is the real fence (carried open item).
// =============================================================================

import type { SeedValues } from './seedValues.js';
import { seedText } from './seedValues.js';

const REF_RE = /\{([a-z][a-z0-9_]*)\}/g;
const SEED_MACRO_RE = /\\seed\{([a-z][a-z0-9_]*)\}/g;

// A bare identifier (not preceded by a letter or `_`, greedy through the
// name) — the grammar of the EXPRESSION surfaces: blank answer keys and
// mistake matchers reference variables by bare name, not by {braces}.
// A DIGIT may precede it: `2a` is a coefficient, and binds as `2*(5)`. Until
// 2026-12-05 the lookbehind refused digits too, so `{{==2a}}` and `\gap{2a}`
// kept a free `a` that no student's number could ever equal.
const NAME_RE = /(?<![a-zA-Z_])[a-z][a-z0-9_]*/g;

/**
 * Bind declared names inside an EXPRESSION string (R6): scalars become a
 * parenthesized literal ("a*x + 3" → "(6)*x + 3", sign-safe), samples become
 * a bracketed list ("mean(data)" → "mean([55,61,78])"). Undeclared
 * identifiers — including function names like `mean` — pass through, and the
 * regex's greediness keeps `data2` from matching a declared `data`.
 *
 * `samples: 'args'` spells a sample as a bare argument list instead
 * ("mean(data)" → "mean(55,61,78)"). That is the form the EVALUATOR can run:
 * graph-kit's engine is mathjs/number — no arrays — and its aggregates
 * (mean, median, mode, min, max, sum, std, variance) are variadic, so the
 * bracketed form never evaluates. The
 * bracketed form stays the default: it is the readable bound key, and the
 * importer's seed-row checks read it.
 */
export function bindSeedNames(
  expr: string,
  values: SeedValues,
  opts: { samples?: 'list' | 'args' } = {},
): string {
  const args = opts.samples === 'args';
  return expr.replace(NAME_RE, (name, offset: number) => {
    const v = values[name];
    if (v === undefined) return name;
    // `2a`: the implicit product needs its operator once the name is a literal.
    const times = /[0-9.]/.test(expr[offset - 1] ?? '') ? '*' : '';
    if (!Array.isArray(v)) return `${times}(${v})`;
    return times + (args ? v.join(',') : `[${v.join(',')}]`);
  });
}

/** Interpolate `{name}` references in one prose string. Undeclared names are
 *  left exactly as written. */
export function substituteText(text: string, values: SeedValues): string {
  return text.replace(REF_RE, (whole, name: string) => seedText(values, name) ?? whole);
}

/** Replace `\seed{name}` in one latex string (DL-17). Undeclared names stay
 *  as written; a bare `{name}` is never touched. */
export function substituteLatex(latex: string, values: SeedValues): string {
  return latex.replace(SEED_MACRO_RE, (whole, name: string) => {
    return Array.isArray(values[name]) ? whole : (seedText(values, name) ?? whole);
  });
}

/**
 * Walk any document-shaped JSON (raw or sanitized — the walk is structural)
 * and substitute the surfaces above. Pure: returns a new tree; the input is
 * never mutated (the caller may be holding the cached template).
 */
export function substituteSeedValues<T>(doc: T, values: SeedValues): T {
  if (Object.keys(values).length === 0) return doc;
  return walk(doc, values) as T;
}

/**
 * Substitute section by section (D65): the DoL section with ITS form's values,
 * every other section — and everything outside sections (the reference panel)
 * — with the activity's. A DoL variable never reaches another section, and an
 * activity variable never reaches the DoL (the importer refuses both, DL-4).
 * Pure, like substituteSeedValues.
 */
export function substituteBySection<T>(
  doc: T,
  activityValues: SeedValues,
  dol?: { id: string; values: SeedValues },
): T {
  if (!dol) return substituteSeedValues(doc, activityValues);
  const d = doc as unknown as { sections?: unknown[] } & Record<string, unknown>;
  const { sections, ...rest } = d;
  const outer = substituteSeedValues(rest, activityValues);
  return {
    ...outer,
    sections: (sections ?? []).map((s) =>
      (s as { id?: unknown }).id === dol.id
        ? substituteSeedValues(s, dol.values)
        : substituteSeedValues(s, activityValues),
    ),
  } as unknown as T;
}

function walk(node: unknown, values: SeedValues): unknown {
  if (Array.isArray(node)) return node.map((n) => walk(n, values));
  if (node === null || typeof node !== 'object') return node;
  const obj = node as Record<string, unknown>;

  // data_plot splice (R4): the drawn sample replaces the representative
  // literal, so the chart, the grader's computed key, and the print twin all
  // read the student's own numbers.
  if (obj.type === 'data_plot' && typeof obj.dataVar === 'string') {
    const drawn = values[obj.dataVar];
    if (Array.isArray(drawn) && drawn.length > 0) {
      const rest: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(obj)) {
        rest[k] = k === 'data' ? [...drawn] : walk(v, values);
      }
      return rest;
    }
  }

  // A prose text run. The `latex` key never appears on these nodes, and no
  // other node kind carries a `text` prose field — so keying on the node
  // shape keeps LaTeX structurally unreachable rather than filtered.
  if (obj.type === 'text' && typeof obj.text === 'string') {
    const swapped = substituteText(obj.text, values);
    if (swapped === obj.text) return obj;
    return { ...obj, text: swapped };
  }

  let changed = false;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (k === 'latex' && typeof v === 'string') {
      const swapped = substituteLatex(v, values);
      if (swapped !== v) changed = true;
      out[k] = swapped;
      continue;
    }
    const w = walk(v, values);
    if (w !== v) changed = true;
    out[k] = w;
  }
  return changed ? out : obj;
}
