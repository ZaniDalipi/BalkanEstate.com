import { apiRequest } from '@/src/shared/api';
import type { CouponTier, LimitRequest, RequestStatus } from '../domain/limitRequest';
import type { Ask, LimitName, UsageLine } from '../domain/usage';

export const getMyUsage = async (): Promise<UsageLine[]> => (await apiRequest<{ data: UsageLine[] }>('/my-usage', { requiresAuth: true })).data;

export const askForMore = async (body: Ask): Promise<{ name: LimitName; askedAt: string }> =>
  (await apiRequest<{ data: { name: LimitName; askedAt: string } }>('/my-usage/requests', { method: 'POST', body, requiresAuth: true })).data;

export interface RequestPage { items: LimitRequest[]; total: number; page: number; pageSize: number }
const DESK = '/admin/limit-requests';

export const listLimitRequests = (status: RequestStatus, page: number): Promise<RequestPage> =>
  apiRequest<RequestPage>(`${DESK}?status=${status}&page=${page}`, { requiresAuth: true });

export type Answer = { step: 'grant'; body: { amount: number; tier?: CouponTier } } | { step: 'decline'; body: { reason?: string } };
export const answerLimitRequest = (id: string, { step, body }: Answer): Promise<{ request: LimitRequest }> =>
  apiRequest<{ request: LimitRequest }>(`${DESK}/${encodeURIComponent(id)}/${step}`, { method: 'POST', body, requiresAuth: true });
