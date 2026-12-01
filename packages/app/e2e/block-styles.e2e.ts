import { test, expect } from '@playwright/test';

// ============================================================================
// Every insertable block has editor styling of its own (review C2, decision 3;
// docs/design/c2-editor-block-registry.md §3b).
// ----------------------------------------------------------------------------
// editor.css had no guard: a new NodeView with no rules still renders, as bare
// HTML, and no other test notices. This binds to the rendered DOM, not to
// selector strings in the file: one of every node the `column` accepts (read
// from the live schema, no hand list) is inserted into /playground, and each
// block's DOM is matched against editor.css's rules as the browser parsed them.
// A rule keyed to a class the NodeView no longer renders matches nothing and
// does not count.
//
// Only editor.css counts (found by Vite's `data-vite-dev-id`; the
// `__tiptapEditor` hook is DEV-only, so this lane always runs on `pnpm dev`),
// and only rules in effect on screen (an @media that does not match, e.g.
// print, is skipped): KaTeX's sheet or the viewer's print list styling a
// block is not the editor styling it (Fable review, slice 2).
//
// A selector (one part of a rule's comma list) counts as the block's OWN when
//   - it names a class or an attribute (element-only parts such as `table` or
//     `button` style every block that has one),
//   - it matches no part of either sentinel paragraph, one placed before the
//     roster and one after it (the canvas, grid and gutter rules, and the
//     column's `:last-child` rule, which otherwise credits whichever block
//     happens to be last: Fable review F1), and
//   - it matches at most a quarter of the non-text blocks, so shared generic
//     parts (`.ProseMirror [contenteditable="false"]`, `.prompt-field`) do not
//     count while a family's shared chrome (`.mc-block` for multiple choice,
//     matching, correspondence and ordering) does.
// Each non-text block needs at least one. This checks styling is PRESENT, not
// that it is good (design review's job). A block styled only by a component
// it shares with at most a quarter of the others passes on that component:
// a known limit, not a bug (review F3).
//
// Text blocks (paragraph, heading, both lists) are exempt: the prose rules
// style them like any text, and they have no NodeView (decision 4).
//
// Pseudo-elements and :hover / :focus states are stripped before matching, so
// `.x::before` or `.x:hover` counts for an element with class x.
// ============================================================================

const TEXT_BLOCKS = ['paragraph', 'heading', 'bulletList', 'orderedList'];
const SENTINEL = 'c2-style-sentinel';

test('every insertable block has editor styling of its own', async ({ page }) => {
    await page.goto('/playground?empty=1');
    await expect(page.locator('.ProseMirror')).toBeVisible();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await page.waitForFunction(() => Boolean((window as any).__tiptapEditor));

    const names = await page.evaluate((sentinel) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const ed = (window as any).__tiptapEditor;
        const column = ed.schema.nodes.column;
        const roster: string[] = Object.values(ed.schema.nodes)
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            .filter((t: any) => column.contentMatch.matchType(t) !== null)
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            .map((t: any) => t.name);
        const sentinelPara = { type: 'paragraph', content: [{ type: 'text', text: sentinel }] };
        const append = (json: unknown, what: string) => {
            // At the end of the last column, by position: inserting over the
            // selection would replace the atom block inserted before it.
            let end = -1;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            ed.state.doc.descendants((c: any, p: number) => {
                if (c.type.name === 'column') end = p + c.nodeSize - 1;
            });
            if (!ed.commands.insertContentAt(end, json)) throw new Error(`could not insert ${what}`);
        };
        append(sentinelPara, 'the first sentinel');
        for (const name of roster) {
            const node = ed.schema.nodes[name].createAndFill();
            if (!node) throw new Error(`could not create ${name}`);
            append(node.toJSON(), name);
        }
        append(sentinelPara, 'the last sentinel');
        return roster;
    }, SENTINEL);

    // Liveness: the roster is the editor's, and it is not empty.
    expect(names).toEqual(expect.arrayContaining([...TEXT_BLOCKS, 'multipleChoice', 'chart', 'video', 'table']));

    // React NodeViews mount after the transaction, and the lazy ones (chart,
    // video) first show a role="status" "Loading…" fallback: wait until every
    // block has rendered and no fallback is left (review F4).
    await page.waitForFunction((roster) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const ed = (window as any).__tiptapEditor;
        const pm = document.querySelector('.ProseMirror')!;
        const loading = Array.from(pm.querySelectorAll('[role="status"]')).some((el) =>
            /^Loading\b/.test(el.textContent?.trim() ?? ''),
        );
        if (loading) return false;
        return roster.every((name) => {
            let pos = -1;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            ed.state.doc.descendants((n: any, p: number) => {
                if (pos < 0 && n.type.name === name) pos = p;
                return pos < 0;
            });
            const dom = pos < 0 ? null : (ed.view.nodeDOM(pos) as Element | null);
            return Boolean(dom && dom.childElementCount > 0);
        });
    }, names.filter((n) => !TEXT_BLOCKS.includes(n)));

    const result = await page.evaluate(
        ({ roster, textBlocks, sentinel }) => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const ed = (window as any).__tiptapEditor;
            const sheet = Array.from(document.styleSheets).find((s) =>
                ((s.ownerNode as Element | null)?.getAttribute?.('data-vite-dev-id') ?? '').endsWith(
                    '/editor/editor.css',
                ),
            );
            if (!sheet) return { error: 'editor.css is not on the page (is this lane on `pnpm dev`?)' };

            // A rule's comma list, split at top level only (`:is(a, b)` stays whole).
            const parts = (list: string): string[] => {
                const out: string[] = [];
                let depth = 0;
                let cur = '';
                for (const ch of list) {
                    if (ch === '(') depth++;
                    if (ch === ')') depth--;
                    if (ch === ',' && depth === 0) {
                        out.push(cur.trim());
                        cur = '';
                    } else cur += ch;
                }
                out.push(cur.trim());
                return out;
            };
            const selectors: string[] = [];
            const walk = (list: CSSRuleList) => {
                for (const r of Array.from(list)) {
                    if (r instanceof CSSMediaRule && !window.matchMedia(r.conditionText).matches) continue;
                    if (r instanceof CSSStyleRule) selectors.push(...parts(r.selectorText));
                    // @media / @supports / @layer, and nested style rules.
                    const inner = (r as CSSGroupingRule).cssRules;
                    if (inner?.length) walk(inner);
                }
            };
            walk(sheet.cssRules);

            const strip = (sel: string) =>
                sel
                    .replace(/::?(before|after|placeholder|marker|selection|first-line|first-letter|backdrop|-webkit-[a-z-]+|-moz-[a-z-]+)/g, '')
                    .replace(/:(hover|focus-within|focus-visible|focus|active)/g, '');
            const keyed = (sel: string) => /[.[]/.test(sel);
            const matched = (root: Element) =>
                new Set(
                    selectors.filter((sel) => {
                        if (!keyed(sel)) return false;
                        const s = strip(sel);
                        try {
                            return root.matches(s) || root.querySelector(s) !== null;
                        } catch {
                            return false;
                        }
                    }),
                );
            const domOf = (name: string): Element => {
                let pos = -1;
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                ed.state.doc.descendants((n: any, p: number) => {
                    if (pos < 0 && n.type.name === name) pos = p;
                    return pos < 0;
                });
                return ed.view.nodeDOM(pos) as Element;
            };
            const sentinels = Array.from(document.querySelectorAll('.ProseMirror p')).filter(
                (p) => p.textContent === sentinel,
            );
            const baseline = new Set<string>();
            for (const p of sentinels) for (const s of matched(p)) baseline.add(s);

            const blocks = roster.filter((n) => !textBlocks.includes(n));
            const byBlock = new Map(blocks.map((n) => [n, [...matched(domOf(n))].filter((s) => !baseline.has(s))]));
            const uses = new Map<string, number>();
            for (const list of byBlock.values()) for (const s of list) uses.set(s, (uses.get(s) ?? 0) + 1);
            const limit = Math.floor(blocks.length / 4);
            return {
                selectorCount: selectors.length,
                sentinelCount: sentinels.length,
                limit,
                blocks: Object.fromEntries(
                    [...byBlock].map(([n, list]) => [n, list.filter((s) => (uses.get(s) ?? 0) <= limit)]),
                ),
            };
        },
        { roster: names, textBlocks: TEXT_BLOCKS, sentinel: SENTINEL },
    );

    if ('error' in result) throw new Error(result.error);
    // Liveness: the sheet was read, and both sentinels are on the page.
    expect(result.selectorCount, 'editor.css parsed into selectors').toBeGreaterThan(300);
    expect(result.sentinelCount).toBe(2);
    expect(result.limit, 'the non-text roster is big enough for the quarter rule').toBeGreaterThanOrEqual(4);
    const unstyled = Object.entries(result.blocks)
        .filter(([, own]) => own.length === 0)
        .map(([name]) => name);
    expect(
        unstyled,
        `these blocks match no editor.css selector of their own (shared by at most ${result.limit} blocks): ` +
            'add rules for their NodeView in editor/editor.css',
    ).toEqual([]);
});
