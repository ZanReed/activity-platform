// =============================================================================
// poll/poll.ts — the one polling loop (review C10 slice 2, ruled 2026-12-01;
// docs/design/c10-shared-ui-pieces.md §2)
// -----------------------------------------------------------------------------
// Every data poll moves onto this, teacher and student alike (slices 2–3), so
// there is one shape to convert when realtime push arrives (the realtime client
// is stubbed out today: CLAUDE.md → supabase stubs). The rules are fixed, not
// options; that is the point of having one loop:
//
//   - NEVER TWO READS AT ONCE. The next read is scheduled when a read settles,
//     so answers land in the order they were asked. (Two hand-rolled copies had
//     no order guard; one froze whenever a read took longer than its interval.)
//   - A READ THAT HANGS IS RETIRED. While a read is out, a watchdog ticks every
//     `everyMs`: it checks the ends below, and once the read is HANG_READS ×
//     `everyMs` old it retires it and asks again (stalled school Wi-Fi can hold
//     a request open without ever failing it). A retired read never reaches
//     the caller: on a link where EVERY read takes longer than that, a screen
//     shows its last answer (or none) without a stale notice.
//   - `now()` reads at once and RETIRES any read still out: that read's
//     `live()` turns false, and the caller drops its result. A screen calls it
//     when its own action makes the last answer stale (closing a snapshot).
//   - A HIDDEN TAB does not read. On return, and on `online`, it reads at once
//     if the last read STARTED longer than `everyMs` ago (with `immediate:
//     false` the start counts as a read; a loop started hidden with
//     `immediate: true` reads on the first return).
//   - A FAILED READ never stops the loop and never touches the screen's first
//     load: the caller decides what a failure shows. The wait doubles after
//     each failure, up to POLL_BACKOFF_MAX × `everyMs`, and resets on the next
//     success.
//   - `until()` and `stopAfterMs` are checked on every tick and every settle,
//     whatever the last read did, so a loop that is offline, or stuck on a
//     hung read, still ends (`onStop` says so). A hidden tab is checked on
//     return. The last wait is cut to end exactly at `stopAfterMs`.
//
// A read REJECTS to count as a failure. Plain functions, no React: `usePoll`
// (./usePoll.ts) is the hook. Kept small on purpose (no dependencies); it is
// not in the student shell — every caller is a lazy chunk.
// =============================================================================

export interface PollOptions {
  /** The wait between reads while they succeed. */
  everyMs: number;
  /** Read once at start (default true); otherwise the first read is one wait in. */
  immediate?: boolean;
  /** Stop after this long since start, wall clock, hidden time included. */
  stopAfterMs?: number;
  /** Stop when this says so. Checked on every tick and every settled read. */
  until?: () => boolean;
  /** Called once when the loop stops by itself (`until` or `stopAfterMs`). */
  onStop?: () => void;
}

export interface Poll {
  /** Stop for good. Any read still out is retired. */
  stop(): void;
  /** Read at once, retiring any read still out. */
  now(): void;
}

/** The longest wait after failures, as a multiple of `everyMs`. */
export const POLL_BACKOFF_MAX = 4;
/** A read out this many × `everyMs` is treated as hung: retired, asked again. */
export const POLL_HANG_READS = 4;

export function startPoll(read: (live: () => boolean) => Promise<void>, options: PollOptions): Poll {
  const { everyMs, immediate = true, stopAfterMs, until, onStop } = options;
  const startedAt = Date.now();
  let stopped = false;
  let generation = 0;
  let inFlight = false;
  let failures = 0;
  // `immediate: false` counts the start as a read; `immediate: true` started
  // in a hidden tab owes its first read, so the return makes it at once.
  let lastStart = immediate ? Number.NEGATIVE_INFINITY : startedAt;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const hidden = () => typeof document !== 'undefined' && document.visibilityState === 'hidden';

  function schedule(ms: number) {
    if (stopped) return;
    if (timer !== undefined) clearTimeout(timer);
    const left = stopAfterMs === undefined ? ms : Math.max(0, startedAt + stopAfterMs - Date.now());
    timer = setTimeout(tick, Math.min(ms, left));
  }

  function finish() {
    if (stopped) return;
    stop();
    onStop?.();
  }

  function ended(): boolean {
    if (stopAfterMs !== undefined && Date.now() - startedAt >= stopAfterMs) return true;
    return until?.() === true;
  }

  function run() {
    const mine = ++generation;
    inFlight = true;
    lastStart = Date.now();
    const live = () => !stopped && mine === generation;
    let ok = false;
    schedule(everyMs); // the watchdog while this read is out
    Promise.resolve()
      .then(() => read(live))
      .then(
        () => {
          ok = true;
        },
        () => undefined,
      )
      .finally(() => {
        // A retired read neither counts nor schedules: its successor does.
        if (mine !== generation) return;
        inFlight = false;
        failures = ok ? 0 : Math.min(failures + 1, 8);
        if (stopped) return;
        if (ended()) finish();
        else schedule(everyMs * Math.min(2 ** failures, POLL_BACKOFF_MAX));
      });
  }

  function tick() {
    timer = undefined;
    if (stopped) return;
    if (ended()) return finish();
    if (inFlight) {
      // The watchdog: a hung read is retired and asked again; a slow one waits.
      if (Date.now() - lastStart >= everyMs * POLL_HANG_READS) run();
      else schedule(everyMs);
      return;
    }
    if (hidden()) return; // the return handler picks it up
    run();
  }

  function back() {
    if (stopped || hidden() || inFlight) return;
    if (ended()) return finish();
    if (Date.now() - lastStart >= everyMs) run();
    // A tick that came while hidden left no timer: restart the wait.
    else if (timer === undefined) schedule(everyMs);
  }

  function stop() {
    if (stopped) return;
    stopped = true;
    generation += 1;
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', back);
    if (typeof window !== 'undefined') window.removeEventListener('online', back);
  }

  function now() {
    if (stopped) return;
    run();
  }

  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', back);
  if (typeof window !== 'undefined') window.addEventListener('online', back);
  if (immediate && !hidden()) run();
  else schedule(everyMs);

  return { stop, now };
}
