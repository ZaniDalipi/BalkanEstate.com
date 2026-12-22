import { apiRequest } from '@/src/shared/api';
import type { Agent } from '@/src/shared/types';
import { transformBackendAgent } from './agentApi';

export interface AgentPage {
  agents: Agent[];
  pagination: { page: number; limit: number; total: number; pages: number };
}

export interface AgentTotals {
  agents: number;
  activeListings: number;
}

export async function getAgentPage(params: URLSearchParams, signal?: AbortSignal): Promise<AgentPage> {
  const page = await apiRequest<{ agents: unknown[]; pagination: AgentPage['pagination'] }>(`/agents?${params}`, { signal });
  return { agents: page.agents.map(transformBackendAgent), pagination: page.pagination };
}

export const getAgentTotals = (signal?: AbortSignal) => apiRequest<AgentTotals>('/agents/totals', { signal });
