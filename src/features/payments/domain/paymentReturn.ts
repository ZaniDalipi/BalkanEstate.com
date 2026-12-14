/** Pure rules for the page the payment provider returns to. */

export type PaymentProvider = 'paysera' | 'web';

export interface PaidSubscription {
  plan: string;
  expiresAt: string;
  status: string;
}

/** The server's answer to a payment verification. */
export interface VerifyPaymentResponse {
  success: boolean;
  paymentStatus: string;
  provider?: PaymentProvider;
  customerEmail?: string;
  amountTotal?: number;
  orderId?: string;
  subscription?: PaidSubscription;
  message?: string;
}

/** What the page shows about the payment. */
export interface PaymentDetails {
  paymentStatus?: string;
  amountTotal?: number;
  customerEmail?: string;
  provider?: PaymentProvider;
  orderId?: string;
  subscription?: PaidSubscription;
}

/** The URL parameters the provider returns with. */
export interface PaymentReturnParams {
  sessionId: string | null;
  orderId: string | null;
  provider: PaymentProvider | null;
}

export const readPaymentReturn = (params: URLSearchParams): PaymentReturnParams => ({
  sessionId: params.get('session_id'),
  orderId: params.get('order_id'),
  provider: params.get('provider') as PaymentProvider | null,
});

/** A verification still waiting for the provider's webhook is shown as paid, with the plan "activating". */
export function paymentDetailsFrom(result: VerifyPaymentResponse): PaymentDetails {
  const pending = result.paymentStatus === 'pending_confirmation';
  return {
    paymentStatus: pending ? 'paid' : result.paymentStatus,
    amountTotal: result.amountTotal,
    customerEmail: result.customerEmail,
    provider: result.provider,
    orderId: result.orderId,
    subscription: result.subscription || (pending ? { plan: 'Pro Monthly', status: 'activating', expiresAt: '' } : undefined),
  };
}

/** Enterprise and agency plans create the agency the user filled in before paying. */
export const isAgencyPlan = (plan: string | undefined): boolean => {
  const name = plan?.toLowerCase();
  return Boolean(name?.includes('enterprise') || name?.includes('agency'));
};

export interface TeamCoupon {
  code: string;
  expiresAt: string;
}

/** The team invitation codes still available, from the created agency. */
export function availableTeamCoupons(coupons: unknown): TeamCoupon[] {
  if (!Array.isArray(coupons)) return [];
  return coupons
    .filter((c): c is { code: string; expiresAt: string; status?: string } => typeof c === 'object' && c !== null && (c as { status?: unknown }).status === 'available')
    .map((c) => ({ code: c.code, expiresAt: c.expiresAt }));
}
