// =============================================================================
// resolveComponent.ts — the ONE lazy-component identity per block type (A14)
// -----------------------------------------------------------------------------
// React.lazy must be called once per type, module-wide: a fresh lazy() per
// render remounts the subtree and loses state — and so does a SECOND cache.
// Until 2026-08-06 ViewerContainer and ChildBlocks each held a module-level
// cache with byte-equivalent resolve bodies (s0-audit / s3-retro finding 7),
// so a lazy type rendered both top-level and nested got TWO React.lazy
// identities: a nested math_block mounted a different wrapper than a top-level
// one — the exact remount/state-loss case each cache's comment claimed to
// prevent. One cache, one identity, both render paths.
// =============================================================================

import { lazy } from 'react';
import type { ComponentType } from 'react';
import { bindingFor } from './bindings.js';
import { MATH_RETRY_DELAYS_MS } from '../inline/math.js';
import { retryableModule, withRetrySchedule } from '../lazy/retryableChunk.js';
import type { BlockComponentProps, BlockType } from './types.js';

const lazyCache = new Map<BlockType, ComponentType<BlockComponentProps>>();

/** Registry-driven resolution honoring the D16 eager/lazy split. Unbound types
 * return null and render the placeholder. */
export function resolveBlockComponent(
  type: BlockType,
): ComponentType<BlockComponentProps> | null {
  // The one cast: bindings are typed against their OWN block, the slot renders
  // the union. The registry guard proves each binding sits on its own entry.
  const binding = bindingFor(type);
  if (!binding) return null;
  if (binding.loading === 'eager') {
    return binding.component as ComponentType<BlockComponentProps>;
  }
  let component = lazyCache.get(type);
  if (!component) {
    // A dropped request no longer breaks the block for good (2026-11-29):
    // React.lazy keeps a rejection forever, so the retry lives INSIDE the
    // factory. The maths schedule (2 s, 5 s, 15 s), each try under a new URL,
    // every failure claimed while it runs; when it runs out the failure goes to
    // the app's recovery (the Refresh notice) and the block's error reaches the
    // page's error boundary, as before. The trade: a chunk that is truly GONE
    // (a deploy) used to reload an untouched page at once; now it is ~22 s of
    // the loading placeholder, then the notice (the maths took the same trade). `import.meta.url` is
    // this module's, and bindings.ts, which wrote the importers, sits beside
    // it (one directory in dev, one chunk in the build). See
    // lazy/retryableChunk.ts for what a new URL cannot heal.
    component = lazy(
      withRetrySchedule(retryableModule(binding.load, import.meta.url), () => MATH_RETRY_DELAYS_MS),
    ) as unknown as ComponentType<BlockComponentProps>;
    lazyCache.set(type, component);
  }
  return component;
}
