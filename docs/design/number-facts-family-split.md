# Number facts: smaller times-table skills, factors, rounding and powers of 2 (design pass)

> **Doc status (checked 2026-12-09): DESIGN ONLY.** Awaiting the author's rulings on NF-1…NF-9, and then the curriculum side's answer: the fact families are THEIR registry, so most of this is a letter, not a build. Nothing is built.

**Source:** the author, 2026-12-09, in the UT-10 build session ("this is
something to do after all this work is done and verified"). The ask, condensed:

- **Multiplication** broken into smaller skills: **2, 5, 10, 11 · 3, 4, 9 ·
  6, 8 · 7, 12**.
- **Division** broken up the same way.
- **Factors:** students list all factors of numbers **1–20** and of **21–40**.
- **Rounding to decimal places** as a skill.
- **Powers of 2** up to 2¹⁰.

Read on 2026-12-09: our expander (`packages/app/src/lib/factScope.ts`), the
sprint (0050), the probe (0045, 0047), and the curriculum side's
`fact-scope-registry.json` and `decision-log-additions.md` on their `main` at
`44318b4` (registry revision `2d20d8c9…`, graph v0.19.12). A Fable review
checked the first draft against all of these; its corrections are folded in
(see "Review").

## Who owns what

- **The families are the curriculum side's.** The registry is generated from
  their graph's `fact_scope` and CI-gated ("Do not hand-edit"); we mirror it,
  insert-only (`sync_fact_scope`). A new or split family is a change to their
  graph. (CLAUDE.md: file it, don't fix it.)
- **We own:** the expander's grammar and its allowlist of registry keys
  (`factScope.ts:233`, strict: an unknown key stops the import), the probe,
  the sprint, the teacher's pages, and how students' history reads across a
  change of ids.

## What exists today

- **Thirteen families.** Times tables are ONE family, `fact.mult.to-12`
  (2–12 × 2–12, turnaround on, so 3×4 and 4×3 are one fact: 66 facts, 3 s
  criterion). Division is ONE family, `fact.div.to-12` (121 facts, 4 s).
  Both sit in the teacher group "Times tables".
- **Their rulings this touches** (their decision-log additions):
  - D43 item 29 (eighth amendment): one multiplication family and one
    division family, each to 12, because splitting "would add two families,
    and ten items, to every probe" (`:1281`). Item 30 refused even lowering
    the per-family minimum to 4 (`:1285`).
  - Item 19: primes and factors leave the sprint "and move to mixed practice,
    where multiple choice fits" (`:1190`).
  - Item 33: "Squares 13²–20², cubes to 10³, powers of 2 and of 10: a
    calculator covers them" — out of number facts (`:1319`).
  - The admission rule: a family must be a finite memorised set (or a finite
    sign-rule or inverse extension of one).
- **The probe.** A single-part probe is max(30, 5 × families in scope). Above
  `two_part_above` (40) it splits into two parts by `probe_parts`, and every
  family gets min(8, its fact count) items, with no 30 floor
  (`factScope.ts:938-960`; their `:1601-1605`). **Year 7 today: 8 families,
  one part of 40.**
- **The sprint keeps no stored per-fact state.** `fact_sprint_state` and
  `fact_sprint_log` are functions (0050:231, :420) that derive each step on
  every read from `fact_attempts` and `sprint_attempts`, matched by the
  `fact_id` string, `<family id>:<operands>` (`factScope.ts:735`); a probe's
  judgments seed that log (0050:247-252). A family's label (fluent, not yet,
  not judged) comes from the latest probe's `families` snapshot
  (0050:319-345). `sprint_working_families` (2) and group order decide what
  the sprint works on next (0050:61).
- **Grammar.** Generated families take ranges `{min, max, exclude}` and dedupe
  turnaround pairs; `listed` families carry fixed display, spoken text and
  answer per fact, but no operands, no operation and no swapped form (so 7×8
  would never show as 8×7) (`factScope.ts:609, 629-634`; 0050:847).
- **Answers** are one number (`^-?\d+(\.\d+)?$`, at most 8 characters).
- **Multiple choice** already has `multiSelect`, scored all-or-nothing
  (`packages/schema/src/blocks/multiple-choice.ts`), under the existing
  `choices` response category.

## The real fork: split the families, or keep them and show the smaller skills

The author's "smaller skills" can be had two ways, with very different costs.

**(A) Split the families on their side** (4 multiplication + 4 division
families in place of 2):
- Year 7 goes from 8 to 14 families, past 40, so the probe becomes **two parts
  of about 85 + 24 ≈ 109 items** (today one part of 40). Year 8 ≈ 130, Years
  9–10 ≈ 146.
- Every times-table `fact_id` changes, so every student's sprint progress and
  every family label reads as new (NOT JUDGED) until an alias map is built into
  the derivations or the class is re-checked.
- It reverses their item 29, whose stated reason was exactly the probe length.

**(B) Keep the two families; the platform shows the times tables by the
author's four groups.**
- The probe stays one part of 40, ids do not move, nothing resets.
- The four groups are declared once (see NF-2) and the platform reads them
  from each fact's operands (generated families keep operands):
  - the teacher's sprint and probe views show times-table mastery per group
    (from every practised fact, not from 5 probe items);
  - the sprint introduces new times-table facts group by group, in the
    author's order;
  - a student's own facts page names the group they are working on.
- What (B) does not give: a separate fluency criterion and probe verdict per
  group. The probe asks 5 times-table items, too few to judge four groups;
  the sprint's per-fact record is the honest source for that.

## Decisions for the author

**NF-1 · Route: one letter to the curriculum side; nothing built before their
answer.** The families, the probe settings and three of the five asks are
their rulings.
- *Recommend:* yes.

**NF-2 · The times tables: (B) keep the families, show the four groups.**
- The groups belong in their registry, as an optional per-family
  `subgroups` key on `fact.mult.to-12` and `fact.div.to-12` (label + the
  factors or divisors in it), so the curriculum side owns the teaching
  grouping. Our side: the key on the importer allowlist, a
  `FACT_GRAMMAR_REV` bump, a mirror column (0044's tables are insert-only, so
  a new revision carries it), the sprint's introduction order, and the group
  rows on the teacher's views.
- *Recommend:* (B). *Cost:* their small graph change; ours, one migration, the
  importer and two teacher views. No probe change, no history reset.
- *Alternative:* (A), with NF-3 and NF-4 below.

**NF-3 · If (A): which family a times-table fact belongs to.**

| Rule | 2·5·10·11 | 3·4·9 | 6·8 | 7·12 |
|---|---|---|---|---|
| Earliest group containing either factor | 38 | 18 | 7 | **3** |
| **Group of the harder factor** (learnt last) | 10 | 18 | 17 | 21 |
| Every fact with a factor in the group (overlap) | 38 | 30 | 21 | 21 |

- Under "earliest", 7·12 holds only 7×7, 7×12 and 12×12 (below the
  5-item minimum).
- *Recommend:* the harder-factor rule: balanced, each fact asked once, and it
  matches a teaching order where each new group adds its facts with
  everything learnt before. Note it is not "the 2 times table" as a child
  recites it: 2×7 sits in 7·12. Expressible as generated ranges with
  `exclude` (no `listed` families, which would lose the swapped form and the
  operands).
- **Division** splits cleanly by divisor: 44 / 33 / 22 / 22 facts.

**NF-4 · If (A): students' history across the new ids.**
There is no stored state to copy; every derivation matches `fact_id`. The
choices:
- an old → new id map in the new registry revision (another allowlisted key
  and a grammar bump), applied inside `fact_sprint_log` and the family-label
  read, so history carries over; or
- a ruled re-check of every class after the import (simple; students repeat
  the times-table probe and lose review mode until then).
- *Recommend (only if A):* the alias map; the old ids also go in their
  `fact-ids-retired.txt`.

**NF-5 · Powers of 2: ask, knowing it reverses item 33.**
Their item 33 put powers of 2 out ("a calculator covers them"). The author's
reason for having them (fluency with 2¹⁰ = 1024 and the like) is the case to
make. If they decline, their graph already has `number.exponents.evaluate`
for mixed practice.
- *Recommend:* ask, with the author's reason; accept mixed practice if they
  decline. If admitted, a generated family needs a new operation (grammar
  bump); a `listed` family of 10 facts needs none.

**NF-6 · Rounding to decimal places: mixed practice, not number facts.**
A procedure on any number, not a memorised set, so outside the admission
rule; a seconds-per-fact criterion measures the wrong thing.
- *Recommend:* ask for a rounding skill bank (1, 2 and 3 decimal places,
  beside the existing `number.round.cash`) in mixed practice.

**NF-7 · Factors: "select all the factors of 24" with the existing
multiple-choice block.**
Their item 19 already sends factors to mixed practice as multiple choice, and
`multiple_choice` has `multiSelect` (all-or-nothing scoring). Banks for 1–20
and 21–40 need no new response type.
- *Recommend:* ask for the two factor banks as multi-select items. File
  "type the factors as a list" (a new response family: its own parallel map
  on `SubmissionResponses`, set grading) with a trigger: multi-select proves
  too easy to guess.

**NF-8 · If (A): placement and order.** The 8 table families' place in
`probe_parts` (Part 1 would be ~85 items), whether `sprint_working_families`
(2) stays, and the order of the groups in `family_groups`. All theirs to set;
the letter names them.

**NF-9 · Order of work.**
1. Rulings here. 2. The letter. 3. Their regenerated registry, checked as
every revision is (counts reproduce, templates fill, no unknown key).
4. Our migration and importer change for whatever they add (NF-2's
`subgroups`, or NF-4's alias map), verified BEFORE the import.
5. The import; fixtures that name the table families updated
(`practice/demoResults.ts`, `e2e/helpers/factsTeacherStub.ts`,
`factsSprintStub.ts`, `factScope.test.ts`, `FactsTeacher.test.tsx`,
`FactsEntry.test.tsx`; no SQL or app logic hard-codes the ids).
- *Recommend:* yes, after the UT-10 grid is live.

## Review

A Fable review (2026-12-09) found four blocking errors in the first draft, all
corrected above: it assumed stored sprint state that could be copied (there is
none; it is derived from attempts by `fact_id`); it put Year 7's probe at two
parts of 40 growing to 70 (it is one part of 40, growing to ≈109 in two
parts); it called `listed` the only way to split the tables (generated ranges
with `exclude` do it, and `listed` loses operands and the swapped form); and
it said powers of 2 fit the admission rule (item 33 ruled them out). Also
corrected: the earliest-group rule's lopsided counts, the rulings' item
numbers and wording, the existing multi-select block for factors, and the
"keep the families" option (B), which the first draft missed.
