// =============================================================================
// perf/blank-page-fallback.e2e.ts — a shell file that fails to load says so
// (TODOS "A shell file that fails to load leaves a blank page", review E1)
// -----------------------------------------------------------------------------
// When the entry chunk, or any shell file it statically imports, fails to load,
// none of the app's own recovery code exists (it lives in the files that
// failed), and Chromium keeps a failed module URL failed for the page. The
// inline script in index.html notices the failed <script> and puts a plain
// notice with a Refresh BUTTON into #root. It must never reload on its own
// (no reload under a working user).
// This lane runs the production build: the dev server has no hashed chunks.
// =============================================================================

import { expect, test, type Page } from '@playwright/test';

/** Counts top-level navigations, so an automatic reload cannot hide. */
function countNavigations(page: Page): () => number {
    let n = 0;
    page.on('framenavigated', (f) => {
        if (f === page.mainFrame()) n++;
    });
    return () => n;
}

async function expectNotice(page: Page, navigations: () => number) {
    const notice = page.locator('#root [data-boot-failed]');
    await expect(notice).toBeVisible({ timeout: 5000 });
    await expect(notice.getByRole('button', { name: 'Refresh' })).toBeVisible();
    // Still the one page load, a moment later: the notice offers, never reloads.
    await page.waitForTimeout(1000);
    expect(navigations()).toBe(1);
}

test('the entry chunk failing shows the notice with Refresh, and never reloads', async ({ page }) => {
    const navigations = countNavigations(page);
    await page.route(/\/assets\/index-[^/]+\.js$/, (r) => r.abort());
    await page.goto('/');
    await expectNotice(page, navigations);
});

test('a modulepreloaded shell file failing shows the notice too', async ({ page, request }) => {
    // Whichever shell files this build splits out: read them from index.html.
    const html = await (await request.get('/')).text();
    const shell = [...html.matchAll(/<link rel="modulepreload"[^>]*href="([^"]+\.js)"/g)].map((m) => m[1]!);
    test.skip(shell.length === 0, 'this build has no modulepreloaded shell file besides the entry');
    const victim = shell[0]!;
    const navigations = countNavigations(page);
    await page.route((url) => url.pathname === victim, (r) => r.abort());
    await page.goto('/');
    await expectNotice(page, navigations);
});

test('a stalled load gets the notice at 30 s, not before', async ({ page }) => {
    // The entry never answers (no error event), so only the timer can fire.
    // 30 s, raised from 15 s (author ruling 2026-12-04) so a slow school
    // connection is not told the page failed while it is still loading.
    await page.clock.install();
    const navigations = countNavigations(page);
    await page.route(/\/assets\/index-[^/]+\.js$/, () => {
        /* never fulfilled: a stall, not a failure */
    });
    // The stalled module script holds DOMContentLoaded, so wait only for the
    // parse to finish (readyState 'interactive': the inline timer is armed).
    await page.goto('/', { waitUntil: 'commit' });
    await expect.poll(() => page.evaluate(() => document.readyState)).toBe('interactive');
    await page.clock.runFor(29_000);
    await expect(page.locator('#root [data-boot-failed]')).toHaveCount(0);
    await page.clock.runFor(1_000);
    await expectNotice(page, navigations);
});

test('a normal load never shows the notice', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('#root')).not.toBeEmpty();
    await expect(page.locator('[data-boot-failed]')).toHaveCount(0);
});
