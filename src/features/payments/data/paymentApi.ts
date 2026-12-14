/**
 * Payment requests. The discount code is encrypted in the body, as the server expects.
 * The backend routes payments to the provider for the country (Paysera).
 */
import { apiRequest } from '@/src/infrastructure/api/httpClient';
import { encryptSensitiveFields } from '@/src/infrastructure/api/payloadEncryption';
import type { PaymentStatusAnswer, PlanInterval } from '../domain/checkout';
import type { PaymentProvider, VerifyPaymentResponse } from '../domain/paymentReturn';

export interface DiscountCodeAnswer {
  valid?: boolean;
  message?: string;
  discount?: { discountAmount: number; finalPrice: number };
}

/** Checks a discount code for a plan (no sign-in needed). */
export async function validateDiscountCode(request: { code: string; planId: string | undefined; purchaseAmount: number }): Promise<DiscountCodeAnswer> {
  const body = await encryptSensitiveFields(request, ['code']);
  return apiRequest<DiscountCodeAnswer>('/discount-codes/validate', { method: 'POST', body });
}

/** Activates a plan that a 100% code makes free. */
export async function applyFreeSubscription(request: {
  planName: string;
  planInterval: PlanInterval;
  productId: string | undefined;
  discountCode: string | undefined;
}): Promise<{ subscriptionId?: string }> {
  const body = await encryptSensitiveFields(request, ['discountCode']);
  return apiRequest('/payments/apply-free-subscription', { method: 'POST', body, requiresAuth: true });
}

export interface CheckoutPaymentRequest {
  planName: string;
  planInterval: PlanInterval;
  amount: number;
  productId: string;
  countryCode: string;
  language: string;
  discountCode?: string;
}

export interface CheckoutPaymentAnswer {
  paymentUrl?: string;
  sessionId?: string;
  orderId?: string;
  provider?: string;
}

/** Creates a payment session with the provider; the answer carries the provider's checkout address. */
export async function createCheckoutPayment(request: CheckoutPaymentRequest): Promise<CheckoutPaymentAnswer> {
  const body = await encryptSensitiveFields({ ...request }, ['discountCode']);
  return apiRequest('/payments/create-payment', { method: 'POST', body, requiresAuth: true });
}

/** Asks whether a payment went through: Paysera by its session, other providers by the user's subscription. */
export const checkPaymentStatus = (sessionId: string, provider: string): Promise<PaymentStatusAnswer> =>
  apiRequest(provider === 'paysera' ? `/payments/paysera/verify/${sessionId}` : '/payments/subscription-status', { requiresAuth: true });

/**
 * Verifies the payment the provider returned from (by session id, else order id).
 * When the request fails the payment is reported as waiting for confirmation, since
 * the provider's webhook may not have reached the server yet.
 */
export async function verifyPayment(params: URLSearchParams): Promise<VerifyPaymentResponse> {
  const sessionId = params.get('session_id');
  const orderId = params.get('order_id');
  const provider = params.get('provider') as PaymentProvider | null;

  if (sessionId || orderId) {
    try {
      const endpoint = sessionId ? `/payments/verify-session/${sessionId}` : `/payments/verify-order/${orderId}`;
      const response = await apiRequest<VerifyPaymentResponse>(endpoint, { method: 'GET', requiresAuth: true, encryptResponse: true });
      return { ...response, provider: provider || 'paysera' };
    } catch {
      return {
        success: true,
        paymentStatus: 'pending_confirmation',
        provider: provider || 'paysera',
        message: 'Payment received! Your subscription will be activated shortly.',
      };
    }
  }

  return { success: false, paymentStatus: 'error', message: 'Invalid payment verification parameters' };
}
