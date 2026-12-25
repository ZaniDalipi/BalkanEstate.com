import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowPathIcon } from '@/src/shared/icons';
import type { useEmailManager } from '../../hooks/useEmailManager';

/** The title with refresh, sync-missing and reset-all. */
const EmailManagerHeader: React.FC<Pick<ReturnType<typeof useEmailManager>, 'refetch' | 'isRefetching' | 'handleSyncMissing' | 'syncMissingMutation' | 'handleResetAll' | 'resetAllMutation'>> = ({ refetch, isRefetching, handleSyncMissing, syncMissingMutation, handleResetAll, resetAllMutation }) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('admin:emailManager.title')}</h1>
        <p className="text-gray-600 mt-1">
          {t('admin:emailManager.subtitle')}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={() => refetch()}
          disabled={isRefetching}
          className="px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-gray-700 flex items-center gap-2 transition-colors"
        >
          <ArrowPathIcon className={`w-4 h-4 ${isRefetching ? 'animate-spin' : ''}`} />
          {t('admin:emailManager.refresh')}
        </button>
        <button
          onClick={handleSyncMissing}
          disabled={syncMissingMutation.isPending}
          className="px-3 py-2 bg-green-100 hover:bg-green-200 rounded-lg text-green-700 flex items-center gap-2 transition-colors"
        >
          <ArrowPathIcon className={`w-4 h-4 ${syncMissingMutation.isPending ? 'animate-spin' : ''}`} />
          {syncMissingMutation.isPending ? 'Syncing...' : t('admin:ui.emailManager.syncMissing', 'Sync Missing')}
        </button>
        <button
          onClick={handleResetAll}
          disabled={resetAllMutation.isPending}
          className="px-3 py-2 bg-red-100 hover:bg-red-200 rounded-lg text-red-700 flex items-center gap-2 transition-colors"
        >
          <ArrowPathIcon className="w-4 h-4" />
          {t('admin:emailManager.resetAll')}
        </button>
      </div>
    </div>
  );
};

export default EmailManagerHeader;
