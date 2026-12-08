// =============================================================================
// blocks/NumberLine.tsx — 1-D canvas block (S3, copied from InteractiveGraph)
// -----------------------------------------------------------------------------
// A number line is a one-dimensional graph, so this is the graph exemplar with
// the geometry narrowed: the same lazy kit seam, the same per-mount host, the
// same work-only response, the same server-only verdicts.
//
// The two details that are NOT copy-paste:
//
//  - Positions are 1-D. They ride the shared `graphs` wire category as
//    [value, 0] pairs, so one category carries every canvas block and the
//    server dispatches on the served interaction type it already knows.
//  - `plot_interval` also carries endpoint STYLES (open/closed). Those are
//    part of the student's answer — "2 ≤ x < 7" differs from "2 < x < 7" — so
//    they travel in `domain`, not as loose points.
//
// The per-mount host below is load-bearing, not decoration: React dev-mode
// runs mount → cleanup → mount, the kit clears its container on mount, and a
// SHARED container means the second clear wipes the first board's DOM. Learned
// on InteractiveGraph; see that file's header.
// =============================================================================

import { useContext, useEffect, useRef, useState } from 'react';
import { ColumnShareContext, printedColumnPx } from '../container/layoutStyles.js';
import { KitUnavailable, useKitMountRetry } from './kitMountRetry.js';
import type { NumberLineBlock } from '@activity/schema';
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
import { numberLineSurface, type NumberLineSurfaceHandle } from './kitSurfaces.js';
import { labelFitWidth, renderNumberLineSvg } from '@activity/graph-kit/static-svg';
import { PrintTwin } from './printTwin.js';
import { CANVAS_HOST_STYLE, VISUALLY_HIDDEN } from './canvasChrome.js';
import { useBlockAnswerKey } from '../answer-key/context.js';

export default function NumberLine({
  block,
  mode = 'screen',
}: BlockComponentProps<NumberLineBlock>) {
  const { store } = useViewer();
  const share = useContext(ColumnShareContext);
  // A locked section freezes its board too (see SectionFrozenContext). The ref
  // is for the mount below, whose handle arrives after this render.
  const frozen = useSectionFrozen();
  const frozenRef = useRef(frozen);
  frozenRef.current = frozen;
  const answerMarks = useBlockAnswerKey(block.id)?.numberLineMarks;
  const mountRef = useRef<HTMLDivElement | null>(null);
  const handleRef = useRef<NumberLineSurfaceHandle | null>(null);
  const [narration, setNarration] = useState('');
  const retry = useKitMountRetry();

  const interactionType = block.interaction?.type ?? 'plot_point';
  const phase = useBlockPhase(block.id);
  const result = useItemResult(block.id);
  const solution = useBlockSolution(block.id);
  // Seeded at mount, remounted when the store changes under it (see
  // useFollowStored and InteractiveGraph).
  const follow = useFollowStored(useResponse('graphs', block.id));

  useEffect(() => {
    if (mode === 'print') return;
    const el = mountRef.current;
    if (!el) return;

    let cancelled = false;
    const mount = numberLineSurface();
    const seed = follow.shown.current;
    const host = document.createElement('div');
    host.dataset.graphBoardHost = 'true';
    Object.assign(host.style, CANVAS_HOST_STYLE);
    el.appendChild(host);

    void mount(
      host,
      {
        interactionType,
        config: block.config,
        ...(block.questionShape ? { questionShape: block.questionShape } : {}),
      },
      {
        onChange: (response) => {
          // Tab between handles reports `answered: false`; before anything is
          // stored that is narration, not an answer (see InteractiveGraph).
          if (!response.answered && store.getState().responses.graphs[block.id] === undefined) {
            setNarration(describe(response.values, response.interval));
            return;
          }
          const work: GraphWork = {
            interaction: interactionType,
            // 1-D positions in the shared 2-D wire slot.
            points: response.values.map((v) => [v, 0] as [number, number]),
            ...(response.interval
              ? {
                  domain: {
                    ...(response.interval.min !== undefined
                      ? { minX: response.interval.min }
                      : {}),
                    ...(response.interval.minStyle
                      ? { minStyle: response.interval.minStyle }
                      : {}),
                    ...(response.interval.max !== undefined
                      ? { maxX: response.interval.max }
                      : {}),
                    ...(response.interval.maxStyle
                      ? { maxStyle: response.interval.maxStyle }
                      : {}),
                  },
                }
              : {}),
          };
          follow.noteReported(work);
          store.setGraphWork(block.id, work);
          setNarration(describe(response.values, response.interval));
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
        // The whole saved work, interval styles included (toNumberLineRestore).
        if (seed) handle.restore(seed);
        // After the restore, so a frozen board still shows the saved work.
        if (frozenRef.current) handle.setLocked(true);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        console.error('[viewer] number line failed to mount', {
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
      host.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [block.id, mode, follow.generation, retry.attempt]);

  useEffect(() => {
    handleRef.current?.setLocked(frozen);
  }, [frozen]);

  return (
    <div
      className="viewer-number-line"
      data-block-type="number_line"
      data-block-id={block.id}
      data-interaction={interactionType}
      data-phase={phase}
    >
      {block.prompt ? (
        <p className="viewer-number-line__prompt">
          <InlineContent nodes={block.prompt} />
        </p>
      ) : null}

      {/* Both number-line variants are QUESTIONS (there is no display
          variant), so the printed line is blank for a student: the marks ARE
          the answer. A teacher answer key is the one surface that draws them,
          and it reaches this component through the separate answer channel
          rather than through the block. */}
      <PrintTwin
        svg={renderNumberLineSvg(
          block.config,
          answerMarks ? [...answerMarks] : [],
          block.id,
          // Its labels stay ~7pt however narrow the column (F13): the print
          // cap is 5in (viewer.css).
          { width: labelFitWidth(Math.min(480, printedColumnPx(share))) },
        )}
      />

      <div
        ref={mountRef}
        className="viewer-number-line__canvas"
        style={CANVAS_SIZE}
        data-graph-canvas="true"
        // Named here, NOT a Tab stop: the kit's host inside is the line's one
        // stop (see InteractiveGraph; TODOS → Review C4, item 3, option A).
        {...(mode === 'print' ? {} : { role: 'group' })}
        aria-label="Number line"
      />

      {retry.failed ? <KitUnavailable what="number line" onTryAgain={retry.tryAgain} /> : null}

      {mode === 'screen' ? (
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
        <p className="viewer-number-line__feedback" data-feedback="server">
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

// Definite height (see DataPlot's note); a line is wide and short, not the
// graph's square.
const CANVAS_SIZE = { width: '100%', height: '7rem' } as const;

/** Narration: where the handles sit, and for an interval whether each end is
 * included. Says nothing about correctness. */
function describe(
  values: number[],
  interval?: { min?: number; minStyle?: string; max?: number; maxStyle?: string },
): string {
  if (interval && (interval.min !== undefined || interval.max !== undefined)) {
    const lo =
      interval.min === undefined
        ? 'unbounded'
        : `${interval.min} ${interval.minStyle === 'open' ? 'not included' : 'included'}`;
    const hi =
      interval.max === undefined
        ? 'unbounded'
        : `${interval.max} ${interval.maxStyle === 'open' ? 'not included' : 'included'}`;
    return `From ${lo} to ${hi}`;
  }
  if (values.length === 0) return '';
  return values.length > 1
    ? values.map((v, i) => `Point ${i + 1}: ${v}`).join('. ')
    : `At ${values[0]}`;
}
