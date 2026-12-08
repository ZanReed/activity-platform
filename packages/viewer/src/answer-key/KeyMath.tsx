// =============================================================================
// answer-key/KeyMath.tsx — a maths blank's key, typeset (Fable print F20)
// -----------------------------------------------------------------------------
// A `{{==…}}` blank stores its answer as ascii-math, and the key printed it
// raw: `(y+x)/(y-x)`, `x^5 + 5x^4`. Typeset through the same converter the
// equation gaps use. Its own lazy chunk: only a teacher's answer key ever
// renders it, so the converter stays out of every student's shell.
// =============================================================================

import { keyAsciiToLatex } from './keyLatex.js';
import { InlineMath } from '../inline/InlineContent.js';

export default function KeyMath({ value }: { value: string }) {
  const latex = keyAsciiToLatex(value);
  // A plain `3` or `x + 1` reads the same as text and needs no maths engine.
  return latex === value ? <>{value}</> : <InlineMath latex={latex} />;
}
