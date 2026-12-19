// =============================================================================
// qr-size.mjs — paper scanning spike (2026-12-20): how small a QR code `uqr`
// makes for the scan codes of docs/design/paper-scanning.md (PS-6).
//
//   node scripts/paper-spike/qr-size.mjs
//
// Payloads (PS-6): a page code `P1:<sheet>` and a question code
// `P1:<sheet>:<n>`, the sheet id 10 characters of digits + capital letters.
// That alphabet is inside QR's ALPHANUMERIC mode (0-9 A-Z space $%*+-./:),
// which packs 2 characters into 11 bits; byte mode spends 8 bits a character.
// The script proves which mode uqr picked by encoding the same text in
// lowercase (byte mode) beside it.
// =============================================================================
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

// uqr is a dependency of @activity/viewer, not of the root: resolve it there.
const viewerPkg = createRequire(import.meta.url).resolve('../../packages/viewer/package.json');
const { encode } = await import(createRequire(join(dirname(viewerPkg), 'x.js')).resolve('uqr'));

const SHEET = 'K7Q2M9XW4T'; // 10 chars, digits + capitals, ~51.7 bits
const payloads = [
    ['page code', `P1:${SHEET}`],
    ['question 1', `P1:${SHEET}:1`],
    ['question 99', `P1:${SHEET}:99`],
    ['question 999', `P1:${SHEET}:999`],
];
const rows = [];
for (const ecc of ['L', 'M', 'Q', 'H']) {
    for (const [what, text] of payloads) {
        const qr = encode(text, { ecc, border: 0 });
        const byte = encode(text.toLowerCase(), { ecc, border: 0 });
        rows.push({ ecc, what, chars: text.length, version: qr.version, modules: qr.size, byteModeVersion: byte.version });
    }
}
console.table(rows);

// Printed size of a version-1 code (21 modules) and a version-2 code (25):
// the symbol, then with the 4-module quiet zone the standard asks for and the
// 2-module zone most readers tolerate.
const mm = [0.33, 0.4, 0.5, 0.6, 0.8];
const sizes = [];
for (const modules of [21, 25]) {
    for (const m of mm) {
        sizes.push({
            modules,
            moduleMm: m,
            symbolMm: +(modules * m).toFixed(1),
            withQuiet4Mm: +((modules + 8) * m).toFixed(1),
            withQuiet2Mm: +((modules + 4) * m).toFixed(1),
            // dots across a module at the copier's usual scan resolutions
            px200dpi: +((m / 25.4) * 200).toFixed(2),
            px300dpi: +((m / 25.4) * 300).toFixed(2),
        });
    }
}
console.table(sizes);
