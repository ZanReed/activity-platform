// =============================================================================
// blocks/MathBlock.tsx — display equation, optionally with gaps (S3)
// -----------------------------------------------------------------------------
// TWO BLOCKS IN ONE, and the registry says so: `familyOf` resolves a
// promptless math_block to STATIC and a gap-bearing one to auto_gradable. This
// component honours that split rather than always mounting the heavy path:
//
//  - No prompts → a KaTeX display render and nothing else. No MathLive, no
//    store wiring, no state chrome.
//  - Prompts → the same KaTeX render stays as the fallback, and MathLive
//    mounts over it with ONLY the `\placeholder[id]{}` regions editable. If
//    that chunk never arrives, the student still sees the equation.
//
// The gap ids are BLANK ids on the wire: a math gap and a prose blank are the
// same response category (check/wire.ts), so the grader treats "fill in the
// coefficient" identically wherever it was authored. MathLive reports LaTeX;
// the kit converts to ascii-math, which is the form stored and graded (MA-D3)
// — so a value typed here is byte-identical to the same answer typed in a
// prose blank.
// =============================================================================

import { EMPTY_GAP_LATEX, keyAsciiToLatex } from '../answer-key/keyLatex.js';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { MathBlock as MathBlockType } from '@activity/schema';
import { InlineContent } from '../inline/InlineContent.js';
import { useBlockAnswerKey } from '../answer-key/context.js';
import { useBlockPhase, useBlockSolution, useCheckedItems, useViewer } from '../container/context.js';
import type { BlockComponentProps } from '../registry/types.js';
import { StatePill } from './StatePill.js';
import { mathPromptsSurface, type MathPromptsSurfaceHandle } from './kitSurfaces.js';
import { useFollowedBlanks } from './useFollowStored.js';
import { useKitMountRetry } from './kitMountRetry.js';
import './MathBlock.css';
import { useMathHtml } from '../inline/useMathHtml.js';

export default function MathBlock({
  block,
  mode = 'screen',
}: BlockComponentProps<MathBlockType>) {
  const { store } = useViewer();
  const hostRef = useRef<HTMLDivElement | null>(null);
  const handleRef = useRef<MathPromptsSurfaceHandle | null>(null);
  const prompts = block.prompts ?? [];
  const hasGaps = prompts.length > 0;
  const phase = useBlockPhase(block.id);
  const solution = useBlockSolution(block.id);
  const checkedItems = useCheckedItems(block.id);

  // KaTeX display render — always present, and the fallback when the gap
  // field never loads.
  const [promptsMounted, setPromptsMounted] = useState(false);
  // KaTeX cannot parse `\placeholder[id]{}` — it renders a red error. The
  // fallback must be a READABLE equation with empty boxes, since its whole job
  // is to be what a student sees when MathLive never arrives (and what they
  // answer on paper). Swap the markers for an empty box (EMPTY_GAP_LATEX) first.
  //
  // With a teacher answer key, each marker takes its ANSWER instead — boxed, so
  // the key shows both the value and where the gap was. This is a deliberate
  // VIEWER-ONLY improvement (recorded in ANSWER_KEY_COVERAGE): the renderer
  // never passed showAnswers down to a math block at all, so a gap-bearing
  // equation — a graded question — printed a key with nothing in it. The stored
  // answer is ascii by MA-D3; keyAsciiToLatex turns its fractions, roots and
  // products into LaTeX for KaTeX.
  const answerKey = useBlockAnswerKey(block.id);
  const gapAnswers = answerKey?.mathGaps;
  const fallbackLatex = block.latex.replace(
    /\\placeholder\[([^\]]*)\]\{[^}]*\}/g,
    (_marker, promptId: string) => {
      const answer = gapAnswers?.[promptId];
      // BRACED, and it is not cosmetic. A gap is usually followed immediately
      // by the term it multiplies — `\placeholder[g1]{}x` — so emitting a bare
      // `\square` produces `\squarex`, which LaTeX reads as one unknown command
      // and KaTeX renders as red error text. Braces terminate the command so it
      // cannot glue to whatever follows. (The answer branch is already safe:
      // its closing brace does the same job.)
      //
      // Pre-existing since S3 and invisible until S5.5, because on screen
      // MathLive covers this fallback and nothing had ever screenshotted print
      // mode — the first correct Linux baseline run is what surfaced it.
      // keyAsciiToLatex: the stored answer is ascii, so `\frac{20}{2}`
      // printed as "(20)/(2)" until 2026-12-08 (print stress test #15).
      return answer ? `\\boxed{${keyAsciiToLatex(answer)}}` : EMPTY_GAP_LATEX;
    },
  );
  // Derived from the string every time (useMathHtml): a re-seeded Version B
  // used to keep Version A's equation (print stress F1).
  const html = useMathHtml(fallbackLatex, true);

  // The equation's natural width, in ems of its .katex-display, for the print
  // rule that scales an over-wide equation to its column (MathBlock.css; print
  // stress test #2: it printed cut off). Measured on whatever the screen shows
  // — a width in ems does not depend on the column — and again once web fonts
  // settle, since they change it.
  const renderRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = renderRef.current;
    if (!el) return;
    let live = true;
    const measure = () => {
      const display = el.querySelector<HTMLElement>('.katex-display');
      const content = el.querySelector('.katex-html');
      if (!live || !display || !content) return;
      const range = document.createRange();
      range.selectNodeContents(content);
      if (typeof range.getBoundingClientRect !== 'function') return;
      const width = range.getBoundingClientRect().width;
      const em = parseFloat(getComputedStyle(display).fontSize);
      if (width > 0 && em > 0) el.style.setProperty('--vw-math-w', ((width / em) * 1.02).toFixed(3));
    };
    measure();
    void (document as Document & { fonts?: FontFaceSet }).fonts?.ready.then(measure);
    // And at print time: an equation hidden when it first rendered (a closed
    // section, a collapsed solution) measures 0 and would print unscaled
    // (Fable review 2026-12-08). beforeprint fires for Ctrl+P and the button.
    window.addEventListener('beforeprint', measure);
    return () => {
      live = false;
      window.removeEventListener('beforeprint', measure);
    };
  }, [html, promptsMounted]);

  // Gap values seed the fields at mount; the fields own them after that, and
  // a change from outside (server restore, tab hand-back, DoL form start)
  // remounts them from the store (useFollowStored).
  const follow = useFollowedBlanks(prompts.map((p) => p.id));
  const retry = useKitMountRetry();

  useEffect(() => {
    // gapAnswers: an answered equation must keep its static render. Mounting
    // the editable field over it would hide the answers behind empty gaps —
    // the key would look blank for the one block type that needed it most.
    if (!hasGaps || mode === 'print' || gapAnswers) return;
    const el = hostRef.current;
    if (!el) return;

    let cancelled = false;
    // Per-mount host, for the same reason the canvas blocks use one: React
    // dev-mode double-mounts, and the kit writes into the element it is given.
    const host = document.createElement('div');
    host.dataset.mathPromptHost = 'true';
    el.appendChild(host);

    void mathPromptsSurface()(host, {
      latex: block.latex,
      initialValues: follow.shown.current,
      onValue: (promptId, ascii) => {
        follow.noteReported({ ...follow.shown.current, [promptId]: ascii });
        store.setBlank(promptId, ascii);
      },
    })
      .then((handle) => {
        if (cancelled) {
          handle.destroy();
          return;
        }
        handleRef.current = handle;
        retry.mounted();
        // The field is in — hide the static render rather than remove it, so
        // the two never show at once (the runtime's rule; without it a
        // gap-bearing equation renders twice, once as a KaTeX error).
        setPromptsMounted(true);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        // Non-fatal by design: the KaTeX render below is still on screen, so
        // the student can read the equation and answer on paper. Logged, not
        // surfaced as a failure banner.
        console.error('[viewer] math prompts failed to mount', {
          blockId: block.id,
          err,
        });
        // Tried again on the canvas blocks' schedule (kitMountRetry.tsx): the
        // answer box is MathLive, a lazy chunk a dropped request used to
        // leave out for good. Still no banner when every try fails; the
        // app's recovery offers Refresh.
        retry.mountFailed(err);
      });

    return () => {
      cancelled = true;
      handleRef.current?.destroy();
      handleRef.current = null;
      host.remove();
      setPromptsMounted(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [block.id, hasGaps, mode, gapAnswers, follow.generation, retry.attempt]);

  return (
    <div
      className="viewer-math-block"
      data-block-type="math_block"
      data-block-id={block.id}
      data-has-gaps={hasGaps ? 'true' : 'false'}
      {...(hasGaps ? { 'data-gap-ids': prompts.map((p) => p.id).join(' ') } : {})}
      data-phase={phase}
      {...(promptsMounted && html !== null ? { 'data-print-static': 'true' } : {})}
    >
      {hasGaps ? <div ref={hostRef} data-math-prompts="true" /> : null}

      {/* Kept in the page when the answer field mounts, hidden on screen by
          MathBlock.css and printed IN PLACE of the field: the student copy
          used to print the field's one-character boxes, not fitted to the
          page (Fable print stress pass F7). The printed sheet is blank, like
          every other clean print (S5-1). */}
      {html === null ? (
        promptsMounted ? null : <span data-math-pending="true">{fallbackLatex}</span>
      ) : (
        <div
          ref={renderRef}
          className="viewer-math-block__render"
          data-math="display"
          data-fallback={hasGaps ? 'true' : 'false'}
          {...(promptsMounted ? { 'data-field-mounted': 'true' } : {})}
          // KaTeX output; safe per inline/math.ts (trust:false).
          dangerouslySetInnerHTML={{ __html: html }}
        />
      )}

      {hasGaps ? (
        <>
          {phase === 'checking' ? <StatePill state="pending" label="Checking…" /> : null}
          {prompts.map((prompt) => {
            const result = checkedItems?.[prompt.id];
            // A gap's feedback (form grading's built-in "equal, but not in the
            // form" line, FG-5) is shown like a blank's — before 2026-11-14 a
            // gap never carried any, so nothing rendered it.
            return result ? (
              <span key={prompt.id} className="viewer-math-gap-result" data-gap-id={prompt.id}>
                <StatePill state={result.verdict === 'correct' ? 'correct' : 'incorrect'} />
                {result.feedback ? (
                  <span className="viewer-blank__feedback" data-feedback="server">
                    <InlineContent nodes={result.feedback} />
                  </span>
                ) : null}
              </span>
            ) : null;
          })}
        </>
      ) : null}

      {solution ? (
        <details className="viewer-solution">
          <summary>Show solution</summary>
          <div className="viewer-solution__body">
            <InlineContent nodes={solution} />
          </div>
        </details>
      ) : null}
    </div>
  );
}
