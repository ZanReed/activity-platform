#!/usr/bin/env bash
# =============================================================================
# run.sh — the print-stress harness, end to end (macOS)
# -----------------------------------------------------------------------------
#   scripts/print-stress/run.sh [outDir]        (default: packages/app/test-results-print-stress)
#   PRINT_STRESS_ONLY=04-pagebreaks,12-glossary scripts/print-stress/run.sh
#
# 1. builds the two Swift tools (PDFKit render + measure, contact sheets),
# 2. prints every corpus activity on its surfaces (playwright.print-stress.config.ts,
#    its own dev server on PRINT_STRESS_PORT, default 5181),
# 3. analyses the measurements → <outDir>/report.md + findings.json,
# 4. writes one contact sheet per print → <outDir>/<activity>/<surface>/sheet.png.
#
# A FIND pass: it exits 0 whatever it finds. Read report.md, then LOOK at the
# sheets — the detectors are built to be reliable, not complete.
# =============================================================================
set -euo pipefail
repo="$(cd "$(dirname "$0")/../.." && pwd)"
out="${1:-$repo/packages/app/test-results-print-stress}"
bin="$out/.bin"
mkdir -p "$bin"

swiftc -O "$repo/scripts/print-stress/pdfpages.swift" -o "$bin/pdfpages"
swiftc -O "$repo/scripts/print-stress/montage.swift" -o "$bin/montage"

cd "$repo/packages/app"
PDFPAGES_BIN="$bin/pdfpages" PRINT_STRESS_OUT="$out" \
    pnpm exec playwright test -c playwright.print-stress.config.ts || true

node "$repo/scripts/print-stress/analyze.mjs" "$out"

for dir in "$out"/*/*/; do
    [ -d "$dir/pages" ] || continue
    count=$(ls "$dir/pages" | grep -c '^page-.*\.png$' || true)
    [ "$count" -gt 0 ] || continue
    pages=()
    for i in $(seq 1 "$count"); do pages+=("$dir/pages/page-$i.png"); done
    "$bin/montage" "$dir/sheet.png" 6 300 "${pages[@]}"
done
echo "contact sheets: $out/<activity>/<surface>/sheet.png"
