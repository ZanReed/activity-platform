// montage.swift — lay page PNGs out as a contact sheet (print-stress harness).
//
//   swiftc -O scripts/print-stress/montage.swift -o <dir>/montage
//   montage <out.png> <columns> <cellWidth> page-1.png page-2.png …
//
// Each page is scaled to cellWidth, given a thin grey frame (so a white page
// edge is visible) and a page number, row by row.

import AppKit
import Foundation

let a = CommandLine.arguments
guard a.count >= 5, let cols = Int(a[2]), let cellW = Double(a[3]) else {
    FileHandle.standardError.write("usage: montage <out.png> <columns> <cellWidth> <png>…\n".data(using: .utf8)!)
    exit(2)
}
let images = a[4...].compactMap { NSImage(contentsOfFile: $0) }
guard let first = images.first else { exit(1) }
let cellH = cellW * Double(first.size.height / first.size.width)
let gap = 14.0
let rows = (images.count + cols - 1) / cols
let W = Int(Double(cols) * (cellW + gap) + gap)
let H = Int(Double(rows) * (cellH + gap + 14) + gap)

let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: W, pixelsHigh: H, bitsPerSample: 8,
                           samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB,
                           bytesPerRow: W * 4, bitsPerPixel: 32)!
NSGraphicsContext.saveGraphicsState()
NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
NSColor(white: 0.82, alpha: 1).setFill()
NSRect(x: 0, y: 0, width: W, height: H).fill()
for (i, img) in images.enumerated() {
    let c = i % cols, r = i / cols
    let x = gap + Double(c) * (cellW + gap)
    let yTop = gap + Double(r) * (cellH + gap + 14)
    let rect = NSRect(x: x, y: Double(H) - yTop - cellH - 14, width: cellW, height: cellH)
    img.draw(in: rect)
    NSColor.darkGray.setStroke()
    NSBezierPath(rect: rect).stroke()
    let label = "\(i + 1)" as NSString
    label.draw(at: NSPoint(x: x, y: rect.maxY + 1), withAttributes: [.font: NSFont.boldSystemFont(ofSize: 11), .foregroundColor: NSColor.black])
}
NSGraphicsContext.restoreGraphicsState()
try rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: a[1]))
