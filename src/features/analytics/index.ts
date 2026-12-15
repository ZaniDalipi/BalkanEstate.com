/**
 * analytics: public API (the view statistics and page-view tracking, which
 * absorbed the former view-stats feature). Code outside this feature imports
 * only from here or from a `*.page.ts` entry.
 * Re-exports only: no code with side effects.
 */
export { useTrackView } from './presentation/hooks/useTrackView';
export {
  useAnalyticsReport, useDashboardOverview, useDownloadReport, useEntityViewStats, useMyAgencyViewStats,
  useMyAgentViewStats, useMyPropertiesViewStats, useViewStatsComparison,
} from './presentation/hooks/useViewStats';
export { viewStatsKeys } from './data/analyticsKeys';
export type {
  ComparisonStats, DashboardResponse, EntityStatsResponse, EntityType, MyPropertiesStatsResponse, Period, ReportResponse,
} from './domain/viewStats';
