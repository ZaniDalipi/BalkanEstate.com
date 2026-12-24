import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Agency } from '@/src/shared/types/models';

/** The agency window: its agents and when it was created and last changed. */
const AgencyAgentsSection: React.FC<{ viewingAgency: Agency; formatDate: (dateString: string) => string }> = ({ viewingAgency, formatDate }) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <>
      {/* Agents List */}
      <div className="border-t pt-4">
        <h5 className="font-semibold text-gray-900 mb-3">{t('admin:agencyManager.agents')} ({viewingAgency.totalAgents})</h5>
        {viewingAgency.agents && viewingAgency.agents.length > 0 ? (
          <div className="space-y-2">
            {viewingAgency.agents.map((agent) => (
              <div key={agent._id} className="bg-gray-50 p-3 rounded-lg flex items-center justify-between">
                <div>
                  <div className="font-medium text-gray-900">{agent.name}</div>
                  <div className="text-sm text-gray-600">{agent.email}</div>
                </div>
                <span className="px-2 py-1 text-xs font-medium rounded-full bg-purple-100 text-purple-800">
                  {agent.role}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500 text-sm">{t('admin:agencyManager.noAgentsAssigned')}</p>
        )}
      </div>

      {/* Timestamps */}
      <div className="border-t pt-4 grid grid-cols-2 gap-4 text-sm">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:agencyManager.created')}</label>
          <div className="text-gray-600">{formatDate(viewingAgency.createdAt)}</div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:agencyManager.lastUpdated')}</label>
          <div className="text-gray-600">{formatDate(viewingAgency.updatedAt)}</div>
        </div>
      </div>
    </>
  );
};

export default AgencyAgentsSection;
