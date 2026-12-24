/** Admin › Promotion coupons: types, requests and query keys. */
import { apiRequest } from '@/src/infrastructure/api';

// ============================================================================
// Types
// ============================================================================

export interface PromotionCoupon {
  id: string;
  code: string;
  description?: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  validFrom: string;
  validUntil: string;
  status: 'active' | 'expired' | 'disabled';
  maxTotalUses?: number;
  maxUsesPerUser: number;
  currentTotalUses: number;
  applicableTiers: string[];
  applicableDurations: number[];
  minimumPurchaseAmount?: number;
  isPublic: boolean;
  notes?: string;
  createdAt: string;
  usageHistory?: {
    userId: string;
    promotionId: string;
    usedAt: string;
    discountApplied: number;
  }[];
}

export interface CreateCouponData {
  code: string;
  description?: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  validFrom?: string;
  validUntil: string;
  maxTotalUses?: number;
  maxUsesPerUser: number;
  applicableTiers?: string[];
  applicableDurations?: number[];
  minimumPurchaseAmount?: number;
  isPublic: boolean;
  notes?: string;
}

export interface CouponsResponse {
  coupons: PromotionCoupon[];
  total: number;
}

// ============================================================================
// API Functions
// ============================================================================

export async function getPromotionCoupons(): Promise<CouponsResponse> {
  return apiRequest<CouponsResponse>('/coupons', { requiresAuth: true });
}

export async function createPromotionCoupon(
  data: CreateCouponData
): Promise<{ message: string; coupon: PromotionCoupon }> {
  return apiRequest<{ message: string; coupon: PromotionCoupon }>('/coupons', {
    method: 'POST',
    body: data,
    requiresAuth: true,
  });
}

export async function disablePromotionCoupon(id: string): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(`/coupons/${id}`, {
    method: 'DELETE',
    requiresAuth: true,
  });
}

// ============================================================================
// Query Keys
// ============================================================================

export const promotionCouponKeys = {
  all: ['promotion-coupons'] as const,
  list: () => [...promotionCouponKeys.all, 'list'] as const,
  detail: (id: string) => [...promotionCouponKeys.all, 'detail', id] as const,
  validate: (code: string) => [...promotionCouponKeys.all, 'validate', code] as const,
};
