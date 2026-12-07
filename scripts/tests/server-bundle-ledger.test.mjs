// =============================================================================
// scripts/tests/server-bundle-ledger.test.mjs — the server bundles' size-jump
// ledger (docs/HISTORY.md "A DELTA guard for the two Edge Function bundles", ruled
// 2026-12-04)
// -----------------------------------------------------------------------------
// Run: `node --test scripts/tests/` (CI's script-test step; `pnpm verify`).
//
// Reads the COMMITTED bundles, so a commit that moves a bundle by more than the
// band without a ledger row is red here even if nobody re-ran the bundler. The
// bundle scripts run the same verdict when they write the file.
//
// Mutation-tested 2026-12-04, both paths:
//   - a real leak: graph-kit's MathLive-backed math-prompt-mount, imported AND
//     used in packages/viewer/src/server/grading-entry.ts (an unused import is
//     tree-shaken and proves nothing), took the grading bundle to 6,757,153 B
//     (+93%). This file went red naming the row; the bundler stopped first on
//     the 4000 KiB ceiling (as it then was; the inline source map doubled a
//     leak's bytes. Code only and a 770 KiB ceiling since 2026-12-07).
//   - the bundler's own jump branch: with grading's baseline set to 3,000,000,
//     `pnpm bundle:grading-server` exited 1 with the +16.6% message naming
//     SERVER_BUNDLE_LEDGER.grading.spend.
// =============================================================================

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import {
    SERVER_BUNDLE_LEDGER,
    SERVER_BUNDLE_JUMP_PCT,
    VIEWER_SERVER_MAX_KIB,
    GRADING_SERVER_MAX_KIB,
} from '../perf-budgets.mjs';
import { serverBundleVerdict } from '../lib/server-bundle-ledger.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

test('the band is the ruled 15% (raise it only by ruling)', () => {
    assert.equal(SERVER_BUNDLE_JUMP_PCT, 15);
});

test('each ledger: baseline = anchor + every spend row (the ledger cannot be skipped)', () => {
    assert.deepEqual(Object.keys(SERVER_BUNDLE_LEDGER).sort(), ['grading', 'viewer']);
    for (const [name, entry] of Object.entries(SERVER_BUNDLE_LEDGER)) {
        assert.match(entry.file, /^supabase\/functions\/_shared\/[a-z-]+\.bundle\.js$/, name);
        assert.match(entry.anchor.date, /^\d{4}-\d{2}-\d{2}$/, `${name}: anchor date`);
        assert.ok(Number.isInteger(entry.anchor.bytes) && entry.anchor.bytes > 0, `${name}: anchor bytes`);
        let sum = entry.anchor.bytes;
        for (const row of entry.spend) {
            assert.match(row.date ?? '', /^\d{4}-\d{2}-\d{2}$/, `${name}: spend row needs an ISO date`);
            assert.ok(row.change && row.change.length > 10, `${name}: spend row must say what moved it`);
            assert.ok(Number.isInteger(row.bytes) && row.bytes !== 0, `${name}: bytes is a non-zero delta`);
            sum += row.bytes;
        }
        assert.equal(
            entry.baselineBytes,
            sum,
            `SERVER_BUNDLE_LEDGER.${name}.baselineBytes must equal its anchor plus the sum of its spend rows`,
        );
    }
});

test('each baseline sits under its absolute ceiling', () => {
    assert.ok(SERVER_BUNDLE_LEDGER.viewer.baselineBytes <= VIEWER_SERVER_MAX_KIB * 1024);
    assert.ok(SERVER_BUNDLE_LEDGER.grading.baselineBytes <= GRADING_SERVER_MAX_KIB * 1024);
});

for (const name of ['viewer', 'grading']) {
    test(`the committed ${name} bundle is within ±${SERVER_BUNDLE_JUMP_PCT}% of its ledger baseline`, () => {
        const bytes = statSync(resolve(root, SERVER_BUNDLE_LEDGER[name].file)).size;
        const v = serverBundleVerdict(name, bytes);
        assert.ok(v.ok, v.message);
    });
}

test('the verdict fires both ways and names the row to bump (not vacuous)', () => {
    const ledger = { grading: { baselineBytes: 1000 } };
    assert.equal(serverBundleVerdict('grading', 1150, ledger, 15).ok, true, 'at the band edge');
    const up = serverBundleVerdict('grading', 1151, ledger, 15);
    assert.equal(up.ok, false);
    assert.match(up.message, /SERVER_BUNDLE_LEDGER\.grading\.spend/);
    assert.match(up.message, /baselineBytes to 1151/);
    assert.match(up.message, /leak/);
    const down = serverBundleVerdict('grading', 849, ledger, 15);
    assert.equal(down.ok, false);
    assert.match(down.message, /banked/);
    assert.throws(() => serverBundleVerdict('renderer', 1, ledger, 15), /no SERVER_BUNDLE_LEDGER row/);
});
