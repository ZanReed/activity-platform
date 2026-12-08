// =============================================================================
// static-svg/label-width.ts — a drawing's viewBox width for readable labels
// -----------------------------------------------------------------------------
// The number line, data plot and chart draw their labels at 12–13 viewBox
// units in a 500-unit box, and the SVG scales to the space it prints in. In a
// third- or quarter-width column that put the labels at about 3pt (Fable print
// stress pass F13; author ruling 2026-12-08: a minimum printed label size).
// A narrower viewBox draws the same 12-unit text larger on paper; the
// renderers' own fitting (thinning, wrapping, staggering) then fits the
// narrower drawing.
// =============================================================================

/** A 12-unit label printed at ~7pt (9.33 CSS px): the viewBox width for a
 *  drawing `printedPx` wide, never above the renderer's default nor below 150
 *  (a narrower box has no room for an axis at all). */
export function labelFitWidth(printedPx: number, base = 500): number {
  if (!(printedPx > 0)) return base;
  return Math.round(Math.max(MIN_WIDTH, Math.min(base, (printedPx * 12) / 9.33)));
}

const MIN_WIDTH = 150;

/** The renderer-side clamp of an asked-for width. */
export function drawingWidth(asked: number | undefined, base: number): number {
  return asked !== undefined && asked > 0 ? Math.max(MIN_WIDTH, Math.min(base, asked)) : base;
}
