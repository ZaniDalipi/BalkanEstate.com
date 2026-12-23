/** The agents' requests. */
import { apiRequest } from '@/src/infrastructure/api';
import type { Agent } from '@/src/shared/types';
import { toAgent, toListedAgent, type RawAgent } from '../domain/agentFromApi';

export const getAllAgents = async (): Promise<{ agents: Agent[] }> => {
  const response = await apiRequest<{ agents?: RawAgent[] }>('/agents');
  return { agents: response.agents ? response.agents.map(toAgent) : [] };
};

/** The agents directory's search (as it has always read agents: see `toListedAgent`). */
export const searchAgents = async (filters?: { search?: string; page?: number; limit?: number }): Promise<{ agents: Agent[] }> => {
  const params = new URLSearchParams();
  if (filters?.search) params.append('search', filters.search);
  if (filters?.page) params.append('page', String(filters.page));
  if (filters?.limit) params.append('limit', String(filters.limit));
  const query = params.toString();
  const response = await apiRequest<{ agents?: RawAgent[] }>(`/agents${query ? `?${query}` : ''}`);
  return { agents: (response.agents ?? []).map(toListedAgent) };
};

export const getTopAgents = async (limit = 10): Promise<{ agents: Agent[] }> => {
  const response = await apiRequest<{ agents?: RawAgent[] }>(`/agents/leaderboard?limit=${limit}`);
  return { agents: response.agents ? response.agents.map(toAgent) : [] };
};

export const getAgent = async (agentId: string): Promise<Agent> => {
  const response = await apiRequest<{ agent: RawAgent }>(`/agents/${agentId}`);
  return toAgent(response.agent);
};

export const updateAgentProfile = async (agentData: Partial<Agent>): Promise<Agent> => {
  const response = await apiRequest<{ agent: RawAgent }>('/agents/profile', {
    method: 'PUT', body: agentData, requiresAuth: true, encryptResponse: true,
  });
  return toAgent(response.agent);
};

/** "Agent requests": a visitor asks to be matched with an agent. */
export const sendAgentRequest = (request: { email: string; phone: string; location: string; propertyDescription: string }): Promise<unknown> =>
  apiRequest('/agent-requests', { method: 'POST', body: request });

// --- Saved agents ---

const optional = (error: unknown) => {
  const status = (error as { statusCode?: number } | null)?.statusCode;
  return status === 404 || status === 403;
};

/** Leaves a review on an agent (stars and a quote, optionally about one listing). */
export const addAgentReview = async (agentId: string, review: { quote: string; rating: number; propertyId?: string }): Promise<void> => {
  await apiRequest(`/agents/${agentId}/reviews`, { method: 'POST', body: review, requiresAuth: true });
};

export const toggleSavedAgent = (agentId: string): Promise<{ isSaved: boolean; message: string }> =>
  apiRequest('/saved-agents/toggle', { method: 'POST', body: { agentId }, requiresAuth: true });

/** The user's saved agents (none when the server has none for them: 404 or 403). */
export const getSavedAgents = async (): Promise<Agent[]> => {
  try {
    const response = await apiRequest<{ savedAgents: Array<{ agentId?: RawAgent | null }> }>('/saved-agents', { requiresAuth: true });
    return response.savedAgents
      .filter(saved => saved.agentId)
      .map(saved => toAgent(saved.agentId as RawAgent));
  } catch (error) {
    if (optional(error)) return [];
    throw error;
  }
};

/** Whether the user saved this agent (not saved when the server cannot tell: 404 or 403). */
export const checkSavedAgent = async (agentId: string): Promise<{ isSaved: boolean }> => {
  try {
    return await apiRequest(`/saved-agents/check/${agentId}`, { requiresAuth: true });
  } catch (error) {
    if (optional(error)) return { isSaved: false };
    throw error;
  }
};
