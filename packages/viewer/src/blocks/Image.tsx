// =============================================================================
// blocks/Image.tsx — static content (S3)
// -----------------------------------------------------------------------------
// Two things worth knowing:
//
//  - A CROP is stored as a rect, not baked into the file (the same upload
//    serves every crop). It is applied as a clipping window with the image
//    scaled and offset inside it (cropWindow.ts), so the original stays
//    untouched and re-cropping never degrades quality.
//  - An empty `alt` is DELIBERATE and must stay empty: the schema defaults it
//    to '', and alt="" is how you tell a screen reader "decorative, skip me".
//    Substituting filler here would make every decorative image an
//    interruption.
// =============================================================================

import type { ImageBlock } from '@activity/schema';
import type { BlockComponentProps } from '../registry/types.js';
import { cropWindowStyles } from './cropWindow.js';
import { useImageLoading } from '../print/idleEager.js';

export default function Image({ block }: BlockComponentProps<ImageBlock>) {
  // Lazy until the page settles, then eager, so Ctrl+P finds it (#1).
  const loading = useImageLoading();
  // An unfilled placeholder (src '') never reaches here on a served page:
  // sanitize drops it. If one does, draw nothing rather than a broken image.
  if (block.src.trim() === '') return null;
  // The crop window (cropWindow.ts): null renders the image uncropped.
  const crop = cropWindowStyles(block.crop, block.srcAspect);

  const img = (
    <img
      className="viewer-image__img"
      src={block.src}
      alt={block.alt}
      style={crop?.img}
      loading={loading}
    />
  );

  // Alignment is the block wrapper's (`data-block-align`), not set here.
  return (
    <figure className="viewer-image" data-block-type="image" data-cropped={crop ? 'true' : 'false'}>
      {crop ? (
        <span className="viewer-image__window" style={crop.window}>
          {img}
        </span>
      ) : (
        img
      )}
      {block.caption ? (
        <figcaption className="viewer-image__caption">{block.caption}</figcaption>
      ) : null}
    </figure>
  );
}
