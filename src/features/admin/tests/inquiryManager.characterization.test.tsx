/**
 * Characterization of the admin inquiry inbox before its split: loading, a
 * page with stats, a selection, messages and pages, and an empty inbox
 * (snapshots), plus what the filters, checkboxes, bulk actions, row buttons,
 * pages and detail window call.
 */
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { Inquiry, InquiryStats } from '@/src/features/admin/domain/adminInquiry';

const h = vi.hoisted(() => ({ state: {} as Record<string, unknown> }));
vi.mock('@/src/features/admin/presentation/hooks/useInquiryManager', () => ({ useInquiryManager: () => h.state }));
vi.mock('@/src/features/admin/presentation/components/InquiryManagerDetail', () => ({
  default: ({ inquiry, onClose }: { inquiry: Inquiry; onClose: () => void }) => (
    <button type="button" onClick={onClose}>{`detail ${inquiry._id}`}</button>
  ),
}));
vi.mock('@/src/shared/components/avatar/UserAvatar', () => ({
  default: ({ alt, seed }: { alt: string; seed?: string }) => <span data-testid="avatar">{`${alt}|${seed}`}</span>,
}));

import InquiryManager from '@/src/features/admin/presentation/components/InquiryManager';

const fresh = {
  _id: 'i1', type: 'area_search', status: 'new', buyerName: 'Ana', buyerEmail: 'ana@example.test', buyerPhone: '+382 1',
  recipientId: { _id: 'u1', name: 'Marko', email: 'marko@example.test', role: 'agent' }, recipientName: 'Marko',
  recipientEmail: 'marko@example.test', message: 'Hi', location: 'Budva', createdAt: '2026-01-02', priority: 'high',
} as unknown as Inquiry;
const read = {
  ...fresh, _id: 'i2', type: 'property', status: 'read', buyerPhone: undefined, recipientId: undefined, recipientName: '',
  recipientEmail: '', propertyTitle: 'Sea villa', location: undefined, priority: undefined,
} as unknown as Inquiry;
const plain = { ...read, _id: 'i3', type: '', propertyTitle: undefined } as unknown as Inquiry;
const stats: InquiryStats = {
  overview: { totalInquiries: 40, newInquiries: 4, todayInquiries: 2, weekInquiries: 9 }, byType: {}, byStatus: {}, topAgents: [],
};

const base = () => ({
  inquiries: [fresh, read, plain], stats, isLoading: false, error: null, successMessage: null, searchQuery: 'ana',
  setSearchQuery: vi.fn(), filterType: 'all', setFilterType: vi.fn(), filterStatus: 'all', setFilterStatus: vi.fn(),
  isDetailModalOpen: false, setIsDetailModalOpen: vi.fn(), selectedInquiry: null, adminNotes: '', setAdminNotes: vi.fn(),
  selectedIds: [] as string[], setSelectedIds: vi.fn(), currentPage: 1, setCurrentPage: vi.fn(), totalPages: 2,
  totalInquiries: 40, handleViewInquiry: vi.fn(), updateInquiryStatus: vi.fn(), saveAdminNotes: vi.fn(),
  handleDeleteInquiry: vi.fn(), handleBulkStatusUpdate: vi.fn(), formatDate: (d: string) => d,
  getStatusBadgeColor: (s: string) => `status-${s}`, getTypeBadgeColor: (t: string) => `type-${t}`, toggleSelectAll: vi.fn(),
});
type State = ReturnType<typeof base>;
const s = () => h.state as unknown as State;

describe('InquiryManager (characterization)', () => {
  beforeEach(() => { h.state = base(); });

  it('loading before the first page', () => {
    h.state = { ...base(), isLoading: true, inquiries: [] };
    const { container } = render(<InquiryManager />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('a page with stats, one selected, both messages and pages', () => {
    h.state = { ...base(), selectedIds: ['i2'], successMessage: 'Done', error: 'Failed once' };
    const { container } = render(<InquiryManager />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('an empty inbox with no stats, all selected state off', () => {
    h.state = { ...base(), inquiries: [], stats: null, totalPages: 1 };
    const { container } = render(<InquiryManager />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('filters, select-all and bulk actions call the hook', () => {
    h.state = { ...base(), selectedIds: ['i1', 'i2', 'i3'] };
    render(<InquiryManager />);
    fireEvent.change(screen.getByDisplayValue('ana'), { target: { value: 'bo' } });
    expect(s().setSearchQuery).toHaveBeenCalledWith('bo');
    const [type, status] = screen.getAllByRole('combobox');
    fireEvent.change(type, { target: { value: 'agent' } });
    fireEvent.change(status, { target: { value: 'replied' } });
    expect(s().setFilterType).toHaveBeenCalledWith('agent');
    expect(s().setFilterStatus).toHaveBeenCalledWith('replied');
    const boxes = screen.getAllByRole('checkbox') as HTMLInputElement[];
    expect(boxes[0].checked).toBe(true);
    fireEvent.click(boxes[0]);
    expect(s().toggleSelectAll).toHaveBeenCalledTimes(1);
    fireEvent.click(boxes[2]);
    expect(s().setSelectedIds).toHaveBeenCalledWith(['i1', 'i3']);
    fireEvent.click(screen.getByText('admin:inquiries.markRead', { exact: false }));
    fireEvent.click(screen.getByText('admin:inquiries.archive'));
    expect(s().handleBulkStatusUpdate.mock.calls).toEqual([['read'], ['archived']]);
  });

  it('a row checkbox adds its id; view and delete act on the row', () => {
    h.state = { ...base(), selectedIds: ['i1'] };
    render(<InquiryManager />);
    fireEvent.click(screen.getAllByRole('checkbox')[2]);
    expect(s().setSelectedIds).toHaveBeenCalledWith(['i1', 'i2']);
    fireEvent.click(screen.getAllByTitle('admin:ui.inquiryManager.viewDetails')[1]);
    expect(s().handleViewInquiry).toHaveBeenCalledWith(read);
    fireEvent.click(screen.getAllByTitle('admin:ui.inquiryManager.delete')[2]);
    expect(s().handleDeleteInquiry).toHaveBeenCalledWith('i3');
  });

  it('pages step within bounds; the detail window opens and closes', () => {
    h.state = { ...base(), isDetailModalOpen: true, selectedInquiry: read, currentPage: 2, totalPages: 3 };
    render(<InquiryManager />);
    fireEvent.click(screen.getByText('common:previous'));
    fireEvent.click(screen.getByText('common:next'));
    const [prev, next] = s().setCurrentPage.mock.calls.map(c => c[0] as (p: number) => number);
    expect([prev(1), prev(2), next(2), next(3)]).toEqual([1, 1, 3, 3]);
    fireEvent.click(screen.getByText('detail i2'));
    expect(s().setIsDetailModalOpen).toHaveBeenCalledWith(false);
  });
});
