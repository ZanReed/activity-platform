# Number facts: smaller times-table skills, factors, rounding and powers of 2 (design pass)

> **Doc status (checked 2026-12-09): DESIGN ONLY.** The WHAT is fixed: the school's Head of Department ruled the requirements (R1–R5), and the author ruled the groupings (2026-12-09). Open: the HOW, decisions NF-1…NF-6. Then the letter to the curriculum side, whose registry this changes. Nothing is built.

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

**NF-6 · Order of work.**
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

## Review

A Fable review (2026-12-09) of the first draft found four blocking errors,
all corrected: sprint state is derived, not stored (so history needs a map,
not a copy); Year 7's probe is one part of 40 today and grows into two parts;
the tables split as generated ranges, without `listed`; and their item 33 had
ruled powers of 2 out. The draft also recommended moving rounding and factors
to mixed practice and keeping one × family; the author ruled those were
substance changes to the HoD's requirements, and this version keeps the
requirements as given.
