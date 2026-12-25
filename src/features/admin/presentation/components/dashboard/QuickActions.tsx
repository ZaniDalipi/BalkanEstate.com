import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

/** Shortcuts on the dashboard; only the refresh one does something today. */
const QuickActions: React.FC<{ onRefresh: () => void }> = ({ onRefresh }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">{t('analyticsDashboard.quickActions')}</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          onClick={onRefresh}
          className="flex items-center gap-3 p-4 border-2 border-gray-200 rounded-xl hover:border-blue-400 hover:bg-blue-50 transition-all text-left group"
        >
          <SoftIcon name="chart" className="w-9 h-9 flex-shrink-0" />
          <div>
            <div className="font-semibold text-gray-900">{t('analyticsDashboard.refreshData')}</div>
            <div className="text-xs text-gray-500">{t('analyticsDashboard.updateStatistics')}</div>
          </div>
        </button>

        <button
          className="flex items-center gap-3 p-4 border-2 border-gray-200 rounded-xl hover:border-green-400 hover:bg-green-50 transition-all text-left group"
        >
          <SoftIcon name="home" className="w-9 h-9 flex-shrink-0" />
          <div>
            <div className="font-semibold text-gray-900">{t('analyticsDashboard.reviewProperties')}</div>
            <div className="text-xs text-gray-500">{t('analyticsDashboard.pendingApprovalDesc')}</div>
          </div>
        </button>

        <button
          className="flex items-center gap-3 p-4 border-2 border-gray-200 rounded-xl hover:border-purple-400 hover:bg-purple-50 transition-all text-left group"
        >
          <SoftIcon name="users" className="w-9 h-9 flex-shrink-0" />
          <div>
            <div className="font-semibold text-gray-900">{t('analyticsDashboard.verifyUsers')}</div>
            <div className="text-xs text-gray-500">{t('analyticsDashboard.pendingVerificationDesc')}</div>
          </div>
        </button>

        <button
          className="flex items-center gap-3 p-4 border-2 border-gray-200 rounded-xl hover:border-pink-400 hover:bg-pink-50 transition-all text-left group"
        >
          <SoftIcon name="ticket" className="w-9 h-9 flex-shrink-0" />
          <div>
            <div className="font-semibold text-gray-900">{t('analyticsDashboard.createDiscount')}</div>
            <div className="text-xs text-gray-500">{t('analyticsDashboard.newPromoCode')}</div>
          </div>
        </button>
      </div>
    </div>
  );
};

export default QuickActions;
