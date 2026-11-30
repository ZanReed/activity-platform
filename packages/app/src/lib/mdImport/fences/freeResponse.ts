// fences/freeResponse.ts — the free-response fences: ```shortanswer, ```essay, ```photo.
// Part of the paste/batch markdown importer; the public entry is lib/markdownToTiptap.ts.
// Split out of that file by review C9 (docs/design/c9-importer-fence-table.md); the code is unchanged.

import { readDirectives } from '../directives';
import { FENCE_GRAMMAR } from '../fenceGrammar';
import type { InlineNode } from '@activity/schema';
import type { JSONContent } from '@tiptap/react';
import { fenceInline, schemaInlineContent, unescapeMarkdown } from '../inline';
import type { Ctx } from '../model';

// One rubric criterion from a `rubric:` line — `Label | points | optional note`.
// The pipe splits label / maxPoints / description; a criterion id is minted here
// (serialize's sanitizeRubric VALIDATES ids, it doesn't mint them, so an import
// must supply a real uuid up front). Returns null for a missing label or a
// non-positive/unparseable points value so the caller can warn + skip just that
// line — one bad criterion never sinks the block, mirroring the editor's
// per-criterion serialize sanitize.
interface ImportedCriterion {
    id: string;
    label: string;
    maxPoints: number;
    description?: string;
}

function parseRubricLine(raw: string): ImportedCriterion | null {
    if (!raw) return null;
    const parts = raw.split('|').map((p) => unescapeMarkdown(p.trim()));
    const label = parts[0] ?? '';
    const maxPoints = Number(parts[1] ?? '');
    if (!label) return null;
    if (!Number.isFinite(maxPoints) || maxPoints <= 0) return null;
    const crit: ImportedCriterion = {
        id: crypto.randomUUID(),
        label,
        maxPoints,
    };
    const description = (parts[2] ?? '').trim();
    if (description) crit.description = description;
    return crit;
}

// An essay `words:` target — `min-max`, either side optional (`200-300`,
// `200-` min only, `-300` max only). The dash is required (a bare number is
// ambiguous). Word counts are positive integers, so a zero/negative or an
// inverted min>max range returns null (warn + drop the hint, keep the block).
function parseWordRange(
    raw: string,
): { min: number | null; max: number | null } | null {
    const m = /^(\d+)?\s*-\s*(\d+)?$/.exec(raw);
    if (!m) return null;
    const minText = m[1];
    const maxText = m[2];
    if (minText === undefined && maxText === undefined) return null;
    const min = minText !== undefined ? Number(minText) : null;
    const max = maxText !== undefined ? Number(maxText) : null;
    if ((min !== null && min <= 0) || (max !== null && max <= 0)) return null;
    if (min !== null && max !== null && min > max) return null;
    return { min, max };
}

// ```shortanswer / ```essay / ```photo fences — the manually-graded blocks
// (```photo, a photo of handwritten working, joined in media submissions
// slice 6: the same grammar plus `photos: 1-3`, and no starter:). Originally
// (Phase 2.6), siblings of the ungraded ```explain (self_explanation). Shared
// grammar: a prompt (a `prompt:` line or any bare line, joined), an optional
// `starter:` placeholder, and an optional pipe-delimited `rubric:` line
// (repeatable). Essay adds a `words: min-max` target range. The rubric attr is
// stored as `{ criteria }` exactly like the editor writes it; serialize carries
// it through untouched.
//
// MULTI-LINE `answer:` / `solution:` (answer-key slice, ruling E5.6). The two
// teacher-only fields the answer key prints. Unlike every other key in this
// file they accept CONTINUATION LINES, because a worked answer is rarely one
// line and forcing a teacher to write one long run-on is how a key stops being
// readable. The rule, in one sentence:
//
//   a bare line belongs to the most recent of `prompt:`, `answer:`, `solution:`
//
// so the target starts at the prompt (preserving the existing behaviour that a
// bare line IS the prompt), and the single-line keys — starter/words/rubric —
// leave it alone rather than silently capturing the lines after them.
// Continuation lines join with HARD BREAKS, not spaces: the author wrote
// separate lines because the steps are separate.
//
// Both fields are stored as CANONICAL InlineNode[] attrs (schemaInlineContent),
// which is the shape serialize.ts reads back — the round-trip that ruling E5.1
// made mandatory after the same seam killed the `problem` block.
export function parseFreeResponseFence(
    src: string,
    ctx: Ctx,
    kind: 'shortAnswer' | 'essay' | 'photo',
    label: string,
): JSONContent | null {
    let placeholder = '';
    let maxPhotos: number | null = null;
    let wordMin: number | null = null;
    let wordMax: number | null = null;
    const criteria: ImportedCriterion[] = [];
    const promptLines: string[] = [];
    const answerLines: string[] = [];
    const solutionLines: string[] = [];
    // Which field a bare line continues. See the header note: the prompt owns
    // bare lines until an `answer:` or `solution:` key claims them.
    let target = promptLines;

    const grammar =
        kind === 'photo' ? FENCE_GRAMMAR.photo : kind === 'essay' ? FENCE_GRAMMAR.essay : FENCE_GRAMMAR.shortanswer;
    for (const { line, key: dkey, value } of readDirectives(src, grammar)) {
        if (dkey === 'starter') {
            if (kind === 'photo') {
                ctx.warnings.add(label + ': a photo question has no typing box, so starter: is ignored.');
            } else {
                placeholder = value;
            }
            continue;
        }

        if (dkey === 'prompt') {
            const v = value;
            target = promptLines;
            if (v) promptLines.push(v);
            continue;
        }

        if (dkey === 'answer') {
            const v = value;
            target = answerLines;
            if (v) answerLines.push(v);
            continue;
        }

        if (dkey === 'solution') {
            const v = value;
            target = solutionLines;
            if (v) solutionLines.push(v);
            continue;
        }

        // ```photo (media submissions slice 6, MS-14): how many photos a
        // student may hand in, 1–3 (MS-4). Only a photo question takes it.
        if (dkey === 'photos') {
            const n = Number(value);
            if (kind !== 'photo') {
                ctx.warnings.add(label + ': photos: applies only to a ```photo question — ignored.');
            } else if (n === 1 || n === 2 || n === 3) {
                maxPhotos = n === 1 ? null : n;
            } else {
                ctx.warnings.add(label + ': photos: takes 1, 2 or 3 — used 1.');
            }
            continue;
        }

        if (dkey === 'words') {
            if (kind !== 'essay') {
                ctx.warnings.add(
                    label +
                        ': a word-count target (words:) applies only to an essay — ignored.',
                );
            } else {
                const range = parseWordRange(value);
                if (range) {
                    wordMin = range.min;
                    wordMax = range.max;
                } else {
                    ctx.warnings.add(
                        label +
                            ': couldn’t read the words: range (use words: 200-300) — ignored.',
                    );
                }
            }
            continue;
        }

        if (dkey === 'rubric') {
            const crit = parseRubricLine(value);
            if (crit) criteria.push(crit);
            else
                ctx.warnings.add(
                    label +
                        ': skipped a rubric line I couldn’t read (use rubric: Label | points | optional note).',
                );
            continue;
        }

        target.push(line);
    }

    if (promptLines.length === 0) {
        ctx.warnings.add(label + ': needs a prompt — imported as plain text.');
        return null;
    }

    const rubric = criteria.length > 0 ? { criteria } : null;
    const content = fenceInline(promptLines.join(' '), ctx, false);
    const answer = joinKeyLines(answerLines, ctx);
    const solution = joinKeyLines(solutionLines, ctx);

    if (kind === 'photo') {
        return {
            type: 'photoResponse',
            attrs: { id: '', maxPhotos, rubric, answer, solution },
            content,
        };
    }
    if (kind === 'essay') {
        return {
            type: 'essay',
            attrs: { id: '', placeholder, wordMin, wordMax, rubric, answer, solution },
            content,
        };
    }
    return {
        type: 'shortAnswer',
        attrs: { id: '', placeholder, rubric, answer, solution },
        content,
    };
}

// Continuation lines → one canonical InlineNode[], separated by HARD BREAKS.
// `hard_break` is the SCHEMA literal, not Tiptap's `hardBreak`: these ride as
// attrs in the schema's own shape, and serialize.ts sanitizes them against
// InlineNode, which would drop a Tiptap-shaped break as malformed — quietly
// flattening a worked answer into one line.
function joinKeyLines(lines: string[], ctx: Ctx): InlineNode[] | null {
    if (lines.length === 0) return null;
    const out: InlineNode[] = [];
    lines.forEach((line, i) => {
        if (i > 0) out.push({ type: 'hard_break' });
        out.push(...schemaInlineContent(line, ctx));
    });
    return out.length > 0 ? out : null;
}
