// poll/usePoll.ts — the React face of startPoll (review C10 slice 2).
//
// Starts the loop while `enabled`, stops it on unmount or when `enabled` turns
// false, and restarts it when a value in `deps` changes. `read` and the
// callbacks are read through refs, so a re-render never restarts the loop.
// Returns `now()` (read at once, retiring any read still out); a no-op while
// the loop is not running.
import { useCallback, useEffect, useRef } from 'react';
import { startPoll, type Poll, type PollOptions } from './poll.js';

export function usePoll(
  read: (live: () => boolean) => Promise<void>,
  options: PollOptions & { enabled?: boolean },
  deps: readonly unknown[] = [],
): () => void {
  const { enabled = true, everyMs, immediate, stopAfterMs } = options;
  const readRef = useRef(read);
  readRef.current = read;
  const untilRef = useRef(options.until);
  untilRef.current = options.until;
  const onStopRef = useRef(options.onStop);
  onStopRef.current = options.onStop;
  const poll = useRef<Poll | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const p = startPoll((live) => readRef.current(live), {
      everyMs,
      ...(immediate !== undefined ? { immediate } : {}),
      ...(stopAfterMs !== undefined ? { stopAfterMs } : {}),
      until: () => untilRef.current?.() === true,
      onStop: () => onStopRef.current?.(),
    });
    poll.current = p;
    return () => {
      p.stop();
      if (poll.current === p) poll.current = null;
    };
    // `deps` is the caller's restart key, spread on purpose.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, everyMs, immediate, stopAfterMs, ...deps]);

  return useCallback(() => poll.current?.now(), []);
}
