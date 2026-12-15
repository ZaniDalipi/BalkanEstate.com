/**
 * Coupon checks the agency pages make before paying. The two callers send the
 * bodies they always sent: the featured-plan dialog checks a code against a
 * price, the enterprise payment page against a product.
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

export const validateCouponForProduct = (body: { code: string; productId: string }): Promise<CouponValidation> =>
  apiRequest('/coupons/validate', { method: 'POST', body, requiresAuth: true });
