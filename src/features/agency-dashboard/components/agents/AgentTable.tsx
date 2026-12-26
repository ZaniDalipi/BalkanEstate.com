import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { DashboardAgent } from '../../types';
import AgentRow, { SkeletonRow } from './AgentRow';

interface AgentTableProps {
  agents: DashboardAgent[];
  isLoading: boolean;
  onSelectAgent?: (agent: DashboardAgent) => void;
  selectedAgentId?: string;
  onRemove?: (agent: DashboardAgent) => void;
  removingId?: string;
}

const AgentTable: React.FC<AgentTableProps> = ({
  agents,
  isLoading,
  onSelectAgent,
  selectedAgentId,
  onRemove,
  removingId,
}) => {
  const { t } = useTranslation(['agencyDashboard']);

  if (!isLoading && agents.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-10 text-center">
        <SoftIcon name="users" className="w-16 h-16 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-1">
          {t('agencyDashboard:agents.emptyTitle', 'No agents yet')}
        </h3>
        <p className="text-gray-500 text-sm">
          {t('agencyDashboard:agents.emptyDescription', 'Invite agents using the invitation panel to grow your team.')}
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-100">
        <h3 className="text-base font-semibold text-gray-900">
          {t('agencyDashboard:agents.tableTitle', 'Team Members')}
          {!isLoading && (
            <span className="ml-2 text-sm text-gray-400 font-normal">({agents.length})</span>
          )}
        </h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
              <th className="px-4 py-3 text-left font-semibold">{t('agencyDashboard:agents.name', 'Agent')}</th>
              <th className="px-4 py-3 text-center font-semibold hidden sm:table-cell">{t('agencyDashboard:agents.listings', 'Listings')}</th>
              <th className="px-4 py-3 text-center font-semibold hidden md:table-cell">{t('agencyDashboard:agents.inquiries', 'Inquiries')}</th>
              <th className="px-4 py-3 text-center font-semibold hidden 2xl:table-cell">{t('agencyDashboard:agents.couponCode', 'Code Used')}</th>
              <th className="px-4 py-3 text-center font-semibold hidden 2xl:table-cell">{t('agencyDashboard:agents.responseTime', 'Avg Response')}</th>
              <th className="px-4 py-3 text-center font-semibold hidden lg:table-cell">{t('agencyDashboard:agents.joined', 'Joined')}</th>
              <th className="px-4 py-3 text-center font-semibold">{t('agencyDashboard:agents.status', 'Status')}</th>
              <th className="px-2 py-3"><span className="sr-only">{t('agencyDashboard:agents.remove', 'Remove')}</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading ? (
              Array.from({ length: 4 }).map((_, i) => <SkeletonRow key={i} />)
            ) : (
              agents.map((agent) => (
                <AgentRow
                  key={agent.userId}
                  agent={agent}
                  isSelected={selectedAgentId === agent.userId}
                  isRemoving={removingId === agent.userId}
                  onSelect={() => onSelectAgent?.(agent)}
                  onRemove={onRemove && (() => onRemove(agent))}
                />
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AgentTable;
