/**
 * Paying for (or, with Enterprise already active, confirming) the agency the
 * creation form filled in: the plan, the price after a coupon, and the message
 * once the agency exists.
 */
import type { EnterprisePlan } from './enterprisePlan';

/** The creation form's answers, held until payment (as the form stored them). */
export interface PendingAgencyData {
  name: string;
  city?: string;
  country?: string;
  phone?: string;
  email?: string;
  licenseNumber?: string;
  yearsInBusiness?: string | number;
  [field: string]: unknown;
}

export interface CheckoutPlan extends EnterprisePlan {
  features: string[];
}

/** Shown until (or when) the Enterprise product cannot be read. */
export const DEFAULT_CHECKOUT_PLAN: CheckoutPlan = {
  name: 'Enterprise',
  price: 999,
  interval: 'year',
  productId: 'seller_enterprise_yearly',
  features: [
    '750 Active Listings',
    'Create & Manage Your Agency',
    '5 Agent Invitation Coupons',
    'Unlimited Saved Searches',
    'Full Analytics Dashboard',
    'Priority Support',
    '10 Monthly Promotion Coupons',
    'Team Management Tools',
  ],
};

/** How much a code takes off, in whole percent, from the price the server will charge (only for showing). */
export const percentOff = (price: number, finalPrice: number): number =>
  price > 0 ? Math.round((1 - finalPrice / price) * 100) : 0;

interface PayingUser {
  subscription?: { tier?: string } | null;
  subscriptionPlan?: string | null;
  subscriptionStatus?: string | null;
  isEnterpriseTier?: boolean;
}

/** An active Enterprise (agency owner) plan: the agency is created without paying again. */
export const canSkipAgencyPayment = (user: PayingUser | null | undefined): boolean => {
  const plan = user?.subscriptionPlan?.toLowerCase();
  const enterprise = user?.subscription?.tier === 'agency_owner' || !!plan?.includes('enterprise') || !!plan?.includes('agency') || !!user?.isEnterpriseTier;
  const active = ['active', 'trial', 'grace'].includes(user?.subscriptionStatus ?? '');
  return enterprise && active;
};

/** The form's answers as the create request sends them (years as a number). */
export const agencyForCreate = (pending: PendingAgencyData): Record<string, unknown> => ({
  ...pending,
  yearsInBusiness: pending.yearsInBusiness ? parseInt(String(pending.yearsInBusiness)) : undefined,
});

/** The confirmation once the agency exists, with where its agent codes went. */
export const agencyCreatedMessage = (
  name: string,
  agentCoupons?: { generated?: boolean; emailSent?: boolean; codes?: { code: string }[] },
): string => {
  let msg = `Your agency "${name}" has been created successfully!`;
  if (agentCoupons?.generated) {
    if (agentCoupons.emailSent) msg += ' 5 agent registration codes have been sent to your email.';
    else msg += ` Your 5 agent codes: ${agentCoupons.codes?.map(c => c.code).join(', ') || '(check agency dashboard)'}`;
  }
  return msg;
};
