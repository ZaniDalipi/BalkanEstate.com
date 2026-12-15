import type { DashboardResponse, DeviceBreakdown, PropertyStats, TrafficSources } from './viewStats';

/** The `analytics:errors.*` key for a failed load, from the HTTP status (none: the request never got an answer). */
export function loadErrorKey(status: number | undefined): 'sessionExpired' | 'networkError' | 'serverError' | 'loadFailed' {
  if (status === 401) return 'sessionExpired';
  if (status === undefined) return 'networkError';
  if (status >= 500) return 'serverError';
  return 'loadFailed';
}

/** Whether a failed stats request should be tried again (never after a 401). */
export const shouldRetryStats = (failureCount: number, status: number | undefined): boolean =>
  status !== 401 && failureCount < 2;

/** Back-off between retries: 1 s, 2 s, 4 s … up to 10 s. */
export const statsRetryDelay = (attemptIndex: number): number => Math.min(1000 * 2 ** attemptIndex, 10000);

export interface DashboardCharts {
  weeklyData: number[];
  deviceStats: DeviceBreakdown;
  trafficStats: TrafficSources;
}

/** The chart data, with zeros where the plan or the server gives none. */
export function dashboardCharts(dashboard: DashboardResponse | undefined): DashboardCharts {
  return {
    weeklyData: dashboard?.weeklyViewsData || [0, 0, 0, 0, 0, 0, dashboard?.overview?.weeklyViews || 0],
    deviceStats: dashboard?.deviceBreakdown || { desktop: 0, mobile: 0, tablet: 0 },
    trafficStats: dashboard?.trafficSources || { direct: 0, search: 0, social: 0, email: 0, other: 0 },
  };
}

/** The most views any listing had in the period (at least 1, so bars can divide by it). */
export const maxPeriodViews = (stats: PropertyStats[] | undefined): number =>
  stats?.reduce((max, p) => Math.max(max, p.periodViews), 0) || 1;
