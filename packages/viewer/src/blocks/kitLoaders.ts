// The kit loaders and the calculator surface: the half of kitSurfaces.ts the
// student shell needs (kitPreload.ts and ToolCluster.tsx import it). Split out
// 2026-11-29 (review E1). Tree-shaking could not drop the surfaces while they
// shared a module with the loaders: top-level calls such as
// `export const x = retryableModule(...)` are kept as possible side effects, and
// they kept the module's other code in the entry with them. The graph/
// number-line/data-plot/maths-prompt surfaces and their restore code now ride
// the lazy kit chunks instead (~1.5 KB gz off the shell).
// Each loader keeps ONE import site, here, so the retry's import.meta.url and
// the preload/mount pairing are unchanged.
import type { CalculatorConfig, MountHooks } from '@activity/graph-kit/calculator';
import { retryableModule } from '../lazy/retryableChunk.js';

/** The chunk boundary for each widget: ONE dynamic import per subpath, shared
 * with the preload (kitPreload.ts) so the two cannot drift apart and the
 * student shell carries each import site once.
 *
 * Each goes through retryableModule (2026-11-28, lazy/retryableChunk.ts):
 * Chromium and WebKit refuse to fetch again a URL whose import failed, so
 * after a failure the next call — the mount after a failed preload, a later
 * mount — asks for the chunk under a new URL. The graph and number-line
 * widgets sit inside SHARED chunks (their importers end `.then(n=>n.D)`); the
 * retry reads the namespace through the same key (since 2026-11-29). Who
 * calls again, and when: the three canvas blocks and the two maths-gap hosts
 * on their own schedule (kitMountRetry.tsx), the calculator on the student's
 * next summon. A new URL cannot revive a failed shared DEPENDENCY of a chunk;
 * that stays failed until a reload (retryableChunk.ts header). */
export const loadGraphQuestion = retryableModule(
  () => import('@activity/graph-kit/graph-question'),
  import.meta.url,
);
export const loadNumberLineQuestion = retryableModule(
  () => import('@activity/graph-kit/number-line-question'),
  import.meta.url,
);
export const loadDataPlotQuestion = retryableModule(
  () => import('@activity/graph-kit/data-plot-question'),
  import.meta.url,
);
export const loadMathPromptMount = retryableModule(
  () => import('@activity/graph-kit/math-prompt-mount'),
  import.meta.url,
);
const loadCalculator = retryableModule(
  () => import('@activity/graph-kit/calculator'),
  import.meta.url,
);

export interface CalculatorSurfaceHandle {
  readonly isOpen: boolean;
  open(): void;
  /** Put the tool away WITHOUT tearing down the student's expressions (C15). */
  close(): void;
  toggle(): void;
  /** Tear down for real — activity unmount only. */
  destroy(): void;
}

export interface CalculatorSurface {
  (
    mount: HTMLElement,
    restrictions: CalculatorConfig | undefined,
    hooks: MountHooks,
  ): Promise<CalculatorSurfaceHandle>;
}

let calculatorOverride: CalculatorSurface | null = null;

export function setCalculatorSurface(surface: CalculatorSurface | null): void {
  calculatorOverride = surface;
}

export function calculatorSurface(): CalculatorSurface {
  return calculatorOverride ?? kitCalculatorSurface;
}

const kitCalculatorSurface: CalculatorSurface = async (mount, restrictions, hooks) => {
  // The calculator module itself, not the barrel's async wrapper around it:
  // one boundary instead of two (barrel, then calculator), and the barrel's
  // own static imports stay off this path too. Its mount is synchronous.
  const kit = await loadCalculator();
  return kit.mountCalculator(mount, restrictions, hooks);
};
