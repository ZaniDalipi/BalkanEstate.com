import { apiRequest } from '@/src/infrastructure/api';

/** The hero's live counts: active listings and agents (one-row requests, totals only). */
export async function getPlatformCounts(): Promise<{ properties: number; agents: number }> {
  const [propsRes, agentsRes] = await Promise.all([
    apiRequest<{ pagination?: { total?: number } }>('/properties?limit=1&status=active', { requiresAuth: false }),
    apiRequest<{ total?: number; pagination?: { total?: number }; agents?: unknown[] }>('/agents?limit=1', { requiresAuth: false }),
  ]);
  return {
    properties: propsRes.pagination?.total || 0,
    agents: agentsRes.total || agentsRes.pagination?.total || 0,
  };
}
