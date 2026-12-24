import React from 'react';
import { useTranslation } from 'react-i18next';
import { useAgentRequests } from '../hooks/useAgentRequests';
import AgentRequestStatsPanel from './agent-requests/AgentRequestStatsPanel';
import AgentRequestFilters from './agent-requests/AgentRequestFilters';
import AgentRequestTable from './agent-requests/AgentRequestTable';
import AgentRequestDetailModal from './agent-requests/AgentRequestDetailModal';

const AgentRequestManager: React.FC = () => {
  const { t } = useTranslation(['admin']);
  const r = useAgentRequests();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('agentConnections.title')}</h1>
          <p className="text-gray-500 mt-1">{t('agentConnections.subtitle')}</p>
        </div>
      </div>

      {/* Success/Error Messages */}
      {r.successMessage && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
          {r.successMessage}
        </div>
      )}
      {r.error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {r.error}
        </div>
      )}

      <AgentRequestStatsPanel stats={r.stats} />
      <AgentRequestFilters searchQuery={r.searchQuery} setSearchQuery={r.setSearchQuery} filterStatus={r.filterStatus} setFilterStatus={r.setFilterStatus} />
      <AgentRequestTable
        isLoading={r.isLoading}
        filteredRequests={r.filteredRequests}
        openDetailModal={r.openDetailModal}
        currentPage={r.currentPage}
        setCurrentPage={r.setCurrentPage}
        totalPages={r.totalPages}
      />

      {r.isDetailModalOpen && r.selectedRequest && (
        <AgentRequestDetailModal
          selectedRequest={r.selectedRequest}
          selectedOutcome={r.selectedOutcome}
          setSelectedOutcome={r.setSelectedOutcome}
          adminNotes={r.adminNotes}
          setAdminNotes={r.setAdminNotes}
          onClose={() => r.setIsDetailModalOpen(false)}
          updateRequest={r.updateRequest}
        />
      )}
    </div>
  );
};

export default AgentRequestManager;
