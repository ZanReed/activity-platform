// =============================================================================
// storedDocumentParse.test.ts — a stored document is parsed through the fold
// -----------------------------------------------------------------------------
// Review of fixes F1 (2026-12-04): review C3 retired the `problem` block and
// promised "a stored one reads as a paragraph … the document still opens".
// That fold (retireShapes) ran only inside upgradeActivityDocument, while the
// editor parsed stored drafts and versions with a bare ActivityDocument.safeParse,
// so a stored problem would not open in the editor. Stored rows now go through
// parseStoredDocument (@activity/schema).
//
// This pins the ROSTER of bare parses (P4: cross-checked, never merely written).
// Each one below parses a document that is NOT a stored row being opened. A new
// bare parse makes this red: decide whether it reads a stored row (use
// parseStoredDocument) or not (add it here, with its reason).
// =============================================================================

import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..');

/** file (relative to src/) → how many bare parses it holds, and why. */
const ALLOWED: Record<string, { count: number; why: string }> = {
    'lib/usePublish.ts': { count: 1, why: 'the publish gate validates the exact payload the RPC snapshots' },
    'lib/bulkRepublish.ts': { count: 1, why: 'the same publish gate, for Republish changed' },
    'lib/saveFailure.ts': { count: 1, why: 're-parses a document already refused, to name the place' },
    'lib/bankImport.ts': { count: 1, why: 'a document just built from markdown, never stored' },
    'routes/ActivityEditor.tsx': { count: 1, why: 'Preview: the live editor document, already serialized' },
    'routes/DevFoldableColumns.tsx': { count: 1, why: 'a dev bench constant' },
    'test/practiceFixtures.ts': { count: 1, why: 'a test fixture' },
};

function walk(dir: string, out: string[] = []): string[] {
    for (const name of readdirSync(dir)) {
        const p = join(dir, name);
        if (statSync(p).isDirectory()) {
            if (name !== '__tests__' && name !== 'node_modules') walk(p, out);
        } else if (/\.(ts|tsx)$/.test(name)) out.push(p);
    }
    return out;
}

describe('stored documents are parsed through the retired-shape fold (F1)', () => {
    it('every bare ActivityDocument parse in app source is on the roster, at its count', () => {
        const found: Record<string, number> = {};
        let files = 0;
        for (const file of walk(SRC)) {
            files += 1;
            // Comments out first: a doc comment naming the call is not a call.
            const src = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
            const n = (src.match(/ActivityDocument\.(?:safeParse|parse)\(/g) ?? []).length;
            if (n > 0) found[relative(SRC, file)] = n;
        }
        expect(files).toBeGreaterThan(200); // the walk reached the tree
        expect(found).toEqual(Object.fromEntries(Object.entries(ALLOWED).map(([f, a]) => [f, a.count])));
    });

    it('the stored-row readers use parseStoredDocument', () => {
        const uses = (rel: string) =>
            (readFileSync(join(SRC, rel), 'utf8').match(/parseStoredDocument\(/g) ?? []).length;
        expect(uses('routes/ActivityEditor.tsx')).toBe(2); // the draft and the published version
        expect(uses('routes/ActivityPrint.tsx')).toBe(1); // the print-settings merge
        expect(uses('components/BankItemPreview.tsx')).toBe(1); // a bank item
    });
});
