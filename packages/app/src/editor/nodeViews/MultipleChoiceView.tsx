import { useContext, useMemo, useRef, useState } from 'react';
import { ImageUploadContext } from '../components/imageUpload';
import { UploadProgress } from '../components/UploadProgress';
import {
    NodeViewWrapper,
    type NodeViewProps,
} from '@tiptap/react';
import PromptField from '../components/PromptField';
import {
    MessageSquare,
    MessageSquarePlus,
    Image as ImageIcon,
    ImagePlus,
    X,
} from 'lucide-react';
import { RowMoveButtons, moveAt } from './RowMoveButtons';
import { renderGraphSvg } from '@activity/graph-kit/static-svg';
import { SVG_PREVIEW_THEME } from './svgPreviewTheme';
import type { AxisConfig, Drawable } from '@activity/schema';
import InlineRichTextEditor from '../components/InlineRichTextEditor';
import { QuestionSettingsSummary } from '../components/QuestionSettings';
import DrawableListEditor, {
    NumCell,
    ALL_DRAWABLE_KINDS,
} from '../components/DrawableListEditor';
import type { InlineNodes } from '../../lib/serialize';
import type { EditorMcChoice } from '../extensions/MultipleChoice';
import type { GraphAxisConfig } from '../extensions/InteractiveGraph';
import { problemNumberAt } from '../problemNumbering';
import { ProblemNumberGutter } from './problemNumberGutter';
import { AxisWindowError, useAxisWindowGuard } from '../components/axisWindow';
import MisconceptionField from '../components/MisconceptionField';

// ============================================================================
// MultipleChoiceView — NodeView for the multiple_choice block.
// ----------------------------------------------------------------------------
// Layout mirrors FillInBlankView: number gutter + editable prompt
// (NodeViewContent), then a contentEditable={false} choice list the NodeView
// owns — each row is [correct marker] [letter] [rich content editor]
// [feedback toggle] [remove]. Choices are a structured node attr; every edit
// writes through updateAttributes (document state, not React state — the
// only React state here is which feedback/figure disclosures are open, per
// the 5-commitments rule). Block-level settings (multi-select, solution,
// confidence, work space) live in the descriptor drawer (blockControls.ts);
// the block keeps only a display-only QuestionSettingsSummary.
//
// Correctness marking:
//   Single-select: marking a choice correct clears the others (radio
//   semantics). Multi-select: independent toggles. Switching multi → single
//   keeps only the FIRST correct choice. No choice marked correct is legal
//   to SAVE (mid-edit drafts must autosave) but is surfaced as an inline
//   warning — the published block would score every selection wrong.
//
// Minimum choices: the schema requires 2+, so the remove button disables at
// two rows rather than letting serialize face an invalid shape.
// ============================================================================

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

// Choice-figure graphs are rendered kit-free on the published page
// (renderGraphSvg), which cannot evaluate freeform formulas — so the
// `expression` drawable is not offered here (it would silently draw nothing).
const MC_DRAWABLE_KINDS = ALL_DRAWABLE_KINDS.filter((k) => k !== 'expression');

// A compact default window for a choice-sized figure (the block-level graph
// default of ±10 reads cramped at ~11rem).
function defaultChoiceAxis(): GraphAxisConfig {
    return {
        xMin: -5, xMax: 5, yMin: -5, yMax: 5,
        xGridStep: 1, yGridStep: 1,
        showGrid: true, snapToGrid: true,
    };
}

function isValidUrl(s: string): boolean {
    try {
        new URL(s);
        return true;
    } catch {
        return false;
    }
}

// Anything carrying the optional figure slot (MC choices, matching items and
// targets — the shapes are structural twins).
export interface FigureHolder {
    id: string;
    image?: EditorMcChoice['image'];
    graph?: EditorMcChoice['graph'];
}

// The per-figure panel (image URL/alt or a static graph). Module-scope so
// element identity survives the parent's re-renders, same rule as NumCell.
// Exported for MatchingView, which reuses it per item/target row.
export function ChoiceFigureEditor({
    choice,
    label,
    disabled,
    onImage,
    onGraph,
    onDone,
}: {
    choice: FigureHolder;
    /** e.g. "choice B" / "item 2" — completes "Figure under …". */
    label: string;
    disabled: boolean;
    onImage: (image: EditorMcChoice['image'] | undefined) => void;
    onGraph: (graph: EditorMcChoice['graph'] | undefined) => void;
    /** Collapse this editor back to its thumbnail (the "Done" affordance). */
    onDone?: () => void;
}) {
    const { image, graph } = choice;
    // Upload (2026-11-15): absent where there is no activity to file it under.
    const upload = useContext(ImageUploadContext);
    const fileRef = useRef<HTMLInputElement>(null);
    const [uploading, setUploading] = useState(false);
    // 0–1 once the browser reports the body; null before (indeterminate bar).
    const [progress, setProgress] = useState<number | null>(null);
    const [uploadError, setUploadError] = useState<string | null>(null);
    // The upload takes a while; anything edited meanwhile (this picture's alt,
    // another choice) must survive it, so the commit reads the props as they
    // are THEN, not as they were when the file was picked.
    const latest = useRef({ image, onImage });
    latest.current = { image, onImage };
    const takeFile = async (file: File) => {
        if (!upload || !image) return;
        setUploading(true);
        setProgress(null);
        setUploadError(null);
        try {
            const src = await upload(file, setProgress);
            const now = latest.current;
            if (now.image) now.onImage({ ...now.image, src });
        } catch (err) {
            setUploadError(err instanceof Error ? err.message : 'Upload failed');
        } finally {
            setUploading(false);
            setProgress(null);
        }
    };
    // Live preview through the EXACT engine the published page uses — the
    // renderer is pure, so this is a string transform, no I/O. The editor-side
    // attr types are structural twins of the schema shapes (the save boundary
    // re-validates), hence the casts.
    const previewSvg = useMemo(
        () =>
            graph
                ? renderGraphSvg(
                      graph.axis as AxisConfig,
                      graph.drawables as Drawable[],
                      'mcfig-' + choice.id,
                  )
                : '',
        [graph, choice.id],
    );
    const axisGuard = useAxisWindowGuard<GraphAxisConfig>((next) => {
        if (graph) onGraph({ ...graph, axis: next });
    });
    const setAxis = (patch: Partial<GraphAxisConfig>): void => {
        if (graph) axisGuard.write({ ...graph.axis, ...patch });
    };

    return (
        <div className="mc-block__figure">
            <span className="mc-block__figure-label">
                Figure under {label} (shown to students)
            </span>
            {!image && !graph && (
                <div className="mc-block__figure-actions">
                    <button
                        type="button"
                        disabled={disabled}
                        onClick={() => onImage({ src: '', alt: '' })}
                    >
                        + Image
                    </button>
                    <button
                        type="button"
                        disabled={disabled}
                        onClick={() =>
                            onGraph({ axis: defaultChoiceAxis(), drawables: [] })
                        }
                    >
                        + Graph
                    </button>
                </div>
            )}
            {image && (
                <div className="mc-block__figure-section">
                    {upload && (
                        <div className="mc-block__figure-upload">
                            <button
                                type="button"
                                disabled={disabled || uploading}
                                onClick={() => fileRef.current?.click()}
                                aria-label={`Upload a picture for ${label}`}
                            >
                                {uploading ? 'Uploading…' : image.src ? 'Upload a different picture' : 'Upload a picture'}
                            </button>
                            {uploading && <UploadProgress fraction={progress} />}
                            <input
                                ref={fileRef}
                                type="file"
                                accept="image/png,image/jpeg,image/gif,image/webp,image/avif"
                                hidden
                                data-figure-file
                                onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) void takeFile(file);
                                    e.target.value = '';
                                }}
                            />
                            {uploadError && (
                                <span className="mc-block__figure-hint" role="alert">
                                    {uploadError}
                                </span>
                            )}
                        </div>
                    )}
                    <label className="mc-block__figure-field">
                        <span>{upload ? 'or image URL' : 'Image URL'}</span>
                        <input
                            type="url"
                            value={image.src}
                            placeholder="https://…"
                            disabled={disabled}
                            onChange={(e) =>
                                onImage({ ...image, src: e.target.value })
                            }
                            onKeyDown={(e) => e.stopPropagation()}
                        />
                    </label>
                    <label className="mc-block__figure-field">
                        <span>Alt text</span>
                        <input
                            type="text"
                            value={image.alt}
                            placeholder="Describe the picture"
                            disabled={disabled}
                            onChange={(e) =>
                                onImage({ ...image, alt: e.target.value })
                            }
                            onKeyDown={(e) => e.stopPropagation()}
                        />
                    </label>
                    {!isValidUrl(image.src) && (
                        <span className="mc-block__figure-hint">
                            {upload ? 'Upload a picture or paste' : 'Paste'} a full image URL — the figure is left off the
                            published page until it&apos;s valid.
                        </span>
                    )}
                    {isValidUrl(image.src) && image.alt.trim() === '' && (
                        <span className="mc-block__figure-hint">
                            Add alt text so screen-reader users can compare the
                            choices.
                        </span>
                    )}
                    {isValidUrl(image.src) && (
                        <img
                            className="mc-block__figure-preview"
                            src={image.src}
                            alt={image.alt}
                        />
                    )}
                    <button
                        type="button"
                        className="mc-block__figure-remove"
                        disabled={disabled}
                        onClick={() => onImage(undefined)}
                    >
                        Remove image
                    </button>
                </div>
            )}
            {graph && (
                <div className="mc-block__figure-section">
                    {previewSvg !== '' && (
                        <div
                            className="mc-block__figure-preview"
                            style={SVG_PREVIEW_THEME}
                            aria-hidden="true"
                            dangerouslySetInnerHTML={{ __html: previewSvg }}
                        />
                    )}
                    <div className="mc-block__figure-axis">
                        {(['xMin', 'xMax', 'yMin', 'yMax'] as const).map((k) => (
                            <label key={k}>
                                {k}
                                <NumCell
                                    value={graph.axis[k]}
                                    disabled={disabled}
                                    onChange={(v) => setAxis({ [k]: v })}
                                />
                            </label>
                        ))}
                        {(['xGridStep', 'yGridStep'] as const).map((k) => (
                            <label key={k}>
                                {k === 'xGridStep' ? 'x grid' : 'y grid'}
                                <NumCell
                                    value={graph.axis[k]}
                                    disabled={disabled}
                                    onChange={(v) => {
                                        if (v > 0) setAxis({ [k]: v });
                                    }}
                                />
                            </label>
                        ))}
                    </div>
                    <AxisWindowError error={axisGuard.error} />
                    <DrawableListEditor
                        drawables={graph.drawables}
                        disabled={disabled}
                        onChange={(drawables) => onGraph({ ...graph, drawables })}
                        kinds={MC_DRAWABLE_KINDS}
                    />
                    <button
                        type="button"
                        className="mc-block__figure-remove"
                        disabled={disabled}
                        onClick={() => onGraph(undefined)}
                    >
                        Remove graph
                    </button>
                </div>
            )}
            {onDone && (
                <div className="mc-block__figure-done-row">
                    <button
                        type="button"
                        className="mc-block__figure-done"
                        disabled={disabled}
                        onClick={onDone}
                    >
                        Done
                    </button>
                </div>
            )}
        </div>
    );
}

// The collapsed resting state of a choice's figure: a compact, clickable
// thumbnail of the built graph (or image) rendered with the SAME kit-free
// engine the published page uses, so a teacher sees how the figure fits in the
// activity without re-opening the editor. Exported for MatchingView.
export function ChoiceFigureThumbnail({
    choice,
    label,
    disabled,
    onEdit,
}: {
    choice: FigureHolder;
    label: string;
    disabled: boolean;
    onEdit: () => void;
}) {
    const { image, graph } = choice;
    const svg = useMemo(
        () =>
            graph
                ? renderGraphSvg(
                      graph.axis as AxisConfig,
                      graph.drawables as Drawable[],
                      'mcthumb-' + choice.id,
                  )
                : '',
        [graph, choice.id],
    );
    const hasImage = image && isValidUrl(image.src);
    if (!graph && !hasImage) return null;

    return (
        <button
            type="button"
            className="mc-block__figure-thumb"
            disabled={disabled}
            title={`Edit the figure under ${label}`}
            aria-label={`Edit the figure under ${label}`}
            onClick={onEdit}
        >
            {graph && svg ? (
                <span
                    className="mc-block__figure-thumb-graph"
                    style={SVG_PREVIEW_THEME}
                    aria-hidden="true"
                    dangerouslySetInnerHTML={{ __html: svg }}
                />
            ) : hasImage ? (
                <img className="mc-block__figure-thumb-img" src={image!.src} alt={image!.alt} />
            ) : null}
        </button>
    );
}

export default function MultipleChoiceView({
    node,
    editor,
    getPos,
    selected,
    updateAttributes,
}: NodeViewProps) {
    const [openFeedback, setOpenFeedback] = useState<Record<string, boolean>>({});
    const [openFigure, setOpenFigure] = useState<Record<string, boolean>>({});

    const choices = (node.attrs.choices as EditorMcChoice[]) ?? [];
    const multiSelect = Boolean(node.attrs.multiSelect);
    const solution = (node.attrs.solution as InlineNodes | null) ?? [];
    const hasSolution = solution.length > 0;
    const workSpace =
        typeof node.attrs.workSpace === 'number'
            ? (node.attrs.workSpace as number)
            : null;
    const isEditable = editor.isEditable;
    const noneCorrect = choices.length > 0 && choices.every((c) => !c.correct);

    const problemNumber = useMemo(
        () =>
            problemNumberAt(
                editor,
                typeof getPos === 'function' ? getPos() : undefined,
            ),
        // editor.state (not editor) is the real dependency — recompute when
        // the document changes, same as FillInBlankView.
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [editor.state, getPos],
    );

    const commitChoices = (next: EditorMcChoice[]) => {
        updateAttributes({ choices: next });
    };

    const setCorrect = (choiceId: string, correct: boolean) => {
        commitChoices(
            choices.map((c) => {
                if (c.id === choiceId) return { ...c, correct };
                // Radio semantics for single-select: one winner.
                return multiSelect || !correct ? c : { ...c, correct: false };
            }),
        );
    };

    const setContent = (choiceId: string, content: InlineNodes) => {
        commitChoices(
            choices.map((c) => (c.id === choiceId ? { ...c, content } : c)),
        );
    };

    const setFeedback = (choiceId: string, feedback: InlineNodes) => {
        commitChoices(
            choices.map((c) => {
                if (c.id !== choiceId) return c;
                if (feedback.length > 0) return { ...c, feedback };
                // Cleared feedback drops the key entirely (serialize omits
                // empty feedback anyway; keep the attr shape canonical).
                const cleared = { ...c };
                delete cleared.feedback;
                return cleared;
            }),
        );
    };

    const setMisconception = (choiceId: string, id: string | undefined) => {
        // Keep the panel open: a choice with an id and no feedback text would
        // otherwise fold away on Remove (its "open" was derived from the id).
        setOpenFeedback((prev) => ({ ...prev, [choiceId]: true }));
        commitChoices(
            choices.map((c) => {
                if (c.id !== choiceId) return c;
                const next = { ...c };
                if (id) next.misconceptionId = id;
                else delete next.misconceptionId;
                return next;
            }),
        );
    };

    const setImage = (
        choiceId: string,
        image: EditorMcChoice['image'] | undefined,
    ) => {
        commitChoices(
            choices.map((c) => {
                if (c.id !== choiceId) return c;
                const next = { ...c };
                if (image) next.image = image;
                else delete next.image;
                return next;
            }),
        );
    };

    const setGraph = (
        choiceId: string,
        graph: EditorMcChoice['graph'] | undefined,
    ) => {
        commitChoices(
            choices.map((c) => {
                if (c.id !== choiceId) return c;
                const next = { ...c };
                if (graph) next.graph = graph;
                else delete next.graph;
                return next;
            }),
        );
    };

    const addChoice = () => {
        commitChoices([
            ...choices,
            { id: crypto.randomUUID(), content: [], correct: false },
        ]);
    };

    const moveChoice = (index: number, delta: -1 | 1) => {
        const next = moveAt(choices, index, delta);
        if (next) commitChoices(next);
    };

    const removeChoice = (choiceId: string) => {
        if (choices.length <= 2) return;
        commitChoices(choices.filter((c) => c.id !== choiceId));
    };

    return (
        <NodeViewWrapper
            className={`mc-block${selected ? ' is-selected' : ''}`}
            data-block-id={node.attrs.id ?? ''}
        >
            <ProblemNumberGutter
                label={node.attrs.label as { mode?: string; text?: string } | null}
                problemNumber={problemNumber}
            />
            <div className="mc-block__body">
                <PromptField
                    node={node}
                    className="mc-block__prompt"
                    placeholder="Type the question…"
                />
                <div className="mc-block__controls" contentEditable={false}>
                    {noneCorrect && (
                        <div className="mc-block__warning" role="alert">
                            Mark at least one choice as correct — right now every
                            answer would score wrong.
                        </div>
                    )}
                    <div className="mc-block__choices">
                        {choices.map((choice, index) => (
                            <div className="mc-block__choice" key={choice.id}>
                                <div className="mc-block__choice-row">
                                    <input
                                        type={multiSelect ? 'checkbox' : 'radio'}
                                        className="mc-block__correct-toggle"
                                        title="Correct answer"
                                        aria-label={`Choice ${
                                            LETTERS[index % 26]
                                        } is correct`}
                                        checked={choice.correct}
                                        onChange={(e) =>
                                            setCorrect(choice.id, e.target.checked)
                                        }
                                        onClick={() => {
                                            // Radios don't fire change when
                                            // already checked; allow un-marking
                                            // in single-select via click.
                                            if (!multiSelect && choice.correct) {
                                                setCorrect(choice.id, false);
                                            }
                                        }}
                                        disabled={!isEditable}
                                    />
                                    <span className="mc-block__letter">
                                        {LETTERS[index % 26]}.
                                    </span>
                                    <div className="mc-block__choice-content">
                                        <InlineRichTextEditor
                                            key={`choice-${choice.id}`}
                                            value={
                                                (choice.content as InlineNodes) ??
                                                []
                                            }
                                            onChange={(nodes) =>
                                                setContent(choice.id, nodes)
                                            }
                                            ariaLabel={`Choice ${
                                                LETTERS[index % 26]
                                            }`}
                                        />
                                    </div>
                                    {/* Quiet row tools (quick-bar language):
                                        fade in on row hover/focus; a populated
                                        one stays visible + accented. */}
                                    <button
                                        type="button"
                                        className={`mc-block__row-btn${
                                            choice.feedback?.length || choice.misconceptionId
                                                ? ' mc-block__row-btn--on'
                                                : ''
                                        }`}
                                        onClick={() =>
                                            setOpenFeedback((prev) => ({
                                                ...prev,
                                                [choice.id]: !prev[choice.id],
                                            }))
                                        }
                                        aria-expanded={
                                            openFeedback[choice.id] ??
                                            Boolean(choice.feedback?.length || choice.misconceptionId)
                                        }
                                        aria-label={`Feedback for choice ${
                                            LETTERS[index % 26]
                                        }`}
                                        title="Feedback shown when this choice is picked"
                                        disabled={!isEditable}
                                    >
                                        {choice.feedback?.length || choice.misconceptionId ? (
                                            <MessageSquare
                                                size={14}
                                                aria-hidden="true"
                                            />
                                        ) : (
                                            <MessageSquarePlus
                                                size={14}
                                                aria-hidden="true"
                                            />
                                        )}
                                    </button>
                                    <button
                                        type="button"
                                        className={`mc-block__row-btn${
                                            choice.image || choice.graph
                                                ? ' mc-block__row-btn--on'
                                                : ''
                                        }`}
                                        onClick={() =>
                                            setOpenFigure((prev) => ({
                                                ...prev,
                                                [choice.id]: !prev[choice.id],
                                            }))
                                        }
                                        aria-expanded={openFigure[choice.id] ?? false}
                                        aria-label={`Figure for choice ${
                                            LETTERS[index % 26]
                                        }`}
                                        title="Image or graph shown under this choice"
                                        disabled={!isEditable}
                                    >
                                        {choice.image || choice.graph ? (
                                            <ImageIcon
                                                size={14}
                                                aria-hidden="true"
                                            />
                                        ) : (
                                            <ImagePlus
                                                size={14}
                                                aria-hidden="true"
                                            />
                                        )}
                                    </button>
                                    <RowMoveButtons
                                        index={index}
                                        count={choices.length}
                                        what={`choice ${LETTERS[index % 26]}`}
                                        disabled={!isEditable}
                                        onMove={(delta) => moveChoice(index, delta)}
                                    />
                                    <button
                                        type="button"
                                        className="mc-block__row-btn"
                                        onClick={() => removeChoice(choice.id)}
                                        aria-label={`Remove choice ${
                                            LETTERS[index % 26]
                                        }`}
                                        title={
                                            choices.length <= 2
                                                ? 'A question needs at least two choices'
                                                : 'Remove choice'
                                        }
                                        disabled={!isEditable || choices.length <= 2}
                                    >
                                        <X size={14} aria-hidden="true" />
                                    </button>
                                </div>
                                {(openFigure[choice.id] ?? false) ? (
                                    <ChoiceFigureEditor
                                        choice={choice}
                                        label={`choice ${LETTERS[index % 26] ?? 'A'}`}
                                        disabled={!isEditable}
                                        onImage={(image) =>
                                            setImage(choice.id, image)
                                        }
                                        onGraph={(graph) =>
                                            setGraph(choice.id, graph)
                                        }
                                        onDone={() =>
                                            setOpenFigure((prev) => ({
                                                ...prev,
                                                [choice.id]: false,
                                            }))
                                        }
                                    />
                                ) : (
                                    <ChoiceFigureThumbnail
                                        choice={choice}
                                        label={`choice ${LETTERS[index % 26] ?? 'A'}`}
                                        disabled={!isEditable}
                                        onEdit={() =>
                                            setOpenFigure((prev) => ({
                                                ...prev,
                                                [choice.id]: true,
                                            }))
                                        }
                                    />
                                )}
                                {(openFeedback[choice.id] ??
                                    Boolean(choice.feedback?.length || choice.misconceptionId)) && (
                                    <div className="mc-block__feedback">
                                        <span className="mc-block__feedback-label">
                                            Feedback when picked (shown after
                                            checking)
                                        </span>
                                        <InlineRichTextEditor
                                            key={`fb-${choice.id}`}
                                            value={
                                                (choice.feedback as InlineNodes) ??
                                                []
                                            }
                                            onChange={(nodes) =>
                                                setFeedback(choice.id, nodes)
                                            }
                                            ariaLabel={`Feedback for choice ${
                                                LETTERS[index % 26]
                                            }`}
                                        />
                                        {(!choice.correct || choice.misconceptionId) && (
                                            <MisconceptionField
                                                value={choice.misconceptionId}
                                                disabled={!isEditable}
                                                onChange={(id) => setMisconception(choice.id, id)}
                                                context={`choice ${LETTERS[index % 26] ?? 'A'}`}
                                                note={
                                                    choice.correct
                                                        ? 'Only recorded when this choice is a wrong answer.'
                                                        : undefined
                                                }
                                            />
                                        )}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                    <button
                        type="button"
                        className="mc-block__add-choice"
                        onClick={addChoice}
                        disabled={!isEditable}
                    >
                        + Add choice
                    </button>
                </div>
                <QuestionSettingsSummary
                    hasSolution={hasSolution}
                    workSpace={workSpace}
                />
            </div>
        </NodeViewWrapper>
    );
}
