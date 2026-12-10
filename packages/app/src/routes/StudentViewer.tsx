// =============================================================================
// StudentViewer — the student-facing route (S3)
// -----------------------------------------------------------------------------
// The thing every other S3 piece was built for: a real activity, fetched from
// the read API, mounted for a signed-in student.
//
// The screens, in the order a student meets them (design rulings in brackets):
//
//  1. PRE-AUTH [3.2A] — signed out, we still show WHAT this is: "Mrs Jafari's
//     Linear Systems", from the anonymous meta endpoint. A bare sign-in wall
//     tells a student nothing about whether they even have the right link.
//  2. SKELETON [1.2A] — a paper card with shimmer rows while content loads,
//     escalating after ~8s to "this is taking longer than usual" + Retry,
//     because a spinner that never resolves is indistinguishable from a hang.
//  3. THE WORKSHEET — ViewerContainer over the served document.
//  4. FAILURE STATES [Q3A] — one screen per ViewerErrorKind, each saying what
//     happened and what to do. Never a white screen, never a raw status.
//
// Checking uses the real HTTP client against the grading endpoint, which does
// not exist until S4. That is deliberate and visible: a check attempt fails
// into the store's designed "Couldn't check — try again" state while every
// answer stays intact. Reading and answering work today; grading lights up
// when the RPC deploys, with no change here.
// =============================================================================

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  Suspense,
  lazy,
  useState, useRef, useSyncExternalStore } from 'react';
import { MARKS, markOnce, preloadGraphKitIfNeeded, preloadMathIfNeeded } from '@activity/viewer';

// UI review G-1: the idle warning bar, loaded when it is needed (see below).
const IdleBar = lazy(() => import('../components/IdleBar'));
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import type { ViewerEntryState } from '../lib/viewerEntry';
import {
  PrintButton,
  activityTypeLabel,
  ToolCluster,
  ViewerContainer,
  setVideoLink,
  setPhotoLink,
  setPhotoUploadGate,
  stopPhotoUploads,
  deletePhotoStore,
  bufferedLocalPhotoIds,
  ViewerLoadError,
  createBrowserConnectivity,
  createCheckQueue,
  createHttpCheckService,
  createReadClient,
  createTabLock,
  createViewerBuffer,
  createViewerStore,
  restoreEarlierWork,
  findUnsentWork,
  indexDocument,
  questionCount,
  unansweredItems,
  loadAnyCachedDocument,
  loadCachedDocument,
  openableCachedDocument,
  saveCachedDocument,
  sweepForeignStorage,
  sweepOrphanVersions,
} from '@activity/viewer';
import type {
  ActivityMeta,
  ServedActivity,
  ViewerErrorKind,
} from '@activity/viewer';
import '@activity/viewer/tokens.css';
import '@activity/viewer/viewer.css';
import { functionsBase, storageBase, supabase, supabaseAnonKey } from '../lib/supabase';
import { TEXT_SCALES, scrollBelowTopbar, useResumePlace, useTextScale } from '../lib/studentViewPrefs';
import {
  CHECK_ACTIVITY_FUNCTION,
  GET_ACTIVITY_FUNCTION,
  edgeFunctionUrl,
} from '../lib/edgeFunctions';
import { fetchMyCheckedSectionIds, fetchReleasedFeedbackRows } from '../lib/grading';
import { NO_HELP, fetchHelpState, type HelpState } from '../lib/helpRequests';
// S9: the button and its ask/withdraw calls load only when there is someone
// to ask (shell budget); the shell carries the state read alone.
const AskTeacher = lazy(() => import('../components/AskTeacher'));
import { useSession } from '../lib/SessionContext';
import { signIn, signInAgain, markIdleSignOut } from '../lib/auth';
import { SCHOOL_ACCOUNT } from '../lib/authProviders';
import { SignInButtons } from '../components/SignInButtons';
import { signOutEverything, watchIdleSignOut } from '../lib/studentAuth';
import { SLOW_LOAD_MS } from '../lib/slowLoad';
import { studentGlossaryCache } from '../lib/glossaryService';
import { SignInFailedCard, useAuthCallbackError } from '../components/AuthScreens';

// D64 VP-7: the served document has no URL, so the clip's chunk asks the server's
// gate through this. It is all the shell pays, and it has no room for more.
setVideoLink({ client: supabase as never, checkUrl: () => edgeFunctionUrl(functionsBase(), CHECK_ACTIVITY_FUNCTION) });
// Media submissions slice 2: the photo block's lazy chunk reserves, uploads and
// signs through this (raw fetch — storage-js is stubbed, CLAUDE.md).
setPhotoLink({ client: supabase as never, storageBase: () => storageBase(), anonKey: () => supabaseAnonKey() });

// functionsBase comes from lib/supabase (A21) — the one env-read site, so
// this route's tests stay env-independent by mocking that module.

/**
 * This route's sign-in options, shared by the pre-auth gate (one button per
 * provider) and the expired-session / sign-in-again buttons (the provider
 * this browser last used) — through the app-wide helper (identity slice E-10)
 * so the district hint reaches this student surface too. `redirectTo` is the
 * current URL so a student lands back on the activity they were doing.
 */
function viewerSignInOptions() {
  return { redirectTo: window.location.href, includeDistrictHint: true };
}

function signInAgainHere(): Promise<unknown> {
  return signInAgain(viewerSignInOptions());
}

/** localStorage, or null in a profile that forbids it. Every on-device feature
 * here is an enhancement: none of them may take the worksheet down with them. */
function safeStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
// SLOW_LOAD_MS: shared from lib/slowLoad since the identity slice (design
// OV#8) — the role gate and join call escalate on the same clock as this
// skeleton (ruling 1.2A).

type LoadState =
  | { phase: 'loading' }
  | {
      phase: 'ready';
      served: ServedActivity;
      /**
       * How we got this document, which is the only thing distinguishing three
       * screens that otherwise look identical (S6-5 / S6-9):
       *   'network' — normal.
       *   'offline' — served from the on-device copy because the network was
       *      unreachable. The worksheet is real; the banner says why it is not
       *      being refreshed.
       *   'pinned'  — a SUPERSEDED version, rendered on purpose because the
       *      student's unsent work belongs to it. A teacher republished; we do
       *      not throw that work away to show them the newer text.
       */
      source: 'network' | 'offline' | 'pinned';
    }
  | { phase: 'error'; kind: ViewerErrorKind; message: string };

export default function StudentViewer() {
  const { activityId = '' } = useParams();
  // PA-7: opened from a class's Today list, the way back is that list. The
  // viewer knows nothing about periods; the link is passed in.
  // E-5 (R8a): opened from a class's list, the completion panel links to that
  // class's progress page. Both arrive as router state (lib/viewerEntry.ts).
  const entry = useLocation().state as ViewerEntryState | null;
  const backToToday = entry?.back;
  const entryClassId = entry?.classId;
  const navigate = useNavigate();
  const { session, loading: sessionLoading } = useSession();
  // WHO is signed in, as a string: the only thing about the session the
  // effects below should react to.
  const sessionUserId = session?.user.id ?? null;
  const [state, setState] = useState<LoadState>({ phase: 'loading' });
  const [meta, setMeta] = useState<ActivityMeta | null>(null);
  const [slow, setSlow] = useState(false);
  const [attempt, setAttempt] = useState(0);
  /** Their unsent work belongs to a version this device no longer has. */
  const [strandedNotice, setStrandedNotice] = useState(false);
  /** The session died while they were working (2.3A). Passive, never a modal. */
  const [authExpired, setAuthExpired] = useState(false);
  const [idlePrompt, setIdlePrompt] = useState(false);

  // The 2.4A idle wiring (identity slice D-10; closes cutover gate C2 with
  // the student e2e row): a live session on a shared Chromebook between
  // periods is the threat. Prompt after the quiet stretch; escalation signs
  // out for real (signOutEverything — the S6-6 contract) and flags the
  // signed-out Home so it can say what happened.
  useEffect(() => {
    if (!sessionUserId) return;
    const watcher = watchIdleSignOut({
      onPrompt: () => setIdlePrompt(true),
      onDismiss: () => setIdlePrompt(false),
      onEscalate: async () => {
        markIdleSignOut();
        await signOutEverything();
      },
    });
    return () => {
      setIdlePrompt(false);
      watcher.stop();
    };
  }, [sessionUserId]);
  // Storage failure (D4): the buffer's status port, finally wired — quota or
  // an unavailable store means work is NOT being saved, and silence here was
  // the one S6 failure mode with no visible symptom.
  const [storageFailure, setStorageFailure] = useState<
    'quota-exceeded' | 'unavailable' | null
  >(null);
  // Stale-version advisory (D9): mirrored from the store so the ROUTE's dedup
  // chain owns it — it used to render inside ViewerContainer, independently,
  // which is how a pinned student got opposite advice.
  const [newerVersionId, setNewerVersionId] = useState<string | null>(null);

  // The token is read through a REF, so this callback — and the read client
  // and store built on it — keep their identity when the token is refreshed.
  // Keyed on `session`, an hourly TOKEN_REFRESHED rebuilt the read client,
  // re-ran the content load and replaced the store under a working student:
  // the same reload the tab-return bug caused, on a timer (2026-10-04).
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const getAccessToken = useCallback(
    () => sessionRef.current?.access_token ?? null,
    [],
  );

  const readClient = useMemo(
    () =>
      createReadClient({
        baseUrl: edgeFunctionUrl(functionsBase(), GET_ACTIVITY_FUNCTION),
        getAccessToken,
      }),
    [getAccessToken],
  );

  // Pre-auth metadata: fetched WITHOUT a session so the signed-out screen can
  // name the activity. Harmless to fetch when signed in too (it is the same
  // two fields), but we only need it before sign-in.
  useEffect(() => {
    if (!activityId || sessionUserId) return;
    let cancelled = false;
    void readClient
      .fetchMeta(activityId)
      .then((m) => {
        if (!cancelled) setMeta(m);
      })
      .catch(() => {
        // A failed meta lookup is not worth a screen of its own — the sign-in
        // prompt still works, just without the activity's name.
      });
    return () => {
      cancelled = true;
    };
  }, [activityId, sessionUserId, readClient]);

  // Content load, once signed in.
  useEffect(() => {
    if (sessionLoading || !sessionUserId || !activityId) return;
    let cancelled = false;
    setState({ phase: 'loading' });
    setSlow(false);
    // A notice from the last load (another activity, or before a retry) is
    // not this load's: only the branch below that finds stranded work sets it.
    setStrandedNotice(false);
    const slowTimer = setTimeout(() => {
      if (!cancelled) setSlow(true);
    }, SLOW_LOAD_MS);

    const userId = sessionUserId;

    void readClient
      .load(activityId, {
        // ONE request (efficiency audit #9 and item 5): name the device's
        // newest usable copy; the server says whether it is still current, and
        // only otherwise sends the document. Per student, so a seeded
        // activity's copy is this student's own numbers; never a DoL copy
        // (its form changes over time — openableCachedDocument skips it).
        have: () => {
          const storage = safeStorage();
          // A CachedDocument IS a served activity plus bookkeeping fields.
          return storage
            ? (openableCachedDocument(storage, userId, activityId) as ServedActivity | null)
            : null;
        },
      })
      .then((served) => {
        if (cancelled) return;

        // EARLIEST POSSIBLE MOMENT to learn this document needs math (S8 T7).
        // Before this line the KaTeX fetch could not start until React had
        // rendered the tree and a math component had mounted; the document
        // already knew, ~a render earlier. Fire-and-forget, and a no-op for a
        // document with no math — the chunk stays lazy and conditional.
        preloadMathIfNeeded(served.document);
        // The same pattern for the HEAVIER chunk (A20): graph-kit's import
        // used to fire from inside the mounting kit surface, a full render
        // later than the document knowing it holds graph blocks.
        preloadGraphKitIfNeeded(served.document);

        const storage = safeStorage();

        // Keep the document we were just served. This is what makes the
        // offline branch below and the republish branch here possible at all.
        if (storage) saveCachedDocument(storage, userId, served);

        // THE REPUBLISH PATH (ruling S6-9). The student has unsent work — or a
        // queued check — on a version the teacher has since replaced. Its block
        // ids do not exist in the new version, so "just load the new one"
        // silently strands that work.
        const stranded = storage
          ? findUnsentWork(storage, {
              userId,
              activityId,
              versionId: served.versionId,
            })
          : null;
        if (stranded && storage) {
          const pinned = loadCachedDocument(
            storage,
            userId,
            activityId,
            stranded.versionId,
          );
          if (pinned) {
            // Their pinned version is a DIFFERENT document from the one just
            // served, so ask it about math too rather than assuming the two
            // versions agree. Idempotent when the served copy already started
            // the fetch.
            preloadMathIfNeeded(pinned.document);
            preloadGraphKitIfNeeded(pinned.document);
            // We still have their version. Render it, let the queue fire
            // against it (the grader accepts non-current versions by design),
            // and let the stale banner offer the move on THEIR terms.
            setState({
              phase: 'ready',
              source: 'pinned',
              served: {
                activityId,
                versionId: pinned.versionId,
                versionNum: pinned.versionNum,
                title: pinned.title,
                document: pinned.document as ServedActivity['document'],
              },
            });
            return;
          }
          // Their version is gone from this device, so it cannot be rendered.
          // Say so plainly and keep the blob — deleting it here would be the
          // silent loss this whole branch exists to prevent.
          setStrandedNotice(true);
        }

        setState({ phase: 'ready', source: 'network', served });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const kind =
          err instanceof ViewerLoadError ? err.kind : ('unknown' as ViewerErrorKind);

        // OFFLINE BOOT (ruling S6-5). The network is unreachable but this
        // device may still hold the document. A student who reopens on a dead
        // network should see their worksheet and their work, not an error
        // screen telling them something they already know.
        if (kind === 'offline') {
          const storage = safeStorage();
          const cached = storage
            ? loadAnyCachedDocument(storage, userId, activityId)
            : null;
          if (cached) {
            // Worth trying even here: the service worker runtime-caches hashed
            // assets, so a student who has opened a math activity before may
            // well have KaTeX on the device. If not, this fails silently and
            // the readable-LaTeX fallback renders, which is what offline math
            // did before this existed.
            preloadMathIfNeeded(cached.document);
            preloadGraphKitIfNeeded(cached.document);
            setState({
              phase: 'ready',
              source: 'offline',
              served: {
                activityId,
                versionId: cached.versionId,
                versionNum: cached.versionNum,
                title: cached.title,
                document: cached.document as ServedActivity['document'],
              },
            });
            return;
          }
        }

        setState({
          phase: 'error',
          kind,
          message: err instanceof Error ? err.message : 'Something went wrong',
        });
      })
      .finally(() => clearTimeout(slowTimer));

    return () => {
      cancelled = true;
      clearTimeout(slowTimer);
    };
  }, [activityId, sessionUserId, sessionLoading, readClient, attempt]);

  // One store per served VERSION: a republish mid-session means different
  // content, and carrying a store across that would attach answers to blocks
  // that may no longer exist.
  const versionId = state.phase === 'ready' ? state.served.versionId : null;
  // Identity is part of the store (S6-1): it keys the local-first buffer and
  // is re-checked when a persisted blob comes back in, so one student can
  // never resume another's work on a shared Chromebook.
  const userId = session?.user.id ?? null;
  const store = useMemo(() => {
    if (!versionId || state.phase !== 'ready' || !userId) return null;
    return createViewerStore({
      userId,
      activityId,
      versionId,
      checkService: createHttpCheckService({
        // A1: the name derives from the shared constant the e2e stubs also
        // import — never a retyped literal (history in lib/edgeFunctions.ts).
        checkUrl: edgeFunctionUrl(functionsBase(), CHECK_ACTIVITY_FUNCTION),
        // The get-feedback TOMBSTONE that stood here is discharged: 0034 made
        // released feedback a PostgREST RPC, so the dead Edge Function URL is
        // gone rather than merely unused. Checking stays an Edge Function
        // (it needs the grading engine server-side); reading feedback back is
        // an ordinary authed database read and now looks like one.
        releasedFeedback: fetchReleasedFeedbackRows,
        getAccessToken,
      }),
    });
    // state.phase is read above; versionId + userId are the identities that
    // matter (a different student on the same tab must get a different store).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activityId, versionId, userId, getAccessToken]);

  const glossarySource = useMemo(
    () => ({ activityId, cache: studentGlossaryCache() }),
    [activityId],
  );

  const servedDocument = state.phase === 'ready' ? state.served.document : null;

  // Whether THIS tab is the editable one. Starts true so the first paint is
  // the normal worksheet: the lock resolves within a frame in the common
  // single-tab case, and flashing a read-only banner at every student to
  // cover the rare second tab would be the wrong trade.
  const [tabHeld, setTabHeld] = useState(true);
  const [takeOver, setTakeOver] = useState<(() => void) | null>(null);

  /**
   * Released teacher feedback (0034 G5). Deliberately its OWN effect rather
   * than a step inside the local-first mount below: that effect returns early
   * when storage is unavailable (a locked-down school profile), and a student
   * on such a profile should still see their teacher's feedback.
   *
   * Fire-and-forget BY CONTRACT — loadReleasedFeedback never rejects, and
   * there is no failure state to render: a feedback read that fails looks
   * exactly like feedback that was never released, which is the behavior the
   * offline-reopen guarantee requires (G14).
   */
  useEffect(() => {
    if (!store) return;
    void store.loadReleasedFeedback();
  }, [store]);

  // S9 (0090, docs/design/ask-my-teacher.md): "Ask my teacher". Read once per
  // version and after each ask/withdraw, never polled (ST-9). A failed read
  // looks like "no one to ask", which simply hides the button — the
  // worksheet never waits on it.
  const [help, setHelp] = useState<HelpState>(NO_HELP);
  useEffect(() => {
    setHelp(NO_HELP);
    if (!versionId || !userId) return;
    let live = true;
    let retried = false;
    const cleanups: Array<() => void> = [];
    const read = (): Promise<void> =>
      fetchHelpState(versionId).then(
        (h) => {
          if (live) setHelp(h);
        },
        () => {
          // One retry when the student comes back to the tab or the network
          // returns (Fable review): a single blip must not hide the button
          // for the whole visit.
          if (!live || retried) return;
          retried = true;
          const again = () => {
            if (document.visibilityState !== 'visible') return;
            window.removeEventListener('online', again);
            document.removeEventListener('visibilitychange', again);
            if (live) void read();
          };
          window.addEventListener('online', again);
          document.addEventListener('visibilitychange', again);
          cleanups.push(() => {
            window.removeEventListener('online', again);
            document.removeEventListener('visibilitychange', again);
          });
        },
      );
    void read();
    return () => {
      live = false;
      for (const c of cleanups) c();
    };
  }, [versionId, userId]);
  const helpAside = useMemo(() => {
    if (!help.canAsk || !versionId || !servedDocument) return undefined;
    // No asking during an assessment (author ruling 2026-11-16): a locked
    // activity or an exam already reads can_ask false; a DoL group gets no
    // button (ask_teacher refuses it too).
    const dolIds = new Set(
      indexDocument(servedDocument).sections.filter((sec) => sec.dol).map((sec) => sec.sectionId),
    );
    return (sectionIds: readonly string[]) =>
      sectionIds[0] && !sectionIds.some((id) => dolIds.has(id)) ? (
        <Suspense fallback={null}>
          <AskTeacher versionId={versionId} sectionId={sectionIds[0]} state={help} onState={setHelp} />
        </Suspense>
      ) : null;
  }, [help, versionId, servedDocument]);

  /**
   * LOCAL-FIRST MOUNT (S6 V1 + V2). Everything on-device hangs off this one
   * effect so its lifetime is exactly the store's: a new student, or a new
   * version, tears the whole thing down and builds a fresh one.
   *
   *   boot sweeps ──► hydrate ──► subscribe(save) ──► queue.start()
   *
   * Order matters. The sweeps run BEFORE the buffer is read: if the previous
   * student's blob is still on this Chromebook, it has to be gone before
   * anything tries to load work for this activity. Hydrate then runs before
   * the save subscription, so restoring state can't immediately re-persist a
   * copy of what it just read.
   */
  useEffect(() => {
    if (!store || !userId || !versionId || !servedDocument) return;

    const storage = safeStorage();
    if (!storage) return; // locked-down profile: run without a buffer

    // The crash-without-signout path, and the republish accumulation path.
    // The GC deliberately spares a superseded version that still holds unsent
    // work (S6-9) — the load effect above has already decided what to do with
    // it, and collecting it here would undo that decision.
    const foreign = sweepForeignStorage(storage, userId);
    sweepOrphanVersions(storage, { userId, activityId, versionId });
    // Slice 2b (Fable review): another student's work was left on this device
    // (a crash, a closed lid), so their waiting photos may be too, in
    // IndexedDB, which the prefix sweep cannot reach. Wipe the photo store
    // now rather than whenever a photo question happens to mount — unless
    // THIS student has photos of their own waiting, in which case the photo
    // chunk's per-entry sweep removes only the other student's.
    if (foreign.length > 0 && bufferedLocalPhotoIds(storage, userId).size === 0) void deletePhotoStore();

    // Scoped per (student, activity): a second tab on a DIFFERENT activity is
    // not a conflict, and two students on one machine must not block each
    // other. Version is deliberately out — two tabs on two versions of the
    // same activity still write buffers that would fight.
    // Declared before the lock so its onChange can re-hydrate through it;
    // assigned right after createViewerBuffer below.
    let buffer: ReturnType<typeof createViewerBuffer> | null = null;
    let everHeld = false;

    const lock = createTabLock({
      name: `activity-viewer:lock:${userId}:${activityId}`,
      onChange: (held) => {
        // THE HANDBACK RE-HYDRATE (eng review D6/D28). Regaining the lock —
        // the thief tab closed — must not re-grant write authority over the
        // state THIS tab has held in memory since boot: everything the other
        // tab wrote would be clobbered on the next keystroke (or none: dirty
        // state survives refused writes and flushes on dispose). Storage wins,
        // deliberately: this tab's writes were refused the whole time it
        // didn't hold the lock, so its divergence is exactly the stale part.
        // Re-hydrating BEFORE setTabHeld re-enables input closes the window.
        // (First acquisition is not a regain — the mount path below hydrates.)
        if (held && everHeld && buffer) {
          const latest = buffer.load();
          if (latest) store.hydrate(latest);
        }
        if (held) everHeld = true;
        setTabHeld(held);
      },
    });

    buffer = createViewerBuffer({
      storage,
      userId,
      activityId,
      versionId,
      serialize: () => store.serialize(),
      // The write gate (outside-voice #7, tightened by D28). A tab that lost
      // the lock stops WRITING, not just typing — otherwise closing it hours
      // later would flush its stale state over whatever the live tab has
      // since done. This gates every write INCLUDING the dispose/hide flush.
      // Honest residual: Web Locks reports the steal asynchronously, so a
      // flush landing in the notification gap can still write once — after
      // which the thief's next save overwrites it, and the regain re-hydrate
      // above never reads this tab's memory as truth. Post-notification,
      // nothing lands (the steal-direction e2e row pins exactly that).
      canWrite: () => lock.isHeld(),
      onStatusChange: (st) => setStorageFailure(st === 'ok' ? null : st),
    });
    const restored = buffer.load();
    if (restored) store.hydrate(restored);

    const unsubscribe = store.subscribe(() => buffer.save());

    const index = indexDocument(servedDocument);
    const queue = createCheckQueue({
      store,
      resolveItems: (sectionId) => index.bySection[sectionId]?.items ?? null,
      connectivity: createBrowserConnectivity(),
      // Refresh before firing, never after a 401 (outside-voice #8). getSession
      // renews an expired token when a refresh token is still valid; a false
      // here parks the queue instead of burning the attempt.
      ensureSession: async () => {
        try {
          const { data } = await supabase.auth.getSession();
          const ok = data.session !== null;
          // A recovered session takes the banner down without the student
          // having to do anything — the common case after a laptop wakes up.
          if (ok) setAuthExpired(false);
          return ok;
        } catch {
          return false;
        }
      },
      // 2.3A: passive banner, never a blocking modal. Their work keeps saving
      // locally the whole time; only the CHECK is waiting on a session.
      onAuthRequired: () => setAuthExpired(true),
    });

    // The OTHER way a session dies: a check the student pressed themselves
    // comes back 401. That is the same event as the queue's — "you are signed
    // out" — and 2.3A says a student meets it as one passive banner, not as a
    // per-section error in one case and a banner in the other. Watching the
    // store here is what makes the two paths converge.
    const unwatchAuth = store.subscribe(() => {
      const snapshot = store.getState();
      const expired = Object.values(snapshot.sections).some(
        (status) => status.phase === 'error' && status.kind === 'unauthenticated',
      );
      if (expired) setAuthExpired(true);
      // D9: the check-response advisory, surfaced through the route's chain.
      setNewerVersionId(snapshot.newerVersionId ?? null);
    });
    queue.start();
    // Only the tab holding the lock uploads waiting photos (two tabs on one
    // activity would both upload the same photo).
    setPhotoUploadGate(() => lock.isHeld());

    setTakeOver(() => () => lock.takeOver());

    return () => {
      queue.stop();
      // Before the buffer's last flush: a stopped uploader swaps nothing more
      // into a store that is about to stop being saved.
      stopPhotoUploads(store);
      setPhotoUploadGate(null);
      unsubscribe();
      unwatchAuth();
      buffer?.dispose(); // flushes whatever the debounce still owed
      lock.dispose();
      setTakeOver(null);
      setStorageFailure(null);
      setNewerVersionId(null);
    };
  }, [store, userId, activityId, versionId, servedDocument]);

  /**
   * RESTORE (student-experience review S3; eng review D4–D7). Declared AFTER
   * the local-first mount on purpose: effects run in declaration order, so the
   * device copy has already hydrated when this decides which sections are
   * untouched. Every NETWORK open runs it (D7); a pinned open (unsent work on
   * an older version) and an offline copy never do (contract (3)). It never
   * blocks the worksheet (D4): the student can type at once, and anything they
   * touch before it lands is theirs.
   */
  const [restoreFailed, setRestoreFailed] = useState(false);
  const [restoreAttempt, setRestoreAttempt] = useState(0);
  const servedSource = state.phase === 'ready' ? state.source : null;
  useEffect(() => {
    if (!store || !userId || !versionId || !servedDocument) return;
    if (servedSource !== 'network') return;
    let cancelled = false;
    setRestoreFailed(false);
    void restoreEarlierWork({
      store,
      index: indexDocument(servedDocument),
      checkedSectionIds: () => fetchMyCheckedSectionIds(versionId),
    }).then((outcome) => {
      if (cancelled) return;
      if (outcome === 'failed') setRestoreFailed(true);
      // F4: the session is gone, so Try again cannot work; this is the same
      // event as a check's 401, and it meets the same sign-in banner (2.3A).
      if (outcome === 'unauthenticated') setAuthExpired(true);
    });
    return () => {
      cancelled = true;
    };
  }, [store, userId, versionId, servedDocument, servedSource, restoreAttempt]);

  /**
   * PROGRESS (student review S5): how many of this version's sections the
   * student has checked. Every section sits in a check group and every member
   * of a pressed group is checked, so "all sections checked" is "done" — the
   * same definition the server's section_total uses (0059), pinned equal by
   * viewer/tests/section-total-agreement.test.ts.
   */
  const progressSections = useMemo(
    () => (servedDocument ? indexDocument(servedDocument).sections : []),
    [servedDocument],
  );
  const progressSectionIds = useMemo(() => progressSections.map((sec) => sec.sectionId), [progressSections]);
  const totalQuestions = useMemo(() => questionCount(progressSections), [progressSections]);
  const subscribeProgress = useCallback(
    (onChange: () => void) => (store ? store.subscribe(onChange) : () => {}),
    [store],
  );
  const checkedCount = useSyncExternalStore(subscribeProgress, () =>
    store
      ? progressSectionIds.filter((id) => store.getState().sections[id]?.phase === 'checked').length
      : 0,
  );
  // 2026-11-15: "5 of 12 answered" beside the sections count.
  const unansweredCount = useSyncExternalStore(subscribeProgress, () =>
    store ? unansweredItems(store.getState().responses, progressSections).length : 0,
  );
  /** Next: the first unanswered question in a section not yet checked, else
   *  the first section not yet checked. Focus goes to it, so a keyboard user
   *  lands where they can type. */
  const goToNext = useCallback(() => {
    if (!store) return;
    const { sections, responses } = store.getState();
    const open = progressSections.filter((sec) => sections[sec.sectionId]?.phase !== 'checked');
    // The first open section with an unanswered question; within it, the one
    // highest on the PAGE (the list is by kind, not position). An item with no
    // element on screen is skipped rather than leaving Next dead.
    const items = unansweredItems(responses, open);
    const firstSection = items[0]?.sectionId;
    // Matched by value, not a selector string: ids are authored data.
    const byData = (attr: 'blankId' | 'blockId' | 'sectionId', value: string) =>
      Array.from(document.querySelectorAll<HTMLElement>(`[data-${attr.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())}]`)).find(
        (n) => n.dataset[attr] === value,
      ) ?? null;
    // A gap inside maths has no blank of its own: its host lists its ids.
    const gapHost = (id: string) =>
      Array.from(document.querySelectorAll<HTMLElement>('[data-gap-ids]')).find((n) =>
        (n.dataset.gapIds ?? '').split(' ').includes(id),
      ) ?? null;
    const found = items
      .filter((it) => it.sectionId === firstSection)
      .map((it) =>
        it.category === 'blanks' ? (byData('blankId', it.id) ?? gapHost(it.id)) : byData('blockId', it.id),
      )
      .filter((n): n is HTMLElement => n !== null)
      .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    const el =
      found[0] ??
      (firstSection ? byData('sectionId', firstSection) : open[0] ? byData('sectionId', open[0].sectionId) : null);
    if (!el) return;
    scrollBelowTopbar(el);
    el.querySelector<HTMLElement>('input:enabled, math-field, textarea:enabled, select:enabled, button:enabled, [tabindex="0"]')?.focus({
      preventScroll: true,
    });
  }, [store, progressSections]);
  const [textStep, setTextStep] = useTextScale(sessionUserId);
  useResumePlace(sessionUserId, activityId, state.phase === 'ready' && store !== null);

  // The signed-in half of the S8 timing contract (ruling D2). Fires on the
  // commit in which the worksheet itself first renders: `store` is non-null
  // only when a served document, a version and a user all exist, which is
  // exactly the condition guarding the ViewerContainer return below.
  //
  // Declared HERE, above every early return, because hook order must not
  // depend on load state — the branches below return different trees for
  // loading, error and pre-auth, and a hook placed after them would be skipped
  // on some renders and crash on the next.
  //
  // HONEST SCOPE: this marks "the worksheet is on screen and answerable". A
  // section that happens to contain a lazy heavy block (a graph) may still be
  // resolving its own chunk — that cost is measured separately by the chunk
  // ledger and the math-rendered mark, rather than smuggled into this number.
  const worksheetReady = state.phase === 'ready' && store !== null;
  useLayoutEffect(() => {
    if (worksheetReady) markOnce(MARKS.worksheetInteractive);
  }, [worksheetReady]);

  // C-5 review fix: a pinned banner sits just under the top bar, which is
  // sticky from Chromebook width up — at top: 0 it covered the title and the
  // way back. The bar's height changes with its meta lines, so it is measured.
  const topbarObserver = useRef<ResizeObserver | null>(null);
  const topbarRef = useCallback((el: HTMLElement | null) => {
    const root = document.documentElement;
    topbarObserver.current?.disconnect();
    topbarObserver.current = null;
    if (!el || typeof ResizeObserver === 'undefined') {
      root.style.removeProperty('--viewer-topbar-h');
      return;
    }
    topbarObserver.current = new ResizeObserver(() =>
      root.style.setProperty('--viewer-topbar-h', `${el.offsetHeight}px`),
    );
    topbarObserver.current.observe(el);
  }, []);

  if (sessionLoading) return <Centered>Loading…</Centered>;
  if (!activityId) return <Centered>No activity in this link.</Centered>;

  if (!session) return <PreAuth meta={meta} />;

  if (state.phase === 'loading') return <Skeleton slow={slow} onRetry={() => setAttempt((n) => n + 1)} />;

  if (state.phase === 'error') {
    return (
      <Failure
        kind={state.kind}
        message={state.message}
        onRetry={() => setAttempt((n) => n + 1)}
        backTo={backToToday}
      />
    );
  }

  if (!store) return <Skeleton slow={false} onRetry={() => setAttempt((n) => n + 1)} />;

  // course · unit · type. `activityTypeLabel` is the viewer's, shared with the
  // printed heading (D4) so the two surfaces cannot drift into "Exit ticket"
  // here and "Exit Ticket" on paper.
  const servedMeta = state.served.document.meta;
  const topbarMeta = [
    servedMeta.course,
    servedMeta.unit,
    activityTypeLabel(servedMeta.activityType),
  ].filter((part): part is string => Boolean(part));


  return (
    <>
      <header className="viewer-topbar" ref={topbarRef}>
        {/* Student review S4/S6 (2026-10-14): one aligned row on the page's
            measure — the way home, the title block, and Print as an icon.
            Before, the title sat on the measure while the meta and Print
            sat at the window's left edge, and there was no way back to Home
            but the browser's Back button. */}
        <div className="viewer-topbar__row">
          <div className="viewer-topbar__titles">
            <Link to={backToToday ?? '/'} className="viewer-topbar__back">
              {backToToday ? '← Today' : '← My classes'}
            </Link>
            <h1>{state.served.title}</h1>
            {/* D4 — the same meta line the printed sheet carries, in the same
                words, from the same function. Plain text at the muted token: no
                chip, no colour, no radius. `worksheet` is the unmarked default and
                contributes nothing, so most activities render no line at all. */}
            {topbarMeta.length > 0 ? (
              <p className="viewer-topbar__meta">{topbarMeta.join(' · ')}</p>
            ) : null}
            {progressSectionIds.length > 0 ? (
              <p className="viewer-topbar__meta" data-progress>
                {/* Only the sections count is live: the answered count changes
                    with every keystroke and would talk over the student. */}
                <span role="status">
                  {checkedCount} of {progressSectionIds.length}{' '}
                  {progressSectionIds.length === 1 ? 'section' : 'sections'} checked
                </span>
                {totalQuestions > 0 ? (
                  <span data-answered>{` · ${totalQuestions - unansweredCount} of ${totalQuestions} answered`}</span>
                ) : null}
                {checkedCount < progressSectionIds.length ? (
                  <>
                    {' '}
                    <button
                      type="button"
                      className="viewer-topbar__next"
                      onClick={goToNext}
                      aria-label="Go to the next unanswered question"
                      data-progress-next
                    >
                      Next ↓
                    </button>
                  </>
                ) : null}
              </p>
            ) : null}
          </div>
          <div className="viewer-topbar__tools" role="group" aria-label="Text size and print">
            {/* 2026-11-15: text size, remembered on this device. */}
            <button
              type="button"
              className="viewer-print-action viewer-print-action--icon"
              aria-label="Smaller text"
              title="Smaller text"
              disabled={textStep === 0}
              onClick={() => setTextStep(textStep - 1)}
            >
              A−
            </button>
            <button
              type="button"
              className="viewer-print-action viewer-print-action--icon"
              aria-label="Larger text"
              title="Larger text"
              disabled={textStep === TEXT_SCALES.length - 1}
              onClick={() => setTextStep(textStep + 1)}
            >
              A+
            </button>
            {/* Ruling 7.3A wants this in the completion panel and the chip menu;
                neither exists yet, so it lives in the bar that does (S5-3). The
                action is the same one those will call. */}
            <PrintButton iconOnly />
          </div>
        </div>
      </header>
      {/* BANNER ORDER IS THE DEDUP RULE (outside-voice finding 13; rebuilt as
          ONE chain by eng review D9 after its old comment failed to enumerate
          its own arms AND ViewerContainer rendered a fifth banner
          independently — the pinned-vs-reload contradiction). At most ONE
          shows, most-actionable first, and this list IS the chain below:

            0. idle-prompt       — about to be signed out; ANY activity
                                   dismisses it (identity slice D-10 / 2.4A)
            1. session-expired   — checking is blocked until they act
            2. storage-failure   — work is silently not persisting (D4)
            3. work-stranded     — an earlier check needs their understanding
            4. offline-copy      — context for why things look frozen
            5. pinned-version    — why they are NOT on the newest version
            6. stale-version     — a newer version exists; reload is OFFERED
            7. restore-failed    — earlier checked work could not be loaded;
                                   Retry fills only untouched sections (S3/D4)

          Idle above session-expired: the prompt precedes the sign-out that
          MAKES the session expire — showing the consequence before the
          warning would invert cause and effect.

          Pinned before stale is load-bearing: a pinned student's unsent work
          lives on their version, and "Reload to get the new version" is
          exactly what pinning exists to avoid — ordering suppresses the
          contradiction structurally. The per-section pill remains the
          persistent state; these are transitions. (The other-tab/read-only
          notice renders in ViewerContainer beside its takeover affordance —
          takeover UI, not a status banner; the one deliberate exception.) */}
      {idlePrompt && sessionUserId ? (
        // G-1: fixed to the top (not in the banner flow), so it is seen
        // wherever the student has scrolled; names what sign-out would clear.
        // Lazy (the viewer is in the student shell, and the spend meter has no
        // room for it). The fallback is the plain warning, so a chunk that
        // can't load offline still warns before sign-out.
        <Suspense
          fallback={
            <div className="viewer-banner" role="status" data-banner="idle-prompt">
              <span>Still there? You’ll be signed out soon to keep this device safe.</span>
            </div>
          }
        >
          <IdleBar userId={sessionUserId} />
        </Suspense>
      ) : authExpired ? (
        <div className="viewer-banner" role="status" data-banner="session-expired">
          <span>Your sign-in expired. Your work is saved on this device.</span>
          <button
            type="button"
            className="viewer-banner-action"
            onClick={() => {
              void signInAgainHere();
            }}
          >
            Sign in again
          </button>
        </div>
      ) : storageFailure ? (
        <div className="viewer-banner" role="status" data-banner="storage-failure">
          <span>
            {storageFailure === 'quota-exceeded'
              ? 'This device is out of storage — your work here is NOT being ' +
                'saved. Checking still works, but unsent answers will be lost ' +
                'if this tab closes.'
              : 'This browser is blocking storage — your work here is NOT ' +
                'being saved. Checking still works, but unsent answers will ' +
                'be lost if this tab closes.'}
          </span>
        </div>
      ) : strandedNotice ? (
        <div className="viewer-banner" role="status" data-banner="work-stranded">
          <span>
            Your teacher updated this activity, so an earlier check couldn’t
            run. Your answers are still saved.
          </span>
        </div>
      ) : state.source === 'offline' ? (
        <div className="viewer-banner" role="status" data-banner="offline-copy">
          <span>
            You’re offline — this is the copy saved on this device. Your work is
            being saved here too.
          </span>
        </div>
      ) : state.source === 'pinned' ? (
        <div className="viewer-banner" role="status" data-banner="pinned-version">
          <span>
            Your teacher updated this activity. You’re still on your version so
            your unsent work isn’t lost.
          </span>
        </div>
      ) : newerVersionId ? (
        <div className="viewer-banner" role="status" data-banner="stale-version">
          <span>Your teacher updated this activity.</span>
          <button
            type="button"
            className="viewer-banner-action"
            onClick={() => globalThis.location?.reload()}
          >
            Reload to get the new version
          </button>
        </div>
      ) : restoreFailed ? (
        <div className="viewer-banner" role="status" data-banner="restore-failed">
          <span>We couldn’t load your earlier answers.</span>
          <button
            type="button"
            className="viewer-banner-action"
            onClick={() => setRestoreAttempt((n) => n + 1)}
          >
            Try again
          </button>
        </div>
      ) : null}
      <ViewerContainer
        document={state.served.document}
        store={store}
        versionId={state.served.versionId}
        // The course glossary (0043): read at idle after first paint, never on
        // the worksheet's critical path; the activity's own definitions work
        // with or without it.
        glossary={glossarySource}
        readOnly={!tabHeld}
        // D13: an under-covered check is RECORDABLE, not just visible — the
        // container's banner says it to the student; this says it to the log
        // and the store (where the grading-UX era can act on it).
        // D65 slice 2: the DoL's "Practise this skill first" (TP-1).
        onDolPractice={() => navigate(`/a/${activityId}/practice/${state.served.versionId}`)}
        onCheckShortfall={(shortfall) => {
          console.error(
            '[viewer] check shortfall — crashed gradable blocks went unchecked',
            shortfall,
          );
          store.recordShortfall(shortfall.sectionId, shortfall.crashedBlockIds);
        }}
        {...(takeOver ? { onTakeOver: takeOver } : {})}
        {...(helpAside ? { groupAside: helpAside } : {})}
      />
      {/* S5: the end of the activity, once every section is checked. The
          completion panel ruling 7.3A anticipated. */}
      {progressSectionIds.length > 0 && checkedCount === progressSectionIds.length ? (
        <section className="viewer-complete" aria-labelledby="viewer-complete-title" data-complete>
          <h2 id="viewer-complete-title">All sections checked ✓</h2>
          <p>Your teacher can see your work.</p>
          <div className="viewer-complete__actions">
            {entryClassId ? (
              <Link to={`/progress/${entryClassId}`} className="viewer-banner-action" data-complete-progress>
                See your progress
              </Link>
            ) : null}
            <Link to="/" className="viewer-banner-action">
              Back to my classes
            </Link>
          </div>
        </section>
      ) : null}
      {/* The summonable tool corner, mounted HERE rather than inside
          ViewerContainer (C16): the container is also what ActivityPrint — a
          screen render of the teacher's print preview — and DevViewer render,
          and a floating calculator belongs in neither. Renders nothing at all
          unless this activity has a calculator enabled. */}
      <ToolCluster calculator={state.served.document.calculator} />
    </>
  );
}

/* ---- Screens -------------------------------------------------------------- */

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div className="viewer-centered" role="status">
      {children}
    </div>
  );
}

/**
 * A teacher's display name is only shown if it IS a name. Live check against
 * the deployed meta endpoint returned `zanreed@gmail.com` — the users row's
 * display_name is whatever the Google sign-up trigger stored, which for this
 * account is the email. This screen is ANONYMOUS: anyone holding the link,
 * signed in or not, sees it. Publishing a teacher's email address to an
 * unauthenticated page is not what ruling 3.2A meant by "teacher display
 * name", so an email-shaped value is suppressed rather than rendered.
 *
 * The server-side fix landed as migration 0021 (trigger stores a name or
 * NULL, the RPC refuses to return an email-shaped value, bad rows backfilled).
 * This guard stays regardless — same regex, third layer: the client should
 * not print an address it was handed by accident.
 */
function looksLikeEmail(value: string): boolean {
  return /\S+@\S+\.\S+/.test(value);
}

/** Ruling 3.2A: say what this is before asking who they are. */
function PreAuth({ meta }: { meta: ActivityMeta | null }) {
  const teacher =
    meta?.teacherName && !looksLikeEmail(meta.teacherName)
      ? meta.teacherName
      : null;

  // A refused/failed OAuth round-trip lands back HERE with an error in the
  // URL (identity slice E-7: GoTrue's message is generic — presence is the
  // signal). Student entry point → the school-account frame (P3), with the
  // account picker forced on retry (OV#4).
  const callbackError = useAuthCallbackError();

  // The anonymous half of the S8 timing contract. Stamped in a layout effect so
  // the mark lands when this screen is COMMITTED to the DOM and its sign-in
  // button is clickable — which is the promise being measured, not the moment
  // React decided to render. Fires on the first commit and never again, even
  // though `meta` arriving later re-renders this screen with a real title:
  // the student could already act before the title resolved, and moving the
  // mark forward to the prettier render would silently flatter the number.
  useLayoutEffect(() => {
    markOnce(MARKS.preAuthInteractive);
  }, []);

  if (callbackError) {
    return (
      <div className="viewer-centered">
        <SignInFailedCard studentSurface redirectTo={window.location.href} />
      </div>
    );
  }

  return (
    <div className="viewer-centered">
      <div className="viewer-gate">
        {meta ? (
          <>
            <p className="viewer-gate__eyebrow">
              {teacher ? `${teacher} shared` : 'You were sent'}
            </p>
            <h1 className="viewer-gate__title">{meta.title}</h1>
          </>
        ) : (
          <h1 className="viewer-gate__title">Sign in to open this activity</h1>
        )}
        <p className="viewer-gate__body">
          Sign in with your {SCHOOL_ACCOUNT} to start.
        </p>
        <SignInButtons
          verb="Sign in"
          className="viewer-section__check"
          onChoose={(provider) => {
            void signIn(provider, viewerSignInOptions());
          }}
        />
      </div>
    </div>
  );
}

/** Ruling 1.2A: a paper skeleton, escalating when it gets slow. */
function Skeleton({ slow, onRetry }: { slow: boolean; onRetry: () => void }) {
  return (
    <div className="viewer">
      <section className="viewer-section" aria-busy="true">
        <p className="viewer-visually-hidden" role="status">
          Loading your activity
        </p>
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="viewer-skeleton__row" data-skeleton-row={i} />
        ))}
        {slow ? (
          <div className="viewer-section__footer">
            <p className="viewer-section__status">
              This is taking longer than usual.
            </p>
            <button type="button" className="viewer-section__check" onClick={onRetry}>
              Retry
            </button>
          </div>
        ) : null}
      </section>
    </div>
  );
}

const FAILURE_COPY: Record<ViewerErrorKind, { title: string; body: string; retry: boolean }> = {
  unauthenticated: {
    title: 'Please sign in again',
    body: 'Your session expired. Signing back in keeps any work you have saved.',
    retry: true,
  },
  unavailable: {
    title: 'This activity isn’t available',
    body: 'It may have been unpublished, or the link may be wrong. Check with your teacher.',
    retry: false,
  },
  unservable: {
    title: 'This activity couldn’t be opened',
    body: 'Something is wrong with it on our side, not with anything you did. Your teacher has a way to fix this.',
    retry: true,
  },
  offline: {
    title: 'You appear to be offline',
    body: 'We couldn’t reach the server. Check your connection and try again.',
    retry: true,
  },
  unknown: {
    title: 'Something went wrong',
    body: 'We couldn’t open this activity. Trying again often works.',
    retry: true,
  },
};

function Failure({
  kind,
  message,
  onRetry,
  backTo,
}: {
  kind: ViewerErrorKind;
  message: string;
  onRetry: () => void;
  /** Where "back" goes: Today when the student came from it (C-2). */
  backTo: string | undefined;
}) {
  const copy = FAILURE_COPY[kind];
  return (
    <div className="viewer-centered">
      <div className="viewer-gate" role="alert" data-failure={kind}>
        <h1 className="viewer-gate__title">{copy.title}</h1>
        <p className="viewer-gate__body">{copy.body}</p>
        {/* C-2: an expired session signs in again (retrying the dead session
            could never work); otherwise Try again where it can help. */}
        {kind === 'unauthenticated' ? (
          <button type="button" className="viewer-section__check" onClick={() => void signInAgainHere()}>
            Sign in again
          </button>
        ) : copy.retry ? (
          <button type="button" className="viewer-section__check" onClick={onRetry}>
            Try again
          </button>
        ) : null}
        {/* C-2: never a dead end — always a way back. */}
        <p>
          <Link to={backTo ?? '/'} className="viewer-topbar__back" data-failure-back>
            {backTo ? '← Back to Today' : '← Back to my classes'}
          </Link>
        </p>
        {/* The raw message is for whoever a student shows this to, not for the
            student: behind Details, never on the face of the card. */}
        {message ? (
          <details className="viewer-gate__detail">
            <summary>Details</summary>
            {message}
          </details>
        ) : null}
      </div>
    </div>
  );
}
