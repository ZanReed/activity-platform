// =============================================================================
// print-regressions.e2e.ts — guards for what the print stress test found
// -----------------------------------------------------------------------------
// The 2026-12-07 print stress test (docs/walkthrough/print-stress-findings.md,
// harness scripts/print-stress/) found defects that only appear in
// COMBINATIONS — a faded example in a third-width column, a figure bank of a
// correspondence, the teacher's route rather than /dev/viewer — which the
// per-block print fixtures never build. Each test here is one fixed finding,
// written as markdown through the batch importer, served on the surface where
// it broke, and asserted on rendered output under print media. Each was
// mutation-tested once: reverting its fix turns it red.
//
// Platform-independent on purpose (computed values and box geometry, never
// page counts or pixels), so it runs in CI's Linux student lane.
// =============================================================================

import { test, expect } from '@playwright/test';
import { columnSpills, loadPrintPipeline, openOnSurface, type PrintPipeline } from '../helpers/printCorpus';

let pipeline: PrintPipeline;
test.beforeAll(async () => {
    pipeline = await loadPrintPipeline();
});

const meta = (title: string) => ['```meta', `title: ${title}`, 'course: Print regressions', '```', ''].join('\n');

test('#5 — nothing in a three-column row spills into the next column on paper', async ({ page }) => {
    const md = [
        meta('Three up'),
        '# Three up {checkpoint}',
        '',
        '```faded',
        'title: Solve $5x + 4 = 29$',
        'Subtract 4.',
        '$$5x = 25$$',
        'Divide by 5: x = {{=5}}',
        '```',
        '',
        '```objectives',
        '- Solve linear equations',
        '- Graph lines',
        '```',
        '',
        'Solve $x + 7 = 15$: {{=8}}',
    ].join('\n');
    const { doc } = pipeline.authored(md, 'regressions/three-up.md', { columnize: [{ section: 'Three up', n: 3 }] });
    await openOnSurface(page, pipeline, doc, { kind: 'sheet' });
    // Letter at 0.5in margins: the width the paper lays the row out at.
    await page.setViewportSize({ width: 720, height: 960 });
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('[data-column-count="3"]')).toHaveCount(1);
    expect(await columnSpills(page)).toEqual([]);
});

test('#10 — a glossary picture is capped so it cannot run off its page', async ({ page }) => {
    const md = [
        meta('Glossary picture'),
        'A [[tall word]] needs a picture.',
        '',
        '```definitions',
        'term: Tall word',
        'A word whose definition is a tall figure.',
        '![A tall figure](https://placehold.co/200x1000?text=tall)',
        '```',
    ].join('\n');
    const { doc } = pipeline.authored(md, 'regressions/glossary.md', { print: { printDefinitionGlossary: true } });
    await openOnSurface(page, pipeline, doc, { kind: 'sheet' });
    await page.emulateMedia({ media: 'print' });
    const img = page.locator('.viewer-glossary__image');
    await expect(img).toHaveCount(1);
    await expect.poll(() => img.evaluate((el) => (el as HTMLImageElement).complete)).toBe(true);
    // Bound to the rendered box, not only the declaration: 6in at 96px/in.
    expect(await img.evaluate((el) => Math.round(el.getBoundingClientRect().height))).toBeLessThanOrEqual(576);
});

test('#12 — a correspondence column label stays with its cards', async ({ page }) => {
    const md = [
        meta('Correspondence label'),
        '```correspond',
        'prompt: Match each equation to its graph and description.',
        'columns: Graph | Description',
        'y = 2x | graph: line y = 2x | rises',
        'y = 3 | graph: line y = 3 | flat',
        '```',
    ].join('\n');
    const { doc } = pipeline.authored(md, 'regressions/correspond.md');
    await openOnSurface(page, pipeline, doc, { kind: 'sheet' });
    await page.emulateMedia({ media: 'print' });
    const headers = page.locator('.viewer-correspondence__bank-header');
    await expect(headers).toHaveCount(2);
    expect(await headers.evaluateAll((els) => els.map((el) => getComputedStyle(el).breakAfter))).toEqual(['avoid', 'avoid']);
    // …and the question itself stays with what follows it (2026-12-08).
    expect(await page.locator('.viewer-correspondence__prompt').evaluate((el) => getComputedStyle(el).breakAfter)).toBe('avoid');
});

test('#14 — the teacher print route adds no padding inside the teacher margins', async ({ page }) => {
    const { doc } = pipeline.authored([meta('Padding'), 'Solve $x + 1 = 3$: {{=2}}'].join('\n'), 'regressions/padding.md');
    await openOnSurface(page, pipeline, doc, { kind: 'sheet' });
    const main = page.locator('main.activity-print');
    // Non-vacuity: the screen page IS padded, so 0 below is the print rule.
    expect(await main.evaluate((el) => getComputedStyle(el).paddingLeft)).not.toBe('0px');
    await page.emulateMedia({ media: 'print' });
    expect(await main.evaluate((el) => { const cs = getComputedStyle(el); return [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft]; })).toEqual(['0px', '0px', '0px', '0px']);
});

test('#3 — the answer key prints a long blank answer in full', async ({ page }) => {
    const answer = 'the quick brown fox jumps over the lazy dog and keeps running across the whole page';
    const { doc } = pipeline.authored([meta('Long key'), `A long answer on a short line: {{${answer}}}`].join('\n'), 'regressions/long-key.md');
    await openOnSurface(page, pipeline, doc, { kind: 'key' });
    await page.setViewportSize({ width: 720, height: 960 });
    await page.emulateMedia({ media: 'print' });
    const key = page.locator('.viewer-blank__input[data-answer-key]');
    await expect(key).toHaveCount(1);
    // Bound to what is VISIBLE: the whole text, and nothing scrolled out of
    // its box (an <input> reported the right .value while printing 22 letters).
    expect(await key.evaluate((el) => ({ text: el.textContent, clipped: el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1 }))).toEqual({ text: answer, clipped: false });
});

test('#15 — the answer key typesets a fraction gap answer', async ({ page }) => {
    const md = [meta('Fraction gap'), 'Complete the step.', '', '$$x = \\gap{\\frac{20}{2}}$$'].join('\n');
    const { doc } = pipeline.authored(md, 'regressions/fraction-gap.md');
    await openOnSurface(page, pipeline, doc, { kind: 'key' });
    const block = page.locator('[data-block-type="math_block"]').first();
    await expect(block.locator('.katex .mfrac')).toHaveCount(1);
    expect(await block.innerText()).not.toContain('/');
});

test('#4 — a writing box sized past a page is capped under one page', async ({ page }) => {
    const md = [meta('Giant box'), '```essay', 'prompt: Write at length.', '```', '', '```shortanswer', 'prompt: An ordinary box.', '```'].join('\n');
    const { doc } = pipeline.authored(md, 'regressions/giant-box.md', { workSpace: { essay: 75, short_answer: 10 } });
    await openOnSurface(page, pipeline, doc, { kind: 'sheet' });
    await page.emulateMedia({ media: 'print' });
    const heights = await page.evaluate(() => ({
        giant: Math.round(document.querySelector('.viewer-essay__input')!.getBoundingClientRect().height),
        ordinary: Math.round(document.querySelector('.viewer-short-answer__input')!.getBoundingClientRect().height),
    }));
    // A <textarea> cannot split across pages: past a page it ran off and the
    // next questions printed over it. 7in = 672px (#7: fits under the
    // heading on page 1 with its prompt); an ordinary size is exact.
    expect(heights.giant).toBeLessThanOrEqual(672);
    expect(heights.giant).toBeGreaterThan(620);
    expect(heights.ordinary).toBe(160);
});

test('#7 — the worksheet title and its course line stay on one page', async ({ page }) => {
    const { doc } = pipeline.authored([meta('Heading'), 'Solve $x + 1 = 3$: {{=2}}'].join('\n'), 'regressions/heading.md');
    await openOnSurface(page, pipeline, doc, { kind: 'sheet' });
    await page.emulateMedia({ media: 'print' });
    expect(await page.locator('.viewer-print-heading').evaluate((el) => getComputedStyle(el).breakInside)).toBe('avoid');
});

test('#3 — a keyed blank in a narrow table cell stays inside its cell', async ({ page }) => {
    const md = [meta('Key in a table'), '| x | 1 | 2 | 3 | 4 | 5 |', '|---|---|---|---|---|---|', '| y | {{=5}} | {{=8}} | {{=11}} | {{=14}} | {{=17}} |'].join('\n');
    const { doc } = pipeline.authored(md, 'regressions/key-table.md');
    await openOnSurface(page, pipeline, doc, { kind: 'key' });
    await page.setViewportSize({ width: 720, height: 960 });
    await page.emulateMedia({ media: 'print' });
    const out = await page.evaluate(() =>
        [...document.querySelectorAll('.viewer-table__cell')].flatMap((cell) => {
            const c = cell.getBoundingClientRect();
            return [...cell.querySelectorAll('[data-answer-key]')].map((k) => Math.round(k.getBoundingClientRect().right - c.right));
        }),
    );
    expect(out.length).toBe(5);
    for (const over of out) expect(over).toBeLessThanOrEqual(0);
});

test('#2 — a display equation wider than the page is scaled to fit it, not cut', async ({ page }) => {
    const long = String.raw`$$\left(x_1 + x_2 + x_3 + x_4 + x_5 + x_6 + x_7 + x_8 + x_9 + x_{10}\right)\left(y_1 + y_2 + y_3 + y_4 + y_5 + y_6 + y_7 + y_8 + y_9 + y_{10} + y_{11} + y_{12}\right) = \sum_{i=1}^{10}\sum_{j=1}^{12} x_i y_j$$`;
    const { doc } = pipeline.authored([meta('Long equation'), 'Expand.', '', long, '', '$$x = 1$$'].join('\n'), 'regressions/long-eq.md');
    await openOnSurface(page, pipeline, doc, { kind: 'student' });
    await page.setViewportSize({ width: 720, height: 960 });
    // The width is re-measured once web fonts settle; under load the switch
    // to print could beat that and see the fallback font's (narrower) width.
    await page.evaluate(() => document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => r(null)))));
    await page.emulateMedia({ media: 'print' });
    const fit = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('.viewer-math-block__render')].map((r) => {
            const range = document.createRange();
            range.selectNodeContents(r.querySelector('.katex-html')!);
            const content = range.getBoundingClientRect();
            const box = r.getBoundingClientRect();
            return { overflow: Math.round(content.right - box.right), fontSize: getComputedStyle(r.querySelector('.katex-display')!).fontSize, base: getComputedStyle(r).fontSize };
        }),
    );
    expect(fit).toHaveLength(2);
    // The long one shrank to its column; the short one kept its size.
    expect(fit[0]!.overflow).toBeLessThanOrEqual(1);
    expect(parseFloat(fit[0]!.fontSize)).toBeLessThan(parseFloat(fit[0]!.base));
    expect(fit[1]!.fontSize).toBe(fit[1]!.base);
});

test('#13 — an empty in-equation gap leaves room to write a number', async ({ page }) => {
    const { doc } = pipeline.authored([meta('Gap room'), 'Complete the step.', '', '$$4x = \\gap{20}$$'].join('\n'), 'regressions/gap-room.md');
    await openOnSurface(page, pipeline, doc, { kind: 'sheet' });
    await page.emulateMedia({ media: 'print' });
    const box = await page.locator('[data-block-type="math_block"] .katex .fbox').first().evaluate((el) => {
        const size = parseFloat(getComputedStyle(el).fontSize);
        const r = el.getBoundingClientRect();
        return { wide: r.width / size, tall: r.height / size };
    });
    // At least two ems wide and most of a line tall: `\square` was under one
    // em, and a phantom with no height drew a slot too shallow to write in.
    expect(box.wide).toBeGreaterThan(2);
    expect(box.tall).toBeGreaterThan(0.7);
});

test('#19 — a header row repeats on every page a long table runs onto', async ({ page }) => {
    const rows = Array.from({ length: 8 }, (_, i) => `| ${i + 1} | ${(i + 1) ** 2} |`);
    const { doc } = pipeline.authored([meta('Table header'), '| n | n squared |', '|---|---|', ...rows].join('\n'), 'regressions/table-header.md');
    await openOnSurface(page, pipeline, doc, { kind: 'sheet' });
    // The browser repeats a <thead> on each printed page; a header row inside
    // <tbody> printed once. Bound to the DOM the print engine reads.
    const head = page.locator('.viewer-table__grid > thead > tr');
    await expect(head).toHaveCount(1);
    await expect(head.locator('th').first()).toHaveText('n');
    await expect(page.locator('.viewer-table__grid > tbody > tr')).toHaveCount(8);
});

test('#17 — a stored two-column print setting no longer turns the sheet into newspaper columns', async ({ page }) => {
    const md = [meta('Old columns'), '# Part A', '', 'One.', '', '## Part B {pagebreak}', '', 'Two.'].join('\n');
    const { doc } = pipeline.authored(md, 'regressions/old-columns.md', { print: { columns: 2 } });
    await openOnSurface(page, pipeline, doc, { kind: 'sheet' });
    await page.emulateMedia({ media: 'print' });
    // Multicol breaks no page, so every {pagebreak} was ignored. Retired.
    expect(await page.locator('.activity-print .viewer').first().evaluate((el) => getComputedStyle(el).columnCount)).toBe('auto');
    expect(await page.locator('.viewer-section[data-page-break]').evaluate((el) => getComputedStyle(el).breakBefore)).toBe('page');
});

test('#11 — tall content that splits anyway may split between its rows', async ({ page }) => {
    const md = [
        meta('Tall rows'),
        '```objectives',
        '- Goal one',
        '- Goal two',
        '```',
        '',
        '```match',
        'prompt: Match each graph to its equation.',
        'graph: line y = x -> y = x',
        'graph: line y = -x -> y = -x',
        '```',
        '',
        '```match',
        'prompt: An ordinary matching question.',
        'one = 1',
        'two = 2',
        '```',
    ].join('\n');
    const { doc } = pipeline.authored(md, 'regressions/tall-rows.md');
    await openOnSurface(page, pipeline, doc, { kind: 'sheet' });
    await page.emulateMedia({ media: 'print' });
    const breaks = await page.evaluate(() => ({
        objectives: getComputedStyle(document.querySelector("[data-block-wrapper='learning_objectives']")!).breakInside,
        objectiveItem: getComputedStyle(document.querySelector('.viewer-objectives__item')!).breakInside,
        matching: [...document.querySelectorAll("[data-block-wrapper='matching']")].map((el) => getComputedStyle(el).breakInside),
    }));
    // A column of graph ITEMS may split like a figure bank; plain matching
    // still keeps whole; every objective and item row stays whole.
    expect(breaks).toEqual({ objectives: 'auto', objectiveItem: 'avoid', matching: ['auto', 'avoid'] });
});

test('#1 — images far down the page load by themselves once it settles, so Ctrl+P finds them', async ({ page }) => {
    const filler = Array.from({ length: 40 }, (_, i) => `Paragraph ${i + 1} pushes the pictures far below the first screen.`).join('\n\n');
    const md = [meta('Far images'), filler, '', '```mc', 'prompt: Which picture?', '( ) ![one](https://placehold.co/120x90?text=one)', '(x) ![two](https://placehold.co/120x90?text=two)', '```', '', '![A far picture](https://placehold.co/300x200?text=far)'].join('\n');
    const { doc } = pipeline.authored(md, 'regressions/far-images.md');
    await openOnSurface(page, pipeline, doc, { kind: 'student' });
    // No scrolling and no Print button: what Ctrl+P would get.
    const imgs = page.locator('.viewer img');
    await expect(imgs).toHaveCount(3);
    await expect
        .poll(() => imgs.evaluateAll((els) => els.map((el) => { const i = el as HTMLImageElement; return i.complete && i.naturalWidth > 0; })), { timeout: 15_000 })
        .toEqual([true, true, true]);
    expect(await imgs.evaluateAll((els) => els.map((el) => (el as HTMLImageElement).loading))).toEqual(['eager', 'eager', 'eager']);
});

test('#6 — a body picture taller than a page is capped so it fits under the title', async ({ page }) => {
    const md = [meta('Tall picture'), 'Look at the picture.', '', '![A tall picture](https://placehold.co/400x1400?text=tall)'].join('\n');
    const { doc } = pipeline.authored(md, 'regressions/tall-picture.md');
    await openOnSurface(page, pipeline, doc, { kind: 'sheet' });
    await page.emulateMedia({ media: 'print' });
    const img = page.locator('.viewer-image__img');
    await expect.poll(() => img.evaluate((el) => (el as HTMLImageElement).complete)).toBe(true);
    // 6in = 576px, and the width follows so the picture is not squashed.
    const box = await img.evaluate((el) => { const r = el.getBoundingClientRect(); return { h: Math.round(r.height), ratio: r.width / r.height }; });
    expect(box.h).toBeLessThanOrEqual(576);
    expect(Math.abs(box.ratio - 400 / 1400)).toBeLessThan(0.02);
});

test('F1 — Version B prints its own numbers inside the maths, not Version A\'s', async ({ page }) => {
    const md = [
        meta('Versions'),
        '```seed',
        'a: int 10..99',
        '```',
        '',
        'The number is {a}.',
        '',
        'Simplify $\\seed{a}x + 0$.',
        '',
        '$$\\seed{a} + 1$$',
    ].join('\n');
    const { doc } = pipeline.authored(md, 'regressions/versions.md');
    for (const version of [2, 3]) {
        // openOnSurface loads Version A and THEN switches: the path that kept
        // Version A's equations.
        await openOnSurface(page, pipeline, doc, { kind: 'sheet', version });
        const read = await page.evaluate(() => {
            const prose = /The number is (\d+)/.exec(document.querySelector('.viewer')!.textContent ?? '')?.[1];
            const maths = [...document.querySelectorAll('.viewer .katex-html')].map((k) => /(\d+)/.exec(k.textContent ?? '')?.[1]);
            return { prose, maths };
        });
        expect(read.prose).toBeDefined();
        expect(read.maths).toEqual([read.prose, read.prose]);
    }
});

test('F8 — a one-page teacher print is one page, starting at the margin', async ({ page }) => {
    const { doc } = pipeline.authored([meta('One page'), 'Solve $x + 1 = 3$: {{=2}}'].join('\n'), 'regressions/one-page.md');
    await openOnSurface(page, pipeline, doc, { kind: 'sheet' });
    const pdf = await page.pdf({ preferCSSPageSize: true });
    // Chromium writes one /Type /Page object per page (print-pagination.e2e.ts).
    expect(pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)?.length).toBe(1);
    await page.emulateMedia({ media: 'print' });
    expect(await page.locator('.activity-print__layout').evaluate((el) => getComputedStyle(el).marginTop)).toBe('0px');
});

// ---- Fable print stress pass F5–F10 (2026-12-08) ---------------------------

test('F5 — a key in a narrow table cell keeps each answer whole', async ({ page }) => {
    const md = [meta('Narrow table'), '# Three {checkpoint}', '', '| x | 1 | 2 | 3 | 4 | 5 |', '|---|---|---|---|---|---|', '| y | 5 | {{=11}} | {{=14}} | {{=17}} | {{=31.4}} |', '', 'Second.', '', 'Third.'].join('\n');
    const { doc } = pipeline.authored(md, 'regressions/narrow-table.md', { columnize: [{ section: 'Three', n: 3 }] });
    await openOnSurface(page, pipeline, doc, { kind: 'key' });
    await page.setViewportSize({ width: 720, height: 960 });
    await page.emulateMedia({ media: 'print' });
    // Decided at the print media change (R5-1): shrink to fit.
    await expect(page.locator('.viewer-table[data-print-fit="true"]')).toHaveCount(1);
    const keys = await page.locator('.viewer-table [data-answer-key]').evaluateAll((els) =>
        els.map((el) => {
            const lh = parseFloat(getComputedStyle(el).lineHeight) || parseFloat(getComputedStyle(el).fontSize) * 1.3;
            return { text: el.textContent, lines: Math.round(el.getBoundingClientRect().height / lh) };
        }),
    );
    expect(keys.map((k) => k.text)).toEqual(['11', '14', '17', '31.4']);
    for (const k of keys) expect(k.lines, k.text ?? '').toBeLessThanOrEqual(1);
    expect(await columnSpills(page)).toEqual([]);
});

test('F6 — a long word in a choice stays inside its column', async ({ page }) => {
    const word = 'Donaudampfschifffahrtselektrizitätenhauptbetriebswerkbauunterbeamtengesellschaft';
    const md = [meta('Long word'), '# Three {checkpoint}', '', '```mc', 'prompt: Which?', `(x) ${word}`, '( ) short', '```', '', '```match', 'prompt: Match.', `${word} = one`, 'two = 2', '```', '', 'Third.'].join('\n');
    const { doc } = pipeline.authored(md, 'regressions/long-word.md', { columnize: [{ section: 'Three', n: 3 }] });
    await openOnSurface(page, pipeline, doc, { kind: 'sheet' });
    await page.setViewportSize({ width: 720, height: 960 });
    await page.emulateMedia({ media: 'print' });
    expect(await columnSpills(page)).toEqual([]);
});

test('F7 — the student copy prints an equation with gaps like the teacher sheet', async ({ page }) => {
    const md = [meta('Gaps on the student copy'), 'Complete the steps.', '', '$$2x + 6 = 20 \\quad 2x = \\gap{14} \\quad x = \\gap{7}$$'].join('\n');
    const { doc } = pipeline.authored(md, 'regressions/student-gaps.md');
    await openOnSurface(page, pipeline, doc, { kind: 'student' });
    // The answer field is mounted on screen…
    await expect(page.locator('.viewer-math-block [data-math-prompts] math-field').first()).toBeAttached({ timeout: 15_000 });
    // …and on SCREEN only the field shows: the static render behind it is
    // hidden (two equations at once otherwise), yet still laid out, so its
    // width can be measured for the print fit (Fable review).
    const onScreen = page.locator('.viewer-math-block__render[data-field-mounted]');
    await expect(onScreen).toBeHidden();
    expect(await onScreen.evaluate((el) => el.scrollWidth)).toBeGreaterThan(0);
    await page.emulateMedia({ media: 'print' });
    // …and on paper the static equation prints in its place, with real boxes.
    expect(await page.locator('.viewer-math-block [data-math-prompts]').evaluate((el) => getComputedStyle(el).display)).toBe('none');
    const render = page.locator('.viewer-math-block__render[data-field-mounted]');
    await expect(render).toBeVisible();
    const boxes = await render.locator('.fbox').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().width / parseFloat(getComputedStyle(el).fontSize)));
    expect(boxes).toHaveLength(2);
    for (const w of boxes) expect(w).toBeGreaterThan(2);
});

test('F9 — a long custom header label wraps instead of shrinking the sheet', async ({ page }) => {
    const label = 'Teacher-and-class-and-period-and-room-and-group-and-table-number-all-in-one-label';
    const { doc } = pipeline.authored([meta('Header'), 'Solve $x + 1 = 3$: {{=2}}'].join('\n'), 'regressions/header.md', {
        // The pass's case: A4, 1.25in margins, 14pt — the label is wider
        // than the 5.77in of paper it has.
        print: { paperSize: 'a4', margin: 1.25, fontSize: 14, header: { name: true, date: true, period: false, class: false, score: false, custom: [label] } },
    });
    await openOnSurface(page, pipeline, doc, { kind: 'sheet' });
    await page.setViewportSize({ width: 554, height: 900 });
    await page.emulateMedia({ media: 'print' });
    // Against the PAGE (the window is the page's width here), not the
    // worksheet: a nowrap label widens the worksheet itself to 952px, and
    // Chromium then shrinks the whole sheet onto the paper.
    const over = await page.evaluate(() => Math.max(...[...document.querySelectorAll('.viewer, .viewer-print-header *')].map((el) => el.getBoundingClientRect().right - window.innerWidth)));
    expect(over).toBeLessThanOrEqual(1);
});

test('F10 — picture choices in a third-width column stay big enough to read', async ({ page }) => {
    const choices = Array.from({ length: 6 }, (_, i) => `${i === 0 ? '(x)' : '( )'} ![choice ${i + 1}](https://placehold.co/300x200?text=c${i + 1})`);
    const md = [meta('Picture choices'), '# Three {checkpoint}', '', '```mc', 'prompt: Which picture?', ...choices, '```', '', 'Second.', '', 'Third.'].join('\n');
    const { doc } = pipeline.authored(md, 'regressions/picture-choices.md', { columnize: [{ section: 'Three', n: 3 }] });
    await openOnSurface(page, pipeline, doc, { kind: 'sheet' });
    await page.setViewportSize({ width: 720, height: 960 });
    await page.emulateMedia({ media: 'print' });
    const boxes = await page.locator('.viewer-choice-figure').evaluateAll((els) => els.map((el) => el.getBoundingClientRect()).map((r) => ({ w: Math.round(r.width), x: Math.round(r.left) })));
    expect(boxes).toHaveLength(6);
    // Two to a row (fifth run, R5-3: one to a row ran onto a second page),
    // each picture most of its card's width (the old two-column card, letter
    // beside it, printed them about 28px wide).
    expect(new Set(boxes.map((b) => b.x)).size).toBe(2);
    for (const b of boxes) expect(b.w).toBeGreaterThan(60);
    // A narrow card stacks its letter above the picture.
    const dirs = await page.locator('.viewer-mc__label').evaluateAll((els) => els.map((el) => getComputedStyle(el).flexDirection));
    expect(new Set(dirs)).toEqual(new Set(['column']));
    // …and the whole question is short enough to keep on one page.
    const h = await page.locator('[data-block-type="multiple_choice"]').first().evaluate((el) => el.getBoundingClientRect().height);
    expect(h).toBeLessThan(600);
});

/** Text (any glyph run) or box that ends past its own column's right edge. */
async function pastColumn(page: import('@playwright/test').Page): Promise<string[]> {
    return page.evaluate(() => {
        const out: string[] = [];
        for (const col of document.querySelectorAll<HTMLElement>('.viewer-column')) {
            const right = col.getBoundingClientRect().right + 1;
            const walker = document.createTreeWalker(col, NodeFilter.SHOW_TEXT);
            for (let n = walker.nextNode(); n; n = walker.nextNode()) {
                if (!n.textContent?.trim() || n.parentElement?.closest('.katex-mathml, .viewer-visually-hidden, svg')) continue;
                const r = document.createRange();
                r.selectNodeContents(n);
                for (const rect of r.getClientRects()) if (rect.width > 0 && rect.right > right) out.push(`text "${n.textContent.trim().slice(0, 20)}" +${Math.round(rect.right - right)}px`);
            }
            for (const el of col.querySelectorAll<HTMLElement>('.viewer-blank__input, .viewer-ordering__item')) {
                const r = el.getBoundingClientRect();
                if (r.width > 0 && r.right > right) out.push(`${el.className.split(' ')[0]} +${Math.round(r.right - right)}px`);
            }
        }
        return out;
    });
}

test('F14 — ordering text and a faded blank stay inside a 4-column row', async ({ page }) => {
    const md = [
        meta('Four up'),
        '# Four up {checkpoint}',
        '',
        '```order',
        'prompt: Order the steps.',
        '1. Substituting the coefficient',
        '2. Simplifying expressions',
        '3. Rearranging everything',
        '```',
        '',
        '```faded',
        'title: Solve',
        'Divide by 5: x = {{=5}}',
        '```',
        '',
        'Solve $x + 7 = 15$: {{=8}}',
        '',
        'Solve $x + 2 = 5$: {{=3}}',
    ].join('\n');
    const { doc } = pipeline.authored(md, 'regressions/four-up.md', { columnize: [{ section: 'Four up', n: 4 }] });
    await openOnSurface(page, pipeline, doc, { kind: 'sheet' });
    await page.setViewportSize({ width: 720, height: 960 });
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('[data-column-count="4"]')).toHaveCount(1);
    expect(await pastColumn(page)).toEqual([]);
});

test('F16 — a long word in a 6-column row wraps instead of running off the page', async ({ page }) => {
    const md = [
        meta('Six up'),
        '# Six up {checkpoint}',
        '',
        ...['One', 'Two', 'Three', 'Four', 'Five'].flatMap((w) => [`${w} $1 + 1$: {{=2}}`, '']),
        'Spell supercalifragilisticexpialidocious: {{supercalifragilisticexpialidocious}}',
    ].join('\n');
    const { doc } = pipeline.authored(md, 'regressions/six-up.md', { columnize: [{ section: 'Six up', n: 6 }] });
    await openOnSurface(page, pipeline, doc, { kind: 'sheet' });
    await page.setViewportSize({ width: 720, height: 960 });
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('[data-column-count="6"]')).toHaveCount(1);
    expect(await pastColumn(page)).toEqual([]);
});

test('F17 — a tall, thin figure is capped at 6in on paper', async ({ page }) => {
    const md = [
        meta('Tall figure'),
        '```figure',
        'caption: A',
        'alt: A tall thin rectangle',
        'point (0,0) "P"',
        'point (1,0) "Q"',
        'point (1,12) "R"',
        'point (0,12) "S"',
        'polygon P Q R S',
        '```',
    ].join('\n');
    const { doc } = pipeline.authored(md, 'regressions/tall-figure.md');
    await openOnSurface(page, pipeline, doc, { kind: 'sheet' });
    await page.setViewportSize({ width: 720, height: 960 });
    await page.emulateMedia({ media: 'print' });
    const h = await page.locator('.viewer-figure > svg').first().evaluate((el) => el.getBoundingClientRect().height);
    expect(h).toBeGreaterThan(100);
    expect(h).toBeLessThanOrEqual(6 * 96 + 1);
});

test('F13 — number line, dot plot and chart labels print readably in a 4-column row', async ({ page }) => {
    const md = [
        meta('Four plots'),
        '# Four plots {checkpoint}',
        '',
        '```numberline',
        'prompt: Graph $x \\ge 3$.',
        'answer: x >= 3',
        'axis: -10..10 step 1',
        '```',
        '',
        '```dataplot',
        'prompt: Make a dot plot of the data.',
        'data: 3, 5, 5, 6, 8, 8, 8, 9, 12, 12, 15',
        'answer: dotplot',
        '```',
        '',
        '```chart',
        'type: bar',
        'title: How we get to school',
        'categories: Mon, Tue, Wed, Thu, Fri',
        'series: 12, 7, 15, 9, 4',
        '```',
        '',
        'Solve $x + 7 = 15$: {{=8}}',
    ].join('\n');
    const { doc } = pipeline.authored(md, 'regressions/four-plots.md', { columnize: [{ section: 'Four plots', n: 4 }] });
    await openOnSurface(page, pipeline, doc, { kind: 'sheet' });
    await page.setViewportSize({ width: 720, height: 960 });
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('[data-column-count="4"]')).toHaveCount(1);
    // The size a label actually prints at: its font size in viewBox units
    // times the drawing's scale on the page. About 3pt (4px) before the fix.
    const sizes = await page.evaluate(() =>
        [...document.querySelectorAll<SVGSVGElement>('.number-line-paper, .data-plot-paper, .chart-paper')]
            .filter((svg) => svg.getBoundingClientRect().width > 0)
            .map((svg) => {
                const vb = Number(svg.getAttribute('viewBox')!.split(' ')[2]);
                const scale = svg.getBoundingClientRect().width / vb;
                const smallest = Math.min(...[...svg.querySelectorAll('text')].map((t) => Number(t.getAttribute('font-size') ?? 12)));
                return { kind: svg.getAttribute("class"), px: smallest * scale, vb, w: svg.getBoundingClientRect().width, fonts: [...new Set([...svg.querySelectorAll("text")].map((t) => t.getAttribute("font-size")))].join(",") };
            }),
    );
    expect(sizes.map((s) => s.kind).sort()).toEqual(['chart-paper', 'data-plot-paper', 'number-line-paper']);
    for (const s of sizes) expect(s.px, JSON.stringify(s)).toBeGreaterThanOrEqual(8);
});

// ---- Fifth print stress run (2026-12-08) -----------------------------------

test('R5-1 — a table no type size can fit keeps the word-breaking layout, inside its column and the page', async ({ page }) => {
    const squares = ['| n | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|', '| n² | {{1}} | {{4}} | {{9}} | {{16}} | {{25}} | {{36}} | {{49}} | {{64}} | {{81}} | {{100}} | {{121}} | {{144}} |'];
    const md = [
        meta('Tables that cannot fit'),
        '# Third {checkpoint}',
        '',
        ...squares,
        '',
        'Solve $x + 1 = 2$: {{=1}}',
        '',
        'Solve $x + 2 = 4$: {{=2}}',
        '',
        '# Whole {checkpoint}',
        '',
        '| Word | Meaning |',
        '|---|---|',
        '| Donaudampfschifffahrtselektrizitätenhauptbetriebswerkbauunterbeamtengesellschaft | {{a company}} |',
    ].join('\n');
    const { doc } = pipeline.authored(md, 'regressions/tables-cannot-fit.md', { columnize: [{ section: 'Third', n: 3 }] });
    await openOnSurface(page, pipeline, doc, { kind: 'sheet' });
    await page.setViewportSize({ width: 720, height: 960 });
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('[data-column-count="3"]')).toHaveCount(1);
    await expect(page.locator('.viewer-table[data-print-fit]')).toHaveCount(2);
    const over = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('.viewer-table__grid')].map((t) => {
            const col = t.closest('.viewer-column') ?? document.querySelector('.viewer')!;
            return Math.round(Math.max(t.getBoundingClientRect().right - col.getBoundingClientRect().right, t.getBoundingClientRect().right - window.innerWidth));
        }),
    );
    expect(over).toHaveLength(2);
    for (const o of over) expect(o).toBeLessThanOrEqual(1);
    // Decided, not merely never measured: the 13-column table in a third of
    // the row cannot fit at 6pt, so it keeps the breaking layout; the one
    // long word fits the full width at a smaller size, so that one shrinks.
    await expect(page.locator('[data-column-count="3"] .viewer-table')).toHaveAttribute('data-print-fit', 'floor');
    await expect(page.locator('[data-column-count="1"] .viewer-table, .viewer-row:not([data-column-count="3"]) .viewer-table')).toHaveAttribute('data-print-fit', 'true');
});

test('R5-2 — a row of figures is kept on one page; a row with text in it is not', async ({ page }) => {
    // Paged layout is not observable here (print-pagination.e2e.ts header);
    // the harness re-run shows the row whole on paper. This pins the rule's
    // reach: every all-figure row, and no row that holds text.
    const fig = (cap: string) => ['figure: ' + cap, 'alt: A triangle', 'point (0,0) "P"', 'point (4,0) "Q"', 'point (2,3) "R"', 'polygon P Q R'].join('\n');
    const md = [
        meta('Figure rows'),
        '```columns',
        fig('A'),
        '---',
        fig('B'),
        '---',
        fig('C'),
        '```',
        '',
        '```columns',
        fig('D'),
        '---',
        'Some words beside the figure.',
        '```',
    ].join('\n');
    // A column holding TWO figures does not qualify: print draws a figure row
    // as one unbreakable piece, which must stay shorter than a page.
    const { doc } = pipeline.authored(md, 'regressions/figure-rows.md');
    await openOnSurface(page, pipeline, doc, { kind: 'sheet' });
    await page.emulateMedia({ media: 'print' });
    // Drawn as one unbreakable piece (inline-level): Chrome still split a
    // flex row with break-inside: avoid when it followed a heading.
    const rows = await page.locator('.viewer-row:has(.viewer-figure-wrap)').evaluateAll((els) => els.map((el) => getComputedStyle(el).display));
    expect(rows[0]).toBe('inline-grid');
    expect(rows[1]).not.toBe('inline-grid');
});

// ---- Sixth print stress run (2026-12-08) -----------------------------------

test('R6 — blanks in narrow table cells stay inside, and an impossible table prints at the 6pt floor', async ({ page }) => {
    const md = [
        meta('Narrow table blanks'),
        '# Four {checkpoint}',
        '',
        '| x | 1 | 2 | 3 | 4 | 5 |',
        '|---|---|---|---|---|---|',
        '| y | 5 | {{=8}} | {{=11}} | {{=14}} | {{=17}} |',
        '',
        'Second.',
        '',
        'Third.',
        '',
        'Fourth.',
        '',
        '# Three {checkpoint}',
        '',
        '| n | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |',
        '|---|---|---|---|---|---|---|---|---|---|---|---|---|',
        '| $n^2$ | {{=1}} | {{=4}} | {{=9}} | {{=16}} | {{=25}} | {{=36}} | {{=49}} | {{=64}} | {{=81}} | {{=100}} | {{=121}} | {{=144}} |',
        '',
        'Second.',
        '',
        'Third.',
    ].join('\n');
    const { doc } = pipeline.authored(md, 'regressions/narrow-table-blanks.md', { columnize: [{ section: 'Four', n: 4 }, { section: 'Three', n: 3 }] });
    await openOnSurface(page, pipeline, doc, { kind: 'sheet' });
    await page.setViewportSize({ width: 720, height: 960 });
    await page.emulateMedia({ media: 'print' });
    // The print media change decides each table's fit just after emulation.
    await expect(page.locator('.viewer-table[data-print-fit]')).toHaveCount(2);
    const over = await page.evaluate(() => {
        const out: string[] = [];
        for (const t of document.querySelectorAll<HTMLElement>('.viewer-table')) {
            const right = t.closest('.viewer-column')!.getBoundingClientRect().right + 1;
            for (const el of t.querySelectorAll<HTMLElement>('.viewer-blank, .viewer-blank__input, .viewer-table__grid')) {
                for (const r of el.getClientRects()) if (r.width > 0 && r.right > right) out.push(`${el.className.split(' ')[0]} +${Math.round(r.right - right)}px`);
            }
        }
        return out;
    });
    expect(over).toEqual([]);
    // The 13-column table cannot fit even at 6pt: it prints AT 6pt (as large
    // as the column allows) in the breaking layout, not at full size smeared.
    const size = await page.locator('[data-column-count="3"] .viewer-table__grid').evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(size).toBeLessThanOrEqual(8.1);
});

test('R6 — a heading travels with the figure row it introduces', async ({ page }) => {
    // The figure row prints as one unbreakable piece (R5-2); a heading ending
    // the row above was left at the foot of the page. It is lifted into a
    // group with the figures, which paper keeps together.
    const fig = (cap: string) => ['figure: ' + cap, 'alt: A triangle', 'point (0,0) "P"', 'point (4,0) "Q"', 'point (2,3) "R"', 'polygon P Q R'].join('\n');
    const md = [meta('Heading and figures'), 'Some text first.', '', '## Figures as choices', '', '```columns', fig('A'), '---', fig('B'), '```'].join('\n');
    const { doc } = pipeline.authored(md, 'regressions/heading-figures.md');
    await openOnSurface(page, pipeline, doc, { kind: 'sheet' });
    await page.emulateMedia({ media: 'print' });
    const group = page.locator('.viewer-keep-together');
    await expect(group).toHaveCount(1);
    await expect(group.locator('.viewer-heading, h2, h3').filter({ hasText: 'Figures as choices' })).toHaveCount(1);
    await expect(group.locator('.viewer-row[data-figure-row]')).toHaveCount(1);
    expect(await group.evaluate((el) => getComputedStyle(el).breakInside)).toBe('avoid');
    // The text before it stays where it was, outside the group.
    await expect(group.getByText('Some text first.')).toHaveCount(0);
    await expect(page.getByText('Some text first.')).toHaveCount(1);
});
