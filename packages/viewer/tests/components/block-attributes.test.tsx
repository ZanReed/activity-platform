// @vitest-environment jsdom
// =============================================================================
// block-attributes.test.tsx — ONE element per block per attribute, in RENDERED
// output (ruled 2026-12-05; the closed TODOS entry is in docs/HISTORY.md under
// "Closed in TODOS 2026-12-05")
// -----------------------------------------------------------------------------
// Until this ruling the container's wrapper AND the component's own root both
// carried `data-block-type`, so `[data-block-type="X"]` matched two nested
// elements and "the block" was ambiguous in every selector built on it: the
// print harness tried every candidate, a browser check matched the wrapper and
// looked like a bug, and a variant-scoped print rule could not see the number.
//
// Now the wrapper carries `data-block-wrapper` and only the component root
// carries `data-block-type`. This asserts it against the real container and
// the real fixture (every registered type), so re-adding either attribute to
// the other element — or a component dropping its root attribute — turns this
// red on the commit that does it.
// =============================================================================

import { describe, expect, it } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import {
  ViewerContainer,
  createMockCheckService,
  createViewerStore,
  registeredBlockTypes,
} from '../../src/index.js';
import { sanitizedFixtureDocument } from '../../src/fixtures/index.js';
import { TEST_USER_ID } from '../helpers/ids.js';

const ACTIVITY = 'aaaaaaaa-0000-4000-8000-000000000002';
const VERSION = 'bbbbbbbb-0000-4000-8000-000000000002';

function renderFixture() {
  const document = sanitizedFixtureDocument();
  const store = createViewerStore({
    userId: TEST_USER_ID,
    activityId: ACTIVITY,
    versionId: VERSION,
    checkService: createMockCheckService({}),
  });
  const topLevel = document.sections
    .flatMap((s) => s.rows)
    .flatMap((r) => r.columns)
    .flatMap((c) => c.blocks).length;
  const view = render(
    <ViewerContainer document={document} store={store} versionId={VERSION} />,
  );
  return { ...view, topLevel };
}

/** The component roots that belong to this wrapper, not to a nested one. */
function ownRoots(wrapper: Element): Element[] {
  return Array.from(wrapper.querySelectorAll('[data-block-type]')).filter(
    (el) => el.closest('[data-block-wrapper]') === wrapper,
  );
}

describe('block attributes — one wrapper, one root, per block', () => {
  it('every wrapper holds exactly one component root of its own type, and neither element carries the other attribute', async () => {
    const { container, topLevel } = renderFixture();
    const wrappers = () => Array.from(container.querySelectorAll('[data-block-wrapper]'));

    // Lazy components (D16) mount after their chunk resolves; wait until every
    // wrapper has its root rather than measuring Suspense fallbacks.
    await waitFor(
      () => {
        for (const w of wrappers()) expect(ownRoots(w).length).toBeGreaterThan(0);
      },
      { timeout: 10_000 },
    );

    // Not vacuous: every top-level block has a wrapper, and every registered
    // type is on the page.
    expect(
      wrappers().filter((w) => !w.classList.contains('viewer-block--nested')).length,
    ).toBe(topLevel);
    const seen = new Set(wrappers().map((w) => w.getAttribute('data-block-wrapper')));
    for (const type of registeredBlockTypes) {
      expect(seen.has(type), `${type} rendered no wrapper`).toBe(true);
    }

    for (const wrapper of wrappers()) {
      const type = wrapper.getAttribute('data-block-wrapper');
      const label = `${type} (${wrapper.getAttribute('data-block-id')})`;
      expect(wrapper.hasAttribute('data-block-type'), `${label}: wrapper carries data-block-type`).toBe(false);
      const roots = ownRoots(wrapper);
      expect(roots.length, `${label}: ${roots.length} elements carry data-block-type`).toBe(1);
      expect(roots[0]!.getAttribute('data-block-type'), `${label}: root type`).toBe(type);
      expect(roots[0]!.hasAttribute('data-block-wrapper'), `${label}: root carries data-block-wrapper`).toBe(false);
    }

    // No component root outside a wrapper.
    for (const el of Array.from(container.querySelectorAll('[data-block-type]'))) {
      expect(el.closest('[data-block-wrapper]'), 'a component root sits outside every wrapper').not.toBeNull();
    }
  });
});
