import type { CSSProperties } from 'react';

// The static-SVG engine (graph-kit/static-svg: renderGraphSvg, renderChartSvg)
// paints its chrome through `var(--gk-svg-*, <paper hex>)`. The VIEWER defines
// those per theme in tokens.css; the editor does not load tokens.css, so
// without this its previews keep the paper palette in dark mode. Pointing the
// roles at the editor's own board tokens (editor.css: light-dark() values)
// gives every preview the editor's dark mode with no new stylesheet rule and
// no viewer token layer in the editor bundle.
//
// Set it as the inline style of the element that receives the SVG markup
// (GraphFigureView, MultipleChoiceView's preview + thumbnail, ChartViewBody).
// Light values equal the engine's fallbacks (so light mode shows exactly the
// published figure); the grid's dark value is tokens.css's dark grid.
export const SVG_PREVIEW_THEME = {
    '--gk-svg-grid': 'light-dark(#cbd5e1, #1e293b)',
    '--gk-svg-axis': 'var(--gk-board-axis)',
    '--gk-svg-label': 'var(--gk-board-label)',
    '--gk-svg-ink': 'var(--gk-board-ink)',
} as CSSProperties;
