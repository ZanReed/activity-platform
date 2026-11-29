import * as z from '../zod.js';
import { InlineNode } from '../inline.js';
import { labelFields } from '../label.js';
import { ChoiceImage, ChoiceGraph } from './multiple-choice.js';

// Matching question block. Two columns: left "items" (stems, document order)
// and right "targets" (lettered A, B, C…, shuffled at publish time). The
// student drags a target card onto an item; the card docks next to the stem.
// Design: docs/design/matching-ordering-questions.md (decided 2026-07-10).
//
// Distractors: targets may exceed items — an unmatched target is simply
// referenced by no key entry. Several items may share one target
// ("categorization-lite": classify each expression as linear/quadratic/
// exponential) — always allowed; the allowTargetReuse gate was deleted
// 2026-08-24 after shipping inert in both directions.
//
// Scored PER PAIR (earned/total — the fractional CheckpointResult precedent
// from wire v4): each item is one point, correct when the student's target
// for it equals key[itemId]. Block `correct` = every pair right. No bipartite
// machinery — the student's pairing IS the assignment (contrast blank groups,
// where typed values must be matched to slots).
//
// Figures: items and targets both take the optional image/graph figure slot
// shipped for MC choices (ChoiceImage/ChoiceGraph — URL-only image; static
// graph via the renderer's kit-free SVG engine, so `expression` drawables are
// excluded there and the editor doesn't offer them). "Match the graph to its
// equation" is the marquee case.
//
// Deliberately NOT schema-enforced: "key covers every item" / "key references
// real targets." A mid-edit draft (teacher still assigning answers) must
// autosave; the editor surfaces the warning instead (the MC zero-correct
// precedent). The runtime treats an item missing from the key as never
// correct — wrong authoring, not a crash.

export const MatchingItem = z.object({
  id: z.guid(),
  // Rich inline content (formatted text + inline math). Non-empty is an
  // editor concern, not a schema one (mid-edit drafts must save).
  content: z.array(InlineNode),
  // Optional figure below the item text (same single-figure-slot treatment
  // as MC choices; image renders first if both are somehow set).
  image: z.optional(ChoiceImage),
  graph: z.optional(ChoiceGraph),
});
export type MatchingItem = z.infer<typeof MatchingItem>;

export const MatchingTarget = z.object({
  id: z.guid(),
  content: z.array(InlineNode),
  image: z.optional(ChoiceImage),
  graph: z.optional(ChoiceGraph),
});
export type MatchingTarget = z.infer<typeof MatchingTarget>;

export const MatchingBlock = z.object({
  id: z.guid(),
  type: z.literal('matching'),
  number: z.optional(z.number().check(z.int()).check(z.positive())),
  ...labelFields,
  // The question prose (rich inline content, like a problem statement).
  prompt: z.array(InlineNode),
  // Left column, document order.
  items: z.array(MatchingItem).check(z.minLength(2)),
  // Right column; may exceed items (extra targets are distractors). Letters
  // are assigned by position AFTER the publish-time shuffle, never authored.
  targets: z.array(MatchingTarget).check(z.minLength(2)),
  // The correct pairing: item id → target id. Partial during authoring (see
  // header); many-to-one is allowed (the grader's item→target key scores it
  // naturally, and the viewer never restricted docking a target twice).
  key: z.record(z.guid(), z.guid()),
  // MC-parity problem chrome (one problem shape, one dashboard row shape).
  solution: z.optional(z.array(InlineNode)),
  // A nudge shown after a WRONG check (schema-shortlist.md S3, 2026-11-15).
  // Stricter than a blank's hint, which is served to students: this one is
  // stripped from what they are served and returned only by a wrong check.
  // Absent = the plain ✗.
  hint: z.optional(z.array(InlineNode)),
  skills: z._default(z.array(z.string()), []),
  workSpace: z.optional(z.number().check(z.gte(0))),
});
export type MatchingBlock = z.infer<typeof MatchingBlock>;
