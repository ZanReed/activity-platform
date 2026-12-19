// =============================================================================
// print-copies.spike.ts — paper scanning spike (2026-12-20): a class print of
// N copies through the teacher print route (PS-3), measured.
//
// Per activity and N: time to render the copies, time for Chromium's paged
// layout + PDF (page.pdf, the same Blink print path Ctrl+P runs), the JS heap
// and the browser's total resident memory (every process of the browser this
// spec launched, sampled while it works), DOM size, duplicate element ids
// (thirty copies of one document repeat its ids), and from the PDF: pages per
// copy, that every page carries its copy's code, that each copy starts on a
// new page. Needs scripts/paper-spike/print-copies.patch applied; see
// playwright.paper-spike.config.ts. Output: test-results-paper-spike/.
// =============================================================================
/* eslint-disable @typescript-eslint/no-explicit-any -- a measurement harness */
import { test, expect, chromium, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPrintPipeline, stubImages, TEACHER_ID, type PrintPipeline } from '../helpers/printCorpus';
import { signInAs, E2E_ACTIVITY_ID } from '../helpers/studentSession';

const here = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(process.env.PAPER_SPIKE_OUT ?? resolve(here, '../../test-results-paper-spike'));
const CATALOGUE = process.env.PAPER_SPIKE_CATALOGUE ?? join(process.env.HOME ?? '', 'activity-catalogue-pilot');
const FILES = (process.env.PAPER_SPIKE_FILES ?? '715-chain.geom.nets/01-nets.md,714-chain.geom.transformations/04-which-transformation.md').split(',');
const COUNTS = (process.env.PAPER_SPIKE_COUNTS ?? '1,10,30').split(',').map(Number);
const QRSCAN = process.env.QRSCAN_BIN ?? '';
// PAPER_SPIKE_HEADER=thead: the code and name in a repeating table header
// instead of @page margin boxes (decision S-1's alternative).
const HEADER = process.env.PAPER_SPIKE_HEADER ?? 'margin';

test.skip(process.env.PAPER_SPIKE !== '1', 'runs only through playwright.paper-spike.config.ts');

const viewerRequire = createRequire(resolve(here, '../../../viewer/package.json'));
const sheetId = (k: number) => `S${String(k).padStart(9, '0')}`; // 10 chars, the PS-6 shape
let qrUrls: string[] = [];
let pipeline: PrintPipeline;
test.beforeAll(async () => {
    pipeline = await loadPrintPipeline();
    const { encode } = await import(viewerRequire.resolve('uqr'));
    qrUrls = Array.from({ length: Math.max(...COUNTS) }, (_, k) => {
        const qr = encode(`P1:${sheetId(k)}`, { ecc: 'M', border: 2 });
        let d = '';
        qr.data.forEach((row: boolean[], y: number) => row.forEach((on, x) => { if (on) d += `M${x} ${y}h1v1h-1z`; }));
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="10.5mm" height="10.5mm" viewBox="0 0 ${qr.size} ${qr.size}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}"/></svg>`;
        return `data:image/svg+xml,${encodeURIComponent(svg)}`;
    });
});

async function stubTeacher(page: Page, doc: any) {
    await page.route(/\/rest\/v1\//, async (route) => {
        const url = new URL(route.request().url());
        if (url.pathname.endsWith('/rest/v1/activities') && route.request().method() === 'GET') {
            const row = { id: E2E_ACTIVITY_ID, title: doc.meta.title, draft_content: doc, current_version_id: null, updated_at: '2026-12-20T00:00:00Z' };
            const wantsObject = (route.request().headers()['accept'] ?? '').includes('vnd.pgrst.object');
            await route.fulfill({ json: wantsObject ? row : [row] });
            return;
        }
        // A print-settings save is a PATCH; answer it so autosave stays quiet.
        await route.fulfill({ json: [] });
    });
}

/** Resident memory (MB) of a process and all its descendants. */
function treeRssMb(rootPid: number): number {
    const rows = execFileSync('ps', ['-axo', 'pid=,ppid=,rss=']).toString().trim().split('\n').map((l) => l.trim().split(/\s+/).map(Number));
    const kids = new Map<number, number[]>();
    for (const [pid, ppid] of rows) kids.set(ppid!, [...(kids.get(ppid!) ?? []), pid!]);
    const rss = new Map(rows.map(([pid, , r]) => [pid!, r!]));
    let total = 0;
    const stack = [rootPid];
    while (stack.length) { const p = stack.pop()!; total += rss.get(p) ?? 0; stack.push(...(kids.get(p) ?? [])); }
    return Math.round(total / 1024);
}

for (const file of FILES) {
    for (const n of COUNTS) {
        const name = file.replace(/^.*\//, '').replace(/\.md$/, '');
        test(`${name} × ${n}`, async ({ baseURL }) => {
            // launchServer, not launch: only a server exposes its process, and
            // the memory figure is every process of THIS browser.
            const server = await chromium.launchServer();
            const pid = server.process().pid;
            const browser = await chromium.connect(server.wsEndpoint());
            let peakRss = 0;
            const sampler = setInterval(() => { if (pid) peakRss = Math.max(peakRss, treeRssMb(pid)); }, 200);
            try {
                const context = await browser.newContext({ baseURL, viewport: { width: 1280, height: 800 } });
                const page = await context.newPage();
                const outDir = join(OUT, name, String(n) + (process.env.PAPER_SPIKE_CPU_THROTTLE ? `-cpu${process.env.PAPER_SPIKE_CPU_THROTTLE}x` : '') + (HEADER === 'thead' ? '-thead' : '') + (process.env.PAPER_SPIKE_MUTATE ? `-mutate-${process.env.PAPER_SPIKE_MUTATE}` : ''));
                mkdirSync(outDir, { recursive: true });
                const { doc } = pipeline.authored(readFileSync(join(CATALOGUE, file), 'utf8'), file);
                await stubImages(page);
                await signInAs(page, { userId: TEACHER_ID });
                await stubTeacher(page, doc);
                await page.addInitScript((urls) => { (window as any).__spikeQr = urls; }, qrUrls.slice(0, n));
                // In-page clocks: main-thread long tasks (what freezes the tab),
                // and when the first and the last copy reached the DOM.
                await page.addInitScript((count) => {
                    const w = window as any;
                    w.__spike = { longTaskMs: 0, longTasks: 0, firstCopy: 0, allCopies: 0 };
                    new PerformanceObserver((l) => { for (const e of l.getEntries()) { w.__spike.longTaskMs += e.duration; w.__spike.longTasks++; } }).observe({ type: 'longtask', buffered: true });
                    new MutationObserver(() => {
                        const c = document.querySelectorAll('[data-spike-copy]').length;
                        if (c && !w.__spike.firstCopy) w.__spike.firstCopy = performance.now();
                        if (c >= count && !w.__spike.allCopies) w.__spike.allCopies = performance.now();
                    }).observe(document, { childList: true, subtree: true });
                }, n);

                // PAPER_SPIKE_CPU_THROTTLE=4: Chromium slows the page's main
                // thread 4x, a stand-in for a slow school laptop or Chromebook.
                const cdp = await context.newCDPSession(page);
                const throttle = Number(process.env.PAPER_SPIKE_CPU_THROTTLE ?? 1);
                if (throttle > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
                const t0 = Date.now();
                await page.goto(`/activity/${E2E_ACTIVITY_ID}/print?spikeCopies=${n}${HEADER === 'thead' ? '&spikeHeader=thead' : ''}`);
                await expect(page.locator('[data-spike-copy]')).toHaveCount(n, { timeout: 300_000 });
                await expect(page.locator('.viewer-block__loading')).toHaveCount(0, { timeout: 300_000 });
                await expect(page.locator('[data-math-pending]')).toHaveCount(0, { timeout: 300_000 });
                await page.evaluate(() => document.fonts.ready);
                const renderMs = Date.now() - t0;
                await page.waitForTimeout(500); // let a trailing long task land
                const clocks = await page.evaluate(() => {
                    const w = window as any;
                    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
                    return { ...w.__spike, domContentLoaded: Math.round(nav.domContentLoadedEventEnd), now: Math.round(performance.now()) };
                });

                await cdp.send('Performance.enable');
                const metrics = Object.fromEntries(((await cdp.send('Performance.getMetrics')) as any).metrics.map((m: any) => [m.name, m.value]));
                const dom = await page.evaluate(() => {
                    const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
                    const seen = new Map<string, number>();
                    for (const id of ids) seen.set(id, (seen.get(id) ?? 0) + 1);
                    const dup = [...seen].filter(([, c]) => c > 1);
                    // ids something on the page points at: url(#x), href="#x", aria-*
                    const refs = new Set<string>();
                    for (const el of document.querySelectorAll('*')) {
                        for (const a of el.getAttributeNames()) {
                            const v = el.getAttribute(a) ?? '';
                            for (const m of v.matchAll(/url\(#([^)]+)\)/g)) refs.add(m[1]!);
                            if ((a === 'href' || a === 'xlink:href') && v.startsWith('#')) refs.add(v.slice(1));
                            if (a.startsWith('aria-') && /labelledby|describedby|controls/.test(a)) v.split(/\s+/).forEach((x) => refs.add(x));
                        }
                    }
                    return {
                        elements: document.querySelectorAll('*').length,
                        ids: ids.length,
                        duplicateIds: dup.length,
                        duplicateReferencedIds: dup.filter(([id]) => refs.has(id)).map(([id, c]) => `${id}×${c}`).slice(0, 12),
                    };
                });

                const pdfPath = join(outDir, 'print.pdf');
                const t1 = Date.now();
                await page.pdf({ path: pdfPath, preferCSSPageSize: true, printBackground: false });
                const pdfMs = Date.now() - t1;
                const timedPages = (readFileSync(pdfPath, 'latin1').match(/\/Type\s*\/Page(?![s\w])/g) ?? []).length;

                let pages: any = null;
                // Without the reader nothing below is checked: refuse, never pass quietly.
                expect(QRSCAN, 'set QRSCAN_BIN to a built scripts/paper-spike/qrscan').not.toBe('');
                if (QRSCAN) {
                    // Each copy's start and end, as invisible text (white, 2px):
                    // the PDF says which page each landed on. The margin code
                    // belongs to the PAGE, so codes alone cannot show two copies
                    // sharing one. The START sentinel is absolutely placed at the
                    // copy's top. The END sentinel is the copy's LAST IN-FLOW
                    // child with no height, so it lands where the copy's CONTENT
                    // ends, not its box: content that spills past the copy (seen
                    // in the thead runs) carries it onto another copy's page,
                    // which the checks below catch. Neither moves layout; the
                    // page count is compared with the timed print to prove it.
                    await page.evaluate((mutate) => {
                        for (const copy of document.querySelectorAll<HTMLElement>('[data-spike-copy]')) {
                            const k = copy.getAttribute('data-spike-copy');
                            // thead mode: a copy is a table; its body cell holds the content
                            const sec = copy.matches('table') ? copy.querySelector<HTMLElement>(':scope > tbody > tr > td')! : copy;
                            sec.style.position = 'relative';
                            const ink = 'font:2px/2px monospace;color:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact;white-space:nowrap;';
                            const start = document.createElement('span');
                            start.textContent = `ZQS${k}Q`;
                            start.style.cssText = `position:absolute;top:0;left:0;${ink}`;
                            sec.appendChild(start);
                            const end = document.createElement('div');
                            end.textContent = `ZQE${k}Q`;
                            end.style.cssText = `display:block;height:0;overflow:visible;${ink}`;
                            sec.appendChild(end);
                            // PAPER_SPIKE_MUTATE=overflow: the mutation test. Each copy's
                            // box is cut to 200px so its content spills over the next
                            // copies' pages; the checks must go red.
                            if (mutate === 'overflow') { sec.style.height = '200px'; sec.style.overflow = 'visible'; }
                        }
                    }, process.env.PAPER_SPIKE_MUTATE ?? '');
                    await page.pdf({ path: pdfPath, preferCSSPageSize: true, printBackground: false });
                    const scan = JSON.parse(execFileSync(QRSCAN, [pdfPath, process.env.QRSCAN_DPI ?? '200'], {
                        maxBuffer: 256 << 20,
                        // tiles over the top 2 in only: the page code's band
                        env: { ...process.env, QRSCAN_FULLTEXT: '1', QRSCAN_TOP_INCHES: process.env.QRSCAN_TOP_INCHES ?? '2' },
                    }).toString());
                    const idx = (payload: string) => Number(payload.slice(4)); // P1:S000000012 -> 12
                    const perPage = scan.pages.map((p: any) => {
                        const text = String(p.full ?? '').replace(/ ⏎ /g, ' ');
                        const codes = [...new Set(p.codes.map((c: any) => c.payload))] as string[];
                        const name = /Student (\d+) · Form ([A-D])/.exec(text);
                        return {
                            index: p.index as number,
                            codes,
                            starts: [...text.matchAll(/ZQS(\d+)Q/g)].map((m) => Number(m[1])),
                            ends: [...text.matchAll(/ZQE(\d+)Q/g)].map((m) => Number(m[1])),
                            name: name ? { student: Number(name[1]), form: name[2] } : null,
                        };
                    });
                    const problems: string[] = [];
                    // The sentinels must not move layout: same page count as the timed print.
                    const pdfPages = (file: string) => (readFileSync(file, 'latin1').match(/\/Type\s*\/Page(?![s\w])/g) ?? []).length;
                    if (process.env.PAPER_SPIKE_MUTATE !== 'overflow' && pdfPages(pdfPath) !== timedPages) problems.push(`sentinels changed the page count: ${timedPages} -> ${pdfPages(pdfPath)}`);
                    for (const p of perPage) {
                        if (p.codes.length !== 1) { problems.push(`page ${p.index}: ${p.codes.length} codes`); continue; }
                        const k = idx(p.codes[0]!);
                        const form = String.fromCharCode(65 + (k % 4));
                        if (!p.name || p.name.student !== k + 1 || p.name.form !== form) problems.push(`page ${p.index}: margin says ${JSON.stringify(p.name)}, code says student ${k + 1} form ${form}`);
                        for (const c of [...p.starts, ...p.ends]) if (c !== k) problems.push(`page ${p.index}: copy ${c}'s sentinel on copy ${k}'s page`);
                    }
                    const pageOf = (list: 'starts' | 'ends', k: number) => perPage.find((p: any) => p[list].includes(k))?.index;
                    const codePages = (k: number) => perPage.filter((p: any) => p.codes.length === 1 && idx(p.codes[0]) === k).map((p: any) => p.index);
                    const lengths: number[] = [];
                    for (let k = 0; k < n; k++) {
                        const cp = codePages(k);
                        const s0 = pageOf('starts', k), e0 = pageOf('ends', k);
                        if (s0 === undefined || e0 === undefined) { problems.push(`copy ${k}: sentinel missing`); continue; }
                        if (s0 !== cp[0] || e0 !== cp.at(-1)) problems.push(`copy ${k}: sentinels on ${s0}-${e0}, its code on ${cp[0]}-${cp.at(-1)}`);
                        if (cp.length !== e0 - s0 + 1) problems.push(`copy ${k}: its code is missing from some of pages ${s0}-${e0}`);
                        const prevEnd = k > 0 ? pageOf('ends', k - 1) : 0;
                        if (prevEnd !== undefined && s0 <= prevEnd) problems.push(`copy ${k}: starts on page ${s0}, copy ${k - 1} ends on ${prevEnd}`);
                        lengths.push(e0 - s0 + 1);
                    }
                    pages = {
                        total: perPage.length,
                        dpi: Number(process.env.QRSCAN_DPI ?? 200),
                        reader: 'Vision, whole page + 2-inch tiles over the top 2 in',
                        pagesPerCopy: [...new Set(lengths)],
                        problems,
                    };
                }
                const result = {
                    file, n, renderMs, clocks: { longTaskMs: Math.round(clocks.longTaskMs), longTasks: clocks.longTasks, firstCopyAt: Math.round(clocks.firstCopy), allCopiesAt: Math.round(clocks.allCopies), domContentLoaded: clocks.domContentLoaded }, pdfMs, pdfMB: +(statSync(pdfPath).size / 1048576).toFixed(1),
                    jsHeapMB: Math.round(metrics.JSHeapUsedSize / 1048576), domNodes: metrics.Nodes, peakBrowserRssMB: peakRss,
                    dom, pages, timedPages, mutate: process.env.PAPER_SPIKE_MUTATE ?? null, cpuThrottle: Number(process.env.PAPER_SPIKE_CPU_THROTTLE ?? 1), header: HEADER, browser: browser.version(),
                };
                writeFileSync(join(outDir, 'result.json'), JSON.stringify(result, null, 1));
                console.log('SPIKE', JSON.stringify(result));
                // Every page carries exactly its copy's code and name line, each
                // copy starts after the previous one ends, none shares a page.
                if (pages) expect(pages.problems).toEqual([]);
            } finally {
                clearInterval(sampler);
                await browser.close();
                await server.close();
            }
        });
    }
}
