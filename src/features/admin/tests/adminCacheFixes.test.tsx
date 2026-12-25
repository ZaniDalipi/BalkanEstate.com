/**
 * Two cache fixes from the B8h open items: deleting a discount code takes
 * its row out of the cached list at once (and puts it back on failure), and
 * claiming super admin refreshes the cached admin user lists.
 */
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { userKeys } from '@/src/shared/query/queryKeys';

const m = vi.hoisted(() => ({ deleteDiscountCode: vi.fn(), claimSuperAdmin: vi.fn(), dispatch: vi.fn() }));
vi.mock('@/src/features/admin/data/discountCodeApi', async (orig) => ({
  ...(await orig<typeof import('@/src/features/admin/data/discountCodeApi')>()),
  deleteDiscountCode: m.deleteDiscountCode,
}));
vi.mock('@/src/features/admin/data/superAdminApi', () => ({ getSuperAdminStatus: vi.fn(), claimSuperAdmin: m.claimSuperAdmin }));
vi.mock('@/src/app/providers/AppContext', () => ({ useAppContext: () => ({ dispatch: m.dispatch }) }));

import { useDeleteDiscountCode } from '@/src/features/admin/presentation/hooks/admin-data/useDiscountCodeAdmin';
import { adminDataKeys } from '@/src/features/admin/presentation/hooks/admin-data/adminDataKeys';
import { useSuperAdminClaim } from '@/src/features/admin/presentation/hooks/useSuperAdminClaim';

const setup = () => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity }, mutations: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
  return { qc, wrapper };
};
const list = { discountCodes: [{ id: 'a', code: 'A' }, { id: 'b', code: 'B' }] };

describe('admin cache fixes', () => {
  it('a deleted discount code leaves the cached list at once', async () => {
    const { qc, wrapper } = setup();
    qc.setQueryData(adminDataKeys.discountCodes(), list);
    let finish!: () => void;
    m.deleteDiscountCode.mockReturnValueOnce(new Promise<void>(res => { finish = res; }));
    const { result } = renderHook(() => useDeleteDiscountCode(), { wrapper });
    act(() => result.current.mutate('a'));
    await waitFor(() => expect(qc.getQueryData(adminDataKeys.discountCodes())).toEqual({ discountCodes: [{ id: 'b', code: 'B' }] }));
    await act(async () => { finish(); });
    expect(m.deleteDiscountCode).toHaveBeenCalledWith('a');
  });

  it('a failed delete puts the row back', async () => {
    const { qc, wrapper } = setup();
    qc.setQueryData(adminDataKeys.discountCodes(), list);
    m.deleteDiscountCode.mockRejectedValueOnce(new Error('x'));
    const { result } = renderHook(() => useDeleteDiscountCode(), { wrapper });
    await act(async () => { result.current.mutate('a'); });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(qc.getQueryData(adminDataKeys.discountCodes())).toEqual(list);
  });

  it('claiming super admin marks the cached admin user lists stale', async () => {
    const { qc, wrapper } = setup();
    const key = userKeys.adminList({ page: 1, limit: 20, role: undefined, search: '' });
    qc.setQueryData(key, { users: [] });
    m.claimSuperAdmin.mockResolvedValueOnce({});
    const { result } = renderHook(() => useSuperAdminClaim(false), { wrapper });
    await act(async () => { await result.current.claim.mutateAsync(); });
    expect(qc.getQueryState(key)?.isInvalidated).toBe(true);
    expect(m.dispatch).toHaveBeenCalledWith({ type: 'UPDATE_USER', payload: { role: 'super_admin' } });
  });
});
