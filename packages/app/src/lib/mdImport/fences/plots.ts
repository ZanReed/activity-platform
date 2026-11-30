// fences/plots.ts — the plotting fences: ```dataplot, ```numberline, ```graph, and the show:/graph: drawables they share.
// Part of the paste/batch markdown importer; the public entry is lib/markdownToTiptap.ts.
// Split out of that file by review C9 (docs/design/c9-importer-fence-table.md); the code is unchanged.

import { parseNumberLineInterval } from '../../../editor/numberLineFormula';
import { parseFigureFence, SEGMENT_ENDPOINT_REFUSAL } from '../../figureFence';
import { toCurveDomain } from '../../graphDomain';
import { everyKeyHandled, readDirectives, readOptions } from '../directives';
import { FENCE_GRAMMAR } from '../fenceGrammar';
import { splitMisconceptionBinding, suspectWarning } from '../../misconceptionBinding';
import { parseGraphFormula, parsePointList, parseRaySegment, parseVector } from '@activity/graph-kit/formula';
import type { InlineNode } from '@activity/schema';
import type { JSONContent } from '@tiptap/react';
import { graphPromptContent, schemaInlineContent } from '../inline';
import type { Ctx } from '../model';

// ```dataplot fence — the statistics-chart DSL (data_plot block). One statement
// per line:
//   prompt: Make a dot plot of the data.   ($inline$ math ok)
//   data: 3, 5, 5, 6, 8                    (the dataset — commas or spaces;
//                                           repeat the line to continue it)
//   axis: 0..10 step 1                     (optional; omitted → auto-fit)
//   answer: dotplot                        (graded build: the student
//                                           constructs the chart of the data)
//   show: boxplot                          (OR a static ungraded chart)
//   solution: Count each value's dots.     (optional)
// Exactly one of answer:/show:. The correct plot is COMPUTED from the data
// (schema decision 3a) — there is no separately-authored key. A box-plot answer
// takes an optional trailing "tolerance <n>" (line units, default 0.5); the
// axis step doubles as the histogram bin width (the schema's binWidth →
// tickStep fallback). Chart names tolerate "dot plot" / "box-plot" spellings.
export function parseDataPlotFence(src: string, ctx: Ctx): JSONContent | null {
    const fail = (msg: string): null => {
        ctx.warnings.add('Data plot block: ' + msg + ' — imported as plain text.');
        return null;
    };

    let prompt = '';
    let solution: InlineNode[] | null = null;
    const data: number[] = [];
    let axis: { min: number; max: number } | null = null;
    let step = 1;
    let interaction: Record<string, unknown> | null = null;
    let dataVar: string | null = null;

    const chartWord = (raw: string): 'dotplot' | 'histogram' | 'boxplot' | null => {
        const w = raw.toLowerCase().replace(/[\s-]+/g, '');
        return w === 'dotplot' || w === 'histogram' || w === 'boxplot' ? w : null;
    };

    for (const { line, key: dkey, value } of readDirectives(src, FENCE_GRAMMAR.dataplot)) {
        if (dkey === undefined) return fail(`unrecognized line "${line}"`);
        switch (dkey) {
            case 'prompt':
                prompt = value;
                break;
            case 'solution':
                if (value) solution = schemaInlineContent(value, ctx);
                break;
            case 'options': {
                const unknown = readOptions(value, FENCE_GRAMMAR.dataplot.options).unknown[0];
                if (unknown) return fail(`unknown option "${unknown}"`);
                break;
            }
            case 'data': {
                // Seeded dataset (R4): `data: {scores}` draws each student's
                // list from a declared `sample` variable; the stored literal
                // is a REPRESENTATIVE draw (fixed seed) so previews and
                // degraded paths render something honest.
                const seededRef = /^\{([a-z][a-z0-9_]*)\}$/.exec(value);
                if (seededRef) {
                    const name = seededRef[1]!;
                    const declaredVar = (ctx.meta?.seedVars ?? []).find((v) => v.name === name);
                    if (!declaredVar) {
                        return fail(`data: {${name}} \u2014 no \`\`\`seed fence declares \u201c${name}\u201d (declare it first; fence order doesn\u2019t matter)`);
                    }
                    if (declaredVar.spec.kind !== 'sample') {
                        return fail(`data: {${name}} must be a \u201csample\u201d variable (a dataset needs several values)`);
                    }
                    dataVar = name;
                    const spec = declaredVar.spec;
                    for (let i = 0; i < spec.n; i++) {
                        // Evenly spread representative values, not a PRNG draw:
                        // deterministic, dependency-free, and honest about
                        // being a stand-in.
                        data.push(spec.min + Math.round((i * (spec.max - spec.min)) / Math.max(1, spec.n - 1)));
                    }
                    break;
                }
                const parts = value.split(/[,\s]+/).filter((p) => p.length > 0);
                if (parts.length === 0) return fail('the data line needs at least one number');
                for (const p of parts) {
                    const n = Number(p);
                    if (!Number.isFinite(n)) return fail(`"${p}" in the data line is not a number`);
                    data.push(n);
                }
                break;
            }
            case 'axis': {
                const a = /^(-?[\d.]+)\s*\.\.\s*(-?[\d.]+)(?:\s+step\s+([\d.]+))?$/i.exec(value);
                if (!a) return fail('axis must look like "0..10" or "0..20 step 5"');
                const min = Number(a[1]);
                const max = Number(a[2]);
                if (!(min < max)) return fail('the axis range needs min < max');
                axis = { min, max };
                if (a[3] !== undefined) {
                    step = Number(a[3]);
                    if (!(step > 0)) return fail('the axis step must be positive');
                }
                break;
            }
            case 'answer': {
                if (interaction) return fail('only one answer: or show: line per block');
                let body = value;
                let tolerance: number | undefined;
                const tol = /\s+tolerance\s+(\d*\.?\d+)$/i.exec(body);
                if (tol) {
                    tolerance = Number(tol[1]);
                    body = body.slice(0, tol.index).trim();
                }
                const chart = chartWord(body);
                if (!chart) return fail(`the answer must be dotplot, histogram, or boxplot (got "${value}")`);
                if (tolerance !== undefined && chart !== 'boxplot') {
                    return fail('tolerance applies only to a boxplot answer');
                }
                interaction =
                    chart === 'dotplot'
                        ? { type: 'build_dotplot' }
                        : chart === 'histogram'
                          ? { type: 'build_histogram' }
                          : { type: 'build_boxplot', tolerance: tolerance ?? 0.5 };
                break;
            }
                        case 'show': {
                if (interaction) return fail('only one answer: or show: line per block');
                const chart = chartWord(value);
                if (!chart) return fail(`show must name dotplot, histogram, or boxplot (got "${value}")`);
                interaction = { type: 'display', chart };
                break;
            }
            default:
                everyKeyHandled(dkey);
        }
    }

    if (data.length === 0) return fail('needs a data: line with the dataset');
    if (!interaction) {
        return fail('needs an answer: line (a graded build) or a show: line (a static chart)');
    }

    // No axis line → auto-fit the window to the data, floor/ceil'd to the tick
    // step (the most likely author/AI mistake is a window that clips the data —
    // histogramBins drops out-of-window values, silently changing the computed
    // answer). A single-tick dataset still gets a non-degenerate span.
    let min: number;
    let max: number;
    if (axis) {
        min = axis.min;
        max = axis.max;
        if (data.some((v) => v < min || v > max)) {
            ctx.warnings.add(
                'Data plot block: some data values fall outside the axis window — they won’t appear on the chart.',
            );
        }
    } else {
        min = Math.floor(Math.min(...data) / step) * step;
        max = Math.ceil(Math.max(...data) / step) * step;
        if (max - min < step) max = min + step;
    }

    return {
        type: 'dataPlot',
        attrs: {
            id: '',
            data,
            ...(dataVar ? { dataVar } : {}),
            config: { min, max, tickStep: step, minorTicksPerStep: 0, snapToTick: true },
            interaction,
            solution,
            skills: [],
        },
        content: graphPromptContent(prompt, ctx),
    };
}

// ```numberline fence — the 1-D number-line DSL (number_line block). One
// statement per line:
//   prompt: Graph x >= -2.                ($inline$ math ok)
//   answer: x >= -2                       (an inequality → an interval/ray)
//   axis: -10..10 step 2                  (optional; omitted → auto-fit)
//   solution: A closed dot means "or equal to".
// The answer is EITHER a point list — bare numbers, "answer: -3, 4" — OR a
// single/compound inequality that becomes an interval or ray:
//   x >= 3        min 3 closed, no max  (ray → +∞)
//   x < 5         max 5 open,   no min  (ray → -∞)
//   -2 <= x < 5   min -2 closed, max 5 open  (bounded interval)
// >= / <= give closed endpoints, > / < open ones. Unlike the graph and data-plot
// fences there is NO show: line — the number_line block has no static display
// mode; both its interactions are graded. The match tolerance is the block
// default (0.1 line units); the axis window auto-fits the answer values when no
// axis: line is given.
export function parseNumberLineFence(src: string, ctx: Ctx): JSONContent | null {
    const fail = (msg: string): null => {
        ctx.warnings.add('Number line block: ' + msg + ' — imported as plain text.');
        return null;
    };

    let prompt = '';
    let solution: InlineNode[] | null = null;
    let axis: { min: number; max: number } | null = null;
    let step = 1;
    let interaction: Record<string, unknown> | null = null;
    // Finite anchor values (point positions or present interval bounds) the
    // auto-fit window is sized around.
    let anchors: number[] = [];

    for (const { line, key: dkey, value } of readDirectives(src, FENCE_GRAMMAR.numberline)) {
        if (dkey === undefined) return fail(`unrecognized line "${line}"`);
        switch (dkey) {
            case 'prompt':
                prompt = value;
                break;
            case 'solution':
                if (value) solution = schemaInlineContent(value, ctx);
                break;
            case 'options': {
                const unknown = readOptions(value, FENCE_GRAMMAR.numberline.options).unknown[0];
                if (unknown) return fail(`unknown option "${unknown}"`);
                break;
            }
            case 'axis': {
                const a = /^(-?[\d.]+)\s*\.\.\s*(-?[\d.]+)(?:\s+step\s+([\d.]+))?$/i.exec(value);
                if (!a) return fail('axis must look like "-10..10" or "-10..10 step 2"');
                const min = Number(a[1]);
                const max = Number(a[2]);
                if (!(min < max)) return fail('the axis range needs min < max');
                axis = { min, max };
                if (a[3] !== undefined) {
                    step = Number(a[3]);
                    if (!(step > 0)) return fail('the axis step must be positive');
                }
                break;
            }
            case 'answer': {
                if (interaction) return fail('only one answer: line per block');
                if (/[<>]/.test(value)) {
                    const interval = parseNumberLineInterval(value);
                    if (!interval) {
                        return fail(
                            `couldn't read the inequality "${value}" — write e.g. "x >= 3", "x < 5", or "-2 <= x < 5"`,
                        );
                    }
                    interaction = { type: 'plot_interval', correctInterval: interval, tolerance: 0.1 };
                    if (interval.min !== undefined) anchors.push(interval.min);
                    if (interval.max !== undefined) anchors.push(interval.max);
                } else {
                    const parts = value.split(/[,\s]+/).filter((p) => p.length > 0);
                    if (parts.length === 0) return fail('the answer needs a value');
                    const points: number[] = [];
                    for (const p of parts) {
                        const n = Number(p);
                        if (!Number.isFinite(n)) {
                            return fail(`"${p}" is not a number or a recognized inequality`);
                        }
                        points.push(n);
                    }
                    interaction = { type: 'plot_point', correctPoints: points, tolerance: 0.1 };
                    anchors = anchors.concat(points);
                }
                break;
            }
            default:
                everyKeyHandled(dkey);
        }
    }

    if (!interaction) return fail('needs an answer: line');

    let min: number;
    let max: number;
    if (axis) {
        min = axis.min;
        max = axis.max;
        if (anchors.some((v) => v < min || v > max)) {
            ctx.warnings.add(
                'Number line block: an answer value falls outside the axis window — the student can’t place it there.',
            );
        }
    } else {
        // Auto-fit around the answer anchors, floor/ceil'd to the step, then
        // padded a step each side so a point or endpoint isn't jammed at the
        // edge and a ray visibly extends past its bound.
        let lo = Math.floor(Math.min(...anchors) / step) * step;
        let hi = Math.ceil(Math.max(...anchors) / step) * step;
        if (hi - lo < step) {
            lo -= step;
            hi += step;
        }
        min = lo - step;
        max = hi + step;
    }

    // The tolerance follows the tick step (author ruling 2026-10-12). It was a
    // fixed 0.1 set before the axis was known, so on a tenths line 0.6 was
    // marked RIGHT for 0.7 and on a hundredths line anything in 0.30–0.40 was
    // right for 0.35. A quarter of the step, capped at 0.1: integer lines keep
    // 0.1, and on a finer line only the answer's own tick counts (the handle
    // snaps to the step; a Shift-nudge is a tenth of it).
    interaction.tolerance = numberLineTolerance(step);

    return {
        type: 'numberLine',
        attrs: {
            id: '',
            config: { min, max, tickStep: step, minorTicksPerStep: 0, snapToTick: true },
            interaction,
            solution,
            skills: [],
        },
        content: graphPromptContent(prompt, ctx),
    };
}

/** A number line's marking tolerance from its tick step: a quarter of the step,
 *  never more than 0.1 (the old fixed value, still right for integer lines). */
export function numberLineTolerance(step: number): number {
    return Math.min(0.1, step / 4);
}

// parseNumberLineInterval lives in editor/numberLineFormula.ts (shared with the
// number-line NodeView's formula authoring input), imported at the top.

// Default coordinate window for a CHOICE graph figure (MC / matching), matching
// the ```graph fence default. Choice figures have no axis-authoring syntax
// (the editor tunes the window after import), so they all start here.
export const DEFAULT_CHOICE_AXIS = {
    xMin: -10,
    xMax: 10,
    yMin: -10,
    yMax: 10,
    xGridStep: 1,
    yGridStep: 1,
    showGrid: true,
    snapToGrid: true,
};

// Parse ONE `show:`-style drawable spec — shared by the ```graph fence's show:
// lines and by MC / matching choice `graph:` figures. Returns the drawable or a
// teacher-safe error message; the caller decides how to surface a failure (the
// graph fence fails the whole block to plain text; a choice keeps the choice and
// warns). `point (x,y) [open|closed] ["label"]`, `line|curve <equation>
// [dashed]`, `expression <formula>`, `segment (a,b) (c,d)`,
// `ray (a,b) (c,d) [open]`, `region (x,y), …`.
type ShowResult =
    | { ok: true; drawable: Record<string, unknown> }
    | { ok: false; message: string };
export function parseShowDrawable(value: string): ShowResult {
    const style = /\b(dashed|dotted)\b/i.test(value) ? 'dashed' : undefined;
    const label = /"([^"]*)"/.exec(value)?.[1];
    const endpoint = /\bopen\b/i.test(value)
        ? 'open'
        : /\bclosed\b/i.test(value)
          ? 'closed'
          : undefined;
    // `arrow` is a segment's head at its second point (a vector). Stripped
    // ONLY on a segment line: on any other kind it stays in the body, so the
    // line fails to read here and the figure grammar reports it, rather than
    // a silently ignored word.
    const isSegment = /^\s*segment\b/i.test(value);
    const arrow = isSegment && /\barrow\b/i.test(value);
    const stripped = value.replace(/\bdashed\b|\bdotted\b|\bopen\b|\bclosed\b|"[^"]*"/gi, '');
    const body = (isSegment ? stripped.replace(/\barrow\b/gi, '') : stripped).trim();
    const kindMatch =
        /^(point|line|curve|expression|segment|ray|region)\s+(.+)$/i.exec(body);
    if (!kindMatch) return { ok: false, message: `unrecognized show line "${value}"` };
    const kind = (kindMatch[1] ?? '').toLowerCase();
    const rest = (kindMatch[2] ?? '').trim();
    if (kind === 'point') {
        const p = parsePointList(rest);
        if (!p || p.length !== 1) return { ok: false, message: 'show point needs one (x, y)' };
        return {
            ok: true,
            drawable: {
                kind: 'point',
                at: p[0],
                ...(label ? { label } : {}),
                ...(endpoint ? { style: endpoint } : {}),
            },
        };
    }
    if (kind === 'segment' && endpoint) {
        // Refused, not dropped (author ruling 2026-10-10): the old branch read
        // the word and then discarded it, so a file asked for dots and got none.
        return { ok: false, message: SEGMENT_ENDPOINT_REFUSAL };
    }
    if (kind === 'segment' || kind === 'ray') {
        const p = parsePointList(rest);
        if (!p || p.length !== 2) return { ok: false, message: `show ${kind} needs two points` };
        return {
            ok: true,
            drawable:
                kind === 'segment'
                    ? {
                          kind,
                          from: p[0],
                          to: p[1],
                          // `dashed` was matched above and then DROPPED here
                          // until 2026-10-09 — silently, with no warning.
                          ...(style ? { style } : {}),
                          ...(arrow ? { arrow: true } : {}),
                      }
                    : {
                          kind,
                          from: p[0],
                          through: p[1],
                          ...(endpoint ? { fromStyle: endpoint } : {}),
                      },
        };
    }
    if (kind === 'region') {
        const v = parsePointList(rest);
        if (!v || v.length < 3) return { ok: false, message: 'show region needs at least 3 vertices' };
        return { ok: true, drawable: { kind: 'polygon', vertices: v, filled: true } };
    }
    if (kind === 'expression') {
        return {
            ok: true,
            drawable: { kind: 'expression', expression: rest, ...(style ? { style } : {}) },
        };
    }
    // line / curve: a freeform equation or inequality (pictured).
    const parsed = parseGraphFormula(rest);
    if (parsed.kind === 'function') {
        return {
            ok: true,
            drawable: {
                kind: 'curve',
                model: parsed.model,
                ...(style ? { style } : {}),
                ...(parsed.domain ? { domain: toCurveDomain(parsed.domain) } : {}),
            },
        };
    }
    if (parsed.kind === 'inequality') {
        return {
            ok: true,
            drawable: {
                kind: 'curve',
                model: parsed.boundary,
                style: parsed.strict ? 'dashed' : (style ?? 'solid'),
                shade: parsed.side,
                ...(parsed.domain ? { domain: toCurveDomain(parsed.domain) } : {}),
            },
        };
    }
    // Anything else plots as a sampled expression.
    return {
        ok: true,
        drawable: { kind: 'expression', expression: rest, ...(style ? { style } : {}) },
    };
}

// Build a CHOICE `graph:` figure (MC choice / matching side) from a show-spec —
// a ChoiceGraph { axis, drawables } with the default window and ONE drawable.
// `expression` drawables are rejected: a ChoiceGraph renders kit-free (inline
// SVG), which can't sample expressions (see multiple-choice.ts ChoiceGraph).
// Returns null + a warning on any failure so the caller keeps the choice/side.
export function parseChoiceGraph(
    spec: string,
    ctx: Ctx,
    label: string,
): { axis: typeof DEFAULT_CHOICE_AXIS; drawables: Record<string, unknown>[] } | null {
    const r = parseShowDrawable(spec);
    if (!r.ok) {
        ctx.warnings.add(`${label}: ${r.message} — the graph was skipped.`);
        return null;
    }
    if (r.drawable.kind === 'expression') {
        ctx.warnings.add(
            `${label}: a graph figure can’t use “expression” (it needs the calculator) — skipped.`,
        );
        return null;
    }
    return { axis: DEFAULT_CHOICE_AXIS, drawables: [r.drawable] };
}

// The schema refuses a degenerate window (AxisConfig's refine, Y7 slice T1),
// so the importer says so at the line rather than letting the whole document
// fail validation downstream.
export const EMPTY_WINDOW = 'the axes window is empty (each maximum must be greater than its minimum, as in "-5..5, -5..5")';

export function parseGraphFence(src: string, ctx: Ctx): JSONContent | null {
    const axis = { xMin: -10, xMax: 10, yMin: -10, yMax: 10, xGridStep: 1, yGridStep: 1, showGrid: true, snapToGrid: true };
    let interaction: Record<string, unknown> | null = null;
    const drawables: Record<string, unknown>[] = [];
    let prompt = '';
    let allowNoSolution = false;
    let noSolutionCorrect = false;
    let builtinFeedback = true;
    // transform_curve (design #5 D7): a start: line makes the fence a
    // transform question; options: type-equation adds the typed channel.
    let startModel: Record<string, unknown> | null = null;
    let typeEquation = false;
    const mistakes: { match: string; feedback: { type: 'text'; text: string; marks: [] }[] }[] = [];
    const showValues: string[] = [];
    let stimulusAlt = '';
    const fail = (msg: string): null => {
        ctx.warnings.add('Graph block: ' + msg + ' — imported as plain text.');
        return null;
    };
    const pointList = (text: string): [number, number][] | null => parsePointList(text);

    for (const { line, key: dkey, value } of readDirectives(src, FENCE_GRAMMAR.graph)) {
        if (dkey === undefined) return fail(`unrecognized line "${line}"`);
        switch (dkey) {
            case 'axes': {
                const a = /^(-?[\d.]+)\s*\.\.\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\.\.\s*(-?[\d.]+)$/.exec(value);
                if (!a) return fail('axes must look like "-10..10, -10..10"');
                if (!(Number(a[2]) > Number(a[1])) || !(Number(a[4]) > Number(a[3]))) return fail(EMPTY_WINDOW);
                axis.xMin = Number(a[1]); axis.xMax = Number(a[2]);
                axis.yMin = Number(a[3]); axis.yMax = Number(a[4]);
                break;
            }
            case 'prompt':
                prompt = value;
                break;
            case 'mistake': {
                // "mistake: <wrong answer> :: <feedback> [:: mis.id]" — an
                // authored anticipated mistake, optionally bound to a named
                // misconception. The wrong answer uses the same freeform syntax
                // as answer:; feedback is plain text (rich feedback is an
                // editor affordance).
                const sep = value.indexOf('::');
                if (sep === -1) return fail('mistake lines look like "mistake: (3, 4) :: feedback text"');
                const match = value.slice(0, sep).trim();
                const binding = splitMisconceptionBinding(value.slice(sep + 2));
                if (binding.suspect) {
                    ctx.warnings.add(
                        suspectWarning('Graph block', binding.suspect),
                    );
                }
                if (!match || (!binding.text && !binding.misconceptionId)) {
                    return fail('mistake lines need both a wrong answer and feedback text');
                }
                mistakes.push({
                    match,
                    feedback: binding.text
                        ? [{ type: 'text', text: binding.text, marks: [] }]
                        : [],
                    ...(binding.misconceptionId
                        ? { misconceptionId: binding.misconceptionId }
                        : {}),
                });
                break;
            }
            case 'options': {
                const { words, unknown } = readOptions(value, FENCE_GRAMMAR.graph.options);
                if (unknown[0]) return fail(`unknown option "${unknown[0]}"`);
                for (const opt of words) {
                    if (opt === 'allow-no-solution') allowNoSolution = true;
                    else if (opt === 'no-solution-correct') { allowNoSolution = true; noSolutionCorrect = true; }
                    else if (opt === 'no-builtin-feedback') builtinFeedback = false;
                    else if (opt === 'type-equation') typeEquation = true;
                }
                break;
            }
            case 'answer': {
                if (interaction) return fail('multiple answer lines (systems are a future addition)');
                if (/^none$/i.test(value)) {
                    allowNoSolution = true;
                    noSolutionCorrect = true;
                    interaction = { type: 'plot_point', correctPoints: [[0, 0]], tolerance: 0.1 };
                    break;
                }
                if (/^vector\b/i.test(value)) {
                    // A FREE vector (arrowhead Drop 2): displacement only,
                    // drawn anywhere. `vector 0, 0` and `vector (3, 2)` are
                    // refused by the shared parser, with its message.
                    const v = parseVector(value);
                    if (v.kind === 'error') return fail(v.message);
                    interaction = { type: 'plot_vector', vectors: [{ dx: v.dx, dy: v.dy, tolerance: 0.1 }] };
                    break;
                }
                if (/^(ray|segment)\b/i.test(value)) {
                    const parsed = parseRaySegment(value);
                    if (parsed.kind === 'error') return fail(parsed.message);
                    interaction =
                        parsed.kind === 'ray'
                            ? {
                                  type: 'plot_ray',
                                  rays: [{ from: parsed.from, through: parsed.through, fromStyle: parsed.fromStyle, tolerance: 0.25 }],
                              }
                            : {
                                  type: 'plot_segment',
                                  segments: [{ from: parsed.from, to: parsed.to, endpoints: parsed.endpoints, tolerance: 0.25 }],
                              };
                    break;
                }
                const regionMatch = /^region\s+(.+)$/i.exec(value);
                if (regionMatch) {
                    const verts = pointList(regionMatch[1] ?? '');
                    if (!verts || verts.length < 3) return fail('a region needs at least 3 vertices');
                    interaction = { type: 'shade_region', regions: [{ correctVertices: verts, minOverlap: 0.9 }] };
                    break;
                }
                const parsed = parseGraphFormula(value);
                if (parsed.kind === 'points') {
                    interaction = { type: 'plot_point', correctPoints: parsed.points, tolerance: 0.1 };
                } else if (parsed.kind === 'inequality') {
                    interaction = {
                        type: 'graph_inequality',
                        inequalities: [{ boundary: parsed.boundary, strict: parsed.strict, shadeSide: parsed.side }],
                    };
                } else if (parsed.kind === 'function') {
                    if (parsed.domain) {
                        // Domain clauses authored the deprecated glider UX.
                        // Rays/segments are first-class now — steer there.
                        return fail('for a ray or segment, write "answer: ray (1, 2) through (3, 4)" or "answer: segment (1, 2) to (3, 4)"');
                    }
                    interaction = { type: 'plot_function', models: [parsed.model] };
                } else {
                    return fail(parsed.message);
                }
                break;
            }
            case 'start': {
                // The SHOWN parent curve (question material, stays through
                // sanitize). Same freeform grammar as answer:, minus verticals
                // (nothing to transform along y) and domain clauses.
                if (startModel) return fail('only one start: line per block');
                const parsed = parseGraphFormula(value);
                if (parsed.kind === 'error') return fail(parsed.message);
                if (parsed.kind !== 'function') return fail('start: must be an equation, like "start: y = x^2"');
                if (parsed.domain) return fail('start: can\u2019t have a range \u2014 remove the "for \u2026" clause');
                if ((parsed.model as { family?: string }).family === 'vertical') {
                    return fail('start: can\u2019t be a vertical line');
                }
                startModel = parsed.model as unknown as Record<string, unknown>;
                break;
            }
            case 'show':
                // Collected, and read AFTER the loop: a show: line may name a
                // point defined on a later line (the figure grammar below).
                showValues.push(value);
                break;
            case 'alt':
                // What the shown figure is, for a screen reader (graded
                // stimuli). Only meaningful beside show: + answer:.
                stimulusAlt = value;
                break;
            default:
                everyKeyHandled(dkey);
        }
    }

    // ---- the show: lines (ER-11) ---------------------------------------------
    // Two grammars, tried in this order so nothing that imported before changes:
    //   1. TODAY'S: every line read by parseShowDrawable (point / line / curve
    //      / expression / segment / ray / region). If ALL of them read, the
    //      result is exactly what it was.
    //   2. THE FIGURE GRAMMAR (figureFence.ts) over all the lines together:
    //      named points, polygon, side, angle, ticks, parallel, text — the
    //      labelled pre-image a transformation question shows. A line it cannot
    //      read is SKIPPED with a problem (ER-12a), the block survives, and the
    //      problem rides the figure channel, so a batch run skips the file: a
    //      dropped mark on a graded question is a wrong question.
    if (showValues.length > 0) {
        const plain = showValues.map((v) => parseShowDrawable(v));
        if (plain.every((r) => r.ok)) {
            for (const r of plain) if (r.ok) drawables.push(r.drawable);
        } else {
            const fig = parseFigureFence(
                showValues.join('\n'),
                (line) => parseShowDrawable(line),
                { linesOnly: true, who: 'Graph block show' },
            );
            for (const p of fig.problems) {
                ctx.warnings.add(p);
                ctx.figureProblems.push(p);
            }
            drawables.push(...(fig.attrs?.drawables ?? []));
        }
    }

    if (!interaction && drawables.length === 0) return fail('empty graph block');
    // A vector question's mistakes must BE vectors. Anything else compiles to
    // a matcher that can never fire, so its feedback and its mis.* binding
    // would be silently dead — refuse it here, by name.
    if (interaction?.type === 'plot_vector') {
        for (const m of mistakes) {
            if (parseVector(m.match).kind !== 'vector') {
                return fail(`on a vector question, write each mistake as a vector, like "mistake: vector -3, -2 :: …" (not "${m.match}")`);
            }
        }
    }
    // start: turns an equation answer into transform_curve (D7): the parent is
    // shown, the answer becomes the drag target, type-equation adds the typed
    // channel. Both misuses fail loudly \u2014 a silently dropped start: would
    // import a transform question as an ordinary plot_function.
    if (typeEquation && !startModel) {
        return fail('options: type-equation needs a start: line (the shown parent curve)');
    }
    if (startModel) {
        if (!interaction || interaction.type !== 'plot_function') {
            return fail('start: needs an equation answer (the target curve), like "answer: y = (x-2)^2 + 3"');
        }
        interaction = {
            type: 'transform_curve',
            start: startModel,
            models: interaction.models as unknown[],
            requireEquation: typeEquation,
        };
    }
    const finalInteraction = interaction ?? { type: 'display', drawables };
    // GRADED STIMULI: show: lines beside an answer are the question's fixed
    // material (a pre-image, a mirror line), drawn under the student's handles
    // and on the printed sheet. Two kinds cannot be one: `expression` (the
    // print engine has no formula parser, so paper would lose it) and `cuboid`
    // (a graded graph is a coordinate plane; a cuboid is a plane-less solid).
    let stimulus: Record<string, unknown>[] = [];
    if (interaction) {
        stimulus = drawables.filter((d) => {
            if (d.kind !== 'expression' && d.kind !== 'cuboid') return true;
            const p = `Graph block show: a shown ${d.kind} can’t sit beside an answer — the line was refused.`;
            ctx.warnings.add(p);
            ctx.figureProblems.push(p);
            return false;
        });
    }
    return {
        type: 'interactiveGraph',
        attrs: {
            id: '',
            axisConfig: axis,
            interaction: finalInteraction,
            solution: null,
            allowNoSolution,
            noSolutionCorrect,
            builtinFeedback,
            mistakeFeedback: mistakes,
            skills: [],
            stimulus,
            // A show-only figure (no answer) is where a screen reader needs the
            // description most: it names the board (stress test 2026-11-20).
            ...(stimulusAlt && (!interaction || stimulus.length > 0) ? { stimulusAlt } : {}),
        },
        content: graphPromptContent(prompt, ctx),
    };
}
