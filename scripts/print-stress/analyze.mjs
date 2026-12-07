#!/usr/bin/env node
// =============================================================================
// analyze.mjs — turn the print-stress harness's measurements into findings
// -----------------------------------------------------------------------------
//   node scripts/print-stress/analyze.mjs <outDir>
//
// Reads every <outDir>/<activity>/<surface>/measure.json written by
// packages/app/e2e/print-stress/print-stress.e2e.ts and writes
// <outDir>/report.md and <outDir>/findings.json. Each detector is written to
// be RELIABLE rather than complete: what it cannot decide is left to the eye
// (the contact sheets), and every row carries the numbers it decided on.
// =============================================================================

import { readFileSync, readdirSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';

const out = process.argv[2];
if (!out) {
    console.error('usage: analyze.mjs <outDir>');
    process.exit(2);
}

const PT_PER_IN = 72;
const findings = [];
const summaries = [];

function add(m, kind, detail, evidence) {
    findings.push({ activity: m.entry, surface: m.surface, kind, detail, evidence });
}

for (const activity of readdirSync(out).sort()) {
    const aDir = join(out, activity);
    if (!statSync(aDir).isDirectory()) continue;
    for (const surface of readdirSync(aDir).sort()) {
        const file = join(aDir, surface, 'measure.json');
        if (!existsSync(file)) continue;
        const m = JSON.parse(readFileSync(file, 'utf8'));
        if (!m.pdf || !m.dom) continue;
        const pages = m.pdf.pages;
        const marginPt = m.margin * PT_PER_IN;
        const where = {};
        for (const p of pages) for (const [tok, box] of Object.entries(p.markers)) where[tok] = { page: p.index, ...box };
        const pageOf = (tok) => where[tok]?.page;

        // ---- Blank and near-empty pages -------------------------------------
        // "Content bottom" is the lowest TEXT line or block-bottom marker, not
        // the ink box: a rule drawn down the page (finding: check-group border)
        // would otherwise make every page look full.
        pages.forEach((p, i) => {
            const textBottom = Math.max(0, ...p.lines.map((l) => l.y + l.h), ...Object.entries(p.markers).filter(([t]) => t.startsWith('ZQE')).map(([, b]) => b.y));
            const inkBottom = p.ink ? p.ink.bottom : 0;
            const bottom = Math.min(Math.max(textBottom, 0), inkBottom || textBottom);
            const fill = (bottom - marginPt) / (p.height - 2 * marginPt);
            p.fill = Math.max(0, Math.round(fill * 100) / 100);
            const last = i === pages.length - 1;
            if (!p.ink) add(m, 'blank-page', `page ${p.index} of ${pages.length} is blank`, { page: p.index });
            else if (!last && p.fill < 0.35)
                add(m, 'near-empty-page', `page ${p.index} of ${pages.length} ends ${Math.round((1 - p.fill) * 100)}% early`, { page: p.index, fill: p.fill });
        });

        // ---- Margins: ink outside the content box, or at the paper edge -------
        for (const p of pages) {
            if (!p.ink) continue;
            const rightLimit = p.width - marginPt;
            if (p.ink.right > p.width - 1.5) add(m, 'clipped-at-paper-edge', `page ${p.index}: ink reaches the right paper edge (${p.ink.right}pt of ${p.width})`, { page: p.index, right: p.ink.right });
            else if (p.ink.right > rightLimit + 3) add(m, 'into-right-margin', `page ${p.index}: ink ${Math.round(p.ink.right - rightLimit)}pt into the right margin`, { page: p.index, right: p.ink.right, limit: rightLimit });
            if (p.ink.left < marginPt - 3) add(m, 'into-left-margin', `page ${p.index}: ink ${Math.round(marginPt - p.ink.left)}pt into the left margin`, { page: p.index, left: p.ink.left });
            if (p.ink.bottom > p.height - marginPt + 3) add(m, 'into-bottom-margin', `page ${p.index}: ink ${Math.round(p.ink.bottom - (p.height - marginPt))}pt into the bottom margin`, { page: p.index, bottom: p.ink.bottom });
        }

        // ---- DOM: wider than the page, clipped inside a box, taller than a page
        for (const o of m.dom.overflow) add(m, 'wider-than-page', `${o.sel} sticks out ${o.right > 0 ? o.right + 'px right' : o.left + 'px left'} (${o.width}px wide, page ${m.contentW}px) — ${o.label}`, o);
        for (const o of m.dom.columnOverflow ?? []) add(m, 'wider-than-column', `${o.sel} spills ${o.over}px out of its ${o.colWidth}px column — ${o.label}`, o);
        for (const c of m.dom.clipped) {
            // Text inputs scroll by nature; a scrolled input is only a defect when
            // what it holds (an answer-key value) is wider than the field.
            add(m, 'clipped-in-box', `${c.sel} holds ${c.scrollW}×${c.scrollH} in ${c.clientW}×${c.clientH} — ${c.label}`, c);
        }
        for (const t of m.dom.tall) add(m, 'taller-than-page', `${t.sel} is ${t.height}px; a page holds ${m.contentH}px — ${t.label}`, t);

        // ---- Markers ----------------------------------------------------------
        const byTop = new Map(m.dom.marked.map((x) => [x.top, x]));
        for (const x of m.dom.marked) {
            const a = pageOf(x.top);
            const b = pageOf(x.bottom);
            if (a === undefined || b === undefined) {
                add(m, 'did-not-print', `${x.kind} ${x.type} has no ${a === undefined ? 'top' : 'bottom'} marker in the PDF — ${x.label}`, x);
                continue;
            }
            if (x.kind === 'block' && a !== b) {
                const forced = x.height > m.contentH;
                const kind = x.breakInside === 'avoid' ? (forced ? 'keep-whole-split-forced' : 'keep-whole-split') : 'block-split';
                add(m, kind, `${x.type} (${x.height}px, break-inside:${x.breakInside}) runs pages ${a}–${b} — ${x.label}`, { ...x, pages: [a, b] });
            }
            if ((x.kind === 'answer-box') && a !== b) add(m, 'answer-box-split', `${x.type} (${x.height}px) runs pages ${a}–${b} — ${x.label}`, { ...x, pages: [a, b] });
            if (x.kind === 'heading' && x.nextTop) {
                const n = pageOf(x.nextTop);
                if (n !== undefined && n !== b) add(m, 'stranded-heading', `${x.type} "${x.label}" ends page ${b}; what follows starts page ${n}`, { ...x, page: b, next: n, nextLabel: byTop.get(x.nextTop)?.label });
            }
            if (x.kind === 'caption' && x.nextTop) {
                const mt = pageOf(x.nextTop);
                const mb = pageOf(x.mediaBottom);
                if (mt !== undefined && (mt !== a && mb !== a)) add(m, 'caption-apart', `caption "${x.label}" on page ${a}, its figure on page ${mt}–${mb}`, { ...x, mediaPages: [mt, mb] });
            }
        }

        // ---- Overprint: two text lines sharing ink ------------------------------
        for (const p of pages) {
            const L = p.lines.filter((l) => l.w > 4 && l.h > 4);
            for (let i = 0; i < L.length; i++)
                for (let j = i + 1; j < L.length; j++) {
                    const A = L[i], B = L[j];
                    const ix = Math.min(A.x + A.w, B.x + B.w) - Math.max(A.x, B.x);
                    const iy = Math.min(A.y + A.h, B.y + B.h) - Math.max(A.y, B.y);
                    if (ix <= 2 || iy <= 0) continue;
                    // Same baseline band = one visual line PDFKit split in two
                    // (maths, inline runs): never an overprint.
                    const minH = Math.min(A.h, B.h);
                    if (Math.abs(A.y + A.h - (B.y + B.h)) < minH * 0.35) continue;
                    if (iy < minH * 0.5 || ix < 6) continue;
                    add(m, 'overprint', `page ${p.index}: "${A.text.slice(0, 40)}" overlaps "${B.text.slice(0, 40)}" (${Math.round(ix)}×${Math.round(iy)}pt)`, { page: p.index, a: A, b: B });
                }
        }

        summaries.push({ activity: m.entry, surface: m.surface, paper: m.paper, pages: pages.length, fills: pages.map((p) => p.fill), incompleteImages: m.incompleteImages?.length ?? 0, warnings: m.warnings?.length ?? 0 });
    }
}

// ---- Report ---------------------------------------------------------------------
const byKind = {};
for (const f of findings) (byKind[f.kind] ??= []).push(f);
let md = `# Print-stress run — ${new Date().toISOString().slice(0, 16)}\n\n## Runs\n\n| activity | surface | paper | pages | page fill (content bottom / content height) | images not loaded at print |\n|---|---|---|---:|---|---:|\n`;
for (const s of summaries) md += `| ${s.activity} | ${s.surface} | ${s.paper} | ${s.pages} | ${s.fills.join(' ')} | ${s.incompleteImages} |\n`;
md += `\n## Findings by detector\n`;
for (const [kind, list] of Object.entries(byKind).sort()) {
    md += `\n### ${kind} (${list.length})\n\n`;
    for (const f of list.slice(0, 60)) md += `- **${f.activity} · ${f.surface}** — ${f.detail}\n`;
    if (list.length > 60) md += `- … ${list.length - 60} more in findings.json\n`;
}
writeFileSync(join(out, 'report.md'), md);
writeFileSync(join(out, 'findings.json'), JSON.stringify({ summaries, findings }, null, 1));
console.log(`${summaries.length} runs, ${findings.length} findings → ${join(out, 'report.md')}`);
for (const [kind, list] of Object.entries(byKind).sort()) console.log(`  ${kind}: ${list.length}`);
