// =============================================================================
// ShortcutsDialog.tsx — the editor's keyboard shortcuts, listed (2026-11-15)
// -----------------------------------------------------------------------------
// Opened by ⌘/ in the editor or the toolbar's keyboard button. Loaded on first
// use (Editor.tsx), so the editor chunk does not carry it.
//
// The rows live in ../shortcutList.ts.
// =============================================================================

import ModalDialog from '../../components/ModalDialog';
import { SHORTCUT_GROUPS } from '../shortcutList';

export default function ShortcutsDialog({ onClose }: { onClose: () => void }) {
    const ctrl = typeof navigator !== 'undefined' && !/Mac|iPhone|iPad/.test(navigator.platform);
    // Windows and Linux press Ctrl where a Mac presses ⌘.
    const keys = (k: string) => (ctrl ? k.replace(/⌘/g, 'Ctrl+').replace(/⇧/g, 'Shift+') : k);
    return (
        <ModalDialog
                onClose={onClose}
                labelledBy="shortcuts-title"
                data-shortcuts-dialog
                className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-lg border border-line bg-canvas p-6 shadow-lg outline-none"
            >
                <div className="flex items-start justify-between gap-4">
                    <h2 id="shortcuts-title" className="text-lg font-bold text-ink">
                        Keyboard shortcuts
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-md border border-line-strong px-3 py-1 text-sm font-medium text-strong hover:bg-surface"
                    >
                        Close
                    </button>
                </div>
                {SHORTCUT_GROUPS.map((g) => (
                    <section key={g.title} className="mt-4">
                        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">{g.title}</h3>
                        <dl className="mt-1.5 space-y-1 text-sm">
                            {g.rows.map(([k, what]) => (
                                <div key={k} className="flex gap-3">
                                    <dt className="w-28 flex-none font-mono text-xs leading-5 text-strong">{keys(k)}</dt>
                                    <dd className="text-ink">{what}</dd>
                                </div>
                            ))}
                        </dl>
                    </section>
                ))}
        </ModalDialog>
    );
}
