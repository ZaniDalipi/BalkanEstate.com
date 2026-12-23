import { useQuery } from '@tanstack/react-query';
import { adminKeys } from '../../data/adminKeys';
import { getAdminStats, getHeatmap, getPendingLicenseAgents } from '../../data/adminStatsApi';
import type { HeatmapRange } from '../../domain/adminStats';

const EVERY_30_SECONDS = 30_000;

/**
 * The admin figures, refreshed every 30 seconds. The header and the dashboard
 * share the one query, so they ask once between them.
 */
export function useAdminStats(enabled = true) {
  return useQuery({
    queryKey: adminKeys.dashboardStats(),
    queryFn: getAdminStats,
    enabled,
    refetchInterval: EVERY_30_SECONDS,
    retry: false,
  });
}

/** The newest agents waiting for their licence review. */
export function usePendingLicenseAgents() {
  return useQuery({
    queryKey: adminKeys.pendingLicenses(),
    queryFn: getPendingLicenseAgents,
    retry: false,
  });
}

/** The interaction heatmap for a date range (a new range shows its own loading state). */
export function useHeatmap(dateRange: HeatmapRange) {
  return useQuery({
    queryKey: adminKeys.heatmap(dateRange),
    queryFn: () => getHeatmap(dateRange),
    placeholderData: undefined,
    retry: false,
  });
}
