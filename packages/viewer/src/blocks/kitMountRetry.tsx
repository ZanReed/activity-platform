// =============================================================================
// blocks/kitMountRetry.tsx — a graph widget that failed to load tries again
// -----------------------------------------------------------------------------
// The graph, number-line and data-plot blocks mount a lazily loaded graph-kit
// widget (kitSurfaces.ts). Until 2026-11-29 a mount that failed once showed
// "couldn't load" for good: the loader would have fetched the chunk again under
// a new URL (lazy/retryableChunk.ts), but nothing ever called it again short of
// a reload. Now the block does, on the same schedule the maths uses: three more
// tries, 2 s, 5 s and 15 s apart, then the note with a Try again button.
//
// WHAT A RETRY CAN AND CANNOT HEAL (measured in Chromium, 2026-11-29). A new URL
// heals a cut download of the widget's own chunk, the large file and the one
// most exposed to a drop mid-transfer. It cannot heal a small STATIC dependency
// of that chunk that failed too: the browser refuses that URL for the life of
// the page. So when every try fails, the failure goes back to the app's
// stale-chunk recovery (reportChunkGaveUp), which shows the Refresh notice. It
// never reloads by then: the tries take ~22 s and the recovery counts any page
// open longer than FRESH_LOAD_MS (10 s) as in use (author ruling 2026-10-04).
// Try again stays on the block, and Refresh is what heals a dependency.
//
// THE CLAIM. Every failure caught here is claimed while tries remain, so the
// recovery does not reload or warn over a load this block is still retrying.
// The claim is made inside the same chain of promise reactions that delivered
// the rejection, which is before the recovery decides (it waits one task).
//
// WHY ONLY CHUNK-SHAPED FAILURES ARE HANDED BACK. A mount can also fail on its
// own (a kit bug, a bad config). Retrying that is harmless, but handing it to
// the recovery would raise "Part of this page didn't load" over something a
// reload cannot fix. So only the engines' own load errors go back, matched by
// their phrases (Chromium "Failed to fetch dynamically imported module", WebKit
// "Importing a module script failed.", Firefox "error loading dynamically
// imported module", Vite "Unable to preload CSS"), not by a loose word.
//
// No student work is at stake in a retry: a board that never mounted holds
// none, and the saved work stays in the store and is restored when it mounts.
// =============================================================================

import { useCallback, useEffect, useRef, useState } from 'react';
import { claimChunkFailure, reportChunkGaveUp } from '../lazy/retryableChunk.js';

/** The waits before each further try. The maths uses the same three
 * (inline/math.ts MATH_RETRY_DELAYS_MS); kept apart so a test can shorten one
 * without the other. */
export const KIT_RETRY_DELAYS_MS = [2000, 5000, 15000] as const;

let retryDelays: readonly number[] = KIT_RETRY_DELAYS_MS;

/** Test seam: other waits between tries (`[]`: give up at once). null restores. */
export function setKitRetryDelays(delays: readonly number[] | null): void {
  retryDelays = delays ?? KIT_RETRY_DELAYS_MS;
}

/** Does this error read as a chunk that would not load (see header)? */
export function isChunkLoadError(error: unknown): boolean {
  return /dynamically imported module|importing a module script failed|unable to preload css/i.test(
    String((error as Error | null)?.message ?? error),
  );
}

export interface KitMountRetry {
  /** Add to the mount effect's dependencies: each change is one more try. */
  readonly attempt: number;
  /** Every try has failed: show the note and its Try again button. */
  readonly failed: boolean;
  /** The mount's `.catch` (not when the effect was cancelled). */
  mountFailed(error: unknown): void;
  /** The mount succeeded: a later failure starts a fresh schedule. */
  mounted(): void;
  /** The student pressed Try again: one more try, at once. */
  tryAgain(): void;
}

export function useKitMountRetry(): KitMountRetry {
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const tries = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const mountFailed = useCallback((error: unknown) => {
    clearTimeout(timer.current);
    const wait = retryDelays[tries.current];
    tries.current += 1;
    if (wait !== undefined) {
      claimChunkFailure(error);
      timer.current = setTimeout(() => setAttempt((n) => n + 1), wait);
      return;
    }
    if (isChunkLoadError(error)) reportChunkGaveUp(error);
    setFailed(true);
  }, []);

  // A pending try is cancelled by a mount that succeeded meanwhile (another
  // remount, e.g. the store changing under the block, got there first):
  // firing it would tear down a working board under the student (review).
  const mounted = useCallback(() => {
    clearTimeout(timer.current);
    tries.current = 0;
    setFailed(false);
  }, []);

  const tryAgain = useCallback(() => {
    // One try, not a second schedule: the student asked, so answer at once.
    clearTimeout(timer.current);
    tries.current = retryDelays.length;
    setFailed(false);
    setAttempt((n) => n + 1);
  }, []);

  return { attempt, failed, mountFailed, mounted, tryAgain };
}

/** The note a block shows once every try has failed. Inside the note, so the
 * print rule that hides the note hides its button too. */
export function KitUnavailable({ what, onTryAgain }: { what: string; onTryAgain: () => void }) {
  return (
    <p className="viewer-graph__unavailable" data-graph-unavailable="true" role="note">
      This {what} couldn’t load. Your other answers are safe.{' '}
      <button type="button" className="viewer-banner-action" data-graph-try-again="true" onClick={onTryAgain}>
        Try again
      </button>{' '}
      If it still won’t load, let your teacher know.
    </p>
  );
}
