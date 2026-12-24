import React from 'react';
import { useTranslation } from 'react-i18next';
import { MagnifyingGlassIcon } from '@/src/shared/icons';

/** The search box and the status filter. */
const AgentRequestFilters: React.FC<{
  searchQuery: string;
  setSearchQuery: (value: string) => void;
  filterStatus: string;
  setFilterStatus: (value: string) => void;
}> = ({ searchQuery, setSearchQuery, filterStatus, setFilterStatus }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="bg-white rounded-xl p-4 shadow-sm border">
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder={t('agentConnections.searchPlaceholder')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        >
          <option value="all">{t('agentConnections.allStatus')}</option>
          <option value="pending">{t('filters.pending')}</option>
          <option value="assigned">{t('agentConnections.assigned')}</option>
          <option value="contacted">{t('agentConnections.contacted')}</option>
          <option value="completed">{t('agentConnections.completed')}</option>
          <option value="cancelled">{t('agentConnections.cancelled')}</option>
        </select>
      </div>
    </div>
  );
};

export default AgentRequestFilters;
