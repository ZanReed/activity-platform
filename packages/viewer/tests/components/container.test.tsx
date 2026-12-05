// @vitest-environment jsdom
// =============================================================================
// container.test.tsx — the worksheet shell + block boundary (S3 V4, ruling D12)
// -----------------------------------------------------------------------------
// The behavior that matters here is what happens when a component misbehaves.
// The headline pin: one block throwing must not blank the worksheet, and a
// GRADABLE block that crashed must be visible in the check path — a student's
// answer going ungraded with no signal is the failure this whole boundary
// exists to prevent.
//
// React logs caught render errors to console.error by design; the suite
// silences that channel so a passing run stays readable, and asserts on the
// onCrash callback instead.
// =============================================================================

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MockInstance } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ComponentType } from 'react';
import {
  CHECK_WIRE_VERSION,
  ViewerContainer,
  createMockCheckService,
  createViewerStore,
  indexDocument,
  StatePill,
  CheckError,
} from '../../src/index.js';
import type {
  BlockComponentProps,
  BlockCrash,
  BlockType,
  CheckService,
  CheckShortfall,
  SanitizedActivityDocument,
  SectionCheckResult,
} from '../../src/index.js';
import { sanitizedFixtureDocument } from '../../src/fixtures/index.js';
import { TEST_USER_ID } from '../helpers/ids.js';

const ACTIVITY = 'aaaaaaaa-0000-4000-8000-000000000001';
const VERSION = 'bbbbbbbb-0000-4000-8000-000000000001';

const fullDoc = sanitizedFixtureDocument();

const blocksOf = (type: string) =>
  fullDoc.sections
    .flatMap((s) => s.rows)
    .flatMap((r) => r.columns)
    .flatMap((c) => c.blocks)
    .filter((b) => (b as { type?: string }).type === type);

/** A one-section document containing exactly the given blocks. */
function docOf(...blocks: unknown[]): SanitizedActivityDocument {
  return {
    ...fullDoc,
    sections: [
      {
        ...fullDoc.sections[0]!,
        id: 'sec-1',
        title: 'Section one',
        rows: blocks.map((block, i) => ({
          id: `row-${i}`,
          gridLines: 'inherit',
          columns: [{ id: `col-${i}`, blocks: [block] }],
        })),
      },
    ],
  } as unknown as SanitizedActivityDocument;
}

function setup(
  doc: SanitizedActivityDocument,
  overrides: {
    resolveComponent?: (type: BlockType) => ComponentType<BlockComponentProps> | null;
    onCheckShortfall?: (s: CheckShortfall) => void;
    onCrash?: (crash: BlockCrash) => void;
    readOnly?: boolean;
    onTakeOver?: () => void;
    externalCheck?: boolean;
  } = {},
) {
  const service = createMockCheckService();
  const store = createViewerStore({
    userId: TEST_USER_ID,
    activityId: ACTIVITY,
    versionId: VERSION,
    checkService: service,
  });
  const utils = render(
    <ViewerContainer
      document={doc}
      store={store}
      versionId={VERSION}
      {...overrides}
    />,
  );
  return { ...utils, store, service };
}

/** A component that throws on render — the misbehaving block. */
const Exploding: ComponentType<BlockComponentProps> = () => {
  throw new Error('block component blew up');
};

/** A component that renders its block type, so siblings are observable. */
const Fine: ComponentType<BlockComponentProps> = ({ block }) => (
  <p>rendered {(block as { type: string }).type}</p>
);

let errorSpy: MockInstance<typeof console.error>;
beforeEach(() => {
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  errorSpy.mockRestore();
});

describe('rendering the served document', () => {
  it('renders every section, row, and block slot in document order', () => {
    const { container } = setup(fullDoc);
    const index = indexDocument(fullDoc);
    // Top-level slots only: bound components carry data-block-id on their own
    // root, and containers render NESTED .viewer-block wrappers for children.
    expect(
      container.querySelectorAll('.viewer-block[data-block-id]:not(.viewer-block--nested)'),
    ).toHaveLength(fullDoc.sections.reduce((n, sec) => n + sec.rows.length, 0));
    // Two sections: the photo question has its own (fixtures/index.ts).
    expect(index.sections).toHaveLength(2);
    expect(container.querySelector('[data-section-id="ffffffff-ffff-4fff-8fff-000000000001"]')).not.toBeNull();
    expect(container.querySelector('[data-section-id="ffffffff-ffff-4fff-8fff-000000000002"]')).not.toBeNull();
  });

  it('renders an honest placeholder for a type with no component binding', () => {
    // Every registry type is bound now, so the unbound path is driven through
    // the resolver seam rather than by finding an unbuilt fixture. It still
    // matters: it is what a NEW block type looks like on the day its schema
    // lands and its component has not.
    const { container } = setup(docOf(blocksOf('heading')[0]), {
      resolveComponent: () => null,
    });
    expect(container.querySelector('[data-unbound="true"]')).toHaveTextContent(
      'heading',
    );
  });

  it('renders BOUND exemplars from the registry with no explicit resolver', () => {
    setup(docOf(blocksOf('paragraph')[0]));
    expect(screen.getByText(/slope-intercept form is written/)).toBeInTheDocument();
  });

  it('renders bound components and tags each slot with its type, category, and family', () => {
    const { container } = setup(docOf(blocksOf('multiple_choice')[0]), {
      resolveComponent: () => Fine,
    });
    expect(screen.getByText('rendered multiple_choice')).toBeInTheDocument();
    const slot = container.querySelector('[data-block-wrapper="multiple_choice"]')!;
    expect(slot.getAttribute('data-block-category')).toBe('question');
    expect(slot.getAttribute('data-block-family')).toBe('auto_gradable');
  });
});

describe('a sized graph_figure takes the container\'s sized path (Y7 N6, C5)', () => {
  // Sizing is applied by the CONTAINER from the block's own width/align, not
  // by the block component. This row proves graph_figure's new sizing fields
  // reach that path in rendered output — the schema field alone would be an
  // orphan if the container ever narrowed which types it sizes.
  const figure = (extra: Record<string, unknown>) => ({
    id: 'eeeeeeee-0000-4000-8000-0000000000f1',
    type: 'graph_figure',
    axis: { xMin: 0, xMax: 4, yMin: 0, yMax: 4, xGridStep: 1, yGridStep: 1, showGrid: true, snapToGrid: true },
    drawables: [{ kind: 'point', at: [1, 1] }],
    plane: true,
    toScale: false,
    ...extra,
  });

  it('width + align → viewer-block--sized with the width and the alignment', () => {
    const { container } = setup(docOf(figure({ width: 0.5, align: 'right' })));
    const slot = container.querySelector('[data-block-wrapper="graph_figure"]') as HTMLElement;
    expect(slot.classList.contains('viewer-block--sized')).toBe(true);
    expect(slot.style.getPropertyValue('--activity-block-width')).toBe('50%');
    expect(slot.getAttribute('data-block-align')).toBe('right');
  });

  it('no width → not sized', () => {
    const { container } = setup(docOf(figure({})));
    const slot = container.querySelector('[data-block-wrapper="graph_figure"]') as HTMLElement;
    expect(slot.classList.contains('viewer-block--sized')).toBe(false);
  });
});

describe('block boundary (ruling D12)', () => {
  it('one crashing block never blanks the worksheet — siblings still render', () => {
    const mc = blocksOf('multiple_choice')[0] as { id: string };
    setup(docOf(blocksOf('paragraph')[0], mc, blocksOf('heading')[0]), {
      resolveComponent: (type) =>
        type === 'multiple_choice' ? Exploding : Fine,
    });

    expect(screen.getByText('rendered paragraph')).toBeInTheDocument();
    expect(screen.getByText('rendered heading')).toBeInTheDocument();
    expect(screen.getByRole('note')).toHaveTextContent('didn’t load');
    // The fallback stands in the wrapper's place: the wrapper's attribute,
    // never the component root's.
    expect(screen.getByRole('note').getAttribute('data-block-wrapper')).toBe('multiple_choice');
    expect(screen.getByRole('note').hasAttribute('data-block-type')).toBe(false);
  });

  it('reports the crash with the block identity and gradability', () => {
    const crashes: BlockCrash[] = [];
    const mc = blocksOf('multiple_choice')[0] as { id: string };
    setup(docOf(mc), {
      resolveComponent: () => Exploding,
      onCrash: (crash) => crashes.push(crash),
    });

    expect(crashes).toHaveLength(1);
    expect(crashes[0]).toMatchObject({
      blockId: mc.id,
      blockType: 'multiple_choice',
      gradable: true,
    });
  });

  it('tells a student their answer won’t be checked — only when the block was gradable', () => {
    setup(docOf(blocksOf('multiple_choice')[0]), {
      resolveComponent: () => Exploding,
    });
    expect(screen.getByRole('note')).toHaveTextContent('won’t be checked');
  });

  it('a crashed STATIC block says nothing about checking (it was never graded)', () => {
    setup(docOf(blocksOf('paragraph')[0]), { resolveComponent: () => Exploding });
    const note = screen.getByRole('note');
    expect(note).toHaveTextContent('didn’t load');
    expect(note).not.toHaveTextContent('checked');
    expect(note.getAttribute('data-gradable')).toBe('false');
  });

  it('the fallback uses NO state-vocabulary chrome (a crash is not a verdict)', () => {
    const { container } = setup(docOf(blocksOf('multiple_choice')[0]), {
      resolveComponent: () => Exploding,
    });
    const html = container.innerHTML;
    for (const state of ['state-correct', 'state-incorrect', 'state-pending', 'state-recorded']) {
      expect(html).not.toContain(state);
    }
  });
});

describe('section checking (ruling P2A + the D12 shortfall rule)', () => {
  it('checks the section with exactly the ids the index derived', async () => {
    const mc = blocksOf('multiple_choice')[0] as { id: string };
    const essay = blocksOf('essay')[0] as { id: string };
    const doc = docOf(mc, essay);
    const { service, store } = setup(doc, { resolveComponent: () => Fine });

    store.setChoices(mc.id, ['choice-1']);
    store.setFreeText(essay.id, 'my answer');
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));

    await waitFor(() => expect(service.calls).toHaveLength(1));
    expect(service.calls[0]!.sectionId).toBe('sec-1');
    expect(service.calls[0]!.responses.choices).toEqual({ [mc.id]: ['choice-1'] });
    expect(service.calls[0]!.responses.freeText).toEqual({ [essay.id]: 'my answer' });
  });

  it('surfaces the checking → checked transition in an aria-live region', async () => {
    const { container } = setup(docOf(blocksOf('multiple_choice')[0]), {
      resolveComponent: () => Fine,
    });
    const status = container.querySelector('[aria-live="polite"]')!;
    expect(status).toHaveTextContent('');

    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    // Nothing was answered, so the tally (C-3) counts the one question as blank.
    await waitFor(() => expect(status).toHaveTextContent('Checked: 0 of 1 right · 1 left blank.'));
    expect(
      container.querySelector('[data-section-phase="checked"]'),
    ).not.toBeNull();
  });

  it('a crashed GRADABLE block is reported as a check shortfall, not swallowed', async () => {
    const mc = blocksOf('multiple_choice')[0] as { id: string };
    const shortfalls: CheckShortfall[] = [];
    setup(docOf(blocksOf('paragraph')[0], mc), {
      resolveComponent: (type) => (type === 'multiple_choice' ? Exploding : Fine),
      onCheckShortfall: (s) => shortfalls.push(s),
    });

    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    await waitFor(() => expect(shortfalls).toHaveLength(1));
    expect(shortfalls[0]!.crashedBlockIds).toEqual([mc.id]);
    expect(screen.getByText(/couldn’t be checked/)).toBeInTheDocument();
  });

  it('a crashed STATIC block is NOT a shortfall (nothing to grade was lost)', async () => {
    const shortfalls: CheckShortfall[] = [];
    const { service } = setup(docOf(blocksOf('paragraph')[0], blocksOf('multiple_choice')[0]), {
      resolveComponent: (type) => (type === 'paragraph' ? Exploding : Fine),
      onCheckShortfall: (s) => shortfalls.push(s),
    });

    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    await waitFor(() => expect(service.calls).toHaveLength(1));
    expect(shortfalls).toHaveLength(0);
    expect(screen.queryByText(/couldn’t be checked/)).toBeNull();
  });

  it('graph-family blocks check normally at wire v2 — no shortfall', async () => {
    const graph = blocksOf('interactive_graph').find(
      (b) => (b as { interaction?: { type?: string } }).interaction?.type === 'plot_point',
    ) as { id: string };
    const shortfalls: CheckShortfall[] = [];
    const { service, store } = setup(docOf(graph), {
      resolveComponent: () => Fine,
      onCheckShortfall: (s) => shortfalls.push(s),
    });
    store.setGraphWork(graph.id, { interaction: 'plot_point', points: [[0, -1]] });

    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    await waitFor(() => expect(service.calls).toHaveLength(1));
    expect(service.calls[0]!.responses.graphs).toEqual({
      [graph.id]: { interaction: 'plot_point', points: [[0, -1]] },
    });
    expect(shortfalls).toHaveLength(0);
  });

  it('re-check stays available after a first check (parity bundle 7.1A)', async () => {
    const { service } = setup(docOf(blocksOf('multiple_choice')[0]), {
      resolveComponent: () => Fine,
    });
    const button = screen.getByRole('button', { name: 'Check' });

    fireEvent.click(button);
    await waitFor(() => expect(service.calls).toHaveLength(1));
    expect(button).toBeEnabled();
    fireEvent.click(button);
    await waitFor(() => expect(service.calls).toHaveLength(2));
  });

  it('shows the non-blaming failure state when the check cannot run (ruling 2.1A)', async () => {
    const failing = createMockCheckService({ failWith: new Error('offline') });
    const store = createViewerStore({
      userId: TEST_USER_ID,
      activityId: ACTIVITY,
      versionId: VERSION,
      checkService: failing,
    });
    const { container } = render(
      <ViewerContainer
        document={docOf(blocksOf('multiple_choice')[0])}
        store={store}
        versionId={VERSION}
        resolveComponent={() => Fine}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    await waitFor(() =>
      expect(container.querySelector('[aria-live="polite"]')).toHaveTextContent(
        'Couldn’t check — try again.',
      ),
    );
    expect(container.querySelector('[data-section-phase="error"]')).not.toBeNull();
  });
});

describe('print mode', () => {
  it('renders blocks but no check control (chrome is screen-only)', () => {
    const { container } = render(
      <ViewerContainer
        document={docOf(blocksOf('multiple_choice')[0])}
        store={createViewerStore({
          userId: TEST_USER_ID,
          activityId: ACTIVITY,
          versionId: VERSION,
          checkService: createMockCheckService(),
        })}
        mode="print"
        resolveComponent={() => Fine}
      />,
    );
    expect(screen.getByText('rendered multiple_choice')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Check' })).toBeNull();
    expect(container.querySelector('[data-viewer-mode="print"]')).not.toBeNull();
  });
});

describe('the stale-version advisory (ruling S4-T5, LIFTED by eng review D9)', () => {
  /** A check service that reports the student's version has been superseded. */
  function supersedingService(): CheckService {
    return {
      async checkSection(request) {
        return {
          wireVersion: CHECK_WIRE_VERSION,
          sectionId: request.sectionId,
          items: {},
          solutions: {},
          currentVersionId: 'a-newer-version',
        } as SectionCheckResult;
      },
      async fetchReleasedFeedback() {
        return { graded: false, blocks: {} };
      },
    };
  }

  it('the container NEVER renders the stale banner — the route owns the chain', async () => {
    // The banner used to render here, independently of the route's dedup
    // chain — which is how a pinned student got "your unsent work is safe
    // here" stacked against "Reload to get the new version" (s4-retro 8).
    // D9 lifted it into the route's single enumerated chain
    // (StudentViewer.test pins the banner's contract there); THIS pin is the
    // don't-reintroduce guard.
    const doc = sanitizedFixtureDocument();
    const store = createViewerStore({
      userId: TEST_USER_ID,
      activityId: ACTIVITY,
      versionId: VERSION,
      checkService: supersedingService(),
    });
    const { container } = render(
      <ViewerContainer document={doc} store={store} versionId={VERSION} />,
    );
    const sectionId = doc.sections[0]!.id;
    await act(async () => {
      await store.checkSection(sectionId, {});
    });

    // The advisory is IN the store for the route to consume…
    expect(store.getState().newerVersionId).toBe('a-newer-version');
    // …the check itself still succeeded (an offer, not an interruption)…
    expect(store.getState().sections[sectionId]?.phase).toBe('checked');
    // …and the container renders NO banner for it.
    expect(container.querySelector('[data-banner="stale-version"]')).toBeNull();
  });
});
describe('read-only tab (ruling 2.3A / S6-4)', () => {
  it('renders the other-tab notice with an explicit takeover', () => {
    const { container } = setup(docOf(blocksOf('paragraph')[0]), { readOnly: true });

    const banner = container.querySelector('[data-banner="other-tab"]');
    expect(banner).not.toBeNull();
    expect(banner?.textContent).toContain('open in another tab');
  });

  it('says nothing when this tab is the live one', () => {
    const { container } = setup(docOf(blocksOf('paragraph')[0]));
    expect(container.querySelector('[data-banner="other-tab"]')).toBeNull();
  });

  it('disables every control in one move, via the worksheet fieldset', () => {
    const { container } = setup(docOf(blocksOf('paragraph')[0]), { readOnly: true });

    // The point of the fieldset: a block type added years from now inherits
    // this without knowing the rule exists.
    const worksheet = container.querySelector('fieldset.viewer-worksheet');
    expect(worksheet).not.toBeNull();
    expect((worksheet as HTMLFieldSetElement).disabled).toBe(true);
    // The Check button lives inside it, so the browser disables it for us.
    const check = screen.getByRole('button', { name: 'Check' });
    expect(check).toBeDisabled();
  });

  it('leaves the worksheet enabled for the live tab', () => {
    const { container } = setup(docOf(blocksOf('paragraph')[0]));
    const worksheet = container.querySelector('fieldset.viewer-worksheet');
    expect((worksheet as HTMLFieldSetElement).disabled).toBe(false);
    expect(screen.getByRole('button', { name: 'Check' })).toBeEnabled();
  });

  it('"Use it here" calls back exactly once', () => {
    const onTakeOver = vi.fn();
    setup(docOf(blocksOf('paragraph')[0]), { readOnly: true, onTakeOver });

    fireEvent.click(screen.getByRole('button', { name: /use it here/i }));
    expect(onTakeOver).toHaveBeenCalledTimes(1);
  });

  it('hides the takeover button when no handler is wired', () => {
    setup(docOf(blocksOf('paragraph')[0]), { readOnly: true });
    expect(screen.queryByRole('button', { name: /use it here/i })).toBeNull();
  });
});

describe('externalCheck (mixed practice slice 3, ruling 1)', () => {
  it('draws no Check and no status line; the caller checks through the same store, and `locked` still freezes', async () => {
    const blank = blocksOf('fill_in_blank')[0];
    const doc = { ...docOf(blank), meta: { ...fullDoc.meta, submissionMode: 'locked' } } as SanitizedActivityDocument;
    const { container, store, service } = setup(doc, { externalCheck: true });
    expect(screen.queryByRole('button', { name: /check/i })).toBeNull();
    expect(container.querySelector('.viewer-check-group__footer')).toBeNull();
    expect(container.querySelector('.viewer-section__status')).toBeNull();

    const section = indexDocument(doc).sections[0]!;
    await act(async () => {
      await store.checkSection(section.sectionId, section.items);
    });
    expect(service.calls.length).toBe(1);
    expect(container.querySelector('[data-section-frozen="true"]')).not.toBeNull();
    expect(container.querySelector('fieldset.viewer-section__inputs')?.matches(':disabled')).toBe(true);
  });

  it('without it, the footer is still drawn', () => {
    setup(docOf(blocksOf('paragraph')[0]));
    expect(screen.getByRole('button', { name: 'Check' })).toBeTruthy();
  });
});

describe('the reference panel reaches the screen (sixth S9 orphan)', () => {
  // reference-panel-tool.test.tsx owns the panel's own behaviour against a fake
  // renderer. THIS owns the wiring: that ViewerContainer renders it at all,
  // hands it the real block path, and keeps it off the print surface. The
  // component and the wiring are separate failures — the field spent nine days
  // orphaned with its renderer working perfectly.

  /** A document whose panel carries one block, alongside the body. */
  function withPanel(): SanitizedActivityDocument {
    return {
      ...docOf(blocksOf('paragraph')[0]),
      referencePanel: {
        title: 'Formula sheet',
        blocks: blocksOf('math_block'),
      },
    } as SanitizedActivityDocument;
  }

  it('offers the summon on screen and renders the panel’s blocks through the real block path', () => {
    // resolveComponent is injected so the assertion below is about the PATH,
    // not about what a math_block happens to look like: seeing `Fine`'s output
    // proves the panel went through resolveComponent + BlockSlot — the
    // resolver, the boundary and the mode — and not some second render path.
    setup(withPanel(), { resolveComponent: () => Fine });

    fireEvent.click(screen.getByRole('button', { name: 'Formula sheet' }));

    // Scoped to the dialog on purpose: the PRINT box renders the same panel
    // blocks into the DOM too (CSS hides it until @media print), so an unscoped
    // getByText finds two and cannot tell which surface it found. Both existing
    // at once is correct — that is the point of the last test in this block.
    const dialog = screen.getByRole('dialog', { name: 'Formula sheet' });
    expect(within(dialog).getByText('rendered math_block')).toBeInTheDocument();
  });

  it('offers NOTHING when the activity has no reference panel', () => {
    setup(docOf(blocksOf('paragraph')[0]));
    expect(screen.queryByRole('button', { name: /formula|reference/i })).toBeNull();
  });

  it('does NOT put a floating panel on the print surface', () => {
    // ActivityPrint renders this container on SCREEN to show the teacher their
    // print preview. A summon there is chrome that will not be on the paper —
    // the same reason the calculator mounts from the route instead (C16).
    render(
      <ViewerContainer
        document={withPanel()}
        store={createViewerStore({
          userId: TEST_USER_ID,
          activityId: ACTIVITY,
          versionId: VERSION,
          checkService: createMockCheckService(),
        })}
        mode="print"
        resolveComponent={() => Fine}
      />,
    );
    expect(screen.queryByRole('button', { name: 'Formula sheet' })).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('keeps the PRINT box independent of the screen surface', () => {
    // Two surfaces, one field. The print box renders (CSS hides it until
    // @media print) whether or not the panel has been summoned — and the
    // screen tool must not have replaced it.
    const { container } = setup(withPanel());
    expect(container.querySelector('.viewer-reference-print')).not.toBeNull();
  });
});

// =============================================================================
// Side-by-side figures (2026-10-04): the CONTAINER tells a figure its share of
// the row. The component rows (graph-figure.test.tsx) prove what a figure does
// with a share; this proves the real row hands it the right one.
// =============================================================================

describe('a row tells each figure its share of the width', () => {
  const figure = (id: string) => ({
    id,
    type: 'graph_figure',
    axis: { xMin: -4, xMax: 4, yMin: -4, yMax: 4, xGridStep: 1, yGridStep: 1, showGrid: true, snapToGrid: true },
    drawables: [{ kind: 'point', at: [1, 1], label: 'P' }],
    plane: true,
    toScale: false,
  });

  function rowOf(count: number): SanitizedActivityDocument {
    return {
      ...fullDoc,
      sections: [
        {
          ...fullDoc.sections[0]!,
          id: 'sec-1',
          title: 'Section one',
          rows: [
            {
              id: 'row-figs',
              gridLines: 'inherit',
              columns: Array.from({ length: count }, (_, i) => ({
                id: `col-${i}`,
                blocks: [figure(`fig-${i}`)],
              })),
            },
          ],
        },
      ],
    } as unknown as SanitizedActivityDocument;
  }

  /** The point label's font size in each figure (13 at full size). */
  const labelSizes = (container: HTMLElement) =>
    Array.from(container.querySelectorAll('[data-block-type="graph_figure"] svg text'))
      .filter((t) => t.textContent === 'P')
      .map((t) => Number(t.getAttribute('font-size')));
  const tickLabels = (container: HTMLElement) =>
    container.querySelectorAll('[data-block-type="graph_figure"] svg g[font-size="11"] text').length;

  it('two per row: full-size labels, tick labels kept', () => {
    const { container } = setup(rowOf(2));
    expect(labelSizes(container)).toEqual([13, 13]);
    expect(tickLabels(container)).toBeGreaterThan(0);
  });

  it('four per row: labels 1.75x, no tick labels', () => {
    const { container } = setup(rowOf(4));
    expect(labelSizes(container)).toEqual([22.8, 22.8, 22.8, 22.8]);
    expect(tickLabels(container)).toBe(0);
  });

  it('three per row: labels 1.3x', () => {
    const { container } = setup(rowOf(3));
    expect(labelSizes(container)).toEqual([16.9, 16.9, 16.9]);
  });
});

// RULING T1 (gui-sweep-rulings.md): "Try again" only where a retry exists.
describe('a wrong answer says "Try again" only where a retry exists (T1)', () => {
  const Wrong: ComponentType<BlockComponentProps> = () => <StatePill state="incorrect" />;
  const blank = () => blocksOf('fill_in_blank')[0];
  const lockedDoc = () =>
    ({ ...docOf(blank()), meta: { ...fullDoc.meta, submissionMode: 'locked' } }) as SanitizedActivityDocument;
  const label = (c: HTMLElement) => c.querySelector('.viewer-state-pill__label')?.textContent;

  it('a free section, checked: "Try again" (the Check is still there)', async () => {
    const { container, store } = setup(docOf(blank()), { resolveComponent: () => Wrong });
    const section = indexDocument(docOf(blank())).sections[0]!;
    await act(async () => {
      await store.checkSection(section.sectionId, section.items);
    });
    expect(label(container)).toBe('Try again');
  });

  it('a locked section once checked: "Not quite"', async () => {
    const doc = lockedDoc();
    const { container, store } = setup(doc, { resolveComponent: () => Wrong });
    expect(label(container)).toBe('Try again');
    const section = indexDocument(doc).sections[0]!;
    await act(async () => {
      await store.checkSection(section.sectionId, section.items);
    });
    expect(container.querySelector('[data-section-frozen="true"]')).not.toBeNull();
    expect(label(container)).toBe('Not quite');
  });

  // A failed RE-check leaves the first check's verdicts on screen. They say
  // "Try again" only when a retry can still work (the status line's split).
  async function recheckFailing(err: Error) {
    let fail = false;
    const inner = createMockCheckService();
    const service = {
      ...inner,
      checkSection: (...args: Parameters<typeof inner.checkSection>) => {
        if (fail) return Promise.reject(err);
        return inner.checkSection(...args);
      },
    } as typeof inner;
    const store = createViewerStore({ userId: TEST_USER_ID, activityId: ACTIVITY, versionId: VERSION, checkService: service });
    const doc = docOf(blank());
    const { container } = render(
      <ViewerContainer document={doc} store={store} versionId={VERSION} resolveComponent={() => Wrong} />,
    );
    const section = indexDocument(doc).sections[0]!;
    await act(async () => {
      await store.checkSection(section.sectionId, section.items);
    });
    fail = true;
    await act(async () => {
      await store.checkSection(section.sectionId, section.items).catch(() => undefined);
    });
    expect(container.querySelector('[data-section-phase="error"]')).not.toBeNull();
    return container;
  }

  it('a failed re-check only a reload can fix (stale page): "Not quite"', async () => {
    const c = await recheckFailing(new CheckError('stale_client', 'stale'));
    expect(label(c)).toBe('Not quite');
  });

  it('a failed re-check a sign-in must fix: "Not quite"', async () => {
    const c = await recheckFailing(new CheckError('unauthenticated', 'expired'));
    expect(label(c)).toBe('Not quite');
  });

  it('a failed re-check that a retry can fix (server error): still "Try again"', async () => {
    const c = await recheckFailing(new CheckError('server_error', 'boom'));
    expect(label(c)).toBe('Try again');
  });

  it('a mixed-practice item (externalCheck): "Not quite"', () => {
    const { container } = setup(docOf(blank()), { resolveComponent: () => Wrong, externalCheck: true });
    expect(label(container)).toBe('Not quite');
  });

  it('a read-only view: "Not quite"', () => {
    const { container } = setup(docOf(blank()), { resolveComponent: () => Wrong, readOnly: true });
    expect(label(container)).toBe('Not quite');
  });

  it('outside any container the default is the neutral wording', () => {
    const { container } = render(<StatePill state="incorrect" />);
    expect(label(container)).toBe('Not quite');
  });
});
