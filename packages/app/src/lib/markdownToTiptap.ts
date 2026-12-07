// =============================================================================
// markdownToTiptap.ts — Markdown → Tiptap JSONContent importer
// -----------------------------------------------------------------------------
// Turns pasted markdown into editor-ready Tiptap blocks. This is the shared
// converter described in docs/design/pdf-import.md: the queued PDF-import
// feature compiles a vision model's output to the same markdown surface and
// reuses this exact mapper, so the converter is intentionally standalone (no
// editor/DOM dependency) and exhaustively unit-tested.
//
// Why markdown-it: the strategic consumer is model-generated markdown (PDF
// import, and teachers drafting in an LLM). markdown-it IS CommonMark, so the
// whole class of "the model emitted valid markdown my hand-rolled parser
// choked on" bugs never arises. It is lazy-loaded (await import) so it stays
// off the initial editor bundle — the importer only runs behind the explicit
// Import dialog.
//
// markdown-it stays VANILLA (html:false, linkify:false). Our two custom
// constructs are resolved HERE, in the token→Tiptap mapper, never by patching
// markdown-it's rule chain:
//   - {{answer|alt1|alt2}}  → a `blank` inline atom (same sentinel grammar the
//                             editor's input rule already uses). A paragraph
//                             or list item carrying one becomes a fillInBlank.
//   - heading ending {checkpoint} → a checkpoint `sectionBreak` (title = the
//                             heading text). Plain headings stay heading blocks.
// `{`, `}` aren't markdown-special, so markdown-it passes
// them straight through as text and the two grammars never collide. (`|` IS
// special: markdown-it's default preset has GFM tables ON, so a pipe row plus a
// `|---|` delimiter row parses as a real table — see the `table_open` branch,
// which degrades it for now. A stray `|` in prose still needs the delimiter row
// to become a table, so it stays text.) Math `$…$`
// is likewise plain text to markdown-it and resolved here, with a Pandoc-style
// guard so currency ("$5 and $10") isn't mistaken for math.
//
// Coverage is bounded by what the editor round-trips today (see serialize.ts):
// headings 1–3, paragraphs, bold/italic/code marks, nested bullet/ordered
// lists, blanks, checkpoint section breaks, $inline$/$$display$$ math
// (mathInline/mathBlock), and ![alt](url) images (lifted out of the paragraph
// into an image block). Everything outside the supported set (code fences,
// blockquotes, tables, raw HTML, links) degrades gracefully to plain text /
// dropped attributes with a human-readable warning; it never throws and never
// corrupts the doc.
//
// The emitted JSONContent shapes match activityToTiptap's output exactly, so
// imported blocks round-trip through tiptapToActivity and render identically to
// authored ones.
// =============================================================================

// SUBPATHS, never the graph-kit BARREL. The barrel statically re-exports the
// mount functions, which import `MathfieldElement` from mathlive — a symbol
// mathlive's node/SSR build does not export. In the browser that costs nothing
// (Vite takes the browser condition and tree-shakes); under a bare-node bundle
// it is a HARD build error, which is what made this module unreachable from the
// batch importer until 2026-08-20. Same rule CLAUDE.md already carries for
// graph-kit's scorers, and for the same reason. Guarded by
// scripts/tests/batch-import.test.mjs, which bundles this path for node and
// runs it — a guard bound to OUTPUT, not to a declaration.

//
// THE CODE LIVES IN lib/mdImport/ (review C9, 2026-12-01; design:
// docs/design/c9-importer-fence-table.md). This file is the public entry and
// only re-exports: core.ts (the entry points, the pre-pass, the block mapper),
// fenceTable.ts (FENCE_PARSERS, the one fence dispatch), fenceGrammar.ts +
// directives.ts (each fence's keys and options, and the one reader for them),
// inline.ts (inline content and the shared fence-body grammar), model.ts (the
// types and the mapping context), and fences/*.ts (one file per fence family).
// The rules above hold for every file in that folder.

export type { ImportResult, ImportGlossaryEntry, ImportOptions, GlossaryReference, GlossaryShadow, GlossaryImportReport, ImportedMeta, MarkdownImporter } from './mdImport/model';
export { getMarkdownImporter, getGlossaryFileParser } from './mdImport/core';
export type { ParsedGlossaryEntry, ParsedGlossaryFile, GlossaryFileParser } from './mdImport/core';
export { parseHeadingTag } from './mdImport/inline';
export { numberLineTolerance } from './mdImport/fences/plots';
