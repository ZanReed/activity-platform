// =============================================================================
// ActivityEditor.tsx — the /activity/:id route
// -----------------------------------------------------------------------------
// Loads an activity's draft (or its published version if no draft exists),
// displays it in the editor, autosaves changes (title + body) back to Supabase,
// and provides a Publish action that snapshots the current draft as an
// immutable activity version students open at the viewer URL (/a/:id).
//
// Load priority on mount: prefer draft_content (a pending edit-in-progress) →
// then current_version_id's content (post-publish, no edits yet) → then a
// fresh empty doc (brand-new activity, shouldn't happen via Activities.tsx
// flow which always inserts a draft, but defensive). This is the fix for
// the "publish clears your editor" bug: the publish RPC clears draft_content
// on success, so after a publish there's a window (until the next edit) where
// draft is null. Before this fix, the editor showed an empty document during
// that window; now it shows the just-published version as the starting point
// for the next revision.
// =============================================================================

void import('../lib/clientErrors'); // the teacher-only error log, loaded beside the page (review C5 slice 4)
import type { Json } from '@activity/db-types';
import { useSession } from '../lib/SessionContext';
import { usePhotoPilot } from '../lib/photoPilot';
import {
    Suspense,
    lazy,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { FileText, ClipboardPaste, Globe, Eye } from 'lucide-react';
import type { Editor as TiptapEditor, JSONContent } from '@tiptap/react';
import {
    ActivityDocument,
    createEmptyDocument,
    parseStoredDocument,
    type ActivityMeta,
    type ReferencePanel,
    type CalculatorTool,
} from '@activity/schema';
import { supabase } from '../lib/supabase';
import {
    reloadOnceForStaleBuild,
    clearStaleBuildGuard,
} from '../lib/swRegistration';
import {
    activityToTiptap,
    tiptapToActivity,
    referencePanelToTiptap,
    tiptapToReferencePanel,
    teacherGuideToTiptap,
    tiptapToTeacherGuide,
} from '../lib/serialize';
import { emptyDocJSON, wrapBlocksStrict } from '../editor/strictGrid';
import { PermanentSaveError, SaveConflictError, useAutosave } from '../lib/useAutosave';
import { validateForSave } from '../lib/saveFailure';
import SaveFailedNotice from '../components/SaveFailedNotice';
import { rowWritesSettled } from '../lib/pendingRowWrites';
import { usePublish, type PrePublishResult } from '../lib/usePublish';
import { findPublishProblems, problemText } from '../lib/prePublishCheck';
import { locateProblem, problemLabel, selectProblem } from '../editor/locateProblem';
import { STARTING_ANSWER_COPY, findStartingAnswers, type StartingAnswer } from '../editor/startingAnswers';
import { REPUBLISH_COPY, hasLockedOrDol, isNoChanges, startedStudentCount } from '../lib/republishImpact';
import { DISCARD_COPY, discardDraft } from '../lib/discardDraft';

/** B-2: the publish refusal's list. */
const PROBLEMS_SHOWN = 5;
const PUBLISH_BLOCKED_COPY = {
    heading: 'Not published. Fix these first:',
    more: (n: number) => `and ${n} more`,
} as const;

/** G-8: what the editor says about its save. */
const SAVE_COPY = {
    saving: 'Saving…',
    saved: 'Saved',
    failed: 'Not saved. Trying again…',
    retry: 'Retry now',
    conflict:
        'This activity changed in another tab or on another device, so this tab stopped saving. Reload to see the latest, or keep your version and save it over the other one.',
    reload: 'Reload',
    keepMine: 'Keep my version',
} as const;

// G-3's republish confirm, loaded on first use.
const ConfirmDialog = lazy(() => import('../components/ConfirmDialog'));
import PublishStatus from '../components/PublishStatus';
import { setActivityHidden } from '../lib/activityHide';
import Editor from '../editor/Editor';
// Loaded on demand (shell-size review TR4, 2026-11-13): the dialog carries the
// markdown importer and the ~11 KiB copy-paste AI prompt TEXT, ~40 KiB gz the
// editor downloaded on every open for a dialog most sessions never show. The
// Import button warms the chunk on hover/focus, so the first click rarely
// waits.
//
// NOT React.lazy, on purpose: after a deploy the old chunk name 404s, a lazy()
// rejection is rethrown during render, and this app has no error boundary, so
// one Import click on a tab left open across a deploy would blank the editor
// under a working teacher. Loading in the click handler keeps that failure a
// message instead. The message says REFRESH because a retry cannot work: the
// browser remembers a failed module load for the life of the page (measured
// in import-dialog.e2e.ts), and after a deploy the old file is gone anyway.
type ImportDialogComponent = typeof import('../components/ImportMarkdownDialog').default;
const loadImportDialog = (): Promise<ImportDialogComponent> =>
    import('../components/ImportMarkdownDialog').then((m) => m.default);
// S8 "Preview as student": the student viewer + the grader, loaded on click
// for the same reason as the import dialog above.
type DraftPreviewComponent = typeof import('../components/DraftPreview').default;
const loadDraftPreview = (): Promise<DraftPreviewComponent> =>
    import('../components/DraftPreview').then((m) => m.default);
import {
    ConfigButtons,
    ConfigDrawer,
    HeaderButton,
    type ConfigKey,
} from '../components/ActivityConfigDrawer';
import { collectTagVocabulary, normalizeTags } from '../lib/normalizeTags';
import { activityChangeKey } from '../lib/activityChangeKey';
import { applyImportedMeta } from '../lib/applyImportedMeta';
import { mergeImportedMinutes, minutesUpdate } from '../lib/activityMinutes';
import { requestUpdatedAtStamp } from '../lib/updatedAtStamp';
import type { ImportedMeta } from '../lib/markdownToTiptap';
import {
    asPedagogicalRole,
    type PedagogicalRole,
} from '../lib/pedagogicalRole';

interface ActivityLoadRow {
    id: string;
    title: string;
    draft_content: unknown;
    current_version_id: string | null;
    /** 0117 (E-2): `archived` = hidden from students. */
    status: string;
    /** The row version this tab last read or wrote (G-8's conflict check). */
    updated_at: string;
    // Row-native taxonomy (0037). These are NOT in the document — they are
    // listing metadata like `visibility`, so they load from and save to the
    // row directly rather than travelling through ActivityMeta.
    tags: string[] | null;
    pedagogical_role: string | null;
    // PP-5 (0088): the time estimate. Row-native, written ALONE by the drawer
    // field, never by autosave. source_path: a catalogue file's row, whose
    // next import replaces an app edit (the field says so).
    minutes: number | null;
    source_path: string | null;
    // Set on a Bank copy (0054): the DoL panel shows a copy's skills read-only.
    copied_from_activity_id: string | null;
}

interface ActivityVersionLoadRow {
    content: unknown;
}

type LoadState =
| { status: 'loading' }
| { status: 'not_found' }
| { status: 'error'; message: string }
| {
    status: 'ready';
    tiptap: JSONContent;
    referenceTiptap: JSONContent;
    guideTiptap: JSONContent;
};

const UUID_RE =
/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Reconstitute a ReferencePanel from the panel editor's Tiptap JSON + the title
// field, or undefined when the panel is effectively empty (no title and no real
// content) so an empty scaffold is never persisted. Called only at save time —
// the live fingerprint uses the Tiptap JSON directly (see changeKey), since
// tiptapToReferencePanel mints fresh UUIDs and must not feed change detection.
function panelFromEditor(
    json: JSONContent | null,
    title: string,
): ReferencePanel | undefined {
    const hasTitle = title.trim().length > 0;
    const content = json?.content ?? [];
    const hasContent = content.some(
        (n) => n.type !== 'paragraph' || (n.content?.length ?? 0) > 0,
    );
    if (!hasTitle && !hasContent) return undefined;
    return tiptapToReferencePanel(json ?? { type: 'doc', content: [] }, title);
}

function Shell({ children }: { children: ReactNode }) {
    return (
        <main className="min-h-screen bg-surface p-8">
        <div className="mx-auto max-w-3xl">{children}</div>
        </main>
    );
}

/**
 * A human-readable reason a stored document failed validation.
 *
 * WHY THIS EXISTS. Both messages below used to be bare — "malformed", with no
 * field, no path, nothing. On 2026-08-22 a published activity showed exactly
 * that, and answering "which part?" took a database session, a schema audit and
 * a bundle inspection, because the UI knew the answer and threw it away. Zod
 * hands us the path and the reason; showing them costs nothing and turns an
 * hour into a glance.
 *
 * The path is deliberately included in the UI, not just the console: this is the
 * TEACHER's own editor route, the reader owns the document, and "sections.0.
 * rows.1.columns.0.blocks.3.rows" is the difference between reporting "it broke"
 * and reporting where. The full issue list still goes to the console for the
 * cases where the first one is not the interesting one.
 */
/**
 * Both stored-document parses take the same recovery: try ONE reload in case
 * this build is stale, and only report the failure if that has already been
 * spent. Shared so the draft path and the published path cannot drift — they
 * fail for the identical reason and a fix applied to one of them is a bug.
 *
 * @returns true when a reload is in flight; the caller must stop.
 */
function recoveredByReload(): boolean {
    return reloadOnceForStaleBuild();
}

function describeParseFailure(error: { issues: { path: PropertyKey[]; message: string }[] }): string {
    console.error('[activity] stored document failed schema validation', error.issues);
    const first = error.issues[0];
    if (!first) return '';
    const path = first.path.map(String).join('.');
    return path ? ` (${path}: ${first.message})` : ` (${first.message})`;
}

export default function ActivityEditor() {
    const { id } = useParams();
    // 0099: photo answers are offered to pilot teachers only (menus + paste).
    const { session } = useSession();
    const photoPilot = usePhotoPilot(session?.user.id);
    const [loadState, setLoadState] = useState<LoadState>({ status: 'loading' });
    const [meta, setMeta] = useState<ActivityMeta | null>(null);
    // Reference-panel authoring state. Like the main editor, the FINGERPRINT
    // uses the panel editor's Tiptap JSON (stable) — never the serialized
    // ReferencePanel, since tiptapToReferencePanel mints fresh block UUIDs and
    // would churn the change-detection key. panelTitle is the disclosure's title
    // field (not part of the Tiptap doc). Both are folded into changeKey;
    // panelFromEditor reconstitutes the ReferencePanel at save time.
    const [panelTitle, setPanelTitle] = useState('');
    const [panelJson, setPanelJson] = useState<JSONContent | null>(null);
    // Markdown-imported reference-panel content. The panel editor consumes
    // initialContent only at mount, so an import that appends panel blocks
    // re-seeds it: `content` becomes the new initialContent and `version`
    // salts the editor key to force the remount. The remounted editor's
    // onCreate reports the merged doc through handlePanelUpdate, so changeKey
    // moves and the autosave picks the import up like any other edit.
    const [panelImport, setPanelImport] = useState<{
        content: JSONContent;
        version: number;
    } | null>(null);
    const [tiptapJson, setTiptapJson] = useState<JSONContent | null>(null);
    // Teacher guide (D50, teacher-guides.md TG-4): the same carried-state
    // pattern as the reference panel — the drawer editor's Tiptap JSON feeds
    // changeKey, tiptapToTeacherGuide rebuilds the field at save. `guideImport`
    // re-seeds the editor after a paste that carried a ```teacher-guide fence.
    const [guideJson, setGuideJson] = useState<JSONContent | null>(null);
    const [guideImport, setGuideImport] = useState<{
        content: JSONContent;
        version: number;
    } | null>(null);

    // Row-native taxonomy state (0037 / taxonomy R4+R7). Kept OUT of `meta` on
    // purpose: tags and role are listing metadata on the activities row, so the
    // catalog can filter on real columns without reading draft_content. They
    // ride the same autosave UPDATE as draft_content, which is what makes a
    // metadata edit atomic with the document it describes.
    const [tags, setTags] = useState<string[]>([]);
    const [pedagogicalRole, setPedagogicalRole] =
        useState<PedagogicalRole | null>(null);
    // Every tag this author has used, for the chip input's typeahead. Loaded
    // once alongside the activity; a stale-by-one-session list is fine (it only
    // drives suggestions), and refetching per keystroke would be absurd.
    const [tagVocabulary, setTagVocabulary] = useState<readonly string[]>([]);
    // PP-5: NOT in changeKey and NOT in the autosave UPDATE — saveMinutes
    // writes the column alone, so a time edit never drafts a published copy.
    const [minutes, setMinutes] = useState<number | null>(null);
    const [fromFile, setFromFile] = useState(false);
    // What a ```meta fence import declined to overwrite. Surfaced under the
    // header after an import so the author learns their value won rather than
    // wondering why the paste "did nothing"; cleared on the next import.
    const [metaImportNotes, setMetaImportNotes] = useState<string[]>([]);
    // Activity-level calculator config (scaffold sibling to the panel). Undefined
    // when the activity has no calculator; folded into changeKey + the save.
    const [calculator, setCalculator] = useState<CalculatorTool | undefined>(
        undefined,
    );
    const [isPublished, setIsPublished] = useState(false);
    // 0117 (E-2): hidden from students. Publishing asks whether to show it.
    const [isHidden, setIsHidden] = useState(false);
    const [isBankCopy, setIsBankCopy] = useState(false);
    // Live editor instance (null until mounted) + the markdown-import modal's
    // open state. The editor owns its useEditor instance; it reports up here via
    // onEditorReady so the header's Import action can drive insert commands.
    const [editorInstance, setEditorInstance] = useState<TiptapEditor | null>(
        null,
    );
    const [importOpen, setImportOpen] = useState(false);
    const [ImportDialog, setImportDialog] = useState<ImportDialogComponent | null>(null);
    const [importLoadError, setImportLoadError] = useState(false);
    const openImport = useCallback(() => {
        loadImportDialog()
            .then((Dialog) => {
                setImportDialog(() => Dialog);
                setImportLoadError(false);
                setImportOpen(true);
            })
            .catch(() => setImportLoadError(true));
    }, []);
    // Which config drawer section is open (null = drawer closed). One drawer,
    // one section at a time — see ActivityConfigDrawer.
    const [configOpen, setConfigOpen] = useState<ConfigKey | null>(null);

    // Instant-create landing (design-review, 2026-07-18): Activities navigates
    // here with { fresh: true } right after inserting an "Untitled activity".
    // Focus + select the title so typing immediately replaces the placeholder
    // name — naming stays the happy path without a blocking form. Guards:
    // - title must still be "Untitled activity" (history.state survives
    //   reloads; after a rename, re-selecting the title would invite an
    //   accidental overwrite)
    // - one-shot per mount (freshFocusDone), so later re-renders never steal
    //   focus from the canvas.
    const location = useLocation();
    const fresh =
        (location.state as { fresh?: boolean } | null)?.fresh === true;
    // Landing from the Activity Bank's "Add to my library" (0054): say once
    // that the copy is theirs and already published, and where to share it.
    const fromBank = (location.state as { fromBank?: string } | null)?.fromBank;
    const [bankNoteOpen, setBankNoteOpen] = useState(true);
    // Mirror of the server's draft_content, as this client last knew it:
    // seeded from the loaded draft, advanced by every successful save. This is
    // the exact payload pre-publish validation runs on (E-1) — never a
    // re-serialization, which would mint fresh UUIDs and validate a payload
    // the server doesn't hold. Null = no draft known (post-publish, no edits),
    // where the publish RPC answers authoritatively.
    const lastPersistedDraft = useRef<ActivityDocument | null>(null);
    // G-8: the activity row's updated_at as this tab last saw it. A save only
    // lands if the row still has it; otherwise another tab, device or the
    // importer wrote since, and autosave stops rather than overwrite them.
    const knownUpdatedAt = useRef<string | null>(null);
    const titleRef = useRef<HTMLInputElement | null>(null);
    const freshFocusDone = useRef(false);
    useEffect(() => {
        if (!fresh || freshFocusDone.current) return;
        if (loadState.status !== 'ready') return;
        if (meta?.title !== 'Untitled activity') return;
        freshFocusDone.current = true;
        titleRef.current?.focus();
        titleRef.current?.select();
    }, [fresh, loadState.status, meta?.title]);

    useEffect(() => {
        if (!id || !UUID_RE.test(id)) {
            setLoadState({ status: 'not_found' });
            return;
        }
        let cancelled = false;
        (async () => {
            // G-8: a print-view save still landing would otherwise make this
            // load's updated_at stale and the first edit a false conflict.
            await rowWritesSettled(id);
            if (cancelled) return;
            const { data, error } = await supabase
            .from('activities')
            .select(
                'id, title, draft_content, current_version_id, status, tags, pedagogical_role, minutes, source_path, copied_from_activity_id, updated_at',
            )
            .eq('id', id)
            .is('deleted_at', null)
            .maybeSingle();
            if (cancelled) return;

            if (error) {
                setLoadState({ status: 'error', message: error.message });
                return;
            }
            if (!data) {
                setLoadState({ status: 'not_found' });
                return;
            }

            const row = data as ActivityLoadRow;
            setIsPublished(row.current_version_id !== null);
            setIsHidden(row.status === 'archived');
            knownUpdatedAt.current = row.updated_at;
            setIsBankCopy(row.copied_from_activity_id != null);

            // Hydrate the row-native taxonomy BEFORE the document branches
            // below: changeKey folds these in, so seeding them late would make
            // the autosave baseline settle on a key that doesn't match the
            // server and fire a spurious save on load.
            setTags(normalizeTags(row.tags ?? []));
            setPedagogicalRole(asPedagogicalRole(row.pedagogical_role));
            setMinutes(row.minutes ?? null);
            setFromFile(row.source_path != null);

            // Three-way load priority: draft > published version > fresh empty.
            // The draft path is the common case (any activity with in-progress
            // edits). The version path is the post-publish reopen case — the
            // publish RPC clears draft_content, so without this fallback the
            // editor would show an empty document for any activity that's been
            // published but not yet re-edited. Fresh-empty is the defensive
            // bottom case; Activities.tsx always inserts a draft on creation,
            // so a row with neither a draft nor a current_version_id should be
            // impossible via the normal flow.
            let doc: ActivityDocument;
            if (row.draft_content !== null) {
                // Stored rows fold retired shapes first (review of fixes F1).
                const parsed = parseStoredDocument(row.draft_content);
                if (!parsed.success) {
                    if (recoveredByReload()) return;
                    setLoadState({
                        status: 'error',
                        message:
                        "This activity's saved draft could not be read." +
                        describeParseFailure(parsed.error),
                    });
                    return;
                }
                doc = parsed.data;
                // Seed the persisted-draft mirror: this payload IS the
                // server's draft_content right now, with retired shapes
                // folded (publish folds the same way; F1 option a).
                lastPersistedDraft.current = parsed.data;
            } else if (row.current_version_id) {
                const { data: versionData, error: vErr } = await supabase
                .from('activity_versions')
                .select('content')
                .eq('id', row.current_version_id)
                .single();
                if (cancelled) return;

                if (vErr || !versionData) {
                    setLoadState({
                        status: 'error',
                        message:
                        "Couldn't load the published version of this activity.",
                    });
                    return;
                }
                const versionRow = versionData as ActivityVersionLoadRow;
                const parsed = parseStoredDocument(versionRow.content);
                if (!parsed.success) {
                    if (recoveredByReload()) return;
                    setLoadState({
                        status: 'error',
                        message:
                        'The published version of this activity is malformed.' +
                        describeParseFailure(parsed.error),
                    });
                    return;
                }
                doc = parsed.data;
            } else {
                doc = createEmptyDocument({ title: row.title });
            }

            // A document that PARSED means this build can read it, so release
            // the single reload retry for the next deploy to use. Mirrors the
            // chunk recovery clearing its own guard on a healthy `load` — a
            // guard that is never cleared spends itself once and then never
            // helps again.
            clearStaleBuildGuard();

            // The strict-grid doc requires at least one (sectionBreak | row); a
            // brand-new activity serializes to content: [] — substitute the
            // empty stack doc (row > column > empty paragraph).
            const tiptap = activityToTiptap(doc);
            const safeTiptap: JSONContent =
            Array.isArray(tiptap.content) && tiptap.content.length > 0
            ? tiptap
            : emptyDocJSON();

            // Seed the reference-panel editor with the loaded panel's blocks
            // (flat, no sections). Empty-paragraph fallback when there's no
            // panel or it has no blocks — ProseMirror's doc needs at least one
            // block child.
            const loadedPanel = doc.referencePanel;
            const refTiptap =
            loadedPanel && loadedPanel.blocks.length > 0
            ? referencePanelToTiptap(loadedPanel)
            : { type: 'doc', content: [{ type: 'paragraph' }] };
            const safeRefTiptap: JSONContent =
            Array.isArray(refTiptap.content) && refTiptap.content.length > 0
            ? refTiptap
            : { type: 'doc', content: [{ type: 'paragraph' }] };

            const guideTiptap: JSONContent = doc.teacherGuide
                ? teacherGuideToTiptap(doc.teacherGuide)
                : { type: 'doc', content: [{ type: 'paragraph' }] };

            setMeta(doc.meta);
            setCalculator(doc.calculator);
            setPanelTitle(loadedPanel?.title ?? '');
            setPanelImport(null);
            setGuideImport(null);
            setLoadState({
                status: 'ready',
                tiptap: safeTiptap,
                referenceTiptap: safeRefTiptap,
                guideTiptap:
                    (guideTiptap.content?.length ?? 0) > 0
                        ? guideTiptap
                        : { type: 'doc', content: [{ type: 'paragraph' }] },
            });
        })();

        return () => {
            cancelled = true;
        };
    }, [id]);

    // The chip input's typeahead source: every tag this author has already
    // used. Separate from the activity load on purpose — it must never delay
    // opening the editor, and a failure here costs suggestions, not the
    // document, so the error is swallowed rather than surfaced.
    useEffect(() => {
        let cancelled = false;
        (async () => {
            const { data, error } = await supabase
            .from('activities')
            .select('tags')
            .is('deleted_at', null);
            if (cancelled || error || !data) return;
            setTagVocabulary(
                collectTagVocabulary(data as { tags: string[] | null }[]),
            );
        })();
        return () => {
            cancelled = true;
        };
    }, []);

    // The editor reports body changes here; onCreate also routes here, so the
    // first call carries the loaded baseline (the autosave hook ignores it).
    const handleEditorUpdate = useCallback((json: JSONContent) => {
        setTiptapJson(json);
    }, []);

    // The reference-panel editor reports its Tiptap JSON here; onCreate routes
    // here too (the baseline). changeKey gates on panelJson so the autosave
    // baseline settles only once BOTH editors have reported — no spurious
    // load-time save.
    const handlePanelUpdate = useCallback((json: JSONContent) => {
        setPanelJson(json);
    }, []);

    const handleGuideUpdate = useCallback((json: JSONContent) => {
        setGuideJson(json);
    }, []);

    // Insert markdown-imported blocks. A fresh activity (just the default empty
    // paragraph) is replaced outright so there's no leading blank; an activity
    // with existing content gets the blocks appended at the end. The resulting
    // transaction flows through onUpdate → autosave like any other edit.
    // ```reference fence content arrives separately and is APPENDED to the
    // reference panel (author-ruled: append, never replace — re-imports must
    // not clobber hand-authored panel content).
    // PP-5: the time estimate's OWN write — `minutes` alone, no updated_at, so
    // it neither drafts a published activity nor moves G-8's conflict baseline.
    const saveMinutes = useCallback(
        async (next: number | null) => {
            if (!id) throw new Error('no activity');
            const { data, error } = await supabase
                .from('activities')
                .update(minutesUpdate(next))
                .eq('id', id)
                .select('minutes');
            if (error) throw new Error(error.message);
            if (!data || data.length === 0) throw new Error('this activity is no longer available to edit');
            setMinutes(next);
        },
        [id],
    );

    // ConfigDrawer is memo'd; these keep its props stable across body
    // keystrokes (an inline object or arrow would re-render it every time).
    const closeConfig = useCallback(() => setConfigOpen(null), []);
    const taxonomy = useMemo(
        () => ({
            tags,
            onTagsChange: setTags,
            pedagogicalRole,
            onPedagogicalRoleChange: setPedagogicalRole,
            tagVocabulary,
        }),
        [tags, pedagogicalRole, tagVocabulary],
    );
    const activityTime = useMemo(
        () => ({ minutes, onCommit: saveMinutes, fromFile }),
        [minutes, saveMinutes, fromFile],
    );

    const handleImportMarkdown = useCallback(
        (
            importedBlocks: JSONContent[],
            referencePanel?: { title?: string; blocks: JSONContent[] },
            importedMeta?: ImportedMeta,
            teacherGuide?: { blocks: JSONContent[] },
        ) => {
            if (editorInstance && importedBlocks.length > 0) {
                if (editorInstance.isEmpty) {
                    editorInstance
                        .chain()
                        .focus()
                        // Strict grid: wrap the importer's bare stream into rows
                        // (slice-1 bridge; the importer emits the strict tree in T8).
                        .setContent(wrapBlocksStrict(importedBlocks))
                        .run();
                } else {
                    // Append the imported content as new top-level rows (strict
                    // grid: bare blocks can't sit at doc level).
                    editorInstance
                        .chain()
                        .focus('end')
                        .insertContentAt(
                            editorInstance.state.doc.content.size,
                            wrapBlocksStrict(importedBlocks).content ?? [],
                        )
                        .run();
                }
            }
            if (referencePanel && referencePanel.blocks.length > 0) {
                // Append to the LIVE panel doc (panelJson carries unsaved
                // edits; the loaded seed would drop them). An untouched panel
                // is a single empty paragraph — replace that instead of
                // leaving a blank line above the sheet.
                const existing = panelJson?.content ?? [];
                const isPlaceholder =
                    existing.length === 1 &&
                    existing[0]?.type === 'paragraph' &&
                    !existing[0]?.content?.length;
                setPanelImport((prev) => ({
                    content: {
                        type: 'doc',
                        content: [
                            ...(isPlaceholder ? [] : existing),
                            ...referencePanel.blocks,
                        ],
                    },
                    version: (prev?.version ?? 0) + 1,
                }));
                // The fence's title fills an untitled panel; a teacher's
                // existing title is never clobbered (append semantics).
                if (referencePanel.title && panelTitle.trim() === '') {
                    setPanelTitle(referencePanel.title);
                }
            }
            // ```teacher-guide fence: APPENDED to the live guide, the same
            // never-replace rule as the reference panel.
            if (teacherGuide && teacherGuide.blocks.length > 0) {
                const existing = guideJson?.content ?? [];
                const isPlaceholder =
                    existing.length === 1 &&
                    existing[0]?.type === 'paragraph' &&
                    !existing[0]?.content?.length;
                setGuideImport((prev) => ({
                    content: {
                        type: 'doc',
                        content: [
                            ...(isPlaceholder ? [] : existing),
                            ...teacherGuide.blocks,
                        ],
                    },
                    version: (prev?.version ?? 0) + 1,
                }));
            }
            // ```meta fence (Drop 2). NEVER-CLOBBER per ruling D16: applied
            // only where the activity has no value yet, with tags unioning.
            // The merge rule itself lives in lib/applyImportedMeta.ts so it is
            // testable away from this callback; anything it skipped comes back
            // as a warning the teacher sees, so a paste is never silently
            // overruled OR silently ignored.
            if (importedMeta && meta) {
                const outcome = applyImportedMeta(importedMeta, {
                    meta,
                    tags,
                    pedagogicalRole,
                    calculator,
                });
                if (outcome.changed) {
                    setMeta(outcome.meta);
                    setTags(outcome.tags);
                    setPedagogicalRole(outcome.pedagogicalRole);
                    setCalculator(outcome.calculator);
                }
                // PP-5: `minutes:` fills an unset time only (D16), with its
                // own write; a failed write is a note, never a lost paste.
                const merged = mergeImportedMinutes(importedMeta.minutes, minutes);
                const notes = merged.warning ? [...outcome.warnings, merged.warning] : outcome.warnings;
                setMetaImportNotes(notes);
                if (merged.write !== undefined) {
                    saveMinutes(merged.write).catch((err: unknown) => {
                        setMetaImportNotes([
                            ...notes,
                            `Meta: the time (${merged.write} min) wasn’t saved: ${err instanceof Error ? err.message : 'try again'}. Set it in Activity settings.`,
                        ]);
                    });
                }
            }
        },
        [
            minutes,
            saveMinutes,
            editorInstance,
            panelJson,
            panelTitle,
            guideJson,
            meta,
            tags,
            pedagogicalRole,
            calculator,
        ],
    );

    // Stable fingerprint of the whole document (body + meta). Null until the
    // editor has produced its first JSON — the autosave stays idle until then.
    // The fingerprint lives in lib/activityChangeKey.ts, which states and tests
    // the contract it has with save() below: everything save() writes must be
    // an input here, or that field silently never persists.
    const changeKey = useMemo(
        () =>
        activityChangeKey({
            tiptapJson,
            meta,
            panelTitle,
            panelJson,
            calculator,
            guideJson,
            tags,
            pedagogicalRole,
        }),
        [
            tiptapJson,
            meta,
            panelTitle,
            panelJson,
            calculator,
            guideJson,
            tags,
            pedagogicalRole,
        ],
    );

    // Serializes the current state and writes the draft. draft_content and the
    // title column are written together so the activity list (which reads the
    // column) never drifts from meta.title.
    // The document as it stands in the editor — what a save writes and what
    // "Preview as student" shows. null until the editor has reported.
    const currentDocument = (): ActivityDocument | null => {
        if (!tiptapJson || !meta) return null;
        // meta.title is z.string().min(1); a blank title would make the saved
        // draft fail validation on the next load. Fall back to a placeholder.
        // course is z.string().min(1) (0037/R1: it is stamped into the
        // `not null` activities.course column at publish), so a blank field
        // gets the same placeholder treatment title already had — the editor
        // must never persist a draft that fails its own validation.
        const safeMeta: ActivityMeta = {
            ...meta,
            title: meta.title.trim() || 'Untitled activity',
            course: meta.course.trim() || 'Algebra II',
        };
        return tiptapToActivity(
            tiptapJson,
            safeMeta,
            panelFromEditor(panelJson, panelTitle),
            calculator,
            guideJson ? tiptapToTeacherGuide(guideJson) : undefined,
        );
    };

    // S8: the open preview (its component, loaded on first use, and the draft
    // it shows, frozen at the moment Preview was pressed).
    const [preview, setPreview] = useState<{ Component: DraftPreviewComponent; draft: ActivityDocument } | null>(null);
    const [previewError, setPreviewError] = useState<string | null>(null);
    const openPreview = async () => {
        setPreviewError(null);
        const draft = currentDocument();
        const parsed = draft ? ActivityDocument.safeParse(draft) : null;
        if (!parsed?.success) {
            setPreviewError('This draft can’t be previewed yet. Check for a problem marked in the editor.');
            return;
        }
        try {
            const Component = await loadDraftPreview();
            setPreview({ Component, draft: parsed.data });
        } catch {
            setPreviewError('Couldn’t open the preview. Refresh the page and try again.');
        }
    };

    const save = async (opts?: { force?: boolean }) => {
        if (!tiptapJson || !meta || !id) return;
        const doc = currentDocument();
        const safeMeta = doc!.meta;
        // Shouldn't fail — serialize produces valid docs and the title is
        // sanitized — but when it does, fail loud rather than persist a draft
        // the editor can't read, and say WHERE (review C7).
        const valid = validateForSave(doc);
        // ONE update statement carries the document and the row-native
        // taxonomy, so a metadata edit is atomic with the document it
        // describes — they cannot half-commit. course/unit are NOT here:
        // those columns are publish-truth, stamped server-side by
        // publish_activity from the frozen snapshot (0037 §C / R1). One
        // writer per column is the whole provenance ruling.
        let query = supabase
        .from('activities')
        .update({
            // A jsonb column: the generated `Json` has an index signature the document
            // interface lacks, so it is cast for the TYPE only (review C1 slice 4).
            draft_content: valid as unknown as Json,
            title: safeMeta.title,
            tags,
            pedagogical_role: pedagogicalRole,
            // The server stamps the time (0110); the token is the stored value
            // read back below.
            ...requestUpdatedAtStamp(),
        })
        .eq('id', id);
        // G-8: only over the version this tab last saw (overwrite() skips it).
        if (!opts?.force && knownUpdatedAt.current !== null) {
            query = query.eq('updated_at', knownUpdatedAt.current);
        }
        const { data, error } = await query.select('updated_at');
        if (error) throw error;
        const written = (data ?? []) as { updated_at: string }[];
        if (written.length === 0) {
            // Unchecked and still nothing written: the row is gone (deleted in
            // another tab) or no longer ours — not a conflict to overwrite.
            if (opts?.force || knownUpdatedAt.current === null) {
                throw new PermanentSaveError('This activity is no longer available to edit.');
            }
            throw new SaveConflictError();
        }
        knownUpdatedAt.current = written[0]?.updated_at ?? knownUpdatedAt.current;
        lastPersistedDraft.current = valid;
    };

        const { status, permanentError, permanentDetail, flush, retry: retrySave, overwrite: overwriteSave } = useAutosave(changeKey, save);
        // Pre-publish step (E-1/OV-2): flush the autosave and ABORT the publish
        // when the latest edits could not persist — publishing would otherwise
        // snapshot a stale draft. On success, hand usePublish the exact payload
        // known to be persisted so its safeParse gate runs on server reality.
        // G-3: the key that was flushed for the publish in flight. On success it
        // is the clean point — not the live key, which may already include an
        // edit typed while publish_activity was running (Fable review).
        const latestKeyRef = useRef(changeKey);
        latestKeyRef.current = changeKey;
        const publishedKeyRef = useRef<string | null>(null);
        const prepareForPublish = useCallback(
            async (): Promise<PrePublishResult> => {
                const flushed = await flush();
                if (!flushed) return { ok: false };
                publishedKeyRef.current = latestKeyRef.current;
                // G-8: publish_activity moves updated_at mid-flight; a save
                // typed meanwhile must not be taken for another tab's change.
                // Unchecked until the re-read after the publish settles.
                knownUpdatedAt.current = null;
                return { ok: true, draft: lastPersistedDraft.current };
            },
            [flush],
        );
        // Publish state is lifted here (out of the old PublishControl) so the
        // header's Publish chip and the PublishStatus line share it. id can be
        // undefined pre-route-match; publish() is never reachable until the
        // chip renders (past the id guards), so the '' fallback is inert.
        const { state: publishState, publish, clearBlocked } = usePublish(
            id ?? '',
            prepareForPublish,
        );
        // G-2: an edit after a refused publish clears the refusal (the next
        // Publish checks again).
        const blockedKeyRef = useRef<string | null>(null);
        useEffect(() => {
            if (publishState.kind !== 'blocked') {
                blockedKeyRef.current = null;
                return;
            }
            if (blockedKeyRef.current === null) blockedKeyRef.current = changeKey;
            else if (blockedKeyRef.current !== changeKey) clearBlocked();
        }, [publishState.kind, changeKey, clearBlocked]);
        // G-3 "No changes": the change key at the last point the draft matched
        // the live version (loaded with no draft, or just published). While the
        // key still equals it and no draft is held, Republish has nothing to send.
        // State, not a ref: the button must re-render when the clean point is set.
        const [cleanKey, setCleanKey] = useState<string | null>(null);
        useEffect(() => {
            if (changeKey === null) return;
            if (cleanKey === null && lastPersistedDraft.current === null) setCleanKey(changeKey);
        }, [changeKey, cleanKey]);
        useEffect(() => {
            if (publishState.kind === 'success' && publishedKeyRef.current !== null) setCleanKey(publishedKeyRef.current);
        }, [publishState.kind]);

        const noChanges = isNoChanges({
            live: isPublished || publishState.kind === 'success',
            hasDraft: lastPersistedDraft.current !== null,
            changeKey,
            cleanKey,
            saving: status === 'saving',
        });

        // "Discard changes" (2026-11-15): back to the published version.
        const [discardOpen, setDiscardOpen] = useState(false);
        const canDiscard =
            (isPublished || publishState.kind === 'success') &&
            !noChanges &&
            publishState.kind !== 'publishing' &&
            status !== 'conflict';
        const onDiscard = async () => {
            if (!id) return;
            // Let any save in flight land first, so the guard below compares
            // against the row as it really is.
            // A failed flush leaves the editor dirty, and the reload below
            // would then stop on the unsaved-changes prompt over a cleared draft.
            if (!(await flush())) throw new Error(DISCARD_COPY.unsaved);
            await discardDraft(id, knownUpdatedAt.current);
            // Reopen from the published version: the one load path, so every
            // editor, the autosave baseline and the publish state start clean.
            // The teacher asked for this, so it is not a reload under them.
            window.location.reload();
        };

        // G-3: republishing asks first when students have started (their
        // sections start unchecked on the new version).
        // The dialog also carries G-3's "students have started" line.
        const [hiddenPublish, setHiddenPublish] = useState<{ started: number | null; locked: boolean } | null>(null);
        const publishHidden = async (show: boolean) => {
            setHiddenPublish(null);
            await publish({ show });
        };
        // After any publish, read the status back: publishing keeps the status
        // it finds unless the teacher chose to show it, and another tab may
        // have hidden it meanwhile (review), so the header must say what is true.
        useEffect(() => {
            if (publishState.kind !== 'success' || !id) return;
            void supabase
                .from('activities')
                .select('status')
                .eq('id', id)
                .maybeSingle()
                .then(({ data }) => {
                    if (data?.status) setIsHidden(data.status === 'archived');
                });
        }, [publishState.kind, id]);
        // "Publish again" from the header: shows the last published version.
        // set_activity_hidden leaves updated_at alone, so G-8 is unaffected.
        const publishAgain = async () => {
            if (!id) return;
            await setActivityHidden(id, false);
            setIsHidden(false);
        };
        const [republishConfirm, setRepublishConfirm] = useState<{ started: number | null; locked: boolean } | null>(null);
        const [checkingStarted, setCheckingStarted] = useState(false);
        // B-3: graphs still on their starting answer, listed before publishing
        // with "Publish anyway" — a check, not a refusal.
        const [startCheck, setStartCheck] = useState<StartingAnswer[] | null>(null);
        // An edit makes the list stale (positions move); the next Publish rebuilds it.
        useEffect(() => setStartCheck(null), [changeKey]);
        const onPublishClick = async (opts: { startsChecked?: boolean } = {}) => {
            setCheckingStarted(true);
            // try/finally: a throw in any check below must not leave Publish
            // disabled until a reload (Fable review).
            try {
                // Save first: the refusal (B-1), the starting-answer check (B-3)
                // and the republish confirm (G-3) all read the document as it
                // is now. A failed save, or anything that must be fixed, goes
                // straight to publish(), which refuses and says why — refusals
                // come before the softer check, so the two never show together.
                const flushed = await flush();
                const draft = lastPersistedDraft.current;
                if (!flushed || (draft && findPublishProblems(draft).length > 0)) {
                    setStartCheck(null);
                    void publish();
                    return;
                }
                if (!opts.startsChecked && editorInstance) {
                    const starts = findStartingAnswers(editorInstance);
                    if (starts.length > 0) {
                        setStartCheck(starts);
                        return;
                    }
                }
                setStartCheck(null);
                // 0117 (E-2 H-5): a hidden activity asks whether to show it.
                if (isHidden && id) {
                    setHiddenPublish({ started: await startedStudentCount(id), locked: hasLockedOrDol(draft) });
                    return;
                }
                const live = isPublished || publishState.kind === 'success';
                if (!live || !id) {
                    void publish();
                    return;
                }
                const started = await startedStudentCount(id);
                if (started === 0) {
                    void publish();
                    return;
                }
                setRepublishConfirm({ started, locked: hasLockedOrDol(draft) });
            } finally {
                setCheckingStarted(false);
            }
        };

        // A successful publish clears draft_content server-side; keep the
        // mirror honest so a no-edit republish sends draft:null and lets the
        // RPC answer "no unpublished changes" authoritatively.
        useEffect(() => {
            // Only when nothing was typed since the flush: an edit made during
            // the RPC is (or will be) its own draft, which this must not hide.
            if (publishState.kind === 'success' && latestKeyRef.current === publishedKeyRef.current) {
                lastPersistedDraft.current = null;
            }
            // G-8: publish_activity moved the row's updated_at; re-read it so
            // this tab's next save isn't taken for another tab's change.
            const settled = publishState.kind === 'success' || publishState.kind === 'error' || publishState.kind === 'blocked';
            if (settled && id && knownUpdatedAt.current === null) {
                void supabase
                    .from('activities')
                    .select('updated_at')
                    .eq('id', id)
                    .maybeSingle()
                    .then(({ data }) => {
                        const at = (data as { updated_at?: string } | null)?.updated_at;
                        // Only if no save has set a newer stamp meanwhile; a
                        // failed read leaves it unchecked until the next save
                        // (whose returned updated_at restores the check).
                        if (at && knownUpdatedAt.current === null) knownUpdatedAt.current = at;
                    });
            }
        }, [publishState.kind, id]);

        if (loadState.status === 'loading') {
            return (
                <Shell>
                <p className="text-muted">Loading activity…</p>
                </Shell>
            );
        }

        if (loadState.status === 'not_found') {
            return (
                <Shell>
                <h1 className="text-2xl font-bold text-ink">
                Activity not found
                </h1>
                <p className="mt-2 text-muted">
                It may have been deleted, or you don't have access to it.
                </p>
                <Link
                to="/activities"
                className="mt-4 inline-block text-sm font-medium text-strong underline underline-offset-2 hover:text-ink"
                >
                ← Back to my activities
                </Link>
                </Shell>
            );
        }

        if (loadState.status === 'error') {
            return (
                <Shell>
                <h1 className="text-2xl font-bold text-ink">
                Couldn't open this activity
                </h1>
                <p className="mt-2 text-muted">{loadState.message}</p>
                <Link
                to="/activities"
                className="mt-4 inline-block text-sm font-medium text-strong underline underline-offset-2 hover:text-ink"
                >
                ← Back to my activities
                </Link>
                </Shell>
            );
        }

        // status === 'ready'. meta and id are both set; guards narrow them for
        // PublishControl's activityId: string prop.
        if (!meta) return null;
        if (!id) return null;

        // ⚰ THE "unlockable section" WARNING IS GONE (OV#13, 2026-08-24), and
        // its premise with it. It said a non-checkpoint section left students
        // "no way to lock their work" — true of the renderer, false since R1:
        // a checkpoint's Check covers every section since the previous one and
        // the END OF THE ACTIVITY IS ALWAYS A CHECKPOINT, so every section is
        // checkable. Worse, the leading run before the first sectionBreak can
        // never be a checkpoint, so the banner fired on nearly every locked
        // document — a warning that is always on is a warning nobody reads.
        //
        // The amber dot survives with an honest meaning: locked mode is ON.
        // It is irreversible for the student and the author wants it used
        // sparingly, so a standing cue on the Settings button is worth its ink.
        const lockedMode = meta.submissionMode === 'locked';

        // Mirrors panelFromEditor's emptiness test: a title or any non-empty
        // block counts as content (drives the Reference button's dot).
        const referenceHasContent =
            panelTitle.trim().length > 0 ||
            (panelJson?.content ?? []).some(
                (n) => n.type !== 'paragraph' || (n.content?.length ?? 0) > 0,
            );

        return (
            <Shell>
            {/*
              One header row, three groups (flex-wrap justify-between): the
              back-link left, the config + nav chip toolbar in the middle, and
              Publish (the filled primary button) + save indicator right. Now
              that Print layout lives in the Print view route, six chips + the
              button fit one line at the editor width. Published status sits
              under Publish on the right.
            */}
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <Link
            to="/activities"
            className="text-sm font-medium text-muted underline underline-offset-2 hover:text-strong"
            >
            ← All activities
            </Link>
            <div className="flex flex-wrap items-center gap-1.5">
            <ConfigButtons
            active={configOpen}
            onToggle={(key) =>
                setConfigOpen((cur) => (cur === key ? null : key))
            }
            calculatorEnabled={calculator?.enabled ?? false}
            referenceHasContent={referenceHasContent}
            guideHasContent={(guideJson?.content ?? []).some(
                (n) => n.type !== 'paragraph' || (n.content?.length ?? 0) > 0,
            )}
            settingsWarning={lockedMode}
            />
            <span
            aria-hidden="true"
            className="mx-1 w-px self-stretch bg-surface-3"
            />
            <HeaderButton
            icon={<FileText size={18} />}
            label="Print view"
            to={`/activity/${id}/print`}
            title="Open the printable worksheet view + print layout settings"
            />
            <HeaderButton
            icon={<ClipboardPaste size={18} />}
            label="Import"
            onClick={openImport}
            onIntent={() => {
                loadImportDialog().catch(() => {}); // a warm-up only: the click loads it again and shows its own failure
            }}
            disabled={!editorInstance}
            title="Paste markdown and convert it to activity blocks"
            />
            <HeaderButton
            icon={<Eye size={18} />}
            label="Preview"
            onClick={() => void openPreview()}
            onIntent={() => {
                loadDraftPreview().catch(() => {}); // a warm-up only, as above
            }}
            disabled={!editorInstance}
            title="See this draft as a student would, and check answers. Nothing is saved."
            />
            </div>
            {preview && (
                <preview.Component draft={preview.draft} activityId={id ?? ''} onClose={() => setPreview(null)} />
            )}
            {previewError && (
                <p className="mt-1 text-xs text-danger" role="alert">
                {previewError}
                </p>
            )}
            {/*
              Save state rides ON the Publish button, not a separate text
              element beside it — an inline "Saving…" was widening the group and
              shoving Publish down. Autosave already disables Publish (it waits
              for the draft to land before publishing), so "Saving…" on the
              button is the honest label for that moment. A fixed min-width
              keeps the label swaps from jittering. Save errors (the one state
              that must not be silent) surface below.
            */}
            <button
            type="button"
            onClick={() => void onPublishClick()}
            disabled={publishState.kind === 'publishing' || status === 'saving' || status === 'conflict' || noChanges || checkingStarted}
            title={
                status === 'saving'
                    ? 'Saving your latest edits before publishing'
                    : noChanges
                      ? REPUBLISH_COPY.noChangesTitle
                      : 'Publish this activity as a page students can open'
            }
            className="inline-flex min-w-[7.5rem] items-center justify-center gap-1.5 rounded-md bg-primary px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
            <Globe size={15} aria-hidden="true" />
            {status === 'saving'
                ? 'Saving…'
                : publishState.kind === 'publishing'
                  ? 'Publishing…'
                  : noChanges
                    ? REPUBLISH_COPY.noChanges
                    : isPublished || publishState.kind === 'success'
                      ? 'Republish'
                      : 'Publish'}
            </button>
            {hiddenPublish && (
                <Suspense fallback={null}>
                <ConfirmDialog
                title="This activity is hidden from students"
                confirmLabel="Publish and show to students"
                onCancel={() => setHiddenPublish(null)}
                onConfirm={() => publishHidden(true)}
                >
                <p>Publish your changes and show it to students again, or publish them and keep it hidden.</p>
                {(hiddenPublish.started ?? 1) > 0 && (
                    <p className="mt-2">
                    {REPUBLISH_COPY.started(hiddenPublish.started)} {REPUBLISH_COPY.body}
                    {hiddenPublish.locked ? ` ${REPUBLISH_COPY.locked}` : ''}
                    </p>
                )}
                <p className="mt-3">
                <button
                type="button"
                onClick={() => void publishHidden(false)}
                className="min-h-11 rounded-md border border-line-strong bg-canvas px-4 py-2.5 text-sm font-medium text-strong hover:bg-surface"
                data-publish-keep-hidden
                >
                Publish, keep hidden
                </button>
                </p>
                </ConfirmDialog>
                </Suspense>
            )}
            {republishConfirm && (
                <Suspense fallback={null}>
                <ConfirmDialog
                title={REPUBLISH_COPY.title}
                confirmLabel={REPUBLISH_COPY.confirm}
                cancelLabel={REPUBLISH_COPY.cancel}
                onCancel={() => setRepublishConfirm(null)}
                onConfirm={async () => {
                    setRepublishConfirm(null);
                    await publish();
                }}
                >
                <p>
                {REPUBLISH_COPY.started(republishConfirm.started)} {REPUBLISH_COPY.body}
                </p>
                {republishConfirm.locked && <p>{REPUBLISH_COPY.locked}</p>}
                </ConfirmDialog>
                </Suspense>
            )}
            </div>

            {discardOpen && (
                <Suspense fallback={null}>
                <ConfirmDialog
                title={DISCARD_COPY.title}
                confirmLabel={DISCARD_COPY.confirm}
                cancelLabel={DISCARD_COPY.cancel}
                danger
                onCancel={() => setDiscardOpen(false)}
                onConfirm={onDiscard}
                >
                <p>{DISCARD_COPY.body}</p>
                <p>{DISCARD_COPY.kept}</p>
                </ConfirmDialog>
                </Suspense>
            )}
            {(isPublished || publishState.kind === 'success') && (
                <div className="mt-2 flex flex-wrap items-baseline justify-end gap-x-3">
                {canDiscard && (
                    <button
                    type="button"
                    data-discard-draft
                    onClick={() => setDiscardOpen(true)}
                    className="text-xs font-medium text-muted underline underline-offset-2 hover:text-ink"
                    >
                    {DISCARD_COPY.button}
                    </button>
                )}
                <PublishStatus
                activityId={id}
                hidden={isHidden}
                onPublishAgain={publishAgain}
                version={
                    publishState.kind === 'success'
                        ? publishState.versionNum
                        : null
                }
                />

                {fromBank && bankNoteOpen && (
                    <div
                    role="status"
                    data-bank-added
                    className="mt-2 rounded-md border border-line bg-success-bg px-3 py-2 text-xs text-success-strong"
                    >
                    Added from the Activity Bank. This copy is yours and already published:
                    share it from <Link to="/classes" className="font-medium underline underline-offset-2">My classes</Link>,
                    or change anything first.
                    <button
                    type="button"
                    onClick={() => setBankNoteOpen(false)}
                    className="ml-2 font-medium underline underline-offset-2"
                    >
                    Dismiss
                    </button>
                    </div>
                )}

                                </div>
            )}
            {/* B-5: shown whether or not the activity was ever published — a
                first import is the common case. */}
            {/* What a ```meta import declined to overwrite (D16). Without
                this the never-clobber rule would read as "the paste didn't
                work" — the whole point is that the author's own value won,
                which is only reassuring if they can see it happen. */}
            {metaImportNotes.length > 0 && (
                <div
                role="status"
                className="mt-2 rounded-md border border-line bg-surface-2 px-3 py-2 text-xs text-muted"
                >
                <ul className="space-y-1">
                {metaImportNotes.map((note) => (
                    <li key={note}>{note}</li>
                ))}
                </ul>
                <button
                type="button"
                onClick={() => setMetaImportNotes([])}
                className="mt-1.5 font-medium underline underline-offset-2 transition hover:text-ink"
                >
                Dismiss
                </button>
                </div>
            )}
            {/* G-8: where the save stands — Saving… / Saved, or why not and
                what to do. The conflict stop names both ways out. */}
            {status === 'conflict' ? (
                <div className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-xl rounded-md border border-danger bg-canvas p-3 text-sm shadow-lg" role="alert" data-save-conflict>
                <p className="text-strong">{SAVE_COPY.conflict}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                <button
                type="button"
                onClick={() => window.location.reload()}
                className="min-h-11 rounded-md bg-primary px-3 text-sm font-medium text-white hover:bg-primary-hover"
                >
                {SAVE_COPY.reload}
                </button>
                <button
                type="button"
                onClick={overwriteSave}
                className="min-h-11 rounded-md border border-line-strong bg-canvas px-3 text-sm font-medium text-strong hover:bg-surface"
                >
                {SAVE_COPY.keepMine}
                </button>
                </div>
                </div>
            ) : (
                <div className="mt-2 flex justify-end" data-save-status={status}>
                {status === 'error' ? (
                    <SaveFailedNotice
                    permanentError={permanentError}
                    permanentDetail={permanentDetail}
                    failedText={SAVE_COPY.failed}
                    retryText={SAVE_COPY.retry}
                    onRetry={retrySave}
                    />
                ) : status === 'saving' || status === 'saved' ? (
                    <span className="text-xs text-muted" role="status">
                    {status === 'saving' ? SAVE_COPY.saving : SAVE_COPY.saved}
                    </span>
                ) : null}
                </div>
            )}
            {publishState.kind === 'error' && (
                <div className="mt-2 flex justify-end">
                <span className="text-xs text-danger">
                Publish failed: {publishState.message}
                </span>
                </div>
            )}
            {startCheck && (
                <div className="mt-2 flex justify-end" role="alert" data-starting-check>
                <div className="max-w-md rounded-md border border-line bg-canvas p-2 text-xs text-strong">
                <p className="font-medium">{STARTING_ANSWER_COPY.heading}</p>
                <ul className="mt-1 space-y-0.5">
                {startCheck.slice(0, PROBLEMS_SHOWN).map((s) => (
                    <li key={s.pos}>
                    {s.label} · {STARTING_ANSWER_COPY.item} —{' '}
                    <button
                    type="button"
                    className="font-medium underline underline-offset-2"
                    onClick={() => {
                        setStartCheck(null);
                        editorInstance?.chain().focus().setNodeSelection(s.pos).scrollIntoView().run();
                    }}
                    >
                    {STARTING_ANSWER_COPY.goTo}
                    </button>
                    </li>
                ))}
                </ul>
                {startCheck.length > PROBLEMS_SHOWN && (
                    <p className="mt-0.5">{PUBLISH_BLOCKED_COPY.more(startCheck.length - PROBLEMS_SHOWN)}</p>
                )}
                <button
                type="button"
                disabled={publishState.kind === 'publishing' || status === 'saving' || status === 'conflict' || checkingStarted}
                onClick={() => void onPublishClick({ startsChecked: true })}
                className="mt-2 min-h-9 rounded-md border border-line-strong bg-canvas px-3 text-xs font-medium text-strong hover:bg-surface disabled:opacity-50"
                >
                {STARTING_ANSWER_COPY.publishAnyway}
                </button>
                </div>
                </div>
            )}
            {publishState.kind === 'blocked' && (
                // G-2 / B-2: what stops a publish, each with a way straight to it.
                <div className="mt-2 flex justify-end" role="alert" data-publish-blocked>
                <div className="max-w-md text-xs text-danger">
                <p className="font-medium">{PUBLISH_BLOCKED_COPY.heading}</p>
                <ul className="mt-1 space-y-0.5">
                {publishState.problems.slice(0, PROBLEMS_SHOWN).map((p, i) => {
                    const pos = editorInstance ? locateProblem(editorInstance, p) : null;
                    const label = editorInstance ? problemLabel(editorInstance, p, pos) : null;
                    return (
                        <li key={i} data-publish-problem={p.kind}>
                        {label ? `${label} · ` : ''}
                        {problemText(p)}
                        {pos !== null && (
                            <>
                            {' — '}
                            <button
                            type="button"
                            className="font-medium underline underline-offset-2"
                            onClick={() => {
                                if (!editorInstance || !selectProblem(editorInstance, p)) clearBlocked();
                            }}
                            >
                            Show me
                            </button>
                            </>
                        )}
                        </li>
                    );
                })}
                </ul>
                {publishState.problems.length > PROBLEMS_SHOWN && (
                    <p className="mt-0.5">{PUBLISH_BLOCKED_COPY.more(publishState.problems.length - PROBLEMS_SHOWN)}</p>
                )}
                </div>
                </div>
            )}

            <input
            ref={titleRef}
            type="text"
            value={meta.title}
            onChange={(e) => setMeta({ ...meta, title: e.target.value })}
            placeholder="Untitled activity"
            aria-label="Activity title"
            className="mt-4 w-full bg-transparent text-2xl font-bold text-ink placeholder:text-faint focus:outline-none"
            />

            <div className="mb-6" />

            {/* key={id}: the editor's identity is the activity; a fresh activity
            gets a fresh editor (Editor consumes initialContent only at mount). */}
            <Editor
            key={id}
            initialContent={loadState.tiptap}
            onUpdate={handleEditorUpdate}
            gridLinesDefault={meta.print.gridLines}
            activityId={id}
            onEditorReady={setEditorInstance}
            typography={meta.typography}
            videoMeta={{ activityType: meta.activityType, submissionMode: meta.submissionMode }}
            isBankCopy={isBankCopy}
            seedNames={meta.seedVars?.map((v) => v.name)}
            seedSamples={meta.seedVars?.flatMap((v) =>
                v.spec.kind === 'sample' ? [{ name: v.name, min: v.spec.min, max: v.spec.max }] : [],
            )}
            />

            {/*
              Always rendered (its section bodies stay mounted while hidden) —
              the reference-panel editor inside must report its baseline JSON
              at load so changeKey/autosave can settle; see ActivityConfigDrawer.
            */}
            <ConfigDrawer
            active={configOpen}
            onClose={closeConfig}
            meta={meta}
            onMetaChange={setMeta}
            panelEditorKey={panelImport ? `${id}:import-${panelImport.version}` : id}
            panelInitialContent={panelImport?.content ?? loadState.referenceTiptap}
            panelTitle={panelTitle}
            onPanelTitleChange={setPanelTitle}
            onPanelEditorUpdate={handlePanelUpdate}
            calculator={calculator}
            onCalculatorChange={setCalculator}
            guideEditorKey={guideImport ? `${id}:guide-import-${guideImport.version}` : `${id}:guide`}
            guideInitialContent={guideImport?.content ?? loadState.guideTiptap}
            onGuideEditorUpdate={handleGuideUpdate}
            activityId={id}
            bodyEditor={editorInstance}
            taxonomy={taxonomy}
            activityTime={activityTime}
            />

            {importOpen && ImportDialog && (
                <ImportDialog
                onClose={() => setImportOpen(false)}
                onImport={handleImportMarkdown}
                photoPilot={photoPilot}
                />
            )}
            {importLoadError && (
                <div
                role="alert"
                data-import-load-error
                className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink shadow"
                >
                <span>Import couldn’t load. The app may have been updated: refresh the page to use it.</span>
                <button
                    type="button"
                    className="text-xs font-medium text-muted underline underline-offset-2 hover:text-strong"
                    onClick={() => setImportLoadError(false)}
                >
                    Dismiss
                </button>
                </div>
            )}
            </Shell>
        );
}
