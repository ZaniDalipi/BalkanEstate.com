import { apiRequest } from '@/src/shared/api';
import type { Team } from '../domain/team';

const teamPath = (agencyId: string) => `/agencies/${encodeURIComponent(agencyId)}`;

const read = ({ data }: { data?: Team }): Team => {
  if (!data) throw new Error('The team is missing in the answer');
  return data;
};

export const getTeam = async (agencyId: string): Promise<Team> =>
  read(await apiRequest<{ data?: Team }>(`${teamPath(agencyId)}/team`, { requiresAuth: true }));

/** One new code for each seat that is free and has none. */
export const makeCodes = async (agencyId: string): Promise<void> => {
  await apiRequest(`${teamPath(agencyId)}/coupons/generate`, { method: 'POST', requiresAuth: true });
};

/** Answers with the team as it is afterwards. */
export const giveCode = async (agencyId: string, agentId: string): Promise<Team> =>
  read(await apiRequest<{ data?: Team }>(`${teamPath(agencyId)}/agents/${encodeURIComponent(agentId)}/code`, { method: 'POST', requiresAuth: true }));
