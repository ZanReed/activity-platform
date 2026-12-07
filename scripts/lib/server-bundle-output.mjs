// =============================================================================
// scripts/lib/server-bundle-output.mjs — write a server bundle and its map apart
// (efficiency audit 2026-10, item 8, option A, ruled 2026-12-07)
// -----------------------------------------------------------------------------
// The two Edge Function bundles carried their source maps INLINE (base64, the
// bulk of each file), and every cold start of get-activity and check-activity
// downloaded and parsed it. The deployed bundle now holds code only, and the
// map is written to MAP_DIR (the inline map was 77–83% of each file), which is:
//   - OUTSIDE supabase/functions/, so no deploy ever uploads it;
//   - under the repo's gitignored `dist/` (the generated-output convention),
//     so it is never committed and never drifts;
//   - rebuildable for ANY commit: esbuild is deterministic, so
//     `git checkout <deployed commit> && pnpm bundle:<name>` writes the exact
//     map that matches the code that commit deployed (supabase/functions/
//     README.md → "Debugging: mapping a live stack trace"). Its sourcesContent is inline,
//     so the map stands alone wherever it is read.
// The bundle carries NO sourceMappingURL comment (esbuild's 'external' mode):
// a deployed file pointing at a map that is never deployed would only invite
// a failed fetch.
//
// The size returned is the CODE's bytes on disk only: that is what deploys,
// what the ceilings and the size-jump ledger measure (perf-budgets.mjs).
// =============================================================================

import { mkdir, writeFile } from 'node:fs/promises';
import { basename, dirname, relative, resolve } from 'node:path';

/** Where the maps go, relative to the repo root. */
export const MAP_DIR = 'dist/server-maps';

/**
 * @param {import('esbuild').BuildResult} result a build run with
 *   `write: false, sourcemap: 'external'`
 * @param {string} outFile the bundle's absolute path
 * @param {string} root the repo root
 * @returns {Promise<{ bytes: number, mapFile: string }>}
 */
export async function writeServerBundle(result, outFile, root) {
    const files = result.outputFiles ?? [];
    const code = files.find((f) => f.path === outFile);
    const map = files.find((f) => f.path === `${outFile}.map`);
    if (!code || !map) {
        throw new Error(`esbuild did not produce ${outFile} and its .map (got: ${files.map((f) => f.path).join(', ')})`);
    }
    // The LAST line only: a dependency may hold that string as a literal.
    if (code.text.trimEnd().split('\n').at(-1)?.startsWith('//# sourceMappingURL=')) {
        throw new Error(`${outFile} still names a source map; the bundle must carry code only`);
    }
    const mapDir = resolve(root, MAP_DIR);
    const mapFile = resolve(mapDir, `${basename(outFile)}.map`);
    // esbuild writes `sources` relative to the bundle's folder; re-root them
    // at the map's own folder so a tool reading the map finds the files.
    const parsed = JSON.parse(map.text);
    parsed.sources = parsed.sources.map((s) => relative(mapDir, resolve(dirname(outFile), s)));
    await mkdir(dirname(outFile), { recursive: true });
    await mkdir(mapDir, { recursive: true });
    await writeFile(outFile, code.contents);
    await writeFile(mapFile, JSON.stringify(parsed));
    return { bytes: code.contents.byteLength, mapFile };
}
