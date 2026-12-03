#!/usr/bin/env node
// Review E2 (2026-11-29): the Edge Functions have NO remote imports, so they
// need no deno.lock — and this keeps that true.
//
// Why a guard and not a lockfile. E2 asked for a deno.lock because supabase-js
// came from esm.sh with nothing pinning its transitive graph. Review D5
// (2026-11-28) removed supabase-js from every function, and on 2026-11-29 the
// four deploy graphs held only local files (the two committed bundles, their
// entrypoints, _shared/, photo-handoff's helpers). A lockfile over a graph with
// no remote modules pins nothing. Worse, it would be read as a pin that is not
// there: Supabase CLI 2.109.0's default deploy (API mode) uploads the walked
// local imports, the function's deno.json and its static files, and NO
// deno.lock (read from the CLI source at v2.109.0,
// apps/cli/src/shared/functions/deploy.ts → writeSourceDeployForm). The repo
// has since moved to CLI 3.4 (8c46edb6), whose `pnpm deploy:*` scripts pass
// `--use-api`; that 3.x's API deploy still sends no deno.lock was NOT re-read
// from its source (review of fixes N3, 2026-12-04). Either way the honest pin
// is "nothing remote", checked here.
//
// What it walks. `deno info --json` on each supabase/functions/*/index.ts,
// twice:
//   1. as a deploy resolves it — from the function's own folder (so its
//      deno.json, if any, is the config), with DENO_NO_PACKAGE_JSON=1 so the
//      repo's package.json cannot make a bare specifier resolve here that the
//      server would not (the CLI's Docker bundler sets the same variable);
//   2. under the check-only config scripts/deno-check/deno.json, which the
//      "Edge Functions typecheck" step uses ("lock": false there for the same
//      reason: its npm packages resolve from node_modules, pinned by
//      pnpm-lock.yaml, so it too has no remote module).
// --no-remote (both walks) and --no-npm (the deploy walk) mean a remote import
// shows up as a module that failed to load, without needing the network; an
// import that resolves to nothing is read off its importer's dependency entry. Every module must be file: or
// data: (an inline source map) and must have loaded.
//
// If this goes red because a function needs a remote package: do not just add
// a deno.lock — the deploy does not read one. Build it into a committed bundle
// (as get-activity and check-activity do) or bring the deploy path to the
// author for a ruling. Mutation-tested 2026-11-29: an esm.sh import, an npm:
// import, a jsr: dynamic import, a type-only remote import, an unmapped bare
// specifier, an npm: import planted in the grading bundle, a computed
// import(), a new Worker(), a config.toml function with no folder, and a set
// `entrypoint` each went red (review E2). Known blind spot: a template literal
// with an interpolation, import(`https://${h}/x`), passes both deno info and
// the scan.

import { spawnSync } from 'node:child_process';
import { readdirSync, existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const fnRoot = join(repo, 'supabase/functions');
const checkConfig = join(repo, 'scripts/deno-check/deno.json');

const which = spawnSync('deno', ['--version'], { encoding: 'utf8' });
if (which.status !== 0) {
    console.error('deno is not installed: brew install deno (CI pins v2.9.8)');
    process.exit(1);
}

const functions = readdirSync(fnRoot, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('_') && existsSync(join(fnRoot, d.name, 'index.ts')))
    .map((d) => d.name)
    .sort();

// Floor: the four that exist today. A deleted function lowers it
// deliberately; a broken directory scan cannot pass silently.
if (functions.length < 4) {
    console.error(`only ${functions.length} functions found under supabase/functions — the scan is broken`);
    process.exit(1);
}

// Cross-check the roster against supabase/config.toml (policy P4), which the
// CLI reads on deploy: every [functions.<slug>] must be a folder walked here,
// and none may set `entrypoint` (the walk assumes index.ts), `import_map` (the
// walk assumes the folder's own deno.json) or `static_files` (uploaded without
// being walked). Any of those needs this script taught first.
const toml = readFileSync(join(repo, 'supabase/config.toml'), 'utf8');
const configured = [...toml.matchAll(/^\[functions\.([^\]]+)\]\s*$/gm)].map((m) => m[1]).sort();
const rosterErrors = [];
for (const slug of configured) if (!functions.includes(slug)) rosterErrors.push(`config.toml declares [functions.${slug}] but supabase/functions/${slug}/index.ts does not exist`);
for (const fn of functions) if (!configured.includes(fn)) rosterErrors.push(`supabase/functions/${fn}/ has no [functions.${fn}] in config.toml`);
for (const key of ['entrypoint', 'import_map', 'static_files']) {
    if (new RegExp(`^\\s*${key}\\s*=`, 'm').test(toml)) rosterErrors.push(`config.toml sets \`${key}\` — this walk does not model it yet`);
}
if (rosterErrors.length) {
    for (const e of rosterErrors) console.error(`  FAIL  ${e}`);
    process.exit(1);
}

// deno info sees only imports it can resolve statically. A computed
// `import(x)`, a `new Worker(...)` or `importScripts(...)` never enters the
// graph, so the local files of each deploy graph are scanned for them. The
// lookbehind skips method calls such as mathjs's `math.import(...)`.
const HIDDEN = [/(?<![.\w$])import\s*\((?!\s*['"`])/, /\bnew\s+Worker\s*\(/, /\bimportScripts\s*\(/];

// node: builtins ship with the runtime, so they need no lock either.
const LOCAL = /^(file|data|node):/;
let failures = 0;

function walk(fn, mode) {
    const entry = join(fnRoot, fn, 'index.ts');
    const args = ['info', '--json', '--no-remote'];
    const opts = { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, env: { ...process.env } };
    if (mode === 'deploy') {
        opts.cwd = join(fnRoot, fn);
        opts.env.DENO_NO_PACKAGE_JSON = '1';
        args.push('--no-npm');
    } else {
        // npm packages resolve from the installed node_modules here (the
        // config's nodeModulesDir: manual) — local files pinned by
        // pnpm-lock.yaml, so --no-npm would only break the walk.
        opts.cwd = repo;
        args.push('--config', checkConfig);
    }
    args.push(entry);
    const run = spawnSync('deno', args, opts);
    if (run.status !== 0) {
        console.error(`  FAIL  ${fn} (${mode}): deno info exited ${run.status}\n${run.stderr}`);
        failures++;
        return;
    }
    const graph = JSON.parse(run.stdout);
    const bad = graph.modules.filter((m) => !LOCAL.test(m.specifier) || m.error);
    // An import that does not resolve at all (an unmapped bare specifier such
    // as `'zod'`) never becomes a module: deno info records it on the
    // importer's dependency entry instead, so read those too.
    const unresolved = graph.modules.flatMap((m) =>
        (m.dependencies ?? []).flatMap((d) =>
            [d.code, d.type].filter((r) => r?.error).map((r) => `${d.specifier} (from ${m.specifier.split('/').slice(-2).join('/')})  — ${r.error}`),
        ),
    );
    const npm = Object.keys(graph.npmPackages ?? {});
    const local = graph.modules.length - bad.length;
    if (mode === 'deploy') {
        for (const m of graph.modules) {
            if (!m.specifier.startsWith('file:')) continue;
            const src = readFileSync(fileURLToPath(m.specifier), 'utf8');
            for (const re of HIDDEN) {
                const hit = src.match(re);
                if (hit) unresolved.push(`${hit[0].trim()} in ${m.specifier.split('/').slice(-2).join('/')} — a computed import that deno info cannot see`);
            }
        }
    }
    if (bad.length === 0 && unresolved.length === 0 && npm.length === 0 && local > 0) {
        console.log(`  ok    ${fn.padEnd(18)} ${mode.padEnd(6)} ${String(local).padStart(4)} local modules, 0 remote`);
        return;
    }
    failures++;
    console.error(`  FAIL  ${fn} (${mode}):`);
    for (const m of bad) console.error(`        ${m.specifier.slice(0, 120)}${m.error ? `  — ${m.error.split('\n')[0]}` : ''}`);
    for (const u of unresolved) console.error(`        unresolved import ${u}`);
    for (const p of npm) console.error(`        npm package ${p}`);
    if (local === 0) console.error('        no local modules walked — the graph read is broken');
}

console.log('Edge Functions: no remote imports (review E2)');
for (const fn of functions) {
    walk(fn, 'deploy');
    walk(fn, 'check');
}

if (failures > 0) {
    console.error(
        `\n${failures} graph(s) reach a module that is not a local file, or an import that does not resolve. The deploy uploads no ` +
            'deno.lock, so a remote import here would float between deploys. Read the header of ' +
            'scripts/edge-remote-imports.mjs before changing this.',
    );
    process.exit(1);
}
