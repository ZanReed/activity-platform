// =============================================================================
// margin-boxes.mjs — paper scanning spike (2026-12-20): can `@page` margin
// boxes put a per-COPY code, the student's name and the form letter on EVERY
// page of a class print (PS-6, PS-7), and does each copy start on a new page?
//
//   node scripts/paper-spike/margin-boxes.mjs <outDir> [qrscanBin]
//
// Writes <outDir>/margin-boxes.html, a minimal page: three copies of uneven
// length (about 1.4, 2.6 and 0.6 pages), each its own NAMED PAGE (`page:
// sheet-N`), each named page with its own margin boxes: a QR code (an SVG
// data URL) top-left, "name · Form X" top-right, a page number bottom-right.
// A named page differing from the previous one forces a page break, which is
// also how each copy starts on a new page.
//
// Four VARIANTS of that page, each printed by every engine that can print:
//   margin       the shape above (`.copy + .copy { break-before: page }`)
//   first-break  the break on EVERY copy, the first included (Firefox printed
//                a blank first page for it)
//   recto        `break-before: recto` between copies: does the engine pad a
//                copy to an even page count (for two-sided printing)?
//   thead        no margin boxes: each copy is a one-cell table whose <thead>
//                holds the code and name, which engines repeat on every page
//                a table spans (the S-1 alternative); also counts paragraphs
//                to show a tall cell splits across pages without losing text
//
// Then, per browser:
//   * CSSOM probe: does the engine PARSE margin rules (CSSMarginRule exists,
//     the @page rule holds child rules)? An engine that drops them cannot
//     print them.
//   * Print to PDF where the engine can be driven headless: Playwright's
//     Chromium, the installed Google Chrome (channel 'chrome'), and the
//     installed Firefox over WebDriver BiDi (browsingContext.print).
//     WebKit/Safari has no headless print, so it gets the probe only.
//   * qrscan (if given) reads each PDF: text per page and the decoded codes.
// Results: <outDir>/margin-boxes.json, and one PDF per browser.
// =============================================================================
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync, readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../..');
const outDir = resolve(process.argv[2] ?? join(repo, 'packages/app/test-results-paper-spike'));
const qrscan = process.argv[3] ?? '';
mkdirSync(outDir, { recursive: true });

const appRequire = createRequire(join(repo, 'packages/app/package.json'));
const { chromium, webkit } = appRequire('@playwright/test');
const viewerRequire = createRequire(join(repo, 'packages/viewer/package.json'));
const { encode } = await import(viewerRequire.resolve('uqr'));

// ---- The test page ----------------------------------------------------------
function qrSvgDataUrl(text, mm) {
    const qr = encode(text, { ecc: 'M', border: 2 });
    let d = '';
    qr.data.forEach((row, y) => row.forEach((on, x) => { if (on) d += `M${x} ${y}h1v1h-1z`; }));
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${mm}mm" height="${mm}mm" viewBox="0 0 ${qr.size} ${qr.size}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
const copies = [
    { sheet: 'K7Q2M9XW4T', name: 'Ana Ruiz', form: 'A', paras: 14 },
    { sheet: 'B3N8R1ZD6P', name: 'Ben Tui', form: 'B', paras: 27 },
    { sheet: 'H5C0V7LS2J', name: 'Spare ________', form: 'C', paras: 6 },
];
const para = (c, i) => `<p>${c.name}, form ${c.form}, paragraph ${i + 1}. Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.</p>`;
const pageRules = copies.map((c, k) => `
@page sheet-${k + 1} {
  @top-left { content: url("${qrSvgDataUrl(`P1:${c.sheet}`, 10.5)}"); vertical-align: middle; }
  @top-right { content: "${c.name} \\00b7  Form ${c.form}"; font: 10pt/1 sans-serif; vertical-align: middle; }
  @bottom-right { content: "page " counter(page); font: 9pt sans-serif; }
}`).join('\n');
const body = (c) => Array.from({ length: c.paras }, (_, i) => para(c, i)).join('');
const head = `<!doctype html><html><head><meta charset="utf-8"><title>margin boxes spike</title><style>
@page { size: letter; margin: 0.5in; }
body { font: 11pt/1.45 Georgia, serif; margin: 0; }
.copy h1 { font: bold 14pt sans-serif; margin: 0 0 8pt; }
.hdr { display: flex; justify-content: space-between; align-items: center; font: 10pt sans-serif; padding-bottom: 4pt; }
table.copy { width: 100%; border-collapse: collapse; }
table.copy td { padding: 0; vertical-align: top; }
`;
const VARIANTS = {
    margin: `${head}${pageRules}
/* Not on the first copy: Firefox prints a blank first page for it (variant first-break). */
.copy + .copy { break-before: page; }
</style></head><body>
${copies.map((c, k) => `<section class="copy" style="page: sheet-${k + 1}"><h1>Copy ${k + 1}: ${c.name}, form ${c.form}</h1>${body(c)}</section>`).join('\n')}
</body></html>`,
    'first-break': `${head}${pageRules}
.copy { break-before: page; }
</style></head><body>
${copies.map((c, k) => `<section class="copy" style="page: sheet-${k + 1}"><h1>Copy ${k + 1}: ${c.name}, form ${c.form}</h1>${body(c)}</section>`).join('\n')}
</body></html>`,
    recto: `${head}${pageRules}
.copy + .copy { break-before: recto; }
</style></head><body>
${copies.map((c, k) => `<section class="copy" style="page: sheet-${k + 1}"><h1>Copy ${k + 1}: ${c.name}, form ${c.form}</h1>${body(c)}</section>`).join('\n')}
</body></html>`,
    thead: `${head}
.copy + .copy { break-before: page; }
</style></head><body>
${copies.map((c, k) => `<table class="copy"><thead><tr><td><div class="hdr"><img src="${qrSvgDataUrl(`P1:${c.sheet}`, 10.5)}" alt=""><span>${c.name} \u00b7 Form ${c.form}</span></div></td></tr></thead><tbody><tr><td><h1>Copy ${k + 1}: ${c.name}, form ${c.form}</h1>${body(c)}</td></tr></tbody></table>`).join('\n')}
</body></html>`,
};
const urls = {};
for (const [v, html] of Object.entries(VARIANTS)) {
    const path = join(outDir, v === 'margin' ? 'margin-boxes.html' : `margin-boxes.${v}.html`);
    writeFileSync(path, html);
    urls[v] = pathToFileURL(path).href;
}
const url = urls.margin;

// ---- The CSSOM probe (runs in every engine) --------------------------------
const PROBE = `(() => {
  const out = { CSSMarginRule: typeof CSSMarginRule !== 'undefined', pageRules: [] };
  for (const s of document.styleSheets) for (const r of s.cssRules) {
    if (r.constructor.name === 'CSSPageRule') out.pageRules.push({ selector: r.selectorText, childRules: r.cssRules ? r.cssRules.length : null, childNames: r.cssRules ? [...r.cssRules].map((m) => m.name ?? m.constructor.name) : null });
  }
  out.namedPageProp = getComputedStyle(document.querySelector('.copy')).getPropertyValue('page') || null;
  out.userAgent = navigator.userAgent;
  return out;
})()`;

const results = {};
function scan(pdf) {
    if (!qrscan) return null;
    return JSON.parse(execFileSync(qrscan, [pdf, '200'], { maxBuffer: 32 << 20, env: { ...process.env, QRSCAN_FULLTEXT: '1' } }).toString());
}

// ---- Chromium (Playwright's) and the installed Google Chrome ---------------
for (const [label, opts] of [['chromium-playwright', {}], ['google-chrome', { channel: 'chrome' }]]) {
    try {
        const browser = await chromium.launch(opts);
        const page = await browser.newPage();
        await page.goto(url);
        const probe = await page.evaluate(PROBE);
        const variants = {};
        for (const v of Object.keys(VARIANTS)) {
            await page.goto(urls[v]);
            const pdf = join(outDir, `margin-boxes.${v}.${label}.pdf`);
            await page.pdf({ path: pdf, preferCSSPageSize: true });
            variants[v] = { pdf, scan: scan(pdf) };
        }
        results[label] = { version: browser.version(), probe, variants };
        await browser.close();
    } catch (e) {
        results[label] = { error: String(e).slice(0, 300) };
    }
}

// ---- WebKit (Playwright's build of Safari's engine): probe only -------------
try {
    const browser = await webkit.launch();
    const page = await browser.newPage();
    await page.goto(url);
    results['webkit-playwright'] = { version: browser.version(), probe: await page.evaluate(PROBE), pdf: null, note: 'WebKit has no headless print; probe only' };
    await browser.close();
} catch (e) {
    results['webkit-playwright'] = { error: String(e).slice(0, 300) };
}

// ---- Firefox over WebDriver BiDi --------------------------------------------
async function firefoxPrint() {
    const bin = '/Applications/Firefox.app/Contents/MacOS/firefox';
    const profile = mkdtempSync(join(tmpdir(), 'paper-spike-ff-'));
    const port = 9333;
    const ff = spawn(bin, ['--headless', '--no-remote', '--profile', profile, `--remote-debugging-port=${port}`], { stdio: ['ignore', 'pipe', 'pipe'] });
    let log = '';
    ff.stderr.on('data', (d) => { log += d; });
    try {
        for (let i = 0; i < 60 && !log.includes('WebDriver BiDi listening'); i++) await new Promise((r) => setTimeout(r, 250));
        const ws = new WebSocket(`ws://127.0.0.1:${port}/session`);
        await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
        let id = 0;
        const pending = new Map();
        ws.onmessage = (m) => { const msg = JSON.parse(m.data); if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); } };
        const send = (method, params) => new Promise((res) => { const n = ++id; pending.set(n, res); ws.send(JSON.stringify({ id: n, method, params })); });
        const must = async (method, params) => { const r = await send(method, params); if (r.type === 'error') throw new Error(`${method}: ${r.error} ${r.message}`); return r.result; };
        const session = await must('session.new', { capabilities: {} });
        const tree = await must('browsingContext.getTree', {});
        const context = tree.contexts[0].context;
        await must('browsingContext.navigate', { context, url, wait: 'complete' });
        const ev = await must('script.evaluate', { expression: `JSON.stringify(${PROBE})`, target: { context }, awaitPromise: false });
        const probe = JSON.parse(ev.result.value);
        const variants = {};
        for (const v of Object.keys(VARIANTS)) {
            await must('browsingContext.navigate', { context, url: urls[v], wait: 'complete' });
            const printed = await must('browsingContext.print', { context, page: { width: 21.59, height: 27.94 }, margin: { top: 0, bottom: 0, left: 0, right: 0 } });
            const pdf = join(outDir, `margin-boxes.${v}.firefox.pdf`);
            writeFileSync(pdf, Buffer.from(printed.data, 'base64'));
            variants[v] = { pdf, scan: scan(pdf) };
        }
        await send('session.end', {});
        ws.close();
        return { version: session.capabilities?.browserVersion, probe, variants };
    } finally {
        ff.kill();
        await new Promise((r) => setTimeout(r, 500));
        rmSync(profile, { recursive: true, force: true });
    }
}
try {
    results.firefox = await firefoxPrint();
} catch (e) {
    results.firefox = { error: String(e).slice(0, 300) };
}

writeFileSync(join(outDir, 'margin-boxes.json'), JSON.stringify(results, null, 1));
// One line per browser and variant: per page, the copy its code names, whose
// name line it carries, its printed page number, or BLANK.
const total = copies.reduce((a, c) => a + c.paras, 0);
for (const [label, r] of Object.entries(results)) {
    if (r.error) { console.log(label, 'ERROR', r.error); continue; }
    const p = r.probe;
    console.log(`${label} ${r.version ?? ''} | CSSMarginRule=${p.CSSMarginRule} pageRules=${p.pageRules.map((x) => `${x.selector || '(none)'}:${x.childRules}`).join(',')}`);
    for (const [v, { scan: sc }] of Object.entries(r.variants ?? {})) {
        if (!sc) continue;
        const pages = sc.pages.map((pg) => {
            const text = pg.text.replace(/ ⏎ /g, ' ');
            if (!pg.codes.length && !text.trim()) return `${pg.index}:BLANK`;
            const code = [...new Set(pg.codes.map((c) => c.payload.slice(3, 5)))].join('+') || '-';
            const who = copies.find((c) => text.includes(`${c.name.split(' ')[0]}`) && (text.includes(`Form ${c.form}`)))?.form ?? '-';
            const num = (pg.tail.match(/page (\d+)/) ?? [])[1] ?? '-';
            return `${pg.index}:${code}/${who}/p${num}`;
        });
        const paras = new Set(sc.pages.flatMap((pg) => [...(pg.full ?? '').matchAll(/form ([A-C]), paragraph (\d+)\./g)].map((m) => m[1] + m[2]))).size;
        console.log(`   ${v.padEnd(11)} ${pages.join('  ')}${sc.pages[0]?.full !== undefined ? `  | paragraphs ${paras}/${total}` : ''}`);
    }
}
