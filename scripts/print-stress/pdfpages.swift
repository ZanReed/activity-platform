// =============================================================================
// pdfpages.swift — render a PDF's pages to PNG and report what is on each page
// -----------------------------------------------------------------------------
// The print-stress harness's eyes (scripts/print-stress/README.md). macOS only:
// PDFKit ships with the OS, so this needs no dependency. Build once with
//
//   swiftc -O scripts/print-stress/pdfpages.swift -o <dir>/pdfpages
//
// and run `pdfpages <file.pdf> <outdir> [dpi]`. It writes page-N.png per page
// and prints one JSON object to stdout:
//
//   pages[]: { index, width, height (points),
//              ink: { top, bottom, left, right } in points from the top-left,
//                   or null for a blank page,
//              inkRows: fraction of pixel rows that carry any ink,
//              markers: { TOKEN: { x, y, w, h } } — every harness marker
//                   token (ZQ…) found in the page's text layer, top-left origin,
//              lines: [{ text, x, y, w, h }] — the page's text lines, markers
//                   removed, for the overprint detector }
//
// Markers are invisible text the harness injects before printing (white,
// 2px, absolutely positioned), so where they land in the PDF is where the
// element they mark landed on paper.
// =============================================================================

import AppKit
import Foundation
import PDFKit

let args = CommandLine.arguments
guard args.count >= 3, let doc = PDFDocument(url: URL(fileURLWithPath: args[1])) else {
    FileHandle.standardError.write("usage: pdfpages <file.pdf> <outdir> [dpi]\n".data(using: .utf8)!)
    exit(2)
}
let outDir = URL(fileURLWithPath: args[2])
let dpi = args.count >= 4 ? Double(args[3]) ?? 96 : 96
try? FileManager.default.createDirectory(at: outDir, withIntermediateDirectories: true)

let markerRegex = try! NSRegularExpression(pattern: "ZQ[A-Z]{2,}", options: [])

func r(_ v: CGFloat) -> Double { (Double(v) * 10).rounded() / 10 }

var pagesOut: [[String: Any]] = []

for i in 0..<doc.pageCount {
    guard let page = doc.page(at: i) else { continue }
    let box = page.bounds(for: .mediaBox)
    let scale = dpi / 72.0
    let pw = Int((Double(box.width) * scale).rounded())
    let ph = Int((Double(box.height) * scale).rounded())

    // ---- Render --------------------------------------------------------------
    let rep = NSBitmapImageRep(
        bitmapDataPlanes: nil, pixelsWide: pw, pixelsHigh: ph, bitsPerSample: 8,
        samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
        colorSpaceName: .deviceRGB, bytesPerRow: pw * 4, bitsPerPixel: 32)!
    NSGraphicsContext.saveGraphicsState()
    let ctx = NSGraphicsContext(bitmapImageRep: rep)!
    NSGraphicsContext.current = ctx
    let cg = ctx.cgContext
    cg.setFillColor(NSColor.white.cgColor)
    cg.fill(CGRect(x: 0, y: 0, width: pw, height: ph))
    cg.scaleBy(x: CGFloat(scale), y: CGFloat(scale))
    page.draw(with: .mediaBox, to: cg)
    NSGraphicsContext.restoreGraphicsState()
    if let png = rep.representation(using: .png, properties: [:]) {
        try? png.write(to: outDir.appendingPathComponent("page-\(i + 1).png"))
    }

    // ---- Ink box ---------------------------------------------------------------
    // A pixel is ink when it is clearly darker than paper (marker text is white
    // and never counts). Rows are top-down in the bitmap.
    var top = -1, bottom = -1, left = pw, right = -1, inkRows = 0
    if let data = rep.bitmapData {
        for y in 0..<ph {
            var rowInk = false
            let row = data + y * rep.bytesPerRow
            for x in 0..<pw {
                let p = row + x * 4
                let lum = (Int(p[0]) + Int(p[1]) + Int(p[2])) / 3
                if lum < 200 {
                    rowInk = true
                    if x < left { left = x }
                    if x > right { right = x }
                }
            }
            if rowInk {
                inkRows += 1
                if top < 0 { top = y }
                bottom = y
            }
        }
    }
    let ink: Any = top < 0 ? NSNull() : [
        "top": r(CGFloat(Double(top) / scale)),
        "bottom": r(CGFloat(Double(bottom + 1) / scale)),
        "left": r(CGFloat(Double(left) / scale)),
        "right": r(CGFloat(Double(right + 1) / scale)),
    ]

    // ---- Text: markers and lines ------------------------------------------------
    var markers: [String: [String: Double]] = [:]
    let text = (page.string ?? "") as NSString
    for m in markerRegex.matches(in: text as String, range: NSRange(location: 0, length: text.length)) {
        let token = text.substring(with: m.range)
        if let sel = page.selection(for: m.range) {
            let b = sel.bounds(for: page)
            markers[token] = ["x": r(b.minX), "y": r(box.height - b.maxY), "w": r(b.width), "h": r(b.height)]
        }
    }
    var lines: [[String: Any]] = []
    if let all = page.selection(for: box) {
        for line in all.selectionsByLine() {
            let s = (line.string ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
            let cleaned = markerRegex.stringByReplacingMatches(
                in: s, range: NSRange(location: 0, length: (s as NSString).length), withTemplate: ""
            ).trimmingCharacters(in: .whitespaces)
            if cleaned.isEmpty { continue }
            let b = line.bounds(for: page)
            lines.append(["text": cleaned, "x": r(b.minX), "y": r(box.height - b.maxY), "w": r(b.width), "h": r(b.height)])
        }
    }

    pagesOut.append([
        "index": i + 1,
        "width": r(box.width),
        "height": r(box.height),
        "ink": ink,
        "inkRows": (Double(inkRows) / Double(max(ph, 1)) * 1000).rounded() / 1000,
        "markers": markers,
        "lines": lines,
    ])
}

let out = try JSONSerialization.data(withJSONObject: ["pages": pagesOut], options: [.sortedKeys])
FileHandle.standardOutput.write(out)
