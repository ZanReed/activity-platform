/**
 * A teacher's sign-in methods (design D3-A, docs/design/microsoft-sign-in.md;
 * database side: migration 0126). One account can hold several Google and
 * Microsoft sign-ins, so a teacher who changes schools adds the new school's
 * and removes the old one.
 *
 * Supabase Auth owns the records: these are its manual-linking calls, which
 * need the dashboard's "manual linking" switch. 0126 audits every change and
 * refuses a student's. Not in lib/auth.ts: that file is in the student shell.
 */
import type { UserIdentity } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { AZURE_SCOPES } from './auth';
import type { SignInProvider } from './authProviders';

export interface SignInMethod {
  id: string;
  provider: SignInProvider;
  email: string | null;
  identity: UserIdentity;
}

/** Only the sign-ins the app has a button for. An old email-and-password
 * identity must not count as one that "remains": nobody can sign in with it. */
export function usableMethods(identities: readonly UserIdentity[]): SignInMethod[] {
  return identities.flatMap((identity) => {
    const provider = identity.provider;
    if (provider !== 'azure' && provider !== 'google') return [];
    const email: unknown = identity.identity_data?.email;
    return [
      { id: identity.identity_id, provider, email: typeof email === 'string' ? email : null, identity },
    ];
  });
}

export async function listSignInMethods(): Promise<SignInMethod[]> {
  const { data, error } = await supabase.auth.getUserIdentities();
  if (error) throw new Error(error.message);
  return usableMethods(data.identities);
}

/** Marks the return trip, so the page can say the add worked. */
export const ADDED_PARAM = 'added';

/** Leaves the page for the provider; comes back to /account. The account
 * picker is forced, or the provider silently reuses the one already signed in. */
export async function addSignInMethod(provider: SignInProvider, origin: string): Promise<void> {
  const { error } = await supabase.auth.linkIdentity({
    provider,
    options: {
      redirectTo: `${origin}/account?${ADDED_PARAM}=${provider}`,
      queryParams: { prompt: 'select_account' },
      ...(provider === 'azure' ? { scopes: AZURE_SCOPES } : {}),
    },
  });
  if (error) throw new Error(linkErrorMessage(error.code ?? null));
}

export async function removeSignInMethod(method: SignInMethod): Promise<void> {
  const { error } = await supabase.auth.unlinkIdentity(method.identity);
  if (error) throw new Error('That sign-in was not removed. Check your connection and try again.');
}

export function linkErrorMessage(code: string | null): string {
  switch (code) {
    case 'identity_already_exists':
      return 'That sign-in already belongs to an account here, so it can’t be added. If it is already listed below, there is nothing to do. If it made its own separate account, that account has to be deleted first: ask whoever runs this platform.';
    case 'manual_linking_disabled':
      return 'Adding a sign-in isn’t switched on yet. Ask whoever runs this platform.';
    default:
      return 'That sign-in was not added. Nothing on your account changed. Try again.';
  }
}

/** The error code a failed add comes back with (query or hash), or null. */
export function readLinkError(url: URL): { code: string | null } | null {
  const hash = new URLSearchParams(url.hash.replace(/^#/, ''));
  if (!(url.searchParams.get('error') ?? hash.get('error'))) return null;
  return { code: url.searchParams.get('error_code') ?? hash.get('error_code') };
}
