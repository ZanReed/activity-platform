// =============================================================================
// todos-budget.test.mjs — TODOS.md has a word ceiling, like STATE.md
// -----------------------------------------------------------------------------
// TODOS is OPEN work with a trigger or an owner. Finished work belongs in
// docs/HISTORY.md. Without a ceiling the file only grows: by 2026-11-26 it was
// 49,000 words, 47 of its headings already said done/built/live/closed, and
// every session that searched it (and every reviewer) paid for the dead text
// (code review 2026-11-26 → E4). The 2026-11-30 cleanup moved the closed text
// word for word to HISTORY.md → "Moved out of TODOS.md 2026-11-30":
// 51,954 → about 42,000 words.
//
// The ceiling stops the ratchet. It does NOT force a cut. It sits a little above
// the post-cleanup size, so filing new items fits for a while; when it goes red,
// the fix is to move the CLOSED sections out, not to raise the number.
//
// HOW TO MOVE A SECTION: copy it word for word under a `###` heading in a dated
// "Moved out of TODOS.md <date>" section at the end of docs/HISTORY.md. If part
// of it is still open, keep the `##` heading (code comments cite headings) and
// keep only the open lines, under a one-line pointer to the HISTORY copy. Before
// you move a whole section, grep the repo for its heading: a citation of a moved
// heading must point at HISTORY instead.
//
// RAISING THE CEILING IS A DECISION, NOT A CHORE (same rule as
// state-budget.test.mjs). If this fails, the first question is which sections
// of TODOS are finished.
// =============================================================================

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** What is ENFORCED. Set 2026-11-30 about 2,000 words above the post-cleanup
 *  size (42,064). Lower it after each cleanup; never raise it to make a
 *  failing commit pass. */
export const TODOS_WORD_CEILING = 44000;

function wordsIn(file) {
  return readFileSync(join(repo, file), 'utf8').split(/\s+/).filter(Boolean).length;
}

test('TODOS.md is within its word ceiling', () => {
  const words = wordsIn('TODOS.md');
  assert.ok(
    words <= TODOS_WORD_CEILING,
    `TODOS.md is ${words} words, over the ${TODOS_WORD_CEILING} ceiling by ` +
      `${words - TODOS_WORD_CEILING}.\n` +
      '  Do NOT raise the ceiling to make this pass. Move the finished sections ' +
      'out instead:\n' +
      '    a closed section → copy it word for word to docs/HISTORY.md under a ' +
      'dated "Moved out of TODOS.md <date>" section\n' +
      '    a partly open one → keep its ## heading and its open lines, with a ' +
      'one-line pointer to the HISTORY copy\n' +
      '  Grep the repo for a moved heading first: code comments cite TODOS ' +
      'headings by name.',
  );
});

test('the TODOS ceiling has not been quietly raised past the point of meaning', () => {
  // Like STATE's: a ceiling that can be edited as freely as the file it guards
  // is not a ceiling. 49,000 words is where the code review found the file.
  assert.ok(
    TODOS_WORD_CEILING <= 46000,
    'the ceiling is above 46,000 words, close to the 49,000 the 2026-11-26 code ' +
      'review called too big to search. Move closed sections to HISTORY instead.',
  );
});
