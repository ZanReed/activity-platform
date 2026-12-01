# Review C2 — the editor's block touch list (design pass)

> **Doc status (checked 2026-12-01): SHIPPED.** The author said yes to all eight decisions in §6 (2026-12-01). Slices 1–4 are built and committed on `main` (local; the author pushes; nothing to deploy). Read §7 "As built" as the record: §1–§5 describe the code before the build, and where they differ from the code, the code wins.

Source: [code review 2026-11-26](../reviews/2026-11-26-code-review.md) → C2 and its appendix. What is open: the `editorBlockRegistry` (the review's **M** fix), a guard for the editor CSS, and the README checklist line E4 left with C2.

## 1. The editor half today (re-derived)

Node names below are the ProseMirror spelling (`multipleChoice`); block types are the schema's (`multiple_choice`). "Insertable" means a node the `column` node's content expression accepts: every guard below reads that roster from the real schema (`getSchema(buildEditorExtensions())`), so it is already the editor's derived block list.

| # | Place | File | Kept how | Guard today |
|---|---|---|---|---|
| 1 | Tiptap extension | `editor/extensions/<X>.ts` | hand | n/a (the node is the root) |
| 2 | Main editor's extension list | `editor/editorExtensions.ts:68` | hand | indirect: an unregistered node is missing from every derived roster |
| 3 | Column content expression | `editor/extensions/Columns.ts:917` (a string) | hand | ★ `blockTypeGuards.test.ts` "editor column-cell guard" (every schema type's serialized node is column-legal) |
| 4 | Reference panel / teacher guide lists | `ReferencePanelEditor.tsx:75`, `TeacherGuideEditor.tsx:46` | hand, deliberately constrained | ★ `panelGuideRosters.test.tsx` (every node they can make serializes) |
| 5 | Worked / faded example children | `WorkedExample.ts:29`, `FadedWorkedExample.ts:31` | hand | ★ `blockTypeGuards.test.ts` "containers keep every child" |
| 6 | NodeView | `editor/nodeViews/<X>View.tsx` | hand | n/a (behaviour) |
| 7 | Slash / Insert / "Add a block" entry | `editor/slashMenuItems.ts` (36 items) | hand | **partial.** `guiSurfaces.test.ts` checks only the slash titles named by capability rows; **nothing checks every insertable node can be inserted from a menu** |
| 8 | Thumbnail | `editor/blockThumbnails.tsx:454` (keyed by slash title) | hand | ★ `blockThumbnails.test.tsx` parity with the pickable slash items |
| 9 | Command bar + settings drawer | `editor/blockControls.ts:509` | hand | ★ `blockTypeGuards.test.ts` "no insertable node is without a bar" |
| 10 | Document → editor | `lib/serialize.ts:1711` | hand switch | compile-time `never` at `:1921` |
| 11 | Editor → document | `lib/serialize.ts:439` | hand switch | ★ `blockTypeGuards.test.ts` (every insertable node has a case) |
| 12 | Numbering bridge (node → type, numbered ones only) | `editor/problemNumbering.ts:35` `PM_NAME_TO_SCHEMA_TYPE` | hand | ★ bound to the schema set (`problemNumbering.test.ts`) |
| 13 | Round trip | — | derived | ★ `editorRoundTrip.test.ts` (every union type survives document → editor → document) |
| 14 | Test fixture switch | `blockTypeGuards.test.ts` `representativeBlock` | hand, test-side | throws on a new type |
| 15 | GUI roster | `lib/guiSurfaces.ts` | hand, keyed by **capability** (`JOIN`), not by node | ★ `guiSurfaces.test.ts` |
| 16 | Importer | `lib/importFormatRegistry.ts`, `lib/mdImport/fenceTable.ts` (`FENCE_PARSERS`) | hand, keyed by **fence tag** | type-keyed table + converter checks (C9) |
| 17 | Editor CSS | `editor/editor.css` (4,637 lines) | hand | **none** |

App plumbing outside the editor (`answerText.ts`, `bankImport.ts`, `analyticsLabels.ts`, `capabilityFacts.ts`) is guarded since 2026-11-26 and is not this pass's subject.

**So two of seventeen are unguarded:** the menu entry (7) and the CSS (17). Every other row fails a test or the compiler when a new block skips it.

**What went wrong historically from a missed one** (each found after shipping, never by a test at the time):

- `3ffb6d4`: multiple choice could not be placed in a column (row 3). Guarded since.
- Five insertable blocks had no command bar until 2026-11-27 (row 9). Guarded since.
- The reference panel let a typed `---` make a rule that vanished on save (row 4). Fixed and guarded 2026-11-26.
- Graph figure was reachable only in the reference panel until Y7 T7 (row 7): `figureSlashItem.test.ts` pins that one item, not the class.
- No recorded incident of a block shipping unstyled in the editor. The CSS row is a gap by construction, not by scar: a new NodeView with no rules still renders (as bare HTML), which no test notices.

## 2. What a full `editorBlockRegistry` would be

`Record<BlockType, EditorBlockEntry>`, compile-keyed by the schema union, holding per type: the node name, the extension, its slash item(s), thumbnail, controls, its column/panel/guide legality, both serializer cases and its numbering flag. Rows 2–5, 7–12 would derive from it.

Why I do **not** recommend it:

- **Most rows are already guarded** against the real ProseMirror schema. Moving them into a table converts nine guarded rosters into one table, a large mechanical diff over the editor's busiest files (`serialize.ts` is ~1,900 lines of switch cases; `blockControls.ts` 871; `slashMenuItems.ts` 575) for two rows of new safety.
- **The keys do not line up one to one.** One block type can have two slash items (`interactive_graph`: "Interactive graph" and "Static graph"); the Text group's items are transforms, not inserts; thumbnails key by slash title; the panel and guide lists are deliberately smaller than the main one (`editorExtensions.ts` header: "don't merge them"). A registry has to model every exception, which is where today's rosters already put them.
- **Bytes.** A registry entry that holds slash items holds lucide icons and command closures; one that holds controls holds the drawer's field renderers. Anything that imports the registry for one fact pulls the lot. Today `lib/photoPilot.ts` already imports `slashMenuItems` for one setter; a registry would widen that path. It would stay in the editor chunk (nothing outside `editor/` and the editor route imports these files today), but the editor chunk is capped (`journey: editor`), and the gain is not worth spending that headroom.
- **It would be a third roster in the shape P4 warns about** unless it replaced the others outright, which is the large diff above.

## 3. The recommendation: two guards and one small map

### 3a. Menu guard (row 7), bound to output

A unit test in `blockTypeGuards.test.ts`: mount a headless editor on `buildEditorExtensions()`, and for each slash item (pilot flag forced on, contextual items given the context they need, e.g. "Split into columns"), run its real `command` on a fresh empty document and record which insertable node types the document gained. Assert every insertable node is produced by some item. It runs the commands, not a title list, so a menu entry that inserts the wrong node fails it. Liveness row: the produced set is not empty and includes `chart`, `video`, `table`. Mutation test once: delete the "Chart" item → red; point "Video"'s command at `insertChart` → red.

This also retires `figureSlashItem.test.ts`'s first case into the general rule (its reference-panel and `referenceOnly` cases stay).

### 3b. CSS guard (row 17), bound to rendered output

A Playwright test in the editor lane (`e2e/block-styles.e2e.ts`, project `chromium`): open `/playground?empty=1`, insert one of every insertable node through `window.__tiptapEditor` (the roster read from the live schema's `column` content match, as the unit guards do; no hand list), then for each block's rendered root collect the CSSOM rules from the page's own stylesheets that match the root or anything inside it. Subtract the rules a plain paragraph block matches (the canvas, grid, gutter and insert-zone rules every block gets). Assert each non-text block has **at least one rule of its own**. Text blocks (`paragraph`, `heading`, the two lists) are styled by the prose rules and are the baseline, listed in the test with that reason.

It reads computed matches on real DOM, not selector strings in the file, so a rule keyed to a class the NodeView no longer renders does not count. It does not judge that the styling is *good* (that stays with design review). Mutation test once: delete the `.mc-block` rules → multiple choice, matching and ordering (they share its chrome) go red; restore.

Cost: one page, ~26 insertions, a few seconds in a lane that already runs. No unit-level version: jsdom does not lay out, and a selector-string check is the vacuous kind CLAUDE.md's close-out rule 1 warns about.

### 3c. One node ↔ type map (optional, small)

`editor/blockNodes.ts`: `export const BLOCK_NODE = { paragraph: 'paragraph', multiple_choice: 'multipleChoice', … } as const satisfies Record<BlockType, string>`. Compile-keyed: a new schema type fails `pnpm typecheck` in the app until it names its node, which is earlier than any test above. From it derive (i) `PM_NAME_TO_SCHEMA_TYPE` (row 12, filtered by the schema's numbered set instead of hand-listed) and (ii) the `Column` content expression (row 3) as `BLOCK_NODE` values joined with `|`. Behaviour identical; the existing guards keep running and still bind the result to the real schema. This is the honest kernel of the registry: the two spellings in one place, nothing else in it, no imports beyond the schema's types.

Not derived from it, and why: the extension list (an import list; deriving it means a registry of extension objects, §2), the panel/guide lists (deliberately constrained), the worked-example children (a pedagogical choice per container), slash items, thumbnails, controls and serializer cases (guarded; moving them is the §2 churn).

## 4. C9's keys

The editor map should **not** share keys with `FENCE_PARSERS`. Fence tags are a markdown vocabulary, not a block roster: `columns`, `reference`, `teacher-guide`, `definitions`, `seed`, `meta` are fences that are not blocks; `fill_in_blank`, paragraphs and headings are blocks with no fence; `graph` covers two slash items. The bond that matters (each fence's output survives the editor) is already `editorRoundTrip.test.ts`'s "importer fence examples". No change to C9.

## 5. Slices, bytes, README

1. **Menu guard** (3a). Test-only. 0 B everywhere.
2. **CSS guard** (3b). Test-only, editor lane. 0 B everywhere.
3. **Node map** (3c), if ruled in. Editor chunk only: a ~30-entry string map replacing a 12-entry one and a literal string; expect under +200 B raw, ~0 gz net; measured with `node scripts/check-perf-budget.mjs` before and after. 0 B in the student shell and teacher list pages (verified by the budget script's `forbid`/shell rows, and by checking no non-editor module imports the file).
4. **README + close.** Rewrite README's add-a-block-type *Editor* and *App plumbing* paragraphs to the §1 table's truth (every step named with its guard, ★ where a test fails until done; the "(no guard)" CSS note replaced); mark C2 and E4's checklist line closed in the review log; STATE.

Each slice: subagent review, mutation test once, cold `pnpm verify` + editor lane at the end. No print CSS moves, so no print lane.

## 6. Decisions

1. **Decline the full `editorBlockRegistry`** (§2) and record why in DECISIONS.md, so it is not re-proposed. *Recommend: yes.*
2. **Build the menu guard** (3a), executing each slash command. *Recommend: yes.*
3. **Build the CSS guard** (3b) in the editor Playwright lane, "each non-text block matches at least one rule a paragraph does not". *Recommend: yes.*
4. **Text blocks are the CSS guard's baseline** (paragraph, heading, both lists exempt, reason in the test). *Recommend: yes.*
5. **Build the node map** (3c) and derive `PM_NAME_TO_SCHEMA_TYPE` and the column content expression from it. *Recommend: yes, but it is the optional one: say no and C2 still closes on 1–4 with the two spellings kept in their two guarded places.*
6. **Fold `figureSlashItem.test.ts`'s "exists and is pickable" case into the menu guard** and keep its other two cases. *Recommend: yes.*
7. **No shared keys with C9's `FENCE_PARSERS`** (§4). *Recommend: yes.*
8. **README's checklist rewritten to the §1 table** (each step with its guard), which closes E4's leftover line. *Recommend: yes.*

## 7. As built (2026-12-01)

Every slice was reviewed by a Fable subagent and every guard was mutation-tested once. The reviews changed each slice:

1. **Menu guard: `1e43ce1d`.** It lives in its own file, `packages/app/src/__tests__/blockMenuCoverage.test.ts`, because `blockTypeGuards.test.ts` is not a jsdom file. Each item runs from a block holding text ("Hello", as a paragraph and as a heading), not an empty document, so the transforms show. **Review:** counting every descendant let side effects stand in for missing items. The faded example's own step faked "Fill in the blank", and trailing and filler paragraphs faked "Paragraph". The guard now counts only blocks placed directly in a column, ignores empty paragraphs, and pins both items by name. **Mutations, each red:** Video inserting a chart; Fill in the blank inserting a short answer; Paragraph doing nothing; Graph figure made non-pickable. `figureSlashItem.test.ts` keeps "exists" and its two flag cases.
2. **CSS guard: `6da6c217`.** `packages/app/e2e/block-styles.e2e.ts`, editor lane. **Review changed the rule:**
   - The column's `:last-child` rule credited whichever block was last. The roster now sits between two sentinel paragraphs that form the baseline.
   - KaTeX's sheet and the viewer's print list counted as styling. Only editor.css counts now, read through Vite's `data-vite-dev-id`, with an `@media` that does not match the screen skipped.
   - The wait could pass on the lazy "Loading…" fallbacks. It now waits until none is left.
   - Selectors are judged one comma part at a time, so an element-only part such as `table` or `button` never counts.

   **Mutations, each red:** video's rules (the last block); the number-line prompt; `.mc-block` (four blocks); `.math-block`. **Known limit (review F3), left as designed:** a block styled only by a component it shares with at most a quarter of the blocks passes on it. Renaming `.chart-view` leaves chart green on `.graph-figure-view`. Number line and data plot have exactly one selector of their own (the prompt); the rest of their styling is inline.
3. **Node map: `5ac6e1d1`.** `packages/app/src/editor/blockNodes.ts`, with the column content and `PM_NAME_TO_SCHEMA_TYPE` derived from it. Both were checked identical to the hand versions: the content string and its order, and the 14 numbered pairs. **Review:** over-inclusion in the numbering map was unguarded, and `locateProblem.ts` reads membership as "carries a problem number". `problemNumbering.test.ts` now pins exact equality. Its old exemption for "numbered but not yet in the editor" went, because the map makes that state impossible: a schema type and its editor node now land in the same commit, or the editor's schema throws. **Mutations, each red:** a dropped key (tsc); `video: 'chart'`; heading before paragraph; the filter removed. **Bytes, measured gz against a rebuild without the slice:** the map lands in the editor's MathBlock chunk (+43 B). Every other chunk moved by a few bytes either way, minifier churn (shell entry +24 B, within its ±256 B spend row; the map's literals are not in it). Slices 1, 2 and 4 are test- and doc-only: 0 B.
4. **README, DECISIONS, review log, STATE.** Done in the closing commit.
