// =============================================================================
// zod.ts — the ONLY module in this package that imports zod (review E1,
// 2026-11-29; guard: scripts/tests/schema-zod-import.test.mjs).
// -----------------------------------------------------------------------------
// The schemas are written in zod/mini's functional style. Every schema file
// imports `* as z` from HERE, never zod's own `z` namespace: importing that
// made esbuild keep all of zod (every locale, JSON Schema, the compiler,
// ~700 KB) in each Edge Function bundle, which put them at 3.1 MB and 5.3 MB
// against their 1.5 MB and 4 MB ceilings. Rollup (the app) tree-shook it fine;
// esbuild did not. Using a zod function for the first time? Add it below.
//
// English error messages: zod/mini ships none (classic registered English
// itself). They reach teachers in a failed save's "Details" and the importer's
// errors, so they are configured here, once, for every schema in the package.
// =============================================================================

import { config } from 'zod/mini';
import en from 'zod/v4/locales/en.js';

config(en());

export {
  _default,
  array,
  boolean,
  discriminatedUnion,
  enum,
  extend,
  gt,
  gte,
  guid,
  int,
  iso,
  lazy,
  literal,
  lt,
  lte,
  maxLength,
  minLength,
  nonnegative,
  nullable,
  number,
  object,
  optional,
  pipe,
  positive,
  prefault,
  record,
  refine,
  regex,
  string,
  superRefine,
  transform,
  tuple,
  union,
  url,
} from 'zod/mini';
export type { ZodMiniType, infer } from 'zod/mini';
