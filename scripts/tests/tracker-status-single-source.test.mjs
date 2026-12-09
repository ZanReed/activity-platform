// =============================================================================
// tracker-status-single-source.test.mjs — the unit tracker's status is decided
// in ONE live function (migration 0118, UT-10;
// docs/design/per-student-tracker-grid.md TG-1, TG-2)
// -----------------------------------------------------------------------------
// The student's page (my_unit_tracker) and the teacher's grid
// (class_tracker_grid) must never disagree about a student's status on a
// skill. They agree because both READ tracker_statuses, which alone decides
// passed > keep_practising > learning > not_started. A later restatement that
// re-inlines the rule in either reader would still pass every behavioural row
// on the day it lands, and drift the day after. This test reads the LATEST
// definition of every live function (scripts/lib/migrations.mjs, the one
// parser), comments stripped and string literals KEPT, and holds:
//
//   1. the status literal 'keep_practising' appears in exactly one live body:
//      tracker_statuses (verify scripts and superseded migrations are out of
//      scope by construction: only latest definitions are read);
//   2. both readers call tracker_statuses;
//   3. neither reader re-decides: the grid names no passed / stuck / taught
//      column and no S / L / Q letter (it copies `code`), and the student read
//      names no 'learning' / 'not_started' / 'passed' (it copies `status`; it still reads
//      passed / taught for its next-step walk, which is not a status).
//
// Mutation-tested 2026-12-09: a 'keep_practising' literal added to the latest
// my_unit_tracker turned (1) red; my_unit_tracker reading unit_tracker_rows in
// place of the helper turned (2) red; a `case when c.stuck then 'S'` in the
// grid turned (3) red.
// =============================================================================

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { functions, functionBody } from '../lib/migrations.mjs';

/** Comments out, literals in (stripSql would blank the literal we look for). */
const noComments = (sql) =>
  sql.replace(/'(?:[^']|'')*'|--[^\n]*|\/\*[\s\S]*?\*\//g, (m) => (m.startsWith("'") ? m : ''));

const { live } = functions();
const bodies = [...live.values()].flat().map((def) => ({ name: def.name, body: noComments(functionBody(def)) }));

test('the tracker status is decided in exactly one live function: tracker_statuses', () => {
  const sayers = bodies.filter((b) => /'keep_practising'/.test(b.body)).map((b) => b.name);
  assert.deepEqual(sayers, ['tracker_statuses'],
    `a tracker status is decided outside tracker_statuses: ${sayers.join(', ')}. Read it from the helper instead (TG-1).`);
});

test('both trackers read their statuses from tracker_statuses', () => {
  for (const reader of ['my_unit_tracker', 'class_tracker_grid']) {
    const defs = bodies.filter((b) => b.name === reader);
    assert.equal(defs.length, 1, `${reader} is not live (or has overloads)`);
    assert.match(defs[0].body, /\btracker_statuses\s*\(/, `${reader} no longer reads tracker_statuses`);
  }
});

test('neither reader re-decides a status (TG-2)', () => {
  const body = (name) => bodies.find((b) => b.name === name).body;
  const grid = body('class_tracker_grid');
  assert.doesNotMatch(grid, /\.(passed|stuck|taught)\b/, 'class_tracker_grid reads a status input; copy `code` instead');
  assert.doesNotMatch(grid, /'[SLQ]'/, 'class_tracker_grid writes a status letter; copy `code` instead');
  assert.doesNotMatch(body('my_unit_tracker'), /'(learning|not_started|passed)'/,
    'my_unit_tracker writes a status word; copy `status` instead');
});
