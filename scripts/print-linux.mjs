#!/usr/bin/env node
// =============================================================================
// scripts/print-linux.mjs — CI's print-gates job, run locally in Linux
// (review D8, 2026-12-01)
// -----------------------------------------------------------------------------
//   pnpm print:linux                      the whole print lane, baselines ON
//   pnpm print:linux -- print-baselines   any playwright args replace `print-`
//   pnpm print:linux -- print-baselines --update-snapshots=all
//                                         regenerate the Linux images and copy
//                                         the -linux.png files back
//
// WHY: the screenshot baselines are Linux-authoritative (S5-7) — macOS font
// rasterisation fails them for no reason a human would call a defect — so on a
// Mac `test:e2e:print` SKIPS them, and a print-CSS change used to be checked by
// pushing and reading CI. This runs the same command CI's `print-gates` step
// runs (`PRINT_BASELINES=1 playwright test print-`, CI=1) inside the Playwright
// Linux image, against a COPY of the working tree.
//
// WHAT IT COPIES: `git ls-files --cached --others --exclude-standard` — tracked
// files plus untracked, un-ignored ones, i.e. your uncommitted change is what
// gets tested. Ignored files never enter the container, so .env.local,
// .env.supabase, node_modules and any dist/ stay behind; the env files are
// dropped by name as well, belt and braces. The container installs its own
// node_modules (`pnpm install --frozen-lockfile`, like CI) and the lane builds
// its own dist inside it. With no .env.local in the copy, the dev servers see
// the same env CI does, and the stub lanes' Supabase origin is whatever
// e2e/helpers/e2eOrigins.ts pins — nothing in the container listens there.
//
// WHAT COMES BACK: only packages/app/test-results-print-linux/ (failure traces
// + diffs, gitignored; its own folder, so a parallel session's test-results/
// is never wiped), and with --update-snapshots the print-baselines *-linux.png
// files. Both are chowned to your uid/gid inside the container before the copy,
// so a Linux host gets no root-owned files. The container is --rm; the pnpm
// store lives in a named volume (activity-print-linux-pnpm-store-<arch>) so
// the second run does not re-download; `docker volume rm` it to reclaim space.
//
// VERSIONS ARE DERIVED, NEVER TYPED (P4): the image tag is the INSTALLED
// @playwright/test version (packages/app/node_modules), so the browser build
// matches the one the test runner expects; pnpm comes from package.json's
// packageManager; the image's Node major is checked against .nvmrc (CI's
// source) and the run refuses on a mismatch. scripts/tests/print-linux.test.mjs
// pins each derivation and that main() is the one using them.
//
// ARCHITECTURE: native by default (arm64 on Apple silicon), read from the
// Docker daemon, not from Node (an x64 Node under Rosetta says x64). CI is x86-64.
// Measured 2026-12-01 on the author's Mac: native arm64, the whole lane, 105
// passed in 1m43s, all 26 baselines within their 1% tolerance (the limit then; 100 px since 2026-12-07) — and a 24px
// print-padding change turned 23 of them red, so the comparison is live. But
// REGENERATING on arm64 is not byte-faithful: `--update-snapshots=all` rewrote
// chart-print-chromium-linux.png (1 of 26). So COMPARE runs natively, while
// UPDATE refuses unless the run is x86-64 (`--amd64`, emulated and far slower,
// or a Linux x86-64 host): a committed baseline must be what CI renders. CI's
// manual `print-baselines` dispatch stays the authoritative generator.
// =============================================================================

import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const REPO_ROOT = resolve(fileURLToPath(import.meta.url), '../..');
const APP = 'packages/app';
/** Where this lane's traces and diffs land on the host (gitignored). */
export const RESULTS_DIR = 'test-results-print-linux';
const SNAPSHOT_DIR = `${APP}/e2e/print-baselines.e2e.ts-snapshots`;

// ---- derived versions ------------------------------------------------------

export function installedPlaywrightVersion(root = REPO_ROOT) {
    const p = join(root, APP, 'node_modules/@playwright/test/package.json');
    if (!existsSync(p)) {
        throw new Error(`print:linux: ${p} is missing — run \`pnpm install\` first.`);
    }
    return JSON.parse(readFileSync(p, 'utf8')).version;
}

export function pnpmVersion(root = REPO_ROOT) {
    const pm = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).packageManager ?? '';
    const m = /^pnpm@(\d+\.\d+\.\d+)/.exec(pm);
    if (!m) throw new Error(`print:linux: package.json packageManager is "${pm}", expected pnpm@x.y.z`);
    return m[1];
}

export function nodeMajor(root = REPO_ROOT) {
    const v = readFileSync(join(root, '.nvmrc'), 'utf8').trim().replace(/^v/, '');
    const m = /^(\d+)/.exec(v);
    if (!m) throw new Error(`print:linux: .nvmrc holds "${v}", expected a Node major`);
    return m[1];
}

// `noble` = Ubuntu 24.04, the image of CI's `ubuntu-latest`.
export function imageFor(version) {
    return `mcr.microsoft.com/playwright:v${version}-noble`;
}

// ---- what enters the container ---------------------------------------------

// Never copied even if someone un-ignores one. Matches basenames.
export const NEVER_COPY = [/^\.env\.local$/, /^\.env\..*\.local$/, /^\.env\.supabase$/];

export function filesToCopy(listed, deleted) {
    const gone = new Set(deleted);
    return listed.filter((f) => {
        if (!f || gone.has(f)) return false;
        const base = f.split('/').pop();
        return !NEVER_COPY.some((re) => re.test(base));
    });
}

function gitList(args) {
    return execFileSync('git', ['ls-files', '-z', ...args], { cwd: REPO_ROOT, maxBuffer: 64 << 20 })
        .toString('utf8')
        .split('\0')
        .filter(Boolean);
}

// ---- args -------------------------------------------------------------------

/** Docker's architecture name → the one this script (and its volume names)
 *  use. The DAEMON's, not Node's: an x64 Node under Rosetta on Apple silicon
 *  says x64 while Docker runs arm64 images (review of fixes F8, 2026-12-04). */
export function dockerArch(name) {
    const a = String(name ?? '').trim().toLowerCase();
    if (a === 'x86_64' || a === 'amd64') return 'amd64';
    if (a === 'aarch64' || a === 'arm64') return 'arm64';
    return a || 'unknown';
}

/** What the run renders on: `--amd64` forces the emulated x86-64 image,
 *  otherwise the daemon's native architecture. Update needs amd64. */
export function runArch({ amd64, daemon }) {
    return amd64 ? 'amd64' : dockerArch(daemon);
}

export function parseArgs(argv) {
    const out = { amd64: false, playwright: [] };
    for (const a of argv) {
        if (a === '--amd64') out.amd64 = true;
        else if (a === '--') continue;
        else out.playwright.push(a);
    }
    // No print-* filter given → CI's: every print suite, by file prefix. Keyed
    // on the `print-` prefix rather than "any bare word", because a flag's
    // value (`--grep callout`, `--workers 2`) is a bare word too, and treating
    // it as the filter would run the whole e2e suite across every project.
    if (!out.playwright.some((a) => a.startsWith('print-'))) out.playwright.unshift('print-');
    out.update = out.playwright.some((a) => a.startsWith('--update-snapshots') || a === '-u');
    out.reporter = !out.playwright.some((a) => a.startsWith('--reporter'));
    return out;
}

// ---- the script that runs inside the container -----------------------------

// Positional args after `bash -c <script> inner`: none; everything is env.
// PW_ARGS is NUL-free, space-joined, each arg single-quoted by the host.
export const INNER = String.raw`
set -euo pipefail
finish() { chown -R "$HOST_UID:$HOST_GID" /out/test-results /out/snapshots 2>/dev/null || true; }
trap finish EXIT
have_node=$(node -p 'process.versions.node.split(".")[0]')
if [ "$have_node" != "$WANT_NODE_MAJOR" ]; then
  echo "print:linux: the image ships Node $have_node, .nvmrc (CI) says $WANT_NODE_MAJOR — refusing; bump Playwright or .nvmrc so they agree." >&2
  exit 3
fi
mkdir -p /work && cd /work && tar -xf -
echo "print:linux: installing pnpm@$PNPM_VERSION + dependencies (frozen lockfile)..."
npm install -g "pnpm@$PNPM_VERSION" >/tmp/pnpm.log 2>&1 || { cat /tmp/pnpm.log; exit 1; }
pnpm config set store-dir /pnpm-store >/dev/null
pnpm install --frozen-lockfile --prefer-offline >/tmp/install.log 2>&1 || { tail -40 /tmp/install.log; exit 1; }
cd packages/app
set +e
eval "PRINT_BASELINES=1 pnpm exec playwright test $PW_ARGS"
code=$?
set -e
if [ -d test-results ] && [ -n "$(ls -A test-results 2>/dev/null)" ]; then
  cp -R test-results/. /out/test-results/
fi
if [ "$UPDATE" = "1" ] && [ "$code" = "0" ]; then
  cp e2e/print-baselines.e2e.ts-snapshots/*-linux.png /out/snapshots/ || code=1
fi
exit $code
`;

const shq = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;

// ---- main -------------------------------------------------------------------

function fail(msg) {
    console.error(`print:linux: ${msg}`);
    process.exit(1);
}

function main() {
    const args = parseArgs(process.argv.slice(2));

    const platform = args.amd64 ? 'linux/amd64' : null;

    const info = spawnSync('docker', ['info', '--format', '{{.Architecture}}'], {
        encoding: 'utf8',
        timeout: 20_000,
    });
    if (info.error?.code === 'ENOENT') {
        fail('`docker` is not installed. This lane needs Docker (Docker Desktop on a Mac).');
    }
    if (info.status !== 0) {
        fail('Docker is installed but the daemon is not answering — start Docker Desktop and re-run.');
    }
    // Decided from the DAEMON (review of fixes F8): an x64 Node under Rosetta
    // used to pass this check while Docker ran the arm64 image.
    const arch = runArch({ amd64: args.amd64, daemon: info.stdout });
    if (args.update && arch !== 'amd64') {
        fail(
            `--update-snapshots on native ${arch} would commit images CI (x86-64) does not render — ` +
                'arm64 rewrote chart-print-chromium-linux.png on 2026-12-01. Add --amd64 (emulated, slow), ' +
                "or use CI's manual print-baselines dispatch.",
        );
    }

    // Every derivation before anything on disk is touched.
    const image = imageFor(installedPlaywrightVersion());
    const wantNode = nodeMajor();
    const wantPnpm = pnpmVersion();
    const name = `activity-print-linux-${process.pid}`;
    const playwrightArgs = [...args.playwright, ...(args.reporter ? ['--reporter=list'] : [])];

    // Its OWN folder, never test-results/: this checkout is shared, and
    // wiping that would take another session's Playwright traces with it
    // (review of fixes F7, 2026-12-04).
    const resultsHost = join(REPO_ROOT, APP, RESULTS_DIR);
    rmSync(resultsHost, { recursive: true, force: true });
    mkdirSync(resultsHost, { recursive: true });

    const files = filesToCopy(gitList(['--cached', '--others', '--exclude-standard']), gitList(['--deleted']));
    console.log(`print:linux: ${image}${platform ? ` (${platform}, emulated)` : ` (native ${arch})`}`);
    console.log(`print:linux: copying ${files.length} files (tracked + untracked, never ignored ones)`);
    console.log(`print:linux: playwright test ${playwrightArgs.join(' ')}  [PRINT_BASELINES=1 CI=1]`);

    const dockerArgs = [
        'run', '--rm', '-i', '--init', '--name', name,
        ...(platform ? ['--platform', platform] : []),
        '-e', 'CI=1',
        '-e', `WANT_NODE_MAJOR=${wantNode}`,
        '-e', `PNPM_VERSION=${wantPnpm}`,
        '-e', `PW_ARGS=${playwrightArgs.map(shq).join(' ')}`,
        '-e', `UPDATE=${args.update ? '1' : '0'}`,
        '-e', `HOST_UID=${process.getuid?.() ?? 0}`,
        '-e', `HOST_GID=${process.getgid?.() ?? 0}`,
        '-v', `activity-print-linux-pnpm-store-${arch}:/pnpm-store`,
        '-v', `${resultsHost}:/out/test-results`,
        ...(args.update ? ['-v', `${join(REPO_ROOT, SNAPSHOT_DIR)}:/out/snapshots`] : ['--tmpfs', '/out/snapshots']),
        image, 'bash', '-c', INNER,
    ];

    // bsdtar on macOS: COPYFILE_DISABLE + --no-xattrs keep AppleDouble `._*`
    // files out of the archive (Playwright tried to load `._print-rules.e2e.ts`
    // as a spec on the first prototype run).
    const tar = spawn('tar', ['--no-xattrs', '--null', '-T', '-', '-cf', '-'], {
        cwd: REPO_ROOT,
        env: { ...process.env, COPYFILE_DISABLE: '1' },
        stdio: ['pipe', 'pipe', 'inherit'],
    });
    tar.stdin.end(files.join('\0') + '\0');
    const docker = spawn('docker', dockerArgs, { stdio: ['pipe', 'inherit', 'inherit'] });
    tar.stdout.pipe(docker.stdin);

    const kill = () => spawnSync('docker', ['rm', '-f', name], { stdio: 'ignore' });
    const stop = () => {
        kill();
        process.exit(130);
    };
    process.on('SIGINT', stop);
    process.on('SIGTERM', stop);

    // A container that exits before draining stdin (the Node-major refusal, a
    // failed pull) closes the pipe under tar: an EPIPE here is expected, and
    // the container's own exit code is the one to report.
    docker.stdin.on('error', () => {});
    tar.stdout.on('error', () => {});
    let tarFailed = false;
    tar.on('error', (e) => fail(`could not run tar: ${e.message}`));
    docker.on('error', (e) => fail(`could not run docker: ${e.message}`));
    tar.on('close', (code) => {
        // A partial tree must not be tested as if it were the working tree.
        if (code !== 0 && code !== null && !docker.exitCode) {
            tarFailed = true;
            console.error(`print:linux: tar exited ${code} while copying the tree — stopping the container.`);
            kill();
        }
    });

    docker.on('close', (code) => {
        if (tarFailed) process.exit(1);
        if (code === 0) {
            console.log(
                args.update
                    ? `print:linux: passed; -linux.png files copied into ${SNAPSHOT_DIR} — review the diff before committing.`
                    : 'print:linux: passed.',
            );
        } else {
            console.error(`print:linux: FAILED (exit ${code}). Traces and image diffs: ${APP}/${RESULTS_DIR}/`);
            console.error('  open one with: pnpm --filter @activity/app exec playwright show-trace <path>/trace.zip');
        }
        process.exit(code ?? 1);
    });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
