// =============================================================================
// blocks/BlankInput.tsx — the one blank input, for sentences AND table cells
// -----------------------------------------------------------------------------
// FillInBlank and Table each rendered their own copy of this <input> until the
// superscript arc (docs/design/superscript-units.md, eng D2): a feature added
// to one copy was missing from the other, the repo's orphan class. Both now
// render this component and keep only what differs (their aria-label, the
// sub-part letter, the feedback line).
//
// What it adds: a ² ³ tray while focus is inside an EDITABLE blank (SU-3,
// widened to text blanks by D6). A student on a phone or Chromebook cannot
// easily type ², so an answer like "28 m²" looked impossible.
//
// The tray's code is NOT in this file. The student shell sat past its stop
// line when this landed (157.0 of a 156.5 KiB gz stop line, cap 158), so the
// author ruled it lazy: the placement and keys live in SuperscriptTray.tsx,
// fetched in the background the first time an editable blank mounts, and used
// on first focus. Offline with the chunk never fetched there is no tray, and
// nothing else changes: grading accepts m2 and m^2 (SU-1, D7). A failed fetch
// is NOT retried within the page: Chromium caches a failed dynamic import for
// the document's life (measured 2026-10-17, one request across two focuses),
// so clearing our own promise cannot cause a re-download. A reload does.
//
// Focus model (D3 + DR-2): the tray stays while focus is anywhere inside the
// field, so Tab can walk input → ² → ³. Everything else (placement, the keys,
// inserting at the caret) lives in the lazy chunk; this file is only what
// every blank needs on first paint.
// =============================================================================

import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FocusEvent, KeyboardEvent } from 'react';
import type { ItemVerdict } from '../check/wire.js';

// A teacher's key only (Fable print F20): its own chunk, out of the shell.
const KeyMath = lazy(() => import('../answer-key/KeyMath.js'));

type TrayModule = typeof import('./SuperscriptTray.js');

let trayModule: TrayModule | null = null;
let trayLoad: Promise<TrayModule> | null = null;

function loadTray(): Promise<TrayModule> {
  trayLoad ??= import('./SuperscriptTray.js').then((m) => (trayModule = m));
  return trayLoad;
}

/** Fetch the tray chunk once, off the critical path, so it is in the service
 * worker's cache before the student needs it (and survives going offline). */
function prefetchTray(): void {
  if (trayLoad) return;
  const start = () => void loadTray().catch(() => (trayLoad = null));
  const idle = (globalThis as { requestIdleCallback?: (cb: () => void) => void })
    .requestIdleCallback;
  if (idle) idle(start);
  else setTimeout(start, 1);
}

/** Exposed for tests: the chunk's promise, so a test can await it. */
export const loadSuperscriptTray = loadTray;

export interface BlankInputProps {
  blankId: string;
  value: string;
  readOnly: boolean;
  ariaLabel: string;
  size: number | undefined;
  verdict?: ItemVerdict | undefined;
  answerKeyFilled: boolean;
  /** A maths answer (`answerType: 'math'`, the `{{==…}}` blank): the key
   *  typesets it instead of printing its stored ascii (Fable print F20). */
  mathKey?: boolean;
  onChange: (value: string) => void;
}

export function BlankInput({
  blankId,
  value,
  readOnly,
  ariaLabel,
  size,
  verdict,
  answerKeyFilled,
  mathKey = false,
  onChange,
}: BlankInputProps) {
  const fieldRef = useRef<HTMLSpanElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [, setLoaded] = useState(trayModule !== null);

  const editable = !readOnly;
  const hintId = `${blankId}-superscript-hint`;

  useEffect(() => {
    if (editable) prefetchTray();
    // A field frozen while the cursor is in it (Enter, then a check that
    // locks; a queued check landing) fires no blur in Chromium, so the tray
    // would stay up, inert, beside the frozen answer (TODOS, found
    // 2026-10-23). Freezing closes it.
    else setOpen(false);
  }, [editable]);

  useEffect(() => {
    if (!open || trayModule) return;
    let live = true;
    loadTray().then(
      () => live && setLoaded(true),
      () => undefined, // offline, never fetched: no tray, typing still works
    );
    return () => {
      live = false;
    };
  }, [open]);

  const onFocus = () => {
    if (editable) setOpen(true);
  };
  const onBlur = (event: FocusEvent<HTMLSpanElement>) => {
    const next = event.relatedTarget as Node | null;
    // Still inside (input ↔ keys): stay open. jsdom batches the blur and the
    // focus into one update and cannot see this; in Chromium, removing it loses
    // focus on Tab (blank-superscript.e2e.ts, the D3 row, mutation-tested).
    if (next && fieldRef.current?.contains(next)) return;
    setOpen(false);
  };

  // Enter (author ruling 2026-11-15): on to the next blank this Check
  // covers; from the last one, to the Check button — focused, never pressed,
  // so a stray Enter cannot check or lock anything.
  const onEnter = (event: KeyboardEvent<HTMLInputElement>) => {
    // keyCode 229: Safari's IME commit Enter reports isComposing false.
    if (event.key !== 'Enter' || event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.shiftKey || event.altKey || event.metaKey || event.ctrlKey) return;
    const input = event.currentTarget;
    // Only on a worksheet, where every section sits in a check group. Anywhere
    // else (mixed practice's form) Enter keeps its own meaning: submit.
    const scope = input.closest('[data-check-group]');
    if (!scope) return;
    // Maths answer boxes count too (a MathLive field), so Enter never skips one.
    // A frozen section is a disabled <fieldset>, so :enabled (and the
    // fieldset check, for maths fields) skips its fields rather than landing
    // on one that cannot take focus.
    const blanks = Array.from(
      scope.querySelectorAll<HTMLElement>('input.viewer-blank__input:enabled:not([readonly]), math-field:not([read-only])'),
    ).filter((el) => el === input || !el.closest('fieldset:disabled'));
    const target =
      blanks[blanks.indexOf(input) + 1] ??
      scope.querySelector<HTMLButtonElement>('.viewer-section__check:not([disabled])');
    // Nowhere to go (mixed practice checks from its own form, with no Check
    // button in the group): Enter keeps its usual meaning and submits.
    if (!target) return;
    event.preventDefault();
    target.focus();
  };

  // Only an editable blank ever opens (onFocus), so open alone gates the tray.
  const Tray = open ? trayModule?.SuperscriptTray : undefined;

  // The ANSWER KEY prints its answer as text, not in an <input>: an input
  // never wraps or grows, so a long answer was cut at the field's edge
  // ("photosynthesisandchemo…") and the key was wrong on paper (print stress
  // test 2026-12-07, #3). Same class, so it keeps every underline rule; it
  // starts at the field's own width and wraps past the line.
  if (answerKeyFilled) {
    return (
      <span className="viewer-blank__field" ref={fieldRef}>
        <span
          className="viewer-blank__input"
          role="textbox"
          aria-readonly="true"
          aria-label={ariaLabel}
          data-answer-key="filled"
          // min(…, 100%): inline, so it outranks the table cell's print rule —
          // a bare 20ch poked out of a narrow cell (caught by the re-print).
          // break-word, not anywhere: `anywhere` lets a table column squeeze
          // until "11" splits into "1 / 1" (Fable print stress pass F5).
          style={{ display: 'inline-block', minWidth: `min(${size ?? 20}ch, 100%)`, overflowWrap: 'break-word' }}
        >
          {mathKey && value ? (
            <Suspense fallback={value}>
              <KeyMath value={value} />
            </Suspense>
          ) : (
            value
          )}
        </span>
      </span>
    );
  }

  return (
    <span className="viewer-blank__field" ref={fieldRef} onFocus={onFocus} onBlur={onBlur}>
      <input
        ref={inputRef}
        type="text"
        className="viewer-blank__input"
        // D-1 (ui-review-group-d.md): the answer is left as typed — no phone
        // capitalising or autocorrecting it, and no spellcheck underline
        // telling the student a spelling answer is wrong before they check.
        autoCapitalize="off"
        autoCorrect="off"
        autoComplete="off"
        spellCheck={false}
        value={value}
        // A keyed value is never editable: typing over it would leave the
        // printed key silently disagreeing with itself.
        readOnly={readOnly}
        aria-label={ariaLabel}
        {...(editable ? { 'aria-describedby': hintId } : {})}
        size={size}
        {...(verdict ? { 'data-verdict': verdict, 'aria-invalid': verdict === 'incorrect' } : {})}
        onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value)}
        onKeyDown={onEnter}
      />
      {editable ? (
        // DR-5: a screen reader learns the keys exist the first time it lands
        // here, instead of only by tabbing on.
        <span id={hintId} className="viewer-visually-hidden">
          Squared and cubed keys follow.
        </span>
      ) : null}
      {Tray ? <Tray fieldRef={fieldRef} inputRef={inputRef} onChange={onChange} /> : null}
    </span>
  );
}
