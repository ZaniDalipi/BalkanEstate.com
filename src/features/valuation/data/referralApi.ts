import { apiRequest } from '@/src/infrastructure/api';

interface Envelope<T> { success: boolean; data: T }

export type ReferralStatus =
  | 'CREATED' | 'PENDING_VERIFICATION' | 'MATCHED' | 'SENT_TO_AGENT' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED'
  | 'CONTACTED' | 'CONSULTATION_SCHEDULED' | 'CONSULTATION_COMPLETED' | 'LISTING_AGREEMENT_SIGNED' | 'PROPERTY_LISTED'
  | 'UNDER_OFFER' | 'SOLD_REPORTED' | 'SALE_VERIFIED' | 'COMMISSION_CONFIRMED' | 'INVOICE_CREATED' | 'PAID'
  | 'LOST' | 'CANCELLED' | 'DISPUTED' | 'REFUNDED';

export interface ReferralView {
  id: string;
  status: ReferralStatus;
  createdAt: string;
  expiresAt?: string;
  agentId: string;
  agencyId?: string;
  nextActions: ReferralStatus[];
  preview: {
    cityName?: string;
    countryCode?: string;
    approxLat?: number;
    approxLng?: number;
    propertyType?: string;
    approxAreaSqm?: number;
    valuationRange: { low: number; high: number } | null;
    evidenceQuality?: string;
    timeframe?: string;
    features: { bedrooms: unknown; condition: unknown; yearBuilt: unknown } | null;
  };
  terms: { model: string; agreementVersion?: string } | null;
  attributionEndsAt?: string;
  consultationAt?: string;
  sale: { priceMinor: string | number; currency: string; date: string; verified: boolean } | null;
  contact: null | {
    fullName?: string; email?: string; phone?: string;
    method?: string; time?: string; language?: string; message?: string; exactAddress?: string;
  };
}

export interface Participation {
  eligible: boolean;
  currentAgreementVersion: string;
  participation: null | { status: 'pending' | 'approved' | 'suspended' | 'opted_out'; capacity: number; agreementVersion: string };
}

export const fetchAgentInbox = async () => (await apiRequest<Envelope<ReferralView[]>>('/referrals/agent', { requiresAuth: true })).data;
export const fetchAgencyReferrals = async (agencyId: string) =>
  (await apiRequest<Envelope<ReferralView[]>>(`/referrals/agency/${agencyId}`, { requiresAuth: true })).data;
export const fetchParticipation = async () => (await apiRequest<Envelope<Participation>>('/referrals/participation', { requiresAuth: true })).data;

export async function joinReferralProgramme(agreementVersion: string, capacity: number): Promise<void> {
  await apiRequest('/referrals/participation', { method: 'POST', body: { agreementVersion, acceptAttributionTerms: true, capacity }, requiresAuth: true });
}
export async function optOutOfReferrals(): Promise<void> {
  await apiRequest('/referrals/participation/opt-out', { method: 'POST', requiresAuth: true });
}

export async function transitionReferral(id: string, to: ReferralStatus, idempotencyKey: string, payload: Record<string, unknown> = {}): Promise<ReferralView> {
  return (await apiRequest<Envelope<ReferralView>>(`/referrals/${id}/transition`, { method: 'POST', body: { ...payload, to, idempotencyKey }, requiresAuth: true })).data;
}
export async function assignReferral(id: string, agentId: string): Promise<void> {
  await apiRequest(`/referrals/${id}/assign`, { method: 'POST', body: { agentId }, requiresAuth: true });
}

/** Admin: Valuation & Referral Intelligence. */
export const fetchAdminSection = async <T,>(section: 'valuations' | 'referrals' | 'markets' | 'pricing' | 'participants' | 'transactions' | 'disputes' | 'audit') =>
  (await apiRequest<Envelope<T>>(`/admin/valuation-intelligence/${section}`, { requiresAuth: true })).data;
export async function updateParticipant(id: string, status: string): Promise<void> {
  await apiRequest(`/admin/valuation-intelligence/participants/${id}`, { method: 'PUT', body: { status }, requiresAuth: true });
}
export async function reviewTransaction(id: string, decision: 'verified' | 'rejected', note: string): Promise<void> {
  await apiRequest(`/admin/valuation-intelligence/transactions/${id}`, { method: 'PUT', body: { decision, note }, requiresAuth: true });
}
export async function updateMarketConfig(country: string, body: Record<string, unknown>): Promise<void> {
  await apiRequest(`/admin/valuation-intelligence/markets/${country}`, { method: 'PUT', body, requiresAuth: true });
}
