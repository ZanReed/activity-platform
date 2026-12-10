// =============================================================================
// sign-in-call-site.test.mjs — the app starts OAuth in exactly one place
// -----------------------------------------------------------------------------
// packages/app/src/lib/auth.ts `signIn(provider, opts)` is the one call to
// supabase.auth.signInWithOAuth (identity slice E-10; Microsoft sign-in design
// D4, docs/design/microsoft-sign-in.md). Hand-rolled calls had already
// diverged on redirectTo once, and a hand-rolled call is also how a new
// screen would quietly ship Google-only, or forget the Microsoft `profile`
// scope (no display name) or the failure-screen account picker (OV#4 loop).
//
// First-time sign-in screens render components/SignInButtons.tsx (one button
// per provider); "Sign in again" buttons call signInAgain. This test checks
// the call site, not the button choice: a test cannot tell a first sign-in
// from a re-sign-in.
//
// Comments are stripped before matching, so prose naming the method (the
// supabase-stubs audit notes do) does not count. Tests are exempt: they mock
// the client.
// =============================================================================

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const APP_SRC = join(ROOT, 'packages/app/src');
const THE_ONE_SITE = 'packages/app/src/lib/auth.ts';

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (name === '__tests__' || name === 'node_modules') continue;
      walk(p, out);
    } else if (/\.(ts|tsx|js|jsx|mjs)$/.test(name) && !/\.test\./.test(name)) {
      out.push(p);
    }
  }
  return out;
}

/** Strip block and line comments (good enough for this repo's source). */
export function stripComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
}

export function callSites(src) {
  return (stripComments(src).match(/\bsignInWithOAuth\s*\(/g) ?? []).length;
}

test('signInWithOAuth is called only in lib/auth.ts, exactly once', () => {
  const offenders = [];
  let inAuth = 0;
  for (const file of walk(APP_SRC)) {
    const rel = relative(ROOT, file);
    const n = callSites(readFileSync(file, 'utf8'));
    if (rel === THE_ONE_SITE) inAuth = n;
    else if (n > 0) offenders.push(`${rel} (${n})`);
  }
  assert.deepEqual(
    offenders,
    [],
    `Start sign-in through signIn()/signInAgain() in ${THE_ONE_SITE}, not signInWithOAuth directly.`,
  );
  assert.equal(inAuth, 1, `${THE_ONE_SITE} should hold exactly one signInWithOAuth call`);
});

test('the matcher sees a call and ignores a comment', () => {
  assert.equal(callSites('void supabase.auth.signInWithOAuth({ provider: "google" });'), 1);
  assert.equal(callSites('// signInWithOAuth(…) is the stub audit note\n/* signInWithOAuth() */'), 0);
});

test('the old Google-only helper is gone', () => {
  const left = walk(APP_SRC)
    .filter((f) => /\bsignInWithGoogle\b/.test(stripComments(readFileSync(f, 'utf8'))))
    .map((f) => relative(ROOT, f));
  assert.deepEqual(left, [], 'signInWithGoogle was replaced by signIn(provider, opts)');
});
