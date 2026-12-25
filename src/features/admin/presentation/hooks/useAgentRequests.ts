import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { getAgentRequestPage, getAgentRequestStats, updateAgentRequest } from '../../data/agentRequestAdminApi';
import { adminKeys } from '../../data/adminKeys';
import type { AgentRequest } from '../../domain/agentRequest';
import { matchesAgentRequestSearch } from '../../domain/agentRequestDisplay';
import { useFlashMessages } from './useFlashMessages';

const NO_REQUESTS: AgentRequest[] = [];
const PAGE_SIZE = 20;

/** The admin's agent requests: a page of them (query) with the counts (query), the filters, and the open request. */
export function useAgentRequests() {
  const { t } = useTranslation(['admin']);
  const queryClient = useQueryClient();
  const [updateError, setUpdateError] = useState<string | null>(null);
  const { successMessage, flashSuccess } = useFlashMessages();

  // Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  // Detail modal
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<AgentRequest | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [selectedOutcome, setSelectedOutcome] = useState<string>('pending');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const list = useQuery({
    queryKey: adminKeys.agentRequestsList({ page: currentPage, limit: PAGE_SIZE, status: filterStatus }),
    queryFn: () => getAgentRequestPage(new URLSearchParams({
      page: currentPage.toString(),
      limit: String(PAGE_SIZE),
      ...(filterStatus !== 'all' && { status: filterStatus }),
    })),
    placeholderData: keepPreviousData,
  });
  // The counts do not depend on the page or the filter: loaded once, and again after a change.
  const statsQuery = useQuery({
    queryKey: [...adminKeys.agentRequests(), 'stats'] as const,
    queryFn: getAgentRequestStats,
  });
  const requests = list.data?.agentRequests || NO_REQUESTS;
  const totalPages = list.data?.pagination?.pages || 1;
  const stats = statsQuery.data?.stats ?? null;
  // As before: loading while any load of the list runs.
  const isLoading = list.isFetching;
  const error = updateError
    ?? (list.isError ? t('admin:ui.agentRequestManager.failedToLoadAgentRequests', 'Failed to load agent requests') : null);

  const updateRequest = async (requestId: string, updates: { status?: string; outcome?: string; notes?: string }) => {
    try {
      await updateAgentRequest(requestId, updates);

      flashSuccess(t('notifications.updated'));
      void queryClient.invalidateQueries({ queryKey: adminKeys.agentRequests() });
      setIsDetailModalOpen(false);
    } catch {
      setUpdateError(t('errors.updateFailed'));
    }
  };

  const openDetailModal = (request: AgentRequest) => {
    setSelectedRequest(request);
    setAdminNotes(request.notes || '');
    setSelectedOutcome(request.outcome || 'pending');
    setIsDetailModalOpen(true);
  };

  const filteredRequests = requests.filter((request) => matchesAgentRequestSearch(request, searchQuery));

  return {
    stats, isLoading, error, successMessage,
    searchQuery, setSearchQuery, filterStatus, setFilterStatus,
    isDetailModalOpen, setIsDetailModalOpen, selectedRequest, adminNotes, setAdminNotes, selectedOutcome, setSelectedOutcome,
    currentPage, setCurrentPage, totalPages,
    filteredRequests, updateRequest, openDetailModal,
  };
}
