import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

interface DashboardErrorProps {
  /** The `analytics:errors.*` key of the reason. */
  reasonKey: string;
  isRetrying: boolean;
  onRetry: () => void;
}

/** Why the overview could not load, with a retry. */
const DashboardError: React.FC<DashboardErrorProps> = ({ reasonKey, isRetrying, onRetry }) => {
  const { t } = useTranslation(['analytics']);
  return (
    <div className="bg-gradient-to-r from-red-50 to-rose-50 border border-red-200 rounded-2xl p-5 mb-6 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-red-100 rounded-xl">
            <SoftIcon name="warning" className="h-6 w-6" />
          </div>
          <div>
            <p className="text-red-700 font-medium text-sm">{t('analytics:errors.title', 'Error loading data')}</p>
            <p className="text-red-600 text-xs">{t(`analytics:errors.${reasonKey}`)}</p>
          </div>
        </div>
        <button
          onClick={onRetry}
          disabled={isRetrying}
          className="px-4 py-2 text-sm font-medium bg-red-100 text-red-700 rounded-xl hover:bg-red-200 transition-colors disabled:opacity-50"
        >
          {isRetrying ? t('analytics:errors.retrying') : t('analytics:errors.retry')}
        </button>
      </div>
    </div>
  );
};

export default DashboardError;
