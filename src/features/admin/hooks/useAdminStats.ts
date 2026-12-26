import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/src/shared/api';
import { adminKeys } from '@/src/shared/query/queryKeys';

export interface AdminStats {
  overview: {
    totalUsers: number;
    totalAgents: number;
    totalAgencies: number;
    totalProperties: number;
    activeDiscountCodes: number;
    totalInquiries?: number;
    newInquiries?: number;
    unverifiedUsers?: number;
    pendingVillas?: number;
  };
  recentActivity?: { type: string; message: string; timestamp: string; user?: string }[];
  trends?: { users: number; properties: number; inquiries: number };
}

const EVERY_MS = 30_000;

/** How many users, listings, agencies and so on there are. One request for all who show them, renewed while the page is open. */
export const useAdminStats = (enabled = true) =>
  useQuery({
    queryKey: adminKeys.stats(),
    queryFn: () => apiRequest<AdminStats>('/admin/stats', { requiresAuth: true }),
    enabled,
    staleTime: EVERY_MS / 2,
    refetchInterval: EVERY_MS,
    refetchOnWindowFocus: true,
  });
