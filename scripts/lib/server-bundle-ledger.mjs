// =============================================================================
// scripts/lib/server-bundle-ledger.mjs — the size-JUMP check for the two
// Edge Function bundles (docs/HISTORY.md "A DELTA guard for the two Edge Function
// bundles (2026-08-23)", author ruling 2026-12-04)
// -----------------------------------------------------------------------------
// The absolute ceilings (VIEWER_SERVER_MAX_KIB, GRADING_SERVER_MAX_KIB) are
// order-of-magnitude tripwires, and grading has grown into the headroom that
// once caught 1 MB of MathLive arriving through the graph-kit barrel. This
// catches a STEP instead: a bundle more than SERVER_BUNDLE_JUMP_PCT away from
// its recorded baseline in SERVER_BUNDLE_LEDGER (perf-budgets.mjs) is red,
// either way. Growth is a possible leak; a big shrink left unrecorded would
// widen the room the next leak hides in (the shell meter's anti-fossil rule).
// The fix is one ledger row, in the same commit as the jump.
//
// Called from both bundle scripts (so `pnpm bundle:*`, CI's "bundle is up to
// date" steps and `pnpm verify`'s drift gates fire it) and from
// scripts/tests/server-bundle-ledger.test.mjs over the COMMITTED files.
// =============================================================================

import { SERVER_BUNDLE_LEDGER, SERVER_BUNDLE_JUMP_PCT } from '../perf-budgets.mjs';

/**
 * @param {'viewer' | 'grading'} name
 * @param {number} bytes the bundle's size on disk
 * @returns {{ ok: boolean, delta: number, pct: number, baseline: number, message: string }}
 */
export function serverBundleVerdict(name, bytes, ledger = SERVER_BUNDLE_LEDGER, pctBand = SERVER_BUNDLE_JUMP_PCT) {
    const entry = ledger[name];
    if (!entry) throw new Error(`no SERVER_BUNDLE_LEDGER row for "${name}"`);
    const baseline = entry.baselineBytes;
    const delta = bytes - baseline;
    const pct = (delta / baseline) * 100;
    const ok = Math.abs(pct) <= pctBand;
    const sign = delta >= 0 ? '+' : '';
    const message = ok
        ? `${name} server bundle ${bytes} B, ${sign}${pct.toFixed(1)}% from its ledger baseline (band ±${pctBand}%)`
        : [
              `${name} server bundle is ${bytes} B: ${sign}${delta} B (${sign}${pct.toFixed(1)}%) from its ` +
                  `recorded baseline of ${baseline} B, outside the ±${pctBand}% band.`,
              delta > 0
                  ? 'A step this size is how a leak looks (1 MB of MathLive once arrived through the graph-kit ' +
                    'barrel). Check what the server now imports before anything else.'
                  : 'A shrink this size must be banked, or the next leak hides in the room it leaves.',
              `If the change is deliberate: in scripts/perf-budgets.mjs, add a row to ` +
                  `SERVER_BUNDLE_LEDGER.${name}.spend { date, change, bytes: ${delta} } naming what moved it, ` +
                  `and set SERVER_BUNDLE_LEDGER.${name}.baselineBytes to ${bytes}, in this commit.`,
          ].join('\n');
    return { ok, delta, pct, baseline, message };
}
