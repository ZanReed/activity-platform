// =============================================================================
// zodGolden.corpus.mjs — the cases behind zod-golden.test.ts (review E1)
// -----------------------------------------------------------------------------
// Plain JS on purpose: the same generator ran once against the ZOD 3 schema
// (a bundle of the package before the zod/mini rewrite) to record the golden
// file, and runs in every test run against today's schema. Each case is one
// document: a frozen published fixture after upgradeActivityDocument, or that
// document with one thing broken (a key deleted, a wrong type, a bad id, an
// unknown block type, a default left to fill in). The result recorded per
// case is what a caller can observe, hashed (8 hex): the parsed output, or
// the first issue's path when it does not parse. Labels are not stored (the
// order is deterministic); the test regenerates them to name a failing case. Messages are NOT recorded: zod 4 words
// them differently by design.
// =============================================================================

import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), 'fixtures/published');

export const canon = (v) =>
    JSON.stringify(v, (_k, x) =>
        x && typeof x === 'object' && !Array.isArray(x)
            ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, x[k]]))
            : x,
    );

function* mutations(doc) {
    const blocks = [];
    (function walk(v, p) {
        if (Array.isArray(v)) v.forEach((x, i) => walk(x, [...p, i]));
        else if (v && typeof v === 'object') {
            if (typeof v.type === 'string' && typeof v.id === 'string') blocks.push(p);
            for (const k of Object.keys(v)) walk(v[k], [...p, k]);
        }
    })(doc, []);
    const get = (o, p) => p.reduce((a, k) => a?.[k], o);
    for (const p of blocks.slice(0, 40)) {
        for (const k of Object.keys(get(doc, p))) {
            const m1 = structuredClone(doc); delete get(m1, p)[k]; yield [`del ${p.join('.')}.${k}`, m1];
            const m2 = structuredClone(doc); get(m2, p)[k] = 12345; yield [`num ${p.join('.')}.${k}`, m2];
            const m3 = structuredClone(doc); get(m3, p)[k] = null; yield [`null ${p.join('.')}.${k}`, m3];
        }
        const m4 = structuredClone(doc); get(m4, p).type = 'no_such_type'; yield [`badtype ${p.join('.')}`, m4];
        const m5 = structuredClone(doc); get(m5, p).id = 'not-a-uuid'; yield [`badid ${p.join('.')}`, m5];
        const m6 = structuredClone(doc); get(m6, p).id = '12345678-1234-1234-1234-123456789abc'; yield [`nonrfc-id ${p.join('.')}`, m6];
    }
    for (const k of Object.keys(doc.meta ?? {})) {
        const m = structuredClone(doc); delete m.meta[k]; yield [`del meta.${k}`, m];
        const mm = structuredClone(doc); mm.meta[k] = 'x'; yield [`str meta.${k}`, mm];
    }
    if (doc.meta?.print) for (const k of Object.keys(doc.meta.print)) { const m = structuredClone(doc); delete m.meta.print[k]; yield [`del meta.print.${k}`, m]; }
    { const m = structuredClone(doc); if (m.meta) delete m.meta.print; yield ['del meta.print', m]; }
    { const m = structuredClone(doc); delete m.calculator; yield ['del calculator', m]; }
    { const m = structuredClone(doc); m.calculator = { enabled: true }; yield ['calculator {enabled} only', m]; }
    { const m = structuredClone(doc); m.extraKey = 1; yield ['unknown root key', m]; }
}

const short = (s) => createHash('sha1').update(s).digest('hex').slice(0, 8);

/** What a caller can observe of one parse, before hashing. */
export const describe = (r) =>
    r.success ? `ok ${canon(r.data)}` : `fail @${r.error.issues[0]?.path.map(String).join('.')}`;

/** Every case's observable result under the given schema module. */
export function goldenResults({ ActivityDocument, upgradeActivityDocument }, { withLabels = false } = {}) {
    const out = {};
    for (const file of readdirSync(FIXTURES).sort()) {
        const raw = JSON.parse(readFileSync(join(FIXTURES, file), 'utf8'));
        let upgraded;
        try {
            upgraded = upgradeActivityDocument(structuredClone(raw)).doc;
            out[`${file} [upgrade]`] = `ok ${short(canon(upgraded))}`;
        } catch (e) {
            out[`${file} [upgrade]`] = `threw`;
            continue;
        }
        const results = [];
        const labels = [];
        for (const [label, doc] of [['as is', upgraded], ...mutations(upgraded)]) {
            const r = ActivityDocument.safeParse(doc);
            labels.push(label);
            results.push(short(describe(r)));
        }
        out[file] = results;
        if (withLabels) out[`${file} [labels]`] = labels;
    }
    return out;
}
