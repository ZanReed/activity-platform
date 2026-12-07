// =============================================================================
// a11y/student-surfaces.e2e.ts — the four 6.1A gaps, for real (S9 Drop 5, D-10)
// -----------------------------------------------------------------------------
// Until this lane, a11y coverage was attributes-only: aria-live SITES existed,
// focus-visible CSS existed, and reduced-motion was asserted by GREPPING THE
// CSS FOR THE STRING — the weakest possible claim. These rows close the four
// gaps the s3 retro named, each as an observed behavior in a real browser:
//
//   1. ANNOUNCEMENT: the check status lands as TEXT in the live region after
//      a real check round trip — not "a region exists".
//   2. KEYBOARD PATH: blanks → Check are reachable by Tab alone, and Enter
//      activates the check.
//   3. VISIBLE FOCUS: :focus-visible produces a non-none outline by COMPUTED
//      STYLE on the focused control.
//   4. REDUCED MOTION: under `reducedMotion: 'reduce'` emulation, the
//      viewer's animation override is measured as APPLIED (computed
//      animation-duration collapses), replacing the CSS string-grep.
//
// Plus an axe scan per student surface (worksheet, Home, join gate) — zero
// violations, not "fewer than before". Runs on the student lane's pinned-env
// dev server; stubs derive from the shared harness (P2).
// =============================================================================

import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { blockBindings } from '@activity/viewer';
import { servedFixtureDocument } from '@activity/viewer/fixtures';
import {
  GET_ACTIVITY_ROUTE,
  activityUrl,
  signInAs,
  stubActivityApi,
  stubIdentityApi,
} from '../helpers/studentSession';
import { LANDING_COPY } from '../../src/lib/authMessages';
import { GRADING_QUEUE_RPC } from '../../src/lib/gradingQueueRpc';
import { FT_CLASS_ID, stubFactsTeacherApi } from '../helpers/factsTeacherStub';
import { SPRINT_CODE, stubFactsSprintApi } from '../helpers/factsSprintStub';

// The lazy tier renders NOTHING — not even its own markers — until the chunk
// resolves, so a wait that counts those markers first is a no-op that scans the
// pre-mount DOM. That is precisely how this lane's first fix passed locally
// (probe at scan time: 0 canvases, 0 math-fields) while CI scanned the mounted
// state and stayed red. Each lazy type therefore declares the marker that
// proves it MOUNTED, and the map is cross-checked against the registry below
// (P11 — a coverage claim is guarded or not made).
const LAZY_MOUNT_MARKERS: Record<string, string> = {
  // The kit renders JSXGraph's <svg> into the canvas host.
  interactive_graph: '[data-graph-canvas] svg',
  number_line: '[data-graph-canvas] svg',
  data_plot: '[data-graph-canvas] svg',
  // A gap-bearing equation swaps the static KaTeX render for a MathLive field.
  math_block: 'math-field',
  // The chart draws a static SVG once its chunk is in; `svg.chart-paper` is
  // the engine's own root, so a Suspense fallback cannot satisfy it.
  chart: '[data-block-type="chart"] svg.chart-paper',
  // The card appears once the (stubbed) gate returns a URL.
  // `.viewer-video` IS the component root (it carries data-block-type), so
  // it is found under the wrapper, not under the root.
  video: '[data-block-wrapper="video"] .viewer-video',
  // The photo block's Add control renders once its chunk is in.
  photo_response: '[data-block-type="photo_response"] .viewer-photo-response__add',
};

/** The registry's lazy tier, derived — never retyped (P2). */
function lazyBlockTypes(): string[] {
  return Object.entries(blockBindings)
    .filter(([, binding]) => binding.loading === 'lazy')
    .map(([type]) => type);
}

/** Every block type the fixture student is actually SERVED, nested included.
 * A deep walk rather than a rows→columns→blocks descent on purpose: nesting has
 * several container shapes (a worked_example holds its children under `content`)
 * and this lane only needs the SET of types, so keying on the registry is both
 * simpler and immune to a new container field. */
function servedBlockTypes(): Set<string> {
  const bound = new Set(Object.keys(blockBindings));
  const seen = new Set<string>();
  const walk = (node: unknown): void => {
    if (Array.isArray(node)) {
      for (const item of node) walk(item);
      return;
    }
    if (node === null || typeof node !== 'object') return;
    const record = node as Record<string, unknown>;
    const type = record['type'];
    if (typeof type === 'string' && bound.has(type)) seen.add(type);
    for (const value of Object.values(record)) walk(value);
  };
  walk(servedFixtureDocument().sections);
  return seen;
}

test('every lazy block type declares a mount marker', () => {
  // Guards LAZY_MOUNT_MARKERS against the registry: a new lazy binding fails
  // here until its marker lands, rather than silently un-waiting the scan.
  expect(Object.keys(LAZY_MOUNT_MARKERS).sort()).toEqual(lazyBlockTypes().sort());
});

/** The served id of the first block of a given type — for stubbing a check
 *  response whose keys match the document the student was actually served. */
function servedBlockId(type: string): string {
  const found: string[] = [];
  const walk = (node: unknown): void => {
    if (Array.isArray(node)) {
      for (const item of node) walk(item);
      return;
    }
    if (node === null || typeof node !== 'object') return;
    const record = node as Record<string, unknown>;
    if (record['type'] === type && typeof record['id'] === 'string') {
      found.push(record['id']);
    }
    for (const value of Object.values(record)) walk(value);
  };
  walk(servedFixtureDocument().sections);
  if (found[0] === undefined) {
    throw new Error(`the served fixture carries no ${type} block`);
  }
  return found[0];
}

async function openWorksheet(page: Page): Promise<void> {
  await stubActivityApi(page);
  await signInAs(page);
  await page.goto(activityUrl());
  await page.locator('[data-section-id] input[type="text"]').first().waitFor();
  // Deterministic scan surface: wait for every lazy type the fixture carries to
  // be genuinely mounted, so local and CI scan the SAME DOM. Derived from the
  // served document, so a fixture that gains or loses a canvas block adjusts
  // the wait with it.
  const served = servedBlockTypes();
  for (const [type, marker] of Object.entries(LAZY_MOUNT_MARKERS)) {
    if (!served.has(type)) continue;
    await page.locator(marker).first().waitFor({ timeout: 20_000 });
  }

  // …AND WAIT FOR MATHLIVE TO FINISH UPGRADING, not merely to exist.
  //
  // `math-field` in the marker map is satisfied the moment the element is in
  // the DOM. MathLive then builds its internals asynchronously, and somewhere
  // in that window it takes focus once — nothing in this repo asks it to
  // (mountMathPrompts sets value/readOnly/prompts and never calls focus()).
  // A test that starts a ~85-stop Tab walk immediately after mount races that,
  // which is what CI run 32500013923 caught: the walk reached Check, and by the
  // time Enter landed focus had moved to `math-field`.
  //
  // shadowRoot is the upgrade signal: it exists once the custom element has
  // constructed its internals, which is what was still happening mid-walk.
  await page.waitForFunction(
    () =>
      Array.from(document.querySelectorAll('math-field')).every((f) =>
        Boolean((f as Element & { shadowRoot: ShadowRoot | null }).shadowRoot),
      ),
    undefined,
    { timeout: 20_000 },
  );
}

// Carve-outs: scoped to a single rule on a single element type, each with the
// reason, an owner and a row proving it is still load-bearing — never a blanket
// rule-disable (author-ruled 2026-08-14).
//
// ⚰ NONE TODAY. The one there was — nested-interactive on <math-field>,
// MathLive's focusable host wrapping its focusable `.ML__keyboard-sink` — was
// RETIRED on 2026-11-24 when MathLive 0.109.2 → 0.111.4 stopped producing it.
// Its liveness row failed exactly as designed ("nested-interactive no longer
// fires — delete the AXE_EXCLUSIONS entry"), so the entry and the row were
// deleted together. Add a new carve-out only with its own liveness row.
const AXE_EXCLUSIONS: readonly { rule: string; selectorPrefix: string }[] = [];

function isExcluded(ruleId: string, target: string): boolean {
  return AXE_EXCLUSIONS.some(
    (x) => x.rule === ruleId && target.includes(x.selectorPrefix),
  );
}

async function rawAxeViolations(
  page: Page,
): Promise<{ id: string; impact: string | null | undefined; nodes: string[] }[]> {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  return results.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    nodes: v.nodes.map((n) => n.target.join(' ')),
  }));
}

async function expectNoAxeViolations(page: Page): Promise<void> {
  const results = { violations: await rawAxeViolations(page) };
  const reported = results.violations
    .map((v) => ({
      id: v.id,
      impact: v.impact,
      // Drop only the excluded NODES, so the same rule firing on any other
      // element still fails this scan.
      nodes: v.nodes.filter((target) => !isExcluded(v.id, target)),
    }))
    .filter((v) => v.nodes.length > 0);
  expect(reported).toEqual([]);
}

test.describe('gap 1 — the check announcement is observed, not assumed', () => {
  test('a checked section announces its verdict text in the live region', async ({
    page,
  }) => {
    await openWorksheet(page);
    await page.locator('[data-section-id] input[type="text"]').first().fill('42');
    await page.getByRole('button', { name: 'Check', exact: true }).first().click();

    const status = page.locator('.viewer-section__status[aria-live="polite"]').first();
    // The TEXT, in the REGION — an SR user hears this or nothing.
    await expect(status).toHaveText(/Checked/);
  });
});

test.describe('gap 2 — the full keyboard path', () => {
  test('Tab reaches the blank and the Check control; Enter checks', async ({
    page,
  }) => {
    await openWorksheet(page);

    // The bound is DERIVED from the page's own focusable count, not a magic
    // number: the fixture carries every block type, and once the lazy canvas
    // blocks mount, Check sits ~85 stops in (95 until each graph and number
    // line became one stop, 2026-12-07) — past the old hard-coded 60. A
    // fixed bound silently re-fails the day a block type is added; this one
    // tracks the document. Still bounded, so an unreachable control fails
    // loudly instead of spinning forever.
    //
    // ⚠ THE OLD BOUND WAS THE FLAKE (diagnosed 2026-11-13). It was "focusable
    // elements + 40", and a PASSING run reached Check at stop 93 of a 93-stop
    // budget: the walk always finished on its last allowed press, so any extra
    // stop (its source is not identified; TODOS → GAP-2) failed the row (the sighting's trail ended "93 stops
    // walked, budget 93"). The element count undercounts real Tab stops: the
    // interactive graph alone makes ~37 (each board, its answer region and its
    // buttons; a board with several handles takes one Tab per handle while
    // focus stays on it — the kit's handle grammar).
    // So the bound is now 3× the count + 40: still DERIVED from the document,
    // still finite, with ~2× headroom over the walk that passes today. The
    // walk's own length is printed on failure, so the headroom can be read.
    const tabBudget = await page.evaluate(
      () =>
        3 *
          document.querySelectorAll(
            'a[href], button, input, select, textarea, math-field, [tabindex]:not([tabindex="-1"])',
          ).length +
        40,
    );

    // ⚠ THE TRAIL IS THE POINT (2026-08-24). This row has flaked twice and both
    // times went green again before anyone read the instrumentation, so it has
    // stayed unfixable for weeks: `expect(reachedInput).toBe(true)` tells you
    // "false" and nothing else. The walk now RECORDS where focus actually
    // landed at every step and puts the tail of that trail in the assertion
    // message — so the next failure diagnoses itself, in CI, with nobody
    // watching. Playwright keeps the message in the report and the trace.
    // Do not "simplify" this back to a boolean.
    const walk = async (selector: string, budget: number) => {
      const trail: string[] = [];
      for (let i = 0; i < budget; i++) {
        const step = await page.evaluate((sel) => {
          const el = document.activeElement;
          if (!el) return { hit: false, desc: '<none>' };
          const id = el.id ? `#${el.id}` : '';
          const cls = typeof el.className === 'string' && el.className
            ? `.${el.className.trim().split(/\s+/).slice(0, 2).join('.')}`
            : '';
          const block = el.closest('[data-block-type]')?.getAttribute('data-block-type');
          return {
            hit: el.matches(sel),
            desc: `${el.tagName.toLowerCase()}${id}${cls}${block ? ` «${block}»` : ''}`,
          };
        }, selector);
        trail.push(step.desc);
        if (step.hit) return { reached: true, trail };
        await page.keyboard.press('Tab');
      }
      return { reached: false, trail };
    };

    // Tab from the top of the document until the first blank has focus.
    await page.locator('body').press('Tab');
    const toInput = await walk('[data-section-id] input[type="text"]', tabBudget);
    expect(
      toInput.reached,
      'a blank must be reachable by Tab alone. Focus trail (last 12 stops):\n  ' +
        toInput.trail.slice(-12).join('\n  ') +
        `\n(${toInput.trail.length} stops walked, budget ${tabBudget})`,
    ).toBe(true);

    await page.keyboard.type('42');

    // Keep tabbing to the group's Check button — same instrumented walk.
    const toCheck = await walk('.viewer-section__check', tabBudget);
    const reachedCheck = toCheck.reached;
    expect(
      reachedCheck,
      'Check must be reachable by Tab alone. Focus trail (last 12 stops):\n  ' +
        toCheck.trail.slice(-12).join('\n  ') +
        `\n(${toCheck.trail.length} stops walked, budget ${tabBudget})`,
    ).toBe(true);

    // SECOND SIGHTING, MECHANISM CONFIRMED, so this now presses on the LOCATOR
    // rather than on whatever happens to hold focus.
    //
    // The 2026-08-15 comment here instrumented a first sighting and asked the
    // next failure to report where focus actually was. It did, in CI run
    // 32500013923: "the click likely never fired; focus is now on: math-field".
    // The theory was right — MathLive settles after mount and takes focus once,
    // and this walk is long enough to still be running when it does.
    //
    // WHAT THIS STILL PROVES, and it is the whole a11y claim: the two walk
    // assertions above establish that Tab ALONE reaches the blank and then the
    // Check control, and this line establishes that Enter on that control
    // checks the section. `locator.press` focuses the control and sends a real
    // Enter — so reachability and activation are both still real.
    //
    // WHAT IT NO LONGER PROVES: that focus happens to REMAIN on Check across a
    // 85-stop walk. That was never an accessibility property — it is an
    // artifact of this test racing a third-party mount — and the settle wait in
    // openWorksheet now closes that window at its source anyway. If MathLive's
    // focus grab ever becomes a REAL student-facing problem, note that this row
    // is no longer the thing that would catch it (see TODOS.md).
    const check = page.locator('.viewer-section__check').first();
    try {
      await check.press('Enter');
      await expect(
        page.locator('.viewer-section__status[aria-live="polite"]').first(),
      ).toHaveText(/Checked/, { timeout: 10_000 });
    } catch (err) {
      // The diagnostic stays: it is what turned a bare timeout into a named
      // mechanism, and it costs nothing until something fails again.
      const focusAt = await page.evaluate(() => {
        const a = document.activeElement;
        if (!a) return 'null';
        const cls = (a.className || '').toString().split(' ')[0];
        return `${a.tagName.toLowerCase()}${cls ? `.${cls}` : ''}`;
      });
      throw new Error(
        `status never changed after Enter — the click likely never fired; ` +
          `focus is now on: ${focusAt}\n${String(err)}`,
        { cause: err },
      );
    }
  });
});

test.describe('gap 3 — visible focus, by computed style', () => {
  test('keyboard focus on the Check control produces a real outline', async ({
    page,
  }) => {
    await openWorksheet(page);
    // Focus via keyboard so :focus-visible (not just :focus) applies.
    await page.locator('.viewer-section__check').first().focus();
    await page.evaluate(() => {
      // Force the focus-visible heuristic the way a keyboard user gets it:
      // element.focus() from script can be treated as pointer-ish, so tab off
      // and back.
    });
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');

    const focusStyle = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el) return null;
      const cs = getComputedStyle(el);
      return {
        matchesFocusVisible: el.matches(':focus-visible'),
        outlineStyle: cs.outlineStyle,
        outlineWidth: cs.outlineWidth,
        boxShadow: cs.boxShadow,
      };
    });
    expect(focusStyle).not.toBeNull();
    expect(focusStyle!.matchesFocusVisible).toBe(true);
    // A visible indicator: a non-none outline with real width, OR a box
    // shadow doing the same job. "none + 0px + none" is the failure.
    const hasOutline =
      focusStyle!.outlineStyle !== 'none' &&
      parseFloat(focusStyle!.outlineWidth) > 0;
    const hasShadow = focusStyle!.boxShadow !== 'none';
    expect(
      hasOutline || hasShadow,
      `focused control shows no visible indicator: ${JSON.stringify(focusStyle)}`,
    ).toBe(true);
  });
});

test.describe('one Tab stop per board (TODOS → Review C4, item 3, option A)', () => {
  // A graph's and a number line's frame used to be a Tab stop of its own
  // (tabindex=0, role=application) wrapped round the kit's host, which is the
  // stop whose arrow keys work: Tab twice per board, the first one dead. This
  // walks the REAL tab order of the mounted fixture and counts, per board, the
  // stops that land on the board itself (its frame or its host). JSXGraph's
  // own focusable handles inside the host are the separate "canvas keyboard
  // stops" question and are not counted here.
  test('each interactive graph and number line is exactly one stop, and arrows work on it', async ({
    page,
  }) => {
    await openWorksheet(page);
    const boards = await page.evaluate(() =>
      Array.from(
        document.querySelectorAll<HTMLElement>('[data-graph-canvas="true"]:not([role="img"])'),
      )
        .map((canvas) => ({
          id: canvas.closest('[data-block-id]')?.getAttribute('data-block-id') ?? '',
          type: canvas.closest('[data-block-type]')?.getAttribute('data-block-type') ?? '',
        }))
        .filter((b) => b.type === 'interactive_graph' || b.type === 'number_line'),
    );
    // Non-vacuity: the fixture really carries both kinds.
    expect(boards.some((b) => b.type === 'interactive_graph')).toBe(true);
    expect(boards.some((b) => b.type === 'number_line')).toBe(true);
    // openWorksheet waits for the FIRST canvas only; every board's host must
    // be mounted before the walk, or a late one reads as zero stops.
    for (const b of boards) {
      await page.locator(`[data-block-id="${b.id}"] [data-graph-board-host] svg`).first().waitFor();
    }

    const budget = await page.evaluate(
      () =>
        3 *
          document.querySelectorAll(
            'a[href], button, input, select, textarea, math-field, [tabindex]:not([tabindex="-1"])',
          ).length +
        40,
    );
    const stops = new Map<string, string[]>(); // block id → what each board-level stop was
    let walked = 0;
    let previous: string | null = null;
    await page.locator('body').press('Tab');
    for (; walked < budget; walked++) {
      const step = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el || el === document.body) return { done: true as const };
        const onBoard = el.matches('[data-graph-canvas], [data-graph-board-host]');
        return {
          done: false as const,
          id: onBoard ? (el.closest('[data-block-id]')?.getAttribute('data-block-id') ?? null) : null,
          what: el.hasAttribute('data-graph-board-host') ? 'host' : 'frame',
        };
      });
      if (step.done) break;
      // An ARRIVAL, not a press: on a board with several handles the kit's
      // own grammar spends a Tab moving the active handle while focus stays
      // on the host (then lets focus leave after the last). That is the
      // handle-level question, out of scope here; what is counted is how
      // many times focus ARRIVES on the board's own elements.
      const arrival = `${step.id}:${step.what}`;
      if (step.id && arrival !== previous) {
        stops.set(step.id, [...(stops.get(step.id) ?? []), step.what]);
        // Remember the stop the walk was on just before this board, when it
        // was not itself a board: the arrow check below starts there.
        if (previous === null && walked > 0) {
          await page.evaluate((id) => {
            (window as unknown as { __e2eBefore?: Element }).__e2eBefore?.setAttribute('data-e2e-before-board', id);
          }, step.id);
        }
      }
      if (!step.id) {
        await page.evaluate(() => {
          (window as unknown as { __e2eBefore?: Element }).__e2eBefore = document.activeElement ?? undefined;
        });
      }
      previous = step.id ? arrival : null;
      await page.keyboard.press('Tab');
    }
    expect(walked, `the walk never left the page (budget ${budget})`).toBeLessThan(budget);
    for (const b of boards) {
      expect(stops.get(b.id), `${b.type} ${b.id}: board-level Tab stops`).toEqual(['host']);
    }

    // Arrows on that one stop move a handle: start on the stop the walk was
    // on just before the board (recorded above), press Tab ONCE, then an
    // arrow. With the old frame back, that one Tab lands on the frame and the
    // focus assertion goes red. Only boards entered from a non-board stop
    // qualify (a Tab on the previous board's host would move its handle).
    for (const type of ['interactive_graph', 'number_line'] as const) {
      const ids = new Set(boards.filter((x) => x.type === type).map((x) => x.id));
      const startId = await page.evaluate(
        (wanted) =>
          Array.from(document.querySelectorAll('[data-e2e-before-board]'))
            .map((el) => el.getAttribute('data-e2e-before-board') ?? '')
            .find((id) => wanted.includes(id)) ?? null,
        [...ids],
      );
      expect(startId, `${type}: some board is entered from a non-board stop`).not.toBeNull();
      const host = page.locator(`[data-block-id="${startId}"] [data-graph-board-host]`);
      const narration = page.locator(`[data-block-id="${startId}"] [data-graph-narration]`);
      await page.locator(`[data-e2e-before-board="${startId}"]`).first().focus();
      await page.keyboard.press('Tab');
      expect(await host.evaluate((el) => el === document.activeElement), `${type}: one Tab lands on the board`).toBe(true);
      // The ring moved with the stop: the host shows it now, by computed style.
      const ring = await host.evaluate((el) => {
        const cs = getComputedStyle(el);
        return { fv: el.matches(':focus-visible'), style: cs.outlineStyle, width: parseFloat(cs.outlineWidth) };
      });
      expect(ring, `${type}: the board shows a focus ring`).toEqual({ fv: true, style: 'solid', width: 2 });
      const before = await narration.textContent();
      await page.keyboard.press('ArrowUp');
      await page.keyboard.press('ArrowRight');
      await expect(narration, `${type}: an arrow on the board moves a handle`).not.toHaveText(before ?? '');
    }
  });
});

test.describe('gap 4 — reduced motion is measured, not grepped', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('under prefers-reduced-motion the viewer collapses animation durations', async ({
    page,
  }) => {
    await openWorksheet(page);
    // The override is global inside .viewer: every element's computed
    // animation/transition duration collapses to ~0. Measure a real element
    // rather than trusting the stylesheet text (the old grep's ceiling).
    const durations = await page.evaluate(() => {
      const el = document.querySelector('[data-section-id]');
      if (!el) return null;
      const cs = getComputedStyle(el);
      return {
        animation: cs.animationDuration,
        transition: cs.transitionDuration,
      };
    });
    expect(durations).not.toBeNull();
    const secs = (v: string) => parseFloat(v) * (v.endsWith('ms') ? 0.001 : 1);
    expect(secs(durations!.animation)).toBeLessThanOrEqual(0.01);
    expect(secs(durations!.transition)).toBeLessThanOrEqual(0.01);
  });
});

test.describe('axe — zero WCAG A/AA violations per student surface', () => {
  test('the worksheet', async ({ page }) => {
    await openWorksheet(page);
    await expectNoAxeViolations(page);
  });

  test('a numbered question announces its number ONCE, from the group', async ({
    page,
  }) => {
    // Ruling D3, and the row T7 could not write because no number existed. The
    // number reaches assistive tech through the wrapper's group name, not by
    // being repeated on every control — a ten-choice question would otherwise
    // say "problem 3" ten times.
    await openWorksheet(page);

    const numbered = page.locator('.viewer-block[data-block-number]');
    // Non-vacuity first: the fixture really does carry numbered questions.
    expect(await numbered.count()).toBeGreaterThan(3);

    const audit = await page.evaluate(() => {
      const out: { role: string | null; name: string | null; hidden: string | null }[] = [];
      document
        .querySelectorAll('.viewer-block[data-block-number]')
        .forEach((el) => {
          const target = el.getAttribute('aria-labelledby');
          const gutter = target ? document.getElementById(target) : null;
          out.push({
            role: el.getAttribute('role'),
            name: gutter?.textContent?.trim() ?? null,
            hidden: gutter?.getAttribute('aria-hidden') ?? null,
          });
        });
      return out;
    });

    for (const entry of audit) {
      expect(entry.role).toBe('group');
      // The group's accessible name resolves to real text, not an empty node.
      expect(entry.name ?? '').not.toHaveLength(0);
      // …and the visible marker is out of the reading order, so it is not
      // announced a second time as loose text inside the group.
      expect(entry.hidden).toBe('true');
    }

    // The whole worksheet still scans clean with the groups in place — a
    // labelled group is only an improvement if it did not break anything else.
    await expectNoAxeViolations(page);
  });

  test('the worksheet AFTER a check, with a solution disclosed', async ({
    page,
  }) => {
    // THE POST-CHECK DOM HAD NEVER BEEN SCANNED. Every row above this one
    // scans the worksheet in its untouched state, so the elements that only
    // exist after a check round trip — the state pills, and the solution
    // disclosure the answer-key slice added to short_answer and essay — were
    // outside a11y coverage entirely. That is the same shape as the gaps this
    // lane was built to close: the coverage claim was about the SURFACE, and
    // the surface has a second state.
    //
    // The solution is stubbed onto a real served block id rather than typed
    // (P2): a hand-written id produces a response whose keys match nothing,
    // the disclosure never renders, and the scan passes over a page missing
    // the very thing it was added for.
    const shortAnswerId = servedBlockId('short_answer');
    await stubActivityApi(page, {
      check: {
        solutions: {
          [shortAnswerId]: [
            {
              type: 'text',
              text: 'The y-intercept is the value of y when x is zero.',
              marks: [],
            },
          ],
        },
      },
    });
    await signInAs(page);
    await page.goto(activityUrl());
    await page.locator('[data-section-id] input[type="text"]').first().waitFor();

    await page.locator('[data-section-id] textarea').first().fill('my answer');
    await page.getByRole('button', { name: 'Check', exact: true }).first().click();

    // Non-vacuity: the disclosure is really on the page before anything is
    // asserted about its accessibility.
    const disclosure = page.locator('.viewer-solution').first();
    await expect(disclosure).toBeVisible();

    // It is a native <details>, so the keyboard path is the platform's — but
    // "we used the right element" is a claim, and this is the check. The
    // summary takes focus and Enter opens it.
    const summary = disclosure.locator('summary');
    await summary.focus();
    await expect(summary).toBeFocused();
    await summary.press('Enter');
    await expect(disclosure).toHaveAttribute('open', '');

    await expectNoAxeViolations(page);
  });

  // ---- GUARD 6 (activity flow modes) -------------------------------------
  test('a LOCKED worksheet, frozen after its check', async ({ page }) => {
    // The freeze is a THIRD state of this surface, and it is the one that
    // changes the accessibility tree most: an entire fieldset goes disabled
    // under the student's cursor. The two things that could go wrong are
    // exactly what this scans for — a disabled region that is unreachable and
    // unexplained, and a focus position that fell to <body> when the fieldset
    // the student was standing in went inert (D6).
    const doc = servedFixtureDocument();
    await stubActivityApi(page, {
      document: {
        ...doc,
        meta: { ...doc.meta, submissionMode: 'locked' },
      } as typeof doc,
    });
    await signInAs(page);
    await page.goto(activityUrl());
    await page.locator('[data-section-id] input[type="text"]').first().waitFor();

    await page.locator('[data-section-id] input[type="text"]').first().fill('42');
    // D3 — in `locked` the button says what it does and asks first.
    await page.getByRole('button', { name: /^Check and lock/ }).first().click();
    // The confirm's own button: the fixture's photo question has a check group
    // of its own (slice 2b), whose button carries the same words.
    await page.locator('.viewer-check-group__confirm').getByRole('button', { name: 'Check and lock', exact: true }).click();

    // Non-vacuity FIRST: the freeze really happened, so the scan below is of
    // the frozen DOM and not of a page where the click did nothing.
    const group = page.locator('.viewer-check-group').first();
    await expect(group).toHaveAttribute('data-group-frozen', 'true');
    await expect(
      page.locator('.viewer-section__inputs').first(),
    ).toHaveAttribute('disabled', '');

    // ANNOUNCED — the text is in the live region, once, and it is the
    // irreversibility sentence rather than the plain "Checked."
    const status = group.locator('.viewer-section__status[aria-live="polite"]');
    // C-3: the locked line carries the tally, then the irreversibility.
    await expect(status).toHaveText(/^Checked and locked: \d+ of \d+ right.*\. You can’t change these answers\.$/);

    // AND THE KEYBOARD KEPT ITS PLACE. Disabling the fieldset drops focus to
    // <body>; the status region takes it instead, which is also what makes the
    // announcement land for a user who is already there.
    await expect(status).toBeFocused();

    await expectNoAxeViolations(page);
  });

  test('the student Home', async ({ page }) => {
    await signInAs(page);
    await stubIdentityApi(page, {
      role: 'student',
      classes: [
        {
          classId: 'cccccccc-0000-4000-8000-00000000e2e1',
          name: 'Algebra I — Period 3',
          joinedAt: new Date().toISOString(),
        },
      ],
    });
    await page.goto('/');
    await page.getByRole('heading', { name: 'Your classes' }).waitFor();
    await expectNoAxeViolations(page);
  });

  test('the Responses tab (the teacher grading surface)', async ({ page }) => {
    // A teacher surface in a lane named for student ones, deliberately: this
    // is the slice's only new form-bearing screen, and the axe scan is cheaper
    // here than the bug it catches. The queue row carries a rubric input, a
    // textarea, and two buttons — the shapes a11y regressions live in.
    await signInAs(page);
    await stubIdentityApi(page, { role: 'teacher' });
    await page.route(`**/rest/v1/rpc/${GRADING_QUEUE_RPC}`, (route) =>
      route.fulfill({
        json: [
          {
            check_id: '11111111-0000-4000-8000-000000000001',
            student_id: '22222222-0000-4000-8000-000000000001',
            student_label: 'student@school.example',
            in_your_class: true,
            activity_version_id: '33333333-0000-4000-8000-000000000001',
            version_num: 1,
            is_current: true,
            section_id: 'sec-1',
            block_id: '44444444-0000-4000-8000-000000000001',
            block_type: 'short_answer',
            response_text: 'because the slope stays the same',
            attempt_number: 1,
            checked_at: '2026-08-15T00:00:00Z',
            graded: false,
            criteria: null,
            general_feedback: null,
            graded_at: null,
            released_at: null,
            has_grader: true,
            stale: false,
          },
        ],
      }),
    );
    await page.goto('/activity/55555555-0000-4000-8000-000000000001/responses');
    await page.getByText('1 need grading').waitFor();
    await expectNoAxeViolations(page);
  });

  test('the pre-auth landing (the R5-DR admission fork)', async ({ page }) => {
    // The first screen a stranger sees, and the only one carrying a form
    // before authentication — so it gets the same scan as the surfaces behind
    // the gate. The code field's label, the alert on refusal, and the
    // role=status announcement region are all in scope here.
    await page.goto('/');
    await page.getByLabel(LANDING_COPY.codeLabel).waitFor();
    await expectNoAxeViolations(page);
  });

  test('the join gate (signed out)', async ({ page }) => {
    await page.route(GET_ACTIVITY_ROUTE, (route) =>
      route.fulfill({ json: { api_version: 1, class_name: 'Algebra I — Period 3' } }),
    );
    await page.goto('/join/QX7M2P');
    await page.getByRole('button', { name: 'Sign in with Google' }).waitFor();
    await expectNoAxeViolations(page);
  });
});

// ---- the number-facts runner (D43 slice 1; /facts/demo needs no account) -----
// The runner is a student surface like the worksheet: zero WCAG A/AA
// violations on its intro and on a fact, and the answer box — the ONE focusable
// region that owns the keys (DR-2) — shows a visible focus ring by computed
// style, not by assumption.
test.describe('the number-facts runner', () => {
  async function toFirstFact(page: Page): Promise<void> {
    await page.goto('/facts/demo');
    await page.getByRole('button', { name: 'Start' }).click();
    const expr = page.locator('.fx-expr');
    for (let i = 0; i < 25; i++) {
      if (await page.getByRole('heading', { name: 'Warm-up done' }).isVisible()) break;
      const shown = (await expr.textContent())!.replace('−', '-');
      await page.waitForTimeout(320);
      await page.keyboard.type(shown);
      await page.keyboard.press('Enter');
      await page.waitForTimeout(150);
    }
    await page.getByRole('button', { name: 'Start' }).click();
    await expect(page.locator('.fx-bar')).toBeVisible();
  }

  test('the intro has no axe violations', async ({ page }) => {
    await page.goto('/facts/demo');
    await expect(page.getByRole('heading', { name: 'Quick number facts' })).toBeVisible();
    await expectNoAxeViolations(page);
  });

  test('the demo teacher view (a public screen) has no axe violations', async ({ page }) => {
    test.setTimeout(90_000);
    await toFirstFact(page);
    for (let i = 0; i < 10; i++) {
      await page.waitForTimeout(320);
      await page.getByRole('button', { name: 'Skip this one' }).click();
    }
    await page.getByRole('button', { name: 'See what your teacher sees (demo data)' }).click();
    await page.locator('.ft-verdict').waitFor();
    await page.getByRole('button', { name: 'Show names' }).click();
    await page.getByRole('button', { name: 'Show students' }).click();
    await expectNoAxeViolations(page);
  });

  test('a fact has no axe violations, and the answer box shows its focus ring', async ({ page }) => {
    test.setTimeout(90_000);
    await toFirstFact(page);
    await expectNoAxeViolations(page);
    const answer = page.getByTestId('fx-answer');
    await expect(answer).toBeFocused();
    // The app's OWN ring, not the browser's: the last action before this fact
    // was a CLICK (Start), after which Chrome's :focus-visible default draws
    // nothing — so an 'auto' or 'none' here means the runner's rule is missing.
    // (Checking only "not none" passed with the rule deleted: mutation-tested.)
    const ring = await answer.evaluate((el) => {
      const s = getComputedStyle(el);
      return `${s.outlineStyle} ${s.outlineWidth}`;
    });
    expect(ring).toBe('solid 2px');
  });
});

// ---- the daily number-facts practice (D43 slice 2) ---------------------------------
// The practice card, a strategy, a fact with "Show the strategy", and the
// card that shows a missed fact's answer: each scanned.
test.describe('the daily number-facts practice', () => {
  test('the practice card, the strategy, a fact and the missed-fact card have no axe violations', async ({ page }) => {
    await stubIdentityApi(page, { role: 'student' });
    await signInAs(page);
    await stubFactsSprintApi(page);
    await page.goto(`/facts/${SPRINT_CODE}`);
    await expect(page.getByRole('heading', { name: 'Number facts practice' })).toBeVisible();
    await expectNoAxeViolations(page);

    await page.getByRole('button', { name: 'Start' }).click();
    await page.getByTestId('fx-strategy').waitFor();
    await expectNoAxeViolations(page);

    await page.getByRole('button', { name: 'Got it' }).click();
    await expect(page.getByRole('button', { name: 'Show the strategy' })).toBeVisible();
    await expectNoAxeViolations(page);

    await page.waitForTimeout(320);
    await page.keyboard.type('1');
    await page.keyboard.press('Enter');
    await page.getByTestId('fx-feedback').waitFor();
    await expectNoAxeViolations(page);
  });
});

// ---- the teacher's number-facts page (D43 slice 1) ---------------------------
// Not a student surface, but it shares this lane's account-free server, and it
// carries a dialog, a disclosure pattern and a data table — the three things
// most likely to fail an audit. Open, live (with the close dialog up) and
// results (every disclosure open) are each scanned.
test.describe('the teacher number-facts page', () => {
  test('open, live with the close dialog, and results have no axe violations', async ({ page }) => {
    await stubIdentityApi(page, { role: 'teacher' });
    await signInAs(page);
    await stubFactsTeacherApi(page);
    await page.goto(`/classes/${FT_CLASS_ID}/facts`);
    await page.locator('.ft-year').first().waitFor();
    await expectNoAxeViolations(page);

    await page.getByRole('radio', { name: /Facts up to Year 8/ }).check();
    await page.getByRole('button', { name: 'Open the snapshot' }).click();
    await page.locator('.ft-linkbig').waitFor();
    await page.getByRole('button', { name: 'Close the snapshot…' }).click();
    await expect(page.getByRole('alertdialog')).toBeVisible();
    await expectNoAxeViolations(page);

    await page.getByRole('button', { name: 'Close it' }).click();
    await page.locator('.ft-verdict').waitFor();
    await page.getByRole('button', { name: 'Show names' }).click();
    await page.getByRole('button', { name: 'Show students' }).click();
    await expectNoAxeViolations(page);
  });

  test('the daily practice panel, switched on with students shown, has no axe violations (0051)', async ({ page }) => {
    await stubIdentityApi(page, { role: 'teacher' });
    await signInAs(page);
    const api = await stubFactsTeacherApi(page, 'closed');
    api.schoolYearEndsOn = '2027-12-17';
    api.sprintOn = true;
    await page.goto(`/classes/${FT_CLASS_ID}/facts`);
    const panel = page.getByTestId('ft-sprint');
    await panel.getByRole('button', { name: 'Show students' }).click();
    await panel.getByRole('row', { name: /Aroha Ngata/ }).waitFor();
    await expectNoAxeViolations(page);
  });

  test('with a snapshot open, the Practice page stays, with its banner, and has no axe violations (2026-11-12)', async ({ page }) => {
    await stubIdentityApi(page, { role: 'teacher' });
    await signInAs(page);
    await stubFactsTeacherApi(page, 'open');
    await page.goto(`/classes/${FT_CLASS_ID}/facts`);
    // An open snapshot no longer takes over the page (author ruling): the
    // heading stays "Practice", the open screen is gone, a banner leads in.
    await expect(page.getByRole('heading', { level: 1, name: 'Practice' })).toBeVisible();
    const banner = page.getByRole('region', { name: 'Open number facts snapshot' });
    await expect(banner).toBeVisible();
    await expect(page.getByRole('button', { name: 'Open the snapshot' })).toHaveCount(0);
    await expectNoAxeViolations(page);
    await banner.getByRole('button', { name: 'View the snapshot' }).click();
    await page.locator('.ft-linkbig').waitFor();
  });

  test('a snapshot whose student results were removed has no axe violations (0048)', async ({ page }) => {
    await stubIdentityApi(page, { role: 'teacher' });
    await signInAs(page);
    await stubFactsTeacherApi(page, 'closed', { prunedAt: '2028-01-17T03:00:00Z' });
    await page.goto(`/classes/${FT_CLASS_ID}/facts`);
    await page.getByRole('button', { name: /student results removed/ }).click();
    await page.getByTestId('ft-pruned').waitFor();
    await expectNoAxeViolations(page);
  });
});
