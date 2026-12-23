import { apiRequest } from '@/src/infrastructure/api';
import type { Agency } from '@/src/shared/types';
import { getAgency } from './agencyApi';

/** Figures for every agency a search finds, not only those loaded. */
export interface AgencySummary {
  totalAgents: number;
  totalProperties: number;
  mostProperties: number;
  mostAgents: number;
  mostExperience: number;
}

export interface AgencyPage {
  agencies: Agency[];
  pagination: { page: number; limit: number; total: number; pages: number };
  summary: AgencySummary;
}

export const getAgencyPage = (params: URLSearchParams, signal?: AbortSignal) =>
  apiRequest<AgencyPage>(`/agencies?${params}`, { signal });

/** One's own agency, as a list of one. */
export async function getOwnAgencyPage(agencyId: string): Promise<AgencyPage> {
  const agency: Agency = await getAgency(agencyId);
  const { totalAgents = 0, totalProperties = 0, yearsInBusiness = 0 } = agency;
  return {
    agencies: [agency],
    pagination: { page: 1, limit: 1, total: 1, pages: 1 },
    summary: { totalAgents, totalProperties, mostProperties: totalProperties, mostAgents: totalAgents, mostExperience: yearsInBusiness },
  };
}
