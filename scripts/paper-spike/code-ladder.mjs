// =============================================================================
// code-ladder.mjs — paper scanning spike (2026-12-20): the test sheet for the
// REAL-PAPER half of the spike (docs/design/paper-scanning.md → "Spike
// results"). The author prints it on the school printer, writes on it, scans
// it on the copier at its usual settings and photographs it on a phone; the
// decode of that scan says which code size reads reliably.
//
//   node scripts/paper-spike/code-ladder.mjs <outDir>
//
// Writes <outDir>/code-ladder.html and code-ladder.pdf (Letter, 0.5in margins):
//   page 1 — a ladder: QR codes at five module sizes (0.33, 0.4, 0.5, 0.6,
//            0.8 mm) × error correction M and Q × three copies each, every
//            code with its own payload so a decode names exactly which read;
//   page 2 — three question boxes, a code at each box's top-left and
//            bottom-right corner (PS-6) at 0.4 / 0.5 / 0.6 mm, with room to
//            write right up to the codes;
//   pages 3–5 — the PAGE code where PS-6 puts it, in @page margin boxes
//            (top-left, top-right, bottom-left; 0.5 mm modules, pushed to the
//            text side of the margin), at page margins of 0.5, 0.6 and
//            0.75 in. A code in a 0.5 in margin starts about 0.2 mm from the
//            paper's edge, inside most printers' unprintable band, and the
//            top-left corner is where a stapled copy is stapled. Which pages
//            come back whole says how big the scan copy's margin must be (S-3).
// Every payload has the PS-6 shape: P1:<10-char sheet id>[:<question>].
// =============================================================================
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../..');
const outDir = resolve(process.argv[2] ?? join(repo, 'packages/app/test-results-paper-spike'));
mkdirSync(outDir, { recursive: true });
const { chromium } = createRequire(join(repo, 'packages/app/package.json'))('@playwright/test');
const { encode } = await import(createRequire(join(repo, 'packages/viewer/package.json')).resolve('uqr'));

/** An inline SVG QR code, `moduleMm` per module, with a 2-module quiet zone. */
function qr(text, moduleMm, ecc) {
    const q = encode(text, { ecc, border: 2 });
    let d = '';
    q.data.forEach((row, y) => row.forEach((on, x) => { if (on) d += `M${x} ${y}h1v1h-1z`; }));
    const mm = (q.size * moduleMm).toFixed(2);
    return `<svg width="${mm}mm" height="${mm}mm" viewBox="0 0 ${q.size} ${q.size}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}"/></svg>`;
}
const SIZES = [0.33, 0.4, 0.5, 0.6, 0.8];
// Sheet id: L + size (3 digits) + ecc + copy + 4 zeros = 10 characters.
const ladderId = (mm, ecc, copy) => `L${String(Math.round(mm * 100)).padStart(3, '0')}${ecc}${copy}0000`;
const ladder = SIZES.map((mm) => `
  <div class="row"><div class="label">${mm} mm<br><small>${(21 * mm).toFixed(1)} mm code</small></div>
  ${['M', 'Q'].flatMap((ecc) => [1, 2, 3].map((copy) => `<figure>${qr(`P1:${ladderId(mm, ecc, copy)}:${copy}`, mm, ecc)}<figcaption>${ecc}${copy}</figcaption></figure>`)).join('')}
  </div>`).join('');
const boxes = [0.4, 0.5, 0.6].map((mm, i) => {
    const id = `Q${String(Math.round(mm * 100)).padStart(3, '0')}M00000`;
    return `<section class="q"><div class="tl">${qr(`P1:${id}:${i + 1}`, mm, 'M')}</div>
      <p><b>${i + 1}.</b> Codes at ${mm} mm. Write a working-out here in pencil or pen, right up to and touching the codes and the box edge.</p>
      <div class="br">${qr(`P1:${id}:${i + 1}`, mm, 'M')}</div></section>`;
}).join('');
// Edge pages: one named page per margin, codes in three margin corners.
const EDGES = [0.5, 0.6, 0.75];
const edgeId = (inch, corner) => `E${String(Math.round(inch * 100)).padStart(3, '0')}${corner}0000`;
const edgeUrl = (text) => {
    const q = encode(text, { ecc: 'M', border: 2 });
    let d = '';
    q.data.forEach((row, y) => row.forEach((on, x) => { if (on) d += `M${x} ${y}h1v1h-1z`; }));
    const mm = (q.size * 0.5).toFixed(2);
    return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${mm}mm" height="${mm}mm" viewBox="0 0 ${q.size} ${q.size}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}"/></svg>`)}`;
};
const edgeRules = EDGES.map((inch) => `
@page edge${Math.round(inch * 100)} { margin: ${inch}in;
  @top-left { content: url("${edgeUrl(`P1:${edgeId(inch, 'TL')}`)}"); vertical-align: bottom; }
  @top-right { content: url("${edgeUrl(`P1:${edgeId(inch, 'TR')}`)}"); vertical-align: bottom; text-align: right; }
  @bottom-left { content: url("${edgeUrl(`P1:${edgeId(inch, 'BL')}`)}"); vertical-align: top; }
}`).join('');
const edgePages = EDGES.map((inch, i) => `<section class="edge" style="page: edge${Math.round(inch * 100)}"><h1>Paper scanning: code test sheet (${i + 3} of 5)</h1>
  <p>Page margin <b>${inch} in</b>. There should be a code in the top-left, top-right and bottom-left margins. If your printer cut any of them off, write "cut" next to where it should be.</p></section>`).join('');
const html = `<!doctype html><html><head><meta charset="utf-8"><title>Paper scanning: code test sheet</title><style>
@page { size: letter; margin: 0.5in; }
body { font: 10pt/1.35 system-ui, sans-serif; margin: 0; }
h1 { font-size: 13pt; margin: 0 0 4pt; } p.how { margin: 0 0 10pt; color: #333; }
.row { display: flex; align-items: center; gap: 4mm; margin-bottom: 6mm; break-inside: avoid; }
.label { width: 22mm; font-weight: 600; } .label small { font-weight: 400; color: #555; }
figure { margin: 0; text-align: center; } figcaption { font-size: 7pt; color: #555; }
.page2, .edge { break-before: page; }
${edgeRules}
.q { position: relative; border: 1px solid #999; height: 62mm; margin-bottom: 6mm; padding: 4mm 26mm; break-inside: avoid; }
.q .tl { position: absolute; top: 2mm; left: 2mm; } .q .br { position: absolute; bottom: 2mm; right: 2mm; }
</style></head><body>
<h1>Paper scanning: code test sheet (1 of 5)</h1>
<p class="how">Print all five pages at 100% / "Actual size" (not "fit to page" or "fit to printable area"), single-sided, on the school printer, and staple them top-left as a class set would be. Scribble lightly across a few codes in the bottom two rows. Then scan the stapled set on the copier at its usual settings (as a PDF), and photograph each page on a phone, one of them at an angle.</p>
${ladder}
<div class="page2"><h1>Paper scanning: code test sheet (2 of 5)</h1>${boxes}</div>
${edgePages}
</body></html>`;
writeFileSync(join(outDir, 'code-ladder.html'), html);
const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(html);
await page.pdf({ path: join(outDir, 'code-ladder.pdf'), preferCSSPageSize: true });
await browser.close();
console.log(join(outDir, 'code-ladder.pdf'));
