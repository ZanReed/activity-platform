// Print stress test 2026-12-07, #9: axis labels that print on top of each
// other. Measured from the SVG the paper prints, with the same glyph-width
// estimate the renderers fit with, so a label that grows past its room fails.
import { describe, expect, it } from 'vitest';
import { renderChartSvg } from '../src/static-svg/chart-svg.js';
import { renderNumberLineSvg } from '../src/static-svg/number-line-svg.js';

interface Label { x: number; y: number; size: number; text: string }

function labels(svg: string, role?: string): Label[] {
  return [...svg.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)]
    .map((m) => {
      const attr = (name: string) => new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(m[1]!)?.[1];
      return { role: attr('data-chart-text'), x: Number(attr('x')), y: Number(attr('y')), size: Number(attr('font-size') ?? 12), text: m[2]! };
    })
    .filter((l) => role === undefined || l.role === role);
}

/** Labels on the same line whose estimated extents overlap. */
function collisions(ls: Label[], em: number): string[] {
  const out: string[] = [];
  const rows = new Map<number, Label[]>();
  for (const l of ls) rows.set(l.y, [...(rows.get(l.y) ?? []), l]);
  for (const row of rows.values()) {
    row.sort((a, b) => a.x - b.x);
    for (let i = 1; i < row.length; i++) {
      const a = row[i - 1]!;
      const b = row[i]!;
      const gap = b.x - a.x - (a.text.length * a.size * em) / 2 - (b.text.length * b.size * em) / 2;
      if (gap < 0) out.push(`"${a.text}" / "${b.text}" overlap by ${Math.round(-gap)}px`);
    }
  }
  return out;
}

describe('chart category labels fit their slot', () => {
  it('twelve 20-character labels (the importer limits) print without colliding', () => {
    const categories = ['Monday 1st March', 'Tuesday 2nd March', 'Wednesday 3rd March', 'Thursday 4th March', 'Friday 5th March', 'Saturday 6th March', 'Sunday 7th March', 'Monday 8th March', 'Tuesday 9th March', 'Wednesday 10 March', 'Thursday 11 March', 'Friday 12th March'];
    const svg = renderChartSvg({ chart: 'bar', categories, series: [{ values: categories.map((_, i) => i + 1) }] }, 'p1');
    const cats = labels(svg, 'category');
    expect(cats.length).toBeGreaterThanOrEqual(12);
    expect(collisions(cats, 0.56)).toEqual([]);
  });

  it('five short labels keep the full 12px size and one line', () => {
    const svg = renderChartSvg({ chart: 'bar', categories: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], series: [{ values: [1, 2, 3, 4, 5] }] }, 'p2');
    const cats = labels(svg, 'category');
    expect(cats).toHaveLength(5);
    expect(cats.every((c) => c.size === 12)).toBe(true);
  });
});

describe('number-line labels never collide', () => {
  it('−100…100 in steps of 5 labels a readable subset, every tick still drawn', () => {
    const svg = renderNumberLineSvg({ min: -100, max: 100, tickStep: 5, minorTicksPerStep: 0 } as never, [], 'n1');
    const ls = labels(svg);
    expect(ls.length).toBeLessThan(41);
    expect(ls.map((l) => l.text)).toContain('0');
    expect(collisions(ls, 0.6)).toEqual([]);
  });

  it('an ordinary −10…10 axis keeps every label (Fable review 2026-12-08)', () => {
    const svg = renderNumberLineSvg({ min: -10, max: 10, tickStep: 1, minorTicksPerStep: 0 } as never, [], 'n3');
    expect(labels(svg)).toHaveLength(21);
  });

  it('thinned labels count from 0, so 0 is labeled on an axis that does not start on a multiple', () => {
    const svg = renderNumberLineSvg({ min: -95, max: 95, tickStep: 5, minorTicksPerStep: 0 } as never, [], 'n4');
    const ls = labels(svg);
    expect(ls.length).toBeLessThan(39);
    expect(ls.map((l) => l.text)).toContain('0');
    expect(collisions(ls, 0.6)).toEqual([]);
  });

  it('a short axis keeps every label', () => {
    const svg = renderNumberLineSvg({ min: -2, max: 8, tickStep: 1, minorTicksPerStep: 0 } as never, [], 'n2');
    expect(labels(svg)).toHaveLength(11);
  });
});

// Fable print stress pass 2026-12-08: labels cut into DIFFERENT numbers.
import { renderGraphSvg } from '../src/static-svg.js';

const textExtents = (svg: string, width: number, em: number) =>
  labels(svg).map((l) => {
    const anchor = new RegExp(`<text x="${l.x}"[^>]*text-anchor="(start|middle|end)"`).exec(svg)?.[1] ?? 'middle';
    const w = l.text.length * l.size * em;
    const left = anchor === 'start' ? l.x : anchor === 'end' ? l.x - w : l.x - w / 2;
    return { text: l.text, left, right: left + w, width };
  });

describe('F2 — a chart value axis keeps every digit', () => {
  it('values in the hundreds of thousands start inside the drawing', () => {
    const svg = renderChartSvg({ chart: 'bar', categories: ['A', 'B'], series: [{ values: [250000, 900000] }] }, 'f2');
    const values = labels(svg, 'value');
    expect(Math.max(...values.map((v) => v.text.length))).toBeGreaterThanOrEqual(7);
    for (const v of values) expect(v.x - v.text.length * v.size * 0.56).toBeGreaterThanOrEqual(0);
  });
});

describe('F3 — number-line end labels are never cut', () => {
  it.each([
    [-1000005, 1000005],
    [-999985, 10000000],
  ])('%d … %d: both ends fit the drawing', (min, max) => {
    const svg = renderNumberLineSvg({ min, max, tickStep: (max - min) / 4, minorTicksPerStep: 0 } as never, [], 'f3');
    const ends = textExtents(svg, 500, 0.56).filter((e) => e.text === String(min) || e.text === String(max));
    expect(ends).toHaveLength(2);
    for (const e of ends) {
      expect(e.left).toBeGreaterThanOrEqual(0);
      expect(e.right).toBeLessThanOrEqual(500);
    }
  });
});

describe('F4 — graph axis labels', () => {
  const axis = (o: Record<string, number>) => ({ xMin: -5, xMax: 5, yMin: -5, yMax: 5, xGridStep: 1, yGridStep: 1, showGrid: true, snapToGrid: true, ...o });

  it('a label at the window edge keeps its minus sign', () => {
    const svg = renderGraphSvg(axis({ xMin: -1000, xMax: 1000, yMin: -960, yMax: 960, xGridStep: 40, yGridStep: 40 }) as never, [], 'f4a');
    for (const e of textExtents(svg, 400, 0.6)) expect(e.left, e.text).toBeGreaterThanOrEqual(-0.5);
  });

  it('thinned labels count from 0: a −20…20 axis reads multiples of its spacing', () => {
    const svg = renderGraphSvg(axis({ xMin: -20, xMax: 20, xGridStep: 1 }) as never, [], 'f4b');
    // Counted from 0, a symmetric window reads a symmetric set (−18 … 18);
    // counted from the minimum it read −20, −17 … 1, 4, 7.
    const xs = new Set(labels(svg).map((l) => Number(l.text)).filter((n) => Math.abs(n) > 5));
    expect(xs.size).toBeGreaterThan(2);
    for (const n of xs) expect(xs.has(-n), `${n} without ${-n}`).toBe(true);
  });

  it('a y label at the window edge keeps its minus sign (the y axis at the left edge)', () => {
    const svg = renderGraphSvg(axis({ xMin: 0, xMax: 10, yMin: -960, yMax: 960, yGridStep: 40 }) as never, [], 'f4d');
    const ys = textExtents(svg, 400, 0.6).filter((e) => e.text.startsWith('-') && Math.abs(Number(e.text)) >= 100);
    expect(ys.length).toBeGreaterThan(0);
    for (const e of ys) expect(e.left, e.text).toBeGreaterThanOrEqual(-0.5);
  });

  it('an edge-anchored end label never overprints its neighbour', () => {
    const svg = renderGraphSvg(axis({ xMin: -1000, xMax: 1000, xGridStep: 100 }) as never, [], 'f4e');
    const rows = new Map<number, ReturnType<typeof textExtents>>();
    const ext = textExtents(svg, 400, 0.6);
    labels(svg).forEach((l, i) => rows.set(l.y, [...(rows.get(l.y) ?? []), ext[i]!]));
    const xRow = [...rows.values()].find((r) => r.some((e) => e.text === '-1000'))!;
    xRow.sort((a, b) => a.left - b.left);
    for (let i = 1; i < xRow.length; i++) {
      expect(xRow[i]!.left, `${xRow[i - 1]!.text} / ${xRow[i]!.text}`).toBeGreaterThanOrEqual(xRow[i - 1]!.right);
    }
  });

  it('a window holding two authored lines keeps the authored grid; a tiny one subdivides roundly', () => {
    const kept = renderGraphSvg(axis({ xMin: 0, xMax: 1.5, xGridStep: 1 }) as never, [], 'f4f');
    expect(labels(kept).map((l) => l.text)).not.toContain('0.5');
    const tiny = renderGraphSvg(axis({ xMin: 0, xMax: 0.1, yMin: 0, yMax: 0.1 }) as never, [], 'f4g');
    const ls = labels(tiny).map((l) => l.text);
    expect(ls.length).toBeGreaterThan(0);
    for (const t of ls) expect(t.length, t).toBeLessThanOrEqual(4); // 0.05, 0.1 — never 0.031
  });

  it('a window narrower than one step still has a grid and labels', () => {
    const svg = renderGraphSvg(axis({ xMin: -0.5, xMax: 0.5, yMin: -0.5, yMax: 0.5 }) as never, [], 'f4c');
    expect(labels(svg).length).toBeGreaterThan(0);
  });
});

describe('F11 — a small figure keeps every label inside its drawing', () => {
  it('a long side label at the quarter-row scale is not cut at the edge', async () => {
    const { fitFigureWindow } = await import('../src/static-svg/graph-svg.js');
    const drawables = [
      { kind: 'polygon', vertices: [[0, 0], [12.5, 0], [12.5, 6.25], [0, 6.25]] },
      { kind: 'side_label', from: [0, 0], to: [12.5, 0], text: '12.5 cm long' },
      { kind: 'side_label', from: [12.5, 0], to: [12.5, 6.25], text: '6.25 cm' },
      { kind: 'side_label', from: [0, 6.25], to: [0, 0], text: '4 cm' },
    ] as never[];
    const axis = fitFigureWindow(drawables as never)!;
    const svg = renderGraphSvg(axis, drawables as never, 'f11', undefined, { plane: false, labelScale: 1.75, tickLabels: false });
    const [vx, vy, vw, vh] = /viewBox="([^"]+)"/.exec(svg)![1]!.split(' ').map(Number) as [number, number, number, number];
    const texts = [...svg.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)];
    expect(texts.length).toBeGreaterThanOrEqual(3);
    for (const m of texts) {
      const a = (n: string) => new RegExp(`(?:^|\\s)${n}="([^"]*)"`).exec(m[1]!)?.[1];
      const x = Number(a('x'));
      const fs = Number(a('font-size'));
      const w = m[2]!.length * 0.56 * fs;
      const anchor = a('text-anchor') ?? 'start';
      const left = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
      expect(left, m[2]).toBeGreaterThanOrEqual(vx);
      expect(left + w, m[2]).toBeLessThanOrEqual(vx + vw);
      // The glyphs, not the baseline: ascenders above it, descenders below.
      const central = a('dominant-baseline') === 'central';
      const top = Number(a('y')) - (central ? fs / 2 : 0.8 * fs);
      expect(top, m[2]).toBeGreaterThanOrEqual(vy);
      expect(top + fs, m[2]).toBeLessThanOrEqual(vy + vh);
    }
  });
});

describe('F15 — chart titles and dense axes', () => {
  const regions = ['Northland Region', 'Auckland Region', 'Waikato Region', 'Bay of Plenty', 'Gisborne District', "Hawke's Bay Region", 'Taranaki Region', 'Manawatu-Whanganui', 'Wellington Region', 'Tasman and Nelson', 'Canterbury Region', 'Otago and Southland'];
  const big = (k: number) => regions.map((_, i) => (i + 1) * 41000 * k);

  it('a long title wraps inside the drawing', () => {
    const title = 'Twelve categories and four series, clustered, with a title long enough that it has to wrap onto a second line on Letter paper';
    const svg = renderChartSvg({ chart: 'bar', title, categories: ['A', 'B'], series: [{ values: [1, 2] }] }, 't');
    const lines = labels(svg, 'title');
    expect(lines.length).toBeGreaterThan(1);
    for (const l of lines) {
      const w = l.text.length * l.size * 0.6;
      expect(l.x - w / 2, l.text).toBeGreaterThanOrEqual(0);
      expect(l.x + w / 2, l.text).toBeLessThanOrEqual(500);
    }
    expect(lines.map((l) => l.text).join(' ')).toBe(title);
  });

  it('twelve stacked categories with big values do not overprint', () => {
    const svg = renderChartSvg({ chart: 'stacked', categories: regions, series: [1, 2, 3, 4].map((k) => ({ name: `S${k}`, values: big(k) })) }, 's');
    expect(collisions(labels(svg, 'category'), 0.56)).toEqual([]);
  });

  it('a hyphen the author spaced keeps its spaces; a joined one may break', () => {
    const svg = renderChartSvg({ chart: 'bar', categories: ['Yr 1 - 2', 'Manawatu-Whanganui', 'C'], series: [{ values: [1, 2, 3] }] }, 'h');
    const text = labels(svg, 'category').map((l) => l.text).join(' ');
    expect(text).toContain('Yr 1 - 2'); // collapsed to "Yr 1 -2" before the fix
    expect(text).not.toContain(' -2');
    expect(text).not.toContain('\u0001');
  });

  it('a value axis with many steps labels a readable subset', () => {
    const svg = renderChartSvg({ chart: 'bar', categories: ['Red', 'Blue', 'Green'], series: [{ values: [29, 17, 30] }], yMax: 30, yStep: 2 }, 'v');
    const ys = labels(svg, 'value').map((l) => l.y).sort((a, b) => a - b);
    for (let i = 1; i < ys.length; i++) expect(ys[i]! - ys[i - 1]!).toBeGreaterThanOrEqual(14);
    expect(labels(svg, 'value').map((l) => l.text)).toContain('0');
  });
});

describe('F12 — data-plot tick labels never smear', () => {
  it('a 0…100 axis in steps of 2 labels a readable subset, counted from 0', async () => {
    const { renderDataPlotSvg } = await import('../src/static-svg/data-plot-svg.js');
    const svg = renderDataPlotSvg({ min: 0, max: 100, tickStep: 2, minorTicksPerStep: 0 } as never, 'dotplot' as never, [4, 8, 8, 50], 'f12');
    const ls = labels(svg).map((l) => ({ ...l, size: 12 }));
    expect(collisions(ls, 0.56)).toEqual([]);
    expect(ls.map((l) => l.text)).toContain('0');
    expect(ls.length).toBeGreaterThan(4);
  });
});

describe('F13 — a drawing printed small keeps readable labels (a narrower viewBox)', () => {
  const vbW = (svg: string) => Number(/viewBox="0 0 ([\d.]+)/.exec(svg)![1]);

  it('labelFitWidth: full width stays 500, a quarter column narrows the box', async () => {
    const { labelFitWidth } = await import('../src/static-svg/label-width.js');
    expect(labelFitWidth(720)).toBe(500);
    expect(labelFitWidth(180)).toBe(232);
    expect(labelFitWidth(124)).toBe(159);
    expect(labelFitWidth(50)).toBe(150);
  });

  it('every renderer draws at the asked width, and its labels still do not collide', async () => {
    const { renderDataPlotSvg } = await import('../src/static-svg/data-plot-svg.js');
    const nl = renderNumberLineSvg({ min: -10, max: 10, tickStep: 1, minorTicksPerStep: 0 } as never, [], 'n', { width: 160 });
    const dp = renderDataPlotSvg({ min: 0, max: 20, tickStep: 1, minorTicksPerStep: 0 } as never, 'dotplot' as never, [3, 4, 4, 9], 'd', { width: 160 });
    const ch = renderChartSvg({ chart: 'bar', title: 'How we get to school', categories: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], series: [{ values: [12, 7, 15, 9, 11] }] }, 'c', { width: 160 });
    for (const svg of [nl, dp, ch]) {
      expect(vbW(svg)).toBe(160);
      expect(collisions(labels(svg).filter((l) => l.text.trim() !== ''), 0.56)).toEqual([]);
    }
    // And with no width the default stands, byte for byte.
    expect(vbW(renderNumberLineSvg({ min: 0, max: 10, tickStep: 1, minorTicksPerStep: 0 } as never, [], 'n'))).toBe(500);
  });
});

describe('F12b — a histogram prints its frequency scale', () => {
  it('the tallest bar reads its count off the scale; a dot plot has none', async () => {
    const { renderDataPlotSvg } = await import('../src/static-svg/data-plot-svg.js');
    const config = { min: 0, max: 30, tickStep: 10, minorTicksPerStep: 0, binWidth: 10 } as never;
    const values = [1, 2, 3, 11, 12, 13, 14, 15, 21, 22];
    const svg = renderDataPlotSvg(config, 'histogram' as never, values, 'h');
    const scale = [...svg.matchAll(/<text x="[^"]*" y="([^"]*)"[^>]*data-frequency=""[^>]*>(\d+)<\/text>/g)].map((m) => ({ y: Number(m[1]), n: Number(m[2]) }));
    expect(scale.map((l) => l.n)).toContain(0);
    expect(scale.map((l) => l.n)).toContain(5);
    const tops = [...svg.matchAll(/<rect x="[^"]*" y="([^"]*)"/g)].map((m) => Number(m[1]));
    const five = scale.find((l) => l.n === 5)!;
    expect(Math.abs(five.y - 4 - Math.min(...tops))).toBeLessThan(0.5);
    expect(renderDataPlotSvg(config, 'dotplot' as never, values, 'd')).not.toContain('data-frequency');
  });
});

describe('F13 review — narrow drawings keep everything inside', () => {
  it('a 160-wide chart wraps its legend, y label and x label inside the drawing', () => {
    const svg = renderChartSvg(
      {
        chart: 'clustered',
        title: 'How we get to school',
        yLabel: 'Number of students in each class',
        xLabel: 'Day of the school week, Monday to Friday',
        categories: ['Mon', 'Tue', 'Wed'],
        series: [
          { name: 'Walked the whole way', values: [12, 7, 15] },
          { name: 'Bus', values: [4, 6, 3] },
        ],
      },
      'n',
      { width: 160 },
    );
    for (const l of labels(svg)) {
      if (!['legend', 'ylabel', 'xlabel', 'title'].includes((l as { role?: string }).role ?? '')) continue;
      const anchor = new RegExp(`<text x="${l.x}" y="${l.y}" text-anchor="(start|middle|end)"`).exec(svg)?.[1] ?? 'middle';
      const w = l.text.length * l.size * 0.56;
      const left = anchor === 'start' ? l.x : anchor === 'end' ? l.x - w : l.x - w / 2;
      expect(left, l.text).toBeGreaterThanOrEqual(-1);
      expect(left + w, l.text).toBeLessThanOrEqual(161);
    }
  });

  it('a 0…100 number line drawn narrow still labels without collisions', () => {
    const svg = renderNumberLineSvg({ min: 0, max: 100, tickStep: 1, minorTicksPerStep: 0 } as never, [], 'n', { width: 160 });
    expect(collisions(labels(svg).map((l) => ({ ...l, size: 13 })), 0.56)).toEqual([]);
  });

  it('dots on neighbouring values never merge when drawn narrow', async () => {
    const { renderDataPlotSvg } = await import('../src/static-svg/data-plot-svg.js');
    const svg = renderDataPlotSvg({ min: 0, max: 20, tickStep: 1, minorTicksPerStep: 0 } as never, 'dotplot' as never, [3, 4, 5, 5, 6], 'd', { width: 160 });
    const dots = [...svg.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g)].map((m) => ({ x: Number(m[1]), y: Number(m[2]), r: Number(m[3]) }));
    const base = dots.filter((d) => d.y === Math.max(...dots.map((e) => e.y))).sort((a, b) => a.x - b.x);
    for (let i = 1; i < base.length; i++) expect(base[i]!.x - base[i - 1]!.x).toBeGreaterThanOrEqual(base[i]!.r + base[i - 1]!.r);
  });

  it('a pinned maximum below the tallest bar never lets the bar pass its scale', async () => {
    const { renderDataPlotSvg } = await import('../src/static-svg/data-plot-svg.js');
    const svg = renderDataPlotSvg({ min: 0, max: 30, tickStep: 10, minorTicksPerStep: 0, binWidth: 10, maxFrequency: 2 } as never, 'histogram' as never, [11, 12, 13, 14, 15], 'h');
    const tops = [...svg.matchAll(/<rect x="[^"]*" y="([^"]*)"/g)].map((m) => Number(m[1]));
    expect(Math.min(...tops)).toBeGreaterThanOrEqual(17.5);
  });
});
