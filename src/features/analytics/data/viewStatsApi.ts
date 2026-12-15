/** View tracking and statistics requests (same paths and bodies as before the move). */
import { apiRequest, blobRequest } from '@/src/infrastructure/api';
import type {
  ComparisonStats, DashboardResponse, EntityStatsResponse, EntityType, MyPropertiesStatsResponse, Period,
  ReportResponse, TrackViewResponse,
} from '../domain/viewStats';
import { getOrCreateSessionId } from './viewSession';

/** Record one view of a listing, agent or agency page. */
export function trackView(entityType: EntityType, entityId: string, referrer?: string): Promise<TrackViewResponse> {
  return apiRequest<TrackViewResponse>('/view-stats/track', {
    method: 'POST',
    body: { entityType, entityId, sessionId: getOrCreateSessionId(), referrer: referrer || document.referrer || '' },
  });
}

/** Report how long the visitor stayed (seconds). */
export async function updateViewDuration(viewId: string, duration: number): Promise<void> {
  await apiRequest(`/view-stats/${viewId}/duration`, { method: 'PATCH', body: { duration } });
}

/** The path the page-close beacon posts the duration to. */
export const viewDurationPath = (viewId: string) => `/view-stats/${viewId}/duration`;

export const getEntityStats = (entityType: EntityType, entityId: string, period: Period = '30d') =>
  apiRequest<EntityStatsResponse>(`/view-stats/${entityType}/${entityId}?period=${period}`, { requiresAuth: true });

export const getMyPropertiesStats = (period: Period = '30d') =>
  apiRequest<MyPropertiesStatsResponse>(`/view-stats/my-properties?period=${period}`, { requiresAuth: true });

export const getMyAgentStats = (period: Period = '30d') =>
  apiRequest<EntityStatsResponse>(`/view-stats/my-agent-profile?period=${period}`, { requiresAuth: true });

export const getMyAgencyStats = (period: Period = '30d') =>
  apiRequest<EntityStatsResponse>(`/view-stats/my-agency?period=${period}`, { requiresAuth: true });

export const getComparisonStats = () => apiRequest<ComparisonStats>('/view-stats/comparison', { requiresAuth: true });

export const getDashboardOverview = () => apiRequest<DashboardResponse>('/view-stats/dashboard', { requiresAuth: true });

/** The report as data (Premium only). */
export const getReport = (period: Period = '30d') =>
  apiRequest<ReportResponse>(`/view-stats/report?period=${period}&format=json`, { requiresAuth: true });

/** The report as a CSV file (Premium only). */
export async function getReportCsv(period: Period = '30d'): Promise<Blob> {
  const { blob } = await blobRequest(`/view-stats/report?period=${period}&format=csv`, { method: 'GET' });
  return blob;
}
