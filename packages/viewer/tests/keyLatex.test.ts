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

  // Fable review 2026-12-08: a slash next to an exponent, subscript or
  // function name binds differently from what the author wrote, so those stay
  // as written — an unformatted key is fine, a WRONG one is not.
  it.each([
    'x^2/3',
    '3/x^2',
    'e^x/2',
    'x^(-1)/2',
    '(x+1)^2/4',
    'sin (x)/2',
    'log _2(8)/3',
    'x_1/2',
    '3/4x',
  ])('leaves %s unconverted (a fraction there would change its meaning)', (ascii) => {
    expect(keyAsciiToLatex(ascii)).not.toContain('\\frac');
  });

  it('still converts the safe neighbours of those cases', () => {
    expect(keyAsciiToLatex('2+(1)/(2)')).toBe('2+\\frac{1}{2}');
    expect(keyAsciiToLatex('a/b*c')).toBe('a/b \\times c');
    expect(keyAsciiToLatex('-(3)/(4)')).toBe('-\\frac{3}{4}');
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
