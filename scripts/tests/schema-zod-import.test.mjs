// =============================================================================
// schema-zod-import.test.mjs — only packages/schema/src/zod.ts imports zod
// -----------------------------------------------------------------------------
// Review E1 (2026-11-29) moved the schema package to zod/mini. Every schema
// file reaches zod through `import * as z from './zod.js'`, which re-exports
// only the functions the package uses. Importing zod's OWN `z` namespace
// instead (from 'zod', 'zod/mini' or 'zod/v4…') looks harmless and builds
// fine in the app, but esbuild then keeps all of zod in both Edge Function
// bundles (~700 KB each: every locale, JSON Schema, the compiler). Measured in
// the E1 spike: 3.1 MB and 5.3 MB against 1.5 MB and 4 MB ceilings. The bundle
// ceilings would catch it eventually; this names the file at once.
//
// It also holds the other half of the rule: nothing outside the schema package
// imports zod (the schema package is the only one that depends on it).
//
// ZERO DEPENDENCIES (root-script rule): node: builtins only.
// =============================================================================

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const ALLOWED = 'packages/schema/src/zod.ts';
// Any static or dynamic import / re-export whose specifier is zod or a zod subpath.
const ZOD_IMPORT = /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)['"](zod(?:\/[^'"]*)?)['"]/g;

function walk(dir, out = []) {
    for (const name of readdirSync(dir)) {
        if (name === 'node_modules' || name === 'dist' || name.startsWith('.')) continue;
        const p = join(dir, name);
        if (statSync(p).isDirectory()) walk(p, out);
        else if (/\.(ts|tsx|mts|mjs|js)$/.test(name)) out.push(p);
    }
    return out;
}

export function zodImporters(files) {
    const hits = [];
    for (const file of files) {
        const rel = relative(repo, file);
        if (rel === ALLOWED) continue;
        for (const m of readFileSync(file, 'utf8').matchAll(ZOD_IMPORT)) hits.push(`${rel}: '${m[1]}'`);
    }
    return hits;
}

const SOURCES = ['packages/schema/src', 'packages/viewer/src', 'packages/app/src', 'packages/graph-kit/src', 'packages/grading-worker/src', 'supabase/functions']
    .map((d) => join(repo, d))
    .flatMap((d) => walk(d))
    .filter((f) => !f.endsWith('.bundle.js'));

test('only packages/schema/src/zod.ts imports zod', () => {
    assert.ok(SOURCES.some((f) => relative(repo, f) === ALLOWED), `${ALLOWED} is missing: the rule has nothing to anchor to`);
    const hits = zodImporters(SOURCES);
    assert.deepEqual(
        hits,
        [],
        `These import zod directly. Import \`* as z\` from packages/schema/src/zod.ts ` +
            `(add any new zod function to its list), or reach the schemas through ` +
            `@activity/schema. Why: zod's own namespace keeps all of zod in both ` +
            `Edge Function bundles.\n  ${hits.join('\n  ')}`,
    );
});

test('zod.ts re-exports named functions, never a whole namespace', () => {
    // `export * from 'zod/mini'` or `export * as z` in zod.ts brings the trap
    // back one level down: the schema files would still import from zod.ts,
    // and esbuild would keep all of zod again.
    const src = readFileSync(join(repo, ALLOWED), 'utf8');
    assert.doesNotMatch(src, /export\s*\*/, `${ALLOWED} must list the zod functions it re-exports by name`);
});

test('the scan recognises every import form (anti-vacuity)', () => {
    // Fixture text through the same regex: each form must be caught.
    const forms = [
        "import { z } from 'zod';",
        "import { z } from 'zod/mini';",
        'import * as z from "zod/v4/mini";',
        "export { object } from 'zod/mini';",
        "const z = await import('zod');",
        "import 'zod';",
    ];
    for (const form of forms) {
        assert.ok([...form.matchAll(ZOD_IMPORT)].length === 1, `not caught: ${form}`);
    }
    assert.equal([..."import * as z from './zod.js';".matchAll(ZOD_IMPORT)].length, 0);
});
