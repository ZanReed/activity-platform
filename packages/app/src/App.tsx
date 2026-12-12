import { Suspense, lazy } from 'react';
import { Routes, Route, useLocation } from 'react-router';
import { SessionProvider } from './lib/SessionContext';
import RequireAuth from './components/RequireAuth';
import ThemeToggle from './components/ThemeToggle';
import UpdateNotice from './components/UpdateNotice';
import AppErrorBoundary from './components/AppErrorBoundary';
import StudentViewer from './routes/StudentViewer';
// Lazy, but preloaded by URL and awaited before the first render, so neither
// shows the route fallback on a landing visit (lib/landingRoutes.ts, R5).
import { Home, JoinClass } from './lib/landingRoutes';

// =============================================================================
// Route loading tiers (S8 ruling D4) — the entry chunk IS the student shell.
// -----------------------------------------------------------------------------
// Students open a link on a school Chromebook over school Wi-Fi and are the
// audience the perf budget exists to protect. So the worksheet route,
// StudentViewer, is imported STATICALLY above, which makes the built entry
// chunk exactly what a student downloads before the worksheet's first paint:
// one JS fetch, no serialized second round-trip for the code that renders it.
// That equivalence is what `scripts/check-perf-budget.mjs` measures; if the
// viewer were lazy, the shell cap would be guarding a router skeleton no real
// user journey corresponds to.
//
// Home and JoinClass were static too until 2026-11-13 (shell-size review R5,
// −4.7 KiB gz off the entry). They are lazy now WITHOUT a second round trip:
// the `activity:route-preload` plugin (vite.config.ts) writes a tiny script
// into index.html that adds a modulepreload for the right chunk by URL
// (`/` → Home, `/join/…` → JoinClass), so it downloads beside the entry, and
// main.tsx waits for it before the first render so React.lazy never shows its
// fallback there (lib/landingRoutes.ts).
//
// Everything below is lazy. Teacher surfaces (editor, dashboards, print) carry
// Tiptap and the authoring UI and are reached only after a deliberate,
// authenticated navigation. Dev routes are additionally DEV-gated, so they are
// dead expressions in a production build; being lazy as well means a stray
// side-effectful import can never quietly pin them into the entry chunk.
//
//        entry chunk (student shell)          lazy chunks (on navigation)
//        ┌───────────────────────────┐        ┌──────────────────────────┐
//        │ router · SessionProvider  │        │ ActivityEditor (Tiptap)  │
//        │ StudentViewer             │  ───▶  │ Home · JoinClass (preload│
//        │                           │        │   by URL in index.html)  │
//        │                           │        │ Activities · Classes     │
//        │ viewer eager block tier   │        │ Analytics                │
//        │ ThemeToggle               │        │ ActivityPrint · Privacy  │
//        └───────────────────────────┘        │ /dev/* (DEV only)        │
//                                             └──────────────────────────┘
//
// The registry's own eager|lazy tier (ruling D16) sits INSIDE the entry chunk,
// which is why growing the eager tier shows up against the shell cap
// automatically — no second policy to keep in sync.
// =============================================================================

const Activities = lazy(() => import('./routes/Activities'));
// C-1: any unknown address (it rendered a blank page).
const NotFound = lazy(() => import('./routes/NotFound'));
const Classes = lazy(() => import('./routes/Classes'));
const Bank = lazy(() => import('./routes/Bank'));
const ChainHooks = lazy(() => import('./routes/ChainHooks'));
const ActivityEditor = lazy(() => import('./routes/ActivityEditor'));
const ActivityPrint = lazy(() => import('./routes/ActivityPrint'));
// The Submissions dashboard died at S9 Drop 3 — Phase 2.6 manual grading is
// RETIRED (OV-5); the parked teacher-grading slice owns any successor UI.
const ActivityAnalytics = lazy(() => import('./routes/ActivityAnalytics'));
// Lazy like its sibling: the teacher grading surface must not weigh on the
// student shell's entry chunk (the S8 budget).
const ActivityResponses = lazy(() => import('./routes/ActivityResponses'));
// Class progress (0061, docs/design/class-progress-view.md): teacher-only, lazy.
const ClassProgress = lazy(() => import('./routes/ClassProgress'));
const ActivityProgress = lazy(() => import('./routes/ActivityProgress'));
// D65 slice 2: targeted practice between DoL tries — lazy, reached only from the DoL.
const DolPractice = lazy(() => import('./routes/DolPractice'));
const AnswerPanel = lazy(() => import('./progress/AnswerPanel'));
const Privacy = lazy(() => import('./routes/Privacy'));
// D3-A: a teacher's sign-in methods (add or remove Google / Microsoft).
const Account = lazy(() => import('./routes/Account'));
// The phone handoff's page (media submissions slice 2c): public, no session.
const PhotoHandoff = lazy(() => import('./routes/PhotoHandoff'));
// The number-facts demo (D43 slice 1): public, lazy, saves nothing.
const FactsDemo = lazy(() => import('./routes/FactsDemo'));
// The student's class link and the teacher's number-facts page (D43 slice 1).
const FactsEntry = lazy(() => import('./routes/FactsEntry'));
const FactsTeacher = lazy(() => import('./routes/FactsTeacher'));
// Period planner PP-1 (0088): a class's next school days, teachers only.
// A class's lesson list (0128): the teacher's page, and the student's.
const ClassLessons = lazy(() => import('./routes/ClassLessons'));
const StudentLessons = lazy(() => import('./routes/StudentLessons'));
const ClassPlan = lazy(() => import('./routes/ClassPlan'));
// PP-9: today's period on the projector, teachers only.
const ClassPresent = lazy(() => import('./routes/ClassPresent'));
// The unit tracker (curriculum D67): the student's page and the teacher's.
const StudentTracker = lazy(() => import('./routes/UnitTracker').then((m) => ({ default: m.StudentTracker })));
const TeacherTracker = lazy(() => import('./routes/UnitTracker').then((m) => ({ default: m.TeacherTracker })));

const Playground = lazy(() => import('./routes/Playground'));
const DevFoldableColumns = lazy(() => import('./routes/DevFoldableColumns'));
const DevCalculator = lazy(() => import('./routes/DevCalculator'));
const DevGraphQuestion = lazy(() => import('./routes/DevGraphQuestion'));
const DevNumberLine = lazy(() => import('./routes/DevNumberLine'));
const DevDataPlot = lazy(() => import('./routes/DevDataPlot'));
const DevConfigDrawer = lazy(() => import('./routes/DevConfigDrawer'));
const DevViewer = lazy(() => import('./routes/DevViewer'));

/**
 * Shown while a lazy route chunk is in flight.
 *
 * Deliberately the app's existing loading vocabulary ("Loading…" in a
 * `role="status"` region), not a new spinner: on a fast connection this is a
 * flash, and on a slow one it should read like every other wait in the product.
 * A chunk that 404s after a deploy does NOT land here — `installStaleChunkRecovery`
 * (main.tsx) catches that and prompts a reload.
 *
 * `data-route-fallback` exists because the text alone is ambiguous: several
 * routes render their own "Loading…" while fetching data, so a test asserting
 * on the string cannot tell "the chunk is still downloading" from "the chunk
 * mounted fine and the route is waiting on the network". The perf lane's
 * route-mount smoke needs exactly that distinction, and it found this the hard
 * way — ActivityPrint's own loading text failed the smoke on a working chunk.
 */
function RouteFallback() {
    return (
        <div className="p-8 text-muted" role="status" data-route-fallback="">
        Loading…
        </div>
    );
}

export default function App() {
    // The student viewer route, `/a/:activityId` (and nothing else under /a).
    const { pathname } = useLocation();
    const onActivityPage = pathname.startsWith('/a/');
    return (
        <SessionProvider>
        {/* Review C5: a render throw on any route shows a Refresh button, not
            a blank page. Keyed by path, so leaving the page clears it. */}
        <AppErrorBoundary resetKey={pathname}>
        <Suspense fallback={<RouteFallback />}>
        <Routes>
        <Route path="/" element={<Home />} />
        {/* Public by design (D7): auth screens and student fineprint link here. */}
        <Route path="/privacy" element={<Privacy />} />
        {/* "Use my phone" (§4.1): the phone that scans a student's QR code is
            NOT signed in and is never asked to be — the code in the URL
            fragment is its only credential. Literal path, pinned to the
            viewer's PHOTO_HANDOFF_PATH by photoHandoff.test.tsx. */}
        <Route path="/h" element={<PhotoHandoff />} />
        {/* Student-facing viewer. Deliberately NOT wrapped in RequireAuth: the
            route itself shows the pre-auth screen (ruling 3.2A) so a signed-out
            student sees WHAT they were sent before being asked who they are. */}
        <Route path="/a/:activityId" element={<StudentViewer />} />
        {/* D65 slice 2: targeted practice between a DoL's two tries. Signed-in
            only (the server's start_dol_practice decides everything else). */}
        <Route
        path="/a/:activityId/practice/:versionId"
        element={
            <RequireAuth>
            <DolPractice />
            </RequireAuth>
        }
        />
        {/* The shareable join deep link (identity slice B12). Lazy since R5,
            preloaded by URL like Home (lib/landingRoutes.ts). Not
            RequireAuth: the route runs its own gate (same 3.2A shape). */}
        <Route path="/join/:code" element={<JoinClass />} />
        {/* The number-facts demo: public, saves nothing (D43 slice 1, S-7).
            /facts/:CODE joins it after migration 0045 is live. */}
        <Route path="/facts/demo" element={<FactsDemo />} />
        {/* The student's ONE link, keyed by the class join code (DR-1). Not
            RequireAuth: the route runs its own gate, like /join/:code. A join
            code never contains the letter O, so "demo" above is never a code. */}
        <Route path="/facts/:code" element={<FactsEntry />} />
        {/* The same page under a neutral name (mixed practice DM-1); Home links here. */}
        <Route path="/practice/:code" element={<FactsEntry />} />
        <Route
        path="/activities"
        element={
            <RequireAuth>
            <Activities />
            </RequireAuth>
        }
        />
        <Route
        path="/classes"
        element={
            <RequireAuth>
            <Classes />
            </RequireAuth>
        }
        />
        {/* The Activity Bank (0054): teachers only — list_bank refuses anyone
            else server-side, and the page shows that refusal as its message. */}
        <Route
        path="/bank"
        element={
            <RequireAuth>
            <Bank />
            </RequireAuth>
        }
        />
        {/* D3-A (0126): the page sends anyone but a teacher home, and the
            database refuses a student's second sign-in. */}
        <Route
        path="/account"
        element={
            <RequireAuth>
            <Account />
            </RequireAuth>
        }
        />
        {/* A unit's hook pool, teachers only (0057; chain-hooks-view.md). */}
        <Route
        path="/chains/:chainId"
        element={
            <RequireAuth>
            <ChainHooks />
            </RequireAuth>
        }
        />
        {/* The teacher's number-facts page for one class (D43 slice 1, S-4). */}
        <Route
        path="/classes/:classId/facts"
        element={
            <RequireAuth>
            <FactsTeacher />
            </RequireAuth>
        }
        />
        {/* Period planner PP-1 (0088): class_plan refuses anyone but the class's teacher. */}
        <Route
        path="/classes/:classId/plan"
        element={
            <RequireAuth>
            <ClassPlan />
            </RequireAuth>
        }
        />
        {/* The lesson list (0128, numeracy-lesson-list.md NL-2, NL-10). */}
        <Route
        path="/classes/:classId/lessons"
        element={
            <RequireAuth>
            <ClassLessons />
            </RequireAuth>
        }
        />
        <Route
        path="/lessons/:classId"
        element={
            <RequireAuth>
            <StudentLessons />
            </RequireAuth>
        }
        />
        <Route
        path="/classes/:classId/present"
        element={
            <RequireAuth>
            <ClassPresent />
            </RequireAuth>
        }
        />
        {/* A teacher's per-student view of checked work (class-progress-view.md
            CP-1, D5). The answer panel is a CHILD route so the grid stays
            mounted under it (DR-5: its own address, Back closes it). */}
        {/* The unit tracker (0074, student-unit-tracker.md UT-1, UT-6). */}
        <Route
        path="/progress/:classId"
        element={
            <RequireAuth>
            <StudentTracker />
            </RequireAuth>
        }
        />
        <Route
        path="/classes/:classId/tracker"
        element={
            <RequireAuth>
            <TeacherTracker />
            </RequireAuth>
        }
        />
        <Route
        path="/classes/:classId/progress"
        element={
            <RequireAuth>
            <ClassProgress />
            </RequireAuth>
        }
        >
            <Route path=":studentId/:activityId" element={<AnswerPanel />} />
        </Route>
        <Route
        path="/activity/:id/progress"
        element={
            <RequireAuth>
            <ActivityProgress />
            </RequireAuth>
        }
        >
            <Route path=":studentId" element={<AnswerPanel />} />
        </Route>
        <Route
        path="/activity/:id"
        element={
            <RequireAuth>
            <ActivityEditor />
            </RequireAuth>
        }
        />
        <Route
        path="/activity/:id/print"
        element={
            <RequireAuth>
            <ActivityPrint />
            </RequireAuth>
        }
        />
        <Route
        path="/activity/:id/analytics"
        element={
            <RequireAuth>
            <ActivityAnalytics />
            </RequireAuth>
        }
        />
        <Route
        path="/activity/:id/responses"
        element={
            <RequireAuth>
            <ActivityResponses />
            </RequireAuth>
        }
        />
        {import.meta.env.DEV && (
            <Route path="/playground" element={<Playground />} />
        )}
        {import.meta.env.DEV && (
            <Route path="/dev/foldable-columns" element={<DevFoldableColumns />} />
        )}
        {import.meta.env.DEV && (
            <Route path="/dev/calculator" element={<DevCalculator />} />
        )}
        {import.meta.env.DEV && (
            <Route path="/dev/graph-question" element={<DevGraphQuestion />} />
        )}
        {import.meta.env.DEV && (
            <Route path="/dev/number-line" element={<DevNumberLine />} />
        )}
        {import.meta.env.DEV && (
            <Route path="/dev/data-plot" element={<DevDataPlot />} />
        )}
        {import.meta.env.DEV && (
            <Route path="/dev/config-drawer" element={<DevConfigDrawer />} />
        )}
        {import.meta.env.DEV && (
            <Route path="/dev/viewer" element={<DevViewer />} />
        )}
        <Route path="*" element={<NotFound />} />
        </Routes>
        </Suspense>
        </AppErrorBoundary>
        {/* Not inside an activity (author ruling D2, 2026-10-14): the
            reading tools own that bottom-left corner, and on phones it sat on
            the sticky Check bar. The student keeps it on Home; the choice
            persists, so the activity still renders in it. */}
        {!onActivityPage && <ThemeToggle />}
        <UpdateNotice />
        </SessionProvider>
    );
}
