// @vitest-environment jsdom
// =============================================================================
// archiveClasses.test.tsx — archiving a class (0116, E-3;
// docs/design/hide-activity-archive-class.md): the year-end dialog's pre-tick
// and confirm, the Archived classes list, and the join screens' "closed" copy.
// =============================================================================

import { afterEach, describe, expect, it, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { MemoryRouter } from 'react-router';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import ArchiveClassesDialog, { ARCHIVE_COPY, yearHasEnded } from '../components/ArchiveClassesDialog';
import ArchivedClasses from '../components/ArchivedClasses';
import { classifyJoinError, classifyRedeemError, JOIN_ERROR_COPY, REDEEM_ERROR_COPY, AUTH_CONTRACT } from '../lib/authMessages';
import type { ClassInfo } from '../lib/classes';
import { fetchClassMeta } from '../lib/classActivities';

afterEach(cleanup);

const cls = (id: string, name: string, schoolYearEndsOn: string | null): ClassInfo => ({
    id,
    name,
    joinCode: 'ABC123',
    expectedDomain: null,
    ageAssertionAt: '2026-02-01T00:00:00Z',
    assertionTextVersion: 'v1',
    includesUnder13: false,
    helpRequestsOn: true,
    createdAt: '2026-02-01T00:00:00Z',
    schoolYearEndsOn,
});

describe('yearHasEnded (A-8 pre-tick)', () => {
    it('ticks only a class whose last day has passed', () => {
        expect(yearHasEnded({ schoolYearEndsOn: '2026-12-08' }, '2026-12-09')).toBe(true);
        expect(yearHasEnded({ schoolYearEndsOn: '2026-12-09' }, '2026-12-09')).toBe(false); // its last day is today
        expect(yearHasEnded({ schoolYearEndsOn: null }, '2026-12-09')).toBe(false);
    });
});

describe('ArchiveClassesDialog', () => {
    it('pre-ticks ended classes, lets the teacher change it, and archives the ticked ones in list order', async () => {
        const onConfirm = vi.fn(async () => {});
        render(
            <ArchiveClassesDialog
                classes={[cls('a', '9A', '2020-01-01'), cls('b', '9B', null), cls('c', '10C', '2020-01-01')]}
                onCancel={() => {}}
                onConfirm={onConfirm}
            />,
        );
        const boxes = screen.getAllByRole('checkbox') as HTMLInputElement[];
        expect(boxes.map((b) => b.checked)).toEqual([true, false, true]);
        expect(screen.getByText(ARCHIVE_COPY.dormancy)).toBeInTheDocument();
        fireEvent.click(boxes[2]!); // untick 10C
        fireEvent.click(boxes[1]!); // tick 9B
        fireEvent.click(screen.getByRole('button', { name: 'Archive 2 classes' }));
        await waitFor(() => expect(onConfirm).toHaveBeenCalledWith(['a', 'b']));
    });

    it('refuses to archive nothing, in the dialog', async () => {
        const onConfirm = vi.fn(async () => {});
        render(<ArchiveClassesDialog classes={[cls('a', '9A', null)]} onCancel={() => {}} onConfirm={onConfirm} />);
        fireEvent.click(screen.getByRole('button', { name: 'Archive classes' }));
        expect(await screen.findByText(ARCHIVE_COPY.noneTicked)).toBeInTheDocument();
        expect(onConfirm).not.toHaveBeenCalled();
    });
});

describe('ArchivedClasses', () => {
    it('is absent when nothing is archived', () => {
        const { container } = render(
            <MemoryRouter>
                <ArchivedClasses items={[]} studentCounts={new Map()} onUnarchive={async () => {}} />
            </MemoryRouter>,
        );
        expect(container).toBeEmptyDOMElement();
    });

    it('lists each class with its count, opens its progress, and un-archives; a failure stays on the row', async () => {
        const onUnarchive = vi.fn(async (id: string) => {
            if (id === 'b') throw new Error('no network');
        });
        render(
            <MemoryRouter>
                <ArchivedClasses
                    items={[
                        { id: 'a', name: '9A 2026', archivedAt: '2026-12-12T00:00:00Z' },
                        { id: 'b', name: '9B 2026', archivedAt: '2026-12-12T00:00:00Z' },
                    ]}
                    studentCounts={new Map([['a', 24]])}
                    onUnarchive={onUnarchive}
                />
            </MemoryRouter>,
        );
        expect(screen.getByText('Archived classes (2)')).toBeInTheDocument();
        expect(screen.getByText(/24 students/)).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Open progress: 9A 2026' })).toHaveAttribute('href', '/classes/a/progress');
        fireEvent.click(screen.getByRole('button', { name: 'Un-archive class 9A 2026' }));
        await waitFor(() => expect(onUnarchive).toHaveBeenCalledWith('a'));
        fireEvent.click(screen.getByRole('button', { name: 'Un-archive class 9B 2026' }));
        expect(await screen.findByRole('alert')).toHaveTextContent('no network');
    });
});

describe('joining a closed class (A-5)', () => {
    it('both classifiers name it, with copy that is not the wire string', () => {
        const wire = AUTH_CONTRACT.joinClassErrors.classClosed;
        expect(classifyJoinError(wire)).toBe('class_closed');
        expect(classifyRedeemError(wire)).toBe('class_closed');
        expect(JOIN_ERROR_COPY.class_closed).not.toBe(wire);
        expect(REDEEM_ERROR_COPY.class_closed).not.toBe(wire);
    });
});

describe('fetchClassMeta (the pre-sign-in lookup)', () => {
    const reply = (body: unknown, status = 200) =>
        vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response(JSON.stringify(body), { status }));

    it('reads closed: true as a closed class, and anything else as a name', async () => {
        reply({ api_version: 1, class_name: '9A 2026', closed: true });
        expect(await fetchClassMeta('QX7M2P')).toEqual({ kind: 'closed', name: '9A 2026' });
        reply({ api_version: 1, class_name: '9A 2027' });
        expect(await fetchClassMeta('QX7M2P')).toEqual({ kind: 'name', name: '9A 2027' });
        reply({ error: 'Not available' }, 404);
        expect(await fetchClassMeta('QX7M2P')).toEqual({ kind: 'none' });
    });
});
