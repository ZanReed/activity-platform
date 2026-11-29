// =============================================================================
// blocks/index.ts — Block discriminated union
// -----------------------------------------------------------------------------
// Single source of truth for "what block types exist." Adding a block type
// touches every package: the full checklist is README.md → "Architecture
// invariants" (the add-a-block-type paragraph). This file is only the schema
// half of it; @activity/renderer, which this comment used to name, was deleted
// at S9 Drop 4 (2026-08-14).
// =============================================================================

import * as z from '../zod.js';

import { ParagraphBlock } from './paragraph.js';
import { HeadingBlock } from './heading.js';
import { MathBlock } from './math-block.js';
import { ImageBlock, CropRect } from './image.js';
import { CalloutBlock } from './callout.js';
import { FillInBlankBlock } from './fill-in-blank.js';
import { BulletListBlock, OrderedListBlock, ListItem } from './list.js';
import { InteractiveGraphBlock } from './interactive-graph.js';
import { MultipleChoiceBlock } from './multiple-choice.js';
import { MatchingBlock } from './matching.js';
import { CorrespondenceBlock } from './correspondence.js';
import { OrderingBlock } from './ordering.js';
import { NumberLineBlock } from './number-line.js';
import { DataPlotBlock } from './data-plot.js';
import { LearningObjectivesBlock } from './learning-objectives.js';
import { WorkedExampleBlock } from './worked-example.js';
import { GraphFigureBlock } from './graph-figure.js';
import { ChartBlock } from './chart.js';
import { VideoBlock } from './video.js';
import { FadedWorkedExampleBlock } from './faded-worked-example.js';
import { SelfExplanationBlock } from './self-explanation.js';
import { ShortAnswerBlock, EssayBlock, PhotoResponseBlock } from './free-response.js';
import { TableBlock } from './table.js';

export const Block = z.discriminatedUnion('type', [
  ParagraphBlock,
  HeadingBlock,
  MathBlock,
  ImageBlock,
  CalloutBlock,
  FillInBlankBlock,
  BulletListBlock,
  OrderedListBlock,
  InteractiveGraphBlock,
  MultipleChoiceBlock,
  MatchingBlock,
  CorrespondenceBlock,
  OrderingBlock,
  NumberLineBlock,
  DataPlotBlock,
  LearningObjectivesBlock,
  WorkedExampleBlock,
  FadedWorkedExampleBlock,
  SelfExplanationBlock,
  ShortAnswerBlock,
  EssayBlock,
  PhotoResponseBlock,
  GraphFigureBlock,
  ChartBlock,
  TableBlock,
  VideoBlock,
]);
export type Block = z.infer<typeof Block>;

// NOTE: layout is NOT a block. Rows/Columns (packages/schema/src/layout.ts) are
// the structural container ABOVE blocks — a Column holds Block[], never the
// reverse — so the Block union is leaf blocks only and can never nest a row.

// Re-export individual block types so consumers can import them by name.
export {
  ParagraphBlock,
  HeadingBlock,
  MathBlock,
  ImageBlock,
  CropRect,
  CalloutBlock,
  FillInBlankBlock,
  BulletListBlock,
  OrderedListBlock,
  ListItem,
  InteractiveGraphBlock,
};
export {
  MultipleChoiceBlock,
  MultipleChoiceOption,
  ChoiceImage,
  ChoiceGraph,
} from './multiple-choice.js';
export { MatchingBlock, MatchingItem, MatchingTarget } from './matching.js';
export { CorrespondenceBlock, TargetColumn } from './correspondence.js';
export { OrderingBlock, OrderingItem } from './ordering.js';
export {
  NumberLineBlock,
  NumberLineConfig,
  NumberLineInteraction,
  NumberLinePointInteraction,
  NumberLineIntervalInteraction,
  NumberLineInterval,
} from './number-line.js';
export {
  DataPlotBlock,
  DataPlotConfig,
  DataPlotChart,
  DataPlotInteraction,
  DataPlotDisplayInteraction,
  DataPlotDotplotInteraction,
  DataPlotHistogramInteraction,
  DataPlotBoxplotInteraction,
} from './data-plot.js';
export { LearningObjectivesBlock } from './learning-objectives.js';
export { WorkedExampleBlock, WorkedExampleChild } from './worked-example.js';
export { GraphFigureBlock, GRAPH_FIGURE_CAPTION_MAX } from './graph-figure.js';
export { ChartBlock, ChartKind, ChartSeries } from './chart.js';
export { VideoBlock, VideoPause } from './video.js';
export {
  FadedWorkedExampleBlock,
  FadedWorkedExampleChild,
} from './faded-worked-example.js';
export { SelfExplanationBlock } from './self-explanation.js';
export {
  ShortAnswerBlock,
  EssayBlock,
  PhotoResponseBlock,
  WordCountHint,
  Rubric,
  RubricCriterion,
} from './free-response.js';
export {
  TableBlock,
  TableRow,
  TableCell,
  TableColumnAlign,
} from './table.js';
// From the zod-free module, NOT './table.js' — see table-blank-ids.ts. Routing
// it through the schema module would put zod back in the student shell for
// anyone who reaches this barrel.
export { tableBlankIds } from '../table-blank-ids.js';
export type { TableBlankSource } from '../table-blank-ids.js';
export {
  AxisConfig,
  PointInteraction,
  FunctionInteraction,
  FunctionModel,
  AbsoluteModel,
  SqrtModel,
  RegionInteraction,
  RayInteraction,
  RayAnswer,
  SegmentInteraction,
  SegmentAnswer,
  VectorInteraction,
  VectorAnswer,
  EndpointStyle,
  Drawable,
  DrawableColor,
  DisplayInteraction,
  GraphInteraction,
} from './interactive-graph.js';
export type { HeadingLevel } from './heading.js';
export type { CalloutVariant } from './callout.js';
