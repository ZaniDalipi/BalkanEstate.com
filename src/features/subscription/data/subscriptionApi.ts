/**
 * Subscription requests: the plans, the signed-in user's subscription and what
 * can be done with it, the agency owner's team codes, and reactivation.
 */
import { apiRequest } from '@/src/infrastructure/api/httpClient';
import { errorStatus } from '@/src/infrastructure/api/apiErrors';
import type { AgencyAnswer, AgencyCouponsAnswer } from '../domain/agencyTeam';
import type { ProductData, SubscriptionData } from '../domain/subscriptionTypes';

export type ProductRole = 'seller' | 'buyer' | 'agent';

/** The plans offered to a role. Sent with the token when there is one. */
export async function getProducts(role: ProductRole, withToken = false): Promise<ProductData[]> {
  const data = await apiRequest<{ products?: ProductData[] }>(`/products?role=${role}`, { requiresAuth: withToken });
  return data.products || [];
}

/** The answer, or null when the server refused; a lost connection still throws. */
export async function unlessRefused<T>(request: Promise<T>): Promise<T | null> {
  try {
    return await request;
  } catch (error) {
    if (errorStatus(error) !== undefined) return null;
    throw error;
  }
}

/** The plans offered to a role; an empty list when the server refuses (a lost connection still throws). */
export async function getProductsOrEmpty(role: ProductRole, withToken = false): Promise<ProductData[]> {
  return (await unlessRefused(getProducts(role, withToken))) ?? [];
}

/** The signed-in user's subscription, or null without one. */
export async function getCurrentSubscription(): Promise<SubscriptionData | null> {
  const data = await apiRequest<{ subscription?: SubscriptionData | null }>('/subscriptions/current', { requiresAuth: true });
  return data.subscription || null;
}

/** Stop renewing (the plan runs until its expiry date). */
export const cancelSubscription = (subscriptionId: string): Promise<unknown> =>
  apiRequest(`/subscriptions/${subscriptionId}/cancel`, { method: 'POST', requiresAuth: true });

/** Renew again (undoes a cancellation). */
export const restoreSubscription = (subscriptionId: string): Promise<unknown> =>
  apiRequest(`/subscriptions/${subscriptionId}/restore`, { method: 'POST', requiresAuth: true });

/** Ask the team for a higher listing limit. */
export const requestMoreListings = (message: string): Promise<unknown> =>
  apiRequest('/subscriptions/request-more-listings', { method: 'POST', body: { message }, requiresAuth: true });

/**
 * The signed-in user as the server has them now (the same request as the
 * agencies feature's `getSignedInUser`; one shared request comes with auth, B8g).
 */
export const getSignedInUser = <U>(): Promise<{ user?: U }> => apiRequest('/auth/me', { requiresAuth: true });

/** Recount the user's listings on the server. */
export const syncListingStats = (): Promise<unknown> =>
  apiRequest('/auth/sync-stats', { method: 'POST', requiresAuth: true });

/** The agency, as its owner sees it. */
export async function getOwnedAgency(agencyId: string): Promise<AgencyAnswer> {
  const data = await apiRequest<{ agency: AgencyAnswer }>(`/agencies/${agencyId}`, { requiresAuth: true });
  return data.agency;
}

/** The agency's agent invitation coupons and promotion coupons. */
export const getAgencyTeamCoupons = (agencyId: string): Promise<AgencyCouponsAnswer> =>
  apiRequest(`/agencies/${agencyId}/coupons`, { requiresAuth: true });

/** New agent invitation coupons. */
export const generateAgentCoupons = (agencyId: string): Promise<unknown> =>
  apiRequest(`/agencies/${agencyId}/coupons/generate`, { method: 'POST', requiresAuth: true });

/** Email the promotion coupons to the owner. */
export const sendPromotionCouponsEmail = (agencyId: string): Promise<unknown> =>
  apiRequest(`/agencies/${agencyId}/coupons/send-promotion-email`, { method: 'POST', requiresAuth: true });

/** Renew the expired plan without a new payment. */
export const reactivateSubscription = (productId: string): Promise<unknown> =>
  apiRequest('/payments/reactivate-subscription', { method: 'POST', body: { productId }, requiresAuth: true });
