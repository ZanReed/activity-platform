// =============================================================================
// container/PrintDocumentLayer.tsx — the document-level print surface (S5 T1c)
// -----------------------------------------------------------------------------
// Everything a printed worksheet needs that is NOT a block: the paper size, the
// configured type and spacing, the row of fill-in lines across the top, and the
// teacher's reference material as a static box.
//
// WHY THIS IS IN S5 AT ALL. It looks like teacher-print configuration, and the
// slice plan originally filed it under the S5.5 teacher-print migration. That
// was wrong, and the eng review's outside voice caught it (S5-OV1): every one
// of these already reaches STUDENTS today, because a student pressing Ctrl+P on
// a published page gets the header, the reference box, the configured spacing
// and the right paper size. Shipping the viewer without them would have been a
// silent feature loss at cutover — and structurally invisible, because the
// parity gate's fixture roster is keyed to the block registry and none of these
// is a block. That is also why the gate grew a document fixture class.
//
// The values are schema-validated (numbers, a two-value enum, booleans) and the
// only free text is the teacher's own custom header labels, which React escapes
// as text children.
// =============================================================================

import { useContext, type CSSProperties, type ReactElement } from 'react';
import { AnswerKeyContext } from '../answer-key/context.js';
import type { ActivityMeta, PrintConfig, PrintHeader } from '@activity/schema';

/** The authored activity type (R5). Aliased so its readers here
 * name one type rather than re-spelling the union. */
export type ActivityTypeValue = ActivityMeta['activityType'];

export interface PrintDocumentLayerProps {
  readonly print: PrintConfig;
}

/**
 * The per-document `@page` rule.
 *
 * A real stylesheet rule rather than a custom property, for the reason the
 * renderer documents in the same place: `@page` cannot reliably read CSS custom
 * properties, so paper size and margin — the two values it needs — have to be
 * emitted as literal declarations. The base stylesheet carries a default
 * `@page` so a document that configures nothing still prints sanely; this
 * overrides it when a teacher has chosen.
 */
export function PrintPageRule({ print }: PrintDocumentLayerProps): ReactElement {
  const size = print.paperSize === 'a4' ? 'A4' : 'letter';
  return (
    <style>{`@page{size:${size};margin:${print.margin}in;}`}</style>
  );
}

/**
 * The `--print-*` custom properties the print stylesheet reads.
 *
 * Inert on screen: nothing outside `@media print` consumes them, so setting
 * them on the worksheet root costs a student nothing until they print.
 *
 * `workSpace` seeds an activity-wide default that a single problem overrides by
 * shadowing `--print-work-space` on its own wrapper — ordinary custom-property
 * inheritance rather than a special case. The overriding half is emitted by
 * `blockStyle` (container/layoutStyles.ts); it did not exist between S9 Drop 4
 * and 2026-08-21, during which this sentence described the deleted renderer.
 */
export function printVars(print: PrintConfig): CSSProperties {
  return {
    // PrintConfig.columns is deliberately NOT read (retired 2026-12-08, print
    // stress test #17): a multi-column worksheet swallowed every `{pagebreak}`,
    // the control was gone since structural columns landed, and no live
    // activity used it. Never emit `--print-columns`; even a value of 1 makes
    // the sheet a multicol container that breaks no page.
    '--print-work-space': `${print.workSpace}rem`,
    '--print-font-size': `${print.fontSize}pt`,
    '--print-problem-spacing': `${print.problemSpacing}rem`,
  } as CSSProperties;
}

/**
 * The worksheet's own heading: what it IS, and what course it belongs to.
 *
 * On screen this lives in the top bar, which is app chrome — sticky, beside a
 * Print button, and hidden in print along with the rest of the chrome. On paper
 * a worksheet still has to say what it is: a stack of photocopies with no title
 * is a stack nobody can file, and the course line is how a student with four
 * subjects knows which folder it goes in. The published page has always printed
 * both, so this is parity, not invention.
 *
 * `course · unit` mirrors the renderer's separator exactly, so a teacher who
 * prints from either surface gets the same line.
 *
 * ACTIVITY TYPE JOINS THAT LINE AS PLAIN TEXT (activity flow modes, D4/R5).
 * Not a badge, not a chip, no colour and no radius: this surface's job is the
 * questions, the system has no badge component and this did not earn the
 * first one, and a coloured pill is meaningless in the grayscale a worksheet
 * is actually photocopied in. `worksheet` is the unmarked default and renders
 * nothing — a label on every sheet is a label nobody reads.
 */
export function PrintWorksheetHeading({
  title,
  course,
  unit,
  activityType,
  version,
}: {
  readonly title: string;
  readonly course?: string | undefined;
  readonly unit?: string | undefined;
  readonly activityType?: ActivityTypeValue | undefined;
  /** 1-based print version, when a teacher printed more than one arrangement. */
  readonly version?: number | undefined;
}): ReactElement | null {
  const meta = studentMetaLine({ course, unit, activityType });
  // The answer channel is mounted only for a key (AnswerKeyProvider), so its
  // presence IS "this sheet is the key". A key looked exactly like the
  // student's sheet with ink on it: a teacher holding both could hand out the
  // wrong one (Fable print stress pass F22).
  const isKey = useContext(AnswerKeyContext) !== null;
  if (!title && !meta && version === undefined && !isKey) return null;
  return (
    <header className="viewer-print-heading">
      {title ? <h1 className="viewer-print-heading__title">{title}</h1> : null}
      {meta ? <p className="viewer-print-heading__meta">{meta}</p> : null}
      {/* WHICH SHEET IS THIS (S5.5 T9). Printing several arrangements to stop
          copying is only useful if a teacher can tell them apart afterwards —
          a stack of shuffled worksheets with no label cannot be matched to its
          answer key, which makes the feature worse than not having it.
          Lettered, because "Version B" is what a class period already calls it
          (the seed underneath is the number). Not aria-hidden: unlike the
          fill-in rules, this is information rather than furniture. */}
      {version === undefined && !isKey ? null : (
        <p
          className="viewer-print-heading__version"
          {...(version === undefined ? {} : { 'data-print-version': version })}
          {...(isKey ? { 'data-print-answer-key': 'true' } : {})}
        >
          {[version === undefined ? null : `Version ${versionLabel(version)}`, isKey ? 'Answer key' : null]
            .filter(Boolean)
            .join(' · ')}
        </p>
      )}
    </header>
  );
}

/**
 * The teacher's word for what this activity IS, or undefined for "say nothing".
 *
 * ONE source for both surfaces (D4 renders this on screen and on paper), so
 * the two cannot drift into "Exit ticket" here and "Exit Ticket" there.
 * `worksheet` is the unmarked default: it is what most activities are, and
 * stamping the obvious on every sheet trains a reader to skip the line the
 * marked cases need them to read.
 */
export function activityTypeLabel(
  activityType: ActivityTypeValue | undefined,
): string | undefined {
  switch (activityType) {
    case 'exit_ticket':
      return 'Exit ticket';
    case 'warm_up':
      return 'Warm-up';
    case 'review':
      return 'Review';
    case 'quiz':
      return 'Quiz';
    case 'exam':
      return 'Exam';
    default:
      return undefined;
  }
}

/**
 * The `course · unit · type` line a STUDENT reads: the top bar on screen and
 * the heading on paper, one source for both.
 *
 * NO YEAR LEVEL (author ruling NL-12, 2026-12-12; docs/design/
 * numeracy-lesson-list.md). A Year 11 class works on skills the catalogue files
 * under "Year 7 Mathematics", and the label only tells them they are behind. So
 * a leading "Year 7" / "Yr 7" / "Y7" (with a stream letter or a range, "Year
 * 10A", "Years 7 and 8") comes off the course here, at display: the stored
 * course is unchanged, and teacher pages (My activities, the Bank) still show
 * it. Only a LEADING year, which is how every live course carries it.
 */
export function studentMetaLine(meta: {
  readonly course?: string | undefined;
  readonly unit?: string | undefined;
  readonly activityType?: ActivityTypeValue | undefined;
}): string {
  return [
    meta.course?.replace(/^\s*y(ea)?r?s?\s*\d\d?[a-j]?\b((\W|and|to|years?|yr?)+\d\d?\b)*[\s:,–—-]*/i, ''),
    meta.unit,
    activityTypeLabel(meta.activityType),
  ]
    .filter(Boolean)
    .join(' · ');
}

/** 1 → A, 2 → B, … wrapping past 26 (no worksheet has 27 versions). */
export function versionLabel(version: number): string {
  return String.fromCharCode(65 + ((version - 1) % 26));
}

/** The header fields, in the order they print. */
function headerFields(header: PrintHeader): { key: string; label: string }[] {
  const fields: { key: string; label: string }[] = [];
  if (header.name) fields.push({ key: 'name', label: 'Name' });
  if (header.date) fields.push({ key: 'date', label: 'Date' });
  if (header.period) fields.push({ key: 'period', label: 'Period' });
  if (header.class) fields.push({ key: 'class', label: 'Class' });
  if (header.score) fields.push({ key: 'score', label: 'Score' });
  for (const label of header.custom) fields.push({ key: 'custom', label });
  return fields;
}

/**
 * The print-only header: a wrapping row of labeled fill-in lines.
 *
 * Returns null when no field is enabled, so an empty ruled box never prints —
 * the same rule the renderer follows. aria-hidden because these are blank lines
 * for a pen: there is nothing here for a screen reader, and the student's name
 * is not something the screen surface asks for.
 */
export function PrintHeaderRow({ header }: { header: PrintHeader }): ReactElement | null {
  const fields = headerFields(header);
  if (fields.length === 0) return null;

  return (
    <div className="viewer-print-header" aria-hidden="true">
      {fields.map((field, index) => (
        <span
          key={`${field.key}-${index}`}
          className={`viewer-print-header__field viewer-print-header__field--${field.key}`}
        >
          <span className="viewer-print-header__label">{field.label}:</span>
          <span className="viewer-print-header__line" />
        </span>
      ))}
    </div>
  );
}
