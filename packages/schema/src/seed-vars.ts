// =============================================================================
// seed-vars.ts — per-student seeded variables (wishlist #6, seeded-data.md)
// -----------------------------------------------------------------------------
// An activity's meta may declare named numeric variables; prose interpolates
// them ({a}), numeric/math blank answers may be expressions over them, and a
// data_plot may draw its dataset from a `sample` variable (dataVar). Values
// are DERIVED per (version, student) at serve/grade time from the serve seed
// (the ordering-shuffle seam) — the document stores only the template.
//
// RESERVED NAMES (R5): bare-name key expressions run through mathjs, whose
// namespace already owns e, pi, mean, … — a variable named `e` would shadow
// (or be shadowed by) the constant depending on evaluator internals, so those
// names are refused at the schema boundary AND by the importer. The list
// lives HERE (the validation site — schema cannot import the evaluator
// package without inverting the dependency); graph-kit's evaluator suite
// guards the direction that matters: every mathjs builtin an expression can
// reach bare-name is on this list (see evaluate.test.ts).
// `x` and `y` are ours, not mathjs's: they are the function-variable spelling
// every parser in this repo binds.
// =============================================================================

import * as z from './zod.js';

export const RESERVED_SEED_NAMES: readonly string[] = [
  // mathjs constants
  'e', 'pi', 'tau', 'phi', 'i',
  // the repo's function variables
  'x', 'y',
  // mathjs functions a key expression can call bare-name
  'mean', 'median', 'mode', 'min', 'max', 'sum', 'std', 'variance',
  'abs', 'sqrt', 'cbrt', 'log', 'log2', 'log10', 'exp',
  'sin', 'cos', 'tan', 'asin', 'acos', 'atan',
  'round', 'floor', 'ceil', 'sign', 'mod', 'gcd', 'lcm', 'pow', 'random',
  // literals
  'true', 'false', 'null',
];

const SEED_NAME_RE = /^[a-z][a-z0-9_]*$/;

// int(min, max) — one integer draw, inclusive both ends.
// list(values[, text]) — one draw from an authored list (the nice-numbers
//   lever); `text` keeps the author's spelling for display.
// sample(n, min, max) — n DISTINCT integer draws (the statistics case).
export const SeedVarSpec = z
  .discriminatedUnion('kind', [
    z.object({ kind: z.literal('int'), min: z.number().check(z.int()), max: z.number().check(z.int()) }),
    z.object({
      kind: z.literal('list'),
      values: z.array(z.number()).check(z.minLength(1)),
      // The author's own spelling of each value, index for index ("1.50"
      // where `values` holds 1.5) — prose shows THIS, so trailing zeros
      // survive (`pens at $1.50 each`); grading binds `values` and stays
      // numeric (1.50 = 1.5). Written by the importer only when some value's
      // spelling differs from String(Number(…)). Refined below: one entry per
      // value, each spelling the SAME number, so the prose can never show a
      // student a value the grader does not use.
      text: z.optional(z.array(z.string())),
    }),
    z.object({
      kind: z.literal('sample'),
      n: z.number().check(z.int()).check(z.gte(1)),
      min: z.number().check(z.int()),
      max: z.number().check(z.int()),
    }),
  ]).check(z.superRefine((spec, ctx) => {
    if (spec.kind !== 'list' && spec.min > spec.max) {
      ctx.addIssue({
        code: 'custom',
        message: `${spec.kind}: min must be ≤ max`,
      });
    }
    if (spec.kind === 'list' && spec.text !== undefined) {
      if (spec.text.length !== spec.values.length) {
        ctx.addIssue({
          code: 'custom',
          message: 'list: text needs one spelling per value',
        });
      } else if (spec.text.some((t, i) => t.trim() === '' || Number(t) !== spec.values[i])) {
        ctx.addIssue({
          code: 'custom',
          message: 'list: each text spelling must be the same number as its value',
        });
      }
    }
    if (spec.kind === 'sample' && spec.n > spec.max - spec.min + 1) {
      ctx.addIssue({
        code: 'custom',
        message: 'sample: n asks for more distinct values than the range holds',
      });
    }
  }));
export type SeedVarSpec = z.infer<typeof SeedVarSpec>;

export const SeedVar = z.object({
  name: z
    .string().check(z.regex(SEED_NAME_RE, {
      message: 'seed variable names are lowercase: [a-z][a-z0-9_]*',
    })).check(z.refine((n) => !RESERVED_SEED_NAMES.includes(n), {
      message: 'this name is reserved (mathjs constant/function, or x/y)',
    })),
  spec: SeedVarSpec,
});
export type SeedVar = z.infer<typeof SeedVar>;

// The meta field's array — names must be unique (two declarations of `a`
// would make the second silently win or lose depending on walk order).
export const SeedVars = z.array(SeedVar).check(z.superRefine((vars, ctx) => {
  const seen = new Set<string>();
  for (const v of vars) {
    if (seen.has(v.name)) {
      ctx.addIssue({
        code: 'custom',
        message: `duplicate seed variable name "${v.name}"`,
      });
    }
    seen.add(v.name);
  }
}));
export type SeedVars = z.infer<typeof SeedVars>;
