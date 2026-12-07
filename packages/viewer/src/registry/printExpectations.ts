// =============================================================================
// registry/printExpectations.ts — the print rules the gate asserts (S5/T6)
// -----------------------------------------------------------------------------
// ONE location for the per-block print contract, consumed by the print gate
// (packages/app/e2e/print-rules.e2e.ts). Written for TWO surfaces originally —
// the retiring renderer's published page and the viewer's print mode — and
// reduced to one when the cross-surface half retired (S5-abs); the rules
// themselves did not change, only the number of pages they run against.
//
// HONEST NAMING (ruling S5-5, conceding outside-voice finding #4): this is NOT
// "derived from PrintSpec so it cannot drift". Two parts genuinely derive from
// the registry — `break-inside` and `break-after` come straight off PrintSpec,
// and the roster comes off `registeredBlockTypes` — but the rest is a written
// table, because the real rules are per-BLOCK, not per-treatment (a graph
// canvas caps at 3.5in while a number line caps at 5in, both `static-svg`), and
// and because it needs a selector per rule. The guarantee this file offers is
// SINGLE LOCATION + ROSTER GUARDS, not derivation. That distinction matters: S4 shipped a test double that diverged
// from the helper it stood in for, and both sides passed their own tests
// (learning `test-double-divergence-hides-integration-bugs`). A table that
// claims to be derived invites exactly that under-assertion.
//
// WHY the gate asserts THIS instead of comparing the two surfaces pixel to
// pixel (ruling S5-6): the surfaces are deliberately different renderings —
// different DOM, different container layout, different font pipelines — so a
// cross-surface pixel threshold is either permanently red or vacuously loose.
// Parity that can be falsified is "every ruled print RULE holds on both
// surfaces". Pixels are compared viewer-against-viewer only (screenshot
// baselines, T8), and the subjective half is one recorded human sign-off on a
// generated contact sheet (T10).
//
// SOME SELECTORS BELOW DO NOT EXIST YET. T1 (viewer print CSS) and T2 (the
// print-only static SVG twins) implement them; a check whose target is missing
// FAILS, and that failing list is the build's to-do. That is the gate working,
// not a bug. Nothing here asserts against the renderer's own output as the
// source of truth — the renderer surface is held to the same declared rules, so
// the two deliberate improvements ruled in S5-OV6 (below) are improvements on
// the VIEWER without touching published pages.
//
// BUNDLE DISCIPLINE: this module imports FROM registry.ts and is never imported
// BY it, and it is not re-exported from server/index.ts — so it cannot reach
// the get-activity Edge Function bundle. (V9 lesson: component bindings on
// registry entries leaked the whole component tree into that bundle, 888 KiB →
// 21 MB, because the read API imports the registry.)
// =============================================================================

import { blockRegistry, registeredBlockTypes } from './registry.js';
import type { BlockType, PrintTreatment } from './types.js';

// -----------------------------------------------------------------------------
// Vocabulary
// -----------------------------------------------------------------------------

/** Sentinel target meaning "the block COMPONENT's own root element" — the one
 * element per block carrying `[data-block-type="…"]` (and `data-variant`,
 * `data-interaction`, `data-has-figures`). Rules about how the component itself
 * looks — its border, its ink — target this. */
export const BLOCK_ROOT = ':block-root';

/** Sentinel target meaning "the container's WRAPPER around the block" — the one
 * element per block carrying `[data-block-wrapper="…"]`. It holds the number
 * gutter and the component together, so rules about the block's place on the
 * page — break-inside, being hidden outright — target this. Descendant
 * selectors resolve inside the wrapper, so they see the number too. */
export const BLOCK_WRAPPER = ':block-wrapper';

// NOTE (S5.5, cross-surface retirement): `target` used to be a per-surface map
// with an explicit `notApplicable` escape, because a rule could apply to the
// viewer and not to the retiring renderer. With one surface left there is
// nothing to except a rule FROM — a rule a block should not be held to is
// declared in `suppressedChecksFor`, which already carries a reason — so the
// target is simply the selector.

/**
 * The closed set of things the gate knows how to assert. Closed on purpose:
 * the harness implements each kind exactly once, so a new rule is a new entry
 * in a table rather than new assertion code scattered through the suite.
 *
 *  - computed        — a computed CSS property must be one of these values.
 *  - hidden          — not rendered, or `display: none`.
 *  - visible         — present and not `display: none`.
 *  - bare-underline  — top/left/right borders none; bottom solid with non-zero
 *                      width. The shared "blanks neutralize to writing lines"
 *                      rule, asserted without pinning a COLOUR (the renderer
 *                      says `black`, the viewer resolves an ink token).
 *  - boxed           — a real border on all four sides, in the given style.
 *  - ink-not-paper   — the computed colour is not a paper colour. This is the
 *                      S5-9 dark-mode guard: viewer print colours resolve from
 *                      theme tokens, so a dark-mode student could otherwise
 *                      print white ink on white paper.
 *  - max-width-capped— computed max-width is a real length, not `none`, so a
 *                      figure cannot run off the sheet.
 *  - writing-space   — computed min-height is at least N times the font size:
 *                      there is room to answer by hand.
 *  - drawable-count  — the print SVG declares how many authored drawables it
 *                      contains via `data-drawables`. `zero: true` means the
 *                      empty axes a student plots ONTO; `zero: false` means the
 *                      authored content a display figure exists to show. This
 *                      is the falsifiable form of ruling S5-1-as-amended
 *                      (OV4) and is a CONTRACT ON T2's extracted SVG module:
 *                      both surfaces emit the attribute from the same code.
 */
export type PrintExpectation =
  | { readonly kind: 'computed'; readonly property: string; readonly oneOf: readonly string[] }
  | { readonly kind: 'hidden' }
  | { readonly kind: 'visible' }
  | { readonly kind: 'bare-underline' }
  | { readonly kind: 'boxed'; readonly style: 'solid' | 'dashed' | 'double' | 'dotted' }
  | { readonly kind: 'ink-not-paper' }
  | { readonly kind: 'max-width-capped' }
  | { readonly kind: 'writing-space'; readonly minEm: number }
  | { readonly kind: 'drawable-count'; readonly zero: boolean };

export interface PrintCheck {
  /** Stable id — appears in failure output and in the coverage guard. */
  readonly id: string;
  /** The rule in one human sentence. Failure messages quote it, so a red gate
   * reads as "blanks must print as bare writing lines", not a selector dump. */
  readonly rule: string;
  readonly target: string;
  readonly expect: PrintExpectation;
}

/** Instance facts a check may depend on. Both are real axes in the schema:
 * callout carries a `variant`, and the graph family carries
 * `interaction.type` (whose `display` value is the content-not-question
 * case). The fixture supplies them; absent means "the type's base case". */
export interface PrintInstanceContext {
  readonly variant?: string;
  readonly interaction?: string;
  /**
   * Does THIS instance carry choice/item/target figures?
   *
   * Widened for ruling A9: matching's page-break behaviour depends on its
   * CONTENT, not just its type, so the check has to know which branch it is
   * asserting or it can only ever prove one of them.
   */
  readonly figures?: boolean;
}

/**
 * Resolve a possibly-conditional `breakInside` to the concrete CSS value this
 * instance must actually compute to.
 *
 * The conditional exists so the registry keeps telling the truth (E3). That is
 * only worth anything if the CHECK resolves it the same way the stylesheet
 * does — otherwise the declaration is honest and the gate is vacuous, which is
 * the failure this project has already paid for twice.
 */
export function resolveBreakInside(
  declared: 'avoid' | 'auto' | 'avoid-unless-figures',
  ctx: PrintInstanceContext,
): 'avoid' | 'auto' {
  if (declared !== 'avoid-unless-figures') return declared;
  return ctx.figures ? 'auto' : 'avoid';
}

// -----------------------------------------------------------------------------
// Universal checks — true of EVERY block on a printed worksheet (ruling 7.3A:
// the clean-worksheet default) plus the dark-mode ink guard (S5-9).
// -----------------------------------------------------------------------------

const UNIVERSAL_CHECKS: readonly PrintCheck[] = [
  {
    id: 'chrome/state-pill',
    rule: 'Check-state chrome never prints — a printed worksheet is the blank version.',
    target: '.viewer-state-pill',
    expect: { kind: 'hidden' },
  },
  {
    id: 'chrome/server-feedback',
    rule: 'Server feedback is an online-only affordance and never prints.',
    target: '[data-feedback="server"]',
    expect: { kind: 'hidden' },
  },
  {
    id: 'chrome/solutions',
    rule: 'Solutions are excluded from the default print (ruling 7.4A).',
    target: '.viewer-solution',
    expect: { kind: 'hidden' },
  },
  {
    id: 'ink/not-paper',
    rule: 'Printed text is ink-coloured regardless of the screen theme — a dark-mode student must not print white on white (S5-9).',
    target: BLOCK_ROOT,
    expect: { kind: 'ink-not-paper' },
  },
  {
    id: 'chrome/written-answer-key',
    rule: "The teacher's written answer key never prints on a student worksheet.",
    // The answer-key slice's paper channel (T7). Universal rather than scoped
    // to short_answer/essay on purpose: the answer-key CONTEXT is
    // document-wide, so the next block type that grows a written key inherits
    // this rule instead of needing to remember it.
    //
    // ⚠ ITS NON-VACUITY LIVES ELSEWHERE, and that is worth saying out loud
    // because this check cannot fail on the route the print gate visits: the
    // gate loads /dev/viewer WITHOUT `answers=1`, so the provider is never
    // mounted and the element is never in the DOM. A `hidden` expectation
    // passes on an absent element ("not rendered"), so on its own this is the
    // "passing because of what is absent" shape this repo keeps naming.
    // What makes it real is the PAIR in print-answer-key.e2e.ts: the positive
    // rows load `answers=1` and assert the key IS there with the right label,
    // and the negative-direction row loads the same page without it and
    // asserts zero `[data-answer-key]` elements — which this panel carries.
    // The declaration lives here because that is this file's job (single
    // location for the print contract); the falsification lives there.
    target: '.viewer-written-key',
    expect: { kind: 'hidden' },
  },
];

// -----------------------------------------------------------------------------
// ✅ RESOLVED — the numbered-question print rule now EXISTS (`numbering/prints`)
// -----------------------------------------------------------------------------
// This block used to explain why the rule could not be written: the viewer
// rendered no problem number for ANY block type, because the implementation
// (the renderer's renderNumberGutter) died with packages/renderer at S9 Drop 4
// and the viewer never inherited it, while the registry declaration and its
// declaration-vs-declaration guard survived and kept reading as coverage.
//
// The viewer-numbering slice built that surface, so the rule is declared above,
// DERIVED from `blockRegistry[type].numbered` rather than hand-listed — a list
// of numbered types kept here would be the third copy of exactly the rule that
// went wrong twice already.
// -----------------------------------------------------------------------------

/** Values a computed `color` may not take on paper. */
export const PAPER_COLOURS: readonly string[] = [
  'transparent',
  'rgba(0, 0, 0, 0)',
  'rgb(255, 255, 255)',
  '#ffffff',
  'white',
];

// -----------------------------------------------------------------------------
// Treatment table — the shared per-treatment rules.
// -----------------------------------------------------------------------------

const TREATMENT_CHECKS: { readonly [T in PrintTreatment]: readonly PrintCheck[] } = {
  prose: [],

  // EMPTY ON PURPOSE — the cap rows live per TYPE, in TYPE_CHECKS below.
  //
  // This treatment serves BOTH `image` and `graph_figure`, whose markup has
  // nothing in common, so the one shared row had to name both selectors:
  // `.viewer-image__img, .viewer-figure__svg`. A comma-list target is a
  // VACUITY HAZARD, and this one had gone vacuous: `.viewer-figure__svg` no
  // longer exists (the converged GraphFigure renders the engine's own `<svg>`
  // as a direct child), yet the row kept passing because the image half still
  // matched. A row that can be satisfied by a DIFFERENT type than the one it
  // is checking is not checking anything.
  //
  // Single-selector rows cannot fail this way and need no extra assertion to
  // prove it: `printChecks.ts` returns `status: 'absent'` when a target
  // matches zero elements, and `describeFailures` treats absent as a failure.
  // Non-vacuity is the harness's job; keeping one selector per row is ours.
  figure: [],

  'variant-border-box': [
    // The variant-specific border STYLE is added per-instance below: colour
    // carries the variant on screen, and in grayscale only the style survives.
    {
      id: 'callout/bordered',
      rule: 'A callout prints as a bordered box (its variant rides the border style, which survives grayscale).',
      // BLOCK_ROOT: the border is the callout COMPONENT's own root, not a
      // descendant of it.
      target: BLOCK_ROOT,
      expect: { kind: 'visible' },
    },
  ],

  'bordered-box': [
    {
      id: 'scaffold/box-visible',
      rule: 'A scaffold card prints as a plain bordered box — colour carries no meaning in black and white, the border and label do.',
      target: BLOCK_ROOT,
      expect: { kind: 'visible' },
    },
  ],

  'underline-blanks': [
    {
      id: 'blanks/bare-underline',
      rule: 'Blanks neutralize to bare writing lines.',
      target: '.viewer-blank__input',
      expect: { kind: 'bare-underline' },
    },
    {
      id: 'blanks/no-verdict-fill',
      rule: 'Correct/incorrect fills are neutralized — a printed worksheet has no scored state to convey.',
      target: '.viewer-blank__input',
      expect: {
        kind: 'computed',
        property: 'background-color',
        oneOf: ['transparent', 'rgba(0, 0, 0, 0)'],
      },
    },
    {
      id: 'blanks/hint-affordances-hidden',
      rule: 'Hint and mistake buttons are screen affordances and never print.',
      target: '.viewer-blank__feedback',
      expect: { kind: 'hidden' },
    },
  ],

  'off-paper': [
    {
      id: 'video/prints-nothing',
      rule: 'A clip prints nothing: the faded blocks it pauses at are already on the paper.',
      // The WRAPPER is what CSS hides: the component inside it is a bare
      // `<div hidden>` in print, and a hidden parent is what keeps it off paper.
      target: BLOCK_WRAPPER,
      expect: { kind: 'hidden' },
    },
  ],

  'data-table': [
    {
      id: 'table/grid-ruled',
      rule:
        'The table prints as a ruled grid. This is the whole reason the block ' +
        'exists: the ```columns workaround drew its dividers PER COLUMN, so a ' +
        'cell whose label wrapped desynced the two columns\' rules. A real ' +
        'border on the cell is what holds a row together on paper.',
      target: '.viewer-table__cell',
      // Solid: the plain grid rule. The border-STYLE vocabulary carries meaning
      // for callouts (variant in grayscale); a table's rules mean only "cell".
      expect: { kind: 'boxed', style: 'solid' },
    },
    {
      id: 'table/blank-bare-underline',
      rule:
        'A blank cell neutralizes to a bare writing line, exactly as a blank ' +
        'in prose does — the underline-blanks behaviour, scoped inside a cell.',
      target: '.viewer-table__cell .viewer-blank__input',
      expect: { kind: 'bare-underline' },
    },
    {
      id: 'table/no-verdict-fill',
      rule:
        'Correct/incorrect fills are neutralized — a printed worksheet has no ' +
        'scored state to convey.',
      target: '.viewer-table__cell .viewer-blank__input',
      expect: {
        kind: 'computed',
        property: 'background-color',
        oneOf: ['transparent', 'rgba(0, 0, 0, 0)'],
      },
    },
    {
      id: 'table/ink-not-paper',
      rule: 'Cell text and rules print as ink, never as a screen-theme tint.',
      target: '.viewer-table__cell',
      expect: { kind: 'ink-not-paper' },
    },
    {
      id: 'table/capped-width',
      rule:
        'A table wider than the page is capped rather than clipped or rotated ' +
        '(ruling R9): the author\'s decision, not a discovery made in a ' +
        'classroom with half a table missing.',
      target: '.viewer-table__grid',
      expect: { kind: 'max-width-capped' },
    },
  ],

  'choice-letters': [
    {
      id: 'mc/inputs-hidden',
      rule: 'Native radio/checkbox controls never print — the choice letters are the circle-me markers.',
      target: '.viewer-mc__choice input',
      expect: { kind: 'hidden' },
    },
    {
      id: 'mc/letter-visible',
      rule: 'Each choice prints its letter, which is what the student circles.',
      target: '.viewer-mc__letter',
      expect: { kind: 'visible' },
    },
    {
      id: 'mc/no-tap-floor',
      rule: 'Choice rows shed the 44px tap floor on paper — a four-option question must not spend ~1.85in before its content counts (B5).',
      target: '.viewer-mc__label',
      expect: { kind: 'computed', property: 'min-height', oneOf: ['0px', 'auto'] },
    },
    {
      id: 'mc/no-verdict-fill',
      rule: 'Post-check choice highlighting is neutralized on paper.',
      target: '.viewer-mc__choice',
      expect: {
        kind: 'computed',
        property: 'background-color',
        oneOf: ['transparent', 'rgba(0, 0, 0, 0)'],
      },
    },
  ],

  'letter-bank': [
    {
      id: 'matching/interactive-hidden',
      rule: 'The interactive dock and its controls never print.',
      target: '.viewer-matching__select',
      expect: { kind: 'hidden' },
    },
    {
      id: 'matching/letter-line',
      rule: 'Each item prints a write-the-letter line — the century-old paper convention.',
      target: '.viewer-matching__letter-line',
      expect: { kind: 'bare-underline' },
    },
    {
      id: 'matching/no-tap-floor',
      rule: 'Matching rows shed the 44px tap floor on paper — the floor is finger ergonomics, not layout (B5).',
      target: '.viewer-matching__item',
      expect: { kind: 'computed', property: 'min-height', oneOf: ['0px', 'auto'] },
    },
    {
      id: 'matching/bank-visible',
      rule: 'The lettered bank prints so the student can read the options.',
      target: '.viewer-matching__bank',
      expect: { kind: 'visible' },
    },
  ],

  'number-boxes': [
    {
      id: 'ordering/controls-hidden',
      rule: 'Reorder controls and grips never print.',
      target: '.viewer-ordering__controls',
      expect: { kind: 'hidden' },
    },
    {
      id: 'ordering/no-tap-floor',
      rule: 'Ordering rows shed the 44px tap floor on paper — the floor is finger ergonomics, not layout (B5).',
      target: '.viewer-ordering__item',
      expect: { kind: 'computed', property: 'min-height', oneOf: ['0px', 'auto'] },
    },
    {
      id: 'ordering/number-box',
      rule: 'Each row prints a write-in box — "number the steps 1 to N".',
      target: '.viewer-ordering__number-box',
      expect: { kind: 'boxed', style: 'solid' },
    },
  ],

  'static-svg': [
    {
      id: 'canvas/live-board-hidden',
      rule: 'The interactive board never prints — it would print the student’s in-progress work onto a clean worksheet, and it depends on a lazily-loaded kit (S5-1).',
      target: '.viewer-graph__canvas, .viewer-number-line__canvas, .viewer-data-plot__canvas',
      expect: { kind: 'hidden' },
    },
    {
      id: 'canvas/print-svg-visible',
      rule: 'A kit-free static SVG prints in the board’s place — a real grid the student works on by hand.',
      target: '[data-print-svg]',
      expect: { kind: 'visible' },
    },
  ],

  'writing-box': [
    {
      id: 'freetext/writing-area',
      rule: 'Free text prints as a bordered area with room to write by hand.',
      // photo_response's is its work box (media submissions §8): the same
      // promise, room to write, with no control on it.
      target: '.viewer-short-answer__input, .viewer-self-explanation__input, .viewer-essay__input, .viewer-photo-response__box',
      expect: { kind: 'writing-space', minEm: 4 },
    },
    {
      id: 'photo/controls-hidden',
      rule: 'A photo question prints as its work box only: Add a photo, Use my phone, the thumbnails and their notes never print — on paper the paper is the work (media submissions §8).',
      // Real on the print-rules route, which renders the SCREEN block under
      // print media (the controls are in the DOM there); the ?mode=print
      // route never renders them at all.
      target: '.viewer-photo-response__controls',
      expect: { kind: 'hidden' },
    },
    {
      id: 'freetext/wordcount-hidden',
      rule: 'The live word counter is a screen affordance and never prints.',
      target: '.viewer-essay__count',
      expect: { kind: 'hidden' },
    },
  ],
};

// -----------------------------------------------------------------------------
// Per-TYPE checks — the honest part of the table (outside-voice #4). Two blocks
// can share a treatment and still owe different rules.
// -----------------------------------------------------------------------------

const TYPE_CHECKS: Partial<Record<BlockType, readonly PrintCheck[]>> = {
  correspondence: [
    // The letter-bank contract, under this block's own class names (its
    // matching/* treatment rows are suppressed with pointers here). One row
    // per property, selectors owned by Correspondence.tsx.
    {
      id: 'correspondence/interactive-hidden',
      rule: 'The per-cell selects never print.',
      target: '.viewer-correspondence__select',
      expect: { kind: 'hidden' },
    },
    {
      id: 'correspondence/letter-line',
      rule: 'Each cell prints a write-the-marker line — the letter-bank paper convention, once per column.',
      target: '.viewer-correspondence__letter-line',
      expect: { kind: 'bare-underline' },
    },
    {
      id: 'correspondence/no-tap-floor',
      rule: 'Item rows shed the 44px tap floor on paper — the floor is finger ergonomics, not layout (B5).',
      target: '.viewer-correspondence__item',
      expect: { kind: 'computed', property: 'min-height', oneOf: ['0px', 'auto'] },
    },
    {
      id: 'correspondence/letter-beside-target',
      rule: 'Each bank row prints its marker and its text on one line ("i. rises through the origin"), not the marker alone above it (stress test 2026-11-20).',
      target: '.viewer-correspondence__target',
      expect: { kind: 'computed', property: 'display', oneOf: ['flex'] },
    },
    {
      id: 'correspondence/bank-visible',
      rule: 'Every marked card bank prints so the student can read the options.',
      target: '.viewer-correspondence__bank',
      expect: { kind: 'visible' },
    },
  ],
  image: [
    {
      id: 'image/capped',
      rule: 'A printed image is capped so it cannot run off the sheet.',
      target: '.viewer-image__img',
      expect: { kind: 'max-width-capped' },
    },
  ],
  graph_figure: [
    {
      // NOT `figure/capped` — that id belongs to the CHOICE figure cap below,
      // and two rows sharing an id makes a gate report ambiguous.
      id: 'figure/standalone-capped',
      rule: 'A standalone graph figure is capped so it cannot run off the sheet.',
      // A DIRECT child, and the component guarantees it: GraphFigure sets the
      // engine markup on the .viewer-figure element itself; the Y7 caption
      // wrapper (ER-8) sits OUTSIDE it, so this selector cannot be pushed out
      // of reach by an added element.
      target: '.viewer-figure > svg',
      expect: { kind: 'max-width-capped' },
    },
    {
      id: 'figure/draws-its-drawables',
      rule: 'A standalone figure prints drawables — an empty grid where a picture was authored is the content loss this block type shipped with for four months.',
      // Bound to the engine's OWN output contract, the same `data-drawables`
      // count the static-svg canvases assert through, so grid lines cannot
      // satisfy it. Since the Y7 geometry slice the count includes MARKS
      // (angle_mark, tick_mark, parallel_mark, side_label, text): each is a
      // drawable in its own right (Q2), so a figure of marks alone is not
      // empty, and a triangle with five marks reports six.
      //
      // ⚠ WHAT THIS ROW DOES NOT CATCH, measured rather than assumed. The
      // count is of drawables the engine was GIVEN, so on a fixture carrying a
      // curve AND a point, a renderer that silently dropped the curve still
      // reports a non-zero count and this row PASSES — proven by mutation
      // 2026-08-23 (filter out `curve`, run this gate: green). It catches
      // "drew nothing at all", which is what the pre-convergence component did
      // on a curve-only figure and what a broken engine call would do here.
      //
      // The row that catches a DROPPED KIND is
      // `tests/components/graph-figure.test.tsx`, which asserts the count is
      // exactly 2 and that both lines are stroked paths. Print gates the page;
      // the component test gates the drawing. Neither is redundant, and
      // neither should be described as doing the other's job.
      target: '.viewer-figure > svg',
      expect: { kind: 'drawable-count', zero: false },
    },
  ],
  chart: [
    {
      id: 'chart/capped',
      rule: 'A chart is capped so it cannot run off the sheet.',
      // The chart reuses the figure's markup: the engine's <svg> is a direct
      // child of .viewer-figure, and the hidden data table is its SIBLING.
      target: '.viewer-figure > svg',
      expect: { kind: 'max-width-capped' },
    },
    {
      id: 'chart/draws-its-data',
      rule: 'A chart prints its data — an empty frame where a chart was authored is content loss.',
      // The engine's `data-drawables` is series × categories, so the axis and
      // gridlines cannot satisfy it. Like the figure row above, it catches
      // "drew nothing", not a dropped series: tests/components/chart.test.tsx
      // counts the bars.
      target: '.viewer-figure > svg',
      expect: { kind: 'drawable-count', zero: false },
    },
  ],
  interactive_graph: [
    {
      id: 'graph/hand-plottable-cap',
      rule: 'The grid caps at a hand-plottable paper size (3.5in today).',
      target: '[data-print-svg]',
      expect: { kind: 'max-width-capped' },
    },
  ],
  number_line: [
    {
      id: 'number-line/hand-markable-cap',
      rule: 'The line caps at a hand-markable width (5in today) — wider than a graph grid, because a number line is one-dimensional.',
      target: '[data-print-svg]',
      expect: { kind: 'max-width-capped' },
    },
  ],
  faded_worked_example: [
    {
      id: 'faded-example/dashed-border',
      rule: 'The faded example keeps a DASHED border so it stays distinct from the solid worked-example box in grayscale.',
      target: BLOCK_ROOT,
      expect: { kind: 'boxed', style: 'dashed' },
    },
  ],
  worked_example: [
    {
      id: 'worked-example/solid-border',
      rule: 'The worked example prints as a solid bordered box.',
      target: BLOCK_ROOT,
      expect: { kind: 'boxed', style: 'solid' },
    },
  ],
  learning_objectives: [
    {
      id: 'objectives/solid-border',
      rule: 'The objectives card prints as a solid bordered box.',
      target: BLOCK_ROOT,
      expect: { kind: 'boxed', style: 'solid' },
    },
  ],
  essay: [
    {
      id: 'essay/taller-writing-space',
      rule: 'An essay gets a taller writing area than a short answer — the paper affordance should match the expected length.',
      // An essay gets more room than a one-line answer — an improvement the
      // cross-surface gate surfaced (the page it replaced gave every free-text
      // block the same box).
      target: '.viewer-essay__input',
      expect: { kind: 'writing-space', minEm: 8 },
    },
  ],
};

/** Callout variant → the border style that carries it in grayscale. Both
 * surfaces encode the same mapping (the renderer as literal styles, the viewer
 * as `--callout-*-print-border` tokens). */
const CALLOUT_VARIANT_BORDERS: Readonly<Record<string, 'solid' | 'dashed' | 'double' | 'dotted'>> =
  {
    info: 'solid',
    warning: 'dashed',
    success: 'double',
    note: 'dotted',
  };

/** Graph-family interaction values that are CONTENT rather than a question.
 * A display figure must print the drawables it exists to show; a question
 * prints empty axes for the student to work on (ruling S5-1 as amended by
 * OV4 — an empty-axes twin would have deleted authored content from paper). */
const DISPLAY_INTERACTIONS: readonly string[] = ['display'];

/**
 * Treatment checks a specific type opts OUT of, each with the reason.
 *
 * A treatment describes the usual shape of a paper affordance; a type can
 * legitimately realise it differently. Suppression is per-check and must be
 * justified, so the alternative to a wrong assertion is a written exemption
 * rather than a quietly weakened rule.
 */
const SUPPRESSED: Partial<Record<BlockType, Readonly<Record<string, string>>>> = {
  correspondence: {
    // Correspondence realises the letter-bank treatment under its OWN class
    // names (.viewer-correspondence__*), per column. The treatment table's
    // matching/* selectors can never match it; the equivalent contract is
    // asserted by the correspondence/* rows in TYPE_CHECKS — same four
    // properties, right selectors. (CI caught exactly this on the block's
    // first pushed run, 33453648230: three "[absent] matching/*" rows.)
    'matching/interactive-hidden':
      'Asserted as correspondence/interactive-hidden on .viewer-correspondence__select.',
    'matching/letter-line':
      'Asserted as correspondence/letter-line on .viewer-correspondence__letter-line.',
    'matching/no-tap-floor':
      'Asserted as correspondence/no-tap-floor on .viewer-correspondence__item.',
    'matching/bank-visible':
      'Asserted as correspondence/bank-visible on .viewer-correspondence__bank.',
  },
  math_block: {
    'blanks/bare-underline':
      'A math gap is rendered MATH, not an input: in print it is an empty KaTeX box inside the equation (EMPTY_GAP_LATEX), which is the writing affordance. There is no input element to neutralise.',
    'blanks/no-verdict-fill':
      'Same: no input element exists to carry a verdict fill in print.',
    'blanks/hint-affordances-hidden':
      'Math gaps carry no hint or mistake buttons — those belong to fill_in_blank.',
  },
};

// -----------------------------------------------------------------------------
// The public helper
// -----------------------------------------------------------------------------

/**
 * Every print rule that must hold for one block instance on the viewer print
 * surface. ("On both surfaces" until the cross-surface half retired with the
 * renderer's gate, 29ea4f5 — A27.)
 *
 * Composition, in order:
 *   1. break-inside / break-after — DERIVED from the registry's PrintSpec.
 *   2. universal clean-worksheet chrome + the dark-mode ink guard.
 *   3. the block's treatment table.
 *   4. per-type additions (caps, border styles, writing-space depth).
 *   5. per-instance additions (callout variant border, graph display-vs-question).
 */
export function printExpectations(
  type: BlockType,
  ctx: PrintInstanceContext = {},
): readonly PrintCheck[] {
  const spec = blockRegistry[type].print;

  // Figure checks are INSTANCE-scoped, never per-type: the primary
  // multiple_choice fixture carries no figures, so an unconditional rule here
  // reports "no element matched" against it — a check that fails for the wrong
  // reason. `variantPrintRoster` supplies the figure-bearing instance.
  //
  // Both halves matter and neither is obvious. The block-level graph twins are
  // hidden on SCREEN by `[data-print-svg]` and revealed only in print, so the
  // easiest way to build a choice figure is to reuse that machinery and ship
  // something that renders on paper only — hence the visibility rule. And
  // without a cap, four 400px-square graphs inside a break-inside:avoid block
  // do not fit a page at all (A2).
  const figureChecks: readonly PrintCheck[] = ctx.figures
    ? [
        {
          id: 'figure/prints',
          rule: 'An authored choice figure is ON the printed page — it IS the question.',
          target: '.viewer-choice-figure',
          expect: { kind: 'visible' },
        },
        {
          id: 'figure/capped',
          // ⚠ ASSERTS THE VALUE, not merely "a cap exists". `max-width-capped`
          // was the obvious spelling and it is VACUOUS here: the screen rule
          // already caps this element at 11rem, so the check passed with the
          // print cap deleted — proven by mutation, not by reading. 1.75in is
          // 168px at 96dpi, and it is the number that makes four figures fit a
          // page; 11rem (176px) does not.
          rule: 'A choice figure caps at the PAPER size that lets four fit one page (1.75in = 168px).',
          target: '.viewer-choice-figure',
          expect: { kind: 'computed', property: 'max-width', oneOf: ['168px'] },
        },
      ]
    : [];

  const breakInside = resolveBreakInside(spec.breakInside, ctx);
  const derived: PrintCheck[] = [
    {
      id: 'spec/break-inside',
      rule:
        spec.breakInside === 'avoid-unless-figures'
          ? `PrintSpec declares break-inside: ${spec.breakInside} for ${type}; this instance ${ctx.figures ? 'HAS' : 'has no'} figures, so it must compute to ${breakInside}.`
          : `PrintSpec declares break-inside: ${spec.breakInside} for ${type}.`,
      // The wrapper: the stylesheet's break-inside list lands there, because an
      // avoid on the wrapper would beat anything the component root declared.
      target: BLOCK_WRAPPER,
      expect: { kind: 'computed', property: 'break-inside', oneOf: [breakInside] },
    },
  ];

  // THE NUMBER ON PAPER — derived from the registry's `numbered` declaration,
  // never a hand-kept list of types (viewer-numbering V6). A worksheet whose
  // questions carry no number cannot be marked against its answer key: the key
  // prints "1. …, 2. …" against a sheet with nothing to match them to. That is
  // the whole reason the numbering slice exists, so it gets a print rule.
  //
  // `when_gradable` types are excluded here rather than guessed at: a display
  // graph is genuinely unnumbered, and this function is handed a bare type for
  // the roster run, so 'always' is the only case it can assert without knowing
  // the instance.
  //
  // ONLY ON THE BASE RUN. Numbering is a block-level property, asserted once
  // per type; re-asserting it per variant would test the same thing again.
  // (The number lives in the WRAPPER's gutter, beside the component root; the
  // harness resolves descendant targets inside the wrapper, so a variant run
  // could see it — it just has nothing new to prove.)
  const isBaseRun = ctx.variant === undefined && ctx.interaction === undefined;
  if (isBaseRun && blockRegistry[type].numbered === 'always') {
    derived.push({
      id: 'numbering/prints',
      rule: `${type} is a numbered question, so its number must reach paper — an unnumbered worksheet cannot be marked against its key.`,
      target: '.viewer-block__number',
      expect: { kind: 'visible' },
    });
  }

  if (spec.keepWithNext) {
    derived.push({
      id: 'spec/keep-with-next',
      rule: `${type} must never be stranded at a page bottom, away from what it introduces.`,
      target: BLOCK_ROOT,
      expect: { kind: 'computed', property: 'break-after', oneOf: ['avoid'] },
    });
  }

  const perInstance: PrintCheck[] = [];

  if (type === 'callout') {
    const variant = ctx.variant ?? 'info';
    const style = CALLOUT_VARIANT_BORDERS[variant];
    if (style !== undefined) {
      perInstance.push({
        id: `callout/border-style/${variant}`,
        rule: `A ${variant} callout encodes its variant in the border STYLE (${style}), which survives grayscale.`,
        target: BLOCK_ROOT,
        expect: { kind: 'computed', property: 'border-left-style', oneOf: [style] },
      });
    }
  }

  if (spec.treatment === 'static-svg') {
    const isDisplay = ctx.interaction !== undefined && DISPLAY_INTERACTIONS.includes(ctx.interaction);
    perInstance.push({
      id: isDisplay ? 'canvas/display-keeps-drawables' : 'canvas/question-prints-empty',
      rule: isDisplay
        ? 'A display figure prints the authored drawables it exists to show — printing empty axes would delete the content.'
        : 'A question prints empty axes for the student to plot onto; their in-progress work is stripped (7.3A).',
      // The attribute is on the SVG element, not on the container that holds
      // it — the first gate run caught this reading null off the wrapper.
      target: '[data-print-svg] svg',
      expect: { kind: 'drawable-count', zero: !isDisplay },
    });
  }

  // A suppressed check is OMITTED, not emitted as unrunnable. Emitting it with
  // both surfaces marked not-applicable produced a check that could never fail,
  // which the guard suite correctly rejected: a rule that cannot run is not a
  // rule. The exemption still has to be declared and justified — see
  // suppressedChecksFor — it just does not masquerade as coverage.
  const suppressed = SUPPRESSED[type] ?? {};
  const treatment = TREATMENT_CHECKS[spec.treatment].filter(
    (check) => suppressed[check.id] === undefined,
  );

  return [
    ...derived,
    ...UNIVERSAL_CHECKS,
    ...treatment,
    ...(TYPE_CHECKS[type] ?? []),
    ...figureChecks,
    ...perInstance,
  ];
}

/**
 * Treatment checks this block type opts out of, with the reason for each.
 *
 * Exposed so the guard suite can prove every exemption names a real check and
 * carries a real justification: the alternative to a wrong assertion has to be
 * a written exemption, not a silently missing rule.
 */
export function suppressedChecksFor(
  type: BlockType,
): Readonly<Record<string, string>> {
  return SUPPRESSED[type] ?? {};
}

/** A check's selector. Kept as a function rather than a field read because the
 * harness resolves BLOCK_ROOT and BLOCK_WRAPPER through it. */
export function targetFor(check: PrintCheck): string {
  return check.target;
}

// -----------------------------------------------------------------------------
// Rosters — what the gate must cover (S5-6). Three classes, because a fixture
// set keyed only to the block registry is structurally blind to layout and to
// the document-level print layer (outside-voice #1 and #2).
// -----------------------------------------------------------------------------

/** Class 1 — one fixture per registry entry (plus the variants below). Derived,
 * so a new block type cannot skip the gate. */
export const blockPrintRoster: readonly BlockType[] = registeredBlockTypes;

/** Variants that need their OWN fixture because a rule differs across them —
 * not every variant, only the ones that change a printed rule. */
export const variantPrintRoster: readonly {
  readonly type: BlockType;
  readonly ctx: PrintInstanceContext;
  readonly why: string;
}[] = [
  {
    type: 'multiple_choice',
    ctx: { figures: true },
    why: 'the figure instance prints its graphs, capped so four fit a page',
  },
  { type: 'callout', ctx: { variant: 'info' }, why: 'solid border style' },
  { type: 'callout', ctx: { variant: 'warning' }, why: 'dashed border style' },
  { type: 'callout', ctx: { variant: 'success' }, why: 'double border style' },
  { type: 'callout', ctx: { variant: 'note' }, why: 'dotted border style' },
  {
    type: 'interactive_graph',
    ctx: { interaction: 'plot_point' },
    why: 'question variant prints EMPTY axes',
  },
  {
    type: 'interactive_graph',
    ctx: { interaction: 'display' },
    why: 'display variant prints its AUTHORED drawables (OV4)',
  },
  {
    type: 'data_plot',
    ctx: { interaction: 'display' },
    why: 'display variant prints the authored chart',
  },
  {
    type: 'data_plot',
    ctx: { interaction: 'build_histogram' },
    why: 'build variant prints an empty chart frame',
  },
  {
    type: 'number_line',
    ctx: { interaction: 'plot_interval' },
    why: 'interval endpoints are answer content, so the printed line must be blank',
  },
];

/** Class 2 — STRUCTURAL fixtures. Layout is rows-of-columns in the schema and
 * the renderer's print layer keeps columns side by side and applies per-block
 * footprint sizing; a per-block roster cannot express any of that
 * (outside-voice #2). Enumerated by hand, guard-checked for completeness
 * against this list so adding one is deliberate. */
export const structuralPrintRoster: readonly {
  readonly id: string;
  readonly rule: string;
}[] = [
  {
    id: 'structure/multi-column-row',
    rule: 'A two-column row prints side by side, not collapsed to one column.',
  },
  {
    id: 'structure/block-sizing',
    rule: 'Per-block footprint sizing (width preset, work space) is honored on paper — footprint control is the point of the feature.',
  },
  // 'structure/section-confidence' was DELETED here (eng-review A10,
  // 2026-08-06): the viewer has no section-confidence feature — the string
  // "confidence" appears nowhere in viewer source outside this file — so the
  // entry described renderer behavior that dies at S9, and no e2e could ever
  // assert it. If a viewer confidence feature lands, the entry returns WITH
  // its spec: the roster↔titles cross-check (printRosterCrossCheck.test.ts in
  // the app package) refuses a declared id with no test, in both directions.
  {
    id: 'structure/reserved-work-space',
    // NARROWED 2026-08-21 (policy P9 — when a check's lesson is "this was
    // vacuous", re-run the lesson over the fix). This rule read as "an authored
    // work-space floor reaches paper", which sounds like it covers BOTH the
    // column floor and the per-problem override. Its e2e only ever asserted
    // `.viewer-column` min-height — and the per-problem override was a dead
    // declaration for four months underneath a rule that claimed it. Two
    // mechanisms, two rules, two specs.
    rule: "A COLUMN's authored work-space floor (Column.minHeight) reaches paper — the teacher sized the answer area on purpose.",
  },
  {
    id: 'structure/per-problem-work-space',
    rule: 'A PROBLEM that overrides the activity work space reaches paper with its own value — the override shadows --print-work-space on the block wrapper, and was a dead declaration from S9 Drop 4 until 2026-08-21.',
  },
  {
    id: 'structure/answer-box-space',
    rule: "A SHORT ANSWER or ESSAY the teacher sized prints its writing box at that height (S2, 2026-11-15) — the box is the work space, so the value sizes the box rather than padding below it, and an unsized box keeps its standard height.",
  },
  {
    id: 'structure/ruled-grid',
    rule: 'A row the teacher ruled draws its box and dividers, resolving the tri-state against meta.print.gridLines — boxed regions to write in or cut out. Ported from the retired renderer; unread by any student-facing surface between S9 Drop 4 and 2026-08-21.',
  },
  {
    id: 'structure/section-flow',
    rule: 'Sections flow naturally rather than forcing a page break.',
  },
  {
    id: 'structure/reference-starts-on-page-one',
    rule: 'A reference sheet taller than the room left under the title starts on page 1 and continues on the next, rather than leaving page 1 holding only the title (stress test 2026-11-20).',
  },
  {
    id: 'structure/figure-caption-with-picture',
    rule: 'A figure caption ("Fig 1") never ends a page with its picture on the next.',
  },
  {
    id: 'structure/check-group-unboxed',
    rule: 'A check group holding several sections prints no rule, band or padding — checkpoints are a screen concept (R1). Its screen chrome outranked the print reset until the print stress test of 2026-12-07 found a 2px rule down every page.',
  },
  {
    id: 'structure/page-break',
    rule: 'A section the author marked "Start on a new page" (`{pagebreak}`, Section.pageBreak) starts on a new printed page; every other section keeps the natural flow (2026-12-07).',
  },
];

/** Class 3 — DOCUMENT fixtures. These reach STUDENTS today via Ctrl+P on a
 * published page, and none of them is a block, so the per-block roster is blind
 * to them (outside-voice #1 — the finding that moved the whole document print
 * layer into S5 rather than the S5.5 teacher-print slice). */
export const documentPrintRoster: readonly {
  readonly id: string;
  readonly rule: string;
}[] = [
  {
    id: 'document/print-header',
    rule: 'Configured header fields (Name, Date, …) print as labeled fill-in lines, with custom labels honored and the header omitted entirely when no field is enabled.',
  },
  {
    id: 'document/reference-panel',
    // The old tail — "the screen tool never prints" — asserted a screen
    // surface that had not existed since S9 Drop 4. BOTH floating tools are
    // summonable on screen again as of 2026-08-23 — the calculator and the
    // reference panel itself — so the claim has two live instances now: a
    // floating scaffold contributes nothing to paper, whichever one it is.
    // (This comment asserted the panel's screen form was "a filed, deferred
    // slice" for the few hours between the two slices landing.)
    rule: 'The reference panel prints as a static box at the top when the teacher left printReferencePanel on, and not at all when off; a summoned floating tool — the calculator, or the panel’s own on-screen form — never prints.',
  },
  {
    id: 'document/definition-glossary',
    rule: 'Inline definitions print as an end-of-worksheet glossary appendix when printDefinitionGlossary is on; the popover never prints.',
  },
  {
    id: 'document/page-size',
    rule: 'The configured paper size and margin reach the @page box (letter vs A4).',
  },
  {
    id: 'document/print-vars',
    rule: 'Configured font size, problem spacing, and work space take effect on paper.',
  },
  {
    id: 'document/worksheet-heading',
    rule: 'The worksheet prints its own title and course line: on screen the top bar carries them, and the top bar is chrome that does not print.',
  },
  {
    id: 'document/typography',
    rule: 'A teacher-chosen worksheet font is applied by NAME (never pixel-compared — the historical cross-surface comparison retired with the renderer gate).',
  },
];
