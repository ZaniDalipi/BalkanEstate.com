// The admin figures, pending licences and heatmap: the same requests the
// header, dashboard and heatmap sent with their own fetch, now through the
// shared HTTP client.
import { apiRequest } from '@/src/infrastructure/api';
import type { AdminStats, HeatmapRange, NavigationHeatmapData, PendingLicenseAgent } from '../domain/adminStats';

const auth = { requiresAuth: true } as const;

export const getAdminStats = (): Promise<AdminStats> => apiRequest<AdminStats>('/admin/stats', auth);

/** The ten newest agents whose licence is not verified yet. */
export const getPendingLicenseAgents = async (): Promise<PendingLicenseAgent[]> => {
  const reply = await apiRequest<{ users?: PendingLicenseAgent[] }>(
    '/admin/users?role=agent&licenseVerified=false&limit=10&sortBy=createdAt&order=desc', auth);
  return reply.users || [];
};

export const getHeatmap = (dateRange: HeatmapRange): Promise<NavigationHeatmapData> =>
  apiRequest<NavigationHeatmapData>(`/analytics/heatmap?dateRange=${dateRange}`, auth);
