import * as z from '../zod.js';
import { InlineNode } from '../inline.js';

export const ParagraphBlock = z.object({
  id: z.guid(),
  type: z.literal('paragraph'),
  content: z.array(InlineNode),
  // Left / centre / right (schema-shortlist.md S6-a, 2026-11-15). Absent =
  // left, so older documents re-serialize unchanged.
  align: z.optional(z.enum(['center', 'right'])),
});
export type ParagraphBlock = z.infer<typeof ParagraphBlock>;
