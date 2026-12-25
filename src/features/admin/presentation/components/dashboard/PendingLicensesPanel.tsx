import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import UserAvatar from '@/src/shared/components/avatar/UserAvatar';
import type { PendingLicenseAgent } from '../../../domain/adminStats';

/** Agents whose licence waits for review, or the error with a retry. */
const PendingLicensesPanel: React.FC<{
  pendingLicenseAgents: PendingLicenseAgent[];
  pendingLicenseError: string | null;
  fetchPendingLicenses: () => void;
}> = ({ pendingLicenseAgents, pendingLicenseError, fetchPendingLicenses }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">{t('analyticsDashboard.pendingLicenseVerifications', 'Pending License Verifications')}</h3>
          <p className="text-sm text-gray-500">
            {t('analyticsDashboard.agentsAwaitingReview', '{{count}} agents awaiting license review', { count: pendingLicenseAgents.length })}
          </p>
        </div>
        <SoftIcon name="shield" className="w-7 h-7 flex-shrink-0" />
      </div>
      {pendingLicenseError ? (
        <div className="text-center py-6 text-red-500">
          <SoftIcon name="warning" className="w-8 h-8 mx-auto mb-2" />
          <p className="text-sm">{pendingLicenseError}</p>
          <button
            onClick={fetchPendingLicenses}
            className="mt-3 px-4 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            {t('common.retry', 'Retry')}
          </button>
        </div>
      ) : pendingLicenseAgents.length > 0 ? (
        <div className="space-y-3">
          {pendingLicenseAgents.map((agent) => (
            <div
              key={agent._id}
              className="flex items-center justify-between p-3 bg-purple-50 rounded-lg"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0 bg-purple-100">
                  <UserAvatar
                    src={agent.avatarUrl}
                    alt={agent.name || agent.email}
                    gender={agent.gender}
                    seed={agent._id || agent.email}
                    avatarOptions={agent.avatarOptions}
                    width={64}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">{agent.name || agent.email}</p>
                  <p className="text-xs text-gray-500">{agent.email}</p>
                </div>
              </div>
              <span className="px-2 py-1 text-xs font-medium rounded-full bg-yellow-100 text-yellow-800">
                {t('analyticsDashboard.pendingReview', 'Pending Review')}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-6 text-gray-400">
          <SoftIcon name="shield" className="w-8 h-8 mx-auto mb-2" />
          <p className="text-sm">{t('analyticsDashboard.noPendingLicenses', 'No pending license verifications')}</p>
        </div>
      )}
    </div>
  );
};

export default PendingLicensesPanel;
