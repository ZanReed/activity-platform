// =============================================================================
// blocks/ShortAnswer.tsx — the RECORDED-family exemplar (S3 V5, ruling D15)
// -----------------------------------------------------------------------------
// The template self_explanation and essay copy. It exists as an exemplar
// because the recorded family's contract is defined by what it must NEVER do,
// and a rule stated only in prose gets broken by the twelfth component:
//
//   - NEVER a verdict glyph as judgment, and never a score IN THE SYSTEM'S
//     VOICE — never anything a student could read as auto-grading. The
//     terminal state is "Recorded ✓ — your teacher will review" and nothing
//     else.
//     ⚠ AMENDED 2026-08-15 (design ruling D6, P5: this comment is amended in
//     the commit that changes what it describes, not after). Teacher-entered
//     scores DO render, in ReleasedFeedbackCard — attribution is the
//     distinction, and the card keeps them out of the state-chrome register
//     entirely. The rule guards the SOURCE of judgment, not its existence.
//   - Released TEACHER feedback renders when the server provides it, and is
//     visibly attributed to the teacher — it arrives via
//     fetchReleasedFeedback (the get-feedback precedent), NOT from a check.
//
// The store still records the response and the check still fires (the server
// returns verdict 'recorded'), so the work is captured and the section can
// complete — the difference is entirely in what the student is shown.
//
// A11y (its registry story): a plain <textarea> with a programmatically
// associated <label>, so the prompt is the accessible name and the platform
// handles caret, selection, and dictation. The recorded pill announces through
// StatePill's aria-live.
// =============================================================================

import { useId } from 'react';
import type { ShortAnswerBlock } from '@activity/schema';
import { InlineContent } from '../inline/InlineContent.js';
import { useBlockPhase, useBlockSolution, useBlockFeedback, useItemResult, useResponse, useServedVersionId, useViewer } from '../container/context.js';
import type { BlockComponentProps } from '../registry/types.js';
import { StatePill } from './StatePill.js';
import { ReleasedFeedbackCard } from './ReleasedFeedbackCard.js';
import { FreeResponseAnswerKey } from './FreeResponseAnswerKey.js';

/** The released-feedback label override (design ruling D11). Exported so the
 *  a11y lane and the essay twin assert the same string rather than retyping it. */
export const REVIEWED_LABEL = 'Reviewed by your teacher';
// D77: marking a DoL's explanation is optional, so promise no review.
export const OPTIONAL_LABEL = 'Recorded';

/** "Reviewed by your teacher" only when the feedback is about the answer on
 *  screen. A revised answer (`stale`, the server's text comparison) or work on
 *  another version was not reviewed, and claiming it was is the wrong promise
 *  in the other direction (playtest sweep 2026-11-12: a DoL retake's new
 *  explanation wore try 1's "Reviewed"). The card still shows, with its note. */
export function feedbackCoversAnswer(
  feedback: { stale: boolean; activityVersionId: string } | undefined,
  servedVersionId: string | undefined,
): boolean {
  return feedback !== undefined && !feedback.stale && feedback.activityVersionId === servedVersionId;
}

export default function ShortAnswer({
  block,
  mode = 'screen',
}: BlockComponentProps<ShortAnswerBlock>) {
  const { store, isOptionalMarking } = useViewer();
  const fieldId = useId();

  const value = useResponse('freeText', block.id) ?? '';
  const servedVersionId = useServedVersionId();
  const phase = useBlockPhase(block.id);
  const result = useItemResult(block.id);
  const feedback = useBlockFeedback(block.id);
  const solution = useBlockSolution(block.id);

  return (
    <div
      className="viewer-short-answer"
      data-block-type="short_answer"
      data-block-id={block.id}
      data-phase={phase}
    >
      <label className="viewer-short-answer__prompt" htmlFor={fieldId}>
        <InlineContent nodes={block.prompt} />
      </label>

      <textarea
        id={fieldId}
        className="viewer-short-answer__input"
        value={value}
        readOnly={mode === 'print'}
        {...(block.placeholder ? { placeholder: block.placeholder } : {})}
        onChange={(event) => store.setFreeText(block.id, event.target.value)}
      />

      {phase === 'checking' ? <StatePill state="pending" label="Saving…" /> : null}

      {/* The ONLY terminal state this family may show. `result.verdict` is
          always 'recorded' here (the server and the mock both enforce it); a
          correct/incorrect verdict would be a server bug, and rendering it
          would be this component's bug — so it renders the recorded pill
          unconditionally rather than switching on the verdict.

          The LABEL changes once the teacher has released feedback (design
          ruling D11): "Recorded — your teacher will review" is a promise, and
          leaving it up after the review happened makes the product look like it
          forgot. The STATE stays `recorded` and the union stays closed at four
          — this is the label override StatePill already supports, used for the
          one thing it was meant for. */}
      {result ? (
        <StatePill
          state="recorded"
          label={feedbackCoversAnswer(feedback, servedVersionId) ? REVIEWED_LABEL : isOptionalMarking(block.id) ? OPTIONAL_LABEL : undefined}
        />
      ) : null}

      {feedback ? (
        <ReleasedFeedbackCard
          feedback={feedback}
          fromAnotherVersion={feedback.activityVersionId !== servedVersionId}
        />
      ) : null}

      {/* The post-check solution reveal (T5, ruling E9). Same semantics as
          every other solution-bearing block: `solution` is stripped from the
          served document and arrives on SectionCheckResult.solutions after the
          section is checked, so the attempt is recorded BEFORE the explanation
          is available. walk.ts collects it generically — this block type added
          no grading-engine code to get here. Authors omit `solution:` on
          revision-sensitive questions. */}
      {solution ? (
        <details className="viewer-solution">
          <summary>Show solution</summary>
          <div className="viewer-solution__body">
            <InlineContent nodes={solution} />
          </div>
        </details>
      ) : null}

      {/* Teacher-only: renders only where the answer-key provider is mounted. */}
      <FreeResponseAnswerKey blockId={block.id} />
    </div>
  );
}
