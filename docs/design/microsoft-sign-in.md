# Sign in with Microsoft (Entra ID) — second sign-in provider

> **Doc status (checked 2026-12-07): RULED, NOT BUILT.** All decisions ruled 2026-12-07: D2, D4, D5, D7 as first written; D1-A, D3-A (+ D3-B filed for counsel) and D6 deferred as revised in §4b. Build starts at §6 step 1, the probe, which gates D1-A. Scope is sign-in only. Roster import and Teams assignments / grade passback are later layers, out of scope here.

## 1. Why now

The pilot school runs its classrooms in Microsoft Teams, and its students sign in with school Microsoft accounts. Today the only way in is Google (`packages/app/src/lib/auth.ts`, `signInWithGoogle`). If students have no Google account, they cannot use the platform in February 2027.

The admission model already planned for this: "adding Microsoft/other providers later is configuration, not architecture" ([admission-model.md](admission-model.md) R1, §7). STATE's backlog ranks Azure/Entra first among identity providers. **That claim is mostly true, with one exception (§3): our admission trusts the email address, and a Microsoft email needs a guard that a Google email does not.**

### Evidence so far (2026-12-07)

The author registered a multitenant, unverified-publisher test app in their own Entra directory and signed in with their school teacher account. Sign-in succeeded with no admin approval. The ID token carried `email` and `preferred_username` on the school domain, and `tid` was the school's directory ID.

**Not yet known:**
- whether **student** accounts get the same result (schools can restrict students separately)
- whether students share the teachers' email domain

## 2. What stays the same

```
 [Sign in with Microsoft]──┐
                           ├─► Supabase Auth ─► auth.users ─trigger─► handle_new_auth_user (0033, UNCHANGED order)
 [Sign in with Google]─────┘                                            allowlist email   → teacher
                                                                        student_domain    → student
                                                                        anything else     → pending
                                                                                            └─ redeem_join_code / claim_teacher
```

The trigger, the pending role, join codes, `expected_domain` and every RLS policy are unchanged. Only these move:
- which provider starts the OAuth round-trip
- the buttons
- the copy
- the compliance pack's "Google" wording

## 3. The one real risk: email trust

Every admission fast path keys on `new.email`: an allowlist match makes you a **teacher**, a `student_domain` match makes you a **student**. Supabase also **automatically links** a new OAuth identity to an existing account with the same email.

Google only issues verified addresses. **Entra does not guarantee this.** An admin of *any* Microsoft directory can set a user's `email` to any string. This is the published "nOAuth" class of bug, and Microsoft's own guidance is never to authorize on the email claim.

With Supabase's default `common` endpoint, someone who creates their own free Entra directory could try to sign in with:
- an email set to an allowlisted teacher's address, getting either **a teacher account** or **auto-linking into the real teacher's account** (takeover)
- an email on the school's domain, getting **an admitted student account**

Supabase reads Microsoft's optional `xms_edov` claim ("email domain owner verified") to decide whether the email is verified ([Supabase docs](https://supabase.com/docs/guides/auth/social-login/auth-azure)).

What remains unproven is exactly what Supabase does with an **unverified** Azure email. It may refuse the sign-in, or create the user with `email_confirmed_at` null. **Our trigger fires either way, because it does not look at verification.** The build must probe this once (§6, step 1) before any decision below is treated as sufficient.

## 4. Decisions for the author (yes/no each)

**D1 — Which Microsoft accounts can sign in at all.**
Recommend **pin the provider to the school's directory**: set Supabase's "Azure Tenant URL" to `https://login.microsoftonline.com/<school tenant id>`. Only that school's accounts can then reach us, and that school's admins already control those emails, so the takeover in §3 cannot come from outside.
*Cost:* a second school later means changing this setting to `organizations` and relying on D2. Colleagues outside this school (NZ/US invitees) keep using Google.
*Alternative:* `organizations` (any school or work account) from day one. This rests entirely on D2 and the `xms_edov` claim being right.

**D2 — A database guard so the email-trust rule cannot drift with a dashboard setting.**
Recommend **yes, one small migration**: in `handle_new_auth_user`, the allowlist and `student_domain` fast paths fire only when the email is verified (`new.email_confirmed_at is not null`). An unverified email falls to **pending**, where it can do nothing until a join code or `claim_teacher` promotes it.

This binds the security property to the code, not to a dashboard field that someone might later flip to `common` (the spirit of P6). It needs a `verify-01xx` script with a row that inserts an unverified `auth.users` row matching the allowlist and asserts `pending`.
*Check first (build step 1):* that Google sign-ins already arrive with `email_confirmed_at` set, so nothing changes for today's users.

The automatic-linking takeover is not covered by this guard (linking happens in Supabase before our trigger). D1 plus `xms_edov` cover it, and the step 1 probe must confirm that an unverified Azure email does not link.

**D3 — Existing teachers.** A teacher whose platform account is on a Google or personal address who then signs in with Microsoft (school address) gets a **separate, new account**: a different email, so no automatic link. It lands as pending, or as a second teacher if that address is allowlisted.
Recommend **no account linking in v1**. Existing teachers keep signing in with the account they already use, and the teacher-door copy says so. Supabase's manual linking is beta and off by default, and turning it on is a separate ruling.
*Alternative:* enable manual linking and add a "Link your Microsoft account" control in settings, which is more code and a GUI surface.

**D4 — Buttons and copy.**
Recommend **both buttons on every sign-in surface, Microsoft first.** The pilot school is a Microsoft school, so the common path comes first. Copy changes from "Sign in with your school Google account" to "Sign in with your school account".
- **One shared `SignInButtons` component** replaces the seven hand-rolled sign-in buttons: `SignedOutLanding`, `AuthScreens` (failure retry), `JoinClass` ×2, `StudentViewer` ×3, `FactsEntry`, `MixedRunner`.
- **A guard test** (like `db-rpc.test.mjs`) fails if anything outside `lib/auth.ts` calls `signInWithOAuth`, so a future surface cannot ship Google-only (P4).
- **The failure screen's retry offers both providers**, each with the "pick a different account" option. The OV#4 loop applies to Microsoft too: without `prompt=select_account`, Microsoft silently reuses the rejected account.

*Alternative:* a single "Sign in with your school account" button chosen by a build-time setting (`VITE_SIGN_IN_PROVIDER`). It looks cleaner for one school, but it hides Google from colleagues who need it.

**D5 — Build before the student test, or after.**
Recommend **build now; gate the rollout, not the code.** The code is small and the teacher result is encouraging. Two author actions must happen before students are pointed at it:
- the student-account test (the same `jwt.ms` link, with a student account)
- confirming the student email domain, so the right `student_domain` row is seeded

If the student test says "Need admin approval", the code still ships and the next step is IT approval (§D6).

**D6 — Publisher verification.**
Recommend **defer, with a trigger**. The trigger is a student test or IT request that is blocked because the publisher is unverified, or a second school. File it in TODOS. Verification goes through Microsoft's partner program: paperwork, not code.

**D7 — Where the Azure provider settings are recorded.**
`supabase/config.toml` currently holds only Edge Function flags and has no `[auth]` section. Adding `[auth.external.azure]` would record the settings declaratively (P6), but it is unproven what a future `supabase config push` would do with a partial `[auth]` section. It might push local defaults (like a `localhost` site URL) to live.
Recommend **record the live settings in a new "Auth providers" section of `supabase/migrations/README.md`** (the DB-setup doc) (tenant URL, scopes, `xms_edov`, secret expiry date), and **not** touch config.toml now. File "move auth config into config.toml" with the trigger "the first time anyone needs `supabase config push`".

## 4b. Author's answers (2026-12-07) and the reopened decisions

**Ruled yes:** D2, D4, D5, D7.
**Reopened by the author:** D1, D3, D6.

### D1 (revised) — teachers at other schools must be able to use it

The author wants teachers to be able to bring Microsoft sign-in to their own schools, so pinning one school's directory (the original D1) is out. Two shapes:

- **D1-A (recommended): open to any school or work Microsoft account** (Supabase tenant URL `https://login.microsoftonline.com/organizations`; personal Microsoft accounts excluded).
  - **There is no registration step on our side.** A teacher clicks the button; their own school's IT may need to approve the app, as ours might.
  - **Safety rests on D2 and the `xms_edov` claim:** unverified emails are admitted only as pending.
  - **Hard gate on build step 1:** the probe must show that an unverified Microsoft email neither links into an existing account nor reaches the allowlist or `student_domain` fast paths. If it fails, fall back to D1-B.
- **D1-B: a registered-schools list.** A teacher signs in once and asks for their school to be added; the author approves the school's directory ID; a Supabase "before user created" hook refuses other directories.
  - Tighter, but it adds an admin surface and a hook.
  - Whether the directory ID reaches that hook is unconfirmed.
  - Supabase's hook rejection has known rough edges (the refusal message can be lost).

### D3 (revised) — a teacher account that moves from school to school

The problem: a school email dies when the teacher leaves, and today an account is effectively its first sign-in.

- **D3-A (recommended): one teacher account can hold several sign-ins.** Turn on Supabase's manual identity linking (a dashboard switch; Supabase calls it beta).
  - A teacher's account keeps a **personal sign-in that never expires** (e.g. personal Google) plus **their current school's Microsoft account**.
  - Moving schools: add the new school's account, remove the old one.
  - GUI (the "every feature ships with a GUI" rule): Settings → **Sign-in methods** lists linked accounts, with "Add Microsoft" / "Add Google" and "Remove" (at least one must remain).
  - Each link and unlink writes `audit_log`.
  - Edge: if the school account has already made its own separate account, linking fails with "already in use". The UI must say how to recover; an empty pending duplicate is safe to remove.
- **D3-B: what moves with the teacher.** Their **authored activities** move with them under D3-A (same account).
  - **Classes and student work** also stay on the teacher's account today, under the existing retention policy.
  - Whether a departing teacher should keep the old school's student records is a **counsel question** (the school is the data controller).
  - Recommend: no change in v1; file it in TODOS for counsel, with trigger "the first teacher who changes schools".
- *Alternative to D3-A:* an "account move" tool that copies activities from an old account to a new one. More code, and it still needs proof of owning both accounts. Not recommended.

### D6 (revised) — what publisher verification takes

From Microsoft's docs ([overview](https://learn.microsoft.com/en-au/entra/identity-platform/publisher-verification-overview), [troubleshooting](https://learn.microsoft.com/en-us/entra/identity-platform/troubleshoot-publisher-verification)):

1. A **Microsoft AI Cloud Partner Program** account: free, but it must pass Microsoft's **business verification**. Microsoft checks a legal organization and an email on that organization's own domain. No source found says an individual qualifies; a sole-trader registration probably would, but that is unconfirmed.
2. A **custom domain** (not `*.onmicrosoft.com`), DNS-verified in the author's Entra directory, matching the email domain used in step 1.
3. The app's **publisher domain** set to that domain, then the Partner One (global account) ID entered on the app registration, by an admin with multi-factor sign-in.

There is no fee. The real costs are a domain and a business identity.

**Recommendation: stays deferred.** D1-A makes it likelier that some school's IT will ask for it, so the TODOS trigger becomes "the first school whose IT refuses an unverified publisher, or a student-account test blocked for that reason."

## 5. Not in scope

- Roster import from Teams (Microsoft Graph Education API) and Teams assignments / grade passback: later layers, each needing IT approval and its own design pass.
- Account linking (D3), publisher verification (D6), Clever/ClassLink, LTI.
- Changing admission precedence or the pending role.

## 6. Build order (after the rulings)

1. **Probe (no commit).** Using a throwaway test Supabase project or a local stack with the test app, sign in once with Microsoft and record:
   - `email_confirmed_at`
   - `raw_user_meta_data` keys (does `name` land in `full_name`? `handle_new_auth_user` reads `full_name` for `display_name`, 0021)
   - what happens with `xms_edov` absent

   Also confirm that Google sign-ins have `email_confirmed_at` set. **If any result contradicts §3 or D2, stop and re-rule.**
2. **`lib/auth.ts`:**
   - `signIn(provider, opts)` replaces `signInWithGoogle`
   - Azure gets `scopes: 'email openid profile'`
   - `includeDistrictHint` maps to `domain_hint` for Microsoft (`hd` for Google)
   - `forceAccountPicker` maps to `prompt=select_account` for both

   `authHelper.test.ts` extends to both providers.
3. **`SignInButtons` component + call-site migration + the `signInWithOAuth` guard test.** Mutation-test the guard once.
4. **D2 migration** (if ruled yes), with in the same commit:
   - `verify-01xx`
   - `pnpm db:index` and `pnpm db:types`
   - `dbShapes` untouched (no jsonb change)
5. **Compliance pack in the same commit as step 3:**
   - `privacy-policy.md` (rows naming "Google sign-in")
   - `data-map.md` (identity source, the Microsoft name claim, the flow diagram)
   - `compliance/README.md`

   Counsel reads these, so the wording changes are listed in the hand-off.
6. **Docs:**
   - admission-model.md §7 annotation (provider shipped)
   - the "Auth providers" section (D7)
   - STATE pending author actions
   - TODOS items for D6 and the client-secret expiry
7. **`pnpm verify`, then the UI lanes.** The a11y lane covers the new buttons on the student surfaces.

## 7. Author actions (live, after the code lands)

1. In the author's own Entra directory, create the **production** app registration (separate from the test app):
   - multitenant
   - redirect `https://<project-ref>.supabase.co/auth/v1/callback`
   - optional claim `xms_edov` on the ID token
   - a client secret, with its **expiry date written into TODOS** (Entra secrets expire, and sign-in breaks silently when they do)
2. In the Supabase dashboard, enable Azure with the client ID, the secret and the tenant URL from D1.
3. Run the student-account test. Confirm the student domain, then seed `student_domain` (a district domain only, never a consumer one).
4. Sign in once with Microsoft on live and confirm `email_confirmed_at` and `display_name` on the new row.
5. Push the SPA (no new table or RPC, so OV-7 does not hold it; a D2 migration must be applied before the push).
