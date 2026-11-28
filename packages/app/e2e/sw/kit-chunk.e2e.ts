// =============================================================================
// sw/kit-chunk.e2e.ts — a graph widget's chunk, or a lazy block's, fails at open
// -----------------------------------------------------------------------------
// The sibling of math-chunk.e2e.ts, for the rest of the student surface's lazy
// loads (2026-11-29). Run against the PRODUCTION build: that is where the chunk
// is a real hashed file, the graph widget sits in a SHARED chunk read through
// `.then(n=>n.D)`, and Vite's preload wrapper is in the path.
//
// WHAT THIS PINS. Chromium refuses to fetch again a URL whose import failed;
// the retry asks under `?retry=n` (viewer/src/lazy/retryableChunk.ts). Here:
//   1. the graph widget's chunk dropped once at open (its preload): the board
//      mounts at once, the mount's own call asking under a new URL, read through the shared chunk's key,
//      with no reload;
//   2. it never comes back: a bounded number of tries, no reload, the block
//      says so with a Try again button, and the page shows the Refresh notice;
//      once the network is back, Try again mounts the board in place;
//   3. a lazy BLOCK's own chunk dropped once: the block renders after the
//      first wait, with no reload (React.lazy would have kept the rejection).
//
// WHAT IT DOES NOT PIN, because a retry cannot do it (measured 2026-11-29, and
// written in retryableChunk.ts): a chunk whose small static DEPENDENCY failed
// too stays failed under a new URL; that case ends in row 2's notice.
//
// Files are found by their contents and by the entry chunk's own importers,
// never by a retyped file name (P2); the waits follow the retries' own delays.
// =============================================================================

import { expect, test, type Page } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { activityUrl, signInAs, stubActivityApi } from '../helpers/studentSession';
// P2: the retries' own timing.
import { KIT_RETRY_DELAYS_MS } from '../../../viewer/src/blocks/kitMountRetry';
import { MATH_RETRY_DELAYS_MS } from '../../../viewer/src/inline/math';

const DIST = resolve(dirname(fileURLToPath(import.meta.url)), '../../dist');
const ASSETS = join(DIST, 'assets');

/** The shell's entry chunk, as index.html names it. */
function entryChunk(): string {
  const html = readFileSync(join(DIST, 'index.html'), 'utf8');
  const name = /assets\/(index-[^"]+\.js)/.exec(html)?.[1];
  if (!name) throw new Error('index.html names no entry chunk');
  return name;
}

/** The one chunk the ENTRY imports lazily whose text carries `marker`. */
function lazyChunk(marker: string): string {
  const entry = readFileSync(join(ASSETS, entryChunk()), 'utf8');
  const imported = new Set([...entry.matchAll(/import\("\.\/([^"]+\.js)"\)/g)].map((m) => m[1]));
  const found = readdirSync(ASSETS).filter(
    (name) => imported.has(name) && readFileSync(join(ASSETS, name), 'utf8').includes(marker),
  );
  if (found.length !== 1) {
    throw new Error(`expected one lazy chunk carrying "${marker}", found ${found.length}: ${found.join(', ')}`);
  }
  return found[0] as string;
}

/** The graph widget: the shared chunk whose namespace defines its system mount. */
const graphWidgetChunk = () => lazyChunk('mountGraphFunctionSystemQuestion:');
/** The number-line BLOCK component (not its widget): the lazy block chunk. */
const numberLineBlockChunk = () => lazyChunk('"data-block-type":"number_line"');

test.use({ serviceWorkers: 'block' });

interface Blocker {
  readonly requests: string[];
  readonly loads: number;
  /** From now on, serve every request for the file. */
  heal(): void;
}

/** Open the fixture worksheet with the first `drops` requests for `file`
 * dropped. The route matches on the PATH, so `?retry=n` reaches it too. */
async function openDropping(page: Page, file: string, drops: number): Promise<Blocker> {
  const path = `/assets/${file}`;
  const state = { requests: [] as string[], loads: 0, drops };
  page.on('load', () => {
    state.loads += 1;
  });
  let dropped = 0;
  await page.route(
    (url) => url.pathname === path,
    async (route) => {
      const { search } = new URL(route.request().url());
      if (dropped < state.drops) {
        dropped += 1;
        state.requests.push(`dropped ${search}`.trim());
        await route.abort('failed');
      } else {
        state.requests.push(`served ${search}`.trim());
        await route.continue();
      }
    },
  );
  await signInAs(page);
  await stubActivityApi(page);
  await page.goto(activityUrl());
  await page.locator('[data-progress]').waitFor();
  return {
    get requests() {
      return state.requests;
    },
    get loads() {
      return state.loads;
    },
    heal() {
      state.drops = 0;
    },
  };
}

/** The interactive graphs that have drawn a board. */
const drawnGraphs = (page: Page) =>
  page.locator('[data-block-type="interactive_graph"] [data-graph-board-host] svg');

test('the graph widget is dropped once at open: the board mounts under a new URL, with no reload', async ({ page }) => {
  const blocker = await openDropping(page, graphWidgetChunk(), 1);
  await expect.poll(() => blocker.requests.length, 'the page asked for the widget').toBeGreaterThan(0);

  await expect(drawnGraphs(page).first()).toBeVisible({ timeout: (KIT_RETRY_DELAYS_MS[0] ?? 0) + 10_000 });
  // Under a NEW url, read through the shared chunk's key (a wrong key would
  // mount nothing and keep failing).
  expect(blocker.requests).toEqual(['dropped', 'served ?retry=1']);
  await expect(page.locator('[data-graph-unavailable]')).toHaveCount(0);
  await expect(page.locator('[data-update-notice]')).toHaveCount(0);
  expect(blocker.loads, 'page loads').toBe(1);
});

test('a graph widget that never comes back: bounded tries, no reload, Try again in place, then it mounts', async ({ page }) => {
  const total = KIT_RETRY_DELAYS_MS.reduce((sum, ms) => sum + ms, 0);
  test.setTimeout(total + 60_000);
  const blocker = await openDropping(page, graphWidgetChunk(), Infinity);

  const tryAgain = page.locator('[data-block-type="interactive_graph"] [data-graph-try-again]').first();
  await expect(tryAgain).toBeVisible({ timeout: total + 15_000 });
  await expect(page.locator('[data-graph-unavailable]').first()).toContainText('couldn’t load');
  // The page past its fresh-load window says so; it never reloads.
  await expect(page.getByRole('button', { name: 'Refresh now' })).toBeVisible();
  await expect(page.locator('[data-update-notice]')).toContainText('Part of this page didn’t load.');
  expect(blocker.loads, 'page loads').toBe(1);
  // The preload's try, then one per delay, each under its own URL. Two graph
  // blocks share ONE loader, so the count does not double. Not a storm.
  expect(blocker.requests[0]).toBe('dropped');
  expect(new Set(blocker.requests.slice(1)).size, 'every retry under a new URL').toBe(blocker.requests.length - 1);
  expect(blocker.requests.length).toBeLessThanOrEqual(2 * KIT_RETRY_DELAYS_MS.length + 1);
  const settled = blocker.requests.length;
  await page.waitForTimeout(3_000);
  expect(blocker.requests, 'nothing more is asked for once the tries have run out').toHaveLength(settled);

  // The network is back: the student's press mounts the board in place.
  blocker.heal();
  await tryAgain.click();
  await expect(drawnGraphs(page).first()).toBeVisible({ timeout: 10_000 });
  expect(blocker.requests.at(-1)).toMatch(/^served \?retry=\d+$/);
  expect(blocker.loads, 'page loads').toBe(1);
});

test("a lazy block's own chunk is dropped once at open: the block renders after one wait, with no reload", async ({ page }) => {
  const blocker = await openDropping(page, numberLineBlockChunk(), 1);
  await expect.poll(() => blocker.requests.length, 'the page asked for the block').toBeGreaterThan(0);
  // The block's component is its chunk (the wrapper around it is the shell's),
  // so its drawn board is the proof it came back.
  await expect(page.locator('[data-block-type="number_line"] [data-graph-board-host] svg').first()).toBeVisible({
    timeout: (MATH_RETRY_DELAYS_MS[0] ?? 0) + 20_000,
  });
  expect(blocker.requests).toEqual(['dropped', 'served ?retry=1']);
  expect(blocker.loads, 'page loads').toBe(1);
});
