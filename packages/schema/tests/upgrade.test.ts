// =============================================================================
// upgrade.test.ts — the upgrade-on-read seam (S2, ruling 4A)
// -----------------------------------------------------------------------------
// The chain is empty at schemaVersion 2, so today's behavioral surface is the
// gate itself: current content passes through parsed, everything the build
// cannot serve fails LOUDLY with UpgradeError (never a white-screen null, never
// a guessed migration). The v1 rejection pins the documented greenfield
// hard-cut (document.ts header: deliberately NO migrate(1→2)).
//
// OWED WHEN THE FIRST REAL MIGRATION LANDS (schemaVersion 3+): a golden
// fixture PER historical version — a frozen stored-shape document for each
// old version, asserted to upgrade to a frozen expected current-shape result.
// The failure-modes table promises "golden fixtures per historical
// schemaVersion"; that promise is vacuously met today and becomes real work
// the moment migrate(2→3) exists. Add the fixture in the same commit as the
// migration step.
// =============================================================================

import { describe, expect, it } from 'vitest';
import {
  ACTIVITY_SCHEMA_VERSION,
  ActivityDocument,
  UpgradeError,
  createEmptyDocument,
  createFillInBlankBlock,
  createMultipleChoiceBlock,
  parseStoredDocument,
  retireShapes,
  upgradeActivityDocument,
} from '../src/index.js';

describe('upgradeActivityDocument', () => {
  it('the exported constant matches the ActivityDocument literal', () => {
    // Reflection off the Zod schema, so the constant can't drift from the
    // parser (the same trick the registry guard uses on Block).
    expect(ActivityDocument.shape.schemaVersion.def.values[0]).toBe(
      ACTIVITY_SCHEMA_VERSION,
    );
  });

  it('passes current-version content through, parsed and validated', () => {
    const doc = createEmptyDocument({ title: 'Seam check' });
    const result = upgradeActivityDocument(JSON.parse(JSON.stringify(doc)));
    expect(result.fromSchemaVersion).toBe(ACTIVITY_SCHEMA_VERSION);
    expect(result.doc.meta.title).toBe('Seam check');
    expect(result.doc.schemaVersion).toBe(ACTIVITY_SCHEMA_VERSION);
  });

  it('is deterministic — upgrading the same stored row twice is identical', () => {
    // The per-version read cache depends on this (cache stores the output).
    const stored = JSON.parse(JSON.stringify(createEmptyDocument()));
    const a = upgradeActivityDocument(stored);
    const b = upgradeActivityDocument(stored);
    expect(JSON.stringify(a.doc)).toBe(JSON.stringify(b.doc));
  });

  it('rejects v1 loudly — the greenfield hard-cut has no upgrade path', () => {
    const v1 = { schemaVersion: 1, meta: { title: 'old' }, sections: [] };
    expect(() => upgradeActivityDocument(v1)).toThrowError(UpgradeError);
    expect(() => upgradeActivityDocument(v1)).toThrowError(/No upgrade path/);
  });

  it('rejects a FUTURE version rather than guessing', () => {
    const future = {
      ...JSON.parse(JSON.stringify(createEmptyDocument())),
      schemaVersion: ACTIVITY_SCHEMA_VERSION + 1,
    };
    expect(() => upgradeActivityDocument(future)).toThrowError(/newer than/);
  });

  it('rejects content with no readable schemaVersion', () => {
    expect(() => upgradeActivityDocument({})).toThrowError(UpgradeError);
    expect(() => upgradeActivityDocument(null)).toThrowError(UpgradeError);
    expect(() => upgradeActivityDocument([])).toThrowError(UpgradeError);
    expect(() =>
      upgradeActivityDocument({ schemaVersion: 'two' }),
    ).toThrowError(UpgradeError);
  });

  it('rejects current-version content that fails validation', () => {
    const mangled = {
      schemaVersion: ACTIVITY_SCHEMA_VERSION,
      meta: { title: 42 },
      sections: 'nope',
    };
    try {
      upgradeActivityDocument(mangled);
      expect.fail('should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(UpgradeError);
      expect((err as UpgradeError).storedVersion).toBe(
        ACTIVITY_SCHEMA_VERSION,
      );
      expect((err as UpgradeError).message).toContain('failed validation');
    }
  });
});

// The dead `problem` block and the never-authored blank `width`, retired
// 2026-11-27 (review C3). Zero stored documents carried either that day.
describe('retired shapes still open', () => {
  const PROBLEM_ID = '11111111-1111-4111-8111-111111111111';
  const BLANK_ID = '22222222-2222-4222-8222-222222222222';
  function storedWith(blocks: unknown[]): Record<string, unknown> {
    const doc = JSON.parse(JSON.stringify(createEmptyDocument({ title: 'Old' })));
    doc.sections[0].rows[0].columns[0].blocks = blocks;
    return doc;
  }
  const problem = {
    id: PROBLEM_ID,
    type: 'problem',
    number: 5,
    content: [{ type: 'text', text: 'Find the slope.', marks: [] }],
    solution: [{ type: 'text', text: 'm = 3', marks: [] }],
    skills: ['slope'],
  };

  it('the schema no longer accepts a problem block', () => {
    expect(ActivityDocument.safeParse(storedWith([problem])).success).toBe(false);
  });

  it('a stored problem reads as a paragraph holding its text; number, solution and skills go', () => {
    const { doc } = upgradeActivityDocument(storedWith([problem]));
    const block = doc.sections[0]!.rows[0]!.columns[0]!.blocks[0]!;
    expect(block).toEqual({
      id: PROBLEM_ID,
      type: 'paragraph',
      content: [{ type: 'text', text: 'Find the slope.', marks: [] }],
    });
  });

  it('parseStoredDocument folds before parsing, so a stored problem opens (review of fixes F1)', () => {
    const parsed = parseStoredDocument(storedWith([problem]));
    expect(parsed.success).toBe(true);
    expect(parsed.data?.sections[0]!.rows[0]!.columns[0]!.blocks[0]).toEqual({
      id: PROBLEM_ID,
      type: 'paragraph',
      content: [{ type: 'text', text: 'Find the slope.', marks: [] }],
    });
    // Still a parse, not a pass: garbage stays a failure to branch on.
    expect(parseStoredDocument({ schemaVersion: 2, nope: true }).success).toBe(false);
  });

  it('leaves a document with no problem untouched (copy-on-write)', () => {
    const stored = storedWith([]);
    expect(retireShapes(stored)).toBe(stored);
  });

  it("a stored blank's width is dropped on read", () => {
    const fitb = {
      id: crypto.randomUUID(),
      type: 'fill_in_blank',
      content: [{ type: 'blank', id: BLANK_ID, answer: '3', width: 6 }],
    };
    const { doc } = upgradeActivityDocument(storedWith([fitb]));
    const blank = (doc.sections[0]!.rows[0]!.columns[0]!.blocks[0] as { content: Record<string, unknown>[] }).content[0]!;
    expect(blank.id).toBe(BLANK_ID);
    expect('width' in blank).toBe(false);
  });
});

// The per-block `number` override was DELETED 2026-12-05 (eng review D9,
// author ruling): never written, read by nothing; numbering assigns every
// number. Zero stored documents carried it (live read-only check that day). A
// stored block that still has the key opens anyway — zod's object drops the
// unknown key — so the deletion can never strand a document.
describe('a stored block with the deleted `number` key still opens', () => {
  it.each([
    ['fill_in_blank', createFillInBlankBlock],
    ['multiple_choice', createMultipleChoiceBlock],
  ])('%s: parses, and the key is gone', (_type, make) => {
    const stored = JSON.parse(JSON.stringify(createEmptyDocument({ title: 'Old' })));
    stored.sections[0].rows[0].columns[0].blocks = [{ ...make(), number: 12 }];
    const parsed = parseStoredDocument(stored);
    expect(parsed.success).toBe(true);
    const block = parsed.data!.sections[0]!.rows[0]!.columns[0]!.blocks[0] as Record<string, unknown>;
    expect('number' in block).toBe(false);
    const upgraded = upgradeActivityDocument(stored).doc.sections[0]!.rows[0]!.columns[0]!.blocks[0] as Record<string, unknown>;
    expect('number' in upgraded).toBe(false);
  });
});
