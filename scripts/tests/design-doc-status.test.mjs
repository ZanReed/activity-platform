// =============================================================================
// design-doc-status.test.mjs — every design doc opens with a Doc status banner
// -----------------------------------------------------------------------------
// docs/design/ holds ~90 docs and ~400,000 words. Most describe work that
// shipped months ago, and their own status lines were written at the time:
// "Nothing is built", "unpushed", "No code yet" stayed on the page long after
// the work went live, and renderer-era deploy steps read as current. A session
// that opens one cold could not tell a plan from a record (2026-11-30 cleanup).
//
// So the first line after each doc's `# ` title is ONE banner:
//
//   > **Doc status (checked YYYY-MM-DD): <STATUS>.** <what is true now> ...
//
// STATUS is one of the six values below. The banner is the doc's current state;
// the doc's older status lines below it are left as written, as the record.
//
// WHEN A DOC'S STATE CHANGES (a slice ships, a plan is replaced), rewrite its
// banner and its checked date in the same commit. A new design doc starts with
// one. This test checks the banner exists and is well formed. It cannot check
// that it is TRUE, so a status you did not re-derive against the code is a
// claim (P11).
// =============================================================================

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const designDir = join(repo, 'docs', 'design');

export const STATUSES = [
  'SHIPPED',
  'PARTLY SHIPPED',
  'RULED, NOT BUILT',
  'DESIGN ONLY',
  'SUPERSEDED',
  'REFERENCE',
];

const BANNER = /^> \*\*Doc status \(checked (\d{4}-\d{2}-\d{2})\): ([A-Z, ]+)\.\*\*/;

// Mechanisms that died at S9 (2026-08-14). A doc that names one must say so in
// its banner, or the deploy steps it describes read as live.
const DEAD = /packages\/renderer|publish-activity|ingest-submission|STORAGE_SCHEMA_VERSION|RUNTIME\.md|bundle:renderer|upload:graph-kit|R2-hosted|on R2\b|R2 bucket|published (HTML|page)/;

const docs = readdirSync(designDir).filter((f) => f.endsWith('.md'));

/** The first non-blank line after the doc's `# ` title, or null. */
function bannerOf(text) {
  const lines = text.split('\n');
  const h1 = lines.findIndex((l) => l.startsWith('# '));
  if (h1 === -1) return null;
  return lines.slice(h1 + 1).find((l) => l.trim() !== '') ?? null;
}

test('the design folder is not empty (the checks below would pass vacuously)', () => {
  assert.ok(docs.length > 50, `found only ${docs.length} design docs`);
});

for (const file of docs) {
  test(`${file} opens with a well-formed Doc status banner`, () => {
    const text = readFileSync(join(designDir, file), 'utf8');
    const banner = bannerOf(text);
    assert.ok(banner, `${file}: no "# " title, or nothing after it`);
    const m = BANNER.exec(banner);
    assert.ok(
      m,
      `${file}: the first line after the title must be\n` +
        '  > **Doc status (checked YYYY-MM-DD): <STATUS>.** <what is true now>\n' +
        `  got: ${banner.slice(0, 120)}`,
    );
    const [, date, status] = m;
    assert.ok(STATUSES.includes(status), `${file}: "${status}" is not one of ${STATUSES.join(' / ')}`);
    assert.ok(!Number.isNaN(Date.parse(date)), `${file}: "${date}" is not a date`);

    // Every relative .md link in the banner resolves.
    for (const [, href] of banner.matchAll(/\]\(([^)#\s]+\.md)\)/g)) {
      assert.ok(existsSync(join(designDir, href)), `${file}: banner links ${href}, which does not exist`);
    }
    if (status === 'SUPERSEDED') {
      assert.match(banner, /\]\([^)]+\.md\)/, `${file}: a SUPERSEDED banner must link the doc that replaced it`);
    }
    if (DEAD.test(text)) {
      assert.match(
        banner,
        /died at S9/,
        `${file}: names a mechanism that died at S9 (renderer, R2, publish-activity, ` +
          'ingest-submission, STORAGE_SCHEMA_VERSION); its banner must say they are history',
      );
    }
  });
}
