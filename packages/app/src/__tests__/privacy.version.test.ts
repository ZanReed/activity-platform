// @vitest-environment jsdom
// =============================================================================
// privacy.version.test.ts — the policy WORDING and POLICY_VERSION move together
// -----------------------------------------------------------------------------
// POLICY_VERSION is stored on the legal record (classes.assertion_text_version,
// claim_teacher's attestation version): a version string must name exactly one
// wording. So this pins a sha256 over the student-facing policy text, keyed BY
// VERSION:
//
//   - docs/compliance/privacy-policy.md (the source document, byte for byte);
//   - the rendered /privacy page's text (routes/Privacy.tsx);
//   - the two class age statements a teacher confirms (lib/classes.ts, whose
//     comment already says changing them = bump POLICY_VERSION);
//   - the teacher attestation (ONBOARDING_COPY.claimAttestation): claimTeacher()
//     stores ATTESTATION_TEXT_VERSION, which IS POLICY_VERSION, as the version
//     of the words the teacher agreed to.
//
// COVERAGE WIDENED 2026-12-04: the attestation joined the hash. The pin for
// 2026-11-20-draft-5 changed for that reason alone — no wording changed and
// POLICY_VERSION did not move. (The line was re-pinned in place, the one
// exception to rule 3 below, because the old hash named a narrower input, not
// a different wording.)
//
// data-map.md and retention-policy.md are NOT in it: they carry their own
// version stamps and move with most migrations (counsel reads them).
//
// RE-PINNING (a deliberate wording change — the friction is the feature):
//   1. bump POLICY_VERSION in lib/policyVersion.ts and the version line in
//      privacy-policy.md, in the same commit as the wording;
//   2. run this test; it prints the new hash in its failure;
//   3. ADD a line to POLICY_TEXT_PINS for the new version. Never edit an
//      existing line: that version's wording is already on class rows.
// (TODOS "Privacy-guard content hash", eng review 2026-08-06 D23.)
// =============================================================================
import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render } from '@testing-library/react';
import { createElement } from 'react';
import { MemoryRouter } from 'react-router';
import { POLICY_VERSION } from '../lib/policyVersion';
import { policyChangedOn } from '../lib/policyDate';
import { AGE_STATEMENT_PROMPT, AGE_STATEMENTS } from '../lib/classes';
import { ONBOARDING_COPY } from '../lib/authMessages';
import Privacy from '../routes/Privacy';

/** One wording per version. Append only (see the header). */
const POLICY_TEXT_PINS: Record<string, string> = {
  '2026-11-20-draft-5': 'd91e7fea51d401effbb51af482af64a4f3ec9e7988cae8d17f849df928394cbc',
  '2026-12-12-draft-6': '459a33be036ffd74b9f4db0abc7bf907fdaa7c3d3bc79889564f0efcffe21558',
};

const POLICY_MD = resolve(__dirname, '../../../../docs/compliance/privacy-policy.md');

function policyTextHash(): string {
  const md = readFileSync(POLICY_MD, 'utf8');
  const { container, unmount } = render(createElement(MemoryRouter, null, createElement(Privacy)));
  const page = (container.textContent ?? '').replace(/\s+/g, ' ').trim();
  unmount();
  const statements = JSON.stringify({ AGE_STATEMENT_PROMPT, AGE_STATEMENTS });
  const attestation = ONBOARDING_COPY.claimAttestation;
  return createHash('sha256')
    .update(
      `privacy-policy.md\n${md}\n/privacy page\n${page}\nage statements\n${statements}` +
        `\nteacher attestation\n${attestation}`,
    )
    .digest('hex');
}

describe('privacy policy version sync', () => {
  it('privacy-policy.md states exactly POLICY_VERSION as its policy version', () => {
    const md = readFileSync(POLICY_MD, 'utf8');
    const stated = /Policy version: `([^`]+)`/.exec(md)?.[1];
    expect(stated).toBe(POLICY_VERSION);
  });

  it('the policy wording is the one pinned for POLICY_VERSION (re-pin: see the header)', () => {
    expect(POLICY_TEXT_PINS, `no pin for ${POLICY_VERSION}`).toHaveProperty([POLICY_VERSION]);
    expect(policyTextHash()).toBe(POLICY_TEXT_PINS[POLICY_VERSION]);
  });

  // The class-card notice reads the change date from this prefix.
  it('POLICY_VERSION starts with the day it took effect (YYYY-MM-DD)', () => {
    expect(POLICY_VERSION).toMatch(/^\d{4}-\d{2}-\d{2}-/);
    const d = policyChangedOn();
    expect(Number.isNaN(d.getTime())).toBe(false);
    expect([d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-')).toBe(
      POLICY_VERSION.slice(0, 10).split('-').map(Number).join('-'),
    );
  });
});
