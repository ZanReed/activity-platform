# D65 — the DoL retake and the "DoL passed" signal (design pass)

> **Doc status (checked 2026-11-30): SHIPPED.** Slice 1 live 2026-10-25; slice 2 is [dol-targeted-practice.md](dol-targeted-practice.md), also live. Read it as the design record: where it and the code differ, the code wins, and STATE.md says what is live now. Any published page, R2 step, `publish-activity`, `ingest-submission` or `STORAGE_SCHEMA_VERSION` it names died at S9 (2026-08-14) and is history.

**Status:** DESIGN PASS 2026-10-24, with the curriculum side's C-163 answers folded in (same day). **RULED 2026-10-24: all 17 decisions, every one as recommended** (DL-8 and DL-11 as amended by C-163; see Author rulings). **SLICE 1 LIVE** (built 2026-10-25, see As built; slice 2 in [dol-targeted-practice.md](dol-targeted-practice.md)). **ENG-REVIEWED 2026-10-24: DE-1…DE-19 all ruled as recommended** (they amend the DL texts; the DE item wins; see the Eng review at the bottom). **GUI amendment 2026-11-12** (D-1…D-7): the DoL is marked, edited and removed in the editor; see the section before the review report.
**Wish:** curriculum D65 (C-150, C-151; our answer B-198), TODOS → "Curriculum overhaul feature wishes, D64–D68", item 2.
**Order:** D68 → **D65** → D64 player → D67 (author, re-ruled 2026-10-23). D68 is live (0068).
**Trigger:** "the first Y9 DoL drafted with a parallel form". **It has NOT fired**: the curriculum main at 928a24b has no Y9 activity file. The author ruled 2026-10-24 to run the pass anyway, after first asking the curriculum side for a sample (B-208).
**The sample:** the curriculum side has drafted `proposals/d65-sample-dol.md` in their checkout (untracked, "not for import, and not ruled"; 904 activity 06, factorise by the HCF). This doc is checked against it. Their letter answering B-208 is still to arrive, so read their sample as their position, not an agreement.
**Also unlocks:** D66 tier SELECTION (the `tier:` line has been parsed since 0590aa27 and is not stored) and D67's "passed" status.

## Author rulings (2026-10-24)

Given one at a time to the parent session and relayed here. Each is the option he picked, quoted:

| DL | Ruling |
|---|---|
| DL-1 | "Flag + skills line (Recommended)" |
| DL-3 | "Work out at import (Recommended)" |
| DL-6 | "Yes, as written (Recommended)" |
| DL-7 | "Yes, as written (Recommended)", so no teacher retake grant in v1 |
| DL-9 | "Yes, as written (Recommended)" |
| DL-10 | "Yes, as written (Recommended)" |
| DL-12 | "Store passes (Recommended)" |
| DL-13 | "All three (Recommended)" |
| DL-14 | "Second slice, optional (Recommended)" |
| DL-15 | "Yes, one letter (Recommended)", to be sent once every DL is ruled |
| DL-16 | "Yes, as written (Recommended)" |

| DL-2 | "Yes, as written (Recommended)" |
| DL-4 | "Yes, as written (Recommended)" |
| DL-5 | "No retake, one attempt (Recommended)" |
| DL-8 | as amended by C-163: "Yes, next day (Recommended)" |
| DL-11 | as amended by C-163: "Teacher ticks, base-level prefill (Recommended)" |
| DL-17 | "\seed{p} spelling (Recommended)" |
| DL-10 amended | C-164 item 2, ruled 2026-10-24 in this session: "Final part only (Recommended)" |
| DL-10, consolidations | ruled 2026-10-30 in this session: "agree that consolidation never grants a pass" (B-211's question; built that way, `dol_pass_skill` excludes `consolidates_chain`) |

**ALL 17 DECISIONS RULED 2026-10-24** (DL-18 is a note). Next comes the author's call on the next step, e.g. `/plan-eng-review` before building, and the DL-15 letter, which goes out only with his yes. Nothing is built.

## C-163 (curriculum answers to B-209, 2026-10-24; Zan wrote them)

C-163 frames D65 as Bloom's mastery loop as Guskey describes it: a check, then correctives, then a parallel second check. It sent the sample on record.
- **DL-2 yes.** Their authoring rule: a DoL's primary block carries 2–3 blanks or parts on the skill, so the pass rests on more than one observation.
- **DL-4 yes.** `where dol:` is the only spelling, and they retract C-123's unscoped `where:` for activities. Their rule: `where` must remove the cases that change difficulty, so the two forms are equally hard.
- **DL-5 yes, option (a).** Every Y9 DoL is written seeded. The live Y7–8 DoLs get seeded as each file is next touched, not in a sweep.
- **DL-8 agreed, plus a delay:** the retake opens on the student's NEXT PRACTICE DAY (Soderstrom & Bjork 2015). They would accept same-day with an intervening activity, recorded as a departure, if next-day is much costlier. → DL-8 amended below.
- **DL-11 (c), but prefilled from the BASE-LEVEL lines, not full marks.** The level tags exist: `x_dol_rubric_levels: A, M, E` in rubric-line order. They don't want option (b)'s `pass:` threshold. → DL-11 amended below.
- **gap_equation:** they will correct §7's wording. Until it supports seeded answers, a form-skill primary item is either a seeded fill_blank with exact-match alternates, or a seeded mc. They asked us to confirm both. **Only the mc half holds**, see DL-17. Wish filed: seeded answers + `!mistake` in gap_equation, triggered by 904 activity 01.

**Facts checked for the reply (B-210):**
- **Seeded mc: YES.** The substitution walk covers every prose text run, choices included (`sanitize/substitute.ts:9-12`). `misconceptionId` binds per choice.
- **Seeded fill_blank with an exact-FORM text answer: NO.** A text answer is bound to parenthesised literals and then EVALUATED (`seeded/resolveEntry.ts`). `g(ax-b)` with g=6, a=2, b=5 becomes `(6)((2)x-(5))` and then a number. A math blank `{{==…}}` stays an expression but grades by EQUIVALENCE, not form. What does work is their sample's own shape: NUMERIC blanks for each coefficient, placed inside the target form.
- **`{name}` inside `$…$` is NOT substituted** (`substitute.ts:18-20`; the importer warns, and `--strict` fails, at `markdownToTiptap.ts:3808`). The sample's prompts `${p}x - {q}$` and `${c}m + {d}n - {r}m$` would show students the letters. → DL-17.
- **DL-2 dry run, heuristic** (a script over the DoL sections, not the importer): **all 21 live DoLs have exactly 2 gradable blocks.** 712/02 and 713/01 have a third block, a `columns` fence, but it holds only choice figures. So the importer must count a `columns` block as gradable only when it holds a gradable child.
- **Rubric levels:** 6 of the 7 rubric DoLs carry `x_dol_rubric_levels: A, M, E`, one level per line. **801/04 carries none.** The importer drops the key today (`x_*`).

## The wish (C-150 / C-151 and the curriculum D65 record, in substance)

- Every DoL gets a **parallel form, seeded**. A retake is a **fresh draw** of the same items, not a second hand-written form (Zan, 2026-10-21; their sample's answer 2 confirms it).
- **One retake.** Two attempts in total.
- **"Passed"** for a skill is decided by the **primary-skill item alone**, counting the **best attempt**. The review-pool item counts for its own skill's data and never blocks the pass (C-151 a).
- On a retake, a **rubric-graded item is re-asked** with the same prompt, the **first answer hidden**, and marked by the teacher as before (C-151 b).
- **Targeted practice** from the skill's bank, filtered by the misconceptions the DoL showed (B-198 floated it).
- **Authoring requirement (B-198):** every `mis.*` a DoL can show must be bound by at least one template in that skill's bank. Their sample says §17 already requires this ("a bank must cover every misconception attached to its skill").

## What exists (re-derived 2026-10-24 against code, migrations and the live catalogue; P10)

**Checking**
- `submissionMode` (`free` | `locked` | `single`) is an ACTIVITY-wide meta field (`packages/schema/src/document.ts:279`), not per section.
  - `locked` = one check, ever, per (student, version, section). It is enforced in `record_check`, which `check-activity-handler.ts:784` calls with `p_locked` read from the stored document (0040; re-created in 0059).
  - There is no unlock other than a republish, which starts every student clean (flow-modes T3).
- `Section` has only `id, title, isCheckpoint, rows` (`document.ts:51-56`). **No section role exists: no DoL, no exit ticket.**
- `section_checks` stores one row per attempt: `responses`, `verdicts` (per item: `correct|incorrect|recorded`, `misconceptionIds?`), `attempt_number = max+1` per (student, version, section), and `section_total` (0059). There is no score column and no solutions.
- **"Best attempt" exists nowhere.** Every reader uses the LATEST attempt (0060, 0061/0064, 0034 grading queue, 0036). 0062 also reads attempt 1. 0066 `mixed_taught` reads the first check's date.
- **There is no primary item and no item weighting.** A rubric's `maxPoints` per criterion is the only points concept (`free-response.ts:44-63`).
- **Solutions are returned on every check**, right or wrong, and gated only client-side per group (flow-modes D8, OV#14).
- **Manual grades** (`check_grades`, 0034) attach to ONE check row. A re-check records the free text again as `recorded`. "Stale" means the text differs from the latest check's text.
- **Restore** (`my_latest_checks`) prefills an untouched section with the LATEST attempt's responses (`store.ts:564-605`).

**Seeds**
- `seedVars` is ACTIVITY-wide meta (`document.ts:288`). The seed is `serveSeed(versionId, studentId)` (`sanitize/serveSeed.ts:22`) and is never stored. Both handlers recompute it: get-activity substitutes, check-activity grades against the same draw (`check-activity-handler.ts:529-541`). Choice shuffles and ordering use the same seed (`servedOrder.ts:48`).
- **Re-drawing is explicitly out of v1:** seeded-data D9 says "a new draw needs a new attempt model". That model is what D65 builds.
- **BE-2** (practice-banks.md:297): derived `name: = expr` and `where` are BANKS-ONLY, and a HARD ERROR in an activity. The trigger is "the first authored activity that needs either one", with the curriculum side's yes (B-162). **Their sample needs both** (`p: = g * a`, `where dol: gcd(a, b) == 1 and mod(g, 2) == 0`), so the trigger has fired on paper.
- **Why BE-2 deferred:** an evaluator in the READ bundle costs ~338 KiB. The bundle is 1,093,590 B today against a 1500 KiB ceiling (perf-budgets.mjs:53). **But banks already avoid it:** BE-3 enumerates each template's valid combinations AT IMPORT and stores the table, so serving picks a row by hash and evaluates nothing (`bankSeed.ts:204`, cap `BANK_COMBINATION_CAP` = 10,000). Both bundles carry `RESERVED_SEED_NAMES`, so any change to the activity seed schema means re-bundling plus two redeploys.

**Catalogue and banks**
- Today 21 live catalogue activities carry `x_dol_skills: <primary>, <review>`. The importer drops it as an `x_*` key (`markdownToTiptap.ts:3852`). Every one is two skills. Their DoL is a `## Check for understanding {checkpoint}` section.
  - **7 of the 21 DoLs contain a rubric (teacher-marked) item**, and in the ones checked it is the FIRST item, so it is the primary (e.g. 714/04, 801/04, 701/03).
  - **Only 3 pilot files have a ```seed fence at all.** Today's live DoLs are UNSEEDED, so a "fresh draw" of them would be the identical questions.
- `activities.primary_skill` is stored (0066). `practice_item` (0058) holds `mis.*` only INSIDE `document` jsonb (`mistakeFeedback[].misconceptionId`, mc `choices[].misconceptionId`). **There is no mis column**, so filtering items by mis today means a jsonb walk. There is no tier column either.
- Mixed practice already has per-attempt draws (`mixed_row_index` = sha256(`practice:<session>:<item>`) mod rows, 0066:708) and records `misconception_ids` per first try (0067). **No targeted practice exists.** "Misconception weighting" was routed to §18 Corrective, which is not built (mixed-practice.md:578).
- `capabilityFacts.ts` joins only FENCES and INLINE grammars. Meta keys and heading markers like `{checkpoint}` and `submission:` are not capabilities (0 hits for "lock" in capability-facts.json). `seeded_data` is joined to the seed fence.

**Compliance**
- `section_checks` are kept 400 days on the dormancy path or 30 days after deletion. `prune_section_checks` (0035) is disarmed, and **when armed it keeps the LATEST attempt plus any graded one**. So an ungraded passing attempt 1 followed by a failing attempt 2 would be PRUNED. That is the one place "best attempt counts" collides with existing machinery (see DL-9).

## Decisions (numbered; each with options and a recommendation)

### Authoring

**DL-1 The DoL marker.** Two authored keys, as their sample proposes:
- the heading flag `{checkpoint dol}`;
- a meta key `dol_skills: <primary>, <review…>` that promotes today's dropped `x_dol_skills`. Its order maps item to skill.

Options: (a) both, as sampled; (b) the heading flag only, with skills inferred (primary = `skill:`); (c) a section-level `key: value` line (none exists today).
**Recommend (a).** The flag says WHERE the DoL is. `dol_skills:` says which item is which skill, and today's 21 files already carry it under `x_`. Importer rules:
- at most one `dol` section per activity;
- `dol` implies `{checkpoint}`, so the DoL is ALWAYS its own check group and never shares a check with the lesson;
- `dol_skills[0]` must equal `skill:` (hard error);
- `dol` without `dol_skills:` is an error under `--strict`.

The schema gains `Section.dol?: { skills: string[] }`. Per the CLAUDE.md orphan rule it is read by the viewer (the retake UI) and by both handlers, with a rendered-output guard.
⚠ This is a new authored grammar, so it needs a capability row and the B14 pin bump (DL-15).

**DL-2 What an "item" is, for the pass rule.** Their answer 3: the primary item is the first; a multi-blank item is right only when ALL its blanks are right.
**Recommend: item = a gradable BLOCK in the DoL section, in document order** (a paragraph with its blanks, an mc, a shortanswer, a graph), skipping figures and prose with nothing to grade. The importer requires **exactly `len(dol_skills)` gradable blocks** in the DoL (hard error), so the mapping can't silently shift. Their sample (2 blocks, 2 skills) and 714/04 (shortanswer + blank paragraph) both fit. ⚠ The 21 live files must be dry-run against this before it ships. Any file that fails is a curriculum fix, filed by letter.

**DL-3 Lifting BE-2 for activities, and how.**
Options:
- (a) Lift it by **enumerating at import**, BE-3's method. The importer evaluates derived values and `where` over the DoL's seed variables, stores the valid-row table in the document, and serving picks a row by hash. **No evaluator enters the read bundle**, so the ~300 KiB objection to lifting goes away.
- (b) Lift it with an evaluator at serve time (+~338 KiB per open; rejected in BE-2 for good reason).
- (c) A separate DoL bank file that the activity points to, served from `practice_item` (B-198's alternative). The DoL's content leaves the activity file, its version history splits from publish, and print has nowhere to draw from.

**Recommend (a).** Details:
- **Enumerate per INDEPENDENT GROUP of variables** (variables linked through derived values or `where`), not as one cross product. Their sample is 6×6×7×5×3×8 = 30,240 combinations jointly, which is over the 10,000 cap. As two groups it is 252 + 120 rows before the filter.
- One row is drawn per group. `BANK_COMBINATION_CAP` applies per group.
- Both bundles change, which means re-bundling, then two redeploys (get-activity, check-activity), with the migration applied first.
- BE-2's hard error is lifted ONLY inside a DoL section's seed fence (DL-4). Everywhere else in an activity it stays.

**DL-4 Seed scope: a ```seed fence INSIDE the DoL section.** Today `seedVars` is activity-wide, and a seed fence inside a section is accepted only as activity meta. A retake must redraw the DoL's numbers WITHOUT changing the lesson's.
**Recommend:** a seed fence inside a `dol` section declares **section-scoped** variables (`Section.dol.seed`). Rules:
- they are redrawn per attempt (DL-6);
- they may be used only inside that section;
- an activity-level variable used inside the DoL is a hard error, because it would not redraw and so wouldn't be a parallel form.

`where dol:` (their spelling) and a bare `where:` both mean "this section" there. **Recommend accepting only `where dol:`**, so one spelling exists. ⚠ This needs a letter: C-123 lists the UNSCOPED `where:` as the activity form.

**DL-5 An unseeded DoL (all 21 live ones today).** A "fresh draw" of an unseeded DoL is the identical questions, re-asked after the student has seen the verdicts.
Options:
- (a) The pass signal works, but there is **no retake**: one attempt, as if locked. The importer warns "DoL has no seed: no retake".
- (b) A retake of the same items.
- (c) Unseeded DoLs keep today's `free` behaviour (unlimited re-checks) and only the pass signal is added.

**Recommend (a).** A retake with no parallel form measures memory of the first attempt, and (c) makes "best attempt" meaningless. ⚠ This CHANGES live behaviour for the 21 activities on their next republish: their DoL becomes single-attempt where today it is free. That needs the author's yes, and a letter so the curriculum side seeds the DoLs it wants retakeable.

### The retake

**DL-6 Per-attempt seed.** The DoL section's draw is `serveSeed(version, student)` for attempt 1, so a student's existing values never change, and `…:dol:2` for the retake. Shuffles inside the DoL use the same per-attempt seed. The rest of the activity keeps its seed untouched.
- **Which form to serve:** get-activity serves form n = (that student's checks on the DoL section in this version) + 1, capped at 2. That is one indexed lookup, made ONLY when the document has a DoL.
- **Which form to grade:** check-activity derives the form the same way, and the client sends the form it was served. A mismatch (two devices, a stale tab) is a 409 `dol_form_stale`, and the client refetches. A server never grades form 2 values against form 1.
**Recommend as written.** The seed and form index are not stored: form = attempt_number for a DoL section, so they are derivable.

**DL-7 The attempt cap and the mode.** `submissionMode` is activity-wide, but the retake belongs to one section.
**Recommend:**
- the `dol` flag ITSELF sets that section's allowance: 2 attempts if seeded (DL-5), 1 if not;
- the rest of the activity follows its own `submissionMode`;
- no new `submissionMode` value;
- `record_check`'s `p_locked boolean` becomes `p_max_attempts int` (null = unlimited, 1 = today's lock, 2 = DoL). The same refusal applies after the replay lookup, and the existing `section_locked` 409 code is reused.

**Republish** starts every student clean, as the lock does today: a new version brings two new attempts. An earned pass survives (DL-9). **No teacher "grant another retake" in v1.** It joins the existing teacher-unlock TODO.

**DL-8 What the student sees between attempts.**
After attempt 1, the student sees:
- per-item verdicts and the authored mistake feedback;
- **NOT a hint, on any attempt** (author ruling 2026-11-16, after the curriculum side's C-195): no blank `?hint`, and no mc / match / order `hint:` (S3). The grader leaves them out of every DoL check (`gradeSection`, from the raw section's `dol` marker), so the live check and the draft preview agree;
- **NOT the worked solutions**. Attempt 2 is the same items with new numbers, so form A's worked solution IS the answer method for form B, and showing it first turns the retake into copying;
- a "Try a new version (1 left)" button, hidden once the primary item has passed (best counts, so a retake can't hurt, but it has no purpose either).

After attempt 2, or once the DoL is passed: solutions as today (D8).

**AMENDED by C-163: the retake opens on the student's NEXT PRACTICE DAY**, not straight away.
- The day is computed in the **activity owner's timezone** (`users.timezone`, else the platform default, the same fallback as `fact_class_zone`, 0050). A section check has no class context, and the owner is the class teacher in the ordinary case, including Bank copies.
- The server enforces it: check-activity refuses form 2 before that day (409 `dol_retake_not_yet`), and get-activity serves the button state as "available tomorrow".
- Next-day is NOT much costlier than same-day: one date comparison on `section_checks.created_at`. So no departure is needed.
- It carries the same latent risk as ER-12: a teacher's timezone change can move the boundary.

**Recommend as amended.** ⚠ This amends flow-modes D8 ("a locked group DOES reveal its solutions") for DoL sections only. Today the server returns `solutions` on every check, so this is **server-side withholding** (the handler omits them while attempts remain and the DoL is not passed), not a client-side hide.

**DL-9 Rubric items on a retake (C-151 b).**
- On form 2 the shortanswer is re-asked unchanged, with empty inputs. Restore must NOT prefill a DoL from the latest attempt while a retake is in progress, so `my_latest_checks` restore skips a DoL that has a form-2 row pending.
- The teacher queue gets a second row (a new check_id, so 0034's staleness logic is unaffected).
- The teacher's grading view shows both attempts, labelled "First try" and "Retake".

**Recommend as written.**

**DL-17 Seeded values inside maths (their sample depends on it).** `{name}` inside `$…$` is not substituted today, because in LaTeX `x^{a}` is a brace group (R2). A Y9 algebra DoL writes its numbers in maths (`${p}x - {q}$`).
Options:
- (a) the curriculum side keeps references in plain text: "Factorise fully: {p}x − {q}". This works today, but the algebra is typeset as prose;
- (b) a maths-only reference spelling, e.g. `\seed{p}`, which nobody would write by accident. It is substituted into `latex` at serve time (get-activity), and the importer accepts it only for a declared variable. The print answer key and the editor preview substitute the same way;
- (c) substitute a bare `{name}` inside maths when `name` is declared. This is ambiguous with `x^{a}` when `a` is declared, and that ambiguity is the reason R2 exists.

**Recommend (b), in slice 1.** Every algebra DoL needs it, and the curriculum side's sample already assumes it. It touches the read path, so the get-activity bundle changes anyway under DL-3. ⚠ It needs a letter: one more spelling for them to learn and lint.

**DL-18 Order of D60-shaped items.** No decision: the seeded-answer `gap_equation` wish is filed in TODOS with the trigger "904 activity 01 drafted", next to D60's held "equivalent and in a stated form" letter.

### The pass signal

**DL-10 The pass rule for an AUTO-graded primary item.** Primary block correct, meaning every blank in it is `correct`, on ANY attempt in any version of an activity whose `primary_skill` = the skill. **Recommend as written.** A pass is a fact about the student, not the version, so a republish never takes it back.
**AMENDED by C-164 item 2 (ruled 2026-10-24): only the skill's FINAL part grants the pass.** A non-final part's DoL covers only the ideas taught so far (D48 ruling 6), so a pass there would open D66's P–E templates early. Four skills have more than one part today: linear.slope.two-points (2), linear.model.contextual (3), function.repr.correspondence (3), number.divisibility.rules (2).
- The platform stores neither part counts (skill registry `id = n`, import-time only) nor `chain_role`. So the importer computes it and writes a service-role flag `activities.dol_grants_pass boolean`, guarded against client writes like `primary_skill` (0066), in 0069.
- The flag is true for the last `chain_role: part` activity of its `primary_skill` in teaching order (`source_path`), and for a one-part skill's only part.
- It is false for a consolidation.
- It is true for a teacher-made activity with no chain info, which is treated as one part.
- If the registry declares more parts than are imported, the importer warns, and no activity of that skill grants a pass until the final part exists.
- `record_check` writes `dol_pass` only when the flag is true. The flag is identity data (`NOT_CONTENT`), so moving files rewrites it path-only.

**DL-11 The pass rule for a RUBRIC primary item (7 of the 21 live DoLs).** The handler can't decide it; a teacher must grade first.
Options:
- (a) full marks on every criterion, decided when the grade is RELEASED;
- (b) an authored threshold (`pass: 4` of 6), which is a new key for the curriculum side;
- (c) the teacher ticks "DoL passed" explicitly in the grading view, prefilled from (a).

**Recommend (c).** The teacher is already making a judgement there, the prefill keeps the common case to one click, and no new authored key is needed.
**AMENDED by C-163: prefill from the BASE-LEVEL lines.** "Passed" is prefilled when every rubric line tagged at the locale's base level (`A` for nz-ncea) is at full marks. Full marks would set the pass bar at Excellence.
- The level tags are authored today as `x_dol_rubric_levels: A, M, E` (rubric-line order), and the importer drops them. So this needs `dol_rubric_levels:` promoted, and an optional `RubricCriterion.level` written by the importer.
- The importer refuses a count that differs from the rubric's line count.
- The orphan rule applies: the field's reader is the grading view's prefill, guarded on its rendered output.
- With no tags (801/04 today), there is no prefill and the teacher ticks unaided.
- One more authored key, so it joins DL-15's capability row.

**DL-12 Where the pass is stored.**
Options:
- (a) derived on read from `section_checks` verdicts plus the primary-block id;
- (b) **materialized**: `dol_pass(student_id, skill_id, activity_id, version_id, check_id, passed_at, source 'auto'|'teacher')`, insert-once per (student, skill, activity).

**Recommend (b).** Three reasons:
1. `prune_section_checks`, once armed, deletes an ungraded passing attempt 1 when attempt 2 is the latest (see What exists), so (a) would silently UN-pass students.
2. D66 selection and D67 read "has this student passed skill S" on every plan or page. One indexed lookup beats a verdict walk.
3. The rubric pass (DL-11 c) is a teacher write, which needs a home anyway.

Writers: `record_check` for auto passes (in the same transaction, from the verdicts plus the document's primary block), and the grading RPC for teacher passes. **A pass is never deleted except by account purge.** It is STUDENT-DERIVED, so data-map + retention-policy are updated in the migration's commit (BE-8 / CLAUDE.md).

**DL-13 Who reads the pass in this arc (P1: a primitive needs a caller).**
**Recommend:**
- (1) **D66 tier selection** in mixed practice, which Zan ruled into "ONE slice with the DoL-passed signal". Before a pass, `mixed_plan` serves D–C templates of that skill. After it, P–E are added and D–C stay as maintenance (their D66 ruling 3). Untagged templates are never filtered, so chain 1 is unchanged.
- (2) the student's own DoL state on the activity ("Passed" on the section).
- (3) a "DoL passed" mark in the teacher's class progress view (one column; no new page).

D67's tracker is the next consumer and stays its own arc.
D66 storage: a `practice_item.tier char(1)` column, written by the importer. `fingerprintBankItem` includes `tier` ONLY when present, so untagged items keep their fingerprints and a re-import of chain 1 writes nothing.

### Targeted practice

**DL-14 Targeted practice between attempts.**
Options:
- (a) build it in this arc: after a failed attempt 1, offer "Practise first", up to N items from the primary skill's ratified bank whose `mis.*` intersect the ones attempt 1 showed, falling back to any items of that skill. This needs a `practice_item.misconception_ids text[]` column extracted at import (GIN index) and a `kind = 'targeted'` session on the mixed runner;
- (b) **a SECOND slice of this arc**, after the retake and the pass are live;
- (c) file it with a trigger.

**Recommend (b), and offered, never a gate.** A required detour before the retake would block a student whose skill has no ratified bank (today only chain 1 has one). The `misconception_ids` column ships in slice 1's migration anyway, because the authoring check below needs it.
**Authoring check (B-198), slice 1:** the importer warns, and fails under `--strict`, when a DoL binds a `mis.*` that no ratified template of the primary skill's bank binds. It applies only when that bank exists, since banks lag activities.

### The boundary, migrations and compliance

**DL-15 Letters to the curriculum side (one letter, after the rulings). B-209 and C-163 already settled items 1, 3 and 4 below in substance; item 5 is amended.**
1. Receipt of the sample. Agreement on `{checkpoint dol}` + `dol_skills:` (DL-1) and on block = item with the count rule (DL-2).
2. BE-2 lifted for DoL seed fences only, enumerated at import, with per-group caps (DL-3).
3. `where dol:` as the only spelling in an activity (DL-4), retracting C-123's unscoped form for activities.
4. An unseeded DoL gets no retake (DL-5), so the DoLs they want retakeable need a seed fence. Plus the dry-run result for the 21 live files under DL-2.
5. The rubric pass (DL-11) and whether they want an authored threshold later.
6. The capability row: `dol_retake` (`reached_by: heading marker`; capabilityFacts gains a heading-marker join because it joins only fences and inline grammars today) and the `seeded_data` facts change (derived/where in activities). Their pin bump follows after we push (CLAUDE.md B14).

Their sample also asks whether a `gap_equation` gap accepts a seeded `{{=expr}}` answer with `!mistake` bindings. That is a fact to check and answer in the same letter, not a decision.

**DL-16 Migration and deploy shape.** One migration (0069) carrying:
- `record_check` with `p_max_attempts`;
- `dol_pass` + its RLS (owner-student read, teacher read via the class helpers);
- `practice_item.tier` + `misconception_ids`;
- the `mixed_plan` tier filter;
- **the `mixed_item_for_check` return shrink carried in TODOS** (its trigger fired at 0068 and was missed; this IS the next mixed-practice migration).

Then re-bundle both servers and redeploy get-activity + check-activity, migration FIRST (CLAUDE.md ordering rule). The SPA push comes only after the migration is live (OV-7). verify-0069, plus re-run verify-0066 (TODOS asks for it after the shrink).
Compliance: `dol_pass` is a new student-derived table, so data-map + retention-policy go in the same commit. A retake is a second `section_checks` row, the same data class `free` mode already stores without limit, so it adds no new category. The 0035 prune-arming checklist gains a line: "dol_pass makes pruning attempt rows safe for the pass signal; re-check FT-9."
**Recommend as written.**

## Slices (if ruled)

1. **Retake + pass + D66 selection:** DL-1…13, DL-15…17. One migration, two redeploys, the importer, the viewer.
2. **Targeted practice** (DL-14 b), on the mixed runner.

## Not in scope

- A teacher "grant another retake".
- Printing form 2.
- Per-locale DoL variants (TODOS C-82).
- The D67 tracker.
- Video (D64).
- Any change to `free`/`locked` outside a DoL section.

## Eng review — 2026-10-24 (`/plan-eng-review`): DE-1…DE-19 ALL RULED AS RECOMMENDED by the author, 2026-10-24

Reviewed against code at main 72ba14e6. There are two passes: this session's own, plus an outside voice (a Plan subagent; Codex isn't installed). The outside voice's three critical claims were each verified against the code before they were adopted (cited inline). **Five P1s change the ruled design itself** (DE-1…DE-5). They are amendments to DL-6, DL-7, DL-8, DL-12 and DL-16, not implementation detail. Nothing is built.

**Rulings (author, 2026-10-24, in this session):**
- DE-9: "Day + grade (Recommended)".
- DE-11: "Copies use source (Recommended)".
- DE-1…8, DE-10, DE-12…19: "All as recommended".

Where a DE item conflicts with a DL text above, **the DE item wins**: it amends DL-1, DL-6, DL-7, DL-8, DL-10, DL-12, DL-13 and DL-16 as stated. The curriculum side needs a letter for DE-8, DE-9, DE-12 and DE-13, because they change which DoLs get a retake and when.

### Architecture

**DE-1 [P1] (confidence 9) The attempt and form state cannot ride on get-activity as DL-6 wrote it.** Four defects share one cause:
- (a) **Form 2 appears on the same day.** DL-6 serves form n = checks + 1, so a reload straight after attempt 1 shows form 2's numbers a day early, and restore fills them with form 1's answers and verdicts.
- (b) **A browser keeps form 1 for a year.** get-activity marks a response `no-store` only when `meta.seedVars` is non-empty (`get-activity-handler.ts:554`). An activity whose only seed is the DoL's section seed would be served `private, max-age=31536000, immutable`, so after attempt 1 the browser keeps showing form 1.
- (c) **A lookup keyed on the token is unsafe.** The token's `sub` is read unverified and is "NEVER an authorization input" (`server/jwt.ts:7`), so a lookup keyed on it would break G2.
- (d) **Restore uses the wrong seed and leaks solutions.** Restore regrades with the activity-wide `serveSeed` only (`check-activity-handler.ts:529-536`), so an attempt-2 row is rebuilt against form 1's values. Restore also recomputes `solutions`, so a reload after attempt 1 would leak them, which DL-8 forbids.

**Recommend:**
- A user-scoped RPC `my_dol_state(version_id)` (runs as the caller: attempts, attempt-1 practice day, passed) is called by get-activity for a document with a DoL.
- **Form served:**
  - 1 while no attempt exists;
  - 1, FROZEN, after attempt 1 until the retake day;
  - 2 from the retake day on;
  - the attempt-2 form after that.
- Every DoL document is `no-store`: widen `isSeeded` to "has a DoL".
- Restore rebuilds each row with **that row's form** (form = `attempt_number`), and applies DL-8's solution rule exactly as a check does.

**DE-2 [P1] (confidence 9) The DoL is not its own check group (DL-1 says it is).** A checkpoint's Check covers every section since the previous checkpoint, INCLUSIVE (`checkGroups.ts:8-11`), and `single` ignores every marker (`checkGroups.ts:72-73`). So a `{checkpoint dol}` after plain sections shares their Check, and under `single` it merges into the one end-of-activity Check.
The 21 live files happen to put `{checkpoint}` on the Lesson, so their DoL is alone. Nothing makes that so.
**Recommend:**
- `dol` closes the run before it (an implicit checkpoint ahead of it).
- The DoL is its own group in EVERY mode.
- The DoL's allowance (DL-7) overrides the activity's `submissionMode` for that section only.

**DE-3 [P1] (confidence 10) Swapping `p_locked` for `p_max_attempts` takes checking down for the deploy window.**
- The live function passes `p_locked` by name (`supabase/functions/check-activity/index.ts:107`), and the migration is applied before the redeploy. Dropping the parameter makes every check fail until the redeploy.
- 0059 solved exactly this with a DEFAULT (`0059:16-19`).

**Recommend:**
- ADD `p_max_attempts int default null` and keep `p_locked` (1 still means lock) for one release.
- The client's new form field is OPTIONAL on the server, because the SPA ships last (OV-7).

**DE-4 [P1] (confidence 9) DL-6's two new 409s, decided in the handler, break replay and race on the attempt number.**
- **Replay:** a lost-response retry of attempt 1 would get `dol_form_stale` instead of its replay. The handler's own rule is that a lost-response retry must REPLAY, not 409 (`check-activity-handler.ts:779-783`, OV#9).
- **Race:** two tabs both serving form 1 both grade form 1, and `record_check`'s `max+1` gives the second one attempt 2. The retake is then burned on form-1 numbers and skips the next-day gate.

**Recommend:**
- The handler passes `p_expected_attempt` (the form it graded) and `p_retake_not_before` (a date).
- `record_check` refuses AFTER its replay lookup, in the same transaction, with `dol_form_stale` or `dol_retake_not_yet`.

**DE-5 [P1] (confidence 9) `dol_pass.check_id` must not cascade.** `check_grades` cascades from `section_checks` (`0034:78`), and the prune deletes superseded check rows. A cascading FK would delete the pass along with its check, which is the very harm DL-12 exists to prevent.
**Recommend:**
- `on delete set null`.
- The row's own `activity_id`, `version_id` and `passed_at` carry the evidence.
- verify-0069 pins it by deleting a check under a pass.

**DE-6 [P1] (confidence 8) Two seed scopes need their own plumbing, and the section table is an answer leak if it's served.**
- get-activity strips only `meta.seedVars` (`get-activity-handler.ts:519-524`). A `Section.dol.seed` holding the row table (which contains answer values such as `k`, `g`, `a`, `b`) would ship to the student.
- Substitution, grading, `applyServeShuffles` and `servedOrder` all take ONE document-wide seed and value map (`check-activity-handler.ts:705-720`).

**Recommend:**
- Strip `Section.dol.seed` at serve, with a guard bound to the RESPONSE and mutation-tested.
- Per-section value maps and a per-section seed override for shuffles, ordering, grading and restore.
- The importer refuses a section variable that shadows an activity variable's name.

### Code quality

**DE-7 [P2] (confidence 8) Who computes "primary right".** `record_check` is SQL and can't map blocks to blank ids cheaply.
**Recommend:**
- The handler computes `primaryCorrect` (every verdict of the primary block `correct`) and passes `p_dol_primary_correct`.
- `record_check` writes `dol_pass` only when that is true AND the activity's `primary_skill` is set AND `dol_grants_pass` is true.

**DE-8 [P2] (confidence 8) A seeded DoL can earn a retake whose primary item never changes**, for example when the seed reaches only the review item. That measures memory, the reason DL-5 refuses retakes.
**Recommend:** a retake is granted only when a section-scoped variable reaches the PRIMARY block. Otherwise it gets one attempt, and the importer warns.

**DE-9 [P2] (confidence 7) Rubric-primary DoLs: the retake can open before the teacher has graded attempt 1**, so the student retakes with no correction. That breaks the check → correct → parallel-check loop C-163 cited.
- (a) For a rubric primary, the retake opens on the retake day AND after a released grade on attempt 1.
- (b) As ruled: the retake day only.

**Recommend (a).** ⚠ This is an author call, and it goes in the letter.

**DE-10 [P2] (confidence 9) D66 would hide P–E templates with no pass able to exist.** No live file has `{checkpoint dol}` yet, so once tiers are stored, every tagged skill would serve only D–C to every student.
**Recommend:** filter a skill only when at least one pass-granting DoL activity for it is live.

**DE-11 [P2] (confidence 9) "Teacher-made activity grants the pass" (the DL-10 amendment) can never fire, and Bank copies never grant.**
- `primary_skill` is importer-only (`0066:101-126`).
- `copy_bank_activity` copies neither `primary_skill` nor any flag (`0054:296-305`).

So a colleague teaching from a copied DoL produces no passes. 0066's `mixed_taught` has the same gap today.
**Recommend:**
- Delete the teacher-made branch: a DoL grants a pass only through a catalogue skill.
- Resolve a COPY's `primary_skill` and `dol_grants_pass` through `copied_from_activity_id` at record time.

⚠ This is an author call. *(Corrected at build, 2026-10-25: 0066's `mixed_taught` ALREADY resolves copies through `copied_from_activity_id`, so there is no sibling gap; the TODOS entry filed at review was withdrawn.)*

**DE-12 [P2] (confidence 8) `dol_grants_pass` is a cross-file property.**
**Recommend:**
- The importer computes it from the SKILL REGISTRY's declared part count, over the DB's rows plus this batch. A batch alone can't see its siblings.
- Only the part at position = declared count is flagged, so a missing final part flags nothing and an earlier part can never be "last".
- Recomputed on every run, path-only, and reported in the import summary.

**DE-13 [P2] (confidence 8) A retake can draw attempt 1's row.** A group that filters to 8 rows makes the same form 1 time in 8.
**Recommend:**
- Form 2 picks a different row per group.
- A group with 1 row can't vary. If every group reaching the primary block has 1 row, there is no retake (see DE-8).

**DE-14 [P2] (confidence 8) An empty or half-answered check burns a DoL attempt.** Unanswered items simply have no verdict (`grading/index.ts:8-13`).
**Recommend:** reuse flow-modes D3's inline confirm, saying "Attempt 1 of 2" and how many items are unanswered.

**DE-15 [P2] (confidence 9) A teacher can't undo a wrong tick.**
**Recommend:**
- A `source = 'teacher'` pass can be removed by a teacher of that student, and is audited.
- An auto pass can't be removed.

**DE-16 [P2] (confidence 7) Teacher views show the WORSE attempt.** A pass on attempt 1 followed by a failed retake shows a fail beside "DoL passed": class progress, first tries and the queue all read the latest attempt.
**Recommend:** a DoL's cell in class progress reads "Passed" whenever `dol_pass` exists. The other readers are unchanged, and they label DoL rows "First try" or "Retake".

### Tests

The test map, as diagrammed for the review, follows. "Exists" means existing coverage that will be extended.
```
IMPORT  dol parse/refusals ........ [GAP] markdownToTiptap.test (DL-1/2/4, DE-2, DE-6 shadow)
        enumerate per group+cap ... [GAP] bankSeed tests extended (DL-3, DE-13 1-row)
        dol_grants_pass ........... [GAP] batch-import test: 3-part skill, partial batch (DE-12)
        live 21 dry run ........... [GAP] --strict dry run (DL-2) — manual, recorded
SERVE   strip Section.dol.seed .... [GAP][CRITICAL] response-bound guard, mutation-tested (DE-6)
        form state machine ........ [GAP] handler tests: 0/1-frozen/1-open/2 + no-store (DE-1)
        \seed{} in latex .......... [GAP] substitute.test + print (DL-17, DE-19)
CHECK   expected-attempt/replay ... [GAP] verify-0069 + handler: replay wins, race refused (DE-4)
        deploy window ............. [GAP] verify-0069: old named call still resolves (DE-3)
        solutions withheld ........ [GAP] check AND restore paths (DL-8, DE-1d)
        pass write rules .......... [GAP] verify-0069: auto/teacher/untick/flag false/copy (DE-5,7,11,15)
D66     tier filter gate .......... [GAP] verify: no pass-granting DoL -> unfiltered (DE-10)
E2E     [->E2E] attempt1 -> frozen -> next day -> form 2 -> pass (clock-faked lane)
```
Gaps: 14, of which 1 is CRITICAL (the answer leak). There are no tests to retire.

### Performance

**DE-17 [P2] (confidence 7) Row tables inflate the cached template.** The cache keeps the template, specs included (`get-activity-handler.ts:507-511`), and parses it on every open. At the 10,000 cap × ~6 names that is ~500 KB [estimated]. The sample needs 140 + 120 rows, ~10 KB [estimated].
**Recommend:** store at most 500 valid rows per group, a deterministic sample at import.

The `my_dol_state` call costs one indexed RPC per open, and only for a DoL document.

### Also found

**DE-18 [P2] (confidence 8) Print and editor.**
- Print derives values from `print:{activityId}:v{n}`, so it must also derive section seeds and `\seed{}`, or a printed DoL shows letters.
- Bank copies are editable, so `tiptapToActivity` must round-trip `Section.dol`, its seed fence and `\seed{}`, guarded by a round-trip test.

**DE-19 [P3] (confidence 7) Unbundle 0069.**
- The `mixed_item_for_check` shrink goes in its OWN migration file, applied in the same sitting, so a regression in one doesn't roll back the other.
- `practice_item.misconception_ids` moves to slice 2, its real consumer. Slice 1's B-198 import check reads the bank documents directly.

**DE-20 [note] Not re-litigated.** The outside voice's strategic flag (the trigger hasn't fired, and slice 1 is large) was already ruled by the author, so it is recorded only. Its "next practice day" point resolves as C-163 framed it: D43 counts calendar days in the class zone, and C-164 item 4 accepted the owner's zone. So no further departure.

### Failure modes (silent ones flagged)

- **Answer table served** (DE-6): silent, critical. Guarded by the response-bound test.
- **Prune un-passes students** (DE-5): silent, critical. Guarded by verify-0069.
- **Deploy-window outage** (DE-3): visible as a check error. Guarded by the default parameter.

The remaining paths fail visibly: a 409 with copy, or an importer error.

### Worktree parallelization

Lane A: schema + importer (packages/schema, packages/app/src/lib, scripts). Then Lane B: server + viewer (packages/viewer). Then Lane C: migration + verify (supabase/). B depends on A's schema. C can start with A. Lanes: 2 parallel, 1 sequential.

### Implementation Tasks (post-ruling; slice 1)

- [ ] **T1 (P1)** — schema: `Section.dol`, the seed scope, `RubricCriterion.level`, plus the importer's parse, refusals, enumeration, row sample and `dol_grants_pass` (DL-1…4, DE-2, DE-6, DE-12, DE-13, DE-17). Verify with the app and importer tests, then the `--strict` dry run on the 21.
- [ ] **T2 (P1)** — 0069 (shrink only) + 0070 (D65):
  - `record_check` with `p_max_attempts`, `p_expected_attempt`, `p_retake_not_before` and `p_dol_primary_correct`, all defaulted;
  - `dol_pass` (`on delete set null`) + RLS + untick;
  - `my_dol_state`;
  - `activities.dol_grants_pass` + guard;
  - `practice_item.tier` + the gated filter;
  - data-map + retention.

  Verify: verify-0069, verify-0070, re-run verify-0066.
- [ ] **T3 (P1)** — server: form state, `no-store`, the per-section seeds and strip, restore by form, solution withholding, primary computation, copies resolved through `copied_from_activity_id`. Verify: handler tests, the mutation-tested response guard, then both bundles regenerated.
- [ ] **T4 (P2)** — viewer: the frozen state, "Try a new version" and "available tomorrow", the D3 confirm, the Passed mark. Verify: an e2e lane with a faked clock.
- [ ] **T5 (P2)** — teacher: the grading tick with base-level prefill, untick, and the class-progress Passed cell. Verify with app tests.
- [ ] **T6 (P2)** — print + editor round-trip of `Section.dol` and `\seed{}`. Verify with round-trip and print tests.
- [ ] **T7 (P2)** — capability facts (heading-marker join) + `pnpm facts:capabilities` + the letter; their pin bump comes after the push.

### Unresolved decisions

None. All 19 were ruled 2026-10-24.

## As built — slice 1 (2026-10-25; bdb2f347 … 7b685b58, unpushed)

T1–T7 are built, and `pnpm verify` is green. 0069 and 0070 are verified on the LOCAL stack (verify-0070 7/7, verify-0066 10/10, verify-0040/0058/0059/0067/0068 green). The live steps are in STATE.md.

Each guard written in this slice was mutation-tested: red on the reverted code, green on the fix.
- verify-0066 B9: the 0069 key set.
- verify-0070: the next-day rule.
- The response-bound strip of the DoL table (DE-6).
- Withheld solutions, on check and on restore (DL-8).
- The fresh-start clear on a retake (DL-9).
- The auto-pass guard on the teacher tick (DE-15).

**Where it differs from the text above:**
- **DE-12 is computed by the DATABASE, not stamped by the importer.** `dol_pass_skill(activity)` reads the live parts of the skill plus `skill_part_count` (the registry's `= n`, which `--skills-registry` mirrors for every id). A stored flag goes stale whenever a sibling part is imported; a computed one cannot. There is no `activities.dol_grants_pass` column.
- **Groups are linked-variable components, finer than items.** The sample enumerates as three groups (primary 140/252; `{c, r, k}`; `{d}`), not the curriculum checker's two. It yields the same set of forms (15 × 8 = 120).
- **The wire's DoL state** is `{ allowance, attempts, form, retakeOpen, passed, markFirst }` on the served section. `markFirst` drives the "once your teacher has marked this" copy. Skill ids and the seed table never reach the student.
- **The prefill's base level is `A`** when any line is tagged `A` (nz-ncea's Achieved), **else the first tagged line's level** (`baseLevelOf`, lib/dolPass.ts; amended 2026-11-19 so a teacher's own level words get the prefill too). The note under the tick names the level it used.
- **Teacher-side DoL code lives in lib/dolPass.ts,** not lib/grading.ts, which reaches the student shell. The shell is at 157.8 of its 158 KiB cap.
- **The read bundle is 1,127 KiB** (cap 1,500). The growth is mostly its inline sourcemap; the code grew ~5 KiB, and the grader stays out of the read path (server/dolPrimary.ts).

**Not done here:**
- *(Done 2026-10-30, author's yes after the pin landed:)* the catalogue-authoring prompt teaches the DoL grammar, with a test that imports a DoL written exactly as taught.
- Slice 2 (targeted practice, DL-14).
- A teacher "grant a retake" (DL-7).

## GUI amendment 2026-11-12 (the "every feature ships with a GUI" rule)

The DoL was import-only: `SectionBreak.ts` carried the `dol` attr so a save kept it, but nothing set or cleared it. **Ruled 2026-11-12, D-1…D-7 all as recommended.**

- **D-1** A "DoL" checkbox beside "Checkpoint" on the section break; ticking it opens a panel under the break, loaded as its own chunk.
- **D-2** A DoL is always a checkpoint (ticked and locked on). One per activity: every other break's box is off while one exists. Clips are already refused in a DoL (videoPlacement). The item-count and first-skill rules moved out of `dolImport.ts` into `lib/dolRules.ts`, shared with the panel; the importer's messages are unchanged.
- **D-3** Skills, one per gradable item, the first deciding the pass. On a Bank copy whose DoL came with skills they are shown by name (`skill_label`) and not editable (curriculum data). Otherwise each is picked from `skill_label`. A count mismatch is reported, never blocks a save.
- **D-4** An existing seed's tables ride along untouched and are summarised ("N versions"); a DoL made in the app has none, so one attempt. Writing a DoL's own numbers in the app is in TODOS with a trigger (it needs the fence source stored: a schema change and both redeploys).
- **D-5** Every save re-decides `retake` from the page (`stampDolRetake`, serialize): an edit that takes the seeded numbers out of the primary item can't keep a retake that re-asks them. Unticking a seeded DoL asks first and drops its seed.
- **D-6** The panel says whether a pass can be recorded: an own activity's DoL never records one (DE-11); a copy's counts "if this activity is that skill's final part" (`dol_pass_skill` isn't callable from the browser, by design).
- **D-7** The GUI roster row is now a file marker; the TODOS gap closed.

### As built

- `lib/dolRules.ts` (`collectSeedRefs`, `dolRetakeFrom`, `dolItems`, `stampDolRetake`, `dolShapeProblems`), `lib/dolPanelWords.ts`, `lib/skillLabels.ts`, `editor/nodeViews/DolPanel.tsx`; `SectionBreakView` gained the checkbox, the lock and the remove confirm; the editor loads `copied_from_activity_id` and passes it through `SectionBreak` storage.
- **A fresh DoL is not saved until its first skill is picked**: `SectionDol` needs one, so serialize drops a skill-less marker. The panel says so. No schema change was made.
- **A DoL added to a Bank copy in this sitting stays editable**; after a reload its skills show read-only like any copy's.
- App-only: no schema field, migration, bundle change or deploy. Guards mutation-tested (the save restamp, the two-row rule, tick-sets-checkpoint, no blank skills written, the checkpoint lock, the remove confirm).
- **Fable review 2026-11-12 (all fixed, each mutation-tested):**
  - P0: an activity-level seeded variable inside a DoL made in the app would reach students as braces and grade against nothing (the server fills a DoL from its own numbers only). The panel now calls it out (`activityVarsInDol`, the importer's DL-4 rule); the editor passes the activity's seed names through `SectionBreak` storage. It warns rather than blocks, as the seed panel does.
  - P1: a leftover importer marker (`{ pending: true }`, a file with DoL problems pasted in) got skills but no `retake`, so it never saved. The panel now writes the stored shape.
  - P1: clearing a seeded DoL's only skill wrote `skills: []`, and the save dropped the DoL with its numbers. It now keeps the last skill and says so.
  - P2: the copy lock reads `isCopy` live; a cleared middle skill closes up so numbering matches items.

## GSTACK REVIEW REPORT

| Review | Trigger | Why | Runs | Status | Findings |
|--------|---------|-----|------|--------|----------|
| CEO Review | `/plan-ceo-review` | Scope & strategy | 0 | — | — |
| Outside Review | native fallback (Plan subagent; Codex not installed) | Independent 2nd opinion | 1 | unavailable (outside); in-host completed | 17 findings, 3 critical (all verified), 10 adopted as DE items |
| Eng Review | `/plan-eng-review` | Architecture & tests (required) | 1 | issues_open → all ruled | 19 issues (all ruled as recommended 2026-10-24), 2 critical gaps (each with a ruled guard) |
| Design Review | `/plan-design-review` | UI/UX gaps | 0 | — | — |
| DX Review | `/plan-devex-review` | Developer experience gaps | 0 | — | — |

- **OUTSIDE COVERAGE:** Codex is not installed, so there is no external provider. The native in-host fallback completed within its 5-minute window: 17 findings. Its three critical claims were verified against `checkGroups.ts:8-11`, `get-activity-handler.ts:554` and `check-activity/index.ts:107`.
- **VERDICT:** ENG REVIEWED. All 19 findings were ruled as recommended (2026-10-24), so the design is ready to build as amended. The issues are mapped to tasks T1–T7, not left open.

NO UNRESOLVED DECISIONS
