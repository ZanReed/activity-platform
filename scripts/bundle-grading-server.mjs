// =============================================================================
// scripts/bundle-grading-server.mjs — Bundle the grading surface (S4)
// -----------------------------------------------------------------------------
// Bundles packages/viewer/src/server/grading-entry.ts (the check handler + the
// grading engine + graph-kit's pure scorers + the math engine) into a single
// ESM file the check-activity Edge Function imports by relative path — the same
// committed-bundle discipline as renderer.bundle.js and viewer-server.bundle.js.
//
// DELIBERATELY SEPARATE FROM viewer-server.bundle.js (ruling S4-1). Grading
// needs mathjs for expression equivalence; the read path does not, and its
// bundle carries a size ceiling precisely so opening an activity never waits on
// code only checking needs. Folding them together would make every activity
// OPEN pay the grader's cold start — and a grading fix would redeploy the read
// path with it.
//
// Run:
//   pnpm bundle:grading-server
//
// Output:
//   supabase/functions/_shared/grading-server.bundle.js   (committed)
//
// Re-run after any change to packages/viewer/src/server/, src/sanitize/,
// src/registry/, packages/schema, or packages/graph-kit's scorers. CI
// regenerates it on every push and fails if it drifts from the committed file,
// so a stale bundle can't reach a deploy.
// =============================================================================


import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { GRADING_SERVER_MAX_KIB } from './perf-budgets.mjs';
import { serverBundleVerdict } from './lib/server-bundle-ledger.mjs';
import { writeServerBundle } from './lib/server-bundle-output.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

const entry = resolve(root, 'packages/viewer/src/server/grading-entry.ts');
const outFile = resolve(
  root,
  'supabase/functions/_shared/grading-server.bundle.js',
);


const result = await build({
  entryPoints: [entry],
  bundle: true,
  format: 'esm',
  // Deno-neutral, same as the renderer bundle: no DOM, no node built-ins.
  platform: 'neutral',
  target: 'es2022',
  outfile: outFile,
  // The map is written APART from the deployed code, outside
  // supabase/functions/ (lib/server-bundle-output.mjs; efficiency item 8,
  // ruled 2026-12-07). It was inline: 77–83% of this file, paid on every cold start.
  sourcemap: 'external',
  write: false,
  // Bundle EVERYTHING (zod rides along via @activity/schema) — the Edge
  // Function must not depend on any package outside this bundle.
  external: [],
  mainFields: ['module', 'main'],
  define: {
    'process.env.NODE_ENV': '"production"',
  },
  // Unminified for readable Edge Function stack traces (renderer precedent).
  minify: false,
  logLevel: 'info',
});

const { bytes, mapFile } = await writeServerBundle(result, outFile, root);

// ---- Size ceiling -----------------------------------------------------------
// This bundle legitimately carries the math engine, so it is BIGGER than the
// read path's by design — and size is the guard rather than substring-matching
// because every real leak has been enormous (888 KiB → 2.8 MB → 21 MB). The
// ceiling and its full reasoning live in scripts/perf-budgets.mjs (S8 ruling
// D5); the failure message below stays here, where it fires.
const MAX_KIB = GRADING_SERVER_MAX_KIB;
const actualKiB = bytes / 1024;
if (actualKiB > MAX_KIB) {
  console.error('');
  console.error(
    'ERROR: grading server bundle is ' +
      actualKiB.toFixed(1) +
      ' KiB, over the ' +
      MAX_KIB +
      ' KiB ceiling.',
  );
  console.error('');
  console.error('Grading must not carry rendering or component code. Most');
  console.error('likely something the server imports now reaches a block');
  console.error('component — components import ONLY via registry/bindings.ts.');
  process.exit(1);
}

// ---- Size jump (the ledger in perf-budgets.mjs, ruled 2026-12-04) ----------
// The ceiling above catches a leak several times the bundle; this catches a
// STEP of more than SERVER_BUNDLE_JUMP_PCT from the recorded size, either way.
const jump = serverBundleVerdict('grading', bytes);
if (!jump.ok) {
  console.error('');
  console.error('ERROR: ' + jump.message);
  process.exit(1);
}

console.log('');
console.log('Grading server bundle: ' + outFile);
console.log('          ' + actualKiB.toFixed(1) + ' KiB (source map: ' + mapFile + ')');
console.log('');
console.log(
  'Re-run after any change to packages/viewer/src/server, sanitize/registry,',
);
console.log("packages/schema, or graph-kit's scorers.");
