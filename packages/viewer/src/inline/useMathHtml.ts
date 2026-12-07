// =============================================================================
// inline/useMathHtml.ts — KaTeX HTML for a LaTeX string, kept in step with it
// -----------------------------------------------------------------------------
// The three places that typeset maths (InlineMath, MathBlock, the glossary)
// each used to keep the rendered HTML in state and render again only while it
// was null. Once rendered, a CHANGED string was never typeset: the teacher's
// print page re-seeds the same blocks for Version B, C and D, so every
// equation kept Version A's numbers while the text around it moved on — the
// sheet contradicted its own key (Fable print stress pass 2026-12-08, F1).
//
// The engine's readiness is the only state now; the HTML is derived from the
// string on every render that needs it, memoised on (latex, display).
// =============================================================================

import { useEffect, useMemo, useState } from 'react';
import { residentMathRenderer, whenMathReady } from './math.js';

/** The typeset HTML for `latex`, or null while the maths engine loads. */
export function useMathHtml(latex: string, display: boolean): string | null {
  const [ready, setReady] = useState(() => residentMathRenderer() !== null);
  useEffect(() => {
    if (ready) return;
    return whenMathReady(() => setReady(true));
  }, [ready]);
  // The engine itself, not only this component's flag: one loaded through
  // another path (the print barrier's own load, after this component's retry
  // schedule gave up) is used as soon as the string changes (Fable review).
  return useMemo(() => {
    const render = residentMathRenderer();
    return render ? render(latex, display) : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `ready` re-runs it once the engine arrives
  }, [ready, latex, display]);
}
