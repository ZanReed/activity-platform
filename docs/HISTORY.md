# HISTORY.md

**▶ Moved out of STATE 2026-11-28 (the review's live slices; owed items stayed in STATE).** Kept verbatim:

**▶ Also moved out of STATE 2026-11-28 (to make room for C4's entry).** Kept verbatim: **Database batch LIVE 2026-11-28 (nothing owed):** B4 `98853000`, D5 `a2b32cd9`, D2+D3 **0108** `7a9b4a28`, B6 **0109** `7e2588b6`, C10 **0110** `e1107b81`. 0108–0110 applied (live verify 575/0), both functions redeployed and hash-verified, pushed. **Follow-ups LIVE 2026-11-28** (pushed `81420feb`, CI green): 0111 (no policy in `public` is `to public`; live verify 578/0), D5's plain-fetch half (`restClient.ts`; neither hot function imports supabase-js; both redeployed and hash-verified), the legacy check key retired, `verify-check-e2e.js` on wire v4, the Classes timer flake. B6's leaked-password item is CLOSED another way: the author turned the **Email auth provider off** live (2026-11-28), so no account signs in with a password; the Pro-only check is moot unless password sign-in returns.

**[Review 2026-11-26](docs/reviews/2026-11-26-code-review.md): A5, G-2 and C1 LIVE, CI green at `5591edaa`** (A5: 0104 + 0106; G-2: 0105, bundles hash-identical; B1 purge DECLINED, [plan](docs/reviews/2026-11-26-b1-history-purge-plan.md) kept; C1, [design](docs/design/database-snapshot-and-types.md): five slices + `deno check`, functions redeployed). Per-migration duties: `pnpm db:index`, `pnpm db:types` (CLAUDE.md). **D1 LIVE:** no graph-kit barrel imports (guarded); data plot 6.4 KiB gz, was 307. **vitest 5.1.2 LIVE (`f1cd747c`, green):** forks pool ends Node 24 SIGABRT; criticals cleared. **G-4 guards LIVE:** C3, C8, C2, C6; bar-only cards pushed. **`problem` + blank `width` retired:** both functions redeployed + hash-verified 2026-11-27; push owed. **C5 RULED 2026-11-27** (yes to all 11, [design](docs/design/shared-data-loading.md)): slices 1 (`useLoad`) and 4 (teacher-only error log, **0107**) **LIVE** (CI green `5f4af14f`, verify-0107 5/5 live). **Slices 2+3 LIVE** (own hook, not SWR; lists remember; teacher reads report; caps raised): CI green `51b7f242`. Owed: one real teacher-screen failure read back from `client_errors` (TODOS → Shared data loading). Open items: the review log.

**▶ Moved out of STATE 2026-11-26 (closed records, nothing owed).** Kept verbatim:

**Form grading (D60) LIVE 2026-11-14**, nothing owed ([form-grading.md](docs/design/form-grading.md) → As built; pin bump [ZanReed/curriculum#94](https://github.com/ZanReed/curriculum/pull/94) merged).

**Efficiency audit: 0064, 0065, function pin, `/assets/` header, #9, #14 LIVE**, verified.

**Class progress (0061) + first tries (0062) LIVE** [first-try-view.md](docs/design/first-try-view.md); verify-0062 4/4, verify-0061 5/5; pushed through `3010fb2e`, green.

**▶ Moved out of STATE 2026-10-20 (closed records, nothing owed).** Kept verbatim:

**Closed 2026-10-10…12, nothing owed:** arrowhead Drops 1+2 (graded free vectors) live; 714 transformations + 715 nets imported, PUBLISHED and Bank-listed; figure grammar published as data (pinned at their `f0309d0`); shown-segment open/closed refused; number-line tolerance follows the tick step (`2d0a2886`).

**Y7 charts, graded stimuli and side-by-side figures are LIVE (2026-10-04)**, each redeployed and verified by hash; nothing owed. The three records moved to [HISTORY.md](docs/HISTORY.md) on 2026-10-06.

**Closed 2026-10-07, nothing owed:** teacher guides (D50), quiz/exam types (D51), the Activity Bank (0054) and its filters + opt-in authors (0055) — all LIVE and verified; records in [HISTORY.md](docs/HISTORY.md) → "Moved out of STATE 2026-10-08". Bank: 8 listed (three units), design in [activity-bank.md](docs/design/activity-bank.md).

**▶ Moved out of STATE 2026-10-12 (closed record, nothing owed).** Kept verbatim:

**CHAIN HOOK VIEW is LIVE (2026-10-08):** 0057 applied (verify-0057 12/12 live; 0054/0055/0056/0043 still green), pushed at `c9f9eedc` (CI green), 13 hooks mirrored from the curriculum `71dd581` file and read back live (5 chains; Zan's account sees rate, triangles, parallel-lines). Nothing owed. Re-mirror with `--hook-registry` on any import; from an EMPTY folder it also rewrites the docs manifests — restore them with `git checkout -- docs/*manifest* docs/skill-coverage.json` ([chain-hooks-view.md](docs/design/chain-hooks-view.md)).

**▶ Moved out of STATE 2026-10-09 (closed record, nothing owed).** Kept verbatim:

**BANK TEACHING-ORDER FIX (0056) is LIVE (2026-10-08):** applied, `verify-0056`/`0055`/`0054` live green; the Bank lists Year 7 as 712 → 713, then Year 8. Nothing owed.

**▶ Moved out of STATE 2026-10-08 (closed records, nothing owed).** Kept verbatim:

**BANK FILTERS + AUTHORS (BK-11…BK-13) are LIVE (2026-10-07):** 0055 applied, `verify-0055` and `verify-0054` live green, pushed at `6dc2a324` (CI green); the author opted in ("Zan Reed" on all six listed activities). Nothing owed.

**ACTIVITY BANK (copy-on-use, BK-1…BK-10) is LIVE (2026-10-07):** 0054 applied, `verify-0054` live 5/5 (no residue), app pushed at `6b36b351`. ⚠ The push landed BEFORE the apply, so for that window the live Activities list failed (it selects the new columns) — OV-7's order exists for exactly this. Click-through DONE 2026-10-07: the triangles unit is listed; a second (allowlisted) teacher copied Naming Triangles — owned by them, published v1, content byte-identical to the source version, guide present, no catalogue identity, glossary fallback serving all 84 entries. Not yet seen on screen: a SELF-ATTESTED stranger's path (covered by verify-0054 B3–B11). Design + as-built: [activity-bank.md](docs/design/activity-bank.md).

**QUIZ/EXAM activity types (curriculum D51) are LIVE (2026-10-07):** built at `ead5c005`, pushed (main `faf6792c`, CI green), get-activity + check-activity redeployed and verified by bundle hash; "shipped" letter B-112. Nothing owed.

**TEACHER GUIDES slice 1 (curriculum D50) is LIVE (2026-10-07):** pushed at `1cb7f0a3`, CI green; get-activity + check-activity redeployed and verified by bundle hash; live letter B-102 sent. Nothing owed by the author except the next ordinary batch import once the curriculum side has moved `.guides/` into the files. The curriculum side owes a no-op pin bump (only `exempt_fences` changed). Record: [teacher-guides.md](docs/design/teacher-guides.md).


**▶ Moved out of STATE 2026-10-07 by the drift audit (closed records, nothing owed; and two Status-by-area rows that pinned values which had rotted).** Kept verbatim:

**THE DAILY FACTS PRACTICE (D43 slice 2, "the sprint") IS LIVE (2026-10-06).** Migrations 0049 to 0051 applied (0050/0051 by the author) and verified (267 rows, 25 scripts); pages on `main` at `9de13b38`, CI green; registry revision `2d20d8c9…` mirrored by the author and read back (the seven settings stored exactly). Receipt sent as B-89 (their main `66a3f36` verified and stamped). The author tested it on the live site the same day and it worked (no finding). Design, rulings SP-1 to SP-14 and four "as built" blocks: [practice-blocks.md](docs/design/practice-blocks.md) → "Slice 2, the sprint".

**NUMBER-FACTS PRUNE — 0048 APPLIED LIVE 2026-10-06 (by Claude, on the author's explicit instruction for this one apply), DISARMED.** Read back live: 48 migrations through 0048; both existing checks backfilled to the 400-day backstop; sessions and attempts untouched; the dry run finds 0 candidates; no cron job names the prune; signed-in users cannot call it. `pnpm verify:auth --target live` ran green afterwards (250 rows, 22 scripts, verify-0048 included). End-date test DONE (author's live data keeps until 18 Dec + 30). Rulings RP-1 to RP-8: [practice-blocks.md](docs/design/practice-blocks.md) → "Roll-up and prune: as ruled and as built".

*The old Status-by-area rows:*

| Database migrations 0001–0040 | ✅ **0040 applied + verified live 2026-08-24** (the check lock; verify-0040 = 7/0, and verify-0020's D1–D3 re-run — see Pending for what was NOT re-run). ✅ **0039 applied 2026-08-21** (the importer's fingerprint drift guard; **no `verify-0039.sql` exists** — its proof is the live refusal path the importer exercised on 2026-08-22; tool-read at the 08-22 audit: `schema_migrations` = 39, max `0039`). **0038 applied + verified live 2026-08-20** (batch importer's `source_path`; verify-0038 = 8/0, column + both index predicate clauses tool-read). 0001–0037: **applied + verified live via `verify:auth --target live`** (the registered set is `AUTH_VERIFY_SET` in `scripts/verify-runner.mjs` — this row pinned "12 scripts" against a 14-entry roster until the 2026-08-22 audit, and the roster is **15** since verify-0040 joined — which is exactly why no count is asserted here any more: read the array; 0036 applied 2026-08-17). 0031+0032 were REPRODUCIBILITY migrations; **0033 is the admission slice**; **0034 is checks-native grading**; **0035 is the disarmed check-prune + arming gate**; **0036 writes the watermark that gate reads**. Re-run `verify-0013-0014.sql` + `verify-0017.sql` after any auth/RLS/grant migration |

| CI (typecheck/lint/test/build + **2** bundle-drift guards + perf budgets + script guards + print gates + perf/sw/student/**a11y** lane job) | ✅ **GREEN — all four jobs, verified on run `32676932651` (2026-08-24), which is the first run to include the regenerated graph_figure print baseline.** **Run counts are NOT pinned here** — they rot every push (drift audit 2026-08-21); `gh run list` is the source, checked at session start because `main` once sat red for days unnoticed. ⚠ **AND A SHARPER VARIANT, 2026-08-24:** the Pending section used to assert "CI is green again" and CITE A RUN NUMBER — and that run had **failed** on the graph-figure baseline. It also predated the commit that fixed it (`e6b8f7f`, 11 minutes later), which was never pushed, so CI had not run on the fix at all. **A claim with a run id attached is still a claim; open the run.** |

**▶ The 2026-09-01 deploy record — moved out of STATE's Pending section 2026-10-02 (the practice-blocks handoff needed the words; nothing in it was pending).**

✅ **BOTH FUNCTIONS DEPLOYED AND CODE-VERIFIED (2026-09-01), covering all six
wishlist slices through seeded_data.** `get-activity` v28 (`verify_jwt:
false`) and `check-activity` v23 (`verify_jwt: true`), deployed TOGETHER per
seeded_data's D10, before the push. Proven by **byte-identical sha256**
between each deployed `_shared` bundle and the committed one (downloaded from
a temp dir per the CLAUDE.md method); flags read via `list_edge_functions`.
The wire bump (`CHECK_WIRE_VERSION` 2→3) and the seeded serve/grade pairing
are live. Post-push CI run 33520006285 is fully green — the pushed run's two
reds (missing correspondence print baseline; a MathLive keyboard-sink a11y
name on the transform equation field) were fixed and verified same-day.

**▶ The 2026-09-01 "Last updated" close-out (wishlists #2–#6, curriculum alignment) — moved out of STATE 2026-10-02 (the ruled build order needed the words).** Kept verbatim:

**Last updated:** 2026-09-01, session CLOSED with everything landed and
verified live. **WISHLISTS #5 AND #6 SHIPPED — the wishlist arc is COMPLETE**
(full Build records in draggable-curve.md / seeded-data.md: rulings honored,
as-built corrections — sharpest: #6 moved R8's meta strip to SERVE time after
re-deriving the cache-hit flow, cancelling the predicted ALGO_REV bump —
twenty mutations, one of which caught its own test's vacuous assertion).
**Both function deploys verified byte-identical; the push landed; CI run
33520006285 is green on every job** after two same-day fixes: the fresh
correspondence + interactive_graph print baselines (generated post-push via
the manual workflow, inspected, committed) and an a11y fix naming the
transform equation field's MathLive keyboard sink AFTER append (the connect
re-render wipes a pre-append name — verified live both ways).
**The next lever is AUTHORING**: every capability the catalogue builder's
wishlist blocked on now exists; remaining author items are D24, Gate 4, and
the `display_name` one-row fix (Pending, unchanged).
Earlier the same day — **WISHLISTS #3 AND #4 SHIPPED**: #3 unit-bearing
blanks (unit-bearing-blanks.md), #4 `correspondence` (nway-correspondence.md;
`CHECK_WIRE_VERSION` 2→3 makes the redeploy order BINDING — see Pending).
2026-08-31 — **WISHLIST #2 SHIPPED: cubic + quartic families**
(graded-function-families.md; redeploys pending) and **LANE B BUILT — the
curriculum-alignment arc is COMPLETE** (list orders by catalogue path; the
importer's phantom `course`/`unit` change fixed). 2026-08-30 — **CURRICULUM ALIGNMENT SHIPPED AND CUT OVER**
(declared identity 0041, skill/chain/part registries, `chain_role`, the
in-math answer-leak detector, the generated authoring prompt).


**▶ Glossary LIVE — moved out of STATE 2026-09-30 (the Y7 figures/charts review needed the words).** Kept verbatim:

**Glossary LIVE (2026-09-28; [glossary.md](docs/design/glossary.md),
commits `8899bdd`..`92a0c3a`):** 0043 applied + verify-0043 green live;
Notion stamp → `92a0c3a`; W-2 format adopted by the curriculum side
(`glossary.md` at their `f1faa07`, D40) and imported: 58 entries mirrored,
`--strict` green. Students see the list now (the read keys on owner, not
version). The builder dropped its 18 divergent local definitions; the
re-import receipt (15 refs from the glossary, 0 shadows) closed that on the
boundary page; chain 1 republished 2026-09-28 (published versions carry
4/5/5/4 glossary-keyed marks). Nothing owed; v2 asks 2–3 in TODOS.


**▶ 0041 applied — moved out of STATE 2026-09-27 (glossary close-out needed the words).**

✅ **0041 IS APPLIED AND VERIFIED LIVE (2026-08-26).** `schema_migrations` = 41,
max `0041`; the column and its partial unique index both read back from
`information_schema`. **No deploy, no bundle regeneration and no republish were
owed and none happened** — nothing in `packages/schema`, the viewer's
sanitize/registry source, the viewer server or graph-kit's scorers was touched.
⚠ **The author applied it, not this session** — it was already on the remote
before our dry run, which is the third time this repo has had to check who
pushed.


**▶ ACTIVITY FLOW MODES — shipped 2026-08-24, narrative moved out of STATE 2026-08-25 when the misconception arc took the current-focus slot.** Kept verbatim as it stood in STATE:


**✅ THE ACTIVITY FLOW MODES ARE SHIPPED, LIVE AND CI-GREEN (2026-08-24)** —
[activity-flow-modes.md](docs/design/activity-flow-modes.md). **Read its AS
BUILT section, not just the plan: five things changed shape at build time.**
Eight commits, `596e36b`..`43d7c05`. **F11 is DONE — the slice is LIVE** (0040
applied, `check-activity` at v20, verify-0040 7/0; see Pending for the two
non-blocking follow-ups).

**What a student gets that they did not have yesterday.** A `{checkpoint}`
heading now DOES something: its Check covers every section since the previous
checkpoint, and **the end of the activity is always a checkpoint**, so no
section is silently un-checkable. The group is a visible region, because
otherwise a buttonless section reads as "my work here isn't counted".
`locked` freezes what it checked — at PRESS, per section — and the server
refuses the second check from a document-derived flag the browser cannot omit.
`revisionMode` and `gradingMode` are deleted; `activityType` prints as a label.

**Three findings worth carrying forward** (the full ledger is in AS BUILT):
- **TWO NEW GUARDS WERE VACUOUS ON THEIR FIRST DRAFT** — caught by mutation,
  not by a passing suite. See the closing note at the bottom of this file;
  it is the lesson of the session.
- **A plan's task text can contradict its own rulings, and the rulings win.**
  F3 said "a per-group `<fieldset disabled>`", but OV#15 calls a 429 mid-group
  "a PARTIAL LOCK" and guard 9 wants Retry to fire only the unlanded member.
  Freeze is per SECTION. **Read AS BUILT before trusting a task line.**
- **D4 assumed a screen surface that did not exist** ("the course/unit line
  that already renders there" — the top bar rendered the title only).




## Archived from STATE 2026-12-11 — TODOS batch 3 (0113, 0114) live

**TODOS batch 3 LIVE 2026-12-04:** 0113 (the Bank listing flag refused to client roles) and 0114 (`submissions` and its view dropped; the purge restated without that step) are pushed and applied (max 0114). All eleven affected verify scripts green on live. Live schema equals main's migrations (CLI 3 output for live and local identical; `db:types:live-diff` differs only in the CLI 3 vs 2.109 format, TODOS).

## Archived from STATE 2026-12-01 — review C10

**Review C10 CLOSED 2026-12-01** ([c10-shared-ui-pieces.md](docs/design/c10-shared-ui-pieces.md), all 12 decisions ruled yes): six slices pushed — saved viewer state normalised at hydrate; `@activity/viewer/poll` under all six data polls; the Escape rule (`lib/escape.ts`); `<ModalDialog>` for 7 teacher modals plus an `aria-modal` ratchet; `lib/useUndo.ts` for the undo toasts. check-activity hash-verified after slice 1. Classes journey cap 18.8 by ruling. Nothing owed.

## Archived from STATE 2026-12-01 — review D7 + E4 closed

**D7 + E4 closed and LIVE 2026-11-30** (log → D7, E4): D7's four speed lines measured, none material, none built; E4's dead selectors and stale comments removed. Pushed (`ab3581e8`); check-activity and get-activity redeployed (a comment in their source maps), both bundles hash-identical to `main`, flags unchanged. Nothing owed.

## Archived from STATE 2026-11-30 — 0100, 0101 and 0103 live

**0100, 0101, 0103 LIVE 2026-11-20**, verified live (0103 cleared 7 stale `audit_log.ip_hash` values).

## Archived from STATE 2026-11-29 — the D24 counsel read, answered (2026-10-06)

**D24 counsel read — ANSWERED (reported by the author 2026-10-06): "current measures are sufficient", covering the whole packet, Q1 to Q11.** No written opinion is in the repo; the record is the note at the top of [counsel-review-packet.md](docs/compliance/counsel-review-packet.md). What it changes: the counsel step of BOTH arming checklists is answered (Q10 for `prune_section_checks`, Q11(b) for `prune_fact_practice`); neither is armed. The author ruled to START the number-facts prune's arming checklist: first dry-run report read 2026-10-06 (nothing to remove); **the second is due on or after 2026-10-13**; no schedule is created without his explicit yes ([TODOS.md](TODOS.md) → the ARMING checklist). The author also reported, asked directly, that **counsel cleared under-13 use**; he ruled U-1 to U-4 and approved the wording, and it is BUILT (migration 0053, the two-choice class form, the re-confirm control, the privacy page and pack; DECISIONS → "Under-13 use, by school authorization"). 0053 was applied by the author and verified live (273 rows, 26 scripts); the page is pushed and the author confirmed it on live ("1-5 all good"). Step 4 of the checklist is done: migration 0052 aligned the two pre-0048 checks to the class's end date + 30 days.

## Archived from STATE 2026-11-27 — student progress + restore going LIVE (2026-10-15)

**Student progress + restore are LIVE (2026-10-15)** ([student-experience-review.md](docs/design/student-experience-review.md) → As built): 0059 + 0060 applied and verified live (verify-0059/0060/0020/0040), Fable review done (no P0/P1; F1/F4/F6 fixed in 0060, F2/F3/F5 in TODOS), check-activity redeployed and hash-verified (bundle `00591bf8…`), pushed at 8b534455, CI green. **NEXT:** the walkthrough; its [checklist](https://claude.ai/artifact/WEUxCETSsyXK8x5nmH5ohH) `steps` was EMPTY when read 2026-10-15 (marks may be device-local). Prune UNSCHEDULED (ask before 2027-01-10).

## Archived from STATE 2026-08-24 — the activity flow modes going LIVE (F11)

The slice itself is [activity-flow-modes.md](design/activity-flow-modes.md)
(read its AS BUILT). What is archived here is the LIVE VERIFICATION record,
which sat in STATE's "Pending author actions" as a ✅ item for a day. It is
finished work with evidence — the two things STATE is worst at holding.

✅ **F11 IS DONE — the activity flow modes are LIVE (2026-08-24).** The author
applied 0040 and deployed `check-activity`; the verification below was run
against the live project afterwards and is recorded here because the next
session must not re-do it:

- **0040 applied.** `schema_migrations` = **40**, max `0040`. `record_check` is
  `(uuid,uuid,uuid,text,jsonb,jsonb,text,integer,integer,boolean)` — **exactly
  ONE overload**, `p_locked` present.
- **`check-activity` deployed.** `version` 19 → **20** with a CHANGED
  `ezbr_sha256` (`18c59d9…` → `c1f4d77…`), `verify_jwt` still **true**.
  ⚠ The version moving is not the proof (CLAUDE.md); the proof is that the
  **deployed entrypoint is byte-identical to the committed one**, including the
  `p_locked: args.locked` line that did not exist before that session
  (`supabase functions download check-activity --use-api`, diffed against HEAD).
- **verify-0040 live: 7 PASS, 0 FAIL** — including B2, the one that matters
  (a lost-response retry of the LOCKING check replays instead of 409ing).
- **verify-0020's Structure section live: D1, D2, D3 all pass**, plus
  `service_role` is the ONLY non-postgres grantee. That is the half a signature
  change could have broken.
- **P7 residue: NONE.** `section_checks` printed **0 before and 0 after**.

✅ **Both verify files then ran VERBATIM against live** via
`pnpm verify:auth --target live` (the password was pasted in the same day):
`verify-0040 → check-lock-matrix PASS`, `verify-0020 → grading-surface-matrix
PASS`, suite **168 passed, 0 failed across 15 scripts**. ⚠ This paragraph
briefly said the opposite — that verify-0020's behavioural half was unrun and
the verify-0040 result was a transcription rather than the file. Both were
true when written and both were resolved hours later in the same session; the
drift audit caught the stale caveats. Nothing is owed here.

*(The same evidence is stated in the design doc's "✅ F11 — SHIPPED AND
VERIFIED LIVE" section; this is the STATE copy, preserved because it is the one
a reader of STATE's history would look for.)*

## Archived from STATE 2026-08-23 (late) — the S9 orphan arc's closing narrative

Moved at the graph-figure convergence close-out, when STATE went over its
~150-line budget. The live residue (calculator scope, the z-ladder, the three
remaining knob orphans) stayed in STATE; this is the completed-work half.

## The S9 orphan arc (closed 2026-08-22/23)

**✅ ALL SIX S9 ORPHANS ARE SHIPPED (2026-08-22/23).** Choice figures, nested
lists, the student calculator, and the reference panel's screen surface — plus a
live answer-key leak found on the way. Narratives in
[HISTORY.md](HISTORY.md); each has an AS-BUILT in its design doc
([calculator](design/floating-tool-cluster.md),
[reference panel](design/reference-panel-screen-surface.md),
[choice figures](design/choice-figures-and-nested-lists.md)). What stays
live from it:

- **The calculator's FEATURE SCOPE is ruled** — DECISIONS.md → "Calculator
  feature scope". Intersections/intercepts are OUT on pedagogy grounds; do not
  re-pitch them as cheap.
- **All three z-tokens now have real `var()` consumers.** The ladder is load-
  bearing again: tools 110 < reference 115 < calculator 120 < popovers 1000.
- **A pasted question can reach a reference panel.** Its key no longer ships,
  and the panel body is a permanently disabled fieldset so it cannot be
  answered. Whether the EDITOR should refuse the paste is an open product
  question with zero live instances.
- **THREE orphan classes remain**, all knobs rather than content loss (graph
  feedback, the flow modes, `hasConfidenceRating`/`allowTargetReuse`) — TODOS
  carries them; each needs a wire-or-delete ruling.

**Nothing blocks bulk authoring.** `pnpm import:batch <folder> --owner <email>`
(always `--dry-run` first), then `pnpm report:stale --owner <email>`.

**⏭ THE NEXT REAL INFORMATION COMES FROM WRITING ACTIVITIES, not from more code.**
~150 markdown files in `~/activity-catalogue-pilot/`, currently 3. The format is
proven against real content and its traps are documented in
[markdown-import-format.md](markdown-import-format.md) — hand-numbering,
the `mc`/`match` syntax, and now tables. The one capability no real activity
exercises yet is a blank INSIDE a cell — the pilot's tables put their
questions BELOW the table, so "complete the table" (ruling D7, the whole
reason cells hold blanks) is still unproven on real content. `{{=9.00}}` in
a cell grades and letters (a)/(b) on paper; the first authored one is the
first real test.

**The backlog is large and none of it is table-related** — 20+ items in
[TODOS.md](../TODOS.md). The ones that look most load-bearing from here: **the
orphan classes S9 left behind** (TODOS → "S9 left FIVE MORE ORPHAN CLASSES" —
ALL SIX content orphans are CLOSED as of 2026-08-23; three KNOB classes remain),
the
document walk duplicated five times, the orphaned `number` override field, the
check-rollup arming arc, and the parked shell-slimming. All of them will be
easier to prioritise after 20 activities have said what actually gets in the way.

## Archived from TODOS 2026-08-23 — ten resolved entries (TODOS housekeeping)

Moved verbatim so TODOS holds only open work. Each was marked ✅/⚰/resolved in
place and had been sitting in the backlog for up to nine days after closing.

## ✅ Native TABLE block — BUILT 2026-08-21 (all four slices)

Schema, viewer, server, editor and import all shipped; see
[docs/design/table-block.md](../docs/design/table-block.md) and read each slice's
**AS BUILT** note, not the plan above it — five rulings changed shape at build
time and T4 changed outright (it could not call `publish_activity`, which
authorizes on `auth.uid()`; it reports instead, via `pnpm report:stale`).

**What is left is author-side and routine**, recorded in STATE.md: re-run
`import:batch` to upgrade the catalogue's tables in place, then `report:stale`
to find the published ones worth refreshing.

**Deliberately NOT built, and still not planned:** merged cells (colspan/rowspan
are pinned to 1 and stripped on paste), nested blocks in cells, a `caption`
field, and column-scoped `~` grouping. The reasoning is in the design doc's
§10 — check there before adding any of them.

## ✅ The editor e2e lane is IN CI (2026-08-22)

`editor-gates` runs `--project=chromium` on every push and PR, reusing the
`check` job's `app-dist` so the preview server in playwright's webServer array
does not rebuild the app for a lane that never touches it.

Two flake classes were fixed first, and they were different:

- **`blank-signifier.e2e.ts` sampled asynchronous state.** `expect(await
  blankCount(page))` and a `document.activeElement` probe read once, against a
  key chord that has to reach the browser, be handled by ProseMirror, re-render,
  and then have a React effect move focus. Replaced with auto-retrying
  assertions (`expect.poll`, `toBeFocused`) — the fix is waiting for the state
  rather than sampling it.
- **Two `print-rules` specs timed out at the 5s default** waiting on a
  `/dev/viewer` route the vite DEV server had not compiled yet. Not a spec bug:
  the editor lane is the only one served by `pnpm dev`, and it is the biggest
  suite here. The chromium project now sets `expect: { timeout: 15_000 }`, with
  the reasoning in playwright.config.ts.

Verified by three consecutive clean full-lane runs: 224 passed each. (A fourth,
earlier run showed six failures and was a harness artifact — consecutive runs
collided on `--strictPort` before the previous server had released it. Worth
knowing if you ever loop the lane: free 5174/5175 between runs.)

## ~~The reference-panel SANITIZER GAP is live today~~ ✅ FIXED + DEPLOYED 2026-08-23

⚠ **This entry said "Not dormant. Not theoretical. Open right now." and stayed a
P1 for several hours after it was fixed** — caught by the session close-out, not
by the drift audit that ran in between. A closed P1 left open is worse than an
open one: the next reader triages it first.

**What shipped:** `sanitizeActivityDocument` now runs the per-block strips over
`referencePanel.blocks` too, and **`SANITIZER_ALGO_REV` was hand-bumped 1 → 2** —
the rev is computed from sanitize DECLARATIONS, none of which changed, so without
the hand bump every cached row would have kept serving the leak after the fix
shipped. Deployed and **verified by grepping the deployed source**, not by a
version number. Measured exposure at the time: **0 of 29 published versions
carried a reference panel at all**, so nothing had ever leaked.

**What remains, and it is a PRODUCT question rather than a security one:** the
editor still accepts a pasted question into a panel (the node types are
registered to satisfy the column content schema). Its key no longer ships and the
panel body is a permanently disabled fieldset, so it cannot be answered. Whether
the editor should REFUSE the paste is unruled, with zero live instances.

*(Original filing below, kept because its analysis of the registration is still
accurate.)*

`ReferencePanelEditor.tsx:96-110` deliberately registers `MultipleChoice`,
`Matching`, `Ordering` and `InteractiveGraph` so pasted content parses. And
`sanitize.ts:355-370` runs the per-block strips ONLY over
`sections → rows → columns → blocks` — `referencePanel.blocks` gets the in-band
deep walk and nothing else. So **a multiple-choice question pasted into a
reference panel ships `choices[].correct` to every student's devtools today.**

⚠ **The eng review first ruled this away** by deciding the new screen surface
would render static families only. That is a blindfold, not a fix: the payload
is identical either way. It was ruled that way partly to protect an unrelated
slice's "no redeploy needed" claim, which is the tail wagging the dog. Caught
by the outside voice.

⚠ **`ReferencePanelEditor.tsx:86` justifies the registration with "a pasted one
renders inert… the runtime never scores it" — citing the DELETED runtime.**
Policy P5, and it is the exact assumption the blindfold leaned on.

**The fix:** run `sanitizeBlockMut` over `referencePanel.blocks`. It moves
`SANITIZER_REV`, orphans the read cache and owes a `get-activity` redeploy —
pay that on its merits.

**Depends on:** nothing. Independent of the calculator slice.

## ~~A SIXTH ORPHAN THE AUDIT MISSED — the reference panel has no SCREEN surface~~ ✅ FIXED 2026-08-23

**CLOSED the same day it was filed**, by
[reference-panel-screen-surface.md](../docs/design/reference-panel-screen-surface.md)
(design pass + AS-BUILT). `ReferencePanelTool` renders a bottom-LEFT summon and
a fixed 24rem non-modal panel, wired in `ViewerContainer` behind a
`mode === 'screen'` gate. The **sanitizer gap this entry pointed at was a real
answer-key leak and is fixed separately** (`SANITIZER_ALGO_REV` 1→2; measured
zero live instances). The original filing is kept below because two of its
claims were later disproved and the corrections are the useful part.

---


Found while investigating the calculator, which is its twin.

`ViewerContainer.tsx:275` renders `doc.referencePanel` **only** when
`print.printReferencePanel` is set, into a static `.viewer-reference-print`
box. There is no screen surface at all. The collapsible drag-resizable
bottom-bar toolbar ROADMAP describes was the published-page runtime's and died
at S9 Drop 4 with everything else.

**Consequence for a teacher today:** author a formula chart in the reference
panel, leave the print checkbox unticked (it is not on by default), and the
content is authored, stored, sanitized, censused — and seen by nobody, ever.

⚠ **The 2026-08-22 audit's §9 sweep MISSED this**, and then made it worse: it
"corrected" ROADMAP's dead "live on published pages" to "live in the viewer"
without checking whether the viewer had picked the surface up. It had not.
That is a half-fix, and the drift-audit skill's own §9 note says a half-fix
comes back — this one came back in a day. **The sweep only walked
`packages/schema/src/blocks/`; `ActivityDocument`'s top-level fields
(`referencePanel`, `calculator`) were never in its scope.** Widen it.

**It shares the cluster with the calculator, but NOT a host component** (see
the deferral note below). ⚠ **The z-ladder claim in this entry is now out of
date, by this entry's own twin:** the calculator slice consumes `--z-tools`
(`.tool-corner`) and `--z-calculator` (`.tool-mount`, which hands it to the kit
through `--gk-z-panel`). **`--z-reference` is the one still with zero `var()`
consumers** — this slice inherits the corner and the ladder, not a rebuild.
DECISIONS.md:193-195 still specifies the cluster: summon hides while open,
Esc/× closes, focus returns to the button, `role="dialog"` non-modal,
reference anchors bottom-LEFT so an open calculator (bottom-right) never
collides.

**Depends on:** nothing. ⚠ **DEFERRED from the calculator slice on 2026-08-23**
(eng review D15): the "they share a host component" argument was FALSE.
DECISIONS.md forbids the reference panel using the graph-kit for chrome
("would cost hundreds of KiB") and the deleted sidecar reimplemented drag in
~40 lines. The genuinely shared surface is a corner div and two buttons.

⚠ **Do not re-litigate the screen FORM without reading DECISIONS.md:193** — it
already rules "Screen = summonable floating window (calculator pattern)",
author-requested 2026-07-08, superseding the bottom bar. A design review
"reversed" that in the same direction a month later, having misread it.

**Unsolved before building:** content shapes. The panel editor allows Columns
(a 2-column chart inside a ~24rem window) and full-size images, and a periodic
table is genuinely happier wide. The outside voice argues a plain `<details>`
disclosure in the worksheet flow may beat a floating window on a Chromebook —
worth pricing before assuming the window.

## ✅ FIXED 2026-08-22 — the drift-audit skill's `Status:` grep

It matched two of the four spellings in `docs/design/`, so the 2026-08-22 audit
reported `activities-list-surface.md` as status-less when its line sits inside a
blockquote — the same false-positive class the skill already carried a warning
about from 2026-08-17, in a new spelling. Widened to one expression covering all
four (`^>? *\*{0,2}Status:`), with the two-audits-same-mistake note attached so
the next gap gets a wider expression rather than a fifth special case. Recovered
4 of 7 reported false positives; the 3 real ones are `graph-systems.md` and
`ux-lens.md` (instruments, not feature designs — no status wanted) and
`print-and-printables.md`, which was a SHIPPED feature with no status line and
now has one.

## The answer-key slice's three recorded follow-ups (T7 + two rulings, 2026-08-20)

*(Archived 2026-08-23: items 1/1b and V7 are done; items 2 and 3 survive as their own
TODOS entries — "Answer/solution editing UI in FreeResponseView" and "Remove the dead
`problem` block".)*

Left open deliberately by [problem-answer-key.md](../docs/design/problem-answer-key.md); T1–T6 shipped.

**1. ✅ T7 — FULLY DONE** (the blocked half is unblocked; see 1b).
Shipped 2026-08-20: a `printExpectations.ts` universal row (the written answer key never prints on a
student worksheet, with its non-vacuity pair named in `print-answer-key.e2e.ts`), and an a11y row
that scans the **post-check** worksheet — a state this lane had never scanned at all, and which is
where the answer-key slice's new solution-disclosure DOM lives. Both verified in a real browser.

**1b. ✅ RESOLVED 2026-08-20 — the viewer renders no problem number for any block type.**
*(Kept in full because the finding is the useful part; the fix is recorded at the end.)*

*The finding, verified in the dev harness:* `fill_in_blank`, `multiple_choice`, `matching`,
`ordering`, `number_line` and `faded_worked_example` all declare `numbered: 'always'` in the
registry, and **not one of them renders a number** on screen or on paper. `ViewerContainer`'s block
slot emits `data-block-id/-type/-category/-family/-align` and nothing about numbering; no CSS
counter exists; `pageLabel()` has no consumer outside the schema's own tests.

*How it happened:* the surface that rendered numbering was the renderer's `isNumberedBlock`, which
wrote "Problem N" into published HTML. It died with `packages/renderer` at **S9 Drop 4**, and the
viewer — now the only student surface — never inherited the job. The registry declaration and its
guard test survived the deletion, so the contract still *looks* honoured.

*Why it matters more now:* ruling E7 (answer-key slice) made `short_answer` and `essay` numbered on
the stated premise that "numbers render on screen and on paper from the one existing numbering
walk". That premise is false for this surface. Paper-first workflows are the reason the slice
exists — a printed worksheet whose questions have no numbers cannot be marked against a key, and
the scan-grading arc's paper→block mapping has nothing to key on.

**✅ BUILT — [viewer-numbering.md](../docs/design/viewer-numbering.md), eng-reviewed (D2–D10) and
DX-reviewed, shipped as V1–V6 + V9 on 2026-08-20.** A pure `buildNumbering` walk producing an
id-keyed map, rendered by the SHARED block wrapper so the grid is declared once and every numbered
type inherits it — including types that do not exist yet. All three label modes honoured, sub-part
lettering back, the number announced once from a labelled group.

**The part that matters most is the guard.** `numbering-output.test.tsx` binds `numbered:'always'`
to RENDERED OUTPUT instead of to another declaration. Proven against the original bug: with the
render path removed, `registry.test.ts` reports 43 passed — green, exactly as it was for four
months — while the new guard reports 3 failed, naming all eight types.

**The generalisable lesson, recorded because it outlives this item:** when a package is deleted, its
surviving DECLARATIONS need a consumer audit. A guard comparing two declarations outlives the
implementation that made them true, and is then worse than no guard, because it reads as coverage.

**Still owed — V7:** regenerate the 22 Linux print baselines (~10 change) via `workflow_dispatch`
and commit the artifact. CI's print-gates job is red until it lands, and that red is EXPECTED.

*What the work is (its own slice, not a sweep):* give the viewer a numbering pass over the served
document — sequence walk, the three `label` modes (`number` / `custom` / `none`, already in the
schema), the on-screen and print renderings, and the a11y association between the number and its
question. **Then** the two rules T7 could not declare become declarable: a `printExpectations.ts`
row for the number on paper, and the a11y check that it is announced with the question rather than
read as loose text. Do it for every numbered type at once — a numbering surface that serves two
block types is worse than none, because the sheet's numbers would then skip.

*Cross-reference:* the note at the top of `printExpectations.ts`'s universal block records the same
finding where the future implementer will be standing.

**2. A full answer/solution EDITING UI in the editor (ruling E10 deferred it).** What ships today is
read-only display in `FreeResponseView` — a collapsed, teacher-only panel showing whatever the
importer brought in. The authoring surface is the .md file plus the batch importer's
re-import-updates flow. Build this only when a teacher actually needs to edit a key without touching
the file; the round-trip it would have to preserve is already pinned (`serialize.test.ts`).

**3. Remove the `problem` block type (ruling E1).** It carries a tombstone comment
([packages/schema/src/blocks/problem.ts](../packages/schema/src/blocks/problem.ts)) and nothing but the
schema and the viewer's read-only `Problem.tsx` still touches it. Removal is a **migration**
question, not a deletion — documents in `activity_versions` may contain one and the schema is what
must keep reading them. **Policy P5 applies: the removal audits every comment that cites `problem`**
(a claims-grep), because several files explain their own behaviour by contrast with it.

## ✅ RESOLVED 2026-08-18 — the `sw` lane fails while the local Supabase stack is running (recorded 2026-08-14)

**Fixed in `cc24700`.** The two offline-reopen rows in `e2e/sw/service-worker.e2e.ts` now pass
with `supabase start` UP; proven both directions (73/73 across the four CI lanes with the stack
running, and on clean `main` moving only the port turned the same two rows green).

**⚠ THE RECORDED MECHANISM WAS WRONG, and the entry said so — which is the lesson.** This entry
hypothesised *contention*: "the rows kill a disposable preview server and race a service-worker
fetch, and the Docker VM makes that timing much worse — but that was not proven, so treat the
mechanism as a hypothesis." Honest, and correctly hedged. **But the RULING it carried —
"a local environment interaction, not a product defect... recorded, not fixed" — rested on that
unproven hypothesis anyway, and stood for four days.**

**The real mechanism, tool-proven:** the stub lanes and the integration lane shared one address,
`127.0.0.1:54321`, that they needed to mean OPPOSITE things — the stub lanes need it
**unreachable** (their offline rows are built on a real connection refusal), the integration lane
needs the **real stack** there. With a stack up, Kong answered with a genuine
`401 {"error":"Expected 3 parts in JWT; got 1"}` (the harness's fake `access_token` is
deliberately not a JWT), `readClient` mapped 401 → `unauthenticated`, and the page showed "Please
sign in again" instead of the offline banner. Not timing at all; nothing to do with Docker load.

**So it WAS a defect — in the harness, and fixable.** Stub lanes moved to `127.0.0.1:54399`
(outside the CLI's whole default range, so the origin is dead by construction), one home per
origin with everything else importing it, a preflight that fails with a named fix, and
`scripts/tests/e2e-origins.test.mjs` pinning the constant ↔ `playwright.config.ts` ↔ `ci.yml`
three-way agreement. Full story: `packages/app/e2e/helpers/e2eOrigins.ts`.

**The advice this entry used to give is now obsolete** — you no longer need `supabase stop` before
a plain sweep. Both lanes run with the stack up.

**Two things to carry forward:**
1. **A hypothesis flagged as unproven should not carry a ruling.** "Treat the mechanism as a
   hypothesis" and "not a product defect, record don't fix" cannot both be honest in one entry —
   the second is a conclusion the first says you have not earned.
2. **A lane that passes because of what is ABSENT from the machine is not passing, it is
   unobserved.** CI was green on these rows only because CI has no local stack.

**Related trap, STILL LIVE and unrelated to the above:** heavy background load (a game client at
~80 % CPU, plus Docker) turned a 40-second four-lane run into 14.5 minutes and failed five
`failure-matrix` rows that are green on a quiet machine — including rows nobody had touched.
**Local e2e timing results are not trustworthy under load; CI is the arbiter.** Check `uptime`
before believing a local e2e failure.

## ✅ NOT A GAP — viewer data plots in dark mode (raised and DISPROVED 2026-08-18)

**Recorded so nobody re-finds it.** A drift-audit pass claimed the viewer renders data plots
with light structural colors in dark mode, reasoning that `--gk-board-axis/label/ink` are
defined only in `packages/app/src/editor/editor.css` while the viewer imports
`renderDataPlotSvg`. **The claim was wrong, and the design is correct.** Disproved in a real
browser at `/dev/viewer?type=data_plot` with `theme=dark` set BEFORE mount:

| Observed | Value |
|---|---|
| board axis stroke | `#94a3b8` — the **BOARD_DARK** value, not light `#64748b` |
| board label fill | `#cbd5e1` — the dark value |
| viewer page background | `#020617` |
| `[data-print-svg]` display | **`none`** |

**Two mechanisms, and the audit conflated them:**
1. **On screen, the live board draws** — `detectBoardTheme(container)` reads the computed
   `color-scheme`, which `packages/app/src/index.css` sets at `:root` (`light dark` /
   `light` / `dark`), and `boardColors('dark')` supplies a real dark palette. Nothing to do
   with CSS custom properties. Graphs, number lines and data-plot boards all work this way.
2. **`renderDataPlotSvg` is the PRINT TWIN** (`blocks/printTwin.tsx`), `display: none` on
   screen (`viewer.css:914`), revealed only under `@media print` / `[data-viewer-mode='print']`
   — and print forces `color-scheme: light` (`index.css`, pinned by the "print forces light
   even for a dark-theme user" row in `dark-contrast.e2e.ts`). So the LIGHT fallback hexes are
   the *correct* values on the only viewer surface that renders that SVG: paper.

The editor defines the tokens because the editor shows that same static SVG **on screen** as
the DataPlotView preview — exactly the case `graph-kit-board-dark.md` describes. Two surfaces,
two mechanisms, both right.

**⚠ The trap that produced the false finding, worth knowing before touching this:** grepping
"viewer imports renderDataPlotSvg" + "viewer does not define the tokens" looks conclusive and
is not. **Check whether the element is visible on the surface you are reasoning about.** The
`data-plot-svg.ts` header comment actively misled here — it still described *published pages*
(dead since S9) as the surface that leaves the tokens undefined; corrected 2026-08-18 to name
the viewer's print path instead.

**One thing genuinely NOT verified** (small, teacher-only): the teacher print ROUTE renders the
twin on screen via `[data-viewer-mode='print']`. Whether that route forces a light surface on
screen for a dark-theme teacher was not tested — only `@media print` was. If someone touches
the print route, check it; it is a preview-fidelity question, not a student-facing one.

## ⚰ MOOT at S9 (struck 2026-08-13) — Anonymous assignment-link validation at page load

**Why struck:** this entry proposed a new anonymous endpoint so PUBLISHED PAGES
could preflight `?a=` assignment links — the entire world it serves (published
static pages, the anonymous wire, get-feedback as the precedent to copy) is
demolished by the S9 cutover (plan: docs/design/s9-cutover.md, Drops 3/4;
rulings D-5/D-6). Students reach activities through the signed-in viewer at
`/a/:id`; there are no anonymous assignment links left to validate. Kept (not
deleted) because the September-observation trigger below names Kia/Felice
classes — if a *viewer-era* dead-link problem ever appears, it is a NEW design
against `class_activities`, not this endpoint. Original entry follows for the
record:

**What:** A tiny anonymous endpoint (get-feedback's `--no-verify-jwt` pattern, or a new
action on it) that a published page calls at bootstrap when `?a=` is present, so a dead
assignment link surfaces BEFORE the student starts working, not at submit.

**Why:** The scoping train's ruling D14 (2026-07-24) made token death non-destructive —
on 401 the work is preserved in the pending blob and retries with a fresh link — so the
remaining harm is only "student learns late." That downgraded the preflight check from
requirement to polish, and it was deferred because it adds a real anonymous surface
(deploy flag, CORS, enumeration thinking — tokens are ~72-bit so enumeration is cold, but
it's still a new no-JWT function to maintain).

**Trigger:** the September observation (Kia/Felice classes) shows students actually
hitting dead links.

**Pros:** dead link discovered in second 1, not minute 40. **Cons:** one more anonymous
Edge Function surface to secure and redeploy correctly (`--no-verify-jwt` footgun applies).

**Where to start:** `supabase/functions/get-feedback` (the anonymous-endpoint precedent);
the runtime bootstrap in `packages/renderer/src/runtime/init.ts` for the call site.

**Context:** surfaced by the outside-voice pass of /plan-eng-review on 2026-07-24
(finding OV-4, option B content, deferred by ruling D14/D19).

## ✅ RESOLVED 2026-08-14 (S9 Drop 5, D-9): offline reopen PROVEN — and the worker WAS broken

**The "Where to start" hunch below was right, twice over.** The server-stop
harness (an in-test child-process preview server killed mid-test —
`e2e/helpers/disposablePreview.ts`) reproduced the failure against a genuinely
dead server, and the diagnosis found a REAL product bug: static hosts send
`Vary: Origin` on assets (vite preview does; CDNs can) and `Cache.match`
HONORS Vary — parse-time `<script type=module>`/`<link>` requests carry a
different Origin-header shape than the stored key, MISS the cache, and hit
the dead network. That was the whole "fetch() 200s while parse-time dies"
mystery: page-script fetch happens to match the stored shape. Fix:
`matchOptions: { ignoreVary: true }` on the CacheFirst route (the assets are
content-hashed — the hash IS the identity), proven red→green. Two more
harness findings, both encoded in the un-parked rows' comments: a page that
ever carried `page.route` handlers blocks the worker from serving a
NAVIGATION even after `unrouteAll` (the reopen runs in a FRESH page — which
is also the honest student story), and a `fill()` racing a navigation loses
the debounced buffer write (the kill now waits until the buffer provably
holds the work). Both rows green 5/5 solo + 3/3 full-lane. The un-parked
rows in `sw/service-worker.e2e.ts` are the living record; the original
parking note survives in git history. Original entry kept below for the
reasoning trail.

**What (original):** Get the two parked rows in `packages/app/e2e/sw/service-worker.e2e.ts`
(`offline reopen`, currently `test.fixme`) running green, or establish that the
worker genuinely cannot serve a navigation offline and fix the worker.

**Why:** Offline reopen is ruling TV2-A's user-visible promise — a student who
opened an activity in class can open it again at home with no signal. Everything
around it is verified: the worker installs, claims the page, and handles both the
navigation and subresources online (`workerStart` non-zero for the entry chunk),
the precache holds index.html, assets land in `activity-viewer:cache:shell`, and
V6's per-user document cache holds the content. The promise itself is the one
part still unproven.

**What was already ruled out:** Playwright request routing (fails identically
with no interception at all), and the runtime route not matching (it matches
online). Under `context.setOffline(true)` the navigation returns 200 and the page
stays controlled, but parse-time subresource requests die with `net::ERR_FAILED`
while a `fetch()` for the same URL from page script resolves 200 moments later.
Aborting every route instead of emulating offline behaves the same.

**Where to start:** try stopping the preview server instead of emulating offline
(a real unreachable origin rather than an emulated one) — the emulation is the
prime suspect. If that reproduces the failure, the worker is at fault and
`packages/app/vite.config.ts`'s runtimeCaching is where to look; if it passes,
the harness needs the server-stop approach and the rows can be un-parked.

**Depends on:** nothing. Should land **before S9 cutover**, which is when
students actually meet this path.

**Context:** surfaced by /plan-eng-review's S6 build, V9 (2026-08-02).

## Archived from STATE 2026-08-23 — the check-prune slice (built and running)

### the check-prune slice (0035/0036) is BUILT and RUNNING

**Plan + rulings: [check-retention-and-rollup.md](design/check-retention-and-rollup.md); the ARMING checklist in [TODOS.md](../TODOS.md) is the only thing holding the prune back — read it, not a summary.** Three things before touching it: `section_checks_latest` IS the definition of "current attempt" (the prune deletes only its complement); G12/clause 2 means a graded check is never a candidate; and verify-0035 §A's `rolled_through_never_written` row is DESIGNED to go red when arming lands — flip it there, don't delete it. *(Build narrative archived to [HISTORY.md](HISTORY.md).)*


Archived completed-work narratives, moved out of STATE.md to keep it readable. Newest first. These are session logs — durable reasoning lives in docs/DECISIONS.md; current status in STATE.md.

---



## Archived from STATE.md 2026-08-20 (the viewer-numbering session)

Complete when archived; moved out to hold STATE.md at its ~150-line budget.

### Prior focus — the ```meta fence carries SETTINGS (the builder's briefing)

**Trigger: the author is pre-authoring the whole catalogue as markdown in a separate folder, with an AI.** That makes the import prompt the builder's entire vocabulary — anything not importable is a per-activity drawer visit across ~150 activities. Two gaps closed 2026-08-19:

1. **`title:`** — without it every import landed as "Untitled activity". One manual rename per activity was the single largest mechanical cost of the workflow. Never-clobber with the placeholder as the unset test.
2. **Five settings keys** — `type` (worksheet/exit_ticket/warm_up/review), `submission` (single/locked/free), `revision` (free/locked), `feedback` (immediate/on_check), `calculator` (off/scientific/graphing). Each is a decision the builder is already making implicitly while writing; each one unimported was a drawer visit. Enum values fold spaces/hyphens and ignore case, so "Exit Ticket" reaches `exit_ticket`.

**The fence now carries 10 keys and one rule: never-clobber (D16).** "Unset" is per-field — the create-time placeholder for title, the SCHEMA DEFAULT for course and the four settings, absent for unit, null for role, undefined for calculator. Tags still union. Anything skipped is reported under the editor header.

**Deliberately still editor-only, and why:** print layout + typography (nested, and you can't yet tell whether the defaults are wrong); the calculator's detailed restrictions (trig/logs/regression/expression caps — `calculator: graphing` covers the real case). **Deliberately REFUSED:** `skills` (inert by Bank ruling A4 — STATE warns against a piecemeal surface) and `gradingMode` (inert in Phase 1; importing it would let the builder write something the platform ignores, which is worse than not offering it).


## Archived from STATE.md 2026-08-20 (the answer-key slice's session)

Both narratives below were complete when they were archived; they moved out of STATE.md to keep it
at its ~150-line budget. Their durable rules live in the files they name.

### Prior focus — the Activities list surface, T1–T4 BUILT

**[activities-list-surface.md](design/activities-list-surface.md) — design-reviewed 2026-08-18 (D3–D11), built 2026-08-19.** The list is now the teacher's **curriculum outline**: natural-sorted unit groups with counts, a recently-edited strip, search + `/`, a drafts chip, flat separated rows (cards deleted), hidden-empty-groups under filters, and scroll restoration. New modules: `lib/activityGrouping.ts`, `lib/useScrollMemory.ts`.

**Three things a future session needs from this build:**
1. **⚠ THE OUTLINE READS DRAFT-FIRST, and this is not optional.** `activities.unit` is publish-truth (taxonomy R1), so grouping on the column alone files every *unpublished* draft under "No unit" — breaking the outline for the bulk-authoring sprint it exists to serve. The list selects BOTH the column and `draft_content->meta->>unit` (a PostgREST json path, extracted server-side so 150 rows never ship 150 documents) and prefers the draft, mirroring the editor's own draft > published load priority. **The column keeps its single writer; R1 is untouched.** See the header comment in `lib/activityGrouping.ts`.
2. **supabase-js cannot type a json-path select.** Its row types come from PARSING the select string, and the parser doesn't understand `->`, so it degrades the row to `GenericStringError[]`. The `as unknown as ActivityRow[]` in the list query is load-bearing, not laziness — the runtime shape was verified against the live API before the cast was written.
3. **`<ScrollRestoration>` is unavailable here** — it needs a data router, and this app mounts `<BrowserRouter>` + `<Routes>`. `useScrollMemory` is the scoped equivalent; its `ready` gate is the working part (restoring before rows render clamps to 0).

**Still open from the review:** T5 (mobile ⋯ row menu, 44px targets) and T6 (state-coverage tests incl. the skeleton-selector pin) are P2, in the doc's §7.

### Prior focus — activity taxonomy, BOTH DROPS SHIPPED

**[activity-taxonomy.md](design/activity-taxonomy.md) — RULED by full eng review 2026-08-18 (R1–R8, D1–D12, outside voice), then built the same day.** This closes [free-activity-catalog.md](design/free-activity-catalog.md) **decision #6**, the last open catalog decision, ahead of the author's large activity catalogue — the corpus is empty (3 throwaway rows), so this was the last free moment to choose.

**The reframing that drove it:** the question was never "add a tags field." **Six classification fields already existed across two storage layers and only one had a UI** — `course`/`unit` (columns AND `ActivityMeta`, zero UI), `meta.skills`, `block.skills` on **8 question block types**, `meta.activityType` (the only one with a control), and the proposed `tags`. Shipping tags without ruling that set would have made a seventh orphan.

**Four things a future session needs from this slice:**
1. **Provenance is split ON PURPOSE, and it is the thing not to "simplify."** `course`/`unit` are **publish-truth** — stamped server-side inside `publish_activity` from the frozen snapshot, because the catalog lists *published* activities and the viewer renders `doc.meta.course` from that same snapshot. `tags`/`pedagogical_role` are **row-native and live**, like `visibility` — editing them needs no republish. **One writer per column.** Autosave writes the row-native pair; it must never write course/unit.
2. **`activityType` (document, presentation format) and `pedagogical_role` (row, Bank trust layer) are DISTINCT axes** — both vocabularies contain "review", and the distinct names are the whole collision fix. verify-0037 §A has a `no_activity_type_column` row that goes red if the collision ever ships.
3. **The autosave fingerprint is now a tested contract.** `lib/activityChangeKey.ts` exists because the review caught `tags` being saved but absent from `changeKey` — which would have made a tags-only edit *silently never persist*. The rule, with a test per field: **everything `save()` writes must be an input to the key.**
4. **`skills` stays inert by inheritance, not by re-decision** (Activity Bank ruling A4 — no trigger has fired). The guardrail this slice adds: tags are row-level discovery vocabulary; skills, when triggered, get their own tables keyed by block; **never merge them**, and role words belong in `pedagogical_role`, not tags.

**✅ Drop 2 SHIPPED — the ```meta fence.** `course` / `unit` / `tags` / `role` as plain `key: value` lines, parsed in the same PRE-PASS as ```definitions (so the fence works wherever the author puts it) and routed through the SAME `normalizeTags` the chip input uses. The arc is now complete: a pasted activity arrives filed, with no manual drawer pass.

**Two things about Drop 2 a future session needs:**
1. **The merge rule is NEVER-CLOBBER (ruling D16) and the tests exist because it is tempting to "simplify."** A key applies only where the activity has no value yet (unset unit, null role, course still the default); **tags union**, since adding a tag can't destroy one. Anything skipped surfaces as a note under the header, so a paste is never silently overruled OR silently ignored. Why it matters: an AI writing to this format emits a meta fence on EVERY reply, including when you are only appending one section to a finished activity — overwrite-always would silently rename that activity's course. The rule lives in `lib/applyImportedMeta.ts`, not in the editor callback, so it stays testable.
2. **The fence is the PUREST side channel in the importer** — no body blocks, no panel blocks, and (unlike ```definitions) no mark content either. `importFormatRegistry.ts` gained a `meta?: boolean` flag for this fourth kind, and the guard probes `ImportResult.meta` instead of the document. The registry is what forced the prompt + doc to be updated in the same commit; **it also caught that the doc EMBEDS the prompt verbatim** — regenerate that block from the constant, and never with JS `String.replace` (`$$` in a replacement string inserts a literal `$`, which silently halved every display-math delimiter on the first attempt).


## 2026-08-16 — the live admission proof a session cannot make, archived from STATE at the 2026-08-18 drift audit

*(The author drove the join-code half of the live admission flow end to end in a real
browser with a second Google account. STATE keeps the one-paragraph result and the list of
what it does NOT cover, because both still gate what a session may claim; this is the full
record.)*

**✅ THE ONE PROOF NO SESSION CAN MAKE — COLLECTED 2026-08-16 (author, real browser, second Google account).** The join-code half of the live admission flow has now been driven end to end by a human: a pre-existing teacher account used class `7NE9M2` (created 2026-08-14 — no class was made that day), and a second, distinct Google account joined it as a student. **Tool-read confirmation, not a claim-read:** `users` went 3 teachers / **0 students → 3 teachers / 1 student** (row created `2026-08-16 00:28:27+00`), `7NE9M2` shows **1 active member**, and **no `pending` rows remain** (consistent with promotion completing — `pending` is transient). The class's `expected_domain` is **null** and no `student_domain` row exists, so that account matched **no** fast path. That discharges all three items this block used to name: **the OAuth round trip** (the dashboard redirect allowlist covers the flow), **the trigger admitting a stranger**, and **`retryRole` after promotion**.

**What the collected proof does NOT cover — read this before citing it:**
- **Gate 4 is untouched.** What ran was `redeem_join_code`. The **`student_domain` fast path has still never executed live** — no seed, no exercise. It stays deliberately last (see its own item below).
- **`claim_teacher` has never promoted anyone live.** All 3 teacher rows predate the admission slice (newest 2026-07-29), so the "I'm a teacher" self-serve door — the one D24 is actually about — is still unexercised by a stranger.
- **✅ Confirmed by the author on the same run:** the brief neutral gate card DID appear between "Joining class…" and "You're in ✓", and read as normal loading rather than an error. Expected and correct — `retryRole()` sets `roleStatus='loading'` in the same batch as the success state. The question this closes is not "does it render" but "does a real person misread it as a failure"; they did not. Leave the sequence alone.

*(Repro, if it is ever needed again: `/` → type `7NE9M2` → Continue with Google → expect "You're in ✓" then Algebra 1 on Home.)* Proven around it beforehand, and still valid: verify-0033 10/10, the integration lane through the real trigger, RTL, and the pre-auth half against the LIVE meta endpoint in a real browser (bad code → the DR-6 warning; `7NE9M2` → "Algebra 1" in the title slot).

---

## The components-as-data arc — its framing paragraphs, archived from STATE at the 2026-08-18 drift audit

*(The arc is complete; these two paragraphs were STATE's standing summary of it. The live
residue — the timing-calibration rule and the suite counts — stayed in STATE.)*

**THE ACTIVE ARC (RULED 2026-07-28; eng + design reviews CLEARED).** Full re-architecture of the student path: live-API viewer SPA + student accounts (district Google SSO) + React component per block (single registry) + server-authoritative grading (answers never reach clients) + hard cutover. **Sequencing (author's explicit call): rewrite first; the August Algebra I release is deliberately delayed.** **Scope amendment (2026-07-28): "there are no old pages to maintain"** — live R2 pages are the author's own tests, so S9 DELETES the anonymous identity/wire machinery instead of preserving it. **Hosting (2026-07-31): Supabase-only backend; the SPA stays on Cloudflare Pages as a deliberately swappable static host.** All rulings: `~/.gstack/projects/ZanReed-activity-platform/user-main-design-20260728-components-as-data.md`; reasoning in [DECISIONS.md](DECISIONS.md).

**Slice ledger + the C1–C15 cutover gates are ARCHIVED in [HISTORY.md](HISTORY.md)** — S0 through S9 plus the Admission and Teacher-grading slices are all closed, and the final gate sweep ran 2026-08-15 against shipped reality (14 closed, 1 standing, gate 4 deliberately deferred to the first classroom). Nothing in that table is a live decision anymore.

---

## 2026-08-17 — the 0036 / arming-arc session close, archived from STATE at the 2026-08-18 drift audit

*(Moved verbatim from STATE.md's "Last updated" block. Its live residue — the rollup's
ruled design, verify-0035's designed P5 flip, and the arming checklist — already lives in
STATE's check-prune section and the TODOS arming-arc entry; this is the narrative only.)*

*(Prior entry, 2026-08-17 — 0036 applied live, 147/0, pushed, CI-green at 31999243137.)* **The months-parked pruning/rollup entry went from parked to fully built in one day, across two arcs and two eng reviews.** Morning: re-derivation (P10) → plan → review → **the outside voice overturned the ratified frame** ("build the rollup now" fell to "prune disarmed now, rollup at arming") → 0035 shipped and applied. Evening: the author pulled the arming arc forward, and Part II went plan → review → build → 0036.

**The Part II review caught its OWN new ruling — the pattern worth keeping.** The eng pass ruled a zone-change self-heal (a rolled day's key is frozen, so changing zones double-counts boundary hours). The outside voice then found that the self-heal's rebuild recomputes from RAW rows, which the armed prune deletes: an unclamped rebuild would silently collapse months of `*_all` history. Fix: every recompute path is horizon-clamped to days the prune guarantees raw-complete, older days freeze under their recorded zone, and a deep rebuild is honored with a warning. **Two reviews, two same-day rulings overturned by the outside voice** — it keeps paying for itself.

**Four defects the matrix caught before 0036 could apply, and only one was in the test.** (1) A live bug: the roll passed a bare `array_agg` to a helper where NULL means "all versions", so a quiet night silently recomputed every version in the database — **and that accidental recompute was masking the very drift the reconciliation row exists to observe**. (2) A compile error: `v_versions` already names 0026's census count in the same function. (3+4) Two of my own assertions were wrong rather than the code (`correct_all` arithmetic; a global ledger sum compared against a fixture P2 had deliberately polluted) — the reconciliation row was rewritten to assert a DELTA against a baseline, which is also the honest post-arming reading.

**The P5 flips landed where the retired guards said they would.** verify-0035's `rolled_through_never_written` became a scoping assertion, and its §I **inverted**: the fixture is rolled before the prune, so `*_all` is UNCHANGED across it. That delta of zero, asserted exactly where the honest loss used to be, is the arc's promise made checkable.

**What a future session needs from this arc:** (1) the rollup's design is fully ruled and recorded (plan §5 + the TODOS arming-arc entry) — inherit, don't re-derive; among the rulings is a per-teacher timezone because **the platform now spans the US and New Zealand** (author's own answer — a fact no doc previously recorded). (2) verify-0035 §A's `rolled_through_never_written` row is designed to go red when the arming arc lands — flip it there (P5). (3) The review found two pre-existing drift errors in retention-policy.md (deletion order citing dropped `grades`; stale version header) — both fixed at draft-5. (4) The build's one new mechanical lesson: two ledger rows written in one transaction tie on `ran_at` (transaction-constant `now()` — 0034's graded_at lesson, third sighting), so the watermark read orders by `id desc`.

---

## 2026-08-16 (late) — teacher-grading session close, archived from STATE at the 0035 session

*(Moved verbatim from STATE.md's "Last updated" block when the 0035 slice replaced it.)*

**The reviews changed the architecture, which is the argument for running them before building.** The eng outside voice's 14 findings produced four rulings that are now load-bearing code: writes gate on `can_edit_activity` (immune to the recorded Activity-Bank read-widening landmine), maxPoints is denormalized server-side so the student read never opens the raw document, `graded_by` is SET NULL rather than RESTRICT, and the pruning follow-on inherited an explicit "never delete a graded check row" constraint. The design outside voice then **overturned an eng layout call** — version headers were the wrong level-1 for a grading queue — and its two critical findings (a released grade must SAY it is live-edited; release needed a student-perceivable signal) both shipped.

**Four defects the tests caught before shipping, each a different class, and the reason to keep writing the matrix first:**
1. **Dependency order** — dropping `can_grade_submission` before `grades` fails; the table's policies depend on it (SQLSTATE 2BP01).
2. **A live cron that would have died at its next fire, not at migration time** — `purge_soft_deleted` cites `grades`. Rewritten without the blocker, which is a semantic change (SET NULL supersedes the RESTRICT that required it), not a port.
3. **Nondeterminism in the staleness winner** — verify-0034 §D failed on the identical-text row, the one the whole G2 ruling exists for. `graded_at` defaults to `now()`, the TRANSACTION timestamp, so two grades written together tie and the `id desc` tiebreaker compared random uuids. Both functions now break ties on attempt_number.
4. **Vacuous coverage, caught in the act** — the three new integration rows SKIPPED on first run because the lane's fixture had no written-answer block. Fixed the fixture, not the assertion.

**Two operational facts** (both since promoted into STATE's standing notes): local verify reds are seeded-data preconditions whose exact pair depends on local data state, and a push can silently not land — `git ls-remote origin refs/heads/main` is the only check that settles it.

*(Prior entry:)* **The admission side quest closed by finding what the slice had missed** — R5-DR's ruled PRE-AUTH fork existed only as its post-auth safety net, while `Home.tsx` carried a comment asserting the fork routed users. Shipped as T7 with the P5 flip on the e2e row that pinned the replaced heading. The counsel packet states the draft-2 → draft-3 delta and asks nine questions; writing it caught `data-map.md` claiming migrations 0001–0027 while documenting 0033's columns.

## 2026-08-14 — the integration lane's first run: the database could not be rebuilt

Drop 5's author half finally ran (Docker Desktop installed on the previously Docker-less machine), and the lane found **three real defects on its first honest run** — including one that had made the repo's migration chain unreplayable for months without leaving a trace on live.

**1. The chain aborted at 0009.** `revoke execute on function rls_auto_enable()` — a function 0009's own comment documents as *"Created via the dashboard, not by a migration — recorded here for provenance."* It is not provenance; it is an executable dependency on a dashboard-only object. Live has the function, so 0009 applied cleanly long ago and the defect was **invisible from production**. A fresh replay halted there, which meant: no environment could be built from migrations, disaster recovery from migrations was broken, and the integration lane could never have passed on **any** machine, because its preflight runs `supabase db reset` on every run. Docker was never the only thing in the way.

The lesson is sharper than the bug. DECISIONS.md had recorded the provenance explicitly, *"so the next catalog-vs-repo diff doesn't treat it as a mystery"* — and the note worked perfectly as documentation while doing nothing to prevent the executable break. **Provenance in a comment is not reproducibility.** The fix: 0009's revoke is existence-guarded, and **0031** recreates the function + `ensure_rls` event trigger, written so live is a strict no-op (creates only when ABSENT; deliberately not `create or replace`, so live's working definition is never overwritten by the reconstruction). ⚠ The body IS a reconstruction — nothing in the repo ever recorded the original — and the file carries the query to diff it against live.

**2. The migrations never granted the client roles at all.** Every table created before 0028 received its anon/authenticated/service_role DML from **Supabase's hosted platform defaults**, never from a migration. The local CLI stack (2.109.0) does not reproduce them — its `public` default ACL is `postgres=arwdDxtm | service_role=Dxtm`, client roles absent entirely. Result on a rebuilt database: **10 of 11 policy-bearing tables had RLS policies that could never be satisfied**, which is precisely the dependency 0028's own header states — a policy can only permit what a grant already allows.

**0032** encodes them, **read off live** (`supabase db query --linked`) rather than reasoned about; the rebuilt grant matrix now diffs **IDENTICAL** to live. It deliberately reproduces live's full breadth rather than a narrower "safer" set, and the reasoning is worth keeping: **a local database stricter than production MASKS RLS defects.** A policy hole would be invisible locally (the missing grant refuses first) and open in production — a test environment stricter than production manufactures false confidence about exactly the layer that separates student data. Fidelity is the security property. The seven zero-policy tables and `classes`' 0027 narrowing (no table-level INSERT/UPDATE; column-level UPDATE(name) only) are preserved exactly.

**3. Three of the lane's own assertions were stubs.** UI copy retyped from imagination into a lane that had never executed, so nothing could contradict it: the teacher link is `My activities`, not `Activities`; the join-success copy is `&apos;` (U+0027) while the assertion used a curly U+2019 — two strings that can never match and look identical in a diff; and seeding went through PostgREST as `service_role`, which holds no DML on `student_domain`/`allowlist` locally. Seeding now runs as `postgres` via the CLI, matching the path 0013 documents (*"the author seeds rows in the SQL editor"*), which also removes any dependence on grant shape — **not** by granting service_role DML, since those two tables are the admission boundary 0027/0028 hardened and widening a production grant to serve a test is the wrong direction. Per the same day's tab-lock lesson, all three were audited and fixed together rather than one per run.

**Correction recorded the same day:** the claim "the lane's seeding was never viable on any machine" was too strong. Live *does* hold `service_role=FULL` on both tables, so the original PostgREST path would have worked there — it was a local/live divergence, not a universally broken path.

**Result: 3/3 GREEN**, the lane's first green run — real users through the real `handle_new_auth_user` trigger (including the refused outsider), a real `join_class` via `/join/:code`, real publish + share, and one genuine `check-activity` round trip. Plain sweep still excludes it (304 tests, 0 integration).

**Two environment traps found while verifying, both in TODOS:** the `sw` lane's offline-reopen rows fail while the local Supabase stack is running (stop it before a plain sweep), and heavy background load — a game client at ~80% CPU plus Docker — turned a 40-second four-lane run into 14.5 minutes and failed five `failure-matrix` rows that are green on a quiet machine, including rows nobody had touched. **Local e2e timing is not trustworthy under load; CI is the arbiter.**

---

## 2026-08-14 — the S9 cutover arc: all five drops, repo-side (archived from STATE 2026-08-14)

The whole arc landed in one day. Drop order was the eng review's (OV-3), not the plan's original: **1 publish-rewrite → 3 demolition → 4 renderer-death → 2 content-surface → 5 proof-lanes**. Author stations ran alongside; Drops 1 and 3 closed end to end the same day.

**Drop 1 — publish rewrite (T1).** Publish became a direct `publish_activity` RPC from `usePublish`, no Edge Function: the autosave flush ABORTS publish on failure (`useAutosave.flush` now reports success honestly, OV-2), `ActivityDocument.safeParse` runs pre-publish on the exact persisted payload via the editor's `lastPersistedDraft` mirror (E-1), PostgREST raises map to teacher copy (`mapPublishRpcError`), and `PublishStatus` (extracted to `components/PublishStatus.tsx`) builds the share link as the viewer URL. Deleted: `VITE_PUBLISHED_URL_BASE` (+ example env + vite-env typing), `publishedUrl()`, the unconsumed `versioned_url`, `deploy:publish` (OV-DX-2). Tests: 12 usePublish unit rows, 4 PublishStatus RTL, 3 e2e rows. **No census write anywhere in the new path** (the S7 amendment holds by construction). **Station: pushed (CI run 31765685636 green), HEAD recorded `27a4a08dd7b58aa460f5c13d9d360d85f0ec13df`, `publish-activity` DELETED from the platform.** Two things surfaced at the station and were fixed rather than noted: `config.toml` still carried a `publish-activity` flag entry (a deploy-all resurrection path the script deletion didn't close), and the "Baseline facts" version numbers were all one low with a "verified live" stamp they hadn't earned.

> **Correction kept for the record (P11):** STATE long read "verified live 2026-08-07 … through 0026; ingest v42 / get-feedback v4 / get-activity v9 / check-activity v6". Every version was **exactly one low**, and `ingest-submission` proves those numbers were never live-read as claimed: its `updated_at` was still 2026-07-29, so a function nobody redeployed cannot have gained a version. Three of the four stale numbers match the `entrypoint_path` suffix `list_edge_functions` also returns (`…_42`, `…_9`, `…_6`) — the likely misread, a plausible-looking field one line from the right one. **The flags, which are the part that decides whether a student reaches their first screen, were correct throughout** — the risk was a false "verified live" stamp, not a live misconfiguration.

**Drop 3 — demolition (T3+T4), hard-gated on zero-traffic evidence.** Migration **0029**: counted wipe (P7), `ingest_submission` RPC dropped, `submissions.student_id` branch demolished (column + FK + both partial indexes, CHECK back to 2 branches) — **plus a P10 find the plan missed: `purge_soft_deleted` (live, cron-scheduled nightly) read `submissions.student_id` in two guards and is re-created without them in 0029; unhandled, the nightly purge would have died at its first post-apply fire.** The whole migration was rehearsed against the live DB in a rolled-back transaction: end to end, real 17-row wipe, a live run of the recreated purge, 11/11 verify assertions green, world confirmed untouched. **Phase 2.6 manual grading RETIRED (OV-5):** Submissions route + grading.tsx + lib/submissions + lib/grades + 3 test files deleted; entry links removed (no dead links); README's add-a-block-type ★ step tombstoned; StudentViewer's dormant feedbackUrl tombstoned. **Compliance:** the ip_hash row CLOSED by data removal, data-map updated, the GAP-3 pin flipped to guard the closure disclosure (P11).

> **📌 OV-10 zero-traffic evidence (captured 2026-08-14 at Drop 3 start — the durable record):** (a) newest `submissions` row **2026-07-29 12:34:25 UTC** — nothing in 16 days; 17 rows total (6 with ip_hash, 0 with student_id), `grades` 0 rows, `section_checks` 0 rows. (b) 24-hour unified-log window (`query_logs` over `edge_logs`, grouped by `request.path`): **zero requests to `/functions/v1/ingest-submission` or `/functions/v1/get-feedback`** — the busiest paths were `/auth/v1/callback` and `/auth/v1/authorize` at 8 requests each (Station 0's own probe traffic). Both halves of OV-10's definition met.

> **📌 OV-6 P9 audit:** the status table's 2026-07-13 "live-verified" claim for Phase 2.6 was **FALSE for the student half and provably never true** — `get-feedback` served bodiless 200s from birth. Corrections recorded in the 07-14 headline and the Drop-0 CORS deferral (the predicted sibling instance). **The parked teacher-grading slice must not treat get-feedback as a reference implementation.**

**Station: CLOSED end to end** — CI green (run 31772779555, 4m43s; one student spec passed on retry, the failure-matrix tab-lock row); 0029 applied; `verify:auth --target live` all PASS; wipe confirmed live (submissions 0 / grades 0), `student_id` column gone, `ingest_submission` RPC gone, `purge_soft_deleted` recreated without the doomed guards; **`ingest-submission` + `get-feedback` DELETED**. HEAD recorded `63db47659d7631f04ba9e9da1b6e8f59cc78be04`.

**Drop 4 — renderer death + doc migration (T5).** `packages/renderer` deleted whole (726 tests, the runtime, RUNTIME.md, the A9 bond, the grading-parity file — all self-declared S9 deaths; the corpus survives viewer-side as the standing gate). With it: `bundle-renderer.mjs` + the `bundle:renderer` script + the CI renderer-drift step (2 bundle guards remain), `RUNTIME_SIZE_TARGET/CEILING` + their pins, `_shared/renderer.bundle.js` + `graph-kit-manifest.ts`, and the three deleted functions' source dirs — `supabase/functions/` now holds exactly get-activity + check-activity, matching the platform. **Cache pair REMOVED (D-8/C6):** `purgeStudentCaches` + `sweepForeignCaches` + the signOutEverything call site + the C6 allowlist entry; re-triage kept only `VIEWER_SHELL_CACHE` (live consumer: main.tsx warmAssetCache); the S6-6 purge-ORDER pin updated in place, not deleted. **13-target claims-grep + doc migration done** across CLAUDE.md, README, ROADMAP, corpus.ts, printChecks.ts and STATE.

**Drop 2 — content surface (T6+T7+T8+T16), the last build drop.** Migration **0030**: `class_activities` (PK-deduped, CASCADE-at-purge, RLS SELECT member+teacher, writes ONLY through two audited DEFINER RPCs — share refuses unpublished), `list_class_activities()` (E-6/OV-1: DEFINER one-round-trip student list, server-side filters, `can_read_activity` NOT widened), `get_class_public_meta` (the roster's second anon RPC). Rehearsed live in a rolled-back transaction: the full verify-0030 §B matrix green (4/4 refusals, audit=2 with no phantom rows, dedupe no-op, member-sees / outsider-sees-nothing scope proof, soft-delete filters, normalized+gated meta), residue zero. **T7:** get-activity gains the anonymous `join_code` meta branch — same limiter (ONE window across both anon lookups, P3 liveness row fires it at production values), wire-leak row (class name and NOTHING else), 6 new handler rows (43 total). **T8, from the v2 board verbatim:** the Classes card's "On students' Home" disclosure (DR-1 mirror ordering, DR-3 committed counts, DR-5 confirmed remove + honest undo failure with pause-on-hover/focus + focus handoff, DR-7 muted dead rows, DR-9 picker states incl. distinct none-published / all-added), the editor's post-publish "Add to a class…" hook (DR-8 stays-open multi-period, DR-12 44px + dot+ink success, DR-13 one-class pre-select), the student Home nested list (DR-9d headers always render, per-class empty is THE empty state, ONE un-indented status line with its own selector, whole-row 44px links), and the join gate's ONE composition (DR-4 reserved 2-line title slot — the name replaces text, never structure; DR-6 pre-OAuth definitive-negative warning, silent network fallback). **T16:** the generic sign-in body stops guessing a cause. Entry chunk 174.0/185 KiB gz — the whole student content surface cost 1.0 KiB.

**Station:** 0030 applied live; first `verify:auth --target live` run went 84/1 — verify-0017 §D still said "exactly one anon-reachable function" while its twin (verify-0028 §A) had moved to two with 0030. **The twin-drift class, caught by the check itself** and fixed in `3b69ed5` (both copies now assert the roster BY NAME and cite each other). Not an exposure — the second anon RPC is 0030's design. Re-run: **85 passed / 0 failed across 8 scripts.** `get-activity` deployed to v11, `verify_jwt:false` preserved; the join_code meta branch live-probed correct.

**Drop 5 — proof lanes (T9+T10+T11).** **T9 found a real product bug:** the in-test server-stop harness (`e2e/helpers/disposablePreview.ts` — a preview server killed mid-test) reproduced the parked offline-reopen failure against a genuinely dead server, and the diagnosis showed `Vary: Origin` on cached assets defeating `Cache.match` — **offline reopen had never worked for anyone; TV2-A's promise was broken in the shipped worker.** Fixed (`matchOptions: ignoreVary` — the hash IS the identity), plus two harness lessons encoded in-file (a routed page blocks SW navigations even after unrouteAll → the reopen uses a FRESH page, which is also the honest story; a fill racing navigation loses the debounced buffer → the kill waits for the buffer to provably hold the work). Both rows un-parked, 7/7 ×3. **T10:** the `a11y` lane — four real-browser gap rows + axe per surface; **axe's first catch was real** (callout-note 4.39:1 AA failure → token fix to 6.87:1, and the whole callout family joined the tokens contrast guard). **T11:** the `integration` lane — `supabase db reset` per run, email+password users through the REAL trigger (incl. the refused outsider), real join_class via /join/:code, real publish + 0030 share + list, and one REAL check-activity round trip; gated behind `test:e2e:integration` (never pollutes a plain sweep — verified 302/0), preflight-with-named-fixes PROVEN on a Docker-less machine (D7).

**The a11y lane's first two CI catches, and the lesson underneath them (2026-08-14, post-arc).** The lane went red on its first real CI run and the fix went red again — worth keeping because the second failure was the same mistake as the first.

1. **`aria-prohibited-attr`** on the display-mode graph/chart divs: `aria-label` on a role-less `<div>`. The kit patched `role=img` on only after the lazy chunk mounted, so first paint was invalid. Fixed in `227af90` — display mode sets `role=img` in JSX.
2. **The scan itself was vacuous, twice (P9).** `227af90` also added a "wait for the kit to mount" step so local and CI would scan the same DOM — but **the lazy tier renders nothing at all, markers included, until its chunk resolves**, so the `if (canvases.count() > 0)` guard counted an element that could not exist yet and skipped the wait entirely. Probed at scan time: 0 canvases, 0 math-fields, 0 prompt hosts. Local scanned pre-mount and passed; CI scanned mounted and stayed red. **The fix for a vacuous scan had shipped its own vacuity.** Now derived from the registry's lazy tier + the served fixture (P2), with a guard row asserting every lazy binding declares a mount marker (P11).
3. **`aria-input-field-name` — a real defect the vacuous scan had been hiding.** MathLive gives its keyboard sink `role="textbox"` and no accessible name, so a screen reader announced a student's math answer box as an unlabeled textbox. 0.109.2 offers **no API** for it (`ariaLabel` in its types is for menu items; an `aria-label` on the host does not reach the sink — both verified against the running component). Fixed by naming the shadow node in `mountMathPrompts`; CI is the guard if a MathLive rename breaks it.
4. **`nested-interactive` — carved out, with a self-retiring guard.** MathLive's own structure (focusable host wrapping a focusable sink); not reachable from our code (host `tabindex=-1` does not clear it). Excluded by rule AND element with reason + owner in-file, plus a row asserting the carve-out is **still load-bearing**, so it fails and demands deletion at the next MathLive major rather than outliving its reason.
5. **The tab-lock row's second sighting.** Settling passes through "exactly one tab enabled" more than once (StrictMode remounts both tabs), so snapshotting the winner at the first sample and then filling it raced — on a slow runner the lock had moved and `fill()` sat retrying against a disabled input until timeout, which is exactly the CI log in both failures. Now requires two consecutive agreeing samples. **Not reproduced locally** (8 isolated runs stayed green); the fix is reasoned from the CI log.

Recorded, not fixed (author-ruled): the mounted worksheet puts **Check 76 tab stops in**, ~17 of them canvas handles — all named, so axe is clean; it is a UX question, and TODOS carries the measurement and the design question.

---

## 2026-08-04 → 08-05 — S7 closed + S8 built (archived from STATE 2026-08-07)

**S7 CLOSED and S8 BUILT** (commits `e3fbcf3`, `0e0c888`; both pushed). S7's remaining author steps all landed: 0026 applied and verified live, `get-activity` v8 deployed, the census backfill run (24 versions censused, 110 correctly skipped as unservable `schemaVersion 1`), and a live e2e probe 8/0. **The one thing still open across both slices is observing the cron's first fire** — prediction and query at the top of this file.

**S8 in one line: the entry chunk went 2.86 MB → 592 KB raw (168.1 KiB gz), and CI now guards it.** Students no longer download Tiptap, the image cropper, or any authoring surface. Twelve deterministic size budgets run on every PR, 23 `node --test` cases exercise the budget script's own failure paths (including the vacuity guards, which are unreachable from a healthy build), a throttled perf lane measures `performance.mark('student-interactive:*')` on the production build, and the sw + student e2e lanes finally run in CI — they were local-only, which made "keep them green" an aspiration rather than a gate, and route-splitting is exactly the change that breaks stale-chunk recovery.

**Three things worth carrying forward.** (1) **The eng review's own smoke test was vacuous and the outside voice caught it:** every teacher route sits behind `RequireAuth`, so an unauthenticated route-mount smoke passes on six completely broken chunks. (2) **Measurement can lie confidently** — CDP throttling is not reliably applied through service-worker-mediated fetches, so the lane asserts a fresh context and `workerStart === 0` or the numbers are fiction. (3) **The KaTeX question was a false binary.** Reframed to three options, the winner was *preload-on-math-detect*: fire the fetch when the document is known to contain math rather than when a component mounts. That halved the LaTeX-fallback window (~737 → ~382 ms) for a ~40 ms cost to worksheet-interactive, with no shell growth and no D16 amendment — where eager loading would have cost +45% first load on every math page.

**Five defects were found by running things rather than reasoning about them,** all in test/fixture code: an ambiguous `Loading…` selector that couldn't distinguish a route's own loading state from the Suspense fallback; `.viewer-section` being rendered by the loading skeleton too, so a timing spec could read a mark before the worksheet existed and blame the instrumentation; a periodic fixture filler gzip crushed, so three over-cap cases silently landed under cap; and the student path fetching pwa-register/workbox chunks off the render path. Suite +36 (viewer 1058, app 1035) plus the new 23 script tests and 11 perf specs.

**Prior entry, 2026-08-04 (later session):** **S7 analytics census BUILT.**  **five migrations, all applied and verified: 0021 (display_name privacy), 0022 (purge-job section_checks fix), 0023 (account retention clock), 0024 (audit actor on purge), 0025 (derived student dormancy).** A privacy fix opened the thread; refreshing the compliance pack to match it exposed that the retention machinery underneath had never worked — the nightly purge would have died once checks aged in, it deleted `public.users` while leaving the Google identity behind, and no account could be purged at all. All three are fixed, and account deletion now demonstrably completes end to end (proven against the live DB in rolled-back transactions, the discipline used for every fix in this arc). 0025 closes the arc by starting the clock, and changed its substance as well as its mechanism: the account window went from 30 days to 400, because 30 is shorter than a summer break and would have purged students over the holidays. Retention now stands complete; the standing note under Standing constraints records the one invariant not to break. Trigger stops storing emails, anon meta RPC refuses to return them, 2 rows backfilled to NULL; name-appearance control backlogged. Full verification pass green including a live anonymous HTTP fetch (detail under Pending author actions). One decision left open there: a third account still publishes the real name "Zan Reed" — intended behavior, but worth an explicit call. Earlier same day: drift audit + STATE restructure (9 mechanical findings fixed, finished narratives to [HISTORY.md](HISTORY.md)); suite verified green (counts above).


---

## 2026-08-03 → 08-04 — components-as-data S5.5 (teacher print migration, T1–T11) + the never-identity shuffle deploy (archived from STATE 2026-08-04)

S5.5 closed 2026-08-03: the teacher print path — worksheet and foldable — runs entirely on the viewer tree; `@activity/renderer` has no consumer in `packages/app` product code and survives only for published pages until S9. Rulings: gstack design doc → "S5.5 eng review" (23 decisions). The build narrative, archived from STATE's Current focus:

**⚠ SEQUENCING NOTE — T8 LANDED BEFORE T7, at the author's explicit direction ("do T8 now, I'll handle the baselines after"), and D9A's constraint is still satisfied IN SUBSTANCE.** That ruling gated eviction on the two legs for one reason: the contact sheet compares the renderer against the viewer, so evicting first would destroy the thing being signed off. The eviction was therefore scoped to **product code only** — `packages/app/e2e` keeps importing `@activity/renderer` deliberately, so the contact sheet, the parity gate and the answer-key gate all still run. **Both legs remain fully doable; nothing about them got harder.** What is now true that wasn't: a re-import into `src/` fails lint.

**T7 — both legs done.**

1. **✅ CONTACT SHEET SIGNED OFF — the author read it and accepted the result (2026-08-03).** This is the third leg of the S5-6 parity artifact and the half no test can supply: 22 rows, renderer beside viewer, both in print media. **This was the last moment it could ever be read** — the comparison exists only while the renderer is still reachable — so with it recorded, the human-judged half of print parity is complete for S5.5. ~~Regenerate any time with `PRINT_CONTACT_SHEET=1 pnpm ... playwright test print-contact-sheet`~~ **⚠ CORRECTED 2026-08-13 (S9 recon, P5-class stale claim): the sheet is UNREGENERABLE** — the generator spec was deleted with the cross-surface gates (`29ea4f5`, below) and the renderer is eslint-banned and undependenced from packages/app, so this command matches no spec and cannot ever run again. **The durable evidence is the B15 archive: annotated tag `s5.5-print-signoff` + the GitHub release asset `s5.5-contact-sheet.zip`** (44 PNGs + index.html; the B5 touch-target height fix postdates the sign-off — the tag message says so).

2. **✅ LINUX PRINT BASELINES DONE (`4743c66`) — 22 images committed AND CI now compares them.** Committing the images alone would have left them inert: the suite skips without `PRINT_BASELINES`, which the routine job never set, so nothing compared anything. The `print gates` job now sets it, in COMPARE mode — the absence of `--update-snapshots` is the only thing separating it from the generation job. Local runs still skip, because macOS rasterisation fails against Linux images for no reason a human would call a defect (S5-7).

   **They were generated THREE times, and the two discarded sets paid for themselves.** Run 1 pinned a BLANK `math_block`: the harness emulated print MEDIA but never set the component's print MODE, and in that hybrid MathLive mounts, the component hides the KaTeX behind it, and the print stylesheet hides the field — so both vanish. Fixing that surfaced **a KaTeX error that had been printing on real worksheets since S3**: substituting a bare `\square` into `\placeholder[g1]{}x` glues into `\squarex`, one unknown command, rendered as red error text. Fixing THAT surfaced a specificity bug in S5.5's own preview CSS — `[data-viewer-mode='print'] .thing` (0,2,0) outranked the print block's plain class (0,1,0) and won *inside* `@media print`, removing the gap between "Name" and "Date" on paper. Preview selectors are now wrapped in `:where()` so they cannot outrank print by construction. **None of the three was reachable by a rules assertion** — they are about how something looks, not whether an element exists, which is the gap screenshots exist to cover.

   **Refreshing them:** `workflow_dispatch` → `update_print_baselines`, download, replace, commit. Start a FRESH dispatch rather than re-running an old run — a re-run replays its ORIGINAL commit, which cost a cycle here.

**✅ DONE (`29ea4f5`) — the cross-surface gates are retired (S5-abs).** The comparison had done its job, and it could never have been deferred: it needed the renderer reachable. The renderer half of the rules and answer-key specs is gone, along with the contact-sheet generator; **the coverage stayed** — the four answer-key comparisons became viewer-only pins with the extracted key as the oracle. The contract collapsed with them: `target` was a per-surface map with a `notApplicable` escape that existed so a rule could apply to the viewer and not the renderer, and with one surface there is nothing to except a rule from (per-block exemptions already live in `suppressedChecksFor`), so the map, the escape, `PrintSurface` and `IMPROVED_BREAK_INSIDE` all went. **Renamed, because "parity" on a single-surface gate misleads the next reader:** `print-parity.e2e.ts` → `print-rules.e2e.ts`, `printParity.ts` → `printChecks.ts`, CI job → `print gates`; each header records what it used to be so the history does not read as a deletion. **`@activity/renderer` is now out of `packages/app` entirely** — not a dependency, not a devDependency — and the lint guard covers the whole package rather than just `src/`.

- **T8 (`1319130`) — the renderer is out of product code.** Zero imports in `packages/app/src` and `packages/viewer/src`, and the BUILT app carries none of its output (renderer-only markers absent from `dist`, viewer equivalents present). It is now a devDependency of the app, which is the honest description: a test-only dependency of the cross-surface gates. **D18A found real drift** — the id→family map existed in THREE copies (renderer `FONT_REGISTRY`, viewer `CSS_FAMILY`, app reading the renderer's), and a font added to one and not the others is a menu entry that silently renders as the default, which matters when the menu exists so a teacher can pick Atkinson Hyperlegible for a specific child. Shared: labels, families, menu order (`packages/schema/src/fonts.ts`). **Not shared, deliberately:** each surface's fallback STACK (the pipelines differ, which is why the gate asserts font by name) and the renderer's WOFF2 file map (an R2 concern that dies at S9; its `build-fonts.mjs` filename-contract test still runs against the now-private map). The renderer bundle regenerates because typography moved, but its OUTPUT is unchanged — 724 renderer tests pass untouched — so **no `publish-activity` redeploy was needed**.

- **T9/T10 (`eea7c75`) — printed versions, and the questions that must not move.** A version selector driving `printSeed`, and a LABEL on the paper, which is what makes the feature real: printing several arrangements only helps if a teacher can tell the stacks apart afterwards. Lettered ("Version B") because that is what a class period calls it; **version 1 is deliberately unlabelled**, or every worksheet anyone prints would say "Version A". The route also states the easily-missed truth (F12): reprint answer keys after editing, since a content change moves the arrangement under the same seed. **T10's `lockChoiceOrder`** is an optional, additive schema flag (no wire bump, no sanitize change) with an editor toggle, declared on the registry as `shuffleLockedBy` so the transform stays a generic walk rather than growing a per-type switch. No heuristic decides it — "all of the above" is guessable from text, "both A and B" is not.
- **T11 (`c68c443`) — DECISIONS entries** for the answer channel, the print-vs-serve shuffle separation (and the answer-leak defect it closed), and the foldable's clone-the-stylesheets approach with the spike that overturned the ruled one.

**Suite at slice end:** schema 340 / graph-kit 384 / viewer 1018 / renderer 724 / app 1026, plus **61 print e2e** across parity, pagination and answer-key. Typecheck + lint clean; all three bundles regenerate clean.
- **T1 (`3837f62`) — the answer key, keyed by id.** Extraction from the AUTHORED document into a flat block-id-keyed map (D3A), with in-band answers (blanks, math gaps) found by a structural deep walk and out-of-band ones by per-type extractors, each forced into a justified bucket by `ANSWER_KEY_COVERAGE`. **D8A needed no port** — `answerKeyDrawables` and its number-line twin already moved into `@activity/graph-kit/static-svg` with S5's T2. **Found: the renderer's answer key never filled math gaps** (`renderMathBlock` is called without `showAnswers`), so a gap-bearing equation printed a key with nothing in it; the viewer fills them, recorded as a viewer-only improvement the parity gate must NAME rather than assert on both surfaces. The bundle-absence guard asserts code symbols, not prose — worth knowing that leaking the module into `server/index.ts` grew the read bundle only 903 → 987 KiB, **under** the 1500 KiB size ceiling, so the size guard alone would not have caught it.
- **T2 (`843a982`) — the key on paper, derived at render time.** The `AnswerKey` context plus answer branches in every gradable component. Letters and numbers are DERIVED from the order each render draws, never stored, which is what keeps one canonical key correct for every shuffled version. **A decision worth knowing: answer marks are visible on SCREEN**, not gated behind `@media print` like the affordances they sit on — a letter line is a paper affordance, but the letter written on it is content the teacher asked for, and D4A's in-page preview is where they check the key before committing thirty photocopies. `/dev/viewer` gained an `answer key` toggle (`?answers=1`) that T6's gate can drive. Browser-verified, including the negative: with the key off, question twins return to `data-drawables="0"` and only the two DISPLAY variants draw — S5-OV4 intact.
- **T3 (`a3a3ada`) — paper never shows the authored order (D15A).** `print.shuffled` on the PrintSpec (rev-safe by placement, pinned by a `SANITIZER_REV` test) + `applyPrintShuffles`. The generalised guard is the better half: **every serve-shuffled field must ALSO be print-shuffled**, so the next block type cannot repeat the defect. D21C's matching-bank shuffle landed with it. **Found while building: the viewer's `seededShuffle` could deal the IDENTITY** — the renderer has always guaranteed it cannot; see the shuffle deploy below.

- **D24-C ruled + built (`1b7b75f`) — the in-page preview shows the paper.** A question T2 surfaced that the review had not covered: `data-viewer-mode` was on the container root but no CSS read it, so an in-page preview showed content and none of the furniture. Now `[data-viewer-mode='print']` mirrors the printed page's SHOW/HIDE half on screen; geometry (page size, margins, pagination) is deliberately NOT mirrored, because a screen has none of it. CSS cannot share a rule body between a media query and an attribute selector, so this is duplication — held together by a guard test that fails when a selector hidden by print is still visible in the preview.
- **T4 (`ba08777`) — the route, rebuilt in-page.** Three documents now: authored (never rendered), served (real sanitizer → print shuffle), answer key (extracted from authored, own channel). **D20A is a real bug fix:** `savePrint` used to write back the whole document THIS tab loaded, so a teacher with the editor open elsewhere could lose that work by nudging a margin — now it re-fetches and merges only `meta.print`. Plus D23C (upgrade seam before validation), F3 (inert store that rejects loudly), F13 (print rule hiding route chrome AND anything portalled to `document.body`). **Pinned in jsdom, not the browser** — the route needs a signed-in teacher. One mutation that SHOULD have failed didn't, and chasing it was worth it: rendering the authored document changed nothing on the page, because components read answers from the context and never from the block. That is D3A working, and exactly why the assertion moved off the DOM onto the data the container is handed (it now catches twelve answer fields).
- **T5 (`37d64c9`) — the foldable builds from the viewer.** Offscreen render → capture → existing measure/paginate/compose. **The D7A spike changed the answer:** inlining CSS was rejected because KaTeX references its fonts RELATIVELY and they would break in a srcdoc frame (the renderer had papered over this with a CDN rewrite); the app's already-loaded stylesheets carry absolute URLs, so the iframe clones them — correct fonts in dev and prod, no CDN, nothing to keep in sync. Readiness grew a lazy-block check (F4): a captured Suspense fallback becomes a spinner baked into a printed booklet. **Two bugs only the browser could find:** a panel is not a PHONE (the 480px breakpoint fired in a 4-inch panel and flattened an authored 2:1 split to a stack — tracks computed `2fr 1fr` while the row computed `display:block`, so the ratio was right and the layout was gone; now 2.00 exactly), and a panel is not a SCREEN (panels render in screen media, so `@media print` never fired — sheets came out dark on a dark-mode machine with a card border round every panel; documents now pin `data-theme="light"`). Also bounded waits (D11A, replacing an unbounded image wait that could hang "Laying out pages…" forever) and a 300ms rebuild debounce (D14A).
- **T6 (`f756e96`) — the answer key proven equal before the renderer goes (D12A).** Cross-surface, and it compares MEANING not position (F7): each surface's written letter is resolved back through its OWN bank, because the two shuffle differently by design and comparing letters would be permanently red. `math_block` is asserted viewer-only by name, since the renderer never filled math gaps at all. The negative direction is a test too. Runs in CI automatically (the job matches `print-`). **Print e2e reached 60 green across parity / pagination / answer-key at this point** (61 at slice end).

**S5.5 was ENG-REVIEWED + RULED 2026-08-03 (23 decisions, 0 unresolved).** Full rulings + task list (T1–T11): gstack design doc → "S5.5 eng review" section. Headlines: answer channel = real sanitizer client-side + AnswerKey context only the teacher route mounts (D3A); in-page print on the certified S5 path, worksheet iframe deleted (D4A); **base print ALWAYS shuffles ordering + matching via a NEW registry `printShuffled` field OUTSIDE the sanitize spec** — the outside voice caught that the ruled "skip shuffles" default would have printed answer keys (D15A, its strongest finding); randomized print VERSIONS feature added by author (arrangement-only; parameterization → TODOS), resequenced as a post-eviction coda so eviction is never hostage (D16B); foldable re-points via offscreen render → capture → existing measure iframe, fontsource fonts (spike first), bounded waits (D6A/D7A/D11A); cross-surface ANSWER-KEY parity gate must run green BEFORE the eviction commit — impossible after (D12A, semantic assertions never positions); **S5's two pending legs (Linux baselines — regenerate POST-S5.5-DOM per D19B — and contact-sheet read) gate the EVICTION task, not the build** (D9A); eslint no-restricted-imports lands with eviction (D10A); font registry → @activity/schema (D18A); two in-slice bug fixes ruled: savePrint stale-overwrite (D20A) and student matching-dropdown authored-order (D21C). Exit criterion: zero app/viewer imports of @activity/renderer (package survives for publishing until S9). TODOS gained 3 entries (parameterization, batch print, editor upgrade-seam note).

### The never-identity shuffle deploy (2026-08-03)

**✅ RESOLVED + VERIFIED LIVE 2026-08-03 — the never-identity shuffle is deployed on BOTH functions and the pair is back in step.** Verified with `list_edge_functions`, not assumed: **`get-activity` v6 → v7 (`verify_jwt:false`)** and **`check-activity` v3 → v5 (`verify_jwt:true`)**, both ACTIVE, updated **56 seconds apart** — so the window where the grader and the reader disagreed about the served permutation was negligible. All five functions re-checked in the same call and every flag is correct: `ingest-submission` v42 / `get-feedback` v4 / `get-activity` v7 all `verify_jwt:false`; `check-activity` v5 and `publish-activity` v122 both `verify_jwt:true`.

**The 413 that blocked the first attempt is fixed and written up** (`33916c1`, [functions README](../supabase/functions/README.md)): a directory-prefix alias in three `deno.json` files made the CLI upload all ~7 MB of `_shared/` per deploy instead of each function's own imports. Never used by any import; removed. S5.5 contributed ~15 KB — `_shared` was already on the limit.

**Historical note — why these two are ONE change:** The viewer's `seededShuffle` gained the renderer's never-identity guarantee (`packages/viewer/src/sanitize/shuffle.ts`): a fair shuffle deals the authored order back 1/n! of the time, and ordering blocks are allowed as few as TWO items, so one student in two could be served a pre-solved question. Both Edge bundles moved because both read the shuffle — `get-activity` **serves** the permutation, `check-activity` **recomputes** it for S4's ordering omission rule. Deployed apart they disagree about what was served for exactly the seeds that used to land on identity — bounded (an untouched ordering list marked wrong instead of unscored, for that small fraction of student/block pairs) but pointless to accept. **Order does not matter; the gap between them does**, and the gap here was 56 seconds. Nothing else moved on either path: `SANITIZER_REV` is unchanged (pinned by a test), so no read-cache rows were orphaned, and no wire version moved.

---

## 2026-08-02 — components-as-data S6 (local-first: buffer, queued checks, tab lock, sign-out, boot paths, service worker) — BUILT V1–V10

Ten-step build of the S6 slice, archived from STATE. Durable reasoning is in
[DECISIONS.md](DECISIONS.md) (six S6 entries); the build-order plan and rulings are in the
gstack design doc's "S6 eng review" section. Headline: everything that protects student
work is built and browser-verified; one promise (offline reopen against the built worker)
is parked with evidence in TODOS.md.

**Bugs the build found in its own earlier steps — the pattern worth remembering:** V6
found that V1's orphan GC silently deleted unsent work on republish; V7 found that V3's
tab lock never told the losing tab it lost (jsdom has no Web Locks, so no unit test could
have) and that V4's hardened `signOutEverything` had zero callers; V9 found that the
worker installs during the first visit so nothing is cached until the third. Each was
invisible to the level of testing that had signed the previous step off.

**▶ V1 LANDED 2026-08-02 (viewer package only; nothing to deploy).** The persisted shape now carries `userId` + `pending` + `inFlight` and refuses a foreign-user blob on the way in (`hydrateViewerState(raw, expectedUserId)`); `createViewerStore` REQUIRES a `userId`. New `store/buffer.ts` (key `activity-viewer:buffer:<user>:<activity>:<version>` — under the prefix `signOutEverything` already purges, so sign-out finds it; ~300 ms debounce + flush-on-hide; quota/unavailable degradation that keeps work pending rather than dropping it; `sweepForeignBuffers` boot sweep + `sweepOrphanVersions` GC; a `canWrite` gate so V3's lock can stop a stale tab WRITING, not just typing) and `store/ports.ts` (`Clock` + `HideSignal`; V2's `ConnectivitySignal` joins them). **S6-3's overturn is live:** the in-flight idempotency key moved out of the module-local map into state and therefore into the buffer, so a lost response + closed lid retries as a REPLAY instead of minting a second attempt — the old "deliberately NOT persisted" comment is replaced with the reasoning that superseded it. `studentAuth.ts` now IMPORTS `VIEWER_STORAGE_PREFIX` from the viewer instead of restating it (the two literals could drift; one of them is the purge contract). 28 new tests in `packages/viewer/tests/buffer.test.ts`; suite 890 viewer / 993 app / 3331 workspace green, typecheck + lint clean, no bundle drift. **Not yet wired into the route on purpose:** the buffer is constructed nowhere — V2 mounts it alongside the queue executor so the hydrate/save/dispose lifecycle is written once rather than twice.

  **▶ V2 LANDED 2026-08-02 (viewer + the route mount; still nothing to deploy).** Offline is now a DELAY, not a failure: a check that can't reach the server becomes `pending` (the derived phase — `pending` map is the only source, rebuilt on hydrate so it survives a reload) and fires itself on reconnect. `store/queue.ts` owns no queue — it reads the store's `pending`, fires sequentially (a classroom reconnecting is 30 devices; one in flight per student keeps us under the check RPC's per-student ceiling), refreshes the session BEFORE firing (a long outage means an expired token, and firing first would burn the attempt on a 401 that has nothing to do with the student's work) and PARKS on a failed refresh with the intent intact. Drift vs the enqueue-time fingerprint drives "Checked your latest answers" (2.2A). `ConnectivitySignal` joined the ports; `navigator.onLine` is used as a TRIGGER only — the real test of connectivity is sending the check. **A real bug the suite caught:** the first executor dropped a wake signal that arrived while a run was in flight, so a run started moments before the network returned would swallow the very edge it was waiting for; fixed with a coalescing re-run (never two runs at once, never a missed edge). **Route mount landed too** — `StudentViewer` now runs the boot sweeps → hydrate → subscribe(save) → `queue.start()` in one effect scoped to (user, version), so V1's buffer is live rather than dead code. 24 queue tests + 4 route-mount tests; **both new gates mutation-verified red** (deleting the sweep and reverting the coalescing fix each turn the suite red). Suite 914 viewer / 997 app / 3359 workspace green; typecheck + lint clean; no bundle drift; e2e unchanged (202 pass, same one pre-existing red below). **Still V6's, not done here:** offline-tolerant auth boot, inline re-auth UI, and the republish boot path.

  **▶ V3 LANDED 2026-08-02 (viewer + route; still nothing to deploy).** One editable tab per (student, activity), via **`navigator.locks`** rather than the heartbeat 2.3A sketched — the lock releases automatically when a tab dies, which deletes the staleness guess that Chromebook tab-throttling would otherwise make wrong in both directions. `store/tabLock.ts` holds an exclusive lock for the tab's life; a second tab is read-only and queued; "Use it here" is `steal: true`, and **the steal's rejection IS the notification** — the displaced tab learns from the lock itself, so the ruled BroadcastChannel was deliberately NOT built (a second mechanism carrying the same fact could disagree with it; noted here so the deviation is visible, not silent). A demoted tab re-queues, so closing the thief hands the activity back with no reload. No Web Locks support ⇒ assume single tab: locking a student out of their own work is worse than the clobber risk. **Read-only is one `<fieldset disabled>` around the worksheet**, not a prop threaded through 22 block components — the browser disables every control inside, including ones a future block type adds, so a block cannot forget to honor it; canvas surfaces aren't form controls, so `[data-graph-canvas]` gets a `pointer-events: none` companion rule (without it a stale tab could drag a point, update the store, and have the write silently refused). The buffer's `canWrite` gate from V1 is now wired to the lock (outside-voice #7). 10 lock tests (against a real lock *broker* fake that queues, grants, and implements steal per spec) + 6 container tests; **both new gates mutation-verified red.** Suite 949 viewer / 997 app / 3394 workspace green; e2e 202 pass (print gate unaffected by the fieldset — the CSS reset holds). **The two-tab flow itself is a V7 e2e row by plan** — jsdom has no `navigator.locks`, so the route falls back to single-tab there and only real chromium can exercise the handoff.

  **▶ V4 LANDED 2026-08-02 (app auth + the viewer cache contract; nothing to deploy).** Closes the verified hole the outside voice found: `@supabase/auth-js` `signOut()` **returns early on a network failure without clearing the local session**, so a student tapping Sign out on dying school Wi-Fi walked away leaving the next student signed in as them — every downstream per-user guard correct and irrelevant, because the session itself named the wrong person. `signOutEverything` now falls back to `signOut({ scope: 'local' })` when the network call fails (and still throws, so the caller can say "couldn't reach the server" — but the device is already clean by then). **New `watchIdleSignOut`** adds S6-6's escalation: prompt after the quiet stretch, and if nothing answers within a 2-minute grace, sign out locally rather than leaving a live session on a shared cart between periods; activity mid-grace dismisses it. `onUserActivity` was extracted so the watcher and the grace share ONE definition of "a human is doing something" — two definitions would drift, and the drifted one decides whether to sign a student out. **New `packages/viewer/src/store/caches.ts` pins the SW cache naming contract BEFORE V8 writes the worker** (same direction as the buffer prefix): `activity-viewer:cache:shell` for app code vs `activity-viewer:cache:content:<userId>` for per-student documents, with `sweepForeignCaches` (boot) and `purgeStudentCaches` (sign-out). The user scoping is load-bearing, not tidiness — the Cache API keys by URL and ignores auth, while this platform serves a per-student SHUFFLED document from one URL, so a shared content cache would hand student B the copy built for A and grade B against the wrong shuffle. **Deliberate refinement of R5, flagged rather than silent: the shell is NOT purged at sign-out.** R5 asked for the caches holding student WORK; the shell holds application code identical for every user and no student data, so wiping it would make the next student re-download the app over school Wi-Fi and defeat the offline capability precisely on the shared devices that need it most. 9 cache tests + 8 auth tests; **the local-fallback test is the one that would have caught the original bug.**

  **▶ V5 LANDED 2026-08-02 (e2e infra; nothing to deploy).** The signed-in harness that GATES V7's failure matrix. Every e2e until now drove `/playground` (editor, no auth, no network), and the S6 cases *are* "a signed-in student on a dying network" — half of them mean nothing without an identity. Google SSO can't run in CI, so the harness fakes exactly two things and **changes no shipped code**: (1) a SESSION written into the storage key supabase-js reads at startup, so the real client behaves as it does for a real student — no test-only branch anywhere in the app; (2) the SERVER, via Playwright route interception matched **by path, not origin**, so the stub doesn't care what `VITE_SUPABASE_URL` is. Offline is `route.abort('internetdisconnected')` — a real dead network makes fetch REJECT, and only that path produces the viewer's `offline` kind; a 5xx would take a different branch and prove nothing. **New `student` Playwright project on its own dev server (port+1, `reuseExistingServer: false`) with PINNED Supabase env** — the session key is derived from the configured URL, so a reused server carrying the author's real `.env.local` would derive a different key and silently land every student spec on the sign-in screen; Vite gives process env precedence over `.env` files, so the pin wins. The editor lane is untouched (still reuses, still 203). **The one supabase-js internal this leans on (the `sb-<ref>-auth-token` derivation) is pinned by a unit test** that writes a session under the derived key and asserts a REAL client reads it back — because a changed scheme would otherwise surface as "every student spec sees the sign-in screen", a symptom with a dozen plausible causes and the harness the last place anyone would look. 5 proof specs, all green in real chromium, including **offline → pending → reconnect → checked**: the first time V1–V3's local-first work has been exercised in a browser rather than jsdom. Mutation-verified (dropping `signInAs` turns it red). **e2e now 208 pass** (203 editor + 5 student), unit 1007 app.

  **▶ V6 LANDED 2026-08-02 (route boot paths + viewer document cache; nothing to deploy).** **It opened by finding a silent data-loss bug V1 shipped:** `sweepOrphanVersions` ran unconditionally on mount, so a teacher republishing overnight DELETED the buffer of every student who had left work or a queued check unsent — no error, no trace, the student's only symptom being that their work was gone. That is precisely what S6-9 exists to prevent, and the GC now has exactly one exception (`bufferHasUnsentWork`), tested from both sides so it still collects spent buffers and the quota ceiling stays gone. Four behaviors landed: (1) **offline boot** — a failed load with kind `offline` falls back to the on-device document instead of an error screen a student already knows the content of; (2) **the republish path, both branches** — unsent work on a superseded version renders THAT version pinned when the device still holds its document (the grader accepts non-current versions by design, so the queued check can still fire), and otherwise preserves the blob behind an honest "an earlier check couldn't run; your answers are saved"; (3) **inline re-auth (2.3A)** — the queue's `onAuthRequired` (wired but unused since V2) now raises a passive banner with a sign-in action, cleared automatically when `ensureSession` recovers, never a modal, work saving locally throughout; (4) **banner dedup** (outside-voice 13) — at most ONE banner shows, ordered most-actionable first (expired session → stranded work → offline copy → pinned version), because three stacked sentences is a wall a student skips. New `viewer/src/store/documentCache.ts` keeps the served document per (user, activity, version) in localStorage — deliberately NOT in the buffer blob, which is rewritten on a debounce as the student types, and a 40 KB document re-serialized every few keystrokes is how a Chromebook starts feeling broken. The key grammar was generalized (`activity-viewer:<kind>:<user>:<activity>:<version>`, kind ∈ buffer|doc) so ONE sweep covers both stores; `sweepForeignBuffers` → **`sweepForeignStorage`**, now also removing anything under the prefix it cannot attribute (sign-out already deletes the whole prefix, so sparing those was the one inconsistency between the two paths that clean a shared device). 12 document-cache tests + 5 boot-path tests; **both new behaviors mutation-verified red.** Suite 970 viewer / 1012 app / 3430 workspace; e2e 208. **Known limitation, honest:** offline boot needs a still-valid token — if the access token has expired AND the network is down, supabase-js cannot refresh and the route shows the pre-auth gate. Handling that would mean reading supabase's storage directly in shipped code, which is the internal V5 deliberately confined to the test harness.

  **▶ V7 LANDED 2026-08-02 (the failure matrix in a real browser; nothing to deploy).** 14 e2e rows re-proving every S6 promise end to end — work survives an outage, queued checks fire on reconnect and on boot after a closed lid, the drift notice tells the truth, a reconnect storm still records ONE attempt, a server error is a failure while offline is a delay, a dead session is a banner not a wall, a second tab cannot clobber the first, a shared device leaks nothing, a republish keeps the student on their version, offline reopen shows the saved copy. Every absence-shaped row SEEDS what it expects gone first. **It found two real defects that jsdom structurally could not see.** (1) **The losing tab was never told it lost.** `createTabLock` only fired `onChange` on a TRANSITION, and a plain queued Web Locks request is silent when the lock is taken — it just never resolves — so "will never be granted" was indistinguishable from "not granted yet"; combined with the route's optimistic default, the second tab stayed editable and could clobber the first. Fixed with an `ifAvailable` probe (the only way to learn "someone else holds this" without waiting for a turn that may never come) plus a first-determination notification; regression-pinned at unit level now that the broker models `ifAvailable`. jsdom has no `navigator.locks`, so **every** jsdom test had been taking the single-tab branch. (2) **`signOutEverything` had ZERO callers** — V4 hardened a function nothing invoked, and `Home.tsx` (the app's only sign-out control) called raw `supabase.auth.signOut()`, so the purge never ran and the offline-signOut hole stayed open for teachers. Home now calls it. Also closed a V6 gap the matrix exposed: a **401 mid-check** is session expiry too, and now converges on the same passive re-auth banner as the queue's path rather than surfacing as a lone section error. **One test design note worth keeping:** the two-tab row asserts the guarantee (*exactly one* tab editable, and takeover decides which) rather than which tab wins — StrictMode remounts the effect in dev, releasing and re-requesting the lock, so the initial winner is genuinely either tab; asserting an ordering the lock never promised would have been a permanently flaky test. **⚠ CORRECTED at V8:** the "stable over 4 runs" claim below was measured at LANE level and did not hold per-spec — the clobber row failed 4 runs in 5 in isolation, because its own settling poll re-made the very assumption the row above had just abandoned (it required `page` specifically to be the live tab). Fixed by following the race instead of assuming it: settle, identify the live tab, then test the guarantee. Now stable 5/5 in isolation and 3/3 at lane level. **e2e 222 pass** (203 editor + 19 student), unit 3432.

  **▶ V8 LANDED 2026-08-02 (service worker; nothing to deploy).** `vite-plugin-pwa` generateSW + autoUpdate, registered explicitly in `main.tsx`, **disabled in dev** (a dev worker diverges from the generated one, so specs against it would prove nothing — V9 owns the preview-build lane). **Two deliberate departures from the ruled config, both flagged rather than slipped in.** (1) **Precache is the navigation document ALONE — `precache 1 entries (0.96 KiB)`.** The ruled "shell-only globPatterns" reads well but this app's entry chunk is **~3 MB** (editor and viewer share one bundle today), and a glob wide enough to catch it also catches sibling chunks no single route needs. Every asset filename is content-hashed and therefore immutable, so runtime CacheFirst gives the same offline result while downloading exactly what the student actually opened — which is what S6-11 was protecting. (2) **The API is not cached by the worker at all**, which retires the user-scoped-runtime-cache design from S6-5/T2 rather than implementing it: the Cache API keys by URL and ignores auth, and the document a student needs offline is already kept per-user by V6's `documentCache`, where the sign-out purge and boot sweep reach it. V4's `caches.ts` contract stays as the guard rail for any future per-user cache (its `purgeStudentCaches` call in sign-out is now defence-in-depth with no producer — a judgment call worth revisiting if it never gains one). **Lazy-chunk 404 recovery** (a today-bug the SW discussion surfaced, not a SW bug): Pages replaces hashed assets on deploy, so a tab open across a deploy hits a 404 the first time a student opens the calculator or a graph — a control that silently does nothing. `vite:preloadError` → one guarded reload, the guard in sessionStorage so a broken deploy cannot loop, cleared on the next healthy load. **Production-gated**, after an ungated version turned a transient dev-server import hiccup into a mid-test reload ("execution context destroyed") — the failure it fixes is a deploy artifact and neither content hashing nor deploys exist in dev. 5 recovery tests, loop guard mutation-verified. Unit 1017 app; e2e 222 stable across repeated runs.

  **▶ V9 LANDED 2026-08-02 (preview-build lane; nothing to deploy) — with ONE PROMISE STILL UNPROVEN, parked visibly.** New `sw` Playwright project on its own `vite preview` server (port+2, pinned env, never reused), because the worker only exists in a build — `workers: 1`, non-parallel, since a worker outlives a page and one spec's registration would control the next spec's first navigation. **5 rows green against the real worker:** it installs and CLAIMS the page (skipWaiting + clientsClaim — the "stuck on last week's build" trap); the precache holds **exactly one entry** (`index.html`), pinning S6-11 against a future glob that would drag in the 3 MB entry; hashed assets land in the runtime cache; **no `/functions/v1/` URL is ever cached** (the per-student-shuffle hazard, now a browser-level guarantee, not a config intention); and sign-out clears student data while KEEPING the shell (V4's deliberate exception, verified end to end). **A real defect found and fixed:** the worker installs DURING the first visit, so that visit's own asset requests never pass through it and nothing is cached — offline would not have worked until a student's THIRD visit. `warmAssetCache` now seeds the runtime cache from `performance.getEntriesByType('resource')`, i.e. exactly what the page actually used, re-fetched almost free because the assets are immutable and already in the HTTP cache. **⚠ UNPROVEN: the two `offline reopen` rows are `test.fixme`, not deleted.** Online, everything checks out (`workerStart` non-zero for both the document and the entry chunk, so the CacheFirst route matches; assets confirmed in Cache Storage before going offline). Under `context.setOffline(true)` the navigation is served 200 and the page stays controlled, but parse-time subresources die `net::ERR_FAILED` while a `fetch()` for the SAME url from page script resolves 200 seconds later. Route-abort behaves identically and so does a run with NO interception, which rules out Playwright's routing. Evidence points at the emulated-offline state rather than at this config — but pointing is not proving, and a green test built on that guess would be worse than the note. TODOS.md carries it with the full reasoning and the next thing to try (stop the preview server instead of emulating); **it should close before S9 cutover**, which is when students meet the path. e2e **227 pass, 2 parked** (203 editor + 19 student + 5 sw).

  **✅ RESOLVED 2026-08-02 (`988e701`) — the `dark-contrast.e2e.ts:97` red was a TOKEN NAMESPACE COLLISION, not a bad hex.** White on dark-mode `accent-strong` measured 1.80 because `@activity/viewer/tokens.css` — imported by StudentViewer/DevViewer, both eagerly reached from `App.tsx`, so it loads on EVERY route — declared onto the shared `:root` **unlayered**, while the app's Tailwind `@theme` compiles into `@layer theme`. Unlayered beats layered whatever the source order, so the viewer silently won **all seven** names the two layers shared. `accent-strong` was the sharp one because they mean OPPOSITE things by it: in the viewer it is accent's HOVER partner (dark BRIGHTENS it to `#93c5fd`, dark ink on top), in the app it backs a solid WHITE-text button (dark must stay dark). Neither hex was wrong — the shared NAME was. Fix: the viewer's `--color-*`/`--radius-*`/`--font-*`/`--shadow-*` became `--vw-*`, a pure rename (viewer.css is byte-identical after un-prefixing, so viewer pixels are untouched); the app chrome silently regained its ratified fix-6 `ink`/`line`/`accent`, and Tailwind's `--radius-md/lg` stopped being retuned to 4px/6px under every `rounded-md`/`rounded-lg`. **Standing rule, now guard-enforced** (`packages/viewer/tests/tokens.test.ts`): no viewer token may sit in a namespace Tailwind's `@theme` owns — alias explicitly (`--vw-color-x: var(--color-x)`) if a value really should be shared. Removing the leak also exposed two latent editor bugs it had been masking, fixed in the same commit by splitting `--ed-accent-strong` (one token was serving both "fill under white text" and "accent text on a dark tint", which pull opposite ways in dark): white-on-command-bar-primary-hover was 1.80 and its base 2.42. e2e now **203 pass**.

  **✅ ALSO FIXED 2026-08-02 (`f0df8b5`) — the S6 local-first tests were racing React's effect flush.** `StudentViewer.test.tsx`'s "persists the student's work" / "restores that work" failed ~1 run in 4 under full `pnpm test` load and never in isolation — pre-existing since V1–V3, confirmed on clean main at `e8e212e`. Diagnosis came from the signature `expected [] to have a length of 1`: nothing written at all, and `buffer.write()` bails on `if (!dirty) return`, with `dirty` set only by `save()`, which is wired by `store.subscribe(() => buffer.save())` **inside the route's effect**. `findAllByRole` resolves on the COMMIT, not the passive effect, and the served-activity fetch resolves outside `act` — so the test could type into a store nobody was subscribed to. Fixed in the shared `firstBlank()` helper (flush effects so "ready" means mounted AND wired); nothing asserted was weakened. Verified with **30 consecutive full-monorepo runs** green. Worth remembering as a class: any test that types before the mount effect has run is testing a store with no listeners.
- **S7 analytics census**, **S8 perf-budget CI**, **S9 cutover** — later; S9 needs both parity gates green.

---

## 2026-08-01 — components-as-data S4 (server grading, live) + S5 (student print + the gate) (archived from STATE 2026-08-04)

Both slices reviewed, built, and verified in one day. Rulings: gstack design doc → "S4 eng review" (17 decisions) + "S5 eng review" (17 decisions). Durable reasoning: DECISIONS.md → "Check-RPC latency" and the S5 parity-artifact entries.

### S5 — student print mode + the print gate

**S5 ENG-REVIEWED + RULED (17 decisions, 0 unresolved); BUILD T1–T4, T6–T10, T12 DONE; the PARITY GATE RAN GREEN IN CI (51 print e2e at slice end)** (viewer 714 → 845). The two author legs (Linux baselines, contact-sheet read) closed in S5.5 — see the 2026-08-03 section above.

**S5 T1a DONE (`06681df`) — the viewer's print layer stopped being a sketch.** Per-type page breaks (the stylesheet had been applying `break-inside: avoid` to `.viewer-block` wholesale, silently contradicting the registry for the seven `auto` types — paragraphs and lists were being held whole across page breaks); a unit guard now parses the break list back out of the CSS and fails on drift from the registry (CSS can't import TS, so this is the only thing holding them together). **Paper affordances** — circle-me letter per choice, write-the-letter line per matching item, number-the-steps box per ordering row — rendered ALWAYS and revealed by `@media print`, never built on demand, because the browser's own File→Print gives no hook to prepare in; the tests deliberately render in SCREEN mode since that's the mode students actually print from. Letters come from one shared helper matching the renderer's convention (Matching's private alphabet constant is gone). Plus the full treatment vocabulary (blanks→writing lines, MC letters with controls hidden, matching bank + lines, ordering boxes, writing boxes with the essay taller, figure caps, scaffold boxes with the faded example dashed, callout border styles, live board hidden). **S5-9 correction worth knowing: the dark→light print flattening ALREADY EXISTED in tokens.css** — the review's claim that it was missing was wrong (`--color-ink` really is `#f1f5f9` in dark mode, but the print block already forces `#000000`). What was actually owed was the GUARD, now added + red-green tested, so the next print rule reaching for an unflattened colour token fails a test instead of failing on paper.

**S5 T1b DONE (`1f650d6`) — authored layout finally reaches the page.** The viewer had been dropping `Column.width` weights, `Column.minHeight` work space, and per-block `width`/`align` **entirely** — a teacher's 2:1 split rendered 50/50 and a half-width figure rendered full width, on screen and on paper. Rows are now a grid (flex's `1 1 0` cannot express weights by construction); the track list and footprint arrive as inline `--activity-*` custom properties mirroring the renderer's `--columns-template`/`--block-width`/`data-block-align`, which is also what lets the phone breakpoint collapse them (an inline width would follow a student to 375px). Browser-verified with a synthetic 2:1 row: ratio exactly 2.00, 8rem floor → 128px, half-width block 225px inside a 449px column, left-align zeroing the margin. **This is why S5-OV2 exists** — none of these is a block, so the per-block roster could never have caught them.

**⚠ SIBLING FIX APPLIED (author, 2026-08-01):** `short_answer` and `essay` joined `self_explanation` in `breakInside: 'avoid'`, extending S5-OV6 to the two unnamed members of the writing-box family. A rule-based guard now asserts the WHOLE family avoids, so a future free-text type can't ship with a prompt strandable from its answer space.

**S5 T1c DONE (`bf2fc44`) — the document print layer.** `@page` size/margin (a real per-document `<style>` rule, NOT a custom property — `@page` can't read them, and a `var()` attempt would silently fall back to letter on every A4 printer), the `--print-*` vars on the worksheet root (problem spacing + work space scoped to `data-block-category="question"` so prose keeps its own rhythm), the print header (renders NOTHING when all fields are off — an empty ruled box reads as a load failure; `aria-hidden`, since blank lines for a pen have nothing to announce), and the reference print box honoring `printReferencePanel` in both directions. Browser-verified: `@page{size:letter;margin:0.5in;}` injected exactly once, vars on the root, header in the DOM and `display:none` on screen.

**✅ GLOSSARY APPENDIX DONE (`650b823`) — T1 COMPLETE.** The paper surface for inline definitions: a structural (not type-directed) collection walk ported from the renderer + a 7-variant `DefinitionBlock` renderer, gated on `printDefinitionGlossary`, appended after every section. **The integration that decides it works:** a test runs a real authored doc through the REAL sanitizer and asserts the appendix still finds the definition — the viewer only ever sees sanitized documents, and the sanitizer walks inline nodes hunting secrets, which is structurally what a definition mark looks like; had it stripped them, every glossary would print empty while all the other tests passed. **Fixture gap closed:** NO fixture carried a definition (they're an inline MARK — no per-block fixture can hold one), so the gate's `document/definition-glossary` case would have passed vacuously. The paragraph fixture now carries a real defined term ("slope"). Ported not imported, deliberately: the viewer must not depend on the renderer it replaces (that import dangles at S5.5); two copies until then, held equal by the gate's document fixture — the S4-6 posture.

**S5 T2 DONE (`eb30d5f`) — kit-free static SVG print twins.** Every kit-backed block renders two figures: the live JSXGraph board for screen, and a static twin that prints. **The extraction:** `graph-svg`/`number-line-svg`/`data-plot-svg` moved wholesale from the renderer into **`@activity/graph-kit/static-svg`** — a pure subpath (no DOM/JSXGraph/MathLive, the `/scorers` discipline). graph-kit is the package both surfaces already depend on and the one that outlives cutover, so it's the only home adding no dependency edge and leaving nothing dangling at S5.5; the renderer re-exports, and **its 724 tests passing unchanged is the proof the move was behaviour-preserving**. `escape`/`attr` moved with them. **The OV4 rule is live and TYPE-ENFORCED:** questions print empty axes, display figures print authored drawables — narrowed on the interaction, so only the display variant *has* a `drawables` field and a question's twin cannot carry one. Both surfaces emit `data-drawables` from that one renderer, which is what makes the gate's count assertion mean anything. **Browser-verified across all 13 kit instances:** 11 question variants at `0`, display graph `1`, display chart `5`, all hidden on screen; visually, clean labelled graph paper vs the same grid plus its authored point. **Bug caught in passing:** `export … from` creates no local binding and `html.ts`'s own helpers call `attr()` — compiled fine, failed at runtime on 107 renderer tests. **Bundles regenerated + leak-checked:** viewer-server 903.1 KiB, grading 2519.3 KiB, renderer 41.8/49.1 KiB — zero JSXGraph/MathLive code in any.

**S5 T3 DONE (`7ccf2e5`) — the print action + readiness barrier.** The Print control waits for pending math to actually render, `document.fonts` to settle, and every image to load or fail — all bounded by one shared budget, printing anyway on expiry with a report naming what didn't settle (a student who *can't* print is worse off than one missing a figure). **It waits on the DOM, not promises:** an earlier draft awaited `loadMathRenderer()`, which is a lie by one tick — the engine being resident ≠ React having re-rendered with it; it polls for `[data-math-pending]` to clear. **Two real implementation bugs the tests forced out:** (1) racing fonts/images against `sleep(remaining)` meant the LOSING arm still consumed the whole budget, so whichever check ran last got none of it — all three now poll one predicate against a shared deadline; (2) load/error listeners miss events that already fired — polling `img.complete` is the whole check, and it goes true on failure too, so a 404 settles instead of holding the budget. The image test double had the same disease (reported `complete:false` forever) and now models real browser behaviour. **Ctrl+P still races the chunk** — accepted residual (`beforeprint` is synchronous, no hook to hold), survivable because every fallback is built legible; S8 trigger already in TODOS. Placement is the top bar per S5-3; also mounted in `/dev/viewer` so T7's gate has something to drive. **Browser-verified live:** with pending math injected, the control reads "Preparing…" + disabled, reports `{ready:true, waited:["math"], timedOut:[]}`, and calls `print()` exactly once.

**S5 T4 DONE (`6afa398`) — the teacher's chosen worksheet font reaches students.** The viewer had ignored `meta.typography` entirely (the `--activity-font-family` seam existed since S0 and nothing set it). Not cosmetic: the fonts on offer are Atkinson Hyperlegible/Andika (low vision, early readers), Lexend (fluency), Comic Neue (dyslexia) — dropping the setting removes an accessibility decision made for a specific child. **One loader, two consumers:** the app's editor loader moved INTO the viewer (the app already depends on it), so there aren't two switch statements over five font ids to drift. `default` returns null rather than a stack, so the stylesheet's own token stays in charge. The root also carries `data-activity-font` — an id is comparable across surfaces whose font PIPELINES differ by design, where a computed family string isn't (S5-4's "assert the name, never the pixels"). **Browser-verified:** selecting Atkinson sets the attribute + var, resolves in computed style, AND registers the family in `document.fonts` — the dynamic `@fontsource` import really fetched files.

**S5 T6 DONE (`1acfb04`) — `printExpectations(type, ctx)` is the gate's contract.** The single location for the per-block print rules asserted on BOTH surfaces, plus the three fixture rosters (blocks derived from the registry; structural for columns/sizing/confidence; document for header/reference/glossary/page-size/print-vars/typography — the classes a per-block roster is structurally blind to). Named honestly per S5-5: only break-inside/break-after and the roster derive from PrintSpec; the rest is a written per-block table with a per-surface selector map, because a graph grid caps at 3.5in while a number line caps at 5in under the same treatment. **Ruling S5-OV6 landed with it** — `math_block`, `data_plot`, `self_explanation` now declare `break-inside: avoid`; the registry comment that said "T8 decides" now records the decision. **Verified, not assumed:** `SANITIZER_REV` still `1-f8328527` (the rev hashes sanitize specs only, so the print change orphaned no cache rows and needed **no `get-activity` redeploy**); `printExpectations` absent from the regenerated viewer-server bundle (it imports FROM the registry and is never re-exported by `server/index.ts` — the V9 leak cannot repeat); all six guards **red-green tested by mutation** (dropping the solutions rule, duplicating a callout border style, printing empty axes for a DISPLAY figure — the OV4 bug, dropping a document roster entry, and skipping a check on one or both surfaces each turn the suite red). Viewer 714 → 742.

**✅ S5 T7 DONE (`b6c1809`) — THE PARITY GATE RAN, 35/35 GREEN.** Every registered type on BOTH surfaces, the variants that change a printed rule, a no-network proof, a dark-mode print case (closing S5-9), and a print-after-check case. **The first runs found SEVEN real defects** — in the table, the gate, and the fixtures — before it guarded anything: `drawable-count` read the container not the SVG; S5-OV6 improvements were being asserted on the renderer that deliberately still has the old behaviour (now viewer-only BY NAME with reasons — this is what makes the gate spec-referenced rather than output-referenced); `bare-underline` measured border STYLE when Tailwind's preflight sets `solid` on everything with width 0; the lazy-component wait was satisfied by other blocks' wrappers so graph twins were measured before mounting; **callout had ONE fixture** when the rule that matters is that four variants stay distinguishable in grayscale; variant checks ran against whichever instance was first; and two more viewer-only improvements surfaced (the renderer gives every free-text block the same box, and leaves a static `graph_figure` uncapped). **⚠ AND a vacuous-pass hole the red-green pass exposed:** deleting the "solutions never print" rule did NOT turn the gate red, because pills/feedback/solutions only exist AFTER a check — the rules were asserted about elements never on the page. Fixed by checking a section first (the harness now scripts solutions); the same mutation now fails. Also: a suppressed check is now OMITTED rather than emitted as unrunnable — the guard suite rejected the latter, correctly.

**✅ ALL THREE FIXTURE CLASSES GATED (`b564269`) — 48 cases.** The block roster was gated; structural and document were declared but unasserted. Twelve new cases via harness query params: a 2:1 column row prints side by side **in its authored ratio** (a split that prints 50/50 has lost the teacher's layout as surely as one that stacks), footprint sizing survives, reserved work space is a real floor, sections flow; header fields print as labelled rules in order, A4 reaches `@page`, configured spacing lands on QUESTIONS not prose, and the reference box / glossary each print when on **and are ABSENT when off** (the second direction is what catches a component ignoring the setting — how a teacher ends up with a reference sheet on every worksheet in a unit). Red-green proven both ways.

**✅ S5 T8 DONE (`3fd891c`) — the gate RUNS IN CI, plus the baseline path.** Its own job (needs a browser + dev server; a browser failure should read as "print parity broke", not as a mystery inside `test`), Chromium-only, failure traces uploaded. **Deliberately scoped to print-parity** — the editor's 145-case e2e suite stays local-only; folding it in would cost runtime and make this job's failures ambiguous. **Screenshot baselines** land as the layer that catches what the rules don't NAME (a collapsed margin breaks no rule and still ruins a worksheet); viewer-against-viewer only, since comparing the two surfaces is exactly what S5-6 rejected. Baselines are Linux/CI-authoritative (S5-7); generated + committed in S5.5 (see the 2026-08-03 section). CI never rewrites its own expectations.

**✅ S5 T9 DONE (`dbfc151`) — pagination, the layer print emulation cannot reach.** `emulateMedia({media:'print'})` applies print CSS in ONE CONTINUOUS VIEWPORT and never paginates, so every break rule checked there was a computed VALUE, not a fact about layout. `page.pdf()` is the only thing running Chromium's paged-media layout. **The key test caught itself being useless first:** "the break rules change the layout" compared the fixture worksheet with rules on vs off and got **9 pages either way** (its blocks are small enough that none would straddle, so nothing has to be pushed) — written with `toBeGreaterThanOrEqual`, it passed on that equality and proved nothing. It now makes blocks taller than half a page so `avoid` MUST push each one whole: **32 vs 24 pages**, strict inequality. **Deliberately NOT covered:** per-block "this problem didn't straddle" — Chromium's PDF text is in compressed streams, needing a parser this repo doesn't carry, and the contact sheet shows a human the same property. A decision, recorded.

**✅ S5 T10 DONE (`d7c4832`) — the contact sheet.** A generated side-by-side (every block, renderer beside viewer, both in print media) for the half of parity that isn't automatable. Outside the gate and outside CI on purpose: it produces something to LOOK at, and a "test" whose result is a person's opinion shouldn't go red on a push. Generated + checked (22 rows, 44 images, all references resolving); output gitignored. Signed off 2026-08-03 (see above).

**✅ S5 T12 DONE (`8ac8cd9`) — DECISIONS entries** for the parity artifact (and why cross-surface pixel diff was rejected), the spec-referenced property that makes an improvement expressible, the three fixture classes, the pagination gap, and the static-SVG extraction. **T11 satisfied by construction** — the fixtures module already pins `FIXTURE_SHUFFLE_SEED`, so ordering fixtures are deterministic and print baselines can't flake on a reshuffle.

**S5 REVIEW SUMMARY.** Scope re-cut with the author: **S5 = student print mode + parity gate; S5.5 = committed teacher-print migration** (ActivityPrint on the viewer tree, answer-key variant, foldable re-point), gated on S5 green; the renderer fully deletes only after S5.5 ("retirement" at S9 = student path). **R4 CLOSED — the parity artifact is defined and it is NOT cross-surface pixel diff** (rejected: two different DOM/font systems make any threshold permanently red or vacuously loose). The gate = PrintSpec-derived `printExpectations` DOM/computed-style assertions on BOTH surfaces + viewer-only screenshot baselines (linux-CI authoritative) + a `page.pdf()` pagination pass + one recorded contact-sheet sign-off. The outside voice (11 findings) **amended 4 in-review rulings**: document-level print features (header/reference box/glossary/@page/meta.print vars) are STUDENT surface and stay in S5 with document fixtures; display-variant graphs print their AUTHORED drawables via graph-svg **extracted** from the renderer (question variants print empty axes); the print-readiness barrier awaits fonts + images, not just lazy chunks; the harness serves KaTeX assets locally so the network block degrades neither surface. Also ruled: structural fixtures (columns/sizing/confidence rows — the per-block roster is layout-blind); the two "faithful print oddities" **FIXED in PrintSpec now** (math_block + data_plot breakInside, self_explanation prompt/box cohesion); dark-mode print **forces light tokens** (found in-review: `var(--color-ink)` underlines could print white-on-white; pin + dark-mode e2e fixture); meta.typography wired in S5 (@fontsource, never R2); top-bar Print action now, 7.3A's completion-panel/chip placements land with their chrome. Full record: gstack design doc → "S5 eng review" (rulings S5-0…S5-abs, 12 tasks T1–T12, failure modes, rosters); test plan artifact `user-main-eng-review-test-plan-20260801-134500.md`; TODOS.md gained the S8-keyed eager-KaTeX trigger.

### S4 — server-authoritative grading, built and live

**S4 REVIEWED 2026-08-01 (`/plan-eng-review`, FULL).** 17 decisions ruled; outside voice raised 13 findings, **3 of which AMENDED rulings made earlier in the same review**: the rate limiter (the read path's isolate limiter is documented in-repo as nearly inert → DB-backed per-student instead), the grades widening (freezing `unique(check_id, block_id)` before the teacher UI that decides attempts-vs-latest → **cut from S4**), and the previously-unruled empty-check solution reveal (→ parity kept, property recorded). The **authorization chain was the plan's one security hole** and is now a required branch pin. Full rulings + build order: the "S4 eng review" section of the gstack design doc. Test plan artifact: `user-main-eng-review-test-plan-20260801-120000.md`.

**S4 BUILD — ALL 10 TASKS DONE, LIVE-VERIFIED, NOTHING OUTSTANDING** (21 commits on `main`; viewer 432 → 716, renderer 676 → 724).
- **T1 migration 0020** — `section_checks` + `get_activity_version_for_check` (the authorization chain) + `record_check` (service-role only, per-student rate ceiling, idempotent replay, 0005-style attempt race backstop). Probe-verified 22/22; applied + verified live same day (12/12 — structure exact, behaviour verified impersonated in a rolled-back transaction: A2 foreign-parent version REFUSED, B1 `authenticated` CANNOT call `record_check`, anon refused, attempt numbering, idempotent replay returning ORIGINAL verdicts, rate ceiling, RLS matrix; zero probe residue; ACL completeness still exactly the documented 3.2A anon exception).
- **T2 grading engine** (`packages/viewer/src/server/grading/`) — blanks incl. consume-once interchangeable groups, MC, matching, ordering, the full graph family dispatched to graph-kit's pure scorers, the raw-document walk, and `gradeSection`. Outbound sanitize reuses S2's deep walk via a new `sanitizeInlineContent` export.
- **T7 expression guards** — bounds before the math engine compiles student input (new server-side threat class).
- **T6 mock↔real conformance** — the real engine asserted against the behavior all 22 S3 components were built on.
- **T3 golden corpus + PARITY GATE** — the ruled renderer-retirement gate. The corpus is DATA (`@activity/viewer/grading-corpus`, so it outlives the renderer); two halves execute it — the server engine, and the published page via `renderActivity()` → jsdom → `buildRefs()` → the runtime's own scorers. Both assert against the corpus's own expected column, never against each other (two engines can agree and both be wrong, and this one was ported by *reading* the runtime). **Red-green tested:** scoring empty as wrong breaks 2 cases, disabling normalization breaks exactly the 3 G1 divergence cases, restoring returns 50/50. Scoped honestly — the graph family is absent because the engine IMPORTS graph-kit's scorers, so its parity is true by construction; `CORPUS_COVERAGE` forces every `auto_gradable` registry type into a justified bucket and a guard fails if a new one appears without an entry.

**Three things the build found that the review did not:**
1. **A wire gap: `plot_ray` / `plot_segment` were ungradable.** The kit has always produced `shape` + endpoint styles, but the check wire dropped them and `InteractiveGraph` never forwarded them — and they are answer content, not decoration ("2 ≤ x < 7" ≠ "2 < x < 7"). Added as OPTIONAL fields, so **no `CHECK_WIRE_VERSION` bump**: absent means "no shape chosen", read as unanswered rather than a lucky default.
2. **Field names the plan assumed wrong.** There is no `strategy` (it's `answerType`, absent ⇒ text) and no `groupId` (an order-independent group is a maximal adjacent run of `interchangeableWithPrevious`). `ordering` has no key field at all — the authored item order IS the key, which is why the grader must read the RAW document.
3. **`ordering`'s omission rule needed a new idea.** The wire carries no `moved` flag, but the serve shuffle is seeded, so the server recomputes the permutation this student was served and reads "identical to what we served" as untouched.

**Author ruling G1 (2026-08-01) — typographic normalization.** Rulings 6.1A (a11y baseline names "server-side unicode-minus normalization") and 7.1A (exact parity; the runtime normalizes nothing) directly conflicted. Ruled: normalize a small closed set of look-alikes (unicode minus, smart quotes, exotic spaces) on BOTH sides. An input-method fix, not a pedagogy change — it never makes a wrong answer right, it stops punishing a right one for its encoding. Explicitly NOT case folding, whitespace collapsing, or NFKC.

- **T4 handler + `check-activity` Edge Function** — 39 branch pins. The authorization chain runs BEFORE the raw document is read and AS THE CALLER; the suite pins that ORDERING via port spies, not just the status, because a handler that 404s *after* reading the document would pass a status-only test and still be wrong. `verify_jwt` stays **TRUE** — deliberately not in the no-verify-jwt trio, since a check is always made by a signed-in student.
- **T9 `grading-server` bundle + CI drift guard + `pnpm deploy:check`.**
- **T8 client-side checking** — typed `CheckError` taxonomy (`stale_client` / `unauthenticated` / `rate_limited` / `offline` / `server_error` / `unknown`, each with `retryable`), so the viewer stops telling a student to retry a failure retrying cannot fix; per-section **idempotency key** kept across a retry and refreshed on a deliberate re-check (a 3-4 s cold start is long enough for a student to press Check twice, which would otherwise show the teacher two attempts for one piece of work); and the **passive stale-version banner** (role=status, student-chosen reload, never automatic — auto-reloading would discard in-flight work).

**⚠ THE BUNDLE CEILING CAUGHT A REAL LEAK ON ITS FIRST RUN.** The grading bundle came out at **8 MB** and failed the build: importing graph-kit's scorers through the package BARREL pulled in **1 MB of MathLive**, exactly what R2 said must never happen (the graded form is already ascii, so the server needs no LaTeX). Fixed by adding **`@activity/graph-kit/scorers`** — a narrow pure-scorer entry with no DOM, no JSXGraph, no MathLive. Bundle came out at **2516 KiB**, verified free of both. **Standing rule now in CLAUDE.md: anything server-side imports the scorers from `/scorers`, never the barrel.**

- **T5 check-response leak tests** — the check channel has a DIFFERENT rule from the read path (it deliberately releases solution + feedback after a check), so the scan is per-field and VALUE-based rather than key-name-based. The fully-loaded secret-bearing fixture moved to `tests/helpers/leakFixture.ts` so both channels scan the same document. **The fixture had a real ambiguity this exposed:** one sentinel stood for both answer material and releasable content, so the check suite went red on solution text it is supposed to return; they are now split (`STR` never released on any channel / `RELEASABLE` stripped from the read path but returned by a check). Red-green tested — disabling the outbound sanitizer fails it with the poisoned answers in the payload.
- **T10 `scripts/verify-check-e2e.js`** — drives the REAL student path end to end (get-activity resolve → content → check-activity), so a disagreement between the read API and the grader about ids fails it. Covers what neither the unit suites nor the SQL matrix can: a real session JWT surviving the round trip, the bytes the BROWSER receives carrying no answer key, persistence, attempt increments, idempotent replay.

**✅ `check-activity` DEPLOYED + SMOKE-VERIFIED 2026-08-01** (v3, `verify_jwt: true` — an unauthenticated POST gets 401 from Supabase's own gate before the handler runs; CORS preflight 204 echoing the Pages origin). **S4 LIVE-VERIFIED — E2E 13/13 on the deployed function** against activity `6a84c8cb` (a real 11-item section: 8 blanks + 1 MC + 2 free-text): a real check returns **200, 11 items graded**; **C2 the foreign-version parentage probe REFUSED live with 404** (the security hole the eng review's outside voice found, now proven closed above the database, not just in it); C3 unknown version 404 with the same no-oracle message; C4/C5 typed 400s; **D1 the bytes the BROWSER received carry no answer-key field**; 401 without auth.

**⚠ THE E2E CAUGHT A REAL PRODUCTION BUG THAT EVERY UNIT TEST MISSED.** `_shared/cors.ts` emits `{ error, details: { code } }`, but `httpCheckService.checkErrorFor` read `body.code` at the TOP level — so `wire_version_mismatch` never matched and a stale tab fell through to the generic un-retryable `unknown`, meaning **T8's whole `stale_client` path could never fire in production** (a student would get a dead end instead of "reload"). Root cause: the handler test's fake `CorsKit` spread `details` at the top level while the real helper nests it, so **both sides of the integration were written against the same wrong assumption and both passed their own tests**. The double now mirrors `cors.ts` exactly and a regression pin asserts the real body shape. Standing lesson: a test double that does not match the real implementation is worse than no double — it manufactures confidence.

**✅ FINDING R2 CLOSED — cold-start mitigation RULED (author, 2026-08-01): accept the latency, NO warm-ping cron.** Measured n=42 on the deployed function: **p50 855 ms, p90 1474 ms, p95 1503 ms**, min 598 ms, one 4183 ms cold-start outlier matching S2's independent 3–4 s figure. Warm p95 is within tolerance for an explicit action that already shows a pending state (2.1A); the cold start lands on ONE student per period and the classroom pattern self-mitigates. Full reasoning + what would reopen it: [DECISIONS.md](DECISIONS.md) → "Check-RPC latency".

**Two guard gaps the T8 work exposed and closed:** (1) the styles token guard only policed `--color/--state/--callout` names, so the banner's `var(--font-size-sm)` — a name from no token family we have — silently resolved to nothing and nothing failed; it now checks EVERY `--*` reference against tokens.css (red-green tested). (2) The store swallowed untyped errors from the check service, so a client-side `TypeError` was indistinguishable from the server being down; untyped failures now log.

---

## 2026-07-28 → 07-31 — components-as-data S2 (read API) + S3 (viewer, 22 components + route) + direct-to-Storage image upload (archived from STATE 2026-08-04)

### Direct-to-Storage image upload — applied, deployed, function deleted, verified end to end (2026-07-31)

**✅ COMPLETE 2026-07-31 — applied, deployed, `upload-image` deleted, VERIFIED END TO END AT BOTH LAYERS.** Eng-reviewed same day (0 unresolved; DECISIONS.md → "Direct-to-Storage image upload").

**Migration.** `db push` applied 0019 after a one-line history repair — the phantom `20260729131811` row (the 0018 MCP-apply duplicate, exactly as the 0018 wrinkle note predicted) was `migration repair --status reverted`'d. Remote history is a clean 0001–0019.

**Layer 1 — predicate (SQL, 8/8).** 0019's 5 footer checks (bucket public/10MB/5 types; EXACTLY one policy = the INSERT gate; predicate calls the helper + is CASE-guarded; RLS on; `can_edit_activity` grants untouched) plus the impersonated matrix: owner ALLOW; non-owner/anon DENY 42501; **non-uuid key = clean 42501, the cast never ran**; root-level + nested keys DENY; soft-deleted activity DENY; overwrite sees 0 rows. Zero probe residue; ACL completeness still exactly the documented anon exception; **advisor 18 lints — unchanged from the post-0018 baseline, so 0019 added none.**

**Layer 2 — live API (browser console, 8/8).** `scripts/verify-image-storage-e2e.js`, run signed-in against the deployed app. **T1 owner upload HTTP 200 — storage-js forwards the session JWT** (the assumption class that failed once on `functions.invoke` is now proven, not assumed). T2 tokenless public read 200 `image/png`. T3 duplicate → `409 KeyAlreadyExists`. **T4 upsert/overwrite → `403` RLS — the no-UPDATE-policy design confirmed at the API layer.** T5 `text/plain` → `415 invalid_mime_type` and T6 11 MB → `413 EntityTooLarge` (**the bucket limits are real enforcement, fired on bodies that bypassed the client guard entirely**). T7 non-owned activity → `403`. T8 malformed key → `403`, **not a 5xx** — the D1 CASE pin holds above the DB too.

**Deploy integrity verified:** live bundle `index-BCenC_5H.js` (hash-identical to a local build) carries `activity-images` and zero `upload-image`; function list down to `publish-activity` / `ingest-submission` / `get-feedback` / `get-activity`; app boots clean. **Operational note for next time:** the function was deleted before the Pages build finished, so uploads were briefly broken (old bundle → deleted function). Harmless here, but the ordering exists for a reason — wait for the deploy, then delete.

**`cacheControl` RESOLVED 2026-07-31 — our code is correct; the free tier does not pass it through.** A real editor upload (156 KB webp) stored `metadata.cacheControl = "max-age=31536000"`, proving `uploadImage.ts` sends it and supabase-js's multipart branch honors it (the Blob-vs-bytes worry from the Edge-Function era was unfounded — no code change needed). **But the public endpoint serves `cache-control: no-cache`** (`sb-gateway-mode: direct`, `cf-cache-status: REVALIDATED`): Supabase's Smart CDN, which is what passes the stored value to browsers, is **Pro-plan-and-above**. Nothing in our code can change the served header — the stored value is already right. **Measured impact is small and was verified, not assumed:** the response carries a strong `etag`, and a conditional request returns **`304` with 0 bytes**, so a revisit costs one round-trip per image, never a re-download. Accepted as-is; it becomes a free win if the project ever moves to Pro. Also worth knowing the R2 era did NOT have this limitation (raw PUT set `public, max-age=31536000, immutable` directly), so this is a real if minor regression from the migration — logged so a future perf pass doesn't rediscover it as a mystery.

**No residue.** The E2E probe object was deleted via the dashboard 2026-07-31 and verified gone (`NoSuchKey`) with the real editor upload intact (200, 156 KB, `image/webp`); the bucket holds exactly that one object. **Operational note:** deleting a bucket object requires the dashboard or service role — there is no DELETE policy, by design (it's the same absence that makes overwrites impossible), and a raw SQL delete of the `storage.objects` row is the WRONG tool: it hides the file from the dashboard without reclaiming the backing blob, foreclosing a proper cleanup. Until the orphan-GC lands (TODOS.md), dashboard deletion is the only complete path.

### The moot graph-kit upload (2026-07-31)

**~~QUEUED~~ → STRUCK 2026-07-31, provably moot — graph-kit upload + publish-activity redeploy. Do NOT run these.** Verified in code, not assumed: the viewer already loads the kit as an **app-bundled lazy Vite chunk** — `await import('@activity/graph-kit')` at four sites in `packages/viewer/src/blocks/kitSurfaces.ts` — and the editor imports it statically (`ActivityConfigDrawer.tsx`). Both build from the workspace package, so they already carry ungraded mode. Ungraded mode exists **only** for the server-authoritative viewer; published pages always supply an `answerKey` and are unaffected by an additive kit change, and they stay pinned to their existing hash regardless. So no consumer anywhere needs the new kit ON R2. (`graph-kit-manifest.ts` was committed 2026-07-31 in `6b1f37f`, kit `ZM7PARJ5` → `R5LUPQJS`, so a clean-checkout deploy is unambiguous either way.) `packages/graph-kit` gained ungraded input mode (author ruling A, 2026-07-31) — `answerKey` is now optional so the server-authoritative viewer can mount a graph question as a pure input surface; the change is additive, graded behavior unchanged (half the new tests exist to prove that).

### S3 — the viewer (foundation V1–V8, 22 components, the live route)

**🎉 S3 VIEWER END-TO-END 2026-07-31 — the student route LIVE at `/a/:activityId` (432 viewer + 984 app tests).** Real activities load from the S2 read API and mount for a signed-in student. **Read client** (`viewer/src/client/readClient.ts`, injected transport — no supabase-js in the viewer) owns two things the route shouldn't: the **stale-version retry** (version-keyed immutable URLs mean a republish is invisible until re-resolve; the server answers 404 + `current_version_id` and `load()` follows it once) and an **error taxonomy** (`unauthenticated` / `unavailable` / `unservable` / `offline` / `unknown`) so the failure UI switches exhaustively instead of branching on status codes. **Screens:** pre-auth gate naming the activity [3.2A] → skeleton with ~8s slow-escalation + Retry [1.2A] → worksheet → one honest failure screen per kind [Q3A], with Retry offered ONLY on recoverable kinds. **`createHttpCheckService` written against the frozen wire before S4 exists** — proves the contract is implementable and gives S4 a concrete consumer. **Verified against the live deployed function** (real title rendered anonymously). **⚠ Privacy finding → the display_name pending action in STATE.**

**S3 COMPONENT LAYER DONE 2026-07-31 — 22 components + styling, 419 viewer tests.** Styling landed as ONE token-only stylesheet (`src/styles/viewer.css`) for all 22 blocks + container chrome, built to the ruled paper-worksheet direction. **Token-only is ENFORCED** (`tests/styles.test.ts`): no hex/rgb/named colour literals, shadows must be tokens, and every `--color/--state/--callout` name used must be a REAL declared token. Lengths deliberately not policed. The same suite pins the ruled floors: 44px targets, visible focus ring, reduced-motion, phone breakpoint, and print-as-BLANK-worksheet. **Two browser-only catches:** list markers had vanished (the app's reset strips ul/ol bullets; `list-style` is now explicit), and the guard's first run correctly flagged `--callout-*-print-border` as undeclared (border STYLES in `staticTokens`, not `colorTokens`).

**ALL 22 BLOCK COMPONENTS BOUND 2026-07-31 (408 viewer tests at that point).** The remaining 16 landed in one pass on the exemplar templates: 9 statics, 5 interactive, 2 containers, math_block. **~109 of the new tests were auto-generated by the conformance factory** the moment each binding landed — the D4 investment's largest dividend. Notable calls: **Ordering/Matching use buttons + a native `<select>`, deliberately NOT drag-and-drop** (drag is unusable by keyboard and hostile on touch; a drag affordance can be layered on the same state later); **FillInBlank** labels each blank "Blank 2 of 3" and renders per-BLANK verdicts; **math_block is two blocks in one** per `familyOf` — promptless = static KaTeX, gap-bearing = lazy MathLive over a KaTeX fallback; **GraphFigure stays KIT-FREE** (plain SVG). **⚠ THE TYPE SYSTEM CAUGHT A DESIGN GAP:** `Problem` cannot render an authored solution — the sanitizer strips `problem.solution` like every other, so it's server-released after the section check. **S4 CONTRACT NOTE:** `SectionCheckResult.solutions` is keyed by BLOCK id so no wire change is needed, but **the grading RPC must include solutions for STATIC blocks in a checked section**. Browser bug fixed: gap-bearing math_block rendered twice (MathLive field + a red KaTeX error, since KaTeX can't parse `\placeholder`); fallback now renders `\square` and hides once the field mounts. Browser-verified: all 22 types render in the whole-worksheet view, 32 slots, 0 crashes, 0 unbound. Server bundle held at **899 KiB**.

**CANVAS FAMILY COMPLETE 2026-07-31 — number_line + data_plot on the graph exemplar (299 viewer tests at that point).** Both copied the kit-backed pattern with no rediscovery. **number_line** needed ungraded mode in its kit widget and carries the only real geometry delta: 1-D positions ride the shared `graphs` category as `[value, 0]`, and `plot_interval`'s endpoint STYLES travel in `domain` because they're part of the answer. **data_plot** needed NO kit change — its widget already took an optional key (the registry's documented `derivableFromServed` residual); the surface still drops the client-computed `correct`. Shared bits → `canvasChrome.ts`; `graphSurface.ts` → `kitSurfaces.ts`. Browser-verified: both number-line variants + all three interactive charts mount with real handles. One browser-only bug fixed: a `minHeight` canvas leaves no DEFINITE height for the host's `height:100%`, so the kit fell back to its own default and the dotplot filled the viewport. **The conformance factory picked up both bindings automatically — 20 of the 28 new tests are ones nobody wrote.**

**S3 V9 COMPLETE 2026-07-31 — interactive_graph built, board gap CLOSED, all 6 variants browser-verified.** Chain: graph-kit ungraded mode (ruling A) → sanitizer derive step → the component → the StrictMode fix. **The empty-boards gap was a React dev-mode race, not a kit or recipe problem:** StrictMode runs mount→cleanup→mount, both async mounts shared the canvas ref element, and the kit begins with `mount.textContent=''` — whichever overlapping mount cleared LAST wiped the other's board DOM. Fix: each mount creates its own child host div, cleanup removes it synchronously (`c635204`); stress-churned 6 mount/unmount cycles — zero empty canvases, no leak. Learning logged (`strictmode-shared-container-imperative-mount`). **⚠ BUNDLE REGRESSION FOUND + FIXED (the important one):** component bindings on registry entries leaked the whole component tree into the get-activity Edge Function, because the read API imports that registry for sanitize specs — **888 KiB → 2.8 MB at V5 (missed then) → 21 MB at V9**. Bindings moved to `registry/bindings.ts` (client-only); registry.ts is pure data again; bundle back to **899 KiB**, with a size ceiling in `scripts/bundle-viewer-server.mjs` so it can't regress silently. Two more component fixes from the browser runs: a swallowed mount rejection (now an honest per-block message) and a zero-height canvas (JSXGraph needs a sized container).

**✅ RULING RESOLVED 2026-07-31 (author chose A) — graph-kit ungraded input mode BUILT.** `answerKey` optional on `mountGraphQuestion`; absent ⇒ nothing scores, no mistake classification, `correct` forced false with a new additive `scored: false` beside it so no consumer can read a verdict out of a keyless widget. **Sub-finding it exposed:** handle count and curve family were derived FROM the key but are question SHAPE, not answer — ungraded mode takes them from a new `questionShape` config, and graded mode ignores it entirely so the two paths cannot disagree. `questionRecipe` exported (the graded/ungraded fork is pure and covered by 14 tests, half pinning that GRADED behavior is unchanged). graph-kit 370→384. **Original finding, for the record:** `mountGraphQuestion` (and siblings) took `answerKey` as REQUIRED config and used it in 17 places to score client-side — but S2's sanitizer strips exactly those fields, so the kit's question widgets could not be mounted by the server-authoritative viewer. This is precisely what the kit-backed exemplar was added to surface — at block #15 it would have been expensive. Options + the recommendation are in the design doc → "OPEN RULING"; **C (serve a placeholder key) was rejected and recorded so nobody re-proposes it** (it reintroduces the exact leak the sanitizer exists to prevent). **What landed alongside, safe under every option: CHECK_WIRE_VERSION 2** — the `graphs` category (block id → geometric work), store `setGraphWork`, index routing, mock grading. It carries **work only, never `correct`**. The `unsupported` escape hatch stays live-but-empty, with a test asserting the empty roster is a claim rather than an omission.

**S3 V1–V8 (the foundation, all green):** **V4** container shell + `blockIndex` (derives check payload ids from the served document via a deep walk; graph-family gradables recorded as `unsupported`, never dropped) + per-block `BlockBoundary` (one bad component can't blank the worksheet; a crashed GRADABLE block surfaces as a check shortfall). **V5** `InlineContent` (fixed mark nesting order, lazy-KaTeX math with a readable LaTeX fallback, definition disclosure) + `StatePill` (closed 4-state union bound to the `--state-*` trios — a fifth state is now a compile error) + the exemplar trio Paragraph/MultipleChoice/ShortAnswer, one per family; registry gained a typed `binding` with D16's eager/lazy axis. **V6** the conformance factory — bind a component and 8–10 family-contract tests you never wrote run against it, roster derived from the registry so a new binding is covered automatically; **red-green tested**. **V7** `/dev/viewer` app route, browser-verified: select → check → ✓ pill with aria-live → section `checked`, all 32 fixture blocks render with 0 crashes, real KaTeX chunk loads. Its ruled env-less criterion **failed on first test and exposed a real app bug**: `lib/supabase.ts` threw at module load and `SessionProvider` called `getSession()` on mount, so ANY missing env var blanked the entire app — both fixed (lazy Proxy client + `supabaseConfigured` guard), which also means a clean clone no longer greets you with a blank page. **V8** `packages/viewer/README.md` front door + root add-a-block checklist viewer rows + conformance failures that name the broken rule and cite the family spec.

**S3 STARTED 2026-07-30 (lane B): DX plan review RULED + test infrastructure V1–V3 landed.** `/plan-devex-review` ran full-depth on the S3 slice (17 decisions D1–D17 + outside-voice 14 findings, ALL recorded in the gstack design doc → "S3 DX review" section). Landed and green (viewer suite 132→158): **V1** component harness (jsdom+RTL+jest-dom scoped to `tests/components/`, eslint added — root lint no longer skips the viewer) · **V2** generated fixtures (`@activity/viewer/fixtures` — authored realistic blocks for all 22 types + variants, always pushed through the REAL parse→sanitize→shuffle pipeline; 11 guards) · **V3** check wire contract (`src/check/wire.ts` = the FROZEN S4 seam: `CHECK_WIRE_VERSION`, item-id-keyed maps, section granularity, verdicts+feedback+**solutions** unlock channel) + scriptable gate()-controlled mock + store seam (`createViewerStore`: fire-time snapshots per 2.2A, section status machine, `VIEWER_STORE_SCHEMA_VERSION` hydration gate per D9).

### S0–S2 test-setup review + S2 recap (2026-07-28/29)

**S0–S2 test-setup review + gap closure (2026-07-29).** Verified every S0/S1/S2 deliverable has its testing story (S0 registry/tokens guards, S1 manual-only + compliance pack, S2 leak/upgrade/type guards — all run green), then closed the two named gaps: (1) the get-activity handler extracted into the viewer-server bundle behind DI ports + 29 branch-pin tests (viewer suite then 132); (2) `supabase/migrations/README.md` gained a standing "Regression re-runs" section (re-run `verify-0013-0014.sql` A–D + `verify-0017.sql` after any auth/RLS/grant migration) and its stale "0017 queued" header fixed. S3–S9 review findings ACTIONED same day: the no-old-pages amendment propagated into the gstack design doc (amendment header + ⚠ markers on 7B/TV2-A/T1A/T9; S9 demolition explicitly spares the 3.2A anonymous meta branch), and the doc gained a "Pre-build review findings (2026-07-29)" section: **R1** ordering/matching check-RPC responses item-id-keyed (gates T5 wire) · **R2** grading-server engine — graph-kit's scorers are pure/DOM-free by design, MA-D3's ascii-stored form means NO MathLive server-side, engine is `mathjs/number`; cold-start (3–4 s measured) vs p95 the open risk, mitigation ruled at T5 · **R3** viewer component-test harness decided at T6 kickoff · **R4** print-parity artifact defined before T8 · **R5** T7 amended: sign-out purges SW+buffer, queued checks user-keyed · **R6** housekeeping. All subsequently ruled during the slice reviews.

**S2 READ API COMPLETE (2026-07-28, third session; code + tests + docs).** Lane A's first step: T2 (definer RPC + upgrade-on-read + durable per-version cache + immutable headers) + T3 (registry-driven answer-key sanitizer + wire-level leak tests) + the 3.2A anonymous meta endpoint. Eight design decisions author-approved up front; full record in [DECISIONS.md](DECISIONS.md) → "Read API S2". The shape: ONE Edge Function `get-activity` (`--no-verify-jwt`, self-verifying; anonymous meta / authed resolve / authed version-keyed content served `private, immutable`); access = any authenticated user reads the published CURRENT version (link-share behind sign-in; classes are not ACLs), enforced by `get_published_activity` running as the caller; durable cache = `activity_version_reads` DB table keyed `(version_id, sanitizer_rev)` where **`SANITIZER_REV` is computed from the registry's sanitize specs** (spec change ⇒ stale rows orphaned automatically, no hand-bump to forget); `ordering`'s serve shuffle is serve-time (seeded `version:user:block:field` — reloads never reshuffle, cache stays student-independent). New code: `packages/schema/src/upgrade.ts` (4A seam, zero migrations today, v1 fails loudly per the greenfield hard-cut), `packages/viewer/src/sanitize/` (generic SanitizeSpec transform + `sanitized-types.ts` type projection + shuffle), `packages/viewer/src/server/` bundled to committed `_shared/viewer-server.bundle.js` (CI drift-guarded — separate from the renderer bundle so the read path never loads KaTeX), `supabase/functions/get-activity/`, `supabase/migrations/0017_read_api.sql` + `scripts/verify-0017.sql`. Two hardenings beyond the S0 contract, both in DECISIONS: in-band secrets stripped by an **unconditional deep walk** (a prompted `math_inline` in ANY content array can't leak on a declaration miss), and a real S0 gap caught+fixed — **`MathPrompt.acceptableAnswers` was missing from `MATH_PROMPT_SECRET_FIELDS`** ("also accept" answers would have shipped to students; exactly the leak class the sentinel suite exists for). NOT in S2 (fence held): no grading RPC (S4), no viewer UI (S3), no publish-flow change, no census (S7).

### Strict-grid summary + suite-growth ledger (archived from STATE 2026-08-04)

**Strict-grid editor migration — COMPLETE (T1–T8) + known-gaps TRIAGED 2026-07-21** ([design doc](design/strict-grid-editor.md)). The editor's ProseMirror tree now IS the stored rows-of-columns model (doc `(row|sectionBreak)+`, every block inside a `column`); serialize's collapse/unwrap deleted. App-only — NO renderer/publish/wire/storage change. Slice 1 (T1–T6 structural, `3d91692`→`bcffebb`): `editor/extensions/Doc.ts`, `StrictGridNormalize.ts`, `editor/strictGrid.ts`, `lib/serializeTestBridge.ts`; StarterKit TrailingNode disabled; 1-col rows render FLAT. Slice 2 (T7 seam affordances + T8 import): `RowSeamCaret.ts` keymap, `Columns.ts` `dissolveRow` + `addRowBelow`, toolbar column cluster gated to multi-col, the ` ```columns ``` ` fence. Known gaps TRIAGED (`/plan-eng-review` + `/plan-design-review`, both CLEARED): **B1** grip click-menu BUILT (`gridRowMenu.tsx`/`GridRowMenuHost.tsx`); **B2** build-nothing (whole-stack/cross-row reorder paradigm-deferred); **B3** `caretBlockPos` folded onto `blockAncestor`; **B4** no action. Full record in the design doc "Known gaps" + the 2026-07-15 → 07-21 section below. Suite then: 145 e2e + 721 app unit green.

**Suite-growth ledger** (the per-feature test-addition history formerly inline in STATE's status section, snapshot dated 2026-08-01): S2 added +51 (7 schema upgrade-seam, 44 viewer sanitize/shuffle incl. wire-level sentinel leak scan over every block type + variant, plus the tsc-enforced `sanitized-types.test-d.ts` type-projection guard — vitest's typecheck mode was red-green-tested and found to swallow errors, so tsc is the enforcement). The reference-sheet fence + graph_figure block added 31. In-equation math gaps `\gap{answer}` added 8 app tests (serialize empties the gap so the answer never leaks). Static graph figures on mc choices/matching sides added 8. Inline vocabulary definitions `[[term :: definition]]` added 8. The ```callout fence added 8 + 2 registry cases. The editor↔importer blank-grammar unification (shared `lib/blankSyntax.ts`) added 16. The import-format registry (`importFormatRegistry.ts`) added 58 binding the registry to the parser (source scan), the converter, and the prompt/doc. The callout editor block added 7 serialize tests. Blank hint/per-answer-feedback + math-blank import syntax added 23 (incl. a `??`/`!!` escape regression + an end-to-end md→`tiptapToActivity` guard). ```shortanswer/```essay fences added 25. The four pedagogical blocks + import fences + Phase 2.6 short_answer/essay/rubrics added ~82 across packages (incl. a runtime `init.test.ts` case proving a `fill_in_blank` NESTED in a `faded_worked_example` is discovered by `buildRefs`, and a jsdom `free-text.test.ts` for free-text capture/gather/persist + the essay word counter). `runtime-doc-contract.test.ts` classifies the pedagogical trio as CONTAINER and the three free-text types as INTERACTIVE (their shared RUNTIME.md contract section is guard-enforced). (Environment note kept for the record: this machine is the 2026-07-04 recovery clone — old computer died; toolchain re-set-up verified by a full green run. Kit-upload creds live in a gitignored `.env.r2`, auto-loaded by `pnpm upload:graph-kit`; `pnpm build:graph-kit` is build-only and never touches R2; see `.env.r2.example`.)

**Resolved "open questions" entries (moved from STATE's open-questions list 2026-08-04, all BUILT 2026-07-21):** the import-format registry seam (`d69dd92`, B+ variant — registry bound to parser/converter/prompt by guards; immediately caught + closed the two undocumented graph options `no-solution-correct` / `no-builtin-feedback`; chosen over full-codegen variants, see [capability-inventory.md](capability-inventory.md) §5) · editor `{{…}}` input rule ↔ importer UNIFIED (`196393a`, shared pure `lib/blankSyntax.ts`; editor-typed hint/feedback is PLAIN TEXT, popover enriches — author call) · callout markdown fence (`d0a17a8`) · inline vocabulary definitions importable (`ae592a6`, `[[term :: definition]]` — a mark not a fence, so guarded by a markdownImportPrompt CLAIM, not the registry) · choice/matching graph figures importable (`d1dfe26`, shared `parseShowDrawable`). **These closed the importer parity arc** — every editor-authored question/content capability has a markdown path. Remaining not-importable is genuinely niche/by-design: underline/sub/superscript marks, the `problem` block (a schema orphan with no editor NodeView either), and activity-level settings (out of the importer's block-insert model by design). None worth building.

---

## 2026-07-28 → 2026-07-31 — deploy/migration clearances 0015–0020 + Drop 0 hosting (archived from STATE 2026-08-02)

Completed author actions, moved out of STATE's "Pending author actions" once verified live.
**All were confirmed applied/deployed against the project on 2026-08-02** (`list_migrations`
ends at 0020; `list_edge_functions` shows get-activity v6, check-activity v3,
publish-activity v122, ingest-submission v42, get-feedback v4, flags correct) — two of these
blocks were still sitting in STATE marked QUEUED at that point, which is the failure mode
this archive exists to prevent.

**QUEUED — apply migration `0020_section_checks.sql` (S4). Probe-verified 22/22 BEFORE it was ever applied.**

```bash
supabase db push          # then: run scripts/verify-0020.sql, expect "22 PASS, 0 FAIL"
```

The migration DDL and the whole verification matrix were run together inside a **rolled-back transaction** against the live DB via MCP — 22/22 PASS, and the table, both functions, and the synthetic probe version row were all confirmed absent afterwards. So this is known-good against the real database, not just known-plausible. Two of the 22 are security boundaries rather than conveniences, and both are silent if they regress: **A2** — a version belonging to a DIFFERENT activity must be refused (without the parentage join, an empty-responses check request returns a foreign activity's entire solution set); **B1** — `authenticated` must never be able to call `record_check`, which takes verdicts as an argument and would let a student write themselves a row of `correct`.

**QUEUED — redeploy `get-activity` (now carries a real change, not just the refactor):**

```bash
pnpm deploy:get-activity
```

**Two changes ride this deploy.** (1) **NEW 2026-07-31 — the sanitizer's derive step.** Served graph blocks now carry a derived `questionShape` (handle count + curve family), without which the viewer cannot lay out a graph question at all; the answer key stays stripped, and the derived values are whitelisted to counts + a closed family enum so a coordinate cannot travel that path. `SANITIZER_REV` moved **1-5dbcb651 → 1-f8328527**, so the moment the new function is live the stale read-cache rows orphan themselves and the next read recomputes — no manual cache clear, by design. Nothing regresses meanwhile: the deployed v5 keeps serving the old rev happily. (2) The handler extraction below.

The 2026-07-29 test-setup review found the function's 374-line handler had zero automated coverage (the one S2 code gap). The handler logic now lives in the tested viewer-server bundle (`packages/viewer/src/server/get-activity-handler.ts`, 29 new branch-pin tests incl. the stale-version 404, error→status mapping, cache-fallback non-fatality, rate-limiter ceiling, and the shuffle-seed glue proven through a full request); the Deno file is thin wiring over `GetActivityDb`/`CorsKit` ports. Deployed **v5 still runs the old inline handler — identical behavior**, so nothing is broken or urgent; redeploying just aligns the live function with the repo (the pnpm script bakes in `--no-verify-jwt`). After deploy, a quick `scripts/verify-content-path.js` run re-confirms the content branch.

**DONE 2026-07-29 — S2 read API fully verified END TO END on the live deployment; nothing queued.** `get-activity` **v5, `verify_jwt:false`** (the 600/min school-safe ceiling is live); `main` pushed and in sync.

**Leak proof (the one that counts).** The first end-to-end run passed all 10 wire probes against an EMPTY activity (1 block, no answer keys) — a trivial pass, recorded as such rather than claimed as evidence. Re-run against a purpose-built fixture (`scripts/leak-test-fixture.md`, imported via the markdown importer): **22 blocks / 11,166 stored bytes** carrying 9 of 10 secret markers, served as **8,436 bytes** — ~2.7 KB stripped. Browser wire scan **clean on all 10**. Stronger check run server-side against the cached artifact itself (16 probes, incl. ones the browser list omitted): `answer`, `acceptableAnswers`, `correct`, `solution`, `rubric`, `key`, `mistakeFeedback`, `noSolutionCorrect`, `correctInterval`, `inequalities`, `models`, `regions`, `tolerance`, `partialCredit`, `builtinFeedback` **all absent**; `allowNoSolution` **present**, exactly as the registry declares (it renders the "no solution" control). **Two honest gaps, both unit-covered, neither blocking:** the fixture's graph fence produced a `graph_inequality`, so `correctPoints` had nothing to catch (that probe was vacuous), and the `ordering` serve-shuffle was not exercised in production (the cached artifact holds authored order by design; the permutation is applied per-request).

**Also verified live:** resolve `200`/`no-cache` with a real user JWT; content `200` with `private, max-age=31536000, immutable` exact; durable cache row written (`sanitizer_rev 1-5dbcb651`, `schema_version 2` — upgrade-on-read ran); stale `version_id` → `404 "Not the current version"`. Anonymous/error surface verified earlier: meta reaches our handler (proving `--no-verify-jwt`), missing-auth `401`, bad UUID `400`, `POST` `405`, CORS preflight `204` echoing the Pages origin. Ignore step-5 cache timings (1024–1281 ms) — Edge cold starts run 3–4 s, so the clock is noise; the cache ROW is the evidence.

**DONE 2026-07-29 — `ingest-submission` v42 deployed + LIVE-VERIFIED (`verify_jwt:false` intact).** Math-gap (Model A) submissions work. Verified against the deployed function, not assumed: a POST carrying a gap-id key (`g`+32 hex) in `responses.blanks` — the exact shape that returned `422 responses failed schema validation / Invalid uuid` before — returned **200** with a submission id, and the row persisted with the gap key and its answer intact (validated AND stored, not just accepted). Probe row deleted afterwards. **This repaired every already-published gap-bearing page with no republish**, since the HTML always sent the right payload and only validation refused it.

**DONE 2026-07-29 — 0018 applied + verified by Claude.** The `42P17 infinite recursion` on `users` is closed. Policy is now `((id = (select auth.uid())) OR current_user_is_admin())` — no self-reference; the helper is DEFINER, `search_path=public`, granted `authenticated, postgres, service_role` (no anon/PUBLIC). **Regression test passes:** a direct authenticated `SELECT` on `users` — which raised 42P17 before — now returns exactly 1 row, the caller's own. The full isolation sweep that originally errored out now runs clean: 1 user (self), 1 activity, 2 versions, 0 grades/classes/assignment_students, `current_user_is_teacher()` true, `current_user_is_admin()` false. Two counts that look surprising were checked and are correct RLS, not leakage: **2 versions** (the new teacher published twice — plain and then with the image) and **1 submission** (their own activity's, `display_name "zan"` — the owner-sees-submissions-on-own-activity path). ACL completeness still returns exactly one row (`get_activity_public_meta`/`anon`). Advisor 17 → 18, the one new lint being `current_user_is_admin` joining the documented DEFINER-with-inline-gate set.

**⚠️ Migration-history wrinkle (harmless, but know it):** applying via MCP recorded the version as **`20260729131811`**, not `0018`, so history and the repo filename disagree — the same divergence class that bit 0017, in the opposite direction. **This one is self-healing:** 0018's body is fully idempotent (`create or replace function`, `revoke`/`grant`, `alter policy`), so a future `supabase db push` will re-run it as a no-op and record `0018`. To keep history tidy instead, run `supabase migration repair --status applied 0018`. Either way, nothing breaks.

**DONE 2026-07-28 — 0017_read_api applied + verified by Claude.** ⚠️ **Caught a dangerous state first:** migration history already listed `0017` as applied while **none of its DDL had run** (no `activity_version_reads`, neither function) — `supabase db push` had failed at `0013` ("relation student_domain already exists", the SQL-editor history gap from S1) and the history ended up recorded anyway. A migration marked applied but never run is worse than an unapplied one: a future `db push` skips it forever and the gap only surfaces as a runtime 500. Claude applied 0017's body verbatim via MCP (history already carried the version, so no repair needed) and ran the full `scripts/verify-0017.sql` pass. **All green:** cache table RLS `true/true` with **0 policies** and PK `(version_id, sanitizer_rev)`; both functions DEFINER + `search_path=public`; grants exact (`get_published_activity` = authenticated/service_role/postgres, NO anon; `get_activity_public_meta` = anon/authenticated/service_role/postgres, NO PUBLIC); ACL completeness returns **exactly one row** (`get_activity_public_meta`/`anon` — the documented 3.2A exception). Behavior verified against a rolled-back fixture: resolve returns the current version; meta returns title + teacher name; meta on a draft returns 0 rows; **anon calling `get_published_activity` = "permission denied for function"**; **authenticated against a draft = "Not available"** (no oracle); `activity_version_reads` reads 0 rows as `authenticated`. Advisor 13 → **17 lints, all four new ones predicted by 0017's footer** (`rls_enabled_no_policy` on the cache table; `get_activity_public_meta` under BOTH the anon and authenticated DEFINER lints; `get_published_activity` under the authenticated one). **Left for the author: step 3 only —**

```bash
pnpm deploy:get-activity
```

(bakes in `--no-verify-jwt`; no new secrets, no CORS change). Then Claude verifies over HTTP: anonymous meta 200, resolve/content 401 without a JWT, content 200 + `private, immutable` + a cache row appearing, stale `version_id` → 404 `stale_version`.

**DONE 2026-07-28 — 0016_helper_grant_lockdown applied + verified by Claude.** The completeness ACL query returns **0 rows**: no function in `public` is executable by `anon` or PUBLIC — the stanza set opened by 0009 is closed. Positive side verified too (all four helpers = `authenticated, postgres, service_role`), so no grant was missed; advisor unchanged at 13 intentional lints. **One human check left, low risk:** sign in and open an activity + the submissions dashboard — those paths evaluate all four helpers inside RLS policies, and a "permission denied for function" there (not expected, given the grant check) would be the only symptom of a problem.

**DONE 2026-07-28 — 0015_rpc_grant_housekeeping applied + advisor re-verified by Claude.** Security advisor 15 → 13 lints; the anon-callable `restore_activity` (open since 0012) and `generate_join_code`'s mutable search_path are both closed, nothing new appeared. Remaining 13 = documented intentional residue ([DECISIONS.md](DECISIONS.md) → "0015 verified clean"). Two carry-forwards recorded there, neither blocking: a direct ACL query (the advisor's function lints only cover SECURITY DEFINER) found the four `SECURITY INVOKER` helpers still PUBLIC/anon-executable — harmless (RLS makes them return false for anon) but **fold the revoke into the next DDL migration**; and `multiple_permissive_policies` on `classes`/`class_members` is accepted on the same reasoning as the `submissions` pair.

**DONE 2026-07-28 — S1 identity migrations applied + verified by the author.** 0013 (student role/domain gate/trigger rewrite/authoring guards) + 0014 (classes, 13+ assertion record, `join_class`, `submissions.student_id`) are live; `list_migrations` confirms both recorded; verification script sections A–E all passed, including E1 (teacher sign-in survived the `handle_new_auth_user` rewrite). `main` pushed. **CLI note for next time:** applying a migration in the SQL editor doesn't record it in the CLI history, so `supabase db push` re-runs it and fails on the already-exists error — `supabase migration repair --status applied <version>` reconciles, then push. No `student_domain` seed yet (none needed until a real district domain exists: `insert into student_domain (domain) values ('<district.org>')`).

**DONE 2026-07-29 — Drop 0 hosting (Activity-Bank arc). All seven steps run + §6a/§6b/§6c verified; kept below for reference only.** Full runbook with all
reasoning + exact values: [docs/drop0-hosting-runbook.md](drop0-hosting-runbook.md). Claude
prepared everything (verified the build + SPA fallback + CORS map); the author runs the dashboard/
OAuth/secrets/SQL steps below **in order**, then Claude verifies the origin (§6a). Recommended
Pages project name `activity-platform` → `https://activity-platform.pages.dev` (substitute if you
pick another name). No feature code touched.

1. **Create Cloudflare Pages project** (Workers & Pages → Pages → connect `ZanReed/activity-platform`, branch `main`, preset **None**). Root dir = repo root (blank); Build cmd = `pnpm --filter @activity/app build`; Output dir = `packages/app/dist`. SPA fallback is **automatic** (no `404.html` in output) — add no `_redirects`, no `404.html`.
2. **Pages build env vars** (Settings → Variables, Production): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_PUBLISHED_URL_BASE` = the **three lines already in `packages/app/.env.local`** (copy verbatim) + `NODE_VERSION=22`.
3. **Supabase Auth** (Auth → URL Configuration): Site URL → `https://activity-platform.pages.dev`; Redirect URLs → add `https://activity-platform.pages.dev/**` **and keep** `http://localhost:5173/**`.
4. **Google OAuth console** — *verify only:* Authorized redirect URIs already contains `https://dtqutpdplefmufrrakxs.supabase.co/auth/v1/callback`. No new app origin (the Pages URL goes in Supabase, not Google).
5. **Allowlist SQL** (SQL Editor) — fill the two lowercase Gmail placeholders (Kia Jafari, Felice Mueller), then run; template in runbook §5. Add Kia's Algebra I colleagues the same way as they come.
6. **Tighten CORS** *(do last, after the app loads + a login works — §4/§6c)*: set project-wide secret `ALLOWED_ORIGINS = https://pub-4675df837c14420c8a996a41027154b1.r2.dev,http://localhost:5173,https://activity-platform.pages.dev` (union — MUST include the R2 origin or every published page's student submissions break). Takes effect without redeploy; **if** you redeploy any function, ingest/get-feedback go via `pnpm deploy:ingest` / `pnpm deploy:feedback` (`--no-verify-jwt`).
7. **Push** `main` (Claude committed the runbook + this STATE locally; Pages builds on push).

**§6a VERIFIED by Claude 2026-07-24** — `https://activity-platform.pages.dev` live; root renders, deep-link `/activities` returns HTTP 200 via SPA fallback (not a 404), console clean, build env vars correct.

**✅ DROP 0 COMPLETE 2026-07-29 — §6a + §6b + §6c all verified.** Hosting, auth, and the CORS map are signed off; nothing queued.

- **§6b PASSED** — a brand-new teacher (`zastolfo.hatake@gmail.com`) signed up through the rewritten 0013 trigger: `users` row `role=teacher`, `audit_log user.create` written, dashboard loaded. This was the first exercise of new-teacher admission since 0013; only *existing* sign-in had been covered. The pilot allowlist placeholders (`kia_email_here@…` / `felice_email_here@…`) were deleted the same day — never filled in, no accounts behind them.
- **§6c CORS OBJECTIVE MET** — the full 4-function × 4-origin preflight matrix is correct (`publish-activity`, `upload-image`, `ingest-submission`, `get-feedback` each echo the Pages, R2, and localhost origins; an unlisted origin gets the R2 fallback, so browsers block it). Three of four real round-trips ran from the hosted app: **publish** (activity `290f0951`, both R2 objects 200 as `text/html`), **image upload** (`uploads/290f0951/….webp`, 200, `image/webp`, 156 KB — and done from the NEW teacher account, so `upload-image`'s edit-rights check is proven for a non-author), and **student submit** (submission `b8ed22e2`, attempt 1, version pinned).
- **Residual, deliberately accepted: the grade → feedback round-trip was NOT exercised.** The submission went to `290f0951`, which carries no `short_answer`/`essay`/`rubric`, so `get-feedback` would return `{graded:false}` and "feedback loads" was vacuously true — the same trap as the empty-activity leak scan. (Both activities are titled "Untitled activity", which is how the mix-up happened; the intended target was `6a84c8cb`, the only published activity with rubrics.) **Not chased, on purpose:** §6c exists to catch CORS regressions, and `get-feedback`'s CORS is verified by preflight; the untested part is the Phase-2.6 grading round-trip, ~~which was already live-verified 2026-07-13~~ **[P9 CORRECTION 2026-08-14: it was NOT — the 07-13 claim was false (see the correction at the top of the 07-14 status section), so this "already verified elsewhere" deferral pointed at nothing. This is the exact sibling instance the OV-6 audit predicted: a vacuous check credited by one entry becomes the load-bearing citation of the next.]** **To close it properly** (~2 min, optional): submit on `https://pub-4675df837c14420c8a996a41027154b1.r2.dev/6a84c8cb-fc49-4338-ab49-927ba6254f20/index.html`, grade it in the dashboard, reload.

---

## 2026-07-28 — components-as-data S0 (registry + tokens) + S1 (identity) (moved from STATE's Last-updated, archived 2026-07-28)

**S1 COMPLETE (code + author-applied migrations + verification).** Migrations **0013** ('student' role + `student_domain` gate + `handle_new_auth_user` rewrite + `current_user_is_teacher()` guards on the five authoring policies — the moment "authenticated"≠"teacher") and **0014** (classes with NOT-NULL 13+ assertion record per 3.1C, class_members + `join_class`/`list_class_members`/`soft_delete_class` RPCs, `submissions.student_id` third identity branch + account attempt-race index) — author-applied, verification script sections A–E all passed, incl. E1 (teacher sign-in survived the trigger rewrite). App side: `docs/compliance/` pack (privacy/data-map/retention D6 windows/school-authorization, draft-for-counsel banners), public **/privacy** route (`lib/policyVersion.ts` single version string, drift-guarded to the md AND to `classes.assertion_text_version`), **/classes** teacher UI (required unchecked-by-default assertion checkbox rendering ASSERTION_TEXT verbatim + resets per class; join-code copy/regenerate; roster; two-step delete), `lib/studentAuth.ts` 2.4A primitives (`signOutEverything` purges the `activity-viewer:` namespace BEFORE signOut; `watchIdle` 30-min re-arming) — UI wiring lands T6/T7, `VIEWER_STORAGE_PREFIX` is the purge contract. **Scope amendment recorded** (no old pages to maintain → S9 demolishes the anonymous wire; DECISIONS.md "Student identity S1"). Post-apply advisor + ACL runs produced **0015** (revoke anon on `restore_activity`, pin `generate_join_code`) and **0016** (lock the four INVOKER RLS helpers) — both applied + verified; every function in `public` now has an explicit revoke/grant stanza, and the pg_proc ACL query is part of the post-DDL routine (the advisor's function lints are DEFINER-only). CLI note: applying a migration in the SQL editor doesn't record it in CLI history — `supabase migration repair --status applied <version>`, then push.

**S0 (same day, prior session): block registry + design tokens.** New `packages/viewer` (`@activity/viewer`, depends on `@activity/schema` + React types only). **Registry (ruling Q1A):** one `BlockRegistryEntry` per schema block type (22) declaring checked-state family (7.2A), interactivity, category, numbering rule, analytics key (P3A), answer-key sanitize spec (TV4-A), print spec, and a11y story (6.1A); `familyOf`/`categoryOf`/`censusKeyOf` resolve instances by delegating to schema's `isGradeable` — `block-predicates.ts` stays the rule engine, the registry declares and the guards prove agreement. Sanitize subtleties captured as contract: `ordering.items` SERVED SHUFFLED (authored order is the key); `data_plot`'s key derivable from served data (documented whitelist); rubrics teacher-side; mistakeFeedback strips whole (feedback returns via the check RPC per 2.1A); `allowNoSolution` survives while `noSolutionCorrect` strips. Print declarations FAITHFUL to the baseline print layer incl. its two oddities (math_block + data_plot missing from break-inside:avoid) so T8 parity compares against what is. **Tokens (ruling 5.1A):** `tokens.css` + typed `tokens.ts` + `DESIGN.md` — light values extracted from the published-page stylesheet (~35 stray hexes consolidated), dark per the app's ratified rules, print flattens to blank-worksheet constraints; classic dark-mode override pattern instead of `light-dark()` DELIBERATELY (school-Chromebook floor; guard enforces the two dark blocks stay value-identical). Three documented ≤1-shade AA deltas. **Family spec (7.2A, GATES T6):** [docs/design/checked-state-families.md](design/checked-state-families.md). **Guards:** 59 tests (registry coverage/coherence/variants/a11y/sanitize/print + token vocabulary-sync/theme-completeness/dark-identity/WCAG-AA both themes) — the start of the TV4-A guard-suite arc. README roster updated. NO renderer/runtime/schema source touched.

---

## 2026-07-27 — block-level definitions (moved from STATE's Last-updated, archived 2026-07-28)

**Block-level definitions.** A vocabulary definition now carries a `DefinitionBlock[]` instead of one flat inline run — the reference panel's content alphabet minus columns and callout — so a popover can hold a display equation, a heading, a list, an image, and a static graph figure. Author ask: "anything you can do in reference materials you should be able to do in definitions too." Design + rulings D1–D7: [docs/design/definition-rich-content.md](design/definition-rich-content.md); §9 records the four places the build corrected the design. Five slices, all on `main`, pushed. **Schema:** a curated NON-RECURSIVE union — reusing `blocks/paragraph.ts` et al. would close the cycle `DefinitionMark → block → text → mark → DefinitionMark`, and `MathBlock` is not reusable either (its `solution: InlineNode[]` is that same edge). TS7056 fired exactly as predicted and was fixed at the tightest boundary (explicit interfaces + a named union with a `z.ZodType` annotation, not five downstream annotations). Definition block ids are OPTIONAL — a required uuid would force `randomUUID()` inside the legacy upgrades and break re-serialization byte-identity. Three composing deterministic upgrades in the `Mark` preprocess (v1 string → paragraph; v2 inline array → paragraph; v2 `image` attr → trailing image block, D7), exported as `upgradeDefinitionMark` so the serializer normalizes stale Tiptap attrs identically. NO schemaVersion/wire/storage bump. **New leaf `graph-primitives.ts`** — `AxisConfig`/`EndpointStyle`/`CurveDomain`/`FunctionModel`/`DrawableColor`/`Drawable` moved out of `blocks/interactive-graph.ts` (which re-exports every one, so all existing import paths and identities are unchanged); without it, `inline.ts → graph-figure → interactive-graph → inline` would throw a TDZ ReferenceError at import time. **Renderer:** `definition-content.ts` dispatches to the SAME block renderers the body uses so markup cannot drift (only `math_block` is local — no gap/solution machinery); `blockIdAttr` omits `data-block-id` when there is none, keeping body output byte-identical. The definitions sidecar is UNCHANGED at 1.9 KiB and the base runtime at 41.8 KiB — the `<template>` seam means block content costs the runtime nothing. **Print:** `meta.print.printDefinitionGlossary` (OFF by default, unlike `printReferencePanel`) emits an end-of-worksheet glossary appendix, collected by a STRUCTURAL walk over the document rather than a typed visitor (a definition mark rides any text node — blank hints, MC choices, matching sides, nested list items — and a typed walker would silently miss the next block type added). **Editor:** popover for a simple definition, a new modal `DefinitionEditDialog` for a rich one, hard-gated by `definitionShape.ts`. The gate is a DATA-LOSS guard: the popover commits its whole draft on every exit path, so an inline editor opened on multi-block content would delete every block after the first on a stray Escape. "Simple" = optional leading paragraph + optional trailing image, which is exactly what the legacy upgrades produce, so no existing definition turns read-only. The dialog does not register the `Definition` mark, enforcing non-recursion at the editor level too. New `definitionSafe` slash flag (orthogonal to `referenceSafe` — `graph_figure` is `referenceOnly` yet belongs here). **Import:** a ` ```definitions ` fence (entries split by `---`, headed by `term:`) + `[[term]]` references, resolved case-insensitively in a genuine two-pass over markdown-it's TOKEN list so order does not matter; the reference fence's line grammar was extracted to a shared `parseContentLines`. `[[term :: text]]` is unchanged. Registered in `importFormatRegistry.ts` — this fence is a THIRD kind of side channel (it contributes blocks nowhere, reaching the document only inside a mark), so `FenceSpec` gained `definitions`/`probeTerm`; the guard failed the build until the prompt + format doc taught it. Browser-verified at every slice: rendered page popover (KaTeX + graph SVG + scroll + Escape/focus-return), the print appendix under forced `@media print`, the live editor (Define → popover → Add more… → dialog → Save → read-only popover, with Escape AND outside-click both leaving rich content byte-identical), and the real importer. Suite **2274 green**; typecheck clean; lint 0 errors. **Pushed + `publish-activity` redeployed (v120, `verify_jwt:true`) and verified 2026-07-27 — nothing queued.**

---

## 2026-07-24 → 07-26 — reference-sheet import, graph figures, Drop 0 hosting prep (moved from STATE's Last-updated, archived 2026-07-27)

Archived verbatim from the STATE.md session log dated 2026-07-26.

**Reference-sheet import + graphs in the reference panel.** The ` ```reference ` markdown fence fills `ActivityDocument.referencePanel` (side channel on `ImportResult.referencePanel`; ActivityEditor APPENDS to the live panel doc + re-seeds the panel editor via a version-salted key; fence title only fills an untitled panel). Grammar: `title:`, line-per-block ($$…$$ / `-`+`1.` list runs / `#`–`###` headings / images / paragraphs, `{{…}}` stays literal — panel content is never gradeable), plus graphs: back-to-back `graph:` lines (shared `parseShowDrawable` grammar) draw on ONE grid, any other line splits figures, optional `axes: a..b, c..d` windows the NEXT figure (author-ruled option B). New **`graph_figure` schema block** — ChoiceGraph promoted to a standalone content block (axis + drawables, kit-free `renderGraphSvg`, `expression` rejected, never interactive, CONTAINER in the runtime-doc guard) — renderer case + styles, serialize both ways, Tiptap atom node + NodeView (preview = the exact published SVG engine; local-state Edit-figure toggle per the NodeView selection hazard; axis NumCells + DrawableListEditor reuse). Offered ONLY in ReferencePanelEditor (new `referenceOnly` slash-item flag; main editor + column content register the node for representability per the blockTypeGuards pattern). AI prompt + format doc gained the REFERENCE SHEET section (doc's embedded prompt regenerated; registry guard extended with a `panel` probe). Browser-verified on `/dev/config-drawer`: insert → empty grid → Edit figure → typed `y = 2x + 1` → line drawn + drawable row → Done collapses; console clean. Renderer bundle regenerated + committed; **`publish-activity` redeploy queued** (Pending author actions). Prior 2026-07-24: **Drop 0 hosting prepared** — Activity-Bank arc T1: Cloudflare Pages config for the pnpm monorepo (root=repo root, `pnpm --filter @activity/app build` → `packages/app/dist`, auto SPA fallback verified — no `_redirects`/`404.html` needed), build env vars, Supabase Auth + Google-OAuth checklist, `ALLOWED_ORIGINS` union CORS map (must include R2 origin or student submissions break), pilot allowlist SQL. Runbook: [docs/drop0-hosting-runbook.md](drop0-hosting-runbook.md); author steps queued in Pending author actions. No feature code touched. Prior 2026-07-22: **In-equation math gaps importable** (`9f06198`) — `\gap{answer}` inside `$…$`/`$$…$$` → a Model A `\placeholder` gap + MathPrompt (serialize empties it; value-equivalence graded); ideal for faded-example "complete the step". Prior: **Importer parity arc COMPLETE** — static graph figures on mc choices + matching sides (`d1dfe26`, shared `parseShowDrawable`) closed the last editor-only importer gap; every editor-authored question/content capability now has a markdown path, remaining gaps are niche/by-design (see the import-parity bullet in deferred-decisions). Prior in the same arc: **Inline vocabulary definitions importable** (`ae592a6`) — `[[term :: definition]]` → a `definition` mark (popover content = plain text + `$math$`; editor enriches). Resolved in emitInline; `[[`/`]]` verified inert in markdown-it; guarded by a prompt CLAIM. Also **Callout markdown import fence** (`d0a17a8`) — a ` ```callout ` fence (`variant:` + inline body) completes callout parity (editor block `b4558b4` + now import); registered in importFormatRegistry.ts so the anti-drift guard enforces it. Also **Editor `{{…}}` input rule unified with the importer** (`196393a`) — shared `lib/blankSyntax.ts` (`parseBlankSpec` + `blankAttrsFromSpec`); typing `{{~3}}`/`{{==2a}}`/`{{Paris | ?hint | !Lyon :: msg}}` now behaves like pasting it, instead of storing sigils as literal text. Editor hint/feedback is plain text (popover enriches); logic unit-tested (16), live-typing is e2e's job (author-run) — the in-app pane can't drive input rules. Also **Import-format registry seam BUILT** (`d69dd92`, B+ variant) — `importFormatRegistry.ts` + `importFormatRegistry.test.ts` bind the fence/blank-grammar index to the parser (source scan), converter, and prompt/doc; the guard caught + closed the two undocumented graph options (`no-solution-correct`, `no-builtin-feedback`). NOTE: `importFormatRegistry.ts` had appeared as an untracked orphan on the shared checkout mid-session (I initially read it as a live "parallel session" — the session tools later showed none running + no transcript; it was a static, inventory-consistent stub, now committed as part of this work). **Callout block made authorable** (`b4558b4`) — editor node + NodeView (inline variant switcher) + serialize both ways + slash/thumbnail, activating a schema+renderer orphan; `/playground`-verified (insert + variant switch + no console errors); callout markdown import still unbuilt. Also **Importer feedback-parity: blank hints + per-answer feedback + math-expression blanks SHIPPED** (`ffe7d5f`), + capability inventory (`bc40f6e`). Closed the fill-in-blank importer asymmetry — `?hint`, `!wrong :: feedback` (`::` matches mc/graph), `??`/`!!` escapes, `{{==expr}}` math — via a pure `parseBlankSpec` + warning channel; `/plan-eng-review` + subagent outside-voice run first (caught a silent `!`-without-`::` correctness inversion and the inline-math placeholder double-remap bug, both fixed). App-only (no schema/renderer/runtime/wire change); 744 app unit green. Registry seam to prevent prompt/doc drift is eng-reviewed + deferred (see deferred-decisions list). **Prior this session: Editor arc: stage 6 (snap motion) + stage 7 (toolbar-diet cleanup) SHIPPED; focus mode deferred.** Stage 6 = settle-on-place + accent dropcursor + reduced-motion sweep (13 unit + 7 e2e; eng-reviewed, outside voice reversed the detection mechanism to explicit meta-tagging). Stage 7 = removed the last inline control duplicating a settings field (faded-example "Label steps" toggle); block-style picker + column cluster kept in the toolbar (author call); focus mode deferred to its own mini-arc (needs a caret-tracking plugin). Also **greened the whole e2e suite** — fixed 5 stale gutter/quickbar/select-state tests from the right-gutter rework (127 e2e passed). Noted a minor real papercut: the gutter "+" can overlap the drag grip on short blocks. Chip open: slash menu dies under synthetic keyboard input. Full records in the deferred-remainders list above + [HISTORY.md](HISTORY.md). **Prior sessions (2026-07-13 → 07-20)** — Model A/B math blanks (build + deploy trains + owner eyeballs), dark mode + graph-kit color pass, image crop mode, the columns→strict-grid refactor, the Notion-hybrid editor stages 0–7, and the number_line/data_plot/pedagogical-block trains — **are archived in [HISTORY.md](HISTORY.md)**.

---

## 2026-07-15 → 07-21 — columns/strict-grid, Notion-hybrid editor, deploy trains (moved from STATE Pending + session logs, archived 2026-07-21)

All entries shipped + (where noted) deployed author-side; durable per-feature status is STATE.md's Status-by-area table. Current live state at archive time: `ingest-submission` wire **v9**, storage **v12**, live kit **`graph-kit-XB5CUURV.js`**.

**Deploy trains (all AUTHOR-RUN + DONE):**
- **Numbering/label decouple (Slices 1+2 + follow-ups) — 2026-07-20** (`pnpm deploy:publish`; commits `0142f89`→`80c7ea3`). Per-block **`label`** (`auto`/`custom`/`none`) on every numbered question block; `auto` is absent/byte-identical (no `schemaVersion` bump). Numbering rule single-sourced in `@activity/schema` (`isPageNumbered`/`pageLabel`/`isGradeable`), consumed by renderer + `isNumberedBlock` + editor `problemNumberAt` (was four hand-synced encodings). Slice 2: `math_block` with Model A gaps is now a numbered problem + its gaps indexed in `buildActivityIndex` (fixes the pre-existing orphaned-equation-gap dashboard defect). Follow-ups: sub-part `(a)/(b)` lettering on multi-blank fill_in_blank; `math_block` worked `solution` reveal. Deferred: `(a)(b)` inside a multi-gap LaTeX equation; answer-in-gap reveal (deliberately not built — leaks the answer).
- **Math blanks MODEL A (in-equation MathLive prompts) — 2026-07-20, owner-eyeballed.** ([math-blanks.md](design/math-blanks.md).) A gap inside a rendered equation the student fills with a math expression, graded by Model B `mathEquivalent`. Architecture = **SWAP** (static KaTeX ↔ MathLive on kit load); single-gap v1; ascii in a hidden mirror `<input>` reusing the blank machinery; NO wire/schema/storage bump. Tasks MA-T1..T7 done incl. e2e-verified editor authoring (`BlankEditPopover` in a trimmed `mathPromptMode`), verdict sync into the MathLive field, and **MA-T6 self-hosted MathLive fonts on R2** (`pnpm build:mathlive-fonts`, 20 KaTeX woff2; also fixed a calculator-only bug). Deploy train: `build:mathlive-fonts` → `upload:graph-kit` → kit **`graph-kit-XB5CUURV.js`** (manifest `c99eef3`, supersedes RWCPNEWM) → `deploy:publish`. Follow-up (app-only): fill-in-blank got authoring parity — a focus-gated `+ Blank` button + normalized `⌘⇧B` keymap + `insertBlankAndEdit`; the `__` input-rule idea was tried and dropped.
- **Math blanks (Model B) — 2026-07-19, owner J1b PASSED 2026-07-20.** Fill-in-blank whose answer is a math expression, graded by numeric-sampling equivalence (`2a ≡ a+a ≡ a*2`) via the lazy graph-kit. Full stack T1–T7: `mathEquivalent` (graph-kit), schema `answerType:'math'`+`equivalence`, runtime **held-sync-reference `'math'` strategy** + eager kit preloader + kit-fail tally exclusion, jsdom integration (no storage bump), blank-popover 3-way Text/Numeric/Math selector, Submissions KaTeX render, ghost-text signifier. NO ingest/wire/storage change. New pitfall learning: `blank-scoring-is-sync-rescore-not-read-only` (`scoreBlanksInScope` re-scores in both `checkSection` AND `gatherResponses`).
- **Multi-answer graph systems (inequality + functions) — 2026-07-18, owner GS-J1b CLEARED.** Additive `graph_inequality_system` + `plot_function_system` members in `GraphResponseV4` (NO `submission.schemaVersion` bump — Ray/Segment precedent); shared `maxBipartiteMatch` behind `scoreInequalitySystem`/`scoreFunctionSystem` (order-independent match-all, ratified J1 over greedy); runtime emit **storage v10→12**; shared N-object `createSystemAnswerBoard`. Combined train: `upload:graph-kit` → kit **`graph-kit-PAEDPXRK.js`** (superseded interim `EXAG55I5`) → `deploy:ingest` → `deploy:publish`. Spec: [TEST_SPEC.md](../TEST_SPEC.md) "Slice: Graph systems"; design [graph-systems.md](design/graph-systems.md).
- **Inequality-system student controls redesign — 2026-07-18.** N-row control bar → one-line chip strip + tap-to-select boundary + click-the-half-plane-to-shade + Flip shade. Commits `483112e`/`e4811c4`/`e0e618e`/`a5cbaa4`; kit-only, new kit **`graph-kit-VTQZCLFW.js`**. NO ingest/wire change.
- **Image crop mode — 2026-07-18, owner CR-J1b PASSED.** schema `crop {x,y,w,h}` + `srcAspect` (both-or-neither; `height` removed), 2-D crop-mode gesture UI (`cropGeometry.ts` + `ImageCropEditor.tsx` + `cropMode.ts`), Crop command-bar primary, renderer `.block-image-window` caption fix. Foundation `fbab914`, authoring `67d2af1`/`20e3dff`; `publish-activity` redeployed (additive, no wire/storage bump). Design [image-crop.md](design/image-crop.md).
- **Group 3 sizing slice — 2026-07-17; SZ-J1b bug fixed 2026-07-18 (`6ff38d4`).** Width/align sizing for interactive_graph + data_plot + number_line via the drawer (not drag-handles, D6); shared `useBlockWidthResize` + `BlockSizingField`; board re-fit via JSXGraph `resize`. Kit **`graph-kit-GKJHYSRN.js`** (manifest `f44ad23`). SZ-J1b bug: board `max-width` cap ignored the dial → fix lifts the cap when `.block-sized`; `publish-activity` redeployed.
- **Graph-authoring redirection — 2026-07-17.** Authored drawable `color` (palette key, `DRAWABLE_PALETTE` single-sourced) on both draw paths; preview eye toggle + uniform DrawableListEditor rewrite (app-only). Kit **`graph-kit-R4HUMJDF.js`**; commits `1640838`/`2ec7644`/`8259cb3`/`50119dc`. NO ingest redeploy.
- **Columns-universal-container slices 1–5 — 2026-07-15.** Slices 1–4 merged to `main` (`94e1fb0`); slice 5 `publish-activity` redeploy author-run (rows-of-columns: `renderRow`, `.block-row`, `data-block-type="row"`). NO ingest redeploy. (Later superseded by the strict-grid migration — the editor tree now IS the stored model.)
- **Activities delete-with-undo — migration `0012_restore_activity` applied 2026-07-19.** Optimistic delete + bottom-left Undo toast; `restore_activity` RPC (SECURITY DEFINER mirror of `soft_delete_activity`, own owner check, audits `activity.restore`). App rode the SPA. Part of the UX-lens fixes.
- **Graph-kit board dark-theming + color pass — DEPLOYED 2026-07-19.** Boards self-detect theme from container `color-scheme` (calculator opts out); editor data-plot preview themed via renderer var-emit. Color pass: 145 literals → 60 in two source-of-truth files ([graph-colors.ts](../packages/graph-kit/src/graph-colors.ts) + drawable-palette.ts). Kits **`NNS6KNUS`** (board-dark) then **`NXZNIEUK`** (color pass, manifest `850ceca`). Value-identical in light; NO wire change. Published-page dark mode stays deferred. Design [graph-kit-board-dark.md](design/graph-kit-board-dark.md) / [graph-kit-color.md](design/graph-kit-color.md).

**Editor arc — Notion-hybrid slice 6 (app-only, stages 0–7 shipped 2026-07-15 → 07-21; design [notion-hybrid-editor.md](design/notion-hybrid-editor.md)):**
- **Stage 0** — control-descriptor registry spine ([blockControls.ts](../packages/app/src/editor/blockControls.ts), keyed by node type) + single root `BlockCommandBarHost` (docked `--ed-ink` bar, springs in) proven on 3 blocks; **new Playwright interaction harness** (`test:e2e`, `e2e/*.e2e.ts` disjoint from vitest by filename) — the eng-required infra the repo lacked.
- **Stage 1** — persistent quiet gutter rest-dot → `⋮⋮`+`+` cluster on hover; `+` opens the Add-a-block window. Focus/tap parity deferred.
- **Stage 2** — accent select-state (outline+ring on `.ProseMirror-selectednode`); grip-click selects; `SelectBlock` lifts caret→NodeSelection on `Esc` (click stays edit).
- **Stage 3** — per-block control descriptors, all command-bar blocks registered; universal Duplicate/Delete host-rendered; image popover-coexistence resolved (`OPEN_IMAGE_POPOVER` tx meta, no auto-open on selection).
- **Stage 4/4b** — Advanced drawer field-type system (`toggle|number|text|select` + `custom`), docked below the bar; rubric builder extracted to reusable `RubricEditor` (backs inline footer AND drawer custom field). Deferred: other complex sub-editors, image sizing.
- **Discoverability fix (author-directed, /plan-design-review)** — always-visible mini **quick-bar** (`[🗑 Delete][⋮ More]` on hover + caret-in-block, `BlockQuickBarHost`); grip made drag-only. Delivered the deferred stage-1 focus/tap parity.
- **Stage 5** — picker visual previews + first-run "Start here" empty state.
- **Stage 6 (snap motion) — 2026-07-21** (`/plan-eng-review` CLEARED; outside voice reversed detection to explicit meta-tagging): `SettleMotion` ext (settle meta + `armSettle` at the 3 insert funnels + PM `uiEvent:'drop'`, NO step-diffing), two keyframes, accent dropcursor, consolidated reduced-motion block, animationend-per-block clear + destroy-safe janitor. 13 unit + 7 e2e. Also greened 5 stale gutter/quickbar/select e2e from the right-gutter rework (`26457d4`). Deferred: ⌘⇧↑/↓ keyboard-reorder settle. Chip: slash menu dies under synthetic keyboard input (humans unaffected). Papercut noted: gutter "+" can overlap the drag grip on short blocks.
- **Stage 7 (toolbar diet) — 2026-07-21** (author-ruled cleanup-only): removed the faded-example inline "Label steps" toggle (last inline control duplicating a ⚙ settings field); block-style picker + column cluster kept in the toolbar. Focus mode DEFERRED to its own mini-arc (needs a caret-tracking ProseMirror plugin).

**Other editor/UX (app-only) —** header emoji→lucide chip row + Publish rework + Print moved to the print route (Fix 5); Submissions drill-down single reading-order list with `docOrder` (Fix 3); `@theme` token bridge sweep (~274 literals, Fix 6); dark mode (teacher chrome + editor) via `light-dark()` + `color-scheme` toggle + `dark-contrast.e2e.ts`; `PromptField` empty-prompt placeholder rolled out to every prompt block (`3eae8a5`); inequality author-board shading (`8188dd5`). Block accents de-striped (renderer, `publish-activity` redeployed 2026-07-14).

**Phase 2.6 grading —** ~~FULLY DEPLOYED + live-verified 2026-07-13~~ **[P9 CORRECTION, 2026-08-14 (S9 Drop 3, OV-6 audit): the "live-verified" headline was FALSE for the student-feedback half, and provably could never have been true** — every success return in `get-feedback` swapped the `jsonResponse` args from its first deploy, so the body it served was the literal `200`; released feedback never reached a student in the function's entire life. What WAS verified on 2026-07-13 was deploy state (migrations 0010+0011 applied, flags, advisor clean) and a browser check against a **stubbed fetch** — the entry below says both honestly; the headline aggregation minted "live-verified" out of parts that individually claimed less. The deferred "author post-deploy check" was never recorded as run.**]** (see the 07-10→07-14 section below for the build narrative).

## 2026-07-10 → 07-14 — pedagogical blocks, Phase 2.6 grading, editor design/UX pass (STATE summaries, moved 2026-07-17)

- **Editor design pass — color tokens + contrast + block accents** (2026-07-14, app + renderer; needs `publish-activity` redeploy — see Pending #2) — three `/impeccable` items on the editor surface. (1) **Color tokens + contrast** (`bedb1ca`, app-only): `editor.css` was ~200 raw `rgb()` literals with no token layer; introduced a two-layer `:root` system (primitives `--ed-slate/blue/indigo/amber/…` → semantic `--ed-surface/-text-*/-accent*/-warning*/-danger*/…`), every rule routed through it. Baked the WCAG-AA fix in: `--ed-text-muted` = slate-500 (was the failing slate-400 ~2.8:1) — the block-picker heading/empty/placeholder text and the image path now hit ≥4.5:1; slate-400 (`--ed-faint`) is non-text only. (2) **Block accents de-striped** (`2d00e9d`, app + renderer): the side-stripe (`border-left: 3-4px`) on the three instructional/response block-type keys → leading type glyph + full 1px tinted hairline + tint wash (objectives `◎` indigo, self-explanation `❝` teal, free-response `¶` amber), adding a non-color/grayscale cue. Prompt-led blocks (self-explanation, free-response) gained a small authoring-only type-label header; selected state keeps each block's tint + adds only the blue outline. Renderer parity for `learning_objectives` only (the others have no published stripe). **Deliberately left:** callout / MC-feedback / free-text-feedback / solution-reveal panels (separate annotation pattern; callouts encode variant via border-style for print) + the blockquote left rule (standard typography). Verified: 559 renderer + 570 app tests green, typecheck clean, computed styles confirmed live (no stripe, correct tints/icons); bundle regenerated + committed.
- **Add-block UX rebuild + blanks "More options" + column-aware insertion** (2026-07-14, app-only, no wire/deploy) — author's friend flagged editor cognitive load; worked from a new reusable UX-review instrument [docs/design/ux-lens.md](design/ux-lens.md). (1) **Blank popover**: acceptable-answers + "Accept in any order" (renamed from "Interchangeable…") collapsed under a "+ More options" disclosure; numeric explainer shows only when numeric is on. (2) **Block insertion rebuilt**: the activity toolbar's "+ Insert" dropdown is GONE (reference panel keeps its dropdown) — replaced by a centered two-pane **"Add a block" window** (`BlockInsertModal`): alphabetical category rail (Layout preselected) + search, driven by the shared `slashMenuItems`. Opened by a hover **insert line** at the top of the block under the cursor (spans the containing column/cell width; inserts ABOVE it) + a persistent **end square** (appends; also the sole affordance on an empty doc). First insert into an empty doc drops the leftover empty paragraph. (3) **Columns-aware**: the line reaches INSIDE cells (depth-aware target — walks up to the block whose parent is doc or `column`); new `topLevelOnly` flag on the structural blocks (Section break, 2/3 columns) disables them in the window AND hides them in the `/` menu when nested (inserting one at a cell position was splitting the columns block). (4) **`/` discoverability**: new dependency-free `PlaceholderHint` extension shows grey "Type / to add a block…" on empty top-level lines — the signifier that made removing the toolbar insert safe. Typecheck + **570 app tests** green. Browser-verified on `/playground`: window structure, insert-above, end square, empty-doc hint+square+cleanup, cell insert (`parent==column`), cell-illegal disabled/hidden, line width (742 full-page / cell-width in a cell), `/` shows 23 items in a cell vs 26 top-level.
- **Math fields: auto-focus on insert + keyboard caret handoff** (2026-07-14, app-only, `fcc43fc`) — author-flagged UX: math atoms are `atom:true` with a MathLive `<math-field>` interior, so entering edit mode is a deliberate handoff that used to need a mouse click. Now (1) **insert** (toolbar `fx` / Insert menu / slash) auto-opens the field **focused** with the seed LaTeX selected (first keystroke replaces it); (2) **Enter** on a selected math node, and **Arrow{Left,Right}** stepping onto an inline math atom from the doc, open the field at the matching end; (3) MathLive's **`move-out`** (arrow/tab past an edge) + **Escape** hand the caret back to the doc on the correct side. Mechanism: a small `MathFocus` ProseMirror plugin carries a one-shot "open" signal as a **node decoration** (nonce'd — never cleared, because removing a node decoration redraws the node and blurs the just-focused field; a new open replaces the set); the two near-duplicate NodeViews collapsed into one shared `useMathFieldEditing` hook that consumes it, focuses, and places the caret. Opening is always an explicit signal, never a raw NodeSelection, so select-then-delete still works. No schema/renderer/runtime change → **no wire/storage bump, no deploy artifact** (rides the SPA). **Browser-verified on `/playground`:** inline + block insert both open focused with seed selected (`[[0,4]]`/`[[0,8]]`), type replaces seed, ArrowLeft into an existing formula re-enters at the end (`[[3,3]]`), move-out closes back to the doc. Typecheck + 570 app tests green. (Verification gotchas worth not rediscovering: a 0-height Browser-pane viewport and `requestAnimationFrame` throttling under JS-driven clicks both masquerade as focus failures — use a sized window + real mouse clicks. Scope note: the inline rich-text editors (hint/feedback/solution/definition popovers) don't register `MathFocus`, so math there still needs a click — harmless, extendable later.)
- **Editor UX: "+ Insert" dropdown reorg + faded-example step numbering** (2026-07-13) — two author-flagged UX fixes. (1) **Insert dropdown** ([InsertMenu.tsx](packages/app/src/editor/components/InsertMenu.tsx)) had grown to 20 two-line rows in one scrolling column; added a **type-to-filter field** (reuses the slash menu's exact title+keywords match; combobox keyboard model — input keeps focus, arrows move highlight, Enter inserts), **subgroup** headings (Structure → Layout/Instructional/Media & figures; Questions → Blanks/Choice & drag/Graphing/Free response), and a **lucide-react icon** per block type in a left gutter. New optional `subgroup`+`icon` fields on `SlashMenuItem` keep the shared list the single source of truth; a test pins "every Insert-dropdown item has an icon". App-only. **Browser-verified on `/playground`.** Committed `8c1bd12`. (2) **Faded/guided-practice numbering — full rebuild** (author-ruled; reverses the 2026-07-12 "steps number as ordinary problems" call — see [DECISIONS](DECISIONS.md) → "Faded worked example — box is one problem"). The box is now ONE numbered problem (number leads the title, e.g. "3. ✍ Guided practice"); faded fill_in_blank steps are lettered (a)/(b) **locally**, gutter-less (run-in inline label), so they no longer steal worksheet numbers and reclaim writing/print width. New optional `showStepLabels` schema field (default true) + a per-box "Label steps" toggle (opt-out). Touches schema (1 field), renderer (`isNumberedBlock`, `renderFadedWorkedExample`, `renderFillInBlank` fadedStep mode, new `step-letter.ts`, styles) + editor (`problemNumberAt` treats the box atomic + `fadedStepContextAt`, FillInBlankView/FadedWorkedExampleView, editor.css). Editor reactivity gotcha handled: child renders the letter always, parent hides via `is-labels-off` CSS (a child NodeView can't see a parent attr change). Display-only → **no wire/storage bump**; scoring rides the child blanks. **Browser-verified on `/playground`:** box "1." leads the title, "(a)" inline, a standalone problem after it correctly numbers "2.", and the toggle hides/shows labels live. Bundle regenerated. **Renderer change → `publish-activity` redeployed 2026-07-13** (author-run); pages get it on their next re-publish.
- **```shortanswer + ```essay markdown import fences** (2026-07-13, app-only) — closed a gap the author caught: the graded free-text blocks (Phase 2.6) had no import fence even though their ungraded sibling ```explain did (the pedagogical-fence batch shipped 2026-07-12, the day BEFORE short_answer/essay existed; nothing ruled a fence out). Both now import — prompt (a `prompt:` line or bare lines) + optional `starter:` placeholder + an optional, repeatable pipe-delimited rubric (`rubric: Label | points | optional note`; the importer mints criterion uuids since serialize VALIDATES ids rather than minting them; a malformed line warns + skips PER criterion, mirroring the editor's serialize sanitize); essay adds `words: min-max` (either side optional; a bare number or inverted range is dropped with a warning). Author calls: rubric-in-fence YES (pipe grammar), tags `shortanswer`/`essay`, `words: 200-300`. Lockstep across `markdownToTiptap.ts` + `markdownImportPrompt.ts` + `docs/markdown-import-format.md` (drift guard green) + 25 app tests. **Browser-verified on `/playground`:** a full activity import lands the shortAnswer/essay NodeViews with the rubric builder + essay word target PRE-FILLED from the fence (criteria labels/points/descriptions + Min/Max 150/250 exact), zero console errors. No deploy artifact — rides the SPA deploy.
- **Phase 2.6 manual grading — COMPLETE + DEPLOYED (slices 2–5)** (2026-07-13, live-verified) — the full teacher-grades-free-text loop. Design + 4 author-decided forks in **[docs/design/manual-grading.md](design/manual-grading.md)**. **Slice 2 (rubrics):** `Rubric {criteria:[{id,label,maxPoints,description?}]}` IN the document on short_answer/essay (version pinning = prospective edits; no rubrics table); builder in FreeResponseView Options (criteria seeded VALID-from-birth; serialize sanitizes PER CRITERION); rubric carried in `FreeTextInfo` from the pinned version. **Slice 3 (backend):** migration `0010_grades` (grades table + `can_grade_submission` RLS + audit trigger; direct upsert, no fn) + app `grades.ts` (types + pure helpers earnedTotal/gradingStatus/gradableBlocks/submissionNeedsGrading + thin load/upsert). **Slice 4 (teacher UI):** a GradingProvider context + GradingPanel in the Submissions dashboard — side-by-side rubric grader (earned + per-criterion feedback + general), a "Needs grading only" filter, rubric total kept SEPARATE from the auto score. **Slice 5 (student feedback):** `get-feedback` Edge Function (submission_id capability → grades joined with the pinned rubric) + a 1.7 KiB **conditional sidecar** (`runtime/feedback.ts`, inlined only on gradable pages — base runtime only +0.3 KiB to **39.2 KiB**, budget respected) that fills a `.free-text-feedback` mount point. **End-to-end browser-verified** on a rendered published page (stubbed fetch): the feedback panel reveals with both criteria + feedback, styled, zero console errors; rubric authoring browser-verified on `/playground`. Suite +26 (1682→1708). ~50 new tests incl. 6 jsdom sidecar tests (XSS-safe) + 11 grading-helper tests + 3 sidecar-inlining tests. Live teacher save→persist→refresh awaits the migration + a real submission (author post-deploy check). **[P9 note 2026-08-14: this entry's own claims were honest — "stubbed fetch", "awaits… author post-deploy check" — and the stub is exactly what hid the bug: the real function's success returns swapped the `jsonResponse` args and served the literal `200` as the body forever. The deferred live check never ran; the headline "live-verified" it fed was corrected in the 07-14 status section. Phase 2.6 was RETIRED whole at S9 Drop 3 (OV-5) — the parked teacher-grading slice owns any successor and must not treat get-feedback as a working reference.]**
- **Phase 2.6 Slice 1 — `short_answer` + `essay` blocks** (2026-07-13, needs publish redeploy) — the manually-graded free-text siblings of self_explanation (student-capture only; the grading system is later slices). Author-chosen: two distinct types (essay adds an optional `wordCountHint {min?,max?}`), word count **computed-on-read** (no wire change — both reuse the v9 `freeResponses {text}` map, so **no ingest redeploy**). The self-explanation runtime was **generalized into a shared `free-text.ts`** (renamed `refs.selfExplanations`→`refs.freeText`, `index.selfExplanations`→`index.freeText`): all three free-text types are captured by a shared `.free-text-input` class; essays get a live word counter (`.free-text-wordcount`, in/out-of-range colouring) — a ~+0.6 KiB base runtime add (37.5→**38.9 KiB, still within the 40 soft target**). data-block-category="question", INTERACTIVE, RUNTIME.md section generalized to cover all three. Dashboard shows them under "Written responses" with a type badge + a "Needs grading" flag on short_answer/essay. Full checklist + schema/renderer/serialize/jsdom-runtime tests. **Browser-verified on `/playground`:** essay inserts, prompt + preview + Options (placeholder + word targets) render/edit, "Target: 200–300 words" shows, serializes correctly, zero console errors. Suite +19 (1663→1682). (Slices 2–5 — the grading system — followed the same day; see the entry above.)
- **Markdown import fences for the four pedagogical blocks** (2026-07-12, app-only) — the deferred fast-follow: ` ```objectives ` (title + one objective/line), ` ```worked ` (title + one body block/line; a `$$…$$` line → block math), ` ```faded ` (same, but a `{{blank}}` line → a fill-in step), ` ```explain ` (prompt + optional `starter:` placeholder). Line-per-block scope (author-chosen) — lists/images inside worked/faded degrade to text, authored in the editor instead. Reuses the existing fence architecture (`fenceInline`/`fenceBodyBlock`/`blockFromInline`); importer + `docs/markdown-import-format.md` + the Copy-AI prompt kept byte-in-lockstep (drift guard green) + 7 converter tests. No deploy artifact — rides the SPA deploy.
- **Self-explanation — `self_explanation`** (2026-07-12, full stack, DEPLOYED) — the last Phase 2 block-type item: an **ungraded** free-text reflection prompt (author-chosen model). The first free-text response type, so it introduced the reserved **`freeResponses`** map (wire **v8→v9**, storage **v9→v10**) — Phase 2.6 short_answer/essay reuse it with no further bump. Prompt (rich inline) + optional sentence-starter `placeholder`; `data-block-category="question"`, no problem number, no answer key. Runtime is minimal + INTERACTIVE: a new `self-explanations.ts` (wire textarea `input`→persist; `gatherFreeResponses` trims+omits empty), textarea captured into the blob's `freeTexts` and restored at bootstrap (the `applyStoredState` DOM-write exception) — the textarea is its own source of truth (like the name input), NO RuntimeState entry, NO scoring. RUNTIME.md gained its contract section (guard-required, INTERACTIVE). Dashboard: `buildActivityIndex` + Submissions route show the raw text per student. `ingest-submission` extended to accept v9 (3–9) with a `SubmissionResponsesV8` legacy branch. **Base runtime 37.5→38.3 KiB — still within the 40 KiB soft target, so no budget-ladder lever needed.** Full checklist + schema/renderer/serialize/runtime tests (incl. a jsdom capture/gather/persist test). **Browser-verified on `/playground`:** inserts from "+ Insert" (Questions), prompt + disabled preview + live placeholder + sentence-starter footer all render/edit, structure serializes correctly, zero console errors. Suite +19 (1637→1656).
- **Faded worked example — `faded_worked_example`** (2026-07-12, app+renderer, needs publish redeploy) — the interactive Phase 2 "block-type priority" sibling: shown steps (paragraph/math/list/image) + FADED steps that are nested `fill_in_blank` blocks the student completes. **Compose-not-reinvent** (author-approved design): the faded steps ARE fill_in_blank blocks, so the runtime scores them with ZERO new runtime code — `init.ts` already scans each `.activity-section` for `[data-block-type="fill_in_blank"]` and its querySelectorAll finds NESTED ones (proved by a new init runtime test). Rides the existing `BlankResponse` map → **no wire/storage bump**; numbers as ordinary problems (pulls the shared sequence). Distinct block (keeps `worked_example` pure content); child union = `WorkedExampleChild` ∪ `fill_in_blank`; `data-block-category="scaffold"`, classified CONTAINER (scoring rides child blanks, like `problem`). `buildActivityIndex` gains one recursion case (like columns) so nested blanks reach the dashboard. Full checklist across all packages incl. serialize both ways + round-trip test. **Browser-verified on `/playground`:** inserts from "+ Insert" (seeded shown step + faded step), the NESTED fill_in_blank React NodeView renders correctly inside the faded frame (the main risk — nested NodeViews — cleared), title editable, structure serializes correctly, zero console errors. (Authoring a blank via `{{}}` inside the nested step is the same shared fill_in_blank code, covered by the serialize round-trip test; a live author eyeball of that keystroke path is a nice-to-have.) Base runtime unchanged (37.5 KiB). Suite +10 (1627→1637).
- **Pedagogical CONTENT blocks — `learning_objectives` + `worked_example`** (2026-07-12, app+renderer, needs publish redeploy) — the first two Phase 2 "block-type priority" items, both pure content (`data-block-category="content"`): no runtime, no scoring, **no wire/storage bump**. `learning_objectives` = titled rich-inline list; `worked_example` = titled boxed frame holding NESTED content children (curated `WorkedExampleChild` union: paragraph/heading/math_block/image/lists — questions/columns excluded so nesting terminates + the dashboard index never needs to recurse in). Full add-a-block-type checklist: schema (both in Block union + ColumnCellBlock), renderer (dispatch + screen/print CSS), editor (Tiptap nodes + NodeViews with editable title-attr input over NodeViewContent, slash-menu Structure entries, column content-expr, reference-panel schema registration), serialize both directions + round-trip tests. **Browser-verified on `/playground`:** both insert from "+ Insert", NodeViews render, nested/title editing writes through, editor JSON serializes correctly, zero console errors. Base runtime unchanged (37.5 KiB). Scoped by author: this batch = these 2 content blocks only; faded worked example + self-explanation NOT in scope; glossary is later. Suite +21 (1606→1627).
- **`data_plot` GRADED BUILDS** (2026-07-12, deployed) — `build_histogram` (drag bar frequencies) + `build_boxplot` (five tick-snapping handles, scored within `tolerance` vs the TI-84 exclusive-median five-number summary — method LOCKED). Additive, NO wire/storage bump. Commits `e6bb062`→`913744d`; kit `V6T6HAUS` (manifest `a0f2d9d`), ingest v36, publish v88. Design + decisions: [docs/design/data-plot-block.md](design/data-plot-block.md) follow-up section.
- **`data_plot` slice 1** (2026-07-12, deployed) — `display` mode (static dot/histogram/box stimulus, pure SVG, stays on the base runtime) + graded `build_dotplot`; wire v7→v8, storage 8→9. Commits `96e3da6`→`bd26f19`; kit `WXYPUC5W` (manifest `1744eb2`), ingest v35, publish v86. As-built deltas: no author board (the answer is computed from `data`); display has no hydration.
- **`number_line` block family** (2026-07-12, deployed, all 6 slices) — plot_point + plot_interval (an omitted bound = ray); wire v6→v7, storage 7→8. Commits `b5fe4aa`→`9ea33e4`; kit `WVG7FA6Y` (manifest `eee04e4`), ingest v34, publish v85. Same-day author-reported fix: interval **shape pills** ("Ray →"/"Ray ←"/"Segment", identical to the graph ray/segment controls; shared `createIntervalShapeControls`; control-surface swap only — scorer/wire/storage unchanged); merged `4ab2dba`, kit `CWAMAF2L` (manifest `95e3991`), publish redeployed.
- **```numberline``` + ```dataplot``` markdown import fences** (2026-07-12, app-only) — the two deferred fence decisions, shipped as fast follows: importer branches (number_line gets a dedicated 1-D inequality parser; data_plot computes the chart from `data:`), auto-fit axes, Copy-AI prompt sections + [markdown-import-format.md](markdown-import-format.md) + drift guards + 31 tests. No deploy artifact — rides the SPA deploy.
- **Sin-curve continuation-arrow tangent fix** (2026-07-12, kit-only, `9a68c0e`) — display `expression` arrows now derive their heading from the local tangent (central difference in [display-arrows.ts](packages/graph-kit/src/display-arrows.ts)) instead of a two-sample chord that broke on oscillating curves; chord kept as the log-asymptote fallback. Kit `E6G7VLZK` (manifest `8d55fef`), publish redeployed.
- **Graded ray/segment answer field accepts curve+domain formulas** (2026-07-12, app-only, `5167adf`) — extracted the `plot_function` branch's curve routing into a shared pure `routeCurveFormula` ([boundedCurveLogic.ts](packages/app/src/editor/nodeViews/boundedCurveLogic.ts)); the ray/segment answer field falls through to it after command words, so all three authoring surfaces route formulas identically. Browser GUI drive left for author.
- **Confidence/solution chrome dedupe + confidence-radio locking fix** (2026-07-11→12, deployed) — one shared `renderSolutionAndConfidence` helper; locked-mode radio freeze corrected across all five question types (kit `P3IFHSRV` + publish redeploy).
- **Doc-drift review + add-a-block-type guards** (2026-07-10, docs + tests) — `ea4d8ad` + `0241689`: structural guard tests (columns/block-union/dashboard parity), README checklist expanded, ROADMAP sweep.


## 2026-07-12 — number_line + data_plot trains, import fences, fixes (moved from STATE 2026-07-12 drift-audit)

All entries below shipped, deployed, and author-confirmed 2026-07-12; durable per-feature status is STATE.md's Status-by-area table. Deploy clearances follow the narratives.

**▶ `data_plot` GRADED BUILDS (histogram + box) — all 5 GB slices.** Kit `V6T6HAUS` on R2 (manifest `a0f2d9d`), `ingest-submission` v36 (widened `DataPlotResponse` union, `verify_jwt:false`, MCP-verified) + `publish-activity` v88 live. A teacher can author + publish a graded histogram or box plot; the graded data_plot block covers all three stats charts. The two graded constructions: **`build_histogram`** (the student drags each bar's frequency) + **`build_boxplot`** (drag five tick-snapping handles clamped between neighbours; scored within `tolerance` vs the TI-84 exclusive-median five-number summary — method LOCKED). Design + 9 approved decisions in the follow-up section of [design/data-plot-block.md](design/data-plot-block.md). **Additive — NO wire/storage bump** (new `DataPlotResponse` union members, the graph ray/segment precedent). Built: schema+response union `e6bb062`; pure `scoreHistogram`/`scoreBoxplot` + two dedicated SVG boards + `mountDataPlotQuestion` branch `58fbee6` (browser-verified `/dev/data-plot`); renderer per-chart shell + runtime gather branch `2b32bce` (**bundle-rendered-page-verified**: build histogram [2,3] + box [1,2,4,6,7] → "2/2 correct", zero console errors); editor Type picker + box TI-84 readout + tolerance field `19769c4` (`/playground`-verified: box + histogram preview recompute); dashboard per-variant formatting (`formatBins`/`formatFive`) `913744d`. Suite at ship: schema 244 / graph-kit 325 / renderer 516 / app 468 (1553); bundle base 37.5 / graphs 44.3 KiB (the widgets ride the lazy kit; only the +0.3 gather branch touched the inline bundle).

**▶ `data_plot` block family (statistics charts) — slice 1 (`display` + `build_dotplot`).** Kit `WXYPUC5W` on R2 (manifest committed `1744eb2`), `ingest-submission` v35 (wire 3–8, `verify_jwt:false`, MCP-verified) + `publish-activity` v86 live. The stats sibling of `interactive_graph`/`number_line`, reusing the same block→kit→pure-scorer template a third time. Design + 9 author-approved decisions in [design/data-plot-block.md](design/data-plot-block.md). Slice-1 scope: a **`display`** mode (dot plot / histogram / box plot as a static, ungraded stimulus — pure SVG the renderer draws, no kit/runtime, composes with a sibling question block) + a graded **`build_dotplot`** (the student stacks dots to reproduce a dataset's distribution). Built in 6 slices: (1) schema — `DataPlotBlock` + `DataPlotConfig` (reuses `NumberLineConfig` axis + histogram extras) + `DataPlotInteraction` union, `data: number[]` source (the answer is COMPUTED from it — decision 3a), wire **v7→v8** (`dataPlotResponses` map) + ingest accepts 3–8, `96e3da6`. (2) renderer — `data-plot-svg.ts` (static dot/histogram/box + `dotCounts`/`histogramBins`/`fiveNumberSummary` TI-84 exclusive-median) + block shell + print/no-JS SVG, `96e3da6`. (3) kit — pure `scoreDotplot` + a **dedicated SVG dot-plot board** (decision 6b, no JSXGraph — click/keyboard add/remove dots, tick snap) + `mountDataPlotQuestion`, `ee9a5bc` (browser-verified at `/dev/data-plot`). (4) runtime bridge — `dataPlotExt` seam mirroring `numberLineExt` + `attachDataPlotRuntime` in the kit + **`STORAGE_SCHEMA_VERSION` 8→9** + runtime wire v8 + `document.ts` variant scan (only a GRADED data_plot triggers the graphs bundle; display stays on base), `e2f8a39`. **BROWSER-VERIFIED on a bundle-rendered page** (inlined graphs runtime + lazy local kit): display box plot renders static, build→check→"1/1 correct"→reload-restores dots+score+verdict, zero console errors. (5) editor NodeView — `DataPlot` node + `DataPlotView` (a numeric **data-table** + a live static preview via `renderDataPlotSvg`; a Type picker spans build-dotplot / display dot·histogram·box) + serialize round-trip (replaces the omit-stub) + slash/Insert "Data plot", `39c26c6` (`/playground`-verified: live preview + mode switch recomputes the box plot). (6) dashboard — `dataPlots` index + `formatDotValues` + a "Data plot" Submissions table, `bd26f19`. **As-built deltas:** no author board (compute-from-data authoring makes drag-to-define moot); display is pure static SVG (no hydration). Bundle at ship: base 37.5 / graphs 44.0 KiB (graphs +2.8 over number_line — over the 40 KiB soft target, under the 60 ceiling, accepted per the 2026-07-10 amendment).

**▶ `number_line` block family (1-D graded) — all 6 slices.** Kit `WVG7FA6Y` (re-hashed from `E6G7VLZK`; entry + 7 chunks verified live on R2, manifest committed `eee04e4`), `ingest-submission` v34 (wire v7, `verify_jwt:false`, MCP-verified — the `--no-verify-jwt` flag survived) + `publish-activity` v85 live, deployed in the safe order. Design + all 7 decisions in [design/number-line-block.md](design/number-line-block.md) (author chose the recommended answers). Plot points / drag inequality intervals with open/closed endpoints, reusing the `interactive_graph` block→kit→pure-scorer template. Built: (1) schema — `NumberLineBlock` + `NumberLineConfig` + `NumberLineInteraction` union (plot_point, plot_interval; interval omits a bound → ray), registered in Block+ColumnCellBlock+factories; submission `numberLineResponses` map at **wire v6→v7** (own parallel map), ingest accepts 3–7 + migrates; `b5fe4aa`. (2) renderer — `renderNumberLine` shell + `renderNumberLineSvg` print/no-JS fallback + CSS; `b5fe4aa`. (3) kit **pure scorer** `592c15b`. (4) **kit widget — JSXGraph 1-D board + `mountNumberLineQuestion`/`mountNumberLineAuthor`** `31de219` (browser-verified at `/dev/number-line`). (5) **runtime bridge `565ca6d`** — a `numberLineExt` seam mirroring `graphExt` (+ `.noop.ts` stub) in `graph-integration.ts` (walk `data-block-type="number_line"`/`.number-line-canvas`, state seed, score-fold in checkpoints, gather `numberLineResponses` in submission, persist) + `attachNumberLineRuntime`/`buildNumberLineChrome`/`renderNumberLineChrome` in the kit `runtime.ts` + contract types in `runtime-contract.ts`; **`STORAGE_SCHEMA_VERSION` 7→8** (blob `numberLines` map) + **runtime `submission.ts` wire 6→7** + `document.ts` variant scan now triggers the graphs bundle on a number_line-only page. BROWSER-VERIFIED on a **bundle-rendered** page (inlined graphs runtime + lazy kit, not the dev harness): plot→check (1/2)→verdicts→reload-restore (point, interval bounds+styles, confidence, lock)→submit (wire-v7 payload with `numberLineResponses`); zero console errors. (6) **editor NodeView `5a551d6`** — `NumberLine` Tiptap node + `NumberLineView` reusing `mountNumberLineAuthor` (drag) + a numeric editor (point values / interval bounds + open-closed + unbounded=ray) + serialize round-trip (replaces the omit-stub) + slash-menu/Insert "Number line" entry + column-cell content expr + problemNumbering; browser-verified at `/playground`. (7) **dashboard `9ea33e4`** — `numberLines` index map + `formatNumberLineInterval` + a "Number line" table in the Submissions route. Bundle at ship: base 36.4 / graphs 41.2 KiB.

**▶ number_line `plot_interval` shape buttons — FIXED (author-reported same day; branch `fix/number-line-shape-buttons`, merged to main `4ab2dba`).** The interval widget now offers the IDENTICAL shape controls as the graph ray/segment function — three pills **"Ray →" / "Ray ←" / "Segment"** plus contextual style pills (a shared `createIntervalShapeControls` in `packages/graph-kit/src/number-line-question.ts`, used by both `mountNumberLineQuestion` and `mountNumberLineAuthor`) replacing the old per-end closed/open/unbounded pills. Shape → board end-states: segment = both bounded; ray_positive = left bounded + right unbounded (→ +∞); ray_negative = mirror. A ray is one omitted bound, so the pure `scoreNumberLineInterval`, the stored interval, the board (draws the ray via the existing `unbounded` end-state), the wire, and storage are ALL unchanged — a control-surface swap only. Ray labels are static (a 1-D line has only two directions; no need for the graph's 8-way glyphs). Editor `NumberLineView` numeric panel got the same three shape pills (deriving shape from which bound is present), keeping the numeric bound inputs. BROWSER-VERIFIED: student `/dev/number-line` (shape pills, Ray → yields max-omitted payload, board draws ray, restore of a stored ray derives Ray → + scores correct, zero console errors) and editor `/playground` (board + numeric-panel pills in sync, Ray → collapses the JSON to a single bound). DEPLOYED kit-only: re-hashed `WXYPUC5W → graph-kit-CWAMAF2L.js` (manifest committed `95e3991`) + `publish-activity` redeployed (no ingest redeploy — no wire bump); existing number_line interval activities re-published.

**▶ Confidence/solution-reveal dedupe + confidence-radio locking fix (2026-07-11 → 12).** The four near-identical per-question-type confidence/solution-reveal loops were DEDUPED into one shared `renderSolutionAndConfidence` helper in `render.ts` (−0.5 KiB per variant; behavior-preserving, covered by the existing render/confidence jsdom tests) — `publish-activity` redeployed, author-confirmed. The dedupe surfaced a confidence-radio locking asymmetry, corrected across ALL FIVE question types — blank/MC (`render.ts`, `locked` now a required helper param) AND graph blocks (`graph-kit/src/runtime.ts`, same `section.locked` condition as the widget's own `setLocked`) now freeze their confidence radios in locked mode, matching what matching/ordering already did. Tests pin it (renderer 461 → 463, graph-kit 279 → 280). Shipped kit-first (`upload:graph-kit` → `deploy:publish`; the graph half re-hashed the kit → `graph-kit-P3IFHSRV.js`) — deployed + author-confirmed 2026-07-12.

**Eyeball clearances (2026-07-12, author-confirmed):** matching+ordering pointer-DRAG works on a real mouse/touch device; the drawable-row continuation-arrows checkbox works as intended (also FULLY verified at `/playground`: toggling "arrows" off flipped the checkbox, wrote `arrows: false` into the drawable's document model, and removed the arrowheads from the live preview — no longer pattern-only). The deferred sin-curve arrow bug that surfaced during that check was fixed same day (see STATE's Recently-completed / the sin-curve entry).

### Deploy clearances (2026-07-12)

All author-run, all confirmed: **number_line train** (kit `E6G7VLZK → WVG7FA6Y` + manifest `eee04e4`; ingest v34 wire 3–7 `verify_jwt:false`; publish v85 — safe order held) → **data_plot slice-1 train** (kit `WXYPUC5W` + manifest `1744eb2`; ingest v35 wire 3–8; publish v86) → **sin-curve arrow fix** (kit `E6G7VLZK`, manifest `8d55fef`, publish redeploy — display-only, no ingest) → **shape-pills fix** (kit `CWAMAF2L`, manifest `95e3991`, publish redeploy — no wire bump) → **data_plot graded-builds train** (kit `V6T6HAUS`, manifest `a0f2d9d`; ingest v36 widened-union MCP-verified; publish v88). `main` pushed to origin (delivers the editor-side SPA changes); existing number_line interval activities re-published for the shape pills. Older kit hashes stay on R2 for already-published pages.

---

## 2026-07-10/11 — deployed question-type + calculator-parity trains (moved from STATE 2026-07-11 drift-audit)

All entries below shipped, deployed, and author-confirmed; durable per-feature status is STATE.md's Status-by-area table. Deploy clearances (the transient "Pending author actions" records) follow the narratives.

**▶ BOUNDED-CURVE graded interaction — unify ray/segment under "plot a bounded curve" (2026-07-11 later session; design pass → author greenlit plan 1–4 + eyes-open on the mechanic split → BUILT + harness-verified; DEPLOYED + author-confirmed 2026-07-11).** The audit surprise (again): a graded "bounded curve of any family" was ~90% already shipped as the dormant **`plot_function` + `domains[]`** path — student domain-endpoint handles (`getDomainXs`/`setDomainXs`), open/closed pills, `scoreDomainParts` folded into correctness/partial-credit, `resp.domain` (v4). Verified live in `/dev/graph-question` (two new `bounded-*` scenarios). **The one missing piece was clipping:** the student curve drew full-width (`functiongraph [fn]`) — the exact flaw that shelved it ("always looked infinite"). Fixed: the student curve now clips to the live endpoint x-positions (bold arc between them, faint dashed continuation beyond), mirroring the display path's `functiongraph [fn, lo, hi]`. **Endpoint UX reworked per author call** ("gliders aren't intuitive"): the amber diamond gliders are now **ray-style purple handles** — same look, same hollow(open)/filled(closed) rendering driven by the Start/End pills (`setDomainStyles`), so "drag the two ends + toggle open/closed" is the ray's mental model. **Unified authoring (family-based routing, exclusive → no double-scoring):** typing a domain clause into a "Plot a function" field makes a bounded curve — **linear/vertical + range → ray/segment** (the pills mechanic, via pure `linearDomainToRayOrSegment`, unit-tested), **curved family + range → `plot_function` + `domains[]`** (the endpoint-handle mechanic); no clause → unbounded curve. Both proven mechanics kept intact (no regression to shipped/published ray/segment). Editor-verified end to end: `y = x^2 - 4 for -2<=x<=3` → plot_function+domains (answer field round-trips the clause); `y = 2x+3 for 0<=x<=4` → plot_segment (picker flips to "Draw a ray or segment"). **Author board is WYSIWYG.** **THEN collapsed 5 handles → 3 (author question "can't the exterior points BE the endpoints?"):** the gliders are gone — the two OUTER curve handles (min-x / max-x) ARE the domain endpoints. A bounded parabola is now 3 handles (2 ends + 1 middle), an exp/log is 2 (both ends), exactly like a segment's two endpoints define its line; `deriveCurve` fits through all handles, the bold arc clips between the extreme handles, and those handles render hollow/filled via the pills (`applyBoundedStyles`, re-run on every move since the extreme identity can flip). Domain is DERIVED from the extreme handles (`getDomainXs` reads them; `resp.domain` still v4 — no wire change; restore rides `setPoints`, `setDomainXs` removed). Author endpoints are now draggable (no more pinned hack): a handle drag reports through `onChange` and the NodeView recomputes model + bound in ONE update (no clobber). `functionStartPoints` seeds the outer handles at the typed bounds + a GRID-ALIGNED middle (a raw 0.5 midpoint snapped off-curve and skewed the fit). Bugs fixed en route: `setDomainXs`→`[x,f(x)]` seeding drift; steep-curve handle CLAMP that fit a flatter curve (pre-existing). JXG-verified end to end: student `bounded-quad` = 3 handles, 0 gliders, domain (−2,3) from the extreme x's, `correct:true`, End-pill → the max handle goes hollow; author `y=x²−4 for −2≤x≤3` = 3 on-curve handles (exact fit), dragging the max endpoint x=3→4 updates `domains[0].max` to 4 while the model holds. **Kit + app only** → deploy is kit upload → publish-activity (no wire/ingest change — `resp.domain` already v4; no renderer-bundle drift). Suite: app 445 / graph-kit 279, all green; typecheck clean. (Same session earlier: graph answer fields render as MathLive with a math⇄text toggle, committed `5332cde`.)

**▶ CALCULATOR PARITY — Tier A batch (2026-07-11; design pass → all 9 author calls approved → BUILT + browser-verified; DEPLOYED + author-confirmed 2026-07-11).** The deliberate everything-the-current-engine-can-do sweep, permissive-by-default and gated by `CalculatorRestrictions` flags. **Kit:** new `solve.ts` (the solve-for-y core, side probes, `extractDomain`, `halfPlaneOutline` — extracted from formula.ts so evaluate.ts shares it cycle-free); `classifyExpression` gained `inequality` (ANY linear-in-y boundary — `y > sin(x)` works, author call 1 "spirit") + per-row `domain` kinds; inequality rows SOLVE AT PLOT TIME against the live slider scope (expression-list pass 3), so `y > a·x` tracks its slider; the board draws boundary (dashed=strict) + translucent row-color half-plane via ONE shared `halfPlaneOutline` (graded + display fills refactored onto it); per-row domains clip via NaN (no endpoint dots in the calculator, author call 6); the `for` clause also accepts Desmos-style `{x >= 0}` braces AND MathLive's spaced serialization (`f o r`). **Function table:** sec/csc/cot + inverses (trig gate + angle mode), sinh/cosh/tanh + inverses (trig gate, NEVER angle-converted — author call 3), floor/ceil/round(x,digits)/sign, nPr/nCr (overflow-safe), variadic min/max/mean; `mod` already worked via mathjs. **The real MathLive discovery:** unknown multi-letter names serialize as SPACED letters (`f l o o r(2.7)`, `10m o d 3`) — normalizeAsciiMath now reassembles the provided names (letter-boundary lookarounds, not \b: digits abut letters). **Keypad decision 7 REVERSED in verification:** the built-in numeric layout already ships `<`/`>` keycaps (shift ≤/≥) + variants on `=` — the planned graft was redundant and got dropped; gated-off keys just produce the friendly row message (physical-keyboard parity). **Schema (additive, no version bump):** `allowInequalities` default true; `RegressionModel` + 'logarithmic' end to end (schema enum/default, kit model list, drawer label `y = a + b·ln x`, dev harness) — stored docs carrying the explicit 3-model array stay 3-model (author-accepted, call 8). **Display curves:** the drawable-row formula field now ACCEPTS inequalities → shade + strict→dashed + domain (pure `curveFromFormula` in `drawableFormulaLogic.ts`, blankPopoverLogic pattern); a plain equation CLEARS shade (formula text = full statement of intent, call 4); `formatInequality` (formula.ts) round-trips the field display; importer inequality branch now carries domains (call 5); doc + Copy-AI prompt in lockstep (drift guard green). **Browser-verified** (`/dev/calculator` + `/playground` seed): 4-fill Desmos-style overlap screenshot (strict dashed, inclusive solid parabola, vertical shade-right, slider-driven), gate message on typed inequality, domain row clipping, log fit `y = 0.9999 + 2.00015 ln(x), r² = 1`, editor display graph shading + field round-trip `y > 2x + 1 for x >= 0`, zero console errors; print-SVG parity pinned by a composed dashed+shade+domain renderer test (graph-svg untouched — shade support pre-existed). **Dropped per author call 9:** movable points + Σ/Π notation (candidates, not scheduled). Suite: schema 208 / graph-kit 279 / renderer 461 / app 411 (**1359**); renderer bundle regenerated + committed.**

**▶ MATCHING + ORDERING question types (2026-07-10 sixth session; design → decided → BUILT + browser-verified → DEPLOYED, author-confirmed same day).** The last two ROADMAP Phase 2 question types, shipped together per [docs/design/matching-ordering-questions.md](design/matching-ordering-questions.md) (the decided contract). **Schema:** `MatchingBlock` (items/targets/key; distractor targets; off-by-default `allowTargetReuse` = categorization-lite; item AND target figures reusing ChoiceImage/ChoiceGraph) + `OrderingBlock` (authored order = correct); wire **v5→v6** (`matches` map with per-pair earned/total + `orderings` map, all-or-nothing; ingest accepts v3–v6); `ActivityDocument` gained an explicit type annotation (the 14-member Block union outgrew tsc's declaration serializer, TS7056). **Renderer:** publish-time deterministic shuffle (seeded by block id, never the identity deal — an untouched ordering list must stay an omission), lettered target bank + dashed docks + ghost letters, textbook print conventions (write-the-letter lines / number-the-steps boxes; answer-key variant fills both), sr-status live regions. **Runtime (storage v7):** `matches.ts` + `orderings.ts` (mcs.ts shape) — POINTER DRAG over a keyboard select-then-place grammar (Enter lifts, arrows walk/move, Enter drops, Esc cancels, Delete un-docks; tap lifts/places/returns on touch); render() moves the REAL card into the dock (reuse mode: cloned chips, delegated-click removal) and re-sequences the order list from state; per-pair matching folds ITEM COUNT into section totals; drag transforms ride the popover-drag exception. **Editor:** Matching/Ordering NodeViews (mc-block chrome; key picker labels targets by TEXT because published letters follow the shuffle; incomplete-key warning; up/down reorder; shared figure panel extracted from MC), slash menu, columns content expr, serialize round-trip with key sanitizing (dangling refs dropped, duplicate targets collapsed sans reuse). **Import:** ```match fence (`item = option` split on the LAST ` = ` so equations keep their equals signs — a fix to the design doc's first-split spec; ` -> ` alternative; `\=` escape; leading `=` distractors; per-side images; `options: reuse`) + ```order fence (listed order = correct, `1.` markers stripped); doc + Copy-AI prompt + drift guard in lockstep. **Dashboard:** `matchings`/`orderings` index maps (parity guards extended via representativeBlock) + per-pair ✓/✗ and sequence-vs-key tables (content text, not letters). **Browser-verified on a bundle-rendered published page** (zero console errors): tap-to-pair docks card + ghost letter + SR narration, keyboard lift/cursor/place, keyboard reorder with focus continuity, check → "3 / 4 correct" (2 pairs + unpaired item + correct ordering), per-pair/per-position verdicts, solution reveal, reload → full restore, tap-undock. Pointer-DRAG specifics (transform follow, midpoint swaps) are pattern-verified only — synthetic pointers can't drive `setPointerCapture`; eyeball on a real mouse/touch device during the live-page pass. Suite: schema 206 / graph-kit 228 / renderer 460 / app 386 (**1280**). Commits `add2ac7` + the editor/app/ingest commit. **Deferred in-design:** per-pair feedback, ordering partial credit + interchangeable adjacents, SVG pair-lines, ordering item figures, categorization buckets (see the doc's deferred list).**

**▶ MC choice figures — per-choice images + static graphs (2026-07-10 fifth session; built + browser-verified; DEPLOYED + author-confirmed 2026-07-10 sixth session).** The additive widening the MC schema comment reserved at design time, landed exactly as reserved: optional `image {src, alt}` (URL-only, mirrors DefinitionImage/Phase-1 ImageBlock) and `graph {axis, drawables}` (reuses AxisConfig + display Drawables) on `MultipleChoiceOption` — **no schemaVersion/wire/storage bump; runtime untouched** (figures are presentation inside the choice label; scoring stays set-equality on ids). **Renderer:** figure emitted inside the `<label>` (clicking the figure selects the choice — live-verified), graph via the kit-free `renderGraphSvg` (same engine as the print/no-JS fallback → works on paper; `expression` drawables excluded by that engine's documented limit); **≥2 figured choices switch the fieldset to a 2-up grid** (`.mc-choices-grid`, the "which graph shows…" textbook layout; 1-col ≤40rem; letters pinned top-left via flex-start; revealed feedback spans the full row); `renderGraphSvg` now exported from the renderer index. **Editor:** 🖼 button per choice row (mirrors 💬) → figure panel: image URL/alt with validity+alt hints, or graph axis-window + drawables editor with a **live preview through the exact published-page engine**; `DisplayDrawableEditor` extracted from InteractiveGraphView into shared `editor/components/DrawableListEditor.tsx` (kinds prop; MC omits `expression`) — behavior-preserving, graph NodeView now consumes it. **Serialize:** figure fields validated with the real Zod schemas at the boundary (drop-malformed-keep-rest). **Import:** `![alt](url)` on a ```mc choice line becomes the choice image (image-only choices legal; bad URLs stay literal); per-choice graphs deliberately have NO fence syntax (editor-only) — doc + Copy-AI prompt updated in lockstep. **Browser-verified on a rendered published page** (bundle-rendered HTML, live runtime): grid + list layouts, figure-click selects, selections persist to storage for all three shapes (text/graph/image choices). Suite: schema 187 / graph-kit 228 / renderer 423 / app 361 (**1199**). Renderer bundle regenerated + committed.

**▶ Display-graph continuation arrows + domain/range semantics (2026-07-10 fourth session, second drop; author calls: arrows default-ON with per-drawable opt-out toggle; domain-only, NO y-range schema — YAGNI).** Static figures now speak the full textbook convention: **arrowhead = "keeps going", dot = "stops here."** Schema: additive optional `arrows` on curve/expression/ray drawables (old docs byte-identical). Kit: `display-arrows.ts` (pure, unit-tested) computes WINDOW-EXIT arrow placement — the subtlety is that most curves leave through the top/bottom (y = 2x + 3 exits a ±10 window at y = ±10), so arrows ride a sample-walk + rect-clip (with iterative refinement at asymptotes: a log curve's arrow lands at x = e⁻¹⁰ hugging the axis), never parked off-screen at the x-edges; `createDisplayBoard` draws them as short marker segments, suppressed per-end by an authored domain bound (dot territory) and entirely by `arrows: false`. Renderer print-SVG fallback got the parallel implementation (kit-free by design) so PAPER shows the same arrows. **Two real bugs found + fixed in passing:** (1) published-page `readDrawables` filtered kinds to a pre-Drop-5 list — `expression` and `ray` drawables SILENTLY VANISHED from published display figures (editor preview shared the same filter path); (2) the print-SVG ray parked its arrowhead marker at 3× the viewBox where the clipPath erased it — printed rays never showed their arrow. Editor: "arrows" checkbox on curve/formula/ray drawable rows (default on). Browser-verified via the dev harness's new "Static display" scenario (screenshot: line arrows at both exits, parabola dot + single arrow, segment dot-only, ray open-dot + exit arrow, arrows-off dashed line clean); the drawable-row checkbox itself is pattern-verified only (Insert dropdown resists synthetic events — same class as the standing drawable-editor-UI note in the Stage 5 entry). Suite: schema 187 / graph-kit 228 / renderer 416 / app 358 (**1189**). Renderer bundle regenerated + committed.

**▶ Graded function families — quadratic/exponential/logarithmic (2026-07-10 fourth session; design + build + browser-verified; DEPLOYED + author-confirmed 2026-07-11).** The audit surprise: the feature was ~80% already shipped as Drop 2 foundations (schema families, fit engine, scorer branches, `handlesForFamily`, formula-field family detection, import DSL, dashboard summaries — full table in [docs/design/graded-function-families.md](design/graded-function-families.md)), so this was a **gap-closing pass**: no schema/wire/storage change. (1) **The one real bug — student handle seeding:** the board's generic y = 0 spread sits outside fitExponential (y > 0) / fitLogarithmic (x > 0) domains → handles but NO curve, silently. `startsForFamily` (graph-score.ts, beside handlesForFamily) seeds exp at rising positive-y grid lines / log at positive-x grid lines; wired via the plot_function recipe so `graph_inequality` boundaries inherit it. Mid-drag invalid points still hide the curve (JSXGraph NaN → display:none, verified) and the kit-runtime narrate line now appends "These points do not define a curve yet." (SR parity; RUNTIME.md §feedback updated). (2) **Editor:** picker option "Plot a line" → **"Plot a function"**; formula placeholder now shows an exponential example. Family switching stays formula-driven (author call 1a). (3) **Quadratic built-in classifiers** (author call 3c — exp/log wait on observed data): opens-wrong-way (flipped `a`, guarded against near-degenerate keys), y-axis shift, mirrored-vertex, width nudges. (4) **Dashboard:** plot_function rows now show the student's points re-fit into an equation ("≈ y = 1x² + 0x + -4") via `fitStudentEquation` + shared `formatFunctionModel` (`GraphInfo.functionFamily` carries the family). (5) **`/dev/graph-question` grew a scenario picker** (all graded families + a quadratic inequality) — the browser-verify surface: exp/log seed-and-score, 3-handle parabola, and **y > x² − 4 end-to-end (dashed boundary, above-shading, correct: true) — quadratic inequalities worked with zero additional code, as the schema promised.** Suite: schema 186 / graph-kit 216 / renderer 413 / app 358 (**1173**); typecheck/lint green. Kit + app changes only → deploy is kit upload → publish-activity → app.

**▶ Graph-runtime-into-kit bundle-budget move + MathLive entry split (2026-07-10 third session — the "lazy graph fix"; decided prior session; author-approved design incl. both riders).** `runtime/graph-integration.ts` is now a THIN BRIDGE (slim init walk, state seed, checkpoint score fold, submit gather — everything that must survive a kit-load failure, so restored answers still score/submit kit-less); the DOM-heavy plumbing (attribute parsing, block chrome render, widget mount/restore/lock, display figures) moved to **`graph-kit/src/runtime.ts`** behind `attachGraphRuntime(ctx)` — one attach covers graded + display blocks (the `wireGraphDisplays` seam method merged into `wireGraphs`). **Shared contract types** live in `graph-kit/src/runtime-contract.ts` (`GraphBlockState` moved there; state.ts re-exports), imported by the bridge with `import type` via a new `@activity/graph-kit/runtime-contract` export — zero bytes, drift = compile error (renderer gained a type-only workspace devDep). **Sizes:** graphs variant 27.8→**23.8 KiB** (base 21.2 unchanged); future graph runtime features grow the cached kit, not the inline bundles. **Rider shipped:** `mountCalculator` on the kit entry is now an async wrapper dynamic-importing calculator.ts, so **MathLive is its own chunk** — kit entry 34.4 KiB min/11.4 gz + static mathjs chunk (41.3 gz); graph-only pages never fetch MathLive (network-verified); calculator pays +1 RTT on first open; both app call sites (config-drawer preview, /dev/calculator) updated to the awaited handle with a cancelled-effect guard. **Verified:** typecheck/lint green, 1158 tests (kit chrome tests moved to `graph-kit/tests/runtime.test.ts`; runtime-variant marker is now `attachGraphRuntime`), plus a browser pass on a REAL published page (renderer-bundle HTML + built kit served same-origin): board mounts through the bridge, keyboard plot → SR narration, check → verdict/solution/1-1 score, reload → restore, display graph draws, no MathLive fetch. Accepted trade: graph block chrome (restored verdicts/solutions) paints when the kit lands, a beat after first paint — same timing the board always had. **DEPLOYED + author-confirmed live 2026-07-10** (kit + publish-activity + app; cleared above). Committed `99129ae`.

**▶ Numeric answers + MULTIPLE CHOICE (2026-07-10 session — the "question types beyond blanks" build; author scope call: standalone question type, NOT a graph-block field; committed `1a997fd` + `c334b96` + `dce312a` + `bb96f7d` + `7a8584d`; DEPLOYED + author-confirmed live 2026-07-10, cleared above).** (1) **Numeric blanks** — `BlankToken.answerType: 'numeric'` + optional `tolerance` (additive/optional; old docs byte-identical) ride the EXISTING `data-blank-strategy` seam: the runtime's new `numeric` strategy parses both sides (decimals, fractions, mixed numbers, sci notation, commas, leading `$`) and compares within tolerance (+1e-9 epsilon), so 0.5 = 1/2 = .50; non-numeric key entries fall back to exact match; grouped blanks inherit it through `evaluateAnswer`. Popover "Numeric answer" checkbox + tolerance field (pure `resolveToleranceCommit`), green `#` chip cue, `{{=12}}` / `{{=3.14 +- 0.01}}` / `{{~=3}}` import syntax. NO wire change. (2) **`multiple_choice` block** — prompt + 2+ rich-inline choices (text + math; images/static-graphs widen later via ADDITIVE fields on MultipleChoiceOption, decided at design), single-select radios or `multiSelect` checkboxes, scored **all-or-nothing** set equality; per-choice `feedback` (the MC mistakeFeedback analogue, revealed post-check for selected choices); block fields mirror fill_in_blank (solution/confidence/skills/workSpace). Wire **v4→v5** (`choices` map, `ChoiceResponse`; ingest accepts v3/v4/v5), `STORAGE_SCHEMA_VERSION` **5→6** (blob gains `mcs`), base runtime 21.2 KiB (over the 20 KiB soft target — core question machinery; lever unchanged). Runtime: `mcs.ts` + McRef/McBlockState; render owns selection sync (restore is state-only), verdict classes + aria-invalid on SELECTED choices only (no answer leak), locked freeze; deliberately NO immediate-feedback mode (closed-form brute-forcing). Editor: NodeView with in-place choice list (correct markers w/ radio semantics, feedback disclosures, remove gated at 2), zero-correct warning, shared `problemNumberAt` (fixes editor-number drift across the three question views). Import: **```mc fence** (`( )`/`(x)`, square brackets or >1 correct → multi-select, `:: feedback`, `solution:`, `options: confidence`) — doc + Copy-AI prompt in lockstep, drift guard extended. Dashboard: `index.mcs` + "Multiple choice" table (lettered choices, answer summary). Browser-verified at `/playground` (both features); runtime jsdom-tested on the markup contract; live published-page pass CLEARED 2026-07-10 (second pass). **Also swept into `c334b96`:** the author's static graph-paper SVG fallback (was untracked-but-imported → clean checkouts/CI would have failed; now committed with a fresh bundle). RUNTIME.md contract updated (numeric strategy, MC block section, stale version constants fixed). **Next up:** matching + ordering BUILT same session (see the entry above). Per-choice partial credit flag DEFERRED indefinitely (author call 2026-07-10: low feature value). Runtime budget call recorded in the design doc: accept base growth (measured comparables: Desmos calc.js ~1.0 MB transferred, DeltaMath landing ~360 KB — the 20 KiB soft target is self-discipline, not market parity; 40 KiB ceiling is the line).

### Deploy clearances (2026-07-08 → 2026-07-11)

Cleared 2026-07-11 (applied + fully verified, author-confirmed "everything worked great"): **migration 0009 — Supabase security/performance advisor pass.** Author applied it (in the remote migration history as `0009`); Claude ran the 8-step verification read-only via the Supabase MCP — all automated checks passed (view `security_invoker`; no `anon`/`PUBLIC` EXECUTE on any DEFINER function, `ingest_submission` service-role-only, publish/soft-delete keep `authenticated`; helper `search_path` pinned; zero per-row `auth.uid()`; 5 FK indexes present; a rolled-back two-identity impersonation test confirmed cross-teacher isolation survives the initplan rewrite; advisor re-run shows only the intentional residue) — and the author confirmed the step-7 app smoke (publish / delete / anonymous submit) works. No Edge Function redeploy needed (no function code changed). Detail in DECISIONS.md → "Supabase security/performance housekeeping (0009)". Advisor residue that stays BY DESIGN (don't re-fix): allowlist/audit_log deny-by-default RLS, submissions dual SELECT policies, unused-index INFOs (incl. the 5 new FK indexes until traffic), leaked-password (OAuth-only), and the two `authenticated`-executable DEFINER WARNs on publish/soft-delete.

Cleared 2026-07-11 (author-confirmed "deployed"): **the bounded-curve graded interaction** — kit uploaded + `publish-activity` redeployed (student/author curve clips to its domain endpoints, which are now the outer curve handles — a bounded parabola is 3 handles, exp/log 2). No `ingest-submission` redeploy (no wire change — `resp.domain` is a v4 member, now derived from the extreme handles). No renderer-bundle change. Commits `6399e43` + `41c01d0` + `63f577d` (+ `5332cde` math⇄text answer-field toggle, app-only).

Cleared 2026-07-11 (author-confirmed "done"): **the calculator-parity Tier A train** — kit uploaded (hash `graph-kit-AG2PA3TB.js`, manifest synced + committed `eb92fb3`), `publish-activity` redeployed (new kit hash + regenerated renderer bundle: `allowInequalities` + logarithmic enum, renderer source untouched), app deployed (config-drawer inequality checkbox + logarithmic label, display-curve inequality authoring, importer inequality-domain composition, dev-harness toggles) — the `407740e` importer domain-endpoint fix rode along. No `ingest-submission` redeploy (no wire change; the calculator is never scored). Commits `c8f2a38` + `eb92fb3`.

Cleared 2026-07-10 sixth session (author-confirmed "deployed"): **the matching + ordering wire-v6 train** — `ingest-submission` (`--no-verify-jwt`, accepts v3–v6) redeployed BEFORE republish, `publish-activity` redeployed (two new blocks + storage-v7 runtime), app deployed (editor NodeViews, ```match/```order import, dashboard tables). No kit change. One eyeball still open: pointer-DRAG on a real mouse/touch device (see the status row).

Cleared 2026-07-10 sixth session (author-confirmed "done"): **`publish-activity` redeploy for MC choice figures** — per-choice image/graph + 2-up grid CSS live; pages pick up figures on their next re-publish.

Cleared 2026-07-10 fourth session (author-confirmed "deployed"): **the graded-families + display-arrows train** — kit uploaded, `publish-activity` redeployed (new kit hash + regenerated renderer bundle: print-SVG arrows, ray-arrowhead fix, readDrawables ray/expression fix), app deployed (editor "Plot a function" label, dashboard fitted equation, drawable-row arrows checkboxes). No wire bump — ingest untouched; pages pick up changes on their next re-publish.

**Standing deploy-ordering rules now live in CLAUDE.md (Division of labor) + `supabase/functions/README.md`** — kit upload FIRST then `publish-activity` deploy; on a wire bump, `ingest-submission` redeploy BEFORE any republish. This pointer can be dropped once familiar.

Cleared 2026-07-10 second pass (author-confirmed "all appears to be working"): **the full 2026-07-10 deploy train** — `ingest-submission` redeployed (`--no-verify-jwt`, wire v5) BEFORE republish, `publish-activity` redeployed (numeric-blank attrs, multiple_choice, graph-paper SVG fallback, thin-bridge graph runtime + new kit manifest `graph-kit-HJOCYJUN.js`), app deployed (numeric/MC editor + dashboard, async `mountCalculator` call sites), activities re-published. The graph-runtime-into-kit path (attachGraphRuntime bridge, restore, display, MathLive-split calculator) is live and working.

Cleared 2026-07-10 (author-confirmed): **the 2026-07-09 live-page passes** — ray/segment shape toggles, mistake feedback, reference-panel pop-up, and the outstanding 2026-07-08 eyeballs (graded graph flow, static display, typography) all verified on live pages.

Cleared 2026-07-09 (author-confirmed): **the full graph-session train — Drops A–C (leak fixes, mistake feedback, ray/segment), the student shape-toggle rework, teacher-side shape-toggle authoring, the true-direction glyph fix, and the reference-panel pop-up** — kit uploaded (manifest synced to the deployed hash), `publish-activity` + `ingest-submission` (`--no-verify-jwt`, wire accepts plot_ray/plot_segment + `shape`) redeployed, app deployed.

Cleared 2026-07-08 (author-confirmed): **the FULL deploy pass — Drops 0–7, Stage 5 graphs (graded + static display + tiny-graph CSS fix), and activity-wide typography are all LIVE.** Kit re-hash uploaded, `pnpm build:fonts` uploaded the 15 WOFF2s to `shared/fonts/v1/`, `publish-activity` redeployed, **`ingest-submission` redeployed with `--no-verify-jwt`** (wire v4), app deployed, affected activities re-published. Older deploy clearances (2026-06-12 → 2026-07-06: kit `ZMCQEGJA`, kit `EQ5MV42W`, reference panel, blank groups, legacy-bucket deletion, migration 0008, cross-origin images, submission-payload fix, publish-activity v34, migration 0007) are archived in [HISTORY.md](HISTORY.md) → "Archived deploy clearances".

---

## 2026-07-08/09 — graph session, reference pop-up, typography, toolbar (moved from STATE 2026-07-10)

**▶ Ray/segment SHAPE TOGGLES (2026-07-09 second pass, author redirect after testing Drop C — the pre-drawn ray leaked the answer's shape/direction).** The shape is now the STUDENT'S choice and a graded part: three identical pills on every ray/segment question (Ray → / Ray ← / Segment; glyphs + segment style labels re-orient live for vertical lines), a faint dashed NEUTRAL line until a shape is picked (unpicked = unanswered part, inequality-side precedent), and the drawn figure always mirrors the answer state — arrowhead appears/flips with the choice (recomputed mid-drag when handle order flips), endpoint dots hollow/fill with open/closed toggles ("the picture IS the answer"; deliberately agent-read-in-friendly). Scoring: ray = shape + placement (endpoint hit + collinear, shape-agnostic) + style (3 parts); segment = shape + 2 positions + 2 styles (5 parts; styles earnable only when a segment is drawn). Board gained a dynamic `linearShape` mode (`setShape`); author board keeps the fixed flags. Responses canonicalize points lesser-first + carry optional `shape` (additive in v4). Classifiers + authored matchers reworked (matchers accept ray OR segment strings on either type — the anticipated mistake is often the other figure). Suite 1009; browser-verified end-to-end incl. restore. Commit `8763898`; DEPLOYED 2026-07-09 (live passes = action #2). Same-day follow-ups: teacher-side authoring uses the SAME pills (one "Draw a ray or segment" picker entry, shared kit helper, toggling converts plot_ray ↔ plot_segment, `47c3d1d`) and TRUE-direction glyph fix (8-way arrows computed from the drawn line — a steep negative-slope ray reads "Ray ↓", never a lying "Ray ↑"; freeform answer applies remount the author board via a formulaEpoch so handles/pills jump to the typed answer, `9dd1278`).

**▶ Graph feedback + ray/segment session (2026-07-09 first pass, author live-testing feedback → three drops, all committed + browser-verified; deployed by author same day).** (A) **Leak fixes:** the aria-live position narration was VISIBLE (handed students their coordinates — fatal for plot-the-point); it now carries `data-mode="narrate"` and is SR-only, while post-check results (`data-mode="result"`) stay visible. Inequality pills dropped their `(≤ ≥)`/`(< >)` legends. The markdown DSL accepts `dotted` as a `dashed` synonym (an unknown style token silently downgraded the drawable, losing style + shade — the one reproducible vector for author issue #4). (B) **Mistake feedback:** built-in classifiers (kit `mistakes.ts`, pure; default ON, per-block off switch): plot_point swapped/sign-flipped coordinates; linear slope/intercept traded/sign/one-off nudges; inequality per-part nudges riding the existing parts scoring; ray/segment part nudges — messages never teach the convention being assessed (test-pinned). Authored anticipated mistakes: `mistakeFeedback[{match, feedback}]` on the block (match = the same freeform syntax as the answer field, parsed kit-side, scored with the block's tolerances; first match beats built-ins; rich feedback pre-rendered into `js-graph-mistake-content` templates the runtime clones). Editor: Advanced settings → "Mistake feedback" section with live match validation. DSL: `mistake: <wrong> :: <feedback>` lines + `no-builtin-feedback` option. Additive schema/attrs/state — NO schemaVersion/wire/storage bumps. (C) **plot_ray + plot_segment** replace the domain-glider approach (which never clipped the drawn line — a student's "ray" always looked infinite): student drags two handles, the board draws a REAL ray (arrowhead, `straightFirst:false`) or segment, endpoint pills toggle open/closed and the handles render hollow/filled to match. Parts scorers (ray: position+direction+style /3; segment: order-independent endpoints with styles traveling /4), partial-credit-ready. Wire: `RayResponse`/`SegmentResponse` join `GraphResponseV4` (v4-only members — **ingest redeploy required before publishing one**). Freeform `ray (1, 2) through (3, 4) open` / `segment (1, 2) to (3, 4)` (parser + round-trip formatters); editor picker "Draw a ray"/"Draw a segment"; DSL `answer: ray …`; dashboard shows endpoint styles. `for x >= 0` authoring now steers to rays/segments (glider student path kept for already-published pages). **Drive-by fix of a latent restore bug:** `restore()` re-scored via `setPoints`' onChange BEFORE extras applied — a reloaded answer re-scored with stale style/strict/side and overwrote the stored result; extras now apply first (affected inequalities too). Suite 1004; browser-verified end-to-end incl. reload.

**▶ Reference panel as a pop-up SHIPPED (2026-07-08, author-requested same day; browser-verified headless on a rendered published page).** The published-page reference panel is now a calculator-style floating window: `renderReferenceTool` emits a `.reference-summon` button + hidden `.reference-float` panel (server-rendered content — NO kit involvement, decided per design pass: window chrome isn't worth hundreds of KiB and panels must work with no kit URL); both tools' buttons live in ONE fixed bottom-right **`.tool-corner` cluster** (calculator's `.calculator-tool` is now static inside it). The rewritten ~1.3 KiB sidecar does summon/close (button hides while open; focus panel→button; Escape respects `defaultPrevented`) + calculator-clamp header drag; resize is native CSS `resize:both`; geometry memory is FREE (inline styles + never-destroyed element). Panel anchors bottom-LEFT (open calculator sits bottom-right); phone = viewport clamp (`max-width: calc(100vw - 2rem)`, verified 343px @ 375). Old scroll-clearance ResizeObserver + `has-reference-panel` padding deleted; `renderReferenceBox`/`printReferencePanel` print box untouched (PDF-verified: box prints, cluster hidden). One real bug caught in browser verify: `display:flex` on the panel class silently defeated the `hidden` attribute — restated `.reference-float[hidden]{display:none}`. No-JS behavior change accepted (panel stays hidden; print box is the JS-free surface). RUNTIME.md + DECISIONS.md updated; 8-case jsdom sidecar suite added (definitions-test pattern); render tests updated to the new markup (sidecar-inlining asserts compare against the committed generated bundle itself). Deployed 2026-07-09; live pass = action #2 (re-publish panel activities).

**▶ Activity-wide typography BUILT + DEPLOYED (2026-07-08; browser-verified at `/playground` + `/dev/config-drawer` + rendered published pages; fonts uploaded, publish-activity + app deployed same day — live-page font verify is pending action #2).** All locked decisions as specced: additive optional **`meta.typography { font, fontSize }`** (no schemaVersion bump — old docs parse unchanged; the drawer omits the field while both controls sit at the defaults, so untouched docs stay structurally identical). **Font menu v1 (all SIL OFL):** Default (system stack), Lexend, Atkinson Hyperlegible, Andika, Comic Neue — the CSS specifics live renderer-side in `packages/renderer/src/typography.ts` (`FONT_REGISTRY`/`FONT_MENU`/`fontFamilyValue`/`fontFaceCss`/`typographyStyleTag`); the schema only constrains the menu, so a new font is one registry row + one upload. **The CSS-var seam:** a per-document `<style>` sets `--activity-font-family` on `:root` (read on `body`, so the hint popover/calculator outside `<main>` match) + `--activity-font-size` (read on `.activity-container`); headings/section titles converted rem→em so they scale off the ACTIVE base — screen base on screen, `--print-font-size` in print (which keeps sole ownership of print body sizing via the unchanged `@media print` override; em headings now track it too, an improvement). **Self-hosted on R2:** `pnpm build:fonts` uploads 15 WOFF2s (~260 KiB, from pinned `@fontsource/*` packages — same bytes the editor loads through Vite, so authoring is WYSIWYG offline with no Google CDN anywhere); `publish-activity` passes `fontsBaseUrl` (from `FONTS_R2_PREFIX`, exported via the renderer bundle so the layout can't drift). Print view passes the same base to `renderActivityForPrint`; the **foldable threads one typography tag through BOTH its measure iframe and final document** (family changes text metrics — measuring in the fallback but printing in the real font would mis-paginate; measure already awaits `fonts.ready`). Config drawer **Settings** gained Font + Base text size (12–24 px, schema-clamped) + a live preview line; `/playground` gained a dev picker driving the editor canvas. **Per-span `textStyle` mark stays PARKED but slotted for:** `fontFaceCss` takes a LIST of families, and span-level inline styles win the cascade over the activity-wide vars — the mark layer adds without reworking this one. Tests: schema typography suite (9), renderer typography suite (13), drawer typography cases (3).

**▶ Editor toolbar reorganization SHIPPED (2026-07-08, browser-verified at `/playground`).** The approved three-tier design, as specced: (1) the flat toolbar keeps ONLY selection formatting (B, I, U, code, sub/sup, Define, ƒx inline math); (2) ALL block insertion moved into one keyboard-accessible **"+ Insert" dropdown** (`editor/components/InsertMenu.tsx`) **driven by `slashMenuItems.ts`** — items gained `group` headings (Text/Math/Structure/Questions), `range` became optional (`begin()` skips the slash-range delete on the toolbar path), `referenceSafe` scopes the reference-panel variant, and a contextual **"Answer blank"** item (gated `isEnabled: isActive('fillInBlank')`, disabled-with-hint in the dropdown, hidden in the slash menu) absorbed the old Blank button incl. its rAF node-selection; the slash menu and dropdown can no longer drift — a future block type is one entry in one file (README checklist updated to say so); (3) **column controls are contextual** — Grid/+Col/−Col/Width/Cell height render only when the selection is inside a `columns` block (+/− still use `editor.can()` at the 2–6 bounds). Dropdown keyboard access: trigger opens on click/ArrowDown, arrows cycle enabled items (disabled skipped), Home/End, Enter picks, Escape closes + returns focus to the trigger, outside click closes. Removed the slash menu's dead **"Quote"** item — blockquote is disabled in both editors' StarterKit config, so its `toggleBlockquote()` command has been a throw since Stage 9 (flag if quotes are ever wanted: re-enable the extension + re-add the item). Verified live: every block type inserted from the dropdown, Answer blank gate both ways, column cluster appears/disappears with selection, slash menu open/filter/insert + in-problem `/blank`. Guard test `slashMenuItems.test.ts` (8 cases).

**Same-day follow-up pass (author-approved decisions): text-style picker + header/drawer overhaul, both browser-verified.** (a) **TextStylePicker** — headings/paragraph/lists are block TRANSFORMS, not insertions, so they moved out of "+ Insert" into a Docs-style current-style dropdown at the toolbar's left (trigger shows the live block style via new per-item `isActive` predicates on the Text group; same keyboard contract as InsertMenu; both editor variants; slash `/h1` etc. unchanged — still one item list, now three surfaces). (b) **Activity-editor header + config drawer** — the four stacked disclosure strips (⚙ Activity settings, 🖨 Print layout, 📎 Reference panel, 🧮 Calculator) are now icon+label chips in ONE merged header (with Print view/Submissions/Import restyled to match; Publish keeps primary styling) opening a **right-side drawer** (`components/ActivityConfigDrawer.tsx`), one section at a time; state cues: emerald dot = calculator enabled / reference has content, amber dot = locked-mode warning (the inline warning banner STAYS on the page — never hidden behind a button). Drawer bodies stay MOUNTED while hidden (the reference panel's embedded editor must fire onCreate once and keep edits; same for the calculator preview) — invariant documented in the file header + pinned by `ActivityConfigDrawer.test.tsx` (mount/section-switch/dots; RTL `cleanup` required — jsdom resolves scoped `#id` queries document-first with duplicate ids). Escape-in-drawer closes only when `!e.defaultPrevented` so popover/slash Escapes inside the panel editor don't double-close; focus returns to the opener chip. New dev bench **`/dev/config-drawer`** (header cluster + drawer with local state — ActivityEditor itself sits behind auth, so this is the browser-verifiable surface; nav chips are visual-parity dummies). **Third-pass fix (browser-verified):** the calculator preview now mounts FLOATING (the published-page mode) instead of inline — the 30rem graphing widget never fit the 26rem drawer; a drawer toggle button summons/hides the real draggable panel over the editor (kit `onToggle` syncs ×/Esc; Esc closes only the panel; section-switch/drawer-close hides it with the mounted-while-hidden body). **Drive-by fix of a broken-on-main bug:** the Stage 5 graphs-in-columns drop added `interactiveGraph` to the column cell's content expression, which crashed `ReferencePanelEditor` (extension not registered) — i.e. the whole `/activity/:id` route rendered blank since `7d96092`. Fixed by registering `InteractiveGraph` there (same registered-only-for-the-schema pattern as FillInBlank/Blank, commented); the new drawer test's mount line guards the class of bug.

## 2026-07-08 and earlier — long-running STATE narratives: graphing build-out (Drops 0–7), Phase 2.7 stages, Stage 5 graph block, vocabulary definitions (moved from STATE 2026-07-12 drift-audit)

These are the standing "Current focus" narratives that lived in STATE.md through the graphing arc; every feature below is shipped, deployed, and author-verified (durable status: STATE's Status-by-area table; decisions: DECISIONS.md + the design docs).

**▶ 2026-07-08 session — the graphing feature build-out (Drops 0–7), all committed-ready, 902 tests green.** (0) Runtime split into TWO build variants behind the `graphExt` seam (`runtime/graph-integration.ts` + `.noop.ts`; base 17.0 KiB — under target; graphs variant ~22 KiB inlined only on graph pages; document.ts picks by body scan; CI guard covers both bundles). (1) Graphs fit in columns (ColumnCellBlock + editor content expr + screen-only min-width floor with overflow-x scroll; browser-verified 2/3-col). (2) Schema foundations: FunctionModel = linear/quadratic/exponential/logarithmic/vertical (+ `fitLogarithmic`; params match the fitters); plot_function→`models[]`, shade_region→`regions[]` (arrays-of-one, systems additive); `partialCredit`/`allowNoSolution`/`noSolutionCorrect` flags; `EndpointStyle`; partial scorers (`score*Partial` → {earned,total}). (3) **Freeform command line**: `packages/graph-kit/src/formula.ts` `parseGraphFormula` — ANY equation format (slope-intercept/standard/point-slope/bare expr/`x=k`), inequalities (sign→strict+side, incl. vertical left/right), point lists, `for x >= 0` domain clauses; numeric solve-for-y + sample-and-fit family detection; `formatModel` round-trips; editor `FormulaField` two-way synced with handles (browser-verified: standard form, quadratic, vertical incl. board line-through-handles, error steering to Display). (4) **Inequalities**: `graph_inequality` interaction (boundary=FunctionModel so quadratic/vertical work; strict; shadeSide above/below/left/right; array-of-one); kit widget control bar (solid/dotted pills, shade-side pills + click-side-on-board, half-plane shading via hand-built filled curve); **wire v3→v4** (InequalityResponse + noSolution + earned/total; CheckpointResult.score now fractional; ingest accepts v3 AND v4, migrates on write; runtime STORAGE_SCHEMA_VERSION 4→5); partial credit + no-solution flow end-to-end (runtime fractional section scores + payload); editor picker + typed-inequality authoring (browser-verified). (5) **Display upgrades**: drawables gained curve style/shade/domain, `expression` (plots ANY formula by sampling), `ray`, segment `endpoints`, point open/closed — display board renders all. (6) **Rays/segments**: `FunctionInteraction.domains[]` (parallel to models) filled by the `for …` clause + drawn endpoints on display; the STUDENT endpoint-drag widget UX was the flagged follow-up (scoring stayed on curve params until then). (7) **Markdown ```graph DSL** (docs/markdown-import-format.md): axes/prompt/answer/show/options lines through the same parser; importer + 6 tests; pdf-import.md + photo-grading.md graph sections. **Follow-ups (same-day second pass): ALL BUILT** — the Copy-AI prompt teaches the ```graph fence (doc re-embedded, drift guard green); the drawable-list editor edits every kind (+ formula/ray rows, open/closed + dashed toggles); the narrow-column advisory warns on graphs in 3+-column layouts; and the **endpoint-drag widget landed**: domain-restricted plot_function questions grow amber GLIDER handles riding the curve (drag to place the ray/segment ends) + Start/End open-closed pills, scored per part (`scoreDomainParts`, position ±0.25 + style) and folded into correctness/partial credit; response carries an optional `domain` object (additive within v4); restore/lock wired. Author verify CLEARED 2026-07-10 (fourth session). (The glider approach was later superseded by first-class plot_ray/plot_segment and the 2026-07-11 bounded-curve rework — see those entries.)

**▶ Phase 2.7 — Graphing track. Stages 1–4 + full graphing-calculator UX pass, all browser-verified.** The **`@activity/graph-kit`** package is the kit, consumed two ways from one impl (published pages lazy-`import()` it; the editor preview imports it). Stage 1 (scientific) + Stage 2 (graphing, JSXGraph lazy-split); **Stage 3** (`2bc3f68`+`9df8738`) — the Texas Algebra I regression flow (Data view: table → linear/quad/exp → equation + r², TI-84 conventions, `allowedRegressionModels` flag); **Stage 4** (`f643087`) — the Desmos-defining **expression list** (color-coded MathLive rows: curves, `(a,b)` points, `a=3` sliders with live-drag re-plot, `maxExpressions` cap). **Then a large author-driven UX overhaul (see the 2026-07-06 entry below):** click-drag pan + on-graph zoom/reset/fit buttons + drag-resizable **floating draggable panel**; MathLive **virtual keyboard rendered inside the panel** (custom button pad dropped in graphing; single layout, ☰ menu hidden) with a clear toggle button + **responsive keyboard scaling**; list/board **splitter**; **hover-trace** `(x,y)` readout; bare-number rows show `= value`; remembered size/position/split; full-width click target; **sticky axes** (scale stays visible when an axis pans off-screen). Comma-key gap CLOSED (`dd5466f`, browser-verified): the graphing keyboard grafts a comma keycap onto MathLive's numeric layout after the decimal separator, so touch-only students can type a point `(a,b)`. Spreadsheet-paste into the Data table was **dropped** (author call 2026-07-06; revisit later if wanted). Kit uploaded + live as of the 2026-07-08 full deploy pass.

**▶ Stage 5 — graded interactive-graph block: SLICE 1 (2.7a plot-a-point) through display mode.** The design doc ([design/interactive-graph-block.md](design/interactive-graph-block.md)) predated the kit; the reconciled shape: the graded widget rides the SAME lazy graph kit as the calculator (not a separate `graph-widget.js`), and the runtime is inlined (no per-publish `runtime.js`). Four coherent commits: **schema** (`db70beb`) — `InteractiveGraphBlock` + `AxisConfig` + a `plot_point` discriminated union, `graphResponses` submission map at a **v2→v3** bump (`PointResponse`), factory + Block-union registration; **renderer** (`db70beb`) — the block shell (prompt, focusable `role=application` canvas, aria-live feedback) + additive data-attrs (`data-graph-config`/`-answer-key`/`-kit-src`, threaded from `calculatorKitUrl`, omitted on print) + screen/print CSS; **kit widget** (`f949c33`) — `board.ts` `createPointAnswerBoard` (fixed-window, snap-to-grid draggable point, arrow-key nudge + Shift-fine, clamped) + pure `isPointCorrect` scorer + `mountGraphQuestion` entry (dynamic-imports the board so JSXGraph stays lazy) — **browser-verified at `/dev/graph-question`** (render, keyboard nav, position narration, tolerance scoring, lock, restore; fixed a real bug where `JSXGraph.initBoard` clobbers the container's `role`/`aria-label`); **runtime** (`d3fd35a`) — init walks the block into a `GraphRef`, the `graphs.ts` sidecar `import()`s the kit + mounts + bridges moves into `state.graphs`, checkpoints score each graph as one unit (unanswered = omission), submit gathers `graphResponses` + folds it into the score (payload v3), `STORAGE_SCHEMA_VERSION 3→4` persists graphs, render owns the block chrome (feedback/result/solution/confidence/lock), `ingest-submission` enforces v3. **Slice-1 follow-ups:** N-handle multi-point — one draggable handle per correct point, Tab cycles them, scored consume-once ("plot ALL," like blank groups); replaced the ambiguous either-root simplification (`75ddbc9`, browser-verified 2-handle). Dashboard renders `graphResponses` — a "Graph questions" table showing plotted point(s) vs the answer key (`4364039`). **Slice 2 — editor NodeView (`f7d3dd8`):** authorable in the real builder (slash-menu "Interactive graph"). Built B-shaped — an interaction picker + progressive-disclosure "Advanced settings" so `plot_line`/`shade_region` slot in additively. `mountGraphAuthor` reuses the SAME kit board in author mode (the teacher drags handles → `correctPoints`, "what the teacher sees is what the student gets"); `InteractiveGraph` Tiptap node with an editable-prompt `NodeViewContent` + structured attrs; `serialize.ts` round-trips both directions. Browser-verified at `/playground`; serialize round-trip + schema-valid output unit-tested. Fixed a nested-focusable a11y bug (host + inner board both had `role=application`). **Coordinate-system taxonomy decided:** number lines (1D, K-8) and stats charts (histogram/box/dot) became SEPARATE block families (`number_line`, `data_plot`) reusing this same block→kit→pure-scorer template — NOT forced under `interactive_graph`'s 2D AxisConfig (both since shipped, 2026-07-12). **2.7b plot-a-line (`1768087`):** a `plot_function` interaction — the student places two points and the widget fits + draws the line through them, scored on slope/intercept (per-parameter tolerances). Fully additive; future-proofed for quad/exp/log around a `family` discriminated union + the EXISTING regression fit engine, so growing 2 points (line) → 3 (parabola) is one schema member + one `fitX` call (the graded families landed `38b9fbe` 2026-07-10). **2.7c shade-region (`bc75b72`):** the student drags a polygon's vertices to cover a target region (shaded live); scored by area overlap — **intersection-over-union ≥ minOverlap** — via `pointInPolygon` (ray cast) + `polygonOverlap` (100×100 grid sampling, no clipping dependency, pure + testable). **Graph-as-stimulus — DISPLAY mode:** a `display` member of the `GraphInteraction` union carrying `drawables: Drawable[]` (discriminated on `kind`: `point`, `curve` [reuses `FunctionModel`], `segment`, `polygon`; `label` deferred/YAGNI). Additive → no schemaVersion bump, no `GraphResponse` variant. Renders a **read-only figure** via `createDisplayBoard`/`mountGraphDisplay` (JSXGraph, no handles/drag/pan, `role="img"`); the renderer emits it as `data-block-category="content"` with `data-graph-drawables`, pulls no problem number, and the runtime mounts it kept OUT of `graphs`/`graphBlockIds` (never scored, never in the submit payload). Editor: Type picker "Display (static graph)" + live read-only preview + per-drawable numeric list editor; slash-menu "Static graph" insert. Decided (per author): display is a **mode of `interactive_graph`**, not a separate block family. (The "answer surface as a graph-block field" seam sketched here was RETIRED 2026-07-10, author call — graph + typed/MC answer composes as a display graph + a sibling question block instead.) The editor preview board + per-drawable list editor UI were browser-verified 2026-07-12 at `/playground`. Remaining browser-UNVERIFIED surface: the deployed R2 display path only (same class as the graded R2 path).

**▶ Phase 2 — Inline vocabulary definitions (SHIPPED 2026-06-19; `publish-activity` redeployed 2026-07-06 — reaches a page on its next re-publish).** Teacher selects text → "Define" → types a definition; the published page shows it in a popover. Four slices: **schema/renderer** (`2329580`) — marks moved from a string enum to an object discriminated union (a `z.preprocess` upgrades legacy string marks on read, so stored activities keep parsing with no `schemaVersion` bump), `DefinitionMark { definition, glossaryKey? }`, renderer emits the escaped `<span class="definition" data-definition…>` (reserved `data-glossary-key` only when set), serialize round-trips both ways; **runtime** (`e26dea7`) — a self-contained ~1.7 KiB `definitions.ts` sidecar (mirrors the reference-panel sidecar; inlined only when a page has a definition) opens a popover on click/tap/Enter/Space, Esc/outside/scroll closes, focus returns; **editor** (`16e0470`) — `Definition` mark + "Define" toolbar button + a single-host `DefinitionPopoverHost`/`DefinitionEditPopover` (mark-based via `getMarkRange`; commit-on-close, a blank draft removes the mark). Browser-verified on `/playground`: apply→popover→type→commit, re-open prefilled, Remove keeps the word, dotted-underline cue (computed-style confirmed). **Rich-content upgrade (`dc55271`):** definition content went from a plain string to formatted text + inline math + one optional image — the popover uses the shared `InlineRichTextEditor` (the hint control) + a compact image control (URL paste, or upload via `upload-image` when an activityId is present); the renderer pre-renders the content into a hidden `<template class="js-definition-content">` the sidecar clones into the popover (`data-definition` kept as a plain-text fallback); the schema's content type forbids nested definitions and a `z.preprocess` upgrades the legacy string. Browser-verified: rich editor + image control, URL→preview→commit, image-only definition, re-open prefills content + image. Reasoning in [design/vocabulary-definitions.md](design/vocabulary-definitions.md). **Phase 4 (future):** the account/tenant-scoped glossary store + implicit-reuse + auto-suggest (same doc).

## 2026-07-06 — Calculator graphing UX overhaul (author-driven, browser-verified)

A run of author feedback turned the graphing calculator from functional-but-rough into a genuinely Desmos-like tool. Every item below was verified live at `/dev/calculator` (agent-driven, once the author's dev server freed port 5173). Commits, oldest→newest: floating panel `18025fc`, graphing overhaul `968f629`, keyboard button + scaling `d51d334`, full-width click fix `371234b`, sticky axes `47d57be`.

- **Floating, draggable panel (`18025fc`).** The published-page calculator opened in-flow at the fixed bottom-right corner and grew up over the work with no way to move it. Now the panel is a floating window (`position: fixed`) draggable by its header (clamped so the header can't be lost off-screen; header buttons still click). Gated on a `hooks.floating` flag so the inline **editor preview stays in-flow** (a fixed preview would jump to a screen corner). The summon button hides while the panel is open (they shared the corner). Expression field made taller.
- **Graphing overhaul (`968f629`).** Bare no-variable rows (`2+3`, `sin(30)`) now show `= value` as a **calculation** instead of a flat line (new `'calculation'` `ExpressionRow` kind; `y=5` still plots). The **custom button pad is gone in graphing mode** — input is the MathLive field + its **virtual keyboard rendered inside the panel** (`mathVirtualKeyboard.container = panel`, single `'numeric'` layout so no matrix/greek switcher). A **draggable splitter** rebalances the list vs the board. Extras (all author-greenlit): **hover-trace** readout of `(x, y)` on the nearest curve; **zoom-to-fit** board button; panel size/position/split **remembered across re-opens within the session** (module-level, not storage — calculator persistence stays deferred). Gotcha found live: setting MathLive `menuItems` throws "not mounted" on a fresh field → hid the ☰ menu (and the built-in in-field keyboard toggle) via CSS `::part(...)` + `!important` instead.
- **Keyboard button + responsive scaling (`d51d334`).** The ⌨ toggle read as a bare glyph → now a bordered button with hover + pressed state (`aria-pressed` synced across rows) and a tooltip. The keyboard crammed when the panel was small → the graphing panel is a **CSS size-query container**, so the in-panel keyboard + field scale down at 27rem/23rem breakpoints via MathLive's `--keycap-*` variables; bonus, `container-type` also activates MathLive's own `clamp(16px,4cqw,24px)` keycap-font default. (Class names + variables read from MathLive 0.109 source.)
- **Full-width click target (`371234b`).** Switching rows felt clunky — clicks only registered near the caret. Root cause was self-inflicted: `display: flex` on the `math-field` (added to center tall math) collapsed MathLive's editable area to the content width. Removed it (MathLive centers content itself) + added row-level click-to-focus for the dot/gaps. Verified: clicking the field's empty right edge now focuses it; fractions still render centered.
- **Sticky axes (`47d57be` + clip-fix follow-up).** Panning far enough that an axis left the view lost all positional reference. JSXGraph's native `position: 'sticky'` axes (`anchor: 'left right'`) pin to the nearest visible edge and keep their number labels; normal at the default view. **Follow-up (author report):** at 25px inset the pinned y-axis drew its left-extending labels off the frame — negatives/multi-digit clipped to the ones place. `ticksAutoPos` is NOT the fix (per JSXGraph source it pushes labels toward the *near* edge — wrong way for edge-pinning); widening `anchorDist` to 55px keeps them on-board. Re-verified: no left-clip on negatives panned to x∈[41,61]; centered view unchanged.

**Ops / delivery learnings this session (kit re-hashes on every change).** Set up **`.env.r2`** (gitignored) auto-loaded by `pnpm build:graph-kit` via `node --env-file-if-exists`, so uploads need no pasted creds (`6e48e65`). Two more build-script guards after live mistakes: placeholder/smart-quote/`cfut_`-token-as-secret all now fail with a plain message (`089c1d9`/`ed39bc9`/`6cff3fb` from the prior session, extended here). Hard rule learned: **upload the kit to R2 BEFORE redeploying `publish-activity`** — the reverse pointed the live function at a not-yet-uploaded hash and 404'd the summon button. Kit entry ended the session at `graph-kit-ZMCQEGJA.js` (270.8 KiB gz).

Suite through the whole run: schema 120 / graph-kit 71 / renderer 298 / app 257; typecheck/lint/build green. **Next:** Stage 5 (graded graph interactions) or Stage 4 polish (a `,` keypad key for touch-typed points; spreadsheet paste into the data table).

---

## 2026-07-05 (later) — Board navigation UX + full Stages 3–4 browser pass

Author live-tested and reported graph navigation "awful" → root cause: **JSXGraph's default mouse pan requires shift+drag** (we set `needTwoFingers: false` for touch but never `needShift: false` for mouse). The pass (`3e12143`): plain click-drag pan; on-graph **+ / − / reset** buttons (real labelled `<button>`s over the SVG, pointer-down stopped so a press can't start a pan); zoom centered on the current view (origin-relative zoom "runs away" after panning — keyboard +/- fixed too); **drag-resizable panel** (native CSS `resize: both`, 24×20rem–95vw/92vh; the flex chain + JSXGraph's ResizeObserver refit the board both axes); aria-live viewport readout now fires (debounced) on the board's `boundingbox` event, so mouse pan and wheel zoom are announced. Wheel zoom itself was already functional (JSXGraph listens for the legacy `mousewheel` event real input fires). `vite.config` gained a `PORT` env override so an agent preview server can run beside a manual one.

Same session, the **Stages 3–4 interactive pass completed** (agent-driven at `/dev/calculator`): regression on (1,4) (2,7) (3,12) (4,21) → `y = 2.3094 · 1.73563ˣ`, `r² = 0.9999` (the TI-84 values), Fit-view framing; `a=2` + `y=ax^2` re-plots live on slider drag; auto-append + palette colors confirmed. Also this session: graph-kit uploaded to R2 + `publish-activity` redeployed (entry `EQ5MV42W` verified HTTP 200) — then the UX pass minted entry `KXEOKBPT`, so a re-upload + redeploy is queued (STATE action #3). Three build-script guards landed en route (`089c1d9` placeholder creds, `ed39bc9` smart quotes, `6cff3fb` Token-value-vs-secret) after each mistake happened live.

---

## 2026-07-05 — Calculator Stage 4 (multi-expression list) — code-complete

The Desmos-defining surface (`f643087`): graphing mode swaps the single field for an **expression list** — N MathLive rows with color dots, each classified as a curve (`y =` stripped; bare expressions in x; constants = horizontal lines), a point (`(a, b)`, slider-aware coordinates), a **slider** (`a = 3`, single letter except x/y/e, constant RHS), or a student-safe error. Two-column layout (author green-lit): list + keypad left, board right; the Stage 3 data view swaps the left column via CSS.

- **Schema** — `maxExpressions` (optional int 1–50; ABSENT = unlimited, so stored docs never carry it unless a teacher caps). Editor gained an "Expression limit" input (blank = unlimited).
- **evaluate.ts** — `compileFunction` gained a `vars` scope param (reused scratch object — the slider-drag hot path allocates nothing per sample); new `classifyExpression()` with paren-group/top-level-comma parsing so `(x+1)*(x-2)` stays a function and `(1,2,3)` isn't a point. 15 new tests.
- **board.ts** — `PlotItem` + `setPlots()` (curves + points as live closures) + `refresh()`: slider drags mutate ONE stable scope object the closures capture, then re-sample in place — no reclassification, no object churn.
- **expression-list.ts (new, tool shell — layer 3a, calculator-only)** — lazy per-row reclassification (only changed text recompiles), Desmos-style trailing-row growth capped by `maxExpressions` (works from keypad input too — MathLive's programmatic insert doesn't reliably fire `input`, so the calculator calls `rebuild()` after keypad actions), per-row error notes, slider rows with auto-widening bounds and drag values that survive other rows' edits.
- **calculator.ts** — keypad types into the focused row; `=` inserts itself in graphing (for `y =` and `a = 3`) instead of evaluating; scientific mode untouched. Destroy blurs every row field (the MathLive teardown rule).

Suite: schema 120 / graph-kit 67 / renderer 298 / app 257; typecheck/lint/build green; renderer bundle + kit manifest regenerated (entry `graph-kit-EQ5MV42W.js`, 268.5 KiB gz — Stage 4 cost ~2 KiB). ⚠️ Interactive browser pass still pending (same dev-server port conflict as Stage 3) — exercise `/dev/calculator`: `a=2` then `y=ax^2` should plot and re-plot live on slider drag; keypad `x` key; cap behavior with maxExpressions=3. Known v1 gap: the keypad has no `,` key, so touch-only students can't type a point (physical keyboard works) — candidate fix in a Stage 4 polish pass. **Next: Stage 5** — graded interactions (the question shell, `interactive-graph-block.md`).

---

## 2026-07-04 — Calculator Stage 3 (data table + regression) — code-complete

The Texas Algebra I requirement: data table → model dropdown → equation + r² → fit curve over the scatter, as a **Data view inside graphing mode** (green-lit over a third top-level mode — it pre-figures Stage 4's expression-list layout and the `scientific` ceiling naturally excludes it). Manual (x, y) entry only in v1 (green-lit; spreadsheet paste is a possible fast-follow). Two commits: `2bc3f68` (schema flag + engine), `9df8738` (widget + editor).

- **Schema (`2bc3f68`)** — `CalculatorRestrictions.allowedRegressionModels` (`RegressionModel` enum array; default all three, **empty = regression off**). Additive/defaulted → stored docs parse unchanged, no `schemaVersion` bump; the renderer's `data-calculator-config` carries it for free (it serializes `restrictions` whole).
- **regression.ts (new, pure)** — closed-form least squares behind `fitModel()`: linear `y=ax+b`, quadratic via a pivoted 3×3 normal-equations solve, exponential `y=a·bˣ` fitted log-linearly. **TI-84/Desmos conventions pinned in tests**: exponential r² reported on the log-transformed fit (a different r² than the handheld next to the student breaks "feel at home" instantly); quadratic labeled R². Student-safe errors — `y ≤ 0` on exponential gets a clear message, not NaN. Standalone by design: the future graded regression block scores with the SAME engine.
- **data-table.ts (new, standalone kit piece)** — real `<table>` of number inputs, Desmos-style auto-append on last-row typing, per-row remove that never deletes the final row (clears it instead). Behavior pinned in 7 jsdom tests (app package).
- **fit-format.ts (new, pure)** — textbook equation strings (continuation signs, U+2212, unicode superscripts) + the r²/R² line; 6-sig-digit coefficients. Unit-tested.
- **board.ts** — `setScatter()`, `plotFit()` (dashed green — distinct from the student's own blue curve), `fitView()` (frame the data, 10% margin, degenerate-span guard).
- **calculator.ts** — a `Data` header toggle (graphing mode only, hidden when `allowedRegressionModels` is empty) flips `data-view` on the panel: the field + keypad hide and a two-column layout appears (table + model select + "Fit view" + aria-live results | board). **CSS-only view switch, no DOM reparenting** — JSXGraph keeps its container. Config read permissively (garbled array → all models; unknowns filtered, canonical order).
- **Editor (`9df8738`)** — `CalculatorSection` gains per-model checkboxes under a "Regression (data panel)" group (canonical order regardless of click order; visible only in graphing mode); the live preview re-mounts on model changes. `/dev/calculator` harness gained model toggles + a sample-data hint. Serialize is untouched opaque-carry (one test literal widened).

Verified: full suites green (schema 117 / graph-kit 52 / renderer 298 / app 257), typecheck + lint + production build clean, Vite module-transform smoke against the running dev server. ⚠️ **Interactive browser pass pending** — a second session's dev server held the preview port this session; exercise `/dev/calculator` (enter (1,4) (2,7) (3,12) (4,21) → Exponential should read y = 2.3094 · 1.7356ˣ, r² = 0.9999) before calling the stage fully verified. **Next: Stage 4** — multi-expression list (N rows, sliders, points, color coding).

---

## 2026-06-23 — Calculator Stage 2 (graphing, JSXGraph lazy-split) — shipped

Single-function graphing for the calculator (`5e513ac`). A spike found **JSXGraph is ~240 KB gz / 192 KB br** (939 KiB min — 2× the design doc's stale "~120 KB"), so rather than bundle it into the kit, it's **code-split into its own chunk loaded only in graphing mode** (the locked "lazy-split" decision): scientific-only calculators stay ~264 KB gz; a graphing calculator pulls the JSXGraph chunk (+240 KB gz) on demand and caches it.

- **evaluate.ts** — `compileFunction(expr)` returns `(x) => number` (math.compile in `x`; deg/rad + restriction gates; NaN at out-of-domain so the curve breaks rather than emitting garbage). 6 tests.
- **board.ts (new)** — the board layer: `createBoard()` → `{ plot, destroy }` over JSXGraph (axes/grid, drag-pan, wheel-zoom) + baseline a11y (`role`/focusable, arrow-key pan + `+`/`-` zoom, an aria-live viewport readout). It STATICALLY imports JSXGraph; everything else dynamic-imports `board.ts`, which is what makes esbuild split JSXGraph out. Deliberately NOT re-exported from index.ts (that would static-import it and defeat the split).
- **calculator.ts** — graphing mode swaps the numeric result for the board, lazy-imports `board.ts`, plots the live expression (a constant → a horizontal line); an `x` variable key replaces `!` in graphing mode; RAD is the default angle for graphing (degrees flattens `sin(x)` over a default window).
- **build-graph-kit.mjs** — esbuild `splitting:true` → entry `graph-kit-<hash>.js` + `graph-kit-chunk-<hash>.js` (JSXGraph) + a tiny shared chunk; the manifest records the ENTRY (matched on `index.ts`, since esbuild marks `entryPoint` on dynamic-import targets too — an early bug had it pick the JSXGraph chunk); uploads every `.js` to `shared/`. The entry references its chunks by relative URL (resolves same-origin on R2).
- **editor** — a Mode selector (scientific/graphing) in `CalculatorSection`; the live preview reflects it. `/dev/calculator` harness gained a mode toggle.

Browser-verified via `/dev/calculator`: plots x² (parabola) and sin(x), re-plots on change, arrow-key pan + `+` zoom announce the viewport via aria-live, the `x` key builds x². Suite: schema 113 / graph-kit 32 / renderer 298 / app 250; typecheck clean. **Next:** Stage 3 — data table + regression (linear/quad/exp), the Texas Algebra I requirement; the least-squares engine + table stay standalone so the future graded-regression block reuses them.

---

## 2026-06-21 — Calculator tool (Phase 2.7, Stage 1: scientific) — code-complete

The first face of the shared graphing kit (built bottom-up; the graded interactive-graph block drops onto the same kit later). Design + locked decisions in [docs/design/calculator-tool.md](../docs/design/calculator-tool.md). A teacher can enable + restrict an on-screen scientific calculator per activity; students summon it while working; it's a scaffold — never scored, no submission, no answer key.

**Bundle-weight spike (the locked-decision keystone).** Measured through esbuild against real MathLive 0.109.2: MathLive input is a fixed ~219 KiB-gzip floor; the evaluator swings ~280 KiB (Compute Engine +283, math.js-number +42, hand-rolled +1). **Locked:** evaluator = **math.js number-only** behind a single `evaluate()` seam (Compute Engine = drop-in escape hatch); delivery = **one shared content-hashed kit on R2**, lazy-`import()`ed on first summon; fonts via jsDelivr (matching KaTeX; the "fonts on R2" idea was dropped — jsDelivr is the one source that works identically in app + published without context detection).

- **Schema slice (`77ff8e3`).** `CalculatorTool`/`CalculatorRestrictions` in `packages/schema/src/document.ts`, `calculator?` on `ActivityDocument`, `createCalculatorTool()` factory, 12 tests. `mode` enum `scientific|graphing` (defaults `scientific` — the only Stage-1 capability); permissive restriction defaults; no `schemaVersion` bump.
- **Renderer slice (`d7cf6cf`).** `renderCalculatorTool()` emits the cheap half — `<div class="calculator-tool" data-block-category="scaffold">` (summon button + empty mount + `data-calculator-{mode,config,kit-src}`), gated on `doc.calculator.enabled` AND `RenderContext.calculatorKitUrl` (absent → omitted, graceful). A ~0.8 KiB `runtime/calculator-summon.ts` sidecar (inlined only when a calculator is emitted) lazy-imports the heavy widget on first click. RUNTIME.md contract + 5-build pipeline updated; print CSS hides it; 8 renderer tests.
- **Widget slice (`9f82383`).** New **`@activity/graph-kit`** package (mathlive + mathjs). `evaluate.ts` — the engine-agnostic seam: normalizes MathLive AsciiMath → math.js, deg/rad-aware + restriction-gated + correctly-named ln/log10 functions; **26 unit tests against real `convertLatexToAsciiMath` output** pin the "is the glue leaky?" risk (it isn't). `calculator.ts` `mountCalculator()` — MathLive field + scientific keypad + live result + deg/rad toggle + `allowTrig`/`allowLogExp` key gating, non-modal floating panel that injects its own styles; returns `{toggle,isOpen,open,close,destroy}`. Browser-verified via a dev-only `/dev/calculator` harness. **Fixed a destroy-while-focused MathLive crash** (removing a focused field fires `onBlur` against a dead model → blur before remove; don't steal focus on remount).
- **Build-hosting slice (`f581685`).** `scripts/build-graph-kit.mjs` (`pnpm build:graph-kit`) bundles the kit → content-hashed `graph-kit-<hash>.js` (967 KiB / 264 KiB gz, matching the spike), writes the committed manifest `_shared/graph-kit-manifest.ts`, and PUTs to R2 `shared/` only when R2 creds are in env (idempotent; no-creds runs build+manifest only). `publish-activity` reads the manifest → `calculatorKitUrl`. Brotli via Cloudflare edge.
- **Editor slice (`cfb8f04`).** `tiptapToActivity` gains a `calculator?` opaque-carry arg (parallel to `referencePanel`). A `CalculatorSection` disclosure (🧮) in the editor settings sidebar: enable toggle + `allowTrig`/`allowLogExp` checkboxes + a **live preview** mounting the same `mountCalculator()` students get (re-mounts on flag change). `calculator` state loads from `doc.calculator`, folds into the autosave fingerprint, and saves through. 5 serialize round-trip tests.

Suite at completion: schema 113 / graph-kit 26 / renderer 298 / app 250; typecheck clean. **To go live:** run `pnpm build:graph-kit` with R2 creds (upload), commit the manifest, redeploy `publish-activity` (STATE pending action). **Graded regression** captured as a future variant of the *graded* face ([interactive-graph-block.md](../docs/design/interactive-graph-block.md)); not scheduled. **Next:** Stage 2 — single-function graphing (JSXGraph board layer).

---

## 2026-06-12 → 2026-06-19 — STATE "Recently completed" log (moved from STATE 2026-07-12 drift-audit)

- **Order-independent blank groups** (2026-06-17; deployed + verified live on a published page 2026-06-18) — a blank can be flagged `interchangeableWithPrevious`; the renderer compiles adjacent runs into a shared `data-blank-group` id and the runtime scores each group with consume-once bipartite matching (each correct answer satisfies one blank; document-order tiebreak; grouped blanks resolve at check/submit, not immediate-mode blur). Authoring: a popover checkbox (hidden on a block's first blank) + a ⇄ chip cue; markdown import via a leading-tilde marker (`{{~3}}`); dashboard drill-down shows "x or y (any order)". Client-authoritative scoring, so no Edge Function change. DECISIONS → "Order-independent blank groups".
- **E2E locked-mode + dashboard** (2026-06-17) — author-confirmed working. Locked-mode publish → check freezes the checked section's inputs + check button, solution reveals, score shows; submit → row appears in the Submissions dashboard with per-blank answer-key/student detail. Prep was code-side de-risking (`seed-e2e-locked.sql` validated against the known-good free seed; freeze path traced + unit-covered). Completed the End-to-end manual test item and unblocked the legacy-bucket cleanup (bucket deleted 2026-06-18).
- **CI branch-filter narrowing** (2026-06-17) — CI's `push` trigger limited to `main` (was unfiltered, firing on every branch). Feature branches now get a single PR run instead of double-firing on push + PR; merges/direct commits to `main` still run. `pull_request` still covers all PRs.
- **Deferred test coverage** (2026-06-13) — `init.test.ts` now covers `state.blanks`/`state.blocks` (one defaulted entry per ref, empty when none). The blank-edit popover's draft/commit/close decisions were extracted to a pure `blankPopoverLogic.ts` (behavior-preserving lift out of `BlankEditPopover`/`BlankPopoverHost`) and unit-tested (`blankPopoverLogic.test.ts`, 25 cases). Refactor browser-smoke-verified: edit commits on outside-click close, whitespace stripped, selection released.
- **Foldable × columns verification** (2026-06-13) — a top-level columns container flows whole through the foldable, never splits, `fr` tracks resolve against the fixed panel width. Tests + dev-only `/dev/foldable-columns` bench. DECISIONS → "Structural columns + variable block sizing".
- **CI + housekeeping** (2026-06-13) — `.github/workflows/ci.yml` (typecheck → lint → test → build → bundle-staleness guard, on push + PR); app `typecheck` + root `lint` scripts; `packageManager: pnpm@11.1.2` pin; pre-existing lint errors cleared (0 errors / 2 intentional warnings).
- **Variable block sizing** (2026-06-12/13) — COMPLETE + deployed (publish-activity v34). DECISIONS → "Structural columns + variable block sizing"; design in [design/variable-block-sizing.md](design/variable-block-sizing.md).
- Also: the redundant-`Underline`-extension cleanup (`3aaf139`, 2026-06-19); image resize drag-handles + the other real-mouse GUI passes confirmed working by the author (2026-06-16).

## Snapshot as of 2026-06-11 — "Current focus" narratives

(Verbatim from STATE.md when this archive was created: print feature Drops A–D, structural columns, the Phase 2 rich-text slice, Stage 16 + hardening pass, Stage 15 + answerFeedback.)

**Print feature — teacher-configurable printables (Drops A–D) — COMPLETE (code + tests; GUI-tested by author this session).** The whole feature follows the "one renderer, not two" principle: print is the same `ActivityDocument`→HTML path, with print config producing classes / CSS vars / data-attrs consumed under `@media print`. Schema additions are optional-with-defaults, so **no `schemaVersion` bump, no migration**. Built client-side where possible — the print route imports `@activity/renderer` directly via Vite, so it needs **no Edge Function and no redeploy**.

- **Drop A — schema + renderer foundation (`1ba8a34`).** `PrintConfig` + `PrintHeader` on `ActivityMeta` (`print: PrintConfig.default({})`), per-block `FillInBlankBlock.workSpace`. Renderer emits a per-document `<style>@page{size;margin}</style>` (paperSize+margin can't be CSS vars — `@page` can't read them), `--print-*` container vars (columns/workSpace/fontSize/problemSpacing) read by `@media print`, a print-only header (Name/Date/… fill-in lines), and `renderActivityForPrint` — the print document: same body, none of the interactive chrome.
- **Drop B — editor authoring UI + print confidence (`fca4a3e`).** A "🖨 Print & worksheet layout" disclosure in `ActivityEditor` (paper/columns/margin/font/spacing/workSpace + header-field toggles + comma-separated custom fields); a per-problem "Print work space" control in `FillInBlankView`. `meta.print` round-trips **for free** (`tiptapToActivity` embeds `meta` whole); only per-block `workSpace` needed a Tiptap attr + serialize. Plus a **hand-markable confidence row** that prints (paper twin of the interactive `.js-confidence-rating` fieldset, which is print-hidden) — fixes "space reserved but nothing rendered."
- **Drop C — the print route (`12a1071`).** `/activity/:id/print`: client-side, three-way load (draft → published version → error, mirroring the editor), an `<iframe srcDoc>` that IS the print source (Print button calls its `contentWindow.print()`), session-only layout overrides + Reset (shadow the saved config without touching it), and a "Show answers" answer-key variant (`renderActivityForPrint(doc, { showAnswers })` prefills blanks with their canonical answer).
- **Drop D — the journal foldable (THIS commit).** A "Journal foldable" **layout option** in the print route, built **client-side, DOM-measured (Route 2)** — never on the published static page. New engine under `packages/app/src/lib/foldable/`: `geometry` (PrintConfig → landscape sheet → one panel's inch/px budget) → `measure` (offscreen iframe reports each block's printed height) → `paginate` (greedy vertical packing into fixed panels, never splits a problem) → `compose` (duplex booklet imposition) → `render` (assemble the printable HTML). The load-bearing invariant: **measure === print**, guaranteed by one shared stylesheet (`styles.ts`) used in both the measuring iframe and the printed document, which promotes the renderer's `@media print` rules to unconditional. **Confirmed geometry:** single vertical fold, 4 half-sheet panels on a landscape sheet (2 per duplex face), reading order `[content #1, #2, #3, blank glue tab]` — **glue tab is always the fixed back cover**; **overflow spills into multiple self-contained foldables** (3 content panels each). Required re-exporting `blockStyles` + `katexCss` from `@activity/renderer` (additive; the app imports renderer source, so no rebuild). Pure core (`paginate`/`compose`) is unit-tested; the DOM glue is GUI-tested by the author (playground, satisfactory).
- **Tests + builds green:** app **75** (10 new foldable tests) / renderer **225**; `tsc -b`, app vite build all clean. ⚠ **Pre-existing lint errors remain in `FillInBlank.ts:6`** (unused `Options`/`Storage` generics in a module augmentation — red since Drop B `fca4a3e`, NOT from this work) — flagged for a separate one-line fix (eslint-disable / repo ignore-pattern).
- **No deploy needed.** The print route + foldable are entirely client-side. The renderer-bundle / `publish-activity` redeploy path is untouched (the published page's baseline print CSS already shipped pre-Drop-A; `showAnswers` is print-route-only and never reaches `publish-activity`).

**Structural authored columns — COMPLETE** (schema+renderer `ee3c544`, editor+grid-lines `e16d3b3`): a side-by-side container block so columns are part of the *content* and render consistently online + in worksheet print + inside a foldable panel, with an optional ruled-grid mode (per-block tri-state + activity-wide print default). ⚠ Needs a `publish-activity` redeploy to reach published pages. See Nearest next steps for the full writeup and the next goal (columns polish + variable block sizing).

**Phase 2 (first slice) — rich text + inline math in popover/settings fields — is COMPLETE (code + tests; live UX unverified).** The blank `hint`, blank `mistakeFeedback[].feedback`, and FillInBlank `solution` fields now accept inline rich text (bold/italic/code/underline/sub/sup) and inline KaTeX — matching how problem prose already renders. Scope is **inline-only** (no block content), the balance the author approved.

- **Editor stores canonical `InlineNode[]`.** These three attrs hold the schema's inline form directly (Tiptap node attrs carry it opaquely; `Blank.ts`/`FillInBlank.ts` parse/render it via `data-hint`/`data-mistake-feedback`/`data-solution` JSON). So `serialize.ts` is a trivial pass-through — it no longer coerces strings. New reusable `InlineRichTextEditor.tsx` (nested Tiptap, StarterKit trimmed to inline marks + `Subscript`/`Superscript`/`MathInline`) owns Tiptap↔InlineNode conversion via newly-exported `activityInlineToTiptap`/`tiptapInlineToActivity` + `InlineNodes` type from serialize. `BlankEditPopover` and `FillInBlankView` render it (keyed by `blankId` so the uncontrolled editor remounts only on retarget; live-commit never resets the caret).
- **Server pre-renders, client clones (KaTeX stays server-side).** Same pattern as prose: the renderer pre-renders rich popover/solution content into hidden `<template>` nodes; the runtime clones them client-side, so the ~280 KiB KaTeX never ships to students. Runtime bundle regenerated — **14.8 KiB** (budget 20). `runtime-bundle.ts` + `supabase/functions/_shared/renderer.bundle.js` rebuilt.
- **Tests + builds green:** schema 30 / renderer 212 / app 63; `tsc -b`, app vite build, `pnpm -r typecheck` all clean. Pre-existing unrelated lint errors remain in `FillInBlank.ts:6` (unused `Options`/`Storage` generics — confirmed on main via `git stash`).
- **⚠ Two follow-ups (author):** (1) **`supabase functions deploy publish-activity`** is required for the new rich content to go live on published pages — until then the bundle change is committed but not deployed. (2) **Browser UX verification of the nested mini-editors is still pending** (caret behavior, math insertion, virtual-keyboard interplay with the popover) — covered by code/tests but not yet exercised live.

**Stage 16 — Submissions dashboard — is COMPLETE and live-verified.** A per-activity dashboard at `/activity/:id/submissions` with a Summary/All-attempts toggle, per-student grouping (latest headline + best secondary + attempt count), and an expandable drill-down that maps each blank response back to its problem prompt/answer key plus per-section checkpoint results. See Nearest next steps #6 for the full design + the two deviations from the original plan (latest-not-best headline; `activityType` filter dropped).

The author ran the live pass this session; three issues surfaced and were fixed:
- **(a) Published-URL retrieval was hard.** The live R2 URL was only shown in the post-publish `success` state of `PublishControl` — reopening a published activity gave no way to get the link. Added a persistent `View published page · Copy link` affordance in the editor header (`ActivityEditor.tsx`), gated on `current_version_id`, building `{VITE_PUBLISHED_URL_BASE}/{id}/index.html`. **New client env var `VITE_PUBLISHED_URL_BASE`** mirrors the publish function's `R2_PUBLIC_URL_BASE` secret (write-only on Supabase, so it had to be duplicated client-side); unset → the link hides rather than rendering a broken URL. Set in `.env.local` (gitignored); documented in `.env.local.example`.
- **(b) Blank-settings authoring was undiscoverable.** The `⚙ Settings` footer in `FillInBlankView.tsx` was gated on Tiptap's `selected` prop, which is only true for a NodeSelection of the whole block — clicking *into* a problem makes a TextSelection inside it, so `selected` stayed false and the worked-solution/confidence panel never revealed. Now shown on **every** fill-in-blank while the editor is editable (`showFooter = isEditable || isConfigured`).
- **(c) Student submissions 401'd** with `{"code":"UNAUTHORIZED_NO_AUTH_HEADER"}`. `ingest-submission` had been deployed with `verify_jwt: true`, so the platform gateway rejected anonymous student POSTs before reaching the function. **Redeployed via CLI with `--no-verify-jwt`** (`supabase functions deploy ingest-submission --no-verify-jwt --project-ref dtqutpdplefmufrrakxs`) → now `verify_jwt: false`. No code change — the function self-authenticates with the service role and validates in its body + the `ingest_submission` RPC. There is no `supabase/config.toml`, so this flag lives only on the platform; re-set it on any future CLI redeploy of this function.

Also seeded **3 `[TEST]` activities + 11 submissions** straight into the live DB to exercise the dashboard (generator validated every doc/blob through the real Zod schema before insert; re-runnable SQL at [scripts/seed-test-data.sql](scripts/seed-test-data.sql), idempotent teardown at top). Covers multi-attempt grouping, latest≠best (Carlos regresses), confidence, checkpoints, v1 migrate-on-read, removed-blank, unreadable-responses, null-score edge cases. Note: seeded rows are `published` but their HTML was never uploaded to R2, so their `View published page` link 404s until a real Publish.

### Post-Stage-16 hardening pass (code review)

A `/code-review` of the Stage 16 diff surfaced ~10 findings; all addressed. Most were internal-correctness fixes in `Submissions.tsx` / `submissions.ts` (no behavior or context change): synchronous `loadState` reset on activity switch so back/forward doesn't flash the prior activity's rows; NaN-safe checkpoint sort (`Infinity - Infinity`) and deterministic blank/problem tiebreaks; coerce `score` from PostgREST's `numeric`-as-**string** to a real number at the query boundary; float-safe `formatScore` (snap to 4-dp before scaling so `0.575*100` doesn't drop a half-percent); plus three hardened test fixtures. App **63 tests + tsc green.**

The one finding that **changes context** is the answer-key version-skew fix:
- **Submissions are now pinned to the version the student answered.** New migration **[0007_submission_version.sql](supabase/migrations/0007_submission_version.sql)** adds a nullable `submissions.activity_version_id` (→ `activity_versions(id) on delete set null`), backfills existing rows to each activity's `current_version_id`, and `create or replace`s `ingest_submission` to record `current_version_id` on every new row (+ in the audit-log metadata). **Signature unchanged → `ingest-submission` Edge Function needs NO redeploy.**
- **The dashboard indexes each submission against its own version.** `Submissions.tsx` now builds one `ActivityIndex` per referenced version (loaded via a single `.in('id', …)` on `activity_versions`) and resolves per-row via `resolveIndex(row.activity_version_id)`, falling back to the current version for null/legacy/unparseable rows. So the drill-down shows the answer key the student actually saw — correct even after a republish (previously it always used the current version). `SubmissionRow` gained `activity_version_id: string | null`.
- ⚠ **Migration 0007 is written but NOT yet applied.** The author applies it (`supabase db push` / dashboard) — same as git pushes. Until applied, every row's `activity_version_id` is null and the dashboard falls back to the current version (identical to pre-fix behavior, no regression). After apply, only *new* submissions get true per-version accuracy; pre-migration rows can't be retroactively attributed (that data was never recorded) and stay backfilled to the current version.

**Next:** Apply migration 0007 (author). Then Phase 1 polish / print feature.

**Stage 15 — Editor UI for remaining feature fields — is COMPLETE.** Activity-level metadata pickers and FillInBlank block-level field authoring exist in the editor; the locked-mode checkpoint validation warns (non-blocking).

What landed this stage (editor + serialize only — NO renderer/runtime/bundle change; the renderer already emitted `data-solution`/`data-has-confidence-rating`/`data-skills` and the runtime already consumed them, so this stage only made the editor *produce* those fields):

- **Activity-settings panel (`ActivityEditor.tsx`).** A collapsible "⚙ Activity settings" disclosure under the title input. Three `<select>` pickers — `submissionMode` (single/locked/free), `revisionMode` (free/locked), `activityType` (worksheet/exit_ticket/warm_up/review) — wired straight to `setMeta`. Meta already round-tripped through `draft_content` and `changeKey` already fingerprinted it, so autosave picks up changes for free. `revisionMode` is **disabled with explanatory text when `submissionMode === 'single'`** (schema ignores it there). `gradingMode` deliberately **omitted** (inert in Phase 1 — a picker would imply behavior that doesn't exist).
- **Locked-mode checkpoint warning.** Amber banner under the settings panel, shown when `submissionMode === 'locked'` AND `hasNonCheckpointSection(tiptap)` is true (any section — including the implicit leading run before the first `sectionBreak` — that isn't a checkpoint). **Warns, does not block save** (addresses open-question #258). The walk mirrors `splitTiptapBlocksIntoSections` in serialize.ts.
- **FillInBlank block-level fields (`FillInBlank.ts` + `FillInBlankView.tsx`).** Added `solution` / `hasConfidenceRating` / `skills` attrs (parse/render via `data-solution`/`data-has-confidence-rating`/`data-skills`). A footer disclosure in the NodeView (contentEditable={false}, hidden when the block is plain + unselected + unconfigured) exposes a `solution` textarea and an "Ask for a confidence rating" checkbox. Document concerns write via `updateAttributes`; only the open/closed state is React `useState` (5-commitments rule).
- **Serialize round-trip (`serialize.ts`).** New `tiptapFillInBlankToActivity` carries `solution` (only when non-empty), `hasConfidenceRating`, and `skills` into the ActivityDocument — replacing the old hardcoded `hasConfidenceRating: false`/`skills: []`/dropped-solution. `activityFillInBlankToTiptap` now emits all three attrs (explicit defaults `''`/`false`/`[]`) so the editor round-trips them.
- **`skills` UI deferred to Phase 2** (per the schema's own scheduling — every skills comment reads "Editor UI for this field is Phase 2"). The attr still round-trips through serialize and the node so any imported/future-authored tags survive; there is just no editing control. Confirmed with the author.
- **Tests + verification.** Added 3 serialize round-trip tests for the block-level fields (round-trip, into-ActivityDocument, defaults-absent). App **50 tests green**; `pnpm --filter @activity/app build` clean (tsc -b + vite). No bundle regen (no renderer/runtime change). **Live-UI pass DONE** — author exercised the editor settings + `answerFeedback` picker on a real authed activity; features work.

### Follow-on: `answerFeedback` mode (configurable answer validation)

The green-correct / red-wrong blank validation used to be **always on** (every blank self-checked on blur). The author flagged this should be opt-in. Resolved as a **separate, orthogonal `ActivityMeta` field** (`answerFeedback: 'immediate' | 'on_check'`, schema default `'on_check'`) — NOT a fourth `submissionMode`, mirroring how `submissionMode`/`revisionMode` are kept as independent enums.

- `'immediate'` — blur scores the blank; student sees correct/incorrect right away (the old always-on behavior).
- `'on_check'` — correctness stays hidden until a section check or final submit (the **new default** for fresh activities).

What changed (this **DID** touch renderer/runtime/bundle, unlike Stage 15 proper):
- **Schema** (`document.ts`, `factories.ts`): added `answerFeedback` enum (default `on_check`); factory constructs it explicitly.
- **Renderer** (`document.ts`): config blob now carries `answerFeedback`.
- **Runtime** (`config.ts`, `blanks.ts`, `index.ts`): `RuntimeConfig.answerFeedback`; `parseConfig` treats it as **not-required** and **coerces missing/invalid → `'immediate'`** (pre-field published pages keep their original self-check-on-blur behavior — schema default and runtime fallback intentionally differ). `wireBlanks(answerFeedback, …)` only attaches the blur-scoring handler in `'immediate'` mode; the input/edit-to-clear handler runs in **both** modes (so editing after a section check still clears a stale border).
- **Editor** (`ActivityEditor.tsx`): a 4th picker in the settings disclosure (`Reveal on check` / `Immediate self-check`); settings grid widened to `sm:grid-cols-2`.
- **Tests:** schema default + explicit + invalid-reject; `parseConfig` preserve/missing→immediate/invalid→immediate; `wireBlanks` blur-gating in both modes + edit-to-clear in on_check. Schema 30 / renderer 207 / app 50 green; all builds clean. RUNTIME.md §7 `wireBlanks` signature updated.
- **Bundle regenerated** (`pnpm run bundle:renderer`) — runtime source changed, so `runtime-bundle.ts` + `supabase/functions/_shared/renderer.bundle.js` are rebuilt. ✅ **`publish-activity` redeployed** — new behavior is live on published pages.

---

## Columns-polish / image-authoring work log + Stage writeups

(Verbatim from STATE.md "Nearest next steps" at archive time. The numbered stage items 1–6 are all complete; item-level detail kept for reference.)

**Structural authored columns — COMPLETE (code + tests; browser-verified in the playground).** A *content* primitive replaces the per-mode CSS `Columns` print settings: the teacher places blocks side by side, so columns render identically everywhere — on screen, in worksheet print, and inside a foldable panel. Two commits:
   - **Schema + renderer foundation (`ee3c544`).** `ColumnsBlock` (`columns: Column[]`, `.min(2).max(6)`) + `Column` (`blocks: ColumnCellBlock[]`, enumerated cell types that **forbid columns-in-columns**, optional per-column `width` weight). Renderer emits a CSS grid with track sizing from a single `--columns-template` custom property (so a media query can override it); `@media screen and (max-width:640px)` collapses to one column while print/foldable stay multi-column. Nested problems number **column-major** (cells walked in array order, sharing the one `nextProblemNumber` closure).
   - **Editor + grid-lines option (`e16d3b3`, this work).** Native Tiptap `Columns`/`Column` nodes (renderHTML/parseHTML + CSS, **not** a React NodeView — sidesteps the Stage-13.5 NodeView reconciliation hazard), insert via slash menu ("2/3 columns") + a toolbar button, `serialize.ts` round-trip. Plus the **grid-lines** feature (author asked for "cells + dividers" + "both"): a per-block tri-state override (`gridLines: inherit|on|off`) **and** an activity-wide print default (`meta.print.gridLines`). The renderer resolves the tri-state and emits `data-grid-lines`, boxing the block + ruling between cells and between stacked blocks in a cell; ruled cells `align-items:stretch` so the between-cell divider spans the full box (fixed a truncated-divider bug where an empty cell cut the rule short). Editor surfaces a contextual "Grid: auto/on/off" toolbar toggle and a "Grid lines on columns blocks" print-settings checkbox; `Columns.configure({ gridLinesDefault })` threads the activity default into the preview (fixed at editor mount).
   - **Schema additive — no `schemaVersion` bump, no migration.** Tests: schema 45 / renderer 235 / app 83, all green; app build clean.
   - ⚠ **`publish-activity` redeploy required to go live.** The renderer bundle (`supabase/functions/_shared/renderer.bundle.js`) was regenerated with the new columns + grid-lines CSS and committed, but `publish-activity` imports that bundle — **author runs `supabase functions deploy publish-activity`** so newly-published pages get the grid CSS. No DB migration. Until redeployed, the feature works in the editor/preview but published HTML carries the old bundle's CSS.

**▶ Active next goal — columns polish + variable block sizing.** The container exists; the remaining work is authoring affordances and the broader sizing vision it was built for:
   - **Add/remove-column controls — DONE (code + live-verified; committed `7b77da6`).** `addColumn`/`removeColumn` commands on the `Columns` extension (`Columns.ts`) wired to two contextual toolbar buttons ("+ Column" / "− Column") that mirror the existing Grid toggle. `addColumn` inserts beside the cell holding the cursor (or appends when the whole block is node-selected); `removeColumn` removes the cell holding the cursor (or the last when node-selected). Both use a shared `findColumnsTarget(state)` selection locator (handles text-cursor-in-cell via `$from.before/after(depth)` and `NodeSelection`-on-block). Schema's 2–6 bounds enforced in the commands (return false at min/max), which also drives the toolbar `disabled` state via `editor.can()`. No NodeView (respects the standing constraint). App build + 83 tests green; live-tested in the playground (caps at 6, floors at 2, cursor stays in a cell across edits, no console errors). No new unit tests — headless Tiptap command tests need a jsdom harness that doesn't exist (same precedent as Stage 13.5 editor work; flagged as housekeeping).
   - **Per-column width presets — DONE (code + tests + live-verified).** A `cycleColumnWidths` command on the `Columns` extension (`Columns.ts`) wired to a contextual "Width" toolbar button mirroring the Grid toggle. Cycles the active block through count-specific presets: 2-col = even / wide-left / wide-right; 3-col adds wide-center; **4–6-col are even-only** so the command returns false and the button disables (still showing "Width: even"). Presets map to per-column `width` fr-weights (even ⇒ all null; wide ⇒ a single `2` on the emphasised column, others null ⇒ 1fr in the renderer), so the editor stores the minimum and the renderer — which already consumes `width` via `--columns-template` since `ee3c544` — honours them **with no bundle regen / redeploy** (editor-authoring only). The editor itself still lays cells equally (`grid-auto-columns:1fr`) by design; width shows in the published/print output, not the editing canvas. Preset logic (`widthPresetOrder`/`presetToWidths`/`detectWidthPreset`) is extracted as pure exported helpers and unit-tested (8 tests in `columns-width.test.ts`); the command's DOM glue is live-verified in the playground (full cycles at counts 2/3, disabled at 4, no console errors). App build + **91 tests** green.
   - **Width visual picker + editor preview + narrow presets — DONE (code + tests + live-verified).** Three upgrades to the width-preset feature above. (1) **The editor canvas now previews the real widths**: `.editor-columns` switched from an equal-split CSS grid (`grid-auto-columns:1fr`) to a **flexbox** row, and each `Column.renderHTML` emits `flex-grow:<weight>` from its stored `width` (flex-grow with basis 0 ≈ the renderer's fr tracks), so a wide/narrow pick is visible while authoring — editor and published output now match. Grid-lines CSS adapted to flex (all selectors were child-based; only the container display changed). (2) **New `narrow-*` presets at count 3** (`narrow-left/center/right`, weight `0.5`): "make one column narrower" as the complement to wide; not offered at count 2 (a narrow-X there is the same ratio as wide-other). Schema/renderer unchanged — `width: z.number().positive()` already accepts `0.5` and the renderer already emits `0.5fr`, so **no bundle regen / redeploy**. (3) **Visual picker** (`ColumnWidthPicker.tsx`) replaces the cycling "Width" toolbar button: a dropdown of layout **thumbnails** (bars whose flex-grow mirrors each preset, emphasised column tinted indigo) the author clicks directly, driven by a new `setColumnWidthPreset(preset)` command (direct-set counterpart to `cycleColumnWidths`, which is retained). Trigger shows the current short label + caret, disables off a columns block and for even-only 4–6-col. Preset helpers extended (`WidthPreset` union + `widthPresetOrder`/`presetToWidths`/`detectWidthPreset` now handle narrow; wide wins over narrow on arbitrary imported weights). Pure helpers unit-tested (**11 tests** in `columns-width.test.ts`, +3); app build + **99 tests** green. Live-verified in playground: seeded 3-col block previews `flex-grow` 1/2/1; cursor-in-cell enables the picker reading "wide C"; dropdown lists all 7 options with the current one checked; picking "Narrow right" sets the 3rd cell `flex-grow:0.5`, closes the menu, updates the trigger, and stores `"width": 0.5` in the JSON.
   - **Image authoring — Drop 1 DONE (code + tests + live-verified; uncommitted at time of writing → committed this session).** A structural `image` block (Tiptap node `Image.ts`, group `block`, `atom`, `draggable`) authored via a clean **anchored-popover** experience that reuses the Stage-13.5 single-root-host pattern (no per-node popover mounting). In-editor look is **Option B: a compact placeholder card** (`ImageView.tsx`, React NodeView) showing an icon + title (alt ‖ filename ‖ "Add image") + path/URL + "Edit"; empty-src cards render dashed with "Add image / Click to set a URL or upload". `ImagePopoverHost.tsx` watches the selection for a node-selected `image` and mounts `ImageEditPopover.tsx` (floating-ui + focus-trap, save-on-blur + flush-on-close, `preserveSelection` to stay open through edits) with **two tabs: Paste URL (live) + Upload (stub — "File upload is coming next")**. Fields: src/alt/caption. Inserted via toolbar ("Image", always enabled) + slash menu (keywords image/picture/photo/figure/img/media); allowed inside columns (Column content spec extended). `serialize.ts` round-trips image ↔ `ImageBlock` (drops empty-src nodes with a warn; caption only when non-empty). Renderer already had `renderImage` (`figure.block-image` + lazy/async img + optional figcaption) — **no renderer/runtime change, no bundle regen, no redeploy** (editor-authoring only; the published img tag was already supported). 5 new serialize tests (round-trip src+alt+caption, empty-caption omission, empty-src drop, schema-valid intermediate, image-nested-in-column); app **96 tests** + build green. Live-verified in playground: insert → empty selected card + open popover; URL/alt/caption commit updates card + JSON; Escape closes + releases; click-to-reopen sets NodeSelection; Upload tab shows the stub.
   - **Image authoring — Drop 2 DONE (code; ⚠ needs deploy + R2 CORS to go live).** New `upload-image` Supabase edge function (`supabase/functions/upload-image/index.ts`) mirroring `publish-activity`'s `aws4fetch` AwsClient R2 PUT: accepts `multipart/form-data { activity_id, file }`, verifies edit rights via the `can_edit_activity` RPC (user-scoped client → correct `auth.uid()`), validates MIME (PNG/JPEG/GIF/WebP/AVIF — **SVG excluded** as an XSS surface) + 10 MB cap, PUTs to `uploads/{activityId}/{uuid}.{ext}` (immutable cache), returns `{ url }` off `R2_PUBLIC_URL_BASE`. Reuses the same R2 secrets as `publish-activity` (no new env). Client: `packages/app/src/lib/uploadImage.ts` (session-token-attached `functions.invoke` with a FormData body, mirrors PublishControl's error-surfacing) + the popover's Upload tab now renders a real file picker with uploading/error states (`ImageEditPopover` gains `activityId`, threaded `ActivityEditor → Editor → ImagePopoverHost`; the **playground has no activityId so the tab shows a "needs a saved activity" note** — verified). On success it commits the returned URL as `src` with `preserveSelection` so the author can add alt/caption without the popover closing. App **96 tests** + build clean; upload path not playground-testable (needs the deployed function + an authed activity). **Author to deploy:** `supabase functions deploy upload-image`, and **add the SPA origin to the R2 bucket's CORS allowed-origins** (browser PUT is to the function, but the editor later loads the image from the r2.dev/custom-domain URL — confirm cross-origin `<img>` works; if a custom domain is used, no CORS needed for `<img>`).
   - **Image authoring — live preview DONE (code + build; playground DOM/CSS-verified).** Replaced the in-editor compact card with a **live preview of the actual image** once a `src` loads (`ImageView.tsx` rewrite): renders the `<img>` height-capped at 280px (`max-width:100% / object-fit:contain`) with a hover-only "Edit" chip and the caption beneath. The compact card is retained for two fallback states — **empty** (dashed "Add image") and **broken URL** (`onError` → amber-tinted `.image-card.is-broken` "Couldn't load — click to edit the URL"). `ImagePopoverHost` anchor selector relaxed from `.image-card[data-image-id]` to `[data-image-id]` so the popover anchors in every state. Editor-only — no serialize/renderer change. App build clean; 96 tests still green; verified in the playground (preview `<img>` loads with correct alt/caption, card replaced, popover anchor intact — pixel layout unmeasurable in the 0×0 headless viewport, CSS confirmed correct).
   - **Drag-between-cells — DONE (code + tests + DOM-verified; committed `6c946de`). ⚠ live drag gesture still needs a human pass.** Authors can drag a block from one column cell into another (and reorder within a cell), and move the whole columns block via a dedicated grip. Two parts. **(1) The inner-block hover handle** — the existing `@tiptap/extension-drag-handle-react` plus **one config object**, `packages/app/src/editor/dragHandleNested.ts` (`columnsNestedDragOptions`), passed as `<DragHandle nested={…}>` in `Editor.tsx` (2-line diff). The handle defaulted to top-level blocks only (hovering inside a columns block grabbed the *whole* block), so nested mode is enabled, scoped surgically with **`defaultRules: false`** + a single custom rule (`columnsOnlyDrill`); `edgeDetection: 'none'`. **The hard part was not reaching an inner block but reaching its HANDLE without the target flipping to the container.** The handle floats in the left gutter; to click it the cursor must leave the block's text and cross the cell's left padding (cell 1) or the inter-column gap (cell 2+), and those bands resolve to a *column-boundary* position (depth 2) whose only candidates are the bare cell (never dragged) and the columns container — so the handle flipped up to the container exactly as the author reached for it (the live-reported bug; an earlier `edgeDetection`-only attempt did NOT fix it). **Fix exploits a plugin property:** when the hover scan finds NO eligible candidate it returns early and KEEPS the node it had locked (no flip). So the rule yields *no candidate* in those padding/gap bands: a bare `column` is never a target; the `columns` container is excluded whenever the cursor is inside a cell (still eligible from a depth-1 position outside every cell as a harmless fallback); a deeper block is a target ONLY when the resolved position is inside a `column`. Net: hover an inner block → its handle appears; slide left to the handle → it stays on that inner block (gap/padding produce no rival). **(2) The whole-block grip** — instead of a geometric "rail" (v1's `.editor-columns { padding: 0.875rem 0 }`, which couldn't survive grid-lines mode without re-introducing top/bottom divider stubs, leaving the container ungrabbable there), a **dedicated always-present grip widget** (`columnsGrip` ProseMirror plugin in `extensions/Columns.ts`): a `Decoration.widget` at the block's first inner position renders a small drag dot-grid pinned to the block's top-left corner (`.editor-columns-grip`, `position:absolute; translate(-50%,-50%)`, dim 0.45 → 1 on hover). Its `dragstart` selects the `columns` node (`NodeSelection`) and seeds `view.dragging = { slice, move: true }` so PM's native drop moves the whole block; `stopPropagation` keeps the gesture off the inner handle. Works identically in default **and** grid-lines mode at zero print-fidelity cost, so the rail CSS was removed entirely. **No PM schema / isolating change** — native drop moves blocks across `isolating` cells and auto-backfills an emptied cell with a paragraph. Verification: pure rule core `columnsDragDeduction(nodeTypeName, depth, insideColumn)` unit-tested (7 tests in `dragHandleNested.test.ts`, app **106 tests** + build green); the library's scoring + `clampToContent` were replicated against real playground positions/DOM rects across a 2-cell block — padding/gutter/gap → **null (sticky)**, cell content → inner paragraph, top-level unchanged; the **grip widget DOM was live-verified** in the playground (renders in both default and `data-grid="true"` modes, `position:absolute` so it doesn't disturb the equal-width cells, `draggable`/`contenteditable=false`/SVG present, no console errors). ⚠ Synthetic `mousemove`/`dragstart` do NOT drive the plugin's hover-tracking or a real DnD in the headless preview, so the live hover→drag and grip→drag gestures still need a human pass. Editor-only, no serialize/renderer/bundle change, no redeploy.
   - **Remaining:** the broader variable-block-sizing vision.
   - **Variable block sizing** (the strategic goal this container was the foundation for — differing-width/height blocks, reflow-safe only, no free canvas).
   - **Foldable verification** with a real columns block: `measure.ts` walks `.activity-section > *`, so a top-level container is measured/packed whole by `paginate` — confirm it doesn't split mid-container and its inner width resolves against the panel width.
   - **Soft-deprecate the per-mode `Columns` print controls — DONE (UI-only removal; committed `4a2cb76`).** Now that structural authored columns render in every output, the legacy worksheet `column-count` print setting is redundant. Removed both author-facing controls — the "Columns" dropdown in `ActivityEditor.tsx`'s print disclosure and the session-override "Columns" select in `ActivityPrint.tsx` (which also retires the `layout !== 'foldable'` hide-in-foldable guard, since there's no longer a control to hide). **Deliberately UI-only:** the underlying plumbing is kept dormant — `PrintConfig.columns` (schema), the `--print-columns` container var (`renderer/src/document.ts`), and its `column-count: var(--print-columns,1)` `@media print` rule (`renderer/src/runtime/styles.ts`) all remain, each annotated with a DORMANT note explaining why. Rationale: (a) activities already saved with `columns:2/3` keep printing as authored (hiding the control doesn't neutralize stored values — the renderer CSS is untouched on purpose), and (b) the feature can be re-exposed later with just the dropdown, no schema/renderer/redeploy churn. New activities default to `columns:1` (a no-op). **No renderer behavior change → no bundle regen / redeploy needed.** Schema 45 / renderer 235 / app 106 tests + app build all green.

1. **Address bugs with the published activity function.** ✅ The bugs found so far have been addressed (see recent fix commits — hard_break newlines, inline KaTeX CSS). Keep this as the running catch-all: as new published-activity bugs surface, capture each as reproduced (steps, expected vs actual), fix, regenerate the bundle if runtime/renderer source changes, redeploy `publish-activity` if the function changes, re-verify against a real published URL.

2. **End-to-end manual test** (now actually possible). Build a test activity with: multiple sections (at least one checkpoint), several fill-in-blank problems with hints and mistake-feedback entries authored via the popover, at least one block with a solution, at least one block with confidence rating enabled, in `free` mode first then re-test in `locked` mode. Verify:
   - Authoring works through the popover (Stage 13.5)
   - Refresh persists all popover-authored fields (Stage 13.5)
   - Published HTML carries all data attrs from popover fields
   - Blur a blank → see correct/incorrect class + aria-invalid
   - Type a known mistake → see targeted mistake feedback in the slot
   - Click hint button → global hint modal opens with that blank's hint; close → modal hidden (open state not restored on refresh)
   - Click "Check this section" → see section score, solutions reveal, in locked mode inputs freeze
   - Refresh page → all state restored exactly (typed values, scores, solutions revealed, lock state, hint reveals)
   - Select confidence → restored on refresh
   - Submit → payload includes per-blank `confidence` and `responses.checkpointResults`
   - Reload after success → fresh form (persistence cleared)

3. **Cleanup after end-to-end test passes.** Delete the legacy `activities` Supabase Storage bucket (no longer used). Remove related env vars / secrets that referenced it. Optional: leave the bucket name in `STORAGE_BUCKET` env var as a vestigial alias in case any rollback is needed within the same week.

4. **Stage 14 — Submission flow polish.** ✅ DONE (this session). Retry-with-backoff + persisted pending-submission slot, attempt reconciliation, free-mode resubmit, `beforeunload` guard, PublishControl detail surfacing, useAutosave `flush()`. Tested; bundle regenerated. The one remaining manual-verification gap: exercise resubmit + retry on a *real published URL* during the #2 e2e pass (unit tests cover the logic, not the live network path).

5. **Stage 15 — Editor UI for remaining feature fields.** ✅ DONE (this session). Activity-level `submissionMode`/`revisionMode`/`activityType` pickers in a settings disclosure; FillInBlank block-level `solution` + `hasConfidenceRating` authored via an inline NodeView footer; serialize round-trips all three new block fields. Locked-mode checkpoint validation = non-blocking warning. **Scope notes:** `gradingMode` picker omitted (inert in Phase 1); `skills` editing UI deferred to Phase 2 (attr still round-trips); the standalone `ProblemBlock` was dropped from scope — it has no editor representation (the toolbar "Problem" button inserts a `fillInBlank`), so there was nothing to author. **Live-UI verification: ✅ DONE** — author exercised the settings pickers + `answerFeedback` on a real authed activity; all working.

6. **Stage 16 — Submissions dashboard with all-attempts toggle. ✅ COMPLETE — live-verified.** Code + 13 new unit tests + app build all green; no bundle regen (app-only — no renderer/runtime/schema source touched). Author ran the live pass this session against seeded data; three issues found and fixed (published-URL retrieval, blank-settings discoverability, `ingest-submission` `verify_jwt` — all detailed in Current focus).

   **What landed:**
   - New route `/activity/:id/submissions` ([Submissions.tsx](packages/app/src/routes/Submissions.tsx)), registered behind `RequireAuth` in [App.tsx](packages/app/src/App.tsx).
   - Pure helper [submissions.ts](packages/app/src/lib/submissions.ts): `groupSubmissions` (per-student grouping, latest+best+count+attempts), `buildActivityIndex` (blank.id→{prompt, answer key, problem #, section} + section index for a given activity document; `Submissions.tsx` builds one index per submission version and falls back to the current version / draft — see post-Stage-16 hardening pass), `formatScore`. Unit-tested in [submissions.test.ts](packages/app/src/__tests__/submissions.test.ts).
   - Summary (default) / All-attempts toggle; summary table (student · latest% · best% · attempt count · last submitted) with expandable per-student drill-down; all-attempts view groups every row by student then attempt #.
   - Drill-down maps each `BlankResponse` to its problem prompt + answer key, shows answer/correct✓✗/confidence per blank and per-section `checkpointResults`; blanks removed by a later edit are labelled "No longer in this activity"; unreadable `responses` jsonb is caught per-row (migrateSubmissionResponses).
   - Entry points: "Submissions" link in the editor header ([ActivityEditor.tsx](packages/app/src/routes/ActivityEditor.tsx)) and per-row on `/activities` ([Activities.tsx](packages/app/src/routes/Activities.tsx) — row refactored from a single wrapping `<Link>` to a flex container so there's no nested anchor).

   **Settled design:**
   - **Per-activity dashboard** at route `/activity/:id/submissions`, reached from a "Submissions" button in the editor header and a per-row link on `/activities`. Submissions are activity-scoped; a global cross-activity view is deferred.
   - **All-attempts toggle, two modes:** *Summary* (default — one row per student: headline score, attempt count, last-submitted) and *All attempts* (every submission row, grouped by student then `attempt_number`).
   - **Summary headline score = latest attempt (primary), best shown secondarily.** ⚠ **CHANGED from original plan** (was "best-score-plus-count"). Rationale: for formative work the latest revision reflects current understanding better than the historical best; best is still displayed, just not the headline.
   - **Student grouping key = exact `display_name` string** (Phase 1 link-share only; `opaque_token` null until Phase 3). Accepted limitation: "Bob S" vs "Bobby Smith" become two students. Roster-canonical identity dedup is Phase 3, not now.
   - **Drill-down:** expand a submission to show per-blank `answer` / correct✓✗ / `confidence`, plus per-section `checkpointResults`. Blank IDs are **mapped to their prompt/answer-key by indexing the exact activity version the student answered** (each submission pins `activity_version_id`; the post-Stage-16 hardening pass added this — see Current focus) so the teacher sees legible problems, and the right answer key even after a republish; legacy/null rows fall back to the current version. No cross-student aggregation ("78% got #3") — that stays Phase 2.
   - **`activityType` filter DROPPED from Stage 16.** ⚠ **CHANGED from original plan** (STATE #6 previously said "Filter by `activityType`"). A per-activity dashboard has one activityType, so the filter is redundant; it only makes sense on a global cross-activity view, which is deferred. Revisit if/when that global view lands.
   - **CSV export deferred** (not in the first cut) to keep scope tight; easy additive follow-on.

7. **Housekeeping (parallel):**
   - `init.test.ts` coverage for `state.blanks` and `state.blocks` initialization (Session 1 leftover)
   - Stage 13.5 popover state machine tests
   - UX validation with 2–3 other teachers on Stage 13 + Stage 13.5 patterns
   - CI workflow: GitHub Actions running `pnpm test` + `pnpm --filter @activity/renderer typecheck` + `pnpm --filter @activity/app build` + `pnpm run bundle:renderer` on push. (Higher priority now: Stage 14 found the renderer runtime test suite had silently never run because `vitest.config.ts` `include` excluded `src/**`, and a committed `tsc -b` break in the app went unnoticed because nothing ran `build`. CI would have caught both.)

8. **Phase 1 polish (after Stage 16 closes the MVP loop):**
   - Markdown paste import
   - Print feature (teacher-configurable printables — see `docs/design/print-and-printables.md`)
   - Custom domain for R2 (when you own a domain)

---

## Archived deploy clearances

Deploy/upload/migration clearances collapsed out of STATE.md's "Pending author actions" once done. Newest first.

- **2026-07-08 — FULL deploy pass (author-confirmed): Drops 0–7 + Stage 5 graphs + typography all live.** In one pass: kit re-hash uploaded (`pnpm build:graph-kit` — comma key + graph widget + static-display board), `pnpm build:fonts` uploaded the 15 typography WOFF2s to `shared/fonts/v1/`, `publish-activity` redeployed (interactive_graph runtime spine, `display` interaction + `wireGraphDisplays` sidecar, tiny-display-graph CSS fix, typography `fontsBaseUrl`), **`ingest-submission` redeployed WITH `--no-verify-jwt`** (wire v4: accepts submission schemaVersion 3 AND 4), app deployed (editor NodeViews, config drawer incl. typography controls + floating calculator preview), affected activities re-published. Cleared STATE pending actions #1a/#1b/#2/#3/#4 in one go.
- **2026-07-06 — kit `graph-kit-ZMCQEGJA.js` uploaded to R2 + `publish-activity` redeployed (author-confirmed).** The calculator graphing-UX overhaul (floating panel, in-panel MathLive keyboard, splitter, hover-trace, sticky axes) and the inline vocabulary-definitions renderer changes are live in the publish pipeline. Only per-activity re-publish remains for either to reach an existing page.
- **2026-07-05 — kit `graph-kit-EQ5MV42W.js` uploaded to R2 + `publish-activity` redeployed.** `pnpm build:graph-kit` uploaded all three code-split files to `shared/`, verified reachable (HTTP 200): entry `EQ5MV42W` (~982 KiB), JSXGraph chunk `X3OE7ZAZ` (~898 KiB), shared chunk `PBY3QZDK` (544 B). `publish-activity` computes `calculatorKitUrl = R2_PUBLIC_URL_BASE + '/shared/' + CALCULATOR_KIT_FILE`, now resolving live; the same redeploy shipped the vocabulary-definitions renderer changes (both baked into the committed `renderer.bundle.js`). Superseded same-week by the `ZMCQEGJA` re-hash above.
- **2026-06-18 — `publish-activity` redeployed + activity re-published — reference panel live.** The on-screen bottom-bar toolbar (with the ~1 KiB `runtime/reference-panel.ts` sidecar: top-edge drag-resize + `ResizeObserver` scroll-clearance) and the print box reach published pages, gated by `meta.print.printReferencePanel`. Deployed after the two live-test fixes (body scroll on the body's `max-height`; resize handle at the panel top edge); author confirmed working.
- **2026-06-18 — `publish-activity` redeployed — order-independent blank groups verified live** (any-order accepted; consume-once rejects duplicate answers; `{{~}}` markdown import round-tripped through publish).
- **2026-06-18 — legacy Supabase Storage `activities` bucket deleted by author** (R2 verified end-to-end; the app's `.from('activities')` calls are the DB table, not the bucket; nothing referenced it; no env vars needed removing).
- **2026-06-17 — migration `0008_soft_delete_activity.sql` deployed — deleting activities works** (see the RLS writeup below and DECISIONS → "Activity deletion").
- **2026-06-16 — cross-origin `<img>` loads from R2 confirmed working; the three real-mouse GUI passes confirmed** (drag-between-cells, image resize handles, nested rich-text mini-editor). Also `publish-activity` redeployed with the submission-payload fix (runtime POSTs snake_case `activity_id`/`display_name`) and `[TEST] E2E Coverage` re-published — live submit verified end to end.
- **2026-06-13 — `publish-activity` at v34** (verified via Supabase API), carrying the full variable-block-sizing bundle (width fill + image fixed-height crop + cell `--cell-min-height`).
- **2026-06-12 — migration 0007 applied; `upload-image` deployed; `ingest-submission` running with `verify_jwt: false`.**

---

## Rolling "Last updated" log

---

**Last updated (2026-11-12):** — first signed-in browser sweep with `pnpm playtest` (~30 features). Fixed and pushed: Responses names sections and questions (1acc0861); a revised answer no longer says "Reviewed" (15f458ab, shell cap 158.6 → 158.7 by ruling); glossary prose joins (4b30bdb5, re-imported live); My activities' "Republish changed" (38306f40). Live: all 21 republished, `report:stale` 0. NEXT: period planner design pass (unchanged); the sweep's low findings wait in TODOS.

**Last updated (2026-06-17):** **Delete activities — RLS soft-delete bug fixed (migration 0008; deployed + verified).** The per-row Delete shipped 2026-06-16 with a client soft-delete (`update activities set deleted_at = now()`) that never actually worked under RLS: Postgres enforces the SELECT policy against the *post-update* row, and `activities_select_own` gates on `deleted_at is null`, so writing the timestamp made the new row invisible to SELECT and the UPDATE was rejected with *"new row violates row-level security policy for table activities"* (no `WITH CHECK` change fixes it; `publish_activity` was spared only because it never touches `deleted_at`). Root cause isolated with synthetic RLS probes (temp tables, rolled back) against the live Postgres engine — the error persisted even at `WITH CHECK (true)` and vanished only when the SELECT policy's `deleted_at` clause was removed. Fixed with a `SECURITY DEFINER` RPC `soft_delete_activity(uuid)` (migration 0008): owner-checked via `can_edit_activity`, audit-logged, mirroring `publish_activity`; runs as `postgres` (BYPASSRLS overrides FORCE RLS), bypassing the SELECT-on-new-row check while keeping the strict policy intact so deleted rows stay hidden from clients. `Activities.tsx` now calls `supabase.rpc('soft_delete_activity', …)`. Migration deployed by the author and delete confirmed working end to end. Durable reasoning in DECISIONS → "Activity deletion — soft-delete via SECURITY DEFINER RPC". Commit `5f4d8f8`.

**Last updated (2026-06-16/17):** **Markdown paste import — COMPLETE + hardened (app-only; no deploy).** Paste-markdown → editor blocks via a standalone converter `lib/markdownToTiptap.ts` (markdown-it, lazy-loaded + vanilla) behind a header **Import dialog** (live block/problem summary, warnings, **Copy AI prompt**). Covers headings, paragraphs, bold/italic/code, nested lists, `{{blanks}}`→`fillInBlank`, `{checkpoint}`→checkpoint section break, `$…$`/`$$…$$` math, `![alt](url)` images; a blank-bearing list flattens to one problem per item; unsupported input degrades to text + warning. Blanks/`{checkpoint}` resolved in the mapper; **math lifted from raw source before markdown-it** so LaTeX backslashes survive CommonMark escaping; `![](url)` lifted into block-level images. App-only/additive — no schema/renderer/runtime change, no bundle, no deploy. Also shipped: the agent-facing [format spec](markdown-import-format.md) + canonical prompt (the model wraps its reply in a fence so chat shows a Copy button → raw markdown; the importer unwraps an outer fence), a **drift guard** binding prompt↔doc↔converter, and a StrictMode RTL regression test for the dialog (the repo's first component-test infra). **Two bug fixes from real-use reports:** (1) the dialog vanished on open — FocusTrap `onDeactivate: onClose` fires on StrictMode's dev double-unmount; close is now driven only by Escape + backdrop handlers (regression-tested); (2) a reported *disabled* Import button traced to a stale dev server — the editor-instance lift (`onEditorReady`) was hardened to report only a non-null editor and never null on cleanup. 69 markdown-import tests. Verified against the live ProseMirror schema on `/playground` and end-to-end by the author in the real `ActivityEditor` route (import persists across reload, appends to existing content, published pages render imported math/blanks). Durable reasoning in DECISIONS → "Markdown import".

**Last updated (2026-06-16):** **End-to-end submit path verified + payload bug fixed.** The first real live-network submit found the runtime POSTing camelCase (`activityId`/`displayName`) while `ingest-submission` requires snake_case (`activity_id`/`display_name`) → `400 activity_id is required`. Fixed: the runtime now sends snake_case (canonical — matches DB columns + RPC), with payload assembly extracted to a pure, unit-tested `buildSubmissionPayload`; the renderer bundle was regenerated and `publish-activity` redeployed + the `[TEST] E2E Coverage` activity re-published. Verified the submission row in the DB: `display_name`, `score 0.75`, `attempt_number 1`, `schemaVersion 2`, 4 blanks, 2 checkpoint sections, per-blank confidence all landed. Seed bed: `scripts/seed-e2e-activity.sql`. (A suspected popover flush-leak on the immediate-close path was also investigated this session → confirmed no data loss.) Remaining e2e bits not yet exercised: the **locked-mode** pass (inputs freeze after check) and the in-app **Submissions dashboard** view.

**Last updated (2026-06-13):** **Variable block sizing — COMPLETE + deployed (publish-activity v34); plus two editor UX fixes.** The strategic goal the structural-columns container was built toward: reflow-safe block sizing (no free canvas). Design pass with the author captured in `docs/design/variable-block-sizing.md`; durable decisions in DECISIONS.md → "Structural columns + variable block sizing". Shipped in four drops (one cancelled). **Drop 1 — foundation (`061d696`).** Shared `sizing.ts` fragment: optional `width` (fraction `(0,1]`) + `align` (`left|center|right`, default center, omit-when-default) on image + math_block; `Column.minHeight` (rem). Renderer emits `block-sized` class + `--block-width`/`--cell-min-height` custom properties + `data-block-align` (narrow screens relax widths to 100%, print keeps them); Tiptap attrs + `serialize.ts` round-trip both directions with bounds guards. Additive ⇒ no `schemaVersion`/`STORAGE_SCHEMA_VERSION` bump, no migration; runtime never reads it (presentational, additive RUNTIME.md contract entries). **Drop 2 — column divider drag-resize: BUILT THEN CANCELLED by author (`034e708` add, `2f5b180` remove).** A widget-decoration divider (pair-preserving reweighting, ratio snapping, single-transaction commit) competed for the same gutter strip as the inner-block drag handle and didn't feel reliable under a real mouse — removed; **width presets remain the column-width system** (schema/serialize untouched, `columnResize.ts` recoverable from git). The lesson — *lead with reliable controls, drag only where it proves out* — shaped the rest of the arc (memory: `prefer-reliable-controls-over-drag-gestures`). **Drop 3 — image resize (`2f5b180`, `254f38c`, `0aa0f7e`).** Popover width chips + alignment buttons as the reliable baseline + side drag-handles on the live preview (snap 25/33/50/66/75/100%, Alt = fine-grained, Escape cancels, one commit/drag); the NodeView previews width/align exactly as published. Extended same-day with **free height**: optional `ImageBlock.height` (rem); when width × height disagree with the natural ratio the image **center-crops (`object-fit: cover`), never stretches** (author chose crop); Auto/value height field + bottom-edge drag-handle. Then split **Auto** (`null` = natural size, never upscaled) from **100%** (`width:1` = explicit fill) after the author flagged the original "Full"-means-Auto labeling as confusing. **Drop 4 — cell reserved work space (`f3f98f1`).** `Column.minHeight` exposed via a **"Cell height" toolbar dropdown** (CellHeightControl.tsx: Auto / 4-8-12rem presets / numeric rem input) driving a new `setColumnMinHeight` command — control-first, no drag; editor-only (renderer already consumed `--cell-min-height` from Drop 1). **Two editor UX fixes alongside (`034e708`):** sticky toolbar on long documents (`overflow-hidden` removed from the editor card since it silently disables `position:sticky`); and no more scroll-to-top when selecting an image low in the page (Image + Blank popovers now mount only after their anchor resolves, stay invisible until floating-ui positions them, and focus with `preventScroll`). Dev-only `window.__tiptapEditor` handle added for scripted browser checks; `app-preview` launch config on port 5199. All drops browser-verified end to end. Final tests: schema 54 / renderer 248 / app 128; `tsc -b` + app build green. ⚠ Standing human-GUI-pass item: the image resize drag-handles (side = width, bottom = height) under a real mouse — toolbar controls/chips fully verified. **Prior:** **Columns polish — drag-between-cells + legacy print-columns cleanup — COMPLETE (code + tests; DOM-verified in playground; two commits).** Two finishing touches to the structural-columns arc. **(1) Drag-between-cells (`6c946de`).** Authors can drag a block from one column cell into another (and reorder within a cell) via the inner-block hover handle, and move the whole columns block via a dedicated grip. The hover handle runs `@tiptap/extension-drag-handle-react` in nested mode scoped by one custom rule (`dragHandleNested.ts`, `defaultRules:false` + `columnsOnlyDrill` + `edgeDetection:'none'`); the hard part was reaching the handle without the target flipping to the container as the cursor crosses the cell padding/gap — solved by yielding no candidate in those bands so the plugin keeps its locked inner node. The columns container is never a hover target (excluded everywhere) — its move is owned by an always-present grip widget decoration (`columnsGrip` plugin in `Columns.ts`) that seeds a native PM node drag and works in both default and grid-lines modes, so the earlier geometric "rail" was removed entirely. Pure rule core unit-tested (7 tests); grip DOM live-verified both modes. ⚠ The live hover→drag / grip→drag *gestures* still need a human pass (synthetic events don't drive the plugin in headless preview). **(2) Legacy print-columns control retired (`4a2cb76`).** The per-mode worksheet `column-count` print setting is redundant now that structural columns render everywhere, so both author-facing controls were removed (the `ActivityEditor.tsx` dropdown + the `ActivityPrint.tsx` session-override, with its hide-in-foldable guard). **UI-only on purpose:** `PrintConfig.columns`, the `--print-columns` var, and the `column-count` `@media print` rule stay dormant (each annotated) so already-saved `columns:2/3` values keep printing and the control can be re-exposed with no schema/renderer change. New activities default to 1 (no-op); **no renderer behavior change → no bundle regen / redeploy.** Schema 45 / renderer 235 / app 106 tests + app build all green. ROADMAP/RUNTIME unchanged (no phase decision moved; both features fall outside RUNTIME's published-runtime scope). Prior: **Structural authored columns + grid lines — COMPLETE (code + tests; browser-verified in playground).** A side-by-side container block (`ColumnsBlock` 2–6 `Column`s, optional per-column `width` weight, columns-in-columns forbidden) that renders identically on screen, in worksheet print, and inside a foldable panel — replacing the per-mode CSS `Columns` print setting with a *content* primitive. Renderer emits a CSS grid driven by a `--columns-template` var (media-query-overridable; collapses to one column under 640px screen only); nested problems number column-major off the shared `nextProblemNumber` closure. Editor uses native Tiptap `Columns`/`Column` nodes (renderHTML/parseHTML + CSS, **not** a React NodeView — avoids the Stage-13.5 reconciliation hazard), inserted via slash menu + toolbar, with `serialize.ts` round-trip. **Grid-lines option** (author asked for "cells + dividers" + "both"): a per-block tri-state (`gridLines: inherit|on|off`) plus an activity-wide print default (`meta.print.gridLines`); renderer emits `data-grid-lines` and boxes the block + rules between cells and between stacked blocks, with ruled cells `align-items:stretch` so the divider spans the full box (fixed a truncated-divider bug on empty cells). Editor adds a contextual "Grid: auto/on/off" toolbar toggle + a print-settings checkbox; `Columns.configure({ gridLinesDefault })` threads the default into the preview. Two commits — schema+renderer `ee3c544`, editor+grid-lines `e16d3b3`. Additive schema (no `schemaVersion` bump, no migration). Tests schema 45 / renderer 235 / app 83, app build clean. ⚠ **`publish-activity` redeploy required** — the regenerated bundle is committed but the function imports it, so the author runs `supabase functions deploy publish-activity` for the grid CSS to reach published pages. Active next goal: **columns polish (per-column width UI, add/remove columns, drag-between-cells) + variable block sizing.** Prior: **Print feature (Drops A–D) — COMPLETE (code + tests; GUI-tested by author).** Teacher-configurable printables on the "one renderer, not two" path: schema additions are optional-with-defaults (no `schemaVersion` bump, no migration), and the print route is entirely client-side (no Edge Function, no redeploy). Drop A schema+renderer foundation (`1ba8a34`), Drop B editor authoring UI + hand-markable print confidence row (`fca4a3e`), Drop C the `/activity/:id/print` route with session overrides + Show-answers (`12a1071`), Drop D the **journal foldable** (this commit) — a client-side, DOM-measured (Route 2) engine under `packages/app/src/lib/foldable/` (`geometry → measure → paginate → compose → render`) whose load-bearing invariant is **measure === print** via one shared stylesheet. Confirmed booklet geometry: single vertical fold, 4 half-sheet panels/landscape sheet, reading order `[content #1,#2,#3, glue tab]` with the glue tab as fixed back cover; overflow spills into multiple self-contained foldables. Required additive re-export of `blockStyles`+`katexCss` from `@activity/renderer` (app imports renderer source → no rebuild). App **75** (10 new foldable tests) / renderer **225** tests + `tsc -b` + app build all green. ⚠ Pre-existing lint errors in `FillInBlank.ts:6` (unused `Options`/`Storage` generics — red since Drop B, NOT this work) flagged for a separate fix. **Active next goal: structural authored columns** (row/column container block — see Nearest next steps → Active next goal). Prior: **Stage 16 — Submissions dashboard — COMPLETE and live-verified.** Per-activity dashboard at `/activity/:id/submissions`: Summary/All-attempts toggle, per-student grouping (latest headline + best secondary + count), expandable drill-down mapping blank responses → problem prompt/answer key + per-section checkpointResults; pure helper `submissions.ts` unit-tested (13 tests). Two deviations from the original plan (Nearest next steps #6): latest-not-best headline; `activityType` filter dropped. **Live pass done this session — 3 fixes:** (a) persistent `View published page · Copy link` in the editor header (new client env `VITE_PUBLISHED_URL_BASE`, mirrors the write-only `R2_PUBLIC_URL_BASE` secret) since the URL was previously only visible in the post-publish session; (b) `FillInBlankView` `⚙ Settings` footer now shows on every problem while editing (was gated on Tiptap `selected`, which never fires for an in-text cursor, so the worked-solution/confidence panel was undiscoverable); (c) `ingest-submission` redeployed `--no-verify-jwt` (`verify_jwt: false`) so anonymous student POSTs stop 401'ing at the gateway (`UNAUTHORIZED_NO_AUTH_HEADER`) — no `config.toml` exists, so re-set this flag on any future redeploy. Also seeded 3 `[TEST]` activities + 11 submissions into the live DB (validated through the real schema; re-runnable `scripts/seed-test-data.sql`). App 63 tests + build green. **Post-Stage-16 hardening pass (`/code-review`):** ~10 findings fixed — mostly internal correctness in `Submissions.tsx`/`submissions.ts` (synchronous loadState reset, NaN-safe/deterministic sorts, numeric-string score coercion, float-safe `formatScore`, hardened fixtures); the one context change is answer-key version-skew — submissions now pin `activity_version_id` so the drill-down indexes the version the student actually answered (correct after a republish). New **migration 0007 is written but NOT yet applied** (author applies; `ingest-submission` needs no redeploy — signature unchanged). App 63 tests + tsc green. Active next goal: **apply migration 0007, then Phase 1 polish** (markdown paste import, print feature). Prior: **Stage 15 — Editor UI for remaining feature fields — complete**, plus the **`answerFeedback` follow-on**. Stage 15: activity-settings disclosure with `submissionMode`/`revisionMode`/`activityType` pickers (revisionMode disabled in single mode; gradingMode omitted); locked-mode non-checkpoint warning (warn, not block); FillInBlank block-level `solution` + `hasConfidenceRating` authored via an inline NodeView footer disclosure; serialize round-trips all three new block fields (skills carried through, editing UI deferred to Phase 2). Editor + serialize only there. Follow-on `answerFeedback` (`immediate` | `on_check`, default `on_check`) makes the green/red blank validation opt-in — a separate orthogonal `ActivityMeta` field; threaded through schema → renderer config blob → runtime (`wireBlanks` gates blur scoring; `parseConfig` coerces missing→`immediate` for pre-field pages) → a 4th editor picker. This **did** change renderer/runtime, so the **bundle was regenerated and `publish-activity` was redeployed** (live). Schema 30 / renderer 207 / app 50 tests + all builds green; RUNTIME.md §7 updated. Live-UI pass ✅ done — author verified the editor settings + `answerFeedback` picker on a real authed activity; published-activity bugs found so far are addressed. Active next goal: **Stage 16 — Submissions dashboard** (Nearest next steps #6).


## Retention-arc verification narratives (2026-08-04, moved from STATE)

*0024 verification, run 2026-08-04 after the author applied it — all green.* FK is SET NULL, `actor_id` still nullable, `audit_log` has left the eligibility guard, the `actor_purged` stamp is present, DEFINER + `search_path=public` intact, grants still `service_role` + `postgres` only. **C1 returned `user_rows_left=0 | stamped=1 | null_actors_now=8` — an account genuinely deleted for the first time on this project**, its audit row surviving and marked; C2 confirms clean rollback (3 users, 165 audit rows, 7 null actors, 0 stamped). D2 confirms the three teacher-side NO ACTION FKs are preserved. D1 restates the one remaining gap: 0 soft-deleted accounts, because nothing starts the clock.

*0023 verification, run 2026-08-04 after the author applied it — all green.* Section 0 confirms it live; A1–A3 pass (deletes the `auth.users` row, the old `delete from users where deleted_at` line is GONE, blocked accounts skipped and counted, DEFINER + `search_path=public` intact); B1 grants still `service_role` + `postgres` only; B2 the FK layout the ruling rests on is unchanged (`submissions.student_id` RESTRICT, `section_checks.student_id` CASCADE, `users.id→auth.users` CASCADE, `audit_log.actor_id` NO ACTION). **C1 — the worst case, every account marked past its window — returned `job SURVIVED (no abort) | users_remaining=3`**, where the pre-0023 function aborted with `23503`; C2 confirms it rolled back clean. D1 restates the live blocker: 3 accounts, 3 blocked by their own audit trail. D2: nothing sets `users.deleted_at`, so the clock never starts. Two round-trips were lost to verify scripts reporting a PASS (and then a not-applied migration) as scary errors; both scripts now open with a section 0 precondition gate.

*0022 verification, run 2026-08-04 after the author applied it — all green.* `verify-0022.sql` A1–A3 / B1–B2 / C1–C2 / D1 all pass: checks are deleted before `activity_versions`, both explicit deletes present with row counting, DEFINER + `search_path=public` intact, grants still `service_role` + `postgres` only, and the `activity_version_id` RESTRICT still in place (it is load-bearing, not collateral). **C1 — the reproduction — returned `purge SUCCEEDED | checks_remaining=0 | activity_rows_left=0`, and rolled back clean** (44 checks intact, activity present, not soft-deleted). Note for next time: C1 reports a PASS as a Postgres `P0001` **error**, because the `raise exception` is what forces the rollback. That looked like a failure on first read, so the script now says so in a banner and the message itself begins "EXPECTED ROLLBACK — this 'error' IS the pass".

## S7 analytics-census verification narratives (2026-08-04/05, moved from STATE 2026-08-05)

All of S7's apply/deploy steps closed; kept here because the *findings* are the lesson, not the ticks.

**Migration 0026 applied + verified live (2026-08-04, immediately after `supabase db push`).** Migrations run through 0026; `get-activity` at v8 with `verify_jwt:false` (flag survived the deploy). The function-ahead-of-migration window closed — while open, the failure behaved exactly as designed (census error → cache row withheld → student still served a correct 200), and edge logs show no content read even reached it.

**verify-0026 green, structural and behavioural.** A1–A3 (2 CASCADE FKs, 0 ledger FKs, 3 DEFINER functions with pinned `search_path`), B1–B4 (RLS forced + zero policies on all three tables, no anon/PUBLIC grant, write paths unreachable by `authenticated`, no student-identifier column), and all of C on its own rolled-back fixture: census 2 counts / 3 items, re-run idempotent, **`fill_in_blank` 4/6 across attempts vs 3/4 on latest** (the re-check inflation that got rollups deferred, demonstrated on real infrastructure), `multiple_choice` 2/3 vs 2/2, one `_unattributed` verdict with a null `block_count`, totals 3 checks / 2 students / censused, stranger AND student both refused with `Not available`, one ledger row written. Rollback confirmed clean. One real defect fixed in the committed script: `activities.slug` is NOT NULL and the fixture omitted it.

**Census backfill (2026-08-05): 24 versions censused** (259 census rows, 225 item rows), 0 write failures, re-run idempotent. All 3 live published activities censused (13 / 17 / 3 keys). **110 versions SKIPPED as unservable** — every one `schemaVersion 1` with no upgrade path (superseded history plus the 13 soft-deleted activities' versions). Not new breakage: the read API cannot serve those either (500 `upgrade_failed`), and no live published activity is among them. It is the concrete form of R6(d). Two real script defects found by running it: it imported `@supabase/supabase-js`, which pnpm cannot resolve from the workspace root (now plain `fetch`, zero deps), and it counted unservable skips as FAILURES, so a healthy run exited 1 and read as an outage.

**Live e2e probe (2026-08-05): `verify-analytics-e2e.js` 8 PASS / 0 FAIL**, signed in. Covers the layer nothing else reaches: resolve + content read still 200 with sections, no census/analytics field in the served document (8728 bytes scanned), owner reads `get_activity_analytics` over real HTTP with the documented shape, non-owned activity refused (`P0001 Not available`), anon refused by the grant (401), current version reports censused=true / 13 keys / 0 checks. Session-free legs verified by curl (META 200 anonymous with `teacher_name:null`; CONTENT 401 without auth); the deployed Pages bundle carries the panel route.

**Two copy defects the probe surfaced, both fixed** — and the reason a learning was logged: the probe said "maintenance job has NEVER run — schedule the cron" and the panel said "the nightly analytics job is not scheduled yet". Both went false the moment the cron was registered, and both would have sent a reader to re-schedule an already-scheduled job. The ledger knows whether the job RAN; it knows nothing about whether it is SCHEDULED. Both now say only that, and the panel gained a real staleness signal instead (a run older than 36h reads "may have stopped").

**E2E residue cleared 2026-08-04.** The 44 `section_checks` rows on activity `6a84c8cb` are gone; the activity, its 4 versions, users and audit_log verified untouched. That deletion would have quietly broken `verify-0022.sql` C1, which pointed at those ambient rows — with no check to block, its "purge SUCCEEDED, checks_remaining=0" would have passed while proving nothing about the RESTRICT it exists to test. C1 now builds its own fixture and asserts `checks_before=1`, proven both ways against the live DB (passes on the current function, still reports `23503` when the pre-0022 ordering is reinstalled).

**0021 verification (2026-08-04) — all green.** `verify-0021.sql` A1–A3 / B1 / C1–C2 pass (trigger carries no email fallback, RPC guard present, grants survived REPLACE, 0 fallback artifacts, 0 leaking activities). Regression re-runs clean: `verify-0017.sql` A1–A3 / B1–B2 / D1, `verify-0013-0014.sql` A1–A7 / B1–B6. Live over HTTP with no `Authorization` header, the two email-backed activities return `teacher_name:null` with titles intact. Security advisor shows no NEW findings. One script fix fell out: `verify-0013-0014.sql` B5 said "EXPECT 5" while querying both migrations' policies — 0014's own `classes_insert_teacher` makes it 6.

**0025 verification (2026-08-04) — closes the retention arc.** A1 dormancy present and students-only; **A2 the job does NOT write `users.deleted_at`** and A3 `join_class` still gates on it — together the pair that keeps a between-terms student out of a lockout; A4/B1 posture and grants unchanged. C1's six-case fixture matrix: `active_member=1 ended_401d=0 ended_100d=1 never_401d=0 never_10d=1 teachers_left=3` — an active membership protects, 401 days dormant purges, 100 days (the summer case) does not, never-joined ages out, a new never-joined account is safe, teachers untouched. C2 confirms every fixture rolled back. D1 returns 0 rows — no student accounts exist yet.

## S8 perf-budget CI (2026-08-05, moved from STATE 2026-08-05)

Eng review ruled 14 decisions (11 + 3 long-term refinements), 0 unresolved; outside voice raised 12 findings, 5 became ruled tensions. Built the same day in two commits.

**The split (D4).** Entry chunk **2.86 MB → 592 KB raw (168.1 KiB gz)**, entry CSS 156 KB → 59 KB raw (11.3 KiB gz). `StudentViewer` + `Home` stay statically imported so the entry chunk IS the student shell — one fetch to first paint, and a cap that measures what a student downloads rather than a router skeleton no journey corresponds to. Before it, a student answering a worksheet downloaded Tiptap, the image cropper, and every authoring surface.

**Calibration honesty.** Ruling P1A sketched ~150 KiB gz; reality is 168.1, and the gap is react-dom + react-router + supabase-js + the viewer's eager tier, not slack. The committed cap is a regression pin at the real number, with the 150 target kept alive as a TODO rather than quietly redefined.

**What the outside voice caught that the review missed.** (1) The route-mount smoke as first ruled was VACUOUS — every teacher route sits behind `RequireAuth`, which redirects an unauthenticated visit, so the smoke would have passed on six broken chunks; it now signs in and asserts each route's lazy chunk was actually fetched. (2) CDP network throttling is not reliably applied to service-worker-mediated fetches, and the prod build registers a worker immediately — so the lane asserts a fresh context and `workerStart === 0` on every measured resource, or the numbers are fiction. (3) The KaTeX question was a false binary (see below).

**Four defects found by running things, all in the test code.** An ambiguous `Loading…` selector that could not tell a route's own loading state from the Suspense fallback (ActivityPrint failed on a working chunk → added `data-route-fallback`); a periodic fixture filler that gzip crushed, so three over-cap cases silently landed under cap (→ `crypto.randomBytes`); the student path fetching pwa-register/workbox chunks off the render path, breaking a naive "exactly one chunk" assertion; and `.viewer-section` being rendered by the loading Skeleton too, so the timing spec could read a mark before the worksheet existed and report it as never stamped (→ wait on `.viewer-topbar`).

**T7 resolved by measurement, not argument.** Preload-on-math-detect halved the LaTeX-fallback window **~737 ms → ~382 ms** (runs: 384/384/379/383), math typeset ~320 ms sooner, for a ~40 ms cost to worksheet-interactive. Eager loading rejected: +45% first load on every math page to close a sub-half-second window. Full reasoning in DECISIONS → "Preload math on detect".

## S9 cutover arc — closing narratives (archived from STATE 2026-08-15 late)

**🏁 THE S9 CUTOVER ARC IS COMPLETE.** All five drops shipped, every author station ran (0027→0032 applied, three Edge Functions deleted, the integration lane's first green run, the R2 bucket gone), and the **final C1–C15 gate sweep was run against shipped reality** — 14 closed, 1 standing, gate 4 deliberately deferred to the first classroom because it needs a real district domain and nothing else waits on it. **R2 is absent end to end: no code path, no script, no secret, no bucket.** The student path is now: viewer at `/a/:id`, server-authoritative grading, live-API reads, offline-capable — with no published-HTML world behind it. **The sweep earned its keep on its last pass**, catching STATE's Edge Function versions as the `entrypoint_path` misread for the second time in the arc (corrected under Baseline facts, with the procedural fix). What remains is not cutover work: gate 4 when a classroom approaches, the D24 counsel read before real students, and the admission-model re-ruling ([admission-model.md](design/admission-model.md)) at the catalog kickoff.

**2026-08-14 late — **The S9 arc is down to two author decisions and the teardown steps.** Same-day close-outs: the integration lane's first green run (3/3 — after finding the chain unreplayable, the platform-default grant gap, and its own three stub assertions; 0031+0032 applied live as verified no-ops, 0031 now carrying live's `rls_auto_enable` byte-for-byte, md5-verified); gate 9's recalibration + s8-retro re-run (both by their pre-ruled procedures); the R2 station's two pre-checks — which found and fixed a real production defect: **math fields on the deployed app were 404ing their MathLive glyph fonts** (the app-bundled kit derives a chunk-sibling fonts URL that didn't exist in dist; the build now self-hosts the 20 woff2 files at that exact path, version-guarded — `d9a93f6`, must deploy before the bucket dies). Live: migrations through **0032**, two Edge Functions, `verify:auth --target live` 85/0. What remains: the 150 KiB ruling, gate 4's seeding, the D-13b disposability ruling, and the R2 dashboard/bucket steps — every one needs the author. Full narratives in [HISTORY.md](HISTORY.md).

**The session's own finding, and why it matters more than its size:** the a11y lane went red on its first real CI run, and **the fix for it went red again for the same reason** — a "wait for the lazy blocks to mount" guard that counted markers which cannot exist before the chunk resolves, so it skipped the wait entirely and scanned the pre-mount DOM. Local passed; CI didn't. Underneath that vacuity sat a real WCAG A defect: **MathLive gives its keyboard sink `role="textbox"` with no accessible name, so a student's math answer box announced as an unlabeled textbox** — fixed by naming the shadow node, since 0.109.2 exposes no API for it. Its sibling `nested-interactive` is MathLive's own structure and is carved out by rule AND element, with a row that asserts the carve-out is still load-bearing so it self-retires. The failure-matrix tab-lock row failed a **second** time and is no longer a flake: the winner was snapshotted mid-settle and could move before the fill; it now requires two agreeing samples.

**Then the same lesson landed a third time, which is the part worth keeping.** The push went GREEN (run 31791526509 — OV-DX-8 closed), but with 2 flaky, and they were *not* the fixed row: they were its two `two tabs` siblings, holding byte-identical copies of the same idiom. Fixing the row CI happened to fail on had left the class intact, and it simply surfaced one row over. All four rows now share one `settledLockHolders()` helper, including the fourth that had not flaked yet — leaving one copy behind is how this returns a fourth time. **None of the three sightings reproduce locally, so the flaky count is the only real evidence** — and the next run came back **71 passed / 0 flaky** (31795715961). One clean run is corroboration rather than proof; the strong half of the argument is structural, that the idiom no longer exists in any of the four rows.

## Gate 9 close-out + S9 station HEADs (archived from STATE 2026-08-15 late)

4. **Gate 9 — ✅ CLOSED 2026-08-15.** The 150 KiB ruling landed (author): **track only** — the number is a ledger, priced per addition, and what is realistically achievable gets decided at the end of the refactor (recorded in [TODOS.md](../TODOS.md) → the shell-target entry). The mechanical record, for reference: The ledger closed at 5, `TIMING_TARGET_MS` was **recalibrated by the rule** (`9b78496`: 969/1118/1828 → **992/1135/1812**, every shift under ±2.5% — scatter, not regression), and the **s8-retro posted checklist was re-run** (appended to [s8-retro.md](reviews/s8-retro.md) — items 5–9 + audit addenda all answered; content-marker ownership stays deliberately open).

| # | run | pre-auth | worksheet | math-rendered | flaky |
|---|---|---|---|---|---|
| 1 | 31791526509 | 1024 ms | 1163 ms | 1844 ms | 2 |
| 2 | 31795715961 | 944 ms | 1089 ms | 1807 ms | 0 |
| 3 | 31796358508 | 1009 ms | 1144 ms | 1812 ms | 0 |
| 4 | 31803968894 | 992 ms | 1135 ms | 1844 ms | 0 |
| 5 | 31805589675 | 969 ms | 1096 ms | 1792 ms | 0 |

**CLOSED ledger — medians 992 / 1135 / 1812, committed as the new targets.** Kept for the flaky column: four consecutive zeroes is the tab-lock family's evidence.

**Station HEADs recorded (OV-DX-9)** — deploy-state markers, not "last commit containing the source":

| Drop | HEAD | Note |
|---|---|---|
| 1 publish rewrite | `27a4a08dd7b58aa460f5c13d9d360d85f0ec13df` | `publish-activity` still in tree here; deleted at Drop 4 |
| 3 demolition | `63db47659d7631f04ba9e9da1b6e8f59cc78be04` | the three deleted functions' dirs still in tree; died at Drop 4 |
| 2 content surface | `5af20539823f8b6dd1265a8e6ce273e0a6fa8c5b` | the UI commit; pushed in the Drop 4+2+5 batch (pushed HEAD at station time: `227af90`) |



## The teacher-grading slice: designed, reviewed, built, applied (2026-08-15 → 16)

Archived from STATE at session end. The slice went from an unparked TODOS entry
to live-and-CI-green in one arc: a P10 re-derivation, an eng review (G1–G14) and
a design review (§2b/G8-DR, 4/10 → 9/10) each with an independent outside voice,
then T1–T6 built, migration 0034 applied, pushed, and green on its first CI run.

**Author station, 2026-08-16.** 0034 applied; `pnpm verify:auth --target live` =
**116 passed / 0 failed across 10 scripts**. Live scores 116 where a fresh local
DB scores 114/2 — the two extra passes are verify-image-storage and verify-0020,
whose preconditions need a seeded published activity that live has and a reset
local DB does not. The local "failures" were never defects, which is worth
remembering the next time a fresh-DB run looks red.

**The posture was re-verified against live rather than against that number:**
migrations through 0034 · `check_grades` present with RLS enabled AND forced,
**zero policies**, no client table grants · `grades` + `can_grade_submission`
gone · all four RPCs present and anon-denied · `check_id` CASCADE +
`graded_by` SET NULL · `grade.release` in the enum · the readback's body carries
no `activity_versions` reference (the leak guard) · the upsert gates on
`can_edit_activity` and never `can_read_activity`.

**The purge rewrite got a LIVENESS proof, not a source check (P3).** §G exists
because a purge job citing a dropped relation fails at its NEXT NIGHTLY FIRE,
not at migration time, so waiting for 03:00 UTC would have been the wrong kind
of confidence. `purge_soft_deleted()` was executed end to end against live data
inside an aborted transaction (the verify-0025/0033 EXPECTED-ROLLBACK idiom): it
ran clean, and row counts after (8 activities / 24 versions / 3 users / 1 class)
confirmed nothing was durably deleted. ⚠ Historical note for that table, so a
future reader does not misread it: jobid 1 FAILED on 2026-08-14 03:00 with a
`submissions_activity_id_fkey` violation — that predates 0029's wipe the same
day, and the 08-15 run succeeded. Resolved, not lurking.

**The push silently did not land the first time.** `origin/main` stayed at
`68e4d1e` while local was 7 ahead, and nothing else looked wrong: clean tree,
green tests, migration live. The only stale thing was the deployed app being
older than everything else. `git ls-remote origin refs/heads/main` is the check
that catches it; `git status` reports "ahead N" whether or not a push was
attempted. Second attempt landed at `27986f8`.

**CI green on the slice's first run** ([31893704928](https://github.com/ZanReed/activity-platform/actions/runs/31893704928)):
unit suites identical to local (schema 340 / graph-kit 384 / viewer 1139 / app
1077), 12/12 perf budgets with both bundle-drift guards passing — `wire.ts`
feeds the grading-server bundle, so the regeneration committed with T3 is what
kept this from failing CI — print gates 83, and the four e2e lanes at **73
passed, 0 flaky**, up from 72: exactly the one a11y row the slice added. A count
that did not reconcile would have meant a phantom or a lost row; green alone
would not have said so.

## Slice ledger + cutover gates (archived from STATE 2026-08-16)

Every slice below is closed and every gate swept; kept here as the arc's index.

**Slice ledger — S0 through S9 are ALL COMPLETE** (narratives in [HISTORY.md](HISTORY.md)):

| Slice | What | Closed |
|---|---|---|
| S0 registry + tokens | `packages/viewer` block registry (22 entries, guard-enforced) + design tokens | ✅ 2026-07-28 |
| S1 student identity | district Google SSO, `student` role, compliance pack | ✅ 2026-07-28 |
| S2 read API | `get-activity` (anon meta / authed sanitized content), sanitizer + `SANITIZER_REV` cache, 0017 | ✅ 2026-07-28 |
| S3 viewer | 22 block components + conformance factory + live route `/a/:activityId` | ✅ 2026-07-31 |
| S4 grading | `check-activity` RPC + engine + golden corpus parity gate + 0020 | ✅ 2026-08-01 |
| S5 student print | print layer + rules gate + screenshot baselines + pagination pass | ✅ 2026-08-01 |
| S6 local-first | buffer, queued checks, tab lock, sign-out hardening, service worker | ✅ 2026-08-02 |
| S5.5 teacher print | ActivityPrint + answer key + versions + foldable on the viewer tree | ✅ 2026-08-03 |
| S7 analytics census | derived census + item map on the read path, read-cache GC, teacher panel, 0026 | ✅ 2026-08-04 |
| S8 perf-budget CI | route split, 12 CI size budgets + 38 script tests, throttled perf lane, math preload | ✅ 2026-08-05 |
| S9-prep identity | 0027 (+0028), role-gated student shell, `/join/:code`, `pnpm verify:auth`, 15 identity e2e rows | ✅ 2026-08-14 |
| **S9 cutover** | **5 drops: publish rewrite · demolition · renderer death · content surface · proof lanes** | ✅ **COMPLETE 2026-08-15** — all five drops + every author station (incl. the R2 teardown); final gate sweep run. Gate 4 deferred by design (first classroom) |
| **Admission** | **T1–T7: 0033 (`pending` role + 2 audited RPCs + caps) · verify-0033 · onboarding surface · integration rows · compliance draft-3 · docs · the PRE-AUTH fork** | ✅ **COMPLETE + LIVE 2026-08-15.** T7 was found late: R5-DR's ruled primary surface had never been built, only its safety net. Two commits unpushed; the browser sign-in proof is the author's step |

**Cutover gates C1–C15 — FINAL SWEEP RUN 2026-08-15: 14 CLOSED + 1 STANDING, with gate 4 deliberately deferred.** Each gate was re-verified against shipped reality (code greps, live catalog queries, live function list) rather than against this file's own checkmarks — a sweep that reads its own claims proves nothing. Evidence: C1 zero `test.fixme` in the sw spec · C2 `watchIdleSignOut` at 2 sites · C3 role in SessionContext + `/join/:code` routed · C5 `submissions.student_id` **gone live** (the 3 repo hits are `class_members.student_id`, a different table — still live, correctly) · C6 cache pair gone, 2 remaining hits are tombstone comments (P5-correct) · C7 `--project=a11y` in the CI workflow · C8 `packages/renderer` absent · C9 targets recalibrated (992/1135/1812) + retro re-run appended · C10 STANDING, `Matching.tsx` block-id seeding intact · C11 `join_class` live · C12/C13 satisfied (`POLICY_VERSION 2026-08-07-draft-2`) · C14 tag `s5.5-print-signoff` present · C15 `ingest_submission` RPC gone, exactly 2 Edge Functions live with correct flags. **The sweep also caught a real defect** — STATE's Edge Function versions were the `entrypoint_path` misread a second time (corrected above). **Open by design: gate 4** (seed `student_domain` + live student-branch verify) — it gates the FIRST CLASSROOM, not the cutover, and needs a real district domain. Gate 9 fully closed 2026-08-15 (recalibration + retro re-run 08-14; the 150 KiB track-only ruling 08-15). Gate 13's cutover half is satisfied; its counsel read (D24) gates classrooms, not cutover. Rulings + detail in [findings-backlog.md](reviews/findings-backlog.md) → RULINGS; plan in [s9-cutover.md](design/s9-cutover.md) (D-1…D-14 + eng §7 + DX §8/§9 + design §10).

## Shell slimming slice 1 — the Supabase sub-client stubs (2026-08-18)

*Archived from STATE 2026-08-18 when the activity-taxonomy slice took the current-focus slot. Shipped, pushed and CI-green at run 32048169054; the standing consequences (the two throwing sub-clients, the exact supabase-js pin) live on in CLAUDE.md's standing constraints.*

**[shell-slim-supabase.md](design/shell-slim-supabase.md), plan + eng review + the AS BUILT section.** `@supabase/realtime-js` (+ phoenix) and `@supabase/storage-js` (+ iceberg-js) are aliased to inert stubs in `packages/app/src/lib/supabase-stubs/`; `lib/uploadImage.ts` — the one storage caller — makes its two calls as raw `fetch`. **Entry chunk 177.6 → 156.4 KiB gz, cap tightened 185 → 172 in the same commit** (ruling R6: a budget that has stopped protecting is a fossil). **App-only: no migration, no deploy, no bundle regeneration.** Cloudflare Pages auto-deploys on the author's push, and nothing here calls a new table or RPC, so OV-7's ordering rule does not bite.

**Four things a future session needs from this slice:**
1. **`supabase.channel()` and `supabase.storage.from()` now THROW** — with messages naming `vite.config.ts`, the design doc, and the un-stub path. The alias is runtime-only, so **TypeScript still autocompletes both as working**; the throw is the first signal. Un-stub at the realtime-push backlog arc, deliberately.
2. **`@supabase/supabase-js` is pinned EXACT** because the stubs mirror internals (`setAuth()` is called ZERO-ARG on SIGNED_OUT; `storage` is constructor-assigned, not a getter). `scripts/tests/supabase-stub-pin.test.mjs` fails the build if the pin, each stub's `AUDITED AGAINST:` line, the installed version, or **the alias itself** stop agreeing.
3. **The review's §5 item 4 was WRONG and the anti-vacuity row caught it.** "Vitest parity — dissolved by inspection" missed that vitest EXTERNALIZES `node_modules`, so the alias did not apply and every stub assertion would have silently tested the vendor library. Fixed with `test.server.deps.inline` in `vite.config.ts`.
4. **⚠ And the review's severe finding 1 had a wrong premise, found by measurement.** An apikey-less upload does NOT 401 — it succeeds against the real stack. The header stays (it mirrors the vendor client), but the gate is the **session token** + 0019's `to authenticated` policy, which is what the integration lane's new upload row now fires. Hosted-gateway behavior is unverified on purpose: checking it means writing to production Storage, which is the author's call.

## Archived from STATE 2026-08-21 (drift audit) — discharged author stations

Moved verbatim out of STATE's "Pending author actions" once every item in it was
closed. Kept because each carries the *reasoning* for a deploy decision, which is
the part that stops a future session re-deriving it.

**✅ BOTH FUNCTIONS REDEPLOYED 2026-08-20 — the answer-key deploy gate is DISCHARGED on the deploy half.** Tool-read via `list_edge_functions`: **`get-activity` v20, `verify_jwt: false`** (the flag survived the redeploy — it is the only function deployed that way) and **`check-activity` v16, `verify_jwt: true`**, both updated within seconds of each other. So the live read path now knows to strip `answer`/`solution`, and the live grader accepts documents carrying them.

*What moved and why it needed a deploy:* the answer-key slice added `answer` + `solution` to `short_answer`/`essay` and declared both stripped, which moved **`SANITIZER_REV` `1-f8328527` → `1-87a5e78b`** (pinned in `printShuffle.test.ts`). The rev move also orphans every stale read-cache row automatically, so no cache purge is owed. Both bundles were regenerated in the same commit as the schema change.

**✅ THE ANSWER-KEY DEPLOY GATE IS FULLY DISCHARGED — the liveness proof PASSED 2026-08-20.**

Run against a real published sentinel activity (`51c1ed89-7e40-4610-8524-2c1d0635a719`, version `7ffb6a55`), through the deployed `get-activity`, from a signed-in browser session:

```

ok   leg 1 — the served version really is the probe

ok   leg 2 — no answer material on the wire (value AND key absent)

PASS

```

**Why it is a real proof and not a vacuous one.** The published version was checked by SQL BEFORE the run: `short_answer_has_answer_field: true`, the sentinel in the block's `answer` field, and the prompt clean (`"Sentinel probe — delete me."`). So the sentinel could only reach the wire from the field the sanitizer is supposed to strip. Leg 1 independently confirmed the probe was present, so a pass cannot come from an empty document.

*Corroborating evidence collected the same day, all tool-read:* the deployed bundle (v20) carries `sanitize: { strip: ["rubric", "answer", "solution"] }` verbatim for both blocks; `activity_version_reads` held 3 rows all at the OLD rev `1-f8328527`, orphaned by the move to `1-87a5e78b`, so no stale bytes could be served; and of 24 published versions none other contains a free-response block.

⚠ **The first attempt was a false start worth remembering.** The initial sentinel was published from a Pages build that predated the answer-key slice, so the importer did not recognise the `answer:` fence key and swallowed the line into the PROMPT. The proof would have reported "THE ANSWER REACHED THE WIRE" — true, meaningless, and indistinguishable from a real leak. **This proof depends on TWO deploy surfaces**: the Edge Functions (deployed from local source via the CLI) and the SPA importer (deployed from `main` via Pages). They can sit at different versions. `scripts/verify-answer-key-strip.mjs` now warns about this in its header.

**⏭ Author cleanup owed (P7):** delete the throwaway activity `51c1ed89-7e40-4610-8524-2c1d0635a719`. Its prompt is harmless but it is residue, and P7 says the run owns it end to end.

**✅ V7 DONE — the print baselines are regenerated and committed (run 32346119173).** The expected print-gates red is cleared; the next CI run should be fully green. Three images moved (`fill_in_blank` +12px, `problem` +12px, `ordering` shifted) — the number gutter reaching paper.

*Two findings came out of it.* (1) `numbering/prints` only covered the `?type=X&variant=N` route, while the baselines use `?type=X&mode=print` — a different code path with no assertion that a number was on the page. Closed by a DOM assertion in `print-baselines.e2e.ts` (22/22 in CI). (2) Only 3 of 12 numbered types' images changed, across two independent runs, while the number demonstrably renders — suspect is the suite's `maxDiffPixelRatio: 0.01`. Filed in TODOS; **numbering itself is guarded by two DOM assertions that no pixel tolerance can absorb**, which is why this did not block.

**⏭ QUEUED: push the answer-key slice, the numbering slice + this STATE commit.** The prior three (`264eddd`, `5187eb9`, `1bc795b`) went up 2026-08-20 at run **32267816673** — **it was still `in_progress` when this session started; check it went green (`gh run list`)** before reading a red on the new push as this slice's fault.

**✅ 0037 IS APPLIED LIVE — the ordering gate is DISCHARGED.** Tool-read 2026-08-18: `0037` in `schema_migrations`, both columns present, `publish_activity` carries the stamp, **0 GIN indexes** (the D12 deferral held). The author ran `pnpm verify:auth --target live` = **verify-0037 11 passed / 0 failed**.

**✅ RESOLVED: the bundle-drift fix is pushed and CI-GREEN (run 32244556362).** *(What it was:)* Drop 1's `.min(1)` on `ActivityMeta.course` was a SCHEMA change, and its commit claimed "no bundle regeneration" — **that claim was wrong** (the CLAUDE.md rule is unconditional: schema change ⇒ regenerate both server bundles in the same commit). CI's drift guard caught it. Both bundles were regenerated and committed. **Optional, not urgent:** redeploying `get-activity`/`check-activity` would carry the `.min(1)` validation live — nothing requires it (no existing document can have a blank course; the default always applied), so it can ride the next real function change.

*(Previously queued, now closed: `647fb8b` shell slimming slice 1 and `cc24700` the e2e-origins fix are both pushed and CI-green at runs **32048169054** and **32081815982**.)*

**⏭ NOW: nothing is blocked — but ONE THING IS STILL IN FLIGHT, by design.** 0036 is applied live, `verify:auth --target live` = **147/0**, and `7e416f3` is pushed (tool-settled: `git ls-remote` = local HEAD). **⏳ The rollup has not run yet.** 0036 was applied 2026-08-17 ~05:49 UTC, *after* that day's 03:30 nightly, so the newest ledger row (id 16) was written by the OLD v1 function and `analytics_rolled_boundary()` is **still NULL**. **The first v2 run is 2026-08-18 03:30 UTC.**

**What to check on that first run — three observables, all tool-readable:** (1) `analytics_rolled_boundary()` becomes non-NULL (the watermark starts advancing; from here the prune's gate is schedule + dry-run only — see the warning below); (2) the author's `users.rollup_rebuild_needed` flips **true → false** (it is true right now: 0036's `Pacific/Auckland` UPDATE legitimately fired the zone-change trigger, so the self-heal is queued — with 0 checks it recomputes nothing and just clears, which is exactly the NULL-guard path the local matrix caught); (3) the row's `notes` should read `…; self-healed 1 owner(s)`. **If the watermark is still NULL after 03:30 on the 18th, the v2 job did not run — read `cron.job_run_details`, not the registration (P3).**

**⚠ THE COMPLIANCE PACK IS NOW TENSE-CORRECT, and carries a rule (retention-policy `2026-08-18-draft-7`).** draft-6 asserted that the nightly rollup "began advancing the watermark on 2026-08-18" before it had; draft-5 had asserted a fact a cron was about to falsify. Same mistake, opposite directions. **The pack now states mechanisms and schedules, and asserts something HAPPENED only after someone observed it** — and names the check (`select public.analytics_rolled_boundary();`) so a reader never takes it on trust. When the first v2 run is observed, that is the moment to sharpen the wording, not before.

**Live posture confirmed by tool-read 2026-08-17:** 0036 in `schema_migrations`, both rollup tables present, all 6 new functions present, `users.timezone` = `Pacific/Auckland` for the author and NULL (→ Chicago default) for the other three, **0 purge ledger rows, 0 rolled rows, 0 checks**, and **13 analytics ledger rows — exactly the 13 real nightlies, no verify residue** (P7 holds; the live verify's rolled-back transactions consumed sequence ids but left no rows).

⚠ **OPTIONAL, author's call (no recommendation pretends both sides win):** the cron hours. 03:00/03:30 UTC is US Central 21:00 (homework evening) AND NZ 15:00 (school afternoon) — busy for both. Across a 17–18h offset **there is no mutually-quiet hour**; ~09:30/10:00 UTC would favor the US cohort at the cost of NZ-evening rolls. Correctness never depends on the hour (full-day re-rolls are idempotent); the only cost is boundary churn. `cron.alter_job`, author-run SQL if wanted.

⚠ **THE GATE'S CHARACTER CHANGES WHEN 0036 LANDS — the one thing not to misread.** 0035's gate was mechanical: nothing wrote `rolled_through`, so arming was inert. **0036 writes it nightly.** From then on the prune is held disarmed by exactly two things: it is **not scheduled**, and its **dry-run default**. Scheduling `prune_section_checks(false)` would then really delete. The arming checklist in [TODOS.md](../TODOS.md) is the only guard from that point, and step 8 (the cron flip) is the first genuinely destructive act in the whole arc.

## Archived from STATE 2026-08-21 — the check-prune / rollup / teacher-grading narrative

## Earlier focus — the check-prune slice (0035) is BUILT; the rollup deliberately WAITS

**Plan + the full ruling trail: [check-retention-and-rollup.md](design/check-retention-and-rollup.md)** (eng review 2026-08-16, D2–D12). The months-parked pruning/rollup entry closed in one day — but NOT as drafted: **the review's outside voice overturned the draft's build-the-rollup-now frame (D10)**. What shipped is the prune, DISARMED, with a schema-encoded arming gate: `prune_section_checks` refuses every row until `analytics_job_runs.rolled_through` is non-NULL, and nothing writes that column until the future rollup does — so arming early is mechanically inert, not merely forbidden (D11). The rollup's design is fully RULED (item grain, per-teacher timezone with `America/Chicago` default + the author's row → `Pacific/Auckland`, 5-min MVCC lag, coalesce-forward watermark, latest-grounded students) and recorded in the plan §5 + the TODOS arming-arc entry — **inherit, don't re-derive**. Trigger for building it: real check growth on the ledger (still 0).

**Three things worth knowing before touching it:** (1) the `section_checks_latest` view is THE definition of "current attempt" — the prune deletes only its complement, and verify-0035 §C(H) pins the queue's equivalence; (2) G12 is clause 2 — a graded check is never a candidate, proven with a real deletion in §C; (3) verify-0035 §A's `rolled_through_never_written` row is DESIGNED to go red when the arming arc lands — flip it there, don't delete it.

**Teacher grading (0034, [teacher-grading.md](design/teacher-grading.md), shipped 2026-08-16)** is live and correct-and-EMPTY: 0 checks, 0 grades. Four doors — `upsert_check_grade` · `release_check_grades` · `get_my_released_feedback` · `list_grading_queue`. **Three things to know before touching it, all recorded in [DECISIONS.md](DECISIONS.md):** `check_grades` has ZERO RLS policies deliberately (the four functions ARE the access surface); maxPoints is denormalized into `criteria` by the SERVER so the student readback never opens the raw document; writes gate on `can_edit_activity` and reads on `can_read_activity` — byte-identical today, but the Activity-Bank landmine is a widening of the READ helper, which must never confer write access to academic records. **Stale means the TEXT changed**, never "a newer check exists" — re-checking to retry auto-graded blanks is a designed feature. Still open by design: the by-student queue view, bulk cap-lifting, rich-text feedback.

## The TABLE BLOCK arc — built 2026-08-21 → 22 (four slices + one incident)

Archived from STATE at session end. Rulings and every AS-BUILT correction live in
[table-block.md](design/table-block.md); **read the AS BUILT notes before citing
the plan above them** — five rulings changed shape at build time and T4 changed
outright.

**Slice 0 — FREEZE.** The import contract was frozen and documented BEFORE the
block existed, so ~150 catalogue files could be written against something that
would not move. Its payoff is pinned by a regression test: the same markdown that
imported as one masked paragraph in Slice 0 produced a real table in Slice 3, with
no re-authoring, because the structure never left the `.md` file. It also fixed a
leak wider than the review found — EVERY degrade path emitted author source
verbatim, so `{{3}}` reached the printed page from unknown fences, code blocks and
every failed-parse fallback, not just from tables.

**Slice 1 — schema · viewer · server.** The design's central claim held: four
existing deep walks already find in-band blanks, so a blank in a table cell needed
zero new grading code. `tests/tableWalks.test.ts` binds that to OUTPUT and also
DEMONSTRATES the landmine — give rows a `type` field and three of the four walks
skip the table while the sanitizer keeps stripping, so nothing leaks and nothing
is graded and no alarm sounds.

**Slice 2 — editor.** `@tiptap/extension-table` adopted on a pre-committed
measurement (+15.2 KiB gz, 10.9 KiB of headroom left, so neither the cap raise nor
the lazy split fired). Three departures from the stock kit, each to stop the
editor expressing what the schema cannot: restricted cell content, no
`tableHeader` node (header-ness is a block attr), and colspan/rowspan pinned to 1.
D7.2 turned out to be a real PRE-EXISTING defect — duplicating any blank-bearing
block minted two blanks claiming one response key — fixed generally as a
document-level repair pass.

**Slice 3 — import.** Both frozen forms map: a bare GFM pipe table and the
```table fence for a moved header axis. T4 could NOT be built as ruled —
`publish_activity` authorizes on `auth.uid()`, which a service-role key does not
have — so the author ruled report-over-RPC and `pnpm report:stale` names what to
republish instead.

**The incident, 2026-08-22.** A teacher saw "The published version of this
activity is malformed" for a document that was perfectly valid, verified four
ways. `index.html` is the one precached file, so a load after a deploy that adds a
block type runs an entirely old, self-consistent build whose schema rejects the
new type. Fixed both ways: the message now names the failing field, and both
stored-document routes reload once before reporting. **The durable rule: any
deploy adding a block type puts every open teacher tab one page load behind.
Students are unaffected — the student path never zod-parses the served document.**

**Proven on real content.** The pilot's two faked tables (ruled ```columns fences
standing in for data tables — the defect the arc started from) were rewritten as
pipe tables and re-imported; `unit-rate.md` is republished and serving a real
table of 5 rows / 10 cells.

## STATE session-lesson entries archived 2026-08-22

**Last updated:** 2026-08-21 (the pilot RAN — importer proven live end to end; print-gap triage; two dead print declarations found and fixed; rich fence bodies, `work:`, `options: ruled`, and the fence-marks fix shipped; the table block designed and filed).

**The lesson of the day, and it is the same one twice.** Every defect this session found was a CLAIM nobody had tested: the brief's "node-safe (verified)", the print CSS's "a single problem can override the work space", the row `gridLines` the editor still honoured, the doc's promise of `**bold**` in fences, and the format doc's "*Activity type* is not importable". **Five separate places where a declaration outlived — or never had — an implementation, and the suite was green about all of them.** The two that reached PAPER were found by printing a page, not by reading code. Guards bound to OUTPUT are the only ones that survive a package deletion; `scripts/tests/batch-import.test.mjs` §A and the `structure/*` print rows are the pattern to copy. *(Prior entry:)* 2026-08-20 (the batch importer built end to end — migration 0038, `scripts/batch-import.mjs`, the node seam, the meta summary line, 15 script-test rows + 8 app rows; `pnpm verify` = all 8 gates green, script tests 54 → 73). **0038 applied + verified live the same day (8/0) — no author station outstanding; the importer is ready for its first real run.**

**The lesson worth keeping from this slice: when a handoff brief says "inherited — do NOT re-derive", the first job is to make each of its claims falsifiable, not to trust them.** The brief's load-bearing claim was verified-sounding and wrong, and the thing that proved it was a two-minute esbuild run — cheaper than any of the work that would have been built on top of it. Same pattern the shell-slim plan hit on 2026-08-18 with two of its own claims. A claim inherited across a session boundary has no test attached to it; that is exactly what makes it worth testing first.

*(Prior entry:)* 2026-08-18 (shell slimming slice 1 built, pushed, CI-green at 32048169054; then its one leftover red — the sw offline rows — chased to root cause, fixed, pushed and CI-green at 32081815982. The rollup's first v2 run at 03:30 UTC is still the thing to check.)

**Two lessons from the day, both about tests that were passing for the wrong reason.** (1) **The sw offline rows were green in CI because CI has no local Supabase stack** — the stub lanes and the integration lane shared one address they needed to mean opposite things. A lane that passes because of what is ABSENT from the machine is not passing, it is unobserved. Mechanism + the guard now holding it: `packages/app/e2e/helpers/e2eOrigins.ts`. (2) **Two of the shell-slim plan's own claims were wrong, and the tests written to honor them are what found it** — "vitest parity, dissolved by inspection" (vitest externalizes `node_modules`, so the alias never applied) and severe-finding-1's premise (an apikey-less upload does not 401); both written up in that plan's AS BUILT section. **The pattern to keep: when a review's own claims are the input, the build's first job is to make each one falsifiable.**


## The S9 orphan arc — the session narrative (2026-08-23)

## Current focus — the CALCULATOR slice is BUILT; the reference panel is next

**✅ CALCULATOR SLICE SHIPPED (2026-08-23) — T1–T9 + T11; T10 deferred.** The
fourth S9 orphan is closed: an activity with `calculator.enabled` now renders a
summon in the student viewer, and clicking it mounts the real kit. Plan +
AS-BUILT in
[floating-tool-cluster.md](design/floating-tool-cluster.md); the feature
scope behind it (intersections/intercepts OUT, cross-row definitions MINIMUM
only) is ruled in DECISIONS.md → "Calculator feature scope".

**NOTHING IS OWED TO THE AUTHOR — a finding, not an assumption.**
`sanitizeActivityDocument` clones the document and strips *blocks* only, so
`calculator` already reached the client on every served activity: no sanitizer
change, **no `SANITIZER_REV` move, no redeploy**, no migration. Client-only.
Beyond the wiring: kit chrome gained a **dark theme** (one generated role list,
typed so a missing role is a compile error) and a **`--gk-z-panel` seam**
replacing a `z-index: 120` literal that matched the token by coincidence; a
**<480px bottom sheet** (it hung 123px off a 375px screen); and **T11** —
`a = 10` then `a*2` reads `= 20` and plots nothing, where it silently drew a
line at y = 20 before, so the feature was also a bug fix.

**✅ THE REFERENCE PANEL SHIPPED TOO (2026-08-23) — the sixth and LAST S9 orphan
is closed.** A non-empty `referencePanel` now shows a bottom-LEFT summon opening
a fixed 24rem non-modal panel; × or Escape closes it and focus returns.
R1–R8 ruled as recommended — no drag in v1 (C5 already holds drag is an
enhancement), no new teacher flag, no first-visit nudge. Plan + AS-BUILT:
[reference-panel-screen-surface.md](design/reference-panel-screen-surface.md).
Two things worth carrying: the panel's body is a **permanently disabled
fieldset** (a pasted question CAN reach a panel, and on screen a student could
answer a block that is in no section — never checked, never submitted), and
`--z-reference` is consumed at last, so **all three z-tokens now have real
`var()` consumers**.

**⚠ Two guards were found vacuous this session, one pre-existing and one my
own.** `styles.test.ts`'s "no raw box-shadow" had looped over zero declarations
since it was written AND named a token namespace retired months ago; it is
repaired and now asserts it saw a declaration (P9). My own `.tool-mount`
stacking-context test located its rule with `indexOf`, matched the print-preview
rule earlier in the file, and passed against the wrong body. Both were caught by
mutation testing, which is the whole argument for it: **21 mutations, all red**
after those fixes.

**✅ CHOICE FIGURES + NESTED LISTS SHIPPED (2026-08-23)** — narrative in
[HISTORY.md](HISTORY.md), AS-BUILT in
[choice-figures-and-nested-lists.md](design/choice-figures-and-nested-lists.md).
**Three orphan classes remain open** in TODOS (graph feedback knobs, the flow
modes, `hasConfidenceRating`/`allowTargetReuse`) — each needs a wire-or-delete
ruling; the calculator's was "wire".



## STATE 'last updated' entries, archived 2026-08-23

Moved out of STATE.md, which says on its own last line that prior entries live
here — they were sitting inline in the same paragraph that said so.

*(Prior entry:)* 2026-08-22, second entry (full drift audit — 22 files; `supabase/functions/README.md` rewritten for the two-function world after carrying an eight-day-old "rewrite me" tombstone; 11 design docs annotated; ROADMAP and the migrations README caught up to 0039; the audit skill itself corrected in three places; one live fact left for the author — the `display_name` count). *(Earlier the same day:)* the TABLE BLOCK arc shipped end to end (four slices, proven on real content), the editor e2e lane joined CI after two flake fixes, a stale-build incident was diagnosed and made self-healing, and a drift audit cleared six items.


## D24 and the display_name edits — archaeology moved out of STATE (2026-08-23)

STATE keeps the OWED ACTION for each; the history that explains how each got there lives here.

### D24

**⚠ D24 counsel read — OWED, and the gate it was meant to hold is ALREADY OPEN (author-accepted risk).** R10/OV-8 ruled teacher self-serve must not reach strangers before counsel read the amended pack. It does: 0033 carried BOTH promotion RPCs and `PendingOnboarding` ships BOTH doors, so applying the migration opened Drop 2 alongside Drop 1. **The author reviewed and accepted the exposure** (unadvertised site, caps of 5 classes / 50 members bound any single bad actor). ⚠ **As of 2026-08-16 the exposure is no longer hypothetical**: a real second account's data now sits in the database under a pack every file marks DRAFT. It is the author's own throwaway account, so nothing is owed to a third party — but the "no real student data" cushion this item leaned on is gone. Concretely: any Google account can sign in → "I'm a teacher" → attest → create classes and read roster emails, under a pack every file marks DRAFT. **✅ The packet is written: [counsel-review-packet.md](compliance/counsel-review-packet.md)** — the draft-2 → draft-3 delta, the live position up front, and ten numbered questions each naming the platform's current position (Q10, added 2026-08-16, asks whether n=1 daily aggregates surviving a purge are retained student data — it gates ARMING the check-prune, nothing sooner). The load-bearing three: Q2 (does an *unverified* educator attestation carry the authorization it asserts), Q4 (is the per-class 13+ assertion defensible when students are never asked their age), Q5 (on what basis is a pending account's data held *before* any teacher vouched). The read itself is the author's; nothing repo-side is owed.

### display_name

**📌 NOT reproducible from migrations: the ORIGINAL three teacher `display_name`s are NULL by a direct data edit** — ✅ confirmed by the author 2026-08-22 (05-05, 05-05, 07-29 rows all NULL). **But the predicted consequence has now happened: the two teacher accounts created 2026-08-19 through the self-serve door (0033) DO carry Google's `full_name`**, so any activity they publish serves that name to anonymous visitors via `get_activity_public_meta`. They are the author's own test accounts, so nothing is exposed today — but this is the first live instance of the default-on name attribution, and the "show nothing until the teacher opts in" control in Backlog is now the fix for a real row, not a hypothetical. Clearing them is the same one-row `update … set display_name = null`, not a migration. 0021's backfill NULLed the two rows holding emails; the author then ruled (2026-08-04) the third — a 2026-07-29 account where Google DID supply `full_name` — should be NULL too. That row was outside 0021's scope by design, so it was cleared with a one-row UPDATE, **not a migration**. Consequence: a restored-from-migrations database would NOT reproduce this, and **a brand-new teacher signing in with a Google account that has a `full_name` will publish that name**. See the name-appearance design signal in Backlog.

## The curriculum-alignment arc's correspondence lesson (moved out of STATE 2026-10-04)

**The lesson this arc paid for, and it is not a repo lesson — it is a
correspondence one.** Eleven letters were exchanged with the curriculum side. Of
the mistakes caught, **the two most expensive were each caught by the OTHER
side**: they found that our proposed misconception-label check caught neither
bug it was designed for, and we found that their graph's `grading_model`
correction had left thirteen copies of the same false claim in the capability
registry. Neither side's own tests could have found the other's, because each
defect lived in the half of the contract the other owns.

**Three corollaries, all of them cheap and all of them earned:**
- **An example is a claim.** Two ids we invented as format illustrations were
  taken as real — one nearly got ratified into their registry, the other cost
  two exchanges. Illustrative things now get marked illustrative.
- **A metric computed over an authored corpus measures authoring order.** Their
  misconception registry was "a picture of where the writing has been"; our
  near-duplicate detector has never fired at 4, 22 or 35 ids, so the evidence we
  gave them for D21 could not distinguish working from never-at-risk. Retracted.
- **Every checker either side proposed computes a structural shadow of a
  semantic property.** The shadow is derivable; the property is not. Three
  independent arrivals at the same posture: a check can narrow the question a
  human answers and can never answer it.

## Moved out of STATE 2026-10-06 — three 2026-10-04 deploy records

**Y7 CHARTS — BUILT AND LIVE 2026-10-04.** Both functions were redeployed by the author and verified by hash (deployed `viewer-server.bundle.js` and `grading-server.bundle.js` byte-identical to the repo's at `0a8e052`; flags read live). The curriculum repo pinned `chart` at their `5d86e7c` (PR #32, graph v0.17.5); the boundary page's stamp row and prompt pointer are refreshed.

**GRADED STIMULI — BUILT AND LIVE 2026-10-04.** Both functions were redeployed (by Claude, on the author's explicit instruction for this one deploy) and verified by hash: the deployed `viewer-server.bundle.js` and `grading-server.bundle.js` are byte-identical to the repo's at `5285c68`; flags read live (`get-activity` false, `check-activity` true). The standing rule is unchanged: the author runs deploys unless he says otherwise.

**SIDE-BY-SIDE FIGURES — LIVE 2026-10-04.** The two hygiene redeploys ran (Claude, on the author's "run them"); the CLI reported "No change found" for both, and the downloaded `viewer-server.bundle.js` and `grading-server.bundle.js` are byte-identical to the repo's at `68b0ba0`; flags read live (`get-activity` false, `check-activity` true). Nothing owed.

## Moved out of STATE 2026-10-06 — the Y7 geometry slice's closing record

**Y7 geometry figures — slice CLOSED 2026-10-04** ([y7-figures-and-charts.md](docs/design/y7-figures-and-charts.md)): built, pushed, CI green, both functions redeployed and hash-verified. The renamed pilot folder was imported 2026-10-04: 4 path-only moves, read back live (no drafts, `updated_at` untouched). What the slice left behind is in [TODOS.md](TODOS.md) → "Y7 geometry slice — CLOSED". Next: the author's build run of 2026-10-04, in his order — ~~shell rung~~, ~~`--chain-registry`~~, ~~Y7 charts~~, ~~graded stimuli~~, ~~side-by-side figures~~, ~~SW stale-shell recovery~~, D43 builds (in progress, above). His test findings queue in TODOS.

## Moved out of STATE 2026-10-06 — the flow-modes closing record

## The flow modes — SHIPPED AND LIVE (2026-08-24); arc closed

[activity-flow-modes.md](docs/design/activity-flow-modes.md) — **read its
AS BUILT section, not just the plan; five things changed shape at build
time.** Check groups, the server-enforced `locked` mode (0040 +
`check-activity` v20), `activityType` as a printed label; `revisionMode`
and `gradingMode` deleted. **`answerFeedback: immediate` is still
deferred** — it needs a commit seam that does not exist, and
`scripts/tests/flow-field-readers.test.mjs` fails if that deferral ever
ends silently. Full narrative: HISTORY.md.

## Moved out of STATE 2026-11-29 — the curriculum-alignment arc's mutation-testing lesson

**Every guard this arc shipped was mutation-tested the day it was written, and
TWO were VACUOUS on the first attempt — both found only by mutation, neither
findable by review.** (1) A test that "nothing catalogue-only reaches the
document" parsed the importer's own return value instead of the merge path, so
it proved zod strips unknown keys and nothing else. (2) Lane B's
case-distinctness assertion stayed green when the comparator's sensitivity was
reverted, because a different half of the fix already carried that property.
**The pattern in both: the assertion was true for a reason other than the one
it was written for.** That is what mutation finds and reading does not.

## Moved out of CLAUDE.md 2026-11-29

CLAUDE.md cites these subsections as **[H: name]**: the incidents, tombstones and superseded wording that stood beside its rules until the 2026-11-29 slim (author-approved, all seven groups). Each is the original CLAUDE.md text word for word. The last subsection holds every other line whose wording was shortened or merged, so no rule exists only in git history.

### STATE budget

*Verbatim from CLAUDE.md → Doc map (as of `e332fbfe`).*

- **STATE.md** — current status. Update at end of session (replace, don't append). **Budget: ~1,500 WORDS, not lines** — the old "~150 lines" rule was broken continuously because a 1,273-character row costs it one line, so the cheapest way to obey it was to write longer lines. `scripts/tests/state-budget.test.mjs` enforces a CEILING (a stop on growth) and records the target; read its header before touching either number. Move finished-work narratives to `docs/HISTORY.md`.

### stranded branch

*Verbatim from CLAUDE.md → Division of labor (Claude vs author) (as of `e332fbfe`).*

- **Check `git branch --show-current` is `main` before committing.** Parallel sessions share this one checkout, so HEAD may not be where the last session left it. If a session deliberately works on a branch, it fast-forwards/merges back to `main` before session end — a branch left checked out strands the NEXT session's commits on it (this happened: 12 commits quietly landed on a stale feature branch, discovered only at push time).

### version-as-proof trap

*Verbatim from CLAUDE.md → Division of labor (Claude vs author) (as of `e332fbfe`).*

- **Verify live flags with `list_edge_functions` after every deploy — but NEVER treat `version` as proof the CODE changed.** ⚠ **Corrected 2026-08-23, the THIRD generation of this same trap.** First `entrypoint_path` was misread as the version; the fix was "read the `version` field"; and on 2026-08-23 a genuinely successful `deploy:get-activity` left **`version` 24, `updated_at` byte-identical, and `ezbr_sha256` unchanged** — so the rule as written reported a live deploy as not-landed, twice, confidently. **`list_edge_functions` proves the FLAGS (`verify_jwt`). To prove the CODE, grep the deployed source** via `get_edge_function` for a marker unique to the change (a bumped constant, a new identifier): e.g. `SANITIZER_ALGO_REV = 2` and `clone.referencePanel`, plus the ABSENCE of a string the old version had. A version number that did not move is not evidence of anything. ⚠ **A STRICTLY BETTER PROOF EXISTS when the function ships a committed bundle, and `get_edge_function` CANNOT read the big one (2026-08-25):** that tool errored 3/3 on `check-activity` (2.6 MB) and had to spill `get-activity` (~1 MB) to a file. Instead **download the deployed source and hash it against the repo's**: `supabase functions download <slug> --project-ref <ref> --use-api`, **run from a TEMP DIR holding only a copy of `supabase/config.toml`** — the CLI writes into the linked project and will otherwise overwrite repo source — then `shasum -a 256` both copies of `_shared/*.bundle.js`. Byte-identical says *the deployed artifact IS this file*, which no marker hunt can say; a marker grep only says some fingerprints appear. Grep markers as the cross-check, not the primary. (There is no `upload-image` function — the editor uploads images straight to the `activity-images` Storage bucket under 0019's RLS INSERT policy.)

### renderer and R2 tombstones

*Verbatim from CLAUDE.md → Doc map / Division of labor (Claude vs author) / Standing constraints / Things NOT to do (as of `e332fbfe`).*

- ~~packages/renderer/RUNTIME.md~~ — DEAD at S9 Drop 4 with the renderer package (published pages no longer exist; the viewer at `/a/:id` is the only student surface).

- **The migration-before-deploy rule GENERALIZES to the SPA (OV-7, eng-ruled 2026-08-12):** Cloudflare Pages auto-deploys from `main`, so **UI that calls a NEW table or RPC is pushed only AFTER its migration is applied live** — a push is a deploy. (This replaced the old ingest-before-republish wire rule, which died with the anonymous wire at Drop 3.)
- **[TOMBSTONE, S9 Drops 1–4, 2026-08-14] The renderer world is GONE: `packages/renderer`, its runtime, `bundle:renderer`, the renderer CI drift step, `_shared/renderer.bundle.js`, the graph-kit manifest, and the R2 upload-ordering rule all died with published pages.** The viewer + editor build the graph kit from the workspace — no upload is ever needed for kit changes. **The D-13 teardown ran 2026-08-15:** the R2 scripts (`build:graph-kit`, `upload:graph-kit`, `build:fonts`, `build:mathlive-fonts`), their script files, and `.env.r2`(+example) are DELETED (the build half was already broken — its manifest target died at Drop 4); the bucket's 283-object archive is `r2-final-backup-20260815/` (untracked, repo root). MathLive fonts self-host in the app bundle via the `activity:mathlive-fonts` vite plugin (version-guarded — the build fails if `MATHLIVE_VERSION` drifts from the installed package). Only the dashboard steps (secrets unset, `ALLOWED_ORIGINS` shrink, bucket delete) remain author-side.

- **[TOMBSTONE, S9 Drop 4 2026-08-14] The renderer/runtime constraint set is RETIRED with `packages/renderer`** (pure-renderer, render()-only-mutator, init.ts-only-walker, STORAGE_SCHEMA_VERSION bumps, no-deps single-file runtime, the data-attribute contract). Their surviving principles live in the viewer's own discipline: server-authoritative grading, `BlockState`-style reveal gating in the viewer store, and the perf budgets in `scripts/perf-budgets.mjs`.

- **[TOMBSTONE, S9 Drop 1 2026-08-14] Publishing no longer produces HTML anywhere.** Publish is a `publish_activity` RPC snapshotting the draft into `activity_versions`; students open the viewer at `/a/:id`. The old rule ("published HTML lives on Cloudflare R2 — Supabase rewrites `text/html` to text/plain on free tier") stays true as a hosting fact for any future static HTML, and the pre-existing R2 test pages survive until the D-13 bucket teardown.

- *(A dozen runtime/renderer prohibitions stood in this list until S9 Drop 4 — DOM-mutation discipline, data-attribute contract, STORAGE_SCHEMA_VERSION, runtime size budget. They died with `packages/renderer`; git history has them if a static-HTML surface ever returns.)*

### stale baseline snapshot

*Verbatim from CLAUDE.md → Session close-out (run before you hand back; ~2 minutes) (as of `e332fbfe`).*

2. **Touched a migration, a deploy, or a version constant?** Read the live
   state — `list_edge_functions` for the `verify_jwt` flags,
   `select count(*), max(version) from supabase_migrations.schema_migrations`
   for the range, and `get_edge_function` + a grep for a change-unique marker
   to prove CODE (a version number is not evidence — a real deploy once left
   `version`, `updated_at` and `ezbr_sha256` all unchanged).
   ⚠ **STATE no longer carries a baseline snapshot to re-read** (removed
   2026-08-24 after it went stale three times, the last time reporting "14
   activities" when 6 of the 14 were soft-deleted). It carries the commands
   instead. **Do not put the numbers back** — that row is the reason this
   question exists.

### e2e origin collision

*Verbatim from CLAUDE.md → Standing constraints (as of `e332fbfe`).*

- **PROMOTED OUT OF STATE 2026-08-26** (settled; the arc that produced them has closed).
- **Three e2e traps worth re-reading before touching the lanes:** verify env-sensitive work with `.env.local` moved aside (`mv` → run → restore, OV-DX-13); `E2E_SKIP_BUILD` over a dist built from `.env.local` puts every signed-in spec on the sign-in screen — let the lanes build their own dist; and **the STUB lanes' Supabase origin must be an address NOTHING listens on** (`packages/app/e2e/helpers/e2eOrigins.ts` — the offline rows prove themselves with a real connection refusal). The third one was a live defect until 2026-08-18: the stub lanes and the integration lane shared `127.0.0.1:54321`, so `supabase start` made the sw lane's two offline rows red with a symptom that named nothing ("Please sign in again", from Kong's real `401 Expected 3 parts in JWT; got 1`). Stub lanes now sit on **54399**, outside the CLI's whole default range; `scripts/tests/e2e-origins.test.mjs` pins the separation + CI's build env, and the rows preflight the origin with a named fix.

### red verify rows

*Verbatim from CLAUDE.md → Standing constraints (as of `e332fbfe`).*

- **⚠ A red verify row is a HYPOTHESIS, not a category.** "It's just the
  fixtures / seeded data" was this file's standing explanation for local reds,
  and on 2026-08-24 it was wrong about both live examples: verify-0033's caps
  assertion was over-scoped (failing on BOTH databases for the same correct
  reason) and verify-0036's rollup matrix was time-dependent (green only 3.5
  hours a day). Both fixed; the mechanisms are in TODOS. Read WHICH rows failed
  and TEST the precondition before filing it under anything.

### compliance drift

*Verbatim from CLAUDE.md → Things NOT to do (as of `e332fbfe`).*

- **Don't let the compliance pack drift behind a migration that touches personal data.** When a migration adds/removes a personal-data column or a table holding student-derived rows, `docs/compliance/data-map.md` and `docs/compliance/retention-policy.md` are part of that migration's commit — both carry their own version stamps, and both are read by counsel rather than by tests. **`scripts/tests/data-map-coverage.test.mjs` enforces the data-map half** (it sweeps the migrations for person-referencing columns and fails if a table is undocumented, or if the doc's stated migration range falls behind); the **retention-policy half is still prose-only**, so it is a rule here. Do NOT satisfy a failure with a skip list — the doc IS the list. (Drift audit 2026-08-17: retention-policy asserted a production fact that a scheduled job invalidated hours later, and data-map had been silently missing a student-name column since 0001.)

### Original wording of shortened rules

*Verbatim from CLAUDE.md → Doc map / Commands / Division of labor (Claude vs author) / Working style / Session close-out (run before you hand back; ~2 minutes) / Standing constraints / Things NOT to do / gstack / Skill routing (as of `e332fbfe`).*

- **README.md** — durable orientation: packages, commands, architecture invariants, the add-a-block-type checklist.

- **docs/DECISIONS.md** — architecture decisions + reasoning, by area. Check before re-deciding anything.
- **docs/HISTORY.md** — archived completed-work logs.

- **docs/design/** — feature designs (print/printables, calculator tool, interactive graph, variable block sizing, vocabulary definitions, PDF import, photo grading, free activity catalog, practice blocks). The two FLOATING TOOLS have their own newer docs, and they outrank `calculator-tool.md` on anything about the student surface: [floating-tool-cluster.md](docs/design/floating-tool-cluster.md) (the calculator's summon + the feature-scope ruling) and [reference-panel-screen-surface.md](docs/design/reference-panel-screen-surface.md).
- **docs/design/curriculum-alignment.md** — the catalogue's organization contract: declared identity (`key:`), chains, skill coverage, and the validator split with the curriculum side. Read before touching `scripts/batch-import.mjs`. ⚠ **The catalogue is authored by a SEPARATE curriculum-side agent** with its own repo, decision log and skill graph; this repo never reads that graph and consumes only the registries generated from it. Their `boundary-page.md` is the shared surface (open items, correspondence index, retractions) — §5e records what this side retracted, because it otherwise lives only in their file. **If a file you do not own looks wrong, file it — do not fix it.**
- **docs/catalogue-authoring-prompt.md** — GENERATED (`pnpm prompt:catalogue`). The single published source the curriculum builder points its drafting model at; do not hand-edit.

- **docs/function-index.md** — GENERATED (`pnpm db:index`): every live database function, the `file:line` of its LATEST definition (the live body), its arguments, definer/invoker, verify scripts and callers. Read it instead of grepping the migrations. It and the four C1 guards read the SQL through ONE parser, `scripts/lib/migrations.mjs` — use it for any new migration reader (review C1; design: [database-snapshot-and-types.md](docs/design/database-snapshot-and-types.md)).

- **docs/markdown-import-format.md** — the format the paste-markdown importer accepts (the contract a teacher or an AI assistant writes to; shared target for the future PDF import). Mirrors `packages/app/src/lib/markdownToTiptap.ts` + the copy-paste prompt in `markdownImportPrompt.ts`.
- **supabase/functions/README.md**, **supabase/migrations/README.md** — Edge Function and DB setup/deploy reference.

**`pnpm verify`** — CI's whole `check` job in one command (typecheck · lint · test · build · perf budgets · budget script tests · both bundle-drift checks); `--bail` stops at the first failure. **Run it before handing off — "green here" means "green in CI's check job".** It prints the browser lanes it does NOT cover. · `pnpm test` (all packages) · `pnpm typecheck` · `pnpm build` · `pnpm bundle:viewer-server` / `pnpm bundle:grading-server` (the two committed Edge Function bundles) · `pnpm prompt:catalogue` (regenerate the catalogue-authoring prompt doc) · **`pnpm db:index`** (regenerate `docs/function-index.md` — in the same commit as any migration that creates, replaces or drops a function; CI fails on a stale index) · **`pnpm db:types`** (regenerate the database types from the LOCAL stack into `packages/db-types/database.types.ts` + its byte-identical Deno copy in `supabase/functions/_shared/` — in the same commit as ANY migration; the header's sha256 of the migrations is checked in CI. It refuses unless the local stack's applied migrations match the files in version AND content; `--reset` rebuilds it and wipes local data. A cloud session has no Docker, so it lists the regeneration as a pending author action) · **`pnpm db:types:live-diff`** (before pushing UI that calls a new table or RPC: exit 0 = live has main's tables, columns, views, enums and function signatures. NOT bodies, RLS, grants or cron — it never replaces the `schema_migrations` check) · **`pnpm playtest`** (try any teacher or student screen in a browser with no sign-in: seeds the LOCAL stack from the real catalogue and adds a "Playtest as" switcher; `pnpm playtest:replay` replays a recorded scenario with no backend — README → "Playtesting without signing in"; use it, not `/playground`, to browser-check anything that reads signed-in data) · `pnpm --filter @activity/<pkg> <cmd>` for one package.

  **The one exception is a CLOUD session (Claude Code running on Anthropic's servers against the GitHub remote; ruled 2026-10-06):** it pushes to its OWN branch and opens a PR, never to `main`, and the author lands the PR. A cloud session has no live Supabase, no local stack, no `.env.local`, no liaison channel and no browser session, so it takes repo-only work; anything live goes under "Pending author actions" in its PR description.

- **The author runs all deploys and migrations** (`supabase functions deploy …`, `supabase db push`, dashboard changes). Claude prepares the change, then records it under "Pending author actions" in STATE.md.

- **After any change to schema or the viewer's sanitize/registry source: run `pnpm bundle:viewer-server` and commit the bundle in the same commit.** CI fails on drift. If the change must reach the live read API, flag the `get-activity` redeploy (`pnpm deploy:get-activity`) as a pending author action — a sanitize-spec change also changes `SANITIZER_REV`, which orphans the read cache's stale rows automatically once the new function is live.

- **EVERY FEATURE SHIPS WITH A GUI (author ruling, 2026-11-12).** A feature a teacher can only get by importing markdown is not finished: the app must let them **insert, edit and remove** it in their own activities and Bank copies. A read-only display does not count. Two boundaries: (1) data the curriculum side owns and we only mirror (banks, glossary, hook pools, fact settings, registries) is exempt from EDITING — a teacher must still be able to SEE it; (2) a file-backed activity is still edited in its `.md`, and the importer's hand-edit refusal stays. **Enforced by `packages/app/src/__tests__/guiSurfaces.test.ts`:** every capability in `capabilityFacts.ts`'s `JOIN` needs a row in `lib/guiSurfaces.ts` — a slash title, a file + control marker, a `gap` with its `## GUI gap — \`<id>\`` heading in TODOS.md, or an `exempt` reason. A new capability goes red until it has one. A `gap` row is a tracked debt, not a pass: in a design pass, the GUI is one of the decisions surfaced, not a follow-up. (The roster is NOT part of `docs/capability-facts.json`, so a row change never forces a curriculum pin bump.)
- Best-practice over shortcut; ask before assuming on anything ambiguous; give rationale alongside actions; skip ceremony.
- Design pass → green light → code drop: before large changes, surface the real decisions as a numbered list and wait for the author's yes/no per item.
- UX is a priority: performance budget, optimistic autosave, visible state indicators, predictable shortcuts.

Four questions, **scoped to what THIS session changed** — not a repo sweep. The
full drift audit is a net for what slips through; this is the part that keeps
things from slipping in the first place, and it is cheap enough to run always.

3. **Deleted or retired anything?** Grep the repo for surviving references —
   docs, comments, scripts, skills. A deletion leaves its declarations behind,
   and a doc naming a dead mechanism reads as live forever (S9 left five docs
   citing `RUNTIME.md`, two with broken links, for eight days).
4. **STATE still honest?** Links resolve, within the word budget
   (`scripts/tests/state-budget.test.mjs` — the ~150-line rule is dead; see
   the Doc map entry above), no fact stated twice with two different numbers,

   those belong HERE, in CLAUDE.md.

- **A catalogue activity's identity is `activities.source_key` (its `key:`), not its path (0041).** `source_path` is ORGANIZATION and the teaching order. ⚠ The importer's path fallback is **not** merely the keyless case — it is how a keyed file ADOPTS a row that predates the column, which is the whole cutover; a key-only matcher turns the first run into N creates and N orphans. Keys are never reused after deletion, and the importer warns when one matches a tombstone (0041's index excludes soft-deleted rows on purpose, so the database cannot catch it).

- **`noUncheckedIndexedAccess` stays on.** It catches real bugs; never disable to silence index-access errors. Use `?.` and `?? default` instead.

- **Best-practice over shortcut.** Default preference; ask before substituting.
- **Ask before assuming on anything ambiguous.** Explicit working-style instruction.
- **UX is a priority** — performance budget, optimistic autosave, visible state indicators, predictable shortcuts.

- **Editor popover: single host, mount on selection.** Per-chip popover mounting broke editor behavior (Drop 1 attempt). Single `BlankPopoverHost` at editor root with selection-driven `BlankEditPopover` mount/unmount is the correct architecture; don't reintroduce per-chip mounting.

- Don't conflate ProseMirror selection state (`selected`) with React UI state (`editing`) in NodeViews. Mixing them causes the "input deselects after one keystroke" class of bug.
- Don't regress flowing-water UX as features land — performance budget, optimistic autosave, visible state indicators, predictable shortcuts. Flag friction risks proactively.

- Don't trust the client's `attempt_number`. Server derives from `max + 1` and returns it canonically.

- Don't disable `noUncheckedIndexedAccess`. Fix the call sites with `?.` chaining instead.
- Don't widen `BlankResponse.answer` to a union type. When a new response category (MC, ordering, file upload, etc.) lands, it gets its own parallel map on `SubmissionResponses`.

- Don't pre-build Stripe / subscription / billing infrastructure. Phase 4+ work.

- Don't diff serialized `ActivityDocument`s for change detection. `tiptapToActivity` mints fresh UUIDs per call; fingerprint Tiptap JSON instead.
- **Don't reintroduce per-chip BlankEditPopover mounting.** Drop 1 of Stage 13.5 attempted this and broke widespread editor behavior. The single-host pattern at editor root with selection-driven mount/unmount is the correct architecture.
- **Don't bypass `flushAll()` on popover close paths.** The lost-edit-on-immediate-close bug returns if any close path skips it.
- **Don't change `updateBlankAttrs` to always preserve OR always release selection.** The optional `preserveSelection` flag exists because edit-time (preserve to keep popover open) and close-time (release so onClose can move selection cleanly) have opposite requirements.

- **Don't put `defining: true` on FillInBlank.** It fixes the empty-block-disappearing-on-sentinel bug as a side effect but breaks drag-reorder asymmetrically — later blocks can't move above earlier ones because `defining: true` doubles as `definingAsContext`, which preserves drag-source context too aggressively. Use `definingForContent: true` instead, which targets only the destination-side preservation that the input-rule case actually needs.
- **Don't try to serve HTML from any `*.supabase.co` URL.** Supabase's anti-abuse policy rewrites `text/html` responses to `text/plain` with a sandbox CSP that blocks all script execution, on both Storage and Edge Functions. Documented at https://supabase.com/docs/guides/functions/limits. Only exception is Pro-plan custom domains. (Durable hosting fact — kept even though nothing serves published HTML since S9; any future static HTML goes on a non-Supabase host.)
- **Don't put the publish button in the editor toolbar.** Publish is an activity-level action; the toolbar is for editor-formatting controls. It belongs in the page header next to `SaveIndicator`.

- **`prune_help_requests` (migration 0090) IS ARMED (author's yes, 2026-11-17): nightly at 03:45 UTC, the real run.** It removes "Ask my teacher" requests 30 days after they were made. Don't change its window, its schedule or unschedule it without the author: `verify-0090`'s `prune_is_scheduled_nightly` row pins the one job, and `docs/compliance/retention-policy.md` states the 30 days. A teacher-set shorter window is a filed wish (TODOS), not a reason to edit the job.

- **Never seed a CONSUMER domain (`gmail.com`, `outlook.com`, …) into `student_domain`.** One row admits every Google account on earth as a student — the domain fast path is for district domains only. (Stood only in STATE's Gate-4 paragraph until the 2026-08-22 audit; STATE sections get replaced.)
- **Don't edit a file-backed activity in the app — edit its `.md`.** The batch importer (0039 fingerprint) refuses a file whose draft was hand-edited since its last import and names it; `--force` overrides deliberately. And **publishing clears the draft** (`publish_activity` sets `draft_content = null`), so a published activity with no draft is up to date, not stale — the thing that made the first `report:stale` wrong. Format + traps: `docs/markdown-import-format.md`.
- **Don't use raw object-storage URLs for student-facing links.** Since S9 Drop 1 the share link is the viewer URL `${origin}/a/${activityId}` (built by `PublishStatus`/`viewerShareUrl`). Don't hand students a storage path, a versioned path, or a backend URL — all wrong abstractions for sharing.

[gstack](https://github.com/garrytan/gstack) is installed at `~/.claude/skills/gstack`.

- **Use the `/browse` skill from gstack for all web browsing.** It is a fast headless browser for QA testing, dogfooding, and any web navigation.
- **Never use `mcp__claude-in-chrome__*` tools.** Route all browser interaction through `/browse` (or the other gstack browser skills) instead.

Available skills (a subset — `ls ~/.claude/skills/gstack` is the roster): `/context-save`, `/context-restore`, `/spec`, `/office-hours`, `/plan-ceo-review`, `/plan-eng-review`, `/plan-design-review`, `/design-consultation`, `/design-shotgun`, `/design-html`, `/review`, `/ship`, `/land-and-deploy`, `/canary`, `/benchmark`, `/browse`, `/connect-chrome`, `/qa`, `/qa-only`, `/design-review`, `/setup-browser-cookies`, `/setup-deploy`, `/setup-gbrain`, `/retro`, `/investigate`, `/document-release`, `/document-generate`, `/codex`, `/cso`, `/autoplan`, `/plan-devex-review`, `/devex-review`, `/careful`, `/freeze`, `/guard`, `/unfreeze`, `/gstack-upgrade`, `/learn`.

When the user's request matches an available skill, invoke it via the Skill tool. When in doubt, invoke the skill.

Key routing rules:
- Product ideas/brainstorming → invoke /office-hours
- Strategy/scope → invoke /plan-ceo-review
- Architecture → invoke /plan-eng-review
- Design system/plan review → invoke /design-consultation or /plan-design-review
- Full review pipeline → invoke /autoplan
- Bugs/errors → invoke /investigate
- QA/testing site behavior → invoke /qa or /qa-only
- Code review/diff check → invoke /review
- Visual polish → invoke /design-review
- Ship/deploy/PR → invoke /ship or /land-and-deploy
- Save progress → invoke /context-save
- Resume context → invoke /context-restore
- Author a backlog-ready spec/issue → invoke /spec

## Moved out of TODOS.md 2026-11-30

Closed TODOS sections, copied word for word (code review 2026-11-26 → E4; the ceiling is `scripts/tests/todos-budget.test.mjs`). Each `###` heading is the original `##` heading. Where a section still had open lines, TODOS keeps its heading and those lines, and only the closed text is here. Old line → new place is mechanical: every non-blank line of TODOS.md at `a7546087` is in TODOS.md or below.

### ~~B4 legacy check key~~ — DONE 2026-11-28

Retired early, not on its two-week trigger: live had no check in 19 days and one student account, so no open tab could hold an old key. `isCheckKey` is UUID-only; the old test row now proves the refusal. A check saved in flight with an old key is refused once, then the store mints a UUID.

### Database snapshot and types (review C1) — RULED 2026-11-26 (yes to D1–D8); ALL FIVE slices BUILT

[docs/design/database-snapshot-and-types.md](docs/design/database-snapshot-and-types.md). Built:
slice 1, the RPC argument test (`scripts/tests/rpc-arguments.test.mjs`); slice 2, the shared parser
(`scripts/lib/migrations.mjs`, `scripts/lib/rpc-calls.mjs`) under all four migration readers, and the
generated [docs/function-index.md](docs/function-index.md) (`pnpm db:index`, drift-tested). Moving
the row-set guard fixed its arity-keyed overloads; the embed-hint test moved from the app's vitest suite
to `scripts/tests/postgrest-hints.test.mjs` and no longer counts prose like "constraint below" as a
constraint. Slices 3–5 are ruled but NOT queued (ranking is the author's):
- **Slice 3 BUILT 2026-11-26:** `pnpm db:types` (local stack → `packages/db-types/database.types.ts` +
  its Deno copy, sha256-stamped), `scripts/tests/db-types.test.mjs` (stamp, copies, and the generated
  signatures vs the parser: 216 functions, exact), `pnpm db:types:live-diff` (live matched main at 0106;
  signatures only — not bodies, RLS or grants). The generator refuses a local stack whose applied
  migrations differ from the files in content (Fable review: version-only checking let stale types
  through). Cost: any migration edit, even a comment, needs a Docker regeneration before CI is green.
  Nothing imports the types yet — that is slice 4.
- **Slice 5 BUILT 2026-11-26:** worker client and viewer seams typed through `@activity/db-types/rpc`;
  `packages/viewer/src/server/dbPorts.check.ts` checks the server ports' row types against the schema at
  compile time (bundles byte-identical). **Edge Functions typechecked 2026-11-26 (author: "yes, add it"):** CI runs `deno check` with the
  check-only `scripts/deno-check/deno.json` (Deno v2.9.8); check-activity's and get-activity's clients were
  `EdgeClient` until D5 (2026-11-28) moved them to `createRestClient`, typed the same way as photo-handoff's and sweep's fetch helpers.
  It found and fixed three real type gaps (a served-orderings cast, two `Uint8Array` bodies). A select
  typo on a port field typed `unknown` passes the type check (SelectQueryError fits `unknown`), so
  `db-types.test.mjs` also checks every Edge Function `.select()` column by name. **Redeployed 2026-11-26** (author's request): all four
  live, every deployed file byte-identical to main (downloaded and hashed), `verify_jwt` true for
  check-activity and sweep-work-photos, false for get-activity and photo-handoff; the type-only `_shared`
  files are not in the deployed source, as expected.

### ✅ FIXED 2026-11-19 (its trigger fired: the next change to `Classes.tsx`): a student on /classes saw the teacher's card controls

Found 2026-11-14 by the Fable review of "Present today". Nothing leaked (the
server refused every action), but the page looked broken. A student now gets
"This page is for teachers." and a link to their own home (which lists their
classes); teachers, admins and a still-loading role see the page as before.
`Classes.test.tsx` → "a student on /classes" (mutation-tested).

### Tell teachers when the privacy policy changes — BUILT 2026-11-20 (notice only)

Built as the author ruled ("notice only", 2026-11-20): a class whose
`assertionTextVersion` ≠ `POLICY_VERSION` shows one line on its Classes card,
"The privacy policy changed on <date>. Review it, then confirm the age
statement again", linking to `/privacy` and opening the existing re-confirm
form. It never blocks the class and clears when the teacher re-confirms
(`Classes.test.tsx`, mutation-tested both ways). The date is the version
string's prefix (`policyChangedOn`, pinned by `privacy.version.test.ts`).

### ✅ FIXED 2026-11-20 (0100): a client UPDATE on `users` died with "infinite recursion detected in policy" (found 2026-10-18, building 0063)

**Fixed by ruling "no client writes" (author, 2026-11-20):** 0100 drops `users_update_self` and revokes client UPDATE on `users`; a client update now fails with 42501, deliberately. A recursion-only fix was rejected because the failure was the only thing keeping `teacher_caps_exempt`, `deleted_at`, `educator_attested_at` and `display_name` out of a client's reach. `verify-0100` (red before, green after, locally). **LIVE 2026-11-20:** verify-0100 5/5 and verify-0099 6/6 on live. Original entry:

`set local role authenticated; update users set timezone = … where id = auth.uid()` fails on the local stack with `infinite recursion detected in policy for relation "users"` — `users_update_self`'s WITH CHECK (0006) re-selects `users`. **Nothing in the app hits it today:** the app's only `users` writes go through SECURITY DEFINER RPCs (`set_public_name`, the signup trigger), and `SessionContext`/`bank.ts` only select. **Trigger:** the first feature that writes a `users` column straight from the client (a timezone picker is the likely one) — fix the policy first (a definer helper for the role/tier pin), or write through an RPC like `set_public_name`. Not verified on live (read-only session); reproduce with verify-0063's fixture.

### ✅ FIXED (author's bug, 2026-10-14): teacher navigation between Activities and Classes

Cause: there was no shared teacher navigation. Each page wrote its own back link, so /classes linked nowhere and /activities linked only to the Bank; Home was the only page linking to all of them. Fixed with `components/TeacherNav.tsx` (My activities · My classes · Activity Bank, current page marked, Sign out) on /activities, /classes and /bank only. Author ruled 2026-10-14: the editor and its sub-pages keep their own back links, with no bar; the Bank's "← My activities" and the Activities page's "Activity Bank" link were removed as duplicates. Guard: `__tests__/TeacherNav.test.tsx` renders the REAL pages; it was mutation-tested (removing the bar from Classes turned 3 rows red).

### ✅ Shell CSS cap — RAISED 15 → 16.5 on 2026-10-15 (ruling D1)

This entry said the stylesheet sat 38 bytes under a 15.0 KiB cap (2026-10-14). The author raised the cap to 16.5 the next day (`scripts/perf-budgets.mjs`, `SHELL_CSS_GZ_KIB`). Read the live number with `node scripts/check-perf-budget.mjs`; this entry no longer carries one.

### THE AUTHOR'S TEST QUEUE — build run of 2026-10-04

One entry per issue the author reports while testing a hand-off: what he saw, where, and the fix or the open question. Worked through together between items.

**Findings, 2026-10-04 (charts hand-off; the author pasted the test activity):**

- ✅ **The green "#" after a numeric blank.** Seen in the editor after `{{=1}}`. It was the numeric-mode marker (`.blank-chip.is-numeric::after`, there since numeric blanks shipped; git has no commit that ever removed it). REMOVED: the mode stays on the chip's hover tooltip and in its popover.
- ✅ **No form to edit a chart.** Only "Chart source" existed (Q8 had ruled source-only). BUILT: "Edit chart" opens a form (type, title, axis labels, a categories × series grid with add/remove, axis top and step, screen-reader description). Fields commit on blur or Enter; a value the chart cannot hold snaps back. `ChartForm.tsx`, guarded by `chart-source.e2e.ts`.
- ✅ **"+" between two blocks put a columns block at the BOTTOM.** Cause: every block of a single-column run lives in one stack row, and `insertColumns` (and `insertSectionBreak`, same fault) inserted "after the row holding the caret". FIXED: the stack is split at the selection (`stackSplitAt` in `strictGrid.ts`). ⚠ This also changes the slash-menu path: a columns block or section break typed mid-run now lands below the CURRENT block, not below the whole run.
- ✅ **"Split into columns" did nothing from a "+" strip.** Cause: the selection there is a seam, which sits on no block, so the command found no target and returned false. FIXED: the target is the block just below the seam (the one above it at the end of a column).
- Student view: reported fine after the deploys.

**Findings, 2026-10-04 (graded-stimuli hand-off):**

- ✅ **"The import failed"** (graph 1 came in as plain text; graph 2 had no shown shapes). NOT an importer fault: the tab was running the previous build. The live site served the new code and the current importer reads the activity cleanly. Cause and fix: the stale-shell entry ("Service worker: recover from a stale shell").
- ✅ **"Whenever I tab out I lose all work."** Cause: supabase-js re-announces the stored session each time the tab becomes visible (a new object, same user, same token); the student viewer keyed its content load, read client and STORE on that object, so every return to the tab re-fetched the activity and rebuilt the worksheet. An hourly token refresh did the same. FIXED: `SessionContext` keeps the same object unless the user or token changed (`sameSession`), and `StudentViewer` keys on the user id and reads the token through a ref. Guard: `e2e/student/tab-return.e2e.ts` (red before: 6 extra loads over 3 returns).
- ✅ **CONFIRMED FIXED by the author 2026-10-04** ("it's no longer refreshing now"; "the pop up about refreshing is working too"). **"When I switch tabs on a student activity the browser still reloads"** (reported after the tab-return fix was pushed). Three candidates, in order of likelihood: (1) the tab was still the PRE-fix build (a tab opened before `d8f4168` keeps the old code until it is reloaded once); (2) the stale-shell rule reloaded a page that had been opened but not clicked or typed in — with a new build landing every hour of this run, returning to the tab found one. FIXED in the follow-up: an untouched page is reloaded only in its first 10 seconds (`FRESH_LOAD_MS`); after that it gets the notice, guarded by a sw-lane row; (3) the BROWSER discarding a background tab (Chrome's Memory Saver), which reloads the page with no involvement from the app. NEEDS THE AUTHOR: after one manual reload on the new build, does it still happen, and does the tab show a full page load (spinner in the tab, address bar flicker) or only the worksheet redrawing?
- ✅ **A blank in a narrow column takes a whole line and ran past the column edge** (student view, "The scale factor is ____ ." in a three-column row; 2026-10-04). Overflow FIXED that day (`max-width: 100%`). The width: the author chose option 2 (2026-10-05) — an UNSIZED NUMERIC blank is 8 characters on screen (`viewer/src/blocks/blankSize.ts`, both render sites; guard `blank-size.test.tsx`). An authored width wins; text and math blanks and print are unchanged. `answerType` was already served (an earlier note here that the viewer could not know a blank is numeric was WRONG — `InlineContent` was dropping it). No number keypad on phones: a unit-bearing numeric blank needs letters, and the unit is stripped.
- ✅ The cut-off message: the author said to ignore it (2026-10-04). Item 5's test activity: "all seemed good", apart from the narrow-column blank above.

**Findings, 2026-10-05 (numeric-blank width hand-off; author screenshot):**

- ✅ **The 8-character numeric blank still wraps in a third-width column** (author screenshot 2026-10-05). The default IS applied, but a third-width column has about 5 characters left after "The scale factor is"; the 8 was chosen without measuring a real column. FIXED with the author's option 1: an unsized numeric blank STARTS at 4 characters and GROWS as the student types (one character of room past the value, cap 20; `blankSize.ts`). Measured in the real viewer CSS in a 205 px column: at 8 the blank wraps, at 4 all three of his sentences keep the blank on line 1, and "60 km/h" grows to fit. Known and accepted: words after a growing blank can reflow as the student types (their own keystrokes, not a page change).

**Findings, 2026-10-05 (number-facts demo hand-off):**

- ✅ **A fact's text was cut off: "3/4 = __ as a decimal"** (the author named it). Cause: the expression never wraps, and long prompts only dropped to ONE smaller fixed size; at desktop width that prompt needed 505 px in a 384 px box. FIXED: the expression is measured before paint and its font-size scaled to fit, re-measured on resize (`FactRunner.tsx`, CR-21). Guard: `facts-demo.e2e.ts` asserts every demo prompt fits its box at desktop, phone and short-wide sizes (red before the fix, and red again at 1–2 px over until the fit re-measured).
- ✅ **Tell the student they can type or use the keypad, whichever they are comfortable with.** It was said only as a hint under the first warm-up number. ADDED to the intro card: "You can type on your keyboard or tap the number keys on the screen, whichever you are more comfortable with. Stick with the one you start with." ⚠ This is the SAME intro a real class sees (the demo is the real runner), and it adds a line to the copy DR-6 ruled; the "stick with one" half stays because the typing baseline is per input method (DR-13).
- The demo's teacher view: the author saw it and found it readable.
- ✅ **CONFIRMED by the author 2026-10-05** ("it all looks great now retest successful"): the long fact fits and the intro line reads well, on the live demo.

**Findings, 2026-10-05 (throwaway-class run on the live site):**

- ✅ **"This result should be recorded as fluent"** (a student at 61.63 a minute, 55 of 65 quick and right, shown as "Needs strategy"). NOT a calculation bug — read from the live attempts: 58 of 65 right is 89.2% accuracy, and the curriculum side's item 13 puts accuracy FIRST (below 90% is "needs strategy" however quick). The DEFECT was the screen: it showed the label and the speed but never the accuracy, so the label could not be explained. FIXED: each name in "Who needs what" carries its own numbers ("58 of 65 right (89%)"), the panel says accuracy comes first, and a student's row detail gives right / wrong-or-too-slow / skipped. Percentages round DOWN, so 89.2% never reads as 90%.
- ✅ **The grouping is per fact family at 80%** (the author, 2026-10-05: first "85%", then "make it granular and make the bar 80%", then four numbered choices — practice-blocks.md → "Per-family grouping"). BUILT: migration 0046 + the results screen; relayed as B-66 to B-70; the curriculum side's PR #36 (accuracy 0.9 → 0.8, new registry revision `a88cb430…`) is verified on its branch and waits for the author's merge. ALL DONE 2026-10-05: 0046 applied and verified on live; their PR #36 merged at `2577836`; revision `a88cb430…` mirrored (receipt B-72). Checks opened before the mirror keep 90%.
- ✅ **A two-part check for the long years — LIVE 2026-10-05** (the author: "for grade 10 the test becomes very lengthy and overwhelming … a part 1 and a part 2"; ruled T-1 to T-6, practice-blocks.md). Year 7 stays 40; Year 8 is 42 + 40; Years 9–10 are 42 + 56 at 8 questions a family. Their PR #37 merged (`fe0d051`), 0047 applied and verified on live, revision `d0144e8d…` mirrored and read back (receipt B-75). Checks opened before the mirror stay single-part.
- ✅ **CONFIRMED by the author 2026-10-06**, after a new snapshot on the live site: "tested great result happy with how this new system works all looks good" — per-family grouping at 80% and the two-part check both accepted.

**Findings, 2026-10-06 (the author, on the live home page):**

- ✅ **A signed-out student had no way to sign in.** The home page offered only a class-code field and the teacher link, so a student who had already joined and opened the site without their code was stuck (his words: "a dumb but serious issue"). FIXED: a "Sign in with Google" button under "Already joined a class?" on the signed-out page. It goes to Google and back to Home; the account's role decides what they see, and it admits no one (an account nobody has admitted gets the same onboarding card as before). The teacher link now reads "I'm a teacher · sign in or get started" (`SignedOutLanding.tsx`, `LANDING_COPY`). Guard: `SignedOutLanding.test.tsx` (red when the door was pointed at the teacher route). ✅ CONFIRMED by the author 2026-10-06 ("tested the sign in button it works"). The wording and the position stay his to change.
- ✅ **The daily facts practice — CONFIRMED by the author 2026-10-06** on the live site ("tested the daily fact activity and it worked too"). No finding reported against it.

**Findings, 2026-10-06 (the class age statement hand-off):**

- ✅ **CONFIRMED by the author** ("1-5 all good"): the two age statements on New class, the statement on each class card, "Change age confirmation", the reworded /privacy page at `2026-10-06-draft-4`, and dark mode. No finding.

### ✅ FIXED 2026-11-15 (Enter-to-check trigger fired): A `locked` activity leaves the blank's ² ³ tray open beside a frozen answer (found 2026-10-23, mixed practice slice 3)

**Fixed:** `BlankInput` closes the tray when the field turns read-only (`blank-enter.test.tsx`, mutation-tested). Enter itself was ruled to move to the next blank and then FOCUS Check, never press it, so Enter no longer freezes a field under the cursor. The Chromium e2e row the fix shape asked for was not added; the unit test covers the read-only flip, which is the same event in jsdom and Chromium (no blur either way).


Chromium fires no `blur` when a focused input becomes disabled, and `BlankInput`'s tray closes only on blur. So any path that freezes a section while the cursor is in a blank (Enter-to-check, or a check fired from a queue) leaves the tray up, inert, beside the frozen answer. A mouse click on "Check and lock" moves focus to the button first, so it does not happen there. Mixed practice works around it in its runner: focus moves to the question heading before Check, and `mixed-practice.e2e.ts` asserts the tray is gone (mutation-tested). **Trigger:** the next viewer slice that touches `BlankInput` or the freeze, or a report from a locked quiz. Fix shape: close the tray when the field becomes disabled (or when its section's phase freezes), guarded by a Chromium e2e row.

### ✅ LIVE 2026-10-06 — the daily facts practice (D43 slice 2, "the sprint")

All four build slices are live: 0049 (the mirror's settings), 0050 (the
engine), the student's practice + Home link, 0051 + the teacher's panel;
registry revision `2d20d8c9…` mirrored. Record: practice-blocks.md →
"Slice 2, the sprint". Left behind, each with its trigger:
- ✅ The author's test: done 2026-10-06, it worked; no finding (test queue above).
- ✅ B-89 (the mirror receipt) SENT 2026-10-06, in answer to their C-72; their main `66a3f36` (PR #41, decision log only) verified and stamped. Next: C-73 / B-90.
- ✅ **The import report prints the registry's settings — BUILT 2026-10-06**
  (author ranked it; rulings: all three groups, by registry key name). Under
  `fact scope:` a dry run now prints `check :` (the six probe keys),
  `two-part :` and `practice :` (the seven sprint keys), or says "none in this
  revision" for an absent optional group (`factSettingsReport` in
  `lib/factScope.ts`). Guard: two `§FS` dry-run rows in
  `batch-import.test.mjs` read the real output; removing the report line
  turned both red.

### ✅ The verify runner drops a row that ERRORS or returns NULL — FIXED 2026-10-06

Found 2026-10-06; the author ranked it first of the three unranked items and
ruled all four decisions as recommended. `scripts/verify-runner.mjs` now judges
an expect-rows section STRICTLY: any ERROR on stderr, a NULL pass column, a
line that is not a check row, or a literally named row (`select '<id>',`) that
never came back is a FAIL (psql's `ON_ERROR_STOP=0` exits 0 over a failed
statement, so the exit code could never catch it). Rows needing pg_cron carry
a `-- @live-only` line: `--target local` leaves them out and prints SKIP; live
runs them (verify-0048 `prune_is_unscheduled`, verify-0050
`prune_still_unscheduled_and_service_only`; a unit test fails if any other
`cron.job` statement goes unmarked). **What it found on the first run:**
verify-0030's `client_grant_is_select_only` had errored on EVERY run since
2026-08-14 (`privilege_type` compared to `text[]` without a cast) and was never
reported; cast fixed, green locally and on live (live verify 274 rows, 0 fail).
Guards: `scripts/tests/verify-runner.test.mjs`, each rule mutation-tested red.

### ✅ BUILT 2026-10-04 — `--chain-registry <path>` for the batch importer (agreed with the curriculum side, B-42 / C-40)

**As built:** `readChainRegistry` in `scripts/batch-import.mjs`. The flag wins over the root copy; an unreadable or empty flag file refuses the run (exit 2) and never falls back to the root; a root copy that the flag shadows is named in the run header. Proved on the pilot folder with all three registries read from the curriculum repo (`--dry-run --strict`, exit 0, 36 chains). The pilot copy was removed 2026-10-04 (author; their C-46), so every run now passes all three registry flags; their header comment was corrected in their PR #31 (`debd852`).

**TRIGGER (as filed): the curriculum side's chain-registry rows PR** (rows for the Y7 chains, after the author rules their teaching order). Retires the LAST hand-carried copy in the catalogue folder.

**What:** today `batch-import.mjs` reads `chain-registry.txt` only from the catalogue ROOT (`resolve(root, 'chain-registry.txt')`, no flag), so the pilot folder holds a copy of the curriculum repo's hand-maintained file. Add `--chain-registry <path>` (default: today's root lookup) so a run reads their repo's file directly, like `--registry` / `--skills-registry` already do. Agreed in the same exchange: the pilot's skill-, misconception- and external-prereq registry copies are deleted (the author's folder, the author's act) and runs point the two flags at their main.

**Facts to keep in view (re-derived 2026-10-04):** the chain is the FIRST path segment (`chainFolderOf`), so catalogue folders must stay FLAT; the folder ordinal is teaching order across all courses in the teacher's outline (Lane B, `comparePaths`); `course:` groups nothing.

### Y7 geometry slice — CLOSED 2026-10-04; what it left behind

Built, pushed, CI green, both functions redeployed (bundles hash-verified):
T1+T2+T6 `f2ff039`, T4 `4df546a`, T7b `3df5024`, T3 board half `9620c2f`,
T5 `9dd5788`, T7 `02672ee`, T8, T8b (their PR #28). Importer move-only /
unchanged writes `4fe728d`. The author's answers to the close-out queue:

- **Graded transformations — ruled (B): filed with a trigger**, entry below.
- **The real import over the renamed pilot folder** — RUN by the author
  2026-10-04: `path only 4`, nothing else written; read back live (all four
  at 801-, published, no draft, `updated_at` unchanged since 2026-09-28).
- **Shell JS budget at the stop line** — added to the size ladder entry below
  ("The student shell's size ladder").
- **`--chain-registry`** — its own entry above stands; trigger fired.
- ✅ **EXPLAINED + FIXED 2026-11-27 — the one-off test aborts (2026-10-04).**
  The grading-worker SIGABRT was the third and fourth sightings' cause too
  (graph-kit and schema, 2026-11-27, about 1 full `pnpm -r test` run in 30):
  vitest 1.6 ran tests in worker THREADS, and when it stopped a worker that
  was still importing a CommonJS module, Node 24's native
  `node::cjs_lexer::Parse` hit `FATAL ERROR: v8::ToLocalChecked Empty
  MaybeLocal` and aborted the process (caught with `--report-on-fatalerror`;
  it fired after the package's tests had all passed, i.e. during teardown).
  Fix: vitest 5.1.2 with `pool: 'forks'` stated in every package's config —
  child processes never reach that code. The app's 2026-10-04 "unhandled
  error" was most likely `MathfieldElement is not a constructor` from
  `StudentViewer.test.tsx`: unit tests resolve mathlive's SERVER build (its
  `node` export condition, on vitest 1.6 too), so the fixture's
  transform-curve graphs' fire-and-forget field load threw after the test
  passed. Vitest 5 caught it in about half the runs; that test now stubs
  `MathfieldElement` and asserts the stub. To see a crash's message, run
  with `NODE_OPTIONS=--report-on-fatalerror`.

### ✅ BUILT 2026-10-04 — Graded stimuli: drawables shown BESIDE a graded graph's answer (Y7 D9)

**As built** (the author's ten rulings of 2026-10-04, "yes to all"; grammar confirmed by the curriculum side, C-49):

- **Field:** `stimulus: Drawable[]` + optional `stimulusAlt` on the `interactive_graph` BLOCK, one draw path for all seven graded interactions. A `display` graph keeps `interaction.drawables`.
- **Students receive it:** not in the sanitize strip list. `SANITIZER_REV` did not move.
- **One function, two surfaces:** `stimulusDrawables` / `questionDrawables` (`graph-kit/static-svg/graph-svg.ts`) feed the live board and the print twin. Uncoloured shapes default to SLATE (blue is the student's ink).
- **Board:** `drawStaticDrawables` was extracted from `createDisplayBoard`; both graded boards call it before creating handles.
- **Importer:** `show:` lines in a ```graph fence try today's grammar first and fall back to the figure grammar over all the lines (names, marks). A bad line is skipped, reported, and rides the figure channel (batch skips the file). `expression` and `cuboid` are refused beside an answer. `alt:` is a new optional line.
- **Editor:** a "Shown with the question" list on every graded graph; the author board and the preview draw it.
- **Not built, by ruling:** letters on the image points after the check (trigger below); a check that the stimulus gives the answer away.
- **P10 corrections:** vertical lines already imported (`show: line x = 2 dashed` stores a `vertical` curve), so nothing was needed there; and `mistake:` on a points answer already matched as a set with a `:: mis.*` binding (C-49's requirement d), now pinned by a grading test beside a stimulus.
- **Capability facts unchanged** (no new fence), so no pin bump. The catalogue prompt was regenerated: refresh its pointer stamp on the boundary page.
- **Guards:** `viewer/tests/components/interactive-graph-stimulus.test.tsx` (five mutations, all red), `app/e2e/student/graph-stimulus.e2e.ts` (the live board; red with the draw call removed), `graph-kit/tests/stimulus-drawables.test.ts`, `app/src/__tests__/graphStimulus.test.ts`.

- ✅ **LIVE 2026-10-10 — An arrowhead on a segment** (a translation vector; curriculum C-49, nice to have; the arrowhead D4 deferred). ⏩ **TRIGGER FIRED 2026-10-08 (C-102: 714 transformations is being drafted) and the author ruled BUILD IT BEFORE THE DRAFTS COME BACK.** Next: a DESIGN PASS (joint: the line syntax is curriculum-facing; B-132 told them a proposal is coming, so hold vector items or use the text + plain segment fallback). Re-derived 2026-10-08, the starting facts:
  - **Schema:** `SegmentDrawable` (`packages/schema/src/graph-primitives.ts:260`) has from/to, optional `endpoints` (dots, absent = none), `style` dashed, colour. A new field, for example `arrow`, needs BOTH Edge Function bundles (they embed zod), so redeploy get-activity + check-activity (learning `importer-output-passes-through-serialize`).
  - **Grammar:** the figure fence `segment A B dashed` (`packages/app/src/lib/figureFence.ts:325`). The likely syntax is a flag word beside `dashed`, with the head at the SECOND point. `show:` lines beside a graded answer use the same grammar.
  - **Two renderers** (learning `two-renderers-per-drawable-kind`): the static SVG `renderSegment` (`graph-kit/src/static-svg/graph-svg.ts:582`) can reuse `arrowAt` (`:298`); the board `case 'segment'` (`graph-kit/src/board.ts:2082`) can reuse the ray arrow path (`drawArrow`).
  - **Decisions to surface:** the syntax word; head at one end only, or both; endpoint dots on an arrowed segment; the editor (a toggle, or round-trip only); the prompt regen (`pnpm prompt:catalogue` + the Notion pointer stamp); whether `docs/capability-facts.json` moves (if it does, the pin-bump PR on their side).
  - **RULED by the author 2026-10-09 (design pass, no code yet):** 0A correct the prompt's false "built-in hints on by default" line (both prompts; regen + stamp; the editor's no-op auto-feedback toggle filed for the built-in slice, not removed). 1A flag word `arrow` beside `dashed`. 2A head at the SECOND point only. 3A no endpoint dots on an arrowed segment, either renderer. 4A `SegmentDrawable.arrow: boolean` optional (singular, unlike ray/curve `arrows`). 5A filled-triangle head in `figure-marks.ts`, tip exactly on the point, shaft stops at the head's base, both renderers. 6A both grammars read `arrow`, AND fix the coordinate-form `show: segment (a,b) (c,d) dashed` drop (proven 2026-10-08: `parseShowDrawable`'s segment branch discards style, no warning); figure-source round-trips it. 7A an `arrow` checkbox on the editor's segment row. 8A no vector labels/column notation (use `text`; filed with trigger "a draft is capped by column notation"). **9B — ALSO a GRADED vector: students draw one.** Its own decisions (V1–V7) are surfaced; `plot_segment` cannot carry it (its wire canonicalises point order, so direction is lost), and a new graph interaction is a new capability row (precedent: `draggable_curve`), so `docs/capability-facts.json` WILL move → the B14 pin-bump PR. 10A screen and print agree on "no dots unless authored" for plain segments — COUNT the affected live activities first; a non-zero list goes to the author before changing anything (two-renderer disagreement: `graph-svg.ts:462` defaults closed dots on a plane, `board.ts:2091` draws none).
  - **9B's own decisions RULED 2026-10-09 ("yes to all unless the curriculum side has pushback"):** V1A a NEW interaction `plot_vector` (two handles, tail then head, live arrow; no shape chooser, no dot styles). V2A two answer forms per item: FIXED `answer: vector (1,1) to (4,3)` (tail and head both right) and FREE `answer: vector 3, 2` (displacement, anywhere); build only the form(s) 714 needs if the curriculum side says so. V3A authored `mistake:` in the same syntax (reversed `vector (4,3) to (1,1)`, swapped components `vector 2, 3`) with `:: mis.*`; NO built-in hints (X3). V4A reuse the segment handle mechanics; the order drawn IS the answer. V5A boolean score shape. V6A same rules as every graded graph: student sheet = grid + `show:` stimulus, answer key draws the arrow, teacher review shows the student's arrow, `show:` allowed beside a vector answer. V7A one arc, TWO drops: Drop 1 display arrow (1–8, 10; both redeploys, prompt regen, stamp); Drop 2 `plot_vector` (both redeploys, capability-facts row + B14 pin-bump PR after OUR push, prompt regen). **Joint syntax sent as B-134 (2026-10-09) for agreement; no code until they answer.** **C-104 AGREED (2026-10-09, Zan confirmed via them):** syntax as proposed; build FREE vectors ONLY (`answer: vector dx, dy`; FIXED dropped, V2 narrowed); components may be negative/zero/decimal (`mistake: vector -3, -2` = reversed, `vector 2, 3` = swapped; grading tests for both); scored on displacement (head − tail) within the point tolerance; capability id `draw_vector` (their prose in the pin-bump PR); they draft now, place nothing using `arrow`/`vector` until each drop's live letter; ruling-10 count includes the pilot. Platform proposal in B-135, author to confirm: `vector 0, 0` refused at import (undrawable). **Build is UNBLOCKED.** Also proven 2026-10-09 for C-104: figure-fence coordinate segments keep `dashed` (710 02/03: importer and live activity_versions both 8/15 and 10/10) — only ````graph` `show:` coordinate segments drop it.
  - **DROP 1 BUILT 2026-10-09 (local, unpushed; deploys owed — STATE → Pending author actions).** `SegmentDrawable.arrow`; `segmentArrow()` in `figure-marks.ts` (solid face, tip ON `to`, shaft stops at the base, ≤ half the segment, scales with the unit); static `renderSegment` + board `case 'segment'` both draw it, neither draws dots on an arrowed segment; ruling 10 applied in `renderSegment` (dots only when authored) — the live count was ZERO (all 155 live segments are in plane-less figures; positive-control query) and the pilot has no `show:`/`graph:`/`answer:` segments; both grammars read `arrow`, and the coordinate `show: segment … dashed` drop is fixed; figure-source round-trips `arrow`; the editor row has an `arrow` checkbox (open/closed hidden while on) and a row TEXT edit now keeps `dashed` + `arrow` (it dropped `dashed` too — same family, found here); both prompts + the format doc teach it and carry ruling 0's correction; `docs/capability-facts.json` UNCHANGED (no pin bump); both bundles regenerated (marker: `arrow: external_exports.boolean().optional()`). Guards, each mutation-tested red: viewer `graph-figure.test.tsx` (rendered SVG: head, no dots, shaft short of tip; no default dots on a plane), graph-kit `board-segment-arrow.test.ts` (recording fake board — the first unit harness for board drawables) + `figure-marks.test.ts`, app `graphStimulus.test.ts` (incl. markdown → serialize → schema → `sanitizeActivityDocument`), `figureFence`/`figureSource`/`drawableText` tests, `DrawableListEditor.segment.test.tsx`. Seen in the dev viewer on both renderers (board stimulus + MC choice figure; tips land on the points to the pixel).
  - **DROP 2 BUILT 2026-10-09 (local; deploys + push owed — STATE).** `plot_vector` interaction (`vectors: [{dx, dy, tolerance 0.1}]`, max one); `parseVector`/`formatVector` in `formula.ts` (zero vector and brackets refused), `scoreVector` (displacement, drawn order, never sorted), vector mistake matcher; server grading + `selectGraphMistake`; sanitize strips `interaction.vectors` (SANITIZER_REV `3-14401abc` → `3-1fa22562`, leak fixture carries it); the student board draws a live arrow from figure-marks' `segmentArrow` (`vectorBetweenHandles`), the author board the same; the answer key prints one placement (centred, tail on the grid); importer `answer: vector dx, dy` and it REFUSES a non-vector `mistake:` on a vector question (it could never fire); editor: "Draw a vector" in the picker, drag or type `vector dx, dy`, vector mistake validation; capability row `draw_vector` (facts file CHANGED → pin bump); prompts + doc teach it. Guards mutation-tested red: leak strip, drawn-order (a sorted scorer), importer mistake validation; plus `vector.test.ts`, the grading-section free-vector block, the import → serialize → sanitize → grade end to end and the editor round-trip. Seen in the dev viewer (live arrow follows a drag; print shows grid + stimulus only). ⚠ The new fixture instance changes the `interactive-graph` Linux print baseline (CI's print gate will fail until it is regenerated — STATE has the order).
  - **C-103 answered (B-133, 2026-10-08):** the authored `mistake:` + binding always fires; built-in classifiers never reach students (X3). Proven importer → serialize → `gradeSection`.

*The entry as filed:*

**TRIGGER: `chain.geom.transformations` is next to be drafted** (the same
trigger as the side-by-side figures entry below). Design pass may run early
(joint: the `show:`-beside-`answer:` grammar is curriculum-facing).

**Why:** D9 grades transformations as "plot the image vertices" over a SHOWN
pre-image and mirror line, and Q10 assumed a graded ```graph already accepts
`show:` drawables beside `answer:`. It does not (re-derived 2026-10-04,
P10): `parseGraphFence` drops such lines with "show lines alongside an
answer aren't drawn yet (coming with graded stimuli)"; no graded interaction
in `schema/src/blocks/interactive-graph.ts` carries drawables (only
`display`, whose comment calls a stimulus-with-answer "additive, later");
and the student viewer never mounts a display board.

**What it takes:** a stimulus drawables field on graded `interactive_graph`
(sanitize keeps it — question material); the graded boards in
`graph-question.ts` draw it (the board already draws every mark kind, T3);
the print twin draws it on the STUDENT sheet (`questionDrawables`); the
importer accepts `show:` beside `answer:` through `figureFence.ts` (ER-11;
annotation lines skip-with-warning, ER-12a, and count as figure problems);
editor rows; both bundles + both deploys. Scoring is unchanged (labels never
reach `plot_point`).

### ✅ BUILT 2026-10-10 (author: "do this", folded into their drift run) — Publish the figure grammar as data (curriculum C-107 (b))

**As built:** `prose_facts.figure_grammar` in `docs/capability-facts.json`, from figureFence.ts's own `LINE_KINDS` / `FIGURE_FALLBACK_KINDS` / `FIGURE_REFUSED_KINDS` / `FIGURE_SETTINGS` / `FIGURE_FLAGS`, guarded in capabilityFacts.test.ts (probes + flag source scan, mutation-tested). A figure-grammar change now moves the facts file → their capability-drift job → pin bump. Unpushed at 5d902a78; shape sent as B-142.

*The entry as filed:*

**What:** the curriculum side's new `check_figures.py` keeps its own copy of the ```figure grammar (line kinds + flags). Nothing machine-readable is published: `LINE_KINDS` in `packages/app/src/lib/figureFence.ts` is code-only, the flags are read per case (`flag('dashed')`, `flag('arrow')`, …), and a figure line the grammar does not own falls back to `parseShowDrawable` (so `line` / `curve` / `ray` are accepted and `expression` is refused — proven 2026-10-10, and their copy was missing all four). Their ask: generate it into `docs/capability-facts.json` as a `prose_facts` entry so a pin bump carries it (the `graded_curve_families` pattern). Cost: small, but every figure-grammar change then moves the facts file and needs a pin bump.

**Trigger:** the next change to the figure grammar (a new line kind or flag), or a drift between their copy and ours found in a dry run. Queueing it is the author's call (CLAUDE.md, "a new wish gets a trigger, not a slot").

### ✅ BUILT 2026-10-04 — Side-by-side figures for "which one?" items (curriculum C-35 wish)

**As built** (the author's eleven rulings, "yes to all", decision 6 as amended; syntax confirmed by the curriculum side in C-50 with three conditions, all met):

- **Syntax:** `figure: A` in a ```columns column: the text after the colon is the figure's `caption` (new field on `graph_figure`, at most 12 characters, authored not derived). A standalone ```figure takes `caption: A`. Rows with a figure column may have 2, 3 or 4 columns; 5+ is a figure problem; two figures in a row with the same caption (case-insensitive) is a figure problem.
- **Legibility is DERIVED, not stored:** the container publishes each column's share of the row (`ColumnShareContext`, `layoutStyles.ts`); `GraphFigure` multiplies by its own width fraction and asks `figureLabelScale` (graph-kit): above 0.4 → 1×; above 0.29 → 1.3×; else 1.75×. Marks scale with the labels (figure-marks' `unit`), and a plane-less figure is inset so enlarged labels are not clipped. At three and four per row a `plane: on` figure draws the grid and axes with NO tick labels (C-50: these items are judged by shape and by counting squares).
- **Measured in a browser:** four per row at 1280px, the smallest label is ≥ 9.5px (5.9px with the scale off).
- **Narrow screens:** a four-figure row goes 2×2 below 60rem (screen only, so print keeps four across), then one per row below 41rem (the existing rule).
- **`options: keep-order`** in the ```mc fence sets the existing `lockChoiceOrder`; choice feedback and `:: mis.*` bindings are untouched (pinned).
- **Accessible name:** "Figure A: " + alt. The prompt teaches that a choice figure's `alt:` describes what is drawn and never names the property asked about (C-50, condition 2).
- **Guards:** `viewer/tests/components/graph-figure.test.tsx` + `container.test.tsx` (six mutations, all red), `app/e2e/student/side-by-side-figures.e2e.ts` (red with the scale off), `app/src/__tests__/figureFence.test.ts`.



*The entry as filed:*

**SPLIT by the author 2026-10-03.** The SYNTAX half (a figure inside a
```columns segment, so a file-authored activity can put a figure beside its
question) was PULLED into the Y7 geometry slice as T7b. What stays here is
the NARROW-COLUMN half: 3–4 small figures per row legible at quarter width,
and choice letters A–D. **TRIGGER for that half: `chain.geom.transformations`
is next to be drafted.** Its design pass may run early (joint contract).

**What:** 2–4 small figures labelled A–D side by side, then a plain ```mc.
Their case: "which shows a reflection in the line?", where each choice is a
before/after pair. Four pairs on one grid crowd it, and the distractors'
spacing leaks the answer, which is where the reflect-vs-rotate
misconception lives. A milder case: area-volume same-perimeter pairs. No Y7
stub needs per-choice figures inside the mc itself (C-35).

**Re-derived 2026-10-03:**
- ```columns parses each `---` segment line by line (`parseBodyLines`); a
  ```figure fence cannot nest inside it (the inner ``` closes the outer). So
  the import grammar has no route today.
- Everything downstream is ready: Column.blocks is the full Block union, the
  viewer renders graph_figure in a column, each figure has its own `alt:` and
  "Not to scale" caption, and sizing (N6) shrinks it to the column.
- THE REAL COST IS LEGIBILITY. At quarter width (~160 px) the 400-unit viewBox
  scales to ~0.4: plane-on tick labels (11 units) come out ~4–5 px, figure
  labels (16) ~6 px. Small `plane: on` transformation pairs need a
  small-figure label scale (or no tick labels), not just a grammar route.
- Charts (D7) would ride the same route once the chart block exists.

**Design questions for the pass:** the syntax (a `figure:` segment marker
inside ```columns reusing figureFence.ts, versus a ```figures fence with
`---` dividers); the label scale at narrow widths; whether choice letters
are authored or derived; print at 2–4 per row. Accepted cost (theirs):
choice order can't shuffle when letters are fixed to columns.

### ✅ Lane B — activities list sorts by catalogue path — SHIPPED 2026-08-31

**Built app-only**: no migration (0038 already carried `source_path`), no
bundle, no deploy. `comparePaths` + `sortForOutline` + `groupByUnit`'s
`orderFrom` in `packages/app/src/lib/activityGrouping.ts`; four wiring changes
in `routes/Activities.tsx`. The design record is
[activities-list-surface.md](docs/design/activities-list-surface.md) D5 (now
superseded for file-backed units) and D6 (reaffirmed, mechanism made explicit),
plus [curriculum-alignment.md](docs/design/curriculum-alignment.md) R7's AS
BUILT note.

**What this entry is kept for — the process fact, which is the durable half.**
The plan sat here for five days having PASSED an eng review. An outside voice
then found **five defects in it, every one verified against running code**, and
**two changed what got built**: group order derived from row data supersedes D6
as well as D5 (ruled a fork; D6 kept, via `orderFrom`), and the plan's
comparator was neither a total order nor a path sort. A third defect — the
group header reading `rows[0]` — meant the sort could silently relabel a
mixed-course group.

**Two of the review's own claims did not survive checking**, which is the
symmetric half of the same lesson:
- Its D7 coupling was overstated. `search`/`activeTags`/`draftsOnly` are plain
  component state with no URL param or storage, so a return from the editor
  always renders the UNFILTERED outline and D7's scroll restoration never sees
  a filtered group order. D6 stands on its own.
- Its prescribed fix for the equal-compare pairs ("default sensitivity plus a
  raw-string tie-break") credited the wrong half. Default sensitivity does not
  separate `01-x.md` from `1-x.md` — numeric collation reads both segments as
  the number 1. The tie-break is load-bearing; sensitivity buys consistent case
  ordering, which is a different property and needed its own test.

**Seven guards, all mutation-tested the day they were written — and one was
VACUOUS on the first attempt.** The case-distinctness assertion stayed green
when sensitivity was reverted to `'base'`, because the raw-string tie-break
already separated `A.md` from `a.md`. Replaced with `comparePaths('a/B.md',
'A/b.md')`, which is where sensitivity is actually observable. **That is the
second guard in two weeks to be vacuous in the documented way and only mutation
caught it.**

### ✅ Editor cannot SHOW misconception bindings — BUILT 2026-11-12

Closed by the GUI sweep's item 1: ids are shown, picked, changed and removed at
all three sites (misconception-sensors.md → "GUI amendment 2026-11-12").

### ✅ The phantom `course`/`unit` change on every published activity — FIXED 2026-08-31

**Mechanism, verified live at the time and unchanged:** `publish_activity` sets
`draft_content = null`, the change preview computed `priorCourse` from
`existingRow.draftMeta`, and with the draft cleared it fell through to
`pipeline.DEFAULT_COURSE` and diffed the file against a default. So every
published activity reported a `course`/`unit` change on every run, forever.

**The fix:** the publish-truth COLUMNS are the second source —
`prior.course ?? existingRow.course ?? DEFAULT_COURSE` — with `course,unit`
added to the importer's select. The columns are still never WRITTEN by this
script (0037 R1); they are read only as the fallback for a draft that
publishing legitimately emptied. `DEFAULT_COURSE` survives for a genuinely new
row, the only case with neither source.

⚠ **It was NOT only cosmetic, and that only became clear while fixing it.** For
a file whose fence omits `course:`, the merge wrote `DEFAULT_COURSE`
("Algebra II") into the rebuilt draft, and the next publish would stamp that
into the column — a published Year 8 activity re-imported without a course line
came back as Algebra II. It stayed invisible because all four pilot files carry
an explicit `course:`. **The cosmetic report was the visible edge of a data
bug**, which is the argument for chasing preview noise rather than tolerating it.

**Guarded by three tests in `batch-import.test.mjs` §B**, all mutation-tested:
a published row whose file matches reports an EMPTY change list (the assertion
that would have caught it), a published row whose fence omits `course:` keeps
the column, and — the mirror image, pinned so the fix cannot be "simplified"
into always preferring the column — an UNPUBLISHED row still reads its draft.

### ~~The static-SVG engine's palette is light-only~~ ✅ VIEWER FIXED 2026-08-24 — the EDITOR half remains

**The blocking question is answered, by measurement.** The entry said "⚠ Verify
`var()` actually resolves in a presentation attribute in the target browsers
before committing to it." It does (Chromium, 2026-08-24):

```
stroke="var(--gk-svg-grid, rgb…)"     var set   → resolves to the variable
stroke="var(--gk-svg-missing, #cbd5e1)" var unset → falls back to #cbd5e1
```

**What shipped.** `graph-svg.ts`'s three palette constants became
`var(--gk-svg-{grid,axis,label}, <today's hex>)`. **The fallback is the exact
paper value, so a consumer that defines nothing renders byte-identically** —
which is what let the viewer opt in without touching print, the editor, or any
future caller. The viewer's `tokens.css` now declares all three as colour
ROLES (so the token guard forces every theme block to have an opinion): light =
the paper values, print = forced back to them, dark = **grid dropped to
`#1e293b`**.

**The defect that fixes:** the grid measured 12:1 on dark against axes at
3.75:1 — a reference grid shouting four times louder than the data drawn on it.
Neither number was a contrast FAILURE; only their ORDER was wrong.

**Guarded relatively, because a threshold could not have caught it.**
`dark-contrast.e2e.ts`'s graph row now asserts `contrast(grid) <
contrast(axis)` plus a `> 1.1` floor so "quieter" cannot become invisible.
Mutation-proven: revert the dark grid to the paper value → the row fails
naming the rule. Print lane re-run: 69 passed, paper unchanged.

*The rest (the editor half), moved 2026-12-04 when it closed: the editor's
static-SVG previews (GraphFigureView, MultipleChoiceView's preview and
thumbnail, ChartViewBody) set the four `--gk-svg-*` roles inline from
`packages/app/src/editor/nodeViews/svgPreviewTheme.ts`; tokens.css is not
imported. Light values equal the engine's fallbacks; browser-checked in dark
and light on /playground.*

**⚠ STILL OPEN — THE EDITOR, and it is bigger than it looks.** `tokens.css` is
imported by **StudentViewer, ActivityPrint and DevViewer only** (measured
2026-08-24). The editor's `GraphFigureView` preview and `MultipleChoiceView`
thumbnails never load the token layer at all, so they keep the paper palette in
dark mode — a teacher authoring in dark sees chrome the student does not get.

**Where to start:** decide whether the editor should import
`@activity/viewer/tokens.css` (simple, but pulls the whole viewer token layer
into the editor bundle — check the shell budget) or declare just the three
`--gk-svg-*` roles in the app's own CSS (cheaper, but forks the vocabulary and
the token guard will not see the copy). **Depends on:** nothing. Not urgent —
both student-facing surfaces are correct.

### ✅ CLOSED 2026-10-04 (Y7 T13) — Reject a degenerate axis window at the authoring surfaces (eng review 2026-08-23, ruling 6A follow-on)

**Closed by the Y7 geometry slice's T1**, quoted from `packages/schema/src/graph-primitives.ts`:
`export const AxisConfig = AxisConfigShape.refine((a) => a.xMax > a.xMin && a.yMax > a.yMin, { message: 'The axis window is empty: the maximum must be greater than the minimum on both axes.' })`.
The editor half is `useAxisWindowGuard` + `AxisWindowError` (`editor/components/axisWindow`), and the viewer names the leftover case `degenerate-axis`. The "grid louder than the data on dark" nit is a separate, still-open item.

*The entry as filed:*

**What:** A zod `refine` on `AxisConfig` (`xMax > xMin`, `yMax > yMin`) plus an
inline error in the editor's axis NumCells and a warning from the importer's
`axis:` line, so a teacher cannot publish a window the engine refuses to draw.

**Why:** `renderGraphSvg` returns `''` for a degenerate window
(`graph-svg.ts:513`). The graph-figure convergence slice makes the VIEWER show
"Figure unavailable" in that case (ruling 6A) — a net, not a fix. The schema
accepts the bad window, the editor's four NumCells do not cross-validate, and the
importer parses four numbers without ordering them.

**Pros:** one rule in the schema covers every block that carries an axis
(`interactive_graph`, `number_line`, `graph_figure`, choice graphs).
**Cons:** a SCHEMA change — both server bundles regenerate and `get-activity`
is owed a redeploy; and any document already holding a bad window would fail
to parse on the read path, so check the corpus first (`jsonb_path_exists` over
`$.** ? (@.xMin >= @.xMax)`).

**Depends on:** ride the next schema-changing slice; never stand alone.
**Where to start:** `packages/schema/src/graph-primitives.ts` (AxisConfig),
the axis NumCells in `packages/app/src/editor/components/`, and
`parseChoiceGraph` / the `axis:` branch in `markdownToTiptap.ts` (~2470).

### ~~verify-0036's behavioural matrix is a 3.5-hour-a-day flake on live~~ ✅ FIXED 2026-08-24

**Section E now ESTABLISHES its watermark instead of inheriting one** — the
idiom section G in the same file already used. Two lines, inside the
transaction the section already rolls back.

**What it was.** The roll's scope is `[analytics_rolled_boundary(), now()-5min)`.
E called `run_analytics_maintenance()` against whatever boundary the database
happened to carry. Live cron is `30 3 * * *` stamping `now()-5min`, and the
fixtures are dated `date_trunc('day', now()) - 1 day + 10h/20h/22h` — so at UTC
midnight the fixtures jumped a day forward and landed ahead of the boundary
(**passing**), and at 03:30 the cron re-stamped past them (**failing**, `got
0 / 0`) for the next 20.5 hours. Green ~15% of the day.


**Why not re-date the fixtures:** `v_d0/v_d1/v_d2` are chosen so 20:00 UTC is a
Chicago afternoon but an Auckland MORNING of the next date. That day-split IS
section D's subject and the reason the author's US/NZ timezone question has an
answer. Chasing the watermark with the instants would have destroyed it.

**Proven, not argued:**
- The live failure was REPRODUCED ON DEMAND locally by advancing the local
  watermark past the fixtures — the exact message, `expected 1 Chicago day /
  3 checks, got 0 / 0`.
- Mutation 1: remove the rewind under that advanced watermark → fails.
- Mutation 2: rewind to AFTER the fixtures (`v_d2 + 1h`) instead of before →
  fails. So the VALUE is load-bearing, not just the presence of the lines.
- **Proven on LIVE** by running section C with the watermark deliberately set
  to `now()` — the worst case — inside a rolled-back transaction: PASS E,
  PASS F, PASS G, then the designed `EXPECTED ROLLBACK`. A green live run in
  the old pass window would have proved nothing; this does.
- **Residue: none, on both databases.** Live afterwards: 0 checks, 0 rollup
  rows, 0 fabricated ledger rows, and the watermark byte-identical at
  `2026-08-23 03:25:00.100469+00`. The local simulation row was identified by
  `notes is null` and removed.

**Full suites after the fix: local 168/0, live 168/0.**

Also amended: the `v_d0/v_d1/v_d2` comment claimed the instants were "valid at
ANY runtime, year-round". That is true of the DAY KEYS and was never true of
their relationship to the watermark — two different properties, one comment,
read as promising both.

### S9 left FIVE MORE ORPHAN CLASSES — **ALL FIVE FIXED** (drift audit §9)

⚠ *Header corrected 2026-08-25: it read "FOUR FIXED, ONE OPEN" after item 5 was
fixed 2026-08-24 — the item was ticked and the tally was not. What IS still open
is the "Minor, same class" list at the foot of this entry, which nothing has ever
closed. A tally maintained separately from the items it counts will drift; the
ticks are the truth.*

The 2026-08-22 full audit swept **every** field in `packages/schema/src` (~180)
against the viewer's rendering set and the grading server. Everything below has
an editor control, an importer key, or a present-tense schema comment — and NO
student-facing consumer. **One cause for all five: the implementation lived in
`packages/renderer` / the published-page runtime and died at S9 Drop 4
(2026-08-14), while the declarations, the editor knobs and the design docs'
"✅ live" statuses survived.** The S9 claims-grep (P5) walked the renderer's
guards; it never walked the schema's comments or the editor's controls.

**Each needs a ruling — wire it (with a guard bound to rendered output) or
delete it end to end (schema + editor control + importer key + doc).** Ranked by
what reaches paper/screen as CONTENT LOSS first:

1. ~~**Choice and item figures never render**~~ — ✅ **FIXED 2026-08-22** (`b8c5fac` + `900fe51`): [choice-figures-and-nested-lists.md](docs/design/choice-figures-and-nested-lists.md) — `MultipleChoiceOption.image`/`.graph`,
   `MatchingItem.image`/`.graph`, `MatchingTarget.image`/`.graph`
   (`multiple-choice.ts:63-64`, `matching.ts:42-51`). The editor authors them
   (`MultipleChoiceView.tsx`), the importer accepts `graph: <spec>` and a
   per-choice `![alt](url)` (`markdownToTiptap.ts` ~1542), and
   `MultipleChoice.tsx`/`Matching.tsx` render only `.content`. A "which graph
   shows…" question publishes with blank choices, on screen AND on paper. No
   viewer fixture carries one, so no test could notice. **Print-affecting.**
2. ~~**Nested lists drop their children**~~ — ✅ **FIXED 2026-08-22**, same doc — `ListItem.children` (`list.ts:25`;
   also `DefinitionListItem.children`). `serialize.ts` emits them from Tiptap's
   native nesting; `BulletList.tsx`/`OrderedList.tsx` map `items[].content`
   only. Any indented sub-list a teacher types is flattened for students.
   **Print-affecting.**
3. ~~**The interactive-graph feedback knobs are inert end to end**~~ ✅
   **RESOLVED 2026-08-25** — `partialCredit` DELETED; `mistakeFeedback` +
   `builtinFeedback` WIRED in `server/grading/graphs.ts` (`selectGraphMistake`),
   which makes `graph-kit/src/mistakes.ts` production-reachable for the first
   time. The paragraph below is the 2026-08-22 finding, kept as the record of
   what was wrong; **every present-tense claim in it is now false.** One
   deliberate exception: the builtin classifier TEXT is still unwired (X3 —
   student-visible nudges need their own UX pass), so `builtinFeedback` remains
   authored-but-unread until that slice. Original finding:
   `partialCredit`, `builtinFeedback`, graph-level `mistakeFeedback`
   (`interactive-graph.ts:237-260`, all described in the present tense). The
   registry strips them for students, `server/grading/graphs.ts` reads neither,
   and `scoreGraphBlock` returns a boolean. The only readers are graph-kit's
   `runtime.ts` (the dead data-attribute contract — `attachGraphRuntime` has no
   caller outside graph-kit) and a client-side check path the viewer never
   invokes, which makes `graph-kit/src/mistakes.ts` (the classifier catalogue)
   production-unreachable. `GraphSettings.tsx` still exposes all of it.
   Contrast: BLANK-level `mistakeFeedback` IS live (`grading/blanks.ts`).
4. ~~**The student calculator no longer exists**~~ — ✅ **FIXED 2026-08-23**:
   [floating-tool-cluster.md](docs/design/floating-tool-cluster.md) (plan +
   AS-BUILT). `ActivityDocument.calculator` (`document.ts:305-347`) is read by
   `ToolCluster` in the viewer, mounted from `StudentViewer` (never from
   `ViewerContainer`, so it cannot leak into the print preview). The perf
   question this entry flagged resolved as a non-issue: summon is on CLICK, so
   a student who never opens it pays 0 bytes, and no budget row moved. The
   FEATURE SCOPE behind the wiring was ruled first — DECISIONS.md → "Calculator
   feature scope" (intersections/intercepts OUT; cross-row definitions MINIMUM
   only, shipped as T11).
5. ~~**Section checkpoints and the activity flow modes**~~ — ✅ **FIXED
   2026-08-24**: [activity-flow-modes.md](docs/design/activity-flow-modes.md)
   (plan + AS BUILT). `isCheckpoint` and `submissionMode` drive the check
   GROUPS and the server-enforced lock (migration 0040); `activityType` is a
   printed + on-screen label; `revisionMode` and `gradingMode` were DELETED
   end to end. `answerFeedback` stays declared but deliberately unread —
   `immediate` is deferred to its own slice (its entry is below), and
   `scripts/tests/flow-field-readers.test.mjs` fails if that deferral ever
   ends silently. **That guard is the one this entry asked for**, scoped to
   the flow fields by name rather than to every schema field (a whole-schema
   version would go red on `skills`, which is legitimately editor-only, and
   the fix for that is a skip list — forbidden by the data-map precedent).

### ~~TWO MORE ORPHAN FIELDS — `hasConfidenceRating` and `allowTargetReuse`~~ ✅ DELETED 2026-08-25 (`8e2a1f3`)

Found by the drift audit's §9 sweep run across **every** schema field rather
than only the new ones. Same class as the `number` override below, and the same
question: **wire it or delete it.**

**RULED 2026-08-24 (DECISIONS.md → "The last orphan classes"): DELETE, both,
end-to-end** — schema fields, editor controls, the wire's confidence slot, and
every comment citing them (P5). Execution folds into the misconception arc's
schema commit (or a small slice ahead of it) so one bundle-regen +
`get-activity` redeploy covers everything.

✅ **DONE 2026-08-25** — both deleted end to end in `8e2a1f3` (schema ×7 block
types, the editor's toggle and reuse field, `submission.ts`'s confidence slot
and `ConfidenceLevel`, serialize both directions, the importer's `confidence`
and `reuse` fence options, seeds, e2e). Deletion-pinning tests assert the keys
are STRIPPED rather than merely absent, so an old stored document still parses.
⚠ One thing the 2026-08-22 finding understated: `allowTargetReuse` was NOT
inert — the editor's MatchingView and serialize enforced one-to-one when it was
off, a promise the student surface never kept. Many-to-one is now always
allowed, everywhere.

**1. `hasConfidenceRating` — on SEVEN block types, with nothing anywhere that
renders it.** The schema describes it in the present tense ("students see a
3-point confidence selector (unsure / think_so / certain) … before checking"),
and `submission.ts`'s wire still carries a per-blank confidence. The
implementation was the RENDERER's and died at S9 Drop 4.

⚠ **The repo already half-knows this.** `printExpectations.ts:728` records that
eng review A10 (2026-08-06) deleted the `structure/section-confidence` print row
because "the viewer has no section-confidence feature — the string 'confidence'
appears nowhere in viewer source outside this file". That review removed the
print assertion and left the seven schema fields, the editor's settings control,
and the wire standing. Whichever way this goes, it should go all the way this
time.

**2. `allowTargetReuse` (matching) — inert in both directions.** The viewer's
Matching component never restricts docking a target twice, and the grader never
reads the flag (the key is `itemId → targetId`, so many-to-one already scores
correctly). So `true` enables nothing and `false` forbids nothing. Off by
default and the permissive behaviour is the safe one, which is why it has cost
nothing — but it is an authored knob that does not do what it says.

**Not orphans, checked and cleared in the same sweep:** `tickStep`, `binWidth`,
`minorTicksPerStep`, `snapToTick`, `maxFrequency`, `correctVertices`,
`minOverlap` (all consumed by graph-kit and/or the grading server — my first
pass flagged them only because the sweep's directory list omitted those
packages), and block-level `skills`, whose schema comment declares the deferral
honestly rather than implying a consumer.

### ✅ Activities list surface — search/sort/grouping — SHIPPED (closed 2026-08-31)

**All of D3–D11 is built**, verified against
[Activities.tsx](packages/app/src/routes/Activities.tsx) on 2026-08-31:
grouped-by-unit outline (D3), recent strip (D4), unit order (D5 — now
superseded by catalogue path for file-backed units, Lane B), filters hide empty
groups (D6), scroll restoration (D7, `useScrollMemory`), flat separated rows
(D8), `/`-search (D9), the a11y spec (D10), the drafts chip (D11). Design
record: [activities-list-surface.md](docs/design/activities-list-surface.md).

⚠ *This entry read "`Activities.tsx` is a flat unsorted `<ul>`" until
2026-08-31, long after the outline shipped.* It is the second stale entry found
in the same pass as wishlist #1 — both were found by ANSWERING "what is left",
not by an audit, which is worth noting given the audit ran the day before.

### ✅ DONE 2026-10-03 — Rebuild generate-capabilities.mjs against the current schema (B14)

**CLOSED:** our side `b03fe2a`; their PR #26 merged at `279a5a4` (graph v0.17.2, pin = `b03fe2a`, eighth CI step green). Ruling of record: their "D27 amendment (2026-10-03)". The standing pin-bump duty is in CLAUDE.md → Standing constraints. Follow-up below (the prose-flag regex).

<details><summary>Original entry and the design-pass record</summary>


**What:** The capability-registry generator (lives in the `curriculum/` workspace, not this repo) is two schema generations stale and FROZEN behind a schema gate (exit 3 on any graph ≥ v0.11.2, added 2026-09-09 at the curriculum side's request). Rebuild it so its derived-field output matches the post-D27 shape: no `grading.authoritative` per entry, and a fence join covering `correspond`/`table`/`seed`/`meta` (and whatever the registry holds by then).

**Why:** §9 of the authoring principles bounds what can be authored by this registry; a stale regeneration would reassert `client-advisory` — false about this platform — in the machine-readable region D25 made authoritative. Platform-owned under the regeneration rule (it derives from THIS repo's schema + importFormatRegistry).

**Context:** Boundary item B14 on the Curriculum → Platform Notion page (their freeze + verification-gap write-up); the curriculum repo's README records the exclusion. Once rebuilt, it JOINS github.com/ZanReed/curriculum under CI — the curriculum side has already agreed. Remove the B14 gate only as part of this rebuild.

**Effort:** M · **Priority:** ~~P3~~ ~~NEXT — item 1 of the BUILD ORDER (author, 2026-10-02)~~ DONE 2026-10-03; reasons at the top of this file · **Depends on:** nothing.

**DESIGN PASS 2026-10-03 — all seven items approved by the author; ASK-BACK B-30 sent, awaiting C-30. Build nothing until they answer Q1–Q4.**
1. Split: this repo generates + commits `docs/capability-facts.json` (per id: `status`, `grading.{scoring, captures_response, score_shape}`, plus prose-check facts such as graded families) under a drift test; the curriculum repo gets a Python checker that fetches it from our `main` and fails CI on any derived-field disagreement. (Their CI cannot import our TS; the old generator could not join as written.)
2. Derived fields ours, authored fields (`label`, `medium`, `affords`, `constraints`, `grading.note`) theirs; prose contradicted by a fact is FLAGGED, never failed or edited.
3. The four status flips land in ONE curriculum PR with their prose rewrite.
4. Fence join: `correspond` → `nway_correspondence` (`per_pair`, or `per_cell` if they rule it); `table` → new capability (scoring none); `seed` → `seeded_data` (scoring none, a data source like `definition`); `meta` exempt ("settings, not a capability"); `draggable_curve` = graph `transform_curve`; `graded_polynomial` = `cubic` + `quartic` families.
5. Shape gate replaces the version gate (unknown or missing derived field → fail).
6. Retire the old `~/Project folder/curriculum/generate-capabilities.mjs`, leaving a pointer.
7. Order: their answers → our facts script + committed file + drift test + one mutation (stale file goes red) → pre-merge notice with the values → their PR (checker + flips + prose) → stamps.

**C-30 (2026-10-03) accepted all four, with changes:** their CI gates against a PINNED copy of our `docs/capability-facts.json` (our commit + sha256 beside it), never our live `main`; a SCHEDULED workflow there reports drift; a pin bump that changes a derived field gets a pre-merge notice, and we may open pin-bump PRs. `per_cell` is a new score_shape (8 values); `table` is a new capability. Rulings to be recorded in their decision log (asked in B-31).
**OUR SIDE BUILT 2026-10-03:** `packages/app/src/lib/capabilityFacts.ts` (join + derivation + problems), `pnpm facts:capabilities` → `docs/capability-facts.json`, `capabilityFacts.test.ts` (11 tests; three mutations each went red once: stale file, dropped `table`, a family the schema lacks). The file agrees with their graph on all 18 already-shipped entries; it differs only in the four flips + `table`. **Next:** push → pre-merge notice (B-32) with the values → their PR (Python checker, pinned copy, scheduled drift workflow, flips, `table`, `per_cell`, their prose) → stamps → promote the pin-bump duty to CLAUDE.md once the checker is live.


</details>

### ✅ BUILT 2026-10-04 — Service worker: recover from a stale shell after a deploy (found live 2026-09-26)

**As built** (author rulings 2026-10-04). The chunk-404 reload and the stale-document reload already existed; the gap was a tab held open across a deploy that fails at NOTHING (the worker checked for a new version only at page load and answered old chunks from its cache). Hit live: an editor tab ran the previous importer and turned a valid ```graph fence into plain text.
- **Update checks while open:** every 15 minutes and each time the tab becomes visible (`scheduleUpdateChecks`).
- **No reload under someone working (author ruling):** a new build only raises the `UpdateNotice` bar ("This page has been updated… Refresh now / Later") once the page is IN USE: a key or pointer press, or simply open for more than 10 seconds (`FRESH_LOAD_MS` — reading counts). The page reloads itself only when the update lands in the first seconds of an untouched visit.
- **Guards:** `e2e/sw/update-under-open-tab.e2e.ts` serves a copy of dist, changes its `sw.js` on disk and returns to the tab (three rows; red with the checks removed, red with always-reload); unit rows in `swRegistration.test.ts`.
- **The chunk-404 path follows the same rule (author: yes, 2026-10-04):** when a lazy chunk no longer exists on the server and the page is in use, `installStaleChunkRecovery` raises the notice and does not reload; the control stays dead until the user refreshes. An untouched, freshly loaded page still reloads once.

*The entry as filed:*

**What:** After a Cloudflare deploy, a browser holding the old SW shell can request purged hashed chunks — every route click fails ("can't open anything") until a hard refresh. Add chunk-load-failure recovery: catch vite's `preloadError` / failed lazy imports, force an SW update + one guarded automatic reload (sessionStorage one-shot against loops), and a red→green row in the sw e2e lane.

**Why:** The author hit this the day the queue-UI deploy landed; a hard refresh fixed it. Every student with the app open across a deploy is exposed to the same dead-end, and students won't know the hard-refresh incantation.

**Context:** `packages/app/vite.config.ts` (VitePWA: autoUpdate, precache index.html, CacheFirst `/assets/`), registration in `main.tsx`, lane `packages/app/e2e/sw/`. A spawn-task chip for this exists in the app; this entry is the durable copy.

**Effort:** S / S · **Priority:** P2 · **Depends on:** nothing.

### ✅ DONE 2026-10-07 — `--registry` is ambiguous beside `--skills-registry` and `--glossary` (glossary DX review, 2026-09-27)

**What:** Rename `pnpm import:batch --registry` to `--misconception-registry`, keeping `--registry` as a deprecated alias that prints one warning. DONE: parseArgs, `usageText()`, the header comment and every message now say the new name; the alias works and warns once per run on stderr. The W-11 parity row now asserts both spellings and matches whole flags (a bare `includes` let `--registry` be satisfied by `--skills-registry`).

**Why:** With three input files the bare `--registry` no longer says which registry. Renaming a shipped flag was out of the DX-polish scope of the glossary review.

**Context:** `scripts/batch-import.mjs` parseArgs + `usage()`; the W-11 flag↔usage parity test will cover the alias.

**Effort:** S / S · **Priority:** P3 · **Depends on:** nothing.

## Moved out of TODOS.md 2026-12-04

Closed TODOS sections, copied word for word (same convention as "Moved out of TODOS.md 2026-11-30": each `###` heading is the original `##` heading; an italic line under it says how it closed).

### S9 left FIVE MORE ORPHAN CLASSES — **ALL FIVE FIXED** (drift audit §9)

*Closed 2026-12-05 (author rulings that day): every "Minor, same class" field and every comment claim is done — see the struck lines below; the last, rubric descriptions on the student's card, by migration 0115. (The earlier closed part is under "Moved out of TODOS.md 2026-11-30", same heading.)*

*Closed part moved to docs/HISTORY.md → "Moved out of TODOS.md 2026-11-30" (same heading). What is still open:*

**Minor, same class** (author ruled each 2026-12-05): ~~`ShortAnswerBlock.placeholder`~~
(WIRED 2026-12-05: the field shows it, through the real sanitizer; the editor
already had the control); `RubricCriterion.description` — ~~the teacher grading
surface~~ (WIRED 2026-12-05: under each label, describing its points field);
~~the student's `ReleasedFeedbackCard.tsx`~~ (WIRED 2026-12-05 by
migration 0115, author ruling "read from the rubric": `get_my_released_feedback`
returns each criterion's label and description from the GRADED version's
rubric, so old grades get them too; the card shows them beside the score).
 ~~`inlineBlankSecrets` registry key~~ (DELETED 2026-12-05 from its
3 entries — not 4 — and the type; the two tests that read it now read in-band
answers from each type's authored fixture, and registry.test.ts proves from
sanitized output that every carrier's answers are stripped).

~~**Comment claims with no code beside them**~~ (CORRECTED 2026-12-05):
`registry.ts` + `FillInBlank.tsx` now say `hint` is not stripped but is read
only from the check's feedback after a wrong answer; `document.ts` already marks
the old answerFeedback note dead; `graph-kit/src/index.ts`, schema `inline.ts`
and `DataPlotView.tsx` no longer cite published pages, the runtime sidecar or
`RUNTIME.md`.

**The guard this entry asked for now exists, PARTLY** —
`scripts/tests/flow-field-readers.test.mjs`, written with item 5. It covers the
FLOW fields, not every schema field, and the scoping is deliberate: a
whole-schema version goes red on `skills` (legitimately editor-and-catalog-only)
on day one, and the only way to keep it green is a skip list — which the
data-map precedent forbids, because the list becomes the thing people edit
instead of the code. ⚠ **So item 3 and the "Minor, same class" fields below are
still guarded by NOTHING but this list.** Extending the guard to them means
naming their scope the same way, one ruling at a time.

**Depends on:** ~~author rulings per item (wire / delete)~~ **RULED 2026-08-24**
(DECISIONS.md → "The last orphan classes"): item 3 splits —
`mistakeFeedback` + `builtinFeedback` are WIRE, implemented inside the
misconception arc (wishlist #1, one design pass covers both);
`partialCredit` is DELETE. The "Minor, same class" fields and the comment
claims still want their own small rulings.

### The `number` override is an ORPHAN FIELD — wire it or delete it (eng review D9, 2026-08-20)

*Closed 2026-12-05 (author ruling: DELETE): the field left all NINE block schemas (the entry counted eight; `table.ts` had it too) with its comments and the numbering.ts note. A live read-only check that day found no `number` key on any object in `activities.draft_content`, `activity_versions.content`, `activity_version_reads.content`, `practice_item.document` or `practice_item_revision.document` (the same path found 963 `answer` keys, so it was not vacuous). upgrade.test.ts pins that a stored block still carrying the key parses with it dropped; mutation-tested. Both server bundles regenerated. SANITIZER_REV: no hand bump (no stored or cached document carried the key).*

**What:** `number: z.number().int().positive().optional()` sits on 8 block schemas
([fill-in-blank.ts:38](packages/schema/src/blocks/fill-in-blank.ts) + 7 others) and **nothing writes it.**
Decide whether to wire it end to end or remove it.

**The evidence, all verified 2026-08-20:**
- The dead renderer honoured it — `const num = block.number ?? ctx.problemNumber;`
- **The editor's walk ignores it** — `problemNumberAt` returns a running count and never reads
  `node.attrs.number`. So the two surviving surfaces already disagreed.
- `serialize.ts` emits it in neither direction; there is no editor control and no importer key.
  **No document currently in the database can carry it.**

**The unresolved sub-question, which is the reason this is not a five-minute job:** what does a manual
number do to the questions AFTER it? The renderer relabelled one question and let the count carry on
underneath (`number: 12` on question 1 yields a sheet reading 12, 2, 3, 4 — self-contradicting). The
alternative is that it restarts the count (12, 13, 14), which is the only semantics that serves the
real use case: **continuity across the ~150-activity catalogue**, where activity 2 should carry on
from where activity 1 stopped. Deleting the field instead is a schema change with the usual
unconditional bundle regeneration.

**Depends on:** nothing. Cut from the viewer numbering slice at D5 so the slice could ship without
adopting an authoring feature nobody had asked for.

### Settle on ⌘⇧↑/↓ keyboard reorder (debounced)

*Closed 2026-12-04 (author ruling: settle on key RELEASE, not a pause timer, and on blur): BlockReorderShortcuts tags each step with `reorderMoveMetaKey`; SettleMotion's reorder plugin holds the moved block's position and settles it once as a `block-settle-move` on keyup of ↑/↓/Shift/modifier or on editor blur. Guards: settleMotion.test.ts (state side) and two snap-motion.e2e.ts rows driving a held chord with auto-repeat and a mid-hold blur; both mutation-tested (settle-per-step and no-blur each go red).*

**What:** Tag `BlockReorderShortcuts` (⌘⇧↑/↓) into the stage-6 SettleMotion flow with a
debounce, so a keyboard-moved block settles at its FINAL resting position only.

**Why:** Stage 6's settle is meta-tag opt-in (eng-review ruling T2-1, 2026-07-21), and the
keyboard reorder chord was deliberately left untagged: each keypress is a delete+insert, so
holding the chord to walk a block five slots would fire five back-to-back settles (a
strobe). Untagged is the safe v1 default — but it means keyboard-first users get no
placement confirmation while mouse users (drag) and inserters do. Parity gap.

**The design problem:** "animate only the final position" needs stopped-moving detection —
e.g. a trailing debounce (~250ms after the last reorder transaction for the same block,
apply the settle decoration), or animate on chord keyup. Neither is trivial inside a PM
plugin; that's why it was split out rather than built into stage 6.

**Depends on:** stage 6's SettleMotion extension landing first (the meta contract +
`block-settle-move` keyframe it would reuse).

**Where to start:** `packages/app/src/editor/extensions/BlockReorderShortcuts.ts` (the
chord commands) + the SettleMotion plugin's meta contract. The move keyframe
(`block-settle-move`, bounce-only, no opacity dip) already exists by then.

**Context:** surfaced by /plan-eng-review's outside-voice pass on 2026-07-21 while
reviewing the stage-6 snap-motion plan (finding 4: the reorder chord has the same
transaction signature as a drag move).

### A DELTA guard for the two Edge Function bundles (2026-08-23)

*Closed 2026-12-04 (author ruling: a committed size ledger, not an env flag or trailer): `SERVER_BUNDLE_LEDGER` + `SERVER_BUNDLE_JUMP_PCT` (15) in `scripts/perf-budgets.mjs`, checked by `scripts/lib/server-bundle-ledger.mjs` from both bundle scripts and by `scripts/tests/server-bundle-ledger.test.mjs` over the committed files; red either way past ±15% of the recorded size, naming the row to bump. Decisions taken: (1) the baseline lives in the committed ledger (the ruling, over the entry's lean toward git HEAD); (2) a deliberate jump is a spend row + baseline move in the same commit; (3) the numbers sit beside the ceilings in perf-budgets.mjs, the check fires where the bundles are written and in the script tests (CI's own step and `pnpm verify`); (4) mutation-tested with a USED MathLive import (+93%) and with a lowered baseline (+16.6%).*

**The problem, measured rather than argued.** `VIEWER_SERVER_MAX_KIB` (1500) and
`GRADING_SERVER_MAX_KIB` (4000) are ABSOLUTE ceilings, and `perf-budgets.mjs`
says plainly what they are for: *"every real leak has been enormous — the two
above were 3x and 23x the ceiling"* and *"if it jumps by a multiple, something is
importing a component."* They are order-of-magnitude tripwires, not budgets.

They still catch the two enormous incidents. **They no longer catch the smallest
of the three recorded ones.** Tested 2026-08-23 against the actual figures:

| recorded incident | viewer (964/1500) | grading (2535/4000) |
|---|---|---|
| component-tree leak (2.8 MB) | CAUGHT | CAUGHT |
| graph-binding leak (21 MB) | CAUGHT | CAUGHT |
| **MathLive via the barrel (~1 MB)** | CAUGHT | **MISSED** — 2535 + 1024 = 3559 < 4000 |

That third one is real, not hypothetical: CLAUDE.md records it happening
(*"importing scorers through the barrel put 1 MB of MathLive into the grading
Edge Function (caught by the bundle's size ceiling)"*). It was caught **because
the bundle was smaller then**. Grading has since grown legitimately into the
headroom that caught it — so the guard weakened without anyone changing it, which
is the "a budget that can only ever loosen is a fossil" concern running in the
other direction.

**DO NOT FIX THIS BY TIGHTENING THE CAP.** Grading legitimately grows when
grading gains capability; a tight absolute ceiling there creates friction for
real work and would be re-raised on its first legitimate collision, which is how
a cap becomes meaningless. The absolute ceilings are correctly calibrated for
what they do.

**The idea: a DELTA row.** Fail when a committed bundle grows more than ~15-20%
in a single commit, regardless of absolute headroom. A leak is a step change; a
legitimate feature is incremental. This catches the 1 MB class at ANY bundle
size, which is exactly the property the absolute cap loses as the bundle grows.

**What has to be decided before building it (do not skip these):**
1. **Where does the baseline live?** The committed bundle in git HEAD is the
   obvious answer and needs no new state — `git show HEAD:<bundle> | wc -c`
   against the working copy. Cheap, and it makes the check a diff property
   rather than a stored number that can rot.
2. **What about legitimate step changes?** This slice shrank both bundles 82 KiB
   at once, and a future one could add as much. The guard needs a documented
   override path, and the override must be a deliberate, explained commit — the
   same discipline the SANITIZER_REV pin uses.
3. **Does it belong in `perf-budgets.mjs` at all?** That file's two structures
   (CHUNK_LEDGER, absence rows) are both about the built SPA. A delta check over
   committed files is a different shape and may want to live with the bundle
   drift checks in `verify-local.mjs` instead.
4. **Mutation-test it.** A delta guard that has never been seen to fire is the
   vacuity class this repo keeps finding — and note the trap this slice already
   demonstrated: an unreferenced import gets tree-shaken away, so the mutation
   has to USE what it imports.

**Depends on:** nothing. **Not urgent** — the standing subpath rule in CLAUDE.md
(*"Import graph-kit SUBPATHS, never the package barrel"*) exists precisely
because of the incident this would re-catch, and it is the first line of defense.
This is the second.

### graph-kit's legacy runtime should be deleted WHOLE, not gutted (2026-08-25)

*Closed 2026-12-04 (TODOS batch 2): deleted as a unit — runtime.ts, runtime-contract.ts (every type in it turned out page-only), tests/runtime.test.ts and tests/number-line-runtime.test.ts, the barrel's re-exports, the ./runtime-contract export and its deno-check import-map entry. Both server bundles rebuilt byte-identical.*

`packages/graph-kit/src/runtime.ts` is the published-page data-attribute
runtime. **Re-verified unreachable 2026-08-25**: `attachGraphRuntime` and
`renderGraphChrome` have no callers outside graph-kit, and `runtime.ts` is not
in the package's `exports` map (only `runtime-contract` is, and only for
types). The viewer mounts widgets through `kitSurfaces.ts` instead.

The misconception arc deleted the widget's `annotateMistake`, which removed the
only in-repo WRITERS of `GraphBlockState.mistakeIndex` / `.mistakeText`. Their
READERS survive in `runtime.ts`'s feedback-render branch (authored-template
cloning + generic fallback, 4 tests in `runtime.test.ts`), plus
`chrome.mistakeTemplates` and `chrome.mistakes`/`builtinFeedback` which are now
parsed from data attributes and forwarded nowhere.

**Deliberately NOT gutted further.** That branch is coherent, well-tested code;
removing just its inputs would leave a more confusing module, not a cleaner
one, and the tests being deleted are good ones. The honest move is deleting the
legacy runtime AS A UNIT — `runtime.ts`, its contract's page-only fields, and
its tests — the same way `packages/renderer` went at S9 Drop 4. Until then, the
no-writer fields are dead fields in a dead module, which is consistent, rather
than a live declaration with no implementation.

**Depends on:** nothing. Do it whenever the legacy-runtime teardown is worth a
slice; check the `exports` map and `kitSurfaces.ts` again first, since that is
what makes the deletion safe.

### Privacy-guard content hash (after the compliance-pack rewrite)

*Closed 2026-12-04 (TODOS batch 2): privacy.version.test.ts pins a sha256 per POLICY_VERSION (append-only map) over privacy-policy.md, the rendered /privacy text and the class age statements; the md's stated version must equal POLICY_VERSION exactly (replaces toContain). The classes.test.ts tautology is deleted; the re-pin howto is the test header. Mutation-tested: one character changed in each of the three sources goes red. No policy text or version changed. **Widened 2026-12-04 (author ruling):** the teacher attestation (ONBOARDING_COPY.claimAttestation, stored under ATTESTATION_TEXT_VERSION = POLICY_VERSION) joined the hash; draft-5's pin was re-pinned in place for the wider coverage alone, no wording or version change; mutation-tested.*

**What:** Strengthen the compliance-pack guard from string-presence (`toContain`) to a
content hash over the student-facing pack files + the rendered `Privacy.tsx` text,
pinned beside `POLICY_VERSION` — so wording and version can only move together.

**Why:** The current guard asserts presence only, and the S1 audit found the
assertion-text tests are tautologies (they compare the constant to itself) — a material
wording edit without a version bump passes everywhere, which defeats
`assertion_text_version`'s entire purpose (distinguishing wording generations on the
legal record). The 2026-08-06 eng review ruled the first real POLICY_VERSION bump
(B10/B11); after that rewrite the wording is finally load-bearing enough to deserve a
real guard.

**⚠ Sequencing (the reason this is a TODO and not part of the rewrite):** land it
AFTER the D2/D3 pack rewrite — hashing the current text would pin the drift the rewrite
exists to fix. Kept out of the rewrite commit itself so the legal-wording diff stays
reviewable by the author without mechanical guard noise (eng review D23).

**Bonus in the same visit:** delete the tautology tests (`classes.test.ts:108` and
friends) the hash guard supersedes; add a one-line howto in the test for re-pinning the
hash on a deliberate wording change (the friction is the feature).

**Where to start:** the presence-only guard the privacy-version test already runs;
`packages/app/src/lib/policyVersion.ts`; `docs/compliance/*.md`.

**Context:** eng review 2026-08-06 (D23), from s1-retro audit findings 9/12.

### ✅ The verify runner drops a row that ERRORS or returns NULL — FIXED 2026-10-06

*Rest closed 2026-12-04 (TODOS batch 2, review B5): the seven legacy purge/sweep sections are marked -- @local-only (none held catalog, grant or cron rows, so none needed splitting); verify-runner.test.mjs has no exception list left. The mechanism is documented in scripts/verify-runner.mjs's header.*

*Closed part moved to docs/HISTORY.md → "Moved out of TODOS.md 2026-11-30" (same heading). What is still open:*

**`-- @local-only` (2026-11-26, review B5/E3):** placed right after `@section`, it
makes `--target live` SKIP the whole section. It is for sections that build fixtures
or run the purge; a unit test fails if a new section runs `purge_soft_deleted()`
or `run_analytics_maintenance()` without it. Seven older sections are named
exceptions until B5 moves them: verify-0029/0033/0035/0036/0045/0050/0066.

### Due dates (author, 2026-11-13)

*Closed 2026-12-04 (TODOS tidy-up): the design pass ran and was built the same day, 0087 (docs/design/due-dates.md, SHIPPED). Nothing in it was left open.*

Wanted by the author even though the HoD asked to hold the wider planning work.
**TRIGGER: group A is built (author: "group A first"). Then its own design pass,
before any code.** Things the pass must settle:
- **Where the date lives.** 0001's unused `assignments` table already carries
  `due_at`, but classes now hold activities through the class-activity rows
  (the "Added 13 Nov" list), not through `assignments`. One date per class
  per activity is the likely home. Reviving `assignments` instead is a
  decision, not a default.
- **What a student sees.** "Due Fri" on the Home row, a due-soon order, and
  overdue wording that doesn't shame.
- **What a teacher sees.** Progress columns flag late, and a "due this week"
  view.
- **Whether a due date ever locks anything.** Recommended: no, only a label.
- **How it fits the period planner** ("BUILD ORDER" → the period planner design pass: future-dated
  Today rows)
  without two scheduling models.
- **Time zones.** A due date is a date in the class's timezone (the per-teacher
  timezone ruling).

### The sprint's bar is 9 of 10 (author ruling SB-1/SB-2, 2026-10-06)

*Closed 2026-12-04 (TODOS tidy-up): built — 0049 stores the sprint keys (one nullable jsonb, fact_scope_revision.sprint, rather than a sprint_max_misses column), sync_fact_scope compares them, lib/factScope.ts accepts sprint_max_misses, and 0050/0065 read it.*

The check stays at 80%; the sprint uses 85% on its window of 10, both bars
(practice-blocks.md → "The sprint's bar"). **Trigger: the slice 2 design
pass.** The key is AGREED (C-63 / B-80): `fact_probe.sprint_max_misses`,
integer, value 1. **Before their registry PR can merge, this side teaches it:**
`lib/factScope.ts` accepts the key, and a migration adds a nullable
`fact_scope_revision.sprint_max_misses`, stored and compared by
`sync_fact_scope` (0047's pattern, its `schema` number bumped so an old
function cannot drop it silently). Then send the go-ahead letter. They hold
the PR until then; their decision-log amendment may land sooner.

### Teacher grading bound to `section_checks` (the S4 deferral's owner)

*Closed 2026-12-04 (TODOS tidy-up): every piece discharged by 0034 (docs/design/teacher-grading.md, SHIPPED): (1) check_grades keyed on a check row, (2) attempt-numbered per (student, version) with the queue showing the latest, (3) get_my_released_feedback, (4) the Responses tab (T4); the republish readback question is the G6 version-tag notice.*

**What:** Make student free-text captured by the viewer's check flow gradable by a teacher, and
readable back by the student. Four pieces: (1) how `grades` keys onto checks — a nullable
`check_id` with an exactly-one-of constraint against the existing `submission_id`, or a
checks-native grading table; (2) the **attempts-vs-latest-response decision**; (3)
`get_my_released_feedback(activity_id)`; (4) the dashboard UI binding.

**Why:** S4 records every check into `section_checks` (responses + verdicts + feedback shown),
so free-text answers are CAPTURED — but nothing can grade them and
`CheckService.fetchReleasedFeedback` honestly returns `graded:false` until this lands. The
student-facing "Recorded ✓ — your teacher will review" copy stays true only because this slice
is scheduled. It must land before any real classroom use of the viewer.

**⚠️ Why it was deliberately CUT from S4** (eng review 2026-08-01, cross-model tension T2): a
`unique(check_id, block_id)` written during S4 would have frozen the attempts-vs-latest question
BEFORE the UX that answers it. Under a formative check loop a student produces MANY
`section_checks` rows per section, each re-snapshotting their free text. Does the teacher grade
an attempt, or the latest response per block? That is a grading-UX question, and deciding it
with the UI in front of you is the whole point of the deferral. Freezing the FK first buys a
second migration.

**Second open question the deferral inherits:** released feedback is keyed by BLOCK id, but a
republish mints all-new block ids (the same premise that made S4 grade the served version).
Feedback graded against version N is unrenderable by a client viewing version N+1. The
version-pinning insight was applied to grading and not yet to readback.

**Depends on:** S4 shipping `section_checks` (migration 0020) — DONE 2026-08-01, so this is unblocked.

**⏸ Deliberately parked (author, 2026-08-01): NOT pressing, because there are no
teachers using the system yet.** That is the whole reason it can wait — the
captured free text is accumulating safely in `section_checks.responses` and
nothing is being lost. What changes the urgency is the first real teacher: at
that moment "Recorded ✓ — your teacher will review" becomes a promise the
product cannot keep, and this slice is what keeps it.

**⚠ S9 amendment (2026-08-12, eng review OV-5/OV-6):** the S9 cutover plan
([s9-cutover.md](docs/design/s9-cutover.md) D-6) RETIRES the Phase 2.6 surface this
entry would have re-pointed: the Submissions dashboard route is deleted, `grades`
rows are wiped with the anonymous-wire test data, and `get-feedback` is deleted —
**and was discovered to have NEVER worked** (every success return passed its
arguments to `jsonResponse` swapped, so the body served was the literal `200`;
released feedback never reached a published page). Consequence for pickup: this
slice rebuilds against `section_checks` with NO working reference implementation —
do not port `get-feedback`'s "behavior"; there is none. The Phase 2.6 rubric UI
components remain in git history for salvage.

**Where to start:** `supabase/migrations/0010_grades.sql` (the `submission_id`-keyed table +
`can_grade_submission` helper + the dual-path RLS precedent already written for the assignment
world), and the Phase 2.6 teacher grading UI (side-by-side + Needs-grading filter) that will be
re-pointed.

**Context:** surfaced by /plan-eng-review 2026-08-01 (S4 review, outside-voice findings 5+6 →
ruled tension T2, TODO ask 1). Full rulings: the S4 section of
`~/.gstack/projects/ZanReed-activity-platform/user-main-design-20260728-components-as-data.md`.

### Shipped lines from "BUILD ORDER — ruled by the author 2026-10-02", "Curriculum overhaul feature wishes, D64–D68" and "Mixed practice: three items filed by its eng review"

*Moved 2026-12-04 (TODOS tidy-up), word for word; each design doc's banner says SHIPPED. Both headings and every open line stay in TODOS.*

**D67 tracker (item 3):**

3. **D67 student unit tracker.** Rows keyed by skill and grouped by `activities.unit`. DESIGN PASS WRITTEN 2026-11-01 ([student-unit-tracker.md](docs/design/student-unit-tracker.md), UT-1…UT-12, ALL RULED 2026-11-01, C-172 agreed; BUILD NEXT). Re-derived: the label mirror already exists (`skill_label`, 0068) and D66 selection is live (0070); new work is the private wording table, one derived read, and the page. Tier letters derive from the stored D66 tags. Statuses: taught (0066 pool), passed (D65), struggling (0066, mixed tries only). TRIGGER: D65 live — FIRED 2026-10-30; NEXT design pass. On-screen words RULED: Not started · Learning · Keep practising · Passed (UT-4).

**Period planner:**

   **NEXT, author 2026-11-09, from the walkthrough: one design pass for the teacher's period planner, ahead of form grading.** What "Use today" gives a teacher is thin. Wanted: a summary or presenting view of the period, time estimates per activity and in total, somewhere to see the hook while presenting, and planning days ahead (the table already allows future dates). Per-activity time becomes an attribute the curriculum side supplies when activities are built (a letter in the pass). Rulings before code. ✅ **BUILT 2026-11-14 (steps 1–6; see the doc's As built).** **RULED 2026-11-13 (author: "Yes to all"): [period-planner.md](docs/design/period-planner.md), PP-1 to PP-12. Build next, in its seven steps (0088 first, applied live before any UI push); the `minutes:` letter goes after step 1, before step 2 is pushed. The teacher timezone control (filed below) is pulled into it as PP-11.**

**Form grading (D60), from the 2026-11-05 NEXT paragraph:**

**(1) RULED 2026-11-14 (author: "Yes to all FG items"): [form-grading.md](docs/design/form-grading.md), FG-1 to FG-14. Build next, in its six steps; both deploys (`deploy:check`, `deploy:get-activity`) land and are hash-verified before any `form` content is pushed. B-251 sent; C-192 answered; the author ruled its amendments A1–A5 2026-11-14 (doc → "Amendments from C-192"); B-252 sent. Their §7 rewrite letter is owed as C-193; the build does not wait on it.**

**Review period, from the same paragraph:**

**Review period RULED 2026-11-17 (author: "Yes to all", RV-0..RV-14): [review-period.md](docs/design/review-period.md). Build next: RV-0 importer acceptance first (also clears curriculum #98/#99), then §5's slices; the mirror migration is applied live before any UI push.**

**Gradebook export (in "Mixed practice: three items filed by its eng review"):**

- **Gradebook export (ER-8). TRIGGER FIRED; RULED 2026-11-20**
  ([gradebook-export.md](docs/design/gradebook-export.md), GB-1..GB-13). The
  old line here, "no grades export exists", was wrong from 2026-11-13: E-1's
  class progress CSV existed, without hand grades, DoL or practice scores. The
  ruled design extends that file with all three.

## Archived from STATE 2026-12-04 — closed items under "Pending author actions"

Moved word for word to make room under STATE's word ceiling; each was closed with nothing owed.

**GUI rule (2026-11-12): all three gaps LIVE** (video, seeded variables, DoL; pushed, CI green). [TODOS](TODOS.md) → GUI gaps.

**D67 tracker LIVE 2026-11-02**. **D77 optional DoL explanation:** 0075 + 0076 live + pushed (9a3957f6); stamps refreshed. **801 DoLs LIVE** (v9, v7×3). **0077 repeat LIVE** (verify 391/0).

**D4 — 0112 LIVE 2026-11-30** (log → D4): each served practice question stored once (`practice_item_revision`). Applied (backfill pre-check 0), check-activity deployed and hash-verified, flags unchanged, verify-0112/0066/0072/0077/0091 green live. Nothing owed.

**Redeployed 2026-11-30 on Supabase CLI 3.4** (`pnpm deploy:check`, `pnpm deploy:get-activity`, now `--use-api --yes`): both bundles byte-identical to `main` (the drift audit's comment-only source-map change), `verify_jwt` flags unchanged.

**Review C10 CLOSED 2026-12-01**, pushed ([doc](docs/design/c10-shared-ui-pieces.md); HISTORY → "Archived from STATE 2026-12-01 — review C10"). Classes cap 18.8 by ruling.

**Review C9 CLOSED 2026-12-01, pushed, CI green** ([doc](docs/design/c9-importer-fence-table.md) → As built); nothing to deploy.

**Review of fixes LIVE 2026-12-04, pushed** ([report](docs/reviews/2026-12-01-review-of-fixes.md): nine fixes; F9 and six nits stay as findings there). verify-cron-jobs green live (6/6); both functions redeployed, hash-verified, flags unchanged. Nothing owed.

### Retire the `submissions` table (the last 0029 survivor)

*Closed 2026-12-04 (TODOS batch 3, B2): migration 0114 (applied live and verified 2026-12-04). Trigger confirmed read-only on live first: 0034 applied, the purge cron (jobid 1) succeeded on all 109 runs since 2026-08-17, submissions = 0 rows. 0114 restates purge_soft_deleted from 0112 without step 2, drops the dead view activity_aggregate_stats (its only source was submissions) and the table with its policies, indexes, FKs and CHECK. P5: verify-0029/-0013-0014/-0109 rows flipped to assert it is gone, verify-0105's floor 87 → 84, three seeds, the migrations README, data-map draft-82, retention-policy draft-39, the drift-audit skill and the TODOS assignments entry updated.*

**What:** A housekeeping migration dropping `submissions` (and its 0005/0007 attempt machinery),
removing purge_soft_deleted's step 2, and running the P5 citation audit over everything that
names the table.

**Why:** 0029 kept `submissions` + `grades` empty "for the parked teacher-grading slice to
re-decide." That slice re-decided 2026-08-15: grading is checks-native, `grades` +
`can_grade_submission` die in 0034 — which leaves `submissions` with NO future consumer: an
empty table with live RLS whose only remaining reader is the purge function.

**Why NOT bundled into 0034 (author-ruled 2026-08-15):** dropping it means rewriting
`purge_soft_deleted` a third time — blast radius on the nightly cron — and it sits nowhere on
the grading slice's path. The purge function deserves its own careful commit.

**Trigger:** 0034 applied live + one green nightly purge run after it (proving nothing re-keyed
onto submissions).

**Where to start:** 0029's header (what deliberately survived and why), 0022+0029 for the purge
function's history, `scripts/verify-*` for every row that asserts the table exists. Remember the
0009 discipline: the FK-covering indexes die with it.

**Context:** teacher-grading eng review 2026-08-15 (G1 scoping + TODO ruling); 0029's D-6 note.

## Closed in TODOS 2026-12-05

**Closed by drift-audit §10** (`.claude/skills/drift-audit/SKILL.md`), on the author's yes of 2026-12-05. A Fable review found the mtime check proposed below could not clear anything (the artifacts also depend on deletions, the skills registry, live publish state and importer code), so §10 regenerates and diffs instead. Moved word for word:

### The drift audit has no section for GENERATED AUTHOR-REFRESHED artifacts (2026-08-30) — CLOSED 2026-12-05

**Found by the audit auditing itself (§0).** Four committed artifacts are
generated, author-refreshed, and deliberately never CI-gated:

- `docs/misconception-manifest.md`
- `docs/skill-coverage-manifest.md` · `docs/skill-coverage.json`
- `docs/catalogue-authoring-prompt.md`

**No checklist section covers any of them**, and §0's own lesson has a mirror
worth writing down: a section whose target was deleted reports "clean" forever —
and **an artifact with no section is never audited at all.**

The exposure is real and structural, not hypothetical. The catalogue lives
OUTSIDE this repo, so CI cannot regenerate these and no drift check against them
could ever pass — that is ruled and correct. The consequence is that they can go
stale against a catalogue that has moved, and nothing anywhere would say so.

**Proposed §10, cheap:** for each generated artifact, confirm it was regenerated
after the last catalogue change — compare the newest `.md` mtime in the
catalogue folder against the artifact's, exactly the staleness guard the
curriculum side built on their own side for the same reason.

⚠ **`catalogue-authoring-prompt.md` is the exception and does NOT need it** — it
is generated from code in THIS repo and is already guarded by
`catalogueAuthoringPrompt.test.ts`, which fails the build on drift. Naming it
here so a future session does not add a redundant check for it.

**Structural, so it was not applied unilaterally.** It changes the audit
checklist, and that file's own history says a checklist edited carelessly is
worse than one left alone.

**Shipped 2026-12-05 (option (b)):** the container wrapper (top-level and nested) and the crash fallback carry `data-block-wrapper`; only component roots carry `data-block-type` (Video's roots gained it); the print break-inside list, the figures override and the video hide rules target the wrapper; the print gate gained a `BLOCK_WRAPPER` target and dropped its try-every-candidate workaround and `LAZY_ROOTS`; `tests/components/block-attributes.test.tsx` pins one of each per block in rendered output.

### `data-block-type` is emitted TWICE per block, and it keeps costing time (2026-08-20) — RULED (b) 2026-12-05, not yet built — CLOSED 2026-12-05

**Ruled 2026-12-05: option (b)** (the author chose the long-term fix over (c)): the container wrapper gets its own `data-block-wrapper`, and every selector is narrowed to mean one element on purpose. Wide but shallow: the print gate, the a11y lane and component tests select on this attribute.

**What:** the container's wrapper ([ViewerContainer.tsx:456](packages/viewer/src/container/ViewerContainer.tsx))
and most block components' own roots BOTH carry `data-block-type`. `[data-block-type="X"]` therefore
matches two nested elements, and "the block" is ambiguous in every selector built on it.

**Why record it rather than tolerate it:** it cost time four separate times in one session. The print
harness already carries a paragraph explaining that BLOCK_ROOT is ambiguous "by construction" and
tries every candidate; a live browser check for a nested-gutter leak matched the wrapper and briefly
looked like a real bug; and the new `numbering/prints` rule failed on its first run purely because
variant scoping targets the component root (which carries `data-variant`) while the number lives on
the wrapper. Each was resolved in minutes — which is the point. It is a recurring tax, not a one-off.

**Options:** (a) drop the attribute from component roots and let the wrapper own it — smallest
change, but touches every component and the many selectors assuming the inner one; (b) give the
wrapper a distinct `data-block-wrapper` and narrow existing selectors deliberately; (c) leave it and
keep paying, which is defensible since the harness already compensates and nothing is broken.

**Depends on:** nothing, but it wants a quiet slice — the print gate, the a11y lane and several
component tests all select on this attribute, so the blast radius is wide even though the change is
shallow.

**Shipped 2026-12-05:** `lib/uploadImage.ts` sends its one POST as XMLHttpRequest instead of fetch, with an optional `onProgress`; all four upload surfaces show a native `<progress>` (`editor/components/UploadProgress.tsx`). **The TUS warning below was stale:** it assumed supabase-js's `upload()`, which the app stopped using on 2026-08-18 (shell-slim R2). The request is a plain multipart POST built by hand, and `xhr.upload` reports progress for that same request, so no TUS, no resumable endpoint and no new bucket policy were needed. The integration lane's new row proves it against the real local stack: progress arrives, the cross-origin preflight passes, and a second POST to an existing key is refused with `x-upsert: false` and with `x-upsert: true`, leaving the first bytes in place.

### Upload progress indicator (blocked on a policy-design amendment) — CLOSED 2026-12-05

**What:** A progress bar during image upload in the editor popovers (ImageEditPopover,
DefinitionEditPopover).

**Why:** Visible-state UX for large images (repo UX priority: visible state indicators). The
10MB cap keeps uploads short on school networks, so this is polish, not pain.

**⚠️ The trap this entry exists to disarm:** this is NOT a UI-only task. supabase-js's standard
`upload()` has no progress callback; progress requires the TUS resumable protocol, and TUS needs
UPDATE (and possibly SELECT) policies on `activity-images` that 0019 deliberately omits — the
absence of an UPDATE policy is what makes objects overwrite-proof today (DECISIONS.md →
"Direct-to-Storage image upload"). Whoever picks this up is amending the bucket's security
posture first and adding a progress bar second.

**Context:** surfaced by /plan-eng-review 2026-07-31 (outside-voice finding 7, TODO ask 2).

## Closed in TODOS 2026-12-07

**Closed by T10 option A** (author's "Yes, build A", 2026-12-07; commit "graph-kit: the graphing calculator opens shorter on a short screen (T10)"). The graphing panel's default height is now `clamp(20rem, 55vh, 26rem)`: measured in Chromium at a Chromebook's 1366×650 viewport it opens at 357.5px (55% of the screen) instead of 416px (64%); at 1366×500 it stops at the 20rem floor (320px); at 1280×800 it is still 416px. Width stays 30rem; a size dragged this session is inline style and still wins; the ≤480px bottom sheet is untouched. The `@container gkcal (max-width: 23rem)` rule named below was KEPT: it is reachable after all, because the sheet sets `min-width: 0` and spans the viewport, so a 360px phone's panel is 22.5rem. Proven by `e2e/calculator-tool.e2e.ts` → "the default height on a short screen (T10)" (mutation-tested: red at the fixed 26rem, and red on the remount row without the remembered-height restore). Found while proving it, not fixed: MathLive's keyboard fills the panel at any height and its bottom row overhangs the panel's edge by 2px of a 42px key (the same at the old 26rem). Moved word for word:

### Measure the calculator's default size against a real viewport (2026-08-23) — CLOSED 2026-12-07

The successor to a ruling that was wrong. The design review measured "two open
panels occlude 68% of a Chromebook viewport" and concluded only one tool may be
open at a time. **The 68% is the calculator ALONE** (640 − 206 = 434 ≈ its own
418px + margin) — closing a second panel recovers nothing. The lever is SIZE,
not count.

The kit declares 30rem × 26rem for graphing (min 24rem × 20rem). On a 640px
viewport that is roughly two thirds of the screen. Worth knowing: the kit
already carries `@container gkcal (max-width: 23rem)` (`calculator.ts:944`)
which **can never fire** while `min-width: 24rem` stands — compaction machinery
that exists and is unreachable.

**Depends on:** nothing any more — ✅ **UNBLOCKED 2026-08-23**, the calculator
slice landed, so there is a real student surface to measure against. (Guessing
before it existed is what produced the wrong ruling.) Note the sheet work
already handled the <480px case; what is left is the DESKTOP default height on
a short laptop viewport.

**Closed by the author's ruling C** ("Yes, close as C", 2026-12-07). CLOSED 2026-12-07, author ruled C: no per-question import syntax; activity-wide `work:` (meta) and the editor's per-question setting cover it. Reopen trigger below. (Kept in TODOS as "Per-question writing room in an imported file", with the trigger: a catalogue activity needs one question to have different writing room from the rest.) Moved word for word:

### ✅ RENDER DONE 2026-08-21 — the two dead print fields now reach paper; the IMPORT SYNTAX is what remains

**✅ The render half shipped.** `blockStyle` emits `--print-work-space` on the block wrapper, and
`ViewerContainer` emits `data-grid-lines="true"` on a row whose tri-state resolves on. Four e2e specs
run green in a real browser (per-problem override with its non-vacuity pair, ruled `on`, ruled
`inherit`, and the unruled negative). **No print baselines moved** — verified rather than assumed: no
fixture authors either field, so both features are inert on every baseline.

**⏭ WHAT REMAINS: the import syntax, and it has an open design fork.** `work:` is a clean fence key
for ```mc / ```match / ```order — but **`fill_in_blank` has no fence.** It is produced by a `{{…}}`
inside a paragraph, so there is nowhere to hang a key, and it is the most common numbered problem on
a worksheet. Shipping `work:` on three of the four types would give the format a confusing contract
("works everywhere except the one you use most"). Candidate shapes, none chosen:
(a) a trailing `work: 4` line that attaches to the PREVIOUS block — a new grammar concept the format
does not have; (b) an inline suffix in the blank spec — wrong scope, since workSpace is a block
property and a paragraph can hold several blanks; (c) leave fill_in_blank to the activity-level ⚙
default and document the asymmetry. **Decide before building.**

~~The ```columns `ruled` option is independent and has no fork — it can ship on its own.~~ SHIPPED: `options: ruled|unruled` (fenceGrammar.ts, fences/columns.ts, importer tests; markdown-import-format.md).

**⚠ AND A NAMING TRAP WORTH READING BEFORE PROMISING THIS TO ANYONE: `gridLines` is not ruled
writing lines.** It draws a BOX with dividers between cells — "boxed regions to write in or cut out
on paper", in the retired renderer's own words. Notebook-style horizontal lines to write ON do not
exist anywhere in this codebase. If that is what someone asked for, it is a separate (small) print
treatment — most likely a repeating gradient over the reserved work space — and it needs its own
authored option, which means a schema change and the usual bundle regeneration.

**The evidence, all verified 2026-08-21 by reading the render path:**
- **`workSpace` per block** — declared on `fill-in-blank.ts:43`, `ordering.ts:44`, `matching.ts:77`
  and `multiple-choice.ts`. The print CSS at
  [viewer.css:1234](packages/viewer/src/styles/viewer.css) *says* "A single problem can override the
  work space with its own value; that is ordinary custom-property inheritance, not a special case."
  **Nothing in `blocks/` or `registry/` ever sets `--print-work-space` on a block.** The comment
  describes behaviour that does not exist (policy P11 — a comment asserting coverage is a claim).
  What DOES render: the activity-level `print.workSpace` default, and `Column.minHeight`.
- **`gridLines` per row** — `Row.gridLines` (layout.ts:64), read by the editor Toolbar and
  round-tripped by serialize. `ViewerContainer.tsx:346` emits `data-row-id`, `data-column-count` and
  a grid style **and no grid-lines attribute**; no CSS anywhere resolves it. The importer hardcodes
  `'inherit'` at four sites, so nothing could set it anyway.

**Why this keeps happening — the generalisable part.** Both implementations were the renderer's, and
died with `packages/renderer` at S9 Drop 4. The schema field and the editor control survived, so the
contract still reads as honoured. This is the **third** instance this month: `numbered` (fixed by the
viewer-numbering slice), `LABELED_BLOCK_TYPES`, and now these two. **When a package is deleted, its
surviving DECLARATIONS need a consumer audit** — and the guard must bind to OUTPUT, because a guard
comparing two declarations outlives the implementation.

**What it needs (why it is a slice, not a task):**
1. Viewer: set `--print-work-space` on the block wrapper when a block authors `workSpace` — the same
   shared wrapper the numbering slice used, so it is declared once rather than per type.
2. Viewer: emit a row grid-lines attribute + print CSS resolving `'inherit'` against
   `meta.print.gridLines`, `'on'`/`'off'` overriding.
3. `printExpectations` rows bound to computed style for both. Note `structure/reserved-work-space`
   already EXISTS as a bare `{id, rule}` with no `expect` — it is a rule with no test, which is how
   this stayed invisible.
4. **Print baselines will move** — a Linux regeneration author station (the V7 precedent).
5. THEN the import syntax (a `work:` key on the problem fences, ~~a `ruled` option on ```columns~~ (shipped)).

**Do not ship the import syntax first.** A fence key feeding a field nothing renders is exactly the
trap this entry documents.

**Cost note:** no schema change (both fields exist), so **no bundle regeneration and no Edge Function
deploy** — sanitize is a strip-list, not an allowlist, so both fields already survive to the student
surface untouched. It ships via Pages like any SPA change.

**Depends on:** nothing. Surfaced while scoping the print-gap feedback (2026-08-21); the import-syntax
half was the original ask and is blocked on steps 1–3.

**Closed by option A, page break only** (author's "Yes, queue A", 2026-12-07; commit "schema+viewer+editor: a section can start on a new printed page"). `Section.pageBreak` (optional, no default) prints as `break-before: page`; the heading tag reads `{pagebreak}` alone or comma-joined with `{checkpoint}` / `{checkpoint dol}` in either order; the editor's section break has "Start on a new page". Found while proving it on paper: print made every sheet a ONE-column multicol container (`column-count: var(--print-columns, 1)`, with `print.columns` defaulting to 1), and Chromium breaks no page inside one, so the break never reached paper. One column now sets no column count at all. Per-instance keep-together was NOT built; it stays in TODOS as a wish with a trigger. Both server bundles moved: `get-activity` and `check-activity` deploy, hash-verified, BEFORE the push. Moved word for word:

### Page breaks and keep-together (author feedback #2, 2026-08-21)

**What:** No import syntax and no per-instance control to force a page break or
hold a block together. You cannot put the exit ticket / DoL on its own printed
page, or stop a worked example splitting across a fold. `{checkpoint}` is a
SECTION break, not a page break.

**Already investigated (2026-08-21) so the next session does not re-derive it:**
- `Section` is `{ id, title, isCheckpoint, rows }` (`schema/src/document.ts:35`).
  **`pageBreak: boolean` is a natural sibling to `isCheckpoint`.**
- `.viewer-section` already carries an explicit `break-before: auto` with the
  comment *"explicit: flow naturally, never force a page"* (`viewer.css`) — the
  one line to flip.
- The import syntax extends an EXISTING parser feature: the `{checkpoint}`
  heading tag becomes `## Title {checkpoint, pagebreak}`.
- **Keep-together is mostly already there** — `break-inside: avoid` is declared
  per block type on the registry's PrintSpec and asserted by
  `printExpectations`'s `spec/break-inside` row. What is missing is a
  per-INSTANCE override, which may not be wanted at all.

**Cost:** a schema change, so **both server bundles regenerate and a
`get-activity` redeploy is owed** — and note the subtle one: zod `.object()`
STRIPS unknown keys, so a published document carrying `pageBreak` would LOSE it
on the read path until the new function is live. That is the migration-before-
deploy rule wearing a different hat.

**Also needs:** a `structure/page-break` roster entry + e2e (the roster
cross-check refuses a declared id with no spec), and print baselines may move.

**Closed 2026-12-07: measured, verdict (i), and fixed** (investigation queued as option A; the author ruled the fix "Yes, use 100 px"; commit "test(print): the print baselines use a 100 px limit, not a 1% ratio"). CLOSED 2026-12-07: the 1% ratio did absorb real layout change; `print-baselines.e2e.ts` now uses `maxDiffPixels: 100`.

How it was measured (the Linux print lane in Docker, arm64 native, compare only, never regenerated; in a temporary worktree):
- `maxDiffPixelRatio: 0` → all 26 types passed. Today's Linux renders equal the committed (x86) baselines, with no differing pixel past Playwright's default per-pixel colour threshold. The committed images DO show the numbers (multiple_choice shows "1." and "2."): they were regenerated with numbers after this entry was written (2026-11-18, 11-27), so its "9 of 12 unchanged" no longer described the images.
- The same, plus a style removing the number gutter (`.viewer-block[data-block-number] { display: block }`, number hidden), measured the size of a real numbering regression per type:

| type | diff px | image | ratio | at 1% |
|---|---|---|---|---|
| math_block | 353 | 992×267 | 0.13% | absorbed |
| fill_in_blank | 964 | 992×268 | 0.36% | caught only because the image height changed (268→256) |
| essay | 1990 | 992×516 | 0.39% | absorbed |
| photo_response | 1854 | 992×439 | 0.43% | absorbed |
| matching | 1883 | 992×437 | 0.43% | absorbed |
| table | 1922 | 992×443 | 0.44% | absorbed |
| data_plot | 5557 | 992×1173 | 0.48% | absorbed |
| faded_worked_example | 1461 | 992×308 | 0.48% | absorbed |
| short_answer | 1740 | 992×351 | 0.50% | absorbed |
| number_line | 3017 | 992×527 | 0.58% | absorbed |
| interactive_graph | 23525 | 992×4021 | 0.59% | absorbed |
| multiple_choice | 6537 | 992×879 | 0.75% | absorbed |
| correspondence | 5805 | 992×579 | 1.01% | caught |
| ordering | 6690 | 992×556 | 1.21% | caught |

So losing the whole gutter passed on 11 of the 14 numbered types: the ratio scales with image height. A 100 px limit catches every row (the smallest, math_block, is 353 px) against a measured noise floor of 0 px. Proof: with the gutter removed, multiple_choice and math_block both go red under the new limit; unmodified, the Linux print lane is green with no baseline moved. Moved word for word:

### The print baselines' 1% tolerance may be absorbing real layout changes (2026-08-20) — CLOSED 2026-12-07

**What:** `print-baselines.e2e.ts` compares with `maxDiffPixelRatio: 0.01`. On a 992-px-wide
snapshot that is roughly ten thousand pixels of slack — enough, apparently, to absorb a 40px number
gutter on a sparse block.

**The evidence:** the viewer-numbering slice put a number on twelve block types. Regenerating the
baselines changed **three** images (`fill_in_blank`, `problem`, `ordering`). The other nine came back
byte-identical, twice, from two independent CI runs. Yet the number demonstrably renders on that
exact route: the DOM assertion added to that suite passes 22/22 in CI, and `numbering/prints` passes
on the variant route. So the render is right and the images did not move.

**Why that matters:** a baseline is supposed to catch what the written rules do not name — "a
collapsed margin, an overlapping figure, a heading that lost its weight" (the suite's own words). If
a 40px structural change can pass under the threshold, the suite is less sensitive than it reads,
and the failure mode is silent: it goes on passing while the page drifts.

**Worth checking first (cheap, and it may dissolve the item):** run the generate job with
`--update-snapshots=all` so the artifact contains CI's ACTUAL render for every type, rather than the
checked-out file for the ones judged unchanged. That is the one observation this investigation never
managed to make — every artifact so far returns the committed image for unchanged files, so nobody
has actually SEEN what Linux draws for `multiple_choice`. If those renders do contain numbers, the
tolerance is the culprit and lowering it (or asserting per-block geometry) is the fix.

**Depends on:** nothing. Not urgent — numbering itself is guarded by two DOM assertions that no
tolerance can absorb, which is why the slice shipped without resolving this.

**Closed 2026-12-07: the print-polish batch** (author: "Yes, queue it"; caption alignment ruled "Yes, left-align (A)"; commit "viewer: print polish from the stress test — page 1, figure captions, correspondence letters"). Re-derived on that day's main by printing the stress-test activity (`docs/walkthrough/stress-test.md`, imported through the batch importer's own pipeline and sanitized) to PDF on the student route:
- **Page 1 was the title alone — reproduced, fixed.** The formula sheet (835px in print) was `break-inside: avoid` and did not fit the 793px left under the title, so it moved whole to page 2, and the heading's `break-after: avoid` took the course line with it. It now starts under the title and continues, its border closed on both pieces (`box-decoration-break: clone`), its title kept with its first line. Pinned by `print-pagination.e2e.ts` → structure/reference-starts-on-page-one (fixed heights, so it holds on macOS and Linux; a built-in control forces the old rule back and must need one more page).
- **Fig captions sat right-aligned — reproduced, fixed.** A caption was centred on the whole column above a figure drawn at its own width on the left, so "Fig 1" sat off to the picture's right. Left-aligned (the author's option A, reversing the centring 21dce1dc chose for side-by-side rows; DECISIONS never recorded it). Found with it: the caption could end a page with its figure on the next; `breakAfter: avoid` now. Pinned by `print-rules.e2e.ts` → structure/figure-caption-with-picture (computed break, caption text starts within 2px of the picture).
- **Roman numerals on their own line — reproduced, fixed.** A correspondence bank row was a plain list item whose content is a flex column, so the content always dropped below "i."; the rows join the matching rows' flex rule (a figure target's letter is top-aligned, as in multiple choice). Pinned by the `correspondence/letter-beside-target` roster row. The correspondence print baseline moved (579 → 517px tall: the letters now share their lines), regenerated under emulated x86-64 (`pnpm print:linux -- --amd64`).
- **~33 pages at `work: 2` — measured, not a fault (closed, author 2026-12-07).** After the fixes the sheet prints 32 Letter pages: 26,932px of content (28.1 pages) plus ~4 pages of page-end space left by blocks kept whole. Of the content, 14 coordinate planes take 6,144px (6.4 pages, ~440px each), the 82 questions' work space 5,248px (5.5 pages; `work: 2 lines` = 4rem = 64px each), the space between problems 3,504px (3.6 pages); the rest is the questions themselves. Every part is an authored or default size, and 82 questions is a long 40-minute sheet: honest writing room, so no default changed.

Each fix was mutation-tested: restoring the old rule turns exactly its own row red. Moved word for word:

### Stress test 2026-11-20 — what the AI route and print got wrong (author: "build it")

A fresh model, given ONLY the "Copy AI prompt" text, wrote an activity using
every feature ([docs/walkthrough/](docs/walkthrough/)). It was imported in the
playtest and printed to PDF (worksheet, answer key, greyscale). **Fixed the
same day:** the prompt's three-backtick outer fence (it swallowed the first
inner fence, so every AI paste lost its ```meta settings; prompt now asks for
````markdown and the importer unwraps any 4+ backtick fence), and the Print
view printing in a 260px strip (the hidden sidebar's grid track; S5.5 T4).
Everything below is open. **Trigger: the author's ruling on this list** (most
are prompt wording; the importer/print items are code).

**Silently wrong for students — all 9 FIXED 2026-11-20 (author: "the 9
student-facing ones"):** table-cell blanks with `|`; repeated match options
(one card now); data-plot build questions now show "Data: …" (on screen too —
they never showed the dataset); one-column rows print as block (Chromium's
paged grid overprinted); seeded `mean`/`min`/`max` keys now evaluate — **this
was also a live grading bug: every such question graded wrong** (needs the
`check-activity` redeploy); list spellings kept (`1.50`, new optional
`list.text`, needs the `get-activity` redeploy); maths in example titles;
show-only graph `alt:` names the board; editor mounts bail when their
container is gone (dev-only StrictMode race; prod build had 0 errors).
**Left from that work — FIXED 2026-11-20:** `median`, `mode`, `sum`, `std`,
`variance` evaluate (population SD; mode = smallest of ties; the importer warns
on `mode(<sample>)`); `==` blanks naming a sample grade (the prompt still steers
statistics to numeric blanks, since `==` evaluates what the student types); the
calculator and student-side graph mounts handle a container gone mid-load
(student mounts reject `HostDetachedError`, the viewer stays quiet only when it
cancelled); multi-column rows print as flex with each column's weight carried
(`--activity-column-grow`). **The three tiny items — closed 2026-11-21:** answer keys print a seeded value
to the decimals the author spelled (3 × 1.50 → 4.50, display only; DoL and
bank maps keep the shortest form); the `mode(<sample>)` check is one shared
helper (seedRules.ts), and DoL and bank seed fences already REFUSE `sample`,
now pinned by tests; the "figure row no longer stacks on a wide-margin page"
item was not real: Chromium evaluates `(max-width: 41rem)` against the whole
sheet (816px Letter), so that rule never fired on paper before the flex
change either (measured). **Left, filed with no trigger yet:** stacking
figure rows on a wide-margin page would need a container query; ~~a `\gap{}`
answer naming a seed variable gets no warning~~ (FIXED 2026-12-05, re-ruled: seeded gaps
are supported — a gap's seed names count as used, its braces get no `\seed`
advice, an undeclared `\seed{b}` still warns; and the two spellings that
graded every student wrong now bind: `2a` (in blanks too) and `a*p`, which
the converter stored as U+2217; a multi-letter seed in a gap, which reads as
separate letters, now warns); ~~the settings drawer does not
run the `mode(<sample>)` check~~ (FIXED 2026-12-04: SeedVarsPanel warns live); ~~a stored title loses `\$`~~ (FIXED 2026-12-04: a worked/faded example title keeps `\$`, which MathText reads as a dollar, so "Costs \$5, then $x$" no longer pairs `$5, then $`).

**The prompt wording — FIXED 2026-11-20 (author: "fix the prompt-wording
findings too"):** the prompt is now MARKDOWN_IMPORT_SHARED (embedded verbatim
by the catalogue prompt) + a teacher-only tail (`unit:`, `minutes:`, never a
`mis.*` id), so the catalogue builder is no longer taught `unit:`/`minutes:`
(the test now scans the whole composed prompt) and teachers are no longer
taught invented ids (the catalogue section teaches the graph and unit-outcome
binding forms instead). The tables and `feedback: immediate` contradictions
are gone, and the triage's one-line clarifications (checkpoint placement, unit: order, bins, quartiles and the rest) are in the prompt.

**Print also showed:** page 1 is the title alone (the reference sheet starts
page 2); ~33 pages for a 40-minute sheet at `work: 2`; Fig captions sit
right-aligned; roman-numeral labels in a correspondence sit on their own line.

## Moved out of STATE 2026-12-07 — three closed "nothing owed" deploy records

Moved word for word from STATE.md → "Pending author actions" to keep STATE under its word ceiling.

**Empty image placeholder LIVE 2026-12-05** (to `60ba62d7`): check-activity and get-activity deployed before the push; both bundles hash-identical to the repo (sanitizer rev 9, the `''` src in both); flags match `config.toml`. Nothing owed.

**Orphan-field batch + 0115 LIVE 2026-12-05** (to `75739a02`, CI green): 0115 applied and verified live (verify-0115 posture 3/3, verify-0034 21/21, verify-0096 7/7); get-activity and check-activity deployed, both bundles hash-identical to the repo (the new sanitize spec present, the `number` field and `inlineBlankSecrets` absent); flags match `config.toml`. Nothing owed.

**TODOS batches 4–5 LIVE 2026-12-05** (to `5f2e090e`): both functions deployed and hash-verified, flags unchanged; first post-0114 purge succeeded.

## Moved out of TODOS.md 2026-12-09

Closed TODOS sections, copied word for word (same convention as "Moved out of TODOS.md 2026-11-30": each `###` heading is the original `##` heading; an italic line under it says how it closed).

### Whole-repo code review 2026-11-26 — findings logged, nothing ranked or built

*Closed 2026-12-09 (author: "Yes, close it"): every A–E item in the log is ✔, built or closed by its own note; what remains is tracked under its own TODOS heading (C4's real-board and touch lanes, C5's shared data loading slices 2–3, D4's practice-item size, E1's Vite 8 revisit). C6's restating half is unbuilt by its own note.*

The log is [docs/reviews/2026-11-26-code-review.md](docs/reviews/2026-11-26-code-review.md);
it is not restated here. Section A is defects (a box-plot question can never be
marked; graphs are not restored or frozen faithfully; a server throw arrives
with no CORS headers; the grading queue is cut at 1,000 rows). Section B is
security and hygiene (the R2 backup is tracked in the public repo; dependency
advisories; database error text reaches students). C–E are structural debt,
efficiency and missed platform updates. **Status (checked 2026-12-04 against
the log):** all of A is fixed (A1–A5 ✔; A0 fixed, as its own text says; A6
fixed, `container/answered.ts` calls `graphWorkTouched`; A7 closed
2026-11-29), and all of B is ✔. C–E: each item's status is in the log
(✔ marks and dated build notes). Its section G is a suggested order
only: ranking is the author's.

### Shared data loading (review C5) — RULED 2026-11-27 (yes to all 11); slices 1 and 4 LIVE, slices 2 and 3 BUILT

*Closed 2026-12-09 (author: "Yes, move it"): slices 1 and 4 live, 2 and 3 built; the last owed item, one real failure read back from live `client_errors`, was done 2026-12-09. What stays is standing guidance: the `FLAG_CEILING` ratchet in `loadRatchet.test.ts` drops as screens move onto `useLoad`, and the reorder Watch.*

Design and rulings: [shared-data-loading.md](docs/design/shared-data-loading.md). Slice 1
(`useLoad` + `LoadStatus`, the progress pages on it) and slice 4 (the teacher-only error log,
0107) are built. Left, each with its trigger:
- ~~Apply 0107 live, then push~~ — DONE 2026-11-27 (the UI reached `main` minutes before 0107
  was applied; reports in that window were swallowed 404s). `verify-0107` 5/5 and
  `verify-cron-jobs` 5/5 live. ~~Still owed: one real failure on a teacher screen, read back
  from `client_errors`~~ — DONE 2026-12-09 (P3 liveness): the author blocked the Classes list
  read (`/rest/v1/classes?select=…`) in DevTools on the live site; one row arrived — `load_failed`,
  `/classes`, source `classes`, "TypeError: Failed to fetch", build `03b67add4e4a`, the author's
  teacher account. Four blocked reads in a minute made one row: the client's once-a-minute
  throttle held the other three, as designed.
- ~~Slice 2 — lists remember and refresh~~ — BUILT 2026-11-27 (our own hook kept over SWR;
  Activities, Classes, Bank + the 7 class-list screens; flag ratchet at 46). Remaining screens
  move onto `useLoad` when next touched; lower `FLAG_CEILING` in `loadRatchet.test.ts` each time.
  **Watch:** the re-read on arrival can reorder Activities ~300 ms after a back-navigation (the
  remembered list, then the fresh one by `updated_at`); accepted by decision 5, revisit if a
  teacher misclicks a row because of it.
- ~~Slice 3 — the ~80 silent catches~~ — BUILT 2026-11-27 (35 teacher reads report via
  `leaveOut`; 61 silent, each with its reason; ratchet in `loadRatchet.test.ts`). The student-screen
  row there is a written list of 9 files (P4: derive it from `clientErrors.test.tsx`'s
  `NOT_TEACHER` roster if it ever drifts).
- **Reading the log:** one saved query for now (newest first, grouped by route + source). A
  small panel only if the query gets read weekly.

### Review C4 built 2026-11-28 — what the real-board and touch lanes left open

*Closed 2026-12-09 (author ruling): all four items built and pushed; the open triggers under item 2 stay in TODOS under the same heading.*

Record: [the review log](docs/reviews/2026-11-26-code-review.md) → C4 and A7. Four items the lanes FOUND and did not fix, because each changes what a student meets and is the author's call. Each has a parked row (`test.fixme`) or a named gap, so none lives only here.

1. ~~**A scroll that starts on a data plot edits it (touch).**~~ — **BUILT 2026-12-05 (author's approval of the proposal below), not pushed.** For `pointerType === 'touch'` only, all three boards act on a clean LIFT (within `TAP_SLOP_PX`, never after a cancel); a box-plot handle is dragged only when the finger lands on it, only by sideways travel (keeping its grab offset), by that one finger, and goes back if the browser cancels the touch (handles persist and the box takes no pointer, so the touch keeps its target); `touch-action: pan-y`. Mouse, pen and keyboard unchanged. Proven by the un-parked row, now one per chart (mutation-tested: all three red on the old board), plus tap, handle-drag (off-centre), scroll-from-a-handle and mouse-on-press rows in both engines (each new guard mutation-tested) and `graph-kit/tests/data-plot-touch.test.ts`. No bundle moved; the data-plot kit cap rose 7 → 7.75 KiB gz (author approved; board +665 B). Measured with real gestures in Chromium: a finger scrolling the page over a dot plot adds a dot, over a histogram sets a bar, over a box plot moves the nearest handle to the finger. The page scrolls; the answer changes. Cause: all three act on `pointerdown`, before a tap can be told from a scroll (`graph-kit/src/data-plot-board.ts`). Proposed: for a touch, act when the finger LIFTS without having moved or been cancelled; a box-plot handle is dragged only when the finger lands on it, with sideways drags kept for the board (`touch-action: pan-y`). A mouse keeps today's behaviour. Parked row: `e2e/touch/canvas-touch.e2e.ts` → "scrolling past a data plot changes nothing on it". **Trigger: before the first class uses a data plot on iPads or touchscreen Chromebooks.**
2. ~~**Maths chunk: a retry Chromium honours.**~~ — **BUILT 2026-11-28, not pushed.** Cost +855 B gz of shell; the author raised the fixed ceiling 158.7 → 159.6 for it the same day (offered a reserve rung instead). The maths chunk and its stylesheet are fetched again under `?retry=n` (`viewer/src/lazy/retryableChunk.ts`) on ONE page-wide schedule (2 s, 5 s, 15 s, then the Refresh notice); the stale-chunk recovery now decides a task later and leaves a failure the schedule claimed alone, so a dropped request no longer reloads the page. **WebKit has the same trap and its error names no URL** (measured), so the URL comes from the specifier the build writes into the importer, not the error. Proven in Chromium by `e2e/sw/math-chunk.e2e.ts` (three rows, each mutation-tested red) and once by hand in WebKit (green). The data-plot, maths-prompt and calculator loaders share the helper: their NEXT call retries under a new URL (no schedule, no claim). A subagent review found two defects, fixed before commit: the graph and number-line importers end `.then(n=>n.D)` (the widget lives in a shared chunk), so a URL retry returned the wrong module — they are now refused a URL retry; and a blip dropping both the script and the stylesheet claimed only one failure, so the other reloaded the page — each half now claims its own (fourth e2e row, mutation-tested). **Left, each with a trigger:**
   - ~~*Graph and number line get no URL retry*~~ — DONE 2026-11-29: the retry reads the shared chunk through its export key, and the canvas blocks + maths-gap hosts retry the mount on the maths schedule, then offer Try again (review log → A7, "The rest of the student surface's lazy loads").
   - ~~*A kit chunk's STYLESHEET dependency*~~ — none exists (2026-11-29: no kit chunk has a CSS dependency in the build). **Still open, the same shape one level up: a lazy BLOCK's stylesheet** (Video, PhotoResponse): after a dropped CSS request the retry brings the block back unstyled. The fix (re-attach the named stylesheet under `?retry=n`) measured +61 B of shell, over the 159.9 ceiling with ~4 B left. Trigger: a report of an unstyled video block, or the next shell rung.
   - *The recovery no longer cancels Vite's event*, so a fire-and-forget import with no catch raises an unhandled rejection on a fresh-page stale-chunk reload. Expect a few new error-log rows from that moment; harmless.
   - *A failed shared dependency is not revived by a new URL* (MEASURED 2026-11-29 in Chromium: the importer under `?retry=1` still rejects without a request). KaTeX has none; graph-kit and lazy-block chunks do, so that case ends in the Refresh notice. Only a rewrite of the chunk's imports could fix it (not worth it). Trigger: a "graph never loaded" report from a class.
   - ~~*React.lazy block components*~~ — DONE 2026-11-29 (`resolveComponent.ts`, the maths schedule). **Left:** the glossary dialog, photo hand-off panel and superscript tray still keep a rejection (opened on demand; a refresh restores them). Trigger: a report of one that would not open.
   - ~~*The Refresh notice's words*~~ — DONE 2026-11-28 (`96162e08`): a failed part now says "Part of this page didn’t load… refresh to try again" (`UpdateNotice.tsx` `PART_TEXT`, author's option A); "updated" is kept for a real new build.
   - *KaTeX fonts*: LEFT, with evidence (2026-11-29): one dropped font file is covered by KaTeX's own woff2 → woff → ttf list (measured: the face loaded); only all three dropping leaves the face failed for the page, drawn in a fallback. Trigger: a report of odd-looking maths.
   - *The sessionStorage-less profile* (below): the maths no longer triggers its reload, so that loop is gone for maths; it stands for the other chunks.
3. ~~**A graph and a number line each have a dead tab stop.**~~ — **BUILT 2026-12-07 (author's "Yes, do A"), not pushed — commit in the git log as "viewer: one Tab stop per graph and number line".** The canvas frame is now `role=group` (named, not focusable); the kit's host inside it is the board's one stop, and the focus ring moved with it (the existing `.viewer :focus-visible`; no new CSS, the shell sheet is at its cap). Before the chunk lands there is nothing to operate and no stop; if it never lands, KitUnavailable's Try again is the stop. Check on the fixture worksheet moved from stop 95 to stop 85 (measured the same way both times; the "76" below predates later fixture blocks). The data plot keeps its shape: already one stop (the frame, forwarding keys to a host with no tabindex), and matching the others would move kit code under the 7.75 KiB cap for no change a student meets. Proven by `e2e/a11y/student-surfaces.e2e.ts` → "one Tab stop per board" (a real Tab walk, one arrival per board, ring by computed style, arrows move a handle after one Tab), mutation-tested red for the graph and the number line separately by restoring the frame's tabindex. No bundle moved. Original entry: The block's wrapper and the kit's host inside it are both `tabindex=0, role=application`; arrow keys on the wrapper do nothing, so a keyboard student presses Tab twice per board. (For a data plot the wrapper was the ONLY stop and it was dead: fixed 2026-11-28 by forwarding keys.) The clean fix is one stop per board, which changes the tab order, the focus ring's element and the a11y lane's selectors. It belongs with the "canvas keyboard stops" design question (STATE → Backlog). **Trigger: that design pass.**
4. ~~**The touch lane's WebKit half is local only.**~~ — **BUILT 2026-12-09 (author's "Yes, add it (A)"), not pushed:** perf-gates installs WebKit through `.github/actions/install-chromium` (`browsers: chromium webkit`, its own cache key) and runs `--project=touch-webkit` beside `touch-chromium`; 14/14 locally. **CLOSED 2026-12-09: CI green on `03b67add`** (run 48146345010: 275 tests, 14 more than before; perf-gates 9m57s on a cold WebKit cache, under the old 15-min bound as well as the new 20). Original entry: `touch-chromium` runs in CI; `touch-webkit` needs a WebKit install with system packages on the runner that nobody has watched pass. `pnpm --filter @activity/app test:e2e:touch` runs both. **Trigger: the next time the lane goes red locally and green in CI, or a spare hour.**

Also noted, not filed as work: the stale-chunk reload still runs unguarded in a browser profile with no session storage (an earlier, tested choice: `swRegistration.test.ts` → "still reloads when sessionStorage is unavailable"). With the maths preload firing at open, that profile can loop on a chunk that keeps failing. No such profile is known among students.

### ~~SQL response-family arrays miss `photos`~~ — CLOSED 2026-11-29, correct by design

*Moved 2026-12-09 (author ruling); its one proposal stays in TODOS as "SQL response-family list: one helper".*

Both holders read only judged verdicts and a photo is always `recorded`; the premise is now a guard
(`response-families.test.mjs` → "the known gap is inert"). Record: review log → C6. Left as a proposal:
one SQL helper returning the family list, at the next migration that restates either holder.

### UI review 2026-11-13 — friction, data loss and missing features (author: "full review of our features")

*Moved 2026-12-09 (author ruling): groups A–D and E-1/E-8 built; every open group-E item is tracked in TODOS → "Group E follow-ons".*

Three read-only code reviews (editor, teacher screens, student screens) plus a
click-through in `pnpm playtest`; each item below was re-read in the code, or
measured in the browser, before it was filed. Nothing here repeats a heading
already in this file. Ranked inside each group; the author picks the order.

**A. Work can be lost without warning**
1. ✅ BUILT (G-1). **Sign-out wipes unchecked answers.** `signOutEverything()`
   (`lib/studentAuth.ts`) purges local + session storage, i.e. the viewer's
   buffered answers and queued offline checks. The 30-minute idle sign-out
   and Home's "Sign out" never say so, while the offline banners promise the
   work is "saved on this device". Shared-device wiping is by design (S6-6);
   the missing part is telling the student, or checking/sending first.
2. ✅ BUILT (G-2: blanks; the image half 2026-12-05, option A: the draft keeps an image with src `''`, publish refuses it with Show me, sanitize drops it so nothing renders). **An empty blank or image vanishes on save.** `insertBlankAndEdit` inserts
   `answer: ''`; clicking away keeps it empty; `serialize.ts`
   (`tiptapBlankToActivity`) drops it with a console warning. The chip stays
   on screen until reload. Same for an image with no src.
3. ✅ BUILT (G-3). **Republish has no confirm.** `ActivityEditor.tsx` `onClick={publish}`.
   On the new version every section starts unchecked, locked and DoL included
   (checks are per version, 0040/0060). (Corrected 2026-11-13: unchecked
   answers are NOT lost — S6-9 keeps a student on the version they started.)
4. ✅ BUILT (G-4). **Release all graded** (`ActivityResponses.tsx` `releaseAll`) — one click,
   no confirm, no un-release; a failure part-way replaces the queue with the
   load-error message.
5. ✅ BUILT 2026-11-13 (G-5/G-6, 0086): **Delete a class** — confirm with
   counts, Undo, Recently deleted + Restore. **Delete an activity** — confirm
   when it is in a class; Recently deleted + Restore (30-day purge shown).
6. ✅ BUILT (G-7). **"New code"** replaces a class join code in one click (`Classes.tsx`).
7. ✅ BUILT (G-8). Two tabs on one activity overwrite each other (autosave has no version
   check); a failed save has no retry, no `role="alert"`, no online listener.

**B. Teachers publish broken questions without knowing**
8. ✅ BUILT (G-2 + B-1/B-2: refusals for empty blanks, no correct choice, unmatched items/cells, unanswered maths gaps, DoL skill count; listed with Show me). **No pre-publish check.** `usePublish` only Zod-parses. Each block's own
   warning (MC with no correct choice, matching, gaps) is never gathered.
9. ✅ BUILT (B-3/B-4: badge + "Check before publishing"). **Graphs and number lines start with a made-up answer**
   (`InteractiveGraph.ts:342` `[[0,0]]`, `NumberLine.ts:50` `[5]`) and no
   "answer not set" cue; a text blank chip has no "needs an answer" marker
   (maths gaps do).
10. ✅ BUILT (G-3 "No changes", F-4 "Changed since publish"). No "unpublished changes" state: the header always shows green
    "Published vN"; "Republish" with nothing changed shows a red
    "Publish failed: Nothing to publish".
11. ✅ BUILT (B-5). Imported meta notes are hidden on an unpublished activity (the notes box
    sits inside the `isPublished || success` block, `ActivityEditor.tsx` ~859).
12. ✅ BUILT (B-6). Drawer values that fail validation (min words > max, negative work space)
    stay shown but are dropped on save.

**C. Dead ends and missing feedback**
13. ✅ BUILT (C-1). **No catch-all route** — any mistyped URL is a blank page (checked in the
    browser) for teachers and students.
14. ✅ BUILT (C-2). Student activity-load failure has no way home and shows raw error text;
    `unauthenticated` offers "Try again" (same session) instead of sign-in.
    A failed join has no retry or sign-in button.
15. ✅ BUILT (C-3). After a check the student sees "Checked." — no tally of how they did.
16. ✅ BUILT (C-4/C-5). On a phone the viewer's two sticky bars cover a third of the screen
    (top bar 173 px + check footer 103 px of 812, measured). Status banners
    (idle prompt, storage full, stale version) are NOT sticky, so a student
    scrolled down never sees them.
17. ✅ BUILT (C-6; job health → local weekly task). Teacher Analytics shows ops text ("run `pnpm backfill:census`", "stale
    cache rows swept") and groups by block kind, not question.
18. ✅ BUILT (C-7/C-8). Progress / Analytics / Responses each say "Back to editor" and don't
    link to each other; "Today" lives behind a link called "Practice".
19. ✅ FIXED (with G-5). Stale copy: "Once student sign-in opens/launches" (`Classes.tsx` ~152, ~874).
20. ✅ BUILT (C-9). "+ Blank" says "at the cursor" but inserts at the end of the line
    (`FillInBlankView.tsx`).
21. ✅ BUILT (C-10). Block delete is one click on a hover icon; no Undo/Redo buttons anywhere.

**D. Accessibility and touch**
22. ✅ BUILT (D-1). Answer inputs lack `autoCapitalize/autoCorrect/spellCheck="off"`
    (`viewer/blocks/BlankInput.tsx`); join-code inputs have them.
23. ✅ BUILT (D-2). Locked/DoL Check drops keyboard focus to the body when the confirm opens.
24. ✅ BUILT (D-3; reverses 6.1A). Every result pill is its own live region (a 10-blank check = 10+ announcements).
25. ✅ BUILT (D-4/D-5/D-6). Editor: B/I/U/sub/sup buttons have no names or `aria-pressed`; the slash
    menu has no listbox roles; block reorder is drag-only in the UI (⌘⇧↑/↓ is
    undocumented); roster "Remove" buttons don't name the student.
26. ✅ BUILT (D-7; cell height still rem, below). Jargon: "rem", "Checkpoint", "DoL" (hover-only explanation), the
    "```figure fence" wording, raw misconception ids.

**E. Features teachers and students would expect (none started unless noted)**
- ✅ BUILT (E-1): Export progress to CSV (grades from the grading panel not included).
- One "to grade" inbox across activities (chips exist per class cell).
- Hide/unpublish without deleting (E-2); ✅ rename a class (E-1); archive a
  class at year end (E-3); ✅ duplicate my own activity (E-1). (Recently deleted: built, G-5/G-6.)
- ✅ BUILT (E-1): Already-copied marker in the Bank (re-adding makes duplicates).
- Student: past attempts / score per activity; completion panel linking to
  the next activity or the unit tracker; unchecked work following the
  student across devices.
- ✅ BUILT (E-1): Paste or drop a screenshot into the editor (suspected: no paste/drop
  handler; images only via the file picker).
- Due dates / scheduling — the author wants due dates (2026-11-13, "still a
  good feature to have"); see "Due dates" below.

**Group A: BUILT 2026-11-13** ([ui-review-group-a.md](docs/design/ui-review-group-a.md)
→ "As built"; 0086 must be applied live before the push). **The filter bar:
BUILT 2026-11-13** ([activity-list-filters.md](docs/design/activity-list-filters.md)).
**Group B: BUILT 2026-11-13** ([ui-review-group-b.md](docs/design/ui-review-group-b.md)
→ "As built"). **Group C: BUILT 2026-11-13** ([ui-review-group-c.md](docs/design/ui-review-group-c.md)
→ "As built"; items 13–18, 20, 21; app + viewer only, no migration or
deploy). C-6's job-health reader is a local weekly task (below). **Group D: BUILT 2026-11-13**
([ui-review-group-d.md](docs/design/ui-review-group-d.md) → "As built"; items
22–26; app + viewer only, no migration or deploy). **Group E: E-1 + E-8 BUILT 2026-11-13**
([ui-review-group-e.md](docs/design/ui-review-group-e.md) → "As built"; app
only). The rest of group E is below, each with its trigger.

## Moved out of STATE 2026-12-09 — two closed "nothing owed" records

**Page breaks (3c026404) LIVE 2026-12-07:** pushed, CI green at `1fc46f04`; get-activity v70 and check-activity v76 hash-verified, flags match `config.toml`. Nothing owed.

**Server bundles without inline source maps LIVE 2026-12-07** (`9664e826`), hash-verified. Cold start re-measured (check-activity v80, 7 confirmed boots): boot_time 52.5 → 38 ms, no end-to-end gain (cold 0.578 → 0.683 s; warm slower too). Nothing owed.

## Moved out of STATE 2026-12-09 (second move) — items 5 + 6; its two open items stay in TODOS → item 5

**Items 5 + 6 (one request to open; one per check group) LIVE 2026-12-07:** get-activity v70 + check-activity v77 hash-verified, pushed, CI green at `6daec7c1`; both proven end to end in playtest (open = 1 request, reopen = 228 B `unchanged`, a 2-section group = 1 POST). Owed: a first-open timing from Auckland against live; the O5 trigger removes the old read modes. [Doc](docs/design/one-request-open-and-check.md).

## Moved out of TODOS.md 2026-12-10

From "Number facts: two leftovers of the importer slice (Fable review, filed 2026-12-09)", closed by the factors slice (0121): the sprint stub now carries "match": "set" items and `facts-sprint.e2e.ts` walks a list session (a miss shown in full, any order, a space as a comma, the re-ask).

- **No E2E proof that `"match": "text"` survives from the RPC to the runner.** The unit tests and verify-0120 cover both ends; `e2e/helpers/factsSprintStub.ts` has no text item. Fix: one text item in the stub, and assert the miss feedback for "3" against "3.00" in `facts-sprint.e2e.ts`. TRIGGER: the factors slice (it changes the same items for list answers).

And, the same day, the section's last line, closed by 0122 (teachers see "Marked exactly as written: trailing zeros count" and "A list of every factor, in any order" on the skills panel and the results):

### Number facts: a leftover of the importer slice (Fable review, filed 2026-12-09)
- **Teachers cannot see which families need an exact answer, or a list (0121).** `answer_match` is curriculum-owned (exempt from editing, not from being visible), but no teacher screen shows it, so a teacher cannot tell why "3" was marked wrong for "3.00". Fix: a short "exact answer: trailing zeros count" note on a text family in the teacher's number-facts results and skills panel. TRIGGER: before the clearance letter for PR #101 (the first text family reaches classes).

### GUI sweep 2026-11-12 — fields only an import can set (author: "do the GUI sweep first")

*Moved 2026-12-10 (author ruling): items 1–8 built 2026-11-12/13, item 9 ruled, item 10 tracked in TODOS → the `skills` ORPHAN FIELD entry; nothing open.*

The capability roster (guiSurfaces.ts) checks one row per capability, so it can't
see an import-only FIELD inside a covered block. This sweep read every authored
schema field against the editor's controls (two read-only agents, key claims
re-checked by grep). Not triggered wishes: under the 2026-11-12 rule each is a
debt. Ranked by what a teacher meets first; each gets its own short design pass.
**Items 3–8 BUILT 2026-11-13** on the author's rulings
([gui-sweep-rulings.md](docs/design/gui-sweep-rulings.md) → "As built"); item 9
ruled "Figure source counts". Nothing open from it: the "Try again" label (T1) and
the DoL pass prefill reading only level `A` were both fixed 2026-11-19.

1. ✅ **Misconception ids — BUILT 2026-11-12** (misconception-sensors.md →
   "GUI amendment 2026-11-12"). Also fixed: editing a blank's mistake feedback
   in the app dropped its bindings.
2. ✅ **Tables — BUILT 2026-11-12** (table-block.md → "GUI amendment
   2026-11-12"): a toolbar for rows, columns and alignment; settings for
   headers, cell letters and numbering. Also fixed: a table's settings could
   never open, and the editor never showed its headers.
3. **Short answer / essay:** the model answer and worked solution are
   view-only in the editor (FreeResponseView's `<details>`).
4. **Maths gaps:** acceptable answers, equivalence and tolerance can be set on
   the FIRST gap only (MathPromptControls: `prompts[0]`, "single-gap v1").
5. **Graph accessibility:** `interactive_graph.stimulusAlt` has no control.
6. **Correspondence:** no settings drawer, so its solution is view-only and
   numbering / work space have no control.
7. **Seeded data plot:** `data_plot.dataVar` (`data: {name}`) has no control,
   so the seeded-variables panel can declare a dataset nothing in the app
   can plot.
8. **DoL rubric levels** (A/M/E on rubric lines): RubricEditor has no level.
9. **Graph figure** alt / caption / plane / to-scale are editable only as
   fence text in "Figure source" — the author rules whether that counts.
   Inside an interactive graph, geometry marks are view-only and a segment
   can't be set dashed (a text edit keeps it).
10. Already filed: the activity's `skill` / `supporting_skills` / `chain_role`
    and `meta.skills` (the ORPHAN FIELD entry, CURRICULUM-ARCHITECTURE §1).

**Not gaps (no action):** ids and stamps; `number` and per-block `skills`
(declared, nothing writes them); fixed defaults no one authors
(`minorTicksPerStep`, `snapToTick` / `maxFrequency` on data plots, a vector's
0.1 tolerance, figure `showGrid`); width/align declared on chart, maths and
graph figure but set by nothing; a definition's `glossaryKey` (it comes from
the course glossary).

## Moved out of STATE.md 2026-12-10

**Number facts ([as-built](design/number-facts-family-split.md)).** 0119–0122 LIVE; PR #101 imported 2026-12-10. **Per-family ceiling (0123) LIVE; PR #102 (c16e11b0) imported 2026-12-10**, verified on live. The number-facts thread is complete on both sides.

### Walkthrough checks owed (2026-11-21 → 24 session) — one line closed

*Built 2026-12-10 (author: "Yes, do A"): a section with no Check of its own now ends with "Your answers here are checked further down ↓" until its group is checked (ViewerContainer; guards in `check-groups.test.tsx`, each mutation-tested; shell cap 161.6 → 161.7, "Yes, raise it"). The other two walkthrough lines stay in TODOS.*

- **Where a non-checkpoint section is checked.** A leading section with no checkpoint is checked by the NEXT checkpoint's button ("Check these 2 sections"); the author looked for feedback in section 1 and found none. Possible: a line at the end of such a section saying where it is checked. Per-blank instant feedback was considered and TABLED (author: section checks are the better pedagogy).

## Moved out of STATE.md 2026-12-13

**E-3 archive a class (0116) and E-2 hide an activity (0117) LIVE 2026-12-09** ([design](design/hide-activity-archive-class.md)): 0116 pushed at `c2f53e09` (get-activity v74 hash-verified); 0117 applied by Claude at the author's request, `verify-0117` and six regression verifies green on live, pushed at `649df24b`. Two local one-offs fixed (verify-0106 fixture; a cold-import test wait): commit after `649df24b`.

## Moved out of STATE.md 2026-12-20

**Print stress test 2026-12-07/08** ([findings](walkthrough/print-stress-findings.md)): 15 of 19 fixed, 3 partly, #18 filed; residuals built by ruling (#16 left). LIVE at `a7f0601d`: check-activity v81, get-activity v73 hash-identical, flags match `config.toml`. Fable pass F1–F22 and runs 5–6 (R5, R6) fixed or filed; R6-4 in TODOS.

**E-3 archive a class (0116), E-2 hide an activity (0117) LIVE 2026-12-09** ([design](design/hide-activity-archive-class.md)).
