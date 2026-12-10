// @vitest-environment jsdom
// =============================================================================
// SkillsPicker.test.tsx — a class's own number-facts skills (R6, 0119), bound to
// rendered output: the switches show what the server says for the chosen year,
// a switch sends the class, year, skill and new state, a refusal puts the switch
// back with its reason, one save at a time per skill, a failed re-read is not
// reported as saved, and "Use the year's skills" shows only when a choice exists.
//
// Mutation-tested 2026-12-09: sending `!on` in place of `on` turned "a switch
// sends…" red; restored, green.
// =============================================================================

import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ANSWER_MATCH_NOTE, type YearOption, type YearSkill } from '../lib/factProbe';

const api = vi.hoisted(() => ({ set: vi.fn(), reset: vi.fn() }));
vi.mock('../lib/factProbe', async (orig) => ({
    ...(await orig<typeof import('../lib/factProbe')>()),
    setClassFactSkill: api.set,
    resetClassFactSkills: api.reset,
}));

import SkillsPicker, { SKILLS_COPY } from '../practice/SkillsPicker';

const skill = (over: Partial<YearSkill>): YearSkill => ({
    family_id: 'f', name: 'n', group: 'Times tables', baseline: true, included: true, chosen: false, ...over,
});
const Y7: YearSkill[] = [
    skill({ family_id: 'fact.mult.a', name: 'Times tables 2, 5, 10, 11' }),
    skill({ family_id: 'fact.div.a', name: 'Dividing by 2, 5, 10, 11', included: false, chosen: true }),
    skill({ family_id: 'fact.pow2', name: 'Powers of 2', group: 'Factors and powers', baseline: false, included: false }),
];
const Y8: YearSkill[] = Y7.map((s) => (s.family_id === 'fact.pow2' ? { ...s, baseline: true, included: true } : s));
const years = (y7 = Y7, y8 = Y8): YearOption[] => [
    { year: 7, description: null, adds: [], families: 1, items: 30, skills: y7 },
    { year: 8, description: null, adds: [], families: 2, items: 30, skills: y8 },
];

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

const box = (name: string) => screen.getByRole('switch', { name: new RegExp(name) }) as HTMLInputElement;
const picker = (onChanged = vi.fn(async () => true), ys = years()) =>
    render(<SkillsPicker classId="k1" years={ys} defaultYear={7} onChanged={onChanged} />);

describe('the skills picker (R6)', () => {
    it('says when a skill has its own time limit (0123, GUI rule), beside how it is marked', () => {
        const ys = years([
            skill({ family_id: 'fact.factors.21-40', name: 'Factors of 21 to 40', answer_match: 'set', response_ceiling_s: 30, default_ceiling_s: 15 }),
            skill({ family_id: 'fact.pow2', name: 'Powers of 2', answer_match: 'number', response_ceiling_s: null, default_ceiling_s: 15 }),
        ]);
        const { container } = picker(vi.fn(async () => true), ys);
        expect(container.querySelector('[data-note-for="fact.factors.21-40"]')?.textContent)
            .toBe(`${ANSWER_MATCH_NOTE.set} · Time limit 30 s (others 15 s)`);
        expect(container.querySelector('[data-note-for="fact.pow2"]')).toBeNull();
    });

    it('says how a text or list skill is marked; a number skill has no note (0122, GUI rule)', () => {
        const ys = years([
            skill({ family_id: 'fact.round.dp', name: 'Rounding to decimal places', answer_match: 'text' }),
            skill({ family_id: 'fact.factors.1-20', name: 'Factors of 1 to 20', answer_match: 'set' }),
            skill({ family_id: 'fact.pow2', name: 'Powers of 2', answer_match: 'number' }),
        ]);
        const { container } = picker(vi.fn(async () => true), ys);
        expect(container.querySelector('[data-skill="fact.pow2"]')).toBeTruthy();
        expect(container.querySelector('[data-note-for="fact.pow2"]')).toBeNull();
        const text = container.querySelector('[data-note-for="fact.round.dp"]');
        expect(text?.getAttribute('data-answer-match')).toBe('text');
        expect(text?.textContent).toBe(ANSWER_MATCH_NOTE.text);
        expect(container.querySelector('[data-note-for="fact.factors.1-20"]')?.getAttribute('data-answer-match')).toBe('set');
        // The note DESCRIBES the switch; it is not part of its name.
        const sw = box('Rounding');
        expect(sw.getAttribute('aria-describedby')).toBe(text?.id);
        expect(sw.labels?.[0]?.textContent).not.toContain(ANSWER_MATCH_NOTE.text);
        expect(box('Powers of 2').hasAttribute('aria-describedby')).toBe(false);
    });

    it('shows each skill as the server has it for the chosen year, grouped, later-year skills marked', () => {
        picker();
        expect(box('Times tables 2').checked).toBe(true);
        expect(box('Dividing').checked).toBe(false);
        expect(box('Powers of 2').checked).toBe(false);
        expect(screen.getByText(`· ${SKILLS_COPY.laterYear}`)).toBeTruthy();
        expect(screen.getByRole('group', { name: 'Times tables' })).toBeTruthy();
        expect(screen.getByRole('group', { name: 'Factors and powers' })).toBeTruthy();
        fireEvent.change(screen.getByRole('combobox'), { target: { value: '8' } });
        expect(box('Powers of 2').checked).toBe(true);
        expect(screen.queryByText(`· ${SKILLS_COPY.laterYear}`)).toBeNull();
    });

    it('a switch sends the class, year, skill and new state, then re-reads', async () => {
        api.set.mockResolvedValue({});
        const onChanged = vi.fn(async () => true);
        picker(onChanged);
        await act(async () => {
            fireEvent.click(box('Powers of 2'));
        });
        expect(api.set).toHaveBeenCalledWith('k1', 7, 'fact.pow2', true);
        expect(onChanged).toHaveBeenCalled();
        expect(screen.getByText(SKILLS_COPY.saved)).toBeTruthy();
    });

    it('a refused last skill goes back, and says why', async () => {
        api.set.mockRejectedValue(new Error('last_skill'));
        picker();
        await act(async () => {
            fireEvent.click(box('Times tables 2'));
        });
        expect(box('Times tables 2').checked).toBe(true);
        expect(screen.getByRole('alert').textContent).toBe(SKILLS_COPY.lastSkill);
    });

    it('one save at a time per skill; a failed re-read is not "Saved"', async () => {
        let release: () => void = () => {};
        api.set.mockReturnValue(new Promise<void>((r) => { release = r; }));
        picker(vi.fn(async () => false));
        fireEvent.click(box('Powers of 2'));
        fireEvent.click(box('Powers of 2'));
        expect(api.set).toHaveBeenCalledTimes(1);
        await act(async () => {
            release();
        });
        expect(screen.getByRole('alert').textContent).toBe(SKILLS_COPY.reread);
    });

    it('reset shows only when a choice exists, clears, and re-reads', async () => {
        picker(vi.fn(async () => true), years(Y7.map((s) => ({ ...s, chosen: false, included: s.baseline })), Y8.map((s) => ({ ...s, chosen: false }))));
        expect(screen.queryByRole('button', { name: SKILLS_COPY.reset })).toBeNull();
        cleanup();
        api.reset.mockResolvedValue({ cleared: 1 });
        const onChanged = vi.fn(async () => true);
        picker(onChanged);
        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: SKILLS_COPY.reset }));
        });
        expect(api.reset).toHaveBeenCalledWith('k1');
        expect(onChanged).toHaveBeenCalled();
    });
});
