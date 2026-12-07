// =============================================================================
// e2e/helpers/printCorpus.ts — print a markdown activity the way a surface does
// -----------------------------------------------------------------------------
// Shared by the print-stress harness (e2e/print-stress/, a find pass) and the
// print-regressions spec (e2e/student/, guards for what that pass found).
//
// A document goes in as MARKDOWN, through the batch importer's own pipeline
// (`loadPipeline` + `convertOne`), so a fixture is written the way a teacher or
// the curriculum side writes one, never hand-built JSON that drifts from the
// importer. Then it is served on a SURFACE:
//
//   student  /a/:id via stubActivityApi — seeded (seedForForm), sanitized by
//            the DEPLOYED viewer-server bundle, serve-shuffled, as
//            get-activity does.
//   sheet    the teacher print route /activity/:id/print, its student copy,
//            the authored document returned by a stubbed `activities` read.
//   key      the same with "Show answers" ticked; `version` picks Version B….
// =============================================================================

/* eslint-disable @typescript-eslint/no-explicit-any -- documents are reshaped
   as plain JSON (columnize, workSpace); typing them would restate the schema. */
import { expect, type Page } from '@playwright/test';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { seedForForm } from '@activity/viewer/seeded-print';
import { signInAs, stubActivityApi, activityUrl, E2E_ACTIVITY_ID } from './studentSession';

const here = dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = resolve(here, '../../../..');

export const TEACHER_ID = 'cccccccc-0000-4000-8000-00000000e2e1';
export const PX_PER_IN = 96;
export const PAPER = { letter: { w: 8.5, h: 11 }, a4: { w: 8.2677, h: 11.6929 } } as const;

export interface Surface {
    kind: 'student' | 'sheet' | 'key';
    version?: number;
}

export interface PrintTransforms {
    print?: Record<string, unknown>;
    /** Regroup a section's blocks into n-column rows. */
    columnize?: Array<{ section: string; n: number }>;
    /** Per-block workSpace (rem) by block type. */
    workSpace?: Record<string, number>;
}

export interface PrintPipeline {
    /** Markdown → authored document, transforms applied, schema-checked. */
    authored(markdown: string, path: string, transforms?: PrintTransforms): { doc: any; warnings: string[] };
    /** What get-activity would serve the student for this document. */
    served(doc: any): any;
}

export async function loadPrintPipeline(): Promise<PrintPipeline> {
    const batch = await import(pathToFileURL(join(REPO_ROOT, 'scripts/batch-import.mjs')).href);
    const pipeline = await batch.loadPipeline();
    const server = await import(pathToFileURL(join(REPO_ROOT, 'supabase/functions/_shared/viewer-server.bundle.js')).href);
    return {
        authored(markdown, path, t = {}) {
            const converted = batch.convertOne(pipeline, markdown, null, path) as { document: any; warnings: string[] };
            const doc = structuredClone(converted.document);
            if (t.print) doc.meta.print = { ...doc.meta.print, ...t.print };
            if (t.columnize) columnize(doc, t.columnize);
            if (t.workSpace) applyWorkSpace(doc, t.workSpace);
            const parsed = pipeline.ActivityDocument.safeParse(doc);
            if (!parsed.success) throw new Error(`${path}: transformed document is invalid: ${JSON.stringify(parsed.error?.issues).slice(0, 800)}`);
            return { doc, warnings: converted.warnings };
        },
        served(doc) {
            const { served } = seedForForm(doc, 'print-stress', 1);
            return server.applyServeShuffles(server.sanitizeActivityDocument(served), 'print-stress-student');
        },
    };
}

function uuid(n: number): string {
    return `eeeeeeee-0000-4000-8000-${String(n).padStart(12, '0')}`;
}

/** Regroup a section's blocks into n-column rows, one block per column
 *  (headings stay full-width rows). The importer has no syntax for a
 *  question inside a column, so this is the only way to print one. */
export function columnize(doc: any, rules: NonNullable<PrintTransforms['columnize']>): void {
    let id = 1;
    const row = (blocks: any[][]) => ({
        id: uuid(9000 + id++),
        gridLines: 'inherit',
        columns: blocks.map((b) => ({ id: uuid(8000 + id++), blocks: b })),
    });
    for (const rule of rules) {
        const section = doc.sections.find((s: any) => (s.title ?? '').includes(rule.section));
        if (!section) throw new Error(`columnize: no section titled like "${rule.section}"`);
        const blocks = section.rows.flatMap((r: any) => r.columns.flatMap((c: any) => c.blocks));
        const out: any[] = [];
        let pending: any[][] = [];
        const flush = () => {
            if (pending.length) out.push(row(pending));
            pending = [];
        };
        for (const b of blocks) {
            if (b.type === 'heading') {
                flush();
                out.push(row([[b]]));
                continue;
            }
            pending.push([b]);
            if (pending.length === rule.n) flush();
        }
        flush();
        section.rows = out;
    }
}

export function applyWorkSpace(doc: any, spaces: Record<string, number>): void {
    for (const s of doc.sections)
        for (const r of s.rows)
            for (const c of r.columns)
                for (const b of c.blocks) if (spaces[b.type] !== undefined) b.workSpace = spaces[b.type];
}

/** placehold.co/WxH?text=… becomes a local SVG of exactly that size, so image
 *  geometry is real and nothing leaves the machine. Every other off-machine
 *  request is aborted. */
export async function stubImages(page: Page): Promise<void> {
    await page.route(/^https?:\/\/(?!localhost)/, async (route) => {
        const url = new URL(route.request().url());
        if (url.hostname === 'placehold.co') {
            const m = /^\/(\d+)x(\d+)/.exec(url.pathname);
            const w = Number(m?.[1] ?? 200);
            const h = Number(m?.[2] ?? 100);
            const text = (url.searchParams.get('text') ?? `${w}x${h}`).replace(/[<&>]/g, '');
            const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect x="1" y="1" width="${w - 2}" height="${h - 2}" fill="#ddd" stroke="#333" stroke-width="2"/><line x1="0" y1="0" x2="${w}" y2="${h}" stroke="#999"/><line x1="${w}" y1="0" x2="0" y2="${h}" stroke="#999"/><text x="${w / 2}" y="${Math.min(h / 2, 40)}" font-family="sans-serif" font-size="14" text-anchor="middle">${text} (${w}x${h})</text></svg>`;
            await route.fulfill({ contentType: 'image/svg+xml', body: svg });
            return;
        }
        await route.abort();
    });
}

async function stubTeacherApi(page: Page, doc: any, title: string): Promise<void> {
    await page.route(/\/rest\/v1\//, async (route) => {
        const url = new URL(route.request().url());
        if (url.pathname.endsWith('/rest/v1/activities') && route.request().method() === 'GET') {
            const row = { id: E2E_ACTIVITY_ID, title, draft_content: doc, current_version_id: null, updated_at: '2026-12-07T00:00:00Z' };
            const wantsObject = (route.request().headers()['accept'] ?? '').includes('vnd.pgrst.object');
            await route.fulfill({ json: wantsObject ? row : [row] });
            return;
        }
        await route.fulfill({ json: [] });
    });
}

/** Open `doc` on a surface and wait until it is settled enough to print. */
export async function openOnSurface(page: Page, pipeline: PrintPipeline, doc: any, surface: Surface): Promise<void> {
    await stubImages(page);
    if (surface.kind === 'student') {
        await signInAs(page);
        await stubActivityApi(page, { document: pipeline.served(doc), title: doc.meta.title });
        await page.goto(activityUrl());
    } else {
        await signInAs(page, { userId: TEACHER_ID });
        await stubTeacherApi(page, doc, doc.meta.title);
        await page.goto(`/activity/${E2E_ACTIVITY_ID}/print`);
        await expect(page.locator('.activity-print .viewer')).toBeAttached();
        if (surface.version && surface.version > 1) {
            await page.getByLabel('Version').selectOption(String(surface.version));
        }
        if (surface.kind === 'key') await page.getByLabel('Show answers (answer key)').check();
    }
    await settle(page);
}

export async function settle(page: Page): Promise<void> {
    await expect(page.locator('.viewer').first()).toBeAttached();
    await expect(page.locator('.viewer-block__loading')).toHaveCount(0);
    await expect(page.locator('[data-math-pending]')).toHaveCount(0);
    await page.evaluate(() => document.fonts.ready);
    // Images: bounded, like the product's own barrier. A lazy image below the
    // fold never loads by itself, so this does NOT wait for it — what the PDF
    // shows for it is part of what the harness measures.
    await page.evaluate(
        () =>
            Promise.race([
                Promise.all(
                    [...document.images]
                        .filter((img) => !img.complete && img.loading !== 'lazy')
                        .map((img) => new Promise((r) => { img.addEventListener('load', r, { once: true }); img.addEventListener('error', r, { once: true }); })),
                ),
                new Promise((r) => setTimeout(r, 5000)),
            ]),
    );
    await page.waitForTimeout(300);
}

/** Elements inside a multi-column row's column that stick out of it, under
 *  whatever media is emulated now. Screen-reader-only content, KaTeX's hidden
 *  MathML and SVG internals are never measured. */
export async function columnSpills(page: Page): Promise<Array<{ block: string; over: number; colWidth: number }>> {
    return page.evaluate(() => {
        const out: Array<{ block: string; over: number; colWidth: number }> = [];
        const ignored = (el: Element, stop: Element): boolean => {
            if (el.closest('.katex-mathml, .viewer-visually-hidden')) return true;
            // Clipped to nothing (the VISUALLY_HIDDEN style): a screen-reader
            // table can be any width and still print nothing.
            for (let a: Element | null = el; a; a = a.parentElement) {
                if (getComputedStyle(a).clipPath === 'inset(50%)') return true;
                if (a.classList?.contains('viewer')) break;
            }
            if (el.parentElement?.closest('svg')) return true;
            for (let a: Element | null = el; a && a !== stop; a = a.parentElement) {
                const r = a.getBoundingClientRect();
                if (r.width <= 1 || r.height <= 1) return true;
            }
            return false;
        };
        for (const col of document.querySelectorAll('[data-column-count]:not([data-column-count="1"]) > .viewer-column')) {
            const cr = col.getBoundingClientRect();
            const hit: Element[] = [];
            for (const el of col.querySelectorAll('*')) {
                const cs = getComputedStyle(el);
                if (cs.display === 'none' || cs.visibility === 'hidden') continue;
                if (ignored(el, col) || hit.some((h) => h.contains(el))) continue;
                const r = el.getBoundingClientRect();
                const over = Math.max(r.right - cr.right, cr.left - r.left);
                if (over > 2) {
                    out.push({ block: el.closest('[data-block-wrapper]')?.getAttribute('data-block-wrapper') ?? el.tagName, over: Math.round(over), colWidth: Math.round(cr.width) });
                    hit.push(el);
                }
            }
        }
        return out;
    });
}
