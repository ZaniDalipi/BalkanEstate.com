import { useMutation, useQuery } from '@tanstack/react-query';
import { errorStatus } from '@/src/infrastructure/api';
import type {
  ComparisonStats, DashboardResponse, EntityStatsResponse, EntityType, MyPropertiesStatsResponse, Period, ReportResponse,
} from '../../domain/viewStats';
import { shouldRetryStats, statsRetryDelay } from '../../domain/dashboardView';
import {
  getComparisonStats, getDashboardOverview, getEntityStats, getMyAgencyStats, getMyAgentStats, getMyPropertiesStats,
  getReport, getReportCsv,
} from '../../data/viewStatsApi';
import { viewStatsKeys } from '../../data/analyticsKeys';
import { downloadBlob } from '../dom/downloadBlob';

const CACHE = { staleTime: 5 * 60 * 1000, gcTime: 10 * 60 * 1000 };
/** Retry twice with back-off, but never after a 401 (signed out or expired). */
const RETRY = {
  retry: (failureCount: number, error: unknown) => shouldRetryStats(failureCount, errorStatus(error)),
  retryDelay: statsRetryDelay,
};

/** View statistics of one listing, agent or agency. */
export function useEntityViewStats(entityType: EntityType, entityId: string | undefined, period: Period = '30d', enabled = true) {
  return useQuery<EntityStatsResponse>({
    queryKey: viewStatsKeys.entity(entityType, entityId || '', period),
    queryFn: () => getEntityStats(entityType, entityId!, period),
    enabled: enabled && !!entityId,
    ...CACHE,
  });
}

/** View statistics of every listing of the signed-in user. */
export function useMyPropertiesViewStats(period: Period = '30d', enabled = true) {
  return useQuery<MyPropertiesStatsResponse>({
    queryKey: viewStatsKeys.myProperties(period),
    queryFn: () => getMyPropertiesStats(period),
    enabled,
    ...CACHE,
    ...RETRY,
  });
}

/** View statistics of the signed-in agent's profile. */
export function useMyAgentViewStats(period: Period = '30d', enabled = true) {
  return useQuery<EntityStatsResponse>({ queryKey: viewStatsKeys.myAgent(period), queryFn: () => getMyAgentStats(period), enabled, ...CACHE });
}

/** View statistics of the signed-in user's agency. */
export function useMyAgencyViewStats(period: Period = '30d', enabled = true) {
  return useQuery<EntityStatsResponse>({ queryKey: viewStatsKeys.myAgency(period), queryFn: () => getMyAgencyStats(period), enabled, ...CACHE });
}

/** This week and month against the last ones. */
export function useViewStatsComparison(enabled = true) {
  return useQuery<ComparisonStats>({ queryKey: viewStatsKeys.comparison(), queryFn: getComparisonStats, enabled, ...CACHE });
}

/** The dashboard overview with every figure. */
export function useDashboardOverview(enabled = true) {
  return useQuery<DashboardResponse>({ queryKey: viewStatsKeys.dashboard(), queryFn: getDashboardOverview, enabled, ...CACHE, ...RETRY });
}

/** The analytics report as data (Premium only). */
export function useAnalyticsReport(period: Period = '30d', enabled = true) {
  return useQuery<ReportResponse>({ queryKey: viewStatsKeys.report(period), queryFn: () => getReport(period), enabled, ...CACHE });
}

/** Download the report for a period as `analytics-report-<period>.csv`. */
export function useDownloadReport() {
  return useMutation({
    mutationFn: async (period: Period) => downloadBlob(await getReportCsv(period), `analytics-report-${period}.csv`),
  });
}
