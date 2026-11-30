// old-saved-work.e2e.ts — work saved before a response category existed
// still opens (review C10 slice 1, 2026-12-01).
//
// Two response categories joined the saved viewer state without a version
// bump: `correspondences` (2026-09) and `photos` (2026-11). A student's device
// can still hold a blob from before either. The viewer fills a missing
// category once, at hydrate (viewer store/persistence.ts, normalizePersisted),
// and no read site guards the maps any more. This spec writes such a blob
// through the real page, reloads, and checks what the student SEES: their
// answer is back, and the photo question (which reads `responses.photos`
// while it renders) is on screen with no page error.
//
// Mutation-tested 2026-12-01: with the normalizePersisted call removed, the
// readers of `responses.photos` throw (the photo question and the container's
// photo count), the page does not render the worksheet, and this spec goes red.
import { expect, test, type Page } from '@playwright/test';
import { E2E_STUDENT_ID, activityUrl, signInAs, stubActivityApi } from '../helpers/studentSession';

function firstBlank(page: Page) {
    return page.locator('[data-section-id] input[type="text"]').first();
}

test('a blob saved before correspondences and photos existed hydrates, and the page renders it', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await stubActivityApi(page);
    await signInAs(page);
    await page.goto(activityUrl());
    await firstBlank(page).fill('42');

    // Wait for the buffer to hold the answer, then make it an old-shaped blob:
    // the same work, with the two late categories taken out.
    await expect
        .poll(() =>
            page.evaluate((userId) => {
                const key = Object.keys(localStorage).find(
                    (k) => k.startsWith('activity-viewer:buffer:') && k.includes(userId),
                );
                return key ? localStorage.getItem(key) : null;
            }, E2E_STUDENT_ID),
        )
        .toContain('"42"');
    // Strip the two late categories AT DOCUMENT START of the reload, before
    // the app runs: a save between a rewrite and the reload (the debounce or
    // the pagehide flush) would otherwise put all eight back and make this
    // spec vacuous (Fable review, 2026-12-01). The script records what the
    // app was handed.
    await page.addInitScript((userId) => {
        const key = Object.keys(localStorage).find(
            (k) => k.startsWith('activity-viewer:buffer:') && k.includes(userId),
        );
        if (!key) return;
        const blob = JSON.parse(localStorage.getItem(key)!) as { responses: Record<string, unknown> };
        delete blob.responses['correspondences'];
        delete blob.responses['photos'];
        localStorage.setItem(key, JSON.stringify(blob));
        (window as unknown as { __handed: string[] }).__handed = Object.keys(blob.responses);
    }, E2E_STUDENT_ID);
    await page.reload();
    expect(await page.evaluate(() => (window as unknown as { __handed?: string[] }).__handed)).toEqual([
        'blanks',
        'choices',
        'matches',
        'orderings',
        'freeText',
        'graphs',
    ]);
    await expect(firstBlank(page)).toHaveValue('42');
    // The photo question rendered: it reads responses.photos on every render.
    await expect(page.getByRole('button', { name: 'Use my phone' })).toBeVisible();
    expect(errors).toEqual([]);
});
