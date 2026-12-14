import React from 'react';
import { useTranslation } from 'react-i18next';
import type { SubscriptionManagementModel } from '../hooks/useSubscriptionManagement';

/** The title and the refresh button (recounts the listings). */
const ManagementHeader: React.FC<{ m: SubscriptionManagementModel }> = ({ m }) => {
  const { t } = useTranslation('subscription');
  const { handleRefresh } = m;
  return (
    <div className="flex items-center justify-between">
      <h2 className="text-xl font-bold text-neutral-800">{t('management.title', 'Subscription Management')}</h2>
      <button
        onClick={handleRefresh}
        className="text-sm text-primary hover:text-primary-dark flex items-center gap-1"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
        </svg>
        {t('management.refresh', 'Refresh')}
      </button>
    </div>
  );
};

export default ManagementHeader;
