# Notion-hybrid editor — slice 6 design

> **Doc status (checked 2026-11-30): SHIPPED.** Stages 0–7 shipped 2026-07-21; the open remainders are in TODOS. Read it as the design record: where it and the code differ, the code wins, and STATE.md says what is live now. Any published page, R2 step, `publish-activity`, `ingest-submission` or `STORAGE_SCHEMA_VERSION` it names died at S9 (2026-08-14) and is history.

**Status:** ✅ **BUILT — stages 0–7 SHIPPED (2026-07-15 → 07-21), app-only.** Descriptor-registry spine + command bar + Playwright harness (stage 0), hover gutter (1), select-state (2), per-block descriptors (3), Advanced drawer + custom fields (4/4b), picker previews + first-run (5), snap motion (6), toolbar-diet cleanup (7). Open remainders: focus mode (deferred, needs a caret-tracking plugin), input-parity/a11y touch pass, slice-6.5 smart-defaults. The design below drove the build; where code diverged, STATE.md's slice-6 narrative is the as-built record. (Was DESIGN LOCKED + REVISED + ENG-REVIEWED 2026-07-15.) After
the design review, `/plan-eng-review` locked the build architecture (see §Engineering review):
a **control-descriptor registry** is the spine (single host renders per-block controls from
per-extension descriptors — no per-block mounting, no monster switch); **smart-defaults split
out to slice 6.5**; **interaction test harness** required; several perf/feasibility fixes
folded into the stages.
Original direction locked via /design-consultation; then steelmanned + pressure-tested
against the author's UX goals, which surfaced two goal-conflicts that were folded back in
(see §Revision log): the pill is now **docked/anchored** (not floating — floating fought
"snaps into place"), and **click places the caret** (not selects — select-first fought
"works how people feel it should" for Docs-native teachers). This is the design direction
for slice 6 of the columns-as-universal-container arc — the authoring-paradigm layer
deferred while slices 1–4 shipped. Design-only; no code yet. Next step is `/plan-eng-review`
on an implementation plan derived from this.

This designs ONLY the editor's missing **interaction + motion + progressive-disclosure
layer**. The visual vocabulary is already settled (the `--ed-` token system in
`packages/app/src/editor/editor.css` — slate/blue/indigo/amber, AA-contrast; the July
editor design pass). No new fonts or colors. This is why the artifact is a focused design
doc, not a project-level DESIGN.md.

## North star (author, 2026-07-15)

> **"Everything just snaps into place."** No tutorial — things work how people feel they
> should. The user is never overwhelmed with information but can always find it in logical
> spaces. No walls of text: clear visuals that signal what they can do. Anything technical
> hides under an Advanced tab; users are never dragged into considering it.

### The five principles (every decision traces to one)

1. **Snaps into place** — magnetic drop targets, strong signifiers, motion that *confirms*
   placement. Nothing floats ambiguously.
2. **No tutorial** — lean on the grammar teachers already know (Notion/Craft hover-gutter +
   `/`); signifiers over instructions.
3. **Never overwhelmed, info in logical spaces** — radical progressive disclosure; a control
   lives *on the thing it controls* and appears on approach.
4. **Clear visuals, no walls of text** — icon-forward affordances, previews over prose.
5. **Technical under Advanced** — a two-tier control model on every block; the 1–2 things a
   teacher wants are surfaced, everything technical waits behind `Advanced`.

## Locked direction — "Calm base, anchored + spring" (revised)

Chosen from two explored variants (mockups persisted under
`~/.gstack/projects/<slug>/designs/notion-hybrid-editor-*`), then revised by the design
review to protect the two lead goals:

| Layer | Decision | Note |
|---|---|---|
| **Resting canvas** | Calm, **full brightness** (easy to scan a whole worksheet) | Variant A |
| **Selected block controls** | A command bar **anchored to the block** (docked top-right), *not* floating — it stays put, so it reads as "snapped into a logical place." **Spring is on its appearance, not its position.** | revised (was Variant B floating) |
| **Motion** | **Springy** confirm-motion on *all* placement: insert, reorder, and column-split — a magnetic insert-line + snap-to-gap settle everywhere, not just columns. | revised (broadened) |
| **Focus / dim canvas** | **Optional toggle, OFF by default** | Variant B, gated |
| **Everywhere** | Two-tier `Advanced` (with smart defaults + just-in-time surfacing) · controls docked to the block · keep the flowing caret · **click = edit** | Both + review |

**Guardrail (unchanged):** the caret is never removed — prose typing stays native ProseMirror
(Enter → next block, Backspace merges). "Calm" comes from the empty-until-approach gutter + a
clean selection state, NOT from killing the caret.

**Audience guardrail (added by review):** the target user is a **Docs/Word-native teacher**,
not a Notion power user. Where a Notion convention would feel *wrong* to a Docs user, the
Docs behavior wins — hence **click places the caret** (not selects), and selection is a
secondary, opt-in state reached via the grip or `Esc`.

## The four-state model — one grammar

| State | What the teacher sees | Trigger | Keyboard |
|---|---|---|---|
| **Rest** | Block stream + flowing caret. **Quiet gutter** (a faint always-present dot; see §Touch & a11y), no other chrome. | default | type freely; `/` opens the block picker |
| **Hover / focus** | The gutter dot expands into `⋮⋮` grip + `+`. *Nothing else.* Also triggers on keyboard focus and tap (not hover-only). | pointer over · keyboard focus · tap | — |
| **Edit** *(the default on click)* | Click lands the **caret** and you type immediately — exactly like Google Docs. The block's inline editor is live; the top toolbar shows text formatting only. | **click** · type · `/` | text editing; `Esc` → Select |
| **Select** *(secondary, opt-in)* | Soft `--ed-accent` outline + the **docked command bar** with the block's 1–2 primary actions, `⌄ Advanced`, and a move handle. | click the **grip** · `Esc` from text · tap the block frame edge | ↑/↓ move selection; `Enter` → edit; `⌫` delete; `⌘D` duplicate |

**The key revision:** click = **edit** (caret), not select — a Docs-native teacher clicks
expecting to type, and now they do. Selection is the *secondary* state, reached deliberately
via the grip or `Esc`. This keeps the block-control power without making first contact feel
broken. (Notion's click-selects model was rejected here: right for note-takers, wrong for a
worksheet tool whose users come from Docs.)

## The docked command bar

- **Placement:** **anchored to the selected block, top-right**, inside the selection outline —
  it does *not* float or track scroll. Staying put is the point: it reads as "snapped into a
  logical place," which serves the lead goal. It scrolls with its block like any content.
- **Motion:** springs *in* on select (scale .95→1, `--ed-spring`) — the delight is on
  appearance, not on chasing the selection around.
- **Contents (left→right):** `[primary]` `[primary]` · `⌄ Advanced` · `⋮⋮ move`. Primary
  actions use the accent fill; Advanced + move are ghost.
- **The 2-primary cap is a *default*, not a hard rule.** Most blocks want ≤2. A few
  (fill_in_blank: answer key + hint + feedback are all common for self-check practice) may
  earn a third — validate per block with `docs/design/ux-lens.md` at build. Never bury a
  *frequently used* action under Advanced just to hit the cap (that would break "findable in a
  logical space").
- **Advanced** opens a drawer docked *inside* the block (not a modal), **grouped and
  ordered most-common-first** so opening it isn't just a relocated wall (see §Advanced drawer).
- Uses `--ed-ink` (a new near-black primitive) so it reads above any block content.

## Per-block control inventory (the buildable core)

Two primary actions max; everything else is Advanced. `text` blocks have no block-specific
primary — their pill is just move/duplicate/delete, and formatting is the top toolbar in Edit.

| Block | Primary (surfaced) | Advanced (tucked) |
|---|---|---|
| paragraph, heading | *(generic: move · duplicate · delete)* | heading level |
| math_block | **Edit** | width · align |
| image | **Replace · Caption** | width · align · height · crop |
| callout | **Style** (variant) | — |
| bullet/ordered list | *(generic)* | — |
| problem | **Edit · Solution** | skills · work-space · ~~number override~~ (field deleted 2026-12-05) |
| fill_in_blank | **Answer key** | acceptable answers · numeric tolerance · order-independent · hint/feedback · confidence · skills · work-space |
| interactive_graph | **Edit · Answer** | tolerance · partial credit · allow-no-solution · mistake feedback · axis config · confidence · skills |
| multiple_choice | **Choices** | multi-select · per-choice figures · feedback · confidence · skills |
| matching | **Pairs** | allow target reuse · confidence · skills |
| ordering | **Items** | confidence · skills |
| number_line | **Edit · Answer** | tolerance · axis config · confidence |
| data_plot | **Edit · Data** | chart type · tolerance · confidence |
| learning_objectives | **Edit** | — |
| worked_example | **Edit** | — |
| faded_worked_example | **Edit** | show step labels |
| self_explanation | **Prompt** | placeholder |
| short_answer / essay | **Prompt · Rubric** | placeholder · word-count target (essay) · rubric details |
| **row** (multi-column) | **Width · + Column** | grid lines · per-cell min-height · − Column |

This table is the discipline that delivers "never overwhelmed": a teacher building a graph
question sees `Edit · Answer` and is never dragged into tolerance or axis config.

## Progressive disclosure + top-toolbar diet

- The current top toolbar is overloaded (block-style dropdown, formatting, insert, math,
  define, column controls). **Slim it to text formatting + inline math + define.** Block
  insertion already lives in the gutter `+` / `/`; block-type controls move to the docked bar.
- Nothing technical is visible until Select → Advanced.
- **Block picker = visual preview, not icon+title-only (review fix).** Your goal was "signal
  what they can do *and how it can help*." Cutting descriptions served "no walls of text" but
  dropped the "how it helps" half — a teacher who doesn't know what "faded worked example" is
  gets zero signal. Replace descriptions with a **tiny thumbnail/preview per block type** (a
  mini render of what it looks like) so the picker conveys *what it is + how it helps* with no
  prose. On hover/focus of a picker item, a slightly larger live preview.
- Empty lines keep the ghost `Type / to add a block` signifier. The first-run empty *doc* is a
  richer moment — see §First-run.

## Smart defaults + just-in-time surfacing (review fix — the other half of "Advanced")

Hiding technical settings under `Advanced` is only half the goal. "Never *dragged into*
technical" also means never being *surprised* by a hidden default later. The failure mode:
a teacher makes a numeric blank answered `0.5`, tolerance sits hidden at some default, a
student types `1/2`, gets marked wrong — and now the teacher is dragged into Advanced *later*,
confused, debugging a bad outcome. So:

- **Ship correctness-safe defaults** for every hidden setting.
- **Surface just-in-time, inline, when a default is likely wrong.** Detect the trigger and
  *offer* the fix in one tap without opening Advanced. Examples:
  - Numeric-looking answer with a fraction/decimal → an inline chip "Accept equivalent forms
    (½ = 0.5)?" on the blank itself.
  - A graph answer that's a curve → "Accept any correct-shape curve?" inline.
  - An essay with no word target → a quiet "Set a length?" affordance (dismissable).
- These are **suggestions, not walls** — one tap to accept, dismiss to ignore, and they never
  block. This is what keeps `Advanced` closed for real while still preventing the later
  surprise.

## The Advanced drawer

- Opens **inside the block**, not a modal — the technical controls stay in the block's logical
  space.
- **Grouped + ordered, most-common-first** (review fix). `interactive_graph` has ~7 Advanced
  fields; a flat dump is a relocated wall. Group them (e.g. *Grading* · *Display* · *Meta*)
  with the one or two a teacher touches most at the top. Opening Advanced should still feel
  like "a little more," not "everything at once."
- Closed by default; remembers per-session.

## Motion tokens (springy, reduced-motion safe)

New motion layer (add to the token system):

```
--ed-motion-fast: 120ms;      /* outline draw, selection */
--ed-motion-base: 160ms;      /* controls fade, drop settle */
--ed-motion-focus: 200ms;     /* optional focus-dim */
--ed-ease-out: cubic-bezier(.2,.8,.2,1);
--ed-spring: cubic-bezier(.34,1.56,.64,1);  /* pill pop-in, drop bounce, snap-zone open */
```

**"Snaps into place" applies to ALL placement, not just columns (review fix).** Insert and
reorder are the *common* actions; they must feel snapped too, or the signature feeling only
shows up in the rare column case.

- **Insert:** a **magnetic insert-line** that snaps to the nearest gap as you approach (from
  `+`, `/`, or drag); the new block **settles** into the gap (opacity + scale, `--ed-spring`).
- **Reorder (drag to move):** the same magnetic insert-line snaps to gaps; on drop the block
  **settles with a small bounce** — no ambiguous free-floating drop.
- **Column split:** the "make columns" snap zone opens with a pulse when a drag nears a
  side-gap; the row settles on release (`--ed-spring`, `--ed-motion-base`).
- **Command bar:** springs *in on appearance* (scale .95→1) — never chases the selection.
- **`@media (prefers-reduced-motion: reduce)`** collapses all of the above to instant/opacity
  only — mandatory.

## First-run / empty state (review fix — the highest-leverage "no tutorial" moment)

A brand-new empty worksheet is the one screen where "no tutorial" is decided. Calm-and-empty
is right for a *working* doc but reads as "broken / where do I start?" on first contact, and a
lone ghost hint isn't enough. Design it as a feature:

- A warm, centered **"Start here"** with **2–3 one-tap starters** shown as small visual cards:
  *Title + instructions*, *A question* (opens the picker), *Two-column layout*. Tapping one
  drops the block and places the caret — instant momentum, zero reading.
- The `/` and `+` affordances are still present and, on this screen only, gently emphasized.
- Dismisses the moment the first block has real content; never returns.

## Touch & accessibility (review fix — affordances can't be hover-only)

Hover doesn't exist on touch (many teachers author on iPads) and can't be reached by keyboard
or screen-reader users. Hover-only gutter affordances would make the primary discovery path
*invisible* for those users — the opposite of "no tutorial."

- **Persistent-but-quiet gutter dot** at rest (a single faint `--ed-gutter-affordance` dot),
  which **expands into the `⋮⋮` grip + `+` on hover, keyboard focus, OR tap** — parity across
  input methods.
- **Keyboard:** `focus-visible` shows the gutter cluster; the docked bar's actions are all
  tab-reachable; block selection + move works via keyboard (arrows + a documented shortcut).
- **Touch:** tap a block = caret (edit); tap the grip = select + bar; long-press the grip =
  drag to move. Decide the exact gesture set at build, but it is *in scope*, not deferred.
- **Targets:** 44px minimum on the grip, `+`, and every bar action.
- **Contrast:** the docked bar on `--ed-ink` and all state outlines meet AA (inherits the
  existing token discipline).

## New `--ed-` state tokens

Built on existing primitives (no new palette): `--ed-ink` (near-black for the pill),
`--ed-block-selected-outline` (= `--ed-accent`), `--ed-block-selected-ring`
(`rgba(59,130,246,.12)`), `--ed-gutter-affordance` (= `--ed-faint`), plus the motion vars above.

## Migration from today's editor → target (staged)

Build on the shipped Option-A editor. Each stage is independently shippable and browser-
verifiable on `/playground`.

0. **(eng) Control-descriptor registry + interaction harness. ✅ SHIPPED 2026-07-15**
   (app-only, no wire/deploy). Landed `blockControls.ts` (the `BlockControls` descriptor type
   + registry keyed by node-type name, `slashMenuItems` discipline) + `BlockCommandBarHost`
   (single root host, 4th sibling of the popover hosts; anchored `--ed-ink` docked bar with the
   new `--ed-spring`/motion tokens) + a **Playwright** interaction harness (`test:e2e`,
   `e2e/*.e2e.ts` kept disjoint from vitest by filename). Proven on **3 blocks**: `mathBlock`
   (real primary **Edit** → `openMathFieldMeta`), `paragraph`/`heading` (generic
   Duplicate/Delete). **Image held out of the stage-0 trio** — its existing `ImagePopoverHost`
   fires on the same node-selection, so the coexistence is a stage-3 migration concern, not
   architecture-proof. 6 e2e specs (bar appears/swaps/absent-on-caret, on-screen **geometry
   guard**, Edit-opens-field) + 5 unit tests (registry lookup + node-type parity). A rAF
   two-phase measure (mirrors BlankPopoverHost) fixed a pre-layout mis-anchor that browser
   verification caught but `toBeVisible` missed. This de-risks the whole arc (see §Engineering
   review).
1. **Gutter with input parity. ✅ CORE SHIPPED 2026-07-15** (app-only). Persistent quiet dot at
   rest (CSS `::before` on each top-level block, not a PM decoration) → `⋮⋮` grip + `+` cluster
   on **hover**, empty otherwise. The `+` folds into the existing DragHandle (stopPropagation so
   it clicks without starting a drag) and opens the "Add a block" window above the hovered block
   via `onNodeChange`; the separate mousemove insert-line is **removed** (the reconcile). End
   square kept. `position:relative` on top-level blocks anchors the dot — verified no regression
   on image/columns/math NodeViews. 5 gutter e2e specs. **DEFERRED — focus/tap parity:** the
   keyboard-focus + tap reveal of the cluster needs a **focus-driven widget** (CSS `:focus-within`
   can't identify the caret's block under a single contenteditable, and the pointer-positioned
   DragHandle won't move to it) and a **real-device touch pass** the environment can't run. Moved
   to a dedicated input-parity/a11y pass (author-ruled 2026-07-15); keyboard insertion via `/`
   (signposted by the placeholder hint) + the reorder shortcut cover the a11y floor meanwhile.
2. **Select state + docked command bar (generic) + click=edit. ✅ SHIPPED 2026-07-15**
   (app-only). The command bar (generic Duplicate/Delete) already landed in stage 0; stage 2
   added the *state model*: a soft accent **selection outline + ring** on
   `.ProseMirror-selectednode` (new state tokens); **grip-click selects** the block (its
   `onClick` → `setNodeSelection`); a new `SelectBlock` extension lifts a collapsed text caret
   to a block NodeSelection on **`Esc`** (safe against the math-field / image-resize / popover
   Esc handlers — they own Esc only while focused, when PM isn't). **Click stays edit** (caret);
   a text range + Esc falls through. `Esc` semantics audited — no collision. 5 select-state
   e2e specs (click=caret, Esc→select, outline drawn, grip→select, range-Esc falls through).
3. **Per-block controls via the descriptor. ✅ COMPLETE 2026-07-15** (app-only, 3 batches).
   Fill each block's *primary* descriptor (Advanced fields are stage 4's drawer — its
   field-type system is designed there, not populated prematurely here). Corrected the stage-0
   model: **Duplicate/Delete are universal** (rendered by the host after the block-specific
   primaries, accent-primary vs ghost-universal with a divider), so a descriptor's `primary`
   is block-specific only (empty for paragraph/heading). Shared **`enterEdit`** primary = the
   Select → Edit transition (caret into the block's content). **Batch 1** (instructional +
   free-text, no popover-host conflict): `learningObjectives`/`workedExample` (**Edit**),
   `fadedWorkedExample` (**Edit** + a `showStepLabels` toggle as the first `advanced` entry),
   `selfExplanation` (**Prompt**). **Batch 2** (question family, all inline-edited prompts, no
   popover conflict): `multipleChoice` (**Choices**), `matching` (**Pairs**), `ordering`
   (**Items**), `interactiveGraph`/`numberLine`/`dataPlot` (**Edit**) — each `enterEdit`,
   labelled per the block; the graph trio's 2nd primary (Answer/Data) waits for stage 4. 6
   data-driven e2e. **Batch 3** (popover-host blocks): `fillInBlank` (**Edit** — no real
   conflict, its BlankPopoverHost is chip-level, a different selection than the block); `image`
   (**Replace · Caption**) — the genuine coexistence, resolved per author ruling:
   `ImagePopoverHost` **no longer auto-opens on selection** (it doubled up with the bar), instead
   the bar's primaries dispatch an `OPEN_IMAGE_POPOVER` transaction meta, focused on the field
   each names (Replace→source, Caption→caption, via a new `initialFocus` prop); insert still
   opens the popover (empty source) via the same meta. Also folded in the free-text siblings
   `shortAnswer`/`essay` (**Prompt**). **Known small gaps** (optional, non-blocking):
   `bulletList`/`orderedList` (would take the generic bar) and structural `row` are
   unregistered. **26 e2e + 578 unit green; /playground-verified** (image bar shows
   Replace/Caption, popover on demand not on selection). Stage 4 decomposes each block's rich
   Advanced (image width/align/height/crop, the free-text Rubric, …) into the drawer.
4. **The grouped `Advanced` drawer. ✅ SHIPPED 2026-07-15** (app-only; core + 4b custom fields). Introduced the
   **field-type system**: `AdvancedField` = a discriminated union `toggle | number | text |
   select`, each pure data (`get(node)` reads the attr, `set(editor,pos,value)` writes via an
   editor command — never DOM). `AdvancedGroup { group, fields }` renders most-common-first. A
   new `AdvancedDrawer` component renders it; the command bar's `Advanced` stub is now a real
   disclosure that opens the drawer **docked below the bar** (the anchor holds the position so
   bar + drawer stack together — still one root host, no per-block mounting). Closed by default,
   resets per selection. **First fields:** `fadedWorkedExample` (show-step-labels toggle),
   `essay` (placeholder + min/max words), `shortAnswer`/`selfExplanation` (placeholder) — all
   attr-backed, so they stay in sync with the inline NodeView footers (which stage 7 removes).
   4 drawer e2e + a field-shape unit guard. **4b (SHIPPED):** added the **`custom` field kind**
   (`render(ctx)→ReactNode`) for sub-editors the simple kinds can't express. Migrated the
   **rubric builder** — extracted it out of `FreeResponseView` into a reusable `RubricEditor`
   (deduped: the SAME component backs both the block's inline footer and the drawer's `custom`
   field, in sync via the `rubric` attr), added as a `Grading` group on `shortAnswer`/`essay`.
   The drawer **widens** (`--wide` 28rem, caps 60vh scroll) when it hosts a custom field so the
   rubric's multi-column rows don't overflow. `/playground`-verified end to end ("+ Add rubric"
   writes the `rubric` attr, synced to the footer). **Still deferred:** the OTHER complex
   sub-editors (per-choice figures, axis config, mistake feedback, skills — same `custom`
   pattern) and **image sizing** (entangled with decomposing the image popover). The bulk of
   the "never overwhelmed" win.
5. **Block-picker previews + first-run empty state. ✅ SHIPPED 2026-07-15** (app-only).
   The "Add a block" window's tiles became **preview cards**: a static SVG mini-render per
   pickable block (new `blockThumbnails.tsx`, keyed by slashMenuItems title, parity
   guard-tested) over the title, in a 2-across grid. Descriptions left the tiles (previews
   over prose) into a **caption strip** at the pane's bottom narrating the hovered/focused
   card (sr-only text keeps them for screen readers; disabled cards caption *why* via
   aria-disabled, which keeps hover events). Thumbnail mini-language: grey bars = text, grey
   strokes = frames, **the blue accent marks where the student interacts**. First-run
   **"Start here"** (new `StartHere.tsx`): centered, three one-tap starters — *Title +
   instructions* (heading+paragraph, caret in the heading), *A question* (opens the picker
   at **Blanks** via a new `initialCategory` prop), *Two-column layout* — shown only while
   the doc is empty AND it has never held content this session (**session latch, no stored
   flag** — author-ruled: an empty doc IS the first-run moment, reopening a still-empty
   activity shows it again). The `/` hint + end square stay and are gently emphasized
   (`editor-first-run` class). `/playground?empty=1` mounts a blank doc (dev/e2e hook).
   11 e2e (5 picker + 6 start-here) + 5 unit.
6. **Snap motion pass. ✅ SHIPPED 2026-07-21** (app-only; `/plan-eng-review`
   CLEARED with an outside-voice pass that reversed one call — see below).
   **Settle-on-place:** a placed block animates as it lands — inserts
   scale-and-fade in (`block-settle-in`, `transform-origin: top` so popovers
   measuring mid-settle stay anchored), moved blocks bounce with NO opacity
   dip (`block-settle-move` — a dragged block fading at the drop point reads
   as a glitch). Detection is **explicit meta-tagging, not step-diffing**
   (eng-ruled T2-1: Enter's open-slice ReplaceStep and every settings-write
   ReplaceAroundStep read as inserts at the step level — heuristics are
   disqualified): a new `SettleMotion` extension honors a settle transaction
   meta (`wrapInColumns` tags its own tr), an `armSettle()` request store for
   the 3 invocation funnels (SlashMenu / runInsert / InsertMenu — 'Text'
   transforms excluded), and PM's native `uiEvent:'drop'` meta for drag.
   Bulk cap (>3 blocks = markdown import) settles nothing. Decorations clear
   per-block on `animationend` (closes the NodeView-remount replay window)
   with a destroy-safe 1.2s janitor for reduced-motion/hidden tabs.
   **Insert-line amendment (eng-ruled A2/T2-4):** the cursor-tracking
   magnetic insert-line is NOT built — since stage 1, `+`/`/` insert at a
   deterministic position with no approach phase; the drag drop-line is the
   built-in prosemirror-dropcursor styled as the accent line (its built-in
   discrete snap-to-nearest-gap IS the magnetic feel; an animated glide is
   descoped — the element is recreated per update, so CSS can't animate it).
   **Reduced-motion:** one consolidated block; every transform-bearing
   animation (command bar, drawer, both settles) collapses; the two
   pure-opacity fades keep fading. Keyboard ⌘⇧↑/↓ reorder settle deferred
   with a debounce design note (TODOS.md). 13 unit + 7 e2e
   (`snap-motion.e2e.ts`: settle appear + sub-900ms animationend clear,
   transform-no-settle, column-split, drop-signature move, reduced-motion ×2,
   popover-anchor-mid-settle).
7. **Top-toolbar diet + optional focus mode. ✅ CLEANUP SHIPPED 2026-07-21;
   focus mode DEFERRED** (author-ruled: cleanup-only now, focus mode its own
   mini-arc). The toolbar was already slim (block insertion left it in the
   2026-07-08 reorg — it's now text formatting + inline math + Define + a
   contextual column cluster). Cleanup done: removed the last inline control
   duplicating a settings-mode field — the faded-worked-example's inline
   "Label steps" header toggle (the same `showStepLabels` flip lives in the
   block's ⚙ settings mode via `blockControls.ts` `simple`; progressive
   disclosure — technical controls hide until Select → settings). **Kept as-is
   (author-ruled):** the block-style picker STAYS in the toolbar (it's
   text-block formatting a teacher reaches for constantly — the design doc's
   "move block-type controls to the docked bar" was overridden as Docs-native
   friction); the column cluster stays contextual in the toolbar. **DEFERRED
   to its own mini-arc:** the dim-the-rest **focus mode** — net-new UX needing
   a caret-tracking ProseMirror plugin (CSS `:focus-within` can't identify the
   caret's block under one contenteditable — the same wall that deferred
   stage-1 gutter focus-parity), off-by-default/optional, deserving its own
   design + eng pass rather than bundling here.

**Moved OUT to slice 6.5** (eng review — split from this arc): **smart defaults + just-in-time
surfacing** (the "accept equivalent forms?" inline suggestions). It's a net-new interaction
subsystem with *unvalidated* heuristics (per-block detectors, dismissable chips, persistence),
not a restyle — so it gets its own spike to prove the detectors fire reliably and that
teachers want the chip, and it gates nothing in slice 6. The §"Smart defaults" section above
is its spec; build it as 6.5.

## Risks / open questions

- **Two-primary-actions cap** is a default, not a rule — validate per block with the ux-lens
  before stage 3 (fill_in_blank likely earns a third). Never bury a frequently-used action.
- **NodeView reconciliation.** The docked bar + drawer must be a single selection-driven host
  at editor root (like `BlankPopoverHost`), NOT per-block mounting — that reintroduces the
  Stage-13.5 hazard.
- **`Esc` semantics** already mean "exit the math field" in some NodeViews — audit before
  overloading `Esc` for text→Select.
- **Touch gesture set** (tap/grip-tap/long-press) is in scope but needs a real-device pass;
  don't ship the gutter without it.

## Not designed here (out of scope for slice 6)

- Visual tokens (settled), the runtime/published page (unaffected), the drag-to-reorder
  *mechanics* (exist — this restyles their motion), the reference-panel/calculator surfaces.

## Revision log

**2026-07-15 — MC-coherence pass (author-flagged, SHIPPED, 3 commits).** Dogfooding the MC
block surfaced that its settings lived in three unrelated settlements (inline ⚙ footer,
floating multi-select checkbox, emoji per-choice buttons + side-tab panels) and that choice
text couldn't be formatted from the top toolbar (each rich sub-field is a nested Tiptap
instance with its own 6-button mini toolbar). Author-ruled all three fixes, all recommended
options: **(1) The top toolbar formats everything** — new `FieldFocusContext`: nested fields
report focus, the toolbar's mark/math buttons route to the focused field (buttons
preventDefault on mousedown so they never blur it), main-doc-only controls (style picker,
Define, column cluster) disable meanwhile, and the per-field mini toolbars are DELETED
everywhere (~8 sites). The blank/definition popovers allowlist `.editor-toolbar` in their
outside-click handlers. **(2) Block-level settings → the descriptor drawer for ALL FOUR
classic question blocks** (MC / fill_in_blank / matching / ordering — they share the
identical solution/confidence/workSpace trio): shared `Grading` + `Print` drawer groups
(worked solution = a `custom` rich-text field), MC's multi-select and matching's
target-reuse become `simple` settings-mode toggles (same collapse semantics), the four
inline "⚙ Settings" footers + floating checkboxes are deleted (a display-only
`QuestionSettingsSummary` line remains — the free-text readout discipline). **(3) Per-choice
feedback/figure stay ON the row** (block-level drawer would divorce them from their letter)
but redesigned: quiet lucide icons, hidden at rest, fade in on row hover/focus, populated =
accent + always visible; the amber/slate panels de-striped (hairline + wash + small-caps
label, per the 2026-07-14 block-accent pattern). 10 new e2e (4 toolbar-routing + 6
question-settings).

**2026-07-15 — stage 5 build calls (author-ruled, SHIPPED).** Three implementation forks on
the ratified stage-5 design, all decided at kickoff: **(1) Card grid + hover caption** — the
picker's tiles become thumbnail-forward cards (2-across); the one-line descriptions move out
of the tiles into a quiet caption strip narrating the hovered/focused card, keeping the "how
it helps" half without a wall of text (rejected: tooltip-only — invisible on touch; list rows
with thumbnails — stays text-forward). **(2) "Never returns" = session latch, not storage** —
Start-here shows whenever an activity *opens* empty and hides for the session once the doc
ever has content; no persisted flag (an empty doc IS the first-run moment). **(3) The "A
question" starter opens the picker at Blanks** — there is no single "Questions" rail
category; fill-in-the-blank is the bread-and-butter, and the other question categories are
one rail-click away.

**2026-07-15 — drop the "enter edit" primaries (author-flagged, SHIPPED).** The `enterEdit`
primary (Edit/Prompt/Choices/Pairs/Items) placed the caret in a block's content — which
*clicking the block already does*, so it was thin filler on every inline-edited block (confirmed:
even the math block enters edit on click, via `useMathFieldEditing`'s wrapper `onClick`). Removed
it from all ~13 content/question blocks (and math). **`image` is now the ONLY block with a
primary** — clicking an image selects the atom (no inline editor), so Replace/Caption are the
sole way to open its edit popover. Deleted the `enterEdit`/`editPrimary` helpers + `mathBlockControls`
+ the now-dead icon/`openMathFieldMeta` imports. Command bar for a typical block is now
`[Duplicate] [Delete] [⚙]` (gear only when the block has settings). block-command-bar e2e
rewritten around this; 34 e2e + 579 unit green.

**2026-07-15 — settings mode (author-directed redesign, SHIPPED).** Refines the two prior
settings passes into a cleaner interaction: the command bar's **⚙ gear toggles "settings mode"**
— Duplicate/Delete are swapped for the block's **`simple` settings as buttons**, plus an
**"Advanced ⌄"** disclosure that appears *only when* the block has advanced settings (none →
no button). This adds a third descriptor tier: `simple: AdvancedField[]` (the common 1-2,
rendered as bar buttons) alongside the grouped `advanced`. A **toggle** simple setting flips in
place (checkmark state); a **text/number/select** button opens its single field in the drawer
below (reuses `AdvancedDrawer` with a one-field group). Split for the free-text/faded blocks:
placeholder + step-labels = `simple`; word-count + rubric = `advanced`. The quick-bar's ⚙
opens the command bar **straight into settings mode** via an `OPEN_BLOCK_SETTINGS` transaction
meta (inline-reset trick so the per-selection reset doesn't clobber it — same race as the image
popover). A `hasSettings` guard means a no-settings block can't enter settings mode. Net naming:
the **gear = "Settings"** (enters the mode); the overflow inside = **"Advanced"** (this partly
re-reverts the earlier Advanced→Settings label — now both live, at different levels). 7
settings-mode e2e + a quick-bar-handoff e2e; `/playground`-verified (essay: `[Prompt] Placeholder⌄
Advanced⌄ ⚙`).

**2026-07-15 — /plan-eng-review (settings surfacing: home + naming).** After dogfooding surfaced
that the drawer and the old inline "⚙ Options" footers both edit the same settings, an eng
consultation locked two calls (author-ratified). **(1) The drawer is the single settings home;
the inline footers are removed.** The descriptor-driven drawer (settings-as-data in
`blockControls.ts`, one root host) is the DRY/consistent answer vs ~20 blocks each hand-rolling a
footer UI; removing them is only safe *now* because this session's quick-bar ⚙ made the drawer
discoverable (the missing precondition). Done **incrementally + surgically**: removed the footers
from `FreeResponseView` (essay/short-answer) and `SelfExplanationView` — the only blocks whose
full settings are already in the drawer — keeping **display-only readouts** (word target, a new
rubric summary; the preview textarea still shows the placeholder). **Standing discipline:** a
block's inline controls stay until its drawer fields exist, and get deleted in the *same* change
that adds them (no future duplication). **(2) The disclosure label is "Settings," not
"Advanced."** The two-tier model is quick ACTIONS on the bar + the block's SETTINGS in the drawer
(basic + advanced mixed) — "Advanced" implied a nonexistent basic tier and hid core config
(rubric/word-count) from teachers. "Settings" is honest, matches the quick-bar ⚙ gear's tooltip,
and is one consistent label. Internal `advanced`/`AdvancedField`/`AdvancedDrawer` API names
unchanged (right-sized diff — only the user-visible label moved). App-only; e2e updated;
`/playground`-verified (clean essay block, "⌄ Settings" on the bar).

**2026-07-15 — /plan-design-review #2 (dogfooding: select-discoverability).** A real teacher
(the author's wife) tried the built editor and could not find how to delete/manipulate a block.
Root cause: the four-state model made **Select** (which reveals the command bar's
Duplicate/Delete/Advanced) reachable ONLY via grip-click or `Esc` — both undiscoverable to a
non-power-user. The "secondary, opt-in" Select state went too far. **Resolution (author-directed,
SHIPPED):** an always-visible mini **quick-bar** — a small quiet row of standard icon buttons
`[🗑 Delete][⧉ Duplicate][⚙ Settings]` top-right of a block, shown on **hover** AND **while the
caret is in the block** (the latter is what makes it discoverable on touch/iPad — no hover
there). Delete/Duplicate act directly; the ⚙ gear selects the block → the full command bar (its
block-specific primary + the Advanced drawer). Icon-only with `title` tooltips on each (all three
have universal glyphs; the full bar behind ⚙ keeps text labels). A **stay-alive** grace timer +
on-bar freeze keeps it clickable on pure hover — the bar sits just outside the ProseMirror
content, so without it the gutter DragHandle reported "left the block" and unmounted the bar
before the click landed (the reported "can't click without clicking into the editor first" bug).
New
`BlockQuickBarHost` (single root host, mutually exclusive with the command bar). **Grip-click
select removed** — it had a two-click bug; the grip is drag-only now, and `⋮`/`Esc` are the
select paths. This also delivers the **focus/tap input-parity** deferred from stage 1. 5
quick-bar e2e. Click=edit survives (the Docs-native feel is intact); discoverability is fixed by
adding a visible affordance, not by changing what click does.

**2026-07-15 — /plan-design-review (steelman + goal-alignment pass).** The /design-consultation
direction was pressure-tested against the author's five UX goals. Two goal-conflicts were the
root cause of most findings (leaning on Notion power-user conventions for a Docs-native teacher
audience), plus five gaps. All folded in above:

| # | Finding (drift from a goal) | Fix folded in |
|---|---|---|
| 1 | Floating pill *drifts* — fights "snaps into place" | Bar **anchored** to the block; spring on *appearance*, not tracking |
| 2 | Select-first click *feels wrong* to Docs users — fights "works how they feel" | **Click = edit (caret)**; selection is grip/`Esc`-only, secondary |
| 3 | "Snaps into place" only designed for columns | Magnetic insert-line + settle for **insert + reorder** too |
| 4 | `Advanced` hiding can *backfire* (later surprise) — fights "never dragged in" | **Smart defaults + just-in-time inline** suggestions |
| 5 | Cut descriptions but dropped "how it helps" | Block-picker **visual previews/thumbnails** |
| 6 | Hover-only affordances break touch + a11y — fight "no tutorial" | **Persistent quiet gutter dot**; hover/focus/tap parity; 44px targets |
| 7 | First-run empty state under-designed | **"Start here"** with 2–3 one-tap visual starters |
| 8 | `Advanced`, once open, is a wall | **Grouped, most-common-first** drawer |

Post-revision self-assessment against the goals: *snaps into place* 6→9, *no tutorial / feels
right* 5→8, *never overwhelmed* 8→9, *no walls of text / how it helps* 6→8, *technical under
Advanced* 7→9. The remaining softness is inherent uncertainty that only a **real-device
prototype + a teacher watching** resolves — the design can't fully close #2 and #6 on paper.

## Engineering review (/plan-eng-review, 2026-07-15)

**The architectural spine — a control-descriptor registry.** The design mandates a *single*
selection-driven host (to dodge the Stage-13.5 per-chip reconciliation hazard) that must
render *different* controls per block type. The mechanism: each block extension **declares
its controls as data**, registered next to the node (same "add-a-block-in-one-place"
discipline as `slashMenuItems` and the renderer dispatch). The single host reads the
descriptor for the *currently selected* block's type.

```
Block extension (per type)                Single root host (one mount)
┌─────────────────────────────┐           ┌──────────────────────────────┐
│ export const graphControls: │           │ selection changes →          │
│   BlockControls = {         │  register │   desc = controlsFor(type)   │
│   primary: [Edit, Answer],  │──────────▶│   <CommandBar desc/>         │
│   advanced: [                │  registry │   <AdvancedDrawer desc/>     │
│     {group:'Grading',…},     │           │ (host lifetime = editor,     │
│     {group:'Display',…}] }   │           │  NOT per block → no hazard)  │
└─────────────────────────────┘           └──────────────────────────────┘
   ~20 descriptors, each beside its           BlankPopoverHost pattern,
   extension (DRY, one place)                 generalized to all blocks
```

`primary`/`advanced` entries are `{ label, icon, onActivate(editor, pos) }` (+ grouped fields
for Advanced). Adding a block type = add its descriptor; the host needs no edit. This is the
load-bearing piece the design doc omitted — spec + build it in stage 0.

**State → ProseMirror primitive mapping** (so implementers aren't guessing):

| Design state | ProseMirror | Notes |
|---|---|---|
| Rest | — | no active affordance |
| Hover / focus | CSS `:hover`/`:focus-within` + one focus-driven widget | NOT a per-block decoration |
| Edit | `TextSelection` (caret) | the default on click |
| Select | `NodeSelection` on the block | via grip-click or `Esc` only |

**Verification (the biggest gap — resolved):** the design is almost entirely interaction, and
the repo has *no* editor-interaction test harness (`blockTypeGuards` only builds the schema;
gestures are hand-verified on `/playground`). Slice 6 must **stand up a lightweight
browser-driven harness** (Playwright or the gstack browse daemon) driving `/playground`:
click=edit vs grip=select, `Esc`, arrow-move, hover-gutter, drag-snap-to-gap, Advanced-open.
Plus **unit tests for the pure parts** — the descriptor registry, block-picker items, and the
state-mapping. The harness pays forward to every future editor slice.

**Feasibility fixes folded into the stages:** prove the descriptor pattern on 2–3 simple
blocks before the complex ones (stage 3 is a ~20-NodeView extraction, not wiring); CSS-driven
gutter (not a PM decoration per block); selection via grip+`Esc` only (drop "click frame
edge"); static SVG picker thumbnails (not live renders).

## GSTACK REVIEW REPORT

| Review | Trigger | Why | Runs | Status | Findings |
|--------|---------|-----|------|--------|----------|
| CEO Review | `/plan-ceo-review` | Scope & strategy | 0 | — | — |
| Codex Review | `/codex review` | Independent 2nd opinion | 0 | — | — |
| Eng Review | `/plan-eng-review` | Architecture & tests (required) | 1 | issues_open | 1 scope-split + 1 architecture + 4 recs + 1 test-infra, all folded |
| Design Review | `/plan-design-review` | UI/UX gaps | 1 | done | 8 goal-alignment fixes (prior) |
| DX Review | `/plan-devex-review` | Developer experience gaps | 0 | — | — |

- **OUTSIDE VOICE:** not run (Codex unavailable; interactive review with the author sufficed
  for a design-stage spec).
- **VERDICT:** ENG CLEARED — the design is buildable. Locked: control-descriptor registry as
  the spine; smart-defaults split to slice 6.5; interaction test harness required; gutter/
  selection/preview feasibility fixes folded. Real work concentrates in stage 3 (the
  ~20-NodeView control extraction) and stage 0 (the registry + harness) — sequence simplest
  blocks first.

NO UNRESOLVED DECISIONS
