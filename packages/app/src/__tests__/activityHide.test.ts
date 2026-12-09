// =============================================================================
// activityHide.test.ts — hiding an activity (0117, E-2): the RPC call and the
// words a teacher reads for each of its refusals.
// =============================================================================

import { describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('../lib/db', () => ({ rpc: h.rpc }));
vi.mock('../lib/supabase', () => ({ supabase: {} }));

import { hideErrorWords, setActivityHidden } from '../lib/activityHide';

describe('setActivityHidden', () => {
    it('calls set_activity_hidden, and turns its refusal names into words', async () => {
        h.rpc.mockResolvedValueOnce({ data: { status: 'archived' }, error: null });
        await setActivityHidden('a1', true);
        expect(h.rpc).toHaveBeenCalledWith('set_activity_hidden', { p_activity_id: 'a1', p_hidden: true });
        h.rpc.mockResolvedValueOnce({ data: null, error: { message: 'not_published' } });
        await expect(setActivityHidden('a1', true)).rejects.toThrow('Only a published activity can be hidden.');
    });

    it('names every refusal, and passes anything else through', () => {
        expect(hideErrorWords('not_hidden')).toBe('This activity isn’t hidden.');
        expect(hideErrorWords('not_your_activity')).toBe('This activity isn’t yours to change.');
        expect(hideErrorWords('Failed to fetch')).toBe('Failed to fetch');
    });
});
