// =============================================================================
// problemNumbering.test.ts — the editor's numbering walk agrees with the schema
// -----------------------------------------------------------------------------
// problemNumbering.ts has always CLAIMED a parity test ("a parity test guards
// that the two never drift"). There wasn't one. The answer-key slice then made
// short_answer and essay page-numbered (ruling E7) and the editor's bridge map
// did not know — which does not merely omit a number, it shifts every number
// AFTER one of those blocks down by one, so the editor and the printed sheet
// disagree about which question is question 4.
//
// This file is that claim made real (policy P11). It binds the editor's
// name-spelling bridge to the schema's membership rule in both directions, so
// the next block type that becomes numbered cannot land on one side only.
// =============================================================================

import { describe, expect, it } from 'vitest';
import { Block, isPageNumberedType } from '@activity/schema';
import { PM_NAME_TO_SCHEMA_TYPE } from '../editor/problemNumbering';

const schemaTypes = Block.def.options.map((option) => option.shape.type.def.values[0] as string);

/** Every schema type that draws a number in at least one of its forms. The
 *  gradable extreme is the right probe: `when_gradable` types number there. */
const numberedTypes = schemaTypes.filter((type) =>
    isPageNumberedType(type, 'plot_point', true),
);

// Since review C2 the bridge is DERIVED (editor/blockNodes.ts, filtered by
// the same schema rule), and a schema type cannot exist without its editor
// node: blockNodes.ts is keyed by the union and feeds the column's content
// expression, so a type whose node is not registered fails the typecheck or
// throws when the editor's schema is built. The old derived exemption for
// "numbered but not yet in the editor" (table was in it through its Slice 1)
// described a state that can no longer happen, and went with it.

describe('the editor numbering bridge ↔ the schema numbering rule', () => {
    it('holds exactly the numbered types, no fewer and no more', () => {
        // No fewer: a missing entry shifts every number after that block.
        // No more: locateProblem.ts reads "has an entry" as "carries a problem
        // number", so an extra entry would label an empty blank in a worked
        // example's paragraph with a Qn of its own (Fable review, C2 slice 3).
        expect(Object.values(PM_NAME_TO_SCHEMA_TYPE).sort()).toEqual([...numberedTypes].sort());
    });

    it('the bridge names no type the schema does not have', () => {
        for (const type of Object.values(PM_NAME_TO_SCHEMA_TYPE)) {
            expect(schemaTypes, `${type} is not a schema block type`).toContain(type);
        }
    });

    it('is non-vacuous — the numbered set is a real, plural set', () => {
        expect(numberedTypes.length).toBeGreaterThan(5);
        // And the two the answer-key slice added are in it, by name: if E7 is
        // ever reversed, this test is one of the places that must be argued
        // with rather than quietly updated.
        expect(numberedTypes).toContain('short_answer');
        expect(numberedTypes).toContain('essay');
    });
});
