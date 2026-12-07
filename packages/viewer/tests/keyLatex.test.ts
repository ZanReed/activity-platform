import { describe, expect, it } from 'vitest';
import { keyAsciiToLatex, keyEquationText } from '../src/answer-key/keyLatex.js';

// Print stress test 2026-12-07, #15: the key printed `\frac{20}{2}` as
// "(20)/(2)". The stored form is ascii by MA-D3; these are the shapes it takes.
describe('keyAsciiToLatex', () => {
  it.each([
    ['(20)/(2)', '\\frac{20}{2}'],
    ['3/4', '\\frac{3}{4}'],
    ['(x+1)/(2)', '\\frac{x+1}{2}'],
    ['((1)/(2))/(3)', '\\frac{\\frac{1}{2}}{3}'],
    ['sqrt(2)', '\\sqrt{2}'],
    ['sqrt(x)/(2)', '\\frac{\\sqrt{x}}{2}'],
    ['3*4', '3 \\times 4'],
    ['6(3x-2)', '6(3x-2)'],
    ['12ab', '12ab'],
    ['x^2+1', 'x^2+1'],
    ['10.5', '10.5'],
    ['', ''],
  ])('%s → %s', (ascii, latex) => {
    expect(keyAsciiToLatex(ascii)).toBe(latex);
  });

  it('passes an unbalanced answer through rather than mangling it', () => {
    expect(keyAsciiToLatex('(1/2')).toBe('(\\frac{1}{2}');
  });
});

describe('keyEquationText', () => {
  it('prints a typed-equation key with real superscripts and minus signs', () => {
    expect(keyEquationText('y = x^2 - 6x + 7')).toBe('y = x² − 6x + 7');
    expect(keyEquationText('y = -x^3 + 2')).toBe('y = −x³ + 2');
    expect(keyEquationText('y = x^25')).toBe('y = x^25');
  });
});
