// =============================================================================
// print/idleEager.ts — every image loads once the page has settled
// -----------------------------------------------------------------------------
// The viewer's images start `loading="lazy"`, so a student opening a worksheet
// downloads only what is on screen. But a lazy image far below the window
// never loads by itself, and Ctrl+P prints whatever has loaded: picture answer
// choices came out as empty boxes (print stress test 2026-12-07, #1). The
// Print button's barrier fixes its own path (awaitPrintReady switches pending
// images to eager); Ctrl+P cannot wait for anything (ruling S5-2).
//
// So the switch happens EARLIER, for every path: once the page has loaded and
// the browser is idle, every image becomes eager, and images mounted after that
// switch at their own next idle moment. The first screen is as fast as
// before; by the time anyone prints, the pictures are there. `beforeprint`
// flips it too, but that is a React update, too late for the print snapshot
// itself — it only helps a second print (author ruling 2026-12-08).
// =============================================================================

import { useEffect, useState } from 'react';

let eager = false;
let armed = false;
const listeners = new Set<() => void>();

function flip(): void {
  if (eager) return;
  eager = true;
  for (const l of listeners) l();
  listeners.clear();
}

function arm(): void {
  if (armed || typeof window === 'undefined') return;
  armed = true;
  window.addEventListener('beforeprint', flip, { once: true });
  const idle = () => {
    const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number })
      .requestIdleCallback;
    if (ric) ric(flip, { timeout: 4000 });
    else setTimeout(flip, 1500);
  };
  if (document.readyState === 'complete') idle();
  else window.addEventListener('load', idle, { once: true });
}

/** `'lazy'` until the page has settled, then `'eager'`. An image mounted
 *  after the first settle (a later page in the app) still waits for an idle
 *  moment of its own, so it never competes with that page's first screen
 *  (Fable review 2026-12-08). */
export function useImageLoading(): 'lazy' | 'eager' {
  const [now, setNow] = useState(false);
  useEffect(() => {
    if (eager) {
      const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number })
        .requestIdleCallback;
      const done = () => setNow(true);
      if (ric) {
        const id = ric(done, { timeout: 4000 });
        return () => (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback?.(id);
      }
      const t = setTimeout(done, 1500);
      return () => clearTimeout(t);
    }
    arm();
    const l = () => setNow(true);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  return now ? 'eager' : 'lazy';
}
