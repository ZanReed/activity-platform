// =============================================================================
// sizing.ts — Shared per-block sizing fragment (variable block sizing, Drop 1)
// -----------------------------------------------------------------------------
// One unified mechanism for "this block renders narrower than its container":
// an optional width FRACTION plus an optional alignment. Grep `sizingFields`
// for which blocks carry it (this comment named two until the 2026-10-07 drift
// audit, when far more did). ⚠ The definition-local image/math shapes in
// inline.ts carry it but no renderer honours it there — TODOS → "Image crop". Design:
// docs/design/variable-block-sizing.md.
//
// Reflow-safe by construction: width is relative (a fraction of whatever
// container the block sits in — page or column cell), never absolute pixels,
// and a narrowed block stays in normal flow (no wrap-around/float), so print
// pagination and the foldable's height measurement keep working.
//
// width — fraction of the container's content width, in (0, 1]. Absent = full
// width (today's behavior). The editor UI snaps to clean stops (25/33/50/66/
// 75/100%) but the schema accepts any fraction so fine-grained drags validate.
//
// align — where the narrowed block sits horizontally. Absent = center (the
// natural read for figures on a worksheet); only meaningful when width is
// present, and the renderer ignores it otherwise. Stored only when width is
// set and the value is 'left'/'right', so round-trip equality holds for the
// default case.
// =============================================================================

import * as z from './zod.js';

export const BlockAlign = z.enum(['left', 'center', 'right']);
export type BlockAlign = z.infer<typeof BlockAlign>;

// Fraction of container width. gt(0) not min(0) — a zero-width block is a
// hidden block, which is a different (nonexistent) feature.
export const BlockWidthFraction = z.number().check(z.gt(0)).check(z.lte(1));

// Spread into a block's z.object({...}) shape. A plain object (not a Zod
// schema) so each block keeps a flat field list and discriminatedUnion keeps
// working untouched.
export const sizingFields = {
  width: z.optional(BlockWidthFraction),
  align: z.optional(BlockAlign),
};
