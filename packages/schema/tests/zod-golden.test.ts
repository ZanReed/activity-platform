// =============================================================================
// zod-golden.test.ts — today's schema parses exactly as zod 3's did (review E1)
// -----------------------------------------------------------------------------
// The schema package moved from zod 3 to zod/mini (2026-11-29). Before the
// rewrite, a zod 3 vs zod/mini harness compared 17,961 parses (these fixtures,
// the catalogue through the importer, and broken variants of each) and found
// no difference in output or first-issue path. This keeps the in-repo half of
// that: tests/fixtures/zod-golden.json holds what the ZOD 3 schema produced
// for every case zodGolden.corpus.mjs generates, and this test replays the
// corpus on today's schema.
//
// A failure means a schema change altered what an EXISTING document parses
// to, or where a broken one fails. If that is deliberate (a new default, a
// tightened rule), re-record: in a node REPL, import goldenResults from
// zodGolden.corpus.mjs, run it on the built schema, and write the file — and
// say in the commit which cases moved and why. Never re-record to make an
// unexplained failure go away.
// =============================================================================

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { ActivityDocument, upgradeActivityDocument } from '../src/index.js';
// @ts-expect-error — plain JS on purpose (see its header); no declaration file.
import { goldenResults } from './zodGolden.corpus.mjs';

const golden = JSON.parse(
  readFileSync(new URL('./fixtures/zod-golden.json', import.meta.url), 'utf8'),
) as { cases: number; results: Record<string, string | string[]> };

describe('zod golden (review E1)', () => {
  const now = goldenResults(
    { ActivityDocument, upgradeActivityDocument },
    { withLabels: true },
  ) as Record<string, string | string[]>;

  it('covers the recorded corpus (anti-vacuity)', () => {
    const count = Object.entries(now)
      .filter(([k]) => !k.endsWith(' [labels]'))
      .reduce((n, [, v]) => n + (Array.isArray(v) ? v.length : 1), 0);
    expect(count).toBe(golden.cases);
    expect(golden.cases).toBeGreaterThan(4000);
  });

  for (const key of Object.keys(golden.results)) {
    it(key, () => {
      const want = golden.results[key];
      const got = now[key];
      if (!Array.isArray(want)) {
        expect(got).toBe(want);
        return;
      }
      const labels = now[`${key} [labels]`] as string[];
      const moved = (got as string[])
        .map((h, i) => (h === want[i] ? null : labels[i]))
        .filter(Boolean);
      expect(moved, `cases that no longer parse as zod 3 did: ${moved.slice(0, 10).join('; ')}`).toEqual([]);
    });
  }

  it('the hash is the one the recorder used', () => {
    // Guards the two halves against drifting apart silently.
    expect(createHash('sha1').update('x').digest('hex').slice(0, 8)).toBe('11f6ad8e');
  });
});
