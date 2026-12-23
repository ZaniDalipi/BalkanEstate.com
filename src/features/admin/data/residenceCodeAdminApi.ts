/** Admin › Residences › Unlock codes: codes that unlock a Residence Pass or extra buildings. */
import { apiRequest } from '@/src/infrastructure/api';
import type { ResidenceCodeFilter, ResidenceCodeList, CreateResidenceCodes, CreatedResidenceCodes } from '../domain/residenceCode';

export type { ResidenceCodeKind, ResidenceCodeStatus, ResidenceCodeFilter, ResidenceCodeDiscountType, ResidenceCode, ResidenceCodeList, CreateResidenceCodes, CreatedResidenceCodes } from '../domain/residenceCode';

export const listResidenceCodes = (params: { status?: ResidenceCodeFilter; search?: string; page?: number }) => {
  const q = new URLSearchParams();
  if (params.status && params.status !== 'all') q.set('status', params.status);
  if (params.search) q.set('search', params.search);
  if (params.page && params.page > 1) q.set('page', String(params.page));
  const qs = q.toString();
  return apiRequest<ResidenceCodeList>(`/admin/residences/codes${qs ? `?${qs}` : ''}`, { requiresAuth: true });
};

export const createResidenceCodes = (body: CreateResidenceCodes) =>
  apiRequest<CreatedResidenceCodes>('/admin/residences/codes', { method: 'POST', body, requiresAuth: true });

export const updateResidenceCode = (id: string, body: { isActive?: boolean; isSent?: boolean }) =>
  apiRequest<{ id: string; isActive: boolean; isSent: boolean }>(`/admin/residences/codes/${encodeURIComponent(id)}`, { method: 'PATCH', body, requiresAuth: true });

export const deleteResidenceCode = (id: string) =>
  apiRequest<{ id: string }>(`/admin/residences/codes/${encodeURIComponent(id)}`, { method: 'DELETE', requiresAuth: true });
