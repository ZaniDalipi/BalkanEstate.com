import React from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeftIcon, ChevronRightIcon } from '@/src/shared/icons';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import type { ActivityItem } from '../../hooks/useActivityLog';

// ============================================================================
// Activity List
// ============================================================================

export interface ActivityListProps {
  activities: ActivityItem[];
  isLoading: boolean;
  currentPage: number;
  totalPages: number;
  setCurrentPage: React.Dispatch<React.SetStateAction<number>>;
  formatTimestamp: (timestamp: string) => string;
}

export const getCategoryIcon = (category: string): SoftIconName => {
  switch (category) {
    case 'user': return 'user';
    case 'property': return 'home';
    case 'inquiry': return 'envelope';
    case 'subscription': return 'creditCard';
    case 'search': return 'search';
    case 'navigation': return 'target';
    case 'agent': return 'shield';
    case 'admin': return 'shield';
    case 'system': return 'gear';
    default: return 'clock';
  }
};

export const getCategoryColor = (category: string) => {
  switch (category) {
    case 'user': return 'bg-blue-100 text-blue-600';
    case 'property': return 'bg-green-100 text-green-600';
    case 'inquiry': return 'bg-purple-100 text-purple-600';
    case 'subscription': return 'bg-emerald-100 text-emerald-600';
    case 'search': return 'bg-amber-100 text-amber-600';
    case 'navigation': return 'bg-sky-100 text-sky-600';
    case 'agent': return 'bg-indigo-100 text-indigo-600';
    case 'admin': return 'bg-red-100 text-red-600';
    case 'system': return 'bg-gray-100 text-gray-600';
    default: return 'bg-gray-100 text-gray-600';
  }
};

export const ActivityList: React.FC<ActivityListProps> = ({
  activities,
  isLoading,
  currentPage,
  totalPages,
  setCurrentPage,
  formatTimestamp,
}) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
  <div className="bg-white rounded-xl shadow-sm overflow-hidden">
    {isLoading ? (
      <div className="p-8 text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">{t('admin:activityLog.loadingActivityLog')}</p>
      </div>
    ) : activities.length === 0 ? (
      <div className="p-8 text-center">
        <SoftIcon name="clock" className="w-12 h-12 mx-auto mb-4" />
        <p className="text-gray-500">{t('admin:activityLog.noActivitiesFound')}</p>
        <p className="text-sm text-gray-400 mt-2">{t('admin:activityLog.activitiesWillAppear')}</p>
      </div>
    ) : (
      <div className="divide-y divide-gray-100">
        {activities.map((activity) => (
          <div
            key={activity._id}
            className="p-4 hover:bg-gray-50 transition-colors"
          >
            <div className="flex items-start gap-4">
              <SoftIcon name={getCategoryIcon(activity.category)} className="w-8 h-8 flex-shrink-0" />

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-gray-900">{activity.action}</span>
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${getCategoryColor(activity.category)}`}>
                    {activity.category}
                  </span>
                </div>
                {activity.label && (
                  <p className="text-sm text-gray-500 mb-2">{activity.label}</p>
                )}
                <div className="flex flex-wrap items-center gap-4 text-xs text-gray-400">
                  {activity.userId && (
                    <span className="flex items-center gap-1">
                      <SoftIcon name="user" className="w-4 h-4 flex-shrink-0" />
                      {activity.userId.email}
                    </span>
                  )}
                  {activity.pagePath && (
                    <span className="flex items-center gap-1">
                      <SoftIcon name="globe" className="w-4 h-4 flex-shrink-0" />
                      {activity.pagePath}
                    </span>
                  )}
                  {activity.deviceType && (
                    <span className="flex items-center gap-1">
                      <SoftIcon name={activity.deviceType === 'mobile' ? 'phone' : 'desktop'} className="w-4 h-4 flex-shrink-0" />
                      {activity.deviceType}
                    </span>
                  )}
                  <span className="flex items-center gap-1">
                    <SoftIcon name="clock" className="w-4 h-4 flex-shrink-0" />
                    {formatTimestamp(activity.timestamp)}
                  </span>
                </div>
              </div>

              <div className="hidden lg:block text-right">
                <div className="text-sm text-gray-500">
                  {new Date(activity.timestamp).toLocaleDateString()}
                </div>
                <div className="text-xs text-gray-400">
                  {new Date(activity.timestamp).toLocaleTimeString()}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    )}

    {totalPages > 1 && (
      <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between">
        <div className="text-sm text-gray-500">
          {t('admin:activityLog.pageOf', { current: currentPage, total: totalPages })}
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            disabled={currentPage === 1}
            className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg disabled:opacity-50"
          >
            <ChevronLeftIcon className="w-5 h-5" />
          </button>
          <button
            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
            disabled={currentPage === totalPages}
            className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg disabled:opacity-50"
          >
            <ChevronRightIcon className="w-5 h-5" />
          </button>
        </div>
      </div>
    )}
  </div>
  );
};
