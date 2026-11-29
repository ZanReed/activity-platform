import * as z from '../zod.js';
import { InlineNode, MisconceptionId } from '../inline.js';
import { labelFields } from '../label.js';
import { AxisConfig, Drawable } from './interactive-graph.js';

// Multiple-choice question block. One prompt, 2+ choices, radio (single) or
// checkbox ("select all that apply") via multiSelect. Scored all-or-nothing:
// the selected set must equal the correct set (per-choice partial credit, if
// ever wanted, is a future additive flag).
//
// Choice content is rich inline (formatted text + inline math) — the same
// alphabet as problem prose, so math answer choices render properly. Richer
// choices are ADDITIVE FIELDS on MultipleChoiceOption, not a union rework —
// decided at design time, exercised 2026-07-10 when the optional `image` and
// `graph` figures landed without a schemaVersion bump.
//
// Per-choice `feedback` is the MC analogue of a blank's mistakeFeedback:
// distractors are usually authored BECAUSE they're anticipated mistakes, so
// each choice can carry an explanation shown post-check when it was selected.
//
// Block-level fields mirror FillInBlankBlock for parity (solution, skills,
// workSpace) — one problem chrome, one runtime treatment, one dashboard row
// shape.
//
// Deliberately NOT schema-enforced: "at least one choice is marked correct."
// A mid-edit draft (teacher hasn't picked the right answer yet) must still
// autosave; the editor surfaces the warning instead. A zero-correct block is
// well-defined at runtime (multi-select: selecting nothing is... still an
// omission; nothing scores correct) — wrong authoring, not a crash.

// Optional illustrative image on a choice ("which diagram shows…"). Mirrors
// DefinitionImage / Phase-1 ImageBlock: URL-only, no upload pipeline; alt
// required but defaulting to '' for decorative figures (editor warns).
export const ChoiceImage = z.object({
  src: z.string().check(z.url()),
  alt: z._default(z.string(), ''),
});
export type ChoiceImage = z.infer<typeof ChoiceImage>;

// Optional static graph on a choice ("which graph shows…"). Reuses the
// interactive-graph vocabulary (AxisConfig + display Drawables) but is
// drawn as inline SVG by graph-kit's kit-free `static-svg` engine — never the
// interactive kit. The viewer renders it in `blocks/ChoiceFigure.tsx`, which
// imports that engine LAZILY (multiple_choice is an eager binding, so a static
// import would put the engine in the student shell). Consequence: `expression`
// drawables need the kit's parser and are NOT drawn; the editor doesn't offer
// them here. *(Until 2026-08-22 this said "the renderer's graph-svg engine" —
// a package deleted at S9 Drop 4, which is why nothing rendered these for
// eight days while the field, the editor control and the importer all lived
// on. See docs/design/choice-figures-and-nested-lists.md.)*
export const ChoiceGraph = z.object({
  axis: AxisConfig,
  drawables: z._default(z.array(Drawable), []),
});
export type ChoiceGraph = z.infer<typeof ChoiceGraph>;

export const MultipleChoiceOption = z.object({
  id: z.guid(),
  // Rich inline content (formatted text + inline math). Non-empty is an
  // editor concern, not a schema one (mid-edit drafts must save).
  content: z.array(InlineNode),
  correct: z._default(z.boolean(), false),
  // Optional per-choice explanation, revealed post-check when this choice was
  // selected. Rich inline content, like blank mistakeFeedback entries.
  feedback: z.optional(z.array(InlineNode)),
  // Binds a distractor to a named misconception (opaque `mis.*` tag; the
  // taxonomy lives in the author's catalogue project). Returned on the check
  // verdict when the student selects this choice and it is wrong; the stored
  // verdicts row carries the aggregate signal. Meaningless on a correct
  // choice — the grader never emits it for one.
  misconceptionId: z.optional(MisconceptionId),
  // Optional figure below the choice text — the additive widening the header
  // comment reserved. Both may technically coexist (image renders first);
  // the editor UI treats them as a single figure slot.
  image: z.optional(ChoiceImage),
  graph: z.optional(ChoiceGraph),
});
export type MultipleChoiceOption = z.infer<typeof MultipleChoiceOption>;

export const MultipleChoiceBlock = z.object({
  id: z.guid(),
  type: z.literal('multiple_choice'),
  number: z.optional(z.number().check(z.int()).check(z.positive())),
  ...labelFields,
  // The question prose (rich inline content, like a problem statement).
  prompt: z.array(InlineNode),
  choices: z.array(MultipleChoiceOption).check(z.minLength(2)),
  // false = single answer (radios, exactly one selectable); true = "select
  // all that apply" (checkboxes). Scoring is set equality either way.
  multiSelect: z._default(z.boolean(), false),
  // Keep the authored choice order on paper (S5.5 D17A). Printed VERSIONS
  // shuffle choices to discourage copying, which is wrong for a question whose
  // order carries meaning — "all of the above" has to stay last, and "both A
  // and B" names positions outright. Optional with no default so a document
  // written before this re-serializes byte-identically; absent means shuffle,
  // which is the right default for the overwhelming majority of questions.
  lockChoiceOrder: z.optional(z.boolean()),
  // Worked explanation for the whole problem, revealed post-check regardless
  // of correctness (same contract as FillInBlankBlock.solution).
  solution: z.optional(z.array(InlineNode)),
  // A nudge shown after a WRONG check (schema-shortlist.md S3, 2026-11-15).
  // Stricter than a blank's hint, which is served to students: this one is
  // stripped from what they are served and returned only by a wrong check.
  // Absent = the plain ✗.
  hint: z.optional(z.array(InlineNode)),
  skills: z._default(z.array(z.string()), []),
  // Per-problem print work-space override (rem); absent = inherit the
  // activity-level default (see FillInBlankBlock.workSpace for the CSS
  // custom-property reasoning).
  workSpace: z.optional(z.number().check(z.gte(0))),
});
export type MultipleChoiceBlock = z.infer<typeof MultipleChoiceBlock>;
