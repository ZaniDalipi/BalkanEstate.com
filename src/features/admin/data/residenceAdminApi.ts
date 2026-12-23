/** Admin residence endpoints (list, building limit, pass grant, agency free residences). */
import { apiRequest } from '@/src/infrastructure/api';
import type { AdminResidenceFilter, AdminResidenceList, AgencyResidenceAllowance } from '../domain/residenceAdmin';

export type { AdminResidenceFilter, AdminResidenceState, AdminResidence, AdminResidenceList, AgencyResidenceAllowance } from '../domain/residenceAdmin';

export const listAdminResidences = (params: { search?: string; filter?: AdminResidenceFilter; page?: number }) => {
  const q = new URLSearchParams();
  if (params.search) q.set('search', params.search);
  if (params.filter && params.filter !== 'all') q.set('filter', params.filter);
  if (params.page && params.page > 1) q.set('page', String(params.page));
  const qs = q.toString();
  return apiRequest<AdminResidenceList>(`/admin/residences${qs ? `?${qs}` : ''}`, { requiresAuth: true });
};

export const setResidenceBuildingLimit = (id: string, limit: number | null) =>
  apiRequest<{ limit: number | null; used: number }>(`/admin/residences/${id}/building-limit`, {
    method: 'PATCH',
    body: { limit },
    requiresAuth: true,
  });

export const grantResidencePass = (id: string, body: { months: number; note?: string }) =>
  apiRequest<{ purchases: number }>(`/admin/residences/${id}/grant`, { method: 'POST', body, requiresAuth: true });

export const getAgencyResidenceAllowance = (agencyId: string) =>
  apiRequest<{ allowance: AgencyResidenceAllowance }>(`/admin/agencies/${agencyId}/residence-allowance`, { requiresAuth: true });

export const addAgencyResidences = (agencyId: string, body: { extra: number; note?: string }) =>
  apiRequest<{ allowance: AgencyResidenceAllowance }>(`/admin/agencies/${agencyId}/residence-allowance`, {
    method: 'POST',
    body,
    requiresAuth: true,
  });
