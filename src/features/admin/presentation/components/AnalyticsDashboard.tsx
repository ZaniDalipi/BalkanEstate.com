import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { useAdminStats, usePendingLicenseAgents } from '../hooks/useAdminStats';
import DashboardWelcome from './dashboard/DashboardWelcome';
import MainStatsGrid from './dashboard/MainStatsGrid';
import AttentionPanel from './dashboard/AttentionPanel';
import RecentActivityPanel from './dashboard/RecentActivityPanel';
import QuickActions from './dashboard/QuickActions';
import PendingLicensesPanel from './dashboard/PendingLicensesPanel';
import SystemStatusPanels from './dashboard/SystemStatusPanels';

/** The admin's home: headline figures, what needs attention, activity, licences and system status. */
const AnalyticsDashboard: React.FC = () => {
  const { t } = useTranslation(['admin']);
  const statsQuery = useAdminStats();
  const licensesQuery = usePendingLicenseAgents();
  const stats = statsQuery.data ?? null;
  const isLoading = statsQuery.isFetching;
  const error = statsQuery.isError
    ? t('admin:ui.analyticsDashboard.failedToLoadStatistics', 'Failed to load statistics')
    : null;
  const pendingLicenseAgents = licensesQuery.data ?? [];
  const pendingLicenseError = licensesQuery.isError
    ? t('analyticsDashboard.failedToLoadLicenses', 'Failed to load pending licenses')
    : null;
  const fetchStats = () => { void statsQuery.refetch(); };
  const fetchPendingLicenses = () => { void licensesQuery.refetch(); };

  if (isLoading && !stats) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-8 text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">{t('analyticsDashboard.loadingDashboard')}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-8">
        <div className="text-center text-red-600">
          <SoftIcon name="warning" className="w-12 h-12 mx-auto mb-4" />
          <p className="font-semibold">{t('analyticsDashboard.errorLoadingDashboard')}</p>
          <p className="text-sm mt-2">{error}</p>
          <button
            onClick={fetchStats}
            className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            {t('common.refresh')}
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <DashboardWelcome onRefresh={fetchStats} />

      {/* Main Stats Grid */}
      <MainStatsGrid stats={stats} />

      {/* Alert Stats & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <AttentionPanel stats={stats} />
        <RecentActivityPanel stats={stats} />
      </div>

      {/* Quick Actions */}
      <QuickActions onRefresh={fetchStats} />

      {/* Pending License Verifications */}
      <PendingLicensesPanel
        pendingLicenseAgents={pendingLicenseAgents}
        pendingLicenseError={pendingLicenseError}
        fetchPendingLicenses={fetchPendingLicenses}
      />

      {/* System Status */}
      <SystemStatusPanels stats={stats} />
    </div>
  );
};

export default AnalyticsDashboard;
