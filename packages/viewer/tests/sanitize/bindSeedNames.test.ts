// =============================================================================
// bindSeedNames.test.ts — how a seeded answer key binds (author ruling B,
// 2026-12-05)
// -----------------------------------------------------------------------------
// bindSeedNames is the one binding the server grader (grading/seededKeys.ts
// via seeded/resolveEntry.ts), the printed key (print/seededPrint.ts) and the
// importer's seed rules (app lib/seedRules.ts) all run. Until 2026-12-05 a
// name straight after a digit never bound, so a key of `2a` stayed symbolic
// and no student's number could equal it — in `{{=2a}}`, `{{==2a}}` and
// `\gap{2a}` alike.
//
// The rules pinned here:
//   - a declared name binds as a parenthesized literal; after a digit (or a
//     decimal point) it gets an explicit `*`: `2a` → `2*(5)`;
//   - a name is GREEDY through letters, digits and `_`: `a2` is the name
//     `a2`, never a·2 — seed names may carry digits (`t6`, `data2`), so
//     reading `a2` as a product would bind the wrong variable. Likewise `ap`
//     is the name `ap`, and `2ap` is 2·`ap`;
//   - undeclared names (algebra like `x`, functions like `mean`) are untouched.
// =============================================================================

import { describe, expect, it } from 'vitest';
import { bindSeedNames } from '../../src/sanitize/substitute.js';

const V = { a: 5, p: 1.5, ab: 7, data: [3, 4] } as never;

describe('bindSeedNames: coefficients', () => {
  it.each([
    ['2a', '2*(5)'],
    ['2.5a', '2.5*(5)'],
    ['-2a', '-2*(5)'],
    ['2a + p', '2*(5) + (1.5)'],
    ['2ab', '2*(7)'],
    ['3data', '3*[3,4]'],
  ])('%s → %s', (key, bound) => {
    expect(bindSeedNames(key, V)).toBe(bound);
  });

  it('an argument-list sample after a digit keeps its operator', () => {
    expect(bindSeedNames('2data', V, { samples: 'args' })).toBe('2*3,4');
  });
});

describe('bindSeedNames: what stays a different name, or untouched', () => {
  it.each([
    ['a2', 'a2'], // the name a2 (undeclared), not a·2
    ['2ap', '2ap'], // the name ap (undeclared): write `2a p` or `2a*p`
    ['ap', 'ap'],
    ['2x', '2x'], // algebra: x is not a seed
    ['2x + 3', '2x + 3'],
  ])('%s stays %s', (key, bound) => {
    expect(bindSeedNames(key, V)).toBe(bound);
  });

  it('a name that is a prefix of another binds only as itself (a vs ab)', () => {
    expect(bindSeedNames('ab + a', V)).toBe('(7) + (5)');
    expect(bindSeedNames('a b', V)).toBe('(5) b');
  });
});

describe('bindSeedNames: spellings that already worked are byte-identical', () => {
  it.each([
    ['a*p', '(5)*(1.5)'],
    ['a * p', '(5) * (1.5)'],
    ['a p', '(5) (1.5)'],
    ['2(a+p)', '2((5)+(1.5))'],
    ['(a)/(2)', '((5))/(2)'],
    ['a*x + 3', '(5)*x + 3'],
    ['mean(data)', 'mean([3,4])'],
    ['2*a', '2*(5)'],
  ])('%s → %s', (key, bound) => {
    expect(bindSeedNames(key, V)).toBe(bound);
  });
});
