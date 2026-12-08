// @vitest-environment jsdom
// =============================================================================
// ArchivedClassGate.test.tsx — an archived class's planning pages show a
// notice instead of their controls (0116, E-3 A-3).
// =============================================================================

import { afterEach, describe, expect, it, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { MemoryRouter, Route, Routes } from 'react-router';
import { cleanup, render, screen } from '@testing-library/react';

const h = vi.hoisted(() => ({ archivedAt: vi.fn() }));
vi.mock('../lib/classTeacher', () => ({ classArchivedAt: h.archivedAt }));

import ArchivedClassGate from '../components/ArchivedClassGate';

afterEach(cleanup);

function renderAt() {
    return render(
        <MemoryRouter initialEntries={['/classes/k1/plan']}>
            <Routes>
                <Route
                    path="/classes/:classId/plan"
                    element={
                        <ArchivedClassGate>
                            <button type="button">Add to the plan</button>
                        </ArchivedClassGate>
                    }
                />
            </Routes>
        </MemoryRouter>,
    );
}

describe('ArchivedClassGate', () => {
    it('an archived class gets the notice, and the page controls are gone', async () => {
        h.archivedAt.mockResolvedValue('2026-12-12T00:00:00Z');
        renderAt();
        expect(await screen.findByRole('heading', { name: 'This class is archived' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Add to the plan' })).toBeNull();
        expect(screen.getByRole('link', { name: 'Open its progress' })).toHaveAttribute('href', '/classes/k1/progress');
        expect(h.archivedAt).toHaveBeenCalledWith('k1');
    });

    it('an open class, or a failed read, renders the page as usual', async () => {
        h.archivedAt.mockResolvedValueOnce(null);
        renderAt();
        expect(await screen.findByRole('button', { name: 'Add to the plan' })).toBeInTheDocument();
        cleanup();
        h.archivedAt.mockRejectedValueOnce(new Error('offline'));
        renderAt();
        expect(await screen.findByRole('button', { name: 'Add to the plan' })).toBeInTheDocument();
        expect(screen.queryByText('This class is archived')).toBeNull();
    });
});
