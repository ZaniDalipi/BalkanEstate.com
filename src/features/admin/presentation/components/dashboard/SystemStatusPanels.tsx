import React from 'react';
import { useTranslation } from 'react-i18next';
import type { AdminStats } from '../../../domain/adminStats';

/** The system status and platform facts. */
const SystemStatusPanels: React.FC<{ stats: AdminStats | null }> = ({ stats }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">{t('analyticsDashboard.systemStatus')}</h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <span className="text-gray-600">{t('analyticsDashboard.database')}</span>
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 bg-green-500 rounded-full "></span>
              <span className="font-semibold text-green-600">{t('analyticsDashboard.connected')}</span>
            </span>
          </div>
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <span className="text-gray-600">{t('analyticsDashboard.apiServer')}</span>
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 bg-green-500 rounded-full "></span>
              <span className="font-semibold text-green-600">{t('analyticsDashboard.running')}</span>
            </span>
          </div>
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <span className="text-gray-600">{t('analyticsDashboard.emailService')}</span>
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 bg-green-500 rounded-full "></span>
              <span className="font-semibold text-green-600">{t('common.active')}</span>
            </span>
          </div>
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <span className="text-gray-600">{t('analyticsDashboard.lastUpdated')}</span>
            <span className="font-semibold text-gray-900">
              {new Date().toLocaleTimeString()}
            </span>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">{t('analyticsDashboard.platformInfo')}</h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <span className="text-gray-600">{t('analyticsDashboard.version')}</span>
            <span className="font-semibold text-gray-900">2.0.0</span>
          </div>
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <span className="text-gray-600">{t('analyticsDashboard.environment')}</span>
            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
              import.meta.env.MODE === 'production'
                ? 'bg-green-100 text-green-600'
                : 'bg-blue-100 text-blue-600'
            }`}>
              {import.meta.env.MODE === 'production' ? t('analyticsDashboard.production') : t('analyticsDashboard.development')}
            </span>
          </div>
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <span className="text-gray-600">{t('analyticsDashboard.totalInquiries')}</span>
            <span className="font-semibold text-gray-900">
              {stats?.overview.totalInquiries?.toLocaleString() || 0}
            </span>
          </div>
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <span className="text-gray-600">{t('analyticsDashboard.adminPanel')}</span>
            <span className="px-2 py-1 bg-green-100 text-green-600 text-xs font-semibold rounded-full">
              {t('common.active')}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SystemStatusPanels;
