// =============================================================================
// styles.test.ts — the token-only guard for component CSS
// -----------------------------------------------------------------------------
// DESIGN.md: "Components use tokens only — a literal color/size/shadow in
// component CSS is a review-blocker." This makes that enforcement rather than
// a promise, for the same reason every other invariant here is a test: the
// rule holds for the first five components and quietly stops holding around
// the twentieth, and the failure (a hard-coded colour that ignores dark mode,
// or misses AA, or survives the print flatten) is invisible in light-mode
// review.
//
// COLOUR and SHADOW are absolute — every one must come from a token. Lengths
// are NOT, deliberately: hairline borders, content-relative `ch`/`em` sizing,
// and the @page margin have no token and should not get invented ones. The
// spacing SCALE is what matters, and that is what the token set covers.
// =============================================================================

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// Deep import, not the barrel: this is an internal helper with no consumer
// outside these guards, and export-reachability (policy P1) is right to
// refuse a barrel export that nothing in the product calls.
import { resolveBreakInside } from '../src/registry/printExpectations.js';
import {
  colorTokens,
  staticTokens,
  blockRegistry,
  registeredBlockTypes,
} from '../src/index.js';

const css = readFileSync(
  new URL('../src/styles/viewer.css', import.meta.url),
  'utf8',
);
/** Comments legitimately mention colours and values; strip before scanning. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');

describe('token-only component CSS', () => {
  it('contains no hex colour literals', () => {
    expect(code.match(/#[0-9a-fA-F]{3,8}\b/g) ?? []).toEqual([]);
  });

  it('contains no rgb/hsl colour literals', () => {
    expect(code.match(/\b(?:rgba?|hsla?)\s*\(/g) ?? []).toEqual([]);
  });

  it('contains no named colour literals', () => {
    // `transparent`, `inherit`, `currentColor`, and `none` are keywords, not
    // palette choices — a component saying "no background" is not picking one.
    const named = /(?<![\w-])(?:white|black|red|green|blue|orange|yellow|purple|gray|grey|silver|navy|teal)(?![\w-])/g;
    expect(code.match(named) ?? []).toEqual([]);
  });

  it('declares no raw box-shadow (shadows are tokens)', () => {
    // THIS GUARD WAS VACUOUS UNTIL 2026-08-23 — twice over, and the tool
    // cluster's summon (viewer.css's first and only box-shadow) is what
    // exposed it. It looped over ZERO declarations, so nothing ever ran; and
    // its regex named `--shadow-*`, a namespace that has not existed since the
    // tokens moved behind the `--vw-` prefix to escape Tailwind's `@theme`
    // (tokens.css's own header records that rename). Had a raw shadow ever
    // been written, the check would have failed a CORRECT tokenised value and
    // passed nothing.
    //
    // The count assertion is the P9 half — "when a check's headline lesson is
    // that it was vacuous, re-run that lesson over the fix." Without it, this
    // silently returns to guarding nothing the day the last shadow moves.
    const declarations = code.match(/box-shadow\s*:[^;]+;/g) ?? [];
    expect(declarations.length).toBeGreaterThan(0);
    for (const decl of declarations) {
      expect(decl).toMatch(/var\(--vw-shadow-/);
    }
  });

  it('actually uses the token layer it is supposed to consume', () => {
    // A file that referenced no tokens would pass every check above.
    const used = new Set(
      [...code.matchAll(/var\((--[a-z0-9-]+)/g)].map((m) => m[1]),
    );
    expect(used.size).toBeGreaterThan(25);
    // And every colour it uses is a REAL token name (catches typos, which
    // would otherwise fail silently as an unset custom property).
    // Colour AND static (the callout print-border STYLES are static tokens —
    // border-style, not a palette value — which the first run of this test
    // usefully pointed out).
    const declared = [
      ...(colorTokens as readonly string[]),
      ...(staticTokens as readonly string[]),
    ];
    const colorish = [...used].filter((name) =>
      /^--(?:color|state|callout)-/.test(name ?? ''),
    );
    for (const name of colorish) {
      expect(declared, `${name} is not a declared token`).toContain(name);
    }
    expect(colorish.length).toBeGreaterThan(10);
  });

  it('uses only custom properties that tokens.css actually declares', () => {
    // WIDER THAN THE COLOUR CHECK ABOVE, and it exists because the narrower one
    // let a real mistake through: the stale-version banner shipped with
    // `var(--font-size-sm)`, a name from no token family we have (the type
    // scale is `--type-*`). Nothing failed — an undeclared custom property
    // just resolves to nothing, so the rule silently did not apply. That is the
    // same silent-failure mode the colour check was written for, and there was
    // no reason to guard one family and not the rest.
    //
    // Scoped to OUR namespaces on purpose: `--activity-*` and `--print-*` come
    // from the published-page pipeline at render time and are legitimately
    // absent from tokens.css.
    const tokensCss = readFileSync(
      new URL('../src/tokens/tokens.css', import.meta.url),
      'utf8',
    );
    const declaredNames = new Set(
      [...tokensCss.matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1]),
    );
    const referenced = new Set(
      [...code.matchAll(/var\(\s*(--[a-z0-9-]+)/g)].map((m) => m[1]),
    );
    const ours = [...referenced].filter(
      (name) => !/^--(?:activity|print)-/.test(name ?? ''),
    );
    for (const name of ours) {
      expect(
        declaredNames.has(name ?? ''),
        `${name} is used in viewer.css but declared nowhere in tokens.css — ` +
          `it will silently resolve to nothing`,
      ).toBe(true);
    }
    expect(ours.length).toBeGreaterThan(20);
  });
});

describe('the floors the design rulings set', () => {
  it('sizes tap targets from the 44px token (6.1A)', () => {
    expect(code).toContain('var(--touch-target)');
  });

  it('shows a visible focus ring from the token (6.1A)', () => {
    expect(code).toMatch(/:focus-visible\s*\{[^}]*var\(--focus-ring\)/);
  });

  it('carries a reduced-motion block (6.1A)', () => {
    expect(code).toContain('prefers-reduced-motion');
  });

  it('carries a phone breakpoint (6.2A)', () => {
    expect(code).toMatch(/@media\s*\(max-width:/);
  });

  it('prints as a BLANK worksheet: chrome hidden, page margin set', () => {
    const print = code.slice(code.indexOf('@media print'));
    expect(print).toContain('@page');
    // The check control and every state mark are gone on paper.
    expect(print).toContain('.viewer-section__footer');
    expect(print).toContain('.viewer-state-pill');
    expect(print).toContain('.viewer-solution');
    expect(print).toMatch(/break-inside:\s*avoid/);
  });

  it('encodes callout variants in BORDER STYLE for grayscale (baseline print)', () => {
    const print = code.slice(code.indexOf('@media print'));
    for (const variant of ['info', 'warning', 'success', 'note']) {
      expect(print).toContain(`var(--callout-${variant}-print-border)`);
    }
  });
});

describe('the viewer never depends on the absence of a host reset', () => {
  // This has now bitten twice. First list markers: the app's CSS reset strips
  // ul/ol bullets, so worksheet lists rendered as loose sentences until
  // list-style was made explicit. Then heading weight: the same reset sets
  // `font-weight: inherit` on every heading element, so an <h2> rendered at
  // body weight — no hierarchy at all, on screen or on paper, until the print
  // contact sheet showed a worksheet heading indistinguishable from the
  // sentence under it.
  //
  // The rule generalises: anything the viewer relies on a UA default for is
  // one host stylesheet away from vanishing silently. These pin the properties
  // that have actually been lost.
  it('states heading weight explicitly (a reset would otherwise flatten it)', () => {
    for (const selector of [
      '.viewer-heading',
      '.viewer-section__title',
    ]) {
      const rule = code.slice(code.indexOf(`${selector} {`));
      const block = rule.slice(0, rule.indexOf('}'));
      expect(block, `${selector} inherits its weight from the host`).toMatch(
        /font-weight:\s*\d00/,
      );
    }
  });

  it('states list markers explicitly', () => {
    expect(code).toMatch(/\.viewer-list--bullet\s*\{[^}]*list-style/);
    expect(code).toMatch(/\.viewer-list--ordered\s*\{[^}]*list-style/);
  });
});

describe('the print stylesheet agrees with the registry it mirrors', () => {
  // CSS cannot import the registry, so the break-inside list in viewer.css is
  // kept by hand — and a hand-kept list drifts the moment somebody adds a block
  // type or changes a PrintSpec. This parses the list back out and compares it
  // to the registry, which is the declared contract the parity gate asserts. It
  // is the cheap half of that gate: no browser needed to catch a stylesheet
  // that has stopped matching its own spec.
  const print = code.slice(code.indexOf('@media print'));

  /** The `[data-block-wrapper='x']` selectors in the rule that sets avoid. */
  const declaredAvoid = (): Set<string> => {
    const found = new Set<string>();
    // Each block of selectors ending in a break-inside: avoid declaration.
    for (const rule of print.split('}')) {
      if (!/break-inside:\s*avoid/.test(rule)) continue;
      for (const match of rule.matchAll(/\[data-block-wrapper='([a-z_]+)'\]/g)) {
        if (match[1]) found.add(match[1]);
      }
    }
    return found;
  };

  it('gives break-inside:avoid to exactly the types whose PrintSpec declares it', () => {
    // Resolved, not string-matched: `avoid-unless-figures` defaults to avoid,
    // so the CSS is right to pin matching in the blanket rule — the figures
    // branch is a separate override, asserted below.
    const fromRegistry = new Set(
      registeredBlockTypes.filter(
        (type) => resolveBreakInside(blockRegistry[type].print.breakInside, {}) === 'avoid',
      ),
    );
    expect([...declaredAvoid()].sort()).toEqual([...fromRegistry].sort());
  });

  it('ships the conditional break override for the figures branch (A9)', () => {
    // The declaration says matching relaxes to `auto` once it holds figures.
    // If the stylesheet never says so, the registry is lying and the block
    // stays unbreakable — five 1.75in targets in a 10in column with nowhere
    // to break. This is the assertion that makes the conditional real.
    //
    // On the WRAPPER: the blanket avoid lands there, and an avoid on an
    // ancestor beats an auto on the component root inside it.
    expect(print).toMatch(
      /\[data-block-wrapper='matching'\]:has\(\[data-has-figures\]\)[^{]*\{[^}]*break-inside:\s*auto/,
    );
  });

  it('does not pin any type that declares auto (the old blanket rule did)', () => {
    // The stylesheet used to apply avoid to `.viewer-block` wholesale, which
    // silently contradicted the registry for the seven types that declare auto
    // — paragraphs and lists were being held whole across page breaks, which is
    // wrong for long prose and wastes paper.
    const autoTypes = registeredBlockTypes.filter(
      (type) => blockRegistry[type].print.breakInside === 'auto',
    );
    const avoid = declaredAvoid();
    for (const type of autoTypes) {
      expect(avoid.has(type), `${type} declares auto but the CSS pins avoid`).toBe(false);
    }
    expect(print).not.toMatch(/\.viewer-block\s*,[^{]*\{[^}]*break-inside:\s*avoid/);
  });

  it('pins break-inside on the wrapper only, never on a component root', () => {
    // The list above is parsed from `[data-block-wrapper=…]`. A per-type avoid
    // keyed on `[data-block-type=…]` would be invisible to that parse — and
    // would sit inside the wrapper, where no wrapper-level override reaches it.
    for (const rule of print.split('}')) {
      if (!/break-inside:\s*avoid/.test(rule)) continue;
      expect(rule).not.toMatch(/\[data-block-type='[a-z_]+'\]/);
    }
  });

  it('prints a one-column row as a BLOCK, not a grid (paged-grid overlap, 2026-11-20)', () => {
    // Chromium's paged layout under-sizes a grid row whose column spans pages
    // once a break-inside:avoid block in it is pushed, and the next section
    // overprints the row's last blocks (stress test: the Part 6 line chart,
    // "Part 7" and questions 80/81 drawn on top of each other). Only a real
    // page.pdf() shows the overlap — print emulation never paginates, and a
    // multicol stand-in did not reproduce it — so this pins the two halves
    // of the fix: the rule sits INSIDE a print block (so screen keeps its
    // grid), and its selector names the attribute the container emits.
    const printBlocks: string[] = [];
    for (let at = code.indexOf('@media print'); at !== -1; at = code.indexOf('@media print', at + 1)) {
      let depth = 0;
      let end = code.indexOf('{', at);
      do {
        if (code[end] === '{') depth++;
        else if (code[end] === '}') depth--;
        end++;
      } while (depth > 0 && end < code.length);
      printBlocks.push(code.slice(at, end));
    }
    expect(
      printBlocks.some((b) =>
        /(^|[\s,}])\[data-column-count='1'\]\s*\{[^}]*display:\s*flow-root/.test(b),
      ),
    ).toBe(true);
    const container = readFileSync(
      new URL('../src/container/ViewerContainer.tsx', import.meta.url),
      'utf8',
    );
    expect(container).toContain('data-column-count={row.columns.length}');

    // Multi-column rows overprint the same way (2026-11-20: 2- and 3-column
    // rows whose tall equations were pushed to the next page), so every row
    // prints as flex — side by side, but block-fragmented correctly — and the
    // one-column rule must come AFTER it, or the equal-specificity flex rule
    // would win and one-column rows would lose their flow-root.
    const block = printBlocks.find((b) => b.includes("[data-column-count='1']")) ?? '';
    const flex = block.search(/(^|[\s,}])\[data-column-count\]\s*\{[^}]*display:\s*flex/);
    expect(flex).toBeGreaterThan(-1);
    expect(block.indexOf("[data-column-count='1']")).toBeGreaterThan(flex);
    expect(block).toMatch(/\.viewer-column\s*\{[^}]*flex:\s*var\(--activity-column-grow,\s*1\)\s+1\s+0/);
  });

  it('hides the live kit board so only the static twin prints (S5-1)', () => {
    expect(print).toContain('.viewer-graph__canvas');
    expect(print).toContain('.viewer-number-line__canvas');
    expect(print).toContain('.viewer-data-plot__canvas');
    expect(print).toContain('[data-print-svg]');
  });

  it('forces every colour it prints with to a light value (S5-9)', () => {
    // Paper is white regardless of the screen theme, and viewer print rules
    // resolve their colours from theme tokens — so a dark-mode student would
    // print near-white ink on white paper. Measured, not hypothesised:
    // --vw-color-ink is #f1f5f9 in dark mode.
    //
    // tokens.css already flattens the palette inside its own @media print
    // block, so the defence exists; what was missing is this pin. Without it,
    // the next print rule that reaches for a colour token nobody remembered to
    // flatten fails silently and invisibly — the failure only shows up on
    // paper, in someone else's classroom.
    //
    // The callout print-border tokens are exempt BY KIND: they carry border
    // STYLES (solid/dashed/double/dotted), which is precisely why the variant
    // survives grayscale, and they are declared once with no dark override.
    const tokensCss = readFileSync(
      new URL('../src/tokens/tokens.css', import.meta.url),
      'utf8',
    );
    const tokensPrintBlock = tokensCss.slice(tokensCss.indexOf('@media print'));
    const forcedInPrint = new Set(
      [...tokensPrintBlock.matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1]),
    );

    const colourTokensUsedInPrint = [
      ...new Set([...print.matchAll(/var\(\s*(--[a-z0-9-]+)/g)].map((m) => m[1])),
    ].filter(
      (name) =>
        /^--(?:vw-color|state|callout)-/.test(name ?? '') &&
        !/-print-border$/.test(name ?? ''),
    );

    expect(colourTokensUsedInPrint.length).toBeGreaterThan(0);
    for (const name of colourTokensUsedInPrint) {
      expect(
        forcedInPrint.has(name ?? ''),
        `${name} is printed with but never flattened to a light value in ` +
          `tokens.css @media print — a dark-mode student prints it on white paper`,
      ).toBe(true);
    }
  });

  it('keeps the print-only paper affordances out of the screen view', () => {
    // They live in the DOM permanently (printing cannot wait on a render), so
    // the screen rule hiding them is what stops a worksheet showing circle-me
    // letters and empty number boxes to a student working online.
    const screen = code.slice(0, code.indexOf('@media print'));
    for (const selector of [
      '.viewer-mc__letter',
      '.viewer-matching__letter-line',
      '.viewer-ordering__number-box',
      '[data-print-svg]',
    ]) {
      expect(screen, `${selector} is not hidden on screen`).toContain(selector);
    }
  });
});

describe('the in-page print preview mirrors the printed page (S5.5 D24)', () => {
  // WHY THIS GUARD EXISTS. The teacher route previews in-page (D4A), so the
  // paper conventions have to be visible on a SCREEN render — but every one of
  // them lives behind `@media print`, and CSS cannot share one rule body
  // between a media query and an attribute selector. The show/hide half is
  // therefore written twice, and duplication without a guard is just drift with
  // a delay: a treatment added to the print block and forgotten here produces a
  // preview that quietly stops predicting the printout.
  //
  // Only VISIBILITY is mirrored. Page geometry (size, margins, pagination) is
  // deliberately absent from the preview because a screen has none of it.

  const printBlock = code.slice(code.indexOf('@media print'));
  const previewBlock = code.slice(
    code.indexOf("[data-viewer-mode='print']"),
    code.indexOf('@media print'),
  );

  /** Selectors given `display: none` inside a block, ignoring the preview's
   *  own attribute prefix so the two lists are comparable. */
  function hiddenSelectors(block: string): Set<string> {
    const out = new Set<string>();
    for (const match of block.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const body = match[2] ?? '';
      if (!/display:\s*none/.test(body)) continue;
      for (const selector of (match[1] ?? '').split(',')) {
        const cleaned = selector
          .replace(/:where\(\[data-viewer-mode='print'\]\)\s*/g, '')
          .trim();
        if (cleaned.startsWith('.') || cleaned.startsWith('[')) out.add(cleaned);
      }
    }
    return out;
  }

  it('hides in the preview everything the printed page hides', () => {
    const inPrint = hiddenSelectors(printBlock);
    const inPreview = hiddenSelectors(previewBlock);

    expect(inPrint.size).toBeGreaterThan(0);
    for (const selector of inPrint) {
      expect(
        inPreview.has(selector),
        `${selector} is hidden when printing but still shows in the in-page ` +
          'preview — a teacher would see chrome that will not be on the paper',
      ).toBe(true);
    }
  });

  it('hides on PAPER everything the preview hides — the other direction', () => {
    // This half was missing until 2026-08-23, and it is the WORSE direction:
    // hidden in the preview but not in print means a teacher signs off on a
    // clean preview and the chrome lands on thirty photocopies. Found by
    // mutation — dropping .viewer-reference-float from the @media print block
    // left the pair asymmetric and every existing check stayed green.
    const inPrint = hiddenSelectors(printBlock);
    const inPreview = hiddenSelectors(previewBlock);

    expect(inPreview.size).toBeGreaterThan(0);
    for (const selector of inPreview) {
      expect(
        inPrint.has(selector),
        `${selector} is hidden in the in-page preview but NOT in @media print ` +
          '— the teacher approves a clean preview and the paper carries it',
      ).toBe(true);
    }
  });

  it('reveals each affordance with the SAME display value print gives it', () => {
    // The presence check below is not enough, and this test exists because that
    // gap shipped a bug: the preview revealed .viewer-print-header with a
    // blanket `display: block` while print lays it out as a flex row. The
    // preview selectors carry an attribute, so they OUTSPECIFY the print
    // block's own — meaning a wrong value here does not merely mis-render the
    // preview, it overrides the printed page too. The Name and Date fields lost
    // the 1.5rem gap between them and ran together on paper.
    const displaysIn = (block: string): Map<string, string> => {
      const out = new Map<string, string>();
      for (const match of block.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        const display = /display:\s*([a-z-]+)/.exec(match[2] ?? '')?.[1];
        if (!display || display === 'none') continue;
        for (const selector of (match[1] ?? '').split(',')) {
          const cleaned = selector
            .replace(/:where\(\[data-viewer-mode='print'\]\)\s*/g, '')
            .trim();
          if (cleaned.startsWith('.') || cleaned.startsWith('[')) {
            out.set(cleaned, display);
          }
        }
      }
      return out;
    };

    const printed = displaysIn(printBlock);
    const preview = displaysIn(previewBlock);

    for (const [selector, value] of preview) {
      const printValue = printed.get(selector);
      if (printValue === undefined) continue; // preview-only affordance
      expect(
        value,
        `${selector} is ${value} in the preview but ${printValue} when printing ` +
          '— and the preview selector wins on specificity, so this changes the ' +
          'PRINTED page too',
      ).toBe(printValue);
    }
  });

  it('reveals in the preview every paper affordance the printed page reveals', () => {
    // The affordances hidden on screen by the base stylesheet, which print
    // turns back on. Each must also come back for the preview, or the teacher
    // is judging work space against furniture that is not there.
    for (const selector of [
      '.viewer-mc__letter',
      '.viewer-matching__letter-line',
      '.viewer-ordering__number-box',
      '.viewer-print-header',
      '.viewer-print-heading',
      '[data-print-svg]',
      '.viewer-reference-print',
      '.viewer-glossary',
    ]) {
      expect(
        previewBlock,
        `${selector} prints but is not revealed in the in-page preview`,
      ).toContain(selector);
    }
  });
});

describe('the tool cluster — the seams that only exist in CSS', () => {
  // The component test (tests/components/tool-cluster.test.tsx) owns behaviour.
  // These three properties live nowhere else: they are stylesheet facts whose
  // failure is silent and visual, and two of them exist to keep a FIXED panel
  // from being trapped or buried by its own container.

  it('hands the kit its z-index through the token, not a coincidence', () => {
    // graph-kit reads `z-index: var(--gk-z-panel, 120)`; this is the other half
    // of that seam (C12/D18). Before it, the kit hard-coded 120 and the token
    // said 120 — agreement by luck, which survives exactly until one moves.
    expect(code).toMatch(
      /\.tool-mount \{[^}]*--gk-z-panel:\s*var\(--z-calculator\)/s,
    );
  });

  it('gives .tool-mount no position and no z-index of its own', () => {
    // THE load-bearing negative. A positioned, z-indexed ancestor opens a
    // stacking context, and the kit's `position: fixed` panel would be trapped
    // inside it at the CLUSTER's level (110) — sliding under popovers (1000)
    // no matter what the panel's own z-index says. The mount is deliberately an
    // inert div; the corner beside it is what carries the layer.
    //
    // Mutation note: the first draft of this located the rule with
    // indexOf('.tool-mount {') and was VACUOUS — the print-preview block
    // declares `:where([data-viewer-mode='print']) .tool-mount` EARLIER in the
    // file, so it inspected that rule's `display: none` body and passed with a
    // stacking context sitting in the real one. Anchor to a rule that BEGINS
    // the selector.
    const rule = /(?:^|\n)\.tool-mount \{([^}]*)\}/.exec(code);
    expect(rule, '.tool-mount has no standalone rule').not.toBeNull();
    const body = rule![1]!;
    expect(body).toMatch(/--gk-z-panel/); // proves we found the RIGHT rule
    expect(body).not.toMatch(/position\s*:/);
    expect(body).not.toMatch(/z-index\s*:/);
  });

  it('puts the summon corner on the tools layer', () => {
    // Below the reference panel and the calculator by the inherited ladder
    // (DECISIONS.md:195): tools 110 < reference 115 < calculator 120.
    expect(code).toMatch(/\.tool-corner \{[^}]*z-index:\s*var\(--z-tools\)/s);
  });
});

describe('the reference panel’s floating form — stylesheet-only facts', () => {
  it('consumes --z-reference, the last of the three z-tokens', () => {
    // The ladder is tools 110 < reference 115 < calculator 120. Before the
    // calculator slice all three had ZERO var() consumers — the tokens outlived
    // the runtime that used them. This closes the set.
    const rule = /(?:^|\n)\.viewer-reference-float \{([^}]*)\}/.exec(code);
    expect(rule, '.viewer-reference-float has no standalone rule').not.toBeNull();
    expect(rule![1]!).toMatch(/z-index:\s*var\(--z-reference\)/);
  });

  it('sits BELOW the calculator, which is the right precedence', () => {
    // Both can be open at once. The calculator is being USED; the panel is
    // being READ, so the calculator wins an overlap.
    const tokens = readFileSync(
      new URL('../src/tokens/tokens.css', import.meta.url),
      'utf8',
    );
    const value = (name: string) =>
      Number(new RegExp(`${name}:\\s*(\\d+)`).exec(tokens)?.[1]);
    expect(value('--z-reference')).toBeLessThan(value('--z-calculator'));
    expect(value('--z-tools')).toBeLessThan(value('--z-reference'));
  });

  it('keeps the ² ³ tray UNDER every floating tool and the topbar (DR-4)', () => {
    // A focused blank scrolled under the topbar or an open calculator must not
    // draw its tray over them. And the token needs a real consumer.
    const tokens = readFileSync(new URL('../src/tokens/tokens.css', import.meta.url), 'utf8');
    const value = (name: string) => Number(new RegExp(`${name}:\\s*(\\d+)`).exec(tokens)?.[1]);
    expect(value('--z-inline-tray')).toBeLessThan(value('--z-tools'));
    expect(value('--z-inline-tray')).toBeGreaterThan(0);
    const rule = /(?:^|\n)\.viewer-blank__tray \{([^}]*)\}/.exec(code);
    expect(rule, '.viewer-blank__tray has no standalone rule').not.toBeNull();
    expect(rule![1]!).toMatch(/z-index:\s*var\(--z-inline-tray\)/);
  });

  it('draws the tray from the pair the contrast test guards (DR-3)', () => {
    // tokens.test.ts proves ink is AA on overlay in both themes; this proves
    // the tray actually uses that pair, so the guard covers what ships.
    const tray = /(?:^|\n)\.viewer-blank__tray \{([^}]*)\}/.exec(code)?.[1] ?? '';
    const key = /(?:^|\n)\.viewer-blank__tray-key \{([^}]*)\}/.exec(code)?.[1] ?? '';
    expect(tray).toMatch(/background:\s*var\(--vw-color-overlay\)/);
    expect(key).toMatch(/(?:^|\s)color:\s*var\(--vw-color-ink\)/);
    expect(key).toMatch(/min-height:\s*var\(--touch-target\)/);
    expect(key).toMatch(/min-width:\s*var\(--touch-target\)/);
  });

  it('anchors bottom-LEFT so an open calculator never collides', () => {
    // DECISIONS.md:195. The calculator's kit hardcodes right:1rem/bottom:1rem,
    // so a shared corner would bury one summon under the other's panel.
    const rule = /(?:^|\n)\.tool-corner--left \{([^}]*)\}/.exec(code);
    expect(rule, '.tool-corner--left has no rule').not.toBeNull();
    expect(rule![1]!).toMatch(/left:/);
    expect(rule![1]!).toMatch(/right:\s*auto/);
  });

  it('scrolls its BODY, never itself', () => {
    // If the panel scrolls instead of the body, the header and the close button
    // scroll away with the content — and a student who scrolled down has no way
    // to shut it.
    const body = /(?:^|\n)\.viewer-reference-float__body \{([^}]*)\}/.exec(code);
    expect(body, 'no body rule').not.toBeNull();
    expect(body![1]!).toMatch(/overflow-y:\s*auto/);
    // min-height:0 is what actually lets a flex child shrink enough to scroll.
    expect(body![1]!).toMatch(/min-height:\s*0/);
  });

  it('keeps its text at full contrast despite the disabled fieldset', () => {
    // The body is a permanently-disabled fieldset (reference material is not
    // answerable). Some engines grey a disabled fieldset's contents, and this
    // is material a student must READ.
    expect(code).toMatch(
      /\.viewer-reference-float__body:disabled \{[^}]*opacity:\s*1/s,
    );
  });
});

describe('the clip rule (D64)', () => {
  it("is scoped to the viewer's wrapper, so the editor's card stays visible", () => {
    const code = readFileSync(new URL('../src/styles/viewer.css', import.meta.url), 'utf8');
    expect(code).toContain(".viewer-block[data-block-wrapper='video']:not(:has(.viewer-video))");
    // Any rule keyed on data-block-type would also match the editor's
    // div[data-block-type="video"].
    expect(code.replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(/\[data-block-type='video'\]/);
  });
});
