// @vitest-environment jsdom
// =============================================================================
// page-break.test.tsx — Section.pageBreak reaches the rendered section
// (TODOS "Page breaks and keep-together", option A, 2026-12-07)
// -----------------------------------------------------------------------------
// The print rule (`[data-page-break] { break-before: page }`) and its proof on
// paper live in the print lane (print-rules.e2e.ts, print-pagination.e2e.ts).
// This pins the one decision made here: the attribute goes on every marked
// section EXCEPT the first, where a forced break would leave page 1 holding
// only the name line and the title. Through sanitize, as every served page.
// =============================================================================

import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { createEmptyDocument, createParagraphBlock, createSection } from '@activity/schema';
import {
  ViewerContainer,
  createMockCheckService,
  createViewerStore,
  sanitizeActivityDocument,
} from '../../src/index.js';
import { TEST_USER_ID } from '../helpers/ids.js';

const ACTIVITY = 'aaaaaaaa-0000-4000-8000-000000000004';
const VERSION = 'bbbbbbbb-0000-4000-8000-000000000004';

describe('a section marked to start on a new page', () => {
  it('carries data-page-break, except the first section', () => {
    const doc = createEmptyDocument({ title: 'Breaks' });
    const second = createSection('Second');
    const third = createSection('Third');
    for (const sec of [doc.sections[0]!, second, third]) {
      sec.rows[0]!.columns[0]!.blocks = [createParagraphBlock()];
    }
    doc.sections[0]!.pageBreak = true;
    third.pageBreak = true;
    doc.sections.push(second, third);

    const store = createViewerStore({
      userId: TEST_USER_ID,
      activityId: ACTIVITY,
      versionId: VERSION,
      checkService: createMockCheckService({}),
    });
    const { container } = render(
      <ViewerContainer document={sanitizeActivityDocument(doc)} store={store} versionId={VERSION} />,
    );
    const marked = Array.from(container.querySelectorAll('section.viewer-section')).map((el) =>
      el.hasAttribute('data-page-break'),
    );
    expect(marked).toEqual([false, false, true]);
  });
});
