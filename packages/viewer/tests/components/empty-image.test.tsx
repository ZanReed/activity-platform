// @vitest-environment jsdom
// =============================================================================
// empty-image.test.tsx — an image with no picture draws NOTHING (UI review G-2,
// image half, option A ruled 2026-12-05)
// -----------------------------------------------------------------------------
// A draft may now hold an image block whose src is '' (the editor's unfilled
// placeholder), and the pre-publish check refuses to publish one. But a draft
// preview, a teacher's print of a draft, or a version that slipped past the
// check can still carry one into the viewer. Bound to RENDERED output: the
// document goes through the same sanitize → ViewerContainer path every served
// page takes, and the page must hold no <img> without a src, no empty figure
// box, and no wrapper for the dropped block — in the body, inside a worked
// example, and in the reference panel.
// =============================================================================

import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import {
  ActivityDocument,
  createEmptyDocument,
  createImageBlock,
  createParagraphBlock,
  createWorkedExampleBlock,
} from '@activity/schema';
import {
  ViewerContainer,
  createMockCheckService,
  createViewerStore,
  sanitizeActivityDocument,
} from '../../src/index.js';
import Image from '../../src/blocks/Image.js';
import { TEST_USER_ID } from '../helpers/ids.js';

const ACTIVITY = 'aaaaaaaa-0000-4000-8000-000000000003';
const VERSION = 'bbbbbbbb-0000-4000-8000-000000000003';
const PICTURE = 'https://example.com/cat.png';

function documentWithPlaceholders(): ActivityDocument {
  const doc = createEmptyDocument({ title: 'Placeholders' });
  const example = createWorkedExampleBlock();
  example.content = [createImageBlock(''), createParagraphBlock(), createImageBlock(PICTURE, 'in the example')];
  const column = doc.sections[0]!.rows[0]!.columns[0]!;
  column.blocks = [createImageBlock(''), createImageBlock(PICTURE, 'a cat'), example, createImageBlock('')];
  doc.referencePanel = { title: 'Reference', blocks: [createImageBlock('')] } as never;
  // Schema-valid as a DRAFT: the empty placeholder parses (whitespace is the
  // editor's trimmed placeholder; it is set after the parse below).
  const parsed = ActivityDocument.parse({ ...doc, sections: doc.sections });
  const columnBlocks = parsed.sections[0]!.rows[0]!.columns[0]!.blocks;
  (columnBlocks[3] as { src: string }).src = '  ';
  return parsed;
}

function renderServed(doc: ActivityDocument) {
  const store = createViewerStore({
    userId: TEST_USER_ID,
    activityId: ACTIVITY,
    versionId: VERSION,
    checkService: createMockCheckService({}),
  });
  return render(
    <ViewerContainer document={sanitizeActivityDocument(doc)} store={store} versionId={VERSION} />,
  );
}

describe('an empty image placeholder draws nothing', () => {
  it('through sanitize → container: only the real pictures render, and nothing stands in for the others', () => {
    const { container } = renderServed(documentWithPlaceholders());

    const imgs = Array.from(container.querySelectorAll('img'));
    expect(imgs.map((img) => img.getAttribute('src'))).toEqual([PICTURE, PICTURE]);
    // No figure box without a picture inside it.
    for (const figure of Array.from(container.querySelectorAll('figure.viewer-image'))) {
      expect(figure.querySelector('img'), 'an empty figure box was drawn').not.toBeNull();
    }
    // The dropped top-level placeholders leave no wrapper either: one image
    // wrapper, for the one real top-level picture.
    expect(container.querySelectorAll('[data-block-wrapper="image"]:not(.viewer-block--nested)')).toHaveLength(1);
  });

  it('sanitize drops the placeholder from the body, the worked example and the reference panel', () => {
    const served = sanitizeActivityDocument(documentWithPlaceholders()) as unknown as {
      sections: { rows: { columns: { blocks: { type: string; src?: string; content?: { type: string; src?: string }[] }[] }[] }[] }[];
      referencePanel?: { blocks: unknown[] };
    };
    const blocks = served.sections[0]!.rows[0]!.columns[0]!.blocks;
    expect(blocks.map((b) => b.type)).toEqual(['image', 'worked_example']);
    expect(blocks[0]!.src).toBe(PICTURE);
    expect(blocks[1]!.content!.map((c) => c.type)).toEqual(['paragraph', 'image']);
    expect(served.referencePanel?.blocks).toEqual([]);
  });

  it('drops a placeholder from a FADED worked example too', () => {
    const doc = createEmptyDocument({ title: 'Faded' }) as unknown as {
      sections: { rows: { columns: { blocks: unknown[] }[] }[] }[];
    };
    doc.sections[0]!.rows[0]!.columns[0]!.blocks = [
      { type: 'faded_worked_example', content: [createImageBlock(''), createParagraphBlock()] },
    ];
    const served = sanitizeActivityDocument(doc as never) as unknown as {
      sections: { rows: { columns: { blocks: { content: { type: string }[] }[] }[] }[] }[];
    };
    expect(served.sections[0]!.rows[0]!.columns[0]!.blocks[0]!.content.map((c) => c.type)).toEqual(['paragraph']);
  });

  it('a column holding only a placeholder serves EMPTY, and renders as an empty cell, not an error', () => {
    // Column.blocks is minLength(1) in the schema, but nothing re-parses a
    // served document; this is reachable only in a draft preview or print.
    const doc = createEmptyDocument({ title: 'Only a placeholder' });
    doc.sections[0]!.rows[0]!.columns[0]!.blocks = [createImageBlock('')];
    const served = sanitizeActivityDocument(doc);
    expect(served.sections[0]!.rows[0]!.columns[0]!.blocks).toEqual([]);
    const { container } = renderServed(doc);
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('[data-block-error]')).toBeNull();
  });

  it('the Image component itself draws nothing for an empty src (the backstop)', () => {
    const { container } = render(<Image block={createImageBlock('') as never} mode="screen" />);
    expect(container.innerHTML).toBe('');
  });
});
