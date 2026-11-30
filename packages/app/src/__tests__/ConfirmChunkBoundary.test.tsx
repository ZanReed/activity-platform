// @vitest-environment jsdom
// ConfirmChunkBoundary.test.tsx — a lazy confirm whose chunk cannot load
// cancels its action and leaves the page (and an unsaved grade) standing
// (review C10 slice 5; Fable review).
import { act, cleanup, render, screen } from '@testing-library/react';
import { Suspense, lazy } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ConfirmChunkBoundary from '../components/ConfirmChunkBoundary';

afterEach(cleanup);

describe('ConfirmChunkBoundary', () => {
    it('a chunk that fails to load calls onFail and renders nothing; the rest of the page stays', async () => {
        const Broken = lazy(() => Promise.reject(new Error('Failed to fetch dynamically imported module')));
        const onFail = vi.fn();
        const quiet = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        try {
            render(
                <div>
                    <p>Unsaved grade: 7</p>
                    <ConfirmChunkBoundary onFail={onFail}>
                        <Suspense fallback={null}>
                            <Broken />
                        </Suspense>
                    </ConfirmChunkBoundary>
                </div>,
            );
            await act(async () => {
                await new Promise((r) => setTimeout(r, 0));
            });
            expect(onFail).toHaveBeenCalledTimes(1);
            expect(screen.getByText('Unsaved grade: 7')).toBeTruthy();
        } finally {
            quiet.mockRestore();
        }
    });

    it('a chunk that loads renders as usual', async () => {
        const Fine = lazy(async () => ({ default: () => <p>Discard changes?</p> }));
        render(
            <ConfirmChunkBoundary onFail={() => {}}>
                <Suspense fallback={null}>
                    <Fine />
                </Suspense>
            </ConfirmChunkBoundary>,
        );
        expect(await screen.findByText('Discard changes?')).toBeTruthy();
    });
});
