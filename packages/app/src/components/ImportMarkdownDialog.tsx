// =============================================================================
// ImportMarkdownDialog.tsx — paste-markdown import modal
// -----------------------------------------------------------------------------
// An activity-level action (lives in the page header, next to the Publish
// chip, per the "activity-level actions go in the header" rule), not an editor-
// toolbar control. The teacher pastes markdown; a live summary reports what
// will import and flags anything that degrades; Import hands the converted
// Tiptap blocks back to the parent, which inserts them into the editor.
//
// The converter (markdownToTiptap) lazy-loads markdown-it on open, so the
// parser never touches the initial editor bundle.
// =============================================================================

import { useEffect, useMemo, useState } from 'react';
import { escapeUsed } from '../lib/escape';
import { FocusTrap } from 'focus-trap-react';
import type { JSONContent } from '@tiptap/react';
import {
    getMarkdownImporter,
    type ImportResult,
    type MarkdownImporter,
} from '../lib/markdownToTiptap';
import { MARKDOWN_IMPORT_AI_PROMPT } from '../lib/markdownImportPrompt';
import { importMetaSummary } from '../lib/importMetaSummary';

const EXAMPLE = `# Warm up

Solve for x:  $2x + 3 = 11$,  x = {{4}}

## Practice {checkpoint}

1. The powerhouse of the cell is the {{mitochondria}}.
2. Water is hydrogen and {{oxygen|O2}}.
3. Factor:  x² + 5x + 6 = (x + {{2}})(x + {{~3}})

![diagram](https://example.com/cell.png)`;

const PRIMARY_BTN =
    'rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-white shadow-sm transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50';
const SECONDARY_BTN =
    'rounded-md px-3 py-1.5 text-sm font-medium text-muted transition hover:bg-surface-2';

interface ImportMarkdownDialogProps {
    onClose: () => void;
    onImport: (
        blocks: JSONContent[],
        referencePanel?: ImportResult['referencePanel'],
        meta?: ImportResult['meta'],
        teacherGuide?: ImportResult['teacherGuide'],
    ) => void;
    /** Whether this teacher is a photo pilot (0099). Off: the ```photo fence is refused with a reason. */
    photoPilot?: boolean;
}

export default function ImportMarkdownDialog({
    onClose,
    onImport,
    photoPilot = false,
}: ImportMarkdownDialogProps) {
    const [text, setText] = useState('');
    const [importer, setImporter] = useState<MarkdownImporter | null>(null);
    const [loadFailed, setLoadFailed] = useState(false);
    const [promptCopied, setPromptCopied] = useState(false);

    // Copy the canonical "format for the importer" instruction so a teacher can
    // paste it into an AI assistant and get importable Markdown back.
    const copyAiPrompt = async () => {
        try {
            await navigator.clipboard.writeText(MARKDOWN_IMPORT_AI_PROMPT);
            setPromptCopied(true);
            setTimeout(() => setPromptCopied(false), 1500);
        } catch {
            /* clipboard write can fail in unsupported contexts; non-fatal */
        }
    };

    // Lazy-load the converter once when the dialog opens.
    useEffect(() => {
        let cancelled = false;
        getMarkdownImporter()
            .then((fn) => !cancelled && setImporter(() => fn))
            .catch(() => !cancelled && setLoadFailed(true));
        return () => {
            cancelled = true;
        };
    }, []);

    // Re-parse on every change once the importer is ready. markdown-it parsing
    // is cheap for paste-sized input; useMemo keeps it off unrelated re-renders.
    const result: ImportResult | null = useMemo(
        // 0099: a ```photo fence imports only for a pilot teacher.
        () => (importer ? importer(text, photoPilot ? undefined : { photoRefused: true }) : null),
        [importer, text, photoPilot],
    );

    const blockCount = result?.blocks.length ?? 0;
    const problemCount =
        result?.blocks.filter((b) => b.type === 'fillInBlank').length ?? 0;
    // ```reference fence content — panel blocks, not body blocks. A paste can
    // be panel-only (a formula sheet by itself), so it counts toward import.
    const referenceCount = result?.referencePanel?.blocks.length ?? 0;
    // A ```meta fence alone is a legitimate paste: filing an existing activity
    // by pasting its metadata is a real (if minor) use, and refusing it would
    // make the Import button look broken for input the parser understood.
    const hasMeta = result?.meta !== undefined;
    // What the fence actually READ, derived from the parsed object rather than
    // from a list maintained here — see lib/importMetaSummary.ts. Without this
    // the summary line reported blocks only, so an author could not tell
    // whether course/unit/tags/role landed at the one moment they could still
    // fix a typo.
    const metaSummary = importMetaSummary(result?.meta);
    const hasGuide = result?.teacherGuide !== undefined;
    const canImport = blockCount > 0 || referenceCount > 0 || hasMeta || hasGuide;

    const handleImport = () => {
        if (!result || !canImport) return;
        onImport(result.blocks, result.referencePanel, result.meta, result.teacherGuide);
        onClose();
    };

    return (
        <FocusTrap
            focusTrapOptions={{
                // Close is driven by our own handlers (Escape keydown + backdrop
                // mousedown), NEVER by focus-trap's onDeactivate. Tying close to
                // onDeactivate breaks under React StrictMode: the dev double-mount
                // unmounts the trap, which fires onDeactivate → closes the dialog,
                // so it vanishes the instant it opens. escapeDeactivates is off for
                // the same reason — Escape is handled below.
                escapeDeactivates: false,
                returnFocusOnDeactivate: true,
                allowOutsideClick: true,
                // Every element in this dialog is visible, so skip the
                // layout-based visibility check — harmless in the browser and
                // lets the trap activate under jsdom (no layout) so the dialog
                // is testable.
                tabbableOptions: { displayCheck: 'none' },
            }}
        >
            <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-primary/40 p-4"
                onMouseDown={(e) => {
                    // Backdrop click closes; clicks inside the panel don't bubble.
                    // Not once something is pasted: a misclick used to lose it
                    // (review C10 slice 4). Cancel and Escape still close.
                    if (e.target === e.currentTarget && text.trim() === '') onClose();
                }}
                onKeyDown={(e) => {
                    // The one Escape rule (review C10 slice 4): skip an Escape
                    // something inside already used; claim the one we act on,
                    // so nothing outside closes too.
                    if (e.key !== 'Escape' || escapeUsed(e)) return;
                    e.preventDefault();
                    e.stopPropagation();
                    onClose();
                }}
            >
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="import-md-title"
                    className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-lg bg-canvas shadow-xl"
                >
                    <div className="border-b border-line px-5 py-3">
                        <div className="flex items-start justify-between gap-3">
                            <h2
                                id="import-md-title"
                                className="text-base font-semibold text-ink"
                            >
                                Import from markdown
                            </h2>
                            <button
                                type="button"
                                onClick={copyAiPrompt}
                                title="Copy a prompt you can paste into ChatGPT or Claude to generate importable markdown"
                                className="shrink-0 rounded-md border border-line-strong px-2 py-1 text-xs font-medium text-muted transition hover:bg-surface"
                            >
                                {promptCopied ? 'Copied!' : 'Copy AI prompt'}
                            </button>
                        </div>
                        <p className="mt-1 text-xs text-muted">
                            Paste markdown below. Use{' '}
                            <code className="rounded bg-surface-2 px-1">
                                {'{{answer|alt}}'}
                            </code>{' '}
                            for fill-in-the-blank answers (a leading{' '}
                            <code className="rounded bg-surface-2 px-1">
                                {'{{~answer}}'}
                            </code>{' '}
                            lets two blanks be answered in any order),{' '}
                            <code className="rounded bg-surface-2 px-1">
                                {'{checkpoint}'}
                            </code>{' '}
                            on a heading to start a section with its own Check, and{' '}
                            <code className="rounded bg-surface-2 px-1">$…$</code>{' '}
                            for math. Or use <strong>Copy AI prompt</strong> to have an
                            assistant write it for you. Imported blocks are added to your
                            activity — nothing is published.
                        </p>
                    </div>

                    <div className="flex-1 overflow-y-auto px-5 py-4">
                        <textarea
                            autoFocus
                            aria-label="Markdown to import"
                            value={text}
                            onChange={(e) => setText(e.target.value)}
                            placeholder={EXAMPLE}
                            spellCheck={false}
                            className="h-64 w-full resize-y rounded-md border border-line-strong bg-canvas px-3 py-2 font-mono text-sm text-ink placeholder:text-faint focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                        />

                        {result && result.warnings.length > 0 && (
                            <ul className="mt-3 space-y-1 rounded-md border border-warning-border bg-warning-bg px-3 py-2 text-xs text-warning-strong">
                                {result.warnings.map((w) => (
                                    <li key={w}>• {w}</li>
                                ))}
                            </ul>
                        )}
                    </div>

                    <div className="flex items-center justify-between border-t border-line px-5 py-3">
                        <span className="text-xs text-muted">
                            {loadFailed
                                ? "Couldn't load the importer — try again."
                                : !importer
                                  ? 'Loading…'
                                  : !canImport
                                    ? 'Nothing to import yet.'
                                    : (blockCount > 0
                                          ? `Will import ${blockCount} block${blockCount === 1 ? '' : 's'}`
                                          : 'Will import') +
                                      (problemCount > 0
                                          ? ` · ${problemCount} problem${problemCount === 1 ? '' : 's'}`
                                          : '') +
                                      (referenceCount > 0
                                          ? `${blockCount > 0 ? ' · ' : ' '}${referenceCount} reference-sheet block${referenceCount === 1 ? '' : 's'}`
                                          : '') +
                                      (metaSummary !== ''
                                          ? `${blockCount > 0 || referenceCount > 0 ? ' · ' : ' '}${metaSummary}`
                                          : '') +
                                      (hasGuide
                                          ? `${blockCount > 0 || referenceCount > 0 || metaSummary !== '' ? ' · ' : ' '}a teacher guide`
                                          : '')}
                        </span>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={onClose}
                                className={SECONDARY_BTN}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleImport}
                                disabled={!canImport}
                                className={PRIMARY_BTN}
                            >
                                Import
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </FocusTrap>
    );
}
