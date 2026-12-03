// =============================================================================
// db-types.test.mjs — the committed database types match the migrations
// (review C1 slice 3; docs/design/database-snapshot-and-types.md D2)
// -----------------------------------------------------------------------------
// `pnpm db:types` writes packages/db-types/database.types.ts and its Deno copy
// from the local stack, with a sha256 of every migration file in the header.
// CI cannot run the generator (no Docker in the check job, D1), so it checks
// what it can:
//
//   1. the stamp equals the migrations on this checkout — a migration changed
//      without a regeneration goes red here, naming the fix;
//   2. the two copies are byte-identical;
//   3. the generated Functions section and scripts/lib/migrations.mjs agree on
//      every callable function's name, parameters and which ones have
//      defaults. The generator read the real database, so this is Postgres
//      checking the node parser that rpc-arguments relies on (216 functions,
//      exact, on 2026-11-26).
//
// Honest limits: the stamp proves the file was regenerated after the last
// migration edit, from a local stack whose applied migrations matched the
// files in content (db-types.mjs checks that) — not that nobody hand-edited
// the output, nor that no hand-run SQL changed the local schema.
// =============================================================================

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { REPO, functions, highestMigration } from '../lib/migrations.mjs';
import { DB_TYPES_FILES, RPC_TYPES_FILES, migrationsHash, appliedMismatch } from '../db-types.mjs';
import { databaseBody } from '../db-types-live-diff.mjs';

const [main, deno] = DB_TYPES_FILES.map((f) => readFileSync(resolve(REPO, f), 'utf8'));

test('the types were generated from THESE migrations (run `pnpm db:types`)', () => {
  const stamp = main.match(/^\/\/ migrations: 0001–(\d{4}), sha256 ([0-9a-f]{64})$/m);
  assert.ok(stamp, `${DB_TYPES_FILES[0]} has no migrations stamp — regenerate it with \`pnpm db:types\``);
  assert.equal(stamp[1], highestMigration(), `the types stop at ${stamp[1]} but ${highestMigration()} exists — run \`pnpm db:types\` (a cloud session lists it as a pending author action)`);
  assert.equal(stamp[2], migrationsHash(), 'a migration file changed since the types were generated — run `pnpm db:types` and commit both copies');
});

test('the Deno copies are byte-identical', () => {
  assert.ok(main === deno, `${DB_TYPES_FILES[1]} differs from ${DB_TYPES_FILES[0]} — \`pnpm db:types\` writes both`);
  const [rpc, rpcDeno] = RPC_TYPES_FILES.map((f) => readFileSync(resolve(REPO, f), 'utf8'));
  assert.ok(rpc === rpcDeno, `${RPC_TYPES_FILES[1]} differs from ${RPC_TYPES_FILES[0]} — \`pnpm db:types\` copies it (or copy it by hand: it is not generated)`);
});

/** name -> sorted overload signatures `a,b?` from the generated Functions section. */
function generatedSignatures(text) {
  const sec = text.slice(text.indexOf('\n    Functions: {'), text.indexOf('\n    Enums: {'));
  const out = new Map();
  for (const part of sec.split(/\n(?=      [a-z_0-9]+:)/).slice(1)) {
    const name = part.match(/^      ([a-z_0-9]+):/)[1];
    const sigs = [];
    for (const a of part.matchAll(/Args:\s*(never|\{)/g)) {
      if (a[1] === 'never') { sigs.push(''); continue; }
      let depth = 1, j = a.index + a[0].length;
      const from = j;
      while (depth && j < part.length) { if (part[j] === '{') depth++; else if (part[j] === '}') depth--; j++; }
      const keys = [];
      let d = 0;
      for (const k of part.slice(from, j - 1).matchAll(/([{}])|(?:^|[\s;])([a-z_0-9]+)(\?)?:/g)) {
        if (k[1] === '{') d++; else if (k[1] === '}') d--; else if (d === 0) keys.push(k[2] + (k[3] ?? ''));
      }
      sigs.push(keys.sort().join(','));
    }
    out.set(name, sigs.sort());
  }
  return out;
}

test('Postgres (through the generator) and the node parser agree on every callable function', () => {
  const generated = generatedSignatures(main);
  const parsed = new Map();
  for (const [n, defs] of functions().live) {
    if (defs.every((d) => /^(trigger|event_trigger)$/.test(d.returns))) continue; // the generator omits them
    parsed.set(n, defs.map((d) => d.params.map((p) => p.name + (p.optional ? '?' : '')).sort().join(',')).sort());
  }
  assert.ok(generated.size >= 200, `only ${generated.size} functions read from the types file — its layout changed`);
  assert.deepEqual(generated.get('photo_answers_on'), ['', 'p_activity_id'], 'both overloads of photo_answers_on');
  const diff = [...new Set([...generated.keys(), ...parsed.keys()])].sort()
    .filter((n) => JSON.stringify(generated.get(n)) !== JSON.stringify(parsed.get(n)))
    .map((n) => `${n}: generated ${JSON.stringify(generated.get(n) ?? null)} · parser ${JSON.stringify(parsed.get(n) ?? null)}`);
  assert.deepEqual(diff, [], `\n${diff.join('\n')}\n(stale types → \`pnpm db:types\`; otherwise scripts/lib/migrations.mjs mis-reads a migration)`);
});

test('the local-stack check compares CONTENT, not just version numbers', () => {
  const files = [{ file: '0001_a.sql', raw: 'create table t (\n  id uuid\n);\n\nselect 1;\n' }, { file: '0002_b.sql', raw: 'select 2;\n' }];
  const applied = [{ version: '0001', statements: 'create table t (\n  id uuid\n)\nselect 1' }, { version: '0002', statements: 'select 2' }];
  assert.equal(appliedMismatch(applied, files), null, 'whitespace and semicolons between statements do not count');
  assert.match(appliedMismatch(applied.slice(0, 1), files), /not applied: 0002/);
  assert.match(appliedMismatch([...applied, { version: '0003', statements: 'x' }], files), /applied but no file: 0003/);
  const edited = [files[0], { file: '0002_b.sql', raw: 'select 3;\n' }];
  assert.match(appliedMismatch(applied, edited), /edited since it was applied: 0002_b\.sql.*--reset/);
  assert.match(appliedMismatch([], files), /no applied migrations/);
});

test('the live diff ignores the hosted preamble and helper formatting, not a real difference', () => {
  const local = 'export type Json = string\n\nexport type Database = {\n  public: {\n    Functions: {\n      f: { Args: { p_a: string }; Returns: Json }\n    }\n  }\n}\n\ntype X<T extends A extends B ? C : never = never> = T\n';
  const hosted = local
    .replace('export type Database = {\n', 'export type Database = {\n  // Allows to automatically instantiate createClient with right options\n  // instead of createClient<Database, { PostgrestVersion: \'XX\' }>(URL, KEY)\n  __InternalSupabase: {\n    PostgrestVersion: "14.5"\n  }\n')
    .replace('T extends A extends B ? C : never = never', 'T extends (A extends B ? C : never) = never');
  assert.equal(databaseBody(hosted), databaseBody(local));
  assert.notEqual(databaseBody(local.replace('p_a', 'p_b')), databaseBody(local));
  assert.match(databaseBody(main), /^export type Database = \{[\s\S]*Functions: \{[\s\S]*\n\}$/, 'the committed file has a Database type');
});

// ---- the Edge Functions' table reads name real columns ---------------------------
// deno check (scripts/deno-check/) types these reads, but a port field typed
// `unknown` (a jsonb the handler validates, e.g. `content`) accepts even
// supabase-js's SelectQueryError — so `.select('contents')` passed it (probed
// 2026-11-26). This reads every `.select('t', 'a, b')` (the REST client) in the four
// index.ts files and checks each column against the generated table row.
test("every column an Edge Function selects exists in the generated table", () => {
  const tables = new Map();
  const tsec = main.slice(main.indexOf('\n    Tables: {'), main.indexOf('\n    Views: {'));
  for (const part of tsec.split(/\n(?=      [a-z_0-9]+: \{)/).slice(1)) {
    const name = part.match(/^      ([a-z_0-9]+):/)[1];
    const row = part.slice(part.indexOf('Row: {'), part.indexOf('Insert: {'));
    tables.set(name, new Set([...row.matchAll(/^\s{10}([a-z_0-9]+)\??:/gm)].map((m) => m[1])));
  }
  assert.ok(tables.get('activity_versions')?.has('content'), 'the types file parse is broken (vacuity)');
  const fnDir = resolve(REPO, 'supabase/functions');
  const problems = [];
  let seen = 0;
  let calls = 0;
  for (const fn of readdirSync(fnDir).filter((d) => !d.startsWith('_'))) {
    const p = join(fnDir, fn, 'index.ts');
    let src;
    try { src = readFileSync(p, 'utf8'); } catch { continue; }
    // Comments out first: a comment between the two arguments hid
    // readSnapshots from this scan for a week (review of fixes F2, 2026-12-04).
    src = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    calls += (src.match(/\.select\s*(?:<[^>]*>)?\s*\(/g) ?? []).length;
    // The REST client's form (review D5): `.select<Row>('table', 'a, b', …)`.
    for (const m of src.matchAll(/\.select(?:<[^>]*>)?\(\s*'([a-z_0-9]+)',\s*'([^']*)'/g)) {
      seen++;
      const cols = tables.get(m[1]);
      if (!cols) { problems.push(`${fn}: table ${m[1]} is not in the generated schema`); continue; }
      for (const c of m[2].split(',').map((x) => x.trim()).filter((x) => x && x !== '*' && !x.includes('('))) {
        if (!cols.has(c.split(':').pop().trim())) problems.push(`${fn}: ${m[1]}.${c} is not a column`);
      }
    }
  }
  // Every .select( call is one this scan read (a call it cannot read is a
  // column list it does not check), and the count is pinned: a new or
  // removed read changes READS on purpose (P9: the old `>= 6` floor absorbed
  // the read it lost).
  const READS = 8; // check-activity 6, get-activity 2 (2026-12-04)
  assert.equal(seen, calls, `${calls - seen} .select( call(s) in supabase/functions are not in the scanned form`);
  assert.equal(seen, READS, `${seen} table reads found in supabase/functions, expected ${READS} — update READS if a read was added or removed`);
  assert.deepEqual(problems, [], `\n${problems.join('\n')}\n`);
});
