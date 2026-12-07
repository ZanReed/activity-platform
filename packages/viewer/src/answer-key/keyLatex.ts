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

/** One operand of `/`: a parenthesised group, `sqrt(...)`, or a run of word
 *  characters and dots. Returns [latex, end] or null. */
function operand(s: string, at: number): [string, number] | null {
  if (s.startsWith('sqrt(', at)) {
    const end = closeParen(s, at + 4);
    return end < 0 ? null : [`\\sqrt{${keyAsciiToLatex(s.slice(at + 5, end - 1))}}`, end];
  }
  if (s[at] === '(') {
    const end = closeParen(s, at);
    return end < 0 ? null : [keyAsciiToLatex(s.slice(at + 1, end - 1)), end];
  }
  const m = /^[A-Za-z0-9.]+/.exec(s.slice(at));
  return m ? [m[0], at + m[0].length] : null;
}

/** ascii-math → LaTeX for the shapes an answer key prints: fractions
 *  (`(a)/(b)`, `3/4`), roots (`sqrt(x)`) and products (`*`). */
export function keyAsciiToLatex(ascii: string): string {
  const s = ascii.trim();
  let out = '';
  let i = 0;
  while (i < s.length) {
    const left = operand(s, i);
    if (left && s[left[1]] === '/') {
      const right = operand(s, left[1] + 1);
      if (right) {
        out += `\\frac{${left[0]}}{${right[0]}}`;
        i = right[1];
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
