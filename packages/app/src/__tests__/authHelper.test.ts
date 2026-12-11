// @vitest-environment jsdom
// =============================================================================
// authHelper.test.ts — the E-10 sign-in contract + E-7 callback parsing
// -----------------------------------------------------------------------------
// The two pins the design review demanded: the hd hint reaches Google only on
// student surfaces, and the failure-screen retry ALWAYS forces the account
// picker (OV#4 — without prompt=select_account Google silently reuses the
// rejected account and the retry loops).
// =============================================================================
import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({
  signInWithOAuth: vi.fn(() => Promise.resolve({ error: null })),
  districtHint: 'school.org' as string | undefined,
}));

vi.mock('../lib/supabase', () => ({
  supabase: { auth: { signInWithOAuth: h.signInWithOAuth } },
  get districtHint() {
    return h.districtHint;
  },
}));

import {
  signIn,
  signInAgain,
  lastSignInProvider,
  markIdleSignOut,
  consumeIdleSignOutFlag,
} from '../lib/auth';
import { readAuthCallbackError } from '../lib/authMessages';

beforeEach(() => {
  h.signInWithOAuth.mockClear();
  h.districtHint = 'school.org';
  sessionStorage.clear();
  localStorage.clear();
});

describe('signIn — Google (E-10/E-6/OV#4)', () => {
  it('passes hd on student surfaces when the hint is configured', async () => {
    await signIn('google', { redirectTo: 'https://x/join/AB', includeDistrictHint: true });
    expect(h.signInWithOAuth).toHaveBeenCalledWith({
      provider: 'google',
      options: {
        redirectTo: 'https://x/join/AB',
        queryParams: { hd: 'school.org' },
      },
    });
  });

  it('omits queryParams entirely on the teacher entry (no hint, no picker)', async () => {
    await signIn('google', { redirectTo: 'https://x/' });
    expect(h.signInWithOAuth).toHaveBeenCalledWith({
      provider: 'google',
      options: { redirectTo: 'https://x/' },
    });
  });

  it('unset env hint degrades gracefully — no hd even on student surfaces', async () => {
    h.districtHint = undefined;
    await signIn('google', { redirectTo: 'https://x/', includeDistrictHint: true });
    expect(h.signInWithOAuth).toHaveBeenCalledWith({
      provider: 'google',
      options: { redirectTo: 'https://x/' },
    });
  });

  it('the failure-screen retry forces the account picker (OV#4)', async () => {
    await signIn('google', {
      redirectTo: 'https://x/join/AB',
      includeDistrictHint: true,
      forceAccountPicker: true,
    });
    expect(h.signInWithOAuth).toHaveBeenCalledWith({
      provider: 'google',
      options: {
        redirectTo: 'https://x/join/AB',
        queryParams: { hd: 'school.org', prompt: 'select_account' },
      },
    });
  });
});

describe('signIn — Microsoft (docs/design/microsoft-sign-in.md)', () => {
  it('asks for openid profile email: without profile display_name lands NULL (probe §4c)', async () => {
    await signIn('azure', { redirectTo: 'https://x/' });
    expect(h.signInWithOAuth).toHaveBeenCalledWith({
      provider: 'azure',
      options: { redirectTo: 'https://x/', scopes: 'openid profile email' },
    });
  });

  it('never sends the Google district hint to Microsoft', async () => {
    await signIn('azure', { redirectTo: 'https://x/join/AB', includeDistrictHint: true });
    const call = h.signInWithOAuth.mock.calls[0] as unknown as [{ options: Record<string, unknown> }];
    expect(call[0].options).not.toHaveProperty('queryParams');
  });

  it('the failure-screen retry forces the account picker for Microsoft too (OV#4)', async () => {
    await signIn('azure', { redirectTo: 'https://x/', forceAccountPicker: true });
    expect(h.signInWithOAuth).toHaveBeenCalledWith({
      provider: 'azure',
      options: {
        redirectTo: 'https://x/',
        scopes: 'openid profile email',
        queryParams: { prompt: 'select_account' },
      },
    });
  });
});

describe('signInAgain — reuses the provider this browser last chose', () => {
  it('defaults to Google: an account older than the memory is a Google one', async () => {
    expect(lastSignInProvider()).toBe('google');
    await signInAgain({ redirectTo: 'https://x/' });
    expect(h.signInWithOAuth).toHaveBeenCalledWith(expect.objectContaining({ provider: 'google' }));
  });

  it('remembers the provider signIn used', async () => {
    await signIn('google', { redirectTo: 'https://x/' });
    expect(localStorage.getItem('activity-platform:last-sign-in-provider')).toBe('google');
    await signIn('azure', { redirectTo: 'https://x/' });
    expect(lastSignInProvider()).toBe('azure');
  });

  it('ignores a remembered provider that is not offered', () => {
    localStorage.setItem('activity-platform:last-sign-in-provider', 'github');
    expect(lastSignInProvider()).toBe('google');
  });
});

describe('readAuthCallbackError (E-7 — both transport forms)', () => {
  it('reads the query form', () => {
    expect(
      readAuthCallbackError(new URL('https://x/join/AB?error=server_error&error_description=Database+error')),
    ).toBe('Database error');
  });
  it('reads the hash form', () => {
    expect(
      readAuthCallbackError(new URL('https://x/#error=access_denied&error_description=refused')),
    ).toBe('refused');
  });
  it('falls back to the bare error code, and null when clean', () => {
    expect(readAuthCallbackError(new URL('https://x/?error=server_error'))).toBe('server_error');
    expect(readAuthCallbackError(new URL('https://x/join/AB'))).toBeNull();
  });
});

describe('idle sign-out flag (board 1d)', () => {
  it('round-trips once and clears on consume', () => {
    expect(consumeIdleSignOutFlag()).toBe(false);
    markIdleSignOut();
    expect(consumeIdleSignOutFlag()).toBe(true);
    expect(consumeIdleSignOutFlag()).toBe(false);
  });
});
