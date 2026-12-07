import { defineConfig, devices } from '@playwright/test';
import { STUB_LANE_SUPABASE_URL } from './e2e/helpers/e2eOrigins';

// ============================================================================
// playwright.print-stress.config.ts — the print-stress harness (2026-12-07)
// ----------------------------------------------------------------------------
// A FIND pass, not a gate: it prints a torture corpus to PDF and writes what it
// measured (scripts/print-stress/README.md). Its own config so a run starts ONE
// dev server — the main config also builds the app for the sw/perf lanes —
// and on its own port, so it never takes 5173/5174 from another session.
//
// The env is the student lane's, pinned the same way and for the same reason:
// signInAs writes the session under the storage key derived from this URL,
// and the URL must be one nothing listens on (e2eOrigins.ts).
// ============================================================================

// The spec skips itself unless this config loaded it: the main config's
// editor lane matches every *.e2e.ts and must not run a find pass.
process.env.PRINT_STRESS = '1';

const PORT = process.env.PRINT_STRESS_PORT ?? '5181';
const BASE_URL = `http://localhost:${PORT}`;

export default defineConfig({
    testDir: './e2e/print-stress',
    testMatch: '**/*.e2e.ts',
    fullyParallel: true,
    workers: process.env.PRINT_STRESS_WORKERS ? Number(process.env.PRINT_STRESS_WORKERS) : 4,
    reporter: 'list',
    timeout: 180_000,
    use: { ...devices['Desktop Chrome'], baseURL: BASE_URL },
    expect: { timeout: 30_000 },
    webServer: {
        command: `pnpm dev --port ${PORT} --strictPort`,
        url: `${BASE_URL}/`,
        reuseExistingServer: false,
        timeout: 120_000,
        env: {
            VITE_SUPABASE_URL: STUB_LANE_SUPABASE_URL,
            VITE_SUPABASE_ANON_KEY: 'e2e-anon-key',
            VITE_DISTRICT_HINT: '',
        },
    },
});
