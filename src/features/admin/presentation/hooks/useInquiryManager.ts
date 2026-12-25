import { useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { useConfirmation } from '@/src/shared/hooks/useConfirmation';
import { getInquiryPage, getInquiryStats, updateInquiry, deleteInquiry, setInquiriesStatus } from '../../data/inquiryAdminApi';
import { adminKeys } from '../../data/adminKeys';
import type { Inquiry } from '../../domain/adminInquiry';
import { inquiryPageParams, inquiryStatusBadge, inquiryTypeBadge } from '../../domain/inquiryLabels';
import { formatAdminDateTime } from '../../domain/adminPropertyList';
import { useFlashMessages } from './useFlashMessages';
export type { Inquiry, InquiryStats } from '../../domain/adminInquiry';

const NO_INQUIRIES: Inquiry[] = [];

/**
 * The admin inquiry inbox: a page of inquiries for the filters and the
 * inbox counts (queries), the detail window with notes, status changes,
 * delete and bulk status, each reloading what it changed.
 */
export function useInquiryManager() {
  const { confirm } = useConfirmation();
  const queryClient = useQueryClient();
  const { error: flashMessage, successMessage, flashError, flashSuccess } = useFlashMessages();

  // Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  // Detail modal
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedInquiry, setSelectedInquiry] = useState<Inquiry | null>(null);
  const [adminNotes, setAdminNotes] = useState('');

  // Bulk selection
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const filters = { type: filterType, status: filterStatus, search: searchQuery };
  const list = useQuery({
    queryKey: adminKeys.inquiriesList({ page: currentPage, limit: 20, ...filters }),
    queryFn: () => getInquiryPage(inquiryPageParams(currentPage, filters)),
    placeholderData: keepPreviousData,
  });
  // The counts are optional: a failed load leaves the last ones shown.
  const statsQuery = useQuery({ queryKey: adminKeys.inquiryStats(), queryFn: getInquiryStats });

  const inquiries = list.data?.inquiries || NO_INQUIRIES;
  // As before: loading while any load of the page runs, and a failed load says so.
  const isLoading = list.isFetching;
  const error = flashMessage ?? (list.isError ? 'Failed to load inquiries' : null);

  /** Reloads the page, and the counts too unless only the page changed. */
  const reload = (withStats = true) =>
    queryClient.invalidateQueries({ queryKey: withStats ? adminKeys.inquiries() : adminKeys.inquiryLists() });

  const updateInquiryStatus = async (id: string, status: string) => {
    try {
      await updateInquiry(id, { status });
      await reload();
      flashSuccess(`Inquiry marked as ${status}`);
    } catch {
      flashError('Failed to update inquiry');
    }
  };

  const handleViewInquiry = (inquiry: Inquiry) => {
    setSelectedInquiry(inquiry);
    setAdminNotes(inquiry.adminNotes || '');
    setIsDetailModalOpen(true);

    if (inquiry.status === 'new') {
      updateInquiryStatus(inquiry._id, 'read');
    }
  };

  const saveAdminNotes = async () => {
    if (!selectedInquiry) return;

    try {
      await updateInquiry(selectedInquiry._id, { adminNotes });
      await reload(false);
      flashSuccess('Notes saved successfully');
    } catch {
      flashError('Failed to save notes');
    }
  };

  const handleDeleteInquiry = async (id: string) => {
    const confirmed = await confirm({
      title: 'Delete Inquiry',
      message: 'Are you sure you want to delete this inquiry? This action cannot be undone.',
      confirmLabel: 'Delete',
      cancelLabel: 'Cancel',
      type: 'danger',
    });
    if (!confirmed) return;

    try {
      await deleteInquiry(id);
      await reload();
      setIsDetailModalOpen(false);
      flashSuccess('Inquiry deleted successfully');
    } catch {
      flashError('Failed to delete inquiry');
    }
  };

  const handleBulkStatusUpdate = async (status: string) => {
    if (selectedIds.length === 0) return;

    try {
      const data = await setInquiriesStatus(selectedIds, status);
      await reload();
      setSelectedIds([]);
      flashSuccess(data.message);
    } catch {
      flashError('Failed to update inquiries');
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === inquiries.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(inquiries.map(i => i._id));
    }
  };

  return {
    inquiries,
    stats: statsQuery.data ?? null,
    isLoading,
    error,
    successMessage,
    searchQuery,
    setSearchQuery,
    filterType,
    setFilterType,
    filterStatus,
    setFilterStatus,
    isDetailModalOpen,
    setIsDetailModalOpen,
    selectedInquiry,
    adminNotes,
    setAdminNotes,
    selectedIds,
    setSelectedIds,
    currentPage,
    setCurrentPage,
    totalPages: list.data?.pagination?.totalPages || 1,
    totalInquiries: list.data?.pagination?.totalItems || 0,
    handleViewInquiry,
    updateInquiryStatus,
    saveAdminNotes,
    handleDeleteInquiry,
    handleBulkStatusUpdate,
    formatDate: formatAdminDateTime,
    getStatusBadgeColor: inquiryStatusBadge,
    getTypeBadgeColor: inquiryTypeBadge,
    toggleSelectAll,
  };
}
