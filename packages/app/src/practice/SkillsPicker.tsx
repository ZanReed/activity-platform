// =============================================================================
// SkillsPicker.tsx — which number-facts skills this class is checked and
// practised on (R6; docs/design/number-facts-family-split.md NF-7…NF-11)
// -----------------------------------------------------------------------------
// A panel of its own on the Practice page, there whether or not a snapshot is
// open (the switches also steer daily practice, so they can't hide behind the
// snapshot opener). A year choice on top — the class's last snapshot year by
// default, the year daily practice uses — then every skill in the registry,
// grouped as on the results, each with a switch: on = checked in a snapshot
// AND worked on in daily practice (NF-10). The year's own skills start on; a
// teacher may switch any off or add a later year's. "Use the year's skills"
// clears every choice.
//
// The server decides the effective list (class_fact_families, 0119), refuses
// to leave any year with nothing on ('last_skill'), and owns every count; this
// file sends a switch and re-reads. One switch saves at a time per skill; the
// switch shows the teacher's choice until the re-read lands, and goes back,
// with the reason, if the save is refused.
// =============================================================================

import { useId, useState } from 'react';
import { skillNote, resetClassFactSkills, setClassFactSkill, type YearOption, type YearSkill } from '../lib/factProbe';

export const SKILLS_COPY = {
    heading: 'Number facts skills',
    help: 'Which skills this class is checked on in a snapshot and works on in daily practice. Switch one off to leave it out; skills from a later year can be switched on.',
    yearLabel: 'Show the skills for',
    laterYear: 'not in this year’s list',
    reset: 'Use the year’s skills',
    saving: 'Saving…',
    saved: 'Saved',
    lastSkill: 'That would leave a year with no skills on. Keep at least one on.',
    failed: 'That didn’t save. Check your connection, then try again.',
    reread: 'Saved, but the page couldn’t refresh. Reload to see the new counts.',
} as const;

type SaveState = { kind: 'idle' } | { kind: 'saving' } | { kind: 'saved' } | { kind: 'error'; text: string };

export default function SkillsPicker({
    classId,
    years,
    defaultYear,
    onChanged,
}: {
    classId: string;
    years: YearOption[];
    /** The year daily practice uses (the last snapshot's), else the first. */
    defaultYear: number;
    /** Re-read the overview (and the practice panel); false when that failed. */
    onChanged: () => Promise<boolean>;
}) {
    const [year, setYear] = useState(defaultYear);
    const shown = years.find((y) => y.year === year) ?? years[0] ?? null;
    // Switches the teacher moved whose save (or re-read) has not finished.
    const [pending, setPending] = useState<Record<string, boolean>>({});
    const [save, setSave] = useState<SaveState>({ kind: 'idle' });
    const groupId = useId();

    if (!shown?.skills) return null;
    const skills = shown.skills;
    const isOn = (s: YearSkill) => pending[s.family_id] ?? s.included;
    const noteOf = (s: YearSkill) => skillNote(s.answer_match, s.response_ceiling_s, s.default_ceiling_s);
    const anyChosen = years.some((y) => y.skills?.some((s) => s.chosen));

    const settle = (ok: boolean) => setSave(ok ? { kind: 'saved' } : { kind: 'error', text: SKILLS_COPY.reread });

    const flip = async (s: YearSkill, on: boolean) => {
        if (s.family_id in pending) return; // one save at a time per skill
        setPending((p) => ({ ...p, [s.family_id]: on }));
        setSave({ kind: 'saving' });
        try {
            await setClassFactSkill(classId, shown.year, s.family_id, on);
            settle(await onChanged());
        } catch (e) {
            const message = e instanceof Error ? e.message : '';
            setSave({ kind: 'error', text: message.includes('last_skill') ? SKILLS_COPY.lastSkill : SKILLS_COPY.failed });
        } finally {
            setPending((p) => {
                const next = { ...p };
                delete next[s.family_id];
                return next;
            });
        }
    };

    const reset = async () => {
        setSave({ kind: 'saving' });
        try {
            await resetClassFactSkills(classId);
            settle(await onChanged());
        } catch {
            setSave({ kind: 'error', text: SKILLS_COPY.failed });
        }
    };

    // Groups in first-seen order (the registry's family order), as on the results.
    const groups: { label: string; skills: YearSkill[] }[] = [];
    for (const s of skills) {
        const label = s.group ?? 'Other';
        const g = groups.find((x) => x.label === label);
        if (g) g.skills.push(s);
        else groups.push({ label, skills: [s] });
    }

    return (
        <section className="ft-panel ft-skills" data-testid="ft-skills" aria-labelledby={`${groupId}-h`}>
            <h2 id={`${groupId}-h`}>{SKILLS_COPY.heading}</h2>
            <p className="ft-muted ft-small">{SKILLS_COPY.help}</p>
            {years.length > 1 ? (
                <label className="ft-skills-year">
                    {SKILLS_COPY.yearLabel}{' '}
                    <select value={shown.year} onChange={(e) => setYear(Number(e.target.value))}>
                        {years.map((y) => (
                            <option key={y.year} value={y.year}>
                                Year {y.year}
                            </option>
                        ))}
                    </select>
                </label>
            ) : null}
            {groups.map((g, gi) => (
                <div key={g.label} className="ft-skill-group" role="group" aria-labelledby={`${groupId}-g${gi}`}>
                    <p id={`${groupId}-g${gi}`} className="ft-skill-group-label">
                        {g.label}
                    </p>
                    <ul>
                        {g.skills.map((s) => (
                            <li key={s.family_id}>
                                <label className="ft-skill" data-skill={s.family_id}>
                                    <input
                                        type="checkbox"
                                        role="switch"
                                        checked={isOn(s)}
                                        onChange={(e) => void flip(s, e.target.checked)}
                                        // 0122: the note describes the switch rather than naming it.
                                        aria-describedby={noteOf(s) ? `${groupId}-m-${s.family_id}` : undefined}
                                    />
                                    <span>
                                        {s.name}
                                        {s.baseline ? null : (
                                            <span className="ft-muted ft-small"> · {SKILLS_COPY.laterYear}</span>
                                        )}
                                    </span>
                                </label>
                                {noteOf(s) ? (
                                    <span
                                        id={`${groupId}-m-${s.family_id}`}
                                        className="ft-muted ft-small ft-skill-note"
                                        data-answer-match={s.answer_match}
                                        data-note-for={s.family_id}
                                    >
                                        {noteOf(s)}
                                    </span>
                                ) : null}
                            </li>
                        ))}
                    </ul>
                </div>
            ))}
            <div className="ft-row" style={{ marginTop: 8 }}>
                {anyChosen ? (
                    <button type="button" className="ft-link" onClick={() => void reset()}>
                        {SKILLS_COPY.reset}
                    </button>
                ) : null}
                {save.kind === 'error' ? (
                    <span className="ft-small" role="alert" data-save="error">
                        {save.text}
                    </span>
                ) : (
                    <span className="ft-muted ft-small" aria-live="polite" data-save={save.kind}>
                        {save.kind === 'saving' ? SKILLS_COPY.saving : save.kind === 'saved' ? SKILLS_COPY.saved : ''}
                    </span>
                )}
            </div>
        </section>
    );
}
