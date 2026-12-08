// =============================================================================
// answer-key/keyLatex.ts — an ascii-math answer as a teacher reads it
// -----------------------------------------------------------------------------
// A math gap's answer is STORED as ascii-math (MA-D3: what the grader and the
// mirror input compare), and the answer key drops it into KaTeX. Raw ascii
// printed `\frac{20}{2}` as "(20)/(2)" and `3*4` as "3*4" (print stress test
// 2026-12-07, #15). MathLive's converter would do this, but it is a 250 KiB
// chunk the print key does not otherwise load; the shapes a key answer takes
// are few, so this handles those and passes anything else through untouched —
// an unconverted answer is still the right answer, only less pretty.
// =============================================================================

/** Index just past the `)` that closes the `(` at `open`, or -1. */
function closeParen(s: string, open: number): number {
  let depth = 0;
  for (let i = open; i < s.length; i++) {
    if (s[i] === '(') depth++;
    else if (s[i] === ')' && --depth === 0) return i + 1;
  }
  return -1;
}

/** One operand of `/` that is SAFE to typeset as a fraction side: a
 *  parenthesised group (MathLive writes every `\frac` side that way), a plain
 *  number, or `sqrt(...)`. Returns [latex, end] or null. A bare letter, or
 *  anything with an exponent next to it, is NOT taken: `x^2/3`, `3/x^2` and
 *  `sin (x)/2` would bind differently from what the author wrote (Fable
 *  review 2026-12-08) — and a wrong key is worse than an unformatted one. */
function operand(s: string, at: number): [string, number] | null {
  if (s.startsWith('sqrt(', at)) {
    const end = closeParen(s, at + 4);
    return end < 0 ? null : [`\\sqrt{${keyAsciiToLatex(s.slice(at + 5, end - 1))}}`, end];
  }
  if (s[at] === '(') {
    const end = closeParen(s, at);
    return end < 0 ? null : [keyAsciiToLatex(s.slice(at + 1, end - 1)), end];
  }
  const m = /^\d+(?:\.\d+)?/.exec(s.slice(at));
  return m ? [m[0], at + m[0].length] : null;
}

/** What may stand right before a fraction's left side, or right after its
 *  right side, without changing what the fraction binds to. */
const OPEN_BEFORE = /[+\-*=(,]/;
const CLOSED_AFTER = /[\s+\-*=),]/;

/** ascii-math → LaTeX for the shapes an answer key prints: fractions
 *  (`(a)/(b)`, `3/4`), mixed numbers (`1(7)/(12)`), roots (`sqrt(x)`), powers
 *  (`x^10`, `x^(n+1)`) and products (`*`). Anything it is not sure of stays
 *  as written. */
export function keyAsciiToLatex(ascii: string): string {
  const s = ascii.trim();
  let out = '';
  let i = 0;
  while (i < s.length) {
    // The first non-space character before this operand: `sin (x)/2` has a
    // space between the function name and its bracket.
    const before = /\S(?=\s*$)/.exec(s.slice(0, i))?.[0];
    const left = operand(s, i);
    if (left && s[left[1]] === '/' && (before === undefined || OPEN_BEFORE.test(before))) {
      const right = operand(s, left[1] + 1);
      const after = right ? s[right[1]] : undefined;
      if (right && (after === undefined || CLOSED_AFTER.test(after))) {
        out += `\\frac{${left[0]}}{${right[0]}}`;
        i = right[1];
        continue;
      }
    }
    // A MIXED NUMBER: a whole number written right against a bracketed
    // fraction of two whole numbers — `1(7)/(12)` is how `1\frac{7}{12}` is
    // stored (Fable print stress pass F20). Only that exact shape: digits that
    // stand alone, then `(int)/(int)` closed off, so nothing else rebinds.
    if (left && s[i] === '(' && /\d/.test(s[i - 1] ?? '') && /^\d+$/.test(left[0]) && s[left[1]] === '/') {
      const digits = /\d+$/.exec(s.slice(0, i))![0];
      const lead = s[i - digits.length - 1];
      const right = s[left[1] + 1] === '(' ? operand(s, left[1] + 1) : null;
      const after = right ? s[right[1]] : undefined;
      if ((lead === undefined || OPEN_BEFORE.test(lead) || /\s/.test(lead)) && right && /^\d+$/.test(right[0]) && (after === undefined || CLOSED_AFTER.test(after))) {
        out += `\\frac{${left[0]}}{${right[0]}}`;
        i = right[1];
        continue;
      }
    }
    // A power's exponent braced: `x^10` is x to the TEN in ascii-math, which
    // LaTeX would read as x¹ then 0; `x^(n+1)` is the whole group.
    if (s[i] === '^') {
      // A bracket group or a root is the whole exponent (`x^sqrt(2)` lost its
      // root to the one-letter rule: Fable review); `x^-y` is x to the −y.
      const exp = s[i + 1] === '(' || s.startsWith('sqrt(', i + 1) ? operand(s, i + 1) : null;
      const run = exp ? null : /^-?\d+(?:\.\d+)?|^-?[a-zA-Z]/.exec(s.slice(i + 1));
      if (exp) {
        out += `^{${exp[0]}}`;
        i = exp[1];
        continue;
      }
      if (run) {
        out += `^{${run[0]}}`;
        i += 1 + run[0].length;
        continue;
      }
    }
    if (left && (s[i] === '(' || s.startsWith('sqrt(', i))) {
      out += s[i] === '(' ? `(${left[0]})` : left[0];
      i = left[1];
      continue;
    }
    const ch = s[i]!;
    out += ch === '*' ? ' \\times ' : ch;
    i++;
  }
  return out;
}

/** An EMPTY gap in a static equation — what a student writes in on paper.
 *  A box about four digits wide: `\square` was one character, too small to
 *  write `20` in by hand (print stress test 2026-12-07, #13). Braced so a
 *  following term cannot glue onto the command. Not sized to the answer: that
 *  would tell the student how long it is. */
export const EMPTY_GAP_LATEX = '{\\boxed{\\phantom{0000}}}';

/** A typed-equation key (`y = x^2 - 6x + 7`, graph-kit's formatModel) as
 *  plain text with real superscripts and a minus sign: it prints on a line
 *  of its own, where KaTeX would be a lazy chunk for one equation. */
export function keyEquationText(ascii: string): string {
  return ascii
    .replace(/\^2(?![0-9])/g, '²')
    .replace(/\^3(?![0-9])/g, '³')
    .replace(/ - /g, ' − ')
    .replace(/^-|(?<=[=(]\s*)-/g, '−');
}
