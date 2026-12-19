// =============================================================================
// qrscan.swift — paper scanning spike (2026-12-20): what codes and running
// text landed on each page of a printed PDF.
//
//   swiftc -O scripts/paper-spike/qrscan.swift -o <dir>/qrscan
//   qrscan <file.pdf> [dpi] [pngDir]
//
// Prints one JSON object: pages[] = { index, text (the page's first 160
// characters of text), tail (its last 60), full (all of it, with
// QRSCAN_FULLTEXT=1), codes[] = { payload, x, y, w, h (points, top-left
// origin) } }. Codes are found by Apple's Vision framework
// (VNDetectBarcodesRequest, QR only) on the page rendered at `dpi` (default
// 150): the reader Chrome's BarcodeDetector is built on in macOS. Core Image's
// CIDetector was tried first and dropped: on a clean 300 dpi render it found
// 10 of the 30 codes on the code-ladder page. This proves a code is PRESENT and DECODABLE
// on a clean digital render. It says nothing about paper, toner or a copier;
// that is the sample-scan half of the spike.
// =============================================================================
import AppKit
import CoreImage
import Vision
import Foundation
import PDFKit

let args = CommandLine.arguments
guard args.count >= 2, let doc = PDFDocument(url: URL(fileURLWithPath: args[1])) else {
    FileHandle.standardError.write("usage: qrscan <file.pdf> [dpi] [pngDir]\n".data(using: .utf8)!)
    exit(2)
}
let dpi = args.count >= 3 ? Double(args[2]) ?? 150 : 150
let pngDir = args.count >= 4 ? URL(fileURLWithPath: args[3]) : nil
if let d = pngDir { try? FileManager.default.createDirectory(at: d, withIntermediateDirectories: true) }

var pages: [[String: Any]] = []
for i in 0..<doc.pageCount {
    guard let page = doc.page(at: i) else { continue }
    let box = page.bounds(for: .mediaBox)
    let scale = dpi / 72.0
    let w = Int(box.width * scale), h = Int(box.height * scale)
    let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: w, pixelsHigh: h, bitsPerSample: 8,
                               samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
                               colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
    NSGraphicsContext.saveGraphicsState()
    let ctx = NSGraphicsContext(bitmapImageRep: rep)!
    NSGraphicsContext.current = ctx
    ctx.cgContext.setFillColor(NSColor.white.cgColor)
    ctx.cgContext.fill(CGRect(x: 0, y: 0, width: w, height: h))
    ctx.cgContext.scaleBy(x: scale, y: scale)
    page.draw(with: .mediaBox, to: ctx.cgContext)
    NSGraphicsContext.restoreGraphicsState()
    if let d = pngDir, let png = rep.representation(using: .png, properties: [:]) {
        try? png.write(to: d.appendingPathComponent("page-\(i + 1).png"))
    }
    var codes: [[String: Any]] = []
    if let cg = rep.cgImage {
        // The whole page, then overlapping tiles about 2 inches square: Vision
        // reads a whole 300 dpi page at a reduced size and loses small codes
        // (on the ladder page it found only the 0.8 mm row and one 0.6 mm
        // code). A tile keeps every code at full resolution.
        let tile = Int(2.0 * dpi), step = tile / 2
        var rects: [CGRect] = [CGRect(x: 0, y: 0, width: w, height: h)]
        // QRSCAN_TOP_INCHES=n: tiles only over the top n inches (the page
        // code's margin band), for long class prints where every tile of
        // every page would take minutes.
        let topLimit = ProcessInfo.processInfo.environment["QRSCAN_TOP_INCHES"].flatMap(Double.init).map { Int($0 * dpi) } ?? h
        var ty = 0
        while ty < min(h, topLimit) { var tx = 0; while tx < w { rects.append(CGRect(x: tx, y: ty, width: min(tile, w - tx), height: min(tile, h - ty))); tx += step }; ty += step }
        var seen = Set<String>()
        for r in rects {
            guard let crop = cg.cropping(to: r) else { continue }
            let request = VNDetectBarcodesRequest()
            request.symbologies = [.qr]
            try? VNImageRequestHandler(cgImage: crop, options: [:]).perform([request])
            for o in request.results ?? [] {
                // Vision's box is normalised to the crop, bottom-left origin;
                // cropping(to:) takes a top-left origin rect.
                let b = o.boundingBox
                let px = r.minX + b.minX * r.width, py = r.minY + (1 - b.maxY) * r.height
                let x = Int(px / scale), y = Int(py / scale)
                let payload = o.payloadStringValue ?? ""
                let key = "\(payload)@\(x / 20),\(y / 20)"
                if seen.contains(key) { continue }
                seen.insert(key)
                codes.append(["payload": payload, "x": x, "y": y,
                              "w": Int(b.width * r.width / scale), "h": Int(b.height * r.height / scale)])
            }
        }
    }
    let text = (page.string ?? "").replacingOccurrences(of: "\n", with: " ⏎ ")
    var entry: [String: Any] = ["index": i + 1, "text": String(text.prefix(160)), "tail": String(text.suffix(60)), "codes": codes]
    // QRSCAN_FULLTEXT=1: the page's whole text too (the class-print spec reads
    // its copy sentinels and the margin's name line from it).
    if ProcessInfo.processInfo.environment["QRSCAN_FULLTEXT"] == "1" { entry["full"] = text }
    pages.append(entry)
}
let out = try! JSONSerialization.data(withJSONObject: ["pages": pages], options: [.prettyPrinted, .sortedKeys])
print(String(data: out, encoding: .utf8)!)
