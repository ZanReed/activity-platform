/**
 * The ONE sign-in call site (identity slice E-10; Microsoft added 2026-12,
 * docs/design/microsoft-sign-in.md). Every surface calls `signIn` — hand-rolled
 * signInWithOAuth calls had already diverged on redirectTo once, and the hint /
 * account-picker options must never be maintained per-site.
 * scripts/tests/sign-in-call-site.test.mjs forbids signInWithOAuth anywhere
 * else in the app.
 */
import { supabase, districtHint } from './supabase';

import { SIGN_IN_PROVIDERS, type SignInProvider } from './authProviders';

export {
  MICROSOFT_SIGN_IN_LIVE,
  PROVIDER_NAME,
  SIGN_IN_PROVIDERS,
  type SignInProvider,
} from './authProviders';

export interface SignInOptions {
  /** Where the OAuth round-trip lands. Join links pass their own URL so the
   * code survives the redirect (B12); Home passes the origin. */
  redirectTo: string;
  /** Student-facing surfaces pass true → Google's `hd` steers the account
   * picker toward the district domain (E-6; teacher Home passes false).
   * Google only: `districtHint` names a Google Workspace domain, and the same
   * value as Microsoft's `domain_hint` would send a Microsoft student to the
   * wrong (or no) directory. */
  includeDistrictHint?: boolean;
  /**
   * The sign-in-failed screen's retry MUST pass true: without
   * `prompt=select_account` the provider silently reuses the already-consented
   * (rejected) account and the retry loops straight back to the failure
   * screen (design OV#4; pinned by unit test). Microsoft behaves the same way.
   */
  forceAccountPicker?: boolean;
}

/**
 * Microsoft needs `profile` for the name claim: without it `full_name` is
 * absent and `display_name` lands NULL (probe round 1, design §4c). `email`
 * is required too, or Supabase refuses the sign-in.
 */
export const AZURE_SCOPES = 'openid profile email';

const LAST_PROVIDER_KEY = 'activity-platform:last-sign-in-provider';

export async function signIn(
  provider: SignInProvider,
  opts: SignInOptions,
): Promise<{ error: Error | null }> {
  const queryParams: Record<string, string> = {};
  if (provider === 'google' && opts.includeDistrictHint && districtHint) queryParams.hd = districtHint;
  if (opts.forceAccountPicker) queryParams.prompt = 'select_account';
  rememberProvider(provider);
  const { error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: opts.redirectTo,
      ...(provider === 'azure' ? { scopes: AZURE_SCOPES } : {}),
      ...(Object.keys(queryParams).length > 0 ? { queryParams } : {}),
    },
  });
  return { error: error ?? null };
}

/**
 * "Sign in again" (an expired session, a C-2 retry) is ONE button: it reuses
 * the provider this browser last chose, so a Microsoft student is not sent
 * to Google. With nothing remembered it is GOOGLE, not the first offered
 * button: every account older than this memory is a Google one, and sending
 * it to Microsoft would open a second, empty account. localStorage, because
 * it must outlive the tab that signed in.
 */
export function lastSignInProvider(): SignInProvider {
  const saved = providerStore('read');
  return SIGN_IN_PROVIDERS.find((p) => p === saved) ?? 'google';
}

export function signInAgain(opts: SignInOptions): Promise<{ error: Error | null }> {
  return signIn(lastSignInProvider(), opts);
}

function rememberProvider(provider: SignInProvider): void {
  providerStore('write', provider);
}

/** localStorage for the remembered provider; null when storage is
 * unavailable (a locked-down profile), which only loses the preference. */
function providerStore(op: 'read' | 'write', value?: SignInProvider): string | null {
  try {
    if (op === 'write' && value) localStorage.setItem(LAST_PROVIDER_KEY, value);
    return localStorage.getItem(LAST_PROVIDER_KEY);
  } catch (err) {
    console.warn('Sign-in provider preference unavailable:', err);
    return null;
  }
}

/**
 * Idle sign-out leaves this flag so the signed-out Home can say "you were
 * signed out after being away — your work is saved" instead of looking like
 * a random logout (design board 1d). sessionStorage: per-tab, survives the
 * sign-out redirect, gone when the tab closes.
 */
const IDLE_SIGNOUT_FLAG = 'activity-platform:idle-signed-out';

export function markIdleSignOut(): void {
  try {
    sessionStorage.setItem(IDLE_SIGNOUT_FLAG, '1');
  } catch {
    // Storage unavailable (private mode edge) — the banner is best-effort.
  }
}

export function consumeIdleSignOutFlag(): boolean {
  try {
    const set = sessionStorage.getItem(IDLE_SIGNOUT_FLAG) === '1';
    if (set) sessionStorage.removeItem(IDLE_SIGNOUT_FLAG);
    return set;
  } catch {
    return false;
  }
}
