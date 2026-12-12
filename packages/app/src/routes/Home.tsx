import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { studentDueLabel } from '../lib/dueWords';
import { Link } from 'react-router';
import { signOutEverything, watchIdleSignOut } from '../lib/studentAuth';
import { uncheckedActivitiesOnDevice, uncheckedCostSentence, waitingPhotosOnDevice } from '../lib/uncheckedWork';
import IdleBar from '../components/IdleBar';
import { markIdleSignOut, consumeIdleSignOutFlag } from '../lib/auth';
import { useSession } from '../lib/SessionContext';
import { useSlowFlag } from '../lib/slowLoad';
import { listMyClasses, type JoinedClass } from '../lib/classes';
import {
  formatListDate,
  listClassActivities,
  listMyActivityProgress,
  progressLabel,
  isFinished,
  orderForHome,
  type ActivityProgress,
  type StudentClassActivity,
} from '../lib/classActivities';
import {
  AccountUnavailableCard,
  NeutralGateCard,
  SignInFailedCard,
  useAuthCallbackError,
  BTN_PRIMARY,
  BTN_SECONDARY,
} from '../components/AuthScreens';
import { JoinCodeForm } from '../components/JoinCodeForm';
import { lastOpenedActivity, readHideDone, writeHideDone } from '../lib/studentViewPrefs';
import type { ViewerEntryState } from '../lib/viewerEntry';
import { fetchNextLessons, nextLessonLine, type NextLesson } from '../lib/myLessons';

// SHELL-SLIMMING RUNG 3 (2026-10-18): the two Home branches a signed-in student
// on their way to a worksheet never reaches are LAZY, so they leave the student
// shell (~1.2 KiB gz). The cost is one small chunk the first time a signed-out
// visitor opens `/` or a new account sees onboarding — shown behind the same
// neutral card the role check already uses, so nothing flashes. Home itself
// stays in the shell (S8 ruling D4). The perf budget has an absence row for
// each, so a stray static import fails the build's budget check.
const SignedOutLanding = lazy(() =>
  import('../components/SignedOutLanding').then((m) => ({ default: m.SignedOutLanding })),
);
// G-1's sign-out confirm. Lazy (the Home journey's first download has no
// room for it), but fetched right after Home first paints (StudentHome's
// effect), so a student who goes offline later can still sign out.
const loadConfirmDialog = () => import('../components/ConfirmDialog');
const ConfirmDialog = lazy(loadConfirmDialog);
const PendingOnboarding = lazy(() =>
  import('../components/PendingOnboarding').then((m) => ({ default: m.PendingOnboarding })),
);

// signOutEverything, not supabase.auth.signOut: shared-device sweep + the
// failed-network session clear (ruling S6-6). Every sign-out control in the
// app calls this — the quiet links below included.
async function signOut() {
  try {
    await signOutEverything();
  } catch (error) {
    console.error('Sign-out failed:', error);
  }
}

export default function Home() {
  const { session, loading, role, roleStatus, retryRole } = useSession();
  const callbackError = useAuthCallbackError();
  // G-1: the unchecked-activity count, while the sign-out confirm is open.
  const [confirmSignOut, setConfirmSignOut] = useState<number | null>(null);
  // The idle-escalation flag is consumed when the SIGNED-OUT state renders,
  // not at mount: idle sign-out happens while Home is already mounted, so a
  // mount-time read would race the escalation and the banner would never
  // show (caught by the s1:9 e2e row).
  const [idleSignedOut, setIdleSignedOut] = useState(false);
  useEffect(() => {
    if (!loading && !session && consumeIdleSignOutFlag()) setIdleSignedOut(true);
  }, [loading, session]);
  const gateActive = loading || (session !== null && roleStatus === 'loading');
  const slow = useSlowFlag(gateActive);
  // The teacher door's routing hint (R5-DR): it only chooses which view of the
  // onboarding card opens first. Read once, like useAuthCallbackError — and
  // deliberately NOT trusted for anything else: promotion is claim_teacher's
  // job, behind its attestation and its caps.
  const teacherIntent = useMemo(
    () => new URL(window.location.href).searchParams.get('intent') === 'teacher',
    [],
  );

  let body;
  if (loading) {
    body = <NeutralGateCard slow={slow} />;
  } else if (!session) {
    body = callbackError ? (
      // Home is teacher-and-student shared, so the GENERIC frame (P3) — a
      // refused teacher here must not be told to use a student account.
      <SignInFailedCard studentSurface={false} redirectTo={window.location.origin} />
    ) : (
      // The R5-DR pre-auth fork (board Row 0) — the dominant journey. It
      // replaced a lone "Sign in to continue" button, which forced every
      // student through Google before they could say why they were here.
      <Suspense fallback={<NeutralGateCard slow={slow} />}>
        <SignedOutLanding idleSignedOut={idleSignedOut} />
      </Suspense>
    );
  } else if (roleStatus === 'loading' || roleStatus === 'idle') {
    // Neutral until the role resolves — never a flash of the wrong shell (E-4).
    body = <NeutralGateCard slow={slow} onRetry={retryRole} />;
  } else if (roleStatus === 'error') {
    body = (
      <div className="rounded-lg border border-line bg-canvas p-6 shadow-sm">
        <p className="text-muted">We couldn&apos;t load your account just now.</p>
        <div className="mt-3 flex items-center gap-3">
          <button type="button" onClick={retryRole} className={BTN_SECONDARY}>
            Try again
          </button>
          {/* Shared-device escape hatch: a failing role fetch must never
              trap a signed-in session on a cart Chromebook (the S6-6
              guarantee reaches every state Home can be in). */}
          <button type="button" onClick={() => void signOut()} className={BTN_SECONDARY}>
            Sign out
          </button>
        </div>
      </div>
    );
  } else if (roleStatus === 'empty') {
    // Zero users row (E-11): honest dead-end, never a retry loop.
    body = <AccountUnavailableCard onSignOut={() => void signOut()} />;
  } else if (role === 'pending') {
    // 0033 R5-DR safety net: an account admitted with no role yet. A student
    // who used the code door is on /join/<CODE> auto-redeeming and never sees
    // this; a teacher who used the teacher door arrives with ?intent=teacher
    // and opens straight on the attestation card. What is left for this screen
    // is the intent-less arrival (direct OAuth, a stale bookmark).
    body = (
      <Suspense fallback={<NeutralGateCard slow={slow} />}>
        <PendingOnboarding
          email={session.user.email ?? ''}
          onPromoted={retryRole}
          onSignOut={() => void signOut()}
          initialView={teacherIntent ? 'attest' : 'fork'}
        />
      </Suspense>
    );
  } else if (role === 'student') {
    body = <StudentHome email={session.user.email ?? ''} />;
  } else {
    body = <TeacherHome email={session.user.email ?? ''} />;
  }

  const isStudent = session !== null && role === 'student' && roleStatus === 'ready';
  const isPending = session !== null && role === 'pending' && roleStatus === 'ready';

  return (
    <main className="min-h-screen bg-surface p-8">
      <div className="mx-auto max-w-2xl">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="text-3xl font-bold text-ink">
            {isStudent ? studentGreeting(session.user.user_metadata) : 'Activity Platform'}
          </h1>
          {isStudent ? (
            // The email stays visible on purpose (OV#9): on a shared
            // Chromebook it is how a student sees whose account is open.
            <span className="flex items-baseline gap-3 text-sm text-muted">
              {session.user.email}
              <button
                type="button"
                onClick={() => {
                  // G-1: sign-out clears unchecked answers from this device
                  // (S6-6 stays as it is) — so it says so first, when it would.
                  const n = uncheckedActivitiesOnDevice(session.user.id);
                  if (n > 0) setConfirmSignOut(n);
                  else void signOut();
                }}
                className="px-1.5 py-2.5 underline underline-offset-2 hover:text-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                Sign out
              </button>
              {confirmSignOut !== null && (
                <Suspense fallback={null}>
                <ConfirmDialog
                  title="Sign out?"
                  confirmLabel="Sign out anyway"
                  cancelLabel="Go back"
                  danger
                  onCancel={() => setConfirmSignOut(null)}
                  onConfirm={async () => {
                    await signOut();
                    setConfirmSignOut(null);
                  }}
                >
                  <p>{uncheckedCostSentence(confirmSignOut, waitingPhotosOnDevice(session.user.id))}</p>
                </ConfirmDialog>
                </Suspense>
              )}
            </span>
          ) : null}
        </div>
        {!isStudent && !isPending && !loading && session && roleStatus === 'ready' ? (
          <p className="mt-2 text-muted">
            Build interactive activities and share them with your students.
          </p>
        ) : null}
        <div className="mt-8">{body}</div>
      </div>
    </main>
  );
}

/** Student review S8 (2026-10-14): a student's Home greets them by first
 *  name (Google's `full_name`/`name` metadata) rather than with the product's
 *  name. No name on the account → a plain greeting, never the raw email. */
export function studentGreeting(meta: Record<string, unknown> | undefined): string {
  const raw = meta?.full_name ?? meta?.name;
  const first = typeof raw === 'string' ? raw.trim().split(/\s+/)[0] : '';
  return first ? `Hi, ${first}` : 'Hi there';
}

function TeacherHome({ email }: { email: string }) {
  return (
    <div className="rounded-lg border border-line bg-canvas p-6 shadow-sm">
      <div className="space-y-4">
        <p className="text-strong">
          Signed in as <span className="font-medium">{email}</span>
        </p>
        <div className="flex items-center gap-3">
          <Link to="/activities" className={BTN_PRIMARY}>
            My activities
          </Link>
          <Link to="/classes" className={BTN_SECONDARY}>
            My classes
          </Link>
          <Link to="/bank" className={BTN_SECONDARY}>
            Activity Bank
          </Link>
          <button type="button" onClick={() => void signOut()} className={BTN_SECONDARY}>
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}

type ClassesState =
  | { phase: 'loading' }
  | { phase: 'error' }
  | { phase: 'ready'; classes: JoinedClass[] };

type ActivitiesState =
  | { phase: 'loading' }
  | { phase: 'error' }
  | { phase: 'ready'; rows: StudentClassActivity[] };

/**
 * The student shell (B12/E-5 → S9 Drop 2, board frames 1a/1b + 4a/4b):
 * joined classes with their teacher-added activities nested under each
 * header (the E-5 deferral come due), join-another second; the empty state
 * IS the hero. The activity list is a SEPARATE fetch with its own retry —
 * a failed list never hides classes or the join form (degraded, not broken).
 */
function StudentHome({ email }: { email: string }) {
  void email; // identity lives in the topbar (OV#9); param kept for symmetry
  const { session } = useSession();
  const [state, setState] = useState<ClassesState>({ phase: 'loading' });
  const [activities, setActivities] = useState<ActivitiesState>({ phase: 'loading' });
  // NL-10 (0128): one row per class that has a lesson list. Read beside the
  // list and shown with it; if it fails, Home lists every activity as before.
  const [nextLessons, setNextLessons] = useState<Map<string, NextLesson>>(new Map());
  const [idlePrompt, setIdlePrompt] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  // 2026-11-15: finished work can be folded away (remembered on the device).
  // A finished activity whose feedback is ready stays: that is news.
  const [hideDone, setHideDone] = useState(() => (session ? readHideDone(session.user.id) : false));
  // Status per activity (student review S2, 0059). A SEPARATE read from the
  // list, like the list is separate from the classes (DR-9): if it fails the
  // student still gets every activity, with its date instead of a status.
  const [progress, setProgress] = useState<Map<string, ActivityProgress> | null>(null);
  // DD-3 + its Fable review: due labels and due-ordering wait for progress to
  // SETTLE, so a finished activity never flashes "Was due …" or jumps down the
  // list when progress lands. On a failed progress read they show (every
  // dated row is then treated as unfinished — the honest fallback).
  const [progressSettled, setProgressSettled] = useState(false);

  const loadActivities = useCallback(() => {
    setActivities({ phase: 'loading' });
    setProgressSettled(false);
    // Without the lesson lists, Home shows every activity, as it did before them.
    Promise.all([listClassActivities(), fetchNextLessons().catch(() => [])])
      .then(([rows, lessons]) => {
        setNextLessons(new Map(lessons.map((l) => [l.class_id, l])));
        setActivities({ phase: 'ready', rows });
      })
      .catch(() => setActivities({ phase: 'error' }));
    listMyActivityProgress()
      .then((rows) => setProgress(new Map(rows.map((p) => [p.activityId, p]))))
      .catch(() => setProgress(null))
      .finally(() => setProgressSettled(true));
  }, []);

  const load = useCallback(() => {
    setState({ phase: 'loading' });
    listMyClasses()
      .then((classes) => setState({ phase: 'ready', classes }))
      .catch(() => setState({ phase: 'error' }));
    loadActivities();
  }, [loadActivities]);

  useEffect(() => {
    load();
    // Warm the sign-out confirm (see loadConfirmDialog) while online.
    void loadConfirmDialog().catch(() => undefined);
  }, [load]);

  // The 2.4A idle wiring (D-10, closes cutover gate C2): prompt after the
  // quiet stretch, escalate to a full sign-out — a live session on a shared
  // Chromebook cart between periods is the threat model. The flag makes the
  // signed-out Home explain what happened (board 1d).
  useEffect(() => {
    const watcher = watchIdleSignOut({
      onPrompt: () => setIdlePrompt(true),
      onDismiss: () => setIdlePrompt(false),
      onEscalate: async () => {
        markIdleSignOut();
        await signOutEverything();
      },
    });
    return () => watcher.stop();
  }, []);

  const joined = state.phase === 'ready' ? state.classes : [];
  const foldable = (r: StudentClassActivity) => {
    const p = progress?.get(r.activityId);
    return progressSettled && isFinished(p) && !p?.feedbackReleased;
  };
  // NL-10: an activity in a lesson is on the lesson list, not here — unless it
  // has news Home must never hide: a due date on unfinished work, or feedback
  // ready. Both wait for progress, so finished work never flashes up (DD-3).
  const onHome = (r: StudentClassActivity) => {
    if (!nextLessons.get(r.classId)?.activity_ids.includes(r.activityId)) return true;
    const p = progress?.get(r.activityId);
    return progressSettled && (p?.feedbackReleased || (r.dueOn !== null && !isFinished(p)));
  };
  const anyFoldable = activities.phase === 'ready' && activities.rows.some((r) => onHome(r) && foldable(r));
  // "Continue" (2026-11-15): the activity last opened on this device, while it
  // is still in a class and not finished. Waits for progress, so a finished
  // one never flashes up.
  const lastId = session ? lastOpenedActivity(session.user.id) : null;
  const continueRow =
    lastId && activities.phase === 'ready' && progressSettled && progress
      ? activities.rows.find((r) => r.activityId === lastId && !isFinished(progress?.get(r.activityId)))
      : undefined;

  if (state.phase === 'loading') {
    return (
      <div className="rounded-lg border border-line bg-canvas p-6 shadow-sm" role="status">
        <p className="text-muted">Loading your classes…</p>
      </div>
    );
  }
  if (state.phase === 'error') {
    return (
      <div className="rounded-lg border border-line bg-canvas p-6 shadow-sm">
        <p className="text-muted">We couldn&apos;t load your classes just now.</p>
        <button type="button" onClick={load} className={`mt-3 ${BTN_SECONDARY}`}>
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {idlePrompt && session ? <IdleBar userId={session.user.id} /> : null}
      {joined.length === 0 ? (
        <div className="rounded-lg border border-line bg-canvas px-6 py-10 text-center shadow-sm">
          <h2 className="text-xl font-bold text-ink">Join your first class</h2>
          <p className="mx-auto mt-2 max-w-md text-base text-muted">
            Your teacher gave you a 6-character class code. Enter it here, or open the
            join link they shared.
          </p>
          <div className="mt-4">
            <JoinCodeForm inputId="join-code-empty" centered onJoined={load} />
          </div>
        </div>
      ) : (
        <>
        {continueRow ? (
          <Link
            to={`/a/${continueRow.activityId}`}
            state={{ classId: continueRow.classId } satisfies ViewerEntryState}
            data-continue
            className="flex min-h-[44px] flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg border border-line bg-canvas px-6 py-4 shadow-sm hover:bg-surface"
          >
            <span className="min-w-0">
              <span className="block text-xs font-medium text-muted">Continue where you left off</span>
              <span className="block text-base font-semibold text-ink underline underline-offset-2">
                {continueRow.title}
              </span>
            </span>
            {progress?.get(continueRow.activityId) ? (
              <span className="text-xs text-muted">{progressLabel(progress.get(continueRow.activityId)!)}</span>
            ) : null}
          </Link>
        ) : null}
        <div className="rounded-lg border border-line bg-canvas p-6 shadow-sm">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <h2 className="text-xl font-bold text-ink">Your classes</h2>
            {anyFoldable || hideDone ? (
              <button
                type="button"
                aria-pressed={hideDone}
                onClick={() => {
                  if (session) writeHideDone(session.user.id, !hideDone);
                  setHideDone(!hideDone);
                }}
                className="text-sm font-medium text-muted underline underline-offset-2 hover:text-strong"
              >
                {hideDone ? 'Show done' : 'Hide done'}
              </button>
            ) : null}
          </div>
          {/* Class headers ALWAYS render (DR-9d — they confirm the join
              worked), even while activities load or fail; the per-class
              empty line is THE empty state. Headers stay non-links: no
              class page exists (ruled, not an oversight). */}
          {joined.map((c) => {
            const lessons = nextLessons.get(c.classId);
            const own =
              activities.phase === 'ready'
                ? activities.rows.filter((r) => r.classId === c.classId && onHome(r))
                : [];
            // DD-3: due and unfinished first, soonest first; then newest added.
            const allRows = progressSettled ? orderForHome(own, progress) : own;
            const rows = hideDone ? allRows.filter((r) => !foldable(r)) : allRows;
            const folded = allRows.length - rows.length;
            return (
              <div key={c.classId} className="mt-3">
                <h3 className="font-bold text-ink">{c.name}</h3>
                <p className="text-xs text-muted">
                  Joined {formatListDate(c.joinedAt)}
                </p>
                {lessons ? (
                  <Link
                    to={`/lessons/${c.classId}`}
                    data-next-lesson
                    className="mt-2 flex min-h-[44px] flex-wrap items-center justify-between gap-x-3 rounded-md border border-line-strong bg-canvas px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface"
                  >
                    <span className="min-w-0 underline underline-offset-2">{nextLessonLine(lessons.next)}</span>
                    <span className="text-xs text-muted">All lessons</span>
                  </Link>
                ) : null}
                {/* The class's practice link, when its teacher has number
                    facts (SP-1) or mixed practice (DM-1) on. One link; the
                    page chooses when both are on. A lazy route. */}
                {c.factsCode ? (
                  // S8: its own row, set apart from the activity list — it is a
                  // daily practice, not one more worksheet to finish.
                  <Link
                    to={`/practice/${c.factsCode}`}
                    className="mt-2 flex min-h-[44px] items-center justify-between gap-3 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-2"
                  >
                    <span className="underline underline-offset-2">
                      {c.mixedOn ? 'Practice' : 'Number facts practice'}
                    </span>
                    <span className="text-xs text-muted">Daily</span>
                  </Link>
                ) : null}
                {/* The unit tracker (D67, UT-1): a lazy route. */}
                <Link
                  to={`/progress/${c.classId}`}
                  className="mt-1 flex min-h-[44px] items-center rounded-md px-3 py-1.5 text-sm font-medium text-ink underline underline-offset-2 hover:bg-surface"
                >
                  Your progress
                </Link>
                {activities.phase === 'ready' &&
                  (rows.length === 0 && folded === 0 ? lessons ? null : (
                    <p className="ml-5 py-1.5 text-sm text-muted">
                      Nothing here yet — your teacher hasn&apos;t added activities.
                    </p>
                  ) : (
                    <ul className="mt-1">
                      {rows.map((r) => (
                        <li key={r.activityId}>
                          <Link
                            to={`/a/${r.activityId}`}
                            state={{ classId: c.classId } satisfies ViewerEntryState}
                            className="ml-3 flex min-h-[44px] flex-wrap items-center justify-between gap-x-3 rounded-r-md border-l-2 border-line py-1.5 pl-3 pr-2 hover:bg-surface"
                          >
                            <span className="line-clamp-2 min-w-0 text-sm font-medium text-ink underline underline-offset-2">
                              {r.title}
                            </span>
                            {(() => {
                              const p = progress?.get(r.activityId);
                              // DD-3: a label, never a lock; muted, and gone
                              // once the work is finished.
                              const due = progressSettled ? studentDueLabel(r.dueOn, r.classToday, isFinished(p)) : null;
                              const dueTail = due ? (
                                <span data-due={r.activityId}>{` · ${due}`}</span>
                              ) : null;
                              if (!p) {
                                return (
                                  <span className="shrink-0 text-xs text-muted">
                                    {due ?? `Added ${formatListDate(r.addedAt)}`}
                                  </span>
                                );
                              }
                              const label = progressLabel(p);
                              return (
                                <span
                                  className={`shrink-0 text-xs ${label === 'Done ✓' ? 'font-medium text-ink' : 'text-muted'}`}
                                  data-progress={r.activityId}
                                >
                                  {label}
                                  {p.feedbackReleased ? ' · Feedback ready' : ''}
                                  {dueTail}
                                </span>
                              );
                            })()}
                          </Link>
                        </li>
                      ))}
                      {folded > 0 ? (
                        <li className="ml-5 py-1.5 text-xs text-muted" data-folded={c.classId}>
                          {folded === 1 ? '1 done activity hidden' : `${folded} done activities hidden`}
                        </li>
                      ) : null}
                    </ul>
                  ))}
              </div>
            );
          })}
          {/* ONE status line for the whole list, below ALL headers (DR-9e —
              an indented spinner read as "the first class is loading").
              Loading carries its OWN selector, never the ready-state class. */}
          {activities.phase === 'loading' && (
            <p
              className="mt-2 flex items-center gap-2 text-sm text-muted"
              role="status"
              data-list-loading
            >
              <span
                className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-line-strong border-t-ink"
                aria-hidden="true"
              />
              Loading activities…
            </p>
          )}
          {activities.phase === 'error' && (
            <p className="mt-2 text-sm text-muted">
              We couldn&apos;t load activities just now.{' '}
              <button
                type="button"
                onClick={loadActivities}
                className="font-medium text-ink underline underline-offset-2"
              >
                Try again
              </button>
            </p>
          )}
          {/* S8: a rare action once the student has a class, so it waits
              behind one button instead of sitting open under every list. */}
          {showJoin ? (
            <>
              <h3 className="mt-6 mb-1 text-sm font-semibold text-ink">Join another class</h3>
              <JoinCodeForm
                inputId="join-code"
                onJoined={() => {
                  setShowJoin(false);
                  load();
                }}
              />
            </>
          ) : (
            <button
              type="button"
              onClick={() => setShowJoin(true)}
              className="mt-6 text-sm font-medium text-muted underline underline-offset-2 hover:text-strong"
            >
              Join another class
            </button>
          )}
        </div>
        </>
      )}
    </div>
  );
}
