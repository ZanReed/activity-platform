// =============================================================================
// graph-primitives.ts — coordinate-plane primitives, dependency-free
// -----------------------------------------------------------------------------
// The axis / function-model / drawable vocabulary shared by every graph-shaped
// surface: interactive_graph (the graded block), graph_figure (the static
// picture), multiple_choice choice figures, matching sides, number_line
// (EndpointStyle), and data_plot.
//
// These schemas live HERE, in a leaf module that imports nothing but zod,
// rather than in blocks/interactive-graph.ts where they grew up. The reason is
// a hard one, not tidiness: interactive-graph.ts imports InlineNode from
// inline.ts (its prompt/feedback/solution fields), so anything reaching these
// primitives THROUGH it inherits a dependency on inline.ts. When inline.ts
// itself needs them — DefinitionBlock admits a graph_figure, see inline.ts —
// that closes the cycle inline.ts -> graph-figure.ts -> interactive-graph.ts ->
// inline.ts, and the cycle is fatal rather than cosmetic: interactive-graph.ts
// evaluates `z.array(InlineNode)` at module scope, so a partially-initialized
// inline.js throws a TDZ ReferenceError at import time.
//
// blocks/interactive-graph.ts re-exports everything here, so every existing
// importer keeps its current import path and identity — nothing moved from a
// consumer's point of view. New inline-reachable code (graph-figure.ts) imports
// from this module directly.
// =============================================================================

import * as z from './zod.js';

// ---- Axis configuration -----------------------------------------------------
// The coordinate plane the student works in. Graph units throughout — tolerance
// and grid steps are in the same units, never pixels, so a published page that
// re-lays-out at a different size still scores identically.
//
// The refine rejects a DEGENERATE window (xMax <= xMin or yMax <= yMin), which
// the static engine refuses to draw. It rode the Y7 geometry slice (T1, N2),
// after the corpus query over every stored draft and version found 0 bad
// windows in 18 axis-bearing documents (2026-10-03). It is a refine on the
// object, not a field rule, so `AxisConfig` is a ZodEffects: it nests as a
// field everywhere it did, but has no `.shape`/`.extend` (nothing used them).
const AxisConfigShape = z.object({
  xMin: z.number(),
  xMax: z.number(),
  yMin: z.number(),
  yMax: z.number(),
  xGridStep: z._default(z.number().check(z.positive()), 1),
  yGridStep: z._default(z.number().check(z.positive()), 1),
  showGrid: z._default(z.boolean(), true),
  // When true, a dragged handle snaps to the nearest grid intersection. Keyboard
  // nudge always moves by one grid step regardless (Shift = 0.1 step, fine).
  snapToGrid: z._default(z.boolean(), true),
});
export const AxisConfig = AxisConfigShape.check(z.refine((a) => a.xMax > a.xMin && a.yMax > a.yMin, { message: 'The axis window is empty: the maximum must be greater than the minimum on both axes.' }));
export type AxisConfig = z.infer<typeof AxisConfig>;

// ---- Endpoint style ---------------------------------------------------------
// open = hollow dot, value EXCLUDED (a strict inequality boundary, an open
// interval end); closed = filled dot, value INCLUDED. A shared vocabulary used
// by inequality boundaries (Drop 4: strict → open), domain-restricted rays and
// segments (Drop 6), display segments, and the future number-line family. Added
// as a foundation now (Drop 2); consumers render/score it in their own drops.
export const EndpointStyle = z.enum(['open', 'closed']);
export type EndpointStyle = z.infer<typeof EndpointStyle>;

// Domain restriction on a drawn curve (Drop 5/6): rays and segments of a
// function. Styles mark whether each endpoint is included (closed) or not.
export const CurveDomain = z.object({
  min: z.optional(z.number()),
  minStyle: z.optional(EndpointStyle),
  max: z.optional(z.number()),
  maxStyle: z.optional(EndpointStyle),
});
export type CurveDomain = z.infer<typeof CurveDomain>;

// ---- Function models --------------------------------------------------------
// Each family carries its parameters + a per-parameter tolerance, and its
// parameter names MATCH the kit's regression fitters (graph-kit fitLinear /
// fitQuadratic / fitExponential / fitLogarithmic) so a fitted curve scores
// against the key with no translation. Forms:
//   linear       y = slope·x + intercept
//   quadratic    y = a·x² + b·x + c
//   cubic        y = a·x³ + b·x² + c·x + d
//   quartic      y = a·x⁴ + b·x³ + c·x² + d·x + e
//   absolute     y = a·|x − h| + k       (vertex form)
//   sqrt         y = a·√(x − h) + k      (x ≥ h; start-point form)
//   exponential  y = a·bˣ            (b > 0)
//   logarithmic  y = a + b·ln(x)     (x > 0)
//   vertical     x = k               (NOT a y = f(x) curve — scored on x)
export const LinearModel = z.object({
  family: z.literal('linear'),
  slope: z.number(),
  intercept: z.number(),
  slopeTolerance: z._default(z.number().check(z.nonnegative()), 0.1),
  interceptTolerance: z._default(z.number().check(z.nonnegative()), 0.1),
});
export type LinearModel = z.infer<typeof LinearModel>;

export const QuadraticModel = z.object({
  family: z.literal('quadratic'),
  a: z.number(),
  b: z.number(),
  c: z.number(),
  aTolerance: z._default(z.number().check(z.nonnegative()), 0.1),
  bTolerance: z._default(z.number().check(z.nonnegative()), 0.1),
  cTolerance: z._default(z.number().check(z.nonnegative()), 0.1),
});
export type QuadraticModel = z.infer<typeof QuadraticModel>;

export const CubicModel = z.object({
  family: z.literal('cubic'),
  a: z.number(),
  b: z.number(),
  c: z.number(),
  d: z.number(),
  aTolerance: z._default(z.number().check(z.nonnegative()), 0.1),
  bTolerance: z._default(z.number().check(z.nonnegative()), 0.1),
  cTolerance: z._default(z.number().check(z.nonnegative()), 0.1),
  dTolerance: z._default(z.number().check(z.nonnegative()), 0.1),
});
export type CubicModel = z.infer<typeof CubicModel>;

export const QuarticModel = z.object({
  family: z.literal('quartic'),
  a: z.number(),
  b: z.number(),
  c: z.number(),
  d: z.number(),
  e: z.number(),
  aTolerance: z._default(z.number().check(z.nonnegative()), 0.1),
  bTolerance: z._default(z.number().check(z.nonnegative()), 0.1),
  cTolerance: z._default(z.number().check(z.nonnegative()), 0.1),
  dTolerance: z._default(z.number().check(z.nonnegative()), 0.1),
  eTolerance: z._default(z.number().check(z.nonnegative()), 0.1),
});
export type QuarticModel = z.infer<typeof QuarticModel>;

export const AbsoluteModel = z.object({
  family: z.literal('absolute'),
  a: z.number(),
  h: z.number(),
  k: z.number(),
  aTolerance: z._default(z.number().check(z.nonnegative()), 0.1),
  hTolerance: z._default(z.number().check(z.nonnegative()), 0.1),
  kTolerance: z._default(z.number().check(z.nonnegative()), 0.1),
});
export type AbsoluteModel = z.infer<typeof AbsoluteModel>;

export const SqrtModel = z.object({
  family: z.literal('sqrt'),
  a: z.number(),
  h: z.number(),
  k: z.number(),
  aTolerance: z._default(z.number().check(z.nonnegative()), 0.1),
  hTolerance: z._default(z.number().check(z.nonnegative()), 0.1),
  kTolerance: z._default(z.number().check(z.nonnegative()), 0.1),
});
export type SqrtModel = z.infer<typeof SqrtModel>;

export const ExponentialModel = z.object({
  family: z.literal('exponential'),
  a: z.number(),
  b: z.number(),
  aTolerance: z._default(z.number().check(z.nonnegative()), 0.1),
  bTolerance: z._default(z.number().check(z.nonnegative()), 0.1),
});
export type ExponentialModel = z.infer<typeof ExponentialModel>;

export const LogarithmicModel = z.object({
  family: z.literal('logarithmic'),
  a: z.number(),
  b: z.number(),
  aTolerance: z._default(z.number().check(z.nonnegative()), 0.1),
  bTolerance: z._default(z.number().check(z.nonnegative()), 0.1),
});
export type LogarithmicModel = z.infer<typeof LogarithmicModel>;

// A vertical line x = k. It has no y = f(x) representation (infinite slope), so
// it can't ride the regression fitters — the kit scores it directly on the
// student's x. Kept in FunctionModel (not a separate interaction) so authoring a
// vertical line is the same "type an equation" flow as any other family.
export const VerticalModel = z.object({
  family: z.literal('vertical'),
  x: z.number(),
  xTolerance: z._default(z.number().check(z.nonnegative()), 0.1),
});
export type VerticalModel = z.infer<typeof VerticalModel>;

// Discriminated on `family` so consumers branch uniformly. Growing a family is a
// new member here + a new fit/score branch in the kit — no other block touched.
export const FunctionModel = z.discriminatedUnion('family', [
  LinearModel,
  QuadraticModel,
  CubicModel,
  QuarticModel,
  AbsoluteModel,
  SqrtModel,
  ExponentialModel,
  LogarithmicModel,
  VerticalModel,
]);
export type FunctionModel = z.infer<typeof FunctionModel>;

// ---- Drawables --------------------------------------------------------------
// `Drawable` is discriminated on `kind`. `curve` REUSES FunctionModel, so the
// day quadratic/exponential/logarithmic land they light up here AND in
// plot_function at once. The free `text` drawable and the four geometry marks
// below arrived with the Y7 geometry slice (y7-figures-and-charts.md, Q2).
// Authored per-drawable color. Stored as a palette KEY (not a hex) so colors
// stay semantic; the key list is defined HERE (dependency-free) and the key ->
// hex map lives in @activity/graph-kit's DRAWABLE_PALETTE. A drift guard test
// keeps the two lists in lockstep. Optional: absent = the shared default color.
export const DrawableColor = z.enum([
  'blue',
  'indigo',
  'teal',
  'green',
  'amber',
  'red',
  'violet',
  'slate',
]);
export type DrawableColorT = z.infer<typeof DrawableColor>;

const PointDrawable = z.object({
  kind: z.literal('point'),
  at: z.tuple([z.number(), z.number()]),
  label: z.optional(z.string()),
  // open = hollow (excluded), closed = filled. Default closed.
  style: z.optional(EndpointStyle),
  color: z.optional(DrawableColor),
});
const CurveDrawable = z.object({
  kind: z.literal('curve'),
  model: FunctionModel,
  // Drop 5: dashed boundary + half-plane shading turn a display curve into a
  // pictured inequality; domain restricts it to a ray/segment.
  style: z.optional(z.enum(['solid', 'dashed'])),
  shade: z.optional(z.enum(['above', 'below', 'left', 'right'])),
  domain: z.optional(CurveDomain),
  // Continuation arrowheads on UNBOUNDED ends (textbook convention: arrow =
  // "keeps going", dot = "stops here"). Drawn where the curve exits the visible
  // window; an authored domain bound suppresses that end's arrow (it gets the
  // open/closed dot instead). undefined = true — arrows are the convention,
  // this flag is the opt-out (author call 2026-07-10).
  arrows: z.optional(z.boolean()),
  color: z.optional(DrawableColor),
});

// Drop 5: plot ANY parseable formula (sin(x), rationals, …) by sampling — the
// escape hatch the graded families deliberately don't cover. Display-only.
const ExpressionDrawable = z.object({
  kind: z.literal('expression'),
  expression: z.string().check(z.minLength(1)),
  style: z.optional(z.enum(['solid', 'dashed'])),
  // Continuation arrowheads at both window exits (see CurveDrawable.arrows).
  arrows: z.optional(z.boolean()),
  color: z.optional(DrawableColor),
});
const SegmentDrawable = z.object({
  kind: z.literal('segment'),
  from: z.tuple([z.number(), z.number()]),
  to: z.tuple([z.number(), z.number()]),
  // Drop 5: open/closed endpoint dots ([from, to]). Default closed.
  endpoints: z.optional(z.tuple([EndpointStyle, EndpointStyle])),
  // Y7 geometry (D4): a dashed segment — a height, a hidden edge, a
  // construction line. Same vocabulary as curve/expression.style.
  style: z.optional(z.enum(['solid', 'dashed'])),
  // A filled arrowhead at `to` — a translation vector shown as a stimulus
  // (arrowhead Drop 1, ruled 2026-10-09). Singular on purpose: ray/curve
  // `arrows` means "keeps going" and defaults ON; this is "points this way"
  // and defaults OFF. An arrowed segment draws NO endpoint dots, on either
  // renderer, whatever `endpoints` says.
  arrow: z.optional(z.boolean()),
  color: z.optional(DrawableColor),
});

// Drop 5: a ray — starts at `from` (open/closed), passes through `through`,
// runs to the window edge. The physics-class staple.
const RayDrawable = z.object({
  kind: z.literal('ray'),
  from: z.tuple([z.number(), z.number()]),
  through: z.tuple([z.number(), z.number()]),
  fromStyle: z.optional(EndpointStyle),
  // Continuation arrowhead on the unbounded end (see CurveDrawable.arrows).
  arrows: z.optional(z.boolean()),
  color: z.optional(DrawableColor),
});
const PolygonDrawable = z.object({
  kind: z.literal('polygon'),
  vertices: z.array(z.tuple([z.number(), z.number()])).check(z.minLength(3)),
  filled: z._default(z.boolean(), true),
  color: z.optional(DrawableColor),
});
// ---- Geometry marks (Y7 figures, Q2) ------------------------------------------
// STANDALONE, coordinate-based kinds rather than decorations on a polygon, so
// one vocabulary annotates polygons, segments and parallel lines alike. Every
// position is a coordinate: the ```figure fence resolves point NAMES to
// coordinates at import (Q3), so nothing here knows a letter. Placement is
// automatic (Q1) — there is deliberately no offset field. Each kind has a
// `case` in BOTH renderers (graph-svg.ts and board.ts); a roster scan fails
// the build if one is missing.
const Coord = z.tuple([z.number(), z.number()]);

// The angle at `at`, swept from the ray at→from to the ray at→to: the angle
// under 180° unless `reflex`. style: arc (default) | double (two arcs) |
// right (the square only, never square + arc). `label` is the text drawn on
// the bisector — a degree value ("68°") or a text label ("x").
const AngleMarkDrawable = z.object({
  kind: z.literal('angle_mark'),
  at: Coord,
  from: Coord,
  to: Coord,
  label: z.optional(z.string().check(z.minLength(1))),
  style: z.optional(z.enum(['arc', 'double', 'right'])),
  reflex: z.optional(z.boolean()),
  color: z.optional(DrawableColor),
});
// Equal-length ticks across the edge from→to (1, 2 or 3 strokes).
const TickMarkDrawable = z.object({
  kind: z.literal('tick_mark'),
  from: Coord,
  to: Coord,
  count: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  color: z.optional(DrawableColor),
});
// Parallel chevrons on the edge from→to, pointing from→to (single/double).
const ParallelMarkDrawable = z.object({
  kind: z.literal('parallel_mark'),
  from: Coord,
  to: Coord,
  count: z.union([z.literal(1), z.literal(2)]),
  color: z.optional(DrawableColor),
});
// A side label, placed outside the shape beside the edge from→to. Label text
// is always INK (Q5), so it has no colour.
const SideLabelDrawable = z.object({
  kind: z.literal('side_label'),
  from: Coord,
  to: Coord,
  text: z.string().check(z.minLength(1)),
});
// Free text centred at a coordinate — the escape hatch for anything Q1's
// automatic placement gets wrong. INK, no colour.
const TextDrawable = z.object({
  kind: z.literal('text'),
  at: Coord,
  text: z.string().check(z.minLength(1)),
});

// The one 3-D drawable (D6, Q6): a cuboid in cabinet oblique — 45°, depth
// drawn at half scale, receding up and to the right. `at` is the front-bottom-
// left corner. `unit` labels the three dimensions outside the solid ("4 cm");
// absent = unlabelled. `units` draws the unit-cube grid on the three visible
// faces (whole-number dimensions only, at most 12 per dimension — the importer
// refuses more). `hidden` false omits the three dashed hidden edges, which are
// drawn by default because Y7 counts edges.
const CuboidDrawable = z.object({
  kind: z.literal('cuboid'),
  at: z.optional(Coord),
  length: z.number().check(z.positive()),
  width: z.number().check(z.positive()),
  height: z.number().check(z.positive()),
  unit: z.optional(z.string().check(z.minLength(1))),
  units: z.optional(z.boolean()),
  hidden: z.optional(z.boolean()),
  color: z.optional(DrawableColor),
});

export const Drawable = z.discriminatedUnion('kind', [
  PointDrawable,
  CurveDrawable,
  ExpressionDrawable,
  SegmentDrawable,
  RayDrawable,
  PolygonDrawable,
  AngleMarkDrawable,
  TickMarkDrawable,
  ParallelMarkDrawable,
  SideLabelDrawable,
  TextDrawable,
  CuboidDrawable,
]);
export type Drawable = z.infer<typeof Drawable>;
