// =============================================================================
// answerInput.ts — what a key does to the answer being typed (CR-16, CR-17)
// -----------------------------------------------------------------------------
// The runner has NO editable input element (ER-12, DR-2): the answer is a
// string this module edits, one key at a time, whichever source the key came
// from (a physical key or the in-app keypad). Pure, so the rules are tested
// without a DOM.
//
//   - an answer is digits, an optional leading minus and at most one decimal
//     point (their item 19), at most ANSWER_MAX characters;
//   - "−" (keypad) or "-" (keyboard) TOGGLES the leading minus wherever the
//     student is in the answer;
//   - a second decimal point is ignored;
//   - Enter needs at least one digit (canSubmit).
//   - a LIST item (0121, the factors operation) takes digits and commas only,
//     at most LIST_MAX characters; a comma never starts the answer or follows
//     another comma; minus and point do nothing there.
//
// The stored answer uses ASCII "-"; the answer box shows a true minus (U+2212)
// via displayAnswer.
// =============================================================================

export const ANSWER_MAX = 8;
/** A list answer's cap (0121, C-201): "1,2,3,4,6,9,12,18,36" is 20. */
export const LIST_MAX = 20;
const TRUE_MINUS = '−';

export type AnswerKey =
    | { kind: 'digit'; digit: string }
    | { kind: 'minus' }
    | { kind: 'point' }
    | { kind: 'comma' }
    | { kind: 'back' };

/** One number (the default) or a list of whole numbers (a set item, 0121). */
export type AnswerMode = 'number' | 'list';

export function applyKey(answer: string, key: AnswerKey, mode: AnswerMode = 'number'): string {
    if (mode === 'list') {
        switch (key.kind) {
            case 'digit':
                return answer.length >= LIST_MAX ? answer : answer + key.digit;
            case 'comma':
                if (answer === '' || answer.endsWith(',') || answer.length >= LIST_MAX) return answer;
                return answer + ',';
            case 'back':
                return answer.slice(0, -1);
            default:
                return answer;
        }
    }
    switch (key.kind) {
        case 'digit':
            return answer.length >= ANSWER_MAX ? answer : answer + key.digit;
        case 'minus':
            if (answer.startsWith('-')) return answer.slice(1);
            return answer.length >= ANSWER_MAX ? answer : `-${answer}`;
        case 'point':
            if (answer.includes('.') || answer.length >= ANSWER_MAX) return answer;
            return answer + '.';
        case 'comma':
            return answer;
        case 'back':
            return answer.slice(0, -1);
    }
}

/** At least one digit (DR-11: Enter on an empty answer does nothing). */
export function canSubmit(answer: string): boolean {
    return /\d/.test(answer);
}

/** As shown: a true minus, and a list spaced after each comma ("1, 2, 3"). */
export function displayAnswer(answer: string): string {
    return answer.replace('-', TRUE_MINUS).replace(/,/g, ', ');
}

/** Keystrokes in a submitted answer (CR-19): every character typed, plus one
 *  for the Enter that submitted it. */
export function keystrokesFor(answer: string): number {
    return answer.length + 1;
}

/**
 * Whether a typed answer is right — the browser's copy of the server's
 * `fact_answer_correct` (migration 0120). The SERVER derives the stored
 * `correct` (ER-6); this comparison feeds the done screen and the sprint's
 * miss-and-re-ask.
 *
 * - Numeric equality (CR-18, the default): ".5", "0.5" and "0.50" all match an
 *   answer of "0.5". Both sides are short decimal strings within ANSWER_MAX,
 *   so plain number parsing is exact enough; a non-number never matches.
 * - `match: 'set'` (a factors family, 0121): the same whole numbers in any
 *   order; a repeat or an empty piece is ignored; nothing partial is right.
 * - `match: 'text'` (a family's answer_match): the typed answer equals the
 *   authored string after trimming spaces, a missing leading zero accepted
 *   (".4" = "0.4", "-.4" = "-0.4"; C-204). Nothing else is loosened: "3" is
 *   wrong for "3.00", because the trailing zero is what rounding tests.
 */
export function answersMatch(typed: string, answer: string, match?: 'text' | 'set'): boolean {
    if (!canSubmit(typed)) return false;
    if (match === 'text') return typed.trim().replace(/^(-?)\./, (_, sign: string) => `${sign}0.`) === answer.trim();
    if (match === 'set') return sameSet(typed, answer);
    const a = Number(typed);
    const b = Number(answer);
    return Number.isFinite(a) && Number.isFinite(b) && a === b;
}

/** The set rule (0121), the server's fact_answer_correct 'set' branch again. */
function sameSet(typed: string, answer: string): boolean {
    const set = (s: string): string[] | null => {
        if (!/^[0-9,]*$/.test(s)) return null;
        const n = [...new Set(s.split(',').filter((p) => p !== '').map((p) => String(Number(p))))];
        return n.sort((a, b) => Number(a) - Number(b));
    };
    const a = set(typed);
    const b = set(answer);
    return a !== null && b !== null && a.length > 0 && a.join(',') === b.join(',');
}

/** Map a physical key to an answer key, or null when the key is not one. */
export function answerKeyFromKeyboard(key: string): AnswerKey | null {
    if (/^[0-9]$/.test(key)) return { kind: 'digit', digit: key };
    if (key === '-' || key === TRUE_MINUS || key === 'Subtract') return { kind: 'minus' };
    if (key === '.' || key === 'Decimal') return { kind: 'point' };
    // 0121: a comma, or a space, separates the numbers of a list (F2).
    if (key === ',' || key === ' ') return { kind: 'comma' };
    if (key === 'Backspace') return { kind: 'back' };
    return null;
}
