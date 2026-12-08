// =============================================================================
// number-line-svg.ts — server-rendered static 1-D number line (print / no-JS)
// -----------------------------------------------------------------------------
// The 1-D analogue of graph-svg.ts. Emits a horizontal number line: an axis
// with arrowheads (it extends past the window), labeled ticks + optional minor
// ticks, and — in the answer-key print variant — the plotted point(s) or the
// interval/ray drawn with open (hollow) / closed (filled) endcaps. Pure string
// output, no DOM, aria-hidden (the block shell owns the accessible name).
//
// This is what the print path and the no-JS / no-kit fallback show; the kit's
// interactive board replaces it on hydrate. Kept kit-free by design so paper
// and JS-off browsers work (same contract as renderGraphSvg).
// =============================================================================
import type { NumberLineConfig, NumberLineInterval } from '@activity/schema';
import { drawingWidth } from './label-width.js';
import { attr, escape } from './html.js';

/** The default viewBox width; a narrower one is set per render (`opts.width`)
 *  so a drawing printed small keeps readable labels: its text is in viewBox
 *  units, so a narrower box draws it larger on paper (Fable print stress pass
 *  F13). Rendering is synchronous, so the value never leaks between calls. */
const BASE_WIDTH = 500;
let WIDTH = BASE_WIDTH;
const HEIGHT = 90;
const MIN_MARGIN = 24; // px inset on each end so end-arrows + edge labels fit
/** The inset for THIS line: wide enough for half its widest end label, so an
 *  end label is never cut into a different number ("-1000005" printed as
 *  "1000005": Fable print stress pass F3). Set per render; rendering is
 *  synchronous, so it never leaks between lines. */
let margin = MIN_MARGIN;
const AXIS_Y = 44; // baseline y of the number line
const TICK = 7; // labeled-tick half-height
const MINOR_TICK = 4; // minor-tick half-height
const MARK_Y = AXIS_Y - 16; // y of drawn points / interval bar (above the axis)

const AXIS_COLOR = '#64748b';
const LABEL_COLOR = '#475569';
const INK = '#1e293b';
const DOT_R = 6;

// One thing to draw on the line: a plotted point, or an interval/ray.
export type NumberLineMark =
  | { kind: 'point'; x: number }
  | ({ kind: 'interval' } & NumberLineInterval);

function fmt(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 1000) / 1000);
}

// Value → viewBox px. min at the left inset, max at the right inset.
function scaler(config: NumberLineConfig): (v: number) => number {
  const span = config.max - config.min;
  return (v) => margin + ((v - config.min) / span) * (WIDTH - 2 * margin);
}

// Positions of labeled ticks from min, stepping by tickStep and including max
// when it lands on a step (guarded against runaway loops on a tiny step).
function tickPositions(config: NumberLineConfig): number[] {
  const out: number[] = [];
  const step = config.tickStep > 0 ? config.tickStep : 1;
  const maxCount = 200;
  for (let i = 0, v = config.min; v <= config.max + 1e-9 && i < maxCount; i++) {
    out.push(Math.round(v * 1e6) / 1e6);
    v += step;
  }
  return out;
}

/** Which labeled ticks get a number: every one, or every 2nd, 5th or 10th
 *  STEP COUNTED FROM 0 (so 0 is labeled whenever it is on the line), the first
 *  of those that leaves 4px between every pair of neighbouring labels at 13px
 *  type. Pairwise rather than "the widest label" (Fable
 *  review 2026-12-08: a −10…10 line lost every odd label for its two ends). */
function labelEvery(labeled: readonly number[], px: (v: number) => number, step: number): (v: number) => boolean {
  // Digits ~0.56em; a minus sign or point ~0.35em.
  const width = (v: number) => [...fmt(v)].reduce((w, c) => w + (/[\d]/.test(c) ? 0.56 : 0.35), 0) * 13;
  // Up to every 100th: a line drawn narrow (F13) can need more than every
  // 10th (a 0…100 line in a quarter column smeared: Fable review).
  for (const k of [1, 2, 5, 10, 20, 50, 100]) {
    const on = (v: number) => Math.round(v / step) % k === 0;
    const shown = labeled.filter(on);
    const fits = shown.every((v, i) => i === 0 || px(v) - px(shown[i - 1]!) - (width(v) + width(shown[i - 1]!)) / 2 >= 4);
    if (fits) return on;
  }
  return (v) => Math.round(v / step) % 100 === 0;
}

function renderAxisAndTicks(
  config: NumberLineConfig,
  px: (v: number) => number,
  markerId: string,
): string {
  const labeled = tickPositions(config);
  const step = config.tickStep > 0 ? config.tickStep : 1;
  const minors = config.minorTicksPerStep;

  // The axis line with an arrowhead at each end (the line continues past the
  // window). marker-start/-end via a shared marker (auto-start-reverse).
  let out =
    `<line x1="${margin - 8}" y1="${AXIS_Y}" x2="${WIDTH - margin + 8}" y2="${AXIS_Y}"` +
    ` stroke="${AXIS_COLOR}" stroke-width="1.5"` +
    ` marker-start="url(#${attr(markerId)})" marker-end="url(#${attr(markerId)})"/>`;

  // Minor ticks between labeled steps (unlabeled, shorter).
  if (minors > 0) {
    let m = '';
    for (let i = 0; i + 1 < labeled.length; i++) {
      const a = labeled[i]!;
      for (let k = 1; k <= minors; k++) {
        const v = a + (step * k) / (minors + 1);
        if (v > config.max + 1e-9) break;
        const x = px(v);
        m += `<line x1="${x}" y1="${AXIS_Y - MINOR_TICK}" x2="${x}" y2="${AXIS_Y + MINOR_TICK}"/>`;
      }
    }
    if (m) out += `<g stroke="${AXIS_COLOR}" stroke-width="1">${m}</g>`;
  }

  // Labeled ticks + numeric labels below the axis. Every tick is drawn; when
  // the labels would collide, only every 2nd, 5th or 10th is written — a
  // −100…100 axis in steps of 5 printed its labels as one smear (print stress
  // test 2026-12-07, #9). The steps a teacher counts in stay readable.
  const labelled = labelEvery(labeled, px, step);
  let ticks = '';
  let labels = '';
  for (const v of labeled) {
    const x = px(v);
    ticks += `<line x1="${x}" y1="${AXIS_Y - TICK}" x2="${x}" y2="${AXIS_Y + TICK}"/>`;
    if (!labelled(v)) continue;
    labels +=
      `<text x="${x}" y="${AXIS_Y + TICK + 14}" text-anchor="middle"` +
      ` fill="${LABEL_COLOR}" font-size="13" font-family="inherit">${escape(fmt(v))}</text>`;
  }
  out += `<g stroke="${AXIS_COLOR}" stroke-width="1.5">${ticks}</g>`;
  out += labels;
  return out;
}

function pointDot(x: number, open = false): string {
  return (
    `<circle cx="${x}" cy="${AXIS_Y}" r="${DOT_R}"` +
    ` fill="${open ? '#fff' : INK}" stroke="${INK}" stroke-width="2"/>`
  );
}

function renderMark(
  px: (v: number) => number,
  mark: NumberLineMark,
  markerId: string,
): string {
  if (mark.kind === 'point') return pointDot(px(mark.x));

  // Interval / ray. A present bound draws an open/closed endcap; an absent bound
  // means the bar runs to that edge with an arrowhead (unbounded ray).
  const hasMin = mark.min !== undefined;
  const hasMax = mark.max !== undefined;
  const leftX = hasMin ? px(mark.min!) : margin - 8;
  const rightX = hasMax ? px(mark.max!) : WIDTH - margin + 8;

  const markerStart = hasMin ? '' : ` marker-start="url(#${attr(markerId)})"`;
  const markerEnd = hasMax ? '' : ` marker-end="url(#${attr(markerId)})"`;
  let out =
    `<line x1="${leftX}" y1="${MARK_Y}" x2="${rightX}" y2="${MARK_Y}"` +
    ` stroke="${INK}" stroke-width="3"${markerStart}${markerEnd}/>`;

  // Endcaps: hollow circle for open (excluded), filled for closed (included).
  if (hasMin) {
    const open = mark.minStyle === 'open';
    out +=
      `<circle cx="${leftX}" cy="${MARK_Y}" r="${DOT_R - 1}"` +
      ` fill="${open ? '#fff' : INK}" stroke="${INK}" stroke-width="2"/>`;
  }
  if (hasMax) {
    const open = mark.maxStyle === 'open';
    out +=
      `<circle cx="${rightX}" cy="${MARK_Y}" r="${DOT_R - 1}"` +
      ` fill="${open ? '#fff' : INK}" stroke="${INK}" stroke-width="2"/>`;
  }
  return out;
}

export function renderNumberLineSvg(
  config: NumberLineConfig,
  marks: NumberLineMark[],
  uid: string,
  opts: { width?: number } = {},
): string {
  WIDTH = drawingWidth(opts.width, BASE_WIDTH);
  if (!(config.max > config.min)) return '';
  const endLabel = (v: number) => [...fmt(v)].reduce((w, c) => w + (/\d/.test(c) ? 0.56 : 0.35), 0) * 13;
  // Every labeled tick, not only min and max: a last tick just inside max
  // (99999.999 under 100000) sits at the edge too (Fable review).
  margin = Math.max(MIN_MARGIN, Math.ceil(Math.max(...[config.min, config.max, ...tickPositions(config)].map(endLabel)) / 2) + 6);
  const px = scaler(config);
  const markerId = 'nlarrow-' + uid;
  const marksHtml = marks.map((m) => renderMark(px, m, markerId)).join('');

  return (
    `<svg class="number-line-paper" viewBox="0 0 ${WIDTH} ${HEIGHT}"` +
    // See the note in graph-svg.ts: the count is what lets the print-parity
    // gate distinguish an empty line a student marks from a display figure
    // that already carries its marks, on either surface.
    ` data-drawables="${marks.length}"` +
    ' xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' +
    '<defs>' +
    `<marker id="${attr(markerId)}" viewBox="0 0 10 10" refX="8" refY="5"` +
    ` markerWidth="7" markerHeight="7" orient="auto-start-reverse">` +
    `<path d="M0 0L10 5L0 10Z" fill="${AXIS_COLOR}"/></marker>` +
    '</defs>' +
    renderAxisAndTicks(config, px, markerId) +
    marksHtml +
    '</svg>'
  );
}

// Convert a block's answer key into the marks the print answer-key variant
// draws (the number-line twin of answerKeyDrawables). plot_point → one dot per
// correct position; plot_interval → the interval/ray.
export function answerKeyMarks(
  interaction:
    | { type: 'plot_point'; correctPoints: number[] }
    | { type: 'plot_interval'; correctInterval: NumberLineInterval },
): NumberLineMark[] {
  if (interaction.type === 'plot_point') {
    return interaction.correctPoints.map((x) => ({ kind: 'point', x }));
  }
  return [{ kind: 'interval', ...interaction.correctInterval }];
}
