// =============================================================================
// batch-check.e2e.ts — a check group goes as ONE request (efficiency audit
// item 6; docs/design/one-request-open-and-check.md, B1–B7, ruled 2026-12-07)
// -----------------------------------------------------------------------------
// The fixture with every checkpoint cleared is one check group (the end of the
// activity is always a checkpoint, R1), so its one Check covers every section.
// Today's client sends that group as one batch request; an OLDER server (one
// without batch) refuses it without the batch marker, and the client sends the
// same sections singly instead (B5/B6). The stub's batch branch grades each
// entry with the same code as its single branch (P2: one stub logic).
// =============================================================================

import { expect, test } from '@playwright/test';
import { servedFixtureDocument } from '@activity/viewer/fixtures';
import { activityUrl, signInAs, stubActivityApi } from '../helpers/studentSession';

/** The served fixture as ONE check group: no section is a checkpoint. */
function oneGroupDocument() {
  const document = servedFixtureDocument();
  for (const section of document.sections as unknown as Array<Record<string, unknown>>) {
    section.isCheckpoint = false;
  }
  return document;
}

test('a check group of several sections goes as ONE request, every section checked', async ({ page }) => {
  const document = oneGroupDocument();
  const sectionCount = document.sections.length;
  expect(sectionCount).toBeGreaterThanOrEqual(2); // anti-vacuity: a group, not a lone section
  const api = await stubActivityApi(page, { document });
  await signInAs(page);
  await page.goto(activityUrl());

  const check = page.getByRole('button', { name: 'Check' });
  await expect(check).toHaveCount(1); // one group, one button
  await check.click();
  // The fixture has a photo question left empty: confirm, as a student would.
  await page.getByRole('button', { name: 'Check anyway' }).click();
  await expect(page.locator('[data-section-phase="checked"]')).toHaveCount(sectionCount);

  expect(api.batchRequests).toHaveLength(1);
  const sent = api.checkRequests as Array<{ sectionId: string; idempotencyKey: string; viaBatch?: boolean }>;
  expect(sent).toHaveLength(sectionCount);
  expect(sent.every((r) => r.viaBatch)).toBe(true);
  expect(new Set(sent.map((r) => r.idempotencyKey)).size).toBe(sectionCount); // a key per section
});

test('an OLDER server refuses the batch: the same sections go singly, same keys, every one checked', async ({ page }) => {
  const document = oneGroupDocument();
  const sectionCount = document.sections.length;
  const api = await stubActivityApi(page, { document, olderServer: true });
  await signInAs(page);
  await page.goto(activityUrl());

  await page.getByRole('button', { name: 'Check' }).click();
  await page.getByRole('button', { name: 'Check anyway' }).click();
  await expect(page.locator('[data-section-phase="checked"]')).toHaveCount(sectionCount);

  expect(api.olderServerRefusals).toBe(1);
  expect(api.batchRequests).toHaveLength(0);
  const sent = api.checkRequests as Array<{ sectionId: string; viaBatch?: boolean }>;
  expect(sent).toHaveLength(sectionCount);
  expect(sent.some((r) => r.viaBatch)).toBe(false);
});
