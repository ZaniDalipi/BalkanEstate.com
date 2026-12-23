/**
 * Promotion requests. Each sends what its screen has always sent: the picker and
 * the history dialog as plain requests, My Promotions' list and auto-extend
 * calls with an encrypted response.
 */
import { apiRequest } from '@/src/infrastructure/api';
import type {
  AgencyAllocation, CouponValidationResult, PromotionCheckoutParams, PromotionCheckoutResponse,
  PromotionHistoryResponse, PromotionTiersResponse, PurchasePromotionParams,
} from '@/src/shared/types';
import type { BackendPromotion } from '../domain/promotionTypes';

// --- The promotion picker ---

export const getPromotionTiers = (): Promise<PromotionTiersResponse> => apiRequest('/promotions/tiers');

/** The agency's monthly allowance; refused for anyone who does not own an agency. */
export const getAgencyAllocation = (): Promise<{ allocation: AgencyAllocation }> =>
  apiRequest('/promotions/agency/allocation', { requiresAuth: true });

export interface PurchaseResult {
  success?: boolean;
  /** The agency's coupon counters after using the allowance. */
  promotionCoupons?: unknown;
}

export const purchasePromotion = (params: PurchasePromotionParams): Promise<PurchaseResult> =>
  apiRequest('/promotions', { method: 'POST', body: params, requiresAuth: true });

export const createPromotionCheckout = (params: PromotionCheckoutParams): Promise<PromotionCheckoutResponse> =>
  apiRequest('/promotions/checkout', { method: 'POST', body: params, requiresAuth: true });

interface CouponReply {
  valid: boolean;
  discount?: number;
  discountType?: 'percentage' | 'fixed';
  discountValue?: number;
  message?: string;
  error?: string;
}

/** Checks a coupon against a tier and price. Never throws: a failure is an invalid coupon. */
export const validateCoupon = async (
  couponCode: string,
  promotionTier: string,
  price: number,
  duration?: number,
): Promise<CouponValidationResult> => {
  try {
    const reply = await apiRequest<CouponReply>('/coupons/validate', {
      method: 'POST',
      body: { couponCode, promotionTier, price, duration },
      requiresAuth: true,
    });
    return {
      isValid: reply.valid === true,
      discount: reply.discount || 0,
      discountType: reply.discountType || 'fixed',
      discountValue: reply.discountValue || 0,
      message: reply.valid ? `Coupon applied: ${couponCode.toUpperCase()}` : reply.error || reply.message || 'Invalid coupon',
    };
  } catch (error) {
    return {
      isValid: false,
      discount: 0,
      discountType: 'fixed',
      discountValue: 0,
      message: (error instanceof Error && error.message) || 'Failed to validate coupon',
    };
  }
};

export interface ExtensionResult {
  success: boolean;
  url?: string;
  newEndDate?: string;
  isFree?: boolean;
}

/** Extends the running promotion of a listing (or a promotion, by its id). */
export const extendPromotion = (params: { promotionId?: string; propertyId?: string; duration: number; couponCode?: string }): Promise<ExtensionResult> => {
  const id = params.promotionId || params.propertyId;
  if (!id) return Promise.reject(new Error('Either promotionId or propertyId is required'));
  return apiRequest(`/promotions/${id}/extend`, {
    method: 'POST',
    body: { duration: params.duration, couponCode: params.couponCode },
    requiresAuth: true,
  });
};

export const addUrgentBadge = (promotionId: string, couponCode?: string): Promise<{ success: boolean; isFree?: boolean }> =>
  apiRequest(`/promotions/${promotionId}/add-urgent`, {
    method: 'POST',
    body: couponCode ? { couponCode } : undefined,
    requiresAuth: true,
  });

// --- History ---

export const getPromotionHistory = (propertyId: string): Promise<Partial<PromotionHistoryResponse>> =>
  apiRequest(`/promotions/property/${propertyId}/history`, { requiresAuth: true });

// --- My Promotions ---

export const getMyPromotions = (): Promise<{ promotions?: BackendPromotion[] }> =>
  apiRequest('/promotions', { requiresAuth: true, encryptResponse: true });

export const updateAutoExtend = (promotionId: string, settings: { autoExtend: boolean; autoExtendDuration?: number }): Promise<{ success: boolean; message: string }> =>
  apiRequest(`/promotions/${promotionId}/auto-extend`, { method: 'PUT', body: settings, requiresAuth: true, encryptResponse: true });

export const getAutoExtendCheckout = (promotionId: string): Promise<{ success: boolean; url?: string }> =>
  apiRequest(`/promotions/${promotionId}/auto-extend-checkout`, { requiresAuth: true, encryptResponse: true });
