// persistence.test.ts — the persisted viewer shape's version pin (review C10,
// 2026-12-01; store/persistence.ts header).
//
// A saved blob holds a student's UNSENT work: unchecked answers, queued
// checks, the in-flight idempotency keys (S6-3) and photos waiting to upload.
// A blob this build cannot read is overwritten by the student's next
// keystroke. So bumping VIEWER_STORE_SCHEMA_VERSION without a migration would
// silently lose that work on every open device, and record a second attempt
// for every check that was in flight.
//
// IF THIS GOES RED BECAUSE YOU BUMPED THE VERSION: in the same change, make
// hydrateViewerState migrate every earlier version's blob forward, then
// rewrite this test to prove it — a blob of each earlier version, holding a
// typed answer, a queued check and an in-flight key, hydrates with all three.
// Do not just change the expected number.
import { describe, expect, it } from 'vitest';
import { VIEWER_STORE_SCHEMA_VERSION } from '../src/index.js';

describe('VIEWER_STORE_SCHEMA_VERSION', () => {
  it('is 1: no persisted-shape migration exists yet (read the header before changing this)', () => {
    expect(VIEWER_STORE_SCHEMA_VERSION).toBe(1);
  });
});
