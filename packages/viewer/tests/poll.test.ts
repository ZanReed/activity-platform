// @vitest-environment jsdom
// poll.test.ts — the one polling loop's fixed rules (review C10 slice 2).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POLL_BACKOFF_MAX, POLL_HANG_READS, startPoll, type Poll } from '../src/poll/poll.js';

let visibility: DocumentVisibilityState = 'visible';
const setVisibility = (v: DocumentVisibilityState) => {
  visibility = v;
  document.dispatchEvent(new Event('visibilitychange'));
};

/** A read the test settles by hand. */
function deferredReads() {
  const calls: Array<{ live: () => boolean; resolve: () => void; reject: () => void }> = [];
  const read = (live: () => boolean) =>
    new Promise<void>((resolve, reject) => {
      calls.push({ live, resolve, reject: () => reject(new Error('offline')) });
    });
  return { calls, read };
}

const flush = async () => {
  for (let i = 0; i < 5; i++) await Promise.resolve();
};

let poll: Poll | undefined;
beforeEach(() => {
  vi.useFakeTimers();
  visibility = 'visible';
  vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility);
});
afterEach(() => {
  poll?.stop();
  poll = undefined;
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('startPoll', () => {
  it('reads at once, then every everyMs while reads succeed', async () => {
    const { calls, read } = deferredReads();
    poll = startPoll(read, { everyMs: 1000 });
    await flush();
    expect(calls).toHaveLength(1);
    calls[0]!.resolve();
    await flush();
    await vi.advanceTimersByTimeAsync(999);
    expect(calls).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(calls).toHaveLength(2);
  });

  it('never starts a second read while a slow one is out (under the hang limit)', async () => {
    const { calls, read } = deferredReads();
    poll = startPoll(read, { everyMs: 1000 });
    await flush();
    await vi.advanceTimersByTimeAsync(1000 * POLL_HANG_READS - 1);
    expect(calls).toHaveLength(1);
    // The slow answer is still current when it lands (the frozen-list bug).
    expect(calls[0]!.live()).toBe(true);
    calls[0]!.resolve();
    await flush();
    await vi.advanceTimersByTimeAsync(1000);
    expect(calls).toHaveLength(2);
  });

  it('now() reads at once and retires the read still out', async () => {
    const { calls, read } = deferredReads();
    poll = startPoll(read, { everyMs: 1000 });
    await flush();
    poll.now();
    await flush();
    expect(calls).toHaveLength(2);
    expect(calls[0]!.live()).toBe(false);
    expect(calls[1]!.live()).toBe(true);
    // The retired read landing late schedules nothing of its own.
    calls[0]!.resolve();
    calls[1]!.resolve();
    await flush();
    await vi.advanceTimersByTimeAsync(1000);
    expect(calls).toHaveLength(3);
  });

  it('backs off after failures, up to the cap, and resets on success', async () => {
    const { calls, read } = deferredReads();
    poll = startPoll(read, { everyMs: 1000 });
    await flush();
    const failNext = async (expectWait: number) => {
      calls.at(-1)!.reject();
      await flush();
      const before = calls.length;
      await vi.advanceTimersByTimeAsync(expectWait - 1);
      expect(calls).toHaveLength(before);
      await vi.advanceTimersByTimeAsync(1);
      expect(calls).toHaveLength(before + 1);
    };
    await failNext(2000);
    await failNext(4000);
    await failNext(1000 * POLL_BACKOFF_MAX);
    await failNext(1000 * POLL_BACKOFF_MAX);
    calls.at(-1)!.resolve();
    await flush();
    await vi.advanceTimersByTimeAsync(1000);
    expect(calls.length).toBe(6);
  });

  it('a hidden tab does not read; the return reads at once if the last read is old', async () => {
    const { calls, read } = deferredReads();
    poll = startPoll(read, { everyMs: 1000 });
    await flush();
    calls[0]!.resolve();
    await flush();
    setVisibility('hidden');
    await vi.advanceTimersByTimeAsync(60_000);
    expect(calls).toHaveLength(1);
    setVisibility('visible');
    await flush();
    expect(calls).toHaveLength(2);
  });

  it('a return soon after a read does not read again early', async () => {
    const { calls, read } = deferredReads();
    poll = startPoll(read, { everyMs: 10_000 });
    await flush();
    calls[0]!.resolve();
    await flush();
    await vi.advanceTimersByTimeAsync(2000);
    setVisibility('hidden');
    setVisibility('visible');
    await flush();
    expect(calls).toHaveLength(1);
  });

  it('stopAfterMs ends a loop whose reads all fail, and says so once', async () => {
    const { calls, read } = deferredReads();
    const onStop = vi.fn();
    poll = startPoll(read, { everyMs: 1000, stopAfterMs: 20_000, onStop });
    await flush();
    for (let i = 0; i < 20 && calls.length > 0; i++) {
      calls.at(-1)!.reject();
      await flush();
      await vi.advanceTimersByTimeAsync(4000);
    }
    expect(onStop).toHaveBeenCalledTimes(1);
    const n = calls.length;
    await vi.advanceTimersByTimeAsync(60_000);
    expect(calls.length).toBe(n);
  });

  it('until() is checked before every read', async () => {
    const { calls, read } = deferredReads();
    let done = false;
    const onStop = vi.fn();
    poll = startPoll(read, { everyMs: 1000, until: () => done, onStop });
    await flush();
    done = true;
    calls[0]!.resolve();
    await flush();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(calls).toHaveLength(1);
    expect(onStop).toHaveBeenCalledTimes(1);
  });

  it('stop() retires the read still out and ends the loop', async () => {
    const { calls, read } = deferredReads();
    poll = startPoll(read, { everyMs: 1000 });
    await flush();
    poll.stop();
    expect(calls[0]!.live()).toBe(false);
    calls[0]!.resolve();
    await flush();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(calls).toHaveLength(1);
  });

  it('online reads at once when the last read is old', async () => {
    const { calls, read } = deferredReads();
    poll = startPoll(read, { everyMs: 1000 });
    await flush();
    calls[0]!.reject();
    await flush();
    await vi.advanceTimersByTimeAsync(1500);
    window.dispatchEvent(new Event('online'));
    await flush();
    expect(calls).toHaveLength(2);
  });
  it('a read that hangs is retired and asked again, and the ends are still checked', async () => {
    const { calls, read } = deferredReads();
    const onStop = vi.fn();
    poll = startPoll(read, { everyMs: 1000, stopAfterMs: 20_000, onStop });
    await flush();
    // Never settles. A slow read is left alone up to the hang limit …
    await vi.advanceTimersByTimeAsync(1000 * POLL_HANG_READS - 1);
    expect(calls).toHaveLength(1);
    // … then retired, and a new read goes out.
    await vi.advanceTimersByTimeAsync(1);
    expect(calls).toHaveLength(2);
    expect(calls[0]!.live()).toBe(false);
    // With every read hanging, the loop still ends on time.
    await vi.advanceTimersByTimeAsync(20_000);
    expect(onStop).toHaveBeenCalledTimes(1);
  });

  it('immediate: false holds even if the tab comes back or goes online before the first read', async () => {
    const { calls, read } = deferredReads();
    poll = startPoll(read, { everyMs: 10_000, immediate: false });
    await vi.advanceTimersByTimeAsync(2000);
    setVisibility('hidden');
    setVisibility('visible');
    window.dispatchEvent(new Event('online'));
    await flush();
    expect(calls).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(8000);
    expect(calls).toHaveLength(1);
  });

  it('a hidden tick leaves no timer, and a soon return restarts the wait', async () => {
    const { calls, read } = deferredReads();
    poll = startPoll(read, { everyMs: 10_000 });
    await flush();
    calls[0]!.resolve();
    await flush();
    await vi.advanceTimersByTimeAsync(9000);
    setVisibility('hidden');
    await vi.advanceTimersByTimeAsync(1000); // the tick fires hidden: no read
    setVisibility('visible'); // only 10 s since the read started: no read now …
    await flush();
    expect(calls).toHaveLength(2); // … except that 10 s HAS passed: it reads
    calls[1]!.resolve();
    await flush();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(calls).toHaveLength(3);
  });

  it('the last wait is cut so the loop ends at stopAfterMs, not a backed-off wait later', async () => {
    const { calls, read } = deferredReads();
    const onStop = vi.fn();
    poll = startPoll(read, { everyMs: 10_000, stopAfterMs: 25_000, onStop });
    await flush();
    calls[0]!.reject(); // next wait 20 s
    await flush();
    await vi.advanceTimersByTimeAsync(20_000);
    calls[1]!.reject(); // next wait would be 40 s; 5 s are left
    await flush();
    await vi.advanceTimersByTimeAsync(5000);
    expect(onStop).toHaveBeenCalledTimes(1);
  });
  it('started in a hidden tab with immediate, it reads as soon as the tab is shown', async () => {
    const { calls, read } = deferredReads();
    setVisibility('hidden');
    poll = startPoll(read, { everyMs: 15_000 });
    await flush();
    expect(calls).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(2000);
    setVisibility('visible');
    await flush();
    expect(calls).toHaveLength(1);
  });
});
