// =============================================================================
// tracker-chunk-boundary.test.mjs — the teacher's tracker grid never rides into
// the STUDENT's tracker chunk (migration 0118, UT-10;
// docs/design/per-student-tracker-grid.md TG-7)
// -----------------------------------------------------------------------------
// routes/UnitTracker.tsx is the student's progress page (/progress/:classId).
// The teacher's page, routes/TeacherTracker.tsx, is loaded from it with a
// dynamic import() — its own chunk, which the student never fetches. A single
// STATIC import of the teacher side would pull the grid, its lib, the loader
// and the progress-page CSS into every student's download, and no budget
// would notice (scripts/perf-budgets.mjs names no tracker journey). This test
// walks the static, non-type import graph from the student page and holds that
// none of the teacher modules is in it.
//
// Mutation-tested 2026-12-09: a static `import { GRID_COPY } from
// './TeacherTracker'` in UnitTracker.tsx turned it red.
// =============================================================================

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { REPO } from '../lib/migrations.mjs';

const SRC = join(REPO, 'packages/app/src');
const ENTRY = join(SRC, 'routes/UnitTracker.tsx');

/** Teacher-side modules the student's tracker chunk must not reach. */
const FORBIDDEN = [
  /routes\/TeacherTracker\.tsx$/,
  /lib\/trackerGrid\.ts$/,
  /lib\/useLoad\.ts$/,
  /components\/LoadStatus\.tsx$/,
  /lib\/classTeacher\.ts$/,
  /lib\/classLessons\.ts$/,
  /progress\//,
  /styles\/trackerGrid\.css$/,
];

/** Static, value-carrying imports: `import … from 'x'` (not `import type`) and
 *  side-effect `import 'x'`. A dynamic `import('x')` is a chunk boundary. */
function staticImports(code) {
  const out = [];
  const re = /^\s*import\s+(?:(type)\s+)?(?:([\w*{}\s,$]+?)\s+from\s+)?['"]([^'"]+)['"]/gm;
  for (const m of code.matchAll(re)) {
    if (m[1]) continue; // import type … — erased
    out.push(m[3]);
  }
  return out;
}

function resolveLocal(from, spec) {
  if (!spec.startsWith('.')) return null;
  const base = resolve(dirname(from), spec);
  for (const c of [base, `${base}.ts`, `${base}.tsx`, join(base, 'index.ts'), join(base, 'index.tsx')]) {
    if (existsSync(c) && !c.endsWith('/') && /\.(tsx?|css)$/.test(c)) return c;
  }
  return null;
}

function reach(entry) {
  const seen = new Set();
  const stack = [entry];
  while (stack.length) {
    const file = stack.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    if (!/\.tsx?$/.test(file)) continue;
    for (const spec of staticImports(readFileSync(file, 'utf8'))) {
      const next = resolveLocal(file, spec);
      if (next) stack.push(next);
    }
  }
  return [...seen].map((f) => relative(SRC, f));
}

test('the student tracker chunk statically imports no teacher grid module', () => {
  const reached = reach(ENTRY);
  assert.ok(reached.includes('lib/unitTracker.ts'), 'the walk did not reach lib/unitTracker.ts: the parser is broken');
  const bad = reached.filter((f) => FORBIDDEN.some((re) => re.test(f)));
  assert.deepEqual(bad, [], `routes/UnitTracker.tsx now statically reaches teacher modules: ${bad.join(', ')}. Load them with import() (TG-7).`);
});

test('the teacher page is loaded from the student page by a dynamic import only', () => {
  const code = readFileSync(ENTRY, 'utf8');
  assert.match(code, /import\(\s*['"]\.\/TeacherTracker['"]\s*\)/, 'UnitTracker.tsx no longer lazy-loads ./TeacherTracker');
});
