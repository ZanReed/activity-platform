# Graph-kit board dark-theming

> **Doc status (checked 2026-11-30): SHIPPED.** The theming is live. Read it as the design record: where it and the code differ, the code wins, and STATE.md says what is live now. Any published page, R2 step, `publish-activity`, `ingest-submission` or `STORAGE_SCHEMA_VERSION` it names died at S9 (2026-08-14) and is history.

> ⚠ **INFRASTRUCTURE ANNOTATION (drift audit 2026-08-18).** The dark-theming work is live and
> correct. Two things below are historical; a third claim made here on the first pass was WRONG
> and is retracted immediately below.
>
> **Historical:** the delivery mechanism this status line names — **R2-hosted kits** (`NNS6KNUS`,
> `NXZNIEUK`), the kit manifest, and `upload:graph-kit` — died at S9 Drop 4 and the D-13 teardown
> (2026-08-15). The kit is now built from the workspace and shipped as an **app-bundled lazy
> chunk**: the viewer reaches each widget through its own graph-kit subpath
> (`packages/viewer/src/blocks/kitSurfaces.ts`, since review D1 on 2026-11-26; it was the
> barrel before), the editor through the barrel. No upload step exists for a kit change. Likewise
> `renderDataPlotSvg` is described below as "a renderer static SVG" — `packages/renderer` is gone;
> it lives in `packages/graph-kit/src/static-svg/`.
>
> ✅ **AND THE VIEWER IS FINE — a claim in the first version of this annotation was WRONG and is
> retracted.** It asserted that the sentence below ("published falls back to light until
> published-dark ships") had become a live gap inherited by the viewer, on the reasoning that
> `--gk-board-*` is editor-only. Disproved the same day in a real browser: at `/dev/viewer` in
> dark mode the board draws `#94a3b8` / `#cbd5e1` — the **dark** palette — because on screen the
> board is drawn by `detectBoardTheme` + `boardColors()`, a JS mechanism that reads the computed
> `color-scheme` and never touches those custom properties. The SVG that DOES read them is the
> **print twin**, `display:none` on screen and revealed only for print, where the light fallbacks
> are the correct values. The editor defines the tokens because the editor shows that same static
> SVG on screen as the DataPlotView preview. Two surfaces, two mechanisms, both correct. Full
> evidence and the trap that produced the false claim: docs/HISTORY.md, "NOT A GAP — viewer data plots" (archived from TODOS 2026-08-23).

Status: ✅ **SHIPPED + DEPLOYED 2026-07-19** (the queued deploy ran same day — kits `NNS6KNUS` then `NXZNIEUK` with the color pass; see [HISTORY.md](../HISTORY.md)).
The live graph-kit boards (interactive graph, point/system answer, display,
number-line, dot/histogram/box plots) now self-theme dark in the editor and
re-color on a live toggle; the calculator opts out (light unit); light is
pixel-identical. Commits `6879e2a` (1) · `2a9ed9f` (2) · `b4661e7` (3) ·
`89d7e60` (4). **The editor DATA-PLOT preview** (`DataPlotView` →
`renderDataPlotSvg`, a renderer static SVG, not a board) is now ALSO themed
(`d5a9afb`): the SVG emits its structural colors as `var(--gk-board-*, lightHex)`
and editor.css defines the dark values, so it themes from the cascade (published
falls back to light until published-dark ships). The deferred
slice flagged by [graph-kit-color.md](graph-kit-color.md)
and [dark-mode.md](dark-mode.md): make the graph / number-line / data-plot
**boards** render dark so they stop being light-on-dark in the editor. Builds on
[graph-colors.ts](../../packages/graph-kit/src/graph-colors.ts) (the unified color
source). Rulings (§D): **D2** boards self-detect theme (no caller plumbing);
**D3** the calculator opts out (stays a light unit); **D4** re-init on theme change.

## Problem

The graph-kit color pass consolidated CONTENT colors (curve/answer/fit/drawables)
into `graph-colors.ts`, but a graph in the editor still renders on a **white
board** with a light grid and black axes — jarring inside the dark editor. Two
gaps: the board's STRUCTURAL colors (bg, grid, axis, tick labels) are JSXGraph
**defaults** (never configured), and nothing tells a board what theme it's in.

## The mechanism — self-detect (D2), and why the scope fork dissolves

The board reads its own container's effective `color-scheme` (which the app's
`light-dark()` mechanism already sets on `:root`, covering system pref AND the
toggle). No theme param threaded through the ~8 mount fns or their two
integration paths (editor NodeViews + published runtime).

```
   detectBoardTheme(container) -> 'light' | 'dark'
     cs = getComputedStyle(container).colorScheme
     'dark'                    -> dark    (explicit toggle, or published-dark later)
     'light'                   -> light
     'light dark' | 'normal'   -> matchMedia('(prefers-color-scheme: dark)')

   ┌─────────────┬──────────────────────────┬───────────────────────┐
   │ surface     │ color-scheme context     │ board self-detects     │
   ├─────────────┼──────────────────────────┼───────────────────────┤
   │ editor      │ app sets it (light-dark) │ dark now ✓             │
   │ published   │ none yet (dark deferred) │ light (unchanged) ✓    │
   │ published   │ WHEN published-dark ships │ dark, automatically ✓  │
   └─────────────┴──────────────────────────┴───────────────────────┘
```

So "editor-only vs published" isn't a real fork: one self-detecting mechanism
serves both. Editor lights up now; published stays byte-identical in behavior and
lights up for free whenever it gets a dark context. Zero caller changes.

## Light stays pixel-identical BY CONSTRUCTION

Only **override** structural colors when dark is detected. In light, leave
JSXGraph's defaults untouched (`grid #c0c0c0`, `axis/labels #666666`, white bg).
So `if (theme === 'dark') { set dark grid/axis/bg/label }` — light = no explicit
set = default = identical. No need to capture/replicate JSXGraph's default hexes;
value-identity is free.

## Theme-aware vs theme-independent roles

```
   THEME-AWARE (need a dark value)          THEME-INDEPENDENT (stay as-is)
   ─────────────────────────────────        ──────────────────────────────
   boardBg   white  → ~slate-950            CURVE   blue    (reads on dark)
   grid      #c0c0c0→ ~slate-800            ANSWER  violet
   axis      #666666→ ~slate-400            FIT     green
   label     #666666→ ~slate-300/400        ANSWER_FILL light-purple
   SCATTER   #0f172a→ light (near-black,     box-plot FILL light-blue
             invisible on dark)             DRAWABLE_PALETTE (curated)
   INK       #1e293b→ light                 SYSTEM_BOUNDARY_COLORS
   OPEN_FILL white  → the DARK boardBg       EXPRESSION_PALETTE
             (hollow points fill w/ bg)
```

The near-black/white roles (SCATTER, INK, OPEN_FILL) are "content" but must flip:
a near-black scatter dot is invisible on dark, and an open/hollow point fills with
the board bg to read as hollow (so OPEN_FILL = boardBg, theme-dependent). The
vivid content colors read fine on dark and stay put (no restyle).

## graph-colors.ts shape

These are JS hex for JSXGraph (no CSS `light-dark()`), so a resolver, not a var:

```
   detectBoardTheme(container): 'light' | 'dark'        // the reader

   // structural + the near-black/white content roles, keyed by theme.
   // light values match today's (JSXGraph defaults / current consts) so light
   // is untouched; only dark is new.
   boardColors(theme): { bg, grid, axis, label, scatter, ink, openFill }
```

The vivid content roles (CURVE/ANSWER/FIT/…) stay as the existing plain exports.

## Calculator opts out (D3)

The calculator's chrome is deliberately light-only (`--gk-*` light; calculator-
dark deferred). Its internal graphing board must NOT self-detect dark, or you get
a dark board in a light panel. `createBoard(container, { forceTheme?: 'light' })`
— the calculator passes `forceTheme: 'light'`; everything else self-detects. The
whole calculator stays a coherent light unit until the calculator-dark slice.

## Reactivity (D4) — re-init on theme change

JSXGraph bakes colors at init. On a live toggle, re-init (reuses the NodeViews'
existing remount path). Split of responsibility keeps graph-kit param-free:
- **graph-kit**: self-detect at init (static render). No listeners inside the kit.
- **editor**: a small app-side `useThemeEpoch()` (subscribes to `lib/theme.ts` +
  matchMedia) bumps a remount key on theme change, folded into the 3 board
  NodeViews' existing `formulaEpoch`/config remount. Published needs none (no
  toggle). Cost: a toggle mid-interaction resets that board's transient state —
  rare, editor-only, acceptable.

## Slices

1. **`graph-colors.ts`** — `detectBoardTheme()` + `boardColors(theme)` (dark
   structural + scatter/ink/openFill; light values == today). Unit tests: the
   detector's branch table + light values unchanged.
2. **JSXGraph boards** (board.ts, number-line-board.ts) — resolve theme at init;
   when dark, set explicit grid/axis/bg/label attrs + use `boardColors` for
   scatter/ink/openFill. `createBoard` gains `forceTheme`; the calculator passes
   `'light'`.
3. **data-plot boards** (data-plot-board.ts) — same theme resolution for the
   SVG structural colors (grid/axis/label/bg).
4. **Editor reactivity** — `useThemeEpoch()` hook; wire into InteractiveGraphView
   / NumberLineView / DataPlotView remount keys.
5. **Verify + deploy. DONE (verify) / QUEUED (deploy).** Verified: interactive
   graph point-board self-detects `#94a3b8` axis dark / `#666666` light; display
   board dark; number-line `#94a3b8`/`#cbd5e1` dark; live data-plot dark (`/dev`
   screenshot); calculator stays light; a live toggle remounts + re-colors
   (`/playground`); light pixel-identical (only dark overrides). 350 graph-kit +
   656 app tests green. **Deploy train (AUTHOR): `pnpm upload:graph-kit` → commit
   the regenerated manifest → `pnpm deploy:publish`.** The kit re-hashes, but
   published interactive boards self-detect LIGHT (no dark context yet) so
   rendering is unchanged; NO wire / ingest / schemaVersion change.

## Verification

- **Light untouched**: light-mode boards render identical (no explicit structural
  set in light) — eyeball + the graph-kit suite stays green.
- **Dark**: each board type (interactive graph, point/system answer, display,
  number-line, dot/histogram/box plots) renders dark with a readable grid/axis,
  light labels, vivid content, hollow points reading hollow. `/dev/*` benches
  (now theme-aware after item 3) + `/playground`.
- **Detector unit test**: the color-scheme → theme branch table (dark / light /
  'light dark'+matchMedia / normal).
- **Calculator**: stays fully light (chrome + board) in dark editor.
- **Reactivity**: toggle light↔dark with a graph mounted → board re-colors.
- Boards render into JSXGraph/SVG (no snapshot tooling) → browser eyeball is
  authoritative; the in-app pane's 0×0 quirk means use real Chrome / Playwright.

## Deferred (still)

- **Renderer static previews / published-page dark** (renderer runtime + styles.ts
  + `data-plot-svg.ts` / `graph-svg.ts`). This is where the **editor data-plot
  preview** lives too: `DataPlotView` renders `renderDataPlotSvg` (a pure renderer
  string), so it can't self-detect like a mounted board. Recommended technique:
  have the renderer SVG emit its STRUCTURAL colors as CSS custom properties with
  light-hex fallbacks (`stroke="var(--gk-board-axis, #64748b)"`) — the SVG is real
  DOM, so it picks up the theme from the cascade; the editor defines the dark
  values, published falls back to light until published-dark ships. One change
  serves the editor preview AND published pages. (The LIVE data-plot board is
  already themed — slice 3.)
- **Calculator dark** (chrome `--gk-*` dark re-point + its board opts back in).
- **Published-page interactive boards** are already *ready* — self-detect fires
  automatically once a published page sets a dark `color-scheme`.
