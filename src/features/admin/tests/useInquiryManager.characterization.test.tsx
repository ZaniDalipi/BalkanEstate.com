/**
 * Characterization of useInquiryManager before its loads became queries: the
 * page request with its filters, the counts, opening an inquiry (marks a new
 * one read), notes, delete, bulk status, the messages and their timers, the
 * selection and the labels.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Inquiry } from '@/src/features/admin/domain/adminInquiry';

const m = vi.hoisted(() => ({
  getInquiryPage: vi.fn(), getInquiryStats: vi.fn(), updateInquiry: vi.fn(), deleteInquiry: vi.fn(),
  setInquiriesStatus: vi.fn(), confirm: vi.fn(),
}));
vi.mock('@/src/features/admin/data/inquiryAdminApi', () => ({
  getInquiryPage: m.getInquiryPage, getInquiryStats: m.getInquiryStats, updateInquiry: m.updateInquiry,
  deleteInquiry: m.deleteInquiry, setInquiriesStatus: m.setInquiriesStatus,
}));
vi.mock('@/src/shared/hooks/useConfirmation', () => ({ useConfirmation: () => ({ confirm: m.confirm }) }));

import { useInquiryManager } from '@/src/features/admin/presentation/hooks/useInquiryManager';

const fresh = { _id: 'i1', status: 'new', adminNotes: 'Call back' } as unknown as Inquiry;
const read = { _id: 'i2', status: 'read' } as unknown as Inquiry;
const stats = { overview: { totalInquiries: 2 } };
const params = () => String(m.getInquiryPage.mock.calls.at(-1)![0]);

// In case the hook reads a query cache: each test its own, without retries.
const setup = async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const r = renderHook(() => useInquiryManager(), { wrapper });
  await waitFor(() => expect(r.result.current.isLoading).toBe(false));
  await waitFor(() => expect(r.result.current.stats).toEqual(stats));
  return r;
};

describe('useInquiryManager (characterization)', () => {
  beforeEach(() => {
    Object.values(m).forEach(f => f.mockReset());
    m.getInquiryPage.mockResolvedValue({ inquiries: [fresh, read], pagination: { totalPages: 2, totalItems: 22 } });
    m.getInquiryStats.mockResolvedValue(stats);
    m.updateInquiry.mockResolvedValue({});
    m.deleteInquiry.mockResolvedValue({});
    m.setInquiriesStatus.mockResolvedValue({ message: '2 inquiries updated' });
    m.confirm.mockResolvedValue(true);
  });
  afterEach(() => vi.useRealTimers());

  it('loads page 1 of 20 with the counts, and each filter into the request', async () => {
    const { result } = await setup();
    expect(params()).toBe('page=1&limit=20');
    expect([result.current.inquiries, result.current.totalPages, result.current.totalInquiries]).toEqual([[fresh, read], 2, 22]);
    act(() => { result.current.setFilterType('agent'); result.current.setFilterStatus('new'); result.current.setSearchQuery('ana'); result.current.setCurrentPage(2); });
    await waitFor(() => expect(params()).toBe('page=2&limit=20&type=agent&status=new&search=ana'));
  });

  it('an empty answer, a failed load, and failed counts', async () => {
    m.getInquiryPage.mockResolvedValueOnce({});
    m.getInquiryStats.mockResolvedValueOnce(stats).mockRejectedValue(new Error('x'));
    const { result } = await setup();
    expect([result.current.inquiries, result.current.totalPages, result.current.totalInquiries]).toEqual([[], 1, 0]);
    m.getInquiryPage.mockRejectedValueOnce(new Error('x'));
    act(() => result.current.setCurrentPage(2));
    await waitFor(() => expect(result.current.error).toBe('Failed to load inquiries'));
    expect(result.current.stats).toEqual(stats);
  });

  it('opening a new inquiry marks it read, reloads, and announces for 3 s', async () => {
    const { result } = await setup();
    const pages = m.getInquiryPage.mock.calls.length;
    const counts = m.getInquiryStats.mock.calls.length;
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await act(async () => { result.current.handleViewInquiry(fresh); });
    expect([result.current.isDetailModalOpen, result.current.selectedInquiry, result.current.adminNotes]).toEqual([true, fresh, 'Call back']);
    await act(async () => { await vi.advanceTimersByTimeAsync(0); });
    expect(m.updateInquiry).toHaveBeenCalledWith('i1', { status: 'read' });
    expect(result.current.successMessage).toBe('Inquiry marked as read');
    expect(m.getInquiryPage.mock.calls.length).toBeGreaterThan(pages);
    expect(m.getInquiryStats.mock.calls.length).toBeGreaterThan(counts);
    act(() => { vi.advanceTimersByTime(3000); });
    expect(result.current.successMessage).toBeNull();
    act(() => result.current.handleViewInquiry(read));
    expect([m.updateInquiry.mock.calls.length, result.current.adminNotes]).toEqual([1, '']);
  });

  it('a failed status change says so for 5 s', async () => {
    m.updateInquiry.mockRejectedValueOnce(new Error('x'));
    const { result } = await setup();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    await act(() => result.current.updateInquiryStatus('i2', 'archived'));
    expect(result.current.error).toBe('Failed to update inquiry');
    act(() => { vi.advanceTimersByTime(5000); });
    expect(result.current.error).toBeNull();
  });

  it('notes: saved for the open inquiry, then the list reloads', async () => {
    m.updateInquiry.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('x'));
    const { result } = await setup();
    await act(() => result.current.saveAdminNotes());
    expect(m.updateInquiry).not.toHaveBeenCalled();
    act(() => result.current.handleViewInquiry(read));
    act(() => result.current.setAdminNotes('Sent offer'));
    const pages = m.getInquiryPage.mock.calls.length;
    await act(() => result.current.saveAdminNotes());
    expect(m.updateInquiry).toHaveBeenCalledWith('i2', { adminNotes: 'Sent offer' });
    expect(m.getInquiryPage.mock.calls.length).toBe(pages + 1);
    expect(result.current.successMessage).toBe('Notes saved successfully');
    await act(() => result.current.saveAdminNotes());
    expect(result.current.error).toBe('Failed to save notes');
  });

  it('delete asks first, then reloads, closes and announces', async () => {
    m.confirm.mockResolvedValueOnce(false);
    m.deleteInquiry.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('x'));
    const { result } = await setup();
    await act(() => result.current.handleDeleteInquiry('i2'));
    expect(m.deleteInquiry).not.toHaveBeenCalled();
    expect(m.confirm).toHaveBeenLastCalledWith({
      title: 'Delete Inquiry', message: 'Are you sure you want to delete this inquiry? This action cannot be undone.',
      confirmLabel: 'Delete', cancelLabel: 'Cancel', type: 'danger',
    });
    act(() => result.current.handleViewInquiry(read));
    await act(() => result.current.handleDeleteInquiry('i2'));
    expect(m.deleteInquiry).toHaveBeenCalledWith('i2');
    expect([result.current.isDetailModalOpen, result.current.successMessage]).toEqual([false, 'Inquiry deleted successfully']);
    await act(() => result.current.handleDeleteInquiry('i2'));
    expect(result.current.error).toBe('Failed to delete inquiry');
  });

  it('bulk status: only with a selection; clears it and shows the server message', async () => {
    m.setInquiriesStatus.mockResolvedValueOnce({ message: '2 inquiries updated' }).mockRejectedValueOnce(new Error('x'));
    const { result } = await setup();
    await act(() => result.current.handleBulkStatusUpdate('archived'));
    expect(m.setInquiriesStatus).not.toHaveBeenCalled();
    act(() => result.current.toggleSelectAll());
    expect(result.current.selectedIds).toEqual(['i1', 'i2']);
    await act(() => result.current.handleBulkStatusUpdate('archived'));
    expect(m.setInquiriesStatus).toHaveBeenCalledWith(['i1', 'i2'], 'archived');
    expect([result.current.selectedIds, result.current.successMessage]).toEqual([[], '2 inquiries updated']);
    act(() => result.current.setSelectedIds(['i1']));
    act(() => result.current.toggleSelectAll());
    expect(result.current.selectedIds).toEqual(['i1', 'i2']);
    act(() => result.current.toggleSelectAll());
    expect(result.current.selectedIds).toEqual([]);
    act(() => result.current.setSelectedIds(['i2']));
    await act(() => result.current.handleBulkStatusUpdate('read'));
    expect([result.current.error, result.current.selectedIds]).toEqual(['Failed to update inquiries', ['i2']]);
  });

  it('labels dates, statuses and types', async () => {
    const { result } = await setup();
    expect(result.current.formatDate('2026-03-04T12:30:00')).toBe(new Date('2026-03-04T12:30:00').toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    }));
    expect(['new', 'read', 'replied', 'archived', 'x'].map(result.current.getStatusBadgeColor)).toEqual([
      'bg-blue-100 text-blue-800', 'bg-yellow-100 text-yellow-800', 'bg-green-100 text-green-800', 'bg-gray-100 text-gray-800', 'bg-gray-100 text-gray-800',
    ]);
    expect(['property', 'agent', 'area_search', 'x'].map(result.current.getTypeBadgeColor)).toEqual([
      'bg-purple-100 text-purple-800', 'bg-indigo-100 text-indigo-800', 'bg-teal-100 text-teal-800', 'bg-gray-100 text-gray-800',
    ]);
  });
});
