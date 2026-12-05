import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Plus } from 'lucide-react';
import {
    useEditor,
    EditorContent,
    type Editor as TiptapEditor,
    type JSONContent,
} from '@tiptap/react';
import { TextSelection, Selection } from '@tiptap/pm/state';
import { GapCursor } from '@tiptap/pm/gapcursor';
import type { Typography } from '@activity/schema';
import { fontFamilyValue } from '@activity/schema';
import { ensureActivityFontLoaded } from '../lib/fonts';
import DragHandle from '@tiptap/extension-drag-handle-react';
import Toolbar from './Toolbar';
import './editor.css';
import 'mathlive';
import { buildEditorExtensions } from './editorExtensions';
import type { VideoStorage } from './extensions/Video';
import type { SectionBreakStorage } from './extensions/SectionBreak';
import type { ClipMeta } from '../lib/videoPlacement';
import { armSettle } from './extensions/SettleMotion';
import { columnsNestedDragOptions } from './dragHandleNested';
import BlockInsertModal from './components/BlockInsertModal';
import StartHere from './components/StartHere';
import { slashMenuItems, type SlashMenuItem } from './slashMenuItems';
import {
    isEmptyStackDoc,
    emptySeedCleanupRange,
    stackDocJSON,
} from './strictGrid';
import BlankPopoverHost from './components/BlankPopoverHost';
import TableToolbarHost from './components/TableToolbarHost';
import ImagePopoverHost from './components/ImagePopoverHost';
import DefinitionPopoverHost from './components/DefinitionPopoverHost';
import BlockCommandBarHost from './components/BlockCommandBarHost';
import BlockQuickBarHost from './components/BlockQuickBarHost';
import GridRowMenuHost from './components/GridRowMenuHost';
import { FieldFocusContext } from './components/fieldFocus';
import { imageFilesIn, pastedImageFiles, placeImages, type ImageDropStatus } from './imagePasteDrop';
import { uploadImage } from '../lib/uploadImage';
import { ImageUploadContext } from './components/imageUpload';
import { UploadProgress } from './components/UploadProgress';

// Loaded on first use, in the handler rather than React.lazy (the
// ActivityEditor import dialog's reason: a lazy() rejection after a deploy
// would blank the editor with no error boundary; a handler shows a message).
type FindBarComponent = typeof import('./components/FindReplaceBar').default;
type ShortcutsComponent = typeof import('./components/ShortcutsDialog').default;
const loadFindBar = () => import('./components/FindReplaceBar').then((m) => m.default);
const loadShortcuts = () => import('./components/ShortcutsDialog').then((m) => m.default);
const TOOL_LOAD_FAILED = 'Couldn’t open it. Refresh the page and try again.';
const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

interface EditorProps {
    initialContent: JSONContent;
    onUpdate?: (json: JSONContent) => void;
    // Activity-wide default a columns block's gridLines:'inherit' resolves to
    // (meta.print.gridLines). Fixed at editor mount — Tiptap configures
    // extensions once, so changing the activity default takes effect on reload;
    // the published output is always authoritative. Defaults to false (the
    // playground passes nothing).
    gridLinesDefault?: boolean;
    // Activity being edited — forwarded to the image popover's Upload tab; it
    // becomes the first segment of the Storage key, which 0019's INSERT policy
    // authorizes against. Undefined in the playground, where uploads are
    // disabled (URL paste only).
    activityId?: string;
    // Surfaces the live editor instance to the parent (null until mounted) so
    // activity-level header actions — e.g. markdown import — can drive editor
    // commands. The editor itself stays the owner of the useEditor instance.
    onEditorReady?: (editor: TiptapEditor | null) => void;
    // Activity-wide typography (meta.typography) — applied LIVE to the canvas
    // via the same --activity-font-* vars the published page uses (editor.css
    // reads them on .ProseMirror), with the family itself loaded through the
    // app-side fontsource path (lib/fonts.ts) so authoring is WYSIWYG without
    // an R2 round trip. Undefined = the default look (playground, old docs).
    typography?: Typography;
    // The activity's type and submission mode, for the video card: a quiz, exam
    // or locked activity can't have a clip (lib/videoPlacement.ts). Live — the
    // card re-checks when it changes. Undefined in the playground.
    videoMeta?: ClipMeta;
    // The activity is a Bank copy: the section break's DoL panel shows a
    // copy's skills read-only and words the pass note for it. Undefined = not a copy.
    isBankCopy?: boolean;
    // The activity's seeded variable names: the DoL panel flags one used
    // inside the DoL, where it gets no value (DL-4).
    seedNames?: readonly string[];
    // The activity's `sample` variables with their ranges: the data plot's
    // Data choice lists them and widens the axis to fit (GUI sweep item 7).
    seedSamples?: readonly { name: string; min: number; max: number }[];
}

// Place the insert cursor exactly at a block seam for the insert-zone path.
// `setTextSelection` forces a TextSelection, which snaps FORWARD past a leaf
// atom (image/graph/matching) — so a `before` zone above an atom would land the
// new block BELOW it. A zone position always sits at a block boundary inside a
// column ($pos.parent is the column, not a textblock), where a GapCursor sits
// EXACTLY at the seam, so inserting there lands precisely at `pos` regardless of
// whether the neighbouring block is an atom. The TextSelection branch is a
// safety fallback for any reused non-boundary position (bias picks the side).
function placeInsertCursor(
    editor: TiptapEditor,
    pos: number,
    bias: 1 | -1,
): void {
    editor.commands.command(({ tr, dispatch }) => {
        const clamped = Math.min(Math.max(pos, 0), tr.doc.content.size);
        const $pos = tr.doc.resolve(clamped);
        const selection: Selection = $pos.parent.isTextblock
            ? TextSelection.near($pos, bias)
            : new GapCursor($pos);
        if (dispatch) dispatch(tr.setSelection(selection).scrollIntoView());
        return true;
    });
    editor.commands.focus();
}

export default function Editor({
    initialContent,
    onUpdate,
    gridLinesDefault = false,
    activityId,
    onEditorReady,
    typography,
    videoMeta,
    isBankCopy = false,
    seedNames,
    seedSamples,
}: EditorProps) {
    // Force re-render on every editor transaction. Tiptap React's built-in
    // re-render hook misses pure storedMarks transactions (e.g., toggling a
    // mark on an empty cursor), so toolbar active states would lag behind
    // editor state without this nudge.
    const [, forceTick] = useState(0);
    // E-1 (ui-review-group-e.md): paste or drop an image. The handlers live in
    // editorProps (fixed at mount), so they read the activity through a ref.
    const activityIdRef = useRef(activityId);
    activityIdRef.current = activityId;
    // Find and replace + the shortcuts list (2026-11-15), each loaded on first use.
    const [FindBar, setFindBar] = useState<FindBarComponent | null>(null);
    const [findOpen, setFindOpen] = useState(false);
    const [Shortcuts, setShortcuts] = useState<ShortcutsComponent | null>(null);
    const [shortcutsOpen, setShortcutsOpen] = useState(false);
    const [toolError, setToolError] = useState<string | null>(null);
    const openFind = () => {
        setToolError(null);
        // Already open: keep what is typed, just go back to the Find box.
        const box = document.querySelector<HTMLInputElement>('[data-find-input]');
        if (findOpen && box) {
            box.focus();
            box.select();
            return;
        }
        loadFindBar()
            .then((C) => {
                setFindBar(() => C);
                setFindOpen(true);
            })
            .catch(() => setToolError(TOOL_LOAD_FAILED));
    };
    const openShortcuts = () => {
        setToolError(null);
        loadShortcuts()
            .then((C) => {
                setShortcuts(() => C);
                setShortcutsOpen(true);
            })
            .catch(() => setToolError(TOOL_LOAD_FAILED));
    };
    // The uploader the figure slots use (ImageUploadContext); null until saved.
    const imageUploader = useCallback(
        (file: File, onProgress?: (fraction: number) => void) => {
            const id = activityIdRef.current;
            if (!id) return Promise.reject(new Error('Images can be added once the activity is saved.'));
            return uploadImage(id, file, onProgress);
        },
        [],
    );
    const [imageStatus, setImageStatus] = useState<ImageDropStatus>(null);
    const takeImages = (view: import('@tiptap/pm/view').EditorView, files: File[], at: number | null): boolean => {
        if (files.length === 0) return false;
        const id = activityIdRef.current;
        if (!id) {
            setImageStatus({ kind: 'error', message: 'Images can be added once the activity is saved.' });
            return true;
        }
        void placeImages(view, files, at, {
            upload: (file, onProgress) => uploadImage(id, file, onProgress),
            status: setImageStatus,
        });
        return true;
    };
    const editor = useEditor({
        editorProps: {
            handlePaste: (view, event) => {
                // Only a paste that is JUST an image (see imagePasteDrop.ts):
                // Office's text-plus-picture pastes stay text.
                const files = pastedImageFiles(event.clipboardData);
                if (files.length === 0) return false;
                event.preventDefault();
                return takeImages(view, files, null);
            },
            handleDrop: (view, event, _slice, moved) => {
                if (moved) return false;
                const files = imageFilesIn(event.dataTransfer);
                if (files.length === 0) return false;
                event.preventDefault();
                const at = view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos ?? null;
                return takeImages(view, files, at);
            },
        },
        // The extension list lives in editorExtensions.ts so tests can build
        // the real ProseMirror schema (blockTypeGuards.test.ts).
        extensions: buildEditorExtensions({ gridLinesDefault }),
        content: initialContent,
        onCreate: ({ editor }) => {
            onUpdate?.(editor.getJSON());
        },
        onUpdate: ({ editor }) => {
            onUpdate?.(editor.getJSON());
        },
        onTransaction: () => {
            forceTick((t) => t + 1);
        },
    });

    // Canvas wrapper — the insert-line overlay is positioned against it, so it
    // needs a ref and `position: relative`.
    const canvasRef = useRef<HTMLDivElement>(null);

    // ------------------------------------------------------------------------
    // Focused nested field (FieldFocusContext). The rich sub-fields (choice
    // text, feedback, solutions, hints …) are nested Tiptap instances; while
    // one has focus the top toolbar routes its mark/math buttons there instead
    // of the main editor. Cleared only by the same field's blur/unmount, so a
    // blur racing the next field's focus can't null the fresh value.
    // ------------------------------------------------------------------------
    const [fieldEditor, setFieldEditor] = useState<TiptapEditor | null>(null);
    const reportFieldFocus = useCallback(
        (field: TiptapEditor, focused: boolean) => {
            setFieldEditor((prev) =>
                focused ? field : prev === field ? null : prev,
            );
        },
        [],
    );
    // The toolbar's active states must track the FIELD's transactions too
    // (stored marks on a collapsed cursor) — same nudge the main editor needs.
    useEffect(() => {
        if (!fieldEditor) return;
        const tick = () => forceTick((t) => t + 1);
        fieldEditor.on('transaction', tick);
        return () => {
            fieldEditor.off('transaction', tick);
        };
    }, [fieldEditor]);

    // The open "Add a block" window: the doc position a pick lands at, plus an
    // optional rail category to open on (the "A question" starter lands on
    // Blanks). null = closed.
    const [insertReq, setInsertReq] = useState<{
        pos: number;
        category?: string;
        // Set on the insert-zone path: which way to bias the insert anchor at a
        // seam (`1` = a `before` zone, insert above the block at pos; `-1` = an
        // `append` zone, insert at the end of the column). Absent on the end
        // square / starter path, which keeps the old text-snap behaviour.
        seamBias?: 1 | -1;
    } | null>(null);

    // The top-level (or column-cell) block the hover gutter currently targets,
    // reported by the DragHandle's onNodeChange as the cursor moves between
    // blocks. Feeds the grip (drag) and the quick-bar (BlockQuickBarHost). null
    // when the pointer is off any block. (Inserting a block is now the
    // persistent InsertZones strips, not a hover affordance.)
    const [gutterPos, setGutterPos] = useState<number | null>(null);

    // Insert a block at `pos`; if the doc was just the initial empty paragraph,
    // drop that leftover empty line so a fresh activity starts clean. `seamBias`
    // (insert-zone path only) anchors the insert exactly at a block seam instead
    // of snapping to the nearest text — see placeInsertCursor.
    const runInsert = (pos: number, item: SlashMenuItem, seamBias?: 1 | -1) => {
        if (!editor) return;
        const before = editor.state.doc;
        const wasEmpty = isEmptyStackDoc(before);
        if (seamBias === undefined) {
            // End square / starters: snap into the nearest valid text position
            // (inside a column) even when pos is a doc-level boundary.
            editor.commands.setTextSelection(Math.min(pos, before.content.size));
        } else {
            placeInsertCursor(editor, pos, seamBias);
        }
        // Settle the placed block (covers the Add-a-block window AND the
        // Start-here starters — both funnel through here). Armed, not tagged:
        // the item's command builds its own chain. 'Text' items are style
        // transforms, not placements — no settle (TextStylePicker parity).
        if (item.group !== 'Text') armSettle('insert');
        item.command({ editor });
        if (wasEmpty) {
            // Drop the leftover empty seed (a whole empty stack row when a new
            // row was inserted, or the leading empty paragraph inside the seed
            // column) so a fresh activity doesn't open with a blank line.
            const range = emptySeedCleanupRange(editor.state.doc);
            if (range) editor.chain().deleteRange(range).run();
        }
        setInsertReq(null);
    };

    // ------------------------------------------------------------------------
    // First-run "Start here" (slice-6 stage 5). Shows while the doc is still
    // the single empty paragraph AND it has never held real content this
    // session (a latch, not a stored flag — author-ruled: an empty doc IS the
    // first-run moment, so reopening a still-empty activity shows it again,
    // but deleting everything mid-session does not bring it back).
    // ------------------------------------------------------------------------
    const docEmpty = editor ? isEmptyStackDoc(editor.state.doc) : false;
    const hadContentRef = useRef(false);
    // Monotonic latch; safe to set during render (idempotent), and the
    // onTransaction forceTick guarantees a render per doc change.
    if (editor && !docEmpty) hadContentRef.current = true;
    const showStartHere = editor !== null && docEmpty && !hadContentRef.current;

    // Starter 1: heading + paragraph replace the empty doc, caret in the
    // heading — typing the worksheet title is the immediate next act.
    const startTitleInstructions = () => {
        if (!editor) return;
        // Replace the empty doc with a heading + paragraph in one stack row; the
        // caret lands in the heading (text at pos 3: into row +1, column +1,
        // heading +1). setContent replacing the empty seed leaves no blank line.
        editor
            .chain()
            .setContent(
                stackDocJSON(
                    { type: 'heading', attrs: { level: 1 } },
                    { type: 'paragraph' },
                ),
            )
            .setTextSelection(3)
            .focus()
            .run();
    };

    // Starter 2: open the picker on the question bread-and-butter (Blanks);
    // runInsert's empty-doc cleanup drops the leftover paragraph on pick.
    const startQuestion = () => {
        if (!editor) return;
        setInsertReq({
            pos: editor.state.doc.content.size,
            category: 'Blanks',
        });
    };

    // Starter 3: the 2-columns catalogue entry (single source of truth for
    // what "insert 2 columns" means; existence pinned by a unit test).
    const startColumns = () => {
        if (!editor) return;
        const item = slashMenuItems.find((i) => i.title === '2 columns');
        if (item) runInsert(editor.state.doc.content.size, item);
    };

    // Wire the persistent insert-zone strips (InsertZones extension) back into
    // React: a strip click opens the block picker at that seam. The extension
    // reads this off storage at click time, so a fresh setInsertReq closure is
    // always used (no stale capture). before → bias +1, append → bias -1.
    useEffect(() => {
        if (!editor) return;
        const storage = (
            editor.storage as {
                insertZones?: {
                    onZoneClick:
                        | ((pos: number, kind: 'before' | 'append') => void)
                        | null;
                };
            }
        ).insertZones;
        if (!storage) return;
        storage.onZoneClick = (pos, kind) =>
            setInsertReq({ pos, seamBias: kind === 'append' ? -1 : 1 });
        return () => {
            storage.onZoneClick = null;
        };
    }, [editor]);

    // Dev-only escape hatch: expose the live editor so scripted browser
    // checks (and quick console experiments) can set content / inspect state.
    // Stripped from production builds by the DEV guard.
    useEffect(() => {
        if (import.meta.env.DEV) {
            (window as unknown as { __tiptapEditor?: unknown }).__tiptapEditor =
                editor;
        }
    }, [editor]);

    // Load the selected activity font into the app when it changes (no-op for
    // 'default'/undefined; idempotent per family). The vars below apply
    // immediately either way — font-display swap semantics via the fallback
    // stack until the file lands.
    // The video card reads the activity's type and submission mode from here
    // (a NodeView has no other route to the activity's settings), and re-checks
    // when they change, since a settings change is not an editor transaction.
    const videoType = videoMeta?.activityType;
    const videoMode = videoMeta?.submissionMode;
    useEffect(() => {
        const storage = (editor?.storage as { video?: VideoStorage } | undefined)?.video;
        if (!storage) return;
        storage.meta = { activityType: videoType, submissionMode: videoMode };
        storage.listeners.forEach((recheck) => recheck());
    }, [editor, videoType, videoMode]);

    useEffect(() => {
        const storage = (editor?.storage as { sectionBreak?: SectionBreakStorage } | undefined)?.sectionBreak;
        if (!storage) return;
        storage.isCopy = isBankCopy;
        storage.seedNames = [...(seedNames ?? [])];
        storage.seedSamples = [...(seedSamples ?? [])];
        storage.listeners.forEach((rerender) => rerender());
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [editor, isBankCopy, (seedNames ?? []).join('\u0000'), JSON.stringify(seedSamples ?? [])]);

    useEffect(() => {
        if (typography) void ensureActivityFontLoaded(typography.font);
    }, [typography?.font]); // eslint-disable-line react-hooks/exhaustive-deps

    // The canvas half of the WYSIWYG contract: the same CSS vars the published
    // page sets on :root, scoped to this editor card. editor.css consumes them
    // on .ProseMirror (family + base size; headings there are em-relative like
    // the published blocks, so they scale identically).
    const typographyVars: CSSProperties | undefined = typography
        ? ({
              '--activity-font-family':
                  fontFamilyValue(typography.font) ?? undefined,
              '--activity-font-size': `${typography.fontSize}px`,
          } as CSSProperties)
        : undefined;

    // Hand the live instance up to the parent's header actions (e.g. the
    // markdown-import button gates on it). Only ever report a NON-NULL editor and
    // never null it on cleanup: that guarantees once the editor exists the parent
    // stays enabled, with no window — under StrictMode the dev double-mount, and
    // on a keyed remount, the intermediate cleanup would otherwise null the
    // parent's lifted ref and leave header actions stuck disabled. The parent
    // unmounts as a whole when navigating away, so a stale ref here is harmless.
    useEffect(() => {
        if (editor) onEditorReady?.(editor);
    }, [editor, onEditorReady]);

    return (
        // No overflow-hidden here: it would establish this card as the
        // toolbar's containing scroll box and silently disable its
        // position:sticky against the window scroll. Corner rounding is
        // handled per-edge instead (toolbar rounds its own top corners).
        // FieldFocusContext reaches the NodeViews through EditorContent's
        // React portals, so nested fields anywhere in the doc report here.
        <FieldFocusContext.Provider value={reportFieldFocus}>
        <ImageUploadContext.Provider value={activityId ? imageUploader : null}>
        <div
            className="rounded-lg border border-line bg-canvas shadow-sm"
            style={typographyVars}
            // ⌘F and ⌘/ (2026-11-15). Capture phase: nested fields stop their
            // keydowns from bubbling, and these must work inside them too.
            onKeyDownCapture={(e) => {
                // ⌘ on a Mac (Ctrl+F there is "cursor forward"), Ctrl elsewhere.
                const mod = IS_MAC ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey;
                if (!mod || e.altKey) return;
                // Not from inside a dialog or popover (portals bubble here too).
                if ((e.target as Element | null)?.closest?.('[role="dialog"], [role="alertdialog"], [aria-modal="true"]')) return;
                const key = e.key.toLowerCase();
                if (key === 'f' && !e.shiftKey) {
                    e.preventDefault();
                    openFind();
                } else if (key === '/' || e.key === '?') {
                    e.preventDefault();
                    openShortcuts();
                }
            }}
        >
            <Toolbar editor={editor} fieldEditor={fieldEditor} onFind={openFind} onShortcuts={openShortcuts} />
            {toolError && (
                <p className="px-3 pt-2 text-xs text-danger" role="alert">
                    {toolError}
                </p>
            )}
            {shortcutsOpen && Shortcuts && <Shortcuts onClose={() => setShortcutsOpen(false)} />}
            <div
                ref={canvasRef}
                className={`relative p-6${
                    // First-run only: gently emphasize the "/" hint + end
                    // square (the other doors into adding a block).
                    showStartHere ? ' editor-first-run' : ''
                }`}
            >
                {/* The hover gutter cluster: the drag grip + an insert "+".
                    The DragHandle floats this to the left of the block under the
                    cursor and reports that block's pos via onNodeChange, which
                    the "+" uses to insert above it. The persistent quiet rest
                    dot is a CSS ::before on each block (editor.css); it hides
                    while this cluster is shown. */}
                <DragHandle
                    editor={editor}
                    nested={columnsNestedDragOptions}
                    onNodeChange={({ node, pos }) =>
                        setGutterPos(node ? pos : null)
                    }
                >
                    {/* The grip alone lives in the DragHandle now (top-left,
                        the drag trigger). Inserting a block is the persistent
                        InsertZones strips in the content, not a gutter "+". */}
                    <div className="block-gutter-cluster">
                        <button
                            type="button"
                            className="drag-handle-button"
                            tabIndex={-1}
                            aria-label="Drag to reorder block"
                            title="Drag to reorder"
                            // Drag-only. Selecting a block is the quick-bar's ⋮
                            // (BlockQuickBarHost) — a reliable one-click path that
                            // avoids the drag handle's two-click select bug.
                        >
                            <svg
                                width="12"
                                height="20"
                                viewBox="0 0 12 20"
                                fill="currentColor"
                                aria-hidden="true"
                            >
                                <circle cx="3" cy="4" r="1.5" />
                                <circle cx="9" cy="4" r="1.5" />
                                <circle cx="3" cy="10" r="1.5" />
                                <circle cx="9" cy="10" r="1.5" />
                                <circle cx="3" cy="16" r="1.5" />
                                <circle cx="9" cy="16" r="1.5" />
                            </svg>
                        </button>
                    </div>
                </DragHandle>
                {findOpen && FindBar && <FindBar editor={editor} onClose={() => setFindOpen(false)} />}
                <EditorContent editor={editor} />
                {/* First-run "Start here" — one-tap starters on a brand-new
                    empty activity (doc-empty + session latch, above). */}
                {showStartHere ? (
                    <StartHere
                        onTitleInstructions={startTitleInstructions}
                        onQuestion={startQuestion}
                        onColumns={startColumns}
                    />
                ) : null}
                {/* Persistent "add block" square at the end of the document —
                    always present, including alongside the first-run starters.
                    Appends at the very end. */}
                <button
                    type="button"
                    className="block-insert-end"
                    aria-label="Add a block"
                    title="Add a block"
                    onClick={() =>
                        editor &&
                        setInsertReq({ pos: editor.state.doc.content.size })
                    }
                >
                    <Plus size={16} aria-hidden="true" />
                </button>
                {editor && insertReq !== null ? (
                    <BlockInsertModal
                        editor={editor}
                        insertPos={insertReq.pos}
                        initialCategory={insertReq.category}
                        onInsert={(item) =>
                            runInsert(insertReq.pos, item, insertReq.seamBias)
                        }
                        onClose={() => setInsertReq(null)}
                    />
                ) : null}
                {/*
                  BlankPopoverHost sits as a sibling of EditorContent. It
                  watches the editor's selection and shows a popover when a
                  blank node is currently selected. Single instance — no
                  per-chip mounting. The popover itself portals to
                  document.body for stacking-context independence.
                */}
                <BlankPopoverHost editor={editor} />
                {/* Rows, columns and alignment for the table the caret is in. */}
                <TableToolbarHost editor={editor} />
                {/*
                  ImagePopoverHost — sibling host watching the selection for a
                  node-selected image block, showing the anchored edit popover.
                  Single instance, same pattern as BlankPopoverHost.
                */}
                <ImagePopoverHost editor={editor} activityId={activityId} />
                {/*
                  DefinitionPopoverHost — sibling host watching the selection
                  for the inline `definition` mark, showing the anchored edit
                  popover. Single instance, same pattern as the hosts above
                  (mark-based rather than node-based).
                */}
                <DefinitionPopoverHost editor={editor} activityId={activityId} />
                {/*
                  BlockCommandBarHost — slice-6 stage-0 spine. Single root host
                  watching the selection; when a block whose type has a control
                  descriptor is NodeSelected, renders the docked command bar
                  anchored to that block (canvas-relative, non-floating). Same
                  single-host discipline as the popover hosts above.
                */}
                <BlockCommandBarHost editor={editor} canvasRef={canvasRef} />
                {/*
                  BlockQuickBarHost — the always-discoverable mini control
                  ([Delete][More]) shown top-right of a block on hover OR while
                  the caret is in it. More (⋮) selects → the full command bar
                  takes over. Hides while a block is node-selected. Fixes the
                  discoverability gap dogfooding surfaced (select was grip/Esc
                  only). Fed the hovered block from the gutter DragHandle.
                */}
                {/* E-1: a pasted/dropped image's upload, and why one failed. */}
                {imageStatus && (
                    <div className="block-deleted-toast" role={imageStatus.kind === 'error' ? 'alert' : 'status'} data-image-upload-status>
                        <span>
                            {imageStatus.kind === 'uploading'
                                ? 'Uploading image…'
                                : `Couldn’t add the image: ${imageStatus.message}`}
                        </span>
                        {imageStatus.kind === 'uploading' && (
                            <UploadProgress fraction={imageStatus.fraction} className="" />
                        )}
                        {imageStatus.kind === 'error' && (
                            <button type="button" className="block-deleted-toast__undo" onClick={() => setImageStatus(null)}>
                                Dismiss
                            </button>
                        )}
                    </div>
                )}
                <BlockQuickBarHost
                    editor={editor}
                    canvasRef={canvasRef}
                    hoveredPos={gutterPos}
                />
                {/*
                  The "insert a block" affordance is now the persistent
                  InsertZones strips (a widget-decoration layer inside the
                  editor content, wired via storage.onZoneClick above) — they
                  superseded the old hover "+" host. gutterPos still feeds the
                  drag grip + quick-bar.
                */}
                {/*
                  GridRowMenuHost — the multi-col row grip's click-menu (Merge to
                  one column / Add row below). Body-portaled, opened by a plain
                  click on the grip (drag still drags). Reuses dissolveRow /
                  addRowBelow; the toolbar keeps the keyboard-accessible pair.
                */}
                <GridRowMenuHost editor={editor} />
            </div>
        </div>
        </ImageUploadContext.Provider>
        </FieldFocusContext.Provider>
    );
}
