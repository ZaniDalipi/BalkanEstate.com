import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { activityIcon } from '../../../domain/dashboardActivity';
import type { AdminStats } from '../../../domain/adminStats';

/** The latest things that happened on the platform. */
const RecentActivityPanel: React.FC<{ stats: AdminStats | null }> = ({ stats }) => {
  const { t } = useTranslation(['admin']);
  // Recent activity from API (no mock fallback in production)
  const recentActivity = stats?.recentActivity || [];
  return (
    <div className="lg:col-span-2 bg-white rounded-xl shadow-sm p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">{t('dashboard.recentActivity')}</h3>
        <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">
          {t('dashboard.viewAll')}
        </button>
      </div>
      <div className="space-y-3">
        {recentActivity.length > 0 ? (
          recentActivity.map((activity, index) => (
            <div
              key={index}
              className="flex items-center gap-4 p-3 hover:bg-gray-50 rounded-lg transition-colors"
            >
              <SoftIcon name={activityIcon(activity.type)} className="w-8 h-8 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {activity.message}
                </p>
                {activity.user && (
                  <p className="text-xs text-gray-500 truncate">{activity.user}</p>
                )}
              </div>
              <div className="text-xs text-gray-400 whitespace-nowrap">
                {activity.timestamp}
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-8 text-gray-500">
            <SoftIcon name="clock" className="w-8 h-8 mx-auto mb-2" />
            <p className="text-sm">{t('analyticsDashboard.noRecentActivity')}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default RecentActivityPanel;
