# Paper scanning spike (2026-12-20)

The measurements behind [paper-scanning.md](../../docs/design/paper-scanning.md)
→ "Spike results". A spike, not a gate: nothing here runs in CI, and nothing
in it ships. Results live in the design doc; this folder lets them be re-run.
macOS only (`qrscan` uses PDFKit and Vision).

```bash
S=$(mktemp -d)
swiftc -O scripts/paper-spike/qrscan.swift -o $S/qrscan          # PDF → text + QR codes per page

node scripts/paper-spike/qr-size.mjs                              # QR version and printed size per payload
node scripts/paper-spike/margin-boxes.mjs $S/mb $S/qrscan         # @page margin boxes in Chromium, Chrome, Firefox, WebKit
node scripts/paper-spike/code-ladder.mjs                          # the test sheet for the real-paper half

# A class print of N copies through the teacher print route (needs a temporary route change):
git apply scripts/paper-spike/print-copies.patch                  # NEVER commit the patched route
cd packages/app && QRSCAN_BIN=$S/qrscan pnpm exec playwright test -c playwright.paper-spike.config.ts
#   env: PAPER_SPIKE_FILES, PAPER_SPIKE_COUNTS (1,10,30), PAPER_SPIKE_CPU_THROTTLE (4),
#        PAPER_SPIKE_HEADER=thead (a repeating table header instead of margin boxes), QRSCAN_DPI (200),
#        PAPER_SPIKE_MUTATE=overflow (the mutation test: copies spill over each other; must go red)
cd ../.. && git checkout packages/app/src/routes/ActivityPrint.tsx
```

| file | measures |
|---|---|
| `qr-size.mjs` | which QR version `uqr` makes for `P1:<sheet>` and `P1:<sheet>:<n>` at each error-correction level, and the printed size per module width |
| `margin-boxes.mjs` | a 3-copy page, each copy a named page with its own margin boxes, in four variants (`margin`, `first-break`, `recto`, `thead`); the CSSOM probe per engine, a PDF per engine and variant, and per page the code, the name line, the page number or BLANK |
| `print-copies.patch` + `packages/app/e2e/paper-spike/print-copies.spike.ts` | render time, long tasks, PDF time, heap, the browser's total memory, duplicate ids; then FAILS unless every page has exactly its copy's code and matching name line and each copy's start and end sentinels bound its pages, after the previous copy's end |
| `code-ladder.mjs` | writes `code-ladder.pdf` (5 pages): codes at 0.33–0.8 mm modules, M and Q; three question boxes with corner codes; margin-box codes at 0.5 / 0.6 / 0.75 in margins (the printer's edge, the staple). Print, staple, write on, scan, then `qrscan` the scan |
| `qrscan.swift` | text and QR codes per PDF page (Vision, whole page plus overlapping 2-inch tiles; `QRSCAN_TOP_INCHES` limits tiles to the top band, `QRSCAN_FULLTEXT=1` adds each page's whole text) |

`qrscan` reads a clean digital render, so it proves a code is present and
decodable, nothing about toner, paper or a copier. Vision reading a whole page
at once loses codes smaller than about 0.8 mm per module; the tiles are why it
finds them.

The patch adds `?spikeCopies=N` to `ActivityPrint.tsx`. Slice 1 builds the
real "Print for a class"; when it lands, point the spec at it and delete the
patch.
