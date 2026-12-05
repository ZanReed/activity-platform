import * as z from '../zod.js';
import { ParagraphBlock } from './paragraph.js';
import { HeadingBlock } from './heading.js';
import { MathBlock } from './math-block.js';
import { ImageBlock } from './image.js';
import { BulletListBlock, OrderedListBlock } from './list.js';

// =============================================================================
// WorkedExampleBlock — a titled, boxed fully-worked example to study.
// -----------------------------------------------------------------------------
// A pure CONTENT block (data-block-category="content"): non-interactive,
// non-numbered, no runtime wiring, no submission wire impact. Draws on
// Sweller's cognitive-load theory — a worked example a student reads before
// attempting the analogous problem.
//
// Unlike a callout (inline-only body), a worked example holds NESTED BLOCK
// content so a multi-step, math-heavy solution renders properly: paragraphs,
// block math, lists, and images. The child union is deliberately a curated
// subset of the Block union — leaf CONTENT blocks only. It excludes:
//   - question blocks (a worked example is content, never scored),
//   - worked_example itself (so nesting terminates — no recursion). Layout
//     cannot nest here either: rows hold blocks, and a block never holds a row.
// The grader still walks a worked example's content like any other
// (grading/walk.ts walks every content array), but finds no question in it.
//
// The subset matches the editor-mappable content nodes 1:1 (WorkedExample.ts's
// content expression), so serialize round-trips without silently dropping a
// child. `content` may be empty for the same reason LearningObjectives.items
// may be — an all-unmappable round trip must not fail publish validation.
// (An empty image is no longer unmappable: since 2026-12-05 it is kept as a
// placeholder with src ''.)
// =============================================================================

export const WorkedExampleChild = z.discriminatedUnion('type', [
  ParagraphBlock,
  HeadingBlock,
  MathBlock,
  ImageBlock,
  BulletListBlock,
  OrderedListBlock,
]);
export type WorkedExampleChild = z.infer<typeof WorkedExampleChild>;

export const WorkedExampleBlock = z.object({
  id: z.guid(),
  type: z.literal('worked_example'),
  title: z.string(),
  content: z.array(WorkedExampleChild),
});
export type WorkedExampleBlock = z.infer<typeof WorkedExampleBlock>;
