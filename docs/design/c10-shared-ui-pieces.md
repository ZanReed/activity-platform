# Review C10 — dialogs, polls, undo toasts, saved viewer state (design pass)

> **Doc status (checked 2026-12-01): SHIPPED.** The author said yes to all twelve decisions in §6 (2026-12-01), and all six slices are built: saved viewer state, the shared poller and the teacher polls on it, the Escape rule, `<ModalDialog>`, and the undo window. Slices 1–5 are pushed; slice 6 is committed on `main`. Read the "As built" sections as the record: where the code and this doc differ, the code wins.

Source: [code review 2026-11-26](../reviews/2026-11-26-code-review.md) → C10. Two of C10's six lines are already closed: the `updated_at` stamp (0110) and `lib/dates.ts`. This pass covers the four lines still open. The review's counts were re-derived first (P10), and every one of them was wrong, in both directions:

| Line | Review said | Measured 2026-12-01 |
|---|---|---|
| (a) dialogs | 11 modals, 4 focus/Escape implementations, 13 Escape handlers | 15 modal surfaces, 7 non-modal dialogs/popovers, 4 focus strategies, ~17 dialog Escape handlers + ~25 non-dialog ones. No `<Dialog>` exists; `useDialogFocus` has 5 callers |
| (b) pollers | 3 hand-rolled pollers | 6 production data polls (4 teacher, 2 student) + 1 dev-only. None uses `useLoad` |
| (c) action/undo | 32 error + 30 busy states, 3 undo toasts, 2 windows | 42 error + 41 busy states; 5 undo surfaces, 3 windows (6 s, 7 s, 8 s) |
| (d) viewer state | 17 guarded read sites | 18 read sites + 2 helpers whose parameter types were widened to allow it |

All paths below are under `packages/`. The student shell is 161,036 B gz against a 159.9 KiB (163,737 B) ceiling: about 2.7 KB of headroom. Any spend over 256 B needs a `SHELL_SPEND` ledger row, and crossing the ceiling needs the author's ruling (`scripts/perf-budgets.mjs`).

---

## 1. (d) Saved viewer state — normalise once at hydrate

### What is there

- **Write:** `viewer/src/store/persistence.ts:176` stamps `VIEWER_STORE_SCHEMA_VERSION` (still **1**, `:37`; never bumped, `git log -S`) into localStorage key `activity-viewer:buffer:<user>:<activity>:<version>` (`store/buffer.ts:49–64`).
- **Read gate:** `hydrateViewerState` (`persistence.ts:193–226`) checks the version, then the top-level shapes (`responses`, `checked`, `pending`, `inFlight` are records), then the user. It does **not** look inside `responses`.
- **Install:** `store.ts:810` `responses: structuredClone(persisted.responses)`. A missing category stays missing.
- **History:** the shape widened twice after blobs existed, with no version bump, on a "tolerate-absent" policy: `correspondences` (6ac17c57, 2026-09-01) and `photos` (2d3a061c, 2026-11-18). That policy is where the guards come from. `graphs` predates the buffer, so it has none.

### The guards (fields `SectionResponses` in `check/wire.ts:62–89` calls required)

`store.ts:267, 357, 423, 456, 464, 480, 656, 739` · `blocks/PhotoResponse.tsx:169, 197, 206` · `blocks/PhotoHandoffPanel.tsx:110, 174` · `blocks/photoUploader.ts:69, 99` · `container/ViewerContainer.tsx:520` · `container/context.tsx:262, 277` (the cast in `useResponse`/`useResponses`, which every block reads through). Widened helpers: `check/wire.ts:110` `hasLocalPhotos(photos: … | undefined)` and `container/answered.ts:50` `responses: unknown`. The comment at `wire.ts:87` ("Absent on a v3-shaped object") contradicts the type.

### The real risk (not the guards)

The guards are noise; the bump is the danger. The header policy (`persistence.ts:9–13`) says an incompatible change bumps the version and a mismatch means fresh state. Today a mismatch makes `hydrate` return `false`, which `routes/StudentViewer.tsx:591–592` ignores. The next keystroke's `buffer.save()` (`:594`) then overwrites the old blob under the same key. Nothing tells the student. That blob holds:

- unchecked answers;
- queued checks;
- `inFlight` idempotency keys, so a retry would mint a new key and record a **duplicate attempt** (the exact case S6-3 exists for);
- photo refs waiting to upload (orphaned, then garbage-collected).

`restoreEarlierWork` brings back only server-checked sections. The republish pin (`bufferHasUnsentWork` / `findUnsentWork`, `buffer.ts:131, ~365`) ignores `schemaVersion`, so it would pin an old-schema blob that hydrate then refuses.

No bump has happened yet, so nothing has been lost. But the first person to need one would follow the header and lose every open student's work in the field.

### Proposal — as built (slice 1, 2026-12-01)

Re-derived before building (P10), and two lines of the proposal changed:

1. **No new category list.** `RESPONSE_CATEGORIES` already exists (`store/store.ts:240`), and `scripts/tests/response-families.test.mjs` already bonds it. The normaliser walks `emptySectionResponses()`, whose typed literal the compiler holds complete.
2. **`normalizePersisted`** (`store/persistence.ts`) runs inside `hydrateViewerState`, which is the only way any blob reaches a store: the page's buffer, the tab-lock handback and MixedRunner's sessionStorage copy all call it. It keeps each category the blob holds as a map and fills a missing one (or one saved as a non-map) with `{}`. It KEEPS a key it does not know: that is a category a newer build added, read by a tab still on this build or after a rollback, and dropping it would lose the work on the next save (Fable review; pinned by a unit row, mutation-tested).
3. **The guards went** at all 18 read sites, plus a 19th the review found in `fingerprintResponses`. `hasLocalPhotos` and `unansweredItems` take the required type again, and `wire.ts`'s photos comment says where the filling happens. `store.ts`'s `restored.responses?.[…]` stays: it reads the restore RESPONSE from the network, not a blob.
4. **The three server-side copies stay** (`server/grading/index.ts:203, 262`, `check/mock.ts:112`). This reverses the plan. `gradeSection` has five production call sites (two in check-activity, practice, video pause, draft preview). Only check-activity's parser is known to fill every category, so deleting them risks a live crash for no student gain, and it would add a deploy. Slice 1 therefore needs **no deploy**.
5. **Pre-existing, not changed:** a check queued in a blob from before `correspondences`/`photos` existed reads as "Checked your latest answers" when it fires, because its stored fingerprint lacks the two maps the fire-time fingerprint has. The old `?? {}` guards behaved the same; a one-time notice, no lost work.
6. **The version pin** is a new `viewer/tests/persistence.test.ts`. It asserts the version is 1, and its header tells whoever bumps it to ship the migration and rewrite the test around it. The persistence header now says a bump ships a migration, not fresh state. No migration code exists (P1).

### Cost and guard

- **Bytes:** `persistence.ts` and `store.ts` are in the **student shell**. Estimate: normaliser +~100 B gz, deleted guards −40 to −80 B, net about +20 to +60 B, inside the 256 B band. Measured under CI's env at build; a ledger row only if over the band. Editor chunk: 0. Grading bundle: unchanged (the server copies stay).
- **Guard bound to rendered output (as built):** `e2e/student/old-saved-work.e2e.ts` (`student` lane). The student types an answer; the test rewrites the real buffer without `correspondences` and `photos`, reloads, and asserts the answer is back, the photo question (which reads `responses.photos` while rendering) is on screen, and there was no page error. Mutation-tested: with the `normalizePersisted` call removed, the page fails to render and the spec goes red. Two unit rows in `viewer/tests/store.test.ts` (old-shaped blob; a category saved as a non-map) are mutation-tested the same way.
- **Lanes:** viewer unit tests, `student`, `sw` (its reload case reads the buffer).

---

## 2. (b) Polls — one `startPoll`

### What is there

| # | Site | Surface | Every | Hidden | On return | Overlap | Order guard | On failure |
|---|---|---|---|---|---|---|---|---|
| P1 | `app/src/progress/HelpStrip.tsx:61` | teacher | 15 s | cleared | reads at once, no throttle | no | yes `mine < landed` | silent, keeps list |
| P2 | `app/src/routes/FactsTeacher.tsx:465` | teacher | 5 s while open | tick skipped | nothing | no | **none** | `stale` shown |
| P3 | `app/src/practice/WhoFirst.tsx:91` | teacher | 5 s while open | tick skipped | nothing | no | `mine !== generation` (**strict**) | `stale` shown |
| P4 | `app/src/components/WorkPhotoViewer.tsx:92` | teacher | 9 min | **ignored** | nothing | no | `alive` only | "couldn't be refreshed" |
| P5 | `app/src/routes/FactsEntry.tsx:270` | **student** | 10 s, gives up at 10 min | tick skipped | nothing | no | **none** | **whole error card** |
| P6 | `viewer/src/blocks/PhotoHandoffPanel.tsx:231` | **student** | 3 s until arrived or 60 s grace | **ignored** | nothing | no | **none** | silent |

Not data polls (confirmed by reading): write retries (`useAutosave`, `retryLoop`, `saveQueue`, viewer `ports.ts`, `photoUploader`), the service-worker update check (`lib/swRegistration.ts:395`, an app-shell concern with its own 15-minute rule), clocks, debounces, toasts. `useLoad`'s `refreshOnReturn` is event-driven, not a loop. The dev playtest poll (`dev/mountPlaytest.tsx:117`) is left alone.

### Bugs a copy has that the others do not (each read in the code)

1. **P5 throws a student out of the waiting room on one blip.** `FactsEntry.tsx:249`: `if (!activeRef.current) setView({ kind: 'failed' })`. One failed 10 s tick swaps "This page checks again by itself" for "That did not load" (`role="alert"`) and stops the poll. A refresh failure is treated as a first-load failure. This is the only student-facing bug in C10.
2. **P3 freezes silently on a slow network.** Each tick does `++generation.current` (`WhoFirst.tsx:67`), and an answer only lands if `mine === generation.current` (`:70`). If every read takes over 5 s, every answer is outranked before it lands. The list never updates and `stale` is never set. HelpStrip's `mine < landed` rule does not have this problem.
3. **P2 can reopen a snapshot the teacher just closed.** `read()` sets data unconditionally (`FactsTeacher.tsx:443`). A tick that started before the close and lands after it writes `state: 'open'` back and restarts the poll until the next read.
4. **P6 polls forever when offline, and its count can go down.** The stop test runs only on a successful answer (`PhotoHandoffPanel.tsx:234–241`). It also keeps polling every 3 s in a hidden tab, and `setArrived(r.arrived)` takes no max.
5. **P4 leaves links expired after a laptop sleep.** Links live 10 min and are re-signed every 9 min, with no re-sign on return. A failed re-sign keeps URLs that die about a minute later. `Promise.all` throws away freshly signed URLs when only the `work_photo_states` read failed.
6. No poll prevents a second request while one is in flight. None backs off, and none listens for `online`.

### Proposal: `startPoll` (plain function) + `usePoll` (React hook)

The code lives in `viewer/src/lib/poll.ts`, exported as a new subpath `@activity/viewer/poll`. It sits in the viewer because P6 lives there and the viewer cannot import the app.

```ts
startPoll(read: (live: () => boolean) => Promise<void>, {
  everyMs: number,
  immediate?: boolean,        // default true
  stopAfterMs?: number,       // wall clock, checked every tick whatever the outcome (P5's 10 min, P6's grace)
  until?: () => boolean,      // e.g. P6 "all slots arrived"
}): { stop(): void; now(): void }
```

The rules are fixed, not options. That is the point of having one piece:

- **Never two requests at once.** A tick while a read is out is skipped, so answers land in the order they were asked. This fixes P2's pile-up and P3's freeze.
- **`now()`** starts a read at once and retires any read still out. `live()` turns false for the old one, so its result is dropped. P2's close and P1's `done()` call it, which fixes bug 3.
- **Hidden tab: no ticks.** On return, read at once if the last read is older than `everyMs`. This fixes P4 after sleep and P6 in a hidden tab. P1 gains a throttle it lacks.
- **`online`:** read at once.
- **Failure:** the loop never stops and never touches first-load state. The interval doubles after each failed read, up to 4× `everyMs`, and resets on success (decision 4). Error display stays with each caller: P1 and P6 stay silent, P2 and P3 show `stale`, P4 shows its line, and P5 keeps the waiting screen (bug 1 is fixed in its caller; see the slice).
- **`usePoll(read, opts, deps)`** is a ~15-line wrapper: start on mount, stop on unmount or when deps change.

### As built — slice 2 (2026-12-01)

- **`packages/viewer/src/poll/`:** `poll.ts` (`startPoll`, `POLL_BACKOFF_MAX = 4`, `POLL_HANG_READS = 4`), `usePoll.ts`, and `index.ts` behind the new subpath `@activity/viewer/poll`. It is a `setTimeout` chain, not an interval: the next read is scheduled when a read settles, so two reads never overlap. A watchdog ticks every `everyMs` while a read is out: it checks `until`/`stopAfterMs`, and it retires a read older than 4 × `everyMs` and asks again. The Fable review found that without it, a request held open by stalled Wi-Fi froze the waiting room and its 10-minute give-up, which the old interval did not. The last wait is cut to end at `stopAfterMs`, and the start counts as a read, so `immediate: false` holds against an early tab return. `startPoll` takes `immediate`, `stopAfterMs`, `until` and `onStop` (the `onStop` callback is new; P5 needs it to show "Press the button"). `usePoll` reads `read`, `until` and `onStop` through refs, so a re-render never restarts the loop.
- **P5 (`FactsEntry.tsx`):** `enter(recheck?)`. A failed re-check throws to the loop, which backs off, and leaves the waiting screen as it is. A re-check's answer lands only while `live()`. The 10-minute give-up is `stopAfterMs` + `onStop` (wall clock, as before).
- **P6 (`PhotoHandoffPanel.tsx`):** `until` holds both ends (every slot arrived; GRACE_MS after the code stopped, by the server's word or the clock) and runs on every tick. A failed status read counts as a failure. The countdown has its own effect. `close()`'s two last listens are unchanged.
- **Left open, on purpose:**
  - A waiting room whose re-checks ALL fail (for example a sign-in expired in another tab) now says "This page checks again by itself" for up to 10 minutes, where it used to show "That did not load" at the first failure. This follows decision 5. A line after N straight failures would be a new UX ruling; it is not built.
  - P6's `setArrived` still takes no max. With reads in order, the count can no longer go down out of order.
- **Guards (each mutation-tested red):** `viewer/tests/poll.test.ts` (14 rows: overlap, the hang watchdog, `now()`, backoff and reset, hidden and return, `immediate: false`, the `stopAfterMs` clamp, `until`, `stop`, `online`); a FactsEntry RTL row (a failed re-check keeps the room, and the next tick is 2 × `WAIT_POLL_MS` away); `e2e/student/facts-entry.e2e.ts` (a 503 re-check keeps the room, there is no re-check at 10 s, and the one at 20 s lets the student in; it went red with the backoff removed); `e2e/student/photo-handoff.e2e.ts` (offline after the code runs out: the asks stop once the grace period ends).

### As built — slice 3 (2026-12-01)

All six production data polls are now on the shared loop; only the dev playtest poll (`dev/mountPlaytest.tsx`) is left, by design.

- **P3 Who to see first (`practice/WhoFirst.tsx`):** `usePoll` while the list is open. The generation counter is gone, because closing the list stops the loop, which retires a read still out. Fixes the freeze for reads slower than the interval: an RTL row in `MixedPanel.test.tsx` makes every read take 6 s and asserts the list shows (red on the old code). Left as is: if EVERY read takes over 20 s (4 × the interval), the watchdog retires each one, and the list shows its last answer, or none, with no stale notice.
- **P2 Facts snapshot (`routes/FactsTeacher.tsx`):** only the screen's OWN reads (the first, Try again, Close's) take a number; a poll tick lands only if no own read started after it, so a tick can never outrank Close's read (the Fable review found a first version where it could, in the few milliseconds before React stopped the loop). The loop polls while open (`immediate: false`; the first read is the screen's own). Fixes the reopen: an RTL row in `FactsTeacher.test.tsx` lands a slow tick after Close and asserts the results screen stays (red on the old code).
- **P1 Help strip (`progress/HelpStrip.tsx`):** `usePoll` while the strip can matter; the read-number rule that keeps Done from being undone by an older poll is kept. Behaviour change: a failed read is retried at 2 × 15 s (backoff), and the return to the tab is now throttled to one read per 15 s. `askTeacher.test.tsx` now pins the backoff (no retry at 15 s, one at 30 s). A page opened in a background tab reads as soon as it is shown (a `poll.ts` fix from the same review: a loop started hidden with `immediate` owes its first read).
- **P4 work-photo links (`components/WorkPhotoViewer.tsx`):** a different shape on purpose. The loop checks every `RESIGN_CHECK_MS` (1 min) and re-signs only when the links are `RESIGN_MS` (now **8** min, was 9) old, stamped when the request LEAVES, or when the last try failed. So a failed re-sign is retried at minute 9, inside the links' 10 minutes. This read never rejects to the loop. The Fable review showed the loop's backoff would slow the checks themselves: after one failed re-sign the retry fell at minute 11, and a states read that kept failing stretched the checks to 4 minutes, so the links lapsed every cycle. URLs and states land separately (`allSettled`). "Couldn't be refreshed" speaks only of the links; a states read that failed alone is retried at the next check. Two `workPhotos.test.tsx` rows: a failed re-sign is retried before 10 minutes, and a failing states read does not delay the re-sign. Both are red with the throw-to-the-loop version, and the first is also red with `RESIGN_MS` back at 9.

### Why not `useLoad`

`useLoad` (`app/src/lib/useLoad.ts`) is teacher-only by ruling (decision 3 of [shared-data-loading.md](shared-data-loading.md)). It reports every failure to `client_errors`, which HelpStrip refuses on purpose (an offline afternoon would log every tick), and it cannot reach P5 or P6. An `everyMs` option on it would cover four of the six polls and leave the two student ones, which have the worst bugs, hand-rolled. The review's own reason for one poller is "one shape to convert at the realtime arc", and that only holds if all six share it. Alternative (b) in decision 3 records this option.

### Cost and guard

- **Bytes:** student shell **0**. `FactsEntry` is a lazy route, `PhotoHandoffPanel` a lazy chunk, and the teacher pages are not in the shell. Estimate ~0.35 KiB gz for `poll.ts` + `usePoll`, landing in each journey that imports it. The deleted hand-rolled loops roughly offset it, so the net on the facts, progress and responses journeys is about −0.1 to +0.2 KiB. Editor chunk: 0. Measured per slice; a journey that crosses its cap stops for the author.
- **Guards bound to rendered output:**
  - `student` lane, `facts-entry.e2e.ts`: fail one waiting-room re-check with a route stub; the waiting text stays and the next tick lets the student in.
  - `student` lane, `facts-teacher.e2e.ts` + `mixed-teacher.e2e.ts`: (i) a delayed read that lands after Close does not reopen the snapshot; (ii) with every read slower than the interval, the Who-first list still updates.
  - `student` lane, `photo-handoff.e2e.ts`: offline after the code expires → polling stops after the grace period (count the stubbed requests).
  - Unit rows for `poll.ts` with fake timers: overlap, `now()` retiring, hidden/return, backoff and its reset, `stopAfterMs` while failing.
  - Each mutation-tested once (put the old loop back, watch it go red).

---

## 3. (a) Dialogs — fix the Escape bugs, then one `<ModalDialog>` for the teacher modals

### What is there

| Group | Surfaces | Focus |
|---|---|---|
| A `useDialogFocus` (`app/src/lib/useDialogFocus.ts:16`) | ConfirmDialog, RepublishDialog, JoinBoard, MoveStudentDialog (`ClassRoster.tsx:251`), ShortcutsDialog | trap, document fallback, restore if the opener still exists. The same backdrop markup is copied 4× |
| B `focus-trap-react` | ImportMarkdownDialog, BlockInsertModal, ImageEditPopover, BlankEditPopover | library trap, our own Escape (`escapeDeactivates: false`, the StrictMode ruling in DECISIONS → paste-markdown) |
| C hand-rolled Tab loop | RemoveStudentDialog (`ClassRoster.tsx:406`), WorkPhotoViewer, GlossaryDialog (student) | three different loops |
| D no trap | DraftPreview, DefinitionEditDialog, FactsTeacher close-confirm (`:616`) | none |
| non-modal | ActivityConfigDrawer, TopicPanel, InsertMenu, DefinitionEditPopover, SectionBreak inline confirm, ReferencePanelTool (student), the calculator (student, graph-kit) | per surface |

Student path: only ConfirmDialog (sign-out on Home, lazy-loaded), GlossaryDialog, ReferencePanelTool and the calculator. None of them has the bugs below.

### Bugs (each read in the code)

1. **Escape inside a field throws away the whole definition draft.** `editor/components/DefinitionEditDialog.tsx:112` cancels on any Escape and does not check `defaultPrevented`. A math field inside it calls `preventDefault()` to leave the field (`nodeViews/useMathFieldEditing.ts:258`), and the event still reaches the dialog, which cancels.
2. **One Escape probably closes both the blank/image popover and the resources drawer.** `ActivityConfigDrawer.tsx:353` checks `defaultPrevented`, but the popovers call `preventDefault` from a *document* listener (`BlankEditPopover.tsx:363`, `ImageEditPopover.tsx:162`), which runs after React's handler on the portal's container. This follows from React's event order and has not been tested; the slice's first step is to reproduce it in the browser. The fix is on the drawer's side; the popovers' settled internals do not change.
3. **A backdrop misclick discards typed work.** `ImportMarkdownDialog.tsx:143` loses the pasted markdown. `DefinitionEditDialog.tsx:104` loses the definition, despite its own comment ("too much work to lose to a misclick").
4. **`aria-modal` with no trap:** DraftPreview (Tab walks into the editor behind it), DefinitionEditDialog (no initial focus either), FactsTeacher's close confirm (no trap, no Escape, focus drops to `body` on close).
5. **RemoveStudentDialog lacks the document fallback.** While busy its buttons are disabled, focus falls to `body`, and Escape and Tab stop working: the exact case `useDialogFocus.ts:8–9` was written for. Unlike its sibling, it also has no backdrop close.
6. **ImportMarkdownDialog's Escape does not stop propagation** (`:146`). Every other modal stops it.
7. **`useDialogFocus`'s two halves disagree.** The React path stops propagation but does not `preventDefault` (`:53`); the document fallback does the reverse (`:33`). Window listeners that do not check `defaultPrevented` (`progress/AnswerPanel.tsx:129`, `PublishStatus.tsx:119`) can fire too.
8. **Unguarded document Escape listeners close on any Escape.** `AddToClass.tsx:163` closes when Escape clears the Activities search. Others: `GridRowMenuHost:41`, `ColumnWidthPicker:64`, `CellHeightControl:54`.
9. No modal locks body scroll (see decision 8).

### One rule for Escape (written into the `useDialogFocus` header and DECISIONS on ruling)

**A handler that consumes Escape calls `preventDefault()`. A handler that closes something on Escape ignores an event whose `defaultPrevented` is already true, and stops propagation once it acts.** Bugs 1, 2, 6, 7 and 8 are all breaches of this one rule, so the fix slice is per site and needs no new component.

### As built — slice 4 (2026-12-01)

The Escape rule, site by site; no new component, one helper.

- **`lib/escape.ts` `escapeUsed(e)`.** The Fable review found that `defaultPrevented` alone is the wrong test inside an editor: ProseMirror calls `preventDefault` on EVERY Escape typed in its editable text, handled or not (prosemirror-view `captureKeyDown`, key code 27). The first version of this slice therefore made Escape typed in an editor do nothing to the dialog or menu around it. The `chromium` lane caught one case on its own (`strict-grid.e2e.ts`, "Escape closes the row grip menu"). `escapeUsed` treats an Escape as used when it was prevented and its target is NOT an editor's own editable text. A math field sits in a node view marked `contenteditable="false"`, so its `preventDefault` still counts. Every closer this slice touched uses it, except the drawer (below).
- **Bug 2, reproduced first in a real browser** (`e2e/escape-layers.e2e.ts`, `chromium` lane, `/dev/config-drawer`): with the reference panel's image popover open, one Escape closed the popover AND the drawer. Fix on the drawer side only (`ActivityConfigDrawer.tsx`; the popovers' settled internals are untouched): an Escape whose target is not in the drawer's own DOM belongs to that layer (portaled popovers), so the drawer ignores it. The drawer keeps its plain `defaultPrevented` check, so Escape typed in the reference or guide editor still does not close it, as before. The same portal guard went into `DefinitionEditDialog`, whose image popover had the same double close (not covered by a test).
- **Bug 1:** `DefinitionEditDialog` skips an Escape a math field used; Escape typed in the definition's text still cancels, as before.
- **Bug 3:** a backdrop click no longer discards work. `DefinitionEditDialog` stops cancelling from the backdrop after the first edit; `ImportMarkdownDialog` stops once anything is pasted. Cancel and Escape still close both.
- **Bug 6:** `ImportMarkdownDialog`'s Escape skips a used one, and stops and marks the one it acts on.
- **Bug 7:** both halves of `useDialogFocus` skip a used Escape, and both `preventDefault` + `stopPropagation` the one they act on. A document listener registered before the fallback has already run; that narrow case (a dialog over an open panel, with focus fallen to the page) is left.
- **Bug 8:** the four document-level Escape listeners (`AddToClass`, `GridRowMenuHost`, `ColumnWidthPicker`, `CellHeightControl`) skip a used Escape, and the Activities search box claims the Escape it uses to clear itself, so that Escape no longer closes an open "Add to a class" panel.
- **Guards, each red on the old file or the defaultPrevented-only version:** `escape-layers.e2e.ts` (bug 2); `escape.test.ts` (the helper, including the ProseMirror and math-field shapes); `DefinitionEditDialog.test.tsx` (a used Escape; Escape typed in the text with key code 27 still cancels; the backdrop after an edit); three `ImportMarkdownDialog.test.tsx` rows; two `ConfirmDialog.test.tsx` rows; an `AddToClass.test.tsx` row; plus the existing `strict-grid.e2e.ts` row-menu case.
- **Left, on purpose:** the drawer closes without claiming the Escape, so an open column-width or cell-height menu in its toolbar closes too (pre-existing, harmless since the drawer hides them); bugs 4 and 5 belong to slice 5's `<ModalDialog>`.

### Proposal: `<ModalDialog>` in `app/src/components/ModalDialog.tsx`

```tsx
<ModalDialog
  labelledBy="id" | label="…"
  onClose={fn}                // Escape, backdrop and close all go through it
  busy?={bool}                // blocks every close path while true (Confirm/Republish/Move today)
  dirty?={() => bool}         // backdrop asks first, or does nothing, when true (bug 3)
  initialFocus?="selector"
  role?="dialog" | "alertdialog"
  escape?={true}              // DraftPreview passes false, on purpose (:47)
  portal?={false}             // BlockInsertModal/DefinitionEditDialog pass true
>
```

It is the backdrop + panel markup the five group-A files copy now, plus `useDialogFocus` with the rule above. It moves the 9 teacher modals: group A's five, RemoveStudentDialog, WorkPhotoViewer, the FactsTeacher close-confirm and DefinitionEditDialog. DraftPreview gains a trap via `escape={false}`. *(Superseded by "As built — slice 5" below: 7 moved, DefinitionEditDialog, DraftPreview and WorkPhotoViewer handle focus their own way.)*

### As built — slice 5 (2026-12-01)

- **`components/ModalDialog.tsx`:** the backdrop + panel on `lib/useDialogFocus` and `lib/escape`. Props `onClose`, `busy`, `dirty`, `initialFocus`, `role`, `labelledBy`/`label`, `describedBy`, `backdrop` (false: the panel is the full-screen surface), `backdropClassName`, `className`, plus pass-through `data-*`. `portal` and `escape` from the proposal were dropped, because no caller needed them.
- **Moved onto it (7):** ConfirmDialog, RepublishDialog, JoinBoard (`backdrop={false}`), MoveStudentDialog, ShortcutsDialog, RemoveStudentDialog (its own trap lost Escape and Tab while both actions were disabled; it also now closes from the backdrop like its sibling, and focus moves to "Copy code" when a new code appears), and the Facts close-snapshot confirm (no trap, no Escape, no focus return before; Escape and the backdrop now keep it open, the safe default).
- **Re-derived out (P10), each handling focus its own way:**
  - **DefinitionEditDialog** hosts portaled image popovers; the shared document fallback would take their Tab and Escape. It gains initial focus on the dialog itself, and still has no Tab loop. Focusing the EDITOR was tried first; the Fable review showed it runs a transaction in which Tiptap's trailing node can append a paragraph, which marked an untouched definition as changed and switched off slice 4's backdrop cancel.
  - **DraftPreview** hosts a whole student page (math fields, the tools) that the shared Tab loop's focusable list does not see. It gains a `focusin` guard instead: focus that lands in the page behind (inside `#root`, outside the preview) goes back to Close; anything portaled under `<body>` is left alone.
  - **WorkPhotoViewer** already handles keys at the document level (the same design as the shared fallback) with arrow paging, under the photo-grading e2e. It took only the Escape rule.
- **Fixed from the Fable review:**
  - `useDialogFocus`: a disabled initial target no longer leaves focus on the page; it falls back to the first enabled control, then the panel.
  - RemoveStudentDialog: a backdrop misclick no longer dismisses the new-code screen (`dirty` while a new code shows).
  - ActivityResponses: its two confirms are now lazy, which took the journey from 39.6 KiB to 38.0 KiB (with the boundary below) under a 39.5 cap, with no cap raised. They are warmed when the queue arrives. If the chunk cannot load at the click (offline after a failed warm-up), `ConfirmChunkBoundary` cancels the action instead of letting the app's error boundary replace the page and lose an unsaved grade.
- **Left:** DraftPreview's focusin guard would also pull focus out of anything else mounted in `#root` while the preview is up. Nothing opens there today; a future one must portal to `<body>`.
- **Guards (each red with the old file or a mutation):** `__tests__/modalDialog.test.tsx` (focus in, Tab, Escape and focus back; the backdrop; busy; Escape with focus fallen to the page; dirty) and its **ratchet**: an `aria-modal` dialog anywhere in the app outside `ModalDialog.tsx` must be one of six named exceptions, each with its reason. A stale exception fails too, and it matches `aria-modal`, `="true"` and `={expr}`. Plus a FactsTeacher row (close confirm), a draftPreview row (the focusin guard), a DefinitionEditDialog row (focus on open; an untouched definition ending in math still cancels from the backdrop) and `ConfirmChunkBoundary.test.tsx`.

### NOT unified, and why

- **ImageEditPopover and BlankEditPopover:** settled design (one host, `flushAll()` on every close path). Out of bounds.
- **ImportMarkdownDialog and BlockInsertModal** stay on `focus-trap-react`. They work, and the StrictMode ruling (never `onDeactivate: onClose`) is tied to that library. They get only the Escape and backdrop fixes. Moving them saves no bytes, because the editor already ships the library for the popovers.
- **GlossaryDialog, ReferencePanelTool, the calculator:** student-facing and bespoke (anchored at ≥768 px, non-modal floating panels with their own geometry and z-order rules in DECISIONS → floating-panel conventions). None has a bug. Moving them would put bytes in the student path for no student-visible gain.
- **The drawers, menus and pickers** (non-modal): they follow only the Escape rule.

### Cost and guard

- **Bytes:** student shell **0** (ConfirmDialog is already lazy on Home). `ModalDialog` adds ~0.3 KiB gz over `useDialogFocus` and replaces four copies of the backdrop markup, so the net per journey is about +0.0 to +0.2 KiB (Activities, Classes, Responses, the facts teacher page). Editor chunk: about +0.1 KiB at most (ShortcutsDialog and DefinitionEditDialog move; the library stays). Measured per slice.
- **Guards bound to rendered output:**
  - `chromium` lane: math-field Escape inside the definition dialog keeps the dialog open with its text; one Escape in a blank popover inside the drawer leaves the drawer open; a backdrop click on a dirty import dialog keeps the text.
  - `student` lane, `facts-teacher.e2e.ts`: the close-confirm traps Tab and returns focus to Close.
  - `a11y` lane: the axe pass over the moved dialogs.
  - RTL rows in `__tests__/` for `ModalDialog`: busy blocks every close path, the document fallback, and focus restore when the opener is gone.
  - A ratchet in `__tests__/` that counts `aria-modal="true"` outside `ModalDialog.tsx` and the named exceptions, so a new hand-rolled modal goes red.
  - Each new behaviour mutation-tested once.

---

## 4. (c) Undo toasts — one `useUndoToast`, not one `useAction`

### What is there

| # | Site | Action | Window | Many at once | Pause on hover/focus | Undo failure |
|---|---|---|---|---|---|---|
| A | `app/src/routes/Activities.tsx:441` | delete activity | 7000 (`UNDO_MS`, in the component body) | stacks | no | `actionError` line |
| B | `app/src/routes/Classes.tsx:719` | delete class | 7000 (bare literal `:729`) | replaces | no | `actionError` line |
| C | `app/src/components/ClassActivitiesPanel.tsx:213` | unshare from class | 6000 (`UNDO_WINDOW_MS :42`) | stacks | **yes** | row turns `failed`, never expires |
| D | `app/src/components/AddToClass.tsx:216` | untick a class | 6000 (imports C's) | replaces | no | message, but **no catch** |
| E | `app/src/editor/components/BlockQuickBarHost.tsx:163` | delete a block | 8000 (`DELETE_TOAST_MS :59`) | replaces | no | n/a (local history) |

A–D commit at once, and Undo is a second RPC. E undoes from the editor's history. A and B also have Recently deleted as a 30-day safety net; C and D do not.

### Bugs (each read in the code)

1. **C's focus handoff (DR-14) is dead code.** `expireUndo(id, hadFocus)` is only ever called with `false` (`ClassActivitiesPanel.tsx:170`). After a successful Undo the row unmounts with focus inside it, so focus is lost.
2. **C announces each removal twice:** the sr-only live region and the `role="status"` row say the same sentence. **C's Undo has no in-flight guard**, so a double click sends two share RPCs. A failed row never leaves.
3. **D has no `catch`** in `add`, `remove` or `runUndo`: a rejected reload shows nothing and surfaces only as an unhandled rejection. **Closing the panel drops a live Undo** for a removal that already committed.
4. **B reports "Couldn't restore the class" when the restore worked but the reload after it failed.**
5. **A and B are one copied toast that has drifted:** A has ✕ and stacks, B has neither. Both sit at the same fixed position.

### Proposal

**`useUndoToast()` + `<UndoToasts>`** in `app/src/components/UndoToasts.tsx`, for A–D:

```ts
const undo = useUndoToast();
undo.offer({ id, message: 'Deleted “Ratios 2”', restore: () => restoreActivity(id), after?: () => reload() });
// <UndoToasts state={undo} focusAfter={ref} />
```

- **One window,** `UNDO_WINDOW_MS`, paused while the toast is hovered or holds focus (C's behaviour, now everywhere). Decision 9 picks the number.
- **Stacks** (A and C do; B and D silently drop the older offer).
- **Undo:** one press at a time. Failure leaves the row showing why, with ✕, and an expiry. A failed `after()` is reported as "restored, but the list didn't refresh", not as a failed restore (bug 4).
- **One announcement,** from the row itself.
- **Focus** goes to `focusAfter` when a focused toast leaves, which makes DR-14 work.
- **Hoisting:** AddToClass's toast moves to its host page, so closing the panel no longer drops it (bug 3).

### As built — slice 6 (2026-12-01)

Re-derived first (P10): the four copies were not four of the same toast. Activities and Classes float a toast; the class panel shows an inline row in its list (DR-5/DR-14); "Add to a class" showed a line inside its panel. So the shared piece is the BEHAVIOUR, in a hook, and the floating markup is one component. The panel keeps its own row.

- **`lib/useUndo.ts` `useUndo(focusAfter?)`:**
  - `UNDO_WINDOW_MS = 7000` (decision 9).
  - Offers stack; the same id replaces, and a restore still running for the replaced offer can no longer touch the new one (`seq`).
  - Hover and focus are tracked apart; either holds the window, and leaving re-arms a full one.
  - One undo at a time per row.
  - A failed undo shows the offer's `failedLabel`, keeps focus in the row (on its ✕), and still expires. It no longer waits on a blur some browsers never fire.
  - When a row that holds focus goes, focus goes to `focusAfter` without scrolling, if one is given.
  - Row ids are scoped per hook (`useId`), so two class cards never move each other's focus.
- **`components/UndoToasts.tsx`:** the floating stack (bottom-left), ONE `aria-live="polite"` region that is always on the page (a `role="status"` row inserted with its text is not reliably read), Undo as `aria-disabled` "Undoing…" while it runs (a `disabled` button would drop focus to the page), and ✕ on every row.
- **Activities:** deletes offer to the page's `useUndo()`, with no focus handoff (the search box is far up a long list; focusing it scrolled the page and caught keystrokes — Fable review). **"Add to a class"** no longer owns an undo: its removals go to the same page toasts through its `undo` prop, so closing the panel no longer throws away an undo for a removal that already happened. The toast names what was removed ("Removed 2 of “Integers” from 7B"), and ticking the class again clears it. The panel's "Restored to … ✓" line went with it; the toast leaving and the ticked box say it.
- **Classes:** deletes stack (a second delete used to drop the first one's Undo).
- **Class panel:** the inline row on the hook, announced once from the panel's existing live region (the row also used to be `role="status"` and said it a second time). The focus handoff to the Add select (DR-14) now runs; a double click sends one share; a failed row has ✕ and expires instead of staying for good. Its 6 s window became 7 s.
- **Changed on purpose:** an undo failure is now said in its row for the window, not in a page-level error line that stayed (Activities, Classes); the Classes failure no longer quotes the server's message.
- **Guards (each red with a mutation or the old file):**
  - `__tests__/useUndo.test.tsx`: the 7 s window; hover and focus hold; one restore for a double press, with focus to `focusAfter`; a failed undo keeps focus in the row and expires; stacking with one live region; a replaced offer survives the old restore.
  - Its name ratchet: the old copies' state and timer names may not return outside `lib/useUndo.ts`.
  - `AddToClass.test.tsx`: the undo is on the page and names what was removed; closing the panel keeps it; re-ticking clears it.
  - `ClassActivitiesPanel.test.tsx`: one announcement; a failed row's ✕.

### NOT unified, and why

- **E (editor block delete):** a different mechanism. It is local history, closes on the next edit, keeps focus in the editor with `onMouseDown preventDefault`, and needs no RPC or failure path. Forcing it into the list toast would lose all three.
- **`useAction()` for the 42 error / 41 busy states:** recommended **not** built. About 20 handlers share the exact shape, but they differ in what matters to each screen: copy (mapped vs raw), whether busy disables or only `aria-disabled`s, which flag is keyed by id, and whether success unmounts. No bug clusters in them. The one systematic gap is that no action failure reaches `client_errors` (`ClientErrorKind`, `lib/clientErrors.ts:29`, has no action kind). That is a reporting decision, not a hook. Decision 11 files it as a trigger; it is not built here.

### Cost and guard

- **Bytes:** teacher only; student shell **0**. ~0.6 KiB gz for the hook + component in a shared chunk, against the four copies it deletes (A's and B's toasts, C's timer map, D's slot). Net estimate about +0.1 to +0.3 KiB on the Activities (cap 50.5) and Classes (17.8) journeys; the editor chunk carries AddToClass, about +0.2 KiB. Measured per slice; a crossed cap stops for the author.
- **Guards bound to rendered output:**
  - RTL rows in `__tests__/UndoToasts.test.tsx`: hover pause; one announcement (count the live text); a double click sends one restore; a failed `after()` shows the "restored" copy; focus goes to `focusAfter`.
  - `student` lane, a new teacher case (no e2e covers any undo toast today): unshare → Undo → the row is back; delete an activity → Undo → it is back in the list.
  - A ratchet: no `setTimeout(… setUndo` outside `UndoToasts.tsx`.
  - Each mutation-tested once.

---

## 5. Migration order (one slice at a time; each Fable-reviewed, cold `pnpm verify` + its lanes)

| Slice | Content | Lanes | Shell |
|---|---|---|---|
| **1** ✔ | (d) `normalizePersisted`, delete the 18 guards, version-pin test, header rewrite (built 2026-12-01; server copies kept, no deploy) | viewer unit, `student`, `sw` | measured at verify |
| **2** ✔ | (b) `poll.ts` + `usePoll` + P5 (waiting-room fix) + P6 (built 2026-12-01) | `student` (facts-entry, photo-handoff) | 0 |
| **3** ✔ | (b) P2, P3, P1, P4 (built 2026-12-01) | `student` (facts-teacher, mixed-teacher, photo-grading) | 0 |
| **4** ✔ | (a) the Escape rule, per site: bugs 1, 2, 3, 6, 7, 8 (no new component; built 2026-12-01) | `chromium`, `student` | 0 |
| **5** ✔ | (a) `<ModalDialog>` + move 7 teacher modals (2 re-derived out) + `aria-modal` ratchet (built 2026-12-01) | `chromium`, `student`, `a11y` | 0 |
| **6** ✔ | (c) `useUndo` + `UndoToasts` for A–D (built 2026-12-01; the class panel keeps its inline row) | `chromium`, `student` | 0 |

Slices 1 and 2 are the two with student-visible effect. Slice 1 changes the shell; as built it needs no deploy (the server copies stay). No slice needs a migration or a touch-device check.

## 6. Decisions for the author

**RULED 2026-12-01: "Yes, all twelve"** (the author, relayed verbatim by the coordinating session). Each item below was ruled as its bold recommendation: 3 (a), 8 no for now, 9 (a) 7 s, 11 no; items 8 and 11 are filed in TODOS → "Review C10".

1. **(d) Build slice 1?** Normalise saved viewer state once at hydrate, delete the 18 guards. **Yes.**
2. **(d) Migrations:** no migrate chain now; instead a test that refuses a version bump without a migration that keeps old blobs' answers. **Yes** (vs. building a chain with no caller).
3. **(b) One poller:** (a) `startPoll` in the viewer, used by all six polls, teacher and student; or (b) an `everyMs` option on `useLoad` for the four teacher polls, student polls left hand-rolled. **(a).**
4. **(b) Back off after failed polls** (double the interval up to 4×, reset on success). **Yes.**
5. **(b) Facts waiting room:** a failed re-check keeps the waiting screen and tries again, instead of showing "That did not load". **Yes.**
6. **(a) Escape and backdrop fixes** as their own slice, under the one Escape rule in §3. **Yes.**
7. **(a) `<ModalDialog>`** for the 9 teacher modals, leaving the focus-trap-react dialogs and popovers, the student glossary, reference panel and calculator as they are. **Yes.**
8. **(a) Body scroll lock** on modals: **No for now.** On a no, it is filed in TODOS with the trigger "a teacher reports the page scrolling behind a dialog". It also needs an iPad check, which waits until the author has a device again.
9. **(c) One undo window** for the four list toasts, paused on hover and focus: (a) 7 s (Activities and Classes today); or (b) 6 s (class panels today). **(a) 7 s.** The editor's 8 s block-delete toast stays as it is.
10. **(c) Build `useUndoToast`** for the four list surfaces (stacking, one announcement, focus after, the AddToClass toast hoisted to its page). **Yes.**
11. **(c) `useAction()`:** **No, leave as is.** Action failures reaching `client_errors` (no action kind exists) would be filed in TODOS with the trigger "the first teacher-reported failed action we could not see".
12. **Order:** slices 1 → 6 as in §5, slices 1 and 2 before the first February class. **Yes** (or name a different order or a stopping point).
