#!/usr/bin/env node
// Review B2 (2026-11-29): the weekly dependency audit, production paths only.
//
//   pnpm audit:prod          exit 0 = nothing NEW at or above the threshold
//                            exit 1 = a new advisory, or a KNOWN entry that no
//                                     longer appears (delete it — see below)
//                            exit 2 = the audit itself could not run
//
// Scope: `pnpm audit --prod` — packages reached through `dependencies`, not
// `devDependencies`. That is the code that ships: the SPA, the viewer, the two
// Edge Function bundles (built from packages/schema, viewer and graph-kit) and
// the grading worker. The dev chains (eslint, vite, vitest, jsdom, the PWA
// plugin) carry most of the ~80 advisories and run only on a developer machine
// or in CI; they are E1's general version bumps, not this report's.
//
// Threshold: MODERATE and up fail; LOW is printed and never fails. A low on a
// prod path is still listed so it is seen, but it is not worth a red Monday.
//
// Deliberately NOT a CI gate: an advisory is published against code that has
// not changed, so a gate would turn main red on someone else's schedule. It is
// run by the author's Monday CI-health routine (step text in the review, B2).
//
// KNOWN lists advisories already triaged, each with why it stands and what
// clears it. It is not an ignore list: a known entry still prints every week,
// and one that stops appearing FAILS the run so the entry gets deleted rather
// than outliving its advisory (policy P4: a written roster is cross-checked).

import { spawnSync } from 'node:child_process';

const FAIL_AT = new Set(['moderate', 'high', 'critical']);

/** GHSA id → why it stands and what clears it. */
const KNOWN = {
    'GHSA-mrhx-c7xc-m3w5': {
        module: 'zod',
        why:
            'zod 3.25.76 is the last 3.x; the fix exists only in 4.6.6, and zod 4 is review E1. ' +
            'Exposure: a large array failing an unbounded array schema. On the server zod parses ' +
            'only documents read back from the database (upgradeActivityDocument over published ' +
            'versions, in check-activity, get-activity, practice and video-pause), never a request ' +
            'body. In browsers it also parses documents written by other teachers (Bank previews, ' +
            'print of published versions) and the glossary payload in the student viewer. So the ' +
            'worst case is a signed-in teacher storing an oversized array that then crashes a ' +
            'function or a reader\'s tab; it is not reachable without an account. Read 2026-11-29.',
        clears: 'the zod 4 migration (E1)',
    },
};

const run = spawnSync('pnpm', ['audit', '--prod', '--json'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
let report;
try {
    report = JSON.parse(run.stdout);
} catch {
    console.error(`pnpm audit --prod did not return JSON (exit ${run.status}):\n${run.error ?? run.stderr}`);
    process.exit(2);
}
if (report.error || !report.advisories) {
    console.error(`pnpm audit --prod failed: ${JSON.stringify(report.error ?? report).slice(0, 500)}`);
    process.exit(2);
}

const rows = Object.values(report.advisories).map((a) => ({
    id: a.github_advisory_id,
    module: a.module_name,
    severity: a.severity,
    title: a.title,
    patched: a.patched_versions,
    versions: [...new Set(a.findings.map((f) => f.version))].join(', '),
    paths: [...new Set(a.findings.flatMap((f) => f.paths))],
}));

const fresh = rows.filter((r) => FAIL_AT.has(r.severity) && !KNOWN[r.id]);
const known = rows.filter((r) => KNOWN[r.id]);
const low = rows.filter((r) => !FAIL_AT.has(r.severity) && !KNOWN[r.id]);
const gone = Object.entries(KNOWN).filter(([id]) => !rows.some((r) => r.id === id));

const line = (r) =>
    `  ${r.severity.padEnd(9)} ${r.module}@${r.versions}  ${r.id}  (fixed ${r.patched})\n` +
    `            ${r.title}\n            via ${r.paths.slice(0, 3).join(' | ')}${r.paths.length > 3 ? ` (+${r.paths.length - 3})` : ''}`;

console.log('Production-path dependency audit (pnpm audit --prod; fails at moderate+)');
console.log('-'.repeat(72));
console.log(fresh.length ? `NEW — needs a look (${fresh.length}):` : 'NEW: none');
for (const r of fresh) console.log(line(r));
if (known.length) {
    console.log(`\nKNOWN — triaged, still open (${known.length}):`);
    for (const r of known) console.log(`${line(r)}\n            why: ${KNOWN[r.id].why}\n            clears: ${KNOWN[r.id].clears}`);
}
if (low.length) {
    console.log(`\nLOW — listed, never fails (${low.length}):`);
    for (const r of low) console.log(line(r));
}
if (gone.length) {
    console.log(`\nKNOWN entries no longer reported — delete them from scripts/audit-prod.mjs:`);
    for (const [id, k] of gone) console.log(`  ${id} (${k.module}) — cleared by ${k.clears}?`);
}
console.log('-'.repeat(72));
const ok = fresh.length === 0 && gone.length === 0;
console.log(ok ? 'OK: nothing new at moderate or above.' : 'ATTENTION: see above.');
process.exit(ok ? 0 : 1);
