// =============================================================================
// container/ViewerContainer.tsx — the worksheet shell (S3 V4)
// -----------------------------------------------------------------------------
// Renders a SERVED (sanitized) document: sections → rows → columns → blocks,
// each block in its own BlockBoundary, and owns the one thing the store cannot
// know on its own — WHICH ids belong to the section being checked (blockIndex).
//
// Check granularity is the SECTION (ruling P2A: one batched, atomic RPC per
// section check), so the check control lives here, not on the block. Re-check
// is allowed and re-scores the whole section (parity bundle, ruling 7.1A) —
// the store handles that; the container just never disables the control after
// a first check.
//
// The crashed-gradable rule (ruling D12, second half): if a gradable block in
// a section crashed, checking that section CANNOT honestly report "all
// checked". The container keeps the crash roster, renders the shortfall next
// to the section status, and hands it to `onCheckShortfall` so the app can
// record it. (An `unsupported` half used to ride along for gradable types the
// wire couldn't carry — wire v2 gave the graph family its category, the roster
// was TEST-PINNED empty, and eng review D13 deleted the dead wire shape;
// blockIndex still DETECTS unsupported ids, so a future type ahead of its wire
// bump surfaces there first, and the field returns with the wire that can
// populate it.)
//
// Component resolution goes through `resolveComponent`, defaulting to the
// registry's `component` binding. In V4 no entry has one, so every block
// renders the honest placeholder; V5's exemplars fill entries and V5/D16 adds
// the eager-vs-lazy split (statics eager, heavies lazy) at this seam.
// =============================================================================

import {
  Suspense,
  memo,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import type { ComponentType, ReactNode } from 'react';
import type { TeacherGuide } from '@activity/schema';
import { blockRegistry, familyOf } from '../registry/registry.js';
import { buildNumbering, type ResolvedLabel } from '../numbering/numbering.js';
import { resolveBlockComponent } from '../registry/resolveComponent.js';
import { ReferencePanelTool } from './ReferencePanelTool.js';
import { GlossaryHost, type GlossarySource } from '../glossary/GlossaryHost.js';
import type { BlockComponentProps, BlockType } from '../registry/types.js';
import type {
  SanitizedActivityDocument,
  SanitizedBlock,
} from '../sanitize/sanitized-types.js';
import type { SectionItemIds, ViewerStore } from '../store/store.js';
import type { SectionStatus } from '../store/persistence.js';
import type { DolServedState } from '../sanitize/dolForm.js';
import { unansweredItems } from './answered.js';
import { hasLocalPhotos } from '../check/wire.js';
import { BlockBoundary, type BlockCrash } from './BlockBoundary.js';
import { dolOptionalBlockIds } from './dolOptional.js';
import { SectionFrozenContext, ViewerProvider } from './context.js';
import { indexDocument, type SectionIndex } from './blockIndex.js';
import {
  checkGroups,
  groupStatus,
  isSectionFrozen,
  isDolFrozen,
  checkCannotBeRetried,
  currentDolState,
  sectionsInGroup,
  type CheckGroup,
  type GroupStatus,
  type SubmissionMode,
} from './checkGroups.js';
import { DefinitionGlossary } from '../print/DefinitionGlossary.js';
import { RetryContext } from '../blocks/StatePill.js';
import {
  ensureActivityFontLoaded,
  typographyVars,
} from '../typography/fonts.js';
import { collectDefinitions } from '../print/definitions.js';
import {
  PrintPageRule,
  PrintHeaderRow,
  PrintWorksheetHeading,
  printVars,
} from './PrintDocumentLayer.js';
import {
  rowStyle,
  columnStyle,
  blockStyle,
  blockAlign,
  isSized,
  resolveGridLines,
  type BlockLayout,
  ColumnShareContext,
  columnShare,
} from './layoutStyles.js';

/** What a section check could not cover — never silently empty. */
export interface CheckShortfall {
  sectionId: string;
  /** Gradable blocks that crashed and therefore sent no response. */
  crashedBlockIds: string[];
}

export interface ViewerContainerProps {
  document: SanitizedActivityDocument;
  store: ViewerStore;
  /** Version id of the served document — doubles as the boundary reset key. */
  versionId?: string;
  /** Test/V5 seam. Returns null when a type has no component yet. */
  resolveComponent?: (type: BlockType) => ComponentType<BlockComponentProps> | null;
  onCrash?: (crash: BlockCrash) => void;
  /** Fires after every check whose coverage was incomplete. */
  onCheckShortfall?: (shortfall: CheckShortfall) => void;
  /** D65 slice 2: where the DoL's "Practise this skill first" goes. The
   *  offer shows only when the host passes this (the student route does). */
  onDolPractice?: () => void;
  mode?: 'screen' | 'print';
  /**
   * Which printed arrangement this is (1-based), when a teacher asked for more
   * than one to discourage copying. Renders a label on the sheet so a stack can
   * be matched to its answer key later; absent means the single default sheet
   * and nothing is labelled.
   */
  printVersion?: number;
  /**
   * This activity is open and editable in another tab (ruling 2.3A/S6-4).
   * The worksheet still RENDERS — the student can read their work — but
   * nothing here accepts input until they take over.
   */
  readOnly?: boolean;
  /** The "Use it here" action. Absent ⇒ the takeover affordance is hidden. */
  onTakeOver?: () => void;
  /**
   * The course glossary for this activity (docs/design/glossary.md R1/EN-9),
   * injected by the student route. Absent ⇒ the glossary still works over the
   * activity's own definitions and the baked bodies of keyed marks.
   */
  glossary?: GlossarySource;
  /**
   * The activity's TEACHER GUIDE (curriculum D50, teacher-guides.md TG-5),
   * printed as the first page of the answer-key copy. NEVER part of `document`:
   * the sanitizer deletes it from every served payload, so the only caller is
   * the teacher print route, which takes it from the AUTHORED document and
   * passes it only when the answer key is on. Rendered in print mode only.
   */
  teacherGuide?: TeacherGuide;
  /**
   * The CALLER draws the Check control (mixed practice, slice 3 ruling 1): no
   * group footer renders, and the caller checks through the same store with
   * `indexDocument`'s section items. The practice runner pins its Check, Skip
   * and Next to one bar, which a footer inside the section cannot join.
   */
  externalCheck?: boolean;
  /**
   * S9 ("Ask my teacher", 0090): something the HOST draws in a check group's
   * footer, after the status line — given the group's section ids. Screen
   * only; absent in print and under `externalCheck`, like the footer itself.
   * The viewer knows nothing about classes or teachers; the app decides
   * whether there is anyone to ask.
   */
  groupAside?: (sectionIds: readonly string[]) => ReactNode;
}

/** Registry-driven resolution honoring the D16 eager/lazy split — the SHARED
 * cache (registry/resolveComponent.ts), so a type rendered both top-level and
 * nested gets one React.lazy identity, not two (A14). */
const defaultResolve = resolveBlockComponent;

/**
 * What the group's status line says (D2). Extends `statusLabel`'s doctrine
 * rather than starting a second vocabulary: THE FAILURE KIND DECIDES THE
 * SENTENCE, and a student is never told to try again when retrying cannot
 * work. The five new sentences are the flow-mode slice's whole copy surface
 * and are pinned one-per-assertion in the component suite (F9b), so the
 * vocabulary cannot fracture across the two call sites that render it.
 */
/** C-3: how a checked group went — counted from the check's own verdicts. */
export interface CheckTally {
  right: number;
  /** Questions the computer marks (correct + incorrect + left blank). */
  marked: number;
  /** Of `marked`, how many were left blank (the grader returns no verdict
   *  for an unanswered question, so these are counted from what was sent). */
  blank: number;
  /** Written answers recorded for the teacher. */
  recorded: number;
}

/** Does this section hold anything a check sends? A reading-only section in
 *  a shared group gets no "checked further down" line (walkthrough, 2026-12-10). */
function hasQuestions(items: SectionItemIds): boolean {
  // Every id list counts (written answers and photos included); `form` is a
  // number and fails the Array test.
  return Object.values(items).some((a) => Array.isArray(a) && a.length > 0);
}

/** The marked ids a check sends (everything but written answers). */
function markedIdsSent(items: SectionItemIds | undefined): string[] {
  if (!items) return [];
  const { blanks, choices, matches, correspondences, orderings, graphs } = items;
  return [blanks, choices, matches, correspondences, orderings, graphs].flatMap((a) => a ?? []);
}

/**
 * The group's tally, or null until every section in it is checked. `sent` is
 * each section's check payload ids, aligned with `ids` — a question the
 * student left blank gets no verdict back, so without it "4 of 4 right" could
 * mean four of six (Fable review of C-3).
 */
export function groupTally(
  sections: Readonly<Record<string, SectionStatus | undefined>>,
  ids: readonly string[],
  sent: readonly (SectionItemIds | undefined)[] = [],
): CheckTally | null {
  const t: CheckTally = { right: 0, marked: 0, blank: 0, recorded: 0 };
  for (const [i, id] of ids.entries()) {
    const s = sections[id];
    if (s?.phase !== 'checked') return null;
    const items = s.result.items;
    for (const item of Object.values(items)) {
      if (item.verdict === 'recorded') t.recorded += 1;
      else {
        t.marked += 1;
        if (item.verdict === 'correct') t.right += 1;
      }
    }
    for (const sentId of markedIdsSent(sent[i])) {
      if (!(sentId in items)) {
        t.blank += 1;
        t.marked += 1;
      }
    }
  }
  return t.marked + t.recorded > 0 ? t : null;
}

/** "4 of 6 right · 2 left blank · 1 written answer goes to your teacher". */
export function tallyText(t: CheckTally): string {
  const parts: string[] = [];
  if (t.marked > 0) parts.push(`${t.right} of ${t.marked} right`);
  if (t.blank > 0) parts.push(`${t.blank} left blank`);
  if (t.recorded > 0) {
    parts.push(t.recorded === 1 ? '1 written answer goes to your teacher' : `${t.recorded} written answers go to your teacher`);
  }
  return parts.join(' · ');
}

function groupStatusLabel(
  status: GroupStatus,
  locked: boolean,
  tally: CheckTally | null = null,
  waitingForPhotos = false,
): string {
  // 'locked' is checked before the phase in the two places it can appear
  // (a wholly-refused group reads 'error', a partly-refused one reads
  // 'partial'). It is the one kind that must never inherit retry copy: there
  // is no unlock in v1, not for the student and not for the teacher.
  if (status.kind === 'locked' && status.phase !== 'checked') {
    return 'Already checked and locked.';
  }
  switch (status.phase) {
    case 'checking':
      return 'Checking…';
    case 'pending':
      // The freeze already happened (at press), so a locked group says so
      // first — otherwise the student reads "we'll check later" while their
      // inputs are inert and concludes something broke.
      // Slice 2b: a photo still uploading holds the check; say that, not
      // "offline", which may not be true.
      if (waitingForPhotos) {
        return locked
          ? 'Will check and lock once your photo has uploaded.'
          : 'Will check once your photo has uploaded.';
      }
      return locked
        ? 'Locked. Will check when you’re back online.'
        : 'Will check when you’re back online.';
    case 'checked':
      // Locked outranks the 2.2A notice, which cannot co-occur anyway: a
      // locked group freezes at press, so its answers cannot move while
      // queued. Stated once, at the moment it becomes true.
      {
        // C-3: say how it went, not just that it happened.
        const how = tally ? `: ${tallyText(tally)}` : '';
        if (locked) return `Checked and locked${how}. You can’t change these answers.`;
        return status.answersChangedWhileQueued
          ? `Checked your latest answers${how}.`
          : `Checked${how}.`;
      }
    case 'partial': {
      const total = status.landed.length + status.unlanded.length;
      const missing = status.unlanded.length;
      return `Checked ${status.landed.length} of ${total} — ${
        missing === 1 ? 'one part' : `${missing} parts`
      } didn’t send.`;
    }
    case 'error':
      // The section-level taxonomy, unchanged (S4 T8). Every sentence here
      // predates this slice; only the reachability is new.
      switch (status.kind) {
        case 'stale_client':
          return 'This page is out of date — reload to keep checking.';
        case 'unauthenticated':
          return 'Your sign-in expired. Sign in again — your work is saved.';
        case 'rate_limited':
          return 'Checking too quickly — wait a moment and try again.';
        case 'offline':
          return 'You’re offline — we’ll check when you reconnect.';
        case 'unavailable':
          // Deliberately NOT "try again" (A15): this activity is gone or not
          // theirs — the taxonomy's whole point is never inviting a retry
          // that cannot work.
          return 'This activity isn’t available to check anymore. Ask your teacher.';
        case 'malformed_document':
          // Same no-retry rule (B8/D10): the STORED activity is broken, and
          // no retry or reload fixes data. Non-blaming — it is our defect,
          // never the student's work — and it names the one person with a
          // path to fixing it.
          return 'Something is wrong with this activity itself — not your work. Ask your teacher to take a look.';
        case 'photo_refused':
          // Not "try again": the same photo would be refused again.
          return 'A photo here can’t be handed in right now. Remove it, then check again.';
        default:
          return 'Couldn’t check — try again.';
      }
    default:
      return '';
  }
}

/**
 * The DoL's status line (D65), or null to fall back to groupStatusLabel. The
 * same doctrine: the state decides the sentence, and a student is never told
 * to try again when nothing they do now can work.
 */
/** The DoL line with C-3's tally folded in: "Passed: 5 of 6 right." Fable
 *  review of D-3 — with the pills silent, a screen-reader student would
 *  otherwise hear only "Passed." and walk every question to learn the rest. */
function dolStatusWithTally(
  dol: DolServedState,
  status: SectionStatus | undefined,
  tally: CheckTally | null,
): string | null {
  const line = dolStatusLabel(dol, status);
  if (!line || !tally) return line;
  const how = tallyText(tally);
  if (line.startsWith('Passed.')) return `Passed: ${how}.${line.slice('Passed.'.length)}`;
  if (line.startsWith('Checked.')) return `Checked: ${how}.${line.slice('Checked.'.length)}`;
  return line;
}

function dolStatusLabel(dol: DolServedState, status: SectionStatus | undefined): string | null {
  if (status?.phase === 'error' && status.kind === 'dol_form_stale') {
    return 'This check has changed — reload the page to see your new version.';
  }
  if (status?.phase === 'error' && status.kind === 'dol_retake_not_yet') {
    return 'Your new version isn’t open yet.';
  }
  if (status?.phase === 'checking' || status?.phase === 'pending') return null;
  const now = currentDolState(dol, status);
  if (now.passed) return 'Passed.';
  if (now.attempts === 0 || now.attempts < dol.form) return null;
  if (now.attempts >= now.allowance) {
    return now.allowance > 1 ? 'Checked. That was your last try.' : 'Checked.';
  }
  return dol.markFirst
    ? 'Checked. You can try a new version once your teacher has marked this, on a later day.'
    : 'Checked. You can try a new version on your next practice day.';
}

/** TP-1: the offer shows between the tries — a first try in, not passed, a
 *  retake left — and only when there is something to practise (TP-6). */
function dolPracticeOffered(dol: DolServedState, status: SectionStatus | undefined): boolean {
  const now = currentDolState(dol, status);
  return dol.practiceAvailable && !now.passed && now.attempts >= 1 && now.attempts < now.allowance;
}

/** The DoL confirm (DE-14): which try this is, and what is still blank. */

function blankNote(unanswered: number): string {
  return unanswered === 0 ? '' : unanswered === 1 ? ' One question is still blank.' : ` ${unanswered} questions are still blank.`;
}

function dolConfirmText(dol: DolServedState, unanswered: number): string {
  const which = dol.allowance > 1 ? `This is try ${dol.form} of ${dol.allowance}.` : 'You get one try.';
  return `Check your answers now? ${which}${blankNote(unanswered)} You won’t be able to change them after this.`;
}

/** Locking is one-way too, so its confirm says how many questions are still
 * blank, the same way the DoL confirm does. */
function lockConfirmText(sectionCount: number, unanswered: number): string {
  const ask = sectionCount > 1 ? `Check and lock these ${sectionCount} sections?` : 'Check and lock this section?';
  return `${ask}${blankNote(unanswered)} You won’t be able to change your answers after this.`;
}

/** Slice 2b (§8): a photo question with no photo, in an ordinary section. */
function missingPhotoConfirmText(missing: number): string {
  const what = missing === 1 ? 'A photo question here has no photo yet.' : `${missing} photo questions here have no photo yet.`;
  return `${what} Check anyway?`;
}

/** The button's words. It NAMES ITS SCOPE (D1) so the visible region and the
 * label agree — a student who sees three sections inside one rule and a button
 * that says only "Check" has to guess which of the three it covers. */
function checkButtonLabel(sectionCount: number, locked: boolean): string {
  const verb = locked ? 'Check and lock' : 'Check';
  return sectionCount > 1 ? `${verb} these ${sectionCount} sections` : verb;
}

/** Rows grouped for printing: a heading that ends a single-column row,
 *  followed by a figure row, is lifted into its own row and grouped with the
 *  figures (sixth print stress run: the figure row prints as one unbreakable
 *  piece, and the heading above it was left at the foot of the page — Chrome
 *  honours neither the heading's keep-with-next nor the row's avoid there).
 *  Every other row is a group of one, unchanged. */
function keepHeadingWithFigures<R extends { id: string; columns: readonly { id: string; blocks: readonly { type: string }[] }[] }>(
  rows: readonly R[],
  ruled: (row: R) => boolean,
): R[][] {
  const out: R[][] = [];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!;
    const next = rows[i + 1];
    const column = row.columns.length === 1 ? row.columns[0]! : undefined;
    const last = column?.blocks[column.blocks.length - 1];
    // A ruled row is one bordered box; splitting it would draw two (Fable
    // review), so it is left whole.
    if (!column || last?.type !== 'heading' || !next || !isFigureRow(next.columns) || ruled(row)) {
      out.push([row]);
      continue;
    }
    const rest = column.blocks.slice(0, -1);
    if (rest.length === 0) {
      // The heading is the row: group it as it is.
      out.push([row, next]);
      i++;
      continue;
    }
    out.push([{ ...row, columns: [{ ...column, blocks: rest }] } as R]);
    // The lifted heading's own row: no reserved work space (that stays with
    // the blocks it was authored for).
    const headingRow = { ...row, id: `${row.id}-heading`, columns: [{ ...column, id: `${column.id}-heading`, blocks: [last], minHeight: undefined }] } as R;
    out.push([headingRow, next]);
    i++;
  }
  return out;
}

/** Two or more columns, each holding exactly ONE figure (graph figure,
 *  picture or chart): side-by-side figures and figure choices. Each is capped
 *  on paper, so such a row is always shorter than a page — which matters,
 *  because print draws it as one unbreakable piece (two stacked 6in pictures
 *  would be cut off: Fable review). */
function isFigureRow(columns: readonly { blocks: readonly { type: string }[] }[]): boolean {
  return (
    columns.length > 1 &&
    columns.every((c) => c.blocks.length === 1 && ['graph_figure', 'image', 'chart'].includes(c.blocks[0]!.type))
  );
}

export function ViewerContainer({
  document: doc,
  store,
  versionId,
  resolveComponent = defaultResolve,
  onCrash,
  onCheckShortfall,
  onDolPractice,
  mode = 'screen',
  printVersion,
  readOnly = false,
  onTakeOver,
  glossary,
  teacherGuide,
  externalCheck = false,
  groupAside,
}: ViewerContainerProps) {
  // Only the check statuses (efficiency audit 2026-10 #5): the container used
  // to subscribe to the WHOLE store, so every keystroke re-rendered it and
  // every block under it. A keystroke never replaces `sections`, so this
  // re-renders on check events only; blocks read their own pieces through the
  // context hooks. tests/components/render-scope.test.tsx pins it.
  const selectSections = useCallback(() => store.getState().sections, [store]);
  const sections = useSyncExternalStore(store.subscribe, selectSections, selectSections);
  const index = useMemo(() => indexDocument(doc), [doc]);
  // The page numbers, computed ONCE per document rather than counted during
  // render (ruling N1 — see numbering.ts for why a render-order counter is
  // unsafe under Suspense/concurrent rendering). Third instance of the
  // memo-a-pure-walk-over-doc pattern in this component.
  const numbering = useMemo(() => buildNumbering(doc), [doc]);
  // meta.print survives sanitization untouched (it carries no answer key), so
  // the served document is a complete description of how it should print.
  const print = doc.meta.print;
  // Collected once per document, not per render: the walk visits every node in
  // the activity, and it only changes when the document does. Computed even
  // when the setting is off — the cost is one walk of data already in memory,
  // and branching here would make the memo dependent on a setting that can
  // change without the document changing.
  const glossaryEntries = useMemo(() => collectDefinitions(doc), [doc]);

  // The teacher's chosen worksheet font. Both halves are needed: naming the
  // family does nothing if the files were never fetched, it just falls back
  // silently. The font choice is usually an accessibility decision made for a
  // specific student, so dropping it is not cosmetic.
  const typography = doc.meta.typography;
  useEffect(() => {
    if (typography) void ensureActivityFontLoaded(typography.font);
  }, [typography]);
  const [crashed, setCrashed] = useState<Record<string, BlockCrash>>({});

  const handleCrash = useCallback(
    (crash: BlockCrash) => {
      setCrashed((prev) =>
        prev[crash.blockId] ? prev : { ...prev, [crash.blockId]: crash },
      );
      onCrash?.(crash);
    },
    [onCrash],
  );

  const crashedGradableIn = useCallback(
    (section: SectionIndex): string[] =>
      section.blockIds.filter((id) => crashed[id]?.gradable === true),
    [crashed],
  );

  const shortfallFor = useCallback(
    (section: SectionIndex): CheckShortfall => ({
      sectionId: section.sectionId,
      crashedBlockIds: crashedGradableIn(section),
    }),
    [crashedGradableIn],
  );

  /**
   * Fire a check group: `sections` is what the button covers, `only` narrows it
   * to the Retry set (3A — a partial group re-fires just its unlanded members;
   * a deliberate `free` re-check passes them all and re-scores everything).
   *
   * The shortfall roster is taken BEFORE the await, per member, exactly as the
   * per-section path did — the crash roster describes this render, and reading
   * it after N round-trips would report a different one.
   */
  const handleCheckGroup = useCallback(
    async (sections: readonly SectionIndex[], only?: readonly string[]) => {
      const firing = only
        ? sections.filter((s) => only.includes(s.sectionId))
        : sections;
      const shortfalls = firing.map((s) => shortfallFor(s));
      await store.checkGroup(
        firing.map((s) => s.sectionId),
        Object.fromEntries(firing.map((s) => [s.sectionId, s.items])),
      );
      for (const shortfall of shortfalls) {
        if (shortfall.crashedBlockIds.length > 0) onCheckShortfall?.(shortfall);
      }
    },
    [shortfallFor, store, onCheckShortfall],
  );

  // D65 DE-14: questions with no answer yet, read from the store at the
  // moment of the confirm (not a subscription — nothing renders from it).
  const unansweredIn = useCallback(
    (secs: readonly SectionIndex[]) => unansweredItems(store.getState().responses, secs).length,
    [store],
  );
  // Slice 2b, read at render and at press (not a subscription): whether a
  // photo in these sections is still waiting to upload (the pending line says
  // so), and how many photo questions have no photo at all (the confirm).
  const photosIn = useCallback(
    (secs: readonly SectionIndex[]) => {
      const photos = store.getState().responses.photos;
      return {
        waiting: secs.some((s) => hasLocalPhotos(photos, s.items.photos)),
        missing: secs.reduce(
          (n, s) => n + (s.items.photos ?? []).filter((id) => (photos[id] ?? []).length === 0).length,
          0,
        ),
      };
    },
    [store],
  );

  // D65 DL-9: a retake starts empty — answers and verdicts from an earlier
  // DoL form (the buffer, a restore) never fill this form's inputs.
  useEffect(() => {
    for (const s of index.sections) {
      if (s.dol) store.startDolForm(s.sectionId, s.items);
    }
  }, [index, store]);

  // blockId → sectionId, so a component can find its own section's phase
  // without knowing the document shape.
  const sectionByBlock = useMemo(() => {
    const map: Record<string, string> = {};
    for (const section of index.sections) {
      for (const blockId of section.blockIds) map[blockId] = section.sectionId;
    }
    return map;
  }, [index]);

  // THE FLOW MODE (R1/R2). `submissionMode` survives sanitization untouched,
  // so the served document is a complete description of how it flows —
  // exactly like meta.print above. `locked` is derived from the SAME field the
  // server derives its refusal from (T1), which is why nothing here sends a
  // flag the student's browser could omit.
  const submissionMode: SubmissionMode = doc.meta.submissionMode ?? 'free';
  const locked = submissionMode === 'locked';
  const groups = useMemo(
    () => checkGroups(index, submissionMode),
    [index, submissionMode],
  );
  // sectionId → every section its group's Check covers. Solutions are revealed
  // per GROUP, not per section (OV#14): under 3A a half-landed group would
  // otherwise show section 1's worked solutions while section 2 is still
  // editable — an answer key for work not yet committed.
  // The served sections by id — the groups carry INDEXES (ids + item ids), and
  // the render needs the document's own rows.
  const sectionById = useMemo(
    () => Object.fromEntries(doc.sections.map((section) => [section.id, section])),
    [doc],
  );
  const groupSections = useMemo(() => sectionsInGroup(groups), [groups]);
  const optionalMarking = useMemo(() => dolOptionalBlockIds(doc), [doc]);

  return (
    <ViewerProvider
      store={store}
      sectionByBlock={sectionByBlock}
      groupSections={groupSections}
      optionalMarking={optionalMarking}
    >
    {/* The glossary (D1/D6) is a SCREEN surface only: print mode — and so the
        print preview and ActivityPrint — renders no host, which keeps every
        term there on the old path and the paper appendix byte-identical. */}
    <GlossaryScope
      screen={mode === 'screen'}
      document={doc}
      source={glossary}
      stackAboveReference={(doc.referencePanel?.blocks.length ?? 0) > 0}
    >
    <div
      className="viewer"
      data-viewer-mode={mode}
      data-activity-font={typography?.font ?? 'default'}
      style={{ ...printVars(print), ...typographyVars(typography) }}
    >
      {/* Document-level print surface (S5-OV1). Every piece of this already
          reaches students today through Ctrl+P on a published page, so leaving
          it out would have been a silent feature loss at cutover — and an
          invisible one, since none of it is a block and the per-block fixture
          roster could not have noticed. */}
      <PrintPageRule print={print} />
      {/* The teacher guide, page one of the answer-key copy (TG-5). Ahead of
          the name/date header on purpose: it is the teacher's page, and the
          worksheet starts clean on the next one. Scaffold — outside every
          section, so the check path never sees it. */}
      {mode === 'print' && teacherGuide ? (
        <aside
          className="viewer-teacher-guide-print"
          data-block-category="scaffold"
          data-teacher-guide
        >
          <h2 className="viewer-teacher-guide-print__title">Teacher guide</h2>
          {teacherGuide.blocks.map((block) => (
            <BlockSlot
              key={block.id}
              block={block as SanitizedBlock}
              mode={mode}
              {...(versionId === undefined ? {} : { resetKey: versionId })}
              resolveComponent={resolveComponent}
              onCrash={handleCrash}
            />
          ))}
        </aside>
      ) : null}
      <PrintHeaderRow header={print.header} />
      {/* Below the fill-in lines and above the work, matching the published
          page's order. On screen the top bar carries this; on paper the top
          bar is chrome and does not print. */}
      <PrintWorksheetHeading
        title={doc.meta.title}
        course={doc.meta.course}
        unit={doc.meta.unit}
        activityType={doc.meta.activityType}
        version={printVersion}
      />

      {/* The teacher's reference material as a static box at the top of the
          sheet. On screen the panel is a summoned tool (ReferencePanelTool,
          just below — a claim this comment made for nine days before it was
          true again); on paper there is nothing to summon, so it prints inline
          — but only when the teacher left it on, because a reference sheet
          reprinted on every worksheet is wasted paper. Scaffold: never scored,
          outside every section, so the check path never sees it. */}
      {doc.referencePanel && print.printReferencePanel ? (
        <aside className="viewer-reference-print" data-block-category="scaffold">
          {doc.referencePanel.title ? (
            <h2 className="viewer-reference-print__title">
              {doc.referencePanel.title}
            </h2>
          ) : null}
          {doc.referencePanel.blocks.map((block) => (
            <BlockSlot
              key={(block as { id: string }).id}
              block={block as SanitizedBlock}
              mode={mode}
              {...(versionId === undefined ? {} : { resetKey: versionId })}
              resolveComponent={resolveComponent}
              onCrash={handleCrash}
            />
          ))}
        </aside>
      ) : null}

      {/* The SCREEN half of the same panel, and the sixth S9 orphan closed.
          Gated on screen mode (C16's second option) rather than mounted from
          the route the way the calculator is: this renders React blocks, so it
          needs the resolver and the per-block boundary that live HERE — and the
          gate is what keeps a floating panel out of ActivityPrint's on-screen
          print preview and out of DevViewer.

          It is independent of `printReferencePanel`. That flag has always
          described PRINT, and until this slice print was the panel's only
          surface, so turning it off made authored content invisible everywhere
          — a trap the schema comment had to document. Now the flag means what
          it says. */}
      {mode === 'screen' && doc.referencePanel ? (
        <ReferencePanelTool
          panel={doc.referencePanel}
          renderBlock={(block) => (
            <BlockSlot
              block={block as SanitizedBlock}
              mode={mode}
              {...(versionId === undefined ? {} : { resetKey: versionId })}
              resolveComponent={resolveComponent}
              onCrash={handleCrash}
            />
          )}
        />
      ) : null}

      {/* The stale-version advisory used to render HERE, independently of the
          route's banner chain — which is how a pinned student got "your unsent
          work is safe here" and "Reload to get the new version" stacked with
          opposite advice (s4-retro finding 8). Lifted into the route's single
          dedup chain (eng review D9, 2026-08-07): one owner, one enumerated
          priority, and pinned suppressing stale falls out of ordering. */}
      {/* The other-tab notice (2.3A). Passive and non-blocking, like every
          other banner here: the student can still READ their work, which is
          the common reason a second tab exists at all. Taking over is an
          explicit choice, never automatic — two tabs silently trading the
          lock back and forth would be worse than either one being stale. */}
      {readOnly && mode === 'screen' ? (
        <div className="viewer-banner" role="status" data-banner="other-tab">
          <span>This activity is open in another tab.</span>
          {onTakeOver ? (
            <button
              type="button"
              className="viewer-banner-action"
              onClick={onTakeOver}
            >
              Use it here
            </button>
          ) : null}
        </div>
      ) : null}
      {/* ONE `disabled` fieldset rather than a readOnly prop threaded through
          every block component: the browser already disables every form
          control inside a disabled fieldset, including ones added later by a
          block type that does not exist yet. Blocks cannot forget to honor it.
          Canvas-based surfaces (graphs) are not form controls, so the CSS
          companion rule handles those. */}
      <fieldset className="viewer-worksheet" disabled={readOnly}>
      {/* CHECK GROUPS, not sections (R1). One region per group, each holding
          every section since the previous checkpoint plus the single Check
          that covers them. Extracted into its own component so each region
          owns its own hooks (the freeze-focus effect, the confirm state) —
          rendering them from a loop in here would need one ref array and one
          state map keyed by group id, which is the same thing wearing a
          disguise. */}
      {groups.map((group) => (
        <CheckGroupRegion
          key={group.id}
          group={group}
          footer={mode === 'screen' && !externalCheck}
          locked={locked}
          dol={group.sections.length === 1 ? group.sections[0]!.dol : undefined}
          onDolPractice={onDolPractice}
          {...(groupAside ? { aside: groupAside } : {})}
          unansweredIn={unansweredIn}
          photosIn={photosIn}
          sections={sections}
          crashedIn={crashedGradableIn}
          onCheck={handleCheckGroup}
        >
          {group.sections.map((sectionIndex) => {
            const section = sectionById[sectionIndex.sectionId];
            if (!section) return null;
            const status = sections[section.id];
            // Slice 2b (Fable review): a section pending ONLY because a photo
            // is still uploading has sent nothing, so nothing is locked yet —
            // and freezing it would disable that photo's Retry and Remove,
            // stranding a failed upload for good.
            const waitingOnPhotos = status?.phase === 'pending' && photosIn([sectionIndex]).waiting;
            const frozen = waitingOnPhotos
              ? false
              : sectionIndex.dol
                ? isDolFrozen(sectionIndex.dol, status)
                : locked && isSectionFrozen(status);
            return (
              <section
                key={section.id}
                className="viewer-section"
                data-section-id={section.id}
                data-section-phase={status?.phase ?? 'unchecked'}
                {...(frozen ? { 'data-section-frozen': 'true' } : {})}
                // Never on the FIRST section: a forced break there would leave
                // page 1 holding only the name line and the title.
                {...(section.pageBreak && section.id !== doc.sections[0]?.id ? { 'data-page-break': 'true' } : {})}
                aria-label={section.title ?? undefined}
              >
                {section.title ? (
                  <h2 className="viewer-section__title">{section.title}</h2>
                ) : null}

                {/* THE FREEZE IS PER SECTION, not per group — and that is the
                    honest granularity, not a shortcut. A group whose members
                    half-landed is a PARTIAL LOCK (OV#15): the sections that
                    recorded a row are locked server-side and must stop
                    accepting input, while the one that 429'd wrote nothing and
                    must stay editable so Retry can work. Freezing the whole
                    group would strand that member; freezing none would leave
                    committed work editable. Same `<fieldset disabled>` idiom
                    the readOnly wrapper uses, so a block type that does not
                    exist yet cannot forget to honour it. */}
                <fieldset className="viewer-section__inputs" disabled={frozen}>
                  {/* T1: "Try again" only where a retry exists (StatePill). */}
                  <RetryContext.Provider value={!frozen && !readOnly && !externalCheck && !checkCannotBeRetried(status)}>
                  <SectionFrozenContext.Provider value={frozen || readOnly}>
                  {keepHeadingWithFigures(section.rows, (row) => resolveGridLines(row.gridLines, print.gridLines)).map((group) => {
                    const renderRow = (row: (typeof group)[number]) => (
                    <div
                      key={row.id}
                      className="viewer-row"
                      data-row-id={row.id}
                      data-column-count={row.columns.length}
                      // RULED GRID (2026-08-21). `Row.gridLines` shipped in the
                      // schema, was honoured by the editor toolbar and round-tripped
                      // by serialize — and no surface a STUDENT or a PRINTER sees
                      // ever read it, because the implementation was the renderer's
                      // and died with it at S9 Drop 4. Attribute name and CSS are
                      // ported from that renderer (`data-grid-lines="true"`), so a
                      // document authored before the deletion rules exactly as it
                      // used to. Emitted only when the resolved tri-state is on, so
                      // an unruled row's DOM is byte-identical to before.
                      {...(resolveGridLines(row.gridLines, print.gridLines)
                        ? { 'data-grid-lines': 'true' }
                        : {})}
                      // A row of nothing but figures is kept on one page in
                      // print (viewer.css, fifth print stress run R5-2).
                      {...(isFigureRow(row.columns) ? { 'data-figure-row': 'true' } : {})}
                      style={rowStyle(row.columns)}
                    >
                      {row.columns.map((column) => (
                        <div
                          key={column.id}
                          className="viewer-column"
                          data-column-id={column.id}
                          style={columnStyle(column)}
                        >
                          {/* The column's share of the row: a figure drawn
                              three or four to a row enlarges its labels from
                              this (layoutStyles.ts). */}
                          <ColumnShareContext.Provider value={columnShare(row.columns, column)}>
                            {column.blocks.map((block) => (
                              <BlockSlot
                                key={(block as { id: string }).id}
                                block={block}
                                mode={mode}
                                resetKey={versionId}
                                resolveComponent={resolveComponent}
                                onCrash={handleCrash}
                                label={numbering[(block as { id: string }).id]}
                              />
                            ))}
                          </ColumnShareContext.Provider>
                        </div>
                      ))}
                    </div>
                    );
                    // A heading row and the figure row it introduces travel
                    // together on paper (viewer.css .viewer-keep-together).
                    return group.length === 1 ? (
                      renderRow(group[0]!)
                    ) : (
                      <div key={`keep-${group[0]!.id}`} className="viewer-keep-together">
                        {group.map(renderRow)}
                      </div>
                    );
                  })}
                  </SectionFrozenContext.Provider>
                  </RetryContext.Provider>
                </fieldset>
                {/* A section without its own Check is checked by the button at
                    the end of its group; the author's walkthrough looked for
                    feedback here and found none (2026-12-10, ruled A). Shown
                    only before the first press: after it the verdicts land
                    here, or (on a failure) the group's status line and Retry
                    below say what happened. */}
                {mode === 'screen' &&
                !externalCheck &&
                !readOnly &&
                sectionIndex.sectionId !== group.id &&
                (status?.phase ?? 'unchecked') === 'unchecked' &&
                hasQuestions(sectionIndex.items) ? (
                  <p className="viewer-section__checked-later">
                    Your answers here are checked further down <span aria-hidden="true">↓</span>
                  </p>
                ) : null}
              </section>
            );
          })}
        </CheckGroupRegion>
      ))}
      </fieldset>

      {/* The paper surface for inline vocabulary definitions. On screen a
          defined word opens the glossary dialog (D6); on paper there is no
          opening, so without this the content simply would not exist — which
          was tolerable when a definition was a short gloss and stopped being
          tolerable once one could carry a display equation, a list, and a
          figure. Gated by the teacher's setting, appended at the very end, and
          hidden on screen (the glossary dialog is the screen surface). */}
      {print.printDefinitionGlossary ? (
        <DefinitionGlossary entries={glossaryEntries} />
      ) : null}
    </div>
    </GlossaryScope>
    </ViewerProvider>
  );
}

function GlossaryScope({
  screen,
  document: doc,
  source,
  stackAboveReference,
  children,
}: {
  screen: boolean;
  document: unknown;
  source: GlossarySource | undefined;
  stackAboveReference: boolean;
  children: ReactNode;
}) {
  if (!screen) return <>{children}</>;
  return (
    <GlossaryHost
      document={doc}
      source={source}
      stackAboveReference={stackAboveReference}
    >
      {children}
    </GlossaryHost>
  );
}

// =============================================================================
// CheckGroupRegion — the visible check group (D1/D3/D5/D6/D7)
// -----------------------------------------------------------------------------
// R1 removes the Check button from most sections. Without a visible boundary a
// student scrolls past two buttonless sections and reasonably concludes the
// work there is not counted — so the group is a REGION, not an inference
// (D1). A rule plus a grouped background, deliberately NOT a card: the
// worksheet's surface hierarchy is already sections-as-paper on a page field,
// and a second card around them would read as a third level of nesting for
// something that is really just a bracket.
// =============================================================================

interface CheckGroupRegionProps {
  group: CheckGroup;
  /** The Check button and status line (absent in print and under
   * `externalCheck`). */
  footer: boolean;
  locked: boolean;
  /** D65: the DoL's served state when this group IS the DoL (DE-2 makes it
   *  a group of its own). */
  dol?: DolServedState;
  /** D65 slice 2: open targeted practice (the host app routes it). */
  onDolPractice?: () => void;
  /** S9: the host's footer extra (ViewerContainerProps.groupAside). */
  aside?: (sectionIds: readonly string[]) => ReactNode;
  /** Unanswered questions in these sections, read at the moment of the
   *  confirm (DE-14). */
  unansweredIn: (sections: readonly SectionIndex[]) => number;
  photosIn: (sections: readonly SectionIndex[]) => { waiting: boolean; missing: number };
  sections: Record<string, SectionStatus>;
  crashedIn: (section: SectionIndex) => string[];
  onCheck: (
    sections: readonly SectionIndex[],
    only?: readonly string[],
  ) => Promise<void>;
  children: ReactNode;
}

function CheckGroupRegion({
  group,
  footer,
  locked,
  dol,
  onDolPractice,
  aside,
  unansweredIn,
  photosIn,
  sections,
  crashedIn,
  onCheck,
  children,
}: CheckGroupRegionProps) {
  const ids = group.sections.map((s) => s.sectionId);
  const status = groupStatus(ids, sections);
  // Not frozen while a photo it waits on is still uploading (see the section
  // freeze below): the student must be able to Retry or Remove it.
  const waitingOnPhotos = status.phase === 'pending' && photosIn(group.sections).waiting;
  const frozen = waitingOnPhotos
    ? false
    : dol
      ? isDolFrozen(dol, sections[ids[0]!])
      : locked && group.sections.every((s) => isSectionFrozen(sections[s.sectionId]));
  const [unanswered, setUnanswered] = useState(0);
  const [missingPhotos, setMissingPhotos] = useState(0);
  // The confirm step is INLINE rather than window.confirm (D3): a native
  // dialog is unstyleable, untestable without stubbing a global, and on a
  // Chromebook it steals focus to a surface the a11y lane cannot scan.
  const [confirming, setConfirming] = useState(false);

  // D6 — DISABLING THE FIELDSET THE STUDENT IS STANDING IN DROPS FOCUS TO THE
  // BODY. Without this the keyboard user's place in the document is simply
  // gone at the exact moment they committed their work. The status region
  // takes it instead, and being an aria-live region it also says what
  // happened.
  const statusRef = useRef<HTMLParagraphElement>(null);
  const wasFrozen = useRef(frozen);
  useEffect(() => {
    if (frozen && !wasFrozen.current) statusRef.current?.focus();
    wasFrozen.current = frozen;
  }, [frozen]);

  const crashed = group.sections.flatMap((s) => crashedIn(s));
  // T4 — in `locked` a group containing a crashed gradable block DOES NOT
  // FIRE. `free`/`single` keep the existing fire-then-report path
  // (fire unconditionally, then report the shortfall beside the status),
  // because there the student can check again once the block recovers.
  // Freezing around an ungraded block would trap an answer with no way back.
  const blockedByCrash = locked && crashed.length > 0;
  const uncovered = crashed.length;

  // Retry re-fires only what did not land (3A); every other press covers the
  // whole group.
  const retrying = status.phase === 'partial';
  const label = retrying
    ? 'Retry'
    : dol && dol.allowance > 1
      ? `Check — try ${dol.form} of ${dol.allowance}`
      : checkButtonLabel(group.sections.length, locked);

  // D-2 (ui-review-group-d.md): the confirm replaces the button that had
  // focus, so focus moves with it — to Cancel, the safe choice — and comes
  // back to Check on Cancel/Escape, or to the status line once it fires.
  const confirmTextId = useId();
  const checkRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const focusAfterConfirm = useRef<'check' | 'status' | null>(null);
  useEffect(() => {
    if (confirming) {
      cancelRef.current?.focus();
      return;
    }
    const target = focusAfterConfirm.current;
    focusAfterConfirm.current = null;
    const check = checkRef.current;
    // Check may be gone or disabled by now (a block crashed, the group froze):
    // then the status line takes focus rather than the page body.
    if (target === 'check' && check && !check.disabled) check.focus();
    else if (target) statusRef.current?.focus();
  }, [confirming]);
  const cancelConfirm = () => {
    focusAfterConfirm.current = 'check';
    setConfirming(false);
  };

  const fire = () => {
    if (confirming) focusAfterConfirm.current = 'status';
    setConfirming(false);
    void onCheck(group.sections, retrying ? status.unlanded : undefined);
  };

  // Once a locked group is frozen there is nothing left to press — and no
  // unlock exists to offer. The status line carries the whole story.
  const showButton = !frozen;

  return (
    <div
      className="viewer-check-group"
      data-check-group={group.id}
      data-group-phase={status.phase}
      data-group-sections={group.sections.length}
      {...(frozen ? { 'data-group-frozen': 'true' } : {})}
    >
      {children}
      {footer ? (
        <div className="viewer-section__footer viewer-check-group__footer">
          {showButton && !confirming ? (
            <button
              ref={checkRef}
              type="button"
              className="viewer-section__check"
              disabled={status.phase === 'checking' || blockedByCrash}
              onClick={() => {
                // D3 — THE ONE PLACE Q4's "Check everywhere" IS BROKEN, and
                // deliberately. The same word cannot serve a safe repeatable
                // action and a one-way door: there is no unlock in v1, not for
                // the student and not for the teacher, and a republish is the
                // only one there is — which resets every student.
                // D65 DE-14: a DoL press spends an attempt, so it asks first
                // too. Both confirms say how many questions are still blank.
                // Slice 2b: a photo question with no photo asks first too,
                // in any section — a photo is the one answer a student can
                // believe they gave when it never left their phone.
                const missing = retrying ? 0 : photosIn(group.sections).missing;
                setMissingPhotos(missing);
                if ((locked || dol || missing > 0) && !retrying) {
                  setUnanswered(unansweredIn(group.sections));
                  setConfirming(true);
                } else fire();
              }}
            >
              {label}
            </button>
          ) : null}
          {confirming ? (
            <div
              className="viewer-check-group__confirm"
              role="group"
              aria-labelledby={confirmTextId}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  event.stopPropagation();
                  cancelConfirm();
                }
              }}
            >
              <p className="viewer-check-group__confirm-text" id={confirmTextId}>
                {dol
                  ? dolConfirmText(dol, unanswered)
                  : locked
                    ? lockConfirmText(group.sections.length, unanswered)
                    : missingPhotoConfirmText(missingPhotos)}
              </p>
              <button
                ref={cancelRef}
                type="button"
                className="viewer-check-group__cancel"
                onClick={cancelConfirm}
              >
                Cancel
              </button>
              {/* The confirm's own fire button. It carries the primary
                  button's class for appearance and a second class for
                  IDENTITY — a guard asking "how many Check buttons are in this
                  document?" must not count a confirmation step as one. */}
              <button
                type="button"
                className="viewer-section__check viewer-check-group__confirm-fire"
                onClick={fire}
              >
                {dol ? 'Check' : locked ? 'Check and lock' : 'Check anyway'}
              </button>
            </div>
          ) : null}
          <p
            className="viewer-section__status"
            ref={statusRef}
            tabIndex={-1}
            aria-live="polite"
          >
            {blockedByCrash
              ? 'One question can’t be checked yet.'
              : (dol
                  ? dolStatusWithTally(dol, sections[ids[0]!], groupTally(sections, ids, group.sections.map((x) => x.items)))
                  : null) ??
                groupStatusLabel(
                  status,
                  locked,
                  groupTally(sections, ids, group.sections.map((x) => x.items)),
                  status.phase === 'pending' && photosIn(group.sections).waiting,
                )}
          </p>
          {dol && onDolPractice && dolPracticeOffered(dol, sections[ids[0]!]) ? (
            <button type="button" className="viewer-dol__practice" onClick={onDolPractice}>
              Practise this skill first
            </button>
          ) : null}
          {aside ? aside(ids) : null}
          {uncovered > 0 && !blockedByCrash ? (
            <p
              className="viewer-section__shortfall"
              data-shortfall-count={uncovered}
            >
              {uncovered === 1
                ? '1 question in this section couldn’t be checked.'
                : `${uncovered} questions in this section couldn’t be checked.`}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

interface BlockSlotProps {
  block: SanitizedBlock;
  mode: 'screen' | 'print';
  resetKey?: string;
  resolveComponent: (type: BlockType) => ComponentType<BlockComponentProps> | null;
  onCrash: (crash: BlockCrash) => void;
  /**
   * What this block shows in its number slot, or undefined for "nothing".
   * The REFERENCE-PANEL slot below never passes it, which is the whole of the
   * exclusion (ruling N3): a formula sheet cannot be numbered because its
   * blocks are not in the numbering map and this prop is not threaded there.
   */
  label?: ResolvedLabel;
}

// Memoised: a check re-renders the container, and an unchanged block need not
// follow it. Every prop is stable across those renders — the block comes from
// the served document, label from the per-document numbering map,
// resolveComponent from the caller, and onCrash is the container's
// useCallback.
const BlockSlot = memo(function BlockSlot({
  block,
  mode,
  resetKey,
  resolveComponent,
  onCrash,
  label,
}: BlockSlotProps) {
  const type = (block as { type: string }).type as BlockType;
  const id = (block as { id: string }).id;
  const entry = blockRegistry[type];
  const Component = resolveComponent(type);
  // Authored footprint (width fraction + align). Structural, not block-type
  // specific — every block type carries the sizing fragment.
  const layout = block as BlockLayout;
  // familyOf resolves display-mode instances to static — a display graph is
  // not gradable, so a crash there is not a grading shortfall.
  const gradable = familyOf(block as never) !== 'static';
  // Stable per block id — aria-labelledby needs a document-unique target, and
  // useId would change identity across a remount the resetKey forces.
  const numberId = `blocknum-${id}`;

  return (
    <BlockBoundary
      blockId={id}
      blockType={type}
      gradable={gradable}
      {...(resetKey === undefined ? {} : { resetKey })}
      onCrash={onCrash}
    >
      <div
        className={
          isSized(layout) ? 'viewer-block viewer-block--sized' : 'viewer-block'
        }
        data-block-id={id}
        // THE WRAPPER'S OWN NAME (ruled 2026-12-05). The component inside
        // carries `data-block-type` on its root; this element carries
        // `data-block-wrapper`, so each attribute matches exactly one element
        // per block. Number, gutter, layout and page-break rules target the
        // wrapper; variant scoping (`data-variant`) targets the root.
        // tests/components/block-attributes.test.tsx pins one of each.
        data-block-wrapper={type}
        data-block-category={entry.category}
        data-block-family={familyOf(block as never)}
        data-block-align={blockAlign(layout)}
        style={blockStyle(layout)}
        // THE NUMBER LIVES ON THE WRAPPER, ONCE (ruling N2). The retired
        // renderer put its gutter inside each block renderer and the
        // two-column grid in each block type's CSS rule — and its own comment
        // records number_line and data_plot shipping without that grid, so the
        // number rendered 760px wide on its own line. A rule that says "any new
        // numbered type must remember to join this list" WILL be forgotten. The
        // grid is declared once here instead, and every numbered type inherits
        // it, including types that do not exist yet.
        {...(label ? { 'data-block-number': label.kind } : {})}
        // ANNOUNCED ONCE, FROM HERE (ruling D3). Per-component accessible names
        // would need ~10 component edits, have no answer for a numbered block
        // with no focusable control, and would make a ten-radio multiple choice
        // say "problem 3" ten times. A labelled group says it once on entry,
        // for every type. Controls keep their own within-block detail.
        {...(label ? { role: 'group', 'aria-labelledby': numberId } : {})}
      >
        {label ? (
          // aria-hidden: the group's accessible name already carries this text,
          // so exposing the span too would announce the number twice.
          <span
            className="viewer-block__number"
            id={numberId}
            data-label-kind={label.kind}
            aria-hidden="true"
          >
            {label.kind === 'number' ? `${label.n}.` : label.text}
          </span>
        ) : null}
        {Component ? (
          // Suspense only matters for lazy bindings; eager ones never suspend,
          // which is exactly why D16 keeps the common blocks eager.
          <Suspense
            fallback={<span className="viewer-block__loading" aria-hidden="true" />}
          >
            <Component block={block as never} mode={mode} label={label} />
          </Suspense>
        ) : (
          <p className="viewer-block__unbound" data-unbound="true">
            {type}
          </p>
        )}
      </div>
    </BlockBoundary>
  );
});
