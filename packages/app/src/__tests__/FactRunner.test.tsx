// @vitest-environment jsdom
// The runner's screens, bound to rendered output (D43 slice 1; DR-2, DR-5,
// CR-16). factRun.test.ts covers the timing rules; this file covers what the
// DOM does with them: the keypad registers on pointer-down WITHOUT taking
// focus, the keys a scope does not use are absent, and the word "probe" never
// reaches the page.
import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import FactRunner, { aboutMinutes } from '../practice/FactRunner';
import FactsDemo from '../routes/FactsDemo';
import type { ProbeItem } from '../practice/factRun';

afterEach(cleanup);

const PLAIN: ProbeItem[] = [
    { n: 1, display: '7 × 8 = __', spoken: 'seven times eight', answer: '56' },
    { n: 2, display: '9 × 6 = __', spoken: 'nine times six', answer: '54' },
];

function runner(items = PLAIN) {
    return render(
        <FactRunner
            items={items}
            ceilingS={15}
            savedLine="Your answers are saved. This is not marked."
            doneAction={{ label: 'Go to your classes', onClick: () => {} }}
        />,
    );
}

describe('FactRunner', () => {
    it('states the time in words, never as a clock (DR-6)', () => {
        expect(aboutMinutes(40)).toBe('About 7 minutes');
        expect(aboutMinutes(65)).toBe('About 11 minutes');
        expect(aboutMinutes(3)).toBe('About 1 minute');
        runner();
        expect(screen.getByText('About 1 minute.')).toBeTruthy();
        // Author finding 2026-10-05: the intro says either input is fine.
        expect(screen.getByText(/type on your keyboard or tap the number keys on the screen/)).toBeTruthy();
    });

    it('a two-part check says so on the intro, with Part 1\'s time', () => {
        const two: ProbeItem[] = [
            ...Array.from({ length: 42 }, (_, i) => ({ n: i + 1, display: `${i} = __`, spoken: 's', answer: '1', part: 1 })),
            ...Array.from({ length: 56 }, (_, i) => ({ n: i + 43, display: `${i} = __`, spoken: 's', answer: '1', part: 2 })),
        ];
        runner(two);
        expect(screen.getByText('Two parts, with a break between them. Part 1 is about 7 minutes.')).toBeTruthy();
    });

    it('a keypad key registers on pointer-down and never takes focus (DR-2)', () => {
        runner();
        fireEvent.click(screen.getByRole('button', { name: 'Start' }));
        const answer = screen.getByTestId('fx-answer');
        expect(document.activeElement).toBe(answer);
        const seven = screen.getByRole('button', { name: '7' });
        const down = fireEvent.pointerDown(seven);
        expect(down).toBe(false); // default prevented: no focus move
        expect(answer.textContent).toBe('7');
        // A mouse click after the pointer-down does not type a second 7.
        fireEvent.click(seven, { detail: 1 });
        expect(answer.textContent).toBe('7');
        // A keyboard activation of a FOCUSED key arrives as a click with detail 0.
        fireEvent.click(seven, { detail: 0 });
        expect(answer.textContent).toBe('77');
    });

    it('keys typed on the answer box register; the minus and point keys are absent when nothing uses them (CR-16)', () => {
        runner();
        fireEvent.click(screen.getByRole('button', { name: 'Start' }));
        const answer = screen.getByTestId('fx-answer');
        fireEvent.keyDown(answer, { key: '4' });
        fireEvent.keyDown(answer, { key: '2' });
        fireEvent.keyDown(answer, { key: 'Backspace' });
        expect(answer.textContent).toBe('4');
        expect(screen.queryByRole('button', { name: 'Negative sign' })).toBeNull();
        expect(screen.queryByRole('button', { name: 'Decimal point' })).toBeNull();
    });

    it('shows the minus and point keys, and a true minus, when the items use them', () => {
        runner([{ n: 1, display: '6 × (−4) = __', spoken: 'six times negative four', answer: '-24' }, { n: 2, display: '3/4 = __ as a decimal', spoken: 'three quarters as a decimal', answer: '0.75' }]);
        fireEvent.click(screen.getByRole('button', { name: 'Start' }));
        fireEvent.pointerDown(screen.getByRole('button', { name: 'Negative sign' }));
        fireEvent.pointerDown(screen.getByRole('button', { name: '2' }));
        expect(screen.getByTestId('fx-answer').textContent).toBe('−2');
        expect(screen.getByRole('button', { name: 'Decimal point' })).toBeTruthy();
    });
    it('a list item puts a comma key above Enter (0121, F2)', () => {
        // (What the key and the keyboard's "," and space do is factRun.test.ts's.)
        runner([{ n: 1, display: 'Factors of 12: __', spoken: 'f', answer: '1,2,3,4,6,12', match: 'set' }]);
        fireEvent.click(screen.getByRole('button', { name: 'Start' }));
        const comma = screen.getByRole('button', { name: 'Comma' });
        expect(comma.closest('.fx-pad')?.classList.contains('fx-pad--comma')).toBe(true);
    });

    it('no comma key when no item is a list', () => {
        runner();
        fireEvent.click(screen.getByRole('button', { name: 'Start' }));
        expect(screen.queryByRole('button', { name: 'Comma' })).toBeNull();
        expect(document.querySelector('.fx-pad--comma')).toBeNull();
    });
});

describe('/facts/demo', () => {
    it('says it is a demo, and the word "probe" never renders (DR-5)', async () => {
        const { container } = render(
            <MemoryRouter>
                <FactsDemo />
            </MemoryRouter>,
        );
        expect(screen.getByText('This is a demo. Nothing you type is saved.')).toBeTruthy();
        expect(container.textContent).not.toMatch(/probe/i);
        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: 'Start' }));
        });
        expect(container.textContent).not.toMatch(/probe/i);
        expect(screen.getByText(/stick with whichever you start with/)).toBeTruthy();
    });
});
