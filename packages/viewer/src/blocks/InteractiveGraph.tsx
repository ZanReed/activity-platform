// =============================================================================
// blocks/InteractiveGraph.tsx — the KIT-BACKED exemplar (S3 V9)
// -----------------------------------------------------------------------------
// The fourth template, and the one the other canvas blocks (number_line,
// data_plot) copy — they share almost nothing with the DOM-selection pattern
// of MultipleChoice. What this file demonstrates:
//
//  1. A LAZY binding (the first one). graph-kit drags JSXGraph behind it, which
//     is the weight D16 reserves 'lazy' for. The dynamic import lives in
//     graphSurface.ts, so a worksheet with no graph never pays for it.
//
//  2. Mounting an imperative widget from React without letting it own state.
//     The kit writes to the store on every change; the store is still the
//     single source of truth, and the widget is re-seeded FROM it on mount
//     (reload restores the student's work).
//
//  3. Server-authoritative grading through a widget that used to grade itself.
//     The surface mounts the kit's ungraded input mode — no answer key exists
//     on this client — and `graphSurface` drops the kit's `correct` before it
//     can reach the viewer. Verdicts come only from the check RPC, exactly as
//     in MultipleChoice.
//
//  4. `questionShape`, the sanitizer's derived layout hint, is what tells the
//     widget how many handles to draw now that the key is gone.
//
// A11y (its registry story): the board is focusable and handles move by arrow
// key — the kit owns that. THIS component owns the narration: positions go to
// a VISUALLY-HIDDEN aria-live region, deliberately not a visible readout,
// because reading coordinates off the grid is the skill being assessed.
// =============================================================================

import { keyEquationText } from '../answer-key/keyLatex.js';
import { useEffect, useRef, useState } from 'react';
import { KitUnavailable, useKitMountRetry } from './kitMountRetry.js';
import type { InteractiveGraphBlock } from '@activity/schema';
import { InlineContent } from '../inline/InlineContent.js';
import {
  useBlockPhase,
  useBlockSolution,
  useItemResult,
  useResponse,
  useSectionFrozen,
  useViewer,
} from '../container/context.js';
import type { GraphWork } from '../check/wire.js';
import { useFollowStored } from './useFollowStored.js';
import type { BlockComponentProps } from '../registry/types.js';
import { StatePill } from './StatePill.js';
import { graphSurface, type GraphSurfaceHandle } from './kitSurfaces.js';
import { CANVAS_HOST_STYLE, VISUALLY_HIDDEN } from './canvasChrome.js';
import {
  renderGraphSvg,
  questionDrawables,
  stimulusDrawables,
} from '@activity/graph-kit/static-svg';
import { PrintTwin } from './printTwin.js';
import { useBlockAnswerKey } from '../answer-key/context.js';
import { ANSWER_KEY_INK } from '../answer-key/types.js';

export default function InteractiveGraph({
  block,
  mode = 'screen',
}: BlockComponentProps<InteractiveGraphBlock>) {
  const { store } = useViewer();
  // A locked section freezes its board too (see SectionFrozenContext). The ref
  // is for the mount below, whose handle arrives after this render.
  const frozen = useSectionFrozen();
  const frozenRef = useRef(frozen);
  frozenRef.current = frozen;
  const answerKey = useBlockAnswerKey(block.id);
  const answerOverlay = answerKey?.graphOverlay;
  const mountRef = useRef<HTMLDivElement | null>(null);
  const handleRef = useRef<GraphSurfaceHandle | null>(null);
  const [narration, setNarration] = useState('');
  const retry = useKitMountRetry();

  const interactionType = block.interaction?.type ?? 'plot_point';
  const isDisplay = interactionType === 'display';
  const phase = useBlockPhase(block.id);
  const result = useItemResult(block.id);
  const solution = useBlockSolution(block.id);

  // The board is seeded from the store at mount and owns its state after
  // that; re-seeding on every render would fight the student's dragging. A
  // change that arrives from OUTSIDE (a server restore, a tab hand-back, a DoL
  // form start) moves `follow.generation`, which remounts the board from the
  // stored work. See useFollowStored.
  const follow = useFollowStored(useResponse('graphs', block.id));

  useEffect(() => {
    // Display graphs take no input, and print mode renders the static
    // fallback — neither mounts an interactive board.
    if (isDisplay || mode === 'print') return;
    const el = mountRef.current;
    if (!el) return;

    let cancelled = false;
    const mount = graphSurface();
    const seed = follow.shown.current;

    // Each mount gets its OWN child container instead of the shared canvas
    // div. React dev-mode (StrictMode) runs mount → cleanup → mount, and both
    // async mounts overlap; the kit begins with `mount.textContent = ''`, so
    // on a shared element whichever mount cleared LAST wiped the other's
    // freshly built board — a live board object with empty DOM, which is
    // exactly what /dev/viewer showed (JXG.boards held 6 boards, 4 of them
    // with empty containers, a different 4 each run). A per-mount host makes
    // the two lifetimes disjoint: this mount clears and draws only in its own
    // child, and cleanup removes that child synchronously.
    const host = document.createElement('div');
    host.dataset.graphBoardHost = 'true';
    Object.assign(host.style, CANVAS_HOST_STYLE);
    el.appendChild(host);

    void mount(
      host,
      {
        interactionType,
        axisConfig: block.axisConfig,
        ...(block.questionShape ? { questionShape: block.questionShape } : {}),
        ...(block.allowNoSolution !== undefined
          ? { allowNoSolution: block.allowNoSolution }
          : {}),
        // The STIMULUS (graded stimuli): fixed drawables shown with the
        // question. Question material, kept by sanitize; the same
        // stimulusDrawables() the print twin uses, so screen and paper agree.
        ...((block.stimulus?.length ?? 0) > 0
          ? { stimulus: stimulusDrawables(block) }
          : {}),
        // transform_curve: the SHOWN parent + the reload channels. `start`
        // survives sanitize by design — it is the question. The buffered
        // equation/drag bit ride the config because the kit's restore has no
        // channel for them (design A2 of draggable-curve.md).
        ...(block.interaction?.type === 'transform_curve'
          ? {
              startModel: block.interaction.start,
              requireEquation: block.interaction.requireEquation !== false,
              ...(seed?.equation !== undefined
                ? { initialEquation: seed.equation }
                : {}),
              ...(seed?.dragged === true
                ? { initialDragged: true }
                : {}),
            }
          : {}),
      },
      {
        onChange: (response) => {
          // A report with `answered: false` before anything is stored is the
          // board narrating a keyboard focus move (Tab between handles), not
          // an answer: storing it would put the default handle positions on
          // the wire, and the grader would mark them. Once work IS stored, an
          // unanswered report is a real retraction (transform_curve's typed
          // equation cleared) and is recorded like any other change.
          if (!response.answered && store.getState().responses.graphs[block.id] === undefined) {
            setNarration(describePoints(response.points, response.parts));
            return;
          }
          // The kit reports; the STORE decides. Work only — the surface has
          // already dropped anything grading-shaped.
          const work: GraphWork = {
            interaction: interactionType,
            points: response.points,
            ...(response.noSolution !== undefined
              ? { noSolution: response.noSolution }
              : {}),
            ...(response.domain !== undefined ? { domain: response.domain } : {}),
            // plot_ray / plot_segment: the chosen shape + endpoint styles are
            // part of the answer, not decoration — without them the grader
            // cannot tell "2 ≤ x < 7" from "2 < x < 7".
            ...(response.shape !== undefined ? { shape: response.shape } : {}),
            ...(response.endpointStyles !== undefined
              ? { endpointStyles: response.endpointStyles }
              : {}),
            // transform_curve: the typed channel + the drag bit (A1 — without
            // `dragged` the seed positions would read as drawn work).
            ...(response.equation !== undefined
              ? { equation: response.equation }
              : {}),
            ...(response.dragged !== undefined
              ? { dragged: response.dragged }
              : {}),
            // A SYSTEM board reports one part per curve or boundary; the
            // grader matches them to the key in any order. A single
            // inequality's style and side ride a one-part list instead.
            ...(response.parts
              ? { parts: response.parts }
              : response.strict !== undefined || response.side !== undefined
              ? {
                  parts: [
                    {
                      points: response.points,
                      ...(response.strict !== undefined
                        ? { strict: response.strict }
                        : {}),
                      ...(response.side !== undefined
                        ? { side: response.side }
                        : {}),
                    },
                  ],
                }
              : {}),
          };
          follow.noteReported(work);
          store.setGraphWork(block.id, work);
          setNarration(describePoints(response.points, response.parts));
        },
      },
    )
      .then((handle) => {
        if (cancelled) {
          handle.destroy();
          return;
        }
        handleRef.current = handle;
        retry.mounted();
        // Restore prior work (reload / re-open / a later store change). The
        // seam maps the whole saved work onto the kit, writes nothing back,
        // and skips transform_curve's undragged seed points (toGraphRestore).
        if (seed) handle.restore(seed);
        // After the restore, so a frozen board still shows the saved work.
        if (frozenRef.current) handle.setLocked(true);
      })
      .catch((err: unknown) => {
        // A board that fails to mount must SAY so. Without this the promise
        // rejection is swallowed and the student sees an empty rectangle with
        // no explanation — which is exactly how three broken variants hid
        // during the first /dev/viewer run.
        if (cancelled) return;
        console.error('[viewer] graph surface failed to mount', {
          blockId: block.id,
          interactionType,
          err,
        });
        retry.mountFailed(err);
      });

    return () => {
      cancelled = true;
      handleRef.current?.destroy();
      handleRef.current = null;
      // Synchronous, even though the board may still be mid-mount: a mount
      // still loading then finds its host detached and rejects with
      // HostDetachedError, which the cancelled check in .catch keeps quiet.
      host.remove();
    };
    // block.id keys the widget, and `generation` remounts it when the store
    // changed under it; the rest is read once at mount by design.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [block.id, isDisplay, mode, follow.generation, retry.attempt]);

  useEffect(() => {
    handleRef.current?.setLocked(frozen);
  }, [frozen]);

  return (
    <div
      className="viewer-graph"
      data-block-type="interactive_graph"
      data-block-id={block.id}
      data-interaction={interactionType}
      data-phase={phase}
    >
      {block.prompt ? (
        <p className="viewer-graph__prompt">
          <InlineContent nodes={block.prompt} />
        </p>
      ) : null}

      {/* What the stimulus shows, for a screen reader: the board itself is a
          canvas whose fixed drawables are not announced. In reading order
          between the prompt and the graph; printed sheets show the picture. */}
      {!isDisplay && block.stimulusAlt?.trim() ? (
        <p style={VISUALLY_HIDDEN} data-stimulus-alt="">
          The graph shows: {block.stimulusAlt.trim()}
        </p>
      ) : null}

      {/* What actually prints (S5-1/OV4): empty axes for a question the
          student plots onto, the authored drawables for a display figure —
          and, on a teacher answer key only, the answer drawn over the axes. */}
      <PrintTwin
        svg={renderGraphSvg(
          block.axisConfig,
          // THREE cases, in the order that keeps the student invariant intact:
          //
          // The answer overlay is a SEPARATE channel (D8A) reaching this
          // component through the teacher-only context, never through the
          // block. That matters: the display branch below stays narrowed on
          // the interaction itself rather than on a boolean, so only a display
          // variant HAS drawables and the type system still proves a question's
          // twin cannot carry any. Widening that field to carry answers would
          // have deleted exactly the proof this file relies on.
          //
          // The cast recovers tuple-ness, not correctness: the sanitized
          // projection maps [number, number] to number[] (it rebuilds object
          // types structurally and tuples do not survive that), so the values
          // are already exactly what the renderer wants and only the type has
          // widened. Confined to this one argument.
          answerOverlay
            ? // A key still shows the QUESTION under the answer: for
              // transform_curve that is the dashed start curve (empty for
              // every other variant), so a teacher reads "from here, to here".
              [...questionDrawables(block), ...answerOverlay]
            : block.interaction?.type === 'display'
              ? block.interaction.drawables
              : // The empty-axes invariant's current spelling: questionDrawables
                // returns only QUESTION material — an authored stimulus (the
                // pre-image and mirror line a student reflects in) and
                // transform_curve's start curve — and [] for a question that
                // has neither. A student cannot reflect a shape, or transform
                // a parent, that is not on the sheet. Centralized in graph-kit
                // so the print twin and the live board agree on what a
                // question shows.
                questionDrawables(block),
          block.id,
          // A distinct neutral ink, so a teacher reads the overlay as "added
          // for the key" rather than as authored content.
          answerOverlay ? ANSWER_KEY_INK : undefined,
        )}
      />

      {/* "No solution" is an answer, and an empty grid cannot say it. Without
          this a teacher cannot tell a no-solution key from a question whose key
          failed to render. */}
      {/* transform_curve's typed channel on paper: a write line for the
          student, the target equation on a teacher key. Same eager-DOM idiom
          as the matching letter line — hidden on screen, revealed by @media
          print (a key's filled line also shows in the teacher preview). */}
      {block.interaction?.type === 'transform_curve' &&
      block.interaction.requireEquation !== false ? (
        <p
          className="viewer-graph__equation-line"
          {...(answerKey?.graphEquation ? { 'data-answer-key': 'equation' } : {})}
        >
          {answerKey?.graphEquation ? (
            <span className="viewer-graph__equation-key">
              {keyEquationText(answerKey.graphEquation)}
            </span>
          ) : (
            <>
              {'y = '}
              <span className="viewer-graph__equation-blank" aria-hidden="true" />
            </>
          )}
        </p>
      ) : null}

      {answerKey?.graphNoSolution ? (
        <p className="viewer-graph__answer-note" data-answer-key="no-solution">
          Answer: no solution
        </p>
      ) : null}

      <div
        ref={mountRef}
        className={isDisplay ? 'viewer-graph__canvas viewer-figure' : 'viewer-graph__canvas'}
        // A board needs a SIZED container: JSXGraph measures its mount point,
        // and in a zero-height box it builds an svg of height 0 and draws
        // nothing. Found in /dev/viewer, where boards mounted only
        // intermittently until this was set. Inline so the component is
        // self-sufficient — the stylesheet pass can override via the class,
        // but a graph must never depend on external CSS merely to exist.
        {...(isDisplay && mode === 'screen' && block.interaction?.type === 'display'
          ? // Nothing mounts on a display graph, so the figure is drawn here.
            // An empty canvas was all a student ever saw (walkthrough, 2026-11-09).
            {
              dangerouslySetInnerHTML: {
                __html: renderGraphSvg(
                  block.axisConfig,
                  block.interaction.drawables,
                  `${block.id}-s`,
                ),
              },
            }
          : { style: CANVAS_SIZE })}
        data-graph-canvas="true"
        // Named by THIS component from first paint, but NOT a Tab stop: the
        // kit's host inside it is the board's one stop (role=application,
        // tabindex=0, arrow keys), and this box used to be a second, dead one
        // — Tab twice per board, arrows doing nothing on the first (TODOS →
        // Review C4, item 3, option A, 2026-12-06). role=group keeps the name
        // legal (axe aria-prohibited-attr) without claiming the keyboard.
        // Before the chunk lands there is nothing to operate, so no stop; if
        // it never lands, KitUnavailable's Try again is the stop. The host's
        // focus ring is `.viewer :focus-visible` (every screen board renders
        // inside ViewerContainer); a selector of its own would cost shell CSS.
        {...(isDisplay || mode === 'print'
          ? // role=img from FIRST PAINT: aria-label on a role-less div is
            // prohibited (axe aria-prohibited-attr — the a11y lane's first CI
            // run caught it), and the kit's own role=img lands only after the
            // lazy chunk mounts.
            { role: 'img' }
          : { role: 'group' })}
        // A show-only figure is announced by its description (stimulusAlt,
        // stress test 2026-11-20); a question's description is the hidden
        // "The graph shows:" line above instead.
        aria-label={
          isDisplay
            ? block.stimulusAlt?.trim()
              ? `Graph: ${block.stimulusAlt.trim()}`
              : 'Graph'
            : 'Interactive graph'
        }
      />

      {retry.failed ? <KitUnavailable what="graph" onTryAgain={retry.tryAgain} /> : null}

      {/* Position narration — visually hidden ON PURPOSE (the a11y story in tests/a11yStories.ts:
          a visible readout would hand over the answer). */}
      {!isDisplay && mode === 'screen' ? (
        <span
          className="viewer-visually-hidden"
          style={VISUALLY_HIDDEN}
          data-graph-narration="true"
          role="status"
          aria-live="polite"
        >
          {narration}
        </span>
      ) : null}

      {phase === 'checking' ? <StatePill state="pending" label="Checking…" /> : null}
      {result ? (
        <StatePill state={result.verdict === 'correct' ? 'correct' : 'incorrect'} />
      ) : null}

      {result?.feedback ? (
        <p className="viewer-graph__feedback" data-feedback="server">
          <InlineContent nodes={result.feedback} />
        </p>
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

/** Minimum viable board box; the styling pass refines it via the class. */
const CANVAS_SIZE = { width: '100%', aspectRatio: '1 / 1', minHeight: '18rem' } as const;

/** Narration text for the live region. Says WHERE the handles are, which the
 * student could read off the grid themselves — never whether it is right. */
function describePoints(
  points: [number, number][],
  parts?: Array<{ points: [number, number][] }>,
): string {
  if (parts) {
    // A system: each line's handles, numbered the way its chip is.
    return parts
      .map((p, i) => `Line ${i + 1}: ${describePoints(p.points)}`)
      .join('. ');
  }
  if (points.length === 0) return '';
  const round = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));
  return points
    .map((p, i) =>
      points.length > 1
        ? `Point ${i + 1}: ${round(p[0])}, ${round(p[1])}`
        : `${round(p[0])}, ${round(p[1])}`,
    )
    .join('. ');
}
