/**
 * Coupon checks the agency pages make before paying. The two callers send the
 * bodies they always sent: the featured-plan dialog checks a code against a
 * price, the enterprise payment page a discount code against the plan.
 */
import { apiRequest } from '@/src/infrastructure/api';

export interface CouponValidation {
  valid?: boolean;
  finalPrice?: number;
  discount?: number;
  discountPercent?: number;
  discountAmount?: number;
  message?: string;
  error?: string;
}

export const validateCouponForPrice = (body: { couponCode: string; price: number; tier: string }): Promise<CouponValidation> =>
  apiRequest('/coupons/validate', { method: 'POST', body, requiresAuth: true });

/** What the server answers for a discount code on a plan: the price it will charge. */
export interface PlanCodeValidation {
  valid?: boolean;
  message?: string;
  discount?: { finalPrice: number };
}

export const validateCodeForPlan = (body: { code: string; planId: string; purchaseAmount: number }): Promise<PlanCodeValidation> =>
  apiRequest('/discount-codes/validate', { method: 'POST', body, requiresAuth: true });
