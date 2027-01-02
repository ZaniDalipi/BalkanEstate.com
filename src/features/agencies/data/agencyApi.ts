/**
 * Agency endpoints. Request paths, methods and bodies are the ones the pages
 * always sent; the calls that used raw `fetch` (the agency page, the agencies
 * list, the agency route) now go through the shared client, which adds the
 * CSRF header and the 401 refresh.
 */
import { apiRequest, uploadRequest } from '@/src/infrastructure/api';
import type { Agent, AgencyFilters, User } from '@/src/shared/types';
import type { AgencyDetail, AgencyPageData, PromotionCoupons } from '../domain/agencyTypes';
import type { RedeemCouponResult } from '../domain/agencyCoupons';
import type { JoinRequest } from '../domain/joinRequest';
import type { AgentJoinRequest } from '../domain/agencyManagement';

type Subscription = NonNullable<User['subscription']>;

export interface AgencyListResponse {
  agencies: AgencyDetail[];
  total?: number;
  pagination?: { total?: number; page?: number; pages?: number; limit?: number };
}

/** What creating or saving an agency sends back. */
export interface AgencyMutationResult {
  agency: AgencyDetail;
  /** Callers also accept a bare agency (an older answer shape). */
  _id?: string;
  id?: string;
  message?: string;
  /** Creating an agency: the agent registration codes it came with. */
  agentCoupons?: { generated: boolean; count: number; codes?: { code: string; expiresAt?: string }[]; emailSent?: boolean; message: string };
  /** Creating an agency: the free featured trial, when one started. */
  freeTrial?: { active: boolean; message: string };
}

/** A plain acknowledgement. */
export interface ApiAck {
  success?: boolean;
  message?: string;
}

// --- Agencies ---

export const getTopAgencies = (limit = 10): Promise<AgencyListResponse> =>
  apiRequest(`/agencies/leaderboard?limit=${limit}`);

export const getAgencies = (filters?: AgencyFilters, signal?: AbortSignal): Promise<AgencyListResponse> => {
  const params = new URLSearchParams();
  if (filters?.city) params.append('city', filters.city);
  if (filters?.search) params.append('search', filters.search);
  if (filters?.featured !== undefined) params.append('featured', String(filters.featured));
  if (filters?.page) params.append('page', String(filters.page));
  if (filters?.limit) params.append('limit', String(filters.limit));
  return apiRequest(`/agencies?${params.toString()}`, { signal });
};

/** The agency alone (the API wraps it with its listings). */
export const getAgency = async (agencyId: string): Promise<AgencyDetail> => {
  const response = await apiRequest<{ agency?: AgencyDetail } & Partial<AgencyDetail>>(`/agencies/${agencyId}`, { requiresAuth: true, encryptResponse: true });
  return response.agency ?? (response as AgencyDetail);
};

/**
 * The agency as anyone sees it (no token sent, so viewing it never counts as
 * the owner's visit): for links from an agent's profile or card.
 */
export const getPublicAgency = async (agencyId: string): Promise<AgencyDetail | undefined> => {
  const response = await apiRequest<{ agency?: AgencyDetail }>(`/agencies/${agencyId}`, { requiresAuth: false });
  return response.agency;
};

/**
 * The agency page's data: the agency with its members, and its listings. Signed
 * in, the token lets the backend recognise the owner (and add them as a member).
 */
export const getAgencyPage = async (agencyId: string, signal?: AbortSignal): Promise<AgencyPageData> => {
  const data = await apiRequest<{ agency: AgencyDetail; properties?: AgencyPageData['properties'] }>(`/agencies/${agencyId}`, { requiresAuth: true, signal });
  return { agency: data.agency, properties: data.properties || [] };
};

export const getFeaturedAgencies = (limit?: number): Promise<AgencyListResponse> =>
  apiRequest(`/agencies/featured/rotation${limit ? `?limit=${limit}` : ''}`);

export const createAgency = (agencyData: Partial<AgencyDetail> | Record<string, unknown>): Promise<AgencyMutationResult> =>
  apiRequest('/agencies', { method: 'POST', body: agencyData, requiresAuth: true, encryptResponse: true });

export const updateAgency = (agencyId: string, agencyData: Partial<AgencyDetail> | Record<string, unknown>): Promise<AgencyMutationResult> =>
  apiRequest(`/agencies/${agencyId}`, { method: 'PUT', body: agencyData, requiresAuth: true, encryptResponse: true });

export const uploadAgencyLogo = (agencyId: string, file: File): Promise<{ logo?: string; agency?: Partial<AgencyDetail> }> => {
  const formData = new FormData();
  formData.append('logo', file);
  return uploadRequest(`/agencies/${agencyId}/upload-logo`, formData);
};

export const uploadAgencyCover = (agencyId: string, file: File): Promise<{ coverImage?: string; agency?: Partial<AgencyDetail> }> => {
  const formData = new FormData();
  formData.append('cover', file);
  return uploadRequest(`/agencies/${agencyId}/upload-cover`, formData);
};

// --- Coupons ---

export const getAgencyCoupons = (agencyId: string, signal?: AbortSignal): Promise<{ promotionCoupons?: Partial<PromotionCoupons> }> =>
  apiRequest(`/agencies/${agencyId}/coupons`, { requiresAuth: true, signal });

/** Redeem an agency registration coupon: the agent joins the agency with a Pro plan. */
export const redeemAgentCoupon = (couponCode: string): Promise<RedeemCouponResult<Subscription['tier'], Subscription['status']>> =>
  apiRequest('/agencies/coupons/redeem', { method: 'POST', body: { couponCode }, requiresAuth: true });

/** The signed-in user as the server has them now. */
export const getSignedInUser = (): Promise<{ user?: User }> => apiRequest('/auth/me', { requiresAuth: true });

/** Starts paying for Enterprise; answers with the payment page. The server works the price out itself. */
export const startAgencyPayment = (body: { productId: string; discountCode?: string; amount: number }): Promise<{ paymentUrl?: string; message?: string }> =>
  apiRequest('/payments/create-payment', { method: 'POST', body, requiresAuth: true });

/** Starts Enterprise with a code that covers the whole price. */
export const applyFreeAgencyPlan = (body: { productId: string; discountCode: string }): Promise<unknown> =>
  apiRequest('/payments/apply-free-subscription', { method: 'POST', body, requiresAuth: true });

// --- Members ---

export const getAgencyAgents = async (agencyId: string): Promise<{ agents: Agent[] }> => {
  interface RawMember {
    _id?: string; id?: string; name?: string; email?: string; phone?: string; avatarUrl?: string; role?: string;
    avatarOptions?: string | null; gender?: Agent['gender'];
    stats?: { rating?: number; propertiesSold?: number; activeListings?: number; totalSalesValue?: number };
  }
  const response = await apiRequest<{ agency?: { name?: string; agents?: RawMember[] } }>(`/agencies/${agencyId}`, { requiresAuth: false });
  const agents = (response.agency?.agents || []).map((agent): Agent => ({
    id: agent._id || agent.id || '',
    userId: agent._id || agent.id || '',
    name: agent.name || '',
    email: agent.email || '',
    phone: agent.phone || '',
    avatarUrl: agent.avatarUrl,
    avatarOptions: agent.avatarOptions || null,
    gender: agent.gender || 'male',
    role: agent.role || 'agent',
    agencyName: response.agency?.name,
    rating: agent.stats?.rating || 0,
    totalReviews: 0,
    propertiesSold: agent.stats?.propertiesSold || 0,
    activeListings: agent.stats?.activeListings || 0,
    totalSalesValue: agent.stats?.totalSalesValue || 0,
  } as Agent));
  return { agents };
};

export const addAgentToAgency = (agencyId: string, agentUserId: string): Promise<ApiAck> =>
  apiRequest(`/agencies/${agencyId}/agents`, { method: 'POST', body: { agentUserId }, requiresAuth: true, encryptResponse: true });

export const removeAgentFromAgency = (agencyId: string, agentId: string): Promise<ApiAck> =>
  apiRequest(`/agencies/${agencyId}/agents/${agentId}`, { method: 'DELETE', requiresAuth: true, encryptResponse: true });

export const addAgencyAdmin = (agencyId: string, userId: string): Promise<ApiAck> =>
  apiRequest(`/agencies/${agencyId}/admins`, { method: 'POST', body: { userId }, requiresAuth: true, encryptResponse: true });

export const removeAgencyAdmin = (agencyId: string, userId: string): Promise<ApiAck> =>
  apiRequest(`/agencies/${agencyId}/admins/${userId}`, { method: 'DELETE', requiresAuth: true, encryptResponse: true });

// --- Joining ---

export const joinAgencyByInvitationCode = (invitationCode: string, agencyId?: string): Promise<ApiAck & { agency?: AgencyDetail }> =>
  apiRequest('/agencies/join-by-code', { method: 'POST', body: { invitationCode, agencyId }, requiresAuth: true, encryptResponse: true });

export const verifyInvitationCode = (agencyId: string, code: string): Promise<{ valid: boolean; message?: string }> =>
  apiRequest(`/agencies/${agencyId}/verify-code`, { method: 'POST', body: { code }, requiresAuth: true, encryptResponse: true });

export const findAgencyByInvitationCode = (code: string): Promise<{ success: boolean; agency: AgencyDetail }> =>
  apiRequest('/agencies/find-by-code', { method: 'POST', body: { code }, requiresAuth: true, encryptResponse: true });

export const createJoinRequest = (agencyId: string, message?: string): Promise<ApiAck & { joinRequest?: JoinRequest }> =>
  apiRequest('/agency-join-requests', { method: 'POST', body: { agencyId, message }, requiresAuth: true, encryptResponse: true });

/** The signed-in agent's own join requests, each with its agency. */
export const getAgentJoinRequests = (signal?: AbortSignal): Promise<{ joinRequests?: AgentJoinRequest[] }> =>
  apiRequest('/agency-join-requests/my-requests', { requiresAuth: true, signal });

export const getAgencyJoinRequests = (agencyId: string): Promise<{ joinRequests: JoinRequest[] }> =>
  apiRequest(`/agency-join-requests/agency/${agencyId}`, { requiresAuth: true, encryptResponse: true });

export const approveJoinRequest = (requestId: string): Promise<ApiAck> =>
  apiRequest(`/agency-join-requests/${requestId}/approve`, { method: 'PUT', requiresAuth: true, encryptResponse: true });

export const rejectJoinRequest = (requestId: string): Promise<ApiAck> =>
  apiRequest(`/agency-join-requests/${requestId}/reject`, { method: 'PUT', requiresAuth: true, encryptResponse: true });

export const cancelJoinRequest = (requestId: string): Promise<ApiAck> =>
  apiRequest(`/agency-join-requests/${requestId}`, { method: 'DELETE', requiresAuth: true, encryptResponse: true });

// --- Featured subscription ---

export interface FeaturedSubscription {
  status?: 'active' | 'trial' | 'expired' | 'canceled' | 'cancelled' | 'past_due';
  interval?: string;
  startDate?: string;
  currentPeriodEnd?: string;
  trialEndDate?: string;
  cancelAtPeriodEnd?: boolean;
  isTrial?: boolean;
  price?: number;
  discountApplied?: number;
  appliedCouponCode?: string;
}

/** The agency's featured status, sent with its plan (it can be featured without one). */
export interface FeaturedAgencyStatus {
  isFeatured?: boolean;
  daysRemaining?: number;
  featuredEndDate?: string;
}

export const createFeaturedSubscription = (
  agencyId: string,
  data: { interval?: string; couponCode?: string; startTrial?: boolean },
): Promise<ApiAck & { requiresPayment?: boolean; finalPrice?: number; subscription?: FeaturedSubscription }> =>
  apiRequest(`/agencies/${agencyId}/featured-subscription`, { method: 'POST', body: data, requiresAuth: true, encryptResponse: true });

export const getFeaturedSubscription = (agencyId: string): Promise<{ subscription?: FeaturedSubscription | null; agency?: FeaturedAgencyStatus; isFeatured?: boolean }> =>
  // Public, but the people who run the agency also see how it was paid.
  apiRequest(`/agencies/${agencyId}/featured-subscription`, { requiresAuth: true });

export const cancelFeaturedSubscription = (agencyId: string, immediately = false): Promise<ApiAck> =>
  apiRequest(`/agencies/${agencyId}/featured-subscription`, { method: 'DELETE', body: { immediately }, requiresAuth: true, encryptResponse: true });

export const confirmFeaturedPayment = (
  agencyId: string,
  data: { paymentSubscriptionId: string; externalCustomerId: string },
): Promise<ApiAck> =>
  apiRequest(`/agencies/${agencyId}/featured-subscription/confirm-payment`, { method: 'POST', body: data, requiresAuth: true, encryptResponse: true });

export const applyFeaturedCoupon = (agencyId: string, couponCode: string): Promise<ApiAck> =>
  apiRequest(`/agencies/${agencyId}/featured-subscription/apply-coupon`, { method: 'POST', body: { couponCode }, requiresAuth: true, encryptResponse: true });

// --- Agent self-service ---

/** What `POST /agents/leave-agency` returns (agencyController.leaveAgency). */
export interface LeaveAgencyResult {
  message: string;
  /** True when the agency-paid subscription was taken away on leaving. */
  subscriptionRevoked: boolean;
  user: { id: string; agencyId: null; agencyName: string };
  /** The agent's own subscription after leaving, when they have one. */
  subscription?: {
    tier: Subscription['tier'];
    status: Subscription['status'];
    listingsLimit: number;
    savedSearchesLimit: number;
    promotionCoupons: { monthly: number; available: number; used: number; rollover: number };
  };
}

export const leaveAgency = (): Promise<LeaveAgencyResult> =>
  apiRequest('/agents/leave-agency', { method: 'POST', requiresAuth: true, encryptResponse: true });

/** The monthly listing allowance of the agency agent plan (set by admins on the product). */
export async function getAgentListingsLimit(): Promise<number | null> {
  const data = await apiRequest<{ products?: Array<{ productId?: string; listingsLimit?: number }> }>('/products?role=agent');
  return data.products?.find(p => p.productId === 'agency_agent_yearly')?.listingsLimit || null;
}
