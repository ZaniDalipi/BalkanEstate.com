import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowTrendingUpIcon, ArrowTrendingDownIcon } from '@/src/shared/icons';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import type { DashboardStats, SubscriptionEvent } from '../../hooks/useActivityLog';

// ============================================================================
// StatCard Component
// ============================================================================

export const StatCard: React.FC<{
  title: string;
  value: string | number;
  change?: string;
  icon: SoftIconName;
}> = ({ title, value, change, icon }) => {
  const isPositive = change && parseFloat(change) >= 0;

  return (
    <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
      <div className="flex items-center justify-between mb-3">
        <SoftIcon name={icon} className="w-9 h-9 flex-shrink-0" />
        {change !== undefined && (
          <div className={`flex items-center gap-1 text-xs font-medium ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
            {isPositive ? <ArrowTrendingUpIcon className="w-3 h-3" /> : <ArrowTrendingDownIcon className="w-3 h-3" />}
            {Math.abs(parseFloat(change))}%
          </div>
        )}
      </div>
      <div className="text-2xl font-bold text-gray-900">{value}</div>
      <div className="text-sm text-gray-500 mt-1">{title}</div>
    </div>
  );
};

// ============================================================================
// Analytics Dashboard
// ============================================================================

export interface AnalyticsDashboardProps {
  dashboardStats: DashboardStats | null;
  recentSubscriptions: SubscriptionEvent[];
  formatTimestamp: (timestamp: string) => string;
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
  dashboardStats,
  recentSubscriptions,
  formatTimestamp,
}) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
  <div className="space-y-6">
    {/* Stats Grid */}
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <StatCard
        title={t('admin:activityLog.subscribeClicks')}
        value={dashboardStats?.subscriptionClicks.value || 0}
        change={dashboardStats?.subscriptionClicks.change}
        icon="target"
      />
      <StatCard
        title={t('admin:activityLog.newSubscriptions')}
        value={dashboardStats?.subscriptionCompletions.value || 0}
        change={dashboardStats?.subscriptionCompletions.change}
        icon="creditCard"
      />
      <StatCard
        title={t('admin:activityLog.conversionRate')}
        value={`${dashboardStats?.conversionRate.value || 0}%`}
        change={dashboardStats?.conversionRate.change}
        icon="chart"
      />
      <StatCard
        title={t('admin:activityLog.pageViews')}
        value={dashboardStats?.pageViews.value || 0}
        change={dashboardStats?.pageViews.change}
        icon="globe"
      />
    </div>

    {/* Secondary Stats */}
    <div className="grid grid-cols-3 gap-4">
      <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100 text-center">
        <div className="text-3xl font-bold text-blue-600">{dashboardStats?.newUsers.value || 0}</div>
        <div className="text-sm text-gray-500">{t('admin:activityLog.newUsers')}</div>
        {dashboardStats?.newUsers.change && (
          <div className={`text-xs mt-1 ${parseFloat(dashboardStats.newUsers.change) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            {parseFloat(dashboardStats.newUsers.change) >= 0 ? '+' : ''}{dashboardStats.newUsers.change}% {t('admin:activityLog.vsPrev')}
          </div>
        )}
      </div>
      <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100 text-center">
        <div className="text-3xl font-bold text-green-600">{dashboardStats?.newProperties || 0}</div>
        <div className="text-sm text-gray-500">{t('admin:activityLog.newListings')}</div>
      </div>
      <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100 text-center">
        <div className="text-3xl font-bold text-purple-600">{dashboardStats?.newInquiries || 0}</div>
        <div className="text-sm text-gray-500">{t('admin:activityLog.newInquiries')}</div>
      </div>
    </div>

    {/* Recent Subscriptions */}
    <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
      <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
        <SoftIcon name="creditCard" className="w-6 h-6 flex-shrink-0" />
        {t('admin:activityLog.recentSubscriptionEvents')}
      </h3>
      {recentSubscriptions.length === 0 ? (
        <p className="text-gray-500 text-center py-4">{t('admin:activityLog.noSubscriptionEvents')}</p>
      ) : (
        <div className="space-y-3">
          {recentSubscriptions.map((event) => (
            <div key={event._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <SoftIcon name="creditCard" className="w-8 h-8 flex-shrink-0" />
                <div>
                  <p className="font-medium text-gray-900">
                    {event.eventType.replace(/_/g, ' ').replace(/subscription /i, '')}
                  </p>
                  <p className="text-sm text-gray-500">
                    {event.userId?.email || t('admin:activityLog.unknownUser')}
                  </p>
                </div>
              </div>
              <div className="text-right">
                {event.amount && (
                  <p className="font-semibold text-gray-900">
                    {event.currency || 'EUR'} {event.amount}
                  </p>
                )}
                <p className="text-xs text-gray-500">{formatTimestamp(event.eventDate)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  </div>
  );
};
