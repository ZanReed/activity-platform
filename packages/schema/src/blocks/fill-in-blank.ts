import * as z from '../zod.js';
import { FillInBlankInline, InlineNode } from '../inline.js';
import { labelFields } from '../label.js';

// The architecturally interesting block. content is an array of inline nodes
// that may include BlankToken — students see prose with editable blanks.
// Each blank's id is a stable reference used in submissions.responses, so
// reordering blocks doesn't break grading on past submissions.
//
// auto-numbered for the problem header (e.g., "Problem 3"), like every
// always-numbered question type (block-predicates.ts).
//
// Per-blank fields (hint, mistakeFeedback) live on BlankToken in inline.ts.
// Per-block fields below:
//   - solution: one worked explanation for the whole problem (a "simplify
//     __x² + __x - 12" prompt has one solution covering all blanks, not one
//     per blank). Shown post-check regardless of correctness.
//   - skills: universal skill tags (see ActivityMeta.skills). Editor UI for
//     this field is Phase 2; field exists in Phase 1 so per-skill analytics
//     can reach back to Phase 1 problems when the editor lands.
//   - workSpace: per-problem override (in rem) for the blank working space
//     printed below this problem. Optional with NO default on purpose: an
//     absent value means "inherit the activity-level print.workSpace", which
//     is exactly the CSS-custom-property inheritance the renderer relies on
//     (the block sets its own --print-work-space only when this is present).
//     A default here would pin every block to a concrete value and defeat
//     that inheritance. Print-only; ignored on screen.
export const FillInBlankBlock = z.object({
  id: z.guid(),
                                         type: z.literal('fill_in_blank'),
                                         number: z.optional(z.number().check(z.int()).check(z.positive())),
                                         content: z.array(FillInBlankInline),
                                         solution: z.optional(z.array(InlineNode)),
                                         skills: z._default(z.array(z.string()), []),
                                         workSpace: z.optional(z.number().check(z.gte(0))),
                                         // Per-block display label (auto/custom/none). Absent = auto =
                                         // today's numbered behavior. See label.ts.
                                         ...labelFields,
});
export type FillInBlankBlock = z.infer<typeof FillInBlankBlock>;
