// @vitest-environment jsdom
// =============================================================================
// useUndo.test.tsx — the one undo window (review C10 slice 6,
// docs/design/c10-shared-ui-pieces.md §4), through the floating toasts.
// -----------------------------------------------------------------------------
// The four copies this replaced had two windows (6 and 7 s), three of them no
// hover pause, a focus handoff that never ran, a double announcement, a
// double-click that sent two restores, and an undo that died with its panel.
// (The editor's 8 s block-delete toast is not one of them, by ruling.)
// =============================================================================
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { useRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import UndoToasts from '../components/UndoToasts';
import { UNDO_WINDOW_MS, useUndo, type UndoOffer } from '../lib/useUndo';

let state: ReturnType<typeof useUndo>;
function Harness() {
    const after = useRef<HTMLButtonElement>(null);
    state = useUndo(after);
    return (
        <>
            <button type="button" ref={after}>
                Search
            </button>
            <UndoToasts state={state} />
        </>
    );
}

const offer = (over: Partial<UndoOffer> = {}): UndoOffer => ({
    id: 'a1',
    label: 'Deleted “Ratios”',
    failedLabel: 'Couldn’t undo — “Ratios” is still deleted.',
    restore: vi.fn(async () => {}),
    ...over,
});
const toast = () => document.querySelector<HTMLElement>('[data-undo-toast]');
const toasts = () => [...document.querySelectorAll<HTMLElement>('[data-undo-toast]')];
const flush = async () => {
    await act(async () => {
        for (let i = 0; i < 5; i++) await Promise.resolve();
    });
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
    cleanup();
    vi.useRealTimers();
});

describe('useUndo + UndoToasts', () => {
    it('the window is 7 s', () => {
        expect(UNDO_WINDOW_MS).toBe(7000);
        render(<Harness />);
        act(() => state.offer(offer()));
        act(() => vi.advanceTimersByTime(UNDO_WINDOW_MS - 1));
        expect(toast()).not.toBeNull();
        act(() => vi.advanceTimersByTime(1));
        expect(toast()).toBeNull();
    });

    it('hover and focus hold it open; leaving gives a full window again', () => {
        render(<Harness />);
        act(() => state.offer(offer()));
        const row = toast()!;
        fireEvent.mouseEnter(row);
        act(() => vi.advanceTimersByTime(60_000));
        expect(toast()).not.toBeNull();
        fireEvent.focus(screen.getByRole('button', { name: 'Undo' }));
        fireEvent.mouseLeave(row);
        act(() => vi.advanceTimersByTime(60_000));
        expect(toast()).not.toBeNull(); // still focused
        fireEvent.blur(screen.getByRole('button', { name: 'Undo' }), { relatedTarget: document.body });
        act(() => vi.advanceTimersByTime(UNDO_WINDOW_MS));
        expect(toast()).toBeNull();
    });

    it('a double press sends ONE restore; success removes the toast and focus goes to focusAfter', async () => {
        let done!: () => void;
        const restore = vi.fn(() => new Promise<void>((r) => (done = r)));
        render(<Harness />);
        act(() => state.offer(offer({ restore })));
        const undo = screen.getByRole('button', { name: 'Undo' });
        undo.focus();
        fireEvent.click(undo);
        fireEvent.click(screen.getByRole('button', { name: 'Undoing…' }));
        await flush();
        expect(restore).toHaveBeenCalledTimes(1);
        // Never `disabled` while it runs: focus stays on it.
        expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Undoing…' }));
        await act(async () => done());
        await flush();
        expect(toast()).toBeNull();
        expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Search' }));
    });

    it('a failed undo says so, keeps focus in the row, then still expires', async () => {
        render(<Harness />);
        act(() => state.offer(offer({ restore: vi.fn(async () => Promise.reject(new Error('offline'))) })));
        const undo = screen.getByRole('button', { name: 'Undo' });
        undo.focus();
        fireEvent.focus(undo);
        fireEvent.click(undo);
        await flush();
        act(() => vi.advanceTimersByTime(20)); // the focus move waits a frame
        expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Dismiss' }));
        // A blur some browsers never fire must not hold it open.
        (document.activeElement as HTMLElement).blur();
        expect(toast()!.textContent).toContain('is still deleted');
        expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
        act(() => vi.advanceTimersByTime(UNDO_WINDOW_MS));
        expect(toast()).toBeNull();
    });

    it('offers stack, one announcement each; ✕ dismisses one without restoring', () => {
        render(<Harness />);
        const r1 = vi.fn(async () => {});
        act(() => state.offer(offer({ id: 'a1', restore: r1 })));
        act(() => state.offer(offer({ id: 'a2', label: 'Deleted “Area”' })));
        expect(toasts()).toHaveLength(2);
        // ONE live region, always on the page, so each new row is read once.
        expect(document.querySelectorAll('[aria-live]')).toHaveLength(1);
        expect(toasts().every((t) => !t.hasAttribute('role'))).toBe(true);
        fireEvent.click(screen.getAllByRole('button', { name: 'Dismiss' })[0]!);
        expect(toasts()).toHaveLength(1);
        expect(toast()!.textContent).toContain('Area');
        expect(r1).not.toHaveBeenCalled();
    });
});

describe('a replaced offer (Fable review)', () => {
    it('a restore still running for the old offer cannot remove the new one', async () => {
        let done!: () => void;
        render(<Harness />);
        act(() => state.offer(offer({ restore: () => new Promise<void>((r) => (done = r)) })));
        fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
        await flush(); // the restore starts
        act(() => state.offer(offer({ label: 'Deleted “Ratios” again' })));
        await act(async () => done());
        await flush();
        expect(toast()!.textContent).toContain('again');
        expect(screen.getByRole('button', { name: 'Undo' })).toBeTruthy();
    });
});

// ---- the ratchet ---------------------------------------------------------------
// A NAME ratchet: the four old copies' state and timer names may not come
// back outside lib/useUndo (a new copy under other names is not caught; the
// rule itself is in the design doc). The editor's block-delete toast is the
// one exception, by ruling (local history, closes on the next edit; §4 "NOT
// unified"); its timer is DELETE_TOAST_MS and is not matched.
function sources(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) return name === '__tests__' ? [] : sources(path);
        return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
    });
}

describe('the undo ratchet', () => {
    it('no hand-rolled undo window outside lib/useUndo', () => {
        const src = join(__dirname, '..');
        const handRolled = /\b(?:setUndo|setUndos|setUndoStack|undoTimers?|UNDO_MS)\b|\bUNDO_WINDOW_MS\s*=/;
        const found = sources(src)
            .filter((f) => handRolled.test(readFileSync(f, 'utf8')))
            .map((f) => relative(src, f));
        expect(found).toEqual(['lib/useUndo.ts']);
    });
});
