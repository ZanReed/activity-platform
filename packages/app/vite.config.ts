import { LANDING_ROUTES } from './src/lib/landingPaths';
import { type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'node:path';
import { copyFileSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { STUB_LANE_SUPABASE_URL } from './e2e/helpers/e2eOrigins';
import { playtestScenarios } from './vite.playtest';

// ------------------------------------------------------------------
// MathLive fonts, self-hosted in the app bundle (2026-08-14, D-13 station).
//
// graph-kit's mathlive-setup.ts derives the fonts URL as a SIBLING of its own
// chunk: `new URL('mathlive-fonts/v<ver>/', import.meta.url)`. That logic was
// written for the R2-hosted kit, where the fonts really were uploaded next to
// it. Post-S9 the kit is app-bundled, so on the production origin (https, not
// localhost) the derived path is `<origin>/assets/mathlive-fonts/v<ver>/` —
// which did not exist in dist. Every math field a student opened on the
// deployed app 404'd its glyph fonts and fell back to system glyphs. Dev never
// showed it (localhost takes the CDN branch), and the D-13a r2.dev grep never
// caught it (the bad URL isn't r2.dev).
//
// This plugin makes the derived path true again: it copies the installed
// mathlive's woff2 files to dist/assets/mathlive-fonts/v<version>/ at build
// close. MA-D7's rationale carries over unchanged — no CDN on the student
// path, where a school firewall blocking jsDelivr would leave equations in
// fallback glyphs. The SW's existing /assets/ CacheFirst rule covers the
// fonts automatically; the versioned directory preserves the "name IS the
// version" immutability that rule relies on (font FILEnames aren't hashed,
// but the path is version-pinned).
//
// The version guard below turns mathlive-setup.ts's "MUST stay in step"
// comment into an enforced check (P11): if the installed mathlive's version
// no longer matches the MATHLIVE_VERSION constant, the BUILD fails, instead
// of the copied directory and the derived URL silently diverging.
// ------------------------------------------------------------------
function mathliveFonts(): Plugin {
  return {
    name: 'activity:mathlive-fonts',
    apply: 'build',
    closeBundle() {
      const require = createRequire(
        path.resolve(__dirname, '../graph-kit/package.json'),
      );
      const mathliveDir = path.dirname(require.resolve('mathlive'));
      const installed = (
        JSON.parse(readFileSync(path.join(mathliveDir, 'package.json'), 'utf8')) as {
          version: string;
        }
      ).version;
      const setupSrc = readFileSync(
        path.resolve(__dirname, '../graph-kit/src/mathlive-setup.ts'),
        'utf8',
      );
      const constant = setupSrc.match(/MATHLIVE_VERSION = '([^']+)'/)?.[1];
      if (constant !== installed) {
        throw new Error(
          `mathlive-setup.ts pins MATHLIVE_VERSION '${constant}' but the installed ` +
            `mathlive is ${installed} — bump the constant (and this copy step follows), ` +
            'or the derived fonts URL will point at a directory that does not exist.',
        );
      }
      const fontsSrc = path.join(mathliveDir, 'fonts');
      const fontsDest = path.resolve(
        __dirname,
        `dist/assets/mathlive-fonts/v${installed}`,
      );
      mkdirSync(fontsDest, { recursive: true });
      const files = readdirSync(fontsSrc).filter((f) => f.endsWith('.woff2'));
      if (files.length === 0) {
        throw new Error(`no .woff2 files under ${fontsSrc} — mathlive layout changed?`);
      }
      for (const f of files) {
        copyFileSync(path.join(fontsSrc, f), path.join(fontsDest, f));
      }
      this.info(`copied ${files.length} MathLive fonts -> assets/mathlive-fonts/v${installed}/`);
    },
  };
}

// ------------------------------------------------------------------
// auth-js's three never-executed modules (2026-10-04, shell-slimming rung 2).
//
// GoTrueClient statically imports the WebAuthn ceremony, the web3 (ethereum)
// sign-in helpers and the whole service-role admin API. This app signs in with
// Google OAuth and calls four auth methods, so none of that ever ran — and it
// rode in the entry chunk: 156.48 -> 151.82 KiB gz with these three replaced.
//
// A PLUGIN, not resolve.alias, because these are RELATIVE imports made from
// inside auth-js ('./lib/webauthn'); an alias matches the specifier text only
// and would catch any package's './lib/webauthn'. This hook matches on the
// RESOLVED file, and only when the importer is auth-js itself — so the admin
// stub's own deep imports of auth-js's fetch/errors pass straight through.
//
// The stubs' headers carry the audited contract. The one that matters:
// ordinary signOut() goes through `this.admin.signOut`, so the admin stub
// keeps that single method, verbatim.
//
// ⚠ BUILD AND VITEST ONLY. `vite dev` pre-bundles supabase-js with esbuild,
// where this hook does not run, so the dev server loads the real modules.
// That is harmless — the stubs remove code nothing calls — and the e2e lanes
// run against the built dist, which is where the stubs are proven.
// ------------------------------------------------------------------
const AUTH_JS_DEAD_MODULES: Record<string, string> = {
  'dist/module/lib/webauthn.js': './src/lib/supabase-stubs/auth-webauthn.ts',
  'dist/module/lib/web3/ethereum.js': './src/lib/supabase-stubs/auth-web3-ethereum.ts',
  'dist/module/GoTrueAdminApi.js': './src/lib/supabase-stubs/auth-admin-api.ts',
};
const AUTH_JS_DIR = /[\\/]@supabase[\\/]auth-js[\\/]/;

function authJsDeadModules(): Plugin {
  return {
    name: 'activity:auth-js-dead-modules',
    enforce: 'pre',
    async resolveId(source, importer, options) {
      // Vitest resolves a bare '@supabase/auth-js' to its CJS build (the
      // package has no exports map, and SSR resolution takes `main`), whose
      // internal require() calls never reach this hook — so the unit rows
      // would exercise the real modules. Pointing the bare specifier at the
      // ESM entry is a no-op for the browser build, which already takes it.
      if (source === '@supabase/auth-js') {
        return this.resolve(
          '@supabase/auth-js/dist/module/index.js',
          path.resolve(__dirname, 'src/main.tsx'),
          { ...options, skipSelf: true },
        );
      }
      if (!importer || !source.startsWith('.') || !AUTH_JS_DIR.test(importer)) return null;
      const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
      if (!resolved) return null;
      const id = resolved.id.split(path.sep).join('/');
      for (const [suffix, stub] of Object.entries(AUTH_JS_DEAD_MODULES)) {
        if (id.endsWith(`/@supabase/auth-js/${suffix}`)) return path.resolve(__dirname, stub);
      }
      return null;
    },
  };
}

// Tailwind v4 ships as a Vite plugin — no PostCSS config, no tailwind.config.js.
// All theme customization (if any) goes in src/index.css via @theme directives.
//
// The @/ alias resolves to src/. Workspace deps (@activity/schema,
// @activity/renderer) resolve via pnpm's symlinks — no Vite config needed
// for those, just package.json dependencies entries with workspace:*.
// ---------------------------------------------------------------------------
// REACT-ROUTER'S PRODUCTION BUILD (shell-slimming rung 3, 2026-10-18).
//
// react-router 7's package.json `exports` send every bundler condition to
// dist/development; its dist/production twin ships unused in library mode. The
// two are the same code except `ENABLE_DEV_WARNINGS` (true / false), so the
// production build is the development one with its dev-warning branches and
// the default error screen's developer hint left out: ~0.5 KiB gz off the
// student shell. Applied to `vite build` only — the dev server and the tests
// keep the development build and its warnings. Resolved from the installed
// package, so an upgrade follows; the perf budget's "shell is free of
// react-router's development build" row fails if this stops applying.
// ---------------------------------------------------------------------------
function reactRouterProductionBuild(): Plugin {
  const pkg = createRequire(path.resolve(__dirname, 'package.json')).resolve(
    'react-router/package.json',
  );
  const production = path.join(path.dirname(pkg), 'dist/production/index.mjs');
  return {
    name: 'activity:react-router-production',
    apply: 'build',
    enforce: 'pre',
    resolveId(source) {
      return source === 'react-router' ? production : null;
    },
  };
}

// ---------------------------------------------------------------------------
// Route preload by URL (shell-size review R5, 2026-11-13).
//
// Home and JoinClass are lazy routes, so on its own a visit to `/` would fetch
// the entry, run it, and only then ask for the Home chunk: a second round trip
// before first paint. This plugin closes that gap. At build time it finds each
// listed route's chunk (and that chunk's static imports beyond the entry), and
// writes a small inline script into index.html that adds
// <link rel="modulepreload"> for them when location.pathname matches, so the
// route chunk downloads IN PARALLEL with the entry.
//
// Build-only and fail-loud: a listed route that has no chunk (renamed, or made
// static again) stops the build rather than shipping a page that preloads
// nothing. check-perf-budget.mjs re-reads dist/index.html and pins the map.
// ---------------------------------------------------------------------------
// The list lives in src/lib/landingPaths.ts (also read by landingRoutes.ts
// and the budget check), so the three cannot disagree.

function routePreload(): Plugin {
  return {
    name: 'activity:route-preload',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(_html, ctx) {
        const bundle = ctx.bundle;
        if (!bundle) return undefined;
        const chunks = Object.values(bundle).filter(
          (c): c is Extract<typeof c, { type: 'chunk' }> => c.type === 'chunk',
        );
        const entry = chunks.find((c) => c.isEntry);
        const inEntry = new Set<string>();
        const walk = (file: string, into: Set<string>) => {
          if (into.has(file)) return;
          into.add(file);
          const c = chunks.find((x) => x.fileName === file);
          for (const dep of c?.imports ?? []) walk(dep, into);
        };
        if (entry) walk(entry.fileName, inEntry);
        const map = LANDING_ROUTES.map(({ route, path: pattern }) => {
          const chunk = chunks.find((c) => c.facadeModuleId?.endsWith('/' + route));
          if (!chunk) {
            throw new Error(
              `activity:route-preload: no chunk for ${route}. It was renamed or made a ` +
                'static import again; update src/lib/landingPaths.ts.',
            );
          }
          const files = new Set<string>();
          walk(chunk.fileName, files);
          return [pattern, [...files].filter((f) => !inEntry.has(f))] as const;
        });
        const script =
          '(function(){try{var p=location.pathname,m=' +
          JSON.stringify(map) +
          ';for(var i=0;i<m.length;i++)if(new RegExp(m[i][0]).test(p)){' +
          "for(var j=0;j<m[i][1].length;j++){var l=document.createElement('link');" +
          "l.rel='modulepreload';l.setAttribute('data-route-preload','');l.href='/'+m[i][1][j];" +
          'document.head.appendChild(l)}break}}catch(e){}})();';
        return [
          {
            tag: 'script',
            attrs: { 'data-route-preload': '' },
            children: script,
            injectTo: 'head',
          },
        ];
      },
    },
  };
}

// ---------------------------------------------------------------------------
// Preload lists leave out the shell (review E1, 2026-11-29).
//
// Every chunk with a dynamic import carries a list of the files to preload
// with it (__vite__mapDeps). Written for Vite 8 (e3b21e31), which splits the
// shell into the entry plus shared chunks index.html modulepreloads and lists
// ALL of them in every such chunk — bytes for files the page loaded before any
// lazy code could run (the preload helper skips them at runtime anyway: each
// already has its <link rel="modulepreload"> in index.html). Vite 8 was
// reverted (217a7216; Vite stays on 6 by the author's ruling of 2026-11-30):
// under Vite 6 the shell is the entry chunk alone, so this plugin removes
// little or nothing today. It is kept, guarded, for the day Vite 8 is
// revisited (review of fixes N3, 2026-12-04). This plugin records the shell's
// files as the bundle is generated, before Vite writes the lists, and
// resolveDependencies below drops them from the LAZY chunks' lists only.
// ⚠ Vite calls resolveDependencies for index.html too (hostType 'html'), to
// write those very modulepreload tags; that call is passed through untouched,
// or the shell's own preloads vanish and a cold load waterfalls (found by the
// E1 review; check-perf-budget's "index.html modulepreloads the shell" row
// pins it). Fail-loud: a list written before the record exists means the hook
// order changed, and the build stops instead of silently shipping the long
// lists. The record is reset at each build start, so watch mode re-arms it.
// ---------------------------------------------------------------------------
const shellChunkFiles = new Set<string>();
let shellChunksRecorded = false;
function shellPreloadDedupe(): Plugin {
  return {
    name: 'activity:shell-preload-dedupe',
    apply: 'build',
    buildStart() {
      shellChunksRecorded = false;
    },
    generateBundle: {
      order: 'pre',
      handler(_opts, bundle) {
        shellChunkFiles.clear();
        const chunks = Object.values(bundle).filter(
          (c): c is Extract<typeof c, { type: 'chunk' }> => c.type === 'chunk',
        );
        const walk = (file: string) => {
          if (shellChunkFiles.has(file)) return;
          shellChunkFiles.add(file);
          for (const dep of chunks.find((x) => x.fileName === file)?.imports ?? []) walk(dep);
        };
        const entry = chunks.find((c) => c.isEntry);
        if (entry) walk(entry.fileName);
        shellChunksRecorded = true;
      },
    },
  };
}
function withoutShellChunks(
  _file: string,
  deps: string[],
  ctx: { hostType: 'html' | 'js' },
): string[] {
  if (ctx.hostType === 'html') return deps;
  if (!shellChunksRecorded) {
    throw new Error(
      'activity:shell-preload-dedupe: a preload list was written before the shell was ' +
        'recorded. The generateBundle hook order changed; fix the plugin, do not delete it.',
    );
  }
  return deps.filter((d) => !shellChunkFiles.has(d));
}

export default defineConfig({
  // The build's commit, stamped onto each number-facts session (ER-24) so a
  // "it didn't save" report can be tied to the code that ran. Cloudflare Pages
  // sets CF_PAGES_COMMIT_SHA at build time; anything else is a dev build. Only
  // the lazy facts chunk reads it.
  define: {
    __APP_BUILD__: JSON.stringify((process.env.CF_PAGES_COMMIT_SHA ?? 'dev').slice(0, 12)),
  },
  plugins: [
    react(),
    tailwindcss(),
    mathliveFonts(),
    authJsDeadModules(),
    reactRouterProductionBuild(),
    routePreload(),
    shellPreloadDedupe(),
    // Dev-server only, and only in --mode playtest|replay: record/replay
    // endpoints for the no-sign-in playtest (vite.playtest.ts).
    playtestScenarios(),
    // ------------------------------------------------------------------
    // Service worker (S6 V8, rulings S6-5 / S6-11).
    //
    // PRECACHE IS THE NAVIGATION DOCUMENT AND NOTHING ELSE. The obvious
    // reading of "shell-only precache" is a glob over the entry chunks, but
    // this app's entry is ~3 MB (the editor and the viewer share one bundle
    // today), and a glob wide enough to catch it also catches sibling chunks
    // nobody on a given route needs. Every asset filename is content-hashed
    // and therefore immutable, so CacheFirst at runtime gives the same offline
    // result while downloading exactly what the student actually opened —
    // which is what S6-11 was protecting. A student who has used the viewer
    // once can reopen it offline; nobody pays for the editor they never see.
    //
    // THE API IS DELIBERATELY NOT CACHED HERE. The Cache API keys by URL and
    // ignores auth, and this platform serves a per-student SHUFFLED document
    // from one URL — a cached response is the wrong student's paper. The
    // document a student needs offline is kept by the page instead, per user,
    // in the store's document cache (documentCache.ts), where the sign-out
    // purge and the boot sweep already reach it.
    // ------------------------------------------------------------------
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: null, // registered explicitly in main.tsx
      // A worker in dev diverges from the generated one, so specs that pass
      // against it prove nothing about what ships (V9 runs the preview build).
      devOptions: { enabled: false },
      manifest: false, // not an installable PWA; this is offline resilience
      workbox: {
        globPatterns: ['index.html'],
        navigateFallback: 'index.html',
        // Never answer a function call from the cache — see the note above.
        navigateFallbackDenylist: [/^\/functions\//],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        runtimeCaching: [
          {
            // Hashed build assets: the name IS the version, so a hit can never
            // be stale and a miss is a genuinely new file.
            urlPattern: ({ url, sameOrigin }) =>
              sameOrigin === true && url.pathname.startsWith('/assets/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'activity-viewer:cache:shell',
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
              // THE OFFLINE-REOPEN FIX (S9 Drop 5, D-9). Static hosts send
              // `Vary: Origin` on assets (vite preview does; CDNs can), and
              // Cache.match HONORS Vary — so a parse-time <script type=
              // module>/<link> request, whose Origin-header shape differs
              // from the stored key's, MISSES the cache and goes to the dead
              // network. That was the S6 V9 mystery ("fetch() 200s while
              // parse-time dies with ERR_FAILED"): page-script fetch happens
              // to match the stored shape; parse-time requests don't. These
              // files are content-hashed and immutable — the hash IS the
              // identity — so Vary carries no information here. Proven
              // red→green by the server-stop rows in sw/service-worker.e2e.ts.
              matchOptions: { ignoreVary: true },
            },
          },
        ],
      },
    }),
  ],
  // ------------------------------------------------------------------
  // Build manifest (S8). `scripts/check-perf-budget.mjs` reads
  // dist/.vite/manifest.json to identify the ENTRY chunk and its CSS
  // deterministically, instead of scraping dist/index.html for whatever
  // <script> happens to be there. It also powers the per-chunk attribution
  // in a failed budget's error message: a red budget must say WHAT grew,
  // not merely that something did, or every red becomes an archaeology
  // session and the budget gets raised instead of investigated.
  //
  // The manifest is a build artifact only — it ships in dist/ but nothing
  // at runtime reads it, and the service worker does not precache it.
  // ------------------------------------------------------------------
  build: {
    manifest: true,
    // Shell-size review R4 (2026-11-13): every supported browser (Chromebook
    // Chrome, current Safari and Firefox) has native modulepreload, so Vite's
    // polyfill was ~0.26 KiB gz of the student shell doing nothing.
    modulePreload: { polyfill: false, resolveDependencies: withoutShellChunks },
  },
  // ------------------------------------------------------------------
  // Vitest. This block exists for exactly ONE reason, and the reason is a
  // corrected claim (2026-08-18, shell-slimming slice 1).
  //
  // The eng review recorded "vitest parity — DISSOLVED by inspection: the app
  // has no separate vitest config, so vitest reads vite.config.ts and the
  // alias applies for free." Half true, and the wrong half was load-bearing.
  // Vitest DOES read this file — but it EXTERNALIZES node_modules by default,
  // loading them through Node's own resolver, which knows nothing about
  // resolve.alias. So supabase-js's internal `import '@supabase/realtime-js'`
  // kept resolving to the REAL package under vitest, and every stub assertion
  // would have been quietly testing the vendor library instead of the stub.
  //
  // It was caught by the anti-vacuity row in
  // src/__tests__/supabaseStubs.test.ts ("the alias is actually in force"),
  // which exists precisely because a stub test that silently exercises the
  // real library is the P9 failure this arc keeps re-learning. Inlining the
  // one package puts it through Vite's transform pipeline, where the alias
  // lives. Nothing else needs inlining: no other dependency is aliased.
  // ------------------------------------------------------------------
  //
  // `defineConfig` comes from 'vitest/config' so `test` is typed. Until
  // 2026-11-27 this needed a cast: vitest 1.6 typed that helper against vite
  // 5 while the app builds on vite 6. vitest 5 types it against vite 6. One
  // config file still (not a separate vitest.config.ts), so the alias has one
  // home.
  test: {
    // NO UNIT TEST REACHES A NETWORK (2026-10-18). Vitest loads .env.local,
    // which points at the LIVE project, so an unmocked data call in a test
    // used to send a real request to production (and made verify flaky).
    // Two layers: the setup file refuses every fetch/XHR/WebSocket and FAILS
    // the test that tried, naming the URL; and `env` repoints the client at
    // the stub lanes' dead origin, so anything that slips past the setup file
    // still cannot reach live. Reasoning: src/test/noNetwork.setup.ts.
    setupFiles: ['./src/test/noNetwork.setup.ts', './src/test/forgetLoads.setup.ts', './src/test/dateLocale.setup.ts'],
    // Child processes, not worker threads: under Node 24, stopping a worker
    // thread mid-import aborted the whole run (SIGABRT in node::cjs_lexer,
    // 2026-11-27). Forks is vitest's default since v2; stated so it stays.
    pool: 'forks',
    env: {
      VITE_SUPABASE_URL: STUB_LANE_SUPABASE_URL,
      VITE_SUPABASE_ANON_KEY: 'unit-test-anon-key-not-a-real-key',
    },
    server: {
      deps: {
        // auth-js is inlined for the same reason, one layer down: the
        // activity:auth-js-dead-modules plugin only sees modules that go
        // through Vite's pipeline.
        inline: ['@supabase/supabase-js', '@supabase/auth-js'],
      },
    },
  },
  // Default 5173 (the OAuth Site URL); a PORT env var overrides so a second
  // dev server (e.g. an agent-session preview) can run beside a manual one.
  server: {
    port: Number(process.env.PORT) || 5173,
    strictPort: Boolean(process.env.PORT),
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      // ------------------------------------------------------------------
      // THE SUPABASE SUB-CLIENT STUBS (2026-08-18 shell-slimming slice 1).
      // Full reasoning and rulings: docs/design/shell-slim-supabase.md.
      //
      // supabase-js's SupabaseClient imports every sub-client STATICALLY and
      // constructs realtime and storage in its constructor. Bundling follows
      // imports, not usage — so 22.7 KiB gz of websocket and storage code that
      // NO student session and (post-slice) no app code executes was riding in
      // the entry chunk, the one thing every student downloads before first
      // paint. Construction laziness cannot fix that; module substitution can,
      // and this is the only hook that reaches an import made from inside
      // node_modules.
      //
      // The stubs' own headers carry the audited contract (which methods run
      // on the login path and must stay silent, which fail loud, and where the
      // line numbers came from). Two things to know here:
      //   * The pinned EXACT version of @supabase/supabase-js in package.json
      //     is load-bearing — the stubs mirror internals, not public API —
      //     and scripts/tests/supabase-stub-pin.test.mjs fails the build if the
      //     installed version drifts from what the stubs were audited against.
      //   * The alias is RUNTIME-ONLY: TypeScript still types `.channel()` and
      //     `.storage.from()` as fully working, so the first signal is a
      //     runtime throw naming this file. Accepted deliberately (design doc
      //     §5bis) — a .d.ts override fighting supabase-js's own types costs
      //     more than the risk.
      //
      // Vitest reads this config (the app has no separate vitest config), so
      // unit tests exercise the stubs rather than the real packages. See the
      // `test` block above for the one thing that does NOT come for free.
      // ------------------------------------------------------------------
      '@supabase/realtime-js': path.resolve(
        __dirname,
        './src/lib/supabase-stubs/realtime-js.ts',
      ),
      '@supabase/storage-js': path.resolve(
        __dirname,
        './src/lib/supabase-stubs/storage-js.ts',
      ),
      // Shell-size review R2 (2026-11-13): no call sites; Edge Functions are
      // called with plain fetch (lib/edgeFunctions.ts). Header in the stub.
      '@supabase/functions-js': path.resolve(
        __dirname,
        './src/lib/supabase-stubs/functions-js.ts',
      ),
      // Shell-size review TR3 (2026-11-13): the Yjs co-editing binding, reached
      // only through extension-drag-handle, which never calls it without a
      // y-sync plugin. ~31 KiB gz off the editor. Header in the stub.
      '@tiptap/y-tiptap': path.resolve(
        __dirname,
        './src/lib/tiptap-stubs/y-tiptap.ts',
      ),
    },
  },
});
