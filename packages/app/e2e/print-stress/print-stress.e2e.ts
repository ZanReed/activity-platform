// =============================================================================
// print-stress.e2e.ts — print a torture corpus to PDF and measure the paper
// -----------------------------------------------------------------------------
// A FIND pass (2026-12-07), not a gate: nothing here fails on a defect. Each
// corpus activity is imported with the batch importer's own pipeline, served
// the way a surface serves it, printed with page.pdf() (Chromium's real paged
// layout — emulateMedia never paginates), and then measured:
//
//   * DOM, under print media at the page's content width: content wider than
//     the page, clipped overflow, monolithic content taller than a page.
//   * PDF, through scripts/print-stress/pdfpages (Swift + PDFKit, macOS): each
//     page's ink box, its text lines, and where invisible MARKER tokens landed.
//     The harness puts a marker at the top and bottom of every block, heading,
//     caption and print box before printing; a block whose two markers are on
//     different pages split, a heading whose end is on another page than the
//     next block's start was stranded, and so on.
//
// Run:  scripts/print-stress/run.sh   (builds pdfpages, runs this, writes
//       report.md). Output: $PRINT_STRESS_OUT (default test-results-print-stress).
// Corpus + what each activity is for: scripts/print-stress/corpus/.
// =============================================================================

/* eslint-disable @typescript-eslint/no-explicit-any -- the harness reshapes
   imported documents as plain JSON (columnize, workSpace) and reads window
   globals it set itself; typing them would restate the schema for a find pass. */
import { test, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPrintPipeline, openOnSurface, settle, PAPER, PX_PER_IN, type PrintPipeline, type Surface } from '../helpers/printCorpus';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../../../..');
// PRINT_STRESS_CORPUS: another folder holding a corpus.json and its .md
// files, so several runs (and other sessions' corpora) need not share one.
const corpusDir = resolve(process.env.PRINT_STRESS_CORPUS ?? resolve(repo, 'scripts/print-stress/corpus'));
const OUT = resolve(process.env.PRINT_STRESS_OUT ?? resolve(here, '../../test-results-print-stress'));
const PDFPAGES = process.env.PDFPAGES_BIN ?? '';
const ONLY = process.env.PRINT_STRESS_ONLY ? new Set(process.env.PRINT_STRESS_ONLY.split(',')) : null;

interface Entry {
    file: string;
    name?: string;
    why: string;
    surfaces: Surface[];
    print?: Record<string, unknown>;
    /** Wrap runs of single-column rows into multi-column rows. */
    columnize?: Array<{ section: string; n: number; grow?: number[] }>;
    /** Per-block workSpace (rem) by block type. */
    workSpace?: Record<string, number>;
}

test.skip(process.env.PRINT_STRESS !== '1', 'print-stress runs only through playwright.print-stress.config.ts (scripts/print-stress/run.sh)');

const manifest = JSON.parse(readFileSync(join(corpusDir, 'corpus.json'), 'utf8')) as { entries: Entry[] };

// ---- The importer and the sanitizer, loaded once per worker ------------------
let pipeline: PrintPipeline;
test.beforeAll(async () => {
    pipeline = await loadPrintPipeline();
});

function authoredFor(entry: Entry): { doc: any; warnings: string[] } {
    const md = readFileSync(join(corpusDir, entry.file), 'utf8');
    return pipeline.authored(md, `print-stress/${entry.file}`, entry);
}

// ---- The in-page pass: DOM measurements and markers ---------------------------

interface Marked {
    id: number;
    kind: string;
    type: string;
    label: string;
    breakInside: string;
    height: number;
    top: string;
    bottom: string;
    /** For headings and captions: the element whose START must share a page. */
    nextTop?: string;
}

async function domPass(page: Page, contentHeightPx: number) {
    return page.evaluate((contentHeight) => {
        const letters = (i: number) => {
            let s = '';
            let n = i;
            for (let k = 0; k < 4; k++) {
                s = String.fromCharCode(65 + (n % 26)) + s;
                n = Math.floor(n / 26);
            }
            return s;
        };
        const root = document.querySelector('.viewer') as HTMLElement;
        const rootRect = root.getBoundingClientRect();
        const visible = (el: Element) => {
            const r = el.getBoundingClientRect();
            const cs = getComputedStyle(el);
            return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none';
        };
        const text = (el: Element) => (el.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 70);

        // ---- Overflow and clipping --------------------------------------------
        const overflow: Array<{ sel: string; label: string; right: number; left: number; width: number }> = [];
        const clipped: Array<{ sel: string; label: string; scrollW: number; clientW: number; scrollH: number; clientH: number }> = [];
        const tall: Array<{ sel: string; label: string; height: number }> = [];
        const desc = (el: Element) =>
            `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''}`;
        const reported = new Set<Element>();
        // Never measured: screen-reader-only content (1px boxes and what is in
        // them), KaTeX's hidden MathML, and the inside of an SVG (its root is
        // measured; its paths may extend into a clip on purpose).
        const ignored = (el: Element): boolean => {
            if (el.closest('.katex-mathml, .viewer-visually-hidden')) return true;
            // Clipped to nothing (the VISUALLY_HIDDEN style): a screen-reader
            // table can be any width and still print nothing.
            for (let a: Element | null = el; a; a = a.parentElement) {
                if (getComputedStyle(a).clipPath === 'inset(50%)') return true;
                if (a.classList?.contains('viewer')) break;
            }
            if (el.parentElement?.closest('svg')) return true;
            for (let a: Element | null = el; a && a !== root; a = a.parentElement) {
                const r = a.getBoundingClientRect();
                if (r.width <= 1 || r.height <= 1) return true;
            }
            return false;
        };
        for (const el of root.querySelectorAll('*')) {
            if (!visible(el) || ignored(el)) continue;
            if ([...reported].some((r) => r.contains(el))) continue;
            const r = el.getBoundingClientRect();
            if (r.right > rootRect.right + 2 || r.left < rootRect.left - 2) {
                const block = el.closest('[data-block-wrapper]');
                overflow.push({ sel: desc(el), label: `${block?.getAttribute('data-block-wrapper') ?? ''}: ${text(block ?? el)}`, right: Math.round(r.right - rootRect.right), left: Math.round(rootRect.left - r.left), width: Math.round(r.width) });
                reported.add(el);
                continue;
            }
            const cs = getComputedStyle(el);
            if (
                el instanceof HTMLElement &&
                ['hidden', 'clip', 'auto', 'scroll'].some((v) => cs.overflowX === v || cs.overflowY === v) &&
                (el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 2) &&
                !el.closest('.katex')
            ) {
                const block = el.closest('[data-block-wrapper]');
                clipped.push({ sel: desc(el), label: `${block?.getAttribute('data-block-wrapper') ?? ''}: ${text(block ?? el)}`, scrollW: el.scrollWidth, clientW: el.clientWidth, scrollH: el.scrollHeight, clientH: el.clientHeight });
            }
        }
        // Wider than its own column: a multi-column row whose content spills
        // into the neighbouring column draws over it on paper.
        const columnOverflow: Array<{ sel: string; label: string; over: number; colWidth: number }> = [];
        for (const col of root.querySelectorAll('[data-column-count]:not([data-column-count="1"]) > .viewer-column')) {
            const cr = col.getBoundingClientRect();
            const hit = new Set<Element>();
            for (const el of col.querySelectorAll('*')) {
                if (!visible(el) || ignored(el) || [...hit].some((h) => h.contains(el))) continue;
                const r = el.getBoundingClientRect();
                const over = Math.max(r.right - cr.right, cr.left - r.left);
                if (over > 2) {
                    const block = el.closest('[data-block-wrapper]');
                    columnOverflow.push({ sel: desc(el), label: `${block?.getAttribute('data-block-wrapper') ?? ''}: ${text(block ?? el)}`, over: Math.round(over), colWidth: Math.round(cr.width) });
                    hit.add(el);
                }
            }
        }
        for (const el of root.querySelectorAll('img, svg, canvas, .katex-display, tr')) {
            if (el.tagName.toLowerCase() === 'svg' && el.parentElement?.closest('svg')) continue;
            if (!visible(el)) continue;
            const h = el.getBoundingClientRect().height;
            if (h > contentHeight) {
                const block = el.closest('[data-block-wrapper]');
                tall.push({ sel: desc(el), label: `${block?.getAttribute('data-block-wrapper') ?? ''}: ${text(block ?? el)}`, height: Math.round(h) });
            }
        }

        // ---- Markers -------------------------------------------------------------
        let n = 0;
        const marked: Marked[] = [];
        const put = (el: Element, edge: 'top' | 'bottom'): string => {
            const token = `ZQ${edge === 'top' ? 'S' : 'E'}${letters(n)}`;
            // A form control cannot hold a child (a span in a textarea is its
            // TEXT): mark the control's own box from its parent instead, which
            // for every free-text box is a wrapper the same size.
            const host = (el.matches('textarea, input, select') ? el.parentElement! : el) as HTMLElement;
            if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
            const s = document.createElement('span');
            s.textContent = token;
            s.setAttribute('data-stress-marker', '');
            s.style.cssText = `position:absolute;${edge}:0;left:0;font:2px/2px monospace;color:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact;white-space:nowrap;pointer-events:none;`;
            host.appendChild(s);
            return token;
        };
        const mark = (el: Element, kind: string, type: string): Marked => {
            const m: Marked = {
                id: n,
                kind,
                type,
                label: text(el),
                breakInside: getComputedStyle(el).breakInside,
                height: Math.round(el.getBoundingClientRect().height),
                top: put(el, 'top'),
                bottom: put(el, 'bottom'),
            };
            n++;
            marked.push(m);
            return m;
        };

        const blocks = [...root.querySelectorAll('[data-block-wrapper]')].filter(visible);
        const blockMarks = new Map<Element, Marked>();
        for (const b of blocks) blockMarks.set(b, mark(b, 'block', b.getAttribute('data-block-wrapper') ?? '?'));
        const nextBlockAfter = (el: Element): Marked | undefined => {
            for (const b of blocks) {
                if (b.contains(el) || el.contains(b)) continue;
                if (el.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) return blockMarks.get(b);
            }
            return undefined;
        };
        const headingSel = [
            '.viewer-heading',
            '.viewer-section__title',
            '.viewer-print-heading',
            '.viewer-reference-print__title',
            '.viewer-teacher-guide-print__title',
            '.viewer-glossary__title',
            '.viewer-glossary__term',
        ].join(',');
        for (const h of root.querySelectorAll(headingSel)) {
            if (!visible(h)) continue;
            const m = mark(h, 'heading', h.className.toString().split(/\s+/)[0] ?? 'heading');
            // A glossary term's partner is its own body; a print box title's is
            // the box's first child after it.
            let next: Element | null = null;
            if (h.matches('.viewer-glossary__term, .viewer-reference-print__title, .viewer-teacher-guide-print__title, .viewer-glossary__title')) {
                next = h.nextElementSibling;
                while (next && (!visible(next) || next.hasAttribute('data-stress-marker'))) next = next.nextElementSibling;
            }
            if (next) {
                const nm = mark(next, 'partner', 'after-' + m.type);
                m.nextTop = nm.top;
            } else {
                const nb = nextBlockAfter(h);
                if (nb) m.nextTop = nb.top;
            }
        }
        for (const cap of root.querySelectorAll('figcaption')) {
            if (!visible(cap)) continue;
            const fig = cap.closest('figure') ?? cap.parentElement!;
            const media = [...fig.children].find((c) => c !== cap && visible(c) && !c.hasAttribute('data-stress-marker'));
            const m = mark(cap, 'caption', 'figcaption');
            if (media) {
                const mm = mark(media, 'media', media.tagName.toLowerCase());
                m.nextTop = mm.top;
                (m as any).mediaBottom = mm.bottom;
            }
        }
        for (const box of root.querySelectorAll('.viewer-reference-print, .viewer-teacher-guide-print, .viewer-glossary, .viewer-print-header')) {
            if (visible(box)) mark(box, 'box', box.className.toString().split(/\s+/)[0] ?? 'box');
        }
        // Writing room: free-text boxes, blank lines, letter lines.
        for (const w of root.querySelectorAll('.viewer-short-answer__input, .viewer-essay__input, .viewer-self-explanation__input, [data-print-svg]')) {
            if (visible(w)) mark(w, 'answer-box', w.className.toString().split(/\s+/)[0] || w.tagName.toLowerCase());
        }

        return {
            viewerWidth: Math.round(rootRect.width),
            viewerLeft: Math.round(rootRect.left),
            overflow,
            columnOverflow,
            clipped,
            tall,
            marked,
        };
    }, contentHeightPx);
}

// ---- The run --------------------------------------------------------------------


for (const entry of manifest.entries) {
    const name = entry.name ?? entry.file.replace(/^.*\//, '').replace(/\.md$/, '');
    if (ONLY && !ONLY.has(name)) continue;
    for (const surface of entry.surfaces) {
        const tag = `${surface.kind}${surface.version && surface.version > 1 ? '-v' + surface.version : ''}`;
        test(`${name} · ${tag}`, async ({ page }) => {
            const outDir = join(OUT, name, tag);
            mkdirSync(outDir, { recursive: true });
            const { doc, warnings } = authoredFor(entry);
            const print = doc.meta.print as { paperSize: 'letter' | 'a4'; margin: number };
            const paper = PAPER[print.paperSize];
            const contentW = Math.round((paper.w - 2 * print.margin) * PX_PER_IN);
            const contentH = Math.round((paper.h - 2 * print.margin) * PX_PER_IN);

            await openOnSurface(page, pipeline, doc, surface);

            // The product's own Print button, with the dialog stubbed: how long
            // its readiness barrier waits, and what is still not loaded when it
            // gives up and "prints".
            let printButton: unknown = null;
            if (process.env.PRINT_STRESS_BUTTON) {
                await page.evaluate(() => {
                    (window as any).__printed = null;
                    window.print = () => {
                        (window as any).__printed = {
                            at: performance.now(),
                            incomplete: [...document.querySelectorAll('img')].filter((i) => !i.complete).length,
                            total: document.querySelectorAll('img').length,
                        };
                    };
                });
                const t0 = await page.evaluate(() => performance.now());
                await page.locator('[data-print-action]').first().click();
                await page.waitForFunction(() => (window as any).__printed !== null, null, { timeout: 20_000 });
                const r = await page.evaluate(() => (window as any).__printed);
                printButton = { waitedMs: Math.round(r.at - t0), incompleteImages: r.incomplete, images: r.total };
                console.log('PRINTBUTTON', name, tag, JSON.stringify(printButton));
            }

            // The DOM pass at the width the page will lay out at.
            await page.setViewportSize({ width: contentW, height: contentH });
            await page.emulateMedia({ media: 'print' });
            await settle(page);

            if (process.env.PRINT_STRESS_PROBE) {
                const found = await page.evaluate(() => [...document.querySelectorAll('.viewer *')].filter((el) => { const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return (parseFloat(cs.borderLeftWidth) > 0 && cs.borderLeftStyle !== 'none' && r.height > 1500) || (cs.boxShadow !== 'none' && r.height > 1500) || (cs.backgroundImage !== 'none' && r.height > 1500); }).map((el) => { const cs = getComputedStyle(el); return { el: el.tagName + '.' + el.className, h: Math.round(el.getBoundingClientRect().height), bl: cs.borderLeft, shadow: cs.boxShadow, bg: cs.backgroundImage.slice(0, 80), outline: cs.outline }; }));
                console.log('PROBE', JSON.stringify(found, null, 1));
                console.log('ROWS', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('[data-column-count]')].map((r) => ({ n: r.getAttribute('data-column-count'), disp: getComputedStyle(r).display, dir: getComputedStyle(r).flexDirection, cols: [...r.querySelectorAll(':scope > .viewer-column')].map((c) => Math.round(c.getBoundingClientRect().width)) })).filter((r) => r.n !== '1'))));
            }
            const dom = process.env.PRINT_STRESS_NOMARK ? null : await domPass(page, contentH);
            // Back to a teacher's desktop window before printing: Ctrl+P lays
            // the page out at the paper's width, but any state the page's own
            // script derived from the window (not from a media query) was
            // derived at THIS width, so this is the faithful one to print from.
            await page.setViewportSize({ width: 1280, height: 800 });
            await page.waitForTimeout(300);

            const incompleteImages = await page.evaluate(() => [...document.querySelectorAll('.viewer img')].filter((i) => !(i as HTMLImageElement).complete || (i as HTMLImageElement).naturalWidth === 0).map((i) => ({ src: (i as HTMLImageElement).src.slice(0, 90), loading: (i as HTMLImageElement).loading })));
            const pdfPath = join(outDir, 'print.pdf');
            await page.pdf({ path: pdfPath, preferCSSPageSize: true, printBackground: false });

            let pdf: any = null;
            if (PDFPAGES && existsSync(PDFPAGES)) {
                const json = execFileSync(PDFPAGES, [pdfPath, join(outDir, 'pages'), process.env.PRINT_STRESS_DPI ?? '96'], { maxBuffer: 64 * 1024 * 1024 }).toString();
                pdf = JSON.parse(json);
            }
            writeFileSync(
                join(outDir, 'measure.json'),
                JSON.stringify({ entry: name, surface: tag, why: entry.why, paper: print.paperSize, margin: print.margin, contentW, contentH, warnings, incompleteImages, printButton, dom, pdf }, null, 1),
            );
        });
    }
}
