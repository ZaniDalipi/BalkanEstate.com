import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

/** Why the sync failed. */
const SyncErrorBanner: React.FC<{ errorMessage: string }> = ({ errorMessage }) => {
  const { t } = useTranslation(['listingFeeds', 'common']);
  return (
      <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex gap-3">
        <SoftIcon name="warning" className="w-5 h-5 flex-shrink-0" />
        <div>
          <p className="text-sm font-semibold text-red-900">{t('listingFeeds:syncFailed')}</p>
          <p className="text-xs text-red-700 mt-0.5 break-all">{errorMessage}</p>
        </div>
      </div>
  );
};

export default SyncErrorBanner;
