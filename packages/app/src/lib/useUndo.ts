// =============================================================================
// lib/useUndo.ts — the undo window after a committed action (review C10 slice
// 6, docs/design/c10-shared-ui-pieces.md §4)
// -----------------------------------------------------------------------------
// Every teacher undo here is a COMPENSATING action: the delete or removal has
// already committed, and Undo calls a second request. This hook owns the
// window and nothing else; each screen renders its own row (a floating toast
// via components/UndoToasts.tsx, or the class panel's inline row), spreading
// `rowProps(id)` on it. Announce a new offer from a live region that is
// ALREADY on the page (a row inserted with its text is not reliably read).
//
// The rules, the same everywhere (they differed per copy before):
//   - ONE window, UNDO_WINDOW_MS, paused while the row is hovered or holds
//     focus, and re-armed with a full window when it is left (never less).
//   - Offers STACK; a new offer for the same id replaces the old one, and a
//     restore still running for the old one can no longer touch the new one.
//   - ONE undo at a time per row: a second press while it runs does nothing.
//   - A failed undo leaves the row saying so (phase 'failed'); it still
//     expires, focus stays in the row (on its ✕), and ✕ dismisses it.
//   - When a row that holds focus goes away (expiry, success, dismiss), focus
//     goes to `focusAfter` (without scrolling) if one is given (DR-14).
// =============================================================================

import { useCallback, useEffect, useId, useRef, useState, type RefObject } from 'react';

/** How long a committed delete or removal stays undoable on screen. */
export const UNDO_WINDOW_MS = 7000;

export interface UndoOffer {
    id: string;
    /** What was done, for the row ("Deleted “Ratios 2”"). */
    label: string;
    /** What the row says if the undo request fails. */
    failedLabel: string;
    /** The compensating request. Rejects to say the undo failed. */
    restore: () => Promise<void>;
}

export type UndoPhase = 'counting' | 'restoring' | 'failed';
export interface UndoItem extends UndoOffer {
    phase: UndoPhase;
    /** Which offer this is: a replaced offer's late restore is ignored. */
    seq: number;
}

export interface UndoRowProps {
    'data-undo-row-id': string;
    onMouseEnter: () => void;
    onMouseLeave: () => void;
    onFocus: () => void;
    onBlur: (e: { currentTarget: Element; relatedTarget: EventTarget | null }) => void;
}

export interface UndoState {
    items: UndoItem[];
    offer: (o: UndoOffer) => void;
    undo: (id: string) => void;
    dismiss: (id: string) => void;
    rowProps: (id: string) => UndoRowProps;
}

export function useUndo(focusAfter?: RefObject<HTMLElement | null>): UndoState {
    // Row ids are scoped to this hook, so two screens (two class cards) with
    // the same activity id never move each other's focus.
    const scope = useId();
    const [items, setItems] = useState<UndoItem[]>([]);
    const itemsRef = useRef(items);
    itemsRef.current = items;
    const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
    const hovered = useRef(new Set<string>());
    const focused = useRef(new Set<string>());
    const seq = useRef(0);
    const mounted = useRef(true);
    const focusRef = useRef(focusAfter);
    focusRef.current = focusAfter;

    useEffect(() => {
        mounted.current = true;
        const all = timers.current;
        return () => {
            mounted.current = false;
            for (const t of all.values()) clearTimeout(t);
            all.clear();
        };
    }, []);

    // Everything below reads refs only, so one set of functions serves every
    // render; built once.
    const api = useRef<Omit<UndoState, 'items'> | null>(null);
    if (api.current === null) {
        const rowId = (id: string) => `${scope}:${id}`;
        const held = (id: string) => hovered.current.has(id) || focused.current.has(id);
        const stopTimer = (id: string) => {
            const t = timers.current.get(id);
            if (t) clearTimeout(t);
            timers.current.delete(id);
        };
        const rowHasFocus = (id: string) =>
            document.activeElement?.closest('[data-undo-row-id]')?.getAttribute('data-undo-row-id') === rowId(id);
        const write = (next: (list: UndoItem[]) => UndoItem[]) => {
            itemsRef.current = next(itemsRef.current);
            setItems(next);
        };
        const current = (id: string, mine: number) => itemsRef.current.some((u) => u.id === id && u.seq === mine);
        const remove = (id: string) => {
            stopTimer(id);
            hovered.current.delete(id);
            focused.current.delete(id);
            const hadFocus = rowHasFocus(id);
            write((list) => list.filter((u) => u.id !== id));
            if (hadFocus) focusRef.current?.current?.focus({ preventScroll: true });
        };
        const arm = (id: string) => {
            stopTimer(id);
            if (!mounted.current || held(id)) return;
            timers.current.set(
                id,
                setTimeout(() => remove(id), UNDO_WINDOW_MS),
            );
        };
        const resumable = (id: string) => itemsRef.current.some((u) => u.id === id && u.phase !== 'restoring');
        api.current = {
            offer: (o) => {
                const item: UndoItem = { ...o, phase: 'counting', seq: ++seq.current };
                write((list) => [...list.filter((u) => u.id !== o.id), item]);
                arm(o.id);
            },
            undo: (id) => {
                const item = itemsRef.current.find((u) => u.id === id);
                if (!item || item.phase !== 'counting') return;
                const mine = item.seq;
                const setPhase = (phase: UndoPhase) =>
                    write((list) => list.map((u) => (u.id === id && u.seq === mine ? { ...u, phase } : u)));
                stopTimer(id);
                setPhase('restoring');
                Promise.resolve()
                    .then(() => item.restore())
                    .then(
                        () => {
                            if (mounted.current && current(id, mine)) remove(id);
                        },
                        () => {
                            if (!mounted.current || !current(id, mine)) return;
                            const hadFocus = rowHasFocus(id);
                            setPhase('failed');
                            // The focused Undo button is replaced by the failure
                            // text: keep focus in the row (its ✕), and do not let
                            // a blur some browsers never fire hold the row open.
                            focused.current.delete(id);
                            arm(id);
                            if (hadFocus) {
                                requestAnimationFrame(() => {
                                    document
                                        .querySelector<HTMLElement>(`[data-undo-row-id="${rowId(id)}"] button`)
                                        ?.focus({ preventScroll: true });
                                });
                            }
                        },
                    );
            },
            dismiss: remove,
            rowProps: (id) => ({
                'data-undo-row-id': rowId(id),
                onMouseEnter: () => {
                    hovered.current.add(id);
                    stopTimer(id);
                },
                onMouseLeave: () => {
                    hovered.current.delete(id);
                    if (resumable(id)) arm(id);
                },
                onFocus: () => {
                    focused.current.add(id);
                    stopTimer(id);
                },
                onBlur: (e) => {
                    // focus-within: resume only when focus truly left the row.
                    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
                    focused.current.delete(id);
                    if (resumable(id)) arm(id);
                },
            }),
        };
    }
    const stable = useCallback(() => api.current!, []);
    return { items, ...stable() };
}
