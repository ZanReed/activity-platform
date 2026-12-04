// =============================================================================
// index.ts — Public API for @activity/graph-kit
// -----------------------------------------------------------------------------
// The shared graphing kit: the scientific calculator, the graded graph,
// number-line and data-plot widgets, and the pure scorers the server grades
// with. This barrel is the inventory of what exists; NOTHING imports it —
// every consumer (app, viewer, Edge Functions, tests, scripts) imports a
// SUBPATH from package.json's `exports` (CLAUDE.md; enforced by
// scripts/tests/graph-kit-barrel.test.mjs), because the barrel would load
// JSXGraph and MathLive wherever it is imported.
// =============================================================================

// LAZY: the calculator half (MathLive + the panel chrome) is dynamic-imported
// behind this async wrapper, so it splits into its own chunk. The callers do
// the same at their own sites: `import('@activity/graph-kit/calculator')`,
// never a static import (CLAUDE.md).
export async function mountCalculator(
  mount: HTMLElement,
  rawConfig?: CalculatorConfig,
  hooks: MountHooks = {},
): Promise<CalculatorHandle> {
  const mod = await import('./calculator.js');
  return mod.mountCalculator(mount, rawConfig, hooks);
}
export type { CalculatorConfig, CalculatorHandle, MountHooks } from './calculator.js';
import type { CalculatorConfig, CalculatorHandle, MountHooks } from './calculator.js';

// The evaluation seam — exported so the future graded regression block can score
// with the SAME engine (see docs/design/interactive-graph-block.md), and so it
// stays unit-testable in isolation.
export {
  evaluate,
  normalizeAsciiMath,
  compileFunction,
  freeVariables,
  classifyExpression,
} from './evaluate.js';
export type { EvalOptions, EvalResult, ExpressionRow } from './evaluate.js';

// Math-answer equivalence (Model B math blanks) — pure numeric-sampling grader,
// the one comparison the server grader and the editor both use (math-blanks.md).
export { mathEquivalent } from './math-equivalent.js';
export type { EquivalenceMode, MathEquivalentOptions } from './math-equivalent.js';
export { latexToAscii, asciiToLatex } from './math-prompt-convert.js';
export { mountMathPrompts } from './math-prompt-mount.js';
// The pure graded/ungraded handle-layout decision (viewer ungraded input mode).
export { questionRecipe } from './graph-question.js';
export type { Recipe } from './graph-question.js';
export type {
  MathPromptMountOptions,
  MountedMathPrompts,
} from './math-prompt-mount.js';

// The least-squares engine (Stage 3) — pure math, standalone, so the future
// graded regression block scores with the SAME fits the calculator shows.
export {
  fitModel,
  fitLinear,
  fitQuadratic,
  fitExponential,
} from './regression.js';
export type {
  RegressionModel,
  DataPoint,
  Fit,
  FitOutcome,
} from './regression.js';
export { equationText, r2Text, formatCoefficient } from './fit-format.js';
export { createDataTable } from './data-table.js';
export type { DataTableHandle } from './data-table.js';

// The graded interactive-graph widget (Stage 5). mountGraphQuestion is the entry
// the viewer's lazy kit loader mounts per graph block (viewer
// blocks/kitSurfaces.ts); it dynamic-imports the board so JSXGraph stays in its
// own chunk.
export {
  mountGraphQuestion,
  mountGraphSystemQuestion,
  mountGraphFunctionSystemQuestion,
  mountGraphAuthor,
  mountGraphDisplay,
} from './graph-question.js';
export type {
  GraphQuestionConfig,
  GraphQuestionHandle,
  GraphQuestionHooks,
  GraphResponseData,
  GraphAuthorConfig,
  GraphAuthorHandle,
  GraphAuthorHooks,
  GraphDisplayConfig,
  GraphDisplayHandle,
} from './graph-question.js';
export type { DisplayDrawable } from './board.js';

// The graded number-line widget (1-D). mountNumberLineQuestion is what the
// viewer's lazy kit loader mounts per number_line block; mountNumberLineAuthor
// is the editor's authoring twin. Both dynamic-import the 1-D board so JSXGraph
// stays in its own chunk. The pure scorers are exported for the server grader
// and tests.
export {
  mountNumberLineQuestion,
  mountNumberLineAuthor,
} from './number-line-question.js';
export type {
  NumberLineQuestionConfig,
  NumberLineQuestionHandle,
  NumberLineQuestionHooks,
  NumberLineResponseData,
  NumberLineRestoreExtras,
  NumberLineAuthorConfig,
  NumberLineAuthorHandle,
  NumberLineAuthorHooks,
} from './number-line-question.js';
export {
  scoreNumberLinePoints,
  scoreNumberLineInterval,
} from './number-line-score.js';
export type {
  NumberLinePointKey,
  NumberLineIntervalKey,
  StudentInterval,
} from './number-line-score.js';

// The graded data-plot widget (statistics charts). mountDataPlotQuestion is what
// the viewer's lazy kit loader mounts per graded data_plot block; it
// dynamic-imports the SVG dot-plot board (no JSXGraph). There is no author twin —
// a data_plot is authored by editing its dataset and previewed with the static
// SVG (static-svg's renderDataPlotSvg, which the editor's DataPlotView draws).
export { mountDataPlotQuestion } from './data-plot-question.js';
export type {
  DataPlotQuestionConfig,
  DataPlotQuestionHandle,
  DataPlotQuestionHooks,
  DataPlotResponseData,
} from './data-plot-question.js';
export {
  scoreDotplot,
  frequencyMap,
  scoreHistogram,
  histogramCounts,
  scoreBoxplot,
  fiveNumberSummary,
} from './data-plot-score.js';
export type { FiveNumberSummary } from './data-plot-score.js';
export type {
  DataPlotBoardConfig,
  DataPlotBoardController,
  HistogramBoardController,
  BoxplotBoardController,
  FiveHandles,
} from './data-plot-board.js';

// Continuation-arrow geometry (pure) — exported for tests; board.ts is the
// real consumer.
export {
  curveEndArrows,
  rayArrowSpec,
  verticalArrowSpecs,
  arrowLength,
} from './display-arrows.js';
export type { ArrowSpec, ArrowWindow } from './display-arrows.js';

// The pure scorers — exported so the server grader and the tests score with
// the SAME logic the widget uses. scorePoints is the
// plot_point (consume-once, N-point) scorer; scoreFunction fits a curve of a
// family to the student's points and compares its parameters; fitFunction +
// handlesForFamily are the shared points↔curve helpers the editor authoring
// uses too.
// The system + inequality scorers joined this list in S4: the widget reaches
// them internally, but server-side grading calls them by name, and an
// unexported scorer would have meant reimplementing inequality and multi-curve
// marking — the exact duplication the shared-kit design exists to prevent.
export {
  scorePoints,
  scorePointsPartial,
  isPointCorrect,
  scoreFunction,
  scoreFunctionsPartial,
  scoreFunctionSystem,
  scoreInequality,
  scoreInequalityParts,
  scoreInequalityPartial,
  scoreInequalitySystem,
  scoreDomain,
  scoreDomainParts,
  fitFunction,
  handlesForFamily,
  startsForFamily,
  scoreRegion,
  scoreRegionsPartial,
  polygonOverlap,
  scoreRay,
  scoreRayParts,
  scoreRayPartial,
  scoreSegment,
  scoreSegmentParts,
  scoreVector,
  rayKeyShape,
  canonicalPair,
  rayArrowGlyphs,
  endpointLabels,
} from './graph-score.js';
export type {
  PointAnswerKey,
  FunctionModel,
  Fitted,
  SeedWindow,
  RegionAnswerKey,
  RayAnswerKey,
  SegmentAnswerKey,
  VectorAnswerKey,
  LinearShape,
  LinearPieceStudentAnswer,
  InequalityAnswerKey,
  InequalityStudentAnswer,
  InequalitySide,
  DomainAnswerKey,
  DomainStudentAnswer,
} from './graph-score.js';

// Mistake feedback (Drop B): authored anticipated-mistake matching + built-in
// classifiers. Pure like the scorers; the widget consumes these internally and
// tests/tooling reach them here.
export {
  compileMistakeMatchers,
  matchAuthoredMistake,
  classifyPointMistake,
  classifyFunctionMistake,
  classifyInequalityMistake,
  DRAWN_NOT_WRITTEN_MATCH,
  WRITTEN_NOT_DRAWN_MATCH,
  isReservedTransformMatch,
} from './mistakes.js';

// The freeform teacher command line (Drop 3): parse ANY equation/inequality/
// point-list format into a graph answer; format models back to canonical,
// reparseable strings. Shared by the editor's answer field, inequality
// authoring, and the markdown ```graph importer.
export {
  parseGraphFormula,
  parsePointList,
  formatModel,
  formatInequality,
  formatDomainClause,
  formatPoints,
  parseRaySegment,
  parseVector,
  formatVector,
  formatRay,
  formatSegment,
} from './formula.js';
export type { ParsedFormula, ParsedDomain, ShadeSide, ParsedRaySegment, ParsedVector } from './formula.js';

// Authored drawable colors: a stored palette KEY resolves to a hex here, the
// single source shared by the board, the renderer SVG, and the app picker.
export {
  DRAWABLE_PALETTE,
  DRAWABLE_PALETTE_KEYS,
  DRAWABLE_DEFAULT_COLOR,
  resolveDrawableColor,
} from './drawable-palette.js';
export type { DrawableColorKey } from './drawable-palette.js';

// NOTE: board.ts (JSXGraph) is deliberately NOT re-exported here — that would
// static-import it into the entry and defeat the lazy-split. Consumers that need
// the board (the calculator's graphing mode, the future graded block) dynamic-
// import('./board.js') so JSXGraph stays in its own on-demand chunk. The same
// applies to calculator.ts (MathLive) — reachable only through the async
// mountCalculator wrapper above, never a static re-export.
