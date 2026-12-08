// =============================================================================
// blocks/Table.tsx — a real table, whose cells can hold blanks (S-table)
// -----------------------------------------------------------------------------
// Plan + rulings: docs/design/table-block.md.
//
// WHY A REAL <table> AND NOT A GRID OF DIVS. The workaround this block replaces
// was a ```columns fence, which prints something that LOOKS like a table and is
// two adjacent block stacks: its divider rules are drawn per column,
// independently, so the moment one cell's label wraps to a second line the two
// columns' rules desync. There is no row concept in that DOM to hold a row
// together. A <table> has one, gets it right on paper for free, and — the part
// no div grid can buy back — hands a screen reader the row/column header
// association that makes a blank cell announceable ("Kilograms 2, Cost, blank")
// instead of an unlabelled edit box in a sea of cells.
//
// SO THE HEADER FLAGS ARE NOT STYLING. `headerRow`/`headerColumn` decide which
// cells are <th> and what `scope` they carry, which is exactly what the a11y
// story in the registry promises. An algebra table is as often transposed (x
// down the left) as not, which is why both axes exist.
//
// LETTERS ARE DERIVED, NEVER STORED. `tableBlankIds` gives reading order
// (row-major) and the letter is `stepLetter` of the position in it — the same
// rule fill_in_blank's sub-parts follow, and the same order that decides what
// `interchangeableWithPrevious` means inside a table. One enumeration, in
// schema, so the screen, the paper and the teacher's key cannot disagree about
// which gap is "(b)".
// =============================================================================

import type { TableBlock } from '@activity/schema';
import { stepLetter, tableBlankIds } from '@activity/schema';
import { InlineContent } from '../inline/InlineContent.js';
import { useBlockAnswerKey } from '../answer-key/context.js';
import { useBlockPhase, useCheckedItems, useResponses, useViewer, blankValueAt } from '../container/context.js';
import type { BlockComponentProps } from '../registry/types.js';
import { StatePill } from './StatePill.js';
import { blankInputSize } from './blankSize.js';
import { BlankInput } from './BlankInput.js';
import { useLayoutEffect, useRef } from 'react';

/** Plain text of a cell's inline content — the accessible name a header cell
 *  lends to the cells it heads. Math and blanks contribute nothing readable, so
 *  they are skipped rather than stringified into noise.
 *
 *  Typed structurally rather than against TableBlock: this component receives
 *  the SANITIZED projection, whose blank tokens are missing the stripped answer
 *  fields and therefore are not the authored type. That mismatch is the
 *  answer-key guarantee showing up in the type system, not an inconvenience. */
function cellText(content: ReadonlyArray<{ type: string; text?: string }>): string {
  return content
    .map((node) => (node.type === 'text' ? (node.text ?? '') : ''))
    .join('')
    .trim();
}

export default function Table({
  block,
  mode = 'screen',
  label,
}: BlockComponentProps<TableBlock>) {
  const { store } = useViewer();
  const phase = useBlockPhase(block.id);
  const answerKey = useBlockAnswerKey(block.id);

  // Reading order, and therefore the letters. Computed once per render from the
  // block itself — a property of the DOCUMENT, not of the frame it painted in
  // (the same reason numbering is a precomputed map rather than a counter).
  const blankIds = tableBlankIds(block);
  // This block's answers and verdicts, read ONCE here (hooks cannot run in
  // renderBlank): the block re-renders only when one of them changes.
  const blankValues = useResponses('blanks', blankIds);
  const checkedItems = useCheckedItems(block.id);

  // Sub-part letters appear on the same terms as fill_in_blank's (ruling N7):
  // a numbered problem with more than one gap. A single-blank table has nothing
  // to tell apart, and an out-of-sequence label (custom/none) is not numbered.
  //
  // …AND the author can switch them off. `showCellLabels` mirrors
  // faded_worked_example's `showStepLabels`, which hides its markers on EVERY
  // surface rather than only on paper — so this does too. The reason a teacher
  // reaches for it is writing room on a printed sheet, but a marker that shows
  // on screen and not on paper would make the screen and the sheet disagree
  // about what the gaps are called, which is worse than either choice alone.
  //
  // The accessible name does NOT disappear with the marker: with letters off it
  // falls through to "Blank 2 of 4" below, so a screen-reader user can still
  // tell the gaps apart. Hiding a visual marker must never remove the only way
  // a non-visual reader has to address a field.
  const letterBlanks =
    block.showCellLabels !== false &&
    label?.kind === 'number' &&
    blankIds.length >= 2;

  const headerTexts = {
    // Column headers: the top row's cells, when the author marked one.
    column: block.headerRow
      ? (block.rows[0]?.cells.map((c) => cellText(c.content)) ?? [])
      : [],
    // Row headers: the first cell of each row, when the author marked that axis.
    row: block.headerColumn
      ? block.rows.map((r) => cellText(r.cells[0]?.content ?? []))
      : [],
  };

  // The table's narrowest width WITHOUT breaking a word, for the print rule
  // that shrinks its type to fit a narrow column (viewer.css; Fable print
  // stress pass F5: fixed equal columns split "11" into "1 / 1" on the key).
  // Measured on screen — it does not depend on the column — again once fonts
  // settle, and at beforeprint.
  const rootRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = rootRef.current;
    const grid = root?.querySelector<HTMLTableElement>('.viewer-table__grid');
    if (!root || !grid) return;
    let live = true;
    const measure = () => {
      if (!live) return;
      // Width as a straight line in the font size: k px per px of type plus a
      // fixed b (borders, anything in px). Measured at two sizes, unbroken
      // (min-content, auto layout) and with PRINT's em padding, so print can
      // solve for the size that fits exactly (viewer.css).
      const cells = [...grid.querySelectorAll<HTMLElement>('.viewer-table__cell')];
      // Screen-only parts never print, so they must not widen the measure
      // (a checked cell's state pill; the blank's screen minimum width).
      const pills = [...grid.querySelectorAll<HTMLElement>('.viewer-state-pill')];
      const savedPills = pills.map((c) => c.style.display);
      for (const c of pills) c.style.display = 'none';
      const blanks = [...grid.querySelectorAll<HTMLElement>('.viewer-blank__input')];
      const saved = cells.map((c) => c.style.padding);
      const savedBlanks = blanks.map((c) => c.style.padding);
      for (const c of blanks) c.style.padding = '0 0.15em';
      const prev = [grid.style.width, grid.style.tableLayout, grid.style.maxWidth, grid.style.fontSize];
      grid.style.width = 'min-content';
      grid.style.tableLayout = 'auto';
      grid.style.maxWidth = 'none';
      for (const c of cells) c.style.padding = '0.4em 0.5em';
      const at = (px: number) => {
        grid.style.fontSize = `${px}px`;
        return grid.getBoundingClientRect().width;
      };
      const w10 = at(10);
      const w20 = at(20);
      cells.forEach((c, n) => (c.style.padding = saved[n] ?? ''));
      blanks.forEach((c, n) => (c.style.padding = savedBlanks[n] ?? ''));
      pills.forEach((c, n) => (c.style.display = savedPills[n] ?? ''));
      [grid.style.width, grid.style.tableLayout, grid.style.maxWidth, grid.style.fontSize] = prev as [string, string, string, string];
      const k = (w20 - w10) / 10;
      const b = w10 - 10 * k;
      // A table not laid out (display:none: a closed section) measures 0.
      // Without a measure the print rule keeps the old fixed layout, which
      // at least stays inside its column (data-print-fit; Fable review).
      if (k > 0) {
        root.style.setProperty('--print-table-k', k.toFixed(4));
        root.style.setProperty('--print-table-b', `${Math.max(0, b + 2).toFixed(1)}px`);
        root.dataset.printFit = 'true';
      }
    };
    measure();
    void (document as Document & { fonts?: FontFaceSet }).fonts?.ready.then(measure);
    // beforeprint fires while screen styles still apply; the print media
    // change fires under print styles, where a section hidden on screen but
    // shown on paper is laid out and can be measured.
    const printMedia = window.matchMedia?.('print');
    const onMedia = (e: MediaQueryListEvent) => { if (e.matches) measure(); };
    window.addEventListener('beforeprint', measure);
    printMedia?.addEventListener?.('change', onMedia);
    return () => {
      live = false;
      window.removeEventListener('beforeprint', measure);
      printMedia?.removeEventListener?.('change', onMedia);
    };
  }, [block]);

  return (
    <div
      ref={rootRef}
      className="viewer-table"
      data-block-type="table"
      data-block-id={block.id}
      data-phase={phase}
    >
      <table className="viewer-table__grid">
        {(() => {
          const rowEls = block.rows.map((row, rowIndex) => {
            const isHeaderRow = block.headerRow && rowIndex === 0;
            return (
              <tr key={row.id} className="viewer-table__row">
                {row.cells.map((cell, cellIndex) => {
                  const isHeaderCell =
                    isHeaderRow || (block.headerColumn && cellIndex === 0);
                  const align = block.columnAligns?.[cellIndex] ?? 'left';
                  const cellProps = {
                    className: 'viewer-table__cell',
                    'data-cell-id': cell.id,
                    'data-align': align,
                    ...(isHeaderCell
                      ? // scope tells a screen reader WHICH cells this header
                        // governs. Without it a <th> is just bold text.
                        { scope: isHeaderRow ? ('col' as const) : ('row' as const) }
                      : {}),
                  };

                  const body = (
                    <InlineContent
                      nodes={cell.content}
                      renderBlank={(blank) => {
                        const keyAnswer = answerKey?.blanks?.[blank.id];
                        const index = blankIds.indexOf(blank.id);
                        const value =
                          keyAnswer ?? blankValueAt(blankValues, index, blank.id, store) ?? '';
                        const result = checkedItems?.[blank.id];

                        // The accessible name a sighted student reads off the
                        // grid: which row, which column. Falls back to the
                        // sub-part letter when an axis carries no header, so
                        // the input is never anonymous.
                        const rowName = headerTexts.row[rowIndex] ?? '';
                        const colName = headerTexts.column[cellIndex] ?? '';
                        const place = [rowName, colName].filter(Boolean).join(', ');
                        const part = letterBlanks
                          ? `Part ${stepLetter(index)}`
                          : blankIds.length > 1
                            ? `Blank ${index + 1} of ${blankIds.length}`
                            : 'Blank';
                        const ariaLabel = place ? `${place}, ${part}` : part;

                        return (
                          <span className="viewer-blank" data-blank-id={blank.id}>
                            {letterBlanks ? (
                              // aria-hidden: the input's own name already says
                              // "Part b"; announcing the marker too would say
                              // it twice (the fill_in_blank rule).
                              <span
                                className="viewer-blank__sublabel"
                                aria-hidden="true"
                              >
                                ({stepLetter(index)})
                              </span>
                            ) : null}
                            <BlankInput
                              blankId={blank.id}
                              value={value}
                              readOnly={mode === 'print' || keyAnswer !== undefined}
                              ariaLabel={ariaLabel}
                              answerKeyFilled={keyAnswer !== undefined}
                              mathKey={blank.answerType === 'math'}
                              size={blankInputSize(blank, mode, value)}
                              verdict={result?.verdict}
                              onChange={(next) => store.setBlank(blank.id, next)}
                            />
                            {result ? (
                              <StatePill
                                state={
                                  result.verdict === 'correct'
                                    ? 'correct'
                                    : 'incorrect'
                                }
                              />
                            ) : null}
                          </span>
                        );
                      }}
                    />
                  );

                  return isHeaderCell ? (
                    <th key={cell.id} {...cellProps}>
                      {body}
                    </th>
                  ) : (
                    <td key={cell.id} {...cellProps}>
                      {body}
                    </td>
                  );
                })}
              </tr>
            );
          });
          // An authored header row goes in <thead>, which the browser repeats
          // at the top of every printed page a long table runs onto — in
          // <tbody> it printed once and the continuation had no headings
          // (print stress test 2026-12-07, #19). Same cells, same scopes.
          return block.headerRow && rowEls.length > 1 ? (
            <>
              <thead>{rowEls[0]}</thead>
              <tbody>{rowEls.slice(1)}</tbody>
            </>
          ) : (
            <tbody>{rowEls}</tbody>
          );
        })()}
      </table>
    </div>
  );
}
