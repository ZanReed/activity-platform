// Dev-only harness for the @activity/graph-kit interactive-graph WIDGET
// (mountGraphQuestion). Mounts the widget the same way the published page's
// runtime sidecar will, across a scenario per interaction/family — so the
// draggable handles + keyboard nav + narration + live curve fit + scoring are
// exercisable by hand for every graded family (the 2026-07-10 families pass
// added quadratic/exponential/logarithmic + a quadratic inequality).
// The full renderer→runtime spine is covered by unit tests; this route proves
// the interactive surface JSXGraph draws (which jsdom can't).
// Route: /dev/graph-question (DEV builds only — see App.tsx).
import { useEffect, useRef, useState } from 'react';
import {
  mountGraphQuestion,
  mountGraphSystemQuestion,
  mountGraphFunctionSystemQuestion,
  mountGraphDisplay,
  type GraphQuestionHandle,
  type GraphResponseData,
  type GraphQuestionConfig,
} from '@activity/graph-kit/graph-question';

interface Scenario {
  label: string;
  interactionType: GraphQuestionConfig['interactionType'] | 'display';
  answerKey: unknown;
  /** Handle positions that satisfy the key — the "Restore to answer" seed. */
  restorePoints: [number, number][];
  /** For the system scenario: the correct N-boundary answer to restore. */
  restoreExtras?: Parameters<GraphQuestionHandle['restore']>[1];
  hint: string;
  /** Static display figure: mounts mountGraphDisplay with these instead. */
  displayDrawables?: unknown[];
  /** Extra mount-config fields (transform_curve: startModel/requireEquation). */
  extraConfig?: Record<string, unknown>;
}

const SCENARIOS: Record<string, Scenario> = {
  point: {
    label: 'Plot a point (3, 4)',
    interactionType: 'plot_point',
    answerKey: { correctPoints: [[3, 4]], tolerance: 0.1 },
    restorePoints: [[3, 4]],
    hint: 'Drag the handle to (3, 4).',
  },
  'point-two': {
    label: 'Plot two points (consume-once)',
    interactionType: 'plot_point',
    answerKey: { correctPoints: [[3, 4], [-3, -2]], tolerance: 0.1 },
    restorePoints: [[3, 4], [-3, -2]],
    hint: 'Plot BOTH (3, 4) and (−3, −2); Tab cycles handles.',
  },
  linear: {
    label: 'Plot a function — linear y = 2x + 3',
    interactionType: 'plot_function',
    answerKey: {
      models: [{ family: 'linear', slope: 2, intercept: 3, slopeTolerance: 0.2, interceptTolerance: 0.2 }],
    },
    restorePoints: [[0, 3], [1, 5]],
    hint: 'Two handles; the fitted line follows them.',
  },
  quadratic: {
    label: 'Plot a function — quadratic y = x² − 4',
    interactionType: 'plot_function',
    answerKey: {
      models: [{ family: 'quadratic', a: 1, b: 0, c: -4, aTolerance: 0.2, bTolerance: 0.2, cTolerance: 0.2 }],
    },
    restorePoints: [[0, -4], [1, -3], [-2, 0]],
    hint: 'THREE handles; the fitted parabola follows them.',
  },
  cubic: {
    label: 'Plot a function — cubic y = x³ − 3x',
    interactionType: 'plot_function',
    answerKey: {
      models: [{ family: 'cubic', a: 1, b: 0, c: -3, d: 0, aTolerance: 0.2, bTolerance: 0.2, cTolerance: 0.2, dTolerance: 0.2 }],
    },
    restorePoints: [[-1, 2], [0, 0], [1, -2], [2, 2]],
    hint: 'FOUR handles; the fitted cubic follows them.',
  },
  quartic: {
    label: 'Plot a function — quartic y = x⁴ − 5x² + 4',
    interactionType: 'plot_function',
    answerKey: {
      models: [{ family: 'quartic', a: 1, b: 0, c: -5, d: 0, e: 4, aTolerance: 0.2, bTolerance: 0.2, cTolerance: 0.2, dTolerance: 0.2, eTolerance: 0.2 }],
    },
    restorePoints: [[-2, 0], [-1, 0], [0, 4], [1, 0], [2, 0]],
    hint: 'FIVE handles; the fitted quartic follows them.',
  },
  absolute: {
    label: 'Plot a function — absolute y = |x − 2| + 1',
    interactionType: 'plot_function',
    answerKey: {
      models: [{ family: 'absolute', a: 1, h: 2, k: 1, aTolerance: 0.2, hTolerance: 0.2, kTolerance: 0.2 }],
    },
    restorePoints: [[0, 3], [2, 1], [4, 3]],
    hint: 'THREE handles; seeds form a V (collinear points fit no |x|).',
  },
  sqrt: {
    label: 'Plot a function — square root y = 2√(x − 1)',
    interactionType: 'plot_function',
    answerKey: {
      models: [{ family: 'sqrt', a: 2, h: 1, k: 0, aTolerance: 0.2, hTolerance: 0.2, kTolerance: 0.2 }],
    },
    restorePoints: [[1, 0], [2, 2], [5, 4]],
    hint: 'THREE handles; the curve exists only for x ≥ h.',
  },
  transform: {
    label: 'Transform a curve — x² → (x − 2)² + 1, typed equation required',
    interactionType: 'transform_curve',
    answerKey: {
      models: [{ family: 'quadratic', a: 1, b: -4, c: 5, aTolerance: 0.2, bTolerance: 0.4, cTolerance: 0.4 }],
    },
    extraConfig: {
      startModel: { family: 'quadratic', a: 1, b: 0, c: 0, aTolerance: 0.2, bTolerance: 0.4, cTolerance: 0.4 },
      requireEquation: true,
    },
    restorePoints: [[0, 5], [2, 1], [4, 5]],
    hint: 'Dashed parent shows; drag the handles onto (x−2)²+1 AND type the equation (y = (x-2)^2+1). The dotted green curve previews what you typed. Correct needs BOTH.',
  },
  transformDrag: {
    label: 'Transform a curve — |x| → |x + 3| − 2, drag only',
    interactionType: 'transform_curve',
    answerKey: {
      models: [{ family: 'absolute', a: 1, h: -3, k: -2, aTolerance: 0.2, hTolerance: 0.2, kTolerance: 0.2 }],
    },
    extraConfig: {
      startModel: { family: 'absolute', a: 1, h: 0, k: 0, aTolerance: 0.2, hTolerance: 0.2, kTolerance: 0.2 },
      requireEquation: false,
    },
    restorePoints: [[-5, 0], [-3, -2], [-1, 0]],
    hint: 'requireEquation:false — no equation field; the drag alone decides.',
  },
  exponential: {
    label: 'Plot a function — exponential y = 2ˣ',
    interactionType: 'plot_function',
    answerKey: {
      models: [{ family: 'exponential', a: 1, b: 2, aTolerance: 0.2, bTolerance: 0.2 }],
    },
    restorePoints: [[0, 1], [2, 4]],
    hint: 'Handles seed at POSITIVE y (y ≤ 0 cannot define an exponential — drag one to the axis and the curve vanishes).',
  },
  logarithmic: {
    label: 'Plot a function — logarithmic y = ln(x)',
    interactionType: 'plot_function',
    answerKey: {
      models: [{ family: 'logarithmic', a: 0, b: 1, aTolerance: 0.2, bTolerance: 0.2 }],
    },
    restorePoints: [[1, 0], [7.39, 2]],
    hint: 'Handles seed at POSITIVE x (x ≤ 0 cannot define a logarithm).',
  },
  display: {
    label: 'Static display — arrows, dots, domains',
    interactionType: 'display',
    answerKey: null,
    restorePoints: [],
    hint: 'Continuation arrows at window exits; dots at domain bounds; one curve with arrows off.',
    displayDrawables: [
      // Unbounded line: exits top/bottom → arrows at both exits.
      { kind: 'curve', model: { family: 'linear', slope: 2, intercept: 3 } },
      // y = x² − 4 for x ≥ 0: closed dot at (0, −4), arrow on the rising end.
      {
        kind: 'curve',
        model: { family: 'quadratic', a: 1, b: 0, c: -4 },
        domain: { min: 0, minStyle: 'closed' },
      },
      // Segment −5→−8: dots both ends, never arrows.
      { kind: 'segment', from: [-8, 2], to: [-4, 6], endpoints: ['open', 'closed'] },
      // Ray: open dot at start, arrowhead at the window exit.
      { kind: 'ray', from: [-6, -3], through: [-8, -6], fromStyle: 'open' },
      // Dashed line with arrows OFF — the authored toggle.
      { kind: 'curve', model: { family: 'linear', slope: -0.4, intercept: 8 }, style: 'dashed', arrows: false },
    ],
  },
  // Y7 T3 (ER-5): every geometry mark kind on the JSXGraph DISPLAY board,
  // placed by the same figure-marks.ts as the static engine. The only
  // surfaces that mount this board are this route and the editor's preview
  // (the student viewer draws display graphs statically), so the browser proof
  // that the board's cases DRAW lives here.
  marks: {
    label: 'Static display — Y7 geometry marks on the board',
    interactionType: 'display',
    answerKey: null,
    restorePoints: [],
    hint: 'Triangle with an angle arc + 68°, two ticks, a chevron, "8 cm", free text "base", a dashed height.',
    displayDrawables: [
      { kind: 'polygon', vertices: [[-4, -3], [4, -3], [-2, 3]], filled: false, color: 'teal' },
      { kind: 'angle_mark', at: [-4, -3], from: [4, -3], to: [-2, 3], label: '68°' },
      { kind: 'tick_mark', from: [4, -3], to: [-2, 3], count: 2 },
      { kind: 'parallel_mark', from: [-4, -3], to: [4, -3], count: 1 },
      { kind: 'side_label', from: [-4, -3], to: [4, -3], text: '8 cm' },
      { kind: 'text', at: [3, 3], text: 'base' },
      { kind: 'segment', from: [-2, 3], to: [-2, -3], style: 'dashed' },
    ],
  },
  'sin-expression': {
    label: 'Static display — sin(3x) expression continuation arrows',
    interactionType: 'display',
    answerKey: null,
    restorePoints: [],
    hint: 'A freeform sin(3x) expression curve with continuation arrows at both window edges — the arrowheads must follow the steep local tangent where the curve exits (regression: they used to point nearly flat).',
    displayDrawables: [
      { kind: 'expression', expression: 'sin(3x)' },
    ],
  },
  'bounded-quad': {
    label: 'Bounded curve — y = x² − 4 for −2 ≤ x ≤ 3',
    interactionType: 'plot_function',
    answerKey: {
      models: [{ family: 'quadratic', a: 1, b: 0, c: -4, aTolerance: 0.2, bTolerance: 0.2, cTolerance: 0.2 }],
      domains: [{ min: -2, minStyle: 'closed', max: 3, maxStyle: 'closed' }],
    },
    restorePoints: [[-2, 0], [1, -3], [3, 5]],
    hint: 'THREE handles: the two OUTER ones (x = −2, x = 3) are the endpoints — hollow/filled via the Start/End pills — and the middle shapes the curve. The arc CLIPS between the outer handles.',
  },
  'bounded-linear': {
    label: 'Bounded curve — y = 2x + 3 for 0 ≤ x ≤ 4',
    interactionType: 'plot_function',
    answerKey: {
      models: [{ family: 'linear', slope: 2, intercept: 3, slopeTolerance: 0.2, interceptTolerance: 0.2 }],
      domains: [{ min: 0, minStyle: 'closed', max: 4, maxStyle: 'closed' }],
    },
    restorePoints: [[0, 3], [4, 11]],
    hint: 'TWO handles, both endpoints (x = 0, x = 4) — the segment-equivalent: the two ends define the line AND the bound.',
  },
  'quad-inequality': {
    label: 'Graph an inequality — y > x² − 4',
    interactionType: 'graph_inequality',
    answerKey: {
      inequalities: [{
        boundary: { family: 'quadratic', a: 1, b: 0, c: -4, aTolerance: 0.2, bTolerance: 0.2, cTolerance: 0.2 },
        strict: true,
        shadeSide: 'above',
      }],
    },
    restorePoints: [[0, -4], [1, -3], [-2, 0]],
    hint: 'Place the parabola boundary, toggle dotted (strict), click/pick the side above it.',
  },
  system: {
    label: 'System of inequalities — y ≥ 2x+1 (above) AND y < −x (below)',
    interactionType: 'graph_inequality',
    answerKey: {
      inequalities: [
        { boundary: { family: 'linear', slope: 2, intercept: 1, slopeTolerance: 0.3, interceptTolerance: 0.3 }, strict: false, shadeSide: 'above' },
        { boundary: { family: 'linear', slope: -1, intercept: 0, slopeTolerance: 0.3, interceptTolerance: 0.3 }, strict: true, shadeSide: 'below' },
      ],
    },
    restorePoints: [],
    restoreExtras: {
      parts: [
        { points: [[0, 1], [1, 3]], strict: false, side: 'above' },
        { points: [[0, 0], [1, -1]], strict: true, side: 'below' },
      ],
    },
    hint: 'TWO boundaries (violet + blue). Drag each onto its line, pick Solid/Dotted + a shade side per row; the overlap darkens = the solution region. "Restore to answer" fills the correct system — expect correct:true.',
  },
  'function-system': {
    label: 'System of functions — y = 2x+1 AND y = x² − 4',
    interactionType: 'plot_function',
    answerKey: {
      models: [
        { family: 'linear', slope: 2, intercept: 1, slopeTolerance: 0.3, interceptTolerance: 0.3 },
        { family: 'quadratic', a: 1, b: 0, c: -4, aTolerance: 0.3, bTolerance: 0.3, cTolerance: 0.3 },
      ],
    },
    restorePoints: [],
    restoreExtras: {
      curveParts: [
        { points: [[0, 1], [1, 3]] },
        { points: [[0, -4], [1, -3], [-2, 0]] },
      ],
    },
    hint: 'TWO curves (violet line, 2 handles + blue parabola, 3 handles). Drag each onto its curve — no shade/side controls. "Restore to answer" fills the correct system — expect correct:true.',
  },
};

export default function DevGraphQuestion() {
  const mountRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<GraphQuestionHandle | null>(null);
  const [resp, setResp] = useState<GraphResponseData | null>(null);
  const [narration, setNarration] = useState('');
  const [checked, setChecked] = useState<GraphResponseData | null>(null);
  const [locked, setLocked] = useState(false);
  // `?scenario=<key>` deep-links one scenario (the e2e proof of T3 uses it).
  const [scenarioKey, setScenarioKey] = useState<keyof typeof SCENARIOS>(() => {
    const q = new URLSearchParams(window.location.search).get('scenario');
    return q && q in SCENARIOS ? (q as keyof typeof SCENARIOS) : 'point';
  });

  const scenario = SCENARIOS[scenarioKey]!;

  useEffect(() => {
    const host = mountRef.current;
    if (!host) return;
    // A fresh inner container per effect run so React StrictMode's double-invoke
    // (mount → cleanup → mount) can't race two async JSXGraph boards onto the
    // same node. The published-page runtime mounts once and needs none of this.
    const el = document.createElement('div');
    el.style.cssText = 'position:absolute;inset:0;';
    host.appendChild(el);
    let handle: GraphQuestionHandle | null = null;
    let disposed = false;
    setChecked(null);
    if (scenario.displayDrawables) {
      let displayHandle: { destroy(): void } | null = null;
      void mountGraphDisplay(el, {
        axisConfig: {
          xMin: -10, xMax: 10, yMin: -10, yMax: 10,
          xGridStep: 1, yGridStep: 1, showGrid: true, snapToGrid: true,
        },
        drawables: scenario.displayDrawables,
      }).then((h) => {
        if (disposed) { h.destroy(); return; }
        displayHandle = h;
      });
      setResp(null);
      setNarration('');
      return () => {
        disposed = true;
        displayHandle?.destroy();
        el.remove();
      };
    }
    // A display scenario always carries drawables and returned above.
    const interactionType = scenario.interactionType;
    if (interactionType === 'display') return;
    // Route a multi-object key to the matching SYSTEM widget by array length
    // (the viewer decides the same way from the part count: kitSurfaces.ts
    // isSystem).
    const ineqs = (scenario.answerKey as { inequalities?: unknown } | null)?.inequalities;
    const fnModels = (scenario.answerKey as { models?: unknown } | null)?.models;
    const mountFn =
      scenario.interactionType === 'graph_inequality' && Array.isArray(ineqs) && ineqs.length > 1
        ? mountGraphSystemQuestion
        : scenario.interactionType === 'plot_function' && Array.isArray(fnModels) && fnModels.length > 1
          ? mountGraphFunctionSystemQuestion
          : mountGraphQuestion;
    void mountFn(
      el,
      {
        interactionType,
        axisConfig: {
          xMin: -10, xMax: 10, yMin: -10, yMax: 10,
          xGridStep: 1, yGridStep: 1, showGrid: true, snapToGrid: true,
        },
        answerKey: scenario.answerKey,
        ...scenario.extraConfig,
      },
      {
        onChange: (r) => {
          setResp(r);
          setNarration(
            r.parts
              ? r.parts
                  .map(
                    (p, i) =>
                      `#${i + 1} [${p.side}, ${p.strict ? 'dashed' : 'solid'}] ${p.points
                        .map((pt) => `(${pt[0]}, ${pt[1]})`)
                        .join(' ')}`,
                  )
                  .join('   ')
              : r.curveParts
                ? r.curveParts
                    .map(
                      (p, i) =>
                        `curve ${i + 1}: ${p.points.map((pt) => `(${pt[0]}, ${pt[1]})`).join(' ')}`,
                    )
                    .join('   ')
                : r.studentPoints.map((p, i) => `#${i + 1} (${p[0]}, ${p[1]})`).join('  '),
          );
        },
      },
    ).then((h) => {
      if (disposed) { h.destroy(); return; }
      handle = h;
      handleRef.current = h;
      setResp(h.getResponse());
        }).catch((err: unknown) => {
      // The kit rejects (HostDetachedError) when this effect was cleaned up
      // before the board loaded (StrictMode's dev double-mount); only a
      // failure while still mounted is real.
      if (!disposed) throw err;
    });
    return () => {
      disposed = true;
      handle?.destroy();
      el.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenarioKey]);

  return (
    <div style={{ padding: '2rem', fontFamily: 'system-ui, sans-serif' }}>
      <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>
        Interactive graph question — dev harness
      </h1>
      <label style={{ display: 'block', margin: '0.5rem 0', color: 'var(--color-muted)' }}>
        Scenario:{' '}
        <select
          value={scenarioKey}
          onChange={(e) => setScenarioKey(e.target.value as keyof typeof SCENARIOS)}
        >
          {Object.entries(SCENARIOS).map(([key, s]) => (
            <option key={key} value={key}>{s.label}</option>
          ))}
        </select>
      </label>
      <p style={{ color: 'var(--color-muted)', marginTop: '0.25rem' }}>{scenario.hint}</p>

      {/* Host is a sized container only; the inner board element (created in
          the effect) owns role=application + tabindex + the keyboard handler.
          Setting them here too would shadow the real focusable surface. */}
      <div
        ref={mountRef}
        data-graph-canvas="dev"
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: '28rem',
          aspectRatio: '1 / 1',
          border: '1px solid var(--color-line-strong)',
          borderRadius: 6,
          background: 'var(--color-canvas)',
          touchAction: 'none',
          marginTop: '1rem',
        }}
      />

      <div style={{ marginTop: '1rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
        <button
          type="button"
          onClick={() => {
            const r = handleRef.current?.getResponse() ?? null;
            setChecked(r);
          }}
        >
          Check
        </button>
        <button
          type="button"
          onClick={() => {
            const next = !locked;
            setLocked(next);
            handleRef.current?.setLocked(next);
          }}
        >
          {locked ? 'Unlock' : 'Lock'}
        </button>
        <button
          type="button"
          onClick={() => handleRef.current?.restore(scenario.restorePoints, scenario.restoreExtras)}
        >
          Restore to answer
        </button>
      </div>

      <pre data-testid="state" style={{ marginTop: '1rem', color: 'var(--color-ink)' }}>
        {JSON.stringify({ narration, resp, checked }, null, 2)}
      </pre>
    </div>
  );
}
