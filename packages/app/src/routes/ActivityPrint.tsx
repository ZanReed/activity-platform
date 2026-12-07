// =============================================================================
// ActivityPrint.tsx — the /activity/:id/print route (S5.5 T4)
// -----------------------------------------------------------------------------
// A teacher-facing print page, rebuilt onto the viewer tree. It loads the
// activity's current working copy (same draft > published-version priority as
// the editor) and renders it through the SAME components a student gets, in
// print mode, in this page — not in an iframe.
//
// WHY THE IFRAME IS GONE (ruling D4A). The old page rendered the renderer's
// print document into an <iframe srcDoc> and printed the frame. That isolation
// existed because the renderer emits a whole HTML document with its own styles,
// which had to escape the app's Tailwind reset. The viewer needs none of it: it
// is a React tree whose print CSS already lives in this app, and the student
// route already prints in place — which is precisely the path S5's 51-case
// parity gate certifies. Keeping a second, serialized pipeline here would mean
// the teacher surface drifted on code the gate never runs.
//
// WHAT THE TEACHER SEES, AND WHAT THEY DO NOT. The preview mirrors the printed
// page's show/hide decisions (D24-C, viewer.css): the write-the-letter lines,
// number boxes and static figure twins are all visible here, and the live
// boards, selects and check chrome are not. Paper GEOMETRY — page size, margin,
// pagination — is not previewable on a screen and appears only once the browser
// print dialog opens. That is a smaller lie than a half-faithful facsimile.
//
// THE THREE DOCUMENTS ON THIS PAGE, and why there are three:
//
//   authored   the raw ActivityDocument, answers and all. Never rendered.
//   served     authored → REAL sanitizer → print shuffle. This is what the
//              components render, so they see exactly the shape they were
//              built for and cannot read an answer even by accident.
//   answerKey  extracted from the AUTHORED document, id-keyed, supplied
//              through a context this route mounts only when asked.
//
// The foldable is a SECOND surface on this page, and stays one: it is a duplex
// booklet whose panels are measured and imposed, which a flowing page cannot
// express. Since T5 it builds from the same viewer tree as the worksheet —
// rendered offscreen and captured — so the two surfaces no longer disagree
// about what a block looks like, they only disagree about the paper.
// =============================================================================

void import('../lib/clientErrors'); // the teacher-only error log, loaded beside the page (review C5 slice 4)
import type { Json } from '@activity/db-types';
import { trackRowWrite } from '../lib/pendingRowWrites';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import {
  parseStoredDocument,
  upgradeActivityDocument,
  type ActivityDocument,
  type PrintConfig,
} from '@activity/schema';
import {
  AnswerKeyProvider,
  PrintButton,
  ViewerContainer,
  applyPrintShuffles,
  createViewerStore,
  extractAnswerKey,
  printSeed,
  sanitizeActivityDocument,
} from '@activity/viewer';
import { seedForForm } from '@activity/viewer/seeded-print';
import '@activity/viewer/tokens.css';
import '@activity/viewer/viewer.css';
import './activityPrint.css';
import { supabase } from '../lib/supabase';
import {
    reloadOnceForStaleBuild,
    clearStaleBuildGuard,
} from '../lib/swRegistration';
import { buildFoldableDocument } from '../lib/foldable';
import { PermanentSaveError, useAutosave } from '../lib/useAutosave';
import SaveFailedNotice from '../components/SaveFailedNotice';
import { requestUpdatedAtStamp } from '../lib/updatedAtStamp';
import { PrintSettingsBody } from '../components/PrintSettingsBody';

type PrintLayout = 'worksheet' | 'foldable';

const UUID_RE =
/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type LoadState =
| { status: 'loading' }
| { status: 'not_found' }
| { status: 'error'; message: string }
| { status: 'ready'; doc: ActivityDocument };

interface ActivityLoadRow {
    id: string;
    title: string;
    draft_content: unknown;
    current_version_id: string | null;
}

/** How many times a print-settings write re-reads and re-merges when the row
 * moved under it before it gives up (and useAutosave retries later). */
const PRINT_MERGE_TRIES = 3;

/** The sentence when the published version this page would build on cannot be
 * upgraded to this build's schema (D23C; review C7 follow-up). */
const PRINT_UNREADABLE_VERSION =
    'Print settings can’t be saved: this activity’s published version can’t be read by this version of the app. Refresh the page and try again.';

/**
 * One read-merge-write of `meta.print` (D20A + review C10). Returns false when
 * the row changed between the read and the write — the guarded update matched
 * nothing, so nothing was written and the caller merges again.
 */
async function mergePrintOnce(id: string, print: PrintConfig): Promise<boolean> {
    const { data, error: readErr } = await supabase
        .from('activities')
        .select('draft_content, current_version_id, updated_at')
        .eq('id', id)
        .is('deleted_at', null)
        .maybeSingle();
    if (readErr) throw readErr;
    if (!data) throw new PermanentSaveError('This activity is no longer available.');

    const row = data as { draft_content: unknown; current_version_id: string | null; updated_at: string };
    // No draft (published, never edited since): build on the CURRENT published
    // version, read now. Not the document this page loaded: a republish in
    // another tab since then clears the draft, and writing the mount-time
    // document back would silently undo it (review C10's Fable pass). Creating
    // the draft is correct — it mirrors what any editor edit does.
    let base: unknown = row.draft_content;
    if (base === null) {
        if (!row.current_version_id) {
            throw new PermanentSaveError('This activity has no content to save print settings into.');
        }
        const { data: version, error: vErr } = await supabase
            .from('activity_versions')
            .select('content')
            .eq('id', row.current_version_id)
            .single();
        if (vErr || !version) throw vErr ?? new Error('Could not read the published version.');
        try {
            base = upgradeActivityDocument((version as { content: unknown }).content).doc;
        } catch (err) {
            throw new PermanentSaveError(PRINT_UNREADABLE_VERSION, err instanceof Error ? err.message : String(err));
        }
    }
    // The MERGED document is validated, so the sentence can name the place
    // (review C7 follow-up: it used to say "failed validation" and the page
    // showed nothing), and a bad print value is caught before it is written.
    // The words for a failure load only when one happens: saveFailure.ts and
    // its block-name table were +2.3 KiB gz on the print journey (perf budget).
    const draft = (typeof base === 'object' && base !== null ? base : {}) as { meta?: object };
    const merged = { ...draft, meta: { ...draft.meta, print } };
    // The draft base is a stored row: retired shapes fold before the parse,
    // so the write-back holds them folded, as an editor save would (F1).
    const parsed = parseStoredDocument(merged);
    if (!parsed.success) {
        console.error('[activity] print settings: document failed validation; not saved', parsed.error.issues);
        const { describePrintSaveFailure } = await import('../lib/saveFailure');
        const { message, detail } = describePrintSaveFailure(merged, parsed.error.issues);
        throw new PermanentSaveError(message, detail);
    }
    const next = parsed.data;

    const { data: written, error } = await supabase
        .from('activities')
        .update({
            // A jsonb column: the generated `Json` has an index signature the document
            // interface lacks, so it is cast for the TYPE only (review C1 slice 4).
            draft_content: next as unknown as Json,
            ...requestUpdatedAtStamp(),
        })
        .eq('id', id)
        .eq('updated_at', row.updated_at)
        .select('updated_at');
    if (error) throw error;
    return (written ?? []).length > 0;
}

function Shell({ children }: { children: ReactNode }) {
    return (
        <main className="min-h-screen bg-surface-2 p-6">
        <div className="mx-auto max-w-5xl">{children}</div>
        </main>
    );
}

const LABEL_CLASS =
'text-xs font-semibold uppercase tracking-wide text-muted';
const FIELD_CLASS =
'w-full rounded-md border border-line-strong bg-canvas px-2 py-1.5 text-sm text-ink focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent';

export default function ActivityPrint() {
    const { id } = useParams();
    const [loadState, setLoadState] = useState<LoadState>({ status: 'loading' });
    // The editable, SAVED print config. Seeded from the loaded doc's meta.print;
    // edits autosave (see savePrint). null until the doc loads.
    const [print, setPrint] = useState<PrintConfig | null>(null);
    const [showAnswers, setShowAnswers] = useState(false);
    // Which arrangement to print. 1 is the default sheet; picking another
    // reshuffles everything the registry marks shufflable, deterministically,
    // so the same choice reprints the same paper.
    const [version, setVersion] = useState(1);
    const [layout, setLayout] = useState<PrintLayout>('worksheet');
    const [foldableHtml, setFoldableHtml] = useState('');
    const [foldableStatus, setFoldableStatus] = useState<
    'idle' | 'building' | 'error'
    >('idle');

    useEffect(() => {
        if (!id || !UUID_RE.test(id)) {
            setLoadState({ status: 'not_found' });
            return;
        }
        let cancelled = false;
        (async () => {
            const { data, error } = await supabase
            .from('activities')
            .select('id, title, draft_content, current_version_id')
            .eq('id', id)
            .is('deleted_at', null)
            .maybeSingle();
            if (cancelled) return;

            if (error) {
                setLoadState({ status: 'error', message: error.message });
                return;
            }
            if (!data) {
                // Also the not-my-activity case: RLS filters rows this teacher
                // cannot read, so a foreign id is indistinguishable from a
                // missing one — which is the correct thing to tell them.
                setLoadState({ status: 'not_found' });
                return;
            }

            const row = data as ActivityLoadRow;

            // Same load priority as the editor: the in-progress draft is the
            // teacher's current working copy and the most likely thing they
            // want to print; fall back to the published version when there's
            // no draft (post-publish, pre-edit).
            let raw: unknown;
            if (row.draft_content !== null) {
                raw = row.draft_content;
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
                        message: "Couldn't load this activity's content to print.",
                    });
                    return;
                }
                raw = (versionData as { content: unknown }).content;
            } else {
                setLoadState({
                    status: 'error',
                    message: 'This activity has no content to print yet.',
                });
                return;
            }

            // Through the upgrade seam BEFORE validating (ruling D23C). A no-op
            // today — there are zero schema migrations — but the day the first
            // one lands, an old draft would otherwise fail this parse and the
            // teacher would be told their content "could not be read" with no
            // hint that it is simply older than this build.
            try {
                const { doc } = upgradeActivityDocument(raw);
                // Parsed, so this build can read it: release the single reload
                // retry for the next deploy (see swRegistration).
                clearStaleBuildGuard();
                setLoadState({ status: 'ready', doc });
                setPrint(doc.meta.print);
            } catch {
                // SAME CAUSE AS THE EDITOR ROUTE, and it has to be handled in
                // both or Print becomes the dead end the editor stopped being:
                // a page load served the precached index.html after a deploy
                // that added a block type, so THIS BUILD's schema cannot read a
                // document that is perfectly valid. One reload adopts the new
                // build; if that has already been spent, the message below is
                // the honest answer.
                if (reloadOnceForStaleBuild()) return;
                setLoadState({
                    status: 'error',
                    message: "This activity's content could not be read.",
                });
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [id]);

    const doc = loadState.status === 'ready' ? loadState.doc : null;

    // The AUTHORED document with the (editable) print config applied. Answers
    // still in it; never rendered directly.
    const authoredDoc = useMemo<ActivityDocument | null>(() => {
        if (!doc || !print) return null;
        return { ...doc, meta: { ...doc.meta, print } };
    }, [doc, print]);

    // Seeded values (wishlist #6, R9): print is the third — and only
    // CLIENT-side — substitution surface, seeded with printSeed so the
    // existing "Version 2, 3, …" selector doubles as the A/B mechanism (D6):
    // each version prints ITS OWN numbers and the matching key.
    // D65 (DE-18): one seam for the whole printing — activity values AND the
    // DoL section's own (form 1: the sheet a class sits), so a printed DoL
    // never shows `{p}` or `\seed{p}`. Each "Version N" draws its own.
    const seeded = useMemo(() => {
        if (!authoredDoc || !id) return null;
        return seedForForm(authoredDoc, printSeed(id, version), 1);
    }, [authoredDoc, id, version]);

    // What the components actually render: the REAL sanitizer, then the print
    // shuffle, then the seeded-value walk (values are per-printing, exactly
    // like the shuffle arrangement). The sanitizer is what lets every
    // component keep its SanitizedActivityDocument typing here; the shuffle is
    // D15A — an ordering question printed in authored order is a printed
    // answer key.
    const servedDoc = useMemo(() => {
        if (!seeded || !id) return null;
        return applyPrintShuffles(
            sanitizeActivityDocument(seeded.served),
            printSeed(id, version),
        );
    }, [seeded, id, version]);

    // The teacher's answers, extracted from the AUTHORED document and carried
    // beside the served one. Only mounted while Show answers is on.
    // Seeded activities substitute BOTH walks first: prose/data (so a data
    // plot's key is computed from this printing's dataset) and the answer-key
    // strings (so the key sheet reads "10.5", never "a*p").
    const answerKey = useMemo(
        () => (seeded ? extractAnswerKey(seeded.keyed) : null),
        [seeded],
    );

    // An INERT store (finding F3). ViewerContainer needs one, but nothing on
    // this page checks work or belongs to a student: the check service throws
    // if anything ever reaches it, which is louder than silently pretending to
    // grade, and the ids are placeholders because no work is persisted from
    // here. Built once — a new store per render would reset block state.
    const store = useMemo(
        () =>
            createViewerStore({
                userId: 'teacher-print-preview',
                activityId: id ?? 'preview',
                versionId: 'preview',
                checkService: {
                    checkSection: () =>
                        Promise.reject(
                            new Error(
                                'the print preview never checks work (ActivityPrint is inert)',
                            ),
                        ),
                    fetchReleasedFeedback: () =>
                        Promise.reject(
                            new Error(
                                'the print preview never fetches feedback (ActivityPrint is inert)',
                            ),
                        ),
                },
            }),
        [id],
    );

    // Persist a print-config edit to the activity's draft.
    //
    // RE-FETCH, THEN MERGE ONLY meta.print (ruling D20A). The previous version
    // wrote back the whole document this tab loaded, so a teacher with the
    // editor open in another tab could lose editor work by nudging a margin
    // here — silently, with no error and no trace. Print settings are the only
    // thing this page owns, so they are the only thing it writes.
    //
    // AND ONLY OVER THE ROW IT READ (review C10). The write is guarded by the
    // updated_at it re-fetched, so an editor save landing between the read
    // and the write is not overwritten: the guard matches nothing, and the
    // merge runs again on the newer draft. A few tries, then a plain error
    // (useAutosave retries it) — print settings never win by overwriting.
    const writePrintNow = useCallback(async () => {
        if (!id || !print) return;
        for (let attempt = 0; attempt < PRINT_MERGE_TRIES; attempt++) {
            if (await mergePrintOnce(id, print)) return;
        }
        throw new Error('The activity kept changing while print settings saved; trying again.');
    }, [id, print]);
    // G-8: registered, so the editor opened straight after this page waits
    // for it before reading the row (lib/pendingRowWrites.ts).
    const savePrint = useCallback(
        () => (id ? trackRowWrite(id, writePrintNow()) : writePrintNow()),
        [id, writePrintNow],
    );

    const {
        status: saveStatus,
        permanentError,
        permanentDetail,
        retry: retrySave,
    } = useAutosave(
        print ? JSON.stringify(print) : null,
        savePrint,
    );

    // Journal foldable — composed from the VIEWER tree (T5 re-pointed it in
    // the same slice that wrote the old "until T5" promise here; the comment
    // outlived its own fulfilment for a slice generation — A27/P5). Rebuilt
    // whenever its inputs change while active.
    useEffect(() => {
        if (layout !== 'foldable' || !authoredDoc) return;
        let cancelled = false;
        // DEBOUNCED (ruling D14A). A build is now a full offscreen React render
        // plus a readiness wait plus an iframe measure, and dragging a spacing
        // control fires one per keystroke. The cancelled guard already threw
        // stale RESULTS away; this stops the work from starting.
        const timer = setTimeout(() => {
            setFoldableStatus('building');
            buildFoldableDocument(authoredDoc, {
                showAnswers,
                version,
                ...(id ? { activityId: id } : {}),
            })
            .then((built) => {
                if (cancelled) return;
                setFoldableHtml(built);
                setFoldableStatus('idle');
            })
            .catch(() => {
                if (!cancelled) setFoldableStatus('error');
            });
        }, 300);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [layout, authoredDoc, showAnswers, id, version]);

    if (loadState.status === 'loading') {
        return (
            <Shell>
            <p className="text-muted">Loading…</p>
            </Shell>
        );
    }
    if (loadState.status === 'not_found') {
        return (
            <Shell>
            <h1 className="text-2xl font-bold text-ink">
            Activity not found
            </h1>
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
            Couldn't open this activity for printing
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

    const worksheet =
        servedDoc && showAnswers && answerKey ? (
            <AnswerKeyProvider answers={answerKey}>
            <ViewerContainer
            document={servedDoc}
            store={store}
            mode="print"
            {...(version > 1 ? { printVersion: version } : {})}
            // The teacher guide (D50, TG-5) is AUTHORED-doc data: the served
            // doc never carries it. Page one of the answer-key copy only —
            // never the student copy, never the foldable.
            {...(authoredDoc?.teacherGuide ? { teacherGuide: authoredDoc.teacherGuide } : {})}
            />
            </AnswerKeyProvider>
        ) : servedDoc ? (
            <ViewerContainer
            document={servedDoc}
            store={store}
            mode="print"
            {...(version > 1 ? { printVersion: version } : {})}
            />
        ) : null;

    // status === 'ready' — doc is set.
    return (
        <main className="activity-print min-h-screen bg-surface-2 p-6">
        <div className="mx-auto max-w-5xl">
        <div className="activity-print__chrome flex items-center justify-between">
        <Link
        to={`/activity/${id}`}
        className="text-sm font-medium text-muted underline underline-offset-2 hover:text-strong"
        >
        ← Back to editor
        </Link>
        <h1 className="truncate text-lg font-bold text-ink">
        {loadState.doc.meta.title}
        </h1>
        </div>

        <div className="activity-print__layout mt-4 grid gap-6 md:grid-cols-[260px_1fr]">
        {/* Controls. Marked as route chrome so the print rule in index.css
            can take the whole sidebar off the page in one place, rather than
            each control remembering to hide itself. */}
        <aside className="activity-print__chrome flex flex-col gap-4 rounded-lg border border-line bg-canvas p-4">
        {layout === 'worksheet' ? (
            // The viewer's own Print action: it waits for pending math, fonts
            // and images to settle before opening the dialog, bounded, and
            // prints anyway on expiry (S5-2). A student who cannot print is
            // worse off than one missing a figure, and the same is true here.
            <PrintButton />
        ) : (
            <button
            type="button"
            onClick={() => {
                const frame = document.querySelector<HTMLIFrameElement>(
                    '.activity-print__foldable',
                );
                frame?.contentWindow?.focus();
                frame?.contentWindow?.print();
            }}
            className="rounded-md bg-accent-strong px-3 py-2 text-sm font-semibold text-white hover:bg-accent-stronger"
            >
            Print
            </button>
        )}

        <label className="block">
        <span className={LABEL_CLASS}>Layout</span>
        <select
        className={`${FIELD_CLASS} mt-1`}
        value={layout}
        onChange={(e) => setLayout(e.target.value as PrintLayout)}
        >
        <option value="worksheet">Worksheet (full page)</option>
        <option value="foldable">Journal foldable</option>
        </select>
        </label>

        {layout === 'foldable' && (
            <div className="rounded-md border border-warning-border bg-warning-bg p-2.5 text-xs text-warning-stronger">
            <p className="font-semibold">Print double-sided to fold.</p>
            <p className="mt-1">
            In the print dialog choose <strong>two-sided</strong> and{' '}
            <strong>flip on long edge</strong>, then fold each sheet down the
            middle. The blank tab glues into the journal.
            </p>
            {foldableStatus === 'building' && (
                <p className="mt-1 text-warning-text">Laying out pages…</p>
            )}
            {foldableStatus === 'error' && (
                <p className="mt-1 font-medium text-danger-strong">
                Couldn't lay out the foldable. Try a different paper size or
                margin.
                </p>
            )}
            </div>
        )}

        <label className="block">
        <span className={LABEL_CLASS}>Version</span>
        <select
        className={`${FIELD_CLASS} mt-1`}
        value={version}
        onChange={(e) => setVersion(Number(e.target.value))}
        >
        {[1, 2, 3, 4].map((n) => (
            <option key={n} value={n}>
            {n === 1 ? 'A (default)' : `${String.fromCharCode(64 + n)}`}
            </option>
        ))}
        </select>
        </label>

        {/* Outside the version-1 conditional on purpose (A23): version 1 IS
            shuffled too (pinned by printShuffle.test), so the teacher printing
            the default sheet with answers needs this warning exactly as much. */}
        <p className="text-xs text-muted">
        {version > 1 && (
            <>
            Version {String.fromCharCode(64 + version)} shuffles the questions
            that can be shuffled.{' '}
            </>
        )}
        Print the answer key from the same version as the worksheet — and
        reprint keys after editing the activity, since a change to the
        questions changes the arrangement.
        </p>

        <label className="flex items-center gap-2 text-sm text-strong">
        <input
        type="checkbox"
        checked={showAnswers}
        onChange={(e) => setShowAnswers(e.target.checked)}
        />
        <span>Show answers (answer key)</span>
        </label>
        {authoredDoc?.teacherGuide && (
            <p className="-mt-1 text-xs text-muted">
            The answer key starts with the teacher guide on its own page.
            </p>
        )}

        <div className="border-t border-line pt-3">
        <div className="flex items-center justify-between">
        <span className={LABEL_CLASS}>Print layout</span>
        {saveStatus === 'saving' && (
            <span className="text-xs text-muted">Saving…</span>
        )}
        {saveStatus === 'saved' && (
            <span className="text-xs text-muted">Saved</span>
        )}
        </div>
        {saveStatus === 'error' && (
            // The editor's notice (review C7): a save that can never succeed
            // as it stands says why and where; one that can says so and
            // offers Retry now. It used to read only "Couldn't save".
            <div className="mt-2 flex justify-end" data-save-status="error">
            <SaveFailedNotice
            permanentError={permanentError}
            permanentDetail={permanentDetail}
            failedText="Not saved. Trying again…"
            retryText="Retry now"
            onRetry={retrySave}
            />
            </div>
        )}
        {print && (
            <div className="mt-3">
            <PrintSettingsBody
            meta={{ ...loadState.doc.meta, print }}
            onChange={(next) => setPrint(next.print)}
            />
            </div>
        )}
        </div>
        </aside>

        {/* The preview IS the print source for the worksheet: what prints is
            this subtree, so there is nothing to keep in sync. */}
        <div className="activity-print__sheet rounded-lg border border-line-strong bg-canvas p-6 shadow-sm">
        {layout === 'foldable' ? (
            <iframe
            title="Foldable preview"
            srcDoc={foldableHtml}
            className="activity-print__foldable h-[80vh] w-full"
            />
        ) : (
            worksheet
        )}
        </div>
        </div>
        </div>
        </main>
    );
}
