import React from 'react';
import { useTranslation } from 'react-i18next';
import { ChartBarIcon } from '@/src/shared/icons';

/** The dashboard's greeting with a refresh button. */
const DashboardWelcome: React.FC<{ onRefresh: () => void }> = ({ onRefresh }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="bg-primary rounded-2xl shadow-lg p-6 text-white">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold mb-2">{t('analyticsDashboard.welcomeTitle')}</h2>
          <p className="text-blue-100">
            {t('analyticsDashboard.todayDescription')}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={onRefresh}
            className="flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg transition-colors"
          >
            <ChartBarIcon className="w-5 h-5" />
            <span>{t('common.refresh')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default DashboardWelcome;
