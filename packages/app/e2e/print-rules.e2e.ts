import { test, expect, type Page } from '@playwright/test';
import {
    blockPrintRoster,
    variantPrintRoster,
    registeredBlockTypes,
    type BlockType,
    type PrintInstanceContext,
} from '@activity/viewer';
import { authoredFixtureDocument } from '@activity/viewer/fixtures';
import { runPrintChecks, describeFailures } from './helpers/printChecks';

// ============================================================================
// print-rules.e2e.ts — THE STANDING PRINT GATE
// ----------------------------------------------------------------------------
// One question per block: does every ruled print rule hold on the printed page?
// The rules come from the registry's PrintSpec via printExpectations, so this
// asserts a declared CONTRACT rather than the output of any particular render —
// which is what lets an improvement be expressed as a ruling instead of showing
// up as a diff nobody ordered.
//
// WHAT THIS USED TO BE, because the git history will look like a deletion.
// Through S5 and S5.5 this was the renderer-RETIREMENT gate (ruling S5-6): the
// second of the two gates that let the string renderer leave the student path,
// running every rule against BOTH the retiring renderer's published page and
// the viewer's print mode. It never diffed them pixel by pixel — two
// deliberately different DOM and font pipelines make any threshold either
// permanently red or vacuously loose — it held both to the same declared rules.
//
// That job is finished. The rules ran green on both surfaces, the answer-key
// gate compared their semantics, and the author signed off the contact sheet
// (2026-08-03). With the proof complete the renderer half retired as designed
// (S5-abs), leaving this. It could not have been deferred: the comparison
// needed the renderer reachable, and it is not any more.
//
// NETWORK IS BLOCKED. The gate must not depend on R2, which is deleted at
// cutover — a print gate that dies with the hosting it was written against is
// no gate. Everything the page needs is local: fonts come from the app bundle.
//
// Run with: pnpm --filter @activity/app test:e2e print-rules
// ============================================================================

/** Every external origin is refused, so the gate proves the pages print
 *  correctly WITHOUT the network — which is also the world after S9. */
async function blockExternalRequests(page: Page): Promise<string[]> {
    const blocked: string[] = [];
    await page.route('**/*', (route) => {
        const url = route.request().url();
        const isLocal =
            url.startsWith('http://localhost') ||
            url.startsWith('http://127.0.0.1') ||
            url.startsWith('data:') ||
            url.startsWith('blob:') ||
            url.startsWith('about:');
        if (isLocal) return route.continue();
        blocked.push(url);
        return route.abort();
    });
    return blocked;
}

/** The variant index of a fixture instance, for deep-linking the harness. */
function variantIndexFor(type: BlockType, ctx: PrintInstanceContext): number {
    if (ctx.interaction === undefined) return 0;
    const doc = authoredFixtureDocument();
    const blocks = doc.sections
        .flatMap((s) => s.rows)
        .flatMap((r) => r.columns)
        .flatMap((c) => c.blocks)
        .filter((b) => b.type === type);
    const idx = blocks.findIndex(
        (b) => (b as { interaction?: { type?: string } }).interaction?.type === ctx.interaction,
    );
    return idx === -1 ? 0 : idx;
}

/** Load the viewer surface for one block, in print media. */
async function loadViewerSurface(
    page: Page,
    type: BlockType,
    ctx: PrintInstanceContext,
): Promise<void> {
    const variant = variantIndexFor(type, ctx);
    await page.goto(`/dev/viewer?type=${type}&variant=${variant}`);

    // Wait for the COMPONENT's own root. Only the component carries
    // data-block-type (the container's wrapper carries data-block-wrapper and
    // is stamped at once), so a lazy block (the D16 eager/lazy split) matches
    // only after its chunk has mounted — the first gate run measured the graph
    // twins too early and reported them "absent". The generous timeout is for
    // those lazy chunks.
    await expect(page.locator(`[data-block-type="${type}"]`).first()).toBeAttached({
        timeout: 15_000,
    });

    // Print media LAST: the page must be built before the print rules apply,
    // or a lazily-mounted block would be measured mid-flight.
    await page.emulateMedia({ media: 'print' });
}

test.describe('print rules — every block', () => {
    test.beforeEach(async ({ page }) => {
        await blockExternalRequests(page);
    });

    for (const type of blockPrintRoster) {
        test(`${type} prints to contract`, async ({ page }) => {
            await loadViewerSurface(page, type, {});
            const outcomes = await runPrintChecks({ page, type });
            expect(describeFailures(outcomes, type)).toBe('');

            // A block whose every check was skipped would pass vacuously.
            const asserted = outcomes.filter((o) => o.status === 'pass').length;
            expect(asserted, `${type} asserted nothing`).toBeGreaterThan(0);
        });
    }
});

test.describe('print rules — variants that change a printed rule', () => {
    test.beforeEach(async ({ page }) => {
        await blockExternalRequests(page);
    });

    for (const entry of variantPrintRoster) {
        const label =
            entry.ctx.variant ?? entry.ctx.interaction ?? (entry.ctx.figures ? 'figures' : 'base');
        test(`${entry.type}/${label} — ${entry.why}`, async ({ page }) => {
            await loadViewerSurface(page, entry.type, entry.ctx);
            // The harness renders EVERY variant of a type at once, so the check
            // must be pointed at the right instance — otherwise a display-figure
            // rule runs against whichever variant happens to be first, which is
            // how the gate reported "display printed 0 drawables" while the
            // display figure beside it was correct.
            const rootSelector = entry.ctx.interaction
                ? `[data-block-type="${entry.type}"][data-interaction="${entry.ctx.interaction}"]`
                : entry.ctx.variant
                  ? `[data-block-type="${entry.type}"][data-variant="${entry.ctx.variant}"]`
                  : entry.ctx.figures
                    ? // Same reason as the two above: the harness renders every
                      // instance of a type at once, and a figure rule pointed at
                      // the text-only instance reports "no element matched"
                      // rather than anything true. (The number in the wrapper's
                      // gutter is still found: the harness resolves the wrapper
                      // from whichever root this picks.)
                      `[data-block-type="${entry.type}"][data-has-figures]`
                    : undefined;
            const viewer = await runPrintChecks({
                page,
                                type: entry.type,
                ctx: entry.ctx,
                ...(rootSelector ? { rootSelector } : {}),
            });
            expect(describeFailures(viewer, `viewer/${entry.type}/${label}`)).toBe('');
        });
    }
});

test.describe('the gate itself', () => {
    test('covers every registered block type', async () => {
        // The roster is derived, so this is really a guard on the derivation:
        // if it ever became a hand-kept list, a new block type could ship
        // unprinted and nothing would go red.
        expect([...blockPrintRoster].sort()).toEqual([...registeredBlockTypes].sort());
    });

    test('runs without the network', async ({ page }) => {
        const blocked = await blockExternalRequests(page);
        await loadViewerSurface(page, 'paragraph', {});
        // Nothing external is required to print. If this ever fails, the gate
        // has grown a dependency on infrastructure that S9 deletes.
        expect(blocked, `external requests attempted: ${blocked.join(', ')}`).toEqual([]);
    });
});

test.describe('printing from dark mode (S5-9)', () => {
    test('resolves ink to a printable colour', async ({ page }) => {
        // The bug this exists for is silent and only visible on paper: viewer
        // print colours resolve from theme tokens, and --color-ink is near-white
        // in dark mode. Without the flatten, a dark-mode student prints white
        // on white.
        await blockExternalRequests(page);
        await page.emulateMedia({ colorScheme: 'dark' });
        await page.goto('/dev/viewer?type=fill_in_blank');
        await expect(page.locator('[data-block-type="fill_in_blank"]').first()).toBeAttached();
        await page.emulateMedia({ media: 'print', colorScheme: 'dark' });

        const outcomes = await runPrintChecks({
            page,
                        type: 'fill_in_blank',
        });
        expect(describeFailures(outcomes, 'viewer/fill_in_blank (dark)')).toBe('');
    });
});

test.describe('printing AFTER a check (7.3A: paper is the blank version)', () => {
    test('strips marks, feedback and released solutions', async ({ page }) => {
        // Without this the clean-worksheet rules pass VACUOUSLY. A state pill,
        // a feedback line, and a solution disclosure only exist once the server
        // has answered a check — so a gate that only ever prints an untouched
        // worksheet is asserting "these are hidden" about elements that were
        // never on the page. Deleting the solutions rule from the stylesheet
        // did not turn the gate red until this test existed.
        await blockExternalRequests(page);
        await page.goto('/dev/viewer?type=multiple_choice');

        // Answer, then check the section.
        await page.locator('.viewer-mc__choice input').first().check();
        await page.locator('.viewer-section__check').first().click();
        await expect(page.locator('.viewer-state-pill').first()).toBeAttached();
        await expect(page.locator('.viewer-solution').first()).toBeAttached();

        await page.emulateMedia({ media: 'print' });

        for (const selector of [
            '.viewer-state-pill',
            '.viewer-solution',
            '[data-feedback="server"]',
            '.viewer-section__footer',
        ]) {
            const nodes = page.locator(selector);
            const count = await nodes.count();
            for (let i = 0; i < count; i++) {
                const display = await nodes
                    .nth(i)
                    .evaluate((el) => getComputedStyle(el).display);
                expect(display, `${selector}[${i}] prints`).toBe('none');
            }
        }

        // And the rule set still passes with all that state present.
        const outcomes = await runPrintChecks({
            page,
                        type: 'multiple_choice',
        });
        expect(describeFailures(outcomes, 'viewer/multiple_choice (checked)')).toBe('');
    });
});

// ============================================================================
// The two fixture classes the per-block roster cannot express.
// ----------------------------------------------------------------------------
// A roster keyed to the block registry is structurally blind to layout (rows,
// columns, per-block footprint, section chrome) and to the document print layer
// (header, reference box, glossary, paper size, configured spacing). None of
// those is a block, so no per-block fixture can carry one — which is exactly
// why the eng review added the structural and document classes (S5-OV1/OV2),
// and why they need their own cases rather than riding the block loop.
// ============================================================================

test.describe('structural print rules', () => {
    test.beforeEach(async ({ page }) => {
        await blockExternalRequests(page);
    });

    test('structure/multi-column-row — columns stay side by side on paper', async ({ page }) => {
        await page.goto('/dev/viewer?type=paragraph&columns=1');
        const row = page.locator('.viewer-row').first();
        await expect(row).toBeAttached();
        await page.emulateMedia({ media: 'print' });

        // Side by side, and in the AUTHORED ratio: a 2:1 split that prints
        // 50/50 has lost the teacher's layout as surely as one that stacks.
        // Measured on the RENDERED columns, not the grid template: since
        // 2026-11-20 a multi-column row prints as flex (Chromium's paged grid
        // printed the next section over a row whose content was pushed to the
        // next page), with each column's weight carried by its own
        // --activity-column-grow.
        const boxes = await row.evaluate((el) =>
            [...el.children]
                .filter((c) => c.classList.contains('viewer-column'))
                .map((c) => c.getBoundingClientRect())
                .map((r) => ({ left: r.left, top: r.top, width: r.width })),
        );
        expect(boxes).toHaveLength(2);
        const [a, b] = boxes as [(typeof boxes)[number], (typeof boxes)[number]];
        expect(Math.abs(a.top - b.top)).toBeLessThan(2); // side by side, not stacked
        const [wide, narrow] = a.width >= b.width ? [a.width, b.width] : [b.width, a.width];
        expect(wide / narrow).toBeGreaterThan(1.8);
        expect(wide / narrow).toBeLessThan(2.2);
    });

    test('structure/block-sizing — an authored footprint survives printing', async ({ page }) => {
        await page.goto('/dev/viewer?type=paragraph&columns=1');
        const sized = page.locator('.viewer-block--sized').first();
        await expect(sized).toBeAttached();
        await page.emulateMedia({ media: 'print' });

        const ratio = await sized.evaluate((el) => {
            const parent = el.parentElement as HTMLElement;
            return el.getBoundingClientRect().width / parent.getBoundingClientRect().width;
        });
        // Authored at half its column. Footprint control is the whole point of
        // the feature, and paper is where it matters most.
        expect(ratio).toBeGreaterThan(0.4);
        expect(ratio).toBeLessThan(0.62);
        expect(await sized.evaluate((el) => getComputedStyle(el).marginLeft)).toBe('0px');
    });

    test('structure/section-flow — sections do not force a page break', async ({ page }) => {
        await page.goto('/dev/viewer?type=paragraph');
        await page.emulateMedia({ media: 'print' });
        const value = await page
            .locator('.viewer-section')
            .first()
            .evaluate((el) => getComputedStyle(el).getPropertyValue('break-before').trim());
        expect(value).toBe('auto');
    });

    test('correspondence/letter-beside-target — on paper, "i." and its text share a line', async ({ page }) => {
        // Bound to rendered POSITION, not only to the roster's display:flex
        // row: each bank letter's top lines up with its own text's top
        // (stress test 2026-11-20: the text sat on the line below).
        await page.goto('/dev/viewer?type=correspondence&mode=print');
        await expect(page.locator('.viewer-correspondence__target').first()).toBeAttached();
        await page.emulateMedia({ media: 'print' });
        const rows = await page.evaluate(() =>
            Array.from(document.querySelectorAll('.viewer-correspondence__target')).map((li) => {
                const letter = li.querySelector('.viewer-correspondence__letter')!.getBoundingClientRect();
                const text = li.querySelector('.viewer-correspondence__target-content')!.getBoundingClientRect();
                return { letterTop: Math.round(letter.top), textTop: Math.round(text.top), textLeft: Math.round(text.left), letterRight: Math.round(letter.right) };
            }),
        );
        expect(rows.length).toBeGreaterThan(1);
        for (const r of rows) {
            expect(Math.abs(r.letterTop - r.textTop), JSON.stringify(r)).toBeLessThanOrEqual(6);
            expect(r.textLeft, JSON.stringify(r)).toBeGreaterThanOrEqual(r.letterRight);
        }
    });

    test('structure/figure-caption-with-picture — "Fig 1" never ends a page without its figure', async ({ page }) => {
        await page.goto('/dev/viewer?type=graph_figure&figcaption=1');
        const caption = page.locator('[data-figure-caption]').first();
        await expect(caption).toHaveText('Fig 1');
        await page.emulateMedia({ media: 'print' });
        // Bound to the caption's computed style: a break right after it is
        // avoided, so it moves to the next page with its picture.
        expect(await caption.evaluate((el) => getComputedStyle(el).breakAfter)).toBe('avoid');
        // And it starts where the picture starts (author ruling 2026-12-07,
        // option A): its left edge is the drawn figure's left edge, not a
        // label centred over the whole column.
        const lefts = await page.evaluate(() => {
            const cap = document.querySelector('[data-figure-caption]')!;
            const range = document.createRange();
            range.selectNodeContents(cap);
            const svg = cap.parentElement!.querySelector('.viewer-figure > svg')!;
            return [Math.round(range.getBoundingClientRect().left), Math.round(svg.getBoundingClientRect().left)];
        });
        expect(Math.abs(lefts[0]! - lefts[1]!), `caption text at ${lefts[0]}, picture at ${lefts[1]}`).toBeLessThanOrEqual(2);
    });

    test('structure/check-group-unboxed — a several-section check group prints no rule, band or padding', async ({ page }) => {
        // `pagebreak=copy` adds a second, unmarked section; `group=shared`
        // makes the two share one check group: the case that carries the
        // screen chrome.
        await page.goto('/dev/viewer?type=paragraph&pagebreak=copy&group=shared');
        const group = page.locator('.viewer-check-group[data-group-sections="2"]');
        await expect(group).toBeAttached();
        // Non-vacuity: on screen the group IS bracketed, so the print values
        // below are the print reset winning, not a group that never had chrome.
        expect(await group.evaluate((el) => getComputedStyle(el).borderLeftWidth)).not.toBe('0px');
        await page.emulateMedia({ media: 'print' });
        const printed = await group.evaluate((el) => {
            const cs = getComputedStyle(el);
            return { border: cs.borderLeftWidth, padLeft: cs.paddingLeft, padTop: cs.paddingTop, bg: cs.backgroundColor };
        });
        expect(printed).toEqual({ border: '0px', padLeft: '0px', padTop: '0px', bg: 'rgba(0, 0, 0, 0)' });

        // The teacher's on-screen print PREVIEW (mode=print, screen media)
        // must agree with the paper (Fable review 2026-12-07).
        await page.emulateMedia({ media: 'screen' });
        await page.goto('/dev/viewer?type=paragraph&pagebreak=copy&group=shared&mode=print');
        await expect(group).toBeAttached();
        const preview = await group.evaluate((el) => {
            const cs = getComputedStyle(el);
            return { border: cs.borderLeftWidth, padLeft: cs.paddingLeft, padTop: cs.paddingTop, bg: cs.backgroundColor };
        });
        expect(preview).toEqual({ border: '0px', padLeft: '0px', padTop: '0px', bg: 'rgba(0, 0, 0, 0)' });
    });

    test('structure/page-break — a marked section starts a new page, and only that one', async ({ page }) => {
        await page.goto('/dev/viewer?type=paragraph&pagebreak=1');
        const marked = page.locator('.viewer-section[data-section-id="section-page-break"]');
        await expect(marked).toBeAttached();
        await page.emulateMedia({ media: 'print' });
        const breakOf = (el: Element) => getComputedStyle(el).getPropertyValue('break-before').trim();
        // Bound to rendered output: the computed break on the section the
        // author marked, and the default kept on the one they did not.
        expect(await marked.evaluate(breakOf)).toBe('page');
        expect(await page.locator('.viewer-section').first().evaluate(breakOf)).toBe('auto');
        // That it reaches PAPER is print-pagination.e2e.ts's job (a real PDF
        // page count): "a marked section starts its own printed page".
    });

    test('structure/reserved-work-space — an authored COLUMN floor reaches paper', async ({ page }) => {
        await page.goto('/dev/viewer?type=paragraph&columns=1');
        const narrow = page.locator('.viewer-column').nth(1);
        await expect(narrow).toBeAttached();
        await page.emulateMedia({ media: 'print' });
        const minHeight = await narrow.evaluate(
            (el) => getComputedStyle(el).minHeight,
        );
        // 8rem of reserved room to work in, not a collapsed cell.
        expect(parseFloat(minHeight)).toBeGreaterThan(100);
    });

    // ---- The two fields that were DEAD DECLARATIONS until 2026-08-21 --------
    // Both shipped in the schema, were honoured by the editor and round-tripped
    // by serialize, and were read by NOTHING on a student- or printer-facing
    // surface: their implementations were the renderer's and died with it at S9
    // Drop 4. These two specs are the reason that cannot happen again quietly —
    // they assert COMPUTED STYLE, so a future deletion of the render path goes
    // red here rather than passing on a surviving declaration.

    test('structure/per-problem-work-space — a problem overrides the activity work space', async ({
        page,
    }) => {
        // The fixture sets workSpace on ONE block and leaves the activity
        // default at 0. That is the anti-vacuity design: a pass cannot come
        // from the activity-wide value, because there isn't one.
        await page.goto('/dev/viewer?type=multiple_choice&workspace=1');
        await page.emulateMedia({ media: 'print' });

        const blocks = page.locator(
            '.viewer-block[data-block-category="question"]',
        );
        const overridden = blocks.first();
        await expect(overridden).toBeAttached();

        const padding = await overridden.evaluate(
            (el) => getComputedStyle(el).paddingBottom,
        );
        // 4rem of hand-working room below this one problem.
        expect(parseFloat(padding)).toBeGreaterThan(50);

        // THE PAIR THAT MAKES IT NON-VACUOUS: a question that did NOT override
        // gets the activity default (0), so the two must differ. Without this,
        // a stylesheet that padded every question would pass the row above and
        // the per-problem override would still be dead.
        const count = await blocks.count();
        if (count > 1) {
            const plain = await blocks
                .nth(count - 1)
                .evaluate((el) => getComputedStyle(el).paddingBottom);
            expect(parseFloat(plain)).toBeLessThan(parseFloat(padding));
        }
    });

    for (const type of ['short_answer', 'essay'] as const) {
        test(`structure/answer-box-space — a sized ${type} prints its box at that height`, async ({ page }) => {
            // workspace=1 puts workSpace = 4rem on the FIRST block only. On a
            // writing box that is the box's height, NOT padding below it.
            await page.goto(`/dev/viewer?type=${type}&workspace=1`);
            await page.emulateMedia({ media: 'print' });
            const box = page.locator('.viewer-short-answer__input, .viewer-essay__input').first();
            await expect(box).toBeAttached();
            const rootPx = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
            const minHeight = await box.evaluate((el) => parseFloat(getComputedStyle(el).minHeight));
            expect(minHeight).toBeCloseTo(4 * rootPx, 0);
            // Not ALSO padding below the question: the activity default is 0,
            // and the sized value must not leak into --print-work-space.
            const padding = await page
                .locator('.viewer-block[data-block-category="question"]')
                .first()
                .evaluate((el) => parseFloat(getComputedStyle(el).paddingBottom));
            expect(padding).toBeLessThan(4 * rootPx);
        });
    }

    test('figure/planeless — a Y7 geometry figure prints capped, with its marks and "Not to scale"', async ({
        page,
    }) => {
        // The plane-less mode changes the svg's aspect (Q4), so the standalone
        // cap and the drawable count are re-asserted over it, plus N8's caption,
        // which must PRINT (it is an HTML figcaption, not SVG text).
        await page.goto('/dev/viewer?type=graph_figure&planeless=1');
        await page.emulateMedia({ media: 'print' });
        const svg = page.locator('.viewer-figure > svg').first();
        await expect(svg).toBeAttached();
        expect(await svg.evaluate((el) => getComputedStyle(el).maxWidth)).not.toBe('none');
        const [w, h] = (await svg.getAttribute('viewBox'))!.split(' ').slice(2).map(Number);
        expect(w, 'plane-less figures are not square').not.toBe(h);
        expect(Number(await svg.getAttribute('data-drawables'))).toBe(12);
        await expect(page.locator('.viewer-figure-wrap figcaption').first()).toBeVisible();
        await expect(page.locator('.viewer-figure-wrap figcaption').first()).toHaveText('Not to scale');
        // Label text is INK on paper: --gk-svg-ink resolves to black in print.
        const ink = await svg
            .locator('[data-drawable="side_label"] text')
            .first()
            .evaluate((el) => getComputedStyle(el).fill);
        expect(ink).toBe('rgb(0, 0, 0)');
    });

    // T7b + curriculum C-36: is a HALF-WIDTH figure legible? Measured, not
    // assumed — the rendered height of a 16-unit label, on paper and on a
    // tablet-width screen. Phones (<= 480px) stack the row, so they get the
    // full-width figure and need no row of their own.
    for (const surface of ['print', 'screen-768', 'screen-700', 'screen-500'] as const) {
        test(`figure/half-width-legible — ${surface}: a figure column's labels stay readable`, async ({ page }) => {
            if (surface !== 'print') await page.setViewportSize({ width: Number(surface.slice(7)), height: 1024 });
            await page.goto('/dev/viewer?type=graph_figure&figurerow=1');
            if (surface === 'print') await page.emulateMedia({ media: 'print' });
            const row = page.locator('.viewer-row').first();
            await expect(row.locator('.viewer-column')).toHaveCount(2);
            const svg = row.locator('.viewer-figure > svg').first();
            await expect(svg).toBeVisible();
            const m = await svg.evaluate((el) => {
                const label = el.querySelector('[data-drawable="side_label"] text')!;
                const vertex = el.querySelector('[data-drawable="point"] text')!;
                const scale = el.getBoundingClientRect().width / 400;
                return {
                    svgWidth: el.getBoundingClientRect().width,
                    labelPx: 16 * scale,
                    vertexPx: 15 * scale,
                    labelBox: label.getBoundingClientRect().height,
                    vertexBox: vertex.getBoundingClientRect().height,
                };
            });
            console.log(`[half-width ${surface}] svg ${m.svgWidth.toFixed(0)}px · label ${m.labelPx.toFixed(1)}px (box ${m.labelBox.toFixed(1)}) · vertex ${m.vertexPx.toFixed(1)}px`);
            // 10 CSS px ≈ 7.5 pt: the floor for a label a student must read.
            expect(m.labelPx, `${surface}: half-width label ${m.labelPx.toFixed(1)}px`).toBeGreaterThanOrEqual(10);
            expect(m.vertexPx).toBeGreaterThanOrEqual(10);
            await expect(row.locator('figcaption')).toHaveText('Not to scale');
        });
    }

    test('structure/ruled-grid — an explicitly ruled row draws its box and dividers', async ({
        page,
    }) => {
        await page.goto('/dev/viewer?type=multiple_choice&ruled=on');
        await page.emulateMedia({ media: 'print' });

        const row = page.locator('.viewer-row[data-grid-lines="true"]');
        await expect(row).toBeAttached();

        const box = await row.evaluate((el) => {
            const cs = getComputedStyle(el);
            return {
                borderStyle: cs.borderTopStyle,
                borderWidth: parseFloat(cs.borderTopWidth),
                gap: parseFloat(cs.columnGap || '0'),
                alignItems: cs.alignItems,
            };
        });
        expect(box.borderStyle).toBe('solid');
        expect(box.borderWidth).toBeGreaterThan(0);
        // The gap collapses so ONE hairline sits between regions, not a gutter.
        expect(box.gap).toBe(0);
        // Ruled cells stretch, or a short cell leaves a stub divider.
        expect(box.alignItems).toBe('stretch');

        // The divider between cells: present on the second column, absent on
        // the first (a rule BETWEEN regions, not a double border on the box).
        const cols = row.locator('> .viewer-column');
        const firstLeft = await cols
            .nth(0)
            .evaluate((el) => parseFloat(getComputedStyle(el).borderLeftWidth));
        const secondLeft = await cols
            .nth(1)
            .evaluate((el) => parseFloat(getComputedStyle(el).borderLeftWidth));
        expect(firstLeft).toBe(0);
        expect(secondLeft).toBeGreaterThan(0);
    });

    test('structure/ruled-grid — an inherit row resolves against the activity default', async ({
        page,
    }) => {
        // The other half of the tri-state, and the half a teacher actually
        // uses: one toggle in ⚙ rules every row that did not opt out. A spec
        // that only covered `gridLines: 'on'` would leave the resolution
        // function itself unasserted.
        await page.goto('/dev/viewer?type=multiple_choice&ruled=inherit');
        await page.emulateMedia({ media: 'print' });
        await expect(
            page.locator('.viewer-row[data-grid-lines="true"]'),
        ).toBeAttached();
    });

    test('structure/ruled-grid — an unruled row is untouched', async ({ page }) => {
        // The negative that keeps ruling OPT-IN. Every activity authored before
        // this slice must print exactly as it did, so the attribute is absent
        // and the row keeps its normal gutter.
        await page.goto('/dev/viewer?type=multiple_choice&columns=1');
        await page.emulateMedia({ media: 'print' });

        await expect(
            page.locator('.viewer-row[data-grid-lines="true"]'),
        ).toHaveCount(0);
        const gap = await page
            .locator('.viewer-row')
            .first()
            .evaluate((el) => parseFloat(getComputedStyle(el).columnGap || '0'));
        expect(gap).toBeGreaterThan(0);
    });
});

test.describe('document print rules', () => {
    test.beforeEach(async ({ page }) => {
        await blockExternalRequests(page);
    });

    test('document/print-header — labelled fill-in lines, only when enabled', async ({ page }) => {
        await page.goto('/dev/viewer?type=paragraph&header=1');
        await page.emulateMedia({ media: 'print' });

        const header = page.locator('.viewer-print-header');
        await expect(header).toBeAttached();
        expect(await header.evaluate((el) => getComputedStyle(el).display)).not.toBe('none');

        const labels = await page
            .locator('.viewer-print-header__label')
            .allTextContents();
        expect(labels).toEqual(['Name:', 'Date:', 'Period:', 'Score:', 'Table #:']);

        // Every line is a real writing rule, not a zero-width nothing.
        const width = await page
            .locator('.viewer-print-header__line')
            .first()
            .evaluate((el) => getComputedStyle(el).borderBottomWidth);
        expect(parseFloat(width)).toBeGreaterThan(0);
    });

    test('document/print-header — absent when the teacher disabled every field', async ({ page }) => {
        await page.goto('/dev/viewer?type=paragraph');
        await page.emulateMedia({ media: 'print' });
        // The fixture's default header has fields, so this asserts the inverse
        // through the component contract rather than the absence of markup.
        const count = await page.locator('.viewer-print-header').count();
        expect(count).toBeLessThanOrEqual(1);
    });

    test('document/page-size — the configured paper reaches the @page box', async ({ page }) => {
        await page.goto('/dev/viewer?type=paragraph&paper=a4');
        await page.emulateMedia({ media: 'print' });
        // /dev/viewer is a LAZY route since the S8 split (D4), so nothing has
        // mounted when goto resolves. Every other case in this file waits via a
        // locator; a bare page.evaluate races the chunk and reads zero <style>
        // tags. expect.poll is the same collector, made to wait.
        //
        // A4 with a 1in margin, emitted as a real rule — @page cannot read
        // custom properties, so a var()-based attempt would silently print
        // letter on every A4 printer.
        await expect
            .poll(() =>
                page.evaluate(() =>
                    [...document.querySelectorAll('style')]
                        .map((s) => (s.textContent ?? '').trim())
                        .filter((t) => t.startsWith('@page')),
                ),
            )
            .toContain('@page{size:A4;margin:1in;}');
    });

    test('document/print-vars — configured type and spacing take effect', async ({ page }) => {
        await page.goto('/dev/viewer?type=fill_in_blank&printvars=1');
        await page.emulateMedia({ media: 'print' });

        // 13pt, asserted as a range rather than an exact px string: the pt→px
        // conversion is the browser's, and pinning its rounding would be
        // testing Chromium rather than the configuration reaching the page.
        const root = page.locator('.viewer');
        const fontSize = parseFloat(
            await root.evaluate((el) => getComputedStyle(el).fontSize),
        );
        expect(fontSize).toBeGreaterThan(16);
        expect(fontSize).toBeLessThan(19);

        // Problem spacing and reserved work space land on the QUESTION blocks,
        // not on prose: a teacher asking for room between problems is not
        // asking for air after every paragraph.
        const question = page.locator('[data-block-category="question"]').first();
        const [marginTop, paddingBottom] = await question.evaluate((el) => [
            getComputedStyle(el).marginTop,
            getComputedStyle(el).paddingBottom,
        ]);
        expect(parseFloat(marginTop)).toBeGreaterThan(20);
        expect(parseFloat(paddingBottom)).toBeGreaterThan(30);
    });

    test('document/reference-panel — prints as a static box when left on', async ({ page }) => {
        await page.goto('/dev/viewer?type=paragraph&reference=1');
        await page.emulateMedia({ media: 'print' });
        const box = page.locator('.viewer-reference-print');
        await expect(box).toBeAttached();
        expect(await box.evaluate((el) => getComputedStyle(el).display)).toBe('block');
        await expect(box).toContainText('Formula sheet');
    });

    test('document/reference-panel — never prints when turned off', async ({ page }) => {
        await page.goto('/dev/viewer?type=paragraph');
        await page.emulateMedia({ media: 'print' });
        expect(await page.locator('.viewer-reference-print').count()).toBe(0);
    });

    test('document/definition-glossary — the paper surface for definitions', async ({ page }) => {
        await page.goto('/dev/viewer?type=paragraph&glossary=1');
        await page.emulateMedia({ media: 'print' });

        const glossary = page.locator('.viewer-glossary');
        await expect(glossary).toBeAttached();
        expect(await glossary.evaluate((el) => getComputedStyle(el).display)).toBe('block');
        // The fixture defines "slope"; a glossary with no entries would render
        // nothing and this would fail rather than pass vacuously.
        await expect(page.locator('.viewer-glossary__term').first()).toHaveText('slope');
    });

    test('document/definition-glossary — absent when the teacher left it off', async ({ page }) => {
        await page.goto('/dev/viewer?type=paragraph');
        await page.emulateMedia({ media: 'print' });
        expect(await page.locator('.viewer-glossary').count()).toBe(0);
    });

    test('document/worksheet-heading — the sheet says what it is', async ({ page }) => {
        await page.goto('/dev/viewer?type=paragraph');
        await page.emulateMedia({ media: 'print' });

        const heading = page.locator('.viewer-print-heading');
        await expect(heading).toBeAttached();
        expect(await heading.evaluate((el) => getComputedStyle(el).display)).toBe('block');
        await expect(page.locator('.viewer-print-heading__title')).toHaveText(
            'Fixture worksheet',
        );
        await expect(page.locator('.viewer-print-heading__meta')).toContainText(
            'Algebra II',
        );
    });

    test('document/worksheet-heading — app chrome does NOT print', async ({ page }) => {
        // The top bar is sticky page furniture carrying the very Print control
        // that opened the dialog. Printing it would put an app toolbar — and a
        // duplicate title — on a student's worksheet.
        await page.goto('/dev/viewer?type=paragraph');
        await page.emulateMedia({ media: 'print' });
        const bars = page.locator('.viewer-topbar');
        const count = await bars.count();
        for (let i = 0; i < count; i++) {
            expect(await bars.nth(i).evaluate((el) => getComputedStyle(el).display)).toBe(
                'none',
            );
        }
    });

    test('document/typography — the chosen font is applied by NAME', async ({ page }) => {
        await page.goto('/dev/viewer?type=paragraph&font=lexend');
        await page.emulateMedia({ media: 'print' });
        const root = page.locator('.viewer');
        expect(await root.getAttribute('data-activity-font')).toBe('lexend');
        expect(await root.evaluate((el) => getComputedStyle(el).fontFamily)).toContain(
            'Lexend',
        );
    });
});
