// @vitest-environment jsdom
// Fable print stress pass 2026-12-08, F1: the teacher's print page re-seeds
// the same blocks for Version B, C and D, and every equation kept Version A's
// numbers — the components rendered once and never again. The maths must
// follow its string.
import { afterEach, describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { setMathRenderer } from '../../src/inline/math.js';
import { InlineMath } from '../../src/inline/InlineContent.js';
import { useMathHtml } from '../../src/inline/useMathHtml.js';

afterEach(() => setMathRenderer(null));

function Probe({ latex }: { latex: string }) {
  return <span data-testid="probe">{useMathHtml(latex, true)}</span>;
}

describe('typeset maths follows its LaTeX', () => {
  it('InlineMath re-renders when the equation changes (Version A → B)', () => {
    setMathRenderer((latex) => `<b>${latex}</b>`);
    const { container, rerender } = render(<InlineMath latex="70x - 10" />);
    expect(container.textContent).toBe('70x - 10');
    rerender(<InlineMath latex="24x - 56" />);
    expect(container.textContent).toBe('24x - 56');
  });

  it('the shared hook re-renders too, display or inline', () => {
    setMathRenderer((latex, display) => `${display ? 'D' : 'I'}:${latex}`);
    const { getByTestId, rerender } = render(<Probe latex="a" />);
    expect(getByTestId('probe').textContent).toBe('D:a');
    rerender(<Probe latex="b" />);
    expect(getByTestId('probe').textContent).toBe('D:b');
  });
});
