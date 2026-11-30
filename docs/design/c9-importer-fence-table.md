# Review C9 — the importer's fence table (design pass)

> **Doc status (checked 2026-12-01): DESIGN ONLY.** Nothing in the importer has changed. The output guard (§2) is built and committed; the slices in §5 wait for the author's answers to the decisions in §7.

Source: [code review 2026-11-26](../reviews/2026-11-26-code-review.md) → C9. The paste-markdown importer is `packages/app/src/lib/markdownToTiptap.ts`; the batch importer reaches the same code through `lib/batchImportPipeline.ts`. Its contract is [markdown-import-format.md](../markdown-import-format.md).

## 1. What is there today (re-derived at `b2d31ff8`)

| Review said | Measured 2026-12-01 |
|---|---|
| file is 5,433 lines | 5,433 lines |
| `mapBlock` is 281 lines with 27 tag checks | 281 lines (`markdownToTiptap.ts:1197–1477`): **25** fence-tag branches inside its `case 'fence'`, plus 8 token-type cases. A second dispatch, the pre-pass (`:1128–1143`), routes 4 tags (`definitions`, `meta`, `seed` — twice, once for the DoL's own fence — and `teacher-guide`) before the body is mapped. So each side-channel tag is tested twice, in two different spellings |
| registry reconciled by a test that regex-scrapes the source | Yes. `importFormatRegistry.test.ts:47–122` reads the source and matches `node\.token\.info.*?=== '([\w-]+)'` (fence tags) and `\bopt === '([a-z-]+)'` (options, 7 literals at `:2559`, `:3668–3669`, `:5246–5249`). The pre-pass's `info === 'meta'` spelling is invisible to it; it only works because the same tags are also in `mapBlock` |
| directive keys are in neither the registry nor the guard | True. Every fence except `teacher-guide` reads `key:` lines; no list of them exists outside the parsers. The doc's own fence sections omit 9 keys the parser reads: `hint:` (mc, match, order) and `options:` (match, order, correspond, dataplot, numberline) |
| 21 hand-written line loops | **23** `for (… of src.split('\n'))` loops. 12 share one preamble (trim, skip blank lines, then match this fence's keys); `meta` and `seed` share it too but match any `name:` |
| 8 hand-typed directive regexes | **7** alternation regexes (mc `:2532`, correspond `:2696`, match `:2894`, order `:3006`, dataplot `:4734`, numberline `:4902`, graph `:5200`) **plus 18 single-key regexes** (`title:` ×3, `starter:`, `variant:`, `header:`, `figure:`, `options:`, `axes:`, `graph:`, `term:`, and seven in the free-response parser) |

What else reads the importer's source or its registry:

- `importFormatRegistry.test.ts` — the source scan above (the only reader of the source text), plus behavioural, prompt and doc checks of `FENCES`.
- `lib/capabilityFacts.ts` — reads `FENCES[].tag` only; `docs/capability-facts.json` therefore depends on the tag set and `EXEMPT_FENCES`, nothing else in the registry.
- `editorRoundTrip.test.ts` — runs every `FENCES` example through the batch pipeline.
- `capabilityFacts.test.ts:186` — a separate source scan of `figureFence.ts` (`flag('…')`), not of this file. Out of C9's scope; noted because it is the same pattern.
- `lib/catalogueAuthoringPrompt.ts` imports two prose constants from `markdownImportPrompt.ts` and nothing from the importer or the registry, so `docs/catalogue-authoring-prompt.md` cannot move with this work.

Where directive keys are documented: each fence's `##` section in the format doc (bullets naming `key:`), the AI prompt (`markdownImportPrompt.ts`, which names every key: checked), and for catalogue-only fences the catalogue prompt. The `meta` fence also lists its keys by hand inside a warning (`:4364`), and that list is already incomplete: it omits `minutes`, `dol_skills`, `dol_rubric_levels` (decision 8).

The figure, chart and video fences already live in their own files (`figureFence.ts`, `chartFence.ts`, `videoFence.ts`); `mapBlock` only wires their problems into the context. So the split has already started.

## 2. Behaviour pinned first (built, committed with this doc)

`packages/app/src/__tests__/importerOutputGolden.test.ts` converts a corpus and compares **everything** the importer returns (blocks, reference panel, teacher guide, meta, warnings, figure and seed problems) to a committed snapshot, `__snapshots__/importer-output.json`:

1. every fenced example in the format doc (37);
2. every `FENCES` example, bare and with each declared option;
3. the repo's activity-shaped `.md` fixtures (the two leak-test fixtures, the glossary demo, the two frozen DoL sources, the bank fixtures);
4. `fixtures/importer-corpus/directives.md` — 35 cases: every directive key of every fence, `options:` (empty and unknown) on every fence that reads it, option and choice-mark case, repeated keys, the free-response keys used on the wrong kind, fence-info variants (extra words, upper case, `~~~`), and every malformed shape that degrades to text or warns. Each case is also run through four spelling transforms (keys upper-cased, fence bodies indented, spaces after the fence tag, CRLF line ends) and written as `"= base"` when the output is unchanged, so a reader that tolerates one spelling less or more goes red.

Each input runs under each `ImportOptions` flag (none, `catalogue`, `bankSection`, `photoRefused`; the definitions case also with a store glossary). An option set whose output equals the default's is written as `"= default"`, so a flag that starts or stops mattering still shows. Ids are renamed by first appearance, as values, as object keys (an answer key is keyed by item id) and inside strings (a maths gap's id rides in its LaTeX). Never a serialized `ActivityDocument`.

- Deterministic: four consecutive runs identical (two id leaks were found and fixed in the normaliser on the way: ids as map keys, ids inside LaTeX).
- Mutation-tested. A Fable review ran 44 one-line mutations against the first corpus and 32 survived (case flags, `trim`, option lower-casing, the fence-tag `trim`, `options` in five key regexes, wrong-kind free-response keys, two meta aliases). The corpus was extended and the battery re-run: every one is now killed except correspond's `!line.startsWith('|')` (`:2699`), which is an equivalent mutation: a line starting with `|` can never match the `^(prompt|…)` key regex, so the check is dead code that slice 1 may drop. All mutations reverted; the file is unchanged.
- Known blind spots: `JSON.stringify` drops `undefined` properties (`hint: undefined` equals no `hint`), and a UUID changing spelling (dashed or bare) is not seen.
- **The real catalogue** (25 files under `~/activity-catalogue-pilot`, outside the repo) is checked by a local script in the session notes folder, `c9-catalogue-corpus.mjs`, which bundles the importer exactly as `scripts/batch-import.mjs` does and converts each file with `{ catalogue: true }`. Baseline at `b2d31ff8`: `c9-catalogue-baseline-b2d31ff8.json`; deterministic across two runs. Every slice must `cmp` equal against it. It is not a CI check, because the catalogue is not in this repo.

## 3. The design

### 3a. The table

The registry stays the declarative half, and gains one column. The parser half becomes a table keyed by the registry's own tag type, so the compiler checks both directions:

```ts
// importFormatRegistry.ts — still pure data (capabilityFacts imports it)
export const FENCES = [
  { tag: 'mc', blockType: 'multipleChoice', …, options: ['keep-order'],
    directives: ['prompt', 'solution', 'hint', 'options'] },
  …
] as const satisfies readonly FenceSpec[];
export type FenceTag = (typeof FENCES)[number]['tag'];

// the importer
const FENCE_PARSERS = {
  mc:   { body: (src, ctx, spec) => orText(parseMcFence(src, ctx, spec), src) },
  meta: { prePass: parseMetaFence, body: (src, ctx) => ctx.meta ? [] : [rawTextParagraph(src)] },
  …
} satisfies Record<FenceTag, FenceParser>;
```

- `mapBlock`'s `case 'fence'` becomes one lookup: a registered tag calls its `body`; anything else gets today's "isn't imported yet" warning, unchanged.
- The pre-pass loop calls `prePass` for every tag that has one, so the side channels are dispatched from the same table (the DoL `seed` special case stays in the loop, before the lookup; it depends on section position, not on the tag).
- A parser for a tag with no registry row, or a registry row with no parser, is a **type error**. That is the source scan's job (1), done by the compiler, in both directions, regardless of how the code is spelled.

### 3b. `readDirectives()` and `readOptions()`

```ts
function* readDirectives(src: string, keys: readonly string[]):
  Generator<{ key: string; value: string; line: string } | { line: string }>
```

One shared preamble for the 12 regular loops: split on `\n`, trim, skip blank lines, match `^(k1|k2|…):\s*(.*)$` case-insensitively against **this fence's declared keys only**, yield the key (lower-cased) and trimmed value, or the bare line. Each parser keeps its own `switch` and its own handling of a bare line (a choice, a pair, a row, a continuation, or "unrecognized line" for the directive-only fences), so order, repetition (`data:`, `mistake:`, `show:`) and continuation (`answer:` in the free-response fences) are unchanged. An unknown `foo:` line is still a bare line, exactly as now.

`readOptions(value, spec.options)` replaces the 7 `opt === '…'` comparisons and the five loops that refuse every option word: it splits on commas, lower-cases, and returns the accepted words or the first unknown one (the caller fails with today's message). Accepted options are then the declared options by construction.

Kept as their own loops, because their grammar is not `key: value` lines: `columns` and `definitions` (split on `---`), `meta` and `seed` (generic `name: …` lines), the worked/faded example parser (keeps blank lines), the reference panel's content lines (blank lines end a list), and `teacher-guide` (ordinary markdown). Their keys are still declared in `directives` (meta's from one exported `META_KEYS`, which the warning text at `:4364` would then read; decision 8), and checked by the behavioural guard below.

### 3c. The guard that replaces the source scan

| The source scan checked | Replaced by | Stronger because |
|---|---|---|
| dispatched tags = registry tags | `satisfies Record<FenceTag, FenceParser>` (typecheck), plus a test that every tag reaches its parser and an unregistered tag gets the unregistered warning | sees every dispatch however it is written, including the pre-pass the scan could not see |
| `opt === 'x'` literals = registry options | parsers accept options only through `readOptions(value, spec.options)`; the existing "each declared option is accepted" test, plus a new "an undeclared word is refused" test per fence that reads `options:` | the scan only saw one spelling (`Set.has` would have escaped it) |
| — (directive keys were not covered) | new: each declared key, added to the fence's example, is read (no "unrecognized line" warning, and the output changes); each key is named in its fence's own doc section and in the prompt that teaches the fence (teacher prompt, or catalogue prompt for `video`) | new coverage |

Every new check is mutation-tested once (P9): remove a parser row, add an undeclared option, drop a key from a fence's `directives`, delete a key from a doc section.

**P5 audit — every comment or doc that cites the scan** (each rewritten in the slice that deletes it): `markdownToTiptap.ts:1408` (the "deliberately NOT a dispatch branch per tag" note in `mapBlock`), `importFormatRegistry.ts` header (`:8–22`) and the `FENCES` comment (`:74`), the header of `importFormatRegistry.test.ts`, `docs/capability-inventory.md:71` (also cites stale line ranges `:275–359`), `docs/design/table-block.md:310`, `docs/design/definition-rich-content.md:216`, `docs/design/teacher-guides.md:248`, and the review log's appendix row (`:1680`, "Guard: source scan"). The three design docs are records of past work: they get a one-line "(retired by C9, see c9-importer-fence-table.md)" note, not a rewrite. HISTORY entries are left as written.

### 3d. The file split

`markdownToTiptap.ts` stays as the public entry (it is imported by 30+ files and named in the format doc's header and the add-a-block-type checklist), re-exporting from a new folder:

| File | Holds |
|---|---|
| `lib/mdImport/core.ts` | `getMarkdownImporter`, `tokensToBlocks`, the pre-pass, `mapBlock`, the context type |
| `lib/mdImport/inline.ts` | inline mapping, blanks, maths extraction and gaps, definitions marks, text helpers |
| `lib/mdImport/directives.ts` | `readDirectives`, `readOptions` |
| `lib/mdImport/fenceTable.ts` | `FENCE_PARSERS` |
| `lib/mdImport/fences/*.ts` | one file per family: `choice.ts` (mc, match, correspond, order), `freeResponse.ts`, `plots.ts` (dataplot, numberline, graph), `teaching.ts` (objectives, explain, worked, faded, callout), `layout.ts` (columns, table), `sideChannels.ts` (meta, seed, definitions, teacher-guide, reference) |

Fence files never import `core.ts`: the one recursion (columns and definitions parse nested blocks) already goes through `ctx.parseBlock`, so there is no import cycle. No file over ~1,200 lines.

### 3e. Bundle size

The importer is not in the editor's download: it is in the lazy chunk behind `ImportMarkdownDialog` (`ActivityEditor.tsx:107`), fetched when the dialog opens, and the batch importer bundles it separately. Splitting files inside one lazy chunk does not change what is fetched. The table removes ~25 near-identical branches, so I expect the chunk to shrink slightly, under 1 KiB. Each slice records the dialog chunk's gzip size before and after from `pnpm build`; the shell and every `TEACHER_JOURNEYS` row must not move.

### 3f. C2 (the editor's block registry) and `batch-import.mjs`

C2 is not built here. If C2 builds an editor block registry, the `blockType` column of `FENCES` is the natural join ("this block type can be written as a ```tag fence"), so C2 should read `FENCES` rather than restate it.

`scripts/batch-import.mjs`'s `main()` (the review's 1,770 lines) is out of scope: nothing here changes what it calls (`getMarkdownImporter` through `batchImportPipeline.ts`, whose exports stay the same), and the output guard proves the import result unchanged. It stays a "when next in there" item.

## 4. What does not change

- Importer output, for every input in the corpus and the real catalogue (§2).
- `docs/capability-facts.json` and `docs/catalogue-authoring-prompt.md`: byte-identical. Proved in each slice by regenerating both (`pnpm facts:capabilities`, `pnpm prompt:catalogue`) and `git diff --exit-code`. The new `directives` column is **not** exported into the facts file (decision 6), so no pin bump and no Notion stamp.
- The AI prompt text. The format doc gains only the 9 missing key mentions (decision 5).

## 5. Slices

1. **Directives.** `readDirectives`, `readOptions`, the `directives` column, the 12 regular loops moved onto them, the directive guard, the 9 doc lines. Output guard and catalogue `cmp` green.
2. **The table.** `FENCE_PARSERS` replaces `mapBlock`'s 25 branches and the pre-pass's tag tests; the source scan is deleted; the replacement guard (§3c) lands in the same commit, mutation-tested; the P5 comment audit.
3. **The split.** Mechanical moves into `lib/mdImport/`, `markdownToTiptap.ts` as the facade. No logic change; the output guard is the proof.

Each slice: a Fable subagent review before it counts, the two generated files byte-identical, the dialog chunk size recorded, the editor browser lane, and a local commit on `main`.

## 6. Risks

- **A shared preamble hides a per-fence quirk.** Mitigated: only the 12 loops with the identical preamble move; the directive corpus has an indented key and an upper-case key for each of them, and the output guard pins every warning string.
- **`as const` on `FENCES` changes inferred types for its readers** (`capabilityFacts.ts`, two tests). Typecheck catches it; no runtime change.
- **The corpus misses a path.** The existing ~30 importer test files still run, and the real catalogue is checked too. Coverage of the corpus is not measured line by line (decision 9).

## 7. Decisions for the author

1. **Approach:** registry stays pure data (gains `directives`), parsers in a `FENCE_PARSERS` table keyed by `FenceTag` with compile-time exhaustiveness, rather than one merged table holding parse functions (which would pull the importer into `capabilityFacts.ts`). **Recommend yes.**
2. **Delete the source scan** in the same commit as the replacement guard (§3c). **Recommend yes.**
3. **`readDirectives` covers only the 12 loops with the identical preamble**; meta, seed, columns, definitions, worked/faded, reference and teacher-guide keep their own loops but declare their keys. **Recommend yes.**
4. **Directive guard checks the key in its fence's own doc section**, not just anywhere in the doc. **Recommend yes** (anywhere-in-the-doc is how `hint:` went missing from three sections while appearing in the copied prompt).
5. **Add the 9 missing key mentions to the format doc** (`hint:` for mc/match/order; for the five fences that read `options:` with no valid words, one line saying the key is reserved and any value is refused). **Recommend yes.**
6. **Keep directive keys OUT of `capability-facts.json`** (no pin bump, no Notion stamp). The curriculum side has not asked for them. **Recommend yes**; revisit if they ask.
7. **File split as in §3d**, with `markdownToTiptap.ts` kept as a re-exporting facade. **Recommend yes.**
8. **Meta's "isn't a recognized key" warning reads its key list from `META_KEYS`** instead of hand-typed prose. This is the one deliberate output change: the warning gains `minutes`, `dol_skills`, `dol_rubric_levels` (it omits real keys today). It would land as its own commit with a reviewed snapshot diff. **Recommend yes.** No means slice 1 leaves the text alone.
9. **No line-coverage measurement of the corpus** — the directive corpus is written against the key list, and the catalogue run backs it. **Recommend yes.**
10. **`batch-import.mjs` `main()` stays out of scope** (§3f). **Recommend yes.**
11. **Commit the output guard now**, before any answer, so it protects `main` whichever way the rest goes. **Recommend yes** (it changes no production code).
