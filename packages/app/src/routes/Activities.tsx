void import('../lib/clientErrors'); // the teacher-only error log, loaded beside the page (review C5 slice 4)
import { dayMonthYear } from '../lib/dates';
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { leaveOut } from '../lib/loadFailure';
import { reloadKey, updateLoaded, useLoad, type LoadKey } from '../lib/useLoad';
import LoadStatus from '../components/LoadStatus';
import type { Json } from '@activity/db-types';
import { Link, useLocation, useNavigate } from 'react-router';
import { TeacherNav } from '../components/TeacherNav';
import { BarChart3, ClipboardCheck, Copy, Import, Library, Trash2, Users } from 'lucide-react';
import { AddToClassPanel, classesHolding, unitMembership, useClassMembership } from '../components/AddToClass';
import { RepublishDialog } from '../components/RepublishDialog';
import ActivityRowMenu from '../components/ActivityRowMenu';
import { listDeletedActivities, restoreActivity, type DeletedItem } from '../lib/recentlyDeleted';
import { createEmptyDocument } from '@activity/schema';
import { supabase } from '../lib/supabase';
import { rpc } from '../lib/db';
import { useSession } from '../lib/SessionContext';
import { slugify, slugWithSuffix } from '../lib/slug';
import { copyOwnActivity } from '../lib/copyActivity';
import { FILTER_KEYS, STATUS_OPTIONS, matchesQuery, parseStatus, topicGroups } from '../lib/listFilters';
import { useUrlFilters, useUrlText } from '../lib/useUrlFilters';
import { useUndo } from '../lib/useUndo';
import { HIDE_COPY, setActivityHidden } from '../lib/activityHide';
import UndoToasts from '../components/UndoToasts';
import { ChosenTopics, TopicPicker } from '../components/TopicPicker';
import {
    distinctCourses,
    groupByUnit,
    sortForOutline,
    unitOf,
} from '../lib/activityGrouping';
import {
    PEDAGOGICAL_ROLE_LABELS,
    asPedagogicalRole,
} from '../lib/pedagogicalRole';
import { useScrollMemory } from '../lib/useScrollMemory';
import { isBankLister, setActivityListing } from '../lib/bank';
import { chainHooksPath, chainsWithHooks, fetchMyChainHooks, NO_CHAIN_HOOKS, type MyChainHooks } from '../lib/chainHooks';
import { republishCandidates } from '../lib/bulkRepublish';
import { formatActivityMinutes } from '../lib/activityMinutes';

interface ActivityRow {
    id: string;
    title: string;
    status: 'draft' | 'published' | 'archived';
    updated_at: string;
    // Row-native taxonomy (0037). tags drives the filter below; it is the P1
    // caller for the tags column — the column and its reader ship together.
    tags: string[] | null;
    pedagogical_role: string | null;
    // PP-5 (0088): the time estimate; shown when set, nothing when not.
    minutes: number | null;
    // Publish-truth columns (taxonomy R1) PLUS the draft-side values, extracted
    // server-side by a PostgREST json path so the wire never carries 150 whole
    // documents. The outline groups draft-first — see lib/activityGrouping.ts
    // for why the column alone would file a whole authoring sprint under
    // "No unit".
    course: string | null;
    unit: string | null;
    draft_course: string | null;
    draft_unit: string | null;
    // The catalogue file this row was imported from (0038), or null for a
    // hand-made activity. This is the outline's ORDERING key — see
    // lib/activityGrouping.ts. It is never rendered.
    source_path: string | null;
    // The Activity Bank (0054): 'public' = listed; a non-null
    // copied_from_activity_id = this row is a copy added FROM the Bank.
    visibility: string;
    copied_from_activity_id: string | null;
    // "Republish changed" (lib/bulkRepublish.ts). Two scalars pulled by json
    // path, never the draft itself: a draft exists exactly when its
    // schemaVersion does, and its activityType names a quiz or exam (D51).
    draft_schema: string | null;
    draft_type: string | null;
}

// A row's icon controls (R4/R5): a 24px hit target around a 16px icon.
const ICON_BUTTON =
    'inline-flex items-center justify-center rounded-md p-1 transition hover:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink';

// How many activities the "Recently edited" strip carries (D4). Five keeps it
// one row at every viewport; it is a shortcut back into work, not a list.
const RECENT_LIMIT = 5;
/** F-5: how many recent pills show before "+N" (one line at page width). */
const RECENT_SHOWN = 3;

const formatEdited = dayMonthYear;

function StatusBadge({ status }: { status: ActivityRow['status'] }) {
    const styles: Record<ActivityRow['status'], string> = {
        draft: 'bg-surface-2 text-muted',
        published: 'bg-success-bg text-success-strong',
        archived: 'bg-warning-bg-2 text-warning-strong',
    };
    return (
        <span
        className={`rounded-full px-2 py-0.5 text-xs font-medium ${styles[status]}`}
        >
        {status === 'archived' ? HIDE_COPY.badge : status}
        </span>
    );
}

/** The class door's face: a count, never the names (author, 2026-11-15). */
const inClassesLabel = (n: number) => (n === 1 ? 'In 1 class' : `In ${n} classes`);

// The Bank role badge (0037 pedagogical_role). Absent when unclassified —
// "no role" is a legitimate state and deserves no placeholder chrome.
function RoleBadge({ role }: { role: string | null }) {
    const parsed = asPedagogicalRole(role);
    // "Lesson" is the default role, on most rows: a constant is noise (row
    // anatomy R2, 2026-10-14). Review and Practice are the ones worth seeing.
    if (!parsed || parsed === 'lesson') return null;
    return (
        <span className="rounded-full bg-surface-2 px-2 py-0.5 text-xs font-medium text-accent">
        {PEDAGOGICAL_ROLE_LABELS[parsed]}
        </span>
    );
}

/** G-6: what deleting an activity that sits in a class costs. */
/** The My activities list read: the caller's live activities, newest first. */
function fetchActivityRowsRaw() {
    return supabase
        .from('activities')
        .select(
            'id, title, status, updated_at, tags, pedagogical_role, minutes, course, unit,' +
            'source_path, visibility, copied_from_activity_id,' +
            'draft_course:draft_content->meta->>course,' +
            'draft_unit:draft_content->meta->>unit,' +
            'draft_schema:draft_content->>schemaVersion,' +
            'draft_type:draft_content->meta->>activityType',
        )
        .is('deleted_at', null) // redundant with RLS, but self-documenting
        .order('updated_at', { ascending: false });
}

/** The list's one copy (review C5 slice 2, lib/useLoad.ts): remembered for
 *  the visit, so coming back from the editor shows it at once. */
const ACTIVITY_LIST_KEY: LoadKey = ['myActivities'];
async function fetchActivityRows(): Promise<ActivityRow[]> {
    const { data, error } = await fetchActivityRowsRaw();
    if (error) throw new Error(error.message);
    // `as unknown as` is load-bearing, not laziness: supabase-js infers row
    // types by PARSING the select string, and its parser does not understand
    // PostgREST's `->` json-path syntax, so it degrades the whole row to
    // GenericStringError[]. The runtime shape is correct (verified against
    // the live API); the cast restores what the parser could not derive.
    return data as unknown as ActivityRow[];
}
const setActivities = (change: (prev: ActivityRow[]) => ActivityRow[]) =>
    updateLoaded(ACTIVITY_LIST_KEY, change);

// G-6's confirm is loaded on first use: the Activities journey has no room
// for it in the first download (perf-budgets: journey activities).
const ConfirmDialog = lazy(() => import('../components/ConfirmDialog'));
// The ⋯ menu's Preview: the published version, static, under the row. Lazy:
// the viewer is paid for only when a teacher opens one.
const BankPreview = lazy(() => import('../components/BankPreview'));
// Loaded only when something has been deleted (perf-budgets journeys).
const RecentlyDeleted = lazy(() => import('../components/RecentlyDeleted'));

const ACTIVITY_DELETE_COPY = {
    title: (t: string) => `Delete ${t}?`,
    body: (classes: readonly string[] | null) =>
        classes === null
            ? 'It comes off the Home of any class it’s on, straight away.'
            : `It comes off ${listNames(classes)} Home now.`,
    confirm: 'Delete activity',
} as const;

function listNames(names: readonly string[]): string {
    const owned = names.map((n) => `${n}’s`);
    if (owned.length <= 1) return owned[0] ?? '';
    return `${owned.slice(0, -1).join(', ')} and ${owned[owned.length - 1]}`;
}

export default function Activities() {
    const { session } = useSession();
    const navigate = useNavigate();
    // Class membership for the add-to-class doors (assign-to-class A1/A6).
    const membership = useClassMembership();
    // Which add-to-class panel is open: `unit:<key>`, a row id, or none. One
    // at a time, so the page never grows a column of open panels.
    const [classPanel, setClassPanel] = useState<string | null>(null);
    // The one row whose preview is open (the ⋯ menu's Preview).
    const [previewId, setPreviewId] = useState<string | null>(null);
    const location = useLocation();

    const list = useLoad(ACTIVITY_LIST_KEY, fetchActivityRows, { remember: true, refreshOnReturn: true });
    const activities = useMemo(() => list.data ?? [], [list.data]);
    const [republishOpen, setRepublishOpen] = useState(false);
    const listLoading = list.data === null;

    // The Activity Bank curator controls (BK-3/BK-4): shown only to a lister
    // (caps-exempt teacher or admin). The server refuses anyone else anyway.
    const [bankLister, setBankLister] = useState(false);
    const [listingBusy, setListingBusy] = useState<string | null>(null);
    const [listingError, setListingError] = useState<string | null>(null);
    useEffect(() => {
        let cancelled = false;
        void isBankLister().then((ok) => {
            if (!cancelled) setBankLister(ok);
        });
        return () => {
            cancelled = true;
        };
    }, []);

    // The unit headers' "Hooks (n)" links (0057, CH-7). Fetched beside the list,
    // never before it, and a failed or missing read is simply no links (D3):
    // this page must render exactly as it did before hooks existed.
    const [chainHooks, setChainHooks] = useState<MyChainHooks>(NO_CHAIN_HOOKS);
    useEffect(() => {
        let cancelled = false;
        fetchMyChainHooks()
            .then((data) => {
                if (!cancelled) setChainHooks(data);
            })
            .catch(leaveOut('chainHooks')); // no links, no notice (D3)
        return () => {
            cancelled = true;
        };
    }, []);

    // List or unlist one or more PUBLISHED rows; drafts are skipped (listing
    // requires a published version). One busy key covers a whole unit.
    const applyListing = async (rows: ActivityRow[], listed: boolean, busyKey: string) => {
        // Only rows not already in the wanted state: a unit action never
        // re-writes (or re-audits) a row it would leave unchanged.
        const wanted = listed ? 'public' : 'private';
        // A Bank copy is never listed (0055, BK-12); the server refuses it too.
        const targets = rows.filter(
            (r) =>
                r.status === 'published' &&
                r.visibility !== wanted &&
                !(listed && r.copied_from_activity_id),
        );
        if (targets.length === 0) return;
        setListingError(null);
        setListingBusy(busyKey);
        const done: string[] = [];
        try {
            for (const r of targets) {
                await setActivityListing(r.id, listed);
                done.push(r.id);
            }
        } catch (err) {
            setListingError(err instanceof Error ? err.message : 'Could not change the listing.');
        } finally {
            setActivities((cur) =>
                cur.map((a) =>
                    done.includes(a.id) ? { ...a, visibility: listed ? 'public' : 'private' } : a,
                ),
            );
            setListingBusy(null);
        }
    };

    // Scroll restoration on return from the editor (D7). Gated on the list
    // having loaded — before that the page has no height to scroll to.
    useScrollMemory(location.key, !listLoading);

    const [creating, setCreating] = useState(false);
    const [createError, setCreateError] = useState<string | null>(null);

    // Delete-with-undo (design-review, 2026-07-18): deleting is optimistic —
    // the row soft-deletes immediately and drops out of the list, and a toast
    // offers a brief window to restore it (reversibility over confirmation).
    // deletingId guards the button while the soft-delete request is in flight;
    // the undo window is lib/useUndo (review C10 slice 6: one window, paused
    // on hover/focus, one undo at a time), shown by components/UndoToasts;
    // actionError surfaces a failed delete.
    // Tag filter (taxonomy R6 — the P1 caller for the tags column). Multi-select
    // and AND-combining: picking "factoring" then "word problems" narrows to
    // activities carrying BOTH, which is how a teacher actually hunts. Purely
    // client-side over the rows already fetched — the list is one author's own
    // activities, so there is no query to add and no index to depend on.
    // F-1…F-6 (activity-list-filters.md): every filter lives in the URL, so
    // Back, refresh and a shared link keep it. All AND: filters narrow.
    const filters = useUrlFilters();
    const activeTags = filters.getAll(FILTER_KEYS.topic);
    const [search, setSearchText] = useUrlText(filters, FILTER_KEYS.query);
    const statusFilter = parseStatus(filters.get(FILTER_KEYS.status) || null);
    const setSearch = setSearchText;
    // F-5: the strip shows three; "+N" opens the rest.
    const [showAllRecent, setShowAllRecent] = useState(false);
    const searchRef = useRef<HTMLInputElement | null>(null);

    const [deletingId, setDeletingId] = useState<string | null>(null);
    // E-1 (ui-review-group-e.md): "Make a copy" — a new draft, opened in the
    // editor. The id being copied disables its button against a double click.
    const [copyingId, setCopyingId] = useState<string | null>(null);
    const handleCopy = async (activity: ActivityRow) => {
        const ownerId = session?.user.id;
        if (!ownerId) return;
        setCopyingId(activity.id);
        setActionError(null);
        try {
            const id = await copyOwnActivity(activity.id, ownerId);
            navigate(`/activity/${id}`);
        } catch (err) {
            setActionError(err instanceof Error ? err.message : 'Could not make the copy.');
            setCopyingId(null);
        }
    };
    const [actionError, setActionError] = useState<string | null>(null);
    // The row is already soft-deleted server-side; after the window the toast
    // just clears (the 30-day purge_soft_deleted cron eventually hard-deletes
    // it). The "Add to a class" panel offers its removals here too, so closing
    // it keeps them. No focus handoff: the search box is far up a long list,
    // and focusing it scrolled the page and caught the next keystrokes.
    const undo = useUndo();
    // G-6: the activity waiting on the delete confirm, with the classes it's in
    // (null: membership not loaded, so the dialog speaks generally).
    const [confirmDelete, setConfirmDelete] = useState<{ activity: ActivityRow; classes: string[] | null } | null>(null);
    // 0117 (E-2): hiding asks first; Publish again does not (it only shows).
    const [confirmHide, setConfirmHide] = useState<{ activity: ActivityRow; classes: string[] } | null>(null);
    const setStatus = (id: string, status: ActivityRow['status']) =>
        setActivities((prev) => prev.map((x) => (x.id === id ? { ...x, status } : x)));
    const [notice, setNotice] = useState<string | null>(null);
    const publishAgain = async (activity: ActivityRow) => {
        await setActivityHidden(activity.id, false);
        setStatus(activity.id, 'published');
        setNotice(HIDE_COPY.shownAgain(activity.title, (activity.draft_schema ?? null) !== null));
    };

    // `/` focuses search (D9), with the standard guard: ignored while an
    // input/textarea/contenteditable already has focus, so typing a slash into
    // the search box (or any future field) still types a slash. The editor's
    // own slash menu lives on a different route entirely.
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
            const el = document.activeElement as HTMLElement | null;
            if (
                el &&
                (el.tagName === 'INPUT' ||
                    el.tagName === 'TEXTAREA' ||
                    el.isContentEditable)
            ) {
                return;
            }
            e.preventDefault();
            searchRef.current?.focus();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);


    // G-6: soft-deleted activities, restorable until the 30-day purge. A failed
    // read (or 0086 not applied yet) just hides the section.
    const [deleted, setDeleted] = useState<DeletedItem[]>([]);
    const refreshDeleted = useCallback(() => {
        listDeletedActivities().then(setDeleted, () => setDeleted([]));
    }, []);
    useEffect(() => {
        refreshDeleted();
    }, [refreshDeleted]);
    const restoreFromDeleted = async (activityId: string) => {
        await restoreActivity(activityId);
        undo.dismiss(activityId);
        reloadKey(ACTIVITY_LIST_KEY);
        refreshDeleted();
    };

    // RequireAuth guarantees a session before this route renders; this guard is
    // here so TypeScript can narrow `session` to non-null below.
    if (!session) return null;

    // Inserts a new activity, retrying on a 23505 unique-violation against
    // `unique (owner_id, slug)` with a suffix (numeric, then random — see
    // slugWithSuffix). The DB constraint is the arbiter, so concurrent creates
    // can't both claim a slug.
    const createActivity = async (title: string): Promise<string> => {
        const base = slugify(title);
        const doc = createEmptyDocument({ title });
        const MAX_ATTEMPTS = 10;

        for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
            const { data, error } = await supabase
            .from('activities')
            .insert({
                owner_id: session.user.id,
                title,
                slug: slugWithSuffix(base, attempt),
                    // A jsonb column: the generated `Json` has an index signature the document
                // interface lacks, so it is cast for the TYPE only (review C1 slice 4).
                draft_content: doc as unknown as Json,
            })
            .select('id')
            .single();

            if (error) {
                if (error.code === '23505') continue; // slug taken — try next suffix
                throw error;
            }
            if (!data) throw new Error('Insert returned no row.');
            return data.id;
        }
        throw new Error('Could not create the activity. Please try again.');
    };

    // Instant-create (design-review, 2026-07-18): one click inserts an
    // "Untitled activity" and lands in the editor with the title focused +
    // selected (the { fresh: true } nav state drives that). No title form, no
    // slug explanation — naming happens on the object itself, non-blocking.
    // The slug is internal-only, so "untitled-activity-N" slugs are harmless.
    const handleCreate = async () => {
        setCreating(true);
        setCreateError(null);
        try {
            const id = await createActivity('Untitled activity');
            // success: leaving the page, no need to reset `creating`
            navigate(`/activity/${id}`, { state: { fresh: true } });
        } catch (err) {
            setCreateError(
                err instanceof Error ? err.message : 'Could not create activity.',
            );
            setCreating(false);
        }
    };

    // Soft delete: set deleted_at, the documented "deletion" mechanism. This
    // goes through the soft_delete_activity RPC, NOT a direct update. A
    // client-side `update activities set deleted_at` is blocked by RLS:
    // activities_select_own gates on `deleted_at is null`, and Postgres
    // requires the post-update row to still pass the SELECT policy, so setting
    // deleted_at trips "new row violates row-level security policy". The RPC is
    // SECURITY DEFINER and owner-checked (see 0008_soft_delete_activity.sql).
    // The list query and RLS still filter `deleted_at is null`, so the row
    // vanishes from view; the 30-day purge_soft_deleted cron hard-deletes it
    // (cascading versions/submissions) later.
    //
    // The delete is optimistic: on success the row leaves the list and joins
    // the undo toasts. The soft-delete has already committed server-side —
    // the toast is the window to call restore_activity (0012), not a pending
    // confirmation.
    const handleDelete = async (activity: ActivityRow) => {
        setDeletingId(activity.id);
        setActionError(null);
        const { error } = await rpc('soft_delete_activity', {
            p_activity_id: activity.id,
        });
        setDeletingId(null);
        if (error) {
            setActionError(`Couldn't delete "${activity.title}": ${error.message}`);
            return;
        }
        setActivities((prev) => prev.filter((a) => a.id !== activity.id));
        undo.offer({
            id: activity.id,
            label: `Deleted “${activity.title}”`,
            failedLabel: `Couldn't undo — “${activity.title}” is still deleted.`,
            restore: () => restoreDeleted(activity),
        });
        refreshDeleted();
    };

    // Undo a delete: restore the row via the restore_activity RPC (0012). On
    // success the row returns to the top of the list (restore bumps updated_at
    // server-side; we mirror that so the client order matches a reload). On
    // failure it rejects: the row stays deleted — the soft-delete already
    // stands — and the toast says so.
    const restoreDeleted = async (activity: ActivityRow) => {
        const { error } = await rpc('restore_activity', {
            p_activity_id: activity.id,
        });
        if (error) throw new Error(error.message);
        const restored: ActivityRow = {
            ...activity,
            updated_at: new Date().toISOString(),
        };
        setActivities((prev) =>
            // By id: a re-read that landed first may already hold it (F6).
            [restored, ...prev.filter((a) => a.id !== restored.id)].sort((a, b) =>
                b.updated_at.localeCompare(a.updated_at),
            ),
        );
        refreshDeleted();
    };

    // F-1: the topics in use, grouped by unit — derived from the loaded rows
    // rather than queried, so the panel and the rows can't disagree.
    const topics = topicGroups(activities, (a) => a.tags, (a) => unitOf(a));

    const toggleTag = (tag: string) => filters.toggle(FILTER_KEYS.topic, tag);

    const clearFilters = () => {
        filters.set({ [FILTER_KEYS.topic]: null, [FILTER_KEYS.status]: null, [FILTER_KEYS.query]: null });
    };

    // The recent strip (D4): most-recently-edited first, ALWAYS from the full
    // set — it is a shortcut back into work, so a filter must not empty it.
    //
    // ⚠ SORTED HERE, not inherited from the query. This used to read
    // `activities.slice(0, RECENT_LIMIT)`, which depended on the list arriving
    // updated_at-ordered — a contract asserted only in a comment and
    // re-established by hand in restoreDeleted. Lane B reorders rows for the
    // outline, so the strip now sorts for the property it actually needs and
    // the query is free to order by anything.
    const recent = [...activities]
        .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
        .slice(0, RECENT_LIMIT);

    // Every filter ANDs. Search is a case-insensitive substring over the title,
    // which is what "I know its name" retrieval actually needs.
    const query = search.trim().toLowerCase();
    const anyFilter =
        activeTags.length > 0 || statusFilter !== 'all' || query.length > 0;

    // Plain computation, NOT useMemo: these sit below the `if (!session)`
    // early return, where a hook would be a rules-of-hooks violation (lint
    // caught exactly that). Filtering + grouping a few hundred rows is
    // microseconds, so memoizing would buy nothing and cost a real hazard.
    const changedIds = new Set(republishCandidates(activities).map((c) => c.row.id));
    const visibleActivities = activities.filter((a) => {
        if (statusFilter === 'drafts' && a.status !== 'draft') return false;
        if (statusFilter === 'published' && a.status !== 'published') return false;
        if (statusFilter === 'hidden' && a.status !== 'archived') return false;
        if (statusFilter === 'changed' && !changedIds.has(a.id)) return false;
        if (!matchesQuery(a.title, a.tags, query)) return false;
        return activeTags.every((t) => (a.tags ?? []).includes(t));
    });

    // The outline itself (D3): rows in catalogue-path order within each group,
    // groups ordered by their lowest catalogue path, "No unit" last. Groups
    // with no surviving rows simply do not appear — D6: a filtered view shows
    // hits, not absences.
    //
    // ⚠ `orderFrom` is the whole of D6 in one argument. Group order is derived
    // from row data, and this call passes the FILTERED array, so without it a
    // search that removes a group's lowest-path row would relocate that group
    // mid-keystroke. Ordering from the unfiltered set means a filter can only
    // remove groups, never move them — which is D6's own rationale, that the
    // unfiltered outline is the stable spatial map.
    const groups = groupByUnit(sortForOutline(visibleActivities), {
        orderFrom: activities,
    });
    // The WHOLE unit, in teaching order, for the add-to-class door: a search
    // narrows what the list shows, never what "add this unit" adds.
    const fullUnits = new Map(
        groupByUnit(sortForOutline(activities)).map((g) => [g.key, g.rows]),
    );

    // Name the course in group headers only when there is more than one to
    // distinguish. Repeating "Algebra II" above every unit is a constant, and
    // constants are noise.
    const showCourseInHeaders = distinctCourses(activities).length > 1;

    // "Republish changed" (R-1..R-7): shown only when something is waiting,
    // and its count is what the dialog would republish (quizzes and exams
    // are listed there as skipped, not counted).
    const changed = republishCandidates(activities);
    const changedCount = changed.filter((c) => c.skip === null).length;

    // A filtered-to-nothing list is a different state from an empty library,
    // and it needs a different message plus a way back out.
    const filteredToNothing =
        activities.length > 0 && visibleActivities.length === 0;

    return (
        <main className="min-h-screen bg-surface p-8">
        <div className="mx-auto max-w-2xl">
        <TeacherNav />
        <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-ink">My activities</h1>
        <div className="flex items-center gap-3">
        {changedCount > 0 && (
            <button
            type="button"
            onClick={() => setRepublishOpen(true)}
            className="rounded-md border border-line-strong px-4 py-2 text-sm font-medium text-ink shadow-sm transition hover:bg-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
            Republish changed ({changedCount})
            </button>
        )}
        <button
        type="button"
        onClick={handleCreate}
        disabled={creating}
        className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-primary-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-50"
        >
        {creating ? 'Creating…' : 'New activity'}
        </button>
        </div>
        </div>

        {republishOpen && (
            <RepublishDialog
            candidates={changed}
            onClose={(republished) => {
                setRepublishOpen(false);
                // publish_activity clears the draft, so these leave the count.
                if (republished.length > 0) {
                    const done = new Set(republished);
                    setActivities((prev) =>
                        prev.map((a) => (done.has(a.id) ? { ...a, draft_schema: null, draft_type: null } : a)),
                    );
                }
            }}
            />
        )}

        {createError && (
            <p className="mt-3 text-sm text-danger">
            Couldn't create activity: {createError}
            </p>
        )}

        {/* Recently edited (D4): the resume-work shortcut, above everything.
            Always drawn from the FULL set — a filter must never empty it — and
            absent entirely when there is nothing yet, so it costs no layout. */}
        {recent.length > 0 && (
            /* A navigation landmark, not decoration: it is a set of links out
               of this page. The per-link aria-label carries the context the
               heading gives sighted readers — without it these are duplicate
               accessible names for the outline rows below, which is both
               noisier for a screen reader and genuinely ambiguous. */
            <nav
            aria-label="Recently edited"
            className="mt-5 flex flex-wrap items-center gap-1.5"
            data-recent-strip
            >
            <span aria-hidden="true" className="text-[10px] font-semibold uppercase tracking-wide text-muted">
            Recently edited
            </span>
            {(showAllRecent ? recent : recent.slice(0, RECENT_SHOWN)).map((a) => (
                <Link
                key={a.id}
                to={`/activity/${a.id}`}
                aria-label={`${a.title} — recently edited`}
                className="max-w-[11rem] truncate rounded-full border border-line bg-canvas px-2.5 py-1 text-xs font-medium text-muted transition hover:border-line-strong hover:text-ink"
                >
                {a.title}
                </Link>
            ))}
            {recent.length > RECENT_SHOWN && (
                <button
                type="button"
                aria-expanded={showAllRecent}
                onClick={() => setShowAllRecent((v) => !v)}
                className="text-xs font-medium text-muted underline underline-offset-2 hover:text-strong"
                >
                {showAllRecent ? 'Fewer' : `+${recent.length - RECENT_SHOWN}`}
                </button>
            )}
            </nav>
        )}

        {/* The filter bar (F-1…F-4): search (titles AND topics), Topics, and
            Status on one line; chosen topics on one line below, only while
            some are chosen. The placeholder advertises the "/" shortcut. */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
        <input
        ref={searchRef}
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        onKeyDown={(e) => {
            if (e.key === 'Escape') {
                // Claimed (review C10 slice 4): clearing the search must not
                // also close an open "Add to a class" panel.
                e.preventDefault();
                setSearch('');
                e.currentTarget.blur();
            }
        }}
        aria-label="Search activities and topics"
        placeholder="Search activities and topics…    /"
        className="min-w-[12rem] flex-1 rounded-md border border-line-strong bg-canvas px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
        />
        <TopicPicker groups={topics} chosen={activeTags} onToggle={toggleTag} />
        {activities.length > 0 && (
            <select
            aria-label="Status"
            value={statusFilter}
            onChange={(e) => filters.set({ [FILTER_KEYS.status]: e.target.value === 'all' ? null : e.target.value })}
            className="min-h-9 rounded-md border border-line-strong bg-canvas px-2 text-sm text-ink"
            >
            {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                {o.label}
                </option>
            ))}
            </select>
        )}
        </div>
        <ChosenTopics
        chosen={activeTags}
        onRemove={toggleTag}
        onClear={() => filters.set({ [FILTER_KEYS.topic]: null })}
        />

        {/* Count line — aria-live so a filter's effect is ANNOUNCED, not just
            shown. Only rendered while a filter is active; an unfiltered list
            needs no running total. */}
        {anyFilter && !listLoading && (
            <p className="mt-2 text-xs text-muted" role="status" aria-live="polite">
            {visibleActivities.length} of {activities.length} shown
            {' · '}
            <button
            type="button"
            onClick={clearFilters}
            className="font-medium underline underline-offset-2 transition hover:text-ink"
            >
            clear
            </button>
            </p>
        )}

        <div className="mt-6">
        {listLoading ? (
            <LoadStatus state={list} what="your activities" />
        ) : activities.length === 0 ? (
            /* The empty library is a new teacher's first screen, so it names
               the two ways in and the step after (where students come from). */
            <section
            aria-labelledby="empty-library-heading"
            data-empty-library
            className="rounded-lg border border-line bg-canvas p-5"
            >
            <h2 id="empty-library-heading" className="text-base font-semibold text-ink">
            No activities yet
            </h2>
            <ul className="mt-3 space-y-3 text-sm text-muted">
            <li>
            <Link to="/bank" className="font-medium text-strong underline underline-offset-2">
            Browse the Activity Bank
            </Link>
            : ready-made activities in teaching order. A copy is yours and already published,
            so you can share it with a class straight away.
            </li>
            <li>
            <button
            type="button"
            onClick={handleCreate}
            disabled={creating}
            className="font-medium text-strong underline underline-offset-2 disabled:opacity-60"
            >
            Create an activity
            </button>
            : start from a blank page, or use Import in the editor to paste markdown.
            </li>
            </ul>
            <p className="mt-4 border-t border-line pt-3 text-sm text-muted">
            To give students an activity, add it to a class in{' '}
            <Link to="/classes" className="font-medium text-strong underline underline-offset-2">
            My classes
            </Link>
            , where each class has a join code to give them.
            </p>
            </section>
        ) : filteredToNothing ? (
            <p className="text-muted">
            No activities match the current filter.{' '}
            <button
            type="button"
            onClick={clearFilters}
            className="font-medium underline underline-offset-2 transition hover:text-ink"
            >
            Clear the filter
            </button>
            </p>
        ) : (
            /* The outline (D3). One <section> per unit with an <h2> header, so
               the page outline IS the document outline — a screen reader gets
               the year as a table of contents for free. Groups with no
               surviving rows are simply absent (D6). */
            <div className="space-y-6">
            {groups.map((group) => {
                const headingId = `unit-${group.key}`;
                const drafts = group.rows.filter(
                    (r) => r.status === 'draft',
                ).length;
                // Sort-INDEPENDENT. This used to read courseOf(group.rows[0]),
                // which named whichever course the sort happened to put first
                // — so changing the sort silently relabelled a mixed group. A
                // group whose rows carry several courses has no one course to
                // advertise, and saying nothing is the honest answer.
                const groupCourses = distinctCourses(group.rows);
                const course =
                    groupCourses.length === 1 ? groupCourses[0] : null;
                return (
                    <section key={group.key} aria-labelledby={headingId}>
                    <div className="sticky top-0 z-10 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-line bg-surface pb-1.5 pt-2">
                    <h2
                    id={headingId}
                    className="text-sm font-semibold text-ink"
                    >
                    {showCourseInHeaders && course
                        ? `${course} — ${group.unit ?? 'No unit'}`
                        : (group.unit ?? 'No unit')}
                    </h2>
                    <span className="text-xs text-muted">
                    {group.rows.length}
                    {group.rows.length === 1 ? ' activity' : ' activities'}
                    {drafts > 0 && ` · ${drafts} draft${drafts === 1 ? '' : 's'}`}
                    </span>
                    <span className="ml-auto flex flex-wrap items-baseline justify-end gap-x-3 gap-y-1 whitespace-nowrap">
                    {group.rows.some((r) => r.status === 'published') && (() => {
                        // A6: which classes hold this unit, and how much of it.
                        // A COUNT on the door, not the names (author,
                        // 2026-11-15: a list of classes took too much room);
                        // the names are its tooltip and the panel it opens.
                        const ids = (fullUnits.get(group.key) ?? group.rows)
                            .filter((r) => r.status === 'published')
                            .map((r) => r.id);
                        const held = unitMembership(membership, ids);
                        const names = held
                            .map(({ cls, count }) =>
                                count === ids.length ? cls.name : `${cls.name} (${count}/${ids.length})`,
                            )
                            .join(', ');
                        const unitName = group.unit ?? 'No unit';
                        return (
                        <button
                        type="button"
                        aria-expanded={classPanel === `unit:${group.key}`}
                        aria-label={
                            held.length > 0
                                ? `Unit ${unitName}: in ${names}. Change classes`
                                : `Add unit ${unitName} to a class`
                        }
                        title={held.length > 0 ? `In ${names}` : undefined}
                        data-unit-membership={held.length > 0 ? names : undefined}
                        onClick={() =>
                            setClassPanel((cur) => (cur === `unit:${group.key}` ? null : `unit:${group.key}`))
                        }
                        className="text-xs font-medium text-ink underline underline-offset-2 hover:text-strong"
                        >
                        {held.length > 0
                            ? inClassesLabel(held.length) +
                              // The partial counts were on screen before; on a
                              // tablet a tooltip never shows, so say there are some.
                              (held.some(({ count }) => count < ids.length)
                                  ? ` (${held.filter(({ count }) => count < ids.length).length} partly)`
                                  : '')
                            : 'Add to class…'}
                        </button>
                        );
                    })()}
                    {chainsWithHooks(chainHooks, group.rows.map((r) => r.id)).map((chain) => (
                        <Link
                        key={chain}
                        to={chainHooksPath(chain)}
                        className="text-xs font-medium text-muted underline underline-offset-2 hover:text-strong"
                        >
                        Hooks ({chainHooks.chains[chain]?.length ?? 0})
                        </Link>
                    ))}
                    {bankLister && group.rows.some((r) => r.status === 'published' && !r.copied_from_activity_id) && (() => {
                        const published = group.rows.filter(
                            (r) => r.status === 'published' && !r.copied_from_activity_id,
                        );
                        const allListed = published.every((r) => r.visibility === 'public');
                        return (
                            <button
                            type="button"
                            disabled={listingBusy !== null}
                            onClick={() => void applyListing(published, !allListed, `unit:${group.key}`)}
                            className="text-xs font-medium text-muted underline underline-offset-2 hover:text-strong disabled:opacity-50"
                            >
                            {listingBusy === `unit:${group.key}`
                                ? 'Updating…'
                                : allListed
                                  ? 'Remove unit from the Bank'
                                  : 'List unit in the Bank'}
                            </button>
                        );
                    })()}
                    </span>
                    </div>

                    {classPanel === `unit:${group.key}` && (
                        <AddToClassPanel
                            undo={undo}
                        targets={fullUnits.get(group.key) ?? group.rows}
                        membership={membership}
                        label={group.unit ?? 'No unit'}
                        onClose={() => setClassPanel(null)}
                        />
                    )}

                    {/* Flat rows, hairline separators (D8). The card-per-row
                        treatment fails the hard rules at 150 rows: the
                        decoration IS the noise. Structure comes from the
                        header above; the row carries only content. */}
                    {/* No overflow-hidden: it clipped each row's ⋯ menu. The
                        first and last rows round their own hover instead. */}
                    <ul className="mt-1.5 rounded-lg border border-line bg-canvas">
                    {group.rows.map((a, i) => (
                        <li
                        key={a.id}
                        className={`flex flex-wrap items-center gap-x-3 px-3.5 py-2 transition first:rounded-t-lg last:rounded-b-lg hover:bg-surface-2 ${
                            i > 0 ? 'border-t border-line' : ''
                        }`}
                        >
                        {/* Row anatomy amended 2026-10-14 (R1–R7, amends D8):
                            the title owns the row; only EXCEPTIONS get a badge
                            (draft, a non-lesson role); the edited date moved to
                            the title's tooltip; Analytics, Delete and the Bank
                            markers are icons with names. */}
                        <Link
                        to={`/activity/${a.id}`}
                        title={`${a.title}\nEdited ${formatEdited(a.updated_at)}`}
                        className="min-w-0 flex-1 basis-full truncate text-sm font-medium text-ink hover:underline sm:basis-0"
                        >
                        {a.title}
                        </Link>
                        <span className="ml-auto flex shrink-0 items-center gap-2">
                        {a.copied_from_activity_id && (
                            <Import
                            role="img"
                            aria-label="From the Activity Bank: this copy is yours"
                            className="h-3.5 w-3.5 text-faint"
                            >
                            <title>From the Activity Bank: this copy is yours</title>
                            </Import>
                        )}
                        {a.minutes != null && (
                            <span className="text-xs text-faint" data-activity-minutes>
                                {formatActivityMinutes(a.minutes)}
                            </span>
                        )}
                        <RoleBadge role={a.pedagogical_role} />
                        {a.status !== 'published' && <StatusBadge status={a.status} />}
                        {a.status === 'published' && (() => {
                            // A1 single door + A6 membership in one control:
                            // it names the classes holding this activity, or
                            // offers to add it to one.
                            const held = classesHolding(membership, a.id);
                            return (
                                <button
                                type="button"
                                aria-expanded={classPanel === a.id}
                                aria-label={
                                    held.length > 0
                                        ? `${a.title}: on Home in ${held.map((c) => c.name).join(', ')}. Change classes`
                                        : `Add ${a.title} to a class`
                                }
                                title={held.length > 0 ? `On Home in ${held.map((c) => c.name).join(', ')}` : undefined}
                                onClick={() => setClassPanel((cur) => (cur === a.id ? null : a.id))}
                                className="text-xs font-medium text-muted underline underline-offset-2 hover:text-strong"
                                >
                                {held.length > 0 ? inClassesLabel(held.length) : 'Add to class'}
                                </button>
                            );
                        })()}
                        {bankLister && a.status === 'published' && !a.copied_from_activity_id ? (
                            // R5: the marker IS the control. Filled = listed.
                            <button
                            type="button"
                            disabled={listingBusy !== null}
                            onClick={() => void applyListing([a], a.visibility !== 'public', a.id)}
                            aria-label={a.visibility === 'public' ? `Remove ${a.title} from the Activity Bank` : `List ${a.title} in the Activity Bank`}
                            aria-pressed={a.visibility === 'public'}
                            title={a.visibility === 'public' ? 'In the Activity Bank. Click to remove' : 'Not in the Activity Bank. Click to list'}
                            className={`${ICON_BUTTON} ${
                                a.visibility === 'public'
                                    ? 'bg-success-bg text-success-strong'
                                    : 'text-faint hover:text-strong'
                            } disabled:opacity-50`}
                            >
                            <Library aria-hidden="true" className="h-4 w-4" />
                            </button>
                        ) : a.visibility === 'public' && a.status !== 'archived' ? (
                            <span title="In the Activity Bank" className="rounded-md bg-success-bg p-1 text-success-strong">
                            <Library role="img" aria-label="In the Activity Bank" className="h-4 w-4" />
                            </span>
                        ) : null}
                        {/* Each rostered student's checked work, by class (0061,
                            class-progress-view.md D5): beside Analytics and Responses. */}
                        <Link
                        to={`/activity/${a.id}/progress`}
                        aria-label={`Progress for ${a.title}`}
                        title="Progress"
                        className={`${ICON_BUTTON} text-muted hover:text-strong`}
                        >
                        <Users aria-hidden="true" className="h-4 w-4" />
                        </Link>
                        <Link
                        to={`/activity/${a.id}/analytics`}
                        aria-label={`Analytics for ${a.title}`}
                        title="Analytics"
                        className={`${ICON_BUTTON} text-muted hover:text-strong`}
                        >
                        <BarChart3 aria-hidden="true" className="h-4 w-4" />
                        </Link>
                        {/* The grading queue (hand-graded answers, by question). It had no
                            link anywhere until 2026-10-17: the author found the gap looking
                            for a test student's work. */}
                        <Link
                        to={`/activity/${a.id}/responses`}
                        aria-label={`Responses for ${a.title}`}
                        title="Responses"
                        className={`${ICON_BUTTON} text-muted hover:text-strong`}
                        >
                        <ClipboardCheck aria-hidden="true" className="h-4 w-4" />
                        </Link>
                        <ActivityRowMenu
                        activityId={a.id}
                        title={a.title}
                        published={a.status === 'published'}
                        hidden={a.status === 'archived'}
                        onHide={() => setConfirmHide({ activity: a, classes: classesHolding(membership, a.id).map((c) => c.name) })}
                        onPublishAgain={() => {
                            setActionError(null);
                            undo.dismiss(`hide:${a.id}`); // its Undo would do the same
                            publishAgain(a).catch((err: unknown) =>
                                setActionError(`Couldn't publish “${a.title}” again: ${err instanceof Error ? err.message : String(err)}`),
                            );
                        }}
                        previewOpen={previewId === a.id}
                        onTogglePreview={() => setPreviewId((cur) => (cur === a.id ? null : a.id))}
                        buttonClassName={`${ICON_BUTTON} text-muted hover:text-strong`}
                        />
                        {/* Not on a Bank copy (Fable review of E-1): a client insert
                            can't carry `copied_from_*` (the provenance guard), so a
                            copy of a copy would lose its DoL, practice and glossary
                            links to the original, and could be listed as the
                            teacher's own work (BK-12). Filed in TODOS. */}
                        {!a.copied_from_activity_id && (
                        <button
                        type="button"
                        onClick={() => void handleCopy(a)}
                        disabled={copyingId !== null}
                        aria-label={`Make a copy of ${a.title}`}
                        title="Make a copy"
                        className={`${ICON_BUTTON} text-muted hover:text-strong disabled:cursor-not-allowed disabled:opacity-50`}
                        >
                        <Copy aria-hidden="true" className="h-4 w-4" />
                        </button>
                        )}
                        <button
                        type="button"
                        onClick={() => {
                            // G-6: one in a class asks first and names the
                            // classes; one in no class keeps one click + undo.
                            // Until membership has loaded (or if it failed) we
                            // can't know, so it asks with general wording.
                            if (membership.status !== 'ready') {
                                setConfirmDelete({ activity: a, classes: null });
                                return;
                            }
                            const held = classesHolding(membership, a.id);
                            if (held.length > 0) setConfirmDelete({ activity: a, classes: held.map((c) => c.name) });
                            else void handleDelete(a);
                        }}
                        disabled={deletingId === a.id}
                        aria-label={`Delete ${a.title}`}
                        title="Delete"
                        className={`${ICON_BUTTON} text-muted hover:text-danger disabled:cursor-not-allowed disabled:opacity-50`}
                        >
                        <Trash2 aria-hidden="true" className="h-4 w-4" />
                        </button>
                        </span>
                        {previewId === a.id && a.status === 'published' && (
                            <div className="mt-2 basis-full pb-1" data-row-preview>
                            <p className="mb-1.5 text-xs text-muted">
                            What students see: the published version, with nothing to press.
                            {changedIds.has(a.id) && (
                                <>
                                {' '}
                                <span className="font-medium text-strong" data-preview-unpublished>
                                You have unpublished changes; students still see this version.
                                </span>
                                </>
                            )}
                            {' '}
                            <button
                            type="button"
                            onClick={() => setPreviewId(null)}
                            className="font-medium underline underline-offset-2 hover:text-strong"
                            >
                            Hide preview
                            </button>
                            </p>
                            <Suspense fallback={<p className="text-sm text-muted">Loading the preview…</p>}>
                            <BankPreview activityId={a.id} />
                            </Suspense>
                            </div>
                        )}
                        {classPanel === a.id && (
                            <AddToClassPanel
                            undo={undo}
                            targets={[a]}
                            membership={membership}
                            label={a.title}
                            onClose={() => setClassPanel(null)}
                            />
                        )}
                        </li>
                    ))}
                    </ul>
                    </section>
                );
            })}
            </div>
        )}
        {actionError && (
            <p className="mt-3 text-sm text-danger" role="alert">{actionError}</p>
        )}
        {/* 0117 (E-2 H-4): Publish again says what happened. */}
        {notice && (
            <p className="mt-3 text-sm text-strong" role="status" data-hide-notice>{notice}</p>
        )}
        {listingError && (
            <p className="mt-3 text-sm text-danger" role="alert">{listingError}</p>
        )}
        {deleted.length > 0 && (
            <Suspense fallback={null}>
            <RecentlyDeleted items={deleted} onRestore={restoreFromDeleted} noun="activity" />
            </Suspense>
        )}
        </div>
        </div>

        {confirmDelete && (
            <Suspense fallback={null}>
            <ConfirmDialog
            title={ACTIVITY_DELETE_COPY.title(confirmDelete.activity.title)}
            confirmLabel={ACTIVITY_DELETE_COPY.confirm}
            danger
            onCancel={() => setConfirmDelete(null)}
            onConfirm={async () => {
                const target = confirmDelete.activity;
                setConfirmDelete(null);
                await handleDelete(target);
            }}
            >
            <p>{ACTIVITY_DELETE_COPY.body(confirmDelete.classes)}</p>
            </ConfirmDialog>
            </Suspense>
        )}

        {confirmHide && (
            <Suspense fallback={null}>
            <ConfirmDialog
            title={HIDE_COPY.title(confirmHide.activity.title)}
            confirmLabel={HIDE_COPY.confirm}
            onCancel={() => setConfirmHide(null)}
            onConfirm={async () => {
                const target = confirmHide.activity;
                await setActivityHidden(target.id, true);
                setConfirmHide(null);
                setNotice(null);
                setClassPanel((cur) => (cur === target.id ? null : cur));
                setStatus(target.id, 'archived');
                undo.offer({
                    id: `hide:${target.id}`,
                    label: HIDE_COPY.hiddenToast(target.title),
                    failedLabel: `Couldn't undo: “${target.title}” is still hidden. Use Publish again in its ⋯ menu.`,
                    restore: () => publishAgain(target),
                });
            }}
            >
            <p>{HIDE_COPY.body(confirmHide.classes)}</p>
            </ConfirmDialog>
            </Suspense>
        )}

        {/* Undo toasts — one per committed delete or class removal, bottom-left
            in the thumb zone (lib/useUndo + components/UndoToasts). */}
        <UndoToasts state={undo} />
        </main>
    );
}
