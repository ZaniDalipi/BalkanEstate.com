import { apiRequest } from '@/src/infrastructure/api';
import type { Product, PromotionPlan, UserListing } from '../domain/pricingTypes';

/** Every active product: the single source for all pricing tabs (they narrow it client-side). */
export async function fetchProducts(): Promise<Product[]> {
  const data = await apiRequest<{ products?: Product[] }>('/products');
  return data.products || [];
}

export async function fetchPromotionPlans(): Promise<PromotionPlan[]> {
  const data = await apiRequest<{ plans?: PromotionPlan[] }>('/promotion-plans');
  return data.plans || [];
}

interface ListingRow {
  id?: string;
  _id?: string;
  address?: string;
  title?: string;
  price?: number;
  imageUrl?: string;
  images?: string[];
}

export const toUserListing = (p: ListingRow): UserListing => ({
  id: p.id || p._id || '',
  address: p.address || p.title || 'No address',
  price: p.price || 0,
  imageUrl: p.imageUrl || p.images?.[0] || '',
});

/** The signed-in user's listings, as the promotion pickers show them. */
export async function fetchMyListings(): Promise<UserListing[]> {
  const data = await apiRequest<{ properties?: ListingRow[] }>('/properties/my/listings', { requiresAuth: true });
  return (data.properties || []).map(toUserListing);
}
