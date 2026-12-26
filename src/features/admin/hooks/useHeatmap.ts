import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/src/shared/api';
import { adminKeys } from '@/src/shared/query/queryKeys';
import type { HeatmapData } from '../components/useActivityLog';

export const HEATMAP_RANGES = ['today', 'week', 'month'] as const;
export type HeatmapRange = (typeof HEATMAP_RANGES)[number];

/** What visitors looked at and used in this time. Renewed every minute while the page is open. */
export const useHeatmap = (range: HeatmapRange) =>
  useQuery({
    queryKey: adminKeys.heatmap(range),
    queryFn: () => apiRequest<HeatmapData>(`/analytics/heatmap?dateRange=${range}`, { requiresAuth: true }),
    refetchInterval: 60_000,
  });
