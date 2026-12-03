// =============================================================================
// blocks/cropWindow.ts — the one crop-window recipe (image-crop.md, Approach A)
// -----------------------------------------------------------------------------
// A crop is a rect in source fractions {x, y, w, h} plus the source's own
// aspect (`srcAspect`, stored both-or-neither with `crop`). The visible window
// gets the crop's pixel aspect, srcAspect·(w/h), and clips; the <img> inside it
// is absolutely positioned and scaled so the crop rectangle fills the window.
// The editor's preview (app ImageView.tsx) uses the same math (CR-S3 parity).
//
// `maxWidth: 'none'` is load-bearing: `.viewer-image__img { max-width: 100% }`
// (screen and print) would otherwise cap the scaled image at the window's
// width, and the window would show a shifted, UNCROPPED picture (drift audit
// 2026-10-07). Guarded by e2e/viewer-image-crop.e2e.ts against rendered width.
//
// Returns null when there is nothing honest to draw (no crop, no positive
// srcAspect, or a degenerate rect — the CR-M8 guard): render uncropped.
// Shared so the definition renderer can use it too (TODOS "Image crop", part 1).
// =============================================================================

import type { CSSProperties } from 'react';

export interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function cropWindowStyles(
  crop: CropRect | undefined,
  srcAspect: number | undefined,
): { window: CSSProperties; img: CSSProperties } | null {
  if (!crop || !srcAspect || srcAspect <= 0 || crop.w <= 0 || crop.h <= 0) return null;
  return {
    window: {
      display: 'block',
      position: 'relative',
      overflow: 'hidden',
      aspectRatio: String(srcAspect * (crop.w / crop.h)),
    },
    img: {
      position: 'absolute',
      width: `${100 / crop.w}%`,
      height: `${100 / crop.h}%`,
      left: `${-(crop.x / crop.w) * 100}%`,
      top: `${-(crop.y / crop.h) * 100}%`,
      maxWidth: 'none',
      maxHeight: 'none',
    },
  };
}
