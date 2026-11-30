// escape-layers.e2e.ts — one Escape closes one layer (review C10 slice 4,
// docs/design/c10-shared-ui-pieces.md §3, "one rule for Escape").
//
// The editor's image and blank popovers are portaled to <body> and handle
// Escape from a DOCUMENT listener. The drawer that hosts the reference-panel
// editor handles Escape in a React handler, which React runs through the
// portal BEFORE the document listener, so its `defaultPrevented` check could
// not see the popover's claim: one Escape closed both.
import { expect, test } from '@playwright/test';

test('Escape in the reference panel\'s image popover closes the popover, not the drawer', async ({ page }) => {
    await page.goto('/dev/config-drawer');
    await page.getByRole('button', { name: /^Reference/ }).first().click();
    const drawer = page.getByRole('dialog', { name: 'Reference panel' });
    await expect(drawer).toBeVisible();
    const editor = drawer.locator('.ProseMirror').first();
    await editor.click();
    await drawer.getByRole('button', { name: /Insert/ }).click();
    await page.getByRole('option', { name: /^Image/ }).first().click();
    const popover = page.getByRole('dialog', { name: 'Edit image source' });
    await expect(popover).toBeVisible();
    await expect(popover.getByPlaceholder('https://example.com/image.png')).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(popover).toBeHidden();
    await expect(drawer).toBeVisible();

    // The next Escape from the drawer's own field, with nothing open inside,
    // closes the drawer. (Escape typed in the reference editor does not: the
    // drawer leaves an editor's Escape alone, as before this slice.)
    await drawer.getByPlaceholder('e.g. Formula reference').click();
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
});
