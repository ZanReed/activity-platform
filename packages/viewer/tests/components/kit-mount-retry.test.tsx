// @vitest-environment jsdom
// =============================================================================
// kit-mount-retry.test.tsx — a graph widget that failed to load tries again
// -----------------------------------------------------------------------------
// Bound to rendered output: each canvas block mounts a fake surface that fails
// like a dropped chunk, and the suite reads what the student sees. The browser
// half (a failed URL refused, the retry under a new one, the page never
// reloading) is app/e2e/sw/kit-chunk.e2e.ts against the production build.
// =============================================================================

import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import {
  ViewerProvider,
  createMockCheckService,
  createViewerStore,
  setDataPlotSurface,
  setGraphSurface,
  setNumberLineSurface,
} from '../../src/index.js';
import InteractiveGraph from '../../src/blocks/InteractiveGraph.js';
import NumberLine from '../../src/blocks/NumberLine.js';
import DataPlot from '../../src/blocks/DataPlot.js';
import MathBlock from '../../src/blocks/MathBlock.js';
import { setMathPromptsSurface } from '../../src/blocks/kitSurfaces.js';
import { InlineContent } from '../../src/inline/InlineContent.js';
import { isChunkLoadError, setKitRetryDelays, useKitMountRetry } from '../../src/blocks/kitMountRetry.js';
import { isChunkFailureClaimed } from '../../src/lazy/retryableChunk.js';
import { sanitizedVariantFixtures } from '../../src/fixtures/index.js';
import { TEST_USER_ID } from '../helpers/ids.js';

const chunkError = () => new TypeError('Failed to fetch dynamically imported module: https://app.test/assets/g-1.js');

const handle = { restore: () => {}, setLocked: () => {}, destroy: () => {}, getResponse: () => ({}) };

/** A surface that fails `fails` times, then mounts. Records every error. */
function flakySurface(fails: number, error: () => unknown = chunkError) {
  const errors: unknown[] = [];
  const surface = vi.fn(async () => {
    if (errors.length < fails) {
      const e = error();
      errors.push(e);
      throw e;
    }
    return handle;
  });
  return { surface, errors };
}

const BLOCKS = [
  { name: 'interactive graph', Component: InteractiveGraph, type: 'interactive_graph', interaction: 'plot_point', set: setGraphSurface, what: 'graph' },
  { name: 'number line', Component: NumberLine, type: 'number_line', interaction: 'plot_point', set: setNumberLineSurface, what: 'number line' },
  { name: 'data plot', Component: DataPlot, type: 'data_plot', interaction: 'build_dotplot', set: setDataPlotSurface, what: 'chart' },
] as const;

function blockOf(type: (typeof BLOCKS)[number]['type'], interaction: string) {
  return sanitizedVariantFixtures(type).find(
    (b) => (b as unknown as { interaction: { type: string } }).interaction.type === interaction,
  )!;
}

function mount(Component: (typeof BLOCKS)[number]['Component'], block: unknown) {
  const store = createViewerStore({
    userId: TEST_USER_ID,
    activityId: 'aaaaaaaa-0000-4000-8000-000000000001',
    versionId: 'bbbbbbbb-0000-4000-8000-000000000001',
    checkService: createMockCheckService(),
  });
  return render(
    <ViewerProvider store={store} defaultSectionId="sec-1">
      <Component block={block as never} mode="screen" />
    </ViewerProvider>,
  );
}

afterEach(() => {
  setGraphSurface(null);
  setNumberLineSurface(null);
  setDataPlotSurface(null);
  setMathPromptsSurface(null);
  setKitRetryDelays(null);
  vi.restoreAllMocks();
});

describe.each(BLOCKS)('$name', ({ Component, type, interaction, set, what }) => {
  it('a mount that fails while tries remain is tried again, says nothing, and claims the failure', async () => {
    setKitRetryDelays([1, 1]);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const flaky = flakySurface(2);
    set(flaky.surface as never);
    const { container } = mount(Component, blockOf(type, interaction));

    await waitFor(() => expect(flaky.surface).toHaveBeenCalledTimes(3));
    expect(flaky.errors.every(isChunkFailureClaimed)).toBe(true);
    expect(container.querySelector('[data-graph-unavailable]')).toBeNull();
  });

  it('once every try has failed: the note and Try again; the failure goes back to the recovery; Try again mounts', async () => {
    setKitRetryDelays([1]);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const gaveUp = vi.fn();
    window.addEventListener('vite:preloadError', gaveUp);
    const flaky = flakySurface(2);
    set(flaky.surface as never);
    mount(Component, blockOf(type, interaction));

    const note = await screen.findByRole('note');
    expect(note.textContent).toBe(
      `This ${what} couldn’t load. Your other answers are safe. Try again If it still won’t load, let your teacher know.`,
    );
    expect(flaky.surface).toHaveBeenCalledTimes(2);
    // Handed back unclaimed, so the app's recovery offers Refresh (or reloads
    // an untouched page).
    expect(gaveUp).toHaveBeenCalledTimes(1);
    expect(isChunkFailureClaimed(flaky.errors[1])).toBe(false);
    window.removeEventListener('vite:preloadError', gaveUp);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    });
    await waitFor(() => expect(flaky.surface).toHaveBeenCalledTimes(3));
    await waitFor(() => expect(screen.queryByRole('note')).toBeNull());
  });

  it('Try again that fails again shows the note at once, not a second silent schedule', async () => {
    setKitRetryDelays([]);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const flaky = flakySurface(Infinity);
    set(flaky.surface as never);
    mount(Component, blockOf(type, interaction));
    await screen.findByRole('note');
    setKitRetryDelays([60_000]);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    });
    await waitFor(() => expect(flaky.surface).toHaveBeenCalledTimes(2));
    await screen.findByRole('note');
  });
});

describe('what goes back to the recovery', () => {
  it('a mount that fails on its own (not a chunk) is never handed to the recovery', async () => {
    setKitRetryDelays([]);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const gaveUp = vi.fn();
    window.addEventListener('vite:preloadError', gaveUp);
    const flaky = flakySurface(1, () => new Error('board config has no axes'));
    setGraphSurface(flaky.surface as never);
    mount(InteractiveGraph, blockOf('interactive_graph', 'plot_point'));
    await screen.findByRole('note');
    expect(gaveUp).not.toHaveBeenCalled();
    window.removeEventListener('vite:preloadError', gaveUp);
  });

  it("reads each engine's load error as a chunk failure, and a kit bug as not one", () => {
    expect(isChunkLoadError(chunkError())).toBe(true);
    expect(isChunkLoadError(new TypeError('Importing a module script failed.'))).toBe(true);
    expect(isChunkLoadError(new TypeError('error loading dynamically imported module: https://a/x.js'))).toBe(true);
    expect(isChunkLoadError(new Error('Unable to preload CSS for /assets/x.css'))).toBe(true);
    expect(isChunkLoadError(new TypeError("Cannot read properties of undefined (reading 'x')"))).toBe(false);
    // A kit bug that merely mentions a module or an import is not one (review).
    expect(isChunkLoadError(new Error('the board module has no axes; important: re-import the config'))).toBe(false);
  });
});

// The maths answer boxes (MathLive): retried the same way, quietly, with no
// note (their designed fallback is the static equation, still on screen).
describe.each([
  ['a maths block', () => <MathBlock block={{ id: 'mb-1', type: 'math_block', latex: 'x = \\placeholder[m1]{}', prompts: [{ id: 'm1' }] } as never} mode="screen" />],
  ['inline maths', () => <InlineContent nodes={[{ type: 'math_inline', latex: 'k = \\placeholder[g1]{}', prompts: [{ id: 'g1' }] } as never]} />],
] as const)('%s with a gap', (_name, ui) => {
  it('a failed answer-box mount is tried again until it mounts', async () => {
    setKitRetryDelays([1, 1]);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    let fails = 2;
    const surface = vi.fn(async () => {
      if (fails-- > 0) throw chunkError();
      return { destroy: () => {} };
    });
    setMathPromptsSurface(surface);
    const store = createViewerStore({
      userId: TEST_USER_ID,
      activityId: 'aaaaaaaa-0000-4000-8000-000000000001',
      versionId: 'bbbbbbbb-0000-4000-8000-000000000001',
      checkService: createMockCheckService(),
    });
    render(
      <ViewerProvider store={store} defaultSectionId="sec-1">
        {ui()}
      </ViewerProvider>,
    );
    await waitFor(() => expect(surface).toHaveBeenCalledTimes(3));
    await new Promise((r) => setTimeout(r, 20));
    expect(surface).toHaveBeenCalledTimes(3);
  });
});

describe('the schedule', () => {
  it('a mount that succeeds while a try is pending cancels it (no remount of a working board)', () => {
    vi.useFakeTimers();
    try {
      setKitRetryDelays([1000]);
      const { result } = renderHook(() => useKitMountRetry());
      act(() => result.current.mountFailed(chunkError()));
      // Another remount (the store changed under the block) mounted the board.
      act(() => result.current.mounted());
      act(() => vi.advanceTimersByTime(5000));
      expect(result.current.attempt).toBe(0);
      expect(result.current.failed).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });
});
