// @vitest-environment jsdom
// =============================================================================
// faded-step-numbers.test.tsx — only steps take a step number (Fable F21)
// -----------------------------------------------------------------------------
// A faded example numbered every child: its heading printed "1. Part one" and
// an ordered list inside read "8. 1. A step". Read off the rendered list: the
// number a step shows is its <li>'s ordinal, which `value` sets.
// =============================================================================

import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { ViewerProvider, createMockCheckService, createViewerStore } from '../../src/index.js';
import FadedWorkedExample from '../../src/blocks/FadedWorkedExample.js';
import { sanitizedBlockFixture } from '../../src/fixtures/index.js';
import { TEST_USER_ID } from '../helpers/ids.js';

describe('faded example step numbers', () => {
  it('a heading, a list and a picture between steps take no number', () => {
    const fixture = (t: string, id: string) => ({ ...(sanitizedBlockFixture(t as never) as object), id });
    const block = {
      ...(sanitizedBlockFixture('faded_worked_example') as object),
      showStepLabels: true,
      content: [
        fixture('heading', 'h'),
        fixture('paragraph', 's1'),
        fixture('bullet_list', 'l'),
        fixture('paragraph', 's2'),
        fixture('image', 'i'),
        fixture('paragraph', 's3'),
      ],
    } as never;
    const store = createViewerStore({
      userId: TEST_USER_ID,
      activityId: 'aaaaaaaa-0000-4000-8000-000000000001',
      versionId: 'bbbbbbbb-0000-4000-8000-000000000001',
      checkService: createMockCheckService({}),
    });
    const { container } = render(
      <ViewerProvider store={store} defaultSectionId="sec-1">
        <FadedWorkedExample block={block} mode="print" />
      </ViewerProvider>,
    );
    const items = [...container.querySelectorAll<HTMLLIElement>('.viewer-faded-example__steps > li')];
    expect(items).toHaveLength(6);
    const numbered = items.filter((li) => !li.classList.contains('viewer-faded-example__step--aside'));
    // The three paragraphs are steps 1, 2, 3 — whatever sits between them.
    expect(numbered.map((li) => li.value)).toEqual([1, 2, 3]);
    expect(items.filter((li) => li.classList.contains('viewer-faded-example__step--aside'))).toHaveLength(3);
  });
});
