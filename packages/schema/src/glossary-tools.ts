// Search, suggestion, term resolution and cross-links: the glossary DIALOG's
// and the importer's half, apart so the student shell carries only the index.
import {
  GLOSSARY_LINK_MARK,
  compareTerms,
  GLOSSARY_LOCALES,
  definitionPlainText,
  foldWithMap,
  isWordChar,
  termKey,
} from './glossary.js';
import type {
  GlossaryIndex,
  GlossaryIndexEntry,
  GlossaryName,
  GlossaryVariants,
} from './glossary.js';
import type { DefinitionBlock } from './inline.js';

export interface ResolvableStoreEntry {
  readonly id: string;
  readonly term: string;
  readonly variants: GlossaryVariants;
  readonly retired?: boolean;
}

export type TermResolution<S extends ResolvableStoreEntry> =
  | { readonly kind: 'local'; readonly localKey: string }
  | { readonly kind: 'store'; readonly entry: S }
  | { readonly kind: 'none' };

function namesOf(entry: ResolvableStoreEntry): string[] {
  const names = [termKey(entry.term)];
  for (const locale of GLOSSARY_LOCALES) {
    const v = entry.variants[locale];
    if (v) names.push(termKey(v));
  }
  return names;
}

/**
 * Decide what a `[[text]]` reference means. `localKeys` holds the termKey of
 * every activity-local definition (fence AND inline `::`). Order:
 *   1. the text names a local definition → local;
 *   2. an ACTIVE store entry matches by term or variant; if any local
 *      definition names that entry's term or a variant → that local wins;
 *   3. otherwise the store entry;
 *   4. nothing → none. A match on a RETIRED entry alone is none: retirement
 *      stops new references (R2) without breaking marks that already exist.
 */
export function resolveTerm<S extends ResolvableStoreEntry>(
  text: string,
  localKeys: ReadonlySet<string>,
  store: readonly S[],
): TermResolution<S> {
  const key = termKey(text);
  if (localKeys.has(key)) return { kind: 'local', localKey: key };
  const entry = store.find((e) => !e.retired && namesOf(e).includes(key));
  if (!entry) return { kind: 'none' };
  const shadow = namesOf(entry).find((n) => localKeys.has(n));
  if (shadow !== undefined) return { kind: 'local', localKey: shadow };
  return { kind: 'store', entry };
}

// ---- Search (D4, R11, R14, GD-6/13/14) --------------------------------------------

export type MatchRange = readonly [number, number];

export interface GlossarySearchResult {
  readonly entry: GlossaryIndexEntry;
  /** 0 name-prefix, 1 name-substring, 2 word in the definition. */
  readonly tier: 0 | 1 | 2;
  /** The name that matched, when tier < 2 (a variant shows its line, GD-13). */
  readonly name?: GlossaryName;
  /** Highlight range in `name.text`, original characters. */
  readonly nameRange?: MatchRange;
  /** Tier 2: a plain-text window and the range to highlight in it. */
  readonly snippet?: { readonly text: string; readonly range: MatchRange };
}

/** Locate `query` (already folded) in `text`, mapped to original indices. */
export function findFolded(
  text: string,
  foldedQuery: string,
  options: { wordStart?: boolean } = {},
): MatchRange | null {
  if (!foldedQuery) return null;
  const { folded, map } = foldWithMap(text);
  let from = 0;
  for (;;) {
    const at = folded.indexOf(foldedQuery, from);
    if (at < 0) return null;
    if (!options.wordStart || !isWordChar(folded[at - 1])) {
      const start = map[at] ?? 0;
      const end = map[at + foldedQuery.length] ?? text.length;
      return [start, end];
    }
    from = at + 1;
  }
}

const SNIPPET_WIDTH = 80;

/** ~80 characters of `text` centred on `range`, with ellipses (GD-14). */
export function snippetAround(
  text: string,
  range: MatchRange,
): { text: string; range: MatchRange } {
  const [start, end] = range;
  const room = Math.max(0, SNIPPET_WIDTH - (end - start));
  let from = Math.max(0, start - Math.floor(room / 2));
  const to = Math.min(text.length, from + SNIPPET_WIDTH);
  from = Math.max(0, Math.min(from, to - SNIPPET_WIDTH));
  const lead = from > 0 ? '…' : '';
  const tail = to < text.length ? '…' : '';
  return {
    text: `${lead}${text.slice(from, to)}${tail}`,
    range: [start - from + lead.length, end - from + lead.length],
  };
}

/**
 * Rank the visible entries for a query. Empty query → every entry, A→Z. A
 * variant counts in the same tier as the term it belongs to (R11).
 */
export function searchGlossary(
  index: GlossaryIndex,
  query: string,
): GlossarySearchResult[] {
  const q = termKey(query);
  if (!q) return index.visible.map((entry) => ({ entry, tier: 0 as const }));
  const results: GlossarySearchResult[] = [];
  for (const entry of index.visible) {
    let best: GlossarySearchResult | undefined;
    for (const name of entry.names) {
      if (name.folded.startsWith(q)) {
        const range = findFolded(name.text, q);
        best = { entry, tier: 0, name, ...(range ? { nameRange: range } : {}) };
        break;
      }
      if (!best && name.folded.includes(q)) {
        const range = findFolded(name.text, q);
        best = { entry, tier: 1, name, ...(range ? { nameRange: range } : {}) };
      }
    }
    if (!best && entry.searchText.length > 0) {
      const plain = definitionPlainText(entry.body, '…');
      const range = findFolded(plain, q, { wordStart: true });
      if (range) best = { entry, tier: 2, snippet: snippetAround(plain, range) };
    }
    if (best) results.push(best);
  }
  return results.sort(
    (a, b) => a.tier - b.tier || compareTerms(a.entry, b.entry),
  );
}

// ---- Suggestions (W-8) ------------------------------------------------------------

function editDistance(a: string, b: string, cap: number): number {
  if (Math.abs(a.length - b.length) > cap) return cap + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const value = Math.min(
        (prev[j] ?? Infinity) + 1,
        (row[j - 1] ?? Infinity) + 1,
        (prev[j - 1] ?? Infinity) + cost,
      );
      row.push(value);
      rowMin = Math.min(rowMin, value);
    }
    if (rowMin > cap) return cap + 1;
    prev = row;
  }
  return prev[b.length] ?? cap + 1;
}

/**
 * "Did you mean …?" — the closest candidate within edit distance 1 (text of 5
 * characters or fewer) or 2 (longer), and nothing when two candidates tie:
 * a suggestion that might be the wrong one teaches people to ignore it.
 */
export function suggestTerm(
  text: string,
  candidates: readonly string[],
): string | null {
  const key = termKey(text);
  if (!key) return null;
  const cap = key.length <= 5 ? 1 : 2;
  let best: string | null = null;
  let bestDistance = cap + 1;
  let tie = false;
  const seen = new Set<string>();
  for (const candidate of candidates) {
    const folded = termKey(candidate);
    if (seen.has(folded)) continue;
    seen.add(folded);
    const d = editDistance(key, folded, cap);
    if (d > cap) continue;
    if (d < bestDistance) {
      best = candidate;
      bestDistance = d;
      tie = false;
    } else if (d === bestDistance) {
      tie = true;
    }
  }
  return best !== null && !tie ? best : null;
}

// ---- Cross-links (D3 as amended by UC1) ---------------------------------------------

interface LinkTarget {
  readonly id: string;
  readonly folded: string;
}

interface TextRun {
  type: 'text';
  text: string;
  marks?: { type: string; [key: string]: unknown }[];
}

function linkTargets(index: GlossaryIndex, selfId: string): LinkTarget[] {
  const self = index.byId.get(selfId);
  const selfNames = new Set(self?.names.map((n) => n.folded) ?? []);
  const targets: LinkTarget[] = [];
  for (const entry of index.visible) {
    for (const name of entry.names) {
      // A body never links to a word that names ITSELF — its own term or any
      // variant, which also covers its own entry (every name of it is here).
      if (name.folded && !selfNames.has(name.folded)) {
        targets.push({ id: entry.id, folded: name.folded });
      }
    }
  }
  // Longest first, so "unit rate" wins over "rate" where both match.
  return targets.sort((a, b) => b.folded.length - a.folded.length);
}

function linkRuns(
  runs: readonly unknown[],
  targets: readonly LinkTarget[],
  linked: Set<string>,
): unknown[] {
  const out: unknown[] = [];
  for (const node of runs) {
    const run = node as TextRun;
    const hasCode = run.marks?.some((m) => m.type === 'code') ?? false;
    if (run.type !== 'text' || typeof run.text !== 'string' || hasCode) {
      out.push(node);
      continue;
    }
    const { folded, map } = foldWithMap(run.text);
    const taken: [number, number, string][] = [];
    for (const target of targets) {
      if (linked.has(target.id)) continue;
      let from = 0;
      for (;;) {
        const at = folded.indexOf(target.folded, from);
        if (at < 0) break;
        const end = at + target.folded.length;
        const whole = !isWordChar(folded[at - 1]) && !isWordChar(folded[end]);
        const overlaps = taken.some(([s, e]) => at < e && end > s);
        if (whole && !overlaps) {
          taken.push([at, end, target.id]);
          linked.add(target.id);
          break;
        }
        from = at + 1;
      }
    }
    if (taken.length === 0) {
      out.push(node);
      continue;
    }
    taken.sort((a, b) => a[0] - b[0]);
    let cursor = 0;
    for (const [s, e, id] of taken) {
      const start = map[s] ?? 0;
      const end = map[e] ?? run.text.length;
      if (start > cursor) out.push({ ...run, text: run.text.slice(cursor, start) });
      out.push({
        ...run,
        text: run.text.slice(start, end),
        marks: [...(run.marks ?? []), { type: GLOSSARY_LINK_MARK, target: id }],
      });
      cursor = end;
    }
    if (cursor < run.text.length) out.push({ ...run, text: run.text.slice(cursor) });
  }
  return out;
}

function linkListItems(
  items: readonly Record<string, unknown>[],
  targets: readonly LinkTarget[],
  linked: Set<string>,
): Record<string, unknown>[] {
  return items.map((item) => ({
    ...item,
    content: linkRuns((item.content as unknown[]) ?? [], targets, linked),
    ...(Array.isArray(item.children)
      ? {
          children: (item.children as Record<string, unknown>[]).map((child) => ({
            ...child,
            items: linkListItems(
              (child.items as Record<string, unknown>[]) ?? [],
              targets,
              linked,
            ),
          })),
        }
      : {}),
  }));
}

/**
 * A copy of `blocks` where the FIRST whole-word occurrence of every other
 * visible entry's term or variant carries a `glossary_link` mark naming its
 * target (D3's rules: whole word, folded, first occurrence, never self).
 * Math, figures and code are never linked. The input is never mutated.
 */
export function linkify(
  blocks: readonly DefinitionBlock[],
  index: GlossaryIndex,
  selfId: string,
): DefinitionBlock[] {
  const targets = linkTargets(index, selfId);
  if (targets.length === 0) return [...blocks];
  const linked = new Set<string>();
  return blocks.map((block) => {
    switch (block.type) {
      case 'paragraph':
      case 'heading':
        return { ...block, content: linkRuns(block.content, targets, linked) };
      case 'bullet_list':
      case 'ordered_list':
        return {
          ...block,
          items: linkListItems(
            block.items as unknown as Record<string, unknown>[],
            targets,
            linked,
          ),
        };
      default:
        return block;
    }
  }) as DefinitionBlock[];
}

/** Ids of the entries a body links to — the importer's report count (UC1). */
export function crossLinkTargets(
  blocks: readonly DefinitionBlock[],
  index: GlossaryIndex,
  selfId: string,
): string[] {
  const ids: string[] = [];
  const walk = (value: unknown): void => {
    if (Array.isArray(value)) {
      value.forEach(walk);
      return;
    }
    if (value === null || typeof value !== 'object') return;
    const obj = value as Record<string, unknown>;
    if (obj.type === GLOSSARY_LINK_MARK && typeof obj.target === 'string') {
      ids.push(obj.target);
    }
    Object.values(obj).forEach(walk);
  };
  walk(linkify(blocks, index, selfId));
  return ids;
}
