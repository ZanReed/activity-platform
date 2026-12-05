// @vitest-environment jsdom
// =============================================================================
// data-plot-touch.test.ts — a finger acts on LIFT, a mouse on press (review C4,
// author ruling 2026-12-05)
// -----------------------------------------------------------------------------
// The three data-plot boards used to act on `pointerdown`, so a finger
// scrolling the page over one changed the answer. These rows pin the ruled
// behaviour at the board itself; e2e/touch/canvas-touch.e2e.ts proves it with
// real gestures in a browser.
//
// jsdom has no SVG geometry, so it is stubbed to the identity: a pointer's
// client coordinates ARE viewBox coordinates here (500 × 200, axis at y=168).
// =============================================================================

import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  DATA_PLOT_TOUCH_ACTION,
  TAP_SLOP_PX,
  createBoxplotBoard,
  createDataPlotBoard,
  createHistogramBoard,
} from '../src/data-plot-board.js';

const CONFIG = { min: 0, max: 10, tickStep: 1, minorTicksPerStep: 0 };

beforeAll(() => {
  const proto = (window as unknown as { SVGSVGElement: { prototype: Record<string, unknown> } }).SVGSVGElement.prototype;
  proto.createSVGPoint = function () {
    return {
      x: 0,
      y: 0,
      matrixTransform(this: { x: number; y: number }) {
        return { x: this.x, y: this.y };
      },
    };
  };
  proto.getScreenCTM = () => ({ inverse: () => ({}) });
});

let container: HTMLElement;
afterEach(() => container?.remove());

function mount(): { container: HTMLElement; svg: SVGSVGElement } {
  container = document.createElement('div');
  container.tabIndex = 0;
  document.body.append(container);
  return { container, get svg() { return container.querySelector('svg') as SVGSVGElement; } };
}

/** Viewbox x of a value on the 0–10 axis (MARGIN 28, WIDTH 500). */
const xOf = (v: number): number => 28 + (v / 10) * (500 - 56);

type Kind = 'touch' | 'mouse' | 'pen';
function fire(target: EventTarget, type: string, x: number, y: number, pointerType: Kind, pointerId = 1): void {
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerType, pointerId }),
  );
}
const down = (svg: SVGSVGElement, x: number, y: number, kind: Kind) => fire(svg, 'pointerdown', x, y, kind);
const move = (x: number, y: number, kind: Kind) => fire(window, 'pointermove', x, y, kind);
const up = (x: number, y: number, kind: Kind) => fire(window, 'pointerup', x, y, kind);
const cancel = (x: number, y: number) => fire(window, 'pointercancel', x, y, 'touch');

describe('dot plot', () => {
  it('lets vertical touch movement scroll the page', () => {
    const m = mount();
    createDataPlotBoard(m.container, CONFIG);
    expect(m.svg.style.touchAction).toBe(DATA_PLOT_TOUCH_ACTION);
    expect(DATA_PLOT_TOUCH_ACTION).toBe('pan-y');
  });

  it('a finger adds nothing on landing, and a dot when it lifts in place (a tap)', () => {
    const m = mount();
    const b = createDataPlotBoard(m.container, CONFIG);
    down(m.svg, xOf(4), 150, 'touch');
    expect(b.getValues()).toEqual([]);
    up(xOf(4) + 2, 151, 'touch');
    expect(b.getValues()).toEqual([4]);
  });

  it('a finger that moves past the slop (a scroll) adds nothing', () => {
    const m = mount();
    const b = createDataPlotBoard(m.container, CONFIG);
    down(m.svg, xOf(4), 150, 'touch');
    move(xOf(4), 150 - (TAP_SLOP_PX + 30), 'touch');
    up(xOf(4), 150, 'touch'); // even back where it started
    expect(b.getValues()).toEqual([]);
  });

  it('a touch the browser cancels (it became a scroll) adds nothing', () => {
    const m = mount();
    const b = createDataPlotBoard(m.container, CONFIG);
    down(m.svg, xOf(4), 150, 'touch');
    cancel(xOf(4), 150);
    up(xOf(4), 150, 'touch');
    expect(b.getValues()).toEqual([]);
  });

  it('a finger that lifts far from where it landed, with no move between, is not a tap', () => {
    const m = mount();
    const b = createDataPlotBoard(m.container, CONFIG);
    down(m.svg, xOf(4), 150, 'touch');
    up(xOf(4), 150 - 30, 'touch');
    expect(b.getValues()).toEqual([]);
  });

  it('a mouse still adds on PRESS, and so does a pen', () => {
    const m = mount();
    const b = createDataPlotBoard(m.container, CONFIG);
    down(m.svg, xOf(3), 150, 'mouse');
    expect(b.getValues()).toEqual([3]);
    down(m.svg, xOf(7), 150, 'pen');
    expect(b.getValues()).toEqual([3, 7]);
  });

  it('the keyboard is unchanged: Enter adds at the cursor', () => {
    const m = mount();
    const b = createDataPlotBoard(m.container, CONFIG);
    m.container.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(b.getValues()).toHaveLength(1);
  });

  it('a locked board ignores a tap', () => {
    const m = mount();
    const b = createDataPlotBoard(m.container, CONFIG);
    down(m.svg, xOf(4), 150, 'touch');
    b.setInteractive(false);
    up(xOf(4), 150, 'touch');
    expect(b.getValues()).toEqual([]);
  });
});

describe('histogram', () => {
  it('a tap sets the bar at the tapped height; a scroll sets nothing', () => {
    const m = mount();
    const b = createHistogramBoard(m.container, CONFIG, [1, 1, 2]);
    expect(m.svg.style.touchAction).toBe('pan-y');
    down(m.svg, xOf(1.5), 100, 'touch');
    move(xOf(1.5), 40, 'touch');
    up(xOf(1.5), 100, 'touch');
    expect(b.getBins().every((f) => f === 0)).toBe(true);

    down(m.svg, xOf(1.5), 100, 'touch');
    expect(b.getBins().every((f) => f === 0)).toBe(true);
    up(xOf(1.5), 100, 'touch');
    expect(b.getBins()[1]).toBeGreaterThan(0);
  });

  it('a mouse still sets the bar on press', () => {
    const m = mount();
    const b = createHistogramBoard(m.container, CONFIG, [1, 1, 2]);
    down(m.svg, xOf(1.5), 100, 'mouse');
    expect(b.getBins()[1]).toBeGreaterThan(0);
  });
});

describe('box plot', () => {
  const CY = Math.round((18 + 168) / 2);

  it('a finger landing ON a handle drags it sideways', () => {
    const m = mount();
    const b = createBoxplotBoard(m.container, { ...CONFIG, snapToTick: true });
    const median = b.getFive().median; // 5
    down(m.svg, xOf(median), CY, 'touch');
    fire(m.svg, 'pointermove', xOf(6), CY, 'touch');
    up(xOf(6), CY, 'touch');
    expect(b.getFive().median).toBe(6);
  });

  it('a finger landing OFF every handle moves nothing while it moves, so a scroll changes nothing', () => {
    const m = mount();
    const b = createBoxplotBoard(m.container, { ...CONFIG, snapToTick: true });
    const before = b.getFive();
    down(m.svg, xOf(6), CY + 60, 'touch');
    fire(m.svg, 'pointermove', xOf(6), CY - 40, 'touch');
    move(xOf(6), CY - 40, 'touch');
    up(xOf(6), CY - 40, 'touch');
    expect(b.getFive()).toEqual(before);
  });

  it('a tap off the handles moves the nearest one there, on lift', () => {
    const m = mount();
    const b = createBoxplotBoard(m.container, { ...CONFIG, snapToTick: true });
    const before = b.getFive();
    down(m.svg, xOf(6), CY + 60, 'touch');
    expect(b.getFive()).toEqual(before);
    up(xOf(6), CY + 60, 'touch');
    expect(b.getFive().median).toBe(6);
  });

  it('a mouse still moves the nearest handle on press, and drags it', () => {
    const m = mount();
    const b = createBoxplotBoard(m.container, { ...CONFIG, snapToTick: true });
    down(m.svg, xOf(6), CY + 60, 'mouse');
    expect(b.getFive().median).toBe(6);
    fire(m.svg, 'pointermove', xOf(7), CY + 60, 'mouse');
    expect(b.getFive().median).toBe(7);
    up(xOf(7), CY + 60, 'mouse');
  });

  it('a SCROLL that starts on a handle moves nothing: up-and-down travel never drags it', () => {
    const m = mount();
    const b = createBoxplotBoard(m.container, { ...CONFIG, snapToTick: false });
    const before = b.getFive();
    // Lands near (not on the centre of) the median, then moves mostly up,
    // with a little sideways drift, as a thumb scrolling does.
    down(m.svg, xOf(5) + 6, CY + 8, 'touch');
    for (const [dx, dy] of [[2, -6], [4, -14], [6, -30], [8, -60]] as const) {
      fire(m.svg, 'pointermove', xOf(5) + 6 + dx, CY + 8 + dy, 'touch');
    }
    cancel(xOf(5) + 14, CY - 52);
    expect(b.getFive()).toEqual(before);
    expect(b.hasAnswered()).toBe(false);
  });

  it('…even when the browser never cancels it: mostly-vertical travel is not a drag', () => {
    // The cancel-restore above is a second line; this row has no cancel, so
    // only the sideways rule stands between the scroll and the answer.
    const m = mount();
    const b = createBoxplotBoard(m.container, { ...CONFIG, snapToTick: false });
    const before = b.getFive();
    down(m.svg, xOf(5), CY, 'touch');
    for (const [dx, dy] of [[5, -15], [15, -40], [30, -90], [45, -140]] as const) {
      fire(m.svg, 'pointermove', xOf(5) + dx, CY + dy, 'touch');
    }
    up(xOf(5) + 45, CY - 140, 'touch');
    expect(b.getFive()).toEqual(before);
  });

  it('a handle grabbed off-centre keeps that offset (it does not jump to the finger)', () => {
    const m = mount();
    const b = createBoxplotBoard(m.container, { ...CONFIG, snapToTick: false });
    const startX = xOf(5) + 10;
    down(m.svg, startX, CY, 'touch');
    fire(m.svg, 'pointermove', startX + 44.4, CY, 'touch'); // one unit right
    expect(b.getFive().median).toBeCloseTo(6, 1);
  });

  it('a touch drag the browser cancels puts the handle back', () => {
    const m = mount();
    const b = createBoxplotBoard(m.container, { ...CONFIG, snapToTick: true });
    down(m.svg, xOf(5), CY, 'touch');
    fire(m.svg, 'pointermove', xOf(7), CY, 'touch');
    expect(b.getFive().median).toBe(7);
    cancel(xOf(7), CY);
    expect(b.getFive().median).toBe(5);
    expect(b.hasAnswered()).toBe(false);
  });

  it('a second finger neither takes the drag nor ends it', () => {
    const m = mount();
    const b = createBoxplotBoard(m.container, { ...CONFIG, snapToTick: true });
    down(m.svg, xOf(5), CY, 'touch');
    fire(m.svg, 'pointerdown', xOf(9), CY + 60, 'touch', 2);
    fire(m.svg, 'pointermove', xOf(9), CY + 60, 'touch', 2);
    expect(b.getFive().median).toBe(5);
    fire(window, 'pointerup', xOf(9), CY + 60, 'touch', 2);
    fire(m.svg, 'pointermove', xOf(6), CY, 'touch');
    expect(b.getFive().median).toBe(6);
  });

  it('a pen still moves the nearest handle on press', () => {
    const m = mount();
    const b = createBoxplotBoard(m.container, { ...CONFIG, snapToTick: true });
    down(m.svg, xOf(6), CY + 60, 'pen');
    expect(b.getFive().median).toBe(6);
  });

  it('a cancelled touch drag stops following the finger', () => {
    const m = mount();
    const b = createBoxplotBoard(m.container, { ...CONFIG, snapToTick: true });
    down(m.svg, xOf(5), CY, 'touch');
    cancel(xOf(5), CY);
    fire(m.svg, 'pointermove', xOf(6), CY, 'touch');
    expect(b.getFive().median).toBe(5);
  });
});
