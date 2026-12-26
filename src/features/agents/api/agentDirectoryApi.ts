import { apiRequest } from '@/src/shared/api';
import type { Agent } from '@/src/shared/types';
import { transformBackendAgent } from './agentApi';

export interface AgentPage {
  agents: Agent[];
  pagination: { page: number; limit: number; total: number; pages: number };
  /** For a search near a place: how far around it these agents were found. */
  near?: { radiusKm: number };
}

export interface AgentTotals {
  agents: number;
  activeListings: number;
}

export async function getAgentPage(params: URLSearchParams, signal?: AbortSignal): Promise<AgentPage> {
  const page = await apiRequest<Omit<AgentPage, 'agents'> & { agents: unknown[] }>(`/agents?${params}`, { signal });
  return { agents: page.agents.map(transformBackendAgent), pagination: page.pagination, near: page.near };
}

export const getAgentTotals = (signal?: AbortSignal) => apiRequest<AgentTotals>('/agents/totals', { signal });
