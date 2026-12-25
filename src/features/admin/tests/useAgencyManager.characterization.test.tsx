/**
 * Characterization of useAgencyManager before its split: the page request,
 * the view and edit windows, the edit form, and what save, delete and the
 * subscription switches send, confirm and report.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Agency } from '@/src/shared/types/models';

const m = vi.hoisted(() => ({
  getAdminAgencyPage: vi.fn(), updateAdminAgency: vi.fn(), deleteAdminAgency: vi.fn(),
  activateAgencySubscription: vi.fn(), deactivateAgencySubscription: vi.fn(), confirm: vi.fn(),
}));
vi.mock('@/src/features/admin/data/agencyAdminApi', () => ({
  getAdminAgencyPage: m.getAdminAgencyPage, updateAdminAgency: m.updateAdminAgency, deleteAdminAgency: m.deleteAdminAgency,
}));
vi.mock('@/src/features/admin/data/agencySubscriptionAdminApi', () => ({
  activateAgencySubscription: m.activateAgencySubscription, deactivateAgencySubscription: m.deactivateAgencySubscription,
}));
vi.mock('@/src/shared/hooks/useConfirmation', () => ({ useConfirmation: () => ({ confirm: m.confirm }) }));

import { useAgencyManager } from '@/src/features/admin/presentation/hooks/useAgencyManager';

const adriatic = {
  _id: 'a1', name: 'Adriatic', description: 'Coast', website: 'https://a.example.test', phone: '1', email: 'a@example.test',
  address: 'Main 1', city: 'Budva', country: 'Montenegro', zipCode: '85310', lat: 42.2, lng: 18.8, facebookUrl: 'f',
  instagramUrl: 'i', linkedinUrl: 'l', twitterUrl: 't', yearsInBusiness: 12, specialties: ['villas', ''], certifications: ['', 'RICS'],
  isFeatured: true, featuredStartDate: '2026-01-01T00:00:00Z', featuredEndDate: '2026-12-31T00:00:00Z', adRotationOrder: 2,
  businessHours: { monday: '9-17', sunday: 'closed' },
} as unknown as Agency;
const bare = { _id: 'a2', name: 'Bare' } as unknown as Agency;
const submit = { preventDefault: vi.fn() } as unknown as React.FormEvent;

const setup = async () => {
  // The list is a query: each test gets its own cache, without retries.
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const r = renderHook(() => useAgencyManager(), { wrapper });
  await waitFor(() => expect(r.result.current.isLoading).toBe(false));
  return r;
};

describe('useAgencyManager (characterization)', () => {
  beforeEach(() => {
    Object.values(m).forEach(f => f.mockReset());
    m.getAdminAgencyPage.mockResolvedValue({ agencies: [adriatic, bare], pagination: { totalPages: 2, totalItems: 21 } });
    m.confirm.mockResolvedValue(true);
  });
  afterEach(() => vi.useRealTimers());

  it('loads pages of 20', async () => {
    const { result } = await setup();
    expect((m.getAdminAgencyPage.mock.calls[0][0] as URLSearchParams).toString()).toBe('page=1&limit=20');
    expect([result.current.agencies.length, result.current.totalPages, result.current.totalAgencies]).toEqual([2, 2, 21]);
    act(() => result.current.setCurrentPage(2));
    await waitFor(() => expect((m.getAdminAgencyPage.mock.calls.at(-1)![0] as URLSearchParams).toString()).toBe('page=2&limit=20'));
  });

  it('an empty answer and a failed load', async () => {
    m.getAdminAgencyPage.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('x'));
    const { result } = await setup();
    expect([result.current.agencies, result.current.totalPages, result.current.totalAgencies]).toEqual([[], 1, 0]);
    act(() => result.current.setCurrentPage(2));
    await waitFor(() => expect(result.current.error).toBe('Failed to load agencies'));
  });

  it('view and edit open their windows; edit fills the form', async () => {
    const { result } = await setup();
    expect(result.current.editForm).toMatchObject({ name: '', lat: 0, specialties: [], businessHours: { monday: '' } });
    act(() => result.current.handleViewAgency(bare));
    expect([result.current.isViewModalOpen, result.current.viewingAgency]).toEqual([true, bare]);
    act(() => result.current.handleEditAgency(adriatic));
    expect(result.current.editForm).toEqual({
      name: 'Adriatic', description: 'Coast', website: 'https://a.example.test', phone: '1', email: 'a@example.test', address: 'Main 1',
      city: 'Budva', country: 'Montenegro', zipCode: '85310', lat: 42.2, lng: 18.8, facebookUrl: 'f', instagramUrl: 'i', linkedinUrl: 'l',
      twitterUrl: 't', yearsInBusiness: 12, specialties: ['villas', ''], certifications: ['', 'RICS'], isFeatured: true,
      featuredStartDate: '2026-01-01', featuredEndDate: '2026-12-31', adRotationOrder: 2,
      businessHours: { monday: '9-17', tuesday: '', wednesday: '', thursday: '', friday: '', saturday: '', sunday: 'closed' },
    });
    act(() => result.current.handleEditAgency(bare));
    expect(result.current.editForm).toMatchObject({ name: 'Bare', description: '', lat: 0, featuredStartDate: '', isFeatured: false });
    expect([result.current.isEditModalOpen, result.current.editingAgency]).toEqual([true, bare]);
  });

  it('save drops empty specialties and certifications, reloads, closes and announces', async () => {
    m.updateAdminAgency.mockRejectedValueOnce(new Error('x')).mockResolvedValueOnce({});
    const { result } = await setup();
    await act(() => result.current.handleUpdateAgency(submit));
    expect(m.updateAdminAgency).not.toHaveBeenCalled();
    act(() => result.current.handleEditAgency(adriatic));
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await act(() => result.current.handleUpdateAgency(submit));
    expect(result.current.error).toBe('Failed to update agency');
    act(() => { vi.advanceTimersByTime(5000); });
    expect(result.current.error).toBeNull();
    await act(() => result.current.handleUpdateAgency(submit));
    expect(m.updateAdminAgency.mock.calls[1][0]).toBe('a1');
    expect(m.updateAdminAgency.mock.calls[1][1]).toMatchObject({ specialties: ['villas'], certifications: ['RICS'], name: 'Adriatic' });
    expect(m.getAdminAgencyPage).toHaveBeenCalledTimes(2);
    expect([result.current.isEditModalOpen, result.current.editingAgency, result.current.successMessage])
      .toEqual([false, null, 'Agency updated successfully']);
    act(() => { vi.advanceTimersByTime(3000); });
    expect(result.current.successMessage).toBeNull();
  });

  it('delete asks first, then reloads and announces', async () => {
    m.confirm.mockResolvedValueOnce(false);
    m.deleteAdminAgency.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('x'));
    const { result } = await setup();
    await act(() => result.current.handleDeleteAgency('a2', 'Bare'));
    expect(m.deleteAdminAgency).not.toHaveBeenCalled();
    expect(m.confirm).toHaveBeenLastCalledWith({
      title: 'admin:agencies.deleteTitle', message: 'admin:agencies.deleteConfirm', confirmLabel: 'admin:common.delete',
      cancelLabel: 'admin:common.cancel', type: 'danger',
    });
    await act(() => result.current.handleDeleteAgency('a2', 'Bare'));
    expect(m.deleteAdminAgency).toHaveBeenCalledWith('a2');
    expect([m.getAdminAgencyPage.mock.calls.length, result.current.successMessage]).toEqual([2, 'Agency deleted successfully']);
    await act(() => result.current.handleDeleteAgency('a2', 'Bare'));
    expect(result.current.error).toBe('Failed to delete agency');
  });

  it('activating and deactivating a subscription confirm, mark the row busy, reload and report', async () => {
    m.confirm.mockResolvedValueOnce(false);
    let finish!: (v: unknown) => void;
    m.activateAgencySubscription.mockReturnValueOnce(new Promise(res => { finish = res; })).mockRejectedValueOnce(new Error('x'));
    m.deactivateAgencySubscription.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('x'));
    const { result } = await setup();
    await act(() => result.current.handleActivateSubscription('a1', 'Adriatic'));
    expect(m.activateAgencySubscription).not.toHaveBeenCalled();
    expect(m.confirm).toHaveBeenLastCalledWith({
      title: 'admin:agencies.activateConfirmTitle', message: 'admin:agencies.activateConfirmMessage',
      confirmLabel: 'admin:agencies.activateSubscription', cancelLabel: 'admin:common.cancel', type: 'info',
    });
    let pending!: Promise<void>;
    await act(async () => { pending = result.current.handleActivateSubscription('a1', 'Adriatic'); });
    expect(result.current.subscriptionLoading).toBe('a1');
    expect(m.activateAgencySubscription).toHaveBeenCalledWith('a1', { durationDays: 365 });
    await act(async () => { finish({}); await pending; });
    expect([result.current.subscriptionLoading, result.current.successMessage]).toEqual([null, 'admin:agencies.subscriptionActivated']);
    await act(() => result.current.handleActivateSubscription('a1', 'Adriatic'));
    expect(result.current.error).toBe('admin:agencies.subscriptionActivateError');
    await act(() => result.current.handleDeactivateSubscription('a2', 'Bare'));
    expect(m.confirm).toHaveBeenLastCalledWith({
      title: 'admin:agencies.deactivateConfirmTitle', message: 'admin:agencies.deactivateConfirmMessage',
      confirmLabel: 'admin:agencies.deactivateSubscription', cancelLabel: 'admin:common.cancel', type: 'danger',
    });
    expect(m.deactivateAgencySubscription).toHaveBeenCalledWith('a2', { immediate: true });
    expect(result.current.successMessage).toBe('admin:agencies.subscriptionDeactivated');
    await act(() => result.current.handleDeactivateSubscription('a2', 'Bare'));
    expect([result.current.error, result.current.subscriptionLoading]).toEqual(['admin:agencies.subscriptionDeactivateError', null]);
    expect(m.getAdminAgencyPage).toHaveBeenCalledTimes(3);
  });

  it('formats dates', async () => {
    const { result } = await setup();
    expect(result.current.formatDate('2026-03-04T12:00:00')).toBe(
      new Date('2026-03-04T12:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }),
    );
  });
});
