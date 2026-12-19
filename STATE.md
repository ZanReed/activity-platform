# STATE.md

A living "where am I" snapshot. Update at the end of each work session —
replace the relevant sections, don't append. Move finished-work narratives to
[docs/HISTORY.md](docs/HISTORY.md), open work with an owner to
[TODOS.md](TODOS.md), durable reasoning to [docs/DECISIONS.md](docs/DECISIONS.md),
standing rules to [CLAUDE.md](CLAUDE.md), and live numbers to **no document at
all** — they are commands.

**Budget: ~1,500 WORDS** (not lines — the old line rule was satisfiable by
writing longer lines, and was 55% breached for weeks). `pnpm test` runs
`scripts/tests/state-budget.test.mjs`, which enforces a ceiling rather than the
target. ⚠ **This file is deliberately well over the target right now**: the
re-architecture's bug tail is still closing, and STATE is the holding pen for
constraints that are still MOVING. The over-run gets resolved by PROMOTING the
settled ones into CLAUDE.md/DECISIONS — not by deleting them, and not before
they have stopped moving (CLAUDE.md → Working style, first bullet).

## Pending author actions

Author-only: pushes, deploys, migrations.

**Year 11 Numeracy lesson lists + check-ins: 0128 LIVE and pushed 2026-12-13** (425c738c, verify-0128 green on live; [design](docs/design/numeracy-lesson-list.md)). **0129 (tracker filter, NL-13) LIVE 2026-12-13.** Owed by the HoD: NL-6, and the policy on teacher video (NL-11).

**Microsoft sign-in LIVE 2026-12-12** ([design](docs/design/microsoft-sign-in.md)): button on, privacy policy draft-6; `/account` (Sign-in methods, D3-A) and 0126 live; 0127 (a class's email limit refuses an unverified Microsoft address) live. Manual linking is on, and the author's Microsoft sign-in is linked (checked live). Owed by the author: one student-account sign-in and the student email domain (TODOS → "Microsoft sign-in — what is left").

**UT-10 tracker grid LIVE 2026-12-09** ([design](docs/design/per-student-tracker-grid.md)): 0118 live, verify-0118 green; CI's size failure fixed at 32cac7f8. Owed: print baseline.

**E-3 archive a class (0116), E-2 hide an activity (0117) LIVE 2026-12-09** ([design](docs/design/hide-activity-archive-class.md)).

**Print stress test 2026-12-07/08** ([findings](docs/walkthrough/print-stress-findings.md)): 15 of 19 fixed, 3 partly, #18 filed; residuals built by ruling (#16 left). LIVE at `a7f0601d`: check-activity v81, get-activity v73 hash-identical, flags match `config.toml`. Fable pass F1–F22 and runs 5–6 (R5, R6) fixed or filed; R6-4 in TODOS.

**[Review 2026-11-26](docs/reviews/2026-11-26-code-review.md):** everything through the database batch, B2/E2 and the A7/C7/C6 follow-ups is pushed and LIVE (log → each finding). The live `client_errors` row was read back 2026-12-09 (HISTORY → "Moved out of TODOS.md 2026-12-09"). Owed: the 3-step iPad check (log → A7); `pnpm audit:prod` in the Monday routine (log → B2).
**E1 version bumps LIVE 2026-11-29**: pushed, CI green at 1a24e977; check-activity and get-activity deployed, bundles hash-verified, flags unchanged (log → E1): TypeScript 6.0.3, eslint 10, Node 24 via `.nvmrc`, esbuild 0.28.2, katex 0.19.1, jsxgraph 1.14.3, two shell splits (−2,697 B; shell 161,036 B against the fixed 159.9 ceiling) and a budget row that index.html modulepreloads the whole shell. **zod 4 as `zod/mini` LIVE 2026-11-30** (author ruling; schemas import `* as z` from `packages/schema/src/zod.ts` only, README → add-a-block-type; clears zod's advisory, `audit:prod` empty). **Vite stays on 6 (author ruling 2026-11-30, D4's "one fetch" stands)**; the blank page when a shell file fails is filed in TODOS with the trigger "before Vite 8 is revisited" (Vite 8 = `e3b21e31`, reverted). jsxgraph's ledger row has 0.5 KiB left. Cloudflare Pages `NODE_VERSION` set to 24 by the author 2026-11-30 (matches `.nvmrc` and CI).

**February:** [readiness](docs/february-readiness.md), [stress test](docs/walkthrough/). **2026-11-26: both functions deployed (a65b9ede), hash-verified.**

**Media submissions** ([doc](docs/design/media-submissions.md), 1–4, 6, 0097–0099 LIVE). ON 2026-12-19 for the author's solo test (one pilot; sweep armed). Proof 13/17, CDN cache (TODOS). Q14, Pro, green proof before a second pilot; pin bump.

**Review period + skills diagnostic RULED 2026-11-17** ([review-period.md](docs/design/review-period.md), [skills-diagnostic.md](docs/design/skills-diagnostic.md)). Slices 2–4 LIVE. B-263 cleared #98, #99. **3b + 5 built; push before any import (review-period.md → 3b). C-208: 0124 LIVE 2026-12-10** (verify-0124/-0091/-0092 green on live); send B-269 (notes folder).

**Descriptor feedback RULED 2026-12-10** ([doc](docs/design/descriptor-feedback.md) R1–R8): no practice-derived level (C-209 (a)). E-5(a) link LIVE (57951652). Owed: the curriculum side sends C-209 (two wording fixes asked); B-271 sent 2026-12-13 (checkpoint role), C-210 awaited; B-272 sent 2026-12-14 (known-holds list for the held `photo` pin); next B-273.

**Schema shortlist S1–S8 + S9 "Ask my teacher" LIVE 2026-11-16** ([ask-my-teacher.md](docs/design/ask-my-teacher.md)), pushed, CI green. `prune_help_requests` ARMED 2026-11-17. Ruled: no asking in locked / quiz / exam / DoL. **No hints in a DoL LIVE 2026-11-17** (sanitizer rev 5).

**UI review 2026-11-13 (docs/HISTORY.md → "UI review 2026-11-13"):** A–E pushed, CI green (0086 live). Designs: docs/design/ui-review-group-{a,b,c,d,e}.md. Pills no longer announce (DECISIONS). The rest of E has triggers in TODOS.

**D64:** slices 1–3 LIVE, clearance OFF. 0080 prune (30 days) LIVE, disarmed. YouTube unproven. Relaxed + open display 2026-11-21. [video-pause-points.md](docs/design/video-pause-points.md).

**MIXED PRACTICE: slices 1–3 LIVE; slice 4 (teacher panel, "Who to see first") — 0068 APPLIED + VERIFIED live 2026-10-24 (verify-0068 4/4, verify-0066 11/11)** ([mixed-practice.md](docs/design/mixed-practice.md) → "Slice 4 — as built"; S4-1..5). Labels mirrored 2026-10-25. `/design-review` done 2026-11-04 (open items in TODOS). MP-15: `practice_bank` built (C-178); pin bump after push.

**Period assembly LIVE (0081–0084).** **Period planner** ([period-planner.md](docs/design/period-planner.md) → As built): 0088 LIVE; steps 2–6 + "Present today" on each class card LIVE 2026-11-14 (e6193749, CI green). **Build complete**; next: real-classroom checks (doc → Not checked yet). #92 merged (C-191); next `--practice-registry` import mirrors `b4d730f3`.

**Superscript units LIVE (2026-10-17)**, hash-verified, stamp `201a0a29`. **HELD: B-184** until a curriculum session runs (content: [superscript-units.md](docs/design/superscript-units.md)).

**Number-facts prune** (0048): UNSCHEDULED by ruling; ask before 2027-01-10.

**D43 practice banks LIVE** (0058; chain 1 ratified, 21 items; record: [practice-banks.md](docs/design/practice-banks.md) → As built). `--allow-unretire` ruled.

**OWED: Gate 4 and the `display_name` one-row fix** (the D24 counsel read was answered 2026-10-06, below). *(Named, not counted — a hand-maintained tally in a section that gets replaced is a number with an expiry date.)*

**PRACTICE BLOCKS (D43) — slice 1, per-family grouping and two-part checks are LIVE (2026-10-05)** and author-confirmed: migrations 0044 to 0047, registry revision `d0144e8d…`. Device checks T11/D6 WAIT for school devices (author has none; TODOS). Owed by the author: counsel's ANSWER to Q11 (sent, the author confirmed 2026-10-06; Q11(b) is step 1 of the prune's arming); the year-level placement by 1 November 2026. [practice-blocks.md](docs/design/practice-blocks.md) has every ruling and "as built" section.

**AI-grading pilot: infrastructure LIVE-VERIFIED, model half PARKED
(author ruling 2026-09-26 — GPU box months away).** Proven against live:
0042 applied (verify-0042 30/30), registry mirrored (35 ids +
descriptions), worker login → claim round-trip as the author. Fixed
same-day: the mirror's empty-201 crash (b5de25c), the login allowlist
hang (b4a85db). **`grading_provider` back to `off`.**
PARKED until the box (README, in order): vLLM → `worker:check` OK → E2b
golden run → provider flip → `worker:run`; D7 step 2 + batch-confirm
behind those. **NOT parked:** D7 step 1 hand-grading — needs only student
checks (count them live; §5.1's volume rule governs).

**D24 counsel read — ANSWERED 2026-10-06** ("current measures are sufficient", Q1–Q11; under-13 use cleared and built, 0053): the full record moved to [HISTORY.md](docs/HISTORY.md) → "Archived from STATE 2026-11-29". Neither prune is armed; no schedule without the author's yes ([TODOS.md](TODOS.md)).

**Gate 4 — seed `student_domain` + live-verify the trigger's student branch** (deliberately LAST; needs a real district domain). Prerequisite MET (0027 live). ⚠ Never seed a consumer domain — the rule now lives in CLAUDE.md → Things NOT to do.

**📌 NOT reproducible from migrations: three teacher `display_name`s are NULL by direct data edits** (confirmed 2026-08-22). **Live consequence:** the two accounts created 2026-08-19 through the self-serve door DO carry Google's `full_name`, so anything they publish serves that name to anonymous visitors via `get_activity_public_meta`. Both are the author's test accounts, so nothing is exposed — but this is the first live instance of default-on name attribution, and the fix is a one-row `update … set display_name = null`, **not a migration**. The opt-in control is in Backlog. *(Full history: HISTORY.md → display_name.)*

**Baseline facts — THERE IS NO SNAPSHOT HERE ANY MORE, DELIBERATELY.** This
row pinned migration ranges, function versions and live row counts, and went
stale three times while instructing readers never to claim-read — the last
time reporting "14 activities" when 6 of the 14 were soft-deleted. It is the
last row in this file to have carried live numbers, and the repo already
settled what to do about that three times over (bundle sizes, test counts,
function versions all became commands). **Read it live, every time:**

| what | how |
|---|---|
| migration range | `select count(*), max(version) from supabase_migrations.schema_migrations` |
| function flags | `list_edge_functions` — the `verify_jwt` field |
| function CODE | `get_edge_function` + grep for a marker unique to the change. **A version number is not evidence** — a real deploy once left `version`, `updated_at` and `ezbr_sha256` all unchanged |
| live rows | `execute_sql` — and split `activities` by `deleted_at`, or the count lies |
| cron + watermark | `select * from cron.job`; `analytics_rolled_boundary()` |

⚠ **"No real student data exists yet" is NO LONGER TRUE** — one real second
account is enrolled (the author's own throwaway, so the compliance answers stay
cheap to change, but the sentence that made them free has expired).

## Standing constraints & watch items (current arc)

- **✅ R2 is dead and the D-13 teardown RAN** — the full account (what survives, what the author still owes on the dashboard, where the 283-object archive is) is a STANDING rule and lives in **CLAUDE.md**, not here: this section gets replaced every session and that is not a fact that should expire with it.
- **Known limitation (stated, not hidden): offline boot needs a token that has not expired.** Expired token + no network ⇒ the pre-auth gate — refreshing needs the network, and reading Supabase's session storage directly in shipped code is a dependency worth refusing. (Offline *reopen* itself is proven as of S9 Drop 5; it had never actually worked before then — `Vary: Origin` defeated `Cache.match`.)
- **`purge_soft_deleted`**: its latest body is the one `docs/function-index.md` names (0112 live; 0114 drops its `submissions` step).
- **✅ Teacher grading — SHIPPED 2026-08-16** ([teacher-grading.md](docs/design/teacher-grading.md)). Kept in the backlog only for what it left behind: the **by-student queue view** and **rich-text teacher feedback** (plain text is v1) are named follow-ons. Its pruning/rollup inheritance is now DISCHARGED into 0035 + the arming-arc TODOS entry.
- **Promoted OUT of this file 2026-08-26** (they had stopped moving, and this section is replaced every session): the three **e2e origin traps** and the **red-verify-row rule** are in [CLAUDE.md](CLAUDE.md); the **retention `users.deleted_at`** constraint is in [DECISIONS.md](docs/DECISIONS.md).
- **⚠ Unexplained one-off:** `sanitize.test.ts` → "differs across students and across versions" failed once (2026-08-01) and did not reproduce in 13 runs. Recorded so a second sighting is treated as a pattern. **Second one-off (2026-10-10):** a `pnpm verify` run failed in `@activity/schema`'s test step (detail not captured); the package alone and the full verify re-run both passed (426/426). Capture the failing test name if it recurs. **Third (2026-10-17):** 1 of 124 browser-lane tests failed once (name not captured); three re-runs clean.
- **Verification quirk:** the in-app Browser pane suppresses the position-measured hosts (command bar / quick-bar / drawer) under JS-driven selection — Playwright e2e (real chromium) is authoritative. `/playground` (unauthed) is the dev target; `/playground?empty=1` mounts a blank doc.

## Current focus — CURRICULUM ALIGNMENT: cut over, live, `--strict` green

**The catalogue's organization now matches the curriculum model it is authored
against, and the cutover ran** —
[curriculum-alignment.md](docs/design/curriculum-alignment.md) (R1–R19 + §5b–§5d).

**What the platform gained.** Identity is a declared `key:` in the file (0041),
so a move no longer orphans a row — proved by moving all four activities to a
new folder AND new filenames and getting `0 create · 4 update · 0 orphans`.
Skill ids, part counts (`id = n` in the skill registry), `chain_role:
part|consolidation`, a chain registry mapping folder → unit title, the `x_`
reserved namespace with its per-run receipt, and **a detector for the in-math
answer leak** in the SHARED parser. Plus a generated catalogue-authoring prompt
that retires the one hand-carried sync in the curriculum side's system.

**The live numbers are commands, not facts here:** `pnpm import:batch
~/activity-catalogue-pilot --owner <email> --dry-run --strict --misconception-registry
…/misconception-registry.txt --skills-registry …/skill-registry.txt
--chain-registry …/chain-registry.txt`. It exits
0. Coverage is read from the run (or the generated
[docs/skill-coverage-manifest.md](docs/skill-coverage-manifest.md)), never
pinned here — this line carried a coverage figure two registry generations
behind the one in "Last updated" (drift audit 2026-10-07).

✅ **Lane B is BUILT (2026-08-31)** — the activities list orders by catalogue
path, keeping chain ordinals out of student-visible titles. App-only. The
outside-voice review found five plan defects first; two changed the build
(D6 KEPT via an explicit unfiltered order source). TODOS has the record.

The arc's mutation-testing lesson (two vacuous guards found only by mutation) moved to HISTORY 2026-11-29.

## The flow modes — SHIPPED AND LIVE (2026-08-24); arc closed

[activity-flow-modes.md](docs/design/activity-flow-modes.md) → read its AS BUILT section. `answerFeedback: immediate` stays deferred, guarded by `scripts/tests/flow-field-readers.test.mjs`. The rest of this section moved to [HISTORY.md](docs/HISTORY.md) on 2026-10-06.

## The S9 orphan arc — closed; narrative in HISTORY

Six content orphans shipped 2026-08-22/23; the flow modes closed a seventh
class 2026-08-24. What stays LIVE:

- **The calculator's FEATURE SCOPE is ruled** — DECISIONS.md → "Calculator
  feature scope". Intersections/intercepts are OUT on pedagogy grounds; do not
  re-pitch them as cheap.
- **All three z-tokens have real `var()` consumers**: tools 110 < reference 115
  < calculator 120 < popovers 1000.
- **Every S9 orphan class is closed, minor ones included** (2026-12-05:
  `inlineBlankSecrets` deleted, `ShortAnswerBlock.placeholder` and
  `RubricCriterion.description` wired; HISTORY → "S9 left FIVE MORE").

**⏭ THE NEXT REAL INFORMATION COMES FROM WRITING ACTIVITIES, not more code.**
The catalogue is authored on the curriculum side; count what is imported live (`activities` with a `source_key`, split by `deleted_at`), never from here.
`pnpm import:batch <folder> --owner <email>` (always `--dry-run` first), then
`pnpm report:stale --owner <email>`. Two capabilities no real activity
exercises yet: a blank INSIDE a table cell (ruling D7's whole reason), and —
as of 2026-08-23 — a `graph_figure`, whose first author was a test file that
immediately found a four-month-old content-loss bug. **That is the pattern to
expect: the corpus finds what the fixtures cannot.**

## The completed arc — what stays live from it

**S0–S9 plus Admission and Teacher-grading are CLOSED.** Framing, the slice
ledger and the C1–C15 cutover gates are in [HISTORY.md](docs/HISTORY.md);
rulings in [DECISIONS.md](docs/DECISIONS.md). Nothing in that table is a live
decision. What stays live:

**Timing calibration** — `TIMING_TARGET_MS` = medians of 5 post-cutover green runs (`9b78496`). Recalibrate only by that rule: median of ≥5 green runs, never local darwin, never one run.
**Suite — no counts here, by rule.** Run `pnpm test` (unit), `node --test
scripts/tests/*.test.mjs` (script guards), `node scripts/check-perf-budget.mjs`
(budgets + their caps). What is durable is WHICH lanes exist: the print lane,
and the editor / student / sw / perf / a11y / touch lanes, plus the local-only
integration lane. Every one was green locally 2026-08-24 with the local
Supabase stack running — the configuration that used to be red (see the
e2e-origins trap under Standing constraints). *(Three separate rows here once
pinned counts or sizes and all three rotted; the removals are recorded in
HISTORY, not re-argued here.)*

**Editor open remainders** (focus mode, the touch/a11y pass, smart-defaults, the keyboard-reorder settle, and two papercuts) **moved to [TODOS.md](TODOS.md) on 2026-08-22** — they lived only in this section, which is replaced every session.

## The shell budget — a FIXED ceiling and a spend meter (2026-11-13)

**`SHELL_JS_GZ_KIB` is a fixed ceiling, raised only by explicit author ruling (pinned by `perf-budgets.test.mjs`; reasons in `perf-budgets.mjs`)**
([shell-size-review.md](docs/design/shell-size-review.md), every decision built
or closed). Each shell change records a `SHELL_SPEND` row (±256 B, red both
ways); crossing the ceiling brings a reserve rung (R6, R7). New blocks are lazy
unless named in `packages/viewer/tests/eagerBlocks.ts`; teacher and landing
routes have `TEACHER_JOURNEYS` rows. **Read numbers from
`node scripts/check-perf-budget.mjs` after `pnpm verify`, never from here.**
**Author check owed:** drag one block by its grip in the editor (y-tiptap is
stubbed; Playwright cannot drive that drag). **Once classes start (~Feb
2027), push to `main` outside school hours in BOTH NZ and US time:** each code
deploy makes every student re-download the shell and shows the update notice.

## Build order — RULED by the author 2026-10-02

1. ~~**B14**~~ DONE 2026-10-03 (their PR #26 at `279a5a4`; pin-bump duty in CLAUDE.md). 2. ~~**Y7 geometry figures**~~
DONE 2026-10-04. 3. ~~**D43 practice blocks — DESIGN ONLY**~~ design APPROVED
2026-10-02. 4. ~~SW stale-shell recovery~~ BUILT 2026-10-04 (HISTORY.md → "Moved out of TODOS.md 2026-11-30" → "Service
worker: recover from a stale shell"). 5. ~~**Y7 charts**~~ BUILT and live
2026-10-04 (pulled into the author's 2026-10-04 build run). 6. **D43 builds:**
fluency + diagnostics LIVE (slice 1, the check, 2026-10-05; slice 2, the daily
practice, 2026-10-06) → mixed practice (gated on two chains with ratified
banks) → period assembly (ruled). **First classes: ~early Feb 2027** (author,
"4 months"). The intake rule that goes with this is in [CLAUDE.md](CLAUDE.md) →
Working style; reasons and triggers in [TODOS.md](TODOS.md) → "BUILD ORDER".

## Backlog / candidate arcs

- **Re-architecture follow-ons (accepted 2026-07-28):** (1) Clever/ClassLink district SSO — demand-triggered; **IdP map recorded 2026-08-09** — LMSes are not IdPs; expansion order is Azure/Entra → Clever/ClassLink → LTI 1.3. (2) Realtime push arc — trigger = first named live feature. (3) Sampled behavioral telemetry — only after the census can't answer a concrete question AND the compliance pack is amended. (4) Print variants. (5) Solution-unlock pedagogy pass. (6) /design-consultation brand pass — includes replacing the system-ui chrome font stack (design-review ding, 2026-08-18).
- **✅ Admission model — RULED, BUILT AND LIVE 2026-08-15** ([admission-model.md](docs/design/admission-model.md) §5b R1–R11 + T1–T7). Kept in the backlog only for what it left behind: the durable **Edmodo lesson** (the violation was outsourcing consent duties without operator-side notice/minimization — **copy Gimkit's enrollment-=-consent mechanism, not Blooket's "school is responsible" clause**), and the follow-ons now split by design — **under-13 (D7), the DPA template, and the cap-lifting surface live in [TODOS.md](TODOS.md)**; email+password, extra OAuth providers, the guest tier and CAPTCHA stay in §7. Gate 4 proceeds unchanged (the domain fast path is untouched).
- **Activity Bank — LIVE since 2026-10-07: [activity-bank.md](docs/design/activity-bank.md)** (author: any teacher who makes an account can copy and use the library, "like the importer"; copy-on-use supersedes run-in-place). Older record: **Free activity catalog / "Activity Bank"** (Phase 2 cold-start lever; [free-activity-catalog.md](docs/design/free-activity-catalog.md)). Moved behind the rewrite 2026-07-28; Drop 0 hosting prep done. One open item: taxonomy/tags — author wants a tags discussion at kickoff. Post-S9: the discovery surface is a viewer route, not an R2 URL. **The admission signal above is now a kickoff input.**
- **Long-term OCR/AI:** [pdf-import.md](docs/design/pdf-import.md) + [photo-grading.md](docs/design/photo-grading.md). Photo-grading needs server-shareable answer evaluation — largely arrived with S4's grading engine; re-check at kickoff.
- **Teacher "how your name appears to students" control** (deferred 2026-08-04): a small edit writing `users.display_name` under existing self-only RLS. **Design signal from the author's own two rulings that day:** the control should NOT silently adopt Google's `full_name` as the published attribution — default to showing nothing and let the teacher opt IN. Until then the pre-auth screen says "your teacher".
- **Canvas keyboard stops** — each graph and number line is one board-level stop since 2026-12-07 (Check: stop 95 → 85 on the full fixture); handle-level stops remain, all named, so not a violation. The design question and its trigger are in [TODOS.md](TODOS.md).
- **Other Phase 2 "decide at phase start":** image-hosting quota, `skills` editing UI.

## Status by area

| Area | Status |
|---|---|
| Stages 9–16 (schema, renderer, runtime, editor, publish flow, submissions dashboard) | Historical — Phase 1 shipped and served its era; the renderer/runtime/publish-HTML/dashboard halves were deliberately DELETED at S9. Schema + editor live on |
| Database migrations | ✅ **Read the range live, never from here** — `select count(*), max(version) from supabase_migrations.schema_migrations` (Pending → Baseline facts). This row pinned "0001–0040" and a verify-roster count through thirteen more migrations (drift audit 2026-10-07; the old row is in HISTORY). What each migration does: [supabase/migrations/README.md](supabase/migrations/README.md), whose index `scripts/tests/migrations-index.test.mjs` holds complete. The verify roster is `AUTH_VERIFY_SET` in `scripts/verify-runner.mjs` — read the array. Re-run `verify-0013-0014.sql` + `verify-0017.sql` after any auth/RLS/grant migration |
| Scheduled jobs (pg_cron) | ✅ Installed 2026-08-05; first fire observed + verified 2026-08-06. **Read the job list live** (`select jobname, schedule from cron.job`), never from here: this row said "both jobs" long after there were more (drift audit 2026-11-30). **Verify the run, not the registration** |
| Components-as-data slices S0–S9 | ✅ Complete — see the slice ledger; only author stations remain |
| Print (baseline CSS → authored feature → viewer print + gate) | ✅ Complete through S5.5; print gates run in CI; sign-off evidence durable as the GitHub release `s5.5-print-signoff` (asset `s5.5-contact-sheet.zip`, sha256 `57a41214…`) |
| Question types + pedagogical blocks + calculator + reference panel + typography | ✅ **All live in the viewer as of 2026-08-23** — the two FLOATING TOOLS were wired this session and were the last student-facing gaps. Calculator: summon cluster in `StudentViewer`, dark chrome + <480px sheet in the kit. Reference panel: bottom-LEFT summon in `ViewerContainer`, gated `mode === 'screen'` so it stays off the print preview, body a permanently disabled fieldset. The print box is unchanged and independent |
| Phase 2.6 manual grading | ⚰️ **RETIRED at S9 Drop 3.** Blocks + rubric authoring survive in editor/schema/viewer; the dashboard + `lib/submissions`/`lib/grades` are deleted; `grades` kept empty. Successor SHIPPED 2026-08-16 as the checks-native grading slice (0034); `grades` + `can_grade_submission` dropped there |
| Edge Functions + deploy flags | ✅ **`supabase/config.toml` lists every function and its flag.** Four since 0095; two run with no sign-in (`get-activity`, `photo-handoff`). This row said "exactly two" until the 2026-11-30 drift audit. **Versions are NOT pinned here** — they moved three times in six days and this row carried a different pair from the Pending section (drift audit 2026-08-21). Read them with `list_edge_functions`, from the **`version`** field and never the `entrypoint_path` suffix beside it; `supabase/config.toml` is the authoritative flag record |
| Cloudflare R2 hosting | ⚰️ **DEAD.** Code-side at S9 Drop 4; the D-13 teardown ran 2026-08-15 (upload scripts + `.env.r2` deleted). Only the dashboard steps remain — see the standing constraints |
| Auth (Google OAuth teacher allowlist + student SSO) / React app / editor stack | ✅ In place |
| CI (typecheck/lint/test/build + **2** bundle-drift guards + perf budgets + script guards + print gates + perf/sw/student/**a11y** lane job) | **Status is NOT recorded here — open the latest run on `main`** (Actions tab / `gh run list`), checked at session start because `main` once sat red for days unnoticed. This row cited a 2026-08-24 run id as "GREEN" for six weeks (drift audit 2026-10-07); **a claim with a run id attached is still a claim; open the run.** `pnpm verify` is CI's whole `check` job locally |
| Student bundle (S8) | ✅ Entry chunk = the student shell; heavy libs lazy and content-pinned out of the shell. **Size is NOT pinned here — run `node scripts/check-perf-budget.mjs`** (caps + reasoning in `scripts/perf-budgets.mjs`). **Slimming slice 1 ran 2026-08-18: −21.2 KiB gz (the Supabase sub-client stubs), and the cap TIGHTENED 185 → 172 in the same commit.** Headroom is honest again; the remaining ladder is in TODOS |

## Key constants

- **GitHub repo:** `ZanReed/activity-platform` · **Supabase project ref:** `dtqutpdplefmufrrakxs`
- **Auth:** Google OAuth via Supabase. Site URL `http://localhost:5173` for dev. Teacher allowlist + student SSO (S1).
- **Client env:** `VITE_PUBLISHED_URL_BASE` is DEAD (deleted at S9 Drop 1) — the share link is the viewer URL `${origin}/a/${activityId}`, env-free. `.env.local` still carries the Supabase pair (+ optional `VITE_DISTRICT_HINT`).

## Open questions / deferred decisions

- **UX validation with 2–3 other teachers** on the editor patterns before
  classroom adoption. The one that gates classroom use; the rest are dormant.
- **`skills` editing UI** — the field round-trips everywhere, only the editing
  control is missing. Don't add piecemeal without the per-skill-analytics scope.
- **Decided at their phase start, not now:** media storage/privacy posture (2.8),
  annotation coordinate space (2.9), multi-tenancy when a teacher leaves a
  district (Phase 4 — the helpers are already designed for it).
- **Five dormant editor papercuts** moved to [TODOS.md](TODOS.md) 2026-08-23 — none blocks anything.

---

**Last updated:** 2026-12-20 — paper scanning design pass written ([doc](docs/design/paper-scanning.md), PS-1–22 open). NEXT: the author rules it; the checkpoint role waits on C-210.

The curriculum-alignment arc's correspondence lesson (the two most expensive mistakes were each caught by the OTHER side, plus three corollaries) moved to [docs/HISTORY.md](docs/HISTORY.md) on 2026-10-04.

_Prior entries archived in [docs/HISTORY.md](docs/HISTORY.md)._
