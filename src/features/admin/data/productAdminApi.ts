/** Admin › Pricing: the products on sale. */
import { apiRequest } from '@/src/infrastructure/api';

export interface Product {
  id: string;
  productId: string;
  name: string;
  description?: string;
  type: string;
  tier: string;
  price: number;
  currency: string;
  billingPeriod: string;
  durationDays: number;
  features: string[];
  targetRole: string;
  displayOrder: number;
  badge?: string;
  badgeColor?: string;
  highlighted: boolean;
  isActive: boolean;
  isVisible: boolean;
  hasFreeTrial: boolean;
  trialPeriodDays?: number;
  gracePeriodDays: number;
  listingsLimit: number;
  promotionCoupons: number;
  premiumCoupons: number;
  highlightedCoupons: number;
  featuredCoupons: number;
  agentCoupons: number;
  aiMessagesLimit: number;
  aiInsightsLimit: number;
  imageDescriptionLimit: number;
  savedSearchesLimit: number;
  /** Residence Pass: buildings included per residence. */
  includedBuildings?: number;
  /** Agency plan: free residences per subscription year. */
  residencesPerYear?: number;
  earlyAccessListings?: boolean;
  advancedMarketInsights?: boolean;
  externalProductId?: string;
  externalPriceId?: string;
  // Agency/Enterprise features
  maxActiveSubscriptions?: number;
  cardStyle?: {
    backgroundColor?: string;
    borderColor?: string;
    textColor?: string;
  };
}

export const getProducts = async (): Promise<{ products: Product[] }> => {
  return apiRequest('/products/admin/all', {
    requiresAuth: true,
  });
};

export const updateProduct = async (
  productId: string,
  data: Partial<Product>
): Promise<{ product: Product }> => {
  return apiRequest(`/products/admin/${productId}`, {
    method: 'PUT',
    body: data,
    requiresAuth: true,
  });
};

export const toggleProductStatus = async (productId: string): Promise<{ product: Product }> => {
  return apiRequest(`/products/admin/${productId}/status`, {
    method: 'PATCH',
    requiresAuth: true,
  });
};

export const toggleProductVisibility = async (productId: string): Promise<{ product: Product }> => {
  return apiRequest(`/products/admin/${productId}/visibility`, {
    method: 'PATCH',
    requiresAuth: true,
  });
};
