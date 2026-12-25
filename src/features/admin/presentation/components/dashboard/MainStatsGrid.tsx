import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowTrendingDownIcon, ArrowTrendingUpIcon } from '@/src/shared/icons';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import type { AdminStats } from '../../../domain/adminStats';

/** The four headline figures, with their trend where there is one. */
const MainStatsGrid: React.FC<{ stats: AdminStats | null }> = ({ stats }) => {
  const { t } = useTranslation(['admin']);
  const mainStats = [
    {
      title: t('dashboard.totalUsers'),
      value: stats?.overview.totalUsers || 0,
      icon: 'users' as SoftIconName,
      trend: stats?.trends?.users,
    },
    {
      title: t('dashboard.totalProperties'),
      value: stats?.overview.totalProperties || 0,
      icon: 'home' as SoftIconName,
      trend: stats?.trends?.properties,
    },
    {
      title: t('analyticsDashboard.totalAgents'),
      value: stats?.overview.totalAgents || 0,
      icon: 'user' as SoftIconName,
    },
    {
      title: t('sidebar.agencies'),
      value: stats?.overview.totalAgencies || 0,
      icon: 'building' as SoftIconName,
    },
  ];
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {mainStats.map((stat, index) => (
        <div
          key={index}
          className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow"
        >
          <div className="flex items-center justify-between mb-4">
            <SoftIcon name={stat.icon} className="w-12 h-12" />
            {stat.trend !== undefined && (
              <div className={`flex items-center gap-1 text-sm ${stat.trend >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {stat.trend >= 0 ? (
                  <ArrowTrendingUpIcon className="w-4 h-4" />
                ) : (
                  <ArrowTrendingDownIcon className="w-4 h-4" />
                )}
                <span>{Math.abs(stat.trend)}%</span>
              </div>
            )}
          </div>
          <div className="text-3xl font-bold text-gray-900 mb-1">
            {stat.value.toLocaleString()}
          </div>
          <div className="text-sm text-gray-500">{stat.title}</div>
        </div>
      ))}
    </div>
  );
};

export default MainStatsGrid;
