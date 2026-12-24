/** Admin › Agent requests: the request list, its counts and status changes. */
import { apiRequest } from '@/src/infrastructure/api';
import type { AgentRequest, AgentRequestStats } from '../domain/agentRequest';

export const getAgentRequestPage = (params: URLSearchParams) =>
  apiRequest<{ agentRequests?: AgentRequest[]; pagination?: { pages?: number } }>(
    `/agent-requests?${params}`,
    { requiresAuth: true }
  );

export const getAgentRequestStats = () =>
  apiRequest<{ stats: AgentRequestStats | null }>('/agent-requests/stats', { requiresAuth: true });

export const updateAgentRequest = (
  requestId: string,
  updates: { status?: string; outcome?: string; notes?: string }
) => apiRequest(`/agent-requests/${requestId}/status`, { method: 'PATCH', body: updates, requiresAuth: true });
