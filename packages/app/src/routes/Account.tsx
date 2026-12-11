// =============================================================================
// Account — /account, a teacher's sign-in methods (D3-A, 0126)
// -----------------------------------------------------------------------------
// Lists the Google and Microsoft sign-ins that open this account, adds another,
// and removes one while at least one stays. A failed add comes back here with
// its error in the address; it is read once and cleared, so a refresh does not
// repeat it.
// =============================================================================

void import('../lib/clientErrors'); // the teacher-only error log, loaded beside the page (review C5 slice 4)
import { useCallback, useEffect, useState } from 'react';
import { Navigate } from 'react-router';
import ConfirmDialog from '../components/ConfirmDialog';
import { TeacherNav } from '../components/TeacherNav';
import { PROVIDER_NAME, SIGN_IN_PROVIDERS, type SignInProvider } from '../lib/authProviders';
import { useSession } from '../lib/SessionContext';
import {
    ADDED_PARAM,
    addSignInMethod,
    linkErrorMessage,
    listSignInMethods,
    readLinkError,
    removeSignInMethod,
    type SignInMethod,
} from '../lib/signInMethods';

const BTN =
    'min-h-11 rounded-md border border-line-strong bg-canvas px-4 py-2.5 text-sm font-medium text-strong shadow-sm transition hover:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-50';

interface Arrival {
    error: string | null;
    added: SignInProvider | null;
}

/** What the provider sent us back with, if this visit is a return trip. */
function readArrival(): Arrival {
    const url = new URL(window.location.href);
    const failed = readLinkError(url);
    if (failed) return { error: linkErrorMessage(failed.code), added: null };
    const added = url.searchParams.get(ADDED_PARAM);
    return { error: null, added: SIGN_IN_PROVIDERS.find((p) => p === added) ?? null };
}

function nameOf(m: SignInMethod): string {
    return m.email ? `${PROVIDER_NAME[m.provider]} (${m.email})` : PROVIDER_NAME[m.provider];
}

export default function Account() {
    const { role, roleStatus, retryRole } = useSession();
    const [arrival] = useState(readArrival);
    const [methods, setMethods] = useState<SignInMethod[] | null>(null);
    const [loadError, setLoadError] = useState(false);
    const [error, setError] = useState<string | null>(arrival.error);
    const [note, setNote] = useState('');
    const [leaving, setLeaving] = useState(false);
    const [removing, setRemoving] = useState<SignInMethod | null>(null);

    const isTeacher = role === 'teacher' || role === 'admin';

    const load = useCallback(async (): Promise<SignInMethod[]> => {
        setLoadError(false);
        try {
            const next = await listSignInMethods();
            setMethods(next);
            return next;
        } catch (err) {
            console.error('Sign-in methods failed to load:', err);
            setLoadError(true);
            return [];
        }
    }, []);

    useEffect(() => {
        if (!isTeacher) return;
        // Only after the load: auth-js reads its session from this same
        // address, and the call above waits for it to finish.
        void load().then((found) => {
            // Say it worked only when the list shows it.
            const { added } = arrival;
            if (added && found.some((m) => m.provider === added)) setNote(`${PROVIDER_NAME[added]} sign-in added.`);
            if (window.location.search || window.location.hash) {
                window.history.replaceState(window.history.state, '', window.location.pathname);
            }
        });
    }, [isTeacher, load, arrival]);

    // Back from the provider's page can restore this one as it was left, with
    // the Add buttons still disabled.
    useEffect(() => {
        const back = () => setLeaving(false);
        window.addEventListener('pageshow', back);
        return () => window.removeEventListener('pageshow', back);
    }, []);

    if (roleStatus === 'ready' && !isTeacher) return <Navigate to="/" replace />;

    const add = async (provider: SignInProvider) => {
        setLeaving(true);
        setError(null);
        setNote('');
        try {
            await addSignInMethod(provider, window.location.origin);
        } catch (err) {
            setError(err instanceof Error ? err.message : linkErrorMessage(null));
            setLeaving(false);
        }
    };

    const failedToLoad = loadError || roleStatus === 'error' || roleStatus === 'empty';

    return (
        <main className="min-h-screen bg-surface p-8">
            <div className="mx-auto max-w-3xl">
                <TeacherNav />
                <h1 className="text-2xl font-bold text-ink">Sign-in methods</h1>
                <p className="mt-1 text-sm text-muted">
                    Every sign-in listed here opens this same account, with the same activities and classes. If
                    you change schools, add the new school’s sign-in, then remove the old one.
                </p>

                <p role="status" className={note ? 'mt-4 text-sm font-medium text-strong' : 'sr-only'}>
                    {note}
                </p>
                {error && (
                    <p role="alert" className="mt-4 text-sm text-danger">
                        {error}
                    </p>
                )}

                {failedToLoad ? (
                    <div className="mt-6 text-sm text-strong">
                        <p role="alert">Your sign-in methods couldn’t be loaded.</p>
                        <button
                            type="button"
                            className={`${BTN} mt-3`}
                            onClick={() => (isTeacher ? void load() : retryRole())}
                        >
                            Try again
                        </button>
                    </div>
                ) : !methods ? (
                    <p className="mt-6 text-sm text-muted" role="status">
                        Loading…
                    </p>
                ) : (
                    <>
                        <ul
                            aria-label="Your sign-in methods"
                            className="mt-6 divide-y divide-line rounded-lg border border-line bg-canvas shadow-sm"
                        >
                            {methods.map((m) => (
                                <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                                    <div className="min-w-0">
                                        <p className="font-medium text-ink">{PROVIDER_NAME[m.provider]}</p>
                                        {m.email && <p className="break-all text-sm text-muted">{m.email}</p>}
                                    </div>
                                    {methods.length > 1 && (
                                        <button
                                            type="button"
                                            className={BTN}
                                            aria-label={`Remove ${nameOf(m)}`}
                                            onClick={() => {
                                                setError(null);
                                                setNote('');
                                                setRemoving(m);
                                            }}
                                        >
                                            Remove
                                        </button>
                                    )}
                                </li>
                            ))}
                        </ul>
                        {methods.length === 1 && (
                            <p className="mt-2 text-sm text-muted">
                                This is your only sign-in, so it can’t be removed. Add another first.
                            </p>
                        )}
                        <div className="mt-4 flex flex-wrap gap-2">
                            {SIGN_IN_PROVIDERS.map((p) => (
                                <button key={p} type="button" className={BTN} disabled={leaving} onClick={() => void add(p)}>
                                    Add {PROVIDER_NAME[p]}
                                </button>
                            ))}
                        </div>
                    </>
                )}
            </div>

            {removing && (
                <ConfirmDialog
                    title={`Remove ${PROVIDER_NAME[removing.provider]} sign-in?`}
                    confirmLabel="Remove sign-in"
                    danger
                    onCancel={() => setRemoving(null)}
                    onConfirm={async () => {
                        await removeSignInMethod(removing);
                        setRemoving(null);
                        setNote(`${nameOf(removing)} removed.`);
                        await load();
                    }}
                >
                    <p>
                        {nameOf(removing)} will no longer open this account. Your activities and classes stay where
                        they are.
                    </p>
                    <p>Before you remove it, make sure you can still sign in with another one on the list.</p>
                </ConfirmDialog>
            )}
        </main>
    );
}
