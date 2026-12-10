// The fact-scope expander (D43, ER-13; decisions 3–9 of the mirror pass).
//
// The fixture is the curriculum side's GENERATED registry, copied byte for
// byte from ZanReed/curriculum `main` at aeeab52 (graph v0.17.7), revision
// ac8f9fd2…, file sha256 2a0cef2d…. It is the artifact the mirror reads, so the
// counts asserted below are THEIR fact_count values, reproduced by our
// expansion — not numbers this test chose.
import { describe, expect, it } from 'vitest';
import registry from './fixtures/fact-scope-registry.ac8f9fd2.json';
import twoPartRegistry from './fixtures/fact-scope-registry.d0144e8d.json';
import sprintRegistry from './fixtures/fact-scope-registry.2d20d8c9.json';
import aliasRegistry from './fixtures/fact-scope-registry.159042e7.json';
import factorsRegistry from './fixtures/fact-scope-registry.7e6a34c3.json';
import ceilingRegistry from './fixtures/fact-scope-registry.c16e11b0.json';
import {
    expandFactScope,
    numberWords,
    probeLengthFor,
    probePartsFor,
    rationalAnswer,
    FACT_ANSWER_RE,
    FACT_GRAMMAR_REV,
    FACT_LIST_MAX,
    SPRINT_KEYS,
    type FactScopeMirror,
} from '../lib/factScope';

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

// The refusal rows poke arbitrary fields into a copy of the registry — fields
// the fixture's inferred type rightly does not have. One alias, one disable.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Loose = any;

function mirrorOf(input: unknown = registry): FactScopeMirror {
    const result = expandFactScope(input);
    if (!result.ok) throw new Error(result.errors.join('\n'));
    return result.mirror;
}

function errorsOf(mutate: (r: Loose) => void): string[] {
    const r = clone(registry) as Loose;
    mutate(r);
    const result = expandFactScope(r);
    if (result.ok) throw new Error('expected the expander to refuse');
    return result.errors;
}

const fact = (m: FactScopeMirror, id: string) => {
    const f = m.facts.find((x) => x.fact_id === id);
    if (!f) throw new Error(`no fact ${id}`);
    return f;
};

describe('expandFactScope — the registry at ac8f9fd2', () => {
    const m = mirrorOf();

    it('carries the revision, the grammar rev and the graph version', () => {
        expect(m.registry_rev).toBe(registry.header.revision);
        expect(m.fact_grammar_rev).toBe(FACT_GRAMMAR_REV);
        expect(m.graph_version).toBe('0.17.7');
    });

    it('reproduces every family fact_count (CR-23) and the 1124 total', () => {
        for (const fam of registry.body.families) {
            const mirrored = m.families.find((f) => f.family_id === fam.id)!;
            expect(mirrored.fact_count, fam.id).toBe(fam.fact_count);
            expect(m.facts.filter((f) => f.family_id === fam.id)).toHaveLength(fam.fact_count);
        }
        expect(m.facts).toHaveLength(1124);
    });

    it('gives probes of 40, 55, 65 and 65 items (their items 20, 30, 32)', () => {
        expect(['7', '8', '9', '10'].map((y) => probeLengthFor(m, y))).toEqual([40, 55, 65, 65]);
    });

    it('stores the six single values as written', () => {
        expect(m.fact_probe).toEqual(registry.body.fact_probe);
    });

    it('stores a turnaround pair ONCE, smaller operand first, with both orders filled (decision 4)', () => {
        const f = fact(m, 'fact.mult.to-12:7,8');
        expect(f.operands).toEqual([7, 8]);
        expect(f.answer).toBe('56');
        expect(f.display).toBe('7 × 8 = __');
        expect(f.display_swapped).toBe('8 × 7 = __');
        expect(f.spoken).toBe('seven times eight');
        expect(f.spoken_swapped).toBe('eight times seven');
        expect(m.facts.some((x) => x.fact_id === 'fact.mult.to-12:8,7')).toBe(false);
        // a square pair has one order only
        expect(fact(m, 'fact.mult.to-12:7,7').display_swapped).toBeNull();
    });

    it('applies the display rules: true minus, brackets round a negative second operand', () => {
        const f = fact(m, 'fact.int.subtract:-3,-5');
        expect(f.display).toBe('−3 − (−5) = __');
        expect(f.spoken).toBe('negative three minus negative five');
        expect(f.answer).toBe('2');
        const add = fact(m, 'fact.int.add:-3,5');
        expect(add.display).toBe('−3 + 5 = __');
        expect(add.display_swapped).toBe('5 + (−3) = __');
        expect(add.spoken_swapped).toBe('five plus negative three');
    });

    it('says numbers in New Zealand English (decision 6)', () => {
        const f = fact(m, 'fact.div.to-12:144,12');
        expect(f.display).toBe('144 ÷ 12 = __');
        expect(f.spoken).toBe('one hundred and forty-four divided by twelve');
        expect(f.answer).toBe('12');
        expect(fact(m, 'fact.root.square:144').spoken).toBe('the square root of one hundred and forty-four');
    });

    it('names the denominator in the spoken fraction, singular for 1 (CR-22)', () => {
        const half = fact(m, 'fact.fdp.to-decimal:1,2');
        expect(half.spoken).toBe('one half as a decimal');
        expect(half.answer).toBe('0.5');
        const quarters = fact(m, 'fact.fdp.to-percent:3,4');
        expect(quarters.display).toBe('3/4 = __ %');
        expect(quarters.spoken).toBe('three quarters as a percentage');
        expect(quarters.answer).toBe('75');
        expect(fact(m, 'fact.fdp.to-decimal:3,4').answer).toBe('0.75');
    });

    it('applies the two flags to the SHOWN operands', () => {
        // exclude_plain_whole: 8 − 3 is a plain whole fact, 3 − 8 is not
        expect(m.facts.some((f) => f.fact_id === 'fact.int.subtract:8,3')).toBe(false);
        expect(fact(m, 'fact.int.subtract:3,8').answer).toBe('-5');
        // at_least_one_negative on divide reads the dividend and divisor
        expect(m.facts.some((f) => f.fact_id === 'fact.int.divide:6,2')).toBe(false);
        expect(fact(m, 'fact.int.divide:-6,2').answer).toBe('-3');
        // multiply excludes ±1 and 0 from the range
        const multiply = m.facts.filter((f) => f.family_id === 'fact.int.multiply');
        expect(multiply.length).toBeGreaterThan(0);
        expect(multiply.some((f) => f.operands!.some((n) => Math.abs(n) <= 1))).toBe(false);
    });

    it('stores listed facts as written, under their authored ids (CR-24)', () => {
        const f = fact(m, 'fact.units.mm-m');
        expect(f.operands).toBeNull();
        expect(f.display).toBe('1 mm = __ m');
        expect(f.answer).toBe('0.001');
        expect(f.display_swapped).toBeNull();
    });

    it('produces only typeable answers (CR-17) and unique ids', () => {
        for (const f of m.facts) {
            expect(FACT_ANSWER_RE.test(f.answer) && f.answer.length <= 8, f.fact_id).toBe(true);
        }
        expect(new Set(m.facts.map((f) => f.fact_id)).size).toBe(m.facts.length);
    });

    it('is deterministic', () => {
        expect(mirrorOf()).toEqual(m);
    });
});

describe('expandFactScope — refuses what was never agreed (decision 8)', () => {
    const fam = (r: Loose, id: string) => r.body.families.find((f: Loose) => f.id === id);

    it('an unknown operation', () => {
        expect(errorsOf((r) => { fam(r, 'fact.square.to-144').operation = 'power'; }).join()).toMatch(/unknown operation/);
    });
    it('an unknown flag', () => {
        expect(errorsOf((r) => { fam(r, 'fact.int.add').flags = ['at_most_one_positive']; }).join()).toMatch(/unknown flag/);
    });
    it('an unknown generate shape', () => {
        expect(errorsOf((r) => { fam(r, 'fact.square.to-144').generate = { pairs: [[2, 2]] }; }).join()).toMatch(/generate shape/);
    });
    it('an unknown placeholder', () => {
        expect(errorsOf((r) => { fam(r, 'fact.mult.to-12').spoken = '{a} lots of {c}'; }).join()).toMatch(/unknown placeholder/);
    });
    it('an unknown key on a family, the probe values or a strategy', () => {
        expect(errorsOf((r) => { fam(r, 'fact.mult.to-12').colour = 'red'; }).join()).toMatch(/unknown key/);
        expect(errorsOf((r) => { r.body.fact_probe.sprint_seconds = 5; }).join()).toMatch(/unknown key/);
        expect(errorsOf((r) => { fam(r, 'fact.mult.to-12').strategy.video = 'x'; }).join()).toMatch(/unknown strategy key/);
    });
    it('a family with both generate and facts', () => {
        expect(errorsOf((r) => { fam(r, 'fact.mult.to-12').facts = []; }).join()).toMatch(/exactly generate/);
    });
    it('a count that does not reproduce (CR-23)', () => {
        expect(errorsOf((r) => { fam(r, 'fact.cube.to-125').fact_count = 6; }).join()).toMatch(/expands to 5 facts, the registry says 6/);
    });
    it('a denominator with no fraction name (CR-22)', () => {
        expect(errorsOf((r) => { delete r.body.fraction_names['4']; }).join()).toMatch(/no fraction name for denominator 4/);
    });
    it('shown/answer strings that disagree with the operation', () => {
        expect(errorsOf((r) => { fam(r, 'fact.div.to-12').answer = 'x'; }).join()).toMatch(/do not match operation divide/);
    });
    it('a turnaround on a non-commutative operation', () => {
        expect(errorsOf((r) => { fam(r, 'fact.int.subtract').turnaround = true; }).join()).toMatch(/non-commutative/);
    });
    it('an answer a student cannot type', () => {
        expect(errorsOf((r) => { fam(r, 'fact.units').facts[0].answer = '1/10'; }).join()).toMatch(/not typeable/);
    });
    it('a cumulative list that is not the running total', () => {
        expect(errorsOf((r) => { r.body.year_scope['9'].cumulative.pop(); }).join()).toMatch(/running total/);
    });
});

describe('numbers', () => {
    it('numberWords', () => {
        expect([0, 13, 40, 99, 100, 105, 144, 1000, 1005, 1200, -7].map(numberWords)).toEqual([
            'zero', 'thirteen', 'forty', 'ninety-nine', 'one hundred', 'one hundred and five',
            'one hundred and forty-four', 'one thousand', 'one thousand and five',
            'one thousand two hundred', 'negative seven',
        ]);
    });
    it('rationalAnswer is exact and refuses a non-terminating answer', () => {
        expect(rationalAnswer({ num: 7, den: 10 })).toBe('0.7');
        expect(rationalAnswer({ num: -12, den: 4 })).toBe('-3');
        expect(rationalAnswer({ num: 1, den: 3 })).toBeNull();
    });
});

// The two-part fixture is their generated registry at revision d0144e8d (their
// PR #37, graph v0.17.9, file sha256 c904779f…): the same 1124 facts plus the
// two-part settings. The part sizes asserted are THEIR generator's report.
describe('expandFactScope — two-part checks (revision d0144e8d)', () => {
    const m = mirrorOf(twoPartRegistry);
    const broken = (mutate: (r: Loose) => void): string => {
        const r = clone(twoPartRegistry) as Loose;
        mutate(r);
        const result = expandFactScope(r);
        if (result.ok) throw new Error('expected the expander to refuse');
        return result.errors.join(' | ');
    };

    it('mirrors the settings, the four groups and the two parts', () => {
        expect(m.registry_rev).toBe(twoPartRegistry.header.revision);
        expect(m.fact_probe.two_part_above).toBe(40);
        expect(m.fact_probe.two_part_items_per_family).toBe(8);
        expect(m.family_groups!.map((g) => g.id)).toEqual([
            'group.times-tables', 'group.squares-roots', 'group.fdp-units', 'group.integers',
        ]);
        expect(m.probe_parts).toEqual([
            ['group.times-tables', 'group.squares-roots'],
            ['group.fdp-units', 'group.integers'],
        ]);
        expect(m.facts).toHaveLength(1124);
    });

    it('gives Year 7 one part of 40 and splits the long years: 42 + 40, 42 + 56, 42 + 56', () => {
        expect(['7', '8', '9', '10'].map((y) => probePartsFor(m, y))).toEqual([[40], [42, 40], [42, 56], [42, 56]]);
        expect(['7', '8', '9', '10'].map((y) => probeLengthFor(m, y))).toEqual([40, 82, 98, 98]);
    });

    it('a registry without the settings is single-part, as before', () => {
        const old = mirrorOf();
        expect(old.family_groups).toBeNull();
        expect(old.probe_parts).toBeNull();
        expect(['7', '8', '9', '10'].map((y) => probePartsFor(old, y))).toEqual([[40], [55], [65], [65]]);
    });

    it('refuses settings that are only partly there', () => {
        expect(broken((r) => { delete r.body.probe_parts; })).toMatch(/must all be present, or none/);
        expect(broken((r) => { delete r.body.fact_probe.two_part_above; })).toMatch(/must all be present, or none/);
    });
    it('refuses a family in two groups, in no group, or unknown', () => {
        expect(broken((r) => { r.body.family_groups[1].families.push('fact.mult.to-12'); })).toMatch(/is in both/);
        expect(broken((r) => { r.body.family_groups[3].families.pop(); })).toMatch(/fact\.int\.divide is in no group/);
        expect(broken((r) => { r.body.family_groups[0].families.push('fact.made.up'); })).toMatch(/unknown family/);
    });
    it('refuses a group in no part, in two parts, or a third part', () => {
        expect(broken((r) => { r.body.probe_parts[1].pop(); })).toMatch(/group\.integers is in no part/);
        expect(broken((r) => { r.body.probe_parts[0].push('group.integers'); })).toMatch(/is in two parts/);
        expect(broken((r) => { r.body.probe_parts.push(['group.integers']); })).toMatch(/exactly two/);
    });
    it('refuses a group with an extra key or a malformed id', () => {
        expect(broken((r) => { r.body.family_groups[0].colour = 'red'; })).toMatch(/must be exactly/);
        expect(broken((r) => { r.body.family_groups[0].id = 'Times Tables'; })).toMatch(/must be exactly/);
    });
    it('refuses a two-part setting that is not a positive whole number', () => {
        expect(broken((r) => { r.body.fact_probe.two_part_items_per_family = 7.5; })).toMatch(/not a positive whole number/);
    });
});

// The sprint's seven settings (D43 slice 2; names agreed in C-63 and C-66).
// The refusal rows add them to the d0144e8d fixture; the last row reads THEIR
// generated registry at revision 2d20d8c9 (their PR #40, graph v0.17.11, file
// sha256 93f0ed44…).
describe('expandFactScope — the sprint keys', () => {
    const SPRINT = {
        sprint_max_misses: 1, sprint_minutes: 5, sprint_step_intervals: [1, 2, 4, 8, 16],
        sprint_mastered_step: 2, sprint_new_facts_per_session: 5, sprint_working_families: 2,
        sprint_reask_gap: 3,
    };
    const withSprint = (mutate: (p: Loose) => void = () => {}) => {
        const r = clone(twoPartRegistry) as Loose;
        Object.assign(r.body.fact_probe, SPRINT);
        mutate(r.body.fact_probe);
        return expandFactScope(r);
    };
    const refusal = (mutate: (p: Loose) => void): string => {
        const result = withSprint(mutate);
        if (result.ok) throw new Error('expected the expander to refuse');
        return result.errors.join(' | ');
    };

    it('carries all seven into the mirror, exactly as the registry has them', () => {
        const result = withSprint();
        if (!result.ok) throw new Error(result.errors.join(' | '));
        expect(Object.keys(SPRINT).sort()).toEqual([...SPRINT_KEYS].sort());
        for (const key of SPRINT_KEYS) expect(result.mirror.fact_probe[key]).toEqual(SPRINT[key]);
    });

    it('a registry without them mirrors none of them', () => {
        const m = mirrorOf(twoPartRegistry);
        for (const key of SPRINT_KEYS) expect(key in m.fact_probe).toBe(false);
    });

    it('their generated registry (revision 2d20d8c9) carries the agreed values and nothing else moved', () => {
        const m = mirrorOf(sprintRegistry);
        expect(m.registry_rev).toBe(sprintRegistry.header.revision);
        expect(m.registry_rev.startsWith('2d20d8c9')).toBe(true);
        for (const key of SPRINT_KEYS) expect(m.fact_probe[key]).toEqual(SPRINT[key]);
        const before = mirrorOf(twoPartRegistry);
        expect(m.facts).toEqual(before.facts);
        expect(m.families).toEqual(before.families);
        expect(['7', '8', '9', '10'].map((y) => probePartsFor(m, y))).toEqual([[40], [42, 40], [42, 56], [42, 56]]);
    });

    it('refuses a partial set, naming what is missing', () => {
        expect(refusal((p) => { delete p.sprint_reask_gap; })).toMatch(/all together or not at all \(missing sprint_reask_gap\)/);
    });

    it('refuses each value outside its agreed shape', () => {
        expect(refusal((p) => { p.sprint_max_misses = -1; })).toMatch(/sprint_max_misses/);
        expect(refusal((p) => { p.sprint_minutes = 0; })).toMatch(/sprint_minutes/);
        expect(refusal((p) => { p.sprint_step_intervals = []; })).toMatch(/sprint_step_intervals/);
        expect(refusal((p) => { p.sprint_step_intervals = [1, 2, 2]; })).toMatch(/strictly increasing/);
        expect(refusal((p) => { p.sprint_step_intervals = [1, 2.5]; })).toMatch(/sprint_step_intervals/);
        expect(refusal((p) => { p.sprint_mastered_step = 6; })).toMatch(/sprint_mastered_step/);
        expect(refusal((p) => { p.sprint_mastered_step = 0; })).toMatch(/sprint_mastered_step/);
        expect(refusal((p) => { p.sprint_new_facts_per_session = 1.5; })).toMatch(/sprint_new_facts_per_session/);
        expect(refusal((p) => { p.sprint_working_families = 0; })).toMatch(/sprint_working_families/);
        expect(refusal((p) => { p.sprint_reask_gap = 0; })).toMatch(/sprint_reask_gap/);
    });
});

// The alias fixture is their revision-1 DRAFT of the HoD split, revision
// 159042e7… (ZanReed/curriculum PR #101, head fa2391d, graph v0.19.13, file
// sha256 0e9c42b5…; C-203). Not imported: it merges only on our clearance.
// The counts asserted are C-203's, reproduced by our expansion.
describe('expandFactScope — fact_id_aliases and answer_match (0120)', () => {
    const m = mirrorOf(aliasRegistry);
    const old = mirrorOf(sprintRegistry);
    const broken = (mutate: (r: Loose) => void): string => {
        const r = clone(aliasRegistry) as Loose;
        mutate(r);
        const result = expandFactScope(r);
        if (result.ok) throw new Error('expected the expander to refuse');
        return result.errors.join('\n');
    };
    const fam = (r: Loose, id: string) => r.body.families.find((f: Loose) => f.id === id);

    it('the grammar is 2: the two new keys are part of it', () => {
        expect(FACT_GRAMMAR_REV).toBeGreaterThanOrEqual(2);
        expect(m.fact_grammar_rev).toBe(FACT_GRAMMAR_REV);
    });

    it('reproduces C-203: 19 families, 1158 facts, the six table families', () => {
        expect(m.families).toHaveLength(19);
        expect(m.facts).toHaveLength(1158);
        const counts = Object.fromEntries(m.families.map((f) => [f.family_id, f.fact_count]));
        expect(counts).toMatchObject({
            'fact.mult.2-5-10-11': 38, 'fact.mult.3-4-9': 18, 'fact.mult.6-7-8-12': 10,
            'fact.div.2-5-10-11': 44, 'fact.div.3-4-9': 33, 'fact.div.6-7-8-12': 44,
            'fact.round.dp': 24, 'fact.pow2': 10,
        });
    });

    it('mirrors the 187 aliases, sorted, every key a fact of 2d20d8c9 and every value a fact here', () => {
        expect(m.aliases).toHaveLength(187);
        const sorted = [...m.aliases].sort((p, q) => (p.old_fact_id < q.old_fact_id ? -1 : 1));
        expect(m.aliases).toEqual(sorted);
        const here = new Set(m.facts.map((f) => f.fact_id));
        const before = new Set(old.facts.map((f) => f.fact_id));
        for (const a of m.aliases) {
            expect(before.has(a.old_fact_id), a.old_fact_id).toBe(true);
            expect(here.has(a.old_fact_id), a.old_fact_id).toBe(false);
            expect(here.has(a.new_fact_id), a.new_fact_id).toBe(true);
        }
        // C-201's examples, and every old table fact maps to exactly one new one.
        const map = new Map(m.aliases.map((a) => [a.old_fact_id, a.new_fact_id]));
        expect(map.get('fact.mult.to-12:7,8')).toBe('fact.mult.6-7-8-12:7,8');
        expect(map.get('fact.div.to-12:56,7')).toBe('fact.div.6-7-8-12:56,7');
        const oldTables = old.facts.filter((f) => /^fact\.(mult|div)\.to-12:/.test(f.fact_id));
        expect(oldTables).toHaveLength(187);
        expect(oldTables.every((f) => map.has(f.fact_id))).toBe(true);
    });

    it('answer_match: text on fact.round.dp only, number everywhere else', () => {
        const text = m.families.filter((f) => f.answer_match === 'text').map((f) => f.family_id);
        expect(text).toEqual(['fact.round.dp']);
        expect(m.families.every((f) => f.answer_match === 'text' || f.answer_match === 'number')).toBe(true);
        // A trailing zero is kept as authored (never recomputed).
        expect(m.facts.some((f) => f.family_id === 'fact.round.dp' && /\.\d*0$/.test(f.answer))).toBe(true);
    });

    it('a registry without either key still expands, with no aliases and number families', () => {
        expect(old.aliases).toEqual([]);
        expect(old.families.every((f) => f.answer_match === 'number')).toBe(true);
    });

    it('refuses answer_match on a generated family, or a value other than number/text', () => {
        expect(broken((r) => { fam(r, 'fact.mult.3-4-9').answer_match = 'number'; }))
            .toMatch(/fact\.mult\.3-4-9: answer_match is for listed families only/);
        expect(broken((r) => { fam(r, 'fact.round.dp').answer_match = 'exact'; }))
            .toMatch(/answer_match "exact" is not "number" or "text"/);
    });

    it('allows an explicit "number" on a listed family; a null is refused', () => {
        const r = clone(aliasRegistry) as Loose;
        fam(r, 'fact.pow2').answer_match = 'number';
        const result = expandFactScope(r);
        expect(result.ok).toBe(true);
        expect(broken((x) => { fam(x, 'fact.pow2').answer_match = null; })).toMatch(/answer_match null is not/);
    });

    it('a family that fails reports its own error, not one per alias into it', () => {
        const errors = broken((r) => { fam(r, 'fact.mult.3-4-9').operation = 'power'; });
        expect(errors).toMatch(/unknown operation/);
        expect(errors).not.toMatch(/is not a fact of this registry/);
    });

    it('refuses an alias that would chain, point nowhere, or is malformed', () => {
        // A key that is still a fact here: its value could then be a key — a chain.
        expect(broken((r) => { r.body.fact_id_aliases['fact.mult.3-4-9:3,4'] = 'fact.mult.3-4-9:3,9'; }))
            .toMatch(/fact\.mult\.3-4-9:3,4: is still a fact of this registry/);
        expect(broken((r) => { r.body.fact_id_aliases['fact.mult.to-12:7,8'] = 'fact.mult.6-7-8-12:99,99'; }))
            .toMatch(/is not a fact of this registry/);
        expect(broken((r) => { r.body.fact_id_aliases['Not An Id'] = 'fact.pow2.2-to-1'; })).toMatch(/not a fact id/);
        expect(broken((r) => { r.body.fact_id_aliases['fact.mult.to-12:7,8'] = 7; })).toMatch(/must be text/);
        expect(broken((r) => { r.body.fact_id_aliases = []; })).toMatch(/must be an object/);
    });
});

// The factors fixture is their revision-2 DRAFT (ZanReed/curriculum PR #102,
// head 6d61805, revision 7e6a34c3…, graph v0.19.14, file sha256 85db53a0…):
// revision 1 plus fact.factors.1-20 and fact.factors.21-40. Not imported.
describe('expandFactScope — the factors operation, list answers (0121)', () => {
    const m = mirrorOf(factorsRegistry);
    const broken = (mutate: (r: Loose) => void): string => {
        const r = clone(factorsRegistry) as Loose;
        mutate(r);
        const result = expandFactScope(r);
        if (result.ok) throw new Error('expected the expander to refuse');
        return result.errors.join('\n');
    };
    const fam = (r: Loose, id: string) => r.body.families.find((f: Loose) => f.id === id);

    it('the grammar is at least 3', () => {
        expect(FACT_GRAMMAR_REV).toBeGreaterThanOrEqual(3);
    });

    it('reproduces their counts: 21 families, 1198 facts, 20 factor facts each', () => {
        expect(m.families).toHaveLength(21);
        expect(m.facts).toHaveLength(1198);
        const counts = Object.fromEntries(m.families.map((f) => [f.family_id, f.fact_count]));
        expect(counts).toMatchObject({ 'fact.factors.1-20': 20, 'fact.factors.21-40': 20 });
    });

    it('answers are the factors ascending, comma-joined; the longest is 20 characters', () => {
        expect(fact(m, 'fact.factors.1-20:1').answer).toBe('1');
        expect(fact(m, 'fact.factors.1-20:12').answer).toBe('1,2,3,4,6,12');
        expect(fact(m, 'fact.factors.21-40:23').answer).toBe('1,23');
        expect(fact(m, 'fact.factors.21-40:36').answer).toBe('1,2,3,4,6,9,12,18,36');
        const longest = Math.max(...m.facts.filter((f) => f.family_id.startsWith('fact.factors.')).map((f) => f.answer.length));
        expect(longest).toBe(FACT_LIST_MAX);
        expect(fact(m, 'fact.factors.21-40:36').display).toBe('Factors of 36: __');
        expect(fact(m, 'fact.factors.21-40:36').spoken).toBe('the factors of thirty-six');
        expect(fact(m, 'fact.factors.21-40:36').display_swapped).toBeNull();
    });

    it('a factors family is judged as a set; no other family is', () => {
        expect(m.families.filter((f) => f.answer_match === 'set').map((f) => f.family_id))
            .toEqual(['fact.factors.1-20', 'fact.factors.21-40']);
        expect(m.families.find((f) => f.family_id === 'fact.round.dp')?.answer_match).toBe('text');
    });

    it('a list answer is never accepted on a number family', () => {
        expect(broken((r) => { fam(r, 'fact.units').facts[0].answer = '1,2'; })).toMatch(/not typeable/);
    });

    it('refuses what the list operation was not agreed with', () => {
        expect(broken((r) => { fam(r, 'fact.factors.1-20').generate.x.min = 0; }))
            .toMatch(/0 has no list of factors/);
        expect(broken((r) => { fam(r, 'fact.factors.1-20').flags = ['exclude_plain_whole']; }))
            .toMatch(/flags on a list operation factors/);
        expect(broken((r) => { fam(r, 'fact.factors.1-20').answer_match = 'text'; }))
            .toMatch(/answer_match is for listed families only/);
        expect(broken((r) => { fam(r, 'fact.factors.1-20').answer = 'the factors of x'; }))
            .toMatch(/do not match operation factors/);
        // A factor list past 20 characters is not typeable: 60 → "1,2,3,4,5,6,10,12,15,20,30,60".
        expect(broken((r) => {
            const f = fam(r, 'fact.factors.21-40');
            f.generate.x.max = 60; f.fact_count = 40;
        })).toMatch(/"1,2,3,4,5,6,10,12,15,20,30,60" of fact\.factors\.21-40:60 is not typeable/);
    });
});

// The ceiling fixture is their regenerated revision 2 (PR #102 head 379db0c,
// revision c16e11b0…, graph v0.19.14; C-206): 7e6a34c3 plus each factor
// family's own response_ceiling_s. Not imported until our clearance.
describe('expandFactScope — a family\'s own response ceiling (0123, C-206)', () => {
    const m = mirrorOf(ceilingRegistry);
    const broken = (mutate: (r: Loose) => void): string => {
        const r = clone(ceilingRegistry) as Loose;
        mutate(r);
        const result = expandFactScope(r);
        if (result.ok) throw new Error('expected the expander to refuse');
        return result.errors.join('\n');
    };
    const fam = (r: Loose, id: string) => r.body.families.find((f: Loose) => f.id === id);

    it('the grammar is 4', () => {
        expect(FACT_GRAMMAR_REV).toBe(4);
    });

    it('mirrors 20 s and 30 s on the factor families, null everywhere else; nothing else moved', () => {
        const ceilings = Object.fromEntries(m.families.map((f) => [f.family_id, f.response_ceiling_s]));
        expect(ceilings['fact.factors.1-20']).toBe(20);
        expect(ceilings['fact.factors.21-40']).toBe(30);
        expect(m.families.filter((f) => f.response_ceiling_s !== null)).toHaveLength(2);
        expect(m.families).toHaveLength(21);
        expect(m.facts).toHaveLength(1198);
        expect(m.aliases).toHaveLength(187);
        expect(mirrorOf(factorsRegistry).families.every((f) => f.response_ceiling_s === null)).toBe(true);
    });

    it('refuses a ceiling at or below the criterion, above 60, or not a number', () => {
        for (const bad of [10, 61, '30']) {
            expect(broken((r) => { fam(r, 'fact.factors.21-40').response_ceiling_s = bad; }))
                .toMatch(/fact\.factors\.21-40: response_ceiling_s .* must be above criterion_s and at most 60/);
        }
        // a listed family may carry one too
        const r = clone(ceilingRegistry) as Loose;
        fam(r, 'fact.round.dp').response_ceiling_s = 12;
        expect(expandFactScope(r).ok).toBe(true);
    });
});
