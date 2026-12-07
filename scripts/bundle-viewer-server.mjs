// =============================================================================
// scripts/bundle-viewer-server.mjs — Bundle the read-API server surface (S2)
// -----------------------------------------------------------------------------
// Bundles packages/viewer/src/server/index.ts (upgrade-on-read + the answer-key
// sanitizer + serve-time shuffles + SANITIZER_REV) into a single ESM file the
// get-activity Edge Function imports via a relative path — the same
// committed-bundle discipline as renderer.bundle.js, in a SEPARATE bundle so
// the read path never pays for (or waits on) the full renderer + KaTeX.
//
// Run:
//   pnpm bundle:viewer-server
//
// Output:
//   supabase/functions/_shared/viewer-server.bundle.js   (committed)
//
// Re-run after any change to packages/viewer/src/sanitize/, src/registry/, or
// packages/schema. CI regenerates it on every push and fails if it drifts from
// the committed file, so a stale bundle can't reach a deploy.
// =============================================================================

import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { VIEWER_SERVER_MAX_KIB } from './perf-budgets.mjs';
import { serverBundleVerdict } from './lib/server-bundle-ledger.mjs';
import { writeServerBundle } from './lib/server-bundle-output.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

const entry = resolve(root, 'packages/viewer/src/server/index.ts');
const outFile = resolve(
  root,
  'supabase/functions/_shared/viewer-server.bundle.js',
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

// ---- Client-code leak guard -------------------------------------------------
// SIZE is the guard, deliberately (the leak this catches went 888 KiB → 2.8 MB
// → 21 MB). The ceiling and its full reasoning live in scripts/perf-budgets.mjs
// (S8 ruling D5); the failure message below stays here, where it fires.
const MAX_KIB = VIEWER_SERVER_MAX_KIB;
const actualKiB = bytes / 1024;
if (actualKiB > MAX_KIB) {
  console.error('');
  console.error(
    'ERROR: viewer server bundle is ' +
      actualKiB.toFixed(1) +
      ' KiB, over the ' +
      MAX_KIB +
      ' KiB ceiling.',
  );
  console.error('');
  console.error('The read API must not carry rendering code. Most likely');
  console.error('something the server imports now reaches a block component —');
  console.error('components must be imported ONLY from registry/bindings.ts.');
  process.exit(1);
}

// ---- Size jump (the ledger in perf-budgets.mjs, ruled 2026-12-04) ----------
// The ceiling above catches a leak several times the bundle; this catches a
// STEP of more than SERVER_BUNDLE_JUMP_PCT from the recorded size, either way.
const jump = serverBundleVerdict('viewer', bytes);
if (!jump.ok) {
  console.error('');
  console.error('ERROR: ' + jump.message);
  process.exit(1);
}

console.log('');
console.log('Viewer server bundle: ' + outFile);
console.log('          ' + actualKiB.toFixed(1) + ' KiB (source map: ' + mapFile + ')');
console.log('');
console.log(
  'Re-run after any change to packages/schema or packages/viewer sanitize/registry.',
);
