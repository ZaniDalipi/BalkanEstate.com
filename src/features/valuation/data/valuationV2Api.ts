import { apiRequest } from '@/src/infrastructure/api';
import type { AgentRecommendations, TrendSeries, ValuationConfig, ValuationV2 } from '../domain/valuationV2Types';
import { ownerTokenFor, rememberOwnerToken } from './ownerTokens';

interface Envelope<T> { success: boolean; data: T }
const BASE = '/valuations/v2';

const ownerHeaders = (id: string): Record<string, string> => {
  const token = ownerTokenFor(id);
  return token ? { 'x-valuation-token': token } : {};
};

export async function fetchValuationConfig(country?: string): Promise<ValuationConfig> {
  const q = country ? `?country=${encodeURIComponent(country)}` : '';
  return (await apiRequest<Envelope<ValuationConfig>>(`${BASE}/config${q}`, { requiresAuth: true })).data;
}

export async function createValuationV2(body: Record<string, unknown>): Promise<ValuationV2> {
  const res = await apiRequest<Envelope<ValuationV2> & { accessToken?: string }>(BASE, { method: 'POST', body, requiresAuth: true });
  if (res.accessToken) rememberOwnerToken(res.data.id, res.accessToken);
  return res.data;
}

export async function fetchValuationV2(id: string): Promise<ValuationV2> {
  return (await apiRequest<Envelope<ValuationV2>>(`${BASE}/${id}`, { headers: ownerHeaders(id), requiresAuth: true })).data;
}

export async function recalculateValuationV2(id: string): Promise<ValuationV2> {
  const res = await apiRequest<Envelope<ValuationV2> & { accessToken?: string }>(`${BASE}/${id}/recalculate`, { method: 'POST', headers: ownerHeaders(id), requiresAuth: true });
  if (res.accessToken) rememberOwnerToken(res.data.id, res.accessToken);
  return res.data;
}

export async function fetchValuationHistoryV2(): Promise<ValuationV2[]> {
  return (await apiRequest<Envelope<ValuationV2[]>>(`${BASE}/history`, { requiresAuth: true })).data;
}

export async function deleteValuationV2(id: string): Promise<void> {
  await apiRequest(`${BASE}/${id}`, { method: 'DELETE', headers: ownerHeaders(id), requiresAuth: true });
}

export type FeedbackVerdict = 'too_low' | 'about_right' | 'too_high' | 'unsure';
export async function sendValuationFeedback(id: string, verdict: FeedbackVerdict): Promise<void> {
  await apiRequest(`${BASE}/${id}/feedback`, { method: 'POST', body: { verdict }, headers: ownerHeaders(id), requiresAuth: true });
}

export async function subscribeValuationAlert(id: string, kind: 'value_update' | 'agent_available'): Promise<void> {
  await apiRequest(`${BASE}/${id}/alerts`, { method: 'POST', body: { kind }, requiresAuth: true });
}

export async function fetchAgentRecommendations(id: string, lang: string): Promise<AgentRecommendations> {
  return (await apiRequest<Envelope<AgentRecommendations>>(`${BASE}/${id}/agents?lang=${encodeURIComponent(lang)}`, { headers: ownerHeaders(id), requiresAuth: true })).data;
}

export async function fetchValuationTrend(id: string): Promise<TrendSeries> {
  return (await apiRequest<Envelope<TrendSeries>>(`${BASE}/${id}/trend`, { headers: ownerHeaders(id), requiresAuth: true })).data;
}

export async function requestConsultation(id: string, body: Record<string, unknown>, idempotencyKey: string): Promise<{ id: string; duplicate: boolean }> {
  return (await apiRequest<Envelope<{ id: string; duplicate: boolean }>>(`${BASE}/${id}/seller-requests`, {
    method: 'POST', body, headers: { ...ownerHeaders(id), 'Idempotency-Key': idempotencyKey }, requiresAuth: true,
  })).data;
}

export interface MySellerRequest {
  id: string;
  valuationId: string;
  status: string;
  timeframe: string;
  createdAt: string;
  referrals: { agentId: string; status: string }[];
}
export async function fetchMySellerRequests(): Promise<MySellerRequest[]> {
  return (await apiRequest<Envelope<MySellerRequest[]>>('/seller-requests/mine', { requiresAuth: true })).data;
}
export async function withdrawSellerRequest(id: string): Promise<void> {
  await apiRequest(`/seller-requests/${id}/withdraw`, { method: 'POST', requiresAuth: true });
}
