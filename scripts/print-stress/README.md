# Print-stress harness

A **find** pass for the print path, not a gate: it prints a torture corpus to
PDF the way each surface prints it, measures the paper, and writes what it
found. Nothing here fails on a defect. Built 2026-12-07; findings from its
first run: [docs/walkthrough/print-stress-findings.md](../../docs/walkthrough/print-stress-findings.md).

```bash
scripts/print-stress/run.sh                 # whole corpus → packages/app/test-results-print-stress/
PRINT_STRESS_ONLY=04-pagebreaks,12-glossary scripts/print-stress/run.sh /tmp/ps
PRINT_STRESS_CORPUS=/path/to/my-corpus PRINT_STRESS_PORT=5182 scripts/print-stress/run.sh /tmp/ps2   # own corpus + port, runs beside another
```

macOS only (the PDF reader is PDFKit). Its own dev server on port 5181
(`PRINT_STRESS_PORT`), started and stopped by the run, so it never takes
5173/5174 from another session.

## What one run does

1. **Imports** each corpus file with the batch importer's own pipeline
   (`loadPipeline` + `convertOne` from `scripts/batch-import.mjs`), then applies
   the manifest's harness-only settings (`corpus/corpus.json`: print config,
   per-block work space, questions regrouped into 2/3-column rows — none of
   which the markdown format can express).
2. **Serves** it on a surface:
   - `student` — `/a/:id` via `stubActivityApi`, the document seeded
     (`seedForForm`), sanitized (`sanitizeActivityDocument` from the deployed
     `viewer-server.bundle.js`) and serve-shuffled, as get-activity does.
   - `sheet` / `key` — the teacher print route `/activity/:id/print`, the
     authored document returned from a stubbed `activities` read; `key` ticks
     "Show answers"; `version` picks Version B…
3. **Measures the DOM** under print media at the page's content width: content
   wider than the page or than its own column, clipped boxes, monolithic
   content taller than a page.
4. **Marks** every block, heading, caption, print box and answer box with
   invisible text tokens (white, 2px, absolutely positioned, `print-color-adjust:
   exact`; proven not to move layout: identical ink boxes on all 33 pages of
   the stress test with and without them).
5. **Prints** with `page.pdf({ preferCSSPageSize: true })` from a 1280px window.
6. **Reads the PDF** (`pdfpages.swift`): each page to PNG, its ink box, its text
   lines, and where each marker landed.
7. **Analyses** (`analyze.mjs` → `report.md`, `findings.json`) and draws a
   contact sheet per print (`montage.swift` → `sheet.png`).

## Detectors and how far to trust them

| detector | decides on | trust |
|---|---|---|
| `keep-whole-split` / `-forced` | a `break-inside: avoid` block's top and bottom markers on different pages; `-forced` when the block is taller than a page | high |
| `stranded-heading` | a heading's end marker on another page than the next block's start | high |
| `caption-apart` | a figcaption on another page than its figure | high |
| `did-not-print` | an element's marker missing from the PDF | medium: a marker on the very bottom edge can be lost (seen on three graph figures) |
| `near-empty-page`, `blank-page` | lowest text line / block-bottom marker vs the content box | high (it ignores page-long rules) |
| `into-*-margin`, `clipped-at-paper-edge` | the page's ink box | high |
| `wider-than-page`, `wider-than-column`, `clipped-in-box`, `taller-than-page` | DOM boxes at print width (screen-reader-only content, KaTeX MathML and SVG internals excluded) | high for the box; a chart's hidden data table still shows as wider-than-column |
| `overprint` | two PDF text lines sharing ink | LOW: stacked fractions and figure labels are false positives. Overprints of borders and boxes are invisible to it — look at the sheets. |

**Look at every contact sheet.** Three of the worst findings of the first run
(an essay box over the next question, a 3-column spill, blank image choices)
were found by eye first.

## The corpus

`corpus/*.md`, one weakness each; `corpus/corpus.json` says which and on which
surfaces. `00-stress-test` is `docs/walkthrough/stress-test.md` itself.
