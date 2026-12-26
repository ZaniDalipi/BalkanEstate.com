/** Subscription requests: the plans on offer and taking a cancellation back. */
import { apiRequest } from '@/src/shared/api/httpClient';
import { errorStatus } from '@/src/shared/api/apiErrors';
import type { ProductData } from '../domain/subscriptionTypes';

export type ProductRole = 'seller' | 'buyer' | 'agent';

/** The plans offered to a role; an empty list when the server refuses (a lost connection still throws). */
export async function getProductsOrEmpty(role: ProductRole, withToken = false): Promise<ProductData[]> {
  try {
    const data = await apiRequest<{ products?: ProductData[] }>(`/products?role=${role}`, { requiresAuth: withToken });
    return data.products || [];
  } catch (error) {
    if (errorStatus(error) !== undefined) return [];
    throw error;
  }
}

/** Renew the plan without a new payment. */
export const reactivateSubscription = (productId: string): Promise<unknown> =>
  apiRequest('/payments/reactivate-subscription', { method: 'POST', body: { productId }, requiresAuth: true });
