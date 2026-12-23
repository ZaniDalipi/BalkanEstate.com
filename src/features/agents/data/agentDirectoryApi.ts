import { apiRequest } from '@/src/infrastructure/api';
import type { Agent } from '@/src/shared/types';
import { toAgent, type RawAgent } from '../domain/agentFromApi';

export interface AgentPage {
  agents: Agent[];
  pagination: { page: number; limit: number; total: number; pages: number };
}

export interface AgentTotals {
  agents: number;
  activeListings: number;
}

export async function getAgentPage(params: URLSearchParams, signal?: AbortSignal): Promise<AgentPage> {
  const page = await apiRequest<{ agents: RawAgent[]; pagination: AgentPage['pagination'] }>(`/agents?${params}`, { signal });
  return { agents: page.agents.map(toAgent), pagination: page.pagination };
}

export const getAgentTotals = (signal?: AbortSignal) => apiRequest<AgentTotals>('/agents/totals', { signal });
