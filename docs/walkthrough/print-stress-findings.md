# Print stress test — ranked findings (2026-12-07)

A find-and-rank pass over the whole print path. **No product code was changed.**
Each finding is a candidate for one author ruling.

**Status 2026-12-08 (overnight, under the author's go-ahead):** 15 fixed (✅), 3 partly fixed (◐), 1 filed with a trigger (#18, 📝) — #11 and #17 were ruled and built the same day — see "Second run" at the end. Every fix carries a guard that was seen red with the fix reverted; most live in `packages/app/e2e/student/print-regressions.e2e.ts`.

**How it was found.** 18 torture activities (17 new plus
`docs/walkthrough/stress-test.md`), 31 prints across three surfaces: the
student route `/a/:id`, the teacher print route's student copy (`sheet`), and
its answer key (`key`). Each was imported with the batch importer's pipeline,
served as its surface serves it, printed with Chromium's paged layout
(`page.pdf`), rendered to PNG and checked by detectors and by eye. Harness,
corpus and detector reliability: [scripts/print-stress/README.md](../../scripts/print-stress/README.md).
Evidence images: [print-stress-evidence/](print-stress-evidence/) (crops at
150–200 dpi, and contact sheets named `sheet-<activity>-<surface>.png`).

**Ranking:** by how badly the defect hurts a printed worksheet a teacher hands
out. A question a student cannot answer ranks above a wrong key, a wrong key
above lost or overprinted content, and that above wasted paper and looks.
Frequency breaks ties.

| # | Defect | Hurts | How often |
|---|---|---|---|
| 1 ✅ | Image answer choices (and any image deep in a long sheet) print **blank** | question unanswerable | any long sheet with images; the stress test itself |
| 2 ✅ | Display maths wider than the page is **cut off** | content lost | any long equation |
| 3 ✅ | Answer key **truncates** a long blank answer | wrong key | any answer wider than about 12 characters |
| 4 ✅ | A writing box taller than a page **overprints** the next questions | page unusable | box ≥ about 58rem on Letter |
| 5 ✅ | In a 3-column row, a faded example or blank line **spills into the next column** | overprint | narrow columns |
| 6 ✅ | A multi-section check group prints a **black rule and screen padding** down every page | looks broken | every activity whose checkpoint covers 2+ sections |
| 7 ◐ | A tall first question: **title alone on page 1**, heading split, prompt apart from its box | wasted page; prompt separated | tall first block |
| 8 ✅ | A figure's "Not to scale" caption **stranded** on the next page | separated caption | figure at a page foot |
| 9 ✅ | Chart category labels and number-line tick labels **overprint each other** | unreadable axis | 8+ categories; wide ranges |
| 10 ✅ | A glossary image taller than a page **overprints** the next entry | overprint | rare |
| 11 ✅ | A keep-whole block taller than a page is **pushed to a new page first** | near-empty page | tall matching / objectives / examples |
| 12 ✅ | A correspondence bank **spreads over three pages**; its column label is stranded | hard to answer | 4+ items with figures |
| 13 ✅ | In-equation gaps print as **one-character boxes** | no room to write | every `\gap{}` |
| 14 ✅ | The teacher print route keeps its **0.25in screen padding** | margins not as set | every teacher print |
| 15 ◐ | Answer-key **formatting**: raw `(20)/(2)`, `73.91666666666667`, ASCII equation | key hard to read | fractions in gaps, seeded means, typed equations |
| 16 ◐ | Empty `{pagebreak}` sections and a teacher-guide tail print **near-empty pages** | wasted paper | author input |
| 17 ✅ | `print.columns: 2` (dormant) **swallows every page break** | breaks ignored | old activities only |
| 18 📝 | Large print (16pt) **does not scale** figures, graphs or labels | small figures | large-print sheets |
| 19 ✅ | A table taller than a page **does not repeat its header row** | minor | tall tables |

---

## 1. Image answer choices print blank (lazy images never load)

**FIXED 2026-12-07** (the commit after b5555075): `awaitPrintReady` switches pending lazy images to eager before waiting. After: the Print button waits 17–120 ms with 0 images unloaded (was 2,040 ms, 4 of 6), and the stress test's question 62 prints its pictures. Guard: `print-action.test.tsx` → "asks for a LAZY image it is waiting on" (red with the fix reverted). Ctrl+P without the button is unchanged (ruling S5-2's accepted residual).

**Evidence.** The stress test's own question 62 ("Which shape has an area of
16 cm²?") printed choices A and B as empty boxes on all three surfaces
([06-lazy-images-blank-stress-test-q62.png](print-stress-evidence/06-lazy-images-blank-stress-test-q62.png)).
PS14's 11-choice picture question printed every choice empty
([06b](print-stress-evidence/06b-lazy-images-blank-ps14.png)). Pressing the
product's own Print button (dialog stubbed) on the stress test: the readiness
barrier waited its full **2,040 ms**, then "printed" with **4 of 6 images not
loaded**; PS14: 10 of 10; the glossary on the student route: 2 of 2.

**Cause.** Every viewer image is `loading="lazy"`: `blocks/Image.tsx:33`,
`blocks/ChoiceFigure.tsx:139`, `print/DefinitionGlossary.tsx:124`. A lazy
image far below the window never starts loading. `awaitPrintReady` collects
`!img.complete` images (`print/printReadiness.ts:170`) and polls them, but
nothing makes them load, so it always times out and prints.

**Confidence.** Confirmed in Chromium's PDF engine and in the barrier's own
behaviour. Not yet confirmed on paper from the print dialog, which may start
loading them itself (too late for the snapshot, most likely). **One hand check:**
open the stress test as a student, do not scroll, press Print, look at Part 4
question 62.

**Fix (no design choice).** In `awaitPrintReady`, before waiting, set
`loading = 'eager'` on every pending lazy image under the root (the browser
then fetches them), and keep the bounded wait. Optionally also on
`beforeprint`, which covers Ctrl+P on a page whose images already arrived.

## 2. Display maths wider than the page is cut off

**FIXED 2026-12-08 — option A:** MathBlock measures each equation's natural width in ems (`--vw-math-w`), and on paper (and in the teacher's preview) the render is a size container whose equation is scaled to fit: `font-size: min(1em, 100cqw / w)`. An equation that fits keeps exactly 1em. The rules ride MathBlock's lazy chunk (`blocks/MathBlock.css`), so the shell stylesheet does not grow, and they work under Ctrl+P too. Guard: `print-regressions.e2e.ts` #2. The re-print also caught a regression from #3 (a keyed blank's inline min-width poking out of a narrow table cell), fixed and guarded.

**Evidence.** PS02's long product prints to y₉ on the student copy and loses
the rest; the key loses the right-hand side
([04a](print-stress-evidence/04a-display-math-clipped-student.png),
[04b](print-stress-evidence/04b-display-math-clipped-key.png)). DOM: 965px of
maths in a 720px box.

**Cause.** `.viewer-math-block__render { overflow-x: auto }`
(`viewer.css:1295`) has no print override: a scroll box on screen is a clip on
paper.

**Fix — a design choice:**
- **A (recommended):** in print, shrink an over-wide equation to fit (measure
  once in the print barrier and set a `transform: scale()` / font-size), the
  R9 rule tables already follow ("capped and its type shrinks, never clipped").
- B: let KaTeX break the line (`\\` or automatic breaking at relations). Only
  some equations have a break point.
- C: `overflow: visible` in print. It runs into the margin and, past it, off
  the paper. Not recommended.

## 3. The answer key truncates long blank answers

**FIXED 2026-12-08:** a keyed blank prints its answer as text (a `span` with the same class, `role=textbox`, `aria-readonly`), which wraps; the input stays for every other case. Guard: `print-regressions.e2e.ts` #3 (red on the old code: the input reported the right value and printed 22 letters).

**Evidence.** "photosynthesisandchemo|" in PS02's key
([05](print-stress-evidence/05-key-truncates-long-blank-answer.png)); "the
quick brown fox jump|" in PS08's key (622px of text in a 193px field).

**Cause.** The key writes the answer into the `<input>` itself
(`.viewer-blank__input[data-answer-key]`, `viewer.css:1793`). An input never
wraps or grows, so anything wider than the field is cut.

**Fix — a design choice:**
- **A (recommended):** in the key, print the answer as text (a span in place
  of the input, the same underline), which wraps.
- B: size the field to its answer in the key only (`size` = answer length).
  Long answers then push the sentence around, and still clip past a line.

## 4. A writing box taller than a page overprints the next questions

**FIXED 2026-12-08 — option B, not the recommended A (author agreed 2026-12-08), and why:** a printed writing box is capped at 8in (`min(<n>rem, 8in)`, set in `container/layoutStyles.ts` where the size is emitted, so the shell stylesheet does not grow). Under one page on either paper at margins up to 1in, so it can never overprint; a box split across two sheets (option A) is arguably worse to write in than one page-high box. Ordinary sizes are emitted exactly as before. Guard: `print-regressions.e2e.ts` #4. PS11 went from 12 pages to 7, no overprint.

**Evidence.** PS11: an essay box set to 75rem runs onto the next page and is
drawn over the following self-explanation prompt, its box and the next row
([02](print-stress-evidence/02-essay-box-overprints-next-question.png)).

**Cause.** The box is a `<textarea>` with a print `min-height`
(`viewer.css:2581`, `--print-answer-space`). A textarea is monolithic:
Chromium cannot split it, lets it overflow the page, and lays the next block
out after the page break, under the overflow.

**Fix — a design choice:**
- **A (recommended):** in print, draw the box as a plain bordered `div` of the
  same height (it then splits across pages like any block, the border closed
  on both pieces with `box-decoration-break: clone`).
- B: cap the printed box at one page's content height. Loses the teacher's
  extra room silently.
- C: refuse work space above a page in the editor. Doesn't help A4 vs Letter.

## 5. Content spills out of a narrow column (3-column rows)

**FIXED 2026-12-08:** the numbered-block grid is `2.5rem minmax(0, 1fr)` (a bare `1fr` never shrank below the faded example's min-content); that alone also ends the blank-line spills (re-run: no `wider-than-column` hits). Guard: `print-regressions.e2e.ts` #5.

**Evidence.** A faded example in a 3-column row is 77–96px wider than its
column and overprints the learning objectives beside it
([07](print-stress-evidence/07-faded-example-spills-into-next-column.png));
fill-in blank lines spill 11–23px in 3-column rows (PS04, PS05).

**Cause.** In print, `.viewer-blank__input { min-width: 8ch }`
(`viewer.css:2397`) plus the faded example's list indent and padding exceed a
211px column (suspected; the screen rule's `max-width: 100%` at
`viewer.css:841` does not hold it inside the faded example's list — not
pinned further).

**Fix.** `min-width: min(8ch, 100%)` on the printed blank, and `min-width: 0`
on the faded example's steps so they shrink with the column. Add the harness's
`wider-than-column` check to print-rules for every type in a 3-column row.

## 6. A multi-section check group prints a black rule down every page

**FIXED 2026-12-07/08:** the screen bracket is `:where()`'d to zero specificity, so the plain print reset wins. A twin rule does the same for the teacher's on-screen print preview (`[data-viewer-mode='print']`), so preview and paper agree. Guard: `structure/check-group-unboxed` in print-rules, on paper and in the preview (each red with its rule reverted). The stress test's PDFs have no page-long rule.

**Evidence.** A 2px black rule down the left of pages 2–17 of the stress test
on every surface, content inset 16px
([01](print-stress-evidence/01-check-group-rule.png),
[sheet](print-stress-evidence/sheet-00-stress-test-student.png)); every page of
PS04 and PS09. (Background graphics on, it is also a grey band.)

**Cause.** `.viewer-check-group:not([data-group-sections='1'])`
(`viewer.css:303`, specificity 0,2,0) sets the border, background and padding;
the print reset `.viewer-check-group { border: none; padding: 0; background:
none }` (`viewer.css:2095`, 0,1,0) loses to it.

**Fix (no design choice).** Give the print reset the same selector (or
`:where()` the screen one). One line.

## 7. A tall first question: title alone, heading split, prompt apart from its box

**PARTLY FIXED 2026-12-08:** `.viewer-print-heading` is `break-inside: avoid`, so the title and course line never split. Guard: `print-regressions.e2e.ts` #7. **Residual:** when the first block after the heading is nearly a page tall, its prompt can still end page 1 with the box on page 2 — Chromium breaks inside the block rather than after the heading's `break-after: avoid` chain, and `break-before: avoid` on the box made no difference (tried, measured, removed).

**Evidence.** PS11 (a short answer with a near-page box as question 1): page 1
holds the title only; the course line, section heading and prompt are on
page 2; the box on page 3 — three pages for one question
([08](print-stress-evidence/08-prompt-apart-from-box-title-alone.png)). The
`short_answer` block (911px, under a page) split despite `break-inside: avoid`.

**Cause.** A chain of `break-after: avoid` (print heading `viewer.css:2057`,
section title, block) ending in a block that cannot fit after them. Chromium
gives up on the chain and breaks inside it, at the worst place. The same
class as the reference-sheet fix of 2026-12-07, triggered by a body block.

**Fix — a design choice:**
- **A (recommended):** `break-inside: avoid` on the print heading itself (title
  + course always together), and let a free-text block break between its
  prompt-plus-first-part and the rest of its box (once #4's box is a div).
- B: drop `break-after: avoid` from the print heading, so the title stays on
  page 1 with whatever fits. Leaves the prompt/box split.

## 8. "Not to scale" stranded on the next page

**FIXED 2026-12-08:** `graph_figure` is `break-inside: avoid` (registry + print list), so the drawing and its caption move together. Guard: `registry.test.ts` and print-rules `spec/break-inside`; the PS14 re-print has no stranded caption.

**Evidence.** PS14: Fig 1 at the foot of page 1, its "Not to scale" caption at
the top of page 2 ([10a](print-stress-evidence/10a-caption-apart-p1-bottom.png),
[10b](print-stress-evidence/10b-caption-apart-p2-top.png)). The 2026-12-07 fix
(4b5e0245) covered the authored caption above the figure, not the automatic
one below it.

**Cause.** `GraphFigure.tsx:170` puts the figcaption after the SVG; the block
(`graph_figure`) is not in the print keep-whole list and the caption has no
`break-before: avoid`.

**Fix.** `break-inside: avoid` on `[data-block-wrapper='graph_figure']` (a
figure is never taller than a page by its print cap), or `break-before: avoid`
on `.viewer-image__caption` in print.

## 9. Chart and number-line labels overprint

**FIXED 2026-12-08:** chart category labels wrap to what their slot holds (up to three lines) and, only when one word is still wider than the slot, shrink together down to 7px — never rotated (N4). A number line labels every 2nd, 5th or 10th tick when every one would collide; every tick is still drawn. Guard: graph-kit `print-labels.test.ts` (measures label extents in the SVG; red on the old renderers).

**Evidence.** 12 categories of ≤20 characters (the importer's own limits)
print on top of each other
([09a](print-stress-evidence/09a-chart-category-labels-overprint.png)); a
number line from −100 to 100 step 5 prints its labels as one smear
([09b](print-stress-evidence/09b-number-line-labels-overprint.png)). Also on
screen, but paper is where nobody can hover.

**Cause.** `wrapChartLabel` (`graph-kit/src/static-svg/chart-svg.ts:79`) wraps
to ~10 characters regardless of the slot width; `number-line-svg.ts:45`
labels every tick step whatever the spacing.

**Fix — a design choice:** label every 2nd/5th tick (number line) and wrap to
the slot width or abbreviate (chart) automatically, **or** make the importer
refuse what cannot be drawn (it already refuses >12 categories and >20
characters; the product of the two is the real limit).

## 10. A tall glossary image overprints the next entry

**FIXED 2026-12-08:** `.viewer-glossary__image` is capped at 6in in print. Guard: `print-regressions.e2e.ts` #10. PS12 drops from 6 pages to 4.

**Evidence.** PS12: a 1000px definition image runs past its page and under the
next entry's term ([03](print-stress-evidence/03-glossary-image-overprints-next-entry.png)).

**Cause.** `.viewer-glossary__image` has `max-width` only (`viewer.css:2280`);
body images printed whole in the same run.

**Fix.** `max-height` of one page's content height (or ~60% of it) in print.

## 11. A keep-whole block taller than a page still costs a near-empty page

**FIXED 2026-12-08 (author's ruling: the targeted change, not the general one):** a learning-objectives list may split between its items (each item stays whole), and a matching question whose ITEMS are all figures may split between rows, as one whose bank is all figures already could. Worked and faded examples and writing boxes stay whole by design. Guard: `print-regressions.e2e.ts` #11. PS10's first page went from 26% to 81% full.

**Evidence.** PS10 page 1 is 74% empty: the first matching (graph items,
1777px) is pushed to page 2 and then splits anyway; the same for a 45-line
objectives list and a 30-step worked example (PS14).
[sheet](print-stress-evidence/sheet-10-banks-with-figures-sheet.png).

**Cause.** `break-inside: avoid` (`viewer.css:2348` list) moves a block to a
fresh page before it learns it will split there too.

**Fix — a design choice:** measure in the print barrier and drop `avoid` from
any block taller than a page (a `data-print-tall` attribute), **or** accept it
as the price of keeping ordinary blocks whole.

## 12. A correspondence bank spreads over three pages

**FIXED 2026-12-08:** the column label is `break-after: avoid`. Guard: `print-regressions.e2e.ts` #12. **Residual:** the question's PROMPT can still end a page with its bank on the next (PS08 key, page 3 → 4). Whether items should print before the bank is still open.

**Evidence.** PS10's 4-column correspondence: graph cards on pages 5–6,
gradient list on page 6, descriptions and the item rows on page 7. PS08: the
"Graph" column label alone at the foot of page 3, its cards on page 4
([11](print-stress-evidence/11-correspondence-label-stranded.png)).

**Cause.** A correspondence with figures is `break-inside: auto`
(`viewer.css:2538`) by design, with no `break-after: avoid` on its column
labels.

**Fix.** `break-after: avoid` on the column label; a ruling on whether the
items (the rows the student writes on) should print before the bank.

## 13. In-equation gaps print as one-character boxes

**FIXED 2026-12-08 — fixed width, not sized to the answer:** an empty gap prints as `\boxed{\phantom{0000}}` (`EMPTY_GAP_LATEX`, shared by block and inline gaps): about four digits wide and a digit tall. Sizing it to the answer would tell the student its length. Guard: `print-regressions.e2e.ts` #13. The `math_block` and `worked_example` print baselines were regenerated on x86-64 for it.

**Evidence.** `\gap{123456789012345}` prints a box one character wide on the
student copy ([13](print-stress-evidence/13-gap-boxes-one-character-wide.png));
the key's box grows to fit. The stress test's `4x = □` is the everyday case.

**Fix — a design choice:** a minimum printed gap width (4–6em), or one sized to
the answer's length (leaks the answer's length; the key already shows it).

## 14. The teacher print route keeps 0.25in of screen padding

**FIXED 2026-12-08:** `.activity-print` has no padding in print (`activityPrint.css`). Guard: `print-regressions.e2e.ts` #14.

**Evidence.** Every teacher print starts 54pt from the paper edge against the
student route's 36pt, and is 0.5in narrower than the configured margins give
(ink boxes in every `measure.json`). PS02's long maths clips sooner on the
student route for the same reason in reverse.

**Cause.** `<main className="activity-print … p-6">`
(`ActivityPrint.tsx:505`); the print rules in `index.css:105` reset the sheet,
not `main`.

**Fix.** `.activity-print { padding: 0 }` in print (`activityPrint.css`).

## 15. Answer-key formatting

**PARTLY FIXED 2026-12-08:** gap answers go through `keyAsciiToLatex` (fractions, roots, products), so `\frac{20}{2}` prints as a fraction; a typed-equation key prints `y = x² − 6x + 7` (`keyEquationText`). Guards: `keyLatex.test.ts`, `print-regressions.e2e.ts` #15. **Left for a ruling:** the unrounded seeded mean is deliberate (`seeded/resolveEntry.ts` → `displayNumber`: "a key sheet prints the exact answer"); showing it to the blank's tolerance (`73.92`) would change that decision. The key still prints the model's expanded form, not the authored one, and `10.5` vs `10.50` between a gap and a blank is unchanged.

- A gap answer `\frac{20}{2}` prints as `(20)/(2)` (PS08 key #5).
- A seeded mean prints `73.91666666666667` (PS09 key #2).
- A typed-equation answer prints as ASCII, `y = x^2 - 6x + 7`, and in an
  expanded form the author did not write (PS08 key #13).
- A seeded value prints `10.50` in a blank and `10.5` in a gap (PS08).

**Fix.** Typeset key values through KaTeX, round to the blank's tolerance, and
print the authored form.

## 16. Near-empty pages from author input

**PARTLY FIXED 2026-12-08:** the importer warns about a `{pagebreak}` section with nothing in it (it still imports: the author may mean it). Guard: `markdownToTiptap.test.ts`. The teacher-guide tail page is unchanged.

Empty `{pagebreak}` sections print one heading per page (PS04 pages 2, 8, 9);
a teacher guide that overflows by one bullet costs a page (PS13 page 3).
**Fix:** an importer warning for a `{pagebreak}` section with no content;
optionally no forced break after a guide whose tail is short. Low.

## 17. `print.columns: 2` swallows page breaks

**FIXED 2026-12-08 (author's ruling: retire it):** print no longer reads `meta.print.columns`; the schema keeps the field so stored documents parse. 0 of 24 live activities had it set. Guard: `print-regressions.e2e.ts` #17. PS15 now honours its page breaks. Removing the rule also brought the shell CSS back under the old 16.85 KiB cap, so the overnight raise was undone.

PS15: both `{pagebreak}` sections print on page 1, in columns. Known and
documented at `viewer.css:2117`; the field is dormant. **Fix:** migrate stored
`columns > 1` to 1, or ignore the field. Low.

## 18. Large print does not scale figures

**FILED 2026-12-08 (author's ruling):** TODOS → "Large print does not enlarge figures", trigger: a teacher sets a print font above 12pt, or a student's large-print need comes up (0 of 24 live activities use more than 11pt).

PS07 (A4, 16pt): text grows, graphs, figures and their labels stay the same
size. **Fix:** a ruling on whether `fontSize` should scale figure caps. Low.

## 19. A tall table does not repeat its header

**FIXED 2026-12-08:** an authored header row renders in `<thead>`, which the browser repeats on every page a long table runs onto. Guard: `print-regressions.e2e.ts` #19.

PS01's 40-row table continues on page 6 without its header row. **Fix:** emit
the header row as `<thead>` (Chromium repeats it). Low.

---

## Checked and sound

Lists, callouts, worked examples and objectives split cleanly with borders
closed on each piece; 2-, 3- and 4-figure rows on Letter and A4; seeded values
on all surfaces (no `{a}` or `\seed` reached paper); the DoL after a page
break; Version B; a three-page reference sheet; very long words and link
addresses wrap; tall body images scale to the page.

## What the existing print lanes should have caught, and why they didn't

| Finding | Lane that should have | Why it didn't |
|---|---|---|
| 6 check-group rule | `print-rules` / `printExpectations` | No check group appears in any print fixture, and no rule names `.viewer-check-group`. The DevViewer fixtures are single-section. |
| 1 blank lazy images | `printReadiness` unit tests, `print-rules` | The unit tests stub images; the DevViewer fixtures are short, so every image is near the window and loads. Nothing prints a long sheet. |
| 3 truncated key | `print-answer-key` | It asserts the input's `.value` equals the key — true, while the visible text is cut. It reads the DOM, not the paper. |
| 2 clipped maths, 4 box overprint, 5 column spill, 10 glossary overprint | `print-baselines` | Screenshots of one block type at a time under print media in one continuous viewport: no pagination, no long content, no 3-column rows. An overflow into the next page or column cannot appear in that frame. |
| 7, 8, 11, 12 page-flow defects | `print-pagination` | It counts pages; it never asks where a given block landed (its header records that as a decision). The marker technique here answers that without a PDF library on the JS side. |
| 14 teacher padding | none | The teacher route is never printed by any lane; baselines use `/dev/viewer`. |

The common thread is the 2026-12-07 lesson again: every lane looks at one block
or one rule at a time, and print breaks in combinations and across page
boundaries. The cheapest durable fix is to promote a few corpus activities
(00, 06, 11, 14) and four detectors (keep-whole split, stranded heading,
caption apart, wider-than-column) into `print-pagination`, with heights fixed
in CSS rather than left to font metrics, as the reference-sheet row does.

## Not done here

- **Linux / `pnpm print:linux`:** not run. No baseline was touched, and the
  harness measures structure rather than pixels; its page counts and splits
  may differ by a line on Linux.
- **Real Ctrl+P / print dialog:** not exercised (finding 1's hand check).
- **The foldable layout:** not printed.

## Second run (2026-12-08, after the fixes)

Same corpus, same 31 prints, `scripts/print-stress/run.sh`. Detector counts, first run → second:

| detector | before | after |
|---|---:|---:|
| wider-than-page | 8 | 0 |
| wider-than-column | 9 | 0 |
| clipped-in-box | 4 | 0 |
| caption-apart | 1 | 0 |
| keep-whole-split | 3 | 1 |
| answer-box-split | 3 | 1 |
| near-empty-page | 31 | 18 |
| block-split | 21 | 14 |
| keep-whole-split-forced | 13 | 11 |
| blank-page | 0 | 1 |
| overprint (low trust) | 58 | 70 |

Total pages 285 → 278 (PS11 12 → 7, PS12 6 → 4). The one blank page is PS15's dormant two-column setting (#17, awaiting a ruling). Every new overprint hit was checked by eye: stacked fractions in KaTeX (the reference sheets, once the corpus's `\frac` typo was fixed, and the PS02 key's written answer), the detector's documented false positive. Stranded headings are PS04's deliberately empty page-break sections, which now warn on import (#16).

**Still open:** #18 (filed with a trigger, by ruling); the residuals noted under #7, #12, #15 and #16. (#11 and #17 were ruled and built 2026-12-08.)

**Independent review (Fable, 2026-12-08) of the overnight fixes**, acted on in the commit after `97a3e9e5`:
- *High, fixed:* the #15 formatter could print a DIFFERENT expression — `x^2/3` as x to the ⅔, `3/x^2` as (3/x)², `sin (x)/2` as sin(x/2). It now makes a fraction only from parenthesised groups, plain numbers or `sqrt(…)` with nothing binding tighter on either side, and leaves everything else as written; the reviewer's cases are pinned in `keyLatex.test.ts`.
- *Medium, fixed:* #9's number-line thinning dropped every odd label on an ordinary −10…10 axis and could skip 0; labels are now counted from 0 and fitted pairwise with per-glyph widths (`print-labels.test.ts`).
- *Medium, fixed:* #16's warning fired when a plain section followed the empty page break (that page is not empty); it now needs another page break or the end.
- *Low, fixed:* a display equation hidden when first measured is measured again on `beforeprint`.
- *Low, left:* a keyed blank's line is as wide as its answer, not the blank; the ≤480px check-group padding still applies to a phone-width print preview.

## The residuals (ruled and built 2026-12-08)

| Residual | Decision | Built | Guard |
|---|---|---|---|
| Ctrl+P prints far-down images blank | load every image eagerly once the page is idle | `print/idleEager.ts` (`useImageLoading` in Image, ChoiceFigure, the glossary); `beforeprint` flips it too | `print-regressions.e2e.ts` #1 — no scroll, no Print button |
| #7 a near-page box under the title splits from its prompt | cap a printed box at 7in, not 8 | `layoutStyles.ts` `MAX_BOX_REM = 42` | #4 (now ≤ 672px) |
| #12 a prompt ends a page with its bank on the next | keep matching/correspondence prompts with what follows; the bank stays before the items | `viewer.css` break-after list | #12 |
| #15a the unrounded seeded mean | show the key to the blank's tolerance (±0.01 → 2 places); exact without one; never pads; grading untouched — reverses the "key prints the exact value" decision | `resolveEntry.ts` `toTolerance` | `seeded-display-places.test.ts` |
| #15b the expanded typed-equation key | the authored text is not stored, so a quadratic with a tidy shift prints in vertex form, `y = (x − 3)² − 2` | `extract.ts` `keyModelText` | `keyLatex.test.ts` |
| #15c `10.5` in a gap vs `10.50` in a blank | a seeded maths entry with no symbol left shows as a number, like a blank | `resolveEntry.ts` | `seeded-display-places.test.ts` |
| #16 teacher-guide tail page | **left as is** (author agreed): the guide's own page is on purpose | — | — |
| a picture taller than a page leaves page 1 empty | cap a printed body picture at 6in (not a cropped one) | `viewer.css`, sharing the glossary picture's rule | #6 |

Costs: shell CSS cap 16.85 → 16.9 KiB again (author approved); shell JS spend ledger +409 B for all of 2026-12-08's shell changes.

**Fable review of the residual fixes (2026-12-08), acted on before commit:** a maths key that bound to `1/3`, `sqrt(2)` or `2pi` would have shown as a decimal (now only plain arithmetic shows as a number); tolerance rounding trims only for 1, 0.1, 0.01 … and never prints `-0.00`; practice's released answer passes the same tolerance as print; an image mounted on a later page waits for its own idle moment. (A centring rule for capped pictures was tried and removed: printed pictures sit at the left, and the `image` print baseline caught it moving them all.) Guards in `seeded-display-places.test.ts`.

## Fourth run (2026-12-08, after the residuals)

277 pages. No image is left unloaded on any surface even though the harness prints without the Print button (the Ctrl+P path); no box splits from its prompt; no near-empty page in front of a tall picture. Near-empty pages fell 31 → 11, all deliberate: PS04's empty page-break sections (warned on import), PS07's 8rem work space at 16pt, and the key's teacher-guide page (#16, left by ruling). `did-not-print` rose 6 → 10 only through the harness's known bottom-edge marker blind spot (every caption checked present in the PDF text).

---

# Fable stress pass (2026-12-08) — ranked findings

Three Fable agents each wrote a new corpus for an area the first pass had not covered, printed it with the harness (`PRINT_STRESS_CORPUS`) and inspected every page: **A** the teacher print page and its settings (versions, keys, DoL, margins, fonts, header), **B** layout combinations (3–4 column rows, image-heavy questions, unicode, video and photo blocks), **C** content extremes (heavy maths, graphs, charts, number lines, figures). 19 activities, 86 prints. The top items were re-checked by eye in this session; images in [print-stress-evidence/fable/](print-stress-evidence/fable/). The agents' corpora are in the session scratchpad, not the repo.

Ranked by harm to a printed worksheet. "F" numbers are new. **F1 and F8 FIXED 2026-12-08**: the three maths components share `inline/useMathHtml.ts`, which re-typesets whenever the string changes (guards `math-rerender.test.tsx`, `print-regressions.e2e.ts` F1); the teacher page drops `min-h-screen` and the layout's top margin in print (guard F8: one page, at the margin). Still open from F1's review: a live gap field on SCREEN keeps its first equation if the same block is re-seeded (`MathBlock.tsx` MathLive effect deps) — print is unaffected. **F2–F7, F9, F10 FIXED 2026-12-08** (each guard red on the old code): the chart's left margin grows to its widest value label (F2); the number line's margins grow to its end labels (F3); graph axes step from 0 at a size the window can hold, place y labels inside the width, and edge-anchor end x labels (F4) — `graph-kit/tests/print-labels.test.ts`; a table measures its unbroken width at two font sizes and shrinks the font in print to fit its column (`--print-table-k/b`), and key cells wrap at word breaks (F5); choices, matching and correspondence items wrap long words (F6); the student copy prints the static render of a gap equation, not the live field (F7); the header label wraps (F9); picture choices drop to one column when two would be under 9rem (F10) — `print-regressions.e2e.ts` F5–F10. Baselines `table` and `interactive_graph` regenerated on amd64. Caps raised under the author's "allow for any overhead increase": shell JS 159.9 → 160.4, CSS 16.9 → 17.0, progress journey 39.4 → 39.6. A Fable review of that batch found seven more, all fixed the same day: an edge-anchored x end label could overprint its kept neighbour (now dropped); a table hidden on screen never measured, so it lost its fixed layout on paper (now `data-print-fit` gates the shrink, re-measured at the print media change, never below 6pt, state pills excluded from the measure); the gap equation's static render was `display:none` on screen and so unmeasurable (now zero-height), and the field was hidden on paper even with no static render to replace it (`data-print-static`); `fineStep` halved into 0.031-style labels and changed windows that already held two lines (now 1-2-5, only when fewer than two lines); the chart and number-line margins only counted the end values (now every tick); the picture-choice minimum could exceed a narrow container (`min(100%, …)`). Guards added for the edge overlap, the left-edge y label, `fineStep`, and the F7 screen hide.

| # | Defect | Hurts | Suspected cause |
|---|---|---|---|
| F1 ✅ | **Versions B–D print Version A's numbers in every equation** — the sheet contradicts its own text and its key ([sheet](print-stress-evidence/fable/F01-version-b-sheet-prints-version-a-maths.png), [key](print-stress-evidence/fable/F01-version-b-key-correct.png)) | wrong question on paper | `InlineMath` (`inline/InlineContent.tsx:293`) and `MathBlock` (`blocks/MathBlock.tsx:85`) keep their rendered HTML in state and re-render only from `null`; changing Version keeps the block ids |
| F2 ✅ | **Chart value axis loses its leading digits**: 100 000 prints "00 000" ([image](print-stress-evidence/fable/F02-chart-axis-loses-leading-digits.png)) | wrong number on paper | `graph-kit/src/static-svg/chart-svg.ts` fixed `LEFT = 46` |
| F3 ✅ | **Number-line end labels cut to a different number** ("-1000005" → "1000005") | wrong number | `number-line-svg.ts` fixed `MARGIN = 24` |
| F4 ✅ | **Graph axis labels**: "-960" → "960" at the clamp; thinned from the minimum, not 0; a −0.5…0.5 window draws no grid or labels | wrong number / unreadable | `graph-svg.ts:137, 196–208` |
| F5 ✅ | **Key in a narrow table cell prints an answer one digit per line** (11 → "1 / 1"); the sheet's write-on lines are ~10px; headers break mid-word ([image](print-stress-evidence/fable/F04-key-in-narrow-table-cells.png)) | wrong-looking key, no room to write | print `table-layout: fixed` + `overflow-wrap: break-word` (`viewer.css` table rules) |
| F6 ✅ | **A long word in a multiple-choice or matching item overprints the next columns** of a 3-column row ([image](print-stress-evidence/fable/F05-long-word-overprints-3-col-row.png)) | overprint | `.viewer-mc__fieldset` has no `min-width: 0`; choice labels no `overflow-wrap` |
| F7 ✅ | **Student copy: an equation with gaps prints the live answer field** — one-character grey boxes, no fit-to-width, cut at the edge ([image](print-stress-evidence/fable/F06-student-gap-equations-mathlive-boxes.png)); #2 and #13 reach only the teacher's print | no room to write; content cut | `MathBlock.tsx` removes the static render once MathLive mounts, so print has no twin (inline gaps keep one) |
| F8 ✅ | **A one-page teacher print gets a blank second page** — a regression from #14 ([image](print-stress-evidence/fable/F07-blank-second-page-teacher.png)) | wasted sheet | `main` keeps `min-h-screen`; with `padding: 0` the grid's `mt-4` collapses through it (`ActivityPrint.tsx:505, 519`, `activityPrint.css`) |
| F9 ✅ | **A long custom header label shrinks the whole worksheet** (14pt body measured at 9.3pt on A4) | everything small | `.viewer-print-header__label { white-space: nowrap }` |
| F10 ✅ | **Six picture choices in a 3-column row print as ~28×16px thumbnails** | unanswerable | the all-figure choice grid is always two columns |
| F11 ✅ | **Figure and choice-figure labels cut at the edge** ("4 cm" → "cm", "5.18 cr") ([image](print-stress-evidence/fable/F11-choice-figure-labels-cut.png)) | wrong-looking labels | label scale 1.75× without a matching window inset (`graph-svg.ts:746, 758`) |
| F12 ✅ | **Data plots**: tick labels smear (#9's thinning never reached `data-plot-svg.ts`); histograms have no frequency scale, so the key shows shapes without counts | unreadable / key unusable | `data-plot-svg.ts:164–170` |
| F13 ✅ | Number-line, dot-plot and chart labels about 3pt in 3–4 column rows | unreadable | the SVG scales with the column, labels with it |
| F14 ✅ | Ordering text crosses its box in 4-column rows; a faded example's blank pokes through its border | overprint (small) | `.viewer-ordering__content` cannot shrink |
| F15 ✅ | Chart: a long title is cut at both ends; stacked 12-category labels overprint; a dense step-1 axis overprints | unreadable | `chart-svg.ts` title not wrapped; #9 fitting not applied to stacked/value axes |
| F16 ✅ | A fill-in in a 6-column row cuts a long word at the page edge | content cut | blank floor in a very narrow column |
| F17 ◐ | Angles round a point: labels collide, arcs merge; a very tall thin figure has no print height cap (page 87% empty, caption alone on the next) | unreadable / wasted page | figure label placement; no figure height cap |
| F18 📝 | Right-to-left sentences print in scrambled order (screen too) | unreadable | no `dir="auto"` on text blocks |
| F19 ✅ | Importer lets broken content reach paper silently: an image-only `order` item imports empty; `options: ruled` above `figure:` prints the figure's source; `\seed{c+d}` prints red raw LaTeX; `{{=a*b}}` in a choice prints literally | wrong question | `mdImport/inline.ts:414`, `fences/columns.ts:59`; no warning paths |
| F20 ✅ | Key formatting: mixed number `1\frac{7}{12}` prints `1(7)/(12)`; `==` keys print raw ascii; a seeded `\frac{k}{a}` gap prints unevaluated | key hard to read | `keyLatex.ts` refuses a fraction after a digit (by design since the review); `==` keys not formatted |
| F21 ✅ | Faded example numbers its headings, lists and images as steps | confusing | faded step numbering |
| F22 ◐ | Cosmetic: a section heading sits ~5px under the content above; problem spacing 0 still leaves ~34px; a reference-box graph touches its text; the key has no "Answer key" label and keeps full work space; a blank is 145px on the teacher sheet and 62px on the student route | looks | various |

**Batches 1 and 2 (2026-12-08, author: "Yes, batches 1–2"):** F20 — a mixed number keys as one (`1\frac{7}{12}`), powers are braced (`x^10`), and a `{{==…}}` blank's key prints typeset; a seeded `\frac{k}{a}` stays an exact fraction by design (never 0.333…). F19 — `options:` above `figure:` now reads as a figure column, and an image-only ordering item, `\seed{expression}` and a `{{…}}` blank where blanks are not read each warn on import. F21 — only steps take a step number. F11 — a plane-less figure's box grows to hold every label. F15 — titles wrap, labels break after a hyphen and stagger when even 7px cannot fit, value labels thin to 15px apart. F12 (labels only) — data-plot ticks thin like the number line's. F14/F16 — a print blank's minimum width is `min(8ch, 100%)`, columns and ordering text wrap long words. F17 (height only) — a figure is capped at 6in on paper. F22 (label only) — the key says "Answer key". Caps under the same overhead ruling: shell JS 160.9 (+574 B; the key maths is a lazy chunk), CSS 17.1; then 161.0 for the rulings (+72 B). Leftovers and the three rulings: TODOS.md → "Fable print pass leftovers". Every guard mutation-tested. A Fable review of the batch found two regressions, both fixed with guards the same day: `x^sqrt(2)` lost its root to the one-letter exponent rule (and `x^-y` now braces), and the chart's hyphen break collapsed a hyphen the author spaced ("2020 - 2021").

**The three rulings (author, 2026-12-08: "Take my recs"):** F12b — a histogram prints a frequency scale on its left margin, like the live board already did (paper and the editor preview; the key's bars now read as counts). F13 — a number line, data plot or chart draws in a narrower viewBox when it prints small (`labelFitWidth`, from the column's share less the question gutter), so its labels print at about 7pt instead of 3pt; a full-width data plot gains too, its 3.5in cap having held its labels near 6pt. F18 — filed with the trigger "the first right-to-left activity" (TODOS). A Fable review of the rulings found five defects at narrow widths, all fixed with guards the same day: the chart's narrow drawing is a print-only twin (the screen, where narrow rows stack to full width, keeps the full chart); number-line labels thin up to every 100th; chart legend names and axis labels wrap; a dot shrinks to the gap between neighbouring values; a pinned maximum frequency below the tallest bar no longer lets the bar pass its scale. The data_plot print baseline was regenerated (its labels are larger).

**Checked and sound by the agents:** keys for versions A–D under their own arrangement (multiple choice, matching, correspondence, ordering); DoL and activity seeds on sheet and key; teacher guide + reference + glossary together; long titles; margins 0–1.25in and fonts 9–14pt (except F9); video prints nothing; photo boxes stay with prompts; ruled rows; nested lists; callouts; tall tables repeat headers; images all capped; CJK, emoji and combining marks; matrices, aligned and cases print whole; inline maths wraps; graph keys for every interaction; no image left unloaded on any surface.


---

## Fifth run (2026-12-08, after everything above)

The first corpus plus the three Fable corpora, 4 runs, 0 images unloaded on any surface. Compared run by run with the fourth run and the Fable pass:

- **Fixed and confirmed on paper:** every figure label prints whole (F11: "4 cm", "12.5 cm long"); the per-element overflows of the Fable pass are gone (choice fieldsets, matching labels, ordering text, blanks in narrow columns: `wider-than-column` 34 → 13, and the 13 left are tables, R5-1); `wider-than-page` and `blank-page` cleared in corpora A and C. PA5b (A4, 1.25in margins, 14pt, loose spacing) went 7 → 12 pages — not a regression: before F9 the whole sheet printed at ~9pt; it now prints at its real 14pt.
- **Detector noise, checked by eye:** overprints in C rose 120 → 238, all in rows of side-by-side figures (the low-trust detector reads labels in neighbouring columns as one line); nothing overlaps on the page. Block splits in B and the reshuffled letters in A are the same items as before under the versions' own arrangements.

**New findings** (R5 = this run):

| # | Defect | Hurts | Cause |
|---|---|---|---|
| R5-1 ✅ | **A table too wide even at 6pt now runs past its column or the page** ([image](print-stress-evidence/run5/R5-1-table-wider-than-page.png)): a 13-column table in a third-width column (spills 113–129px), the B5 unbroken German compound (sticks out 111–416px, which makes Chrome shrink the whole sheet), and 6–26px spills in narrow tables. **A regression from F5.** | content past the page; the sheet printed small | F5 switches to `table-layout: auto` whenever measured; when the fitting size is below the 6pt floor nothing breaks the words any more. The measurement is also taken under screen styles, so print-only widths (a blank's 8ch print minimum) are missed |
| R5-2 ✅ | **A row of figure choices splits across a page break**: the letters A–D and figure B stay on one page, A, C, D and B's "Not to scale" go to the next ([page 4](print-stress-evidence/run5/R5-2-figure-row-split-page-4.png), [page 5](print-stress-evidence/run5/R5-2-figure-row-split-page-5.png)) | captions and letters apart from their figures | a row of figure columns is not kept whole; inside a flex row Chrome ignores each figure's own `break-inside: avoid` |
| R5-3 ✅ | **Six picture choices in a third-width column now run onto a second page** (choice F alone) ([image](print-stress-evidence/run5/R5-3-picture-choices-split-page-10.png)) | question split | the trade-off of F10: one readable column is ~930px tall, and a block in a row cannot move to the next page whole |

**Recommended:** R5-1 — fix now (a regression): keep the fixed, word-breaking layout whenever the fitting size would fall below the floor, and measure under print styles at the print media change. R5-2 — fix now: `break-inside: avoid` on a row holding figures when the row is shorter than a page. R5-3 — keep F10 (readable pictures beat a kept-together question), but let picture choices sit two to a row at a smaller minimum (about 6rem) before dropping to one column.

**R5-1–R5-3 FIXED 2026-12-08** (author: "Fix all three"; each guard red on the old code, `print-regressions.e2e.ts` R5-1, R5-2, F10):

- **R5-1:** a table decides its print shrink when printing starts — under print styles at the print media change, with a `beforeprint` fallback that forces print's widths — against a conservative paper width (A4 at 1.25in margins). It shrinks only when the fitting size is 6pt or more; otherwise it keeps the fixed, word-breaking layout.
- **R5-2:** a row whose every column holds exactly one figure (`data-figure-row`) prints as one unbreakable piece (`inline-grid`). `break-inside: avoid` on a flex or grid row was still split when the row came straight after a heading. **Known limit:** in that case the heading can be left at the foot of the page above — a stranded heading rather than split figures. Making the section's fieldset `display: contents` did not help.
- **R5-3:** on paper, picture choices (not graphs) stay two to a row down to 5rem cards, and a card under 9rem stacks its letter above the picture. The screen keeps its own rules.

A Fable review moved the table decision to the conservative paper width, added the `beforeprint` fallback, limited figure rows to one figure per column (an unbreakable piece must stay shorter than a page), and kept the picture rule off phones.

Re-run of the corpora: picture-choice splits 3 → 0; tables past the page 10 → 3 (the three are 2px blanks inside narrow table cells, unchanged since the Fable pass); figure-row splits 4 → 0; captions apart 3 → 0; one stranded heading (the R5-2 limit).

---

## Sixth run (2026-12-09, after R5-1–R5-3) — found and fixed the same day

All four corpora, no image left unloaded. Against the fifth run: picture-choice splits 3 → 0, figure-row splits 4 → 0, captions apart 3 → 0, tables past the page 10 → 3. Three findings, all fixed (author: "fix whatever it finds"); each guard is red on the old code (`print-regressions.e2e.ts` R6):

| # | Defect | Fix |
|---|---|---|
| R6-1 ✅ | A table that cannot fit even at 6pt (13 columns in a third-width column) printed at FULL size in the breaking layout: its cells' own padding left 4px of width, numbers broke digit by digit ("1 / 0") and a part label "(a)" ran 10–12px past the column | a third outcome, `data-print-fit="floor"`: print at 6pt with tighter cells and a wrapping part label — as large as the column allows, and inside it |
| R6-2 ✅ | The 2px blanks in narrow table cells (open since the Fable pass) | the same floor |
| R6-3 ✅ | R5-2's known limit: a heading ending the row above a figure row was left at the foot of the page | the heading is lifted into its own row and grouped with the figure row (`.viewer-keep-together`, `break-inside: avoid`) — not when the row is ruled (one bordered box), and a heading-only row is grouped as it is |

A Fable review found one bug before commit: a second print decision (beforeprint, then the media change) measured the floor's tighter cells and could flip a borderline table to an overrunning fit — each decision now starts from the plain print layout.

**Filed, not fixed:** R6-4 — a section title left at the foot of a page when the multi-column row beneath it moves whole to the next page (B1's key, page 1; the row's first question is 735px against 763px left, so moving it is right, but the title should go with it). Two layout fixes did not move it; the third risks near-empty pages for tall rows, so it is in TODOS with a trigger.

**Result:** across the corpora, text or blanks past a column 12 → 0 and past the page 3 → 0; no stranded heading from a figure row; near-empty pages in B 4 → 2. What remains is by design: long lists and tables taller than a page split (a table repeats its header), the low-trust overprint detector's figure-label noise, and the earlier deliberate near-empty pages (empty page-break sections, large work space, the teacher-guide page).
