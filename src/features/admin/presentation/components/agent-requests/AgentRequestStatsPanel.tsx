import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { agentRequestStatusColor } from '../../../domain/agentRequestDisplay';
import type { AgentRequestStats } from '../../../domain/agentRequest';

/** The request counts: totals, the status split and the top places. */
const AgentRequestStatsPanel: React.FC<{ stats: AgentRequestStats | null }> = ({ stats }) => {
  const { t } = useTranslation(['admin']);
  return (
    <>
    {stats && (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-6 shadow-sm border">
          <div className="flex items-center gap-4">
            <SoftIcon name="users" className="w-12 h-12 flex-shrink-0" />
            <div>
              <p className="text-sm text-gray-500">{t('agentConnections.totalRequests')}</p>
              <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border">
          <div className="flex items-center gap-4">
            <SoftIcon name="check" className="w-12 h-12 flex-shrink-0" />
            <div>
              <p className="text-sm text-gray-500">{t('agentConnections.successRate')}</p>
              <p className="text-2xl font-bold text-gray-900">{stats.successRate}%</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border">
          <div className="flex items-center gap-4">
            <SoftIcon name="envelope" className="w-12 h-12 flex-shrink-0" />
            <div>
              <p className="text-sm text-gray-500">{t('agentConnections.emailsSent')}</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalEmailsSent}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border">
          <div className="flex items-center gap-4">
            <SoftIcon name="clock" className="w-12 h-12 flex-shrink-0" />
            <div>
              <p className="text-sm text-gray-500">{t('filters.pending')}</p>
              <p className="text-2xl font-bold text-gray-900">{stats.byStatus?.pending || 0}</p>
            </div>
          </div>
        </div>
      </div>
    )}

    {/* Status Distribution */}
    {stats && (
      <div className="bg-white rounded-xl p-6 shadow-sm border">
        <h3 className="text-lg font-semibold mb-4">{t('agentConnections.statusDistribution')}</h3>
        <div className="flex flex-wrap gap-4">
          {Object.entries(stats.byStatus || {}).map(([status, count]) => (
            <div key={status} className={`px-4 py-2 rounded-lg ${agentRequestStatusColor(status)}`}>
              <span className="font-medium capitalize">{status.replace('_', ' ')}</span>: {count}
            </div>
          ))}
        </div>
      </div>
    )}

    {/* Top Locations */}
    {stats && stats.topLocations && stats.topLocations.length > 0 && (
      <div className="bg-white rounded-xl p-6 shadow-sm border">
        <h3 className="text-lg font-semibold mb-4">{t('agentConnections.topLocations')}</h3>
        <div className="flex flex-wrap gap-2">
          {stats.topLocations.map((loc, idx) => (
            <span key={idx} className="px-3 py-1 bg-gray-100 rounded-full text-sm">
              {loc._id}: <strong>{loc.count}</strong>
            </span>
          ))}
        </div>
      </div>
    )}
    </>
  );
};

export default AgentRequestStatsPanel;
