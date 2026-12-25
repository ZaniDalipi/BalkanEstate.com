import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { usePendingLicenses } from '../hooks/usePendingLicenses';
import PendingLicenseRow from './pending-licenses/PendingLicenseRow';

/** The licence verification queue: agents waiting for review, approve or reject each. */
const PendingLicenses: React.FC = () => {
  const { t } = useTranslation(['admin']);
  const { agents, loading, processingId, error, dismissError, handleApprove, handleReject } = usePendingLicenses();

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="w-6 h-6 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <SoftIcon name="shield" className="w-10 h-10 flex-shrink-0" />
        <div>
          <h2 className="text-lg font-bold text-gray-900">
            {t('pendingLicenses.title', 'Pending License Verifications')}
          </h2>
          <p className="text-sm text-gray-500">
            {t('pendingLicenses.subtitle', '{{count}} agents awaiting license review', { count: agents.length })}
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {error}
          <button onClick={dismissError} className="ml-2 underline">{t('admin:ui.pendingLicenses.dismiss', 'Dismiss')}</button>
        </div>
      )}

      {agents.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-xl border border-dashed border-gray-200">
          <SoftIcon name="check" className="w-10 h-10 mx-auto mb-3" />
          <p className="text-sm font-medium text-gray-500">
            {t('pendingLicenses.empty', 'No pending license verifications')}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {agents.map((agent) => {
            const userId = (typeof agent.userId === 'object' ? agent.userId?._id : undefined) || String(agent.userId);
            return (
              <PendingLicenseRow
                key={userId}
                agent={agent}
                isProcessing={processingId === userId}
                handleApprove={handleApprove}
                handleReject={handleReject}
              />
            );
          })}
        </div>
      )}
    </div>
  );
};

export default PendingLicenses;
