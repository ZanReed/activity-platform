// =============================================================================
// blocks/DataPlot.tsx — statistics-chart canvas block (S3)
// -----------------------------------------------------------------------------
// The third canvas block, same skeleton as InteractiveGraph and NumberLine.
// What makes it worth reading separately is the ONE way it differs from every
// other graded block in the system:
//
//   ITS ANSWER IS DERIVABLE FROM WHAT THE STUDENT IS SERVED. The correct
//   dotplot / histogram / boxplot is COMPUTED from `data`, and the student
//   must receive `data` to plot it at all. There is no separately-authored key
//   to strip, which is why the registry documents `data` as
//   `derivableFromServed` rather than pretending it is a secret.
//
// That does not make the client the grader. The kit still computes a `correct`
// locally (it can — it has the data), and the surface DROPS it: under Q2B the
// only verdict a student ever sees comes from the check RPC. Keeping that rule
// even where the client could legitimately grade is what stops "the client
// scores this one block" from becoming a precedent.
//
// The `display` variant renders a static chart and takes no input.
// =============================================================================

import { useContext, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ColumnShareContext, printedColumnPx } from '../container/layoutStyles.js';
import { KitUnavailable, useKitMountRetry } from './kitMountRetry.js';
import type { DataPlotBlock } from '@activity/schema';
import { InlineContent } from '../inline/InlineContent.js';
import {
  useBlockPhase,
  useBlockSolution,
  useItemResult,
  useSectionFrozen,
  useResponse,
  useViewer,
} from '../container/context.js';
import type { GraphWork } from '../check/wire.js';
import { useFollowStored } from './useFollowStored.js';
import type { BlockComponentProps } from '../registry/types.js';
import { StatePill } from './StatePill.js';
import { dataPlotSurface, type DataPlotSurfaceHandle } from './kitSurfaces.js';
import { labelFitWidth, renderDataPlotSvg } from '@activity/graph-kit/static-svg';
import { PrintTwin } from './printTwin.js';
import { CANVAS_HOST_STYLE, VISUALLY_HIDDEN } from './canvasChrome.js';
import { useBlockAnswerKey } from '../answer-key/context.js';

/** The chart a build-the-chart question is asking the student to produce. Only
 * consulted for the answer key: a student's frame is empty, so its chart type
 * never mattered before, but a key drawn as the wrong chart type is worse than
 * no key at all. */
function chartForBuild(
  interaction: 'build_dotplot' | 'build_histogram' | 'build_boxplot',
): 'dotplot' | 'histogram' | 'boxplot' {
  if (interaction === 'build_histogram') return 'histogram';
  if (interaction === 'build_boxplot') return 'boxplot';
  return 'dotplot';
}

export default function DataPlot({
  block,
  mode = 'screen',
}: BlockComponentProps<DataPlotBlock>) {
  const { store } = useViewer();
  const share = useContext(ColumnShareContext);
  // A locked section freezes its board too (see SectionFrozenContext). The ref
  // is for the mount below, whose handle arrives after this render.
  const frozen = useSectionFrozen();
  const frozenRef = useRef(frozen);
  frozenRef.current = frozen;
  const answerValues = useBlockAnswerKey(block.id)?.dataPlotValues;
  const mountRef = useRef<HTMLDivElement | null>(null);
  const handleRef = useRef<DataPlotSurfaceHandle | null>(null);
  const [narration, setNarration] = useState('');
  const retry = useKitMountRetry();

  const interactionType = block.interaction?.type ?? 'build_dotplot';
  const isDisplay = interactionType === 'display';
  const phase = useBlockPhase(block.id);
  const result = useItemResult(block.id);
  const solution = useBlockSolution(block.id);
  // Seeded at mount, remounted when the store changes under it (see
  // useFollowStored and InteractiveGraph).
  const follow = useFollowStored(useResponse('graphs', block.id));

  useEffect(() => {
    if (isDisplay || mode === 'print') return;
    const el = mountRef.current;
    if (!el) return;

    let cancelled = false;
    const mount = dataPlotSurface();
    const seed = follow.shown.current;
    // Per-mount host: see InteractiveGraph's header (StrictMode double-mount).
    const host = document.createElement('div');
    host.dataset.graphBoardHost = 'true';
    Object.assign(host.style, CANVAS_HOST_STYLE);
    el.appendChild(host);

    void mount(
      host,
      {
        interactionType,
        data: block.data,
        config: block.config,
      },
      {
        onChange: (response) => {
          // Moving the keyboard cursor between bins or handles is reported
          // too, with `answered: false`. Storing that would put the board's
          // default positions on the wire as if they were an answer, and the
          // grader would mark a student wrong for tabbing past the chart.
          if (!response.answered) {
            setNarration(describe(interactionType, response.values));
            return;
          }
          const work: GraphWork = {
            interaction: interactionType,
            // Chart values in the shared canvas wire slot: dot values, bin
            // heights, or the five-number summary, depending on the chart.
            points: response.values.map((v, i) => [i, v] as [number, number]),
          };
          follow.noteReported(work);
          store.setGraphWork(block.id, work);
          setNarration(describe(interactionType, response.values));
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
        if (seed?.points.length) {
          handle.restore(seed.points.map(([, v]) => v));
        }
        // After the restore, so a frozen board still shows the saved work.
        if (frozenRef.current) handle.setLocked(true);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        console.error('[viewer] data plot failed to mount', {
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
  }, [block.id, isDisplay, mode, follow.generation, retry.attempt]);

  useEffect(() => {
    handleRef.current?.setLocked(frozen);
  }, [frozen]);

  return (
    <div
      className="viewer-data-plot"
      data-block-type="data_plot"
      data-block-id={block.id}
      data-interaction={interactionType}
      data-phase={phase}
    >
      {block.prompt ? (
        <p className="viewer-data-plot__prompt">
          <InlineContent nodes={block.prompt} />
        </p>
      ) : null}

      {/* THE DATASET, AS TEXT, for a build-the-chart question. Plotting `data`
          IS the question, and nothing else on the block shows it: the board
          and the print twin both start empty (the twin must — a drawn chart
          would print the answer). Without this line the question is
          unanswerable on screen AND on paper; the stress-test worksheet
          printed three bare axes (2026-11-20). Plain ink text, so it survives
          a greyscale photocopy. It is never a leak: `data` is served
          (`derivableFromServed`), and for a seeded dataset sanitize has
          already spliced this student's own drawn sample over the literal. */}
      {!isDisplay && block.data.length > 0 ? (
        <p className="viewer-data-plot__prompt" data-plot-values="true">
          Data: {block.data.map(formatDatum).join(', ')}
        </p>
      ) : null}

      {/* A display chart prints the data it exists to show; a build-the-chart
          question prints an EMPTY frame, because plotting the data is the
          task. Narrowed on the interaction so the type system holds that
          apart rather than a boolean.
          A teacher answer key is the third case: the chart the question is
          asking for, drawn from the dataset, in the chart type that question
          builds — reaching this component through the answer channel. */}
      <PrintTwin
        svg={renderDataPlotSvg(
          block.config,
          block.interaction?.type === 'display'
            ? block.interaction.chart
            : chartForBuild(block.interaction?.type ?? 'build_dotplot'),
          block.interaction?.type === 'display'
            ? block.data
            : answerValues
              ? [...answerValues]
              : [],
          block.id,
          // Its labels stay ~7pt however narrow the column (F13): the print
          // cap is 3.5in (viewer.css).
          { width: labelFitWidth(Math.min(336, printedColumnPx(share))) },
        )}
      />

      <div
        ref={mountRef}
        className="viewer-data-plot__canvas"
        style={CANVAS_SIZE}
        data-graph-canvas="true"
        {...(isDisplay || mode === 'print'
          ? // role=img from FIRST PAINT — see InteractiveGraph: aria-label on
            // a role-less div is axe's aria-prohibited-attr.
            { role: 'img' }
          : { tabIndex: 0, role: 'application', onKeyDown: forwardKeyToBoard })}
        aria-label={isDisplay ? 'Chart' : 'Interactive chart'}
      />

      {retry.failed ? <KitUnavailable what="chart" onTryAgain={retry.tryAgain} /> : null}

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
        <p className="viewer-data-plot__feedback" data-feedback="server">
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

// A DEFINITE height, not a minimum: the host is height:100%, which resolves
// against auto if the parent only has a min — and the kit then falls back to
// its own (very tall) default. Caught in /dev/viewer, where the dotplot filled
// the viewport.
/**
 * Hand a key pressed on the chart to its board.
 *
 * The chart's tab stop is this block's wrapper; the kit listens for keys on
 * the element it mounted into, which since the per-mount host (2026-07-31) is
 * a CHILD of the wrapper. A key event travels up from the focused element,
 * never down, so no key ever reached the board: a dot plot, histogram or box
 * plot could not be answered from the keyboard at all. Nothing saw it, because
 * the unit tests dispatch their keys on the host directly. Found 2026-11-28 by
 * the first browser spec to press a key on a real chart (review C4;
 * e2e/student/canvas-data-plot.e2e.ts pins it).
 *
 * The copy does not bubble, so it cannot come back here; and when the board
 * handles the key (it calls preventDefault), the original is cancelled too, so
 * an arrow key moves the cursor without also scrolling the page.
 */
function forwardKeyToBoard(event: KeyboardEvent<HTMLDivElement>): void {
  if (event.target !== event.currentTarget) return;
  // A modified key is the browser's or the system's (Cmd/Ctrl +/- zooms, Alt+Arrow navigates), never the board's.
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const host = event.currentTarget.querySelector('[data-graph-board-host]');
  if (!host) return;
  const copy = new window.KeyboardEvent('keydown', {
    key: event.key,
    code: event.code,
    shiftKey: event.shiftKey,
    altKey: event.altKey,
    ctrlKey: event.ctrlKey,
    metaKey: event.metaKey,
    cancelable: true,
  });
  if (!host.dispatchEvent(copy)) event.preventDefault();
}

const CANVAS_SIZE = { width: '100%', height: '18rem' } as const;

/** A data value as a student reads it: no float noise (0.1 + 0.2 drawn by a
 * seeded sample prints as 0.3, not 0.30000000000000004). */
function formatDatum(v: number): string {
  return Number.isInteger(v) ? String(v) : String(Math.round(v * 1e6) / 1e6);
}

/** Narration names what the student built, in the chart's own vocabulary. */
function describe(interactionType: string, values: number[]): string {
  if (values.length === 0) return '';
  if (interactionType === 'build_boxplot') {
    const [min, q1, median, q3, max] = values;
    return `Minimum ${min}, lower quartile ${q1}, median ${median}, upper quartile ${q3}, maximum ${max}`;
  }
  if (interactionType === 'build_histogram') {
    return values.map((v, i) => `Bin ${i + 1}: ${v}`).join('. ');
  }
  return `${values.length} value${values.length === 1 ? '' : 's'} plotted`;
}
