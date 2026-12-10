# Number facts: smaller times-table skills, factors, rounding and powers of 2 (design pass)

> **Doc status (checked 2026-12-10): SHIPPED.** R6 (0119), the importer slice (0120), the factors slice (0121) and the teacher's note (0122) are LIVE; PR #101 (revision 159042e7) is merged and IMPORTED live 2026-12-10. The per-family response ceiling (0123, C-206's ask-back) is LIVE (applied 2026-12-10 at the author's request; verify-0123 and the ten scripts reading what it restated green on live). PR #102 was cleared (B-268), merged as 4b629c4 and IMPORTED live 2026-12-10 (revision c16e11b0: 21 families, 1198 facts, 187 aliases; factors judged as sets with 20 s / 30 s ceilings; verify-0120, -0121, -0123 green on live). Both revisions are in; nothing is owed on either side. See "As built — the per-family ceiling".

**Source:** the author, 2026-12-09, relaying their Head of Department's
rulings, which the author keeps because they fit the school's goals. They are
requirements: where a platform or curriculum constraint pushes on one, this
doc says so and does not re-scope it. Read on 2026-12-09: our expander
(`packages/app/src/lib/factScope.ts`), the sprint (0050), the probe (0045,
0047), and the curriculum side's `fact-scope-registry.json` and
`decision-log-additions.md` on their `main` at `44318b4` (registry revision
`2d20d8c9…`, graph v0.19.12). The first draft's Fable review is folded in
(see "Review").

## The requirements (ruled)

**R1 · Multiplication as three families, each fact once, in its earliest
group** (the author, 2026-12-09: 2×7 goes in the 2s and is not repeated in
the 7s; 6, 8, 7 and 12 merged because separately the last groups were too
small):

| Family | Facts (turnaround: 3×4 and 4×3 are one fact) |
|---|---|
| 2, 5, 10, 11 | 38 |
| 3, 4, 9 | 18 |
| 6, 7, 8, 12 | 10 |

Factors 2–12, as today (66 facts in all).

**R2 · Division as three families, BY DIVISOR** (the author: some students
don't connect division with multiplication, so "÷ 7" is practised and judged
as a table of its own; 21÷7 sits with the 7s, 21÷3 with the 3s):

| Family | Facts |
|---|---|
| ÷ 2, 5, 10, 11 | 44 |
| ÷ 3, 4, 9 | 33 |
| ÷ 6, 7, 8, 12 | 44 |

Divisors and quotients 2–12, as today (121 facts in all).

**R3 · Factors: students LIST all the factors** of each number, two families:
**1–20** and **21–40**. Typed recall of the whole set, in number facts.

**R4 · Rounding to decimal places**, as a number-facts family.

**R5 · Powers of 2** up to 2¹⁰, as a number-facts family.

**R6 · Teachers choose which skills their class is assessed on** (the
author, 2026-12-09): a baseline runs automatically (the year's families, as
today), and a teacher can switch any skill off, or on, for their class.

## Who owns what

- **The families are the curriculum side's registry**, generated from their
  graph's `fact_scope` and CI-gated; we mirror it insert-only
  (`sync_fact_scope`). R1–R5 reach the platform through their regenerated
  registry; this repo does not add families itself.
- **These requirements overrule three of their D43 rulings** (their
  decision-log additions): item 29, one × family and one ÷ family "because
  splitting would add two families, and ten items, to every probe" (`:1281`);
  item 19, factors to mixed practice as multiple choice (`:1190`); item 33,
  powers of 2 out because "a calculator covers them" (`:1319`). Rounding to
  decimal places also falls outside their admission rule (a finite memorised
  set), so it needs a fixed set of questions (NF-4). The letter states these
  as the school's requirements, not as asks.
- **We own:** the expander's grammar and its allowlist of registry keys
  (strict: an unknown key stops the import), the answer format, the probe and
  sprint screens, and how students' history reads across a change of ids.

## What the platform has today, and what R1–R5 need from it

| Requirement | Registry shape | Platform change |
|---|---|---|
| R1 × in 3 families | Generated ranges with `exclude` (e.g. 3·4·9: x ∈ {3,4,9}, y ∈ 3–12 excluding 5, 10, 11, deduped by turnaround: 18 facts) | None to the grammar; history (NF-1) |
| R2 ÷ by divisor | Generated: divisor from the group, quotient 2–12 | None to the grammar; history (NF-1) |
| R5 powers of 2 | A new `power_of_two` operation, or a `listed` family of 10 | None if `listed` (NF-3) |
| R4 rounding | A fixed set of questions (NF-4); answers are one decimal, which the answer format already takes | None if `listed`; a new operation if generated |
| R3 list the factors | A family whose answer is a SET of numbers | **New: a "list of numbers" answer** in the probe and the sprint (NF-2) |

Facts the design rests on (each re-read 2026-12-09):
- A fact's id is `<family id>:<operands>` (`factScope.ts:735`). The sprint
  keeps no stored per-fact state: `fact_sprint_state` and `fact_sprint_log`
  are functions (0050:231, :420) that derive each step from `fact_attempts`
  and `sprint_attempts` by `fact_id`, seeded by probe judgments
  (0050:247-252). A family's label (fluent / not yet / not judged) comes from
  the latest probe's `families` snapshot (0050:319-345).
- An answer is one number: `^-?\d+(\.\d+)?$`, at most 8 characters
  (`FACT_ANSWER_RE`, `FACT_ANSWER_MAX`).
- `listed` families carry fixed display, spoken text and answer per fact, but
  no operands and no swapped form (`factScope.ts:609, 629-634`).
- The probe: one part of max(30, 5 × families) up to 40 items; above 40, two
  parts by `probe_parts`, each family min(8, its facts) items
  (`factScope.ts:938-960`). **Year 7 today: 8 families, one part of 40.**

## Consequences to state plainly

- **The Year 7 check gets much longer.** If every new family is Year 7: 16
  families, two sittings of about **125 items** in all (× 24, ÷ 24, factors
  16, rounding 8, powers 8, squares/cubes/roots 21, fractions/units 24).
  Fewer if some families start in Year 8. Each family gets 8 items, so the
  2·5·10·11 multiplication family (38 facts) and the two big division
  families (44) are sampled thinly. That is the check's rule; the sprint
  practises every fact.
- **The tables' history moves to new ids** unless NF-1's map carries it.
- **Their probe settings may need revisiting** (items per family, the
  two-part split, `sprint_working_families` = 2 with 16 families). Theirs to
  set; the letter names them.

## Decisions for the author (the HOW)

**NF-1 · Students' times-table and division history: carry it across.**
New family ids mean new `fact_id`s, so every student's sprint progress and
family labels would read as new.
- *Recommend:* the new registry revision carries an old → new id map (their
  generator knows both; 7×8 maps to its earliest-group family, 56÷7 to the
  ÷ 6·7·8·12 family), and the platform applies it inside `fact_sprint_log`
  and the family-label read, so progress carries over; the old ids go in
  their `fact-ids-retired.txt`. *Cost:* a new allowlisted registry key, a
  `FACT_GRAMMAR_REV` bump, one migration restating the two derivations, a
  verify script.
- *Alternative:* no map; every class re-sits the check after the import
  (students lose their place in the sprint until then).

**NF-2 · R3's answer: a typed list of numbers.**
New for both the probe and the sprint. Recommended shape:
- the student types the factors separated by commas or spaces, in any order;
  a "Done" ends the item (no auto-advance on a list);
- **right = exactly the set** (every factor, no extras, 1 and the number
  itself included); no partial credit, as with every fact;
- duplicates are ignored; a non-number token is a slip, not a wrong answer
  (the item asks again, as the sprint does for an untypeable answer);
- timing: the family's own criterion (theirs to set, longer than 3 s;
  e.g. 15 s for 21–40), and the response ceiling applies;
- stored as the sorted list (`1,2,3,4,6,12`), so the mirror's text `answer`
  column holds it; the answer check widens from one number to "one number, or
  for a list family, a sorted list".
- *Cost:* the biggest piece of this work: the expander (a list answer kind),
  the probe and sprint inputs and their grading, the teacher's results for a
  list item, and tests. Its own build slice, after the design is ruled.
- *Alternative:* multiple choice "select all the factors" (no new answer kind;
  but recognition, not the recall R3 asks for).

**NF-3 · R5 as a `listed` family of 10 facts** (2¹ = 2 … 2¹⁰ = 1024; display
"2⁶ = __", spoken "two to the power of six"). No grammar change.
- *Recommend:* yes. *Alternative:* a generated `power_of_two` operation (a
  grammar bump, no gain at ten facts). Whether 2⁰ = 1 is included is theirs.

**NF-4 · R4 needs a fixed set of rounding questions.**
A fact family must be a finite set to be mastered fact by fact. Recommend
asking them for a `listed` family of fixed questions per place (e.g. 3.476 →
1 d.p., 2 d.p.), sized like the others (20–40 facts), with half-way cases
(…5) included and their rounding rule stated.
- *Recommend:* `listed`, no grammar change. *Alternative:* a generated
  `round` operation over a declared set of numbers (a grammar bump).

**NF-5 · Teacher groups.** Put the six table families in the existing "Times
tables" group, and add a "Factors and powers" group for R3 and R5; rounding
joins "Fractions, decimals, percentages and units". Theirs to set; this is the
platform's suggestion.

**NF-6 · Order of work.** (R6 is independent and can go first; see
NF-11.)
1. This doc's NF rulings. 2. The letter: R1–R5 as requirements, NF-1's map,
NF-2's answer shape, NF-3 to NF-5. 3. Their regenerated registry, checked as
every revision is. 4. Our build, in two slices: (a) NF-1's map + the import of
R1, R2, R4, R5 (no new answer kind); (b) NF-2's list answer, then R3's
families. Each verified before its import. 5. Fixtures that name the table
families updated (`practice/demoResults.ts`,
`e2e/helpers/factsTeacherStub.ts`, `factsSprintStub.ts`, `factScope.test.ts`,
`FactsTeacher.test.tsx`, `FactsEntry.test.tsx`; no SQL or app logic hard-codes
the ids).
- *Recommend:* yes, after the UT-10 grid is live.

## C-201: the curriculum side's answer (2026-12-09), and B-266

Their reply (C-201; C-198 to C-200 went to another session) accepts R1–R5 as
the school's requirements, records the author's overruling of D43 items 29,
19 (factors), 33 (powers of 2) **and 27** (rounding as an unbounded
procedure), and settles everything this doc left to them. Where it differs
from the text above, this section wins.

- **Counts reproduce** through their expander: × 38/18/10, ÷ 44/33/44. All six
  are `xy` ranges with `exclude` (for ÷, x is the divisor). All 187 old ids map
  to exactly one new id.
- **Factors (R3):** generated, operation `factors`, shape `x` {min, max},
  `turnaround` false. Answer = the factors ascending, comma-joined, no spaces
  ("1,2,3,4,6,12"); exactly the set, no partial credit. Families
  `fact.factors.1-20` and `fact.factors.21-40`, 20 facts each, ids like
  `fact.factors.21-40:36`. List answers up to **20 characters**; every other
  family keeps one number and 8 characters. The typing warm-up includes the
  comma when a factors family is in scope (agreed in B-266).
- **History map (NF-1):** optional body key **`fact_id_aliases`**, a flat
  object old → new fact id, generated, append-only and carried by every later
  revision (a retired target is repointed, never chained). Example:
  `fact.mult.to-12:7,8` → `fact.mult.6-7-8-12:7,8`,
  `fact.div.to-12:56,7` → `fact.div.6-7-8-12:56,7`. Their ledger retires the
  two family ids. Our verify: every key a fact of revision 2d20d8c9, every
  value a fact of the new revision.
- **Years and scope:** the six table families keep source year 5, in Year 7's
  scope. Factors (both), rounding and powers of 2 are Y7 skills in **Year 8's**
  scope, so the start-of-Y7 check doesn't test what Y7 hasn't taught; a Y7
  teacher switches them on with R6. **Probe items: Y7 93 (69 + 24), Y8 146
  (74 + 72), Y9–10 162 (74 + 88)**; 8 items per family kept, each part may be
  its own sitting. (This replaces the "about 125" estimate above.)
- **Groups and parts:** the six table families in "Times tables"; new
  `group.factors-powers` "Factors and powers" (both factor families, powers of
  2), in probe part 2; rounding in "Fractions, decimals, percentages and
  units"; `sprint_working_families` stays 2.
- **Criteria (net seconds, 15 s ceiling):** factors 1–20 6 s, 21–40 10 s,
  rounding 5 s, powers of 2 3 s; tables keep × 3 s, ÷ 4 s.
- **Rounding (R4):** `fact.round.dp`, listed, 24 facts (12 to 1 d.p., 12 to
  2 d.p.), round half up, with half-way cases, carries and a
  not-rounding-twice case; answers are authored strings (never recomputed with
  floats).
- **Exact-text answers (their ask-back, agreed in B-266):** an optional
  listed-family key **`answer_match`**: `"number"` (default, today's CR-18
  numeric check) or `"text"` (the typed answer must equal the authored string
  after trimming spaces, so "3" is wrong for 2.997 to 2 d.p.). On
  `fact.round.dp`, so all 24 facts ship. A generated family carrying it stops
  the import.
- **Powers of 2 (R5):** `fact.pow2`, listed, 2¹ … 2¹⁰, display "2⁶ = __",
  spoken "two to the power of six"; 2⁰ left out.
- **Their work:** the `factors` operation and list answer in their generator,
  the alias builder, two ledger lines, strategy text for the 11 new families
  (item 18: required before the sprint runs). Process: they generate on a
  branch and send a pre-merge notice; we verify; they merge on our clearance
  letter, sent only once our side is live. Two revisions (tables, rounding and
  powers first; factors second) offered in B-266.

**Our build, in order** (replaces NF-6 step 4):
1. **R6**, per-class skill switches (NF-7…NF-11). Independent.
2. **Importer slice:** `fact_id_aliases` and `answer_match` on the importer
   allowlist, `FACT_GRAMMAR_REV` bump, the mirror carrying both, the sprint and
   probe-label derivations reading history through the aliases, the probe and
   sprint grading honouring `answer_match`, verify script.
3. **Factors slice:** the `factors` operation in our expander, the list answer
   (20 characters) in the check, the sprint and the warm-up (with the comma),
   and the teacher's results for a list item.

## R6 · a class's own choice of skills (the how)

Today `open_fact_probe(class, year)` allocates the check from the registry's
year scope for the year the teacher picks (`fact_probe_allocate`, 0047), and
the sprint works from the same year's families (`fact_sprint_families`,
0050). Nothing per class. R6 adds a per-class layer over that baseline. Pure
platform work: the registry and the curriculum side are untouched.

**NF-7 · The unit of choice is a family (a skill), not a single fact.**
"Don't test 7×8" alone would leave the family's verdict built on a different
fact set per class, and fluency labels would stop meaning the same thing
across classes.
- *Recommend:* families. *Alternative:* single facts (a much bigger screen,
  and per-class fact lists in the probe and sprint). TRIGGER to revisit: a
  teacher needs one fact left out of a family.

**NF-8 · Stored as overrides, the baseline stays live.**
A table `class_fact_family_choice (class_id, family_id, included boolean,
updated_at)`, holding only the teacher's changes; with no row, a family
follows the year's baseline. So when the registry adds a family to Year 7, a
class gets it automatically unless the teacher had turned it off. Written by
one audited DEFINER RPC through `is_class_teacher` (`class.update`, op
`facts_skills`); no client grant. Class settings, no personal data (data map
entry saying so). Refused on an archived class (A-3: the app hides it; the
RPC follows the class-settings pattern).
- *Recommend:* yes.

**NF-9 · A teacher may switch ON a skill from another year, and OFF any of
the baseline.** At least one family must stay on. "Reset to the year's
skills" clears the overrides.
- *Recommend:* yes (e.g. integers early for a strong Year 7). *Alternative:*
  off only (simpler, no cross-year families).

**NF-10 · Off means neither checked nor practised.**
- The check: an off family gets no items; the probe's length follows the
  chosen families with the same rule (max(30, 5 × families); two parts above
  40), so switching skills off shortens it. An open check keeps what it was
  opened with (a probe snapshots its families); changes apply from the next
  check.
- The sprint: an off family is not worked on or reviewed; its students'
  history is kept, and switching it back on resumes where they were.
- The teacher's results show an off family as "Not assessed for this class"
  (kept visible, greyed), never as a gap.
- *Recommend:* yes. *Alternative:* off for the check only, still practised
  (the sprint would then practise a skill the check never judges, so its
  label stays "not judged").

**NF-11 · Where the teacher does it: the class's Today & practice page**,
in the number-facts settings, as a list of skills grouped as on the results
(Times tables, Factors and powers, …), each with a switch, the baseline ones
marked "Year 7", a "Reset to the year's skills" link, and the check's new
length shown live ("The check will be 48 questions"). Optimistic save with a
visible saved state; the GUI rule is met by the page itself.
- *Recommend:* yes. *Cost of R6 in all:* one migration (the table, the RPC,
  `open_fact_probe` / `fact_probe_allocate` and `fact_sprint_families`
  restated to apply the choice), a verify script, the settings panel, tests.
  Independent of the curriculum letter: it can be built before their new
  registry lands, and it works for today's families too.

## Review

A Fable review (2026-12-09) of the first draft found four blocking errors,
all corrected: sprint state is derived, not stored (so history needs a map,
not a copy); Year 7's probe is one part of 40 today and grows into two parts;
the tables split as generated ranges, without `listed`; and their item 33 had
ruled powers of 2 out. The draft also recommended moving rounding and factors
to mixed practice and keeping one × family; the author ruled those were
substance changes to the HoD's requirements, and this version keeps the
requirements as given.

## As built — R6 (2026-12-09)

Migration **0119_class_fact_skills.sql** + app; one Fable review, every finding
folded in or listed here.

- **Storage:** `class_fact_family_choice (class_id, family_id, included)`,
  no client grants; `class_fact_families(class, rev, grammar, year)` is the one
  effective list (a choice wins, else the year's scope; a NULL class = the
  baseline). Both `fact_probe_allocate` functions take `p_class_id` (default
  NULL; the old signatures dropped, `service_role` grants kept), and
  `open_fact_probe`, `fact_probe_overview` and `fact_sprint_families` pass the
  class. Every sprint path (practice, the teacher's sprint overview, the D68
  panel) reads `fact_sprint_families`, so one restatement covers practice.
- **Differences from NF-8, from the review:** a choice is kept as a row even
  when it equals the viewed year's baseline (a row applies to every year;
  deleting it would silently flip the skill back on in another year). Only
  "Use the year's skills" deletes. And no year may be left with nothing on
  (`last_skill` checks every year, because daily practice runs on the last
  snapshot's year, not the year on screen); the class row is locked for the
  check. A repeated identical choice writes no audit row; the year must be
  7–10. A switched-on family in no `probe_parts` group goes in part 1 of a
  two-part check instead of dropping out.
- **Where (NF-11, changed):** a "Number facts skills" panel of its own on the
  Practice page (`practice/SkillsPicker.tsx`), shown whether or not a snapshot
  is open, with a year choice defaulting to the last snapshot's year (the one
  daily practice uses). The snapshot opener's per-year lengths count the
  class's skills and point to the panel. A switch re-reads the overview and
  remounts the practice panel; "Saved" only after the re-read succeeds; one
  save at a time per skill. The later-year mark reads "not in this year's
  list" (the inverse of NF-11's "Year 7" badge).
- **Not built, filed:** NF-10's "Not assessed for this class" on the results
  (a snapshot's results list only the families it asked; showing switched-off
  ones needs the results read to know the class's choice). TODOS, with its
  trigger.
- **Proof:** verify-0119 (posture; the effective list, overview counts and
  skills, the opened check and the sprint all following a choice; rows kept
  across years; the last-skill rule across years; reset and its audit; who may
  change it), mutation-tested four ways (override ignored, sprint reading the
  year scope, delete-on-baseline, viewed-year-only last-skill), each red then
  green. verify-0045 and -0047 updated for the new signature and the
  overview's `skills`. Unit tests for the panel (each mutation-proven) and its
  page wiring. Browser check on the playtest stack: switching Division off took
  Year 7 from 40 to 35 facts, reset brought it back, the table left empty.

## The importer slice: design pass and rulings (2026-12-09)

Five decisions put to the author before the build; all yes, with item 3 amended:

1. **Labels across a split.** A family the student's latest check did not ask
   takes the label of the old families its facts came from (through the
   aliases) when they all agree; otherwise "not judged". This holds until the
   class's next check.
2. **A teacher's choice on a retired family carries over.** The choice applies
   to the families its facts moved to. A choice on the new family itself wins.
   A carried choice is ON when any source family was switched on, and OFF only
   when every source family was switched off. Otherwise there is no carried
   choice, and the year's baseline applies.
3. **Text match: a missing leading zero is accepted** (the author: "fair to
   accept no leading 0 as well"). ".4" = "0.4" and "-.4" = "-0.4"; everything
   else must match the authored string after trimming spaces, so "3" and
   "3.0" are wrong for "3.00". This amends B-266. **The curriculum side
   accepted it in C-204**: the rounding items exist to catch a dropped
   trailing zero, while a missing leading zero is a writing habit. Our
   clearance letter for #101 (B-267) states the rule.
4. **The match travels on each check and practice item** as
   `"match": "text"` (absent = number), so an open check keeps its grading and
   the browser never reads the mirror.
5. **Mirror gates.** `sync_fact_scope` refuses an alias whose value is not a
   fact of the revision, or whose key still is one. Together these make a chain
   impossible, so every reader does one lookup. Two checks are left to
   verify-0120 because sync cannot answer them without refusing a fresh stack
   or a re-mirror: whether every key was a fact of an earlier revision, and
   whether any alias was dropped since an earlier one.

## As built — the importer slice (2026-12-09)

Migration **0120_fact_aliases_answer_match.sql** + app + importer. Each piece
was reviewed by Fable (SQL, then app); the findings are folded in below.

- **Mirror:** `fact_scope_alias (rev, grammar, old_fact_id, new_fact_id)`,
  insert-only, RLS forced, no client grants, FK from each value to a fact of
  its revision. `fact_scope_family.answer_match` is `number` | `text`, not
  null, default `number`, and `text` only on a listed family.
  `sync_fact_scope` mirrors and compares both (a re-mirror with a changed or
  dropped alias is refused as divergent) and returns `schema: 4`. The importer
  refuses a registry carrying either key against an older function, and its
  dry run prints the alias count and marks text families.
- **Expander:** `FACT_GRAMMAR_REV` 1 → 2. `fact_id_aliases` (a body key) and
  `answer_match` (a listed-family key) are on the allowlist. The expander
  checks the same alias rules as sync, and refuses `answer_match` on a
  generated family. The mirror always carries `answer_match` and a sorted
  `aliases` list. Today's registry expands with no aliases and every family
  `number`, but the grammar bump means the next import run re-mirrors it as
  grammar 2.
- **History:** `fact_sprint_log(class, student, rev, grammar)` reports an
  attempt under a retired id as its new id and family: one lookup, with no
  chain to follow. Judgments are still made with the criterion the attempt
  was asked under. The 2-argument form is dropped; `fact_sprint_state` and
  `fact_sprint_families` (which every sprint path reads) pass the revision.
- **Labels (decision 1)** are computed in `fact_sprint_families`. The old
  fact's family is read in the latest check's own revision.
- **Choices (decision 2):** `class_fact_family_choices(class, rev, grammar)`
  is the one reader. `class_fact_families` uses it (so the check, the sprint,
  the panel and the last-skill rule all follow it), and so does
  `fact_probe_overview`'s `chosen`. Reset still clears every row, carried
  ones included.
- **Grading (decisions 3, 4):** `fact_answer_correct(typed, answer, match)` is
  the one SQL rule, used by `save_fact_attempts` and both inserts of
  `save_sprint_attempts`. The browser's `answersMatch(typed, answer, match)`
  applies the same rule again, which drives the sprint's miss and re-ask.
  `open_fact_probe` and `fact_sprint_entry` stamp `match` on items of a text
  family; `fact_probe_entry` and `fact_sprint_payload` pass it on. The
  on-screen correction shows the authored form.
- **Proof:**
  - verify-0120 covers:
    - posture;
    - the live aliases: values are facts, keys are retired, keys were facts
      of an earlier revision, revision 159042e7's keys are facts of 2d20d8c9,
      and the aliases are append-only;
    - sync's gates;
    - an end-to-end fixture rename: history, state, labels agreeing and
      disagreeing, carried and direct choices, and text grading in the check
      and in practice, including a re-ask.
  - The live alias rows are vacuously true until the first revision with
    aliases is mirrored.
  - Nine SQL mutations each went red, then green when restored (two more
    after the SQL review, below):
    - history ignores the aliases;
    - no label carried;
    - no choice carried;
    - text without the leading-zero allowance;
    - text graded as a number;
    - sync keeps a key that is still a fact;
    - check items lose `match`;
    - the practice save ignores `match`;
    - a carried OFF ignores an unchosen source.
  - Expander unit tests run against the curriculum side's revision-1 draft
    (159042e7…, PR #101 head fa2391d, kept as a fixture and not imported). The
    test reproduces C-203's counts and its 187 aliases, every key a fact of
    2d20d8c9. Three expander mutations went red.
  - Browser tests cover `answersMatch` and a sprint text item; importer tests
    cover the schema-4 refusal and the report.
  - verify-0044, -0047 and -0049 were narrowed: trigger counts now cover the
    three original tables, and `schema` must be ≥ 3. All the scripts reading
    what 0120 restated are green on a local stack.
- **From the app review (Fable), folded in:** the done-screen count is now
  tested for a text item (mutation-proven); each half of the importer's
  refusal (aliases alone, a text family alone) has its own test; the write
  echoes the database's alias count and warns if it differs from the
  registry's; a family that fails no longer floods the report with one alias
  error per fact. **Filed in TODOS** (with triggers): showing teachers which
  families need an exact answer, and a text item in the sprint's E2E stub.
- **From the SQL review (Fable), folded in:**
  - **Aliases are append-only across revisions.** `sync_fact_scope` reports
    `aliases_missing`, the number of earlier alias keys a revision carries
    neither as keys nor as facts. It refuses a revision that carries aliases
    but drops some, and the importer refuses any drop (a revision with none
    included). Verify scripts mirror alias-free fixtures, which is why sync
    alone does not refuse that case. verify-0120 §B checks the rule with no
    exemption, and §C (C7) proves it, mutation-tested.
  - **`fact_probe_overview`'s `chosen`** reads the choice helper once per year,
    uncorrelated, instead of once per family.
  - **A source family the latest check did not ask** counts as not judged for
    inheritance: it disagrees, so the new family is "not judged".
  - **verify-0120 additions:**
    - every grant;
    - the alias table's insert-only triggers fired (C5b);
    - the helper's exact output for a mixed-source family (the baseline, not
      "on");
    - revision 159042e7's alias count;
    - a check on the new revision ends inheritance (D3b).
  - Ten SQL mutations in all; nine go red. **M9 (a direct label not winning over
    an inherited one) stays green.** The fixture cannot reach that case: a
    family id that survives into the new revision AND gains renamed facts. The
    line stays, because without it such a family would get two rows.
- **For the author and B-267:** after 0120, the next `--fact-registry` run of
  the unchanged registry (2d20d8c9) mirrors it again as grammar 2, and that
  copy becomes the newest. Fact ids are identical, so no history moves, but the
  dry run says "NEW revision" for an unchanged file. B-267 should tell the
  curriculum side that a duplicated key in `fact_id_aliases` cannot be detected
  here (JSON parsing keeps the last), so their generator must not emit one.

## The factors slice: design pass and rulings (2026-12-10)

Six decisions, "Yes to all six" (the author, 2026-12-10). Their revision-2
draft (PR #102, revision 7e6a34c3…) has `fact.factors.1-20` and
`fact.factors.21-40`: generated, operation `factors`, display "Factors of
{a}: __". The longest answer is 36's, "1,2,3,4,6,9,12,18,36", at 20
characters.

- **F1 · Marking.** A list is right when it holds exactly the same whole
  numbers, in any order. A repeated number and empty pieces (a trailing or
  doubled comma) are ignored, and a partly right list earns nothing.
- **F2 · Typing.** A comma key appears on the keypad, above Enter, only when a
  list item is in the session. On a keyboard, "," and space both type a comma.
  The answer box shows "1, 2, 3", Enter submits, and a miss's correction shows
  the whole list.
- **F3 · Where the rule lives.** The match kind `set` is set by our expander on
  `factors` families. Their registry key `answer_match` stays listed-only. The
  kind travels on each item as `"match": "set"`.
- **F4 · Length.** A list item takes up to 20 characters; every other item
  stays one number of at most 8.
- **F5 · Timing.** A comma is a keystroke like a digit. When a list family is in
  scope, the warm-up includes comma trials ("37,4") so the per-key baseline
  counts the comma (B-266). The 15 s ceiling is theirs. B-267 should ask them
  to confirm it suits a 20-keystroke answer.
- **F6 · Teacher results.** No change. Teachers see labels and counts, never
  typed answers.

## As built — the factors slice (2026-12-10)

Migration **0121_fact_list_answers.sql** + expander + runner + importer.

- **Expander:** `FACT_GRAMMAR_REV` 2 → 3, and a `factors` operation (shape `x`,
  x ≥ 1, no flags) whose answer is the factor list.
  - A list answer is only accepted on a list operation (`FACT_LIST_RE`, at most
    `FACT_LIST_MAX` 20). A list past 20 characters stops the import.
  - The family's `answer_match` is `set`. Their `answer_match` key on a factors
    family stops the import, as on any generated family.
  - Tests reproduce PR #102's counts (21 families, 1198 facts) from the draft,
    kept as a fixture and not imported.
- **Database:**
  - `answer_match` may be `set` only on a generated `factors` family (CHECK).
  - A stored answer, and a typed answer in `fact_attempts` / `sprint_attempts`,
    may be one number (at most 8 characters) or a comma list (at most 20).
  - `fact_typed_ok(typed, match)` is the shape rule both saves use, looked up
    by each attempt's item.
  - `fact_answer_correct` gains the set rule.
  - `sync_fact_scope` allows `set` on factors families only, refuses a list
    answer in any other family, and says `schema: 5`; the importer refuses a
    list family against less.
  - **The four item builders pass any non-number match.** 0120 passed only
    `"text"`; verify-0121 D1 found the gap.
- **Runner:**
  - `applyKey` has a list mode: digits and commas only, at most 20, with a
    comma never first and never doubled. Minus and point do nothing there,
    and a comma does nothing on a number item.
  - `entryMode()` picks list mode for a set item or a comma warm-up trial.
  - `answersMatch` applies the set rule.
  - `displayAnswer` spaces a list after each comma.
  - When a list is in scope, the keypad shows a comma key and Enter spans two
    rows instead of three.
  - The answer box gets a smaller, wrapping style for a list.
- **Proof:**
  - **verify-0121** covers posture, the rules (set, number, text, typed
    shapes), sync's gates, and an end-to-end check and practice session with a
    factors family. That includes `match` on items, a list on a number item
    refused, a list past 20 characters refused, lists marked as sets in both,
    and re-asks.
  - **Eight SQL mutations, all red** when broken and green when restored:
    - a list marked as a number;
    - authored order required;
    - each save ignoring the item's match for shape;
    - check items losing `set`;
    - sync allowing `set` anywhere;
    - sync keeping a list answer outside a set family;
    - the payload dropping `set`.
  - verify-0120 was loosened for 0121's successor constraint and `schema: 5`.
    All the regression scripts pass locally.
  - **Browser:**
    - unit tests for list entry, the set rule, comma warm-up trials and a full
      list session;
    - two browser mutations, both red (order-sensitive marking; set items not
      entering list mode);
    - a new E2E walk of a list practice session: a miss shown in full, any
      order, a space as a comma, the re-ask.
    All 20 facts E2E specs pass. That closes the importer slice's E2E
    leftover (TODOS → HISTORY).
- **Was filed, now built (0122, below):** showing teachers which families need
  an exact answer or a list.
- **From the Fable reviews, folded in:**
  - **Database:**
    - A stored list must hold a comma, so a 9-digit "number" can't slip in.
    - The set rule has its own 20-character cap.
    - The migration sets `lock_timeout` 5 s. **Apply outside class hours in NZ
      and the US**: the attempt tables' CHECK swaps briefly lock them.
  - **verify-0121:**
    - D5 proves the practice save's refusals (a list on a number item, a list
      past 20 characters, a decimal on a set item); a ninth mutation (N9) is red.
    - C1b and C1c cover re-mirroring as unchanged, and a factors family with no
      `answer_match`.
    - Leading zeros are pinned ("01" is 1, F1).
    - The D2 assertions are exact.
  - **Browser:**
    - A key that changes nothing no longer marks the input method.
    - The list answer box reserves two lines, so the keypad never moves.
    - A list item's hint says how to separate the numbers, and its label says
      it is a list.
    - Tests cover a comma at the 20-character cap and a mistyped comma warm-up
      trial being retyped.
  - **Importer:** against a real 0120 database the dry run fails inside the
    function, and the importer now names 0121 as the fix (tested against that
    error).
- **Two points from the app review (both settled):**
  - **F5 for students who already have a baseline.** Daily practice reuses the
    student's latest baseline and skips the warm-up. A student who reaches a
    factors family in practice before a check with factors in scope (for
    example, a teacher switching factors on mid-year) is timed against a
    baseline with no comma in it. A check always starts with a warm-up, so its
    comma trials refresh the baseline. Recommended: accept, since 15 trials'
    median per key barely moves for one key type. Alternative: a short
    comma-only top-up warm-up. **Ruled 2026-12-10 (the author): accept as is.**
    No top-up; the next check's warm-up brings the comma into the baseline.
  - **Order of the import.** A tab opened before the 0121 app was pushed has no
    list mode, so every factors item would be marked wrong until reload (the
    repo never reloads under a student). The guard is the order itself: PR #102
    merges only on its own clearance letter, sent after 0121 and its app are
    live, and its import comes after that.

## As built — the teacher's note (2026-12-10)

Migration **0122_fact_answer_match_visible.sql** + app. CLAUDE.md's GUI rule
applies: `answer_match` belongs to the curriculum side, so teachers cannot
edit it, but they must be able to see it. The TODOS trigger was "before the
clearance letter for PR #101", so this was built before B-267 is sent (the
author: "Build it first").

- **Data:**
  - `fact_probe_overview`'s per-year skills carry `answer_match`.
  - `fact_probe_results` carries `probe.answer_matches` (family → text / set),
    read from the check's own item snapshot, so checks opened under 0120 or
    0121 show it too. Number families are absent.
- **Screens:** one wording, in `ANSWER_MATCH_NOTE` (`lib/factProbe.ts`):
  - text: "Marked as written: trailing zeros count (3.00, not 3); .5 counts as
    0.5";
  - set: "A list of every factor, in any order". This holds only because 0121
    allows `set` on `factors` families alone; widening `set` means rewording
    it (a comment says so).

  The note appears in three places:
  - under the skill's switch in the skills panel, linked to the switch with
    `aria-describedby` (a description, not part of the switch's name);
  - under the family name in the results' "Who needs what" table;
  - on each student's family list in the results.

  Number skills show nothing.
- **From the Fable review, folded in:** the text wording no longer says
  "exactly", since a missing leading zero is accepted; the panel note is a
  description, not part of the name; the per-student list shows the note; the
  tests are tighter (the number row is proven present, the set note is
  checked, and a database before 0122 shows nothing). **Filed in TODOS:** the
  daily-practice panel's family table, which needs `fact_sprint_overview`
  restated.
- **Proof:**
  - verify-0122: the overview carries each skill's match; the results map
    text and set families and leave number families out. Both mutations go
    red.
  - Unit tests for both screens; removing either note makes its test fail.

## The per-family ceiling: C-206, design pass and rulings (2026-12-10)

C-206 says the author ruled 15 s too short for listing factors.
`fact.factors.1-20` gets 20 s and `fact.factors.21-40` gets 30 s, both net of
typing, with the criteria unchanged at 6 s and 10 s. Their ask-back is an
optional family key, `response_ceiling_s`, above the family's `criterion_s`
and at most 60.

The author ruled "Yes to all four":
- **C1:** accept the shape.
- **C2:** each family on a check's and a practice session's snapshot carries
  its effective ceiling, and every judgment reads it. A snapshot from before
  has none, so nothing past changes.
- **C3:** an item carries `ceiling_s` only when it differs, for the browser's
  "Stuck?" prompt and done count. The warm-up keeps the session's ceiling.
- **C4:** Claude imports #101 now. Done 2026-12-10: a registry-only run from
  an empty folder, 0 activities created or updated, revision 159042e7 mirrored
  with 187 aliases. verify-0120, -0121, -0119, -0122 and -0050 are green on
  live, and verify-0120's alias rows now bite on real data.

## As built — the per-family ceiling (2026-12-10)

Migration **0123_fact_family_ceiling.sql** + expander + runner + importer.

- **Expander:** `FACT_GRAMMAR_REV` 3 → 4. `response_ceiling_s` is allowed on
  generated and listed families, above the criterion and at most
  `FAMILY_CEILING_MAX` 60. It is mirrored as `response_ceiling_s`, null when
  absent. Tests against their revision c16e11b0 (PR #102 head 379db0c, a
  fixture, not imported) reproduce 20 s and 30 s on the factor families and
  nothing else moved: 21 families, 1198 facts, 187 aliases.
- **Database:**
  - `fact_scope_family.response_ceiling_s` is nullable, with CHECKs for at
    most 60 and above the criterion.
  - `sync_fact_scope` mirrors, compares and gates it, and says `schema: 6`.
    The importer refuses a registry with a family ceiling against a lower
    schema, and its dry run prints "ceiling N s".
  - `open_fact_probe` and `fact_sprint_entry` put each family's effective
    `ceiling_s` on the snapshot, and the family's own on an item when it
    differs.
  - `fact_probe_judged` (the timeout, "correct", and the counted time in the
    rate), `fact_sprint_log`, `fact_sprint_score` and `fact_sprint_best`
    judge by the family's ceiling, else the session's.
  - The two student payloads pass `ceiling_s`.
- **Runner:** `ceilingFor(item)` drives "Stuck? Skip is fine." and the
  done-screen count; the warm-up keeps the session's ceiling.
- **Proof:**
  - **verify-0123** covers the column and CHECKs, sync's gates, and an end to
    end with a 20 s family beside a 15 s one. A right answer at 17 s net is
    slow for one and a timeout for the other, in the check (with the counted
    time capped at each family's ceiling) and in practice.
  - **Seven SQL mutations, all red.** Not provable by behaviour: practice's
    score and "best" count only quick and right answers, which are always
    inside any ceiling. Their restatement keeps the rule in one shape and
    cannot change a result.
  - **Browser:** a unit test (the family's 30 s, a number item's 15 s, the
    done count), mutation-proven. Expander and importer tests.
  - The regression verifies are green locally.
- **From the Fable review, folded in:**
  - **The pre-0123 fallback is proven.** verify-0123 C2b and C3b strip
    `ceiling_s` from a check's and a practice session's snapshot and assert the
    session's ceiling applies. Q8 and Q9 drop the fallback and go red: ten SQL
    mutations in all, all red.
  - **GUI rule, the time limit is visible.** `fact_probe_overview`'s skills
    carry `response_ceiling_s` and `default_ceiling_s`, restated in 0123 and
    checked by C4 and Q10. One helper, `skillNote`, joins how a skill is marked
    with "Time limit 30 s (others 15 s)" when its limit differs. It appears in
    the skills panel and in both places on the results, read from the check's
    own `families` snapshot. Unit tests cover both screens; removing the
    time-limit part makes both fail.
  - **Not changed, noted:** the "about N minutes" estimate (`minutes.ts`, a
    flat 10 s per item) never used the ceiling, so nothing regressed. A check
    heavy in factor items reads optimistic. Weighting it is the author's call
    if it matters.

## Fixtures after the split (NF-6 step 5, 2026-12-10)

- **The teacher demo** (`practice/demoResults.ts`, shown by `FactsDemoTeacher`)
  now names `fact.mult.2-5-10-11` and `fact.div.2-5-10-11` beside
  `fact.int.add`, with every number unchanged, so its arithmetic still holds.
  `demoResults.test.tsx` checks each demo family's id and name against the live
  registry fixture (c16e11b0); naming a retired family fails it
  (mutation-tested).
- **Left as they are:** the unit-test and E2E stubs of the real teacher and
  practice screens (`FactsTeacher.test.tsx`, `factScope.test.ts`,
  `e2e/helpers/factsTeacherStub.ts`, `factsSprintStub.ts` and their specs)
  still use the old ids. That is self-consistent stub data, never shown to
  anyone, and those tests do not depend on which families are live.
- **Not from this change:** the demo check says 55 items for Year 8 while
  attributing three families. It was equally partial before, and its class
  and rate arithmetic is what the demo test holds.
