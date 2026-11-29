// =============================================================================
// glossary.ts — the course glossary's pure core (docs/design/glossary.md §5d)
// -----------------------------------------------------------------------------
// ONE module both sides of the glossary run: the batch importer (resolving a
// `[[term]]` against the curriculum glossary file or the store, EN-3) and the
// student viewer (merging the store with the activity's own definitions,
// searching, cross-linking). It lives in @activity/schema because that package
// is already pure zod and already reaches both the node-bundled importer and
// the viewer — putting it in the viewer would drag React into the importer's
// node bundle, and the graph-kit barrel lesson (CLAUDE.md) is that a node
// bundle finds out the hard way.
//
// Four rules this file exists to make impossible to break twice:
//
//  1. LOCAL WINS, STRUCTURALLY (EN-3). A reference resolves to the store entry
//     whose term OR variant matches, and then yields to ANY activity-local
//     definition of that entry's term or variants. The importer and the viewer
//     call the same function, so "gradient" can never read two ways in one
//     activity.
//  2. FOLDING IS ONE FUNCTION. Case and diacritics are folded the same way for
//     identity, search and cross-link matching, and a folded match maps back to
//     the ORIGINAL characters for highlighting (GD-14).
//  3. A STORE BODY IS NOT SANITIZED BY THE SERVER (EN-8). Activity content
//     passes get-activity's sanitize; glossary rows arrive through an RPC and
//     do not. That is safe only while a definition body can carry nothing
//     gradeable — so `parseGlossaryBody` (glossary-body.ts) REJECTS a prompted
//     math_inline (the one gradeable shape DefinitionContentInline can hold)
//     instead of trusting the writer. Widening DefinitionBlock means
//     re-reading this.
//  4. CROSS-LINKS ARE PLACED WHEN SHOWN (UC1, author ruling at the gate). The
//     link set depends on the merged index — which local definitions shadow
//     which store entries — and that exists only on the page. `linkify` runs
//     over the merged index at render; the importer calls the same function
//     only to REPORT counts.
//
// ZOD-FREE ON PURPOSE. The student viewer imports this module on its EAGER
// path (the term button, the host), and the shell's perf budget forbids zod
// there (D16). Validation lives in glossary-body.ts and is loaded lazily by
// the viewer's store read.
// =============================================================================

import type { DefinitionBlock } from './inline.js';

// ---- Caps and names ----------------------------------------------------------

/** One cap for the importer and the read RPC (W-9); the SQL mirrors it. */
export const GLOSSARY_MAX_ENTRIES = 2000;
/** Serialized size above which one entry is skipped at load (R3). */
export const GLOSSARY_ENTRY_MAX_BYTES = 16 * 1024;
/** Total body size above which a live run refuses the mirror (EN-11). */
export const GLOSSARY_TOTAL_MAX_BYTES = 1024 * 1024;
/** The closed set of variant locales (W-3). A new locale is a format change. */
export const GLOSSARY_LOCALES = ['us'] as const;
export type GlossaryLocale = (typeof GLOSSARY_LOCALES)[number];
export type GlossaryVariants = Partial<Record<GlossaryLocale, string>>;
/** The render-only mark `linkify` adds to a text run. Never persisted. */
export const GLOSSARY_LINK_MARK = 'glossary_link';

/** Display label for a variant locale ("US: slope"). */
export function localeLabel(locale: GlossaryLocale): string {
  return locale.toUpperCase();
}

// ---- Folding -------------------------------------------------------------------

/**
 * Typographic dashes that fold to a plain hyphen: hyphen, non-breaking hyphen,
 * figure dash, en dash, em dash, horizontal bar, minus sign, and the small and
 * full-width hyphen-minus forms. A word processor or a drafting model turns
 * "point-gradient form" into "point–gradient form" without anyone typing a
 * dash, and a reference must not miss its entry over that (curriculum-side v2
 * ask 1, 2026-09-28). One character in, one character out — the map stays exact.
 */
export const DASHES = /[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]/;

/**
 * Fold a string for matching: lower case, compatibility-decomposed, combining
 * marks stripped, typographic dashes made plain hyphens. `map[i]` is the index
 * in the ORIGINAL string of the character that produced folded[i];
 * `map[folded.length]` is the original length, so a folded range [a, b) maps
 * back to [map[a], map[b]).
 */
export function foldWithMap(text: string): { folded: string; map: number[] } {
  let folded = '';
  const map: number[] = [];
  let offset = 0;
  for (const ch of text) {
    const f = DASHES.test(ch)
      ? '-'
      : ch.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '');
    for (const unit of f) {
      folded += unit;
      for (let k = 0; k < unit.length; k += 1) map.push(offset);
    }
    offset += ch.length;
  }
  map.push(offset);
  return { folded, map };
}

/** Folded form for comparison and search. */
export function foldText(text: string): string {
  return foldWithMap(text).folded;
}

/** Folded IDENTITY of a term: folded, trimmed, inner whitespace collapsed. */
export function termKey(text: string): string {
  return foldText(text).trim().replace(/\s+/g, ' ');
}

export const WORD_CHAR = /[\p{L}\p{N}]/u;
export function isWordChar(ch: string | undefined): boolean {
  return ch !== undefined && WORD_CHAR.test(ch);
}

// ---- Body text -------------------------------------------------------------------

interface MaybeInline {
  type?: unknown;
  text?: unknown;
}

export function inlineText(nodes: readonly unknown[], math: string): string {
  let out = '';
  for (const node of nodes) {
    const n = node as MaybeInline;
    if (n.type === 'text' && typeof n.text === 'string') out += n.text;
    else if (n.type === 'math_inline') out += math;
    else if (n.type === 'hard_break') out += ' ';
  }
  return out;
}

export function listText(
  items: readonly { content?: readonly unknown[]; children?: readonly unknown[] }[],
  math: string,
  parts: string[],
): void {
  for (const item of items) {
    parts.push(inlineText(item.content ?? [], math));
    for (const child of item.children ?? []) {
      const list = child as { items?: readonly never[] };
      listText(list.items ?? [], math, parts);
    }
  }
}

/**
 * The plain text of a definition body (R14): text runs, headings, list items
 * and image alt text. Math becomes `math` (empty for SEARCH — math never
 * matches — and "…" for a SNIPPET, so raw LaTeX never reaches a student, GD-4).
 * Graph figures contribute nothing.
 */
export function definitionPlainText(
  blocks: readonly DefinitionBlock[],
  math = '',
): string {
  const parts: string[] = [];
  for (const block of blocks) {
    switch (block.type) {
      case 'paragraph':
      case 'heading':
        parts.push(inlineText(block.content, math));
        break;
      case 'math_block':
        if (math) parts.push(math);
        break;
      case 'image':
        if (block.alt) parts.push(block.alt);
        break;
      case 'bullet_list':
      case 'ordered_list':
        listText(block.items, math, parts);
        break;
      default:
        break;
    }
  }
  return parts
    .map((p) => p.trim())
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ');
}

// ---- Variants -----------------------------------------------------------------

/** Keep only known locales with non-empty display strings (W-3). */
export function parseGlossaryVariants(raw: unknown): GlossaryVariants {
  const out: GlossaryVariants = {};
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const locale of GLOSSARY_LOCALES) {
    const value = (raw as Record<string, unknown>)[locale];
    if (typeof value === 'string' && value.trim()) out[locale] = value.trim();
  }
  return out;
}

// ---- Entries and the merged index ------------------------------------------------

export interface GlossarySourceEntry {
  /** Store: the entry's stable `term_id`. Local: `local:<termKey>`. */
  readonly id: string;
  readonly term: string;
  readonly variants: GlossaryVariants;
  readonly body: readonly DefinitionBlock[];
  readonly retired: boolean;
  readonly source: 'store' | 'local';
}

export interface GlossaryName {
  readonly text: string;
  readonly folded: string;
  /** Set when this name is a locale variant rather than the term itself. */
  readonly locale?: GlossaryLocale;
}

export interface GlossaryIndexEntry extends GlossarySourceEntry {
  readonly key: string;
  readonly names: readonly GlossaryName[];
  /** Folded plain text of the body, math excluded (R14). */
  readonly searchText: string;
}

export interface GlossaryIndex {
  /** What the list shows: active, not shadowed, A→Z by term. */
  readonly visible: readonly GlossaryIndexEntry[];
  /** Every entry by id — retired and shadowed included (GD-11). */
  readonly byId: ReadonlyMap<string, GlossaryIndexEntry>;
  /** store id → the local entry that hides it in this activity (R15). */
  readonly hiddenBy: ReadonlyMap<string, string>;
}

export function localEntryId(term: string): string {
  return `local:${termKey(term)}`;
}

function indexEntry(entry: GlossarySourceEntry): GlossaryIndexEntry {
  const names: GlossaryName[] = [{ text: entry.term, folded: termKey(entry.term) }];
  for (const locale of GLOSSARY_LOCALES) {
    const v = entry.variants[locale];
    if (v) names.push({ text: v, folded: termKey(v), locale });
  }
  return {
    ...entry,
    key: termKey(entry.term),
    names,
    searchText: foldText(definitionPlainText(entry.body)),
  };
}

export function compareTerms(a: GlossaryIndexEntry, b: GlossaryIndexEntry): number {
  return (
    a.term.localeCompare(b.term, undefined, { sensitivity: 'base' }) ||
    a.id.localeCompare(b.id)
  );
}

/**
 * Merge the store with the activity's own definitions (R15). A local
 * definition hides the store entry it matches on the entry's term or any
 * variant — one row, the local one. Local entries dedupe by term, first wins
 * (the paper glossary's convention). Retired store entries stay addressable by
 * id but never enter `visible`.
 */
export function buildGlossaryIndex(
  store: readonly GlossarySourceEntry[],
  local: readonly GlossarySourceEntry[],
): GlossaryIndex {
  const byId = new Map<string, GlossaryIndexEntry>();
  const localByKey = new Map<string, GlossaryIndexEntry>();
  for (const raw of local) {
    const entry = indexEntry(raw);
    if (localByKey.has(entry.key)) continue;
    localByKey.set(entry.key, entry);
    byId.set(entry.id, entry);
  }
  const hiddenBy = new Map<string, string>();
  const visible: GlossaryIndexEntry[] = [...localByKey.values()];
  for (const raw of store) {
    const entry = indexEntry(raw);
    if (byId.has(entry.id)) continue;
    byId.set(entry.id, entry);
    const shadow = entry.names
      .map((n) => localByKey.get(n.folded))
      .find((e) => e !== undefined);
    if (shadow) {
      hiddenBy.set(entry.id, shadow.id);
      continue;
    }
    if (!entry.retired) visible.push(entry);
  }
  visible.sort(compareTerms);
  return { visible, byId, hiddenBy };
}

/**
 * The entry a tapped term opens: a keyed (store-resolved) mark opens its store
 * entry — or the local definition hiding it — and a local mark opens the local
 * entry for its text.
 */
export function entryForMark(
  index: GlossaryIndex,
  mark: { glossaryKey?: string | undefined; text: string },
): GlossaryIndexEntry | undefined {
  if (mark.glossaryKey) {
    const hider = index.hiddenBy.get(mark.glossaryKey);
    return index.byId.get(hider ?? mark.glossaryKey);
  }
  return index.byId.get(localEntryId(mark.text));
}

// ---- One resolver (EN-3) ---------------------------------------------------------

