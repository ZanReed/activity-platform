import { defineConfig } from '@playwright/test';
import { STUB_LANE_SUPABASE_URL } from './e2e/helpers/e2eOrigins';

// ============================================================================
// playwright.paper-spike.config.ts — the paper scanning spike (2026-12-20)
// ----------------------------------------------------------------------------
// A MEASUREMENT, not a gate: how long and how much memory a class print of N
// copies takes through the teacher print route (docs/design/paper-scanning.md
// → "Spike results"). It needs the route's temporary ?spikeCopies=N mode:
//
//   git apply scripts/paper-spike/print-copies.patch     (never commit it)
//   pnpm --filter @activity/app exec playwright test -c playwright.paper-spike.config.ts
//   git checkout packages/app/src/routes/ActivityPrint.tsx
//
// A PRODUCTION build served by `vite preview` (dev-mode React is several times
// slower and would overstate the cost), built into its own folder and on its
// own port so it never touches dist/ or another session's server.
// ============================================================================
process.env.PAPER_SPIKE = '1';
const PORT = process.env.PAPER_SPIKE_PORT ?? '5191';
const DIST = process.env.PAPER_SPIKE_DIST ?? 'test-results-paper-spike/dist';

export default defineConfig({
    testDir: './e2e/paper-spike',
    testMatch: '**/*.spike.ts',
    workers: 1, // one print at a time: the timings and the memory are the point
    reporter: 'list',
    timeout: 600_000,
    use: { baseURL: `http://localhost:${PORT}` },
    webServer: {
        command: `pnpm exec vite build --outDir ${DIST} --emptyOutDir && pnpm exec vite preview --outDir ${DIST} --port ${PORT} --strictPort`,
        url: `http://localhost:${PORT}/`,
        reuseExistingServer: false,
        timeout: 300_000,
        env: {
            VITE_SUPABASE_URL: STUB_LANE_SUPABASE_URL,
            VITE_SUPABASE_ANON_KEY: 'e2e-anon-key',
            VITE_DISTRICT_HINT: '',
        },
    },
});
