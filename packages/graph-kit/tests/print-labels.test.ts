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
