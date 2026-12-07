// =============================================================================
// reopen.e2e.ts — one request per open; a reopen uses the copy already on the
// device (efficiency audit 2026-10 #9, TODOS item 3; item 5, ruled 2026-12-07,
// docs/design/one-request-open-and-check.md)
// -----------------------------------------------------------------------------
// Opening used to be two requests (resolve, then content). It is ONE `open`
// request now, naming the device's copy; the server answers with the document,
// or 'unchanged' when that copy is the current version under the current
// served-form revision. A rule change on the server (a new serve_rev) downloads
// again. A DoL copy is never named (O4): its form changes over time. The stub
// serves the production SERVE_REV and the real server's open rule (P2).
// =============================================================================

import { expect, test } from '@playwright/test';
import { servedFixtureDocument } from '@activity/viewer/fixtures';
import { SERVE_REV } from '../../../viewer/src/server/serveRev';
import { E2E_VERSION_ID, activityUrl, signInAs, stubActivityApi } from '../helpers/studentSession';

test('one request per open; a reopen shows the saved copy without downloading; a new serve revision downloads', async ({ page }) => {
  const api = await stubActivityApi(page);
  await signInAs(page);
  const firstBlock = page.locator('[data-section-id] input[type="text"]').first();

  await page.goto(activityUrl());
  await firstBlock.waitFor();
  expect(api.contentRequests).toBe(1); // anti-vacuity: the first open downloads
  expect(api.activityReads).toBe(1); // ONE request, not resolve + content

  // Reopen: same version, same serve revision → 'unchanged', the device copy.
  await page.reload();
  await firstBlock.waitFor();
  expect(api.contentRequests).toBe(1);
  expect(api.activityReads).toBe(2);
  const reopen = new URL(api.functionUrls.filter((u) => u.includes('open=1')).at(-1)!);
  // It named its copy: the version and the production serve revision (P2).
  expect(reopen.searchParams.get('have_version')).toBe(E2E_VERSION_ID);
  expect(reopen.searchParams.get('have_rev')).toBe(SERVE_REV);

  // The server's rules change: the saved copy no longer matches → download.
  api.setServeRev('test-only.changed-rules');
  await page.reload();
  await firstBlock.waitFor();
  expect(api.contentRequests).toBe(2);
  expect(api.activityReads).toBe(3);
});

test('a DoL copy is never named: every reopen downloads the current form (O4)', async ({ page }) => {
  const document = servedFixtureDocument();
  const sections = document.sections as unknown as Array<Record<string, unknown>>;
  // The last section is the DoL, carrying its served state as get-activity sends it.
  sections[sections.length - 1]!.dol = {
    allowance: 2,
    attempts: 0,
    form: 1,
    retakeOpen: false,
    passed: false,
    markFirst: false,
    practiceAvailable: false,
  };
  const api = await stubActivityApi(page, { document });
  await signInAs(page);
  const firstBlock = page.locator('[data-section-id] input[type="text"]').first();

  await page.goto(activityUrl());
  await firstBlock.waitFor();
  expect(api.contentRequests).toBe(1);

  await page.reload();
  await firstBlock.waitFor();
  expect(api.contentRequests).toBe(2); // downloaded again, not 'unchanged'
  const reopen = new URL(api.functionUrls.filter((u) => u.includes('open=1')).at(-1)!);
  expect(reopen.searchParams.has('have_version')).toBe(false);
});
