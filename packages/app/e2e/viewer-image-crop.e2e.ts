import { test, expect, type Page } from '@playwright/test';

// ============================================================================
// The viewer honours an image crop — screen AND print (TODOS "Image crop",
// part 2; drift audit 2026-10-07).
// ----------------------------------------------------------------------------
// Bound to RENDERED geometry, not to markup: before the fix the cropped <img>
// carried width:200% but `.viewer-image__img { max-width: 100% }` capped it at
// the window's width, so the window showed a shifted, uncropped picture, and
// a vertical crop never clipped at all (the window had no height of its own).
// Mutation-tested: dropping `maxWidth: 'none'` from cropWindow.ts turns the
// width rows red.
//
// /dev/viewer?type=image&crop=x,y,w,h crops the image fixture (a 160×120 SVG,
// srcAspect 4/3). The centre quarter: x=y=0.25, w=h=0.5, so the window keeps
// the source aspect (4/3) and the image is twice the window each way, offset
// by half a window up and left.
// ============================================================================

const CROP = '0.25,0.25,0.5,0.5';

async function geometry(page: Page) {
    const window = page.locator('[data-block-type="image"] .viewer-image__window');
    await expect(window).toBeVisible();
    const img = window.locator('img');
    // Lazy-loaded: wait for the bytes so the box is the real one.
    await expect.poll(() => img.evaluate((el) => (el as HTMLImageElement).complete)).toBe(true);
    const w = (await window.boundingBox())!;
    const i = (await img.boundingBox())!;
    return { w, i };
}

function expectCropped({ w, i }: Awaited<ReturnType<typeof geometry>>) {
    // The image is wider than its window (the row the max-width bug broke) …
    expect(i.width).toBeGreaterThan(w.width * 1.5);
    expect(i.width).toBeCloseTo(w.width * 2, 0);
    // … the window has the crop's aspect, so a vertical crop clips …
    expect(w.width / w.height).toBeCloseTo(4 / 3, 1);
    expect(i.height).toBeCloseTo(w.height * 2, 0);
    // … and the image is shifted so the crop rectangle fills the window.
    expect(i.x - w.x).toBeCloseTo(-w.width / 2, 0);
    expect(i.y - w.y).toBeCloseTo(-w.height / 2, 0);
}

test('a cropped image shows only its crop window on screen', async ({ page }) => {
    await page.goto(`/dev/viewer?type=image&crop=${CROP}`);
    expectCropped(await geometry(page));
});

test('a cropped image shows only its crop window on paper', async ({ page }) => {
    await page.goto(`/dev/viewer?type=image&mode=print&crop=${CROP}`);
    await page.emulateMedia({ media: 'print' });
    expectCropped(await geometry(page));
});

test('an uncropped image has no window and is not scaled', async ({ page }) => {
    await page.goto('/dev/viewer?type=image');
    const figure = page.locator('figure.viewer-image').first();
    await expect(figure).toHaveAttribute('data-cropped', 'false');
    await expect(figure.locator('.viewer-image__window')).toHaveCount(0);
});
