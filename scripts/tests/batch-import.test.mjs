// =============================================================================
// batch-import.test.mjs — the batch importer's guards
// -----------------------------------------------------------------------------
// Plan + rulings: docs/design/batch-importer.md (eng review 2026-08-20, D1–D5).
//
// THE LOAD-BEARING TEST IS §A, AND IT IS BOUND TO OUTPUT.
//
// The brief this slice started from asserted "the conversion path is DOM-free
// (verified)". It was not. `lib/markdownToTiptap.ts` imported the
// `@activity/graph-kit` BARREL, which statically re-exports four modules that
// import `MathfieldElement` from mathlive — a symbol mathlive's node/SSR build
// does not export. In a browser that costs nothing (Vite takes the browser
// condition and tree-shakes). Under a bare-node bundle it is four hard errors,
// so the entire batch importer was impossible until the imports moved to
// graph-kit subpaths.
//
// It went unseen because the app's vitest suite runs in node with no
// `environment` set — but resolves through VITE, which takes the browser
// condition and externalizes node_modules. The tests were green about a thing
// that could not work. That is the sw-lane lesson again (STATE.md): a lane that
// passes because of what is ABSENT from the machine is not passing.
//
// So this test does NOT grep for the string '@activity/graph-kit'. A guard that
// compares two declarations outlives the implementation — this repo watched the
// registry declare `numbered` for four months while nothing rendered it, with a
// green suite (trap 2 in the brief). §A actually esbuild-bundles the pipeline
// for node, imports the bytes, and converts real markdown into a document that
// must pass zod. If any future import re-breaks node — through a path nobody
// predicted — this goes red for the right reason.
//
// ZERO DEPENDENCIES beyond esbuild (root devDependency): node:test only.
// =============================================================================

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';

import {
    bindingWarningsFor,
    canNeverFire,
    canonicalJson,
    checkFactRegistryRevision,
    chainFolderOf,
    classifyUpdates,
    pathOnlyPayload,
    minutesPayload,
    needsMinutes,
    minutesCapWarning,
    CAP_KEY,
    REVIEW_KEYS,
    DIAGNOSTIC_KEYS,
    DIAGNOSTIC_SKILLS_KEY,
    consolidatesChainOf,
    planPracticeRegistry,
    MIXED_KEYS,
    contentKey,
    updatePayload,
    coverageJson,
    collectBindings,
    convertOne,
    declaresBank,
    describeChanges,
    fingerprintBankItem,
    isBankPath,
    planBankFiles,
    duplicateChainTitles,
    editDistanceWithin,
    findMarkdownFiles,
    fingerprintDocument,
    isBindingWarning,
    isMassRetire,
    isMissingRelation,
    lineOfReference,
    loadPipeline,
    makeDb,
    missingColumnFrom,
    MISCONCEPTION_ID,
    nearDuplicateIds,
    parseArgs,
    planHookRegistry,
    parseChainRegistry,
    readChainRegistry,
    parseNumericValue,
    parseSkillRegistry,
    planSkillLabels,
    planSkillParts,
    dolBankGaps,
    dolMisconceptionsOf,
    parseRegistry,
    parseRegistryDescriptions,
    planIdentity,
    renderCoverageManifest,
    scanSourceKey,
    suggestKeyFor,
    summarizeCoverage,
    rejectUnusableKey,
    renderManifest,
    splitDriftedUpdates,
    summarizeBindings,
    titleFromPath,
    unresolvedReferenceWarnings,
    usageText,
} from '../batch-import.mjs';

// One bundle for the whole file — esbuild costs about a second, and every §A/§B
// row wants the same pipeline.
const pipeline = await loadPipeline();

const SAMPLE = [
    '```meta',
    'title: Factoring Quadratics',
    'course: Algebra I',
    'unit: Unit 3',
    'tags: factoring, quadratics',
    'role: practice',
    '```',
    '',
    '# Warm up',
    '',
    'The powerhouse of the cell is the {{mitochondria}}.',
].join('\n');

// =============================================================================
// §A — the pipeline really runs in node, and produces a valid document
// =============================================================================

test('§A the app pipeline bundles for node and converts markdown end to end', () => {
    const out = convertOne(pipeline, SAMPLE, null, 'unit-3/factoring.md');

    // Bound to OUTPUT: a real document, schema-valid, with the fence's fields
    // actually on it. loadPipeline() throwing is the node-safety half; this is
    // the "and it did the job" half.
    assert.equal(out.document.schemaVersion, 2);
    assert.ok(out.document.sections.length > 0, 'produced no sections');
    assert.equal(out.title, 'Factoring Quadratics');
    assert.equal(out.document.meta.course, 'Algebra I');
    assert.equal(out.document.meta.unit, 'Unit 3');
    assert.deepEqual(out.tags, ['factoring', 'quadratics']);
    assert.equal(out.pedagogicalRole, 'practice');
});

test('§A the produced document survives a reload → resave round trip', () => {
    // The brief's trap 3, and the one that killed the `problem` block and
    // nearly killed `answer`: a test that stops at the Tiptap doc cannot see a
    // field die on the way back out. So go the whole way round — the document
    // the script would WRITE, loaded as the editor loads it, and saved again.
    const first = convertOne(pipeline, SAMPLE, null, 'unit-3/factoring.md').document;

    const reloaded = pipeline.tiptapToActivity(
        pipeline.activityToTiptap(first),
        first.meta,
        first.referencePanel,
        first.calculator,
    );

    assert.ok(
        pipeline.ActivityDocument.safeParse(reloaded).success,
        'the resaved document no longer validates',
    );
    assert.equal(reloaded.meta.course, 'Algebra I');
    assert.equal(reloaded.meta.unit, 'Unit 3');
    assert.equal(
        reloaded.sections.length,
        first.sections.length,
        'a section was lost on the reload → resave leg',
    );
});

const GUIDED = SAMPLE + '\n\n```teacher-guide\n## Watch for\n- **Origin test (M):** a wrapped\n  line.\n```\n';

test('§A a ```teacher-guide fence lands on the document, survives reload → resave, and leaves the body alone', () => {
    // D50 / teacher-guides.md TG-8: the field dies silently if any leg of the
    // round trip forgets the extra argument — so go the whole way round.
    const out = convertOne(pipeline, GUIDED, null, 'unit-3/factoring.md');
    const guide = out.document.teacherGuide;
    assert.ok(guide, 'the guide did not reach the document');
    assert.deepEqual(guide.blocks.map((b) => b.type), ['heading', 'bullet_list']);
    assert.match(JSON.stringify(guide), /a wrapped line\./);
    const plain = convertOne(pipeline, SAMPLE, null, 'unit-3/factoring.md').document;
    assert.equal(out.document.sections.length, plain.sections.length);
    assert.ok(!('teacherGuide' in plain), 'a file with no fence must write no guide');

    const reloaded = pipeline.tiptapToActivity(
        pipeline.activityToTiptap(out.document),
        out.document.meta,
        out.document.referencePanel,
        out.document.calculator,
        out.document.teacherGuide,
    );
    assert.deepEqual(reloaded.teacherGuide, guide);
    assert.ok(pipeline.ActivityDocument.safeParse(reloaded).success);
});

test('§A a file with no importable content is rejected, not written', () => {
    // D3's raw material: this must THROW so the caller can skip and report it,
    // rather than quietly writing an empty activity over a real one.
    assert.throws(
        () => convertOne(pipeline, '   \n\n   ', null, 'x.md'),
        /no importable content/,
    );
});

// =============================================================================
// §A2 — the Y7 ```figure fence through the REAL node pipeline (T4)
// -----------------------------------------------------------------------------
// The node bundle is the surface the graph-kit barrel trap bites (CLAUDE.md):
// the fence imports fitFigureWindow from the static-svg SUBPATH, and this is
// the run that would die if it reached the barrel. Then ER-13 as amended: a
// figure problem makes the file SKIP in every run — convertOne throws, and the
// caller's catch puts it in `skipped` (never written, exit 1).
// =============================================================================

const FIGURE_MD = (body) =>
    ['```meta', 'title: Triangles', 'course: Year 7', '```', '', 'Name the triangle.', '', '```figure', ...body, '```'].join('\n');
const TRIANGLE = [
    'alt: Triangle ABC with AC and BC marked equal',
    'point (0,0) "A"',
    'point (6,0) "B"',
    'point (3,8) "C"',
    'polygon A B C',
    'ticks AC 1',
    'ticks BC 1',
    'angle CAB 70°',
    'side AB "6 cm"',
];

function figureBlocks(doc) {
    return doc.sections
        .flatMap((s) => s.rows)
        .flatMap((r) => r.columns)
        .flatMap((c) => c.blocks)
        .filter((b) => b.type === 'graph_figure');
}

test('§A2 a ```figure imports as a plane-less graph_figure with its marks, alt and a fitted window', () => {
    const out = convertOne(pipeline, FIGURE_MD(TRIANGLE), null, 'geom/triangles.md');
    const [fig] = figureBlocks(out.document);
    assert.ok(fig, 'no graph_figure block reached the document');
    assert.equal(fig.plane, false);
    assert.equal(fig.toScale, false);
    assert.equal(fig.alt, 'Triangle ABC with AC and BC marked equal');
    assert.deepEqual(
        fig.drawables.map((d) => d.kind),
        ['point', 'point', 'point', 'polygon', 'tick_mark', 'tick_mark', 'angle_mark', 'side_label'],
    );
    assert.ok(fig.axis.xMin < 0 && fig.axis.xMax > 6 && fig.axis.yMax > 8, 'the window does not cover the triangle');
    // Tight, not merely covering (the ±10 default covers it too): it was FITTED.
    assert.ok(fig.axis.xMax < 10 && fig.axis.yMax < 10, `the window was not fitted: ${JSON.stringify(fig.axis)}`);
    assert.ok(pipeline.ActivityDocument.safeParse(out.document).success);
});

test('§A2 a figure with no alt: SKIPS the file in a plain (non-strict) run', () => {
    assert.throws(
        () => convertOne(pipeline, FIGURE_MD(TRIANGLE.slice(1)), null, 'geom/triangles.md'),
        /figure, chart or video problem[\s\S]*alt:/,
    );
});

test('§A2 a mark that names an unknown point SKIPS the file — a dropped mark is a wrong question', () => {
    assert.throws(
        () => convertOne(pipeline, FIGURE_MD([...TRIANGLE, 'ticks AX 1']), null, 'geom/triangles.md'),
        /figure, chart or video problem[\s\S]*"ticks AX 1"/,
    );
});

// ---- ```video (D64) through the node bundle --------------------------------
// The batch path is the only one that takes a clip (VP-10), and a problem skips
// the file in every run (VP-1).
const withVideo = (videoLines, fadedBlocks = 1) =>
    [
        '```meta', 'title: Decimals', 'course: Year 7', '```', '',
        '## Lesson {checkpoint}', '',
        '```video', 'title: Catch-up', 'url: https://youtu.be/abc123', ...videoLines, '```', '',
        '```worked', 'title: Example', 'Line up the points.', '```', '',
        ...Array.from({ length: fadedBlocks }, () => ['```faded', 'title: You', 'x = {{4}}', '```', '']).flat(),
    ].join('\n');

test('§A3 a ```video imports, is schema-valid, and reports the hash a dry run prints', () => {
    const out = convertOne(pipeline, withVideo(['pause: 1:00']), null, 'unit/a.md');
    assert.equal(out.videos.length, 1);
    assert.match(out.videos[0].hash, /^[0-9a-f]{8}$/);
    assert.equal(out.videos[0].stale, true);
    const again = convertOne(
        pipeline,
        withVideo([`recorded_against: ${out.videos[0].hash}`, 'pause: 1:00']),
        null,
        'unit/a.md',
    );
    assert.equal(again.videos[0].stale, false);
    const clip = again.document.sections
        .flatMap((s) => s.rows.flatMap((r) => r.columns.flatMap((c) => c.blocks)))
        .find((b) => b.type === 'video');
    assert.equal(clip.stale, false);
});

test('§A3 a ```video whose pauses do not match its faded blocks skips the file', () => {
    assert.throws(
        () => convertOne(pipeline, withVideo(['pause: 1:00'], 2), null, 'unit/a.md'),
        /figure, chart or video problem[\s\S]*1 pause, but 2 faded/,
    );
});

// ---- ```chart (Y7 charts, T12) through the node bundle ---------------------
// The chart fence parser reaches @activity/schema's zod-free chart-limits and
// nothing from graph-kit, so this is also the run that would die if it ever
// reached the barrel.

const CHART_MD = (body) =>
    ['```meta', 'title: Travel', 'course: Year 7', '```', '', 'Read the chart.', '', '```chart', ...body, '```'].join('\n');
const CHART = [
    'type: clustered',
    'title: How we get to school',
    'categories: Mon, Tue, Wed',
    'series: Walk = 12, 7, 15',
    'series: Bus = 4, 6, 3',
];

test('§A3 a ```chart imports as a chart block with its series, and the document is schema-valid', () => {
    const out = convertOne(pipeline, CHART_MD(CHART), null, 'stats/travel.md');
    const chart = out.document.sections
        .flatMap((s) => s.rows)
        .flatMap((r) => r.columns)
        .flatMap((c) => c.blocks)
        .find((b) => b.type === 'chart');
    assert.ok(chart, 'no chart block reached the document');
    assert.equal(chart.chart, 'clustered');
    assert.deepEqual(chart.categories, ['Mon', 'Tue', 'Wed']);
    assert.deepEqual(chart.series, [
        { name: 'Walk', values: [12, 7, 15] },
        { name: 'Bus', values: [4, 6, 3] },
    ]);
    assert.ok(pipeline.ActivityDocument.safeParse(out.document).success);
});

test('§A3 a series of the wrong length SKIPS the file — a dropped series is a wrong chart', () => {
    assert.throws(
        () => convertOne(pipeline, CHART_MD([...CHART, 'series: Car = 1, 2']), null, 'stats/travel.md'),
        /figure, chart or video problem[\s\S]*"series: Car = 1, 2"/,
    );
});

test('§A3 a chart with no title: SKIPS the file in a plain (non-strict) run', () => {
    assert.throws(
        () => convertOne(pipeline, CHART_MD(CHART.filter((l) => !l.startsWith('title:'))), null, 'stats/travel.md'),
        /figure, chart or video problem[\s\S]*title:/,
    );
});

const COLUMNS_MD = (...segments) =>
    ['```meta', 'title: Triangles', 'course: Year 7', '```', '', '```columns', ...segments.flatMap((seg, i) => (i ? ['---', ...seg] : seg)), '```'].join('\n');

test('§A2 a figure: column (T7b) reaches a schema-valid document beside its question', () => {
    const out = convertOne(pipeline, COLUMNS_MD(['figure:', ...TRIANGLE], ['By its sides, ABC is {{isosceles}}.']), null, 'geom/t.md');
    const row = out.document.sections.flatMap((s) => s.rows).find((r) => r.columns.length === 2);
    assert.ok(row, 'no two-column row');
    assert.equal(row.columns[0].blocks[0].type, 'graph_figure');
    assert.equal(row.columns[0].blocks[0].alt, 'Triangle ABC with AC and BC marked equal');
    assert.equal(row.columns[1].blocks[0].type, 'fill_in_blank');
    assert.ok(pipeline.ActivityDocument.safeParse(out.document).success);
});

test('§A2 figure columns: three per row imports; FIVE columns SKIPS the file (side-by-side figures)', () => {
    assert.ok(convertOne(pipeline, COLUMNS_MD(['figure: A', ...TRIANGLE], ['figure: B', ...TRIANGLE], ['Which one?']), null, 'geom/t.md'));
    assert.throws(
        () => convertOne(pipeline, COLUMNS_MD(['figure:', ...TRIANGLE], ['a'], ['b'], ['c'], ['d']), null, 'geom/t.md'),
        /figure, chart or video problem[\s\S]*at most 4 columns/,
    );
});

test('§A2 two figures with the same caption in one row SKIPS the file (curriculum C-50)', () => {
    assert.throws(
        () => convertOne(pipeline, COLUMNS_MD(['figure: A', ...TRIANGLE], ['figure: A', ...TRIANGLE]), null, 'geom/t.md'),
        /figure, chart or video problem[\s\S]*both captioned "A"/,
    );
});

// (The row that stood here pinned T7b's "exactly 2 columns" limit, lifted 2026-10-04.)

// =============================================================================
// §A3 — "would this update change anything?" (author ruling (b) + the agreed
// extension, curriculum B-46/C-44). The comparison is built from the SAME
// updatePayload the write uses, so every written field is compared (C-44).
// =============================================================================

const SCHEMA = pipeline.ActivityDocument;
const PATH = 'unit-3/factoring.md';
const fileAt = (sourcePath, key = null) => ({ sourcePath, key });
// A row whose stored content is exactly what an earlier run of SAMPLE wrote.
function storedRowFor(markdown, extra = {}) {
    const earlier = convertOne(pipeline, markdown, null, PATH);
    const p = updatePayload(fileAt(PATH), earlier);
    return {
        id: 'row-1',
        source_path: PATH,
        title: p.title,
        tags: p.tags,
        pedagogical_role: p.pedagogical_role,
        draft_content: p.draft_content,
        source_fingerprint: p.source_fingerprint,
        current_version_id: null,
        ...extra,
    };
}
const nowFields = (row) => ({
    draft_content: row.draft_content,
    title: row.title,
    tags: row.tags,
    pedagogical_role: row.pedagogical_role,
});

test('§A3 the same file converted twice is UNCHANGED despite freshly minted ids', () => {
    const a = convertOne(pipeline, SAMPLE, null, PATH);
    const b = convertOne(pipeline, SAMPLE, null, PATH);
    // The raw fingerprints differ — that is the measured trap (251 ids / 9 latex
    // on chain 1). The content key must not.
    assert.notEqual(fingerprintDocument(a.document), fingerprintDocument(b.document));
    assert.equal(
        contentKey(updatePayload(fileAt(PATH), a), SCHEMA),
        contentKey(updatePayload(fileAt(PATH), b), SCHEMA),
    );
});

test('§A3 a math-gap id inside LaTeX is renamed like any other minted id', () => {
    const md = '```meta\ntitle: Gaps\n```\n\nSolve: $\\frac{10}{5} = {{2}}$\n';
    const a = convertOne(pipeline, md, null, PATH);
    const b = convertOne(pipeline, md, null, PATH);
    assert.equal(
        contentKey(updatePayload(fileAt(PATH), a), SCHEMA),
        contentKey(updatePayload(fileAt(PATH), b), SCHEMA),
    );
});

test('§A3 one changed character makes it CHANGED', () => {
    const a = convertOne(pipeline, SAMPLE, null, PATH);
    const b = convertOne(pipeline, SAMPLE.replace('mitochondria', 'mitochondrion'), null, PATH);
    assert.notEqual(
        contentKey(updatePayload(fileAt(PATH), a), SCHEMA),
        contentKey(updatePayload(fileAt(PATH), b), SCHEMA),
    );
});

test('§A3 a SETTING-ONLY edit (calculator:) is CHANGED — never silently dropped (C-44)', () => {
    const base = SAMPLE.replace('```meta\n', '```meta\ncalculator: off\n');
    const edited = SAMPLE.replace('```meta\n', '```meta\ncalculator: scientific\n');
    const row = storedRowFor(base);
    const out = convertOne(pipeline, edited, row, PATH);
    const { full } = classifyUpdates([{ file: fileAt(PATH), row, converted: out, moved: false, adoptsKey: false }], () => null, SCHEMA);
    assert.equal(full.length, 1, 'a calculator-only edit must take the full update');
});

test('§A3 a GUIDE-only edit is CHANGED (the fence is file content like any other)', () => {
    const row = storedRowFor(GUIDED);
    const out = convertOne(pipeline, GUIDED.replace('wrapped', 'rewrapped'), row, PATH);
    const { full } = classifyUpdates([{ file: fileAt(PATH), row, converted: out, moved: false, adoptsKey: false }], () => null, SCHEMA);
    assert.equal(full.length, 1, 'a guide-only edit must take the full update');
});

test('§A3 a TITLE-only edit is CHANGED (a column outside the document)', () => {
    const row = storedRowFor(SAMPLE);
    const out = convertOne(pipeline, SAMPLE, { ...row, title: 'Something else' }, PATH);
    const { full } = classifyUpdates(
        [{ file: fileAt(PATH), row: { ...row, title: 'Something else' }, converted: out, moved: false, adoptsKey: false }],
        () => null,
        SCHEMA,
    );
    assert.equal(full.length, 1);
});

test('§A3 a stored document missing a schema DEFAULT compares equal (stored before the field existed)', () => {
    const row = storedRowFor(SAMPLE);
    const stored = structuredClone(row.draft_content);
    // Drop every defaulted boolean the current schema would re-add; jsonb also
    // loses key order — both must not register as a change.
    const strip = (n) => {
        if (Array.isArray(n)) return n.forEach(strip);
        if (n && typeof n === 'object') {
            // `skills` defaults to [] on every block (z.default) — a stored copy
            // without it is what a document written before the default reads like.
            if (Array.isArray(n.skills) && n.skills.length === 0) delete n.skills;
            Object.values(n).forEach(strip);
        }
    };
    strip(stored);
    assert.notEqual(canonicalJson(stored), canonicalJson(row.draft_content), 'the fixture must actually drop something');
    // jsonb does not keep key order: reverse every object's keys, deeply.
    const reverseKeys = (n) =>
        Array.isArray(n)
            ? n.map(reverseKeys)
            : n && typeof n === 'object'
              ? Object.fromEntries(Object.keys(n).reverse().map((k) => [k, reverseKeys(n[k])]))
              : n;
    const out = convertOne(pipeline, SAMPLE, row, PATH);
    assert.equal(
        contentKey(updatePayload(fileAt(PATH), out), SCHEMA),
        contentKey({ ...nowFields(row), draft_content: reverseKeys(stored) }, SCHEMA),
    );
});

test('§A3 classify: moved+unchanged → PATH ONLY; same path → UNCHANGED; adopting a key → PATH ONLY', () => {
    const row = storedRowFor(SAMPLE);
    const out = convertOne(pipeline, SAMPLE, row, PATH);
    const moved = { file: fileAt('801-x/' + PATH, 'act.x'), row, converted: out, moved: true, adoptsKey: false };
    const still = { file: fileAt(PATH, 'act.x'), row, converted: out, moved: false, adoptsKey: false };
    const adopt = { file: fileAt(PATH, 'act.x'), row, converted: out, moved: false, adoptsKey: true };
    const r = classifyUpdates([moved, still, adopt], () => null, SCHEMA);
    assert.deepEqual([r.pathOnly.length, r.unchanged.length, r.full.length], [2, 1, 0]);
    assert.equal(r.pathOnly[0], moved);
    assert.equal(r.unchanged[0], still);
});

// ER-3 (0066): primary_skill is IDENTITY. The first run after 0066 backfills
// every catalogue row that predates the column; that run must not put a draft
// on a single published activity.
const SKILLED = SAMPLE.replace('role: practice', 'role: practice\nskill: rate.unit-rate');

test('§A3 ER-3 a primary_skill BACKFILL on a published row is PATH ONLY and writes no draft', () => {
    const row = storedRowFor(SKILLED);
    const published = { ...row, draft_content: null, current_version_id: 'v-9', primary_skill: null };
    const out = convertOne(pipeline, SKILLED, published, PATH);
    assert.equal(out.primarySkill, 'rate.unit-rate', 'the fixture must carry a skill: line');
    const versions = new Map([['v-9', row.draft_content]]);
    const r = classifyUpdates(
        [{ file: fileAt(PATH, 'act.x'), row: published, converted: out, moved: false, adoptsKey: false }],
        (rw) => versions.get(rw.current_version_id) ?? null,
        SCHEMA,
    );
    assert.deepEqual([r.pathOnly.length, r.unchanged.length, r.full.length], [1, 0, 0]);
    // Bound to what is WRITTEN: identity only — no draft, no fingerprint, no clock.
    assert.deepEqual(pathOnlyPayload(fileAt(PATH, 'act.x'), out), {
        source_path: PATH,
        source_key: 'act.x',
        primary_skill: 'rate.unit-rate',
        consolidates_chain: null,
    });
});

test('§A3 ER-3 a row already holding its skill is UNCHANGED; a `skill:` edit alone is PATH ONLY', () => {
    const row = storedRowFor(SKILLED, { primary_skill: 'rate.unit-rate' });
    const out = convertOne(pipeline, SKILLED, row, PATH);
    const same = classifyUpdates([{ file: fileAt(PATH), row, converted: out, moved: false, adoptsKey: false }], () => null, SCHEMA);
    assert.equal(same.unchanged.length, 1, 'a re-run after the backfill writes nothing');
    const edited = SKILLED.replace('skill: rate.unit-rate', 'skill: rate.proportional-graph');
    const out2 = convertOne(pipeline, edited, row, PATH);
    const moved = classifyUpdates([{ file: fileAt(PATH), row, converted: out2, moved: false, adoptsKey: false }], () => null, SCHEMA);
    assert.equal(moved.pathOnly.length, 1, 'a skill edit is identity, never a draft');
    assert.equal(pathOnlyPayload(fileAt(PATH), out2).primary_skill, 'rate.proportional-graph');
});

test('§A3 ER-3 a CONTENT edit takes the full update and carries the skill with it', () => {
    const row = storedRowFor(SKILLED);
    const out = convertOne(pipeline, SKILLED.replace('mitochondria', 'mitochondrion'), row, PATH);
    const r = classifyUpdates([{ file: fileAt(PATH), row, converted: out, moved: false, adoptsKey: false }], () => null, SCHEMA);
    assert.equal(r.full.length, 1);
    assert.equal(updatePayload(fileAt(PATH), out).primary_skill, 'rate.unit-rate');
    // A file with no skill: writes NULL (an app-authored activity's value).
    assert.equal(updatePayload(fileAt(PATH), convertOne(pipeline, SAMPLE, null, PATH)).primary_skill, null);
});

// D71 (0066): a consolidation's chain id is IDENTITY, like primary_skill.
const CONSOLIDATION = SKILLED.replace('role: practice', 'role: practice\nchain_role: consolidation');
const CHAIN_PATH = '904-chain.algebra.manipulation/03-collect-or-multiply.md';

test('§A3 D71 consolidates_chain: a consolidation\'s folder chain; NULL for a part or outside a chain folder', () => {
    const cons = convertOne(pipeline, CONSOLIDATION, null, CHAIN_PATH);
    assert.equal(cons.chainRole, 'consolidation', 'the fixture must carry chain_role');
    assert.equal(updatePayload(fileAt(CHAIN_PATH), cons).consolidates_chain, 'chain.algebra.manipulation');
    assert.equal(consolidatesChainOf(fileAt(PATH), cons), null, 'unit-3/ is not a chain folder');
    const part = convertOne(pipeline, SKILLED, null, CHAIN_PATH);
    assert.equal(updatePayload(fileAt(CHAIN_PATH), part).consolidates_chain, null);
});

test('§A3 D71 a consolidates_chain BACKFILL is PATH ONLY; once held, UNCHANGED', () => {
    const base = storedRowFor(CONSOLIDATION, { primary_skill: 'rate.unit-rate' });
    const row = { ...base, source_path: CHAIN_PATH };
    const out = convertOne(pipeline, CONSOLIDATION, row, CHAIN_PATH);
    const entry = (r) => ({ file: fileAt(CHAIN_PATH), row: r, converted: out, moved: false, adoptsKey: false });
    const backfill = classifyUpdates([entry(row)], () => null, SCHEMA);
    assert.deepEqual([backfill.pathOnly.length, backfill.unchanged.length, backfill.full.length], [1, 0, 0]);
    assert.equal(pathOnlyPayload(fileAt(CHAIN_PATH), out).consolidates_chain, 'chain.algebra.manipulation');
    const held = classifyUpdates([entry({ ...row, consolidates_chain: 'chain.algebra.manipulation' })], () => null, SCHEMA);
    assert.equal(held.unchanged.length, 1, 'a re-run after the backfill writes nothing');
});

test('§A3 classify compares a PUBLISHED row (no draft) against its current version', () => {
    const row = storedRowFor(SAMPLE);
    const published = { ...row, draft_content: null, current_version_id: 'v-7' };
    const out = convertOne(pipeline, SAMPLE, published, PATH);
    const versions = new Map([['v-7', row.draft_content]]);
    const r = classifyUpdates(
        [{ file: fileAt('801-x/' + PATH), row: published, converted: out, moved: true, adoptsKey: false }],
        (rw) => versions.get(rw.current_version_id) ?? null,
        SCHEMA,
    );
    assert.equal(r.pathOnly.length, 1, 'the chain-1 rename case: path only, no draft written');
});

test('§A3 classify FAILS SAFE: no current content, or no stored fingerprint → full update', () => {
    const row = storedRowFor(SAMPLE);
    const out = convertOne(pipeline, SAMPLE, row, PATH);
    const noContent = { ...row, draft_content: null, current_version_id: null };
    const noFp = { ...row, source_fingerprint: null };
    const r = classifyUpdates(
        [
            { file: fileAt(PATH), row: noContent, converted: out, moved: true, adoptsKey: false },
            { file: fileAt(PATH), row: noFp, converted: out, moved: false, adoptsKey: false },
        ],
        () => null,
        SCHEMA,
    );
    assert.equal(r.full.length, 2);
});

// =============================================================================
// §B — merge authority (D5): never-clobber on create, file wins on update
// =============================================================================

test('§B a CREATE takes every field the fence carried', () => {
    const out = convertOne(pipeline, SAMPLE, null, 'unit-3/factoring.md');
    assert.equal(out.title, 'Factoring Quadratics');
    assert.equal(out.pedagogicalRole, 'practice');
    assert.deepEqual(out.changes, [], 'a create reports no field changes');
});

test('§B an UPDATE lets the FILE win, and names every field it changed', () => {
    // The row as it stands: renamed in the app, differently tagged, no role.
    const existing = {
        id: 'row-1',
        source_path: 'unit-3/factoring.md',
        title: 'Quadratics (old name)',
        tags: ['quadratics', 'hand-added'],
        pedagogical_role: null,
        draftMeta: { course: 'Geometry', unit: 'Unit 9' },
        draftCalculator: undefined,
    };

    const out = convertOne(pipeline, SAMPLE, existing, 'unit-3/factoring.md');

    // File authority: the fence's values, not the row's.
    assert.equal(out.title, 'Factoring Quadratics');
    assert.equal(out.document.meta.course, 'Algebra I');
    assert.equal(out.document.meta.unit, 'Unit 3');
    assert.equal(out.pedagogicalRole, 'practice');
    // Tags REPLACE on an update — 'hand-added' is gone because the file no
    // longer says it. That is the trade D5 made, and it is why the next
    // assertion matters more than this one.
    assert.deepEqual(out.tags, ['factoring', 'quadratics']);

    // Nothing silent: every overwrite is reportable.
    const fields = out.changes.map((c) => c.field).sort();
    assert.deepEqual(fields, ['course', 'role', 'tags', 'title', 'unit']);

    const titleChange = out.changes.find((c) => c.field === 'title');
    assert.equal(titleChange.from, 'Quadratics (old name)');
    assert.equal(titleChange.to, 'Factoring Quadratics');

    const tagChange = out.changes.find((c) => c.field === 'tags');
    assert.deepEqual(tagChange.added, ['factoring']);
    assert.deepEqual(tagChange.removed, ['hand-added']);
});

test('§B a fence key that is ABSENT leaves its field alone', () => {
    // A fence carrying only tags must not blank the title — the difference
    // between "the file says otherwise" and "the file says nothing".
    const md = ['```meta', 'tags: review', '```', '', 'Some prose.'].join('\n');
    const existing = {
        id: 'row-2',
        source_path: 'x.md',
        title: 'A name worth keeping',
        tags: [],
        pedagogical_role: 'lesson',
        draftMeta: { course: 'Algebra II', unit: 'Unit 1' },
        draftCalculator: undefined,
    };

    const out = convertOne(pipeline, md, existing, 'x.md');

    assert.equal(out.title, 'A name worth keeping');
    assert.equal(out.document.meta.course, 'Algebra II');
    assert.equal(out.document.meta.unit, 'Unit 1');
    assert.equal(out.pedagogicalRole, 'lesson');
    assert.deepEqual(
        out.changes.map((c) => c.field),
        ['tags'],
        'only tags should have changed',
    );
});

test('§B a PUBLISHED row reports NO change when the file already matches', () => {
    // THE ASSERTION THAT WOULD HAVE CAUGHT IT. `publish_activity` sets
    // draft_content = null, so a published activity has NO draftMeta — and the
    // preview used to fall through to DEFAULT_COURSE and diff the file against
    // a default, reporting a course/unit change on every published row on
    // every run, forever. The columns are the second source.
    const existing = {
        id: 'row-published',
        source_path: 'unit-3/factoring.md',
        title: 'Factoring Quadratics',
        tags: ['factoring', 'quadratics'],
        pedagogical_role: 'practice',
        // Publish-truth columns, stamped by publish_activity from the snapshot.
        course: 'Algebra I',
        unit: 'Unit 3',
        // The draft is GONE — that is what publishing does, and it is the
        // whole mechanism behind the phantom change.
        draftMeta: undefined,
        draftCalculator: undefined,
    };

    const out = convertOne(pipeline, SAMPLE, existing, 'unit-3/factoring.md');

    assert.deepEqual(
        out.changes,
        [],
        'a published row whose file matches must report NO changes',
    );
    // And the merge used the columns rather than the default, which is the
    // half that was a DATA bug rather than a cosmetic one.
    assert.equal(out.document.meta.course, 'Algebra I');
    assert.equal(out.document.meta.unit, 'Unit 3');
});

test('§B a published row whose fence omits course keeps the COLUMN, not the default', () => {
    // The serious half. Before the column fallback, a published Year 8
    // activity re-imported from a file with no `course:` line had
    // DEFAULT_COURSE ("Algebra II") written into its rebuilt draft — and the
    // next publish would stamp that into the column.
    const md = [
        '```meta',
        'title: Rates',
        '```',
        '',
        '# Rates',
        '',
        'Some prose.',
    ].join('\n');
    const existing = {
        id: 'row-y8',
        source_path: 'unit-3/rates.md',
        title: 'Rates',
        tags: [],
        pedagogical_role: null,
        course: 'Year 8 Mathematics',
        unit: 'Rates and Proportional Relationships',
        draftMeta: undefined,
        draftCalculator: undefined,
    };

    const out = convertOne(pipeline, md, existing, 'unit-3/rates.md');

    assert.equal(out.document.meta.course, 'Year 8 Mathematics');
    assert.equal(out.document.meta.unit, 'Rates and Proportional Relationships');
    assert.deepEqual(out.changes, []);
});

// The mirror image, and it is NOT the same bug: an UNPUBLISHED row keeps its
// draft, so the draft is still the right source and the column may legitimately
// disagree with it. Pinned so the fix above cannot be "simplified" into always
// preferring the column.
test('§B an UNPUBLISHED row still reads its DRAFT, not the column', () => {
    const existing = {
        id: 'row-draft',
        source_path: 'unit-3/factoring.md',
        title: 'Factoring Quadratics',
        tags: ['factoring', 'quadratics'],
        pedagogical_role: 'practice',
        // A stale column from an older publish...
        course: 'Geometry',
        unit: 'Unit 9',
        // ...and a live draft, which is what the editor would open.
        draftMeta: { course: 'Algebra I', unit: 'Unit 3' },
        draftCalculator: undefined,
    };

    const out = convertOne(pipeline, SAMPLE, existing, 'unit-3/factoring.md');

    assert.deepEqual(
        out.changes,
        [],
        'the draft matches the file, so nothing changed',
    );
});

test('§B an UPDATE preserves document settings no fence key describes', () => {
    // The "save path is where fields die silently" trap, aimed at this script:
    // a re-run must not delete print/typography settings the author configured
    // in the drawer, just because the .md file has never heard of them.
    const existing = {
        id: 'row-3',
        source_path: 'x.md',
        title: 'T',
        tags: [],
        pedagogical_role: null,
        draftMeta: {
            course: 'Algebra II',
            // Real, non-default values on both scaffolds. (Both objects are
            // schema-normalized, so the assertions below read the FIELDS rather
            // than comparing whole objects — the defaults ride along and are
            // not the point.)
            print: { columns: 2, workSpace: 3 },
            typography: { font: 'lexend', fontSize: 20 },
        },
        draftCalculator: undefined,
    };

    const out = convertOne(pipeline, SAMPLE, existing, 'unit-3/factoring.md');

    assert.equal(
        out.document.meta.print?.columns,
        2,
        'print columns were dropped on re-import',
    );
    assert.equal(
        out.document.meta.print?.workSpace,
        3,
        'print workSpace was dropped on re-import',
    );
    assert.equal(
        out.document.meta.typography?.font,
        'lexend',
        'typography font was dropped on re-import',
    );
    assert.equal(
        out.document.meta.typography?.fontSize,
        20,
        'typography fontSize was dropped on re-import',
    );
});

test('§B a title-less file takes its name from the FILENAME, not the placeholder', () => {
    // Without this, every title-less file in a 150-file catalogue lands as
    // "Untitled activity" — 150 identical names and a slug ladder of
    // untitled-activity-2, -3, -4 …, each needing a hand rename. That is the
    // exact cost the fence's `title` key exists to remove, so the importer
    // must not reintroduce it for files that simply forgot the key.
    const md = 'Just some prose, no fence at all.';

    const out = convertOne(pipeline, md, null, 'unit-3/factoring-quadratics.md');

    assert.equal(out.title, 'Factoring Quadratics');
});

test('§B the fence still beats the filename when it carries a title', () => {
    const out = convertOne(pipeline, SAMPLE, null, 'unit-3/some-file-name.md');
    assert.equal(out.title, 'Factoring Quadratics');
});

test('§B an UPDATE with no fence title keeps the ROW title, not the filename', () => {
    // The other half: re-deriving from the filename on update would rename an
    // activity the moment someone deleted the title key from its fence.
    const existing = {
        id: 'row-4',
        source_path: 'unit-3/factoring-quadratics.md',
        title: 'A name the author chose',
        tags: [],
        pedagogical_role: null,
        draftMeta: { course: 'Algebra II' },
        draftCalculator: undefined,
    };

    const out = convertOne(
        pipeline,
        'Just some prose.',
        existing,
        'unit-3/factoring-quadratics.md',
    );

    assert.equal(out.title, 'A name the author chose');
    assert.deepEqual(out.changes, []);
});

test('§B titleFromPath humanises a path', () => {
    assert.equal(titleFromPath('a/b/factoring-quadratics.md'), 'Factoring Quadratics');
    assert.equal(titleFromPath('warm_up.md'), 'Warm Up');
    assert.equal(titleFromPath('01-intro.md'), '01 Intro');
    // Already-cased text keeps its own shape rather than being normalised.
    assert.equal(titleFromPath('Factoring QUADRATICS.md'), 'Factoring QUADRATICS');
    assert.equal(titleFromPath('.md'), null);
});

test('§B a nested meta key (work:) reaches the document, print defaults intact', () => {
    // REGRESSION, and the bug is worth naming because the class is subtle.
    // blankTarget() used to hand-roll the schema's meta defaults and simply
    // omitted `print`. Zod papered over it forever (PrintConfig is
    // `.default({})`, so the WRITTEN document always looked right) — until
    // applyImportedMeta learned to read a NESTED field, at which point the
    // first `work:` fence crashed on `meta.print.workSpace`.
    //
    // The fix was to build the target from createEmptyDocument rather than a
    // literal. This row pins the outcome: the fence's value lands, and every
    // OTHER print default survives beside it.
    const md = [
        '```meta',
        'title: Rates',
        'work: 3 lines',
        '```',
        '',
        'A 2 kg bag costs $7. Five kilos costs {{17.50}}.',
    ].join('\n');

    const out = convertOne(pipeline, md, null, 'unit-3/rates.md');

    assert.equal(out.document.meta.print.workSpace, 6, '3 lines should be 6rem');
    assert.equal(out.document.meta.print.paperSize, 'letter');
    assert.equal(out.document.meta.print.margin, 0.5);
    assert.ok(
        out.document.meta.print.header,
        'the print header object was dropped — a hand-rolled meta literal is back',
    );
});

// =============================================================================
// §C — identity planning (D1/D2)
// =============================================================================

test('§C planIdentity splits creates, updates and orphans', () => {
    const files = [
        { sourcePath: 'a.md' },
        { sourcePath: 'unit-3/b.md' },
        { sourcePath: 'new.md' },
    ];
    const existing = [
        { id: '1', source_path: 'a.md', title: 'A' },
        { id: '2', source_path: 'unit-3/b.md', title: 'B' },
        { id: '3', source_path: 'gone.md', title: 'Gone' },
    ];

    const { creates, updates, orphans } = planIdentity(files, existing);

    assert.deepEqual(creates.map((c) => c.file.sourcePath), ['new.md']);
    assert.deepEqual(updates.map((u) => u.file.sourcePath), ['a.md', 'unit-3/b.md']);
    assert.deepEqual(orphans.map((o) => o.source_path), ['gone.md']);
});

test('§C a hand-authored activity is invisible in BOTH directions', () => {
    // The property that makes the whole scheme safe to run against a database
    // full of activities the author made in the app: a NULL source_path row is
    // never updated by a file and never reported as an orphan. If this ever
    // goes red, the importer has gained the power to overwrite work it did not
    // create — which is exactly the failure that ruled out keying on `slug`.
    const existing = [
        { id: '1', source_path: null, title: 'Made by hand' },
        { id: '2', source_path: undefined, title: 'Also by hand' },
    ];

    const { creates, updates, orphans } = planIdentity(
        [{ sourcePath: 'made-by-hand.md' }],
        existing,
    );

    assert.equal(updates.length, 0, 'a NULL source_path row was matched to a file');
    assert.equal(orphans.length, 0, 'a NULL source_path row was reported as an orphan');
    assert.deepEqual(creates.map((c) => c.file.sourcePath), ['made-by-hand.md']);
});

test('§C findMarkdownFiles yields sorted POSIX-relative paths and skips dotdirs', async () => {
    const root = await mkdtemp(join(tmpdir(), 'batch-import-'));
    try {
        await mkdir(join(root, 'unit-3'), { recursive: true });
        await mkdir(join(root, '.git'), { recursive: true });
        await writeFile(join(root, 'unit-3', 'b.md'), '# b');
        await writeFile(join(root, 'a.md'), '# a');
        await writeFile(join(root, 'notes.txt'), 'ignored');
        await writeFile(join(root, '.git', 'HEAD.md'), '# not this');

        const files = await findMarkdownFiles(root);

        assert.deepEqual(files.map((f) => f.sourcePath), ['a.md', 'unit-3/b.md']);
    } finally {
        // P7: the run owns its residue end to end.
        await rm(root, { recursive: true, force: true });
    }
});

// =============================================================================
// §F — argument parsing
// =============================================================================

test('§F a bare `--` is ignored, because pnpm forwards it', () => {
    // Documented as `pnpm import:batch -- <folder>` on day one, which fails:
    // pnpm passes the separator THROUGH rather than consuming it, so '--'
    // arrived where the folder should be and the run died with "unknown flag".
    // Both spellings work now — the docs lead with the bare form, and the
    // separator every habit types is tolerated.
    const withSep = parseArgs(['--', '/tmp/cat', '--owner', 'me@example.com']);
    const without = parseArgs(['/tmp/cat', '--owner', 'me@example.com']);

    assert.equal(withSep.folder, '/tmp/cat');
    assert.equal(without.folder, '/tmp/cat');
    assert.deepEqual(withSep, without);
});

test('§F a publishable key is refused before any work happens', () => {
    // The dangerous mistake, and the reason it is checked UP FRONT rather than
    // left to the request: a publishable/anon key does not fail like a bad
    // password, it makes the database look EMPTY. RLS hides every row, so the
    // planner would conclude all 150 activities are CREATES and report
    // something untrue before it reported anything wrong.
    assert.throws(
        () => rejectUnusableKey('sb_publishable_abc123'),
        /PUBLISHABLE key/,
    );
});

test('§F an anon JWT is refused by its own payload', () => {
    const jwt = (role) =>
        [
            Buffer.from(JSON.stringify({ alg: 'HS256' })).toString('base64url'),
            Buffer.from(JSON.stringify({ role })).toString('base64url'),
            'sig',
        ].join('.');

    assert.throws(() => rejectUnusableKey(jwt('anon')), /ANON key/);
    // …and the one that CAN do the job passes untouched, so the guard is not
    // just "reject everything that looks unfamiliar".
    assert.doesNotThrow(() => rejectUnusableKey(jwt('service_role')));
    assert.doesNotThrow(() => rejectUnusableKey('sb_secret_abc123'));
});

test('§F --dry-run and --owner=x parse in either position', () => {
    const a = parseArgs(['--dry-run', '/tmp/cat', '--owner=me@example.com']);
    assert.equal(a.folder, '/tmp/cat');
    assert.equal(a.owner, 'me@example.com');
    assert.equal(a.dryRun, true);
});

test('§F an unknown flag still fails loudly', () => {
    // The separator became forgiving; a typo'd flag must NOT — silently
    // ignoring --dryrun would write to the live database on a run the author
    // believed was a rehearsal.
    assert.throws(() => parseArgs(['/tmp/cat', '--dryrun']), /unknown flag/);
});

// =============================================================================
// §E — credential handling (both Supabase key generations)
// =============================================================================

test('§E a NEW secret key is sent on apikey ONLY, never Authorization', async () => {
    // Supabase issues two key generations from one dashboard page and they are
    // sent differently. The new `sb_secret_…` keys are NOT JWTs, so putting one
    // in `Authorization: Bearer` makes the platform try to parse it as a JWT
    // and reject the request — which surfaces as a 401 that reads like a bad
    // credential rather than a mis-sent one. The docs call this out precisely
    // because "many Supabase clients do by default"; this script did too, until
    // 2026-08-21.
    const seen = [];
    const realFetch = globalThis.fetch;
    globalThis.fetch = async (url, init = {}) => {
        seen.push({ url: String(url), headers: init.headers ?? {} });
        return new Response(JSON.stringify([]), {
            status: 200,
            headers: { 'content-type': 'application/json' },
        });
    };
    try {
        const db = makeDb('https://stub.example.com', 'sb_secret_abc123');
        await db.existingFor('owner-1');
    } finally {
        globalThis.fetch = realFetch;
    }

    assert.equal(seen.length, 1);
    assert.equal(seen[0].headers.apikey, 'sb_secret_abc123');
    assert.equal(
        seen[0].headers.Authorization,
        undefined,
        'a non-JWT key must not ride in Authorization — the platform rejects it',
    );
});

test('§E a LEGACY service_role JWT still gets both headers', async () => {
    // The other generation, unchanged. Existing setups must keep working.
    const seen = [];
    const realFetch = globalThis.fetch;
    globalThis.fetch = async (url, init = {}) => {
        seen.push(init.headers ?? {});
        return new Response(JSON.stringify([]), {
            status: 200,
            headers: { 'content-type': 'application/json' },
        });
    };
    try {
        const db = makeDb('https://stub.example.com', 'eyJhbGciOi.payload.sig');
        await db.existingFor('owner-1');
    } finally {
        globalThis.fetch = realFetch;
    }

    assert.equal(seen[0].apikey, 'eyJhbGciOi.payload.sig');
    assert.equal(seen[0].Authorization, 'Bearer eyJhbGciOi.payload.sig');
});

// =============================================================================
// §D — the change report renders
// =============================================================================

test('§D describeChanges renders field moves and tag deltas', () => {
    const lines = describeChanges([
        { field: 'title', from: 'Old', to: 'New' },
        { field: 'unit', from: undefined, to: 'Unit 3' },
        { field: 'tags', added: ['a'], removed: ['b'] },
    ]);

    assert.match(lines[0], /title.*“Old”.*→.*“New”/);
    assert.match(lines[1], /unit.*<unset>.*→.*“Unit 3”/);
    assert.equal(lines[2], 'tags   +a  -b');
});

// =============================================================================
// §G — the drift guard (D7.4, migration 0039)
// -----------------------------------------------------------------------------
// "THE FILE WINS" is the importer's headline property and its sharpest edge: an
// activity edited in the app after import is silently clobbered by the next
// run. Before this, the only thing preventing that was a sentence in a design
// doc. These bind the mechanism that replaced the sentence.
//
// The subtle one is §G's first test. The fingerprint compares a document we
// serialized here against the same document after a round trip through `jsonb`,
// which does NOT preserve key order — so a naive JSON.stringify hash would
// report drift on every row of every run, and the guard would be switched off
// within a day of shipping.
// =============================================================================

test('§G the fingerprint survives jsonb key reordering', () => {
    const written = { meta: { title: 'A', course: 'B' }, sections: [{ id: 'x' }] };
    // What jsonb hands back: same value, different key order.
    const readBack = { sections: [{ id: 'x' }], meta: { course: 'B', title: 'A' } };
    assert.equal(canonicalJson(written), canonicalJson(readBack));
    assert.equal(fingerprintDocument(written), fingerprintDocument(readBack));
});

test('§G the fingerprint changes when the content actually changes', () => {
    const a = { meta: { title: 'A' } };
    const b = { meta: { title: 'B' } };
    assert.notEqual(fingerprintDocument(a), fingerprintDocument(b));
});

test('§G an absent draft has no fingerprint (never a hash of "null")', () => {
    assert.equal(fingerprintDocument(null), null);
    assert.equal(fingerprintDocument(undefined), null);
});

test('§G an untouched draft is updatable; an app-edited one is REFUSED', () => {
    const doc = { meta: { title: 'Factoring' }, sections: [] };
    const untouched = {
        file: { sourcePath: 'a.md' },
        row: { draft_content: doc, source_fingerprint: fingerprintDocument(doc) },
    };
    const edited = {
        file: { sourcePath: 'b.md' },
        // The author fixed a typo in the app: the stored fingerprint is now of
        // a draft that no longer exists.
        row: {
            draft_content: { meta: { title: 'Factoring Quadratics' }, sections: [] },
            source_fingerprint: fingerprintDocument(doc),
        },
    };

    const { safe, drifted } = splitDriftedUpdates([untouched, edited]);
    assert.deepEqual(
        safe.map((e) => e.file.sourcePath),
        ['a.md'],
    );
    assert.deepEqual(
        drifted.map((e) => e.file.sourcePath),
        ['b.md'],
    );
});

test('§G --force overwrites a drifted row, deliberately', () => {
    const doc = { meta: { title: 'X' } };
    const edited = {
        file: { sourcePath: 'b.md' },
        row: { draft_content: { meta: { title: 'Y' } }, source_fingerprint: fingerprintDocument(doc) },
    };
    const { safe, drifted } = splitDriftedUpdates([edited], { force: true });
    assert.equal(drifted.length, 0);
    assert.equal(safe.length, 1);
});

test('§G a row with NO recorded fingerprint is allowed — the guard self-arms', () => {
    // Every row imported before 0039 is in this state. Refusing them would
    // block a catalogue that predates the guard; allowing them (and writing a
    // fingerprint on this run) arms it without a backfill.
    const { safe, drifted } = splitDriftedUpdates([
        {
            file: { sourcePath: 'legacy.md' },
            row: { draft_content: { meta: { title: 'Legacy' } }, source_fingerprint: null },
        },
    ]);
    assert.equal(drifted.length, 0);
    assert.equal(safe.length, 1);
});

test('§G --force parses in either position', () => {
    assert.equal(parseArgs(['folder', '--owner', 'a@b.c', '--force']).force, true);
    // External prerequisites (2026-11-12): labels only, both spellings.
    assert.equal(parseArgs(['folder', '--owner', 'a@b.c', '--external-prereq-registry', 'x.txt']).externalPrereqRegistry, 'x.txt');
    assert.equal(parseArgs(['folder', '--owner', 'a@b.c', '--external-prereq-registry=y.txt']).externalPrereqRegistry, 'y.txt');
    assert.equal(parseArgs(['--force', 'folder', '--owner=a@b.c']).force, true);
    assert.equal(parseArgs(['folder', '--owner', 'a@b.c']).force, false);
});

// =============================================================================
// §H — the stale-publication report (T4, amended at build 2026-08-21)
// -----------------------------------------------------------------------------
// The importer writes DRAFTS, so an already-published activity keeps serving its
// old snapshot after an upgrade import. This report is what turns "audit 150
// activities" into "republish these three".
//
// The load-bearing test is the FIRST one. Block ids are re-minted on every
// import (CLAUDE.md: never diff serialized ActivityDocuments), so a naive
// comparison reports EVERY published activity stale, every run — a report that
// cries wolf is a report nobody reads, and it would send the author republishing
// a whole catalogue for nothing.
// =============================================================================

import { chunk, contentSignature, planRepublish } from '../stale-publications.mjs';

const repoRoot = dirname(dirname(dirname(fileURLToPath(import.meta.url))));

const doc = (title, extra = {}) => ({
    schemaVersion: 2,
    meta: { title },
    sections: [
        {
            id: 'sec-1',
            rows: [
                {
                    id: 'row-1',
                    columns: [
                        {
                            id: 'col-1',
                            blocks: [
                                {
                                    id: 'blk-1',
                                    type: 'table',
                                    rows: [
                                        {
                                            id: 'r1',
                                            cells: [
                                                {
                                                    id: 'c1',
                                                    content: [
                                                        { type: 'text', text: 'kg', marks: [] },
                                                    ],
                                                },
                                            ],
                                        },
                                    ],
                                    ...extra,
                                },
                            ],
                        },
                    ],
                },
            ],
        },
    ],
});

test('§H re-minted ids do NOT make a publication look stale', () => {
    const published = doc('Rates');
    // The same document after a re-import: every structural id is different.
    const reimported = JSON.parse(JSON.stringify(published));
    reimported.sections[0].id = 'sec-9';
    reimported.sections[0].rows[0].id = 'row-9';
    reimported.sections[0].rows[0].columns[0].id = 'col-9';
    reimported.sections[0].rows[0].columns[0].blocks[0].id = 'blk-9';
    reimported.sections[0].rows[0].columns[0].blocks[0].rows[0].id = 'r9';
    reimported.sections[0].rows[0].columns[0].blocks[0].rows[0].cells[0].id = 'c9';

    assert.equal(contentSignature(published), contentSignature(reimported));
});

test('§H a real content change DOES', () => {
    assert.notEqual(contentSignature(doc('Rates')), contentSignature(doc('Ratios')));
});

test('§H a BLANK id is not stripped — it is the response key', () => {
    const withBlank = (blankId) =>
        doc('Rates', {
            rows: [
                {
                    id: 'r1',
                    cells: [
                        { id: 'c1', content: [{ type: 'blank', id: blankId, answer: '9' }] },
                    ],
                },
            ],
        });
    // Two documents identical except for which gap a student's answers attach
    // to are NOT the same publication.
    assert.notEqual(
        contentSignature(withBlank('b-1')),
        contentSignature(withBlank('b-2')),
    );
});

test('§H the plan names exactly the published-and-changed rows', () => {
    const rows = [
        {
            source_path: 'stale.md',
            status: 'published',
            published_content: doc('Old title'),
            draft_content: doc('New title'),
        },
        {
            source_path: 'current.md',
            status: 'published',
            published_content: doc('Same'),
            draft_content: doc('Same'),
        },
        {
            source_path: 'draft-only.md',
            status: 'draft',
            published_content: null,
            draft_content: doc('Never published'),
        },
        // A hand-authored activity: no source_path, so not the importer's to
        // chase in either direction — the same rule planIdentity follows.
        {
            source_path: null,
            status: 'published',
            published_content: doc('Old'),
            draft_content: doc('Newer'),
        },
    ];

    const { stale, current, unpublished } = planRepublish(rows);
    assert.deepEqual(stale.map((r) => r.source_path), ['stale.md']);
    assert.deepEqual(current.map((r) => r.source_path), ['current.md']);
    assert.deepEqual(unpublished.map((r) => r.source_path), ['draft-only.md']);
});

test('§H a published row with no snapshot is reported as unpublished, not stale', () => {
    const { stale, unpublished } = planRepublish([
        {
            source_path: 'weird.md',
            status: 'published',
            published_content: null,
            draft_content: doc('X'),
        },
    ]);
    assert.equal(stale.length, 0);
    assert.equal(unpublished.length, 1);
});

test('§H the report script actually RUNS — its main guard fires', () => {
    // THE BUG THIS EXISTS FOR: the guard was `import.meta.url ===
    // \`file://${process.argv[1]}\``, and this repo's path contains a space, so
    // the unencoded left side never equalled the percent-encoded right side.
    // main() never ran, the script exited 0, and it printed NOTHING — which
    // reads exactly like "no stale publications" to whoever ran it.
    //
    // So this does not test the expression; it RUNS the script and demands it
    // speak. Invoked with no --owner, so it takes the usage path and needs no
    // credentials and no network.
    const script = join(repoRoot, 'scripts/stale-publications.mjs');
    const result = spawnSync(process.execPath, [script], { encoding: 'utf8' });
    assert.equal(result.status, 2, 'expected the usage exit code');
    assert.match(result.stderr, /Missing --owner/);
});

test('§H chunk batches the version-id lookup', () => {
    // `id=in.(…)` rides in the URL; a 150-activity catalogue is ~5.5 KB of
    // uuids, close enough to the usual 8 KB request-line ceiling that batching
    // is cheaper than finding out.
    assert.deepEqual(chunk([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);
    assert.deepEqual(chunk([], 50), []);
    assert.equal(chunk(Array.from({ length: 150 }, (_, i) => i), 50).length, 3);
});

test('§H a published activity with NO draft is up to date, not stale', () => {
    // publish_activity ends with `draft_content = null` (0037), so this is what
    // a fully published activity looks like at rest. A naive signature compare
    // signs null as "null", finds it different from the snapshot, and reports
    // the whole published catalogue as needing republishing — which is how a
    // report becomes noise. Caught against the live corpus, where the pilot's
    // one published activity is exactly this shape.
    const { stale, current } = planRepublish([
        {
            source_path: 'published-clean.md',
            status: 'published',
            published_content: doc('Rates'),
            draft_content: null,
        },
    ]);
    assert.equal(stale.length, 0);
    assert.deepEqual(current.map((r) => r.source_path), ['published-clean.md']);
});

test('§H a draft that merely re-saved the SAME content is not stale either', () => {
    // An editor session can autosave a draft identical to what is published.
    // Having a draft is the signal; differing from the snapshot is the test.
    const { stale, current } = planRepublish([
        {
            source_path: 'reopened.md',
            status: 'published',
            published_content: doc('Rates'),
            draft_content: doc('Rates'),
        },
    ]);
    assert.equal(stale.length, 0);
    assert.equal(current.length, 1);
});

test('§H a draft that CHANGED is stale — the case the report exists for', () => {
    const { stale } = planRepublish([
        {
            source_path: 'upgraded.md',
            status: 'published',
            published_content: doc('Rates'),
            draft_content: doc('Rates with a table'),
        },
    ]);
    assert.deepEqual(stale.map((r) => r.source_path), ['upgraded.md']);
});

// =============================================================================
// §I — misconception bindings: the manifest, the registry, the dead ones
// -----------------------------------------------------------------------------
// Every one of these rows is bound to the CONVERTED DOCUMENT, not to the
// markdown and not to a declaration. That is the point: a binding's whole
// failure mode is silence — the file parses, the row writes, the activity
// renders, and the only thing wrong is that a sensor never fires. The three
// authoring sites are read out of a real conversion here for the same reason §A
// bundles the pipeline: a test that trusted the parser's own account of what it
// produced would go on passing after serialize dropped the field.
//
// (It really does drop one: the id-ONLY blank form documented in
// markdown-import-format.md — `{{12 | !21 :: mis.x}}` with no feedback prose —
// is discarded by sanitizeMistakeFeedback, which throws away any entry whose
// feedback is empty and takes the binding with it. That is a serialize bug, not
// a manifest one, so it is not pinned here; the row below uses the two-segment
// form deliberately.)
// =============================================================================

const BINDINGS_MD = [
    '# Rates',
    '',
    'Cost per kg: {{=3.50 | !7 :: You used the total. :: mis.roc.uses-endpoint-value}}',
    '',
    'Reversed: {{12 | !21 :: Digits swapped. :: mis.place-value.digit-reversal}}',
    '',
    '```mc',
    'prompt: Which is the unit rate?',
    '( ) $4 per kg :: Check what you divided by. :: mis.roc.uses-endpoint-value',
    '(x) $3.50 per kg',
    '( ) $14 per kg :: That is the total. :: mis.roc.total-not-rate',
    '```',
].join('\n');

test('§I every authoring site reaches the manifest, named by where it sits', () => {
    const { document } = convertOne(pipeline, BINDINGS_MD, null, 'unit-3/rates.md');
    const { bindings } = collectBindings(document);

    assert.deepEqual(
        bindings.map((b) => `${b.id} @ ${b.where}`),
        [
            'mis.roc.uses-endpoint-value @ fill_in_blank #1, blank #1',
            'mis.place-value.digit-reversal @ fill_in_blank #2, blank #1',
            'mis.roc.uses-endpoint-value @ multiple_choice #1, choice A',
            'mis.roc.total-not-rate @ multiple_choice #1, choice C',
        ],
    );
});

test('§I a binding NESTED inside a fence is found too', () => {
    // The walk is generic precisely so that the containers it has never heard
    // of still work. A faded worked example holds blanks several levels down,
    // and an enumerated walk would have missed every one of them.
    const md = [
        '# Practice',
        '',
        '```faded',
        'title: Guided',
        'A 3 m ribbon costs $4.50.',
        'Per metre: {{=1.50 | !4.50 :: You copied the total. :: mis.roc.total-not-rate}}',
        '```',
    ].join('\n');

    const { document } = convertOne(pipeline, md, null, 'x.md');
    const { bindings } = collectBindings(document);

    assert.deepEqual(bindings.map((b) => b.id), ['mis.roc.total-not-rate']);
    // Labelled by the INNERMOST container the blank actually sits in (the
    // fence nests a fill_in_blank of its own), which is the useful half of the
    // address — ordinals are per type across the whole document, so it is
    // unambiguous either way.
    assert.match(bindings[0].where, /fill_in_blank #\d+, blank #1/);
    // And the fence really did nest it, rather than the fence being ignored:
    // a walk that only visited top-level blocks would have found nothing.
    assert.match(
        JSON.stringify(document),
        /"type":"faded_worked_example"/,
        'the fixture no longer nests the blank — the test proves nothing',
    );
});

test('§I the id pattern is a COPY, and the copy has not drifted', () => {
    // The script cannot import the .ts source of truth, so it duplicates the
    // regex. A duplicate nobody compares is a duplicate that diverges, and this
    // one diverging would mean the two halves of the same feature disagree
    // about what an id is: the importer would bind a token the manifest calls
    // suspect, or the reverse.
    const source = readFileSync(
        join(repoRoot, 'packages/app/src/lib/misconceptionBinding.ts'),
        'utf8',
    );
    const match = /^const VALID_ID = (\/.*\/);$/m.exec(source);
    assert.ok(match, 'VALID_ID is no longer a single-line regex literal there');
    assert.equal(
        `/${MISCONCEPTION_ID.source}/`,
        match[1],
        'scripts/batch-import.mjs MISCONCEPTION_ID has drifted from misconceptionBinding.ts',
    );
});

// ---- dead bindings ----------------------------------------------------------

test('§I a mistake that IS the answer can never fire', () => {
    const blank = { answer: '12', acceptableAnswers: [] };
    assert.match(canNeverFire(blank, '12'), /scores correct/);
    assert.equal(canNeverFire(blank, '21'), null);
});

test('§I an acceptable answer shadows a mistake too', () => {
    const blank = { answer: 'yes', acceptableAnswers: ['y', 'Yes'] };
    assert.match(canNeverFire(blank, 'Yes'), /scores correct/);
    assert.equal(canNeverFire(blank, 'no'), null);
});

test('§I on a NUMERIC blank the comparison is numeric, not textual', () => {
    // The case the whole check exists for: `!0.5` against an answer of `1/2`
    // looks like a different string and is the same number, so the mistake is
    // unreachable and the data would report the misconception as never made.
    const blank = { answer: '1/2', acceptableAnswers: [], answerType: 'numeric' };
    assert.match(canNeverFire(blank, '0.5'), /numerically equal/);
    assert.match(canNeverFire(blank, '.50'), /numerically equal/);
    assert.equal(canNeverFire(blank, '2'), null);
});

test('§I a numeric blank’s tolerance widens what can never fire', () => {
    const blank = {
        answer: '3.5',
        acceptableAnswers: [],
        answerType: 'numeric',
        tolerance: 0.1,
    };
    assert.match(canNeverFire(blank, '3.55'), /numerically equal/);
    assert.equal(canNeverFire(blank, '3.7'), null);
});

test('§I a case-only difference is NOT dead — scoring is case-sensitive', () => {
    // Scoring compares case-sensitively; mistake matching is the looser,
    // case-INSENSITIVE side. So `!Cat` against an answer of `cat` really does
    // fire, and reporting it dead would send an author to delete a live sensor.
    assert.equal(canNeverFire({ answer: 'cat', acceptableAnswers: [] }, 'Cat'), null);
});

test('§I a math blank is left alone — its equivalence needs the kit', () => {
    // 2a and a+a are the same answer to a math blank and this file has no way
    // to know it. Guessing would produce false "can never fire" reports, which
    // under --strict fail a run for no reason.
    const blank = { answer: '2a', acceptableAnswers: [], answerType: 'math' };
    assert.equal(canNeverFire(blank, 'a+a'), null);
});

test('§I a dead binding is reported through the whole path, named', () => {
    const md = 'Cost: {{=3.50 | !3.5 :: Same number. :: mis.roc.uses-endpoint-value}}';
    const collected = collectBindings(
        convertOne(pipeline, `# H\n\n${md}`, null, 'dead.md').document,
    );
    assert.equal(collected.dead.length, 1);

    const warnings = bindingWarningsFor('dead.md', collected, null);
    assert.equal(warnings.length, 1);
    assert.match(warnings[0], /^dead\.md: /);
    assert.match(warnings[0], /can NEVER FIRE/);
    assert.match(warnings[0], /mis\.roc\.uses-endpoint-value/);
});

test('§I a dead mistake with NO binding is reported too', () => {
    // Same defect, one `::` earlier in its life. Under --strict it fails the
    // run, so it is pinned rather than left to a reader's assumption.
    const md = 'Answer: {{12 | !12 :: You wrote the right answer.}}';
    const collected = collectBindings(
        convertOne(pipeline, `# H\n\n${md}`, null, 'unbound.md').document,
    );
    assert.deepEqual(collected.bindings, []);
    const warnings = bindingWarningsFor('unbound.md', collected, null);
    assert.equal(warnings.length, 1);
    assert.match(warnings[0], /can NEVER FIRE/);
    assert.doesNotMatch(warnings[0], /mis\./);
});

// ---- the registry -----------------------------------------------------------

test('§I a registry file is ids only — comments and blank lines are not ids', () => {
    const ids = parseRegistry(
        ['# the taxonomy', '', 'mis.roc.uses-endpoint-value', '  ', 'mis.a.b # trailing'].join('\n'),
    );
    assert.deepEqual([...ids].sort(), ['mis.a.b', 'mis.roc.uses-endpoint-value']);
});

test("§I inline comments read as DESCRIPTIONS; whole-line comments and bare ids don't", () => {
    // The generated registry writes `id   # what the misconception is`
    // (2026-09-26); the mirror carries that text into the grading prompt.
    const descriptions = parseRegistryDescriptions(
        [
            '# the taxonomy',
            'mis.roc.uses-endpoint-value',
            'mis.a.b   # Reports f(b) instead of the change in f',
            'mis.c.d # ',
        ].join('\n'),
    );
    assert.deepEqual(
        [...descriptions.entries()],
        [['mis.a.b', 'Reports f(b) instead of the change in f']],
    );
    // The id authority is parseRegistry — the description parser can only
    // ever describe ids the id parser also sees.
    const ids = parseRegistry('mis.a.b   # Reports f(b) instead of the change in f');
    assert.ok(ids.has('mis.a.b'));
});

test('§I an id outside the registry warns, naming the file and the id', () => {
    const collected = collectBindings(
        convertOne(pipeline, BINDINGS_MD, null, 'unit-3/rates.md').document,
    );
    const registry = {
        path: 'taxonomy.txt',
        ids: parseRegistry('mis.roc.uses-endpoint-value\nmis.place-value.digit-reversal'),
    };
    const warnings = bindingWarningsFor('unit-3/rates.md', collected, registry);

    assert.equal(warnings.length, 1);
    assert.match(warnings[0], /unit-3\/rates\.md/);
    assert.match(warnings[0], /mis\.roc\.total-not-rate/);
    assert.match(warnings[0], /taxonomy\.txt/);
});

test('§I a known id is silent, and one unknown id warns ONCE', () => {
    // The same wrong id used in five places is one thing to fix, not five lines
    // in a 150-file run.
    const collected = {
        bindings: [
            { id: 'mis.a.b', where: 'w1' },
            { id: 'mis.a.b', where: 'w2' },
            { id: 'mis.known.id', where: 'w3' },
        ],
        dead: [],
    };
    const warnings = bindingWarningsFor('f.md', collected, {
        path: 'r.txt',
        ids: new Set(['mis.known.id']),
    });
    assert.equal(warnings.length, 1);
    assert.match(warnings[0], /mis\.a\.b/);
});

test('§I with NO registry there is nothing to check an id against', () => {
    const collected = { bindings: [{ id: 'mis.a.b', where: 'w' }], dead: [] };
    assert.deepEqual(bindingWarningsFor('f.md', collected, null), []);
});

test('§I a suspect id from the importer is recognizable as a binding warning', () => {
    // isBindingWarning couples to suspectWarning()'s sentence. Pinned against
    // the REAL string the pipeline emits, so a reword goes red here rather than
    // silently exempting suspect ids from --strict.
    const md = '# H\n\nPick: {{2 | !3 :: A typo lurks. :: msi.slope.reads-intercept}}';
    const { warnings } = convertOne(pipeline, md, null, 'suspect.md');
    assert.equal(warnings.filter(isBindingWarning).length, 1);
    assert.equal(
        warnings.filter((w) => !isBindingWarning(w)).length,
        0,
        'a non-binding warning was misread as a binding warning (or vice versa)',
    );
});

// ---- near duplicates --------------------------------------------------------

test('§I near-duplicate ids are the ones within two edits', () => {
    assert.equal(editDistanceWithin('mis.a.value', 'mis.a.values', 2), 1);
    assert.equal(editDistanceWithin('mis.a.b', 'msi.a.b', 2), 2);
    assert.equal(editDistanceWithin('mis.a.b', 'mis.a.b', 2), 0);
    assert.equal(editDistanceWithin('mis.roc.slope-as-y', 'mis.roc.uses-endpoint', 2), Infinity);
});

test('§I the heuristic flags the typo pair and leaves real siblings alone', () => {
    // The rejected alternative — "identical except the last dotted segment" —
    // would have flagged the two deliberate siblings here, which is how a
    // warning becomes something nobody reads.
    const pairs = nearDuplicateIds([
        'mis.roc.uses-endpoint-value',
        'mis.roc.uses-endpoint-values',
        'mis.roc.slope-as-y-value',
        'mis.place-value.digit-reversal',
    ]);
    assert.deepEqual(
        pairs.map((p) => [p.a, p.b, p.distance]),
        [['mis.roc.uses-endpoint-value', 'mis.roc.uses-endpoint-values', 1]],
    );
});

// ---- the manifest -----------------------------------------------------------

const MANIFEST_INPUT = [
    {
        sourcePath: 'unit-3/unit-rate.md',
        bindings: [
            { id: 'mis.roc.uses-endpoint-value', where: 'a' },
            { id: 'mis.roc.uses-endpoint-value', where: 'b' },
            { id: 'mis.place-value.digit-reversal', where: 'c' },
        ],
        dead: [],
    },
    {
        sourcePath: 'unit-4/rate-of-change.md',
        bindings: [{ id: 'mis.roc.uses-endpoint-values', where: 'd' }],
        dead: [],
    },
];

test('§I the summary counts bindings per file and across the folder', () => {
    const summary = summarizeBindings(MANIFEST_INPUT);
    assert.equal(summary.total, 4);
    assert.deepEqual(
        summary.ids.map((i) => [i.id, i.count]),
        [
            ['mis.place-value.digit-reversal', 1],
            ['mis.roc.uses-endpoint-value', 2],
            ['mis.roc.uses-endpoint-values', 1],
        ],
    );
    // The console ordering is count-first: "what does this activity mostly
    // sense" is the question in front of the author reading a run.
    assert.deepEqual(summary.files[0].byCount.map(([id]) => id), [
        'mis.roc.uses-endpoint-value',
        'mis.place-value.digit-reversal',
    ]);
    assert.deepEqual(summary.singletons, [
        'mis.place-value.digit-reversal',
        'mis.roc.uses-endpoint-values',
    ]);
    assert.equal(summary.nearDuplicates.length, 1);
});

test('§I an id used in two files names both, sorted', () => {
    const summary = summarizeBindings([
        { sourcePath: 'b.md', bindings: [{ id: 'mis.a.b', where: 'x' }], dead: [] },
        { sourcePath: 'a.md', bindings: [{ id: 'mis.a.b', where: 'y' }], dead: [] },
    ]);
    assert.deepEqual(summary.ids[0].files, ['a.md', 'b.md']);
});

test('§I the manifest is deterministic — same input, byte-identical output', () => {
    // The artifact is committed so that a binding change is a reviewable diff.
    // A timestamp, a run mode, or a count that depends on the DATABASE would
    // make every run a diff and the review worthless.
    const first = renderManifest(summarizeBindings(MANIFEST_INPUT));
    const second = renderManifest(summarizeBindings(MANIFEST_INPUT));
    assert.equal(first, second);
    assert.doesNotMatch(first, /\d{4}-\d{2}-\d{2}/, 'the manifest carries a date');
    assert.doesNotMatch(first, /DRY RUN|skipped|refused/, 'the manifest carries run state');
});

test('§I the manifest says it is not a CI artifact, in the file itself', () => {
    // The next reader's obvious idea is a drift gate. It cannot pass: the .md
    // files are outside the repo. The file has to say so where that reader is
    // standing, which is in the file.
    const text = renderManifest(summarizeBindings(MANIFEST_INPUT));
    assert.match(text, /NOT A CI-GATED ARTIFACT/);
    assert.match(text, /OUTSIDE this repository/);
});

test('§I the manifest lists ids alphabetically, for the diff', () => {
    const text = renderManifest(summarizeBindings(MANIFEST_INPUT));
    const rows = text
    .split('\n')
    .filter((line) => line.startsWith('| `mis.'))
    .map((line) => line.split('`')[1]);
    assert.deepEqual(rows, [...rows].sort());
});

test('§I an empty catalogue still produces a manifest, not a stale one', () => {
    // Removing the last binding has to show up as a diff too, which it cannot
    // do if the file is only written when there is something to write.
    const text = renderManifest(summarizeBindings([]));
    assert.match(text, /No misconception bindings/);
    assert.match(text, /NOT A CI-GATED ARTIFACT/);
});

// ---- the flags --------------------------------------------------------------

test('§I --strict and --misconception-registry parse, in either form', () => {
    assert.deepEqual(
        parseArgs(['~/cat', '--strict', '--misconception-registry', 'tax.txt', '--owner=me']),
        {
            folder: '~/cat',
            owner: 'me',
            dryRun: false,
            force: false,
            strict: true,
            registry: 'tax.txt',
            skillsRegistry: null,
            externalPrereqRegistry: null,
            chainRegistry: null,
            glossary: null,
            factRegistry: null,
            hookRegistry: null,
            practiceRegistry: null,
            allowMassRetire: false,
            allowUnretire: false,
        },
    );
    assert.equal(parseArgs(['~/cat', '--misconception-registry=tax.txt']).registry, 'tax.txt');
    assert.equal(parseArgs(['~/cat']).strict, false);
    assert.equal(parseArgs(['~/cat']).registry, null);
});

/** Run fn with console.warn captured; returns [result, warnings]. */
function captureWarnings(fn) {
    const warnings = [];
    const orig = console.warn;
    console.warn = (...a) => warnings.push(a.join(' '));
    try {
        return [fn(), warnings];
    } finally {
        console.warn = orig;
    }
}

test('§I --registry is a deprecated alias: same value, both forms', () => {
    const [spaced] = captureWarnings(() => parseArgs(['~/cat', '--registry', 'tax.txt']));
    const [equals] = captureWarnings(() => parseArgs(['~/cat', '--registry=tax.txt']));
    const [fresh] = captureWarnings(() =>
        parseArgs(['~/cat', '--misconception-registry', 'tax.txt']),
    );
    assert.deepEqual(spaced, fresh);
    assert.deepEqual(equals, fresh);
    assert.equal(fresh.registry, 'tax.txt');
});

test('§I the alias warns exactly once, naming the new flag; the new flag is silent', () => {
    const [, once] = captureWarnings(() => parseArgs(['~/cat', '--registry', 'a.txt']));
    assert.equal(once.length, 1);
    assert.match(once[0], /--registry is deprecated/);
    assert.match(once[0], /--misconception-registry/);
    const [, twice] = captureWarnings(() =>
        parseArgs(['~/cat', '--registry', 'a.txt', '--registry=b.txt']),
    );
    assert.equal(twice.length, 1, 'repeating the alias still warns once per run');
    const [, none] = captureWarnings(() =>
        parseArgs(['~/cat', '--misconception-registry', 'a.txt', '--skills-registry', 's.txt']),
    );
    assert.deepEqual(none, []);
});

// §I.22 — the ported numeric parser must agree with the one that MARKS.
// The dead-binding check answers "would this match score correct?", and on a
// numeric blank that is a numeric question. Its parser is a COPY of the
// server's (the check runs synchronously; the pipeline loads async), so the
// copy is bound to the original by behaviour rather than by a promise: drift
// either reports a live binding dead — failing an author's run under --strict
// for no reason — or misses a dead one, which is the silent-sensor failure the
// whole arc exists to prevent.
test('§I.22 the ported numeric parser matches the server grader exactly', () => {
    const real = pipeline.parseNumericValue;
    assert.equal(
        typeof real,
        'function',
        'the pipeline must expose the server parser, or this guard is vacuous',
    );
    // A DELIBERATE mutation proves this guard is not vacuous: widen the copy's
    // DECIMAL_RE (say, to accept a trailing dot) and '3.' below diverges.
    const cases = [
        // the accepted forms numeric.ts documents
        '3', '-2.5', '.75', '+4', '1e3', '2.5E-2',
        '3/4', '-3/4', '1.5/3', '1 1/2', '-2 3/4',
        '1,234.5', '$3.50', '$1,000',
        // and the rejections, which matter just as much: a form the copy
        // accepted but the grader did not would invent a dead binding
        'no solution', '', '   ', 'abc', '1/0', '3..4', '--5', '1 1/0', '3.', '.', '1e', '$', '1 1/2 1/2',
        '0.5', '.5', '0.50', '1/2', '2/4',
    ];
    for (const input of cases) {
        assert.deepEqual(
            parseNumericValue(input),
            real(input),
            `parser disagreement on ${JSON.stringify(input)}`,
        );
    }
});

// =============================================================================
// §K — DECLARED IDENTITY, chains, and skill coverage (Lane A, 2026-08-26)
// -----------------------------------------------------------------------------
// Plan + rulings: docs/design/curriculum-alignment.md.
//
// THE LOAD-BEARING ROW IS "a moved keyed file is an update, not an orphan".
// That single behaviour is the whole reason this slice exists: under
// path-identity every editorial act the curriculum model calls normal — split,
// rename, re-file a chain — orphaned a row and minted a duplicate. Everything
// else here supports it or reports on it.
// =============================================================================

const keyedRow = (over = {}) => ({
    id: 'row-1',
    title: 'Unit Rates',
    source_path: '01-chain.rate.proportional/01-unit-rate.md',
    source_key: 'act.rate.unit-rate',
    status: 'published',
    ...over,
});

test('§K a MOVED keyed file updates its row and reports no orphan', () => {
    // The regression this slice exists to prevent. Before declared identity
    // this exact input produced one create and one orphan, and the activity's
    // published history was stranded on the row nobody pointed at.
    const { creates, updates, orphans } = planIdentity(
        [{ sourcePath: '02-chain.rate.proportional/03-unit-rate.md', key: 'act.rate.unit-rate' }],
        [keyedRow()],
    );
    assert.equal(creates.length, 0);
    assert.equal(orphans.length, 0);
    assert.equal(updates.length, 1);
    assert.equal(updates[0].matchedBy, 'key');
    assert.equal(updates[0].moved, true);
    assert.equal(updates[0].row.id, 'row-1');
});

test('§K the CUTOVER: a keyed file adopts a row that has only a path', () => {
    // Step 3 of the cutover, and the reason path matching is not merely the
    // keyless fallback: with paths untouched, one run teaches every existing
    // row its key. A key-only matcher would make this N creates and N orphans.
    const { creates, updates, orphans } = planIdentity(
        [{ sourcePath: 'year-8/rates/activity-01.md', key: 'act.rate.unit-rate' }],
        [keyedRow({ source_path: 'year-8/rates/activity-01.md', source_key: null })],
    );
    assert.equal(creates.length, 0);
    assert.equal(orphans.length, 0);
    assert.equal(updates[0].matchedBy, 'path');
    assert.equal(updates[0].adoptsKey, true);
});

test('§K a keyless file still matches on its path, and adopts nothing', () => {
    const { updates } = planIdentity(
        [{ sourcePath: 'year-8/rates/activity-01.md', key: null }],
        [keyedRow({ source_path: 'year-8/rates/activity-01.md', source_key: null })],
    );
    assert.equal(updates[0].matchedBy, 'path');
    assert.equal(updates[0].adoptsKey, false);
});

test('§K a key edited IN PLACE is a conflict, never a silent second activity', () => {
    // "Retire and mint" is an editorial act with a link cost; it cannot be done
    // by editing a line, because the old row still holds the path and 0038's
    // index would reject the new row with an opaque 23505.
    const { creates, updates, conflicts } = planIdentity(
        [{ sourcePath: '01-chain.rate.proportional/01-unit-rate.md', key: 'act.rate.renamed' }],
        [keyedRow()],
    );
    assert.equal(creates.length, 0);
    assert.equal(updates.length, 0);
    assert.equal(conflicts.length, 1);
    assert.equal(conflicts[0].was, 'act.rate.unit-rate');
    assert.equal(conflicts[0].now, 'act.rate.renamed');
});

test('§K a genuinely deleted file is still an orphan', () => {
    // The other half of the same rule: orphans are computed from what was
    // CONSUMED, so making moves invisible must not make deletions invisible.
    const { orphans } = planIdentity([], [keyedRow()]);
    assert.equal(orphans.length, 1);
    assert.equal(orphans[0].id, 'row-1');
});

test('§K hand-made rows (no path, no key) are invisible in both directions', () => {
    const { creates, updates, orphans } = planIdentity(
        [{ sourcePath: 'a.md', key: 'act.a' }],
        [{ id: 'hand', title: 'Made in the app', source_path: null, source_key: null }],
    );
    assert.equal(creates.length, 1);
    assert.equal(updates.length, 0);
    assert.equal(orphans.length, 0);
});

// ---- the key pre-scan, and its cross-check ----------------------------------

test('§K scanSourceKey reads the key the REAL parser reads', () => {
    // The pre-scan exists because identity must be known before conversion.
    // Two readers of one syntax is a defect unless they are compared, so the
    // importer compares them on every file — this is that comparison, run over
    // the shapes most likely to diverge.
    const cases = [
        ['```meta\nkey: act.rate.unit-rate\ntitle: T\n```\n\n# Body', 'act.rate.unit-rate'],
        ['# Body first\n\n```meta\ntitle: T\nkey:   act.spaced   \n```', 'act.spaced'],
        ['```meta\ntitle: T\n```', null],
        ['# No fence at all', null],
    ];
    for (const [markdown, expected] of cases) {
        assert.equal(scanSourceKey(markdown), expected, `scan: ${JSON.stringify(markdown)}`);
        const viaParser = convertOne(pipeline, markdown, null, 'x.md').sourceKey;
        assert.equal(viaParser, expected, `parser: ${JSON.stringify(markdown)}`);
    }
});

test('§K suggestKeyFor turns a path into a copy-pasteable key', () => {
    assert.equal(
        suggestKeyFor('01-chain.rate.proportional/02-unit-rate.md'),
        'act.rate.unit-rate',
    );
    assert.equal(suggestKeyFor('loose-file.md'), 'act.loose-file');
});

// ---- the chain registry -----------------------------------------------------

test('§K parseChainRegistry splits on the FIRST = and ignores comments', () => {
    // A title may contain anything, including the `:` an early draft of this
    // format put in front of it — so the split cannot be on punctuation inside
    // the value.
    const { titles } = parseChainRegistry(
        '# a comment\n\n01-chain.rate.proportional = 1: Rates = and more\nbad-line\n',
    );
    assert.equal(titles.get('01-chain.rate.proportional'), '1: Rates = and more');
    assert.equal(titles.size, 1);
});

test('§K two chains sharing a title are flagged', () => {
    // Invisible otherwise: the activities list groups by the unit STRING, so
    // the two chains merge into one outline group with nothing to show they
    // were ever separate.
    const { titles } = parseChainRegistry(
        '01-chain.a = Rates\n02-chain.b = rates\n03-chain.c = Slope\n',
    );
    const dupes = duplicateChainTitles(titles);
    assert.equal(dupes.length, 1);
    assert.deepEqual(dupes[0].sort(), ['01-chain.a', '02-chain.b']);
});

test('§K chainFolderOf reads the first segment, or null in the root', () => {
    assert.equal(chainFolderOf('01-chain.rate.proportional/01-unit-rate.md'), '01-chain.rate.proportional');
    assert.equal(chainFolderOf('loose.md'), null);
});

test('§K a chain title fills `unit`, and a file may still override it', () => {
    const withoutUnit = [
        '```meta',
        'title: Unit Rates',
        'key: act.rate.unit-rate',
        '```',
        '',
        'Body text.',
    ].join('\n');
    const filled = convertOne(pipeline, withoutUnit, null, '01-chain.rate/01-x.md', {
        chainTitle: 'Rates and Proportional Relationships',
    });
    assert.equal(filled.document.meta.unit, 'Rates and Proportional Relationships');
    assert.equal(filled.unitOverride, null);

    const stated = convertOne(pipeline, SAMPLE, null, '01-chain.rate/01-x.md', {
        chainTitle: 'Rates and Proportional Relationships',
    });
    assert.equal(stated.document.meta.unit, 'Unit 3'); // the file wins
    assert.equal(stated.unitOverride.stated, 'Unit 3');
});

test('§K repeating the chain title verbatim is NOT an override', () => {
    // The property that keeps the override report readable. A drafting prompt
    // that emits `unit:` on every file would otherwise make every file an
    // override, and a report that fires on 100% of rows is a report nobody
    // reads the real divergence out of.
    const md = ['```meta', 'title: T', 'unit: Rates', '```', '', 'Body.'].join('\n');
    const out = convertOne(pipeline, md, null, '01-chain.rate/01-x.md', {
        chainTitle: 'Rates',
    });
    assert.equal(out.unitOverride, null);
});

test('§K a chain rename beats the value already on the row', () => {
    // Precedence: file > registry > prior. Reading the prior value first would
    // pin every existing activity to the name it was imported under, which is
    // exactly what a rename is trying to change.
    const md = ['```meta', 'title: T', 'key: act.a', '```', '', 'Body.'].join('\n');
    const row = { title: 'T', tags: [], draftMeta: { unit: 'Old Name', course: 'Algebra I' } };
    const out = convertOne(pipeline, md, row, '01-chain.rate/01-x.md', {
        chainTitle: 'New Name',
    });
    assert.equal(out.document.meta.unit, 'New Name');
});

// ---- skill coverage ---------------------------------------------------------

const COVERAGE_FILES = [
    { sourcePath: 'a.md', primarySkill: 'rate.unit-rate', supportingSkills: [], published: true, chainRole: 'part' },
    {
        sourcePath: 'b.md',
        primarySkill: 'rate.constant',
        supportingSkills: ['rate.unit-rate'],
        published: false,
        chainRole: 'part',
    },
    { sourcePath: 'c.md', primarySkill: null, supportingSkills: [], published: false, chainRole: 'part' },
];

/** A registry in the shape parseSkillRegistry returns. */
const reg = (idList, parts = {}) => ({
    ids: new Set(idList),
    parts: new Map(Object.entries(parts)),
    malformed: [],
});

test('§K coverage answers "N of the registry covered", not "N mentioned"', () => {
    // The whole reason the registry is required: without it the uncovered list
    // — the only actionable half — cannot be computed at all.
    const summary = summarizeCoverage(
        COVERAGE_FILES,
        reg(['rate.unit-rate', 'rate.constant', 'rate.compare', 'proportional.graph']),
    );
    assert.equal(summary.covered.length, 2);
    assert.deepEqual(summary.uncovered, ['proportional.graph', 'rate.compare']);
    assert.deepEqual(summary.withoutPrimary, ['c.md']);
});

test('§K a skill covered only by a DRAFT is not counted as published', () => {
    // The curriculum model excludes drafts from progress counts; folding them
    // in would make the burndown measure generation rather than curriculum.
    const summary = summarizeCoverage(COVERAGE_FILES, reg(['rate.unit-rate', 'rate.constant']));
    const unitRate = summary.covered.find((e) => e.id === 'rate.unit-rate');
    const constant = summary.covered.find((e) => e.id === 'rate.constant');
    assert.equal(unitRate.published, true);
    assert.equal(constant.published, false);
});

test('§K a skill outside the registry is reported, never silently counted', () => {
    const summary = summarizeCoverage(
        [{ sourcePath: 'a.md', primarySkill: 'rate.typo', supportingSkills: [], published: true, chainRole: 'part' }],
        reg(['rate.unit-rate']),
    );
    assert.deepEqual(summary.unregistered, ['rate.typo']);
    assert.deepEqual(summary.uncovered, ['rate.unit-rate']);
});

test('§K the coverage manifest NAMES the uncovered skills', () => {
    // A count cannot be acted on. This artifact exists so "0 covered" becomes a
    // work list rather than a number.
    const text = renderCoverageManifest(
        summarizeCoverage(COVERAGE_FILES, reg(['rate.unit-rate', 'rate.compare'])),
    );
    assert.match(text, /1 of 2 skills covered/);
    assert.match(text, /## Uncovered/);
    assert.match(text, /rate\.compare/);
    assert.match(text, /NEVER CI-GATED/);
});

test('§K both coverage artifacts are deterministic — no timestamp, no run facts', () => {
    // Same discipline as the misconception manifest beside it: the file is a
    // pure function of the folder, so a git diff shows coverage changes and
    // nothing else. The builder's staleness guard reads the `files` list
    // instead, which is exact where a timestamp is a proxy.
    const summary = summarizeCoverage(COVERAGE_FILES, reg(['rate.unit-rate']));
    const once = renderCoverageManifest(summary);
    const twice = renderCoverageManifest(summary);
    assert.equal(once, twice);
    assert.doesNotMatch(once, /\d{4}-\d{2}-\d{2}T/);
    const json = coverageJson(summary);
    assert.equal(json.schema, 'activity-platform/skill-coverage@1');
    assert.deepEqual(json.files, ['a.md', 'b.md', 'c.md']);
    assert.doesNotMatch(JSON.stringify(json), /\d{4}-\d{2}-\d{2}T/);
});

test('§K the missing-column refusal routes on what the DATABASE named', () => {
    // A real defect, caught by running the importer against the live database
    // rather than by reading the code: the thrown error embeds the request
    // path, the path carries the whole select list, and a substring test
    // therefore matched a column that was present. The run told the author to
    // apply a migration they had applied five days earlier.
    const real =
        'GET /activities?owner_id=eq.abc&select=id,source_path,source_key,status,' +
        'title,draft_content,source_fingerprint → 400: ' +
        '{"code":"42703","message":"column activities.source_key does not exist"}';
    assert.equal(missingColumnFrom(real), 'source_key');

    const other = real.replace('source_key does not exist', 'source_fingerprint does not exist');
    assert.equal(missingColumnFrom(other), 'source_fingerprint');

    // 0066: a database without primary_skill is named, not a raw 400.
    const pre66 = real.replace('source_key does not exist', 'primary_skill does not exist');
    assert.equal(missingColumnFrom(pre66), 'primary_skill');
    assert.match(readFileSync(new URL('../batch-import.mjs', import.meta.url), 'utf8'),
        /missingColumn === 'primary_skill'[\s\S]{0,400}Apply migration 0066/);

    assert.equal(missingColumnFrom('GET /activities → 401: bad key'), null);
    assert.equal(missingColumnFrom(undefined), null);
});

// ---- part counts and the consolidation carve-out (2026-08-26) --------------

test('§K parseSkillRegistry reads bare ids and `id = n` part counts', () => {
    const { ids, parts, malformed } = parseSkillRegistry(
        '# comment\n\nrate.unit-rate\nrate.proportional-graph = 2\nrate.bad = many\n',
    );
    assert.deepEqual([...ids].sort(), ['rate.bad', 'rate.proportional-graph', 'rate.unit-rate']);
    assert.equal(parts.get('rate.proportional-graph'), 2);
    assert.equal(parts.has('rate.unit-rate'), false, 'absence means one part');
    assert.deepEqual(malformed, [{ id: 'rate.bad', count: 'many' }]);
});

test('§K parseSkillRegistry keeps the `# …` text after an id as its label (0068, W-6)', () => {
    const { ids, labels } = parseSkillRegistry(
        '# Skill registry — header, labels nothing\n' +
            '# chain.rate.proportional  (3 skills)\n' +
            'rate.unit-rate                 # Compute a unit rate from a ratio\n' +
            'linear.slope.two-points = 2    # Compute the gradient from two points\n' +
            'rate.no-label\n' +
            'rate.empty-label   #   \n',
    );
    assert.equal(ids.size, 4);
    assert.deepEqual(Object.fromEntries(labels), {
        'rate.unit-rate': 'Compute a unit rate from a ratio',
        'linear.slope.two-points': 'Compute the gradient from two points',
    });
});

test('§K planSkillLabels keeps the 500-character cap out of the upsert', () => {
    const plan = planSkillLabels(new Map([['a.ok', 'Fine'], ['a.long', 'x'.repeat(501)]]));
    assert.deepEqual(plan.rows, [{ id: 'a.ok', label: 'Fine' }]);
    assert.deepEqual(plan.tooLong, ['a.long']);
    // An unmirrorable label fails a --strict run (Fable review P3-3).
    assert.equal(plan.strictFailure, true);
    assert.equal(planSkillLabels(new Map([['a.ok', 'Fine']])).strictFailure, false);
});

test('§K a CONSOLIDATION does not count as a part of the skill it names', () => {
    // THE LOAD-BEARING ROW for chain_role reaching this script at all. Activity
    // 04 names the chain's terminal skill as primary but does not teach it —
    // activity 03 did. Counting it as a part would report a fully-taught
    // one-part skill as partial forever, and fire exceeds-declared-parts on
    // every well-formed chain.
    const summary = summarizeCoverage(
        [
            { sourcePath: '03-graph.md', primarySkill: 'rate.proportional-graph', supportingSkills: [], published: true, chainRole: 'part' },
            { sourcePath: '04-consolidation.md', primarySkill: 'rate.proportional-graph', supportingSkills: [], published: true, chainRole: 'consolidation' },
        ],
        reg(['rate.proportional-graph']),
    );
    const e = summary.covered[0];
    assert.deepEqual(e.parts, ['03-graph.md']);
    assert.deepEqual(e.consolidations, ['04-consolidation.md']);
    assert.equal(e.complete, true, 'one part declared, one part taught');
    assert.equal(e.exceedsDeclared, false);
    assert.deepEqual(summary.partial, []);
    assert.deepEqual(summary.exceeded, []);
});

test('§K a 2-part skill with only part 1 authored reads PARTIAL, not covered', () => {
    // The overclaim the part count exists to close: without it this skill reads
    // as covered the moment part 1 lands, while it is not yet taught.
    const summary = summarizeCoverage(
        [{ sourcePath: 'p1.md', primarySkill: 'rate.big', supportingSkills: [], published: true, chainRole: 'part' }],
        reg(['rate.big'], { 'rate.big': 2 }),
    );
    const e = summary.covered[0];
    assert.equal(e.declaredParts, 2);
    assert.equal(e.complete, false);
    assert.equal(e.published, false, 'an incomplete skill is not published-covered');
    assert.deepEqual(summary.partial, ['rate.big']);
    assert.match(renderCoverageManifest(summary), /partial \(1\/2\)/);
});

test('§K both parts published makes it covered AND published', () => {
    const summary = summarizeCoverage(
        [
            { sourcePath: 'p1.md', primarySkill: 'rate.big', supportingSkills: [], published: true, chainRole: 'part' },
            { sourcePath: 'p2.md', primarySkill: 'rate.big', supportingSkills: [], published: true, chainRole: 'part' },
        ],
        reg(['rate.big'], { 'rate.big': 2 }),
    );
    assert.equal(summary.covered[0].complete, true);
    assert.equal(summary.covered[0].published, true);
});

test('§K one part published and one in draft is covered but NOT published', () => {
    // "Published" has to mean the whole skill is reachable by a student, or a
    // half-published skill counts towards the number a teacher plans from.
    const summary = summarizeCoverage(
        [
            { sourcePath: 'p1.md', primarySkill: 'rate.big', supportingSkills: [], published: true, chainRole: 'part' },
            { sourcePath: 'p2.md', primarySkill: 'rate.big', supportingSkills: [], published: false, chainRole: 'part' },
        ],
        reg(['rate.big'], { 'rate.big': 2 }),
    );
    assert.equal(summary.covered[0].complete, true);
    assert.equal(summary.covered[0].published, false);
});

test('§K more teaching activities than declared parts is reported', () => {
    const summary = summarizeCoverage(
        [
            { sourcePath: 'a.md', primarySkill: 'rate.x', supportingSkills: [], published: true, chainRole: 'part' },
            { sourcePath: 'b.md', primarySkill: 'rate.x', supportingSkills: [], published: true, chainRole: 'part' },
        ],
        reg(['rate.x']),
    );
    assert.deepEqual(summary.exceeded, ['rate.x']);
});

test('§K a skill only LEANED ON is uncovered, not "partial (0/1)"', () => {
    // Reachable only since `supporting_skills:` was re-scoped to non-ancestors
    // (2026-08-26). Before the fix, naming a skill as supporting created a
    // coverage entry with zero parts, which read as partial — so it fell out of
    // the covered count AND out of the uncovered list. Mentioning a skill made
    // it vanish from the one report whose job is to say nothing teaches it.
    const summary = summarizeCoverage(
        [
            { sourcePath: 'a.md', primarySkill: 'rate.x', supportingSkills: ['rate.y'], published: true, chainRole: 'part' },
        ],
        reg(['rate.x', 'rate.y', 'rate.z']),
    );
    assert.deepEqual(summary.covered.map((e) => e.id), ['rate.x']);
    assert.deepEqual(summary.uncovered, ['rate.y', 'rate.z']);
    assert.deepEqual(summary.partial, []);
    assert.deepEqual(summary.leanedOnOnly, [{ id: 'rate.y', supporting: ['a.md'] }]);
});

test('§K the manifest says WHY a leaned-on skill is uncovered', () => {
    // An id nothing teaches but something leans on is a different gap from one
    // nobody has touched, and the difference is actionable.
    const text = renderCoverageManifest(
        summarizeCoverage(
            [{ sourcePath: 'a.md', primarySkill: 'rate.x', supportingSkills: ['rate.y'], published: true, chainRole: 'part' }],
            reg(['rate.x', 'rate.y']),
        ),
    );
    assert.match(text, /`rate\.y` — leaned on by `a\.md`, taught by nothing/);
});

test('§K parts authored/declared counts skills the corpus has not named yet', () => {
    // The burndown number, and the reason it lives here rather than in the
    // caller: the DENOMINATOR includes unauthored skills. An untouched 3-part
    // skill owes 3 parts, and no consumer reading only the covered list can
    // know that.
    const summary = summarizeCoverage(
        [{ sourcePath: 'p1.md', primarySkill: 'a.big', supportingSkills: [], published: true, chainRole: 'part' }],
        reg(['a.big', 'b.untouched', 'c.plain'], { 'a.big': 2, 'b.untouched': 3 }),
    );
    // authored: 1 (a.big part 1). declared: 2 + 3 + 1 = 6.
    assert.equal(summary.partsAuthored, 1);
    assert.equal(summary.partsDeclared, 6);
    assert.deepEqual(summary.multiPartSkills, { 'a.big': 2, 'b.untouched': 3 });
    assert.match(renderCoverageManifest(summary), /\*\*1 of 6 parts authored\.\*\*/);
});

test('§K a CONSOLIDATION does not count as a part of a multi-part skill either', () => {
    // The combination that becomes common once the 26 slack activities are
    // allocated: a chain gets both an extra part AND a consolidation, and the
    // consolidation names the same terminal skill. It must land in
    // consolidations[], leaving the skill honestly partial.
    const summary = summarizeCoverage(
        [
            { sourcePath: '01.md', primarySkill: 'x.term', supportingSkills: [], published: true, chainRole: 'part' },
            { sourcePath: '02.md', primarySkill: 'x.term', supportingSkills: [], published: true, chainRole: 'consolidation' },
        ],
        reg(['x.term'], { 'x.term': 2 }),
    );
    const e = summary.covered[0];
    assert.deepEqual(e.parts, ['01.md']);
    assert.deepEqual(e.consolidations, ['02.md']);
    assert.equal(e.complete, false, 'one of two parts taught');
    assert.equal(summary.partsAuthored, 1, 'the consolidation is not a part');
    assert.equal(summary.partsDeclared, 2);
    assert.deepEqual(summary.exceeded, [], 'and it must not read as exceeding the count');
});

test('§K with no registry there is no burndown to report', () => {
    const summary = summarizeCoverage(COVERAGE_FILES, null);
    assert.equal(summary.partsAuthored, null);
    assert.equal(summary.partsDeclared, null);
    assert.deepEqual(summary.multiPartSkills, {});
});

// =============================================================================
// §L — the course glossary (docs/design/glossary.md R2, R3, R8, W-4–W-7, W-11,
//      EN-12). Pure pieces first; then main() end to end against a stub
//      PostgREST, because the rules that matter here are EXIT CODES and the
//      ORDER of writes, which no unit test of a helper can see.
// =============================================================================

const GLOSSARY_FIXTURE = join(
    dirname(fileURLToPath(import.meta.url)),
    '..',
    'fixtures',
    'glossary',
    'glossary.fixture.md',
);
const DEMO_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'fixtures', 'glossary', 'demo');

test('§L --glossary and --allow-mass-retire parse, in either form', () => {
    assert.equal(parseArgs(['~/cat', '--glossary', 'g.md']).glossary, 'g.md');
    assert.equal(parseArgs(['~/cat', '--glossary=g.md']).glossary, 'g.md');
    assert.equal(parseArgs(['~/cat']).glossary, null);
    assert.equal(parseArgs(['~/cat', '--allow-mass-retire']).allowMassRetire, true);
    assert.equal(parseArgs(['~/cat']).allowMassRetire, false);
});

// ---- --chain-registry (B-42 / C-40) -----------------------------------------

test('--chain-registry parses, in either form', () => {
    assert.equal(parseArgs(['~/cat', '--chain-registry', 'c.txt']).chainRegistry, 'c.txt');
    assert.equal(parseArgs(['~/cat', '--chain-registry=c.txt']).chainRegistry, 'c.txt');
    assert.equal(parseArgs(['~/cat']).chainRegistry, null);
});

test('readChainRegistry: the flag wins over the root copy, and names the copy it skipped', async () => {
    const root = await mkdtemp(join(tmpdir(), 'chain-registry-'));
    const elsewhere = await mkdtemp(join(tmpdir(), 'chain-registry-src-'));
    try {
        // No flag, no root file: legal, and distinguishable from a bad flag.
        const none = await readChainRegistry(root, null);
        assert.equal(none.source, 'none');
        assert.equal(none.text, null);

        await writeFile(join(root, 'chain-registry.txt'), '801-chain.a = From the root\n');
        const fromRoot = await readChainRegistry(root, null);
        assert.equal(fromRoot.source, 'root');
        assert.equal(parseChainRegistry(fromRoot.text).titles.get('801-chain.a'), 'From the root');
        assert.equal(fromRoot.shadowed, null);

        const flagFile = join(elsewhere, 'chains.txt');
        await writeFile(flagFile, '801-chain.a = From the flag\n');
        const fromFlag = await readChainRegistry(root, flagFile);
        assert.equal(fromFlag.source, 'flag');
        assert.equal(parseChainRegistry(fromFlag.text).titles.get('801-chain.a'), 'From the flag');
        assert.equal(fromFlag.shadowed, join(root, 'chain-registry.txt'));
        assert.equal(fromFlag.label, flagFile);

        // Pointing the flag AT the root copy shadows nothing.
        const same = await readChainRegistry(root, join(root, 'chain-registry.txt'));
        assert.equal(same.shadowed, null);

        // A flag that cannot be read must NOT fall back to the root copy: that
        // would turn a typo into a silent read of the file being retired.
        const typo = await readChainRegistry(root, join(elsewhere, 'nope.txt'));
        assert.equal(typo.source, 'flag');
        assert.equal(typo.text, null);
    } finally {
        await rm(root, { recursive: true, force: true });
        await rm(elsewhere, { recursive: true, force: true });
    }
});

test('--chain-registry: an unreadable or empty file refuses the run before it starts', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'chain-registry-cli-'));
    try {
        const script = join(dirname(fileURLToPath(import.meta.url)), '..', 'batch-import.mjs');
        const run = (flagPath) =>
            spawnSync(
                process.execPath,
                [script, dir, '--owner', 'a@b.c', '--dry-run', '--chain-registry', flagPath],
                {
                    encoding: 'utf8',
                    // The refusal comes BEFORE any database call, so the pair
                    // only has to be present; nothing listens on this address.
                    env: {
                        ...process.env,
                        SUPABASE_URL: 'http://127.0.0.1:9',
                        SUPABASE_SERVICE_ROLE_KEY: 'unused',
                    },
                },
            );
        const missing = run(join(dir, 'nope.txt'));
        assert.equal(missing.status, 2);
        assert.match(missing.stderr, /--chain-registry .*nope\.txt could not be read/);

        await writeFile(join(dir, 'empty.txt'), '# only a comment\n');
        const empty = run(join(dir, 'empty.txt'));
        assert.equal(empty.status, 2);
        assert.match(empty.stderr, /lists no chains/);
    } finally {
        await rm(dir, { recursive: true, force: true });
    }
});

test('§L every flag parseArgs accepts is documented in usage() (W-11)', () => {
    // Read from parseArgs's SOURCE, so a flag added there without a usage line
    // goes red here — the synopsis was already missing --skills-registry once.
    const source = readFileSync(
        join(dirname(fileURLToPath(import.meta.url)), '..', 'batch-import.mjs'),
        'utf8',
    );
    const body = source.slice(
        source.indexOf('export function parseArgs('),
        source.indexOf('export function usageText('),
    );
    const flags = new Set(
        [...body.matchAll(/arg === '(--[a-z-]+)'/g)].map((m) => m[1]).filter((f) => f !== '--'),
    );
    assert.ok(flags.size >= 8, `expected every flag, found ${[...flags]}`);
    // Both spellings of the renamed flag are accepted, so both must be seen.
    assert.ok(flags.has('--misconception-registry'), 'new spelling not found in parseArgs');
    assert.ok(flags.has('--registry'), 'deprecated alias not found in parseArgs');
    const text = usageText();
    const synopsis = text.slice(0, text.indexOf('<folder>     '));
    // Whole-flag match: a bare includes() let `--registry` be satisfied by
    // `--skills-registry`, which made the alias row vacuous.
    const mentions = (hay, flag) =>
        new RegExp(`(^|[\\s\\[(])${flag}(?![a-z-])`).test(hay);
    for (const flag of flags) {
        assert.ok(mentions(text, flag), `${flag} is accepted but not documented`);
        // The alias is documented in prose, not the synopsis.
        if (flag !== '--owner' && flag !== '--registry')
            assert.ok(mentions(synopsis, flag), `${flag} is missing from the synopsis`);
    }
});

test('§L the mass-retire threshold is EN-12’s, at its edges', () => {
    assert.equal(isMassRetire(26, 10_000), true, 'more than 25 is always mass');
    assert.equal(isMassRetire(25, 10_000), false);
    assert.equal(isMassRetire(6, 20), true, 'more than 20% AND more than 5');
    assert.equal(isMassRetire(5, 10), false, 'a small store can retire five');
    assert.equal(isMassRetire(1, 4), false, 'a four-entry store can still retire one');
    assert.equal(isMassRetire(6, 30), false, 'exactly 20% is not more than 20%');
});

test('§L a missing table or function is recognised by its CODE, not a word in the path', () => {
    assert.equal(isMissingRelation('GET /glossary_entry?… → 404: {"code":"PGRST205"}'), true);
    assert.equal(isMissingRelation('POST /rpc/sync_glossary_entries → 404: {"code":"PGRST202"}'), true);
    assert.equal(isMissingRelation('GET /glossary_entry?… → 500: {"code":"XX000"}'), false);
});

test('§L an unresolved reference is located and says what to do (R2, W-7, W-8)', () => {
    const md = 'line one\nThe [[gradiant]] here.\nAnd [[zzz]].';
    assert.equal(lineOfReference(md, 'gradiant'), 2);
    assert.deepEqual(
        unresolvedReferenceWarnings('unit/a.md', md, {
            references: [
                { text: 'gradiant', resolution: 'none', suggestion: 'gradient' },
                { text: 'slope', resolution: 'store', id: 'gradient' },
                { text: 'zzz', resolution: 'none' },
            ],
        }),
        [
            'unit/a.md:2 [[gradiant]] — not in the course glossary or this activity, left as ' +
                'plain text; did you mean “gradient”?',
            'unit/a.md:3 [[zzz]] — not in the course glossary or this activity, left as plain ' +
                'text; add it to the glossary file, or define it here with [[zzz :: …]]',
        ],
    );
});

test('§L the node bundle loads the fixture and a KEYED mark survives into a valid document', () => {
    // Bound to OUTPUT through the node-bundled pipeline (§A's reason): the
    // glossary lib reaches the importer through the schema barrel, and the
    // keyed mark must pass ActivityDocument — the gate before draft_content.
    const loaded = pipeline.glossaryLoader(readFileSync(GLOSSARY_FIXTURE, 'utf8'), 'fixture');
    assert.deepEqual(loaded.warnings, []);
    const md = readFileSync(join(DEMO_DIR, 'reading-a-line.md'), 'utf8');
    const out = convertOne(pipeline, md, null, 'reading-a-line.md', { glossary: loaded.entries });
    const keys = [...JSON.stringify(out.document).matchAll(/"glossaryKey":"([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(keys, ['gradient', 'gradient', 'y-intercept']);
    assert.deepEqual(
        out.glossary.references.map((r) => [r.text, r.resolution]),
        [['gradient', 'store'], ['slope', 'store'], ['y-intercept', 'store']],
    );
    // A second load of the same file is byte-identical — block ids are
    // stripped, so a re-import is a no-op mirror rather than N "changed".
    const again = pipeline.glossaryLoader(readFileSync(GLOSSARY_FIXTURE, 'utf8'), 'fixture');
    assert.equal(JSON.stringify(again.entries), JSON.stringify(loaded.entries));
});

test('§L the live-store read pages past PostgREST’s 1,000-row cap (EN-1)', async () => {
    const seen = [];
    const realFetch = globalThis.fetch;
    globalThis.fetch = async (url) => {
        seen.push(String(url));
        const n = seen.length === 1 ? 1000 : 3;
        const rows = Array.from({ length: n }, (_, i) => ({
            term_id: `t${seen.length}-${i}`,
            term: 't',
            variants: {},
            body: [],
        }));
        return new Response(JSON.stringify(rows), { status: 200 });
    };
    try {
        const rows = await makeDb('https://stub.example.com', 'sb_secret_x').activeGlossary('o1');
        assert.equal(rows.length, 1003);
        assert.deepEqual(Object.keys(rows[0]), ['id', 'term', 'variants', 'body']);
    } finally {
        globalThis.fetch = realFetch;
    }
    assert.equal(seen.length, 2);
    assert.match(seen[0], /retired_at=is\.null/);
    assert.match(seen[1], /offset=1000/);
});

// ---- main() end to end, against a stub PostgREST ----------------------------

function stubSupabase(overrides = {}) {
    const calls = [];
    const send = (res, status, body) => {
        res.writeHead(status, { 'content-type': 'application/json' });
        res.end(body === undefined ? '' : JSON.stringify(body));
    };
    const plan = (over = {}) => ({
        applied: false,
        active_before: 0,
        new: [],
        changed: [],
        retired: [],
        unretired: [],
        ...over,
    });
    const server = createServer((req, res) => {
        let raw = '';
        req.on('data', (c) => (raw += c));
        req.on('end', () => {
            const body = raw ? JSON.parse(raw) : null;
            const url = decodeURIComponent(req.url);
            calls.push({ method: req.method, url, body });
            const route = `${req.method} ${url.split('?')[0]}`;
            const custom = overrides[route];
            if (custom) return custom(req, res, body, send, plan);
            switch (route) {
                case 'GET /rest/v1/users':
                    return send(res, 200, [{ id: 'owner-1', email: 't@x.test', role: 'teacher' }]);
                case 'GET /rest/v1/activities':
                    return send(res, 200, []);
                case 'GET /rest/v1/glossary_entry':
                    return send(res, 200, []);
                case 'POST /rest/v1/rpc/sync_glossary_entries':
                    return send(res, 200, plan({ applied: body.p_apply, new: body.p_entries.map((e) => e.term_id) }));
                case 'POST /rest/v1/misconception_registry':
                    return send(res, 201, body);
                case 'POST /rest/v1/skill_part_count':
                    return send(res, 201, body);
                case 'POST /rest/v1/activities':
                    return send(res, 201, body);
                default:
                    return send(res, 500, { message: `unstubbed ${route}` });
            }
        });
    });
    return { server, calls, plan };
}

async function runImport(stub, args) {
    await new Promise((r) => stub.server.listen(0, '127.0.0.1', r));
    const { port } = stub.server.address();
    const out = await mkdtemp(join(tmpdir(), 'glossary-e2e-'));
    const script = join(dirname(fileURLToPath(import.meta.url)), '..', 'batch-import.mjs');
    try {
        // spawn, not spawnSync: the stub answers on THIS event loop. The exit
        // code is the process's own — never read through a pipe (W-4's
        // "measured without a pipe": `| tail` would report tail's).
        const child = spawn(process.execPath, [script, DEMO_DIR, '--owner', 't@x.test', ...args], {
            env: {
                ...process.env,
                SUPABASE_URL: `http://127.0.0.1:${port}`,
                SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_test',
                BATCH_IMPORT_OUTPUT_ROOT: out,
            },
        });
        let stdout = '';
        let stderr = '';
        child.stdout.on('data', (d) => (stdout += d));
        child.stderr.on('data', (d) => (stderr += d));
        const code = await new Promise((r) => child.on('close', r));
        return { code, stdout, stderr, output: stdout + stderr };
    } finally {
        stub.server.close();
        await rm(out, { recursive: true, force: true });
    }
}

const writes = (calls) =>
    calls.filter(
        (c) =>
            (c.method !== 'GET' && !c.url.includes('/rpc/sync_glossary_entries')) ||
            (c.url.includes('/rpc/sync_glossary_entries') && c.body?.p_apply === true),
    );

test('§L a clean --glossary run mirrors BEFORE any activity write, and exits 0 under --strict', async () => {
    const stub = stubSupabase();
    const run = await runImport(stub, ['--glossary', GLOSSARY_FIXTURE, '--strict']);
    assert.equal(run.code, 0, run.output);
    const w = writes(stub.calls).map((c) => `${c.method} ${c.url.split('?')[0]}`);
    assert.deepEqual(w, ['POST /rest/v1/rpc/sync_glossary_entries', 'POST /rest/v1/activities']);
    assert.match(run.output, /refs {5}: 3 from the course glossary · 0 local · 0 unresolved/);
    assert.match(run.output, /glossary {2}: mirrored — 5 new/);
});

test('§L a dry run asks the database for the plan and writes NOTHING (W-14)', async () => {
    const stub = stubSupabase();
    const run = await runImport(stub, ['--glossary', GLOSSARY_FIXTURE, '--dry-run']);
    assert.equal(run.code, 0, run.output);
    assert.deepEqual(writes(stub.calls), []);
    const syncs = stub.calls.filter((c) => c.url.includes('/rpc/sync_glossary_entries'));
    assert.deepEqual(syncs.map((c) => c.body.p_apply), [false]);
    assert.match(run.output, /store {4}: 5 new .* \(would be written; 0 active before\)/);
});

test('§L a MASS retire is refused before any write, and --allow-mass-retire lets it through (W-5)', async () => {
    const retiring = Array.from({ length: 30 }, (_, i) => `old-${i}`);
    const override = {
        'POST /rest/v1/rpc/sync_glossary_entries': (req, res, body, send, plan) =>
            send(res, 200, plan({ applied: body.p_apply, active_before: 35, retired: retiring })),
    };
    const refused = stubSupabase(override);
    const run = await runImport(refused, ['--glossary', GLOSSARY_FIXTURE]);
    assert.equal(run.code, 1, run.output);
    assert.match(run.output, /REFUSED — this run would retire 30 of 35 active glossary entries/);
    assert.match(run.output, /old-29/);
    assert.deepEqual(writes(refused.calls), [], 'not the registry mirror, not one activity');

    const allowed = stubSupabase(override);
    const ok = await runImport(allowed, ['--glossary', GLOSSARY_FIXTURE, '--allow-mass-retire']);
    assert.equal(ok.code, 0, ok.output);
    assert.ok(writes(allowed.calls).some((c) => c.body?.p_apply === true));
});

test('§L a failed GLOSSARY mirror fails --strict and only --strict (W-4, W-6)', async () => {
    const missing = {
        'POST /rest/v1/rpc/sync_glossary_entries': (req, res, body, send) =>
            send(res, 404, { code: 'PGRST202', message: 'Could not find the function' }),
    };
    const soft = await runImport(stubSupabase(missing), ['--glossary', GLOSSARY_FIXTURE]);
    assert.equal(soft.code, 0, soft.output);
    assert.match(soft.output, /glossary_entry is missing \(migration 0043 not applied\)/);
    assert.match(soft.output, /created 1/, 'the import itself continues');
    const strict = await runImport(stubSupabase(missing), ['--glossary', GLOSSARY_FIXTURE, '--strict']);
    assert.equal(strict.code, 1, strict.output);
});

test('§L a failed REGISTRY mirror now fails --strict too (W-4)', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'registry-'));
    const registryPath = join(dir, 'registry.txt');
    await writeFile(registryPath, 'mis.demo.one   # a demo id\n');
    const broken = {
        'POST /rest/v1/misconception_registry': (req, res, body, send) =>
            send(res, 404, { code: 'PGRST205', message: 'Could not find the table' }),
    };
    try {
        // --glossary so every reference resolves: the mirror failure must be
        // the ONLY thing that can fail this strict run (P9 — the first draft of
        // this row was red for the demo's unresolved references instead).
        const base = ['--registry', registryPath, '--glossary', GLOSSARY_FIXTURE];
        const soft = await runImport(stubSupabase(broken), base);
        assert.equal(soft.code, 0, soft.output);
        assert.match(soft.output, /misconception_registry mirror FAILED/);
        const healthy = await runImport(stubSupabase(), [...base, '--strict']);
        assert.equal(healthy.code, 0, `control: a healthy strict run is green\n${healthy.output}`);
        const strict = await runImport(stubSupabase(broken), [...base, '--strict']);
        assert.equal(strict.code, 1, strict.output);
    } finally {
        await rm(dir, { recursive: true, force: true });
    }
});

test('§L no --glossary and no table: ONE notice, not N warnings, and --strict stays green (R2, W-6)', async () => {
    const stub = stubSupabase({
        'GET /rest/v1/glossary_entry': (req, res, body, send) =>
            send(res, 404, { code: 'PGRST205', message: 'Could not find the table' }),
    });
    const run = await runImport(stub, ['--strict']);
    assert.equal(run.code, 0, run.output);
    assert.match(
        run.output,
        /glossary_entry is missing \(migration 0043 not applied\) — 3 \[\[term\]\] references could not be checked/,
    );
    assert.doesNotMatch(run.output, /glossary warnings/);
    assert.equal(stub.calls.filter((c) => c.url.includes('sync_glossary')).length, 0, 'no --glossary, no mirror');
});

test('§L no --glossary: the live store resolves references, and an unresolved one fails --strict (R2)', async () => {
    const stub = stubSupabase({
        'GET /rest/v1/glossary_entry': (req, res, body, send) =>
            send(res, 200, [
                {
                    term_id: 'gradient',
                    term: 'gradient',
                    variants: { us: 'slope' },
                    body: [{ type: 'paragraph', content: [{ type: 'text', text: 'rise over run', marks: [] }] }],
                },
            ]),
    });
    const run = await runImport(stub, ['--strict']);
    assert.equal(run.code, 1, run.output);
    assert.match(run.output, /refs {5}: 2 from the course glossary · 0 local · 1 unresolved/);
    assert.match(run.output, /reading-a-line\.md:\d+ \[\[y-intercept\]\] — not in the course glossary/);
    assert.equal(stub.calls.filter((c) => c.url.includes('sync_glossary')).length, 0, 'the store is untouched');
});

// =============================================================================
// §FS — the fact-scope registry (D43, ER-13; decisions 7–9 of the mirror pass)
// =============================================================================
// The fixture is their generated registry at revision ac8f9fd2 (their main
// aeeab52), committed byte for byte; packages/app's factScope.test.ts covers
// the expansion in detail. These rows prove the node-side halves: the revision
// re-derivation, the flag, and that the expander runs in the node bundle.

const FACT_FIXTURE = JSON.parse(
    readFileSync(
        join(repoRoot, 'packages/app/src/__tests__/fixtures/fact-scope-registry.ac8f9fd2.json'),
        'utf8',
    ),
);

test('§FS the registry revision re-derives from the canonical body', () => {
    const ok = checkFactRegistryRevision(FACT_FIXTURE);
    assert.equal(ok.derived, 'ac8f9fd2fb3f0f6329e44f2438bc5072754cf855cdb47c5715215cf76bd41019');
    assert.equal(ok.ok, true);

    // One changed value in the body, header untouched: refused.
    const tampered = JSON.parse(JSON.stringify(FACT_FIXTURE));
    tampered.body.fact_probe.response_ceiling_s = 16;
    const bad = checkFactRegistryRevision(tampered);
    assert.equal(bad.ok, false);
    assert.notEqual(bad.derived, bad.stated);

    // The HEADER is outside the hash: a graph bump alone keeps the revision.
    const bumped = JSON.parse(JSON.stringify(FACT_FIXTURE));
    bumped.header.generated_from = 'curriculum-graph.json v9.9.9';
    assert.equal(checkFactRegistryRevision(bumped).ok, true);

    assert.equal(checkFactRegistryRevision({}).ok, false);
});

test('§FS --fact-registry is parsed in both spellings', () => {
    assert.equal(parseArgs(['cat', '--owner=a', '--fact-registry', 'f.json']).factRegistry, 'f.json');
    assert.equal(parseArgs(['cat', '--owner=a', '--fact-registry=g.json']).factRegistry, 'g.json');
    assert.equal(parseArgs(['cat', '--owner=a']).factRegistry, null);
    assert.match(usageText(), /--fact-registry/);
});

test('§FS the expander runs in the node bundle and reproduces the registry', () => {
    const out = pipeline.expandFactScope(FACT_FIXTURE);
    assert.equal(out.ok, true, out.ok ? '' : out.errors.join('\n'));
    assert.equal(out.mirror.facts.length, 1124);
    assert.equal(out.mirror.registry_rev, FACT_FIXTURE.header.revision);
    assert.deepEqual(
        ['7', '8', '9', '10'].map((y) => pipeline.probeLengthFor(out.mirror, y)),
        [40, 55, 65, 65],
    );
});

test('§FS a two-part registry (their d0144e8d) passes the revision check and reports its parts', () => {
    const twoPart = JSON.parse(
        readFileSync(
            join(repoRoot, 'packages/app/src/__tests__/fixtures/fact-scope-registry.d0144e8d.json'),
            'utf8',
        ),
    );
    assert.equal(checkFactRegistryRevision(twoPart).ok, true);
    const out = pipeline.expandFactScope(twoPart);
    assert.equal(out.ok, true, out.ok ? '' : out.errors.join('\n'));
    assert.deepEqual(
        ['7', '8', '9', '10'].map((y) => pipeline.probePartsFor(out.mirror, y)),
        [[40], [42, 40], [42, 56], [42, 56]],
    );
});

// The settings report (TODOS → "The import report does not print the seven
// practice settings", built 2026-10-06). Bound to OUTPUT: a real dry run of the
// importer, through the node bundle, against a stub that answers the plan. A
// dry run must show every value the mirror would store, by registry key name,
// and must SAY when an optional group is absent.
const factPlanStub = (schema = 3, extra = {}) =>
    stubSupabase({
        'POST /rest/v1/rpc/sync_fact_scope': (req, res, body, send) =>
            // schema 3 = a database with 0049's sprint mirror, as live has
            // before 0120; 4 = 0120's aliases and answer_match. An older one is
            // refused before any report when the registry needs the newer.
            send(res, 200, { status: body.p_apply ? 'mirrored' : 'new', schema, latest_before: null, families: 0, facts: 0, ...extra }),
    });

test('§FS a dry run prints the check, two-part and practice settings by key name', async () => {
    const fixture = join(repoRoot, 'packages/app/src/__tests__/fixtures/fact-scope-registry.2d20d8c9.json');
    const stub = factPlanStub();
    const run = await runImport(stub, ['--fact-registry', fixture, '--dry-run']);
    assert.equal(run.code, 0, run.output);
    assert.match(
        run.output,
        /\n {2}check {4}: floor_factor_k 0\.8 · accuracy_threshold 0\.8 · facts_met_threshold 0\.8 · response_ceiling_s 15 · min_items_per_family 5 · practice_window 10\n/,
    );
    assert.match(run.output, /\n {2}two-part : two_part_above 40 · two_part_items_per_family 8\n/);
    assert.match(
        run.output,
        /\n {2}practice : sprint_max_misses 1 · sprint_minutes 5 · sprint_step_intervals 1,2,4,8,16 · sprint_mastered_step 2 · sprint_new_facts_per_session 5 · sprint_working_families 2 · sprint_reask_gap 3\n/,
    );
    const applied = stub.calls.filter((c) => c.url.includes('sync_fact_scope') && c.body?.p_apply === true);
    assert.equal(applied.length, 0, 'a dry run writes nothing');
});

test('§FS a revision without the optional groups says so (their ac8f9fd2)', async () => {
    const fixture = join(repoRoot, 'packages/app/src/__tests__/fixtures/fact-scope-registry.ac8f9fd2.json');
    const run = await runImport(factPlanStub(), ['--fact-registry', fixture, '--dry-run']);
    assert.equal(run.code, 0, run.output);
    assert.match(run.output, /\n {2}two-part : none in this revision — every check is one part\n/);
    assert.match(run.output, /\n {2}practice : none in this revision — daily practice cannot be switched on\n/);
});

// 0120: their revision-1 draft of the HoD split (PR #101, 159042e7…) carries
// fact_id_aliases and a text-match family. Not imported anywhere: these are
// dry runs against a stub.
const ALIAS_FIXTURE = join(repoRoot, 'packages/app/src/__tests__/fixtures/fact-scope-registry.159042e7.json');

test('§FS a registry with aliases or answer_match is refused by a pre-0120 mirror function', async () => {
    assert.equal(checkFactRegistryRevision(JSON.parse(readFileSync(ALIAS_FIXTURE, 'utf8'))).ok, true);
    const stub = factPlanStub(3);
    const run = await runImport(stub, ['--fact-registry', ALIAS_FIXTURE, '--dry-run']);
    assert.notEqual(run.code, 0);
    assert.match(run.output, /REFUSED — this registry has fact_id_aliases or answer_match/);
    assert.match(run.output, /Apply migration 0120/);

    // Either key alone is enough to refuse (each half of the rule, on its own).
    const dir = await mkdtemp(join(tmpdir(), 'fs0120-'));
    for (const [name, strip] of [
        ['aliases-only', (b) => { delete b.families.find((f) => f.id === 'fact.round.dp').answer_match; }],
        ['text-only', (b) => { delete b.fact_id_aliases; }],
    ]) {
        const json = JSON.parse(readFileSync(ALIAS_FIXTURE, 'utf8'));
        strip(json.body);
        json.header.revision = checkFactRegistryRevision(json).derived;
        const file = join(dir, `${name}.json`);
        await writeFile(file, JSON.stringify(json));
        const one = await runImport(factPlanStub(3), ['--fact-registry', file, '--dry-run']);
        assert.notEqual(one.code, 0, `${name}: ${one.output}`);
        assert.match(one.output, /REFUSED — this registry has fact_id_aliases or answer_match/, name);
    }
    await rm(dir, { recursive: true, force: true });
});

test('§FS a registry that drops an earlier revision\'s aliases is refused before any write', async () => {
    const stub = factPlanStub(4, { aliases_missing: 3 });
    const run = await runImport(stub, ['--fact-registry', ALIAS_FIXTURE]);
    assert.notEqual(run.code, 0);
    assert.match(run.output, /REFUSED — this registry drops 3 fact-id alias\(es\)/);
    const applied = stub.calls.filter((c) => c.url.includes('sync_fact_scope') && c.body?.p_apply === true);
    assert.equal(applied.length, 0, 'nothing was written');
});

test('§FS with 0120 a dry run reports the aliases and the text-answer family', async () => {
    const run = await runImport(factPlanStub(4), ['--fact-registry', ALIAS_FIXTURE, '--dry-run']);
    assert.equal(run.code, 0, run.output);
    assert.match(run.output, /\n {2}aliases {2}: 187 old fact ids → this revision's facts/);
    assert.match(run.output, /fact\.round\.dp +24 facts · 5 s · text answers\n/);
    // A registry without aliases says so, and is not refused by schema 3.
    const plain = await runImport(factPlanStub(3), [
        '--fact-registry', join(repoRoot, 'packages/app/src/__tests__/fixtures/fact-scope-registry.2d20d8c9.json'), '--dry-run',
    ]);
    assert.equal(plain.code, 0, plain.output);
    assert.match(plain.output, /\n {2}aliases {2}: none — no fact was renamed\n/);
});

// 0121: their revision-2 draft (PR #102, 7e6a34c3…) adds the factors families.
const FACTORS_FIXTURE = join(repoRoot, 'packages/app/src/__tests__/fixtures/fact-scope-registry.7e6a34c3.json');

test('§FS a registry with list answers is refused by a pre-0121 mirror function, reported by a 0121 one', async () => {
    const old = await runImport(factPlanStub(4), ['--fact-registry', FACTORS_FIXTURE, '--dry-run']);
    assert.notEqual(old.code, 0);
    assert.match(old.output, /REFUSED — this registry has a list-answer family \(factors\)/);
    const ok = await runImport(factPlanStub(5), ['--fact-registry', FACTORS_FIXTURE, '--dry-run']);
    assert.equal(ok.code, 0, ok.output);
    assert.match(ok.output, /fact\.factors\.21-40 +20 facts · 10 s · list answers\n/);
    // A REAL 0120 function refuses the list family itself, with 0120's
    // listed-only message: the run still names 0121 as the fix (P2).
    const real0120 = stubSupabase({
        'POST /rest/v1/rpc/sync_fact_scope': (req, res, body, send) =>
            send(res, 400, { code: 'P0001', message: 'sync_fact_scope: answer_match is "text" on listed families only (fact.factors.1-20, fact.factors.21-40)' }),
    });
    const r0120 = await runImport(real0120, ['--fact-registry', FACTORS_FIXTURE, '--dry-run']);
    assert.notEqual(r0120.code, 0);
    assert.match(r0120.output, /Apply migration 0121/);
    // revision 1 (no list family) is not refused by a 0120 function
    const r1 = await runImport(factPlanStub(4), ['--fact-registry', ALIAS_FIXTURE, '--dry-run']);
    assert.equal(r1.code, 0, r1.output);
});

// 0123: their regenerated revision 2 (PR #102 head 379db0c, c16e11b0…).
const CEILING_FIXTURE = join(repoRoot, 'packages/app/src/__tests__/fixtures/fact-scope-registry.c16e11b0.json');

test('§FS a registry with a family ceiling is refused by a pre-0123 function, reported by a 0123 one', async () => {
    const old = await runImport(factPlanStub(5), ['--fact-registry', CEILING_FIXTURE, '--dry-run']);
    assert.notEqual(old.code, 0);
    assert.match(old.output, /REFUSED — this registry gives a family its own response ceiling/);
    const ok = await runImport(factPlanStub(6), ['--fact-registry', CEILING_FIXTURE, '--dry-run']);
    assert.equal(ok.code, 0, ok.output);
    assert.match(ok.output, /fact\.factors\.21-40 +20 facts · 10 s · list answers · ceiling 30 s\n/);
});

// =============================================================================
// §HK — the hook registry (C-97; docs/design/chain-hooks-view.md CH-2/CH-3)
// =============================================================================
const HOOK_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'fixtures', 'hooks');
const HOOK_FIXTURE = join(HOOK_DIR, 'hook-registry.json');
const HOOK_CHAINS = join(HOOK_DIR, 'chain-registry.txt');
const HOOK_SKILLS = join(HOOK_DIR, 'skill-registry.txt');
const hookJson = () => JSON.parse(readFileSync(HOOK_FIXTURE, 'utf8'));

test('§HK the fixture is in the agreed shape: revision holds, rows in pool order', () => {
    const json = hookJson();
    assert.equal(checkFactRegistryRevision(json).ok, true, 'the generic revision rule covers the hook file');
    const plan = planHookRegistry(json, {
        chainIds: new Set(['chain.vfy.angles', 'chain.vfy.rate']),
        skillIds: new Set(['vfy.angles.relationships', 'vfy.angles.parallel', 'vfy.rate.unit-rate']),
    });
    assert.equal(plan.ok, true, plan.errors.join('\n'));
    assert.deepEqual(plan.warnings, []);
    assert.deepEqual(
        plan.hooks.map((h) => [h.chain_id, h.position, h.hook_id]),
        [
            ['chain.vfy.angles', 0, 'hook.vfy.squashed-x'],
            ['chain.vfy.angles', 1, 'hook.vfy.exercise-book'],
            ['chain.vfy.rate', 0, 'hook.vfy.better-value'],
        ],
    );
    // Plain text passes through untouched: a "$" is money, never math (C-97 (d)).
    assert.match(plan.hooks[2].prompt, /\$4 or a bag of 12 for \$10/);
});

test('§HK a hook outside the shape REFUSES the file, each problem named', () => {
    const bad = hookJson();
    bad.body.chains['chain.vfy.angles'][0].extra = 'x';                 // unknown field
    bad.body.chains['chain.vfy.angles'][1].id = 'Hook.Bad';              // id shape
    bad.body.chains['chain.vfy.rate'][0].note = '   ';                   // empty note
    bad.body.chains['chain.vfy.empty'] = [];                             // empty pool
    bad.body.chains['chain.vfy.dup'] = [{ ...hookJson().body.chains['chain.vfy.rate'][0] }]; // duplicate id
    const plan = planHookRegistry(bad);
    assert.equal(plan.ok, false);
    const text = plan.errors.join('\n');
    assert.match(text, /exactly \{id, connects_to, prompt, note\}/);
    assert.match(text, /“Hook\.Bad” is not a hook id/);
    assert.match(text, /has an empty note/);
    assert.match(text, /chain\.vfy\.empty has no hooks/);
    assert.match(text, /hook\.vfy\.better-value appears twice/);
    assert.equal(planHookRegistry({ body: {} }).ok, false, 'no body.chains at all');
});

test('§HK a chain with no folder and a skill outside the registry WARN (strict fails on them)', () => {
    const plan = planHookRegistry(hookJson(), {
        chainIds: new Set(['chain.vfy.angles']),
        skillIds: new Set(['vfy.angles.relationships']),
    });
    assert.equal(plan.ok, true);
    const text = plan.warnings.join('\n');
    assert.match(text, /chain\.vfy\.rate has no folder in the chain registry/);
    assert.match(text, /“vfy\.angles\.parallel”, which is not in the skills registry/);
    assert.match(text, /“vfy\.rate\.unit-rate”, which is not in the skills registry/);
    // Without the registries there is nothing to check against: no warnings.
    assert.deepEqual(planHookRegistry(hookJson()).warnings, []);
});

test('§HK --hook-registry parses both spellings and is documented', () => {
    assert.equal(parseArgs(['cat', '--owner=a', '--hook-registry', 'h.json']).hookRegistry, 'h.json');
    assert.equal(parseArgs(['cat', '--owner=a', '--hook-registry=h.json']).hookRegistry, 'h.json');
    assert.equal(parseArgs(['cat', '--owner=a']).hookRegistry, null);
    assert.match(usageText(), /--hook-registry/);
});

const hookStub = (over = {}) =>
    stubSupabase({
        'POST /rest/v1/rpc/sync_chain_hooks': (req, res, body, send, plan) =>
            send(res, 200, plan({ applied: body.p_apply, new: body.p_hooks.map((h) => h.hook_id), ...over })),
    });
// --glossary makes the demo catalogue itself strict-clean (its [[terms]]
// resolve), so every --strict failure below is the HOOK problem alone, never the
// demo's (the first draft of these tests was vacuous exactly that way).
const hookArgs = ['--glossary', GLOSSARY_FIXTURE, '--hook-registry', HOOK_FIXTURE, '--chain-registry', HOOK_CHAINS, '--skills-registry', HOOK_SKILLS];
const noWrites = (calls) =>
    calls.filter((c) => c.method !== 'GET' && c.body?.p_apply !== false);

test('§HK a dry run reports the plan from the database and writes nothing', async () => {
    const stub = hookStub();
    const run = await runImport(stub, [...hookArgs, '--dry-run', '--strict']);
    assert.equal(run.code, 0, run.output);
    assert.match(run.output, /\nhooks {5}: .*hook-registry\.json \(2 chains, 3 hooks, revision bc268fe8…\)\n/);
    assert.match(run.output, /\n {2}store {4}: 3 new · 0 changed · 0 retired · 0 un-retired \(would be written; 0 active before\)\n/);
    const calls = stub.calls.filter((c) => c.url.includes('sync_chain_hooks'));
    assert.equal(calls.length, 1);
    assert.equal(calls[0].body.p_apply, false);
    assert.equal(calls[0].body.p_owner, 'owner-1');
    assert.deepEqual(calls[0].body.p_hooks.map((h) => h.position), [0, 1, 0]);
});

test('§HK a live run mirrors the hooks BEFORE any activity write', async () => {
    const stub = hookStub();
    const run = await runImport(stub, [...hookArgs, '--strict']);
    assert.equal(run.code, 0, run.output);
    const order = stub.calls
        .filter((c) => c.method !== 'GET' && !(c.url.includes('sync_chain_hooks') && c.body?.p_apply === false))
        .map((c) => c.url.split('?')[0]);
    assert.ok(order.indexOf('/rest/v1/rpc/sync_chain_hooks') > -1, 'the apply call was made');
    assert.ok(
        order.indexOf('/rest/v1/rpc/sync_chain_hooks') < order.indexOf('/rest/v1/activities'),
        `hooks mirror first: ${order.join(' → ')}`,
    );
    assert.match(run.output, /hooks {5}: mirrored — 3 new/);
});

test('§HK --strict FAILS a run whose hook chain has no folder (exit measured without a pipe)', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'hook-chains-'));
    const partial = join(dir, 'chain-registry.txt');
    await writeFile(partial, '713-chain.vfy.angles = VFY Angles\n');
    try {
        const stub = hookStub();
        const args = (chains) => ['--glossary', GLOSSARY_FIXTURE, '--hook-registry', HOOK_FIXTURE,
            '--chain-registry', chains, '--skills-registry', HOOK_SKILLS, '--dry-run'];
        // The control: the same strict run with every chain registered exits 0.
        const clean = await runImport(hookStub(), [...args(HOOK_CHAINS), '--strict']);
        assert.equal(clean.code, 0, clean.output);
        const run = await runImport(stub, [...args(partial), '--strict']);
        assert.equal(run.code, 1, run.output);
        assert.match(run.output, /chain\.vfy\.rate has no folder in the chain registry/);
        const plain = await runImport(hookStub(), args(partial));
        assert.equal(plain.code, 0, 'without --strict the warning prints and the exit is unchanged');
    } finally {
        await rm(dir, { recursive: true, force: true });
    }
});

test('§HK a tampered file is REFUSED before the run starts', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'hook-tamper-'));
    const tampered = join(dir, 'hook-registry.json');
    const json = hookJson();
    json.body.chains['chain.vfy.rate'][0].note = '80c vs 83c.';
    await writeFile(tampered, JSON.stringify(json));
    try {
        const stub = hookStub();
        const run = await runImport(stub, ['--hook-registry', tampered, '--dry-run']);
        assert.notEqual(run.code, 0);
        assert.match(run.output, /the stated revision does not match its body/);
        assert.equal(stub.calls.filter((c) => c.url.includes('sync_chain_hooks')).length, 0);
    } finally {
        await rm(dir, { recursive: true, force: true });
    }
});

test('§HK a database without 0057 fails SOFT and names the fix; --strict fails the run', async () => {
    const missing = () =>
        stubSupabase({
            'POST /rest/v1/rpc/sync_chain_hooks': (req, res, body, send) =>
                send(res, 404, { code: 'PGRST202', message: 'Could not find the function public.sync_chain_hooks' }),
        });
    const run = await runImport(missing(), [...hookArgs, '--dry-run']);
    assert.equal(run.code, 0, run.output);
    assert.match(run.output, /sync_chain_hooks is missing \(migration 0057 not applied\)/);
    const strict = await runImport(missing(), [...hookArgs, '--dry-run', '--strict']);
    assert.equal(strict.code, 1, strict.output);
});

test('§HK a MASS retire is refused before any write without --allow-mass-retire', async () => {
    const many = Array.from({ length: 30 }, (_, i) => `hook.vfy.old-${i}`);
    const stub = hookStub({ retired: many, active_before: 33 });
    const run = await runImport(stub, hookArgs);
    assert.equal(run.code, 1, run.output);
    assert.match(run.output, /REFUSED — this run would retire 30 of 33 active hooks/);
    assert.deepEqual(noWrites(stub.calls).map((c) => c.url), [], 'nothing written');
    const allowed = await runImport(hookStub({ retired: many, active_before: 33 }), [...hookArgs, '--allow-mass-retire']);
    assert.equal(allowed.code, 0, allowed.output);
});


// ---- practice banks (D43; docs/design/practice-banks.md BE-1…BE-12) ---------
// Through the REAL node bundle: bankImport.ts reaches graph-kit's seed-expr
// subpath and schema's bank-seed subpath, so this is also the run that dies if
// either ever pulls a browser-only module into node (CLAUDE.md's barrel rule).

const BANK = (meta, seed, body) =>
    '```meta\n' + meta + '\n```\n\n```seed\n' + seed + '\n```\n\n' + body;
const UNIT_RATE = BANK(
    'kind: bank\nstatus: draft\nskill: rate.unit-rate',
    'bn: list 10, 20\nbp: list 3.00, 4.00\nbu: = bp / bn\nwhere t1: bu < 0.3',
    '## t1\n\nA {bn}-pack costs \\${bp}. One costs \\${{=bu | !bn/bp :: Upside down. :: mis.rate.ratio-inverted}}.\n\n## t2\n\nTwo plus two: {{=4}}',
);
const bankFile = (sourcePath, markdown) => ({ sourcePath, markdown });
const CHAINS = new Set(['801-chain.rate.proportional']);

test('banks: routing — banks/ is never an activity; kind: bank outside it is refused (PB-2)', () => {
    assert.equal(isBankPath('banks/801-chain.rate.proportional/rate.unit-rate.md'), true);
    assert.equal(isBankPath('801-chain.rate.proportional/a.md'), false);
    assert.equal(isBankPath('bankside/a.md'), false);
    assert.equal(declaresBank(UNIT_RATE), true);
    assert.equal(declaresBank('```meta\ntitle: A\n```\n\nText.'), false);
    assert.throws(
        () => convertOne(pipeline, UNIT_RATE, null, '801-chain.rate.proportional/rate.unit-rate.md'),
        /declares `kind: bank` but is not under banks\//,
    );
});

test('banks: BE-2 — derived/where in an ACTIVITY skips the file in a plain run', () => {
    assert.throws(
        () => convertOne(pipeline, '```seed\na: int 2..5\nk: = a * 2\n```\n\n{a}: {{=k}}', null, 'x/a.md'),
        /seed problem[\s\S]*only in practice banks/,
    );
});

test('banks: a clean file plans rows with tables, counts and a fingerprint', () => {
    const run = planBankFiles(
        pipeline,
        [bankFile('banks/801-chain.rate.proportional/rate.unit-rate.md', UNIT_RATE)],
        { chainFolders: CHAINS },
    );
    assert.deepEqual(run.skipped, []);
    assert.deepEqual(run.files[0].items, [
        { itemId: 'rate.unit-rate#t1', valid: 2, total: 4 },
        { itemId: 'rate.unit-rate#t2', valid: 1, total: 1 },
    ]);
    const [t1, t2] = run.rows;
    assert.equal(t1.chain_id, 'chain.rate.proportional');
    assert.equal(t1.role, 'skill');
    assert.equal(t1.skill_id, 'rate.unit-rate');
    assert.equal(t1.status, 'draft');
    assert.deepEqual([t1.position, t2.position], [0, 1]);
    assert.deepEqual(t1.value_table.columns, ['bn', 'bp', 'bu']);
    assert.match(t1.fingerprint, /^[0-9a-f]{64}$/);
    assert.ok(pipeline.ActivityDocument.safeParse(t1.document).success);
});

test('banks: BE-9 — an unchanged file fingerprints the same on every run; status is content', () => {
    const plan = (md) =>
        planBankFiles(pipeline, [bankFile('banks/801-chain.rate.proportional/rate.unit-rate.md', md)], {
            chainFolders: CHAINS,
        }).rows.map((r) => r.fingerprint);
    const a = plan(UNIT_RATE);
    const b = plan(UNIT_RATE);
    // Conversion mints fresh ids every time — the fingerprint must not see them.
    assert.deepEqual(a, b);
    const ratified = plan(UNIT_RATE.replace('status: draft', 'status: ratified'));
    assert.notEqual(ratified[0], a[0]);
    const edited = plan(UNIT_RATE.replace('Upside down.', 'Flipped.'));
    assert.notEqual(edited[0], a[0]);
    assert.equal(edited[1], a[1], 'an untouched template keeps its fingerprint');
});

test('banks: one file with a problem HOLDS the whole mirror (no partial retire)', () => {
    const run = planBankFiles(
        pipeline,
        [
            bankFile('banks/801-chain.rate.proportional/rate.unit-rate.md', UNIT_RATE),
            bankFile(
                'banks/801-chain.rate.proportional/rate.proportional-graph.md',
                BANK('kind: bank\nstatus: draft\nskill: rate.proportional-graph', 'a: list 1\nwhere: a > 0', '## t1\n\n{a} {{=a}}'),
            ),
        ],
        { chainFolders: CHAINS },
    );
    assert.equal(run.skipped.length, 1);
    assert.match(run.skipped[0].error, /unscoped `where:` is refused/);
    assert.deepEqual(run.rows, [], 'a partial row set would retire the broken file\'s items');
});

test('banks: README is ignored; discrimination chain must match its folder; registries warn', () => {
    const disc = BANK(
        'kind: bank\nstatus: draft\nrole: discrimination\nchain: chain.rate.other\ndiscriminates: rate.unit-rate, rate.mystery',
        'a: list 1',
        '## d1\n\n{a} {{=a}}',
    );
    const run = planBankFiles(
        pipeline,
        [
            bankFile('banks/801-chain.rate.proportional/README.md', '# notes'),
            bankFile('banks/801-chain.rate.proportional/chain.rate.other.discrimination.md', disc),
            bankFile('banks/999-chain.nowhere/rate.unit-rate.md', UNIT_RATE),
        ],
        { chainFolders: CHAINS, skills: { path: 'skills.txt', ids: new Set(['rate.unit-rate']) } },
    );
    assert.deepEqual(run.ignored, ['banks/801-chain.rate.proportional/README.md']);
    assert.match(run.skipped[0].error, /`chain: chain\.rate\.other` but the bank sits in 801-chain\.rate\.proportional/);
    assert.ok(run.warnings.some((w) => /skill “rate\.mystery” is not in skills\.txt/.test(w)));
    assert.ok(run.warnings.some((w) => /no activity folder or chain-registry row is named 999-chain\.nowhere/.test(w)));
});

test('banks: a bank too deep or loose in banks/ is refused (PB-1)', () => {
    const run = planBankFiles(pipeline, [bankFile('banks/rate.unit-rate.md', UNIT_RATE)], { chainFolders: CHAINS });
    assert.match(run.skipped[0].error, /banks\/<chain folder>\/<name>\.md/);
});

test('banks: fingerprintBankItem ignores minted ids but sees the table', () => {
    const base = {
        role: 'skill', skill_id: 's', chain_id: 'chain.x', discriminates: [], status: 'draft',
        document: { id: '0f8fad5b-d9cb-469f-a165-70867728950e', x: 1 },
        seed_spec: { drawn: [], derived: [], where: [] },
        value_table: { columns: ['a'], rows: [[1]], total: 1 },
    };
    const renamed = { ...base, document: { id: '7c9e6679-7425-40de-944b-e07fc1f90ae7', x: 1 } };
    assert.equal(fingerprintBankItem(base), fingerprintBankItem(renamed));
    assert.notEqual(
        fingerprintBankItem(base),
        fingerprintBankItem({ ...base, value_table: { columns: ['a'], rows: [[2]], total: 1 } }),
    );
});

test('banks D66 (0070): the tier is fingerprinted only when present', () => {
    const base = {
        role: 'skill', skill_id: 's', chain_id: 'chain.x', discriminates: [], status: 'ratified',
        document: { x: 1 },
        seed_spec: { drawn: [], derived: [], where: [] },
        value_table: { columns: [], rows: [[]], total: 1 },
    };
    // An untagged item keeps the fingerprint it had before tiers were stored
    // (chain 1's ratified bank must re-import as "unchanged").
    assert.equal(fingerprintBankItem(base), fingerprintBankItem({ ...base, tier: undefined }));
    assert.notEqual(fingerprintBankItem(base), fingerprintBankItem({ ...base, tier: 'P' }));
    assert.notEqual(fingerprintBankItem({ ...base, tier: 'D' }), fingerprintBankItem({ ...base, tier: 'P' }));
});

test('§K planSkillParts (0070) mirrors EVERY registry id, 1 when undeclared', () => {
    const skills = parseSkillRegistry('a.one\nb.two = 3  # Two\n# header\n');
    assert.deepEqual(planSkillParts(skills), [{ id: 'a.one', parts: 1 }, { id: 'b.two', parts: 3 }]);
});

test('banks review fixes: CRLF / indented-position meta, duplicate ids skip, --allow-unretire', () => {
    // #3 a CRLF bank and a meta fence after a leading blank line both declare.
    assert.equal(declaresBank(UNIT_RATE.replace(/\n/g, '\r\n')), true);
    assert.equal(declaresBank('\n\n' + UNIT_RATE), true);
    assert.throws(
        () => convertOne(pipeline, UNIT_RATE.replace(/\n/g, '\r\n'), null, '801-chain.rate.proportional/u.md'),
        /declares `kind: bank`/,
    );
    // #7 two files minting one id: both SKIP (exit 1), nothing mirrored.
    const run = planBankFiles(
        pipeline,
        [
            bankFile('banks/801-chain.rate.proportional/rate.unit-rate.md', UNIT_RATE),
            bankFile('banks/802-chain.rate.other/rate.unit-rate.md', UNIT_RATE),
        ],
        { chainFolders: new Set([...CHAINS, '802-chain.rate.other']) },
    );
    assert.equal(run.skipped.length, 2);
    assert.match(run.skipped[0].error, /minted by more than one bank file/);
    assert.deepEqual(run.rows, []);
    // #8 its own flag, independent of --force.
    assert.equal(parseArgs(['f', '--owner', 'o', '--allow-unretire']).allowUnretire, true);
    assert.equal(parseArgs(['f', '--owner', 'o', '--force']).allowUnretire, false);
});

// =============================================================================
// The practice registry (0066; mixed-practice.md → "The practice registry")
// =============================================================================

const MIXED_BODY = {
    mixed_step_intervals: [1, 3, 7, 14, 28],
    mixed_wrong_drop: 1,
    mixed_items_per_session: 6,
    mixed_max_discrimination: 1,
    mixed_new_skills_per_session: 2,
    mixed_struggling_window: 5,
    mixed_struggling_min_right: 3,
};
function practiceRegistry(body) {
    return {
        header: {
            generated_from: 'curriculum-graph.json v0.17.27',
            revision: createHash('sha256').update(canonicalJson(body), 'utf8').digest('hex'),
            revision_rule: 'sha256 of the canonical JSON body (sort_keys, no whitespace, UTF-8), header excluded',
            note: 'GENERATED',
        },
        body,
    };
}

test('practice registry: the agreed file plans the exact sync_mixed_settings payload', () => {
    const file = practiceRegistry(MIXED_BODY);
    assert.equal(checkFactRegistryRevision(file).ok, true, 'same header + revision rule as the fact scope');
    const plan = planPracticeRegistry(file);
    assert.equal(plan.ok, true, plan.errors.join('; '));
    assert.deepEqual(plan.mirror, {
        revision: file.header.revision,
        graph_version: '0.17.27',
        settings: MIXED_BODY,
    });
    assert.deepEqual(MIXED_KEYS.slice().sort(), Object.keys(MIXED_BODY).sort());
});

test('practice registry: all seven or none, nothing else, and check L\'s bounds — each refused by name', () => {
    const refuse = (body, re) => {
        const plan = planPracticeRegistry(practiceRegistry(body));
        assert.equal(plan.ok, false, `accepted ${JSON.stringify(body)}`);
        assert.match(plan.errors.join('; '), re);
    };
    const { mixed_wrong_drop: _drop, ...six } = MIXED_BODY;
    refuse(six, /missing mixed_wrong_drop/);
    refuse({ ...MIXED_BODY, mixed_extra: 1 }, /outside the agreed twenty-six: mixed_extra/);
    refuse({ ...MIXED_BODY, mixed_step_intervals: [1, 3, 3] }, /strictly increasing/);
    refuse({ ...MIXED_BODY, mixed_step_intervals: [0, 3] }, /each ≥ 1/);
    refuse({ ...MIXED_BODY, mixed_wrong_drop: 5 }, /less than the number of steps/);
    refuse({ ...MIXED_BODY, mixed_new_skills_per_session: 7 }, /new_skills_per_session exceeds/);
    refuse({ ...MIXED_BODY, mixed_max_discrimination: 7 }, /max_discrimination exceeds/);
    refuse({ ...MIXED_BODY, mixed_struggling_min_right: 6 }, /min_right exceeds/);
    refuse({ ...MIXED_BODY, mixed_items_per_session: 0 }, /1–50/);
    refuse({ ...MIXED_BODY, mixed_wrong_drop: 1.5 }, /whole number/);
    assert.equal(planPracticeRegistry({ header: {} }).ok, false);
    // The helper line's pair (0083): both or neither, and well formed.
    const PAIR = {
        mixed_seconds_per_item: [60, 90],
        period_shapes: {
            hooks_per_day: 1,
            lengths: {
                50: [
                    { kind: 'fluency', minutes: [5, 5] },
                    { kind: 'activity', minutes: 'duration_min' },
                    { kind: 'mixed', minutes: [8, 10] },
                ],
            },
        },
    };
    refuse({ ...MIXED_BODY, mixed_seconds_per_item: [60, 90] }, /without its pair/);
    refuse({ ...MIXED_BODY, period_shapes: PAIR.period_shapes }, /without its pair/);
    refuse({ ...MIXED_BODY, ...PAIR, mixed_seconds_per_item: [90, 60] }, /fastest, slowest/);
    refuse({ ...MIXED_BODY, ...PAIR, period_shapes: { lengths: {} } }, /at least one period length/);
    refuse({ ...MIXED_BODY, ...PAIR, period_shapes: { lengths: { 50: [{ kind: 'lunch', minutes: [1, 2] }] } } }, /unknown block kind lunch/);
    refuse({ ...MIXED_BODY, ...PAIR, period_shapes: { lengths: { 50: [{ kind: 'activity', minutes: [30, 32] }] } } }, /activity block has bad minutes/);
    const both = planPracticeRegistry(practiceRegistry({ ...MIXED_BODY, ...PAIR }));
    assert.equal(both.ok, true, both.errors?.join('; '));
    assert.deepEqual(both.mirror.settings.mixed_seconds_per_item, [60, 90]);
    assert.deepEqual(both.mirror.settings.period_shapes, PAIR.period_shapes);
});

test('practice registry: the optional eighth key, dol_practice_items (C-168, 0073), mirrors when present, 2–8', () => {
    const file = practiceRegistry({ ...MIXED_BODY, dol_practice_items: 4 });
    const plan = planPracticeRegistry(file);
    assert.equal(plan.ok, true, plan.errors.join('; '));
    assert.deepEqual(plan.mirror.settings, { ...MIXED_BODY, dol_practice_items: 4 });
    // Absent: the seven alone, exactly as before (start_dol_practice falls back to 4).
    assert.equal('dol_practice_items' in planPracticeRegistry(practiceRegistry(MIXED_BODY)).mirror.settings, false);
    for (const bad of [1, 9, 4.5, '4']) {
        const p = planPracticeRegistry(practiceRegistry({ ...MIXED_BODY, dol_practice_items: bad }));
        assert.equal(p.ok, false, `accepted ${bad}`);
        assert.match(p.errors.join('; '), /dol_practice_items must be a whole number 2–8/);
    }
});

test('practice registry: --practice-registry parses in either form', () => {
    assert.equal(parseArgs(['~/cat', '--practice-registry', 'p.json']).practiceRegistry, 'p.json');
    assert.equal(parseArgs(['~/cat', '--practice-registry=p.json']).practiceRegistry, 'p.json');
    assert.equal(parseArgs(['~/cat']).practiceRegistry, null);
});

test('§K B-198 / TP-8 (D65): a DoL misconception the skill\'s ratified bank never binds warns', () => {
    const blank = (id) => ({ type: 'blank', id: 'b', answer: '1', mistakeFeedback: [{ match: '2', misconceptionId: id }] });
    const doc = {
        sections: [
            { id: 'l', rows: [{ columns: [{ blocks: [{ type: 'fill_in_blank', content: [blank('mis.lesson.only')] }] }] }] },
            { id: 'd', dol: { skills: ['s.one'], retake: true }, rows: [{ columns: [{ blocks: [
                { type: 'fill_in_blank', content: [blank('mis.a'), blank('mis.b')] },
            ] }] }] },
        ],
    };
    // Only the DoL's own bindings count, never the lesson's.
    assert.deepEqual(dolMisconceptionsOf(doc), ['mis.a', 'mis.b']);
    assert.deepEqual(dolMisconceptionsOf({ sections: [] }), []);
    const entry = { sourcePath: 'c/01.md', primarySkill: 's.one', dolMisconceptions: ['mis.a', 'mis.b'] };
    const bankDoc = { sections: [{ rows: [{ columns: [{ blocks: [{ type: 'fill_in_blank', content: [blank('mis.a')] }] }] }] }] };
    const ratified = { role: 'skill', skill_id: 's.one', status: 'ratified', document: bankDoc };
    const warnings = dolBankGaps([entry], [ratified]);
    assert.equal(warnings.length, 1);
    assert.match(warnings[0], /mis\.b, which no ratified template of the s\.one bank binds/);
    // Silent with no ratified bank for the skill (banks lag activities), or a draft one.
    assert.deepEqual(dolBankGaps([entry], []), []);
    assert.deepEqual(dolBankGaps([entry], [{ ...ratified, status: 'draft' }]), []);
    // Clean when the bank binds every one.
    const full = { ...ratified, document: { sections: [{ rows: [{ columns: [{ blocks: [{ type: 'fill_in_blank', content: [blank('mis.a'), blank('mis.b')] }] }] }] }] } };
    assert.deepEqual(dolBankGaps([entry], [full]), []);
});

// =============================================================================
// PP-5 (0088): `minutes:` — a row column, NOT_CONTENT, file wins, absent leaves
// it alone; C-188/C-189: above the registry's duration_min WARNS, never refuses.
// =============================================================================
const TIMED = SAMPLE.replace('role: practice', 'role: practice\nminutes: 30');

test('PP-5 the meta parser reads minutes: 1–120 and names anything else', () => {
    assert.equal(convertOne(pipeline, TIMED, null, PATH).minutes, 30);
    assert.equal(convertOne(pipeline, SAMPLE, null, PATH).minutes, null, 'absent is null, never a default');
    for (const bad of ['0', '121', '30.5', 'about 30', '-5']) {
        const out = convertOne(pipeline, SAMPLE.replace('role: practice', `role: practice\nminutes: ${bad}`), null, PATH);
        assert.equal(out.minutes, null, `accepted ${bad}`);
        assert.match(out.warnings.join('\n'), /minutes .* must be a whole number from 1 to 120/, `no warning for ${bad}`);
    }
    assert.equal(convertOne(pipeline, SAMPLE.replace('role: practice', 'role: practice\nminutes: 120'), null, PATH).minutes, 120);
});

test('PP-5 minutes never reach the document (a row column, like primary_skill)', () => {
    const out = convertOne(pipeline, TIMED, null, PATH);
    assert.equal(JSON.stringify(out.document).includes('"minutes"'), false);
});

test('PP-5 a minutes-only change on a PUBLISHED row is PATH ONLY and writes no draft', () => {
    const row = storedRowFor(SAMPLE);
    const published = { ...row, draft_content: null, current_version_id: 'v-9', minutes: null };
    const out = convertOne(pipeline, TIMED, published, PATH);
    const versions = new Map([['v-9', row.draft_content]]);
    const r = classifyUpdates(
        [{ file: fileAt(PATH), row: published, converted: out, moved: false, adoptsKey: false }],
        (rw) => versions.get(rw.current_version_id) ?? null,
        SCHEMA,
    );
    assert.deepEqual([r.pathOnly.length, r.unchanged.length, r.full.length], [1, 0, 0]);
    assert.deepEqual(pathOnlyPayload(fileAt(PATH), out), {
        source_path: PATH,
        primary_skill: null,
        consolidates_chain: null,
        minutes: 30,
    });
    // The change is reported, like role.
    assert.deepEqual(out.changes.filter((c) => c.field === 'minutes'), [{ field: 'minutes', from: null, to: 30 }]);
});

test('PP-5 the same minutes is UNCHANGED; an absent key never clears or rewrites the column', () => {
    const row = storedRowFor(SAMPLE, { minutes: 30 });
    const same = convertOne(pipeline, TIMED, row, PATH);
    assert.equal(classifyUpdates([{ file: fileAt(PATH), row, converted: same, moved: false, adoptsKey: false }], () => null, SCHEMA).unchanged.length, 1);
    const absent = convertOne(pipeline, SAMPLE, row, PATH);
    assert.equal(needsMinutes({ row, converted: absent }), false);
    assert.equal('minutes' in updatePayload(fileAt(PATH), absent), false, 'absent must not write NULL');
    assert.equal('minutes' in pathOnlyPayload(fileAt(PATH), absent), false);
    assert.equal(absent.changes.some((c) => c.field === 'minutes'), false);
});

test('PP-5 a CONTENT edit takes the full update and carries minutes with it; creates carry it', () => {
    const row = storedRowFor(SAMPLE, { minutes: 20 });
    const out = convertOne(pipeline, TIMED.replace('mitochondria', 'mitochondrion'), row, PATH);
    const r = classifyUpdates([{ file: fileAt(PATH), row, converted: out, moved: false, adoptsKey: false }], () => null, SCHEMA);
    assert.equal(r.full.length, 1);
    assert.equal(updatePayload(fileAt(PATH), out).minutes, 30);
    assert.deepEqual(minutesPayload(convertOne(pipeline, TIMED, null, PATH)), { minutes: 30 });
    assert.deepEqual(minutesPayload(convertOne(pipeline, SAMPLE, null, PATH)), {});
});

test('C-189 the practice registry accepts duration_min (whole ≥ 1), keeps it OUT of the mirror, and hands it on as the cap', () => {
    assert.equal(CAP_KEY, 'duration_min');
    const plan = planPracticeRegistry(practiceRegistry({ ...MIXED_BODY, duration_min: 32 }));
    assert.equal(plan.ok, true, plan.errors.join('; '));
    assert.equal(plan.cap, 32);
    assert.equal('duration_min' in plan.mirror.settings, false, 'mirrored settings stay within 0083\'s exact key count');
    assert.equal(planPracticeRegistry(practiceRegistry(MIXED_BODY)).cap, null);
    for (const bad of [0, 32.5, '32', -1]) {
        const p = planPracticeRegistry(practiceRegistry({ ...MIXED_BODY, duration_min: bad }));
        assert.equal(p.ok, false, `accepted ${bad}`);
        assert.match(p.errors.join('; '), /duration_min must be a whole number ≥ 1/);
    }
});

test('C-188 minutes above the cap WARN (never refuse); at or below, or with no cap, nothing', () => {
    const at = (n) => ({ minutes: n });
    assert.match(minutesCapWarning(at(40), 32), /minutes: 40 is above the activity cap \(duration_min 32\)/);
    assert.equal(minutesCapWarning(at(32), 32), null);
    assert.equal(minutesCapWarning(at(40), null), null, 'no registry, no cap, no warning');
    assert.equal(minutesCapWarning(at(null), 32), null);
    // A per-file warning, NOT a binding warning, so --strict does not fail on it.
    assert.equal(isBindingWarning(minutesCapWarning(at(40), 32)), false);
});

// C-196 / C-197 (curriculum PRs #98 + #99; review-period.md RV-0): the ten
// review_* keys and the five diagnostic keys are ACCEPTED and VALIDATED with
// their check L's bounds. The review keys are MIRRORED since slice 3b (0091
// counts them in); the diagnostic keys are not until their build (no
// migration counts them yet). The bodies below are their PR #99 values verbatim.
const REVIEW_BODY = {
    review_items_max: 36,
    review_max_items_per_skill: 2,
    review_same_skill_min_gap: 5,
    review_retry_after_wrong: 1,
    review_max_discrimination_share: 0.33,
    review_pull_order: 'elapsed_share',
    review_pulled_step_up: false,
    review_pulled_moves_due: false,
    review_min_fill: 0.67,
    review_focus_share: 0.6,
};
const DIAG_BODY = {
    diagnostic_items_per_skill: 1,
    diagnostic_tiers: ['D', 'C'],
    diagnostic_class_threshold: 0.5,
    diagnostic_false_secure_tries: 2,
    diagnostic_skills: {
        'chain.algebra.manipulation': ['algebra.notation.write', 'algebra.expressions.like-terms', 'ext.arith.signed'],
        'chain.algebra.solving': [
            'algebra.equations.two-step',
            'algebra.notation.write',
            'algebra.expressions.like-terms',
            'ext.arith.fractions',
            'algebra.formulae.rearrange',
            'ext.arith.signed',
        ],
    },
};

test('C-196/C-197 the review keys are mirrored; the diagnostic keys are accepted and kept OUT of the mirror', () => {
    assert.deepEqual(Object.keys(REVIEW_KEYS).sort(), Object.keys(REVIEW_BODY).sort());
    assert.deepEqual([...DIAGNOSTIC_KEYS, DIAGNOSTIC_SKILLS_KEY].sort(), Object.keys(DIAG_BODY).sort());
    const body = { ...MIXED_BODY, ...REVIEW_BODY, ...DIAG_BODY };
    const plan = planPracticeRegistry(practiceRegistry(body));
    assert.equal(plan.ok, true, plan.errors.join('; '));
    assert.deepEqual(plan.mirror.settings, { ...MIXED_BODY, ...REVIEW_BODY }, 'the review keys, and no diagnostic key');
    // Each half alone is fine too (all or none applies per family).
    const reviewOnly = planPracticeRegistry(practiceRegistry({ ...MIXED_BODY, ...REVIEW_BODY }));
    assert.deepEqual(reviewOnly.mirror.settings, { ...MIXED_BODY, ...REVIEW_BODY });
    // Review keys without the optional families: 7 + 10 keys, 0091's count.
    const { dol_practice_items: _d, ...noDol } = MIXED_BODY;
    const bare = planPracticeRegistry(practiceRegistry({ ...noDol, ...REVIEW_BODY }));
    assert.deepEqual(Object.keys(bare.mirror.settings).length, Object.keys(noDol).length + 10);
    const diagOnly = planPracticeRegistry(practiceRegistry({ ...MIXED_BODY, ...DIAG_BODY }));
    assert.deepEqual(diagOnly.mirror.settings, MIXED_BODY, 'no diagnostic key reaches mixed_settings');
});

test('C-196/C-197 the review and diagnostic keys: all or none, and check L\'s bounds — each refused by name', () => {
    const refuse = (extra, re) => {
        const plan = planPracticeRegistry(practiceRegistry({ ...MIXED_BODY, ...extra }));
        assert.equal(plan.ok, false, `accepted ${JSON.stringify(extra)}`);
        assert.match(plan.errors.join('; '), re);
    };
    const { review_min_fill: _f, ...nine } = REVIEW_BODY;
    refuse(nine, /review_\* keys must be all ten or none; missing review_min_fill/);
    refuse({ ...REVIEW_BODY, review_extra: 1 }, /outside the agreed twenty-six: review_extra/);
    refuse({ ...REVIEW_BODY, review_items_max: 0 }, /review_items_max is malformed/);
    refuse({ ...REVIEW_BODY, review_items_max: 2.5 }, /review_items_max is malformed/);
    refuse({ ...REVIEW_BODY, review_items_max: 51 }, /review_items_max must be at most 50/);
    assert.equal(planPracticeRegistry(practiceRegistry({ ...MIXED_BODY, ...REVIEW_BODY, review_items_max: 50 })).ok, true, '50 is allowed');
    refuse({ ...REVIEW_BODY, review_retry_after_wrong: -1 }, /review_retry_after_wrong is malformed/);
    assert.equal(planPracticeRegistry(practiceRegistry({ ...MIXED_BODY, ...REVIEW_BODY, review_retry_after_wrong: 0 })).ok, true, 'zero re-tries is allowed');
    refuse({ ...REVIEW_BODY, review_focus_share: 1.2 }, /review_focus_share is malformed/);
    refuse({ ...REVIEW_BODY, review_min_fill: true }, /review_min_fill is malformed/);
    refuse({ ...REVIEW_BODY, review_pulled_step_up: 'no' }, /review_pulled_step_up is malformed/);
    refuse({ ...REVIEW_BODY, review_pull_order: 'stalest' }, /review_pull_order is malformed/);
    refuse({ ...REVIEW_BODY, review_pulled_step_up: true }, /review_pulled_step_up: true is not built/);
    refuse({ ...REVIEW_BODY, review_pulled_moves_due: true }, /review_pulled_moves_due: true is not built/);
    const { diagnostic_skills: _s, ...four } = DIAG_BODY;
    refuse(four, /diagnostic keys must be all five or none; missing diagnostic_skills/);
    refuse({ ...DIAG_BODY, diagnostic_extra: 1 }, /outside the agreed twenty-six: diagnostic_extra/);
    refuse({ ...DIAG_BODY, diagnostic_items_per_skill: 0 }, /diagnostic_items_per_skill must be/);
    refuse({ ...DIAG_BODY, diagnostic_tiers: [] }, /diagnostic_tiers must be/);
    refuse({ ...DIAG_BODY, diagnostic_tiers: ['D', 'D'] }, /diagnostic_tiers must be/);
    refuse({ ...DIAG_BODY, diagnostic_tiers: ['X'] }, /diagnostic_tiers must be/);
    refuse({ ...DIAG_BODY, diagnostic_class_threshold: 0 }, /diagnostic_class_threshold must be/);
    refuse({ ...DIAG_BODY, diagnostic_false_secure_tries: 1.5 }, /diagnostic_false_secure_tries must be/);
    refuse({ ...DIAG_BODY, diagnostic_skills: [] }, /diagnostic_skills must be an object/);
    refuse({ ...DIAG_BODY, diagnostic_skills: { 'algebra.solving': ['ext.arith.signed'] } }, /not a chain id/);
    refuse({ ...DIAG_BODY, diagnostic_skills: { 'chain.a': [] } }, /must be a non-empty list/);
    refuse({ ...DIAG_BODY, diagnostic_skills: { 'chain.a': ['ext.arith.signed', 'ext.arith.signed'] } }, /lists a skill twice/);
    refuse({ ...DIAG_BODY, diagnostic_skills: { 'chain.a': ['Not An Id'] } }, /is not a skill or ext id/);
});
