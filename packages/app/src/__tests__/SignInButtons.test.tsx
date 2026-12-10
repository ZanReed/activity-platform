// @vitest-environment jsdom
// SignInButtons (design D4): one button per provider, Microsoft first; with
// one provider it is exactly the surface's old single button.
import { describe, expect, it, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { SignInButtons } from '../components/SignInButtons';

afterEach(cleanup);

describe('SignInButtons', () => {
  it('renders one labelled button per provider, in order, and reports the choice', () => {
    const onChoose = vi.fn();
    render(
      <SignInButtons verb="Sign in" className="mt-4 w-full" providers={['azure', 'google']} onChoose={onChoose} />,
    );
    const buttons = screen.getAllByRole('button');
    expect(buttons.map((b) => b.textContent)).toEqual(['Sign in with Microsoft', 'Sign in with Google']);
    // Stacked: the top margin moves to the group, not each button.
    expect(buttons[0]!.className).toBe('w-full');
    expect(buttons[0]!.parentElement!.className).toContain('mt-4');
    fireEvent.click(buttons[0]!);
    expect(onChoose).toHaveBeenCalledWith('azure');
  });

  it('with both providers, singleLabel gives way to "<verb> with <provider>"', () => {
    render(<SignInButtons verb="Try again" singleLabel="Try again" providers={['azure', 'google']} onChoose={() => {}} />);
    expect(screen.getByRole('button', { name: 'Try again with Microsoft' })).not.toBeNull();
  });

  it('with one provider renders the bare button, keeping singleLabel and classes', () => {
    const { container } = render(
      <SignInButtons verb="Try again" singleLabel="Try again" className="mt-4 w-full" providers={['google']} onChoose={() => {}} />,
    );
    const only = screen.getByRole('button', { name: 'Try again' });
    expect(only.className).toBe('mt-4 w-full');
    expect(container.firstChild).toBe(only);
  });
});
