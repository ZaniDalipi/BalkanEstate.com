import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { getAgentRequestPage, getAgentRequestStats, updateAgentRequest } from '../../data/agentRequestAdminApi';
import { useLatestRef } from '@/src/shared/hooks/useLatestRef';
import type { AgentRequest, AgentRequestStats } from '../../domain/agentRequest';
import { matchesAgentRequestSearch } from '../../domain/agentRequestDisplay';

/** The admin's agent requests: a page of them with the counts, the filters, and the open request. */
export function useAgentRequests() {
  const { t } = useTranslation(['admin']);
  const [requests, setRequests] = useState<AgentRequest[]>([]);
  const [stats, setStats] = useState<AgentRequestStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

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
  const [totalPages, setTotalPages] = useState(1);

  const fetchRequests = async () => {
    try {
      setIsLoading(true);

      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: '20',
        ...(filterStatus !== 'all' && { status: filterStatus }),
      });

      const data = await getAgentRequestPage(params);
      setRequests(data.agentRequests || []);
      setTotalPages(data.pagination?.pages || 1);
    } catch {
      setError(t('admin:ui.agentRequestManager.failedToLoadAgentRequests', 'Failed to load agent requests'));
    } finally {
      setIsLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const data = await getAgentRequestStats();
      setStats(data.stats);
    } catch {
      // Error removed
    }
  };

  const load = useLatestRef(() => {
    fetchRequests();
    fetchStats();
  });
  useEffect(() => {
    load.current();
  }, [currentPage, filterStatus, load]);

  const updateRequest = async (requestId: string, updates: { status?: string; outcome?: string; notes?: string }) => {
    try {
      await updateAgentRequest(requestId, updates);

      setSuccessMessage(t('notifications.updated'));
      setTimeout(() => setSuccessMessage(null), 3000);
      fetchRequests();
      fetchStats();
      setIsDetailModalOpen(false);
    } catch {
      setError(t('errors.updateFailed'));
      // Error removed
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
