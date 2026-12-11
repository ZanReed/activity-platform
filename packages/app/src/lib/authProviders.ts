/**
 * The sign-in providers, with no imports, so copy modules (authMessages,
 * classTeacher) can read them without loading the Supabase client.
 * lib/auth.ts re-exports all of it; design: docs/design/microsoft-sign-in.md.
 */

/** Supabase's provider ids. `azure` is Microsoft Entra ID (school and work
 * accounts; the live tenant URL is `organizations`, design D1-A). */
export type SignInProvider = 'azure' | 'google';

/**
 * Whether the Microsoft button is shown. Live since 2026-12-12, after the
 * production Azure app registration and the live dashboard provider existed
 * (design §7). This is also the OFF switch: if the Azure provider is disabled
 * or its client secret lapses, every click ends in a GoTrue error, so set it
 * false until sign-in works again.
 */
export const MICROSOFT_SIGN_IN_LIVE: boolean = true;

/** The providers every first-time sign-in surface offers, in order
 * (Microsoft first: the pilot school is a Microsoft school, design D4). */
export const SIGN_IN_PROVIDERS: readonly SignInProvider[] = MICROSOFT_SIGN_IN_LIVE
  ? ['azure', 'google']
  : ['google'];

/** The name a button shows for each provider. */
export const PROVIDER_NAME: Record<SignInProvider, string> = {
  azure: 'Microsoft',
  google: 'Google',
};

/** The button label for one provider, e.g. "Sign in with Microsoft". */
export function providerLabel(verb: string, provider: SignInProvider): string {
  return `${verb} with ${PROVIDER_NAME[provider]}`;
}

/** The one provider's name while only one is offered, else null. */
const ONLY_PROVIDER = SIGN_IN_PROVIDERS.length === 1 ? SIGN_IN_PROVIDERS[0] : undefined;

/** "Google account" while Google is the only provider (exactly today's
 * copy), plain "account" once Microsoft is live too. */
export const PROVIDER_ACCOUNT = ONLY_PROVIDER ? `${PROVIDER_NAME[ONLY_PROVIDER]} account` : 'account';

/** "school Google account" today, "school account" with both providers. */
export const SCHOOL_ACCOUNT = `school ${PROVIDER_ACCOUNT}`;

/** "Google" / "Google or Microsoft" — for copy that names the providers. */
export const PROVIDER_NAMES_TEXT = [...SIGN_IN_PROVIDERS]
  .reverse()
  .map((p) => PROVIDER_NAME[p])
  .join(' or ');
