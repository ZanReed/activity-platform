// =============================================================================
// directives.ts — the one reader for a fence body's `key: value` lines
// -----------------------------------------------------------------------------
// Review C9 (docs/design/c9-importer-fence-table.md). Before this, each fence
// parser had its own line loop and its own hand-typed key regex. Now each one
// asks this reader, with the keys its grammar declares (fenceGrammar.ts), so a
// key the parser reads is a key the grammar lists.
//
// The rule every converted loop already followed, unchanged: split on "\n",
// trim each line, skip blank lines, and match `key:` case-insensitively at the
// start of the trimmed line, against THIS fence's keys only. Anything else is a
// bare line; the parser decides what a bare line means (a choice, a pair, a
// row, a continuation, or an error). An unknown `foo:` is a bare line.
// =============================================================================

import { readerKeys, type FenceGrammar } from './fenceGrammar';

/** The keys a grammar's reader recognises, as a literal union. */
type Keys<T> = T extends readonly string[] ? T[number] : never;
export type ReaderKey<G extends FenceGrammar> =
    | G['directives'][number]
    | Keys<G['catalogueDirectives']>
    | Keys<G['aliases']>
    | Keys<G['refused']>;

export interface DirectiveLine<K extends string = string> {
    /** The trimmed line. */
    readonly line: string;
    /** The key, lower-cased, or undefined for a bare line. */
    readonly key: K | undefined;
    /** The value after the colon, trimmed; '' for a bare line. */
    readonly value: string;
}

const KEY_RES = new WeakMap<FenceGrammar, RegExp>();

function keyRe(grammar: FenceGrammar): RegExp {
    let re = KEY_RES.get(grammar);
    if (!re) {
        const keys = readerKeys(grammar);
        re = new RegExp(`^(${keys.join('|')}):\\s*(.*)$`, 'i');
        KEY_RES.set(grammar, re);
    }
    return re;
}

/**
 * One line (already trimmed) read against a grammar: its key and trimmed value
 * when it starts with one of the grammar's keys, else null. The fences that
 * keep their own line loops (fenceGrammar.ts → ownLoop) match keys through
 * this too, so no parser has a hand-typed key regex.
 */
export function matchDirective<G extends FenceGrammar>(
    line: string,
    grammar: G,
): { key: ReaderKey<G>; value: string } | null {
    if (readerKeys(grammar).length === 0) return null;
    const m = keyRe(grammar).exec(line);
    return m ? { key: (m[1] ?? '').toLowerCase() as ReaderKey<G>, value: (m[2] ?? '').trim() } : null;
}

/** The non-blank lines of a fence body, each classified as a directive or a bare line. */
export function readDirectives<G extends FenceGrammar>(src: string, grammar: G): DirectiveLine<ReaderKey<G>>[] {
    const out: DirectiveLine<ReaderKey<G>>[] = [];
    for (const rawLine of src.split('\n')) {
        const line = rawLine.trim();
        if (!line) continue;
        const m = matchDirective(line, grammar);
        out.push(m ? { line, key: m.key, value: m.value } : { line, key: undefined, value: '' });
    }
    return out;
}

/**
 * The `default:` arm of a switch over a fence's keys. `key` is `never` when
 * every key the grammar declares has a case, so declaring a key the parser
 * does not handle is a TYPE error. Does nothing at run time.
 */
export function everyKeyHandled(key: never): void {
    void key;
}

export interface ReadOptions {
    /** The accepted words, lower-cased, in the order written. */
    readonly words: string[];
    /** The words the grammar does not accept, in the order written. */
    readonly unknown: string[];
}

/** An `options:` value split on commas, each word checked against the fence's accepted words. */
export function readOptions(value: string, accepted: readonly string[] | undefined): ReadOptions {
    const words: string[] = [];
    const unknown: string[] = [];
    for (const opt of value.split(',').map((o) => o.trim().toLowerCase())) {
        if (!opt) continue;
        (accepted?.includes(opt) ? words : unknown).push(opt);
    }
    return { words, unknown };
}
