// =============================================================================
// print-linux.test.mjs — `pnpm print:linux` derives its versions (review D8, P4)
// -----------------------------------------------------------------------------
// The local Linux print lane is only faithful if its container matches what
// the repo actually runs: the Playwright image must carry the browser build
// the INSTALLED @playwright/test expects (a mismatched image fails with
// "Executable doesn't exist" or, worse, runs a different Chromium), pnpm must
// be the packageManager pin (the frozen-lockfile install refuses otherwise),
// and Node must be CI's (.nvmrc). A retyped number in the script would drift
// silently on the next `pnpm update`; these rows make it impossible.
//
// Not covered here (needs Docker): the run itself. It was run end to end on
// 2026-12-01 — see the script header for the result and the mutation check.
//
// ZERO DEPENDENCIES (root-script rule): node:fs + node:path + the script.
// =============================================================================

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
    REPO_ROOT,
    filesToCopy,
    imageFor,
    installedPlaywrightVersion,
    nodeMajor,
    parseArgs,
    pnpmVersion,
} from '../print-linux.mjs';

const SCRIPT = readFileSync(join(REPO_ROOT, 'scripts/print-linux.mjs'), 'utf8');
const lockfile = readFileSync(join(REPO_ROOT, 'pnpm-lock.yaml'), 'utf8');

test('the image tag is the INSTALLED @playwright/test version', () => {
    const installed = installedPlaywrightVersion();
    assert.equal(imageFor(installed), `mcr.microsoft.com/playwright:v${installed}-noble`);
    // …and main() actually uses these derivations, not a value of its own.
    assert.match(SCRIPT, /const image = imageFor\(installedPlaywrightVersion\(\)\);/);
    assert.match(SCRIPT, /const wantNode = nodeMajor\(\);/);
    assert.match(SCRIPT, /const wantPnpm = pnpmVersion\(\);/);
    assert.match(SCRIPT, /`WANT_NODE_MAJOR=\$\{wantNode\}`/);
    assert.match(SCRIPT, /`PNPM_VERSION=\$\{wantPnpm\}`/);
    // …and the installed copy is the one the lockfile resolves, so a stale
    // node_modules cannot pick the image.
    assert.match(lockfile, new RegExp(`'@playwright/test@${installed.replace(/\./g, '\\.')}'`));
});

test('pnpm and Node come from package.json and .nvmrc', () => {
    const pm = JSON.parse(readFileSync(join(REPO_ROOT, 'package.json'), 'utf8')).packageManager;
    assert.equal(`pnpm@${pnpmVersion()}`, pm.split('+')[0]);
    assert.equal(nodeMajor(), readFileSync(join(REPO_ROOT, '.nvmrc'), 'utf8').trim().replace(/^v/, '').split('.')[0]);
});

test('the script types no version number of its own', () => {
    // Comments may cite history; code may not hold a version.
    const code = SCRIPT.split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
    assert.doesNotMatch(code, /\bv?\d+\.\d+\.\d+\b/, 'a literal x.y.z in print-linux.mjs — derive it instead');
    assert.doesNotMatch(code, /playwright:v\d/, 'a hard-coded image tag');
});

test('it runs the same command CI does', () => {
    const ci = readFileSync(join(REPO_ROOT, '.github/workflows/ci.yml'), 'utf8');
    // CI's print-gates step: PRINT_BASELINES=1 + `playwright test print-`.
    assert.match(ci, /PRINT_BASELINES: '1'\s*\n\s*run: pnpm --filter @activity\/app exec playwright test print-\n/);
    assert.deepEqual(parseArgs([]).playwright, ['print-']);
    assert.match(SCRIPT, /PRINT_BASELINES=1 pnpm exec playwright test \$PW_ARGS/);
    assert.match(SCRIPT, /'-e', 'CI=1'/);
    assert.match(SCRIPT, /pnpm install --frozen-lockfile/);
});

test('args: a print-* filter replaces `print-`; flags and their values keep it', () => {
    assert.deepEqual(parseArgs(['--', 'print-baselines']).playwright, ['print-baselines']);
    assert.deepEqual(parseArgs(['--', '--workers=2']).playwright, ['print-', '--workers=2']);
    // A flag's VALUE is a bare word; it must not stand in for the filter.
    assert.deepEqual(parseArgs(['--', '--grep', 'callout']).playwright, ['print-', '--grep', 'callout']);
    assert.deepEqual(parseArgs(['--', '--workers', '2']).playwright, ['print-', '--workers', '2']);
    assert.equal(parseArgs(['--', '--reporter=line']).reporter, false);
    assert.equal(parseArgs([]).reporter, true);
    assert.equal(parseArgs(['--', 'print-baselines', '--update-snapshots=all']).update, true);
    assert.equal(parseArgs([]).update, false);
    assert.equal(parseArgs(['--amd64']).amd64, true);
});

test('env files never enter the container, deleted files are skipped', () => {
    const out = filesToCopy(
        ['a.ts', '.env.local', 'packages/app/.env.local', '.env.production.local', '.env.supabase', '.env.example', 'gone.ts', ''],
        ['gone.ts'],
    );
    assert.deepEqual(out, ['a.ts', '.env.example']);
});
