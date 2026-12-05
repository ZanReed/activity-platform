// @vitest-environment jsdom
// =============================================================================
// uploadProgressPopovers.test.tsx — the two editor popovers show upload progress
// -----------------------------------------------------------------------------
// ImageEditPopover and DefinitionEditPopover call lib/uploadImage directly, so
// the module is mocked here and its onProgress driven by hand. Each popover must
// show an indeterminate bar at once, a valued bar once progress arrives, and no
// bar after success or failure. Closing unmounts them (their hosts mount on
// selection), which takes the bar with it; the image popover also resets its
// upload state when it reopens or retargets. (Queries pass `hidden: true`: a
// popover stays visibility:hidden until floating-ui positions it, which jsdom
// never does.)
// =============================================================================

import { afterEach, describe, expect, it, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';

const h = vi.hoisted(() => {
    const noop = () => undefined;
    return {
        report: noop as (f: number) => void,
        finish: noop as (url: string) => void,
        fail: noop as (e: Error) => void,
    };
});

vi.mock('../lib/uploadImage', () => ({
    ALLOWED_IMAGE_TYPES: ['image/png'],
    uploadImage: vi.fn(
        (_id: string, _file: File, onProgress?: (f: number) => void) =>
            new Promise<string>((res, rej) => {
                h.report = onProgress ?? (() => undefined);
                h.finish = res;
                h.fail = rej;
            }),
    ),
}));

import ImageEditPopover from '../editor/components/ImageEditPopover';
import DefinitionEditPopover from '../editor/components/DefinitionEditPopover';
import { uploadImage } from '../lib/uploadImage';

const ACTIVITY = '290f0951-1111-2222-3333-444455556666';
const png = () => new File(['x'], 'x.png', { type: 'image/png' });

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

/** Picks a file, walks progress through null → 0.3, then settles. */
async function walk(input: () => HTMLInputElement, settle: () => void) {
    fireEvent.change(input(), { target: { files: [png()] } });
    const bar = await screen.findByLabelText('Upload progress', { selector: 'progress' });
    expect(bar.hasAttribute('value')).toBe(false);
    act(() => h.report(0.3));
    expect(screen.getByRole('progressbar', { hidden: true })).toHaveAttribute('value', '0.3');
    await act(async () => settle());
    expect(screen.queryByRole('progressbar', { hidden: true })).toBeNull();
}

describe('ImageEditPopover', () => {
    function mount() {
        const anchor = document.createElement('div');
        document.body.append(anchor);
        const onChange = vi.fn();
        const el = (imageId: string) => (
            <ImageEditPopover
                referenceElement={anchor}
                isOpen
                imageId={imageId}
                initialSrc=""
                width={null}
                align={null}
                activityId={ACTIVITY}
                onChange={onChange}
                onClose={() => {}}
                onDelete={() => {}}
            />
        );
        const view = render(el('img-1'));
        const toUploadTab = () => fireEvent.click(screen.getByText('Upload', { selector: '[role="tab"]' }));
        toUploadTab();
        return {
            onChange,
            input: () => document.querySelector('.image-edit-popover__file-input') as HTMLInputElement,
            retarget: (imageId: string) => {
                view.rerender(el(imageId));
                toUploadTab();
            },
        };
    }

    it('a retarget mid-upload clears the bar, and the old upload cannot bring it back', async () => {
        const { input, retarget } = mount();
        fireEvent.change(input(), { target: { files: [png()] } });
        await screen.findByRole('progressbar', { hidden: true });
        const lateReport = h.report;
        const lateFail = h.fail;
        retarget('img-2');
        expect(screen.queryByRole('progressbar', { hidden: true })).toBeNull();
        act(() => lateReport(0.9));
        expect(screen.queryByRole('progressbar', { hidden: true })).toBeNull();
        await act(async () => lateFail(new Error('late failure')));
        expect(screen.queryByText('late failure')).toBeNull();
    });

    it('shows progress while uploading and clears it on success', async () => {
        const { onChange, input } = mount();
        await walk(input, () => h.finish('https://cdn.example/x.png'));
        expect(onChange).toHaveBeenCalledWith({ src: 'https://cdn.example/x.png' });
        expect(uploadImage).toHaveBeenCalledWith(ACTIVITY, expect.any(File), expect.any(Function));
    });

    it('clears it on error, and shows the error as before', async () => {
        const { input } = mount();
        await walk(input, () => h.fail(new Error('Not authorized to upload to this activity.')));
        expect(screen.getByText('Not authorized to upload to this activity.')).toBeInTheDocument();
    });

    it('clears it on close: unmounting takes the bar with it', async () => {
        const { input } = mount();
        fireEvent.change(input(), { target: { files: [png()] } });
        await screen.findByRole('progressbar', { hidden: true });
        cleanup();
        expect(screen.queryByRole('progressbar', { hidden: true })).toBeNull();
        // A late event after close must not throw.
        act(() => h.report(0.9));
    });
});

describe('DefinitionEditPopover', () => {
    function mount() {
        const anchor = document.createElement('div');
        document.body.append(anchor);
        render(
            <DefinitionEditPopover
                referenceElement={anchor}
                initialContent={[{ id: 'p1', type: 'paragraph', content: [{ type: 'text', text: 'A ratio of two numbers.', marks: [] }] } as never]}
                activityId={ACTIVITY}
                onChange={() => {}}
                onRemove={() => {}}
                onClose={() => {}}
                onExpand={() => {}}
            />,
        );
        return { input: () => document.querySelector('input[type="file"]') as HTMLInputElement };
    }

    it('shows progress while uploading and clears it on success', async () => {
        const { input } = mount();
        await walk(input, () => h.finish('https://cdn.example/x.png'));
        expect(uploadImage).toHaveBeenCalledWith(ACTIVITY, expect.any(File), expect.any(Function));
    });

    it('clears it on error, and shows the error as before', async () => {
        const { input } = mount();
        await walk(input, () => h.fail(new Error('Upload failed (network error).')));
        expect(screen.getByText('Upload failed (network error).')).toBeInTheDocument();
    });
});
