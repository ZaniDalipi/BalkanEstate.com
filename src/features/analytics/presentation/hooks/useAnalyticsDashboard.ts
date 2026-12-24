import { useState } from 'react';
import { useAppContext } from '@/src/app/providers/AppContext';
import { errorStatus } from '@/src/infrastructure/api';
import { useMyListings } from '@/src/features/properties';
import type { Period } from '../../domain/viewStats';
import { dashboardCharts, loadErrorKey, maxPeriodViews } from '../../domain/dashboardView';
import { useDashboardOverview, useDownloadReport, useMyPropertiesViewStats } from './useViewStats';
import { dialogActions } from '@/src/app/store/dialogsStore';

/**
 * Everything the analytics page shows: the overview, the listing stats for the
 * chosen period, the user's listings (for the rental figures), and what is
 * derived from them. The stats are asked for even before the page knows there
 * is a user (as before the split).
 */
export function useAnalyticsDashboard() {
  const { state } = useAppContext();
  const { currentUser } = state;
  const [period, setPeriod] = useState<Period>('30d');

  const { listings: myProperties } = useMyListings({ enablePolling: false, enabled: !!currentUser });
  const dashboardQuery = useDashboardOverview();
  const propertiesQuery = useMyPropertiesViewStats(period);
  const downloadReport = useDownloadReport();

  const dashboard = dashboardQuery.data;
  const isPremium = dashboard?.subscriptionInfo?.isPremium ?? false;

  const retry = async () => {
    try {
      await Promise.all([dashboardQuery.refetch(), propertiesQuery.refetch()]);
    } catch {
      // The error card stays up; the user can try again.
    }
  };

  return {
    currentUser,
    openAuthModal: () => dialogActions.openAuth(),
    period,
    setPeriod,
    dashboard,
    propertiesStats: propertiesQuery.data?.propertiesStats,
    myProperties,
    isPremium,
    isLoading: dashboardQuery.isLoading || propertiesQuery.isLoading,
    isFetching: dashboardQuery.isFetching || propertiesQuery.isFetching,
    errorKey: dashboardQuery.error ? loadErrorKey(errorStatus(dashboardQuery.error)) : null,
    retry,
    download: () => downloadReport.mutateAsync(period),
    isDownloading: downloadReport.isPending,
    maxViews: maxPeriodViews(propertiesQuery.data?.propertiesStats),
    ...dashboardCharts(dashboard),
  };
}
