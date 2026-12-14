import { describe, expect, it } from 'vitest';
import {
  billingKey, checkoutPrice, codeCheckPlanId, discountCodeProblem, isFreeCheckout, isPaymentConfirmed,
  paymentProductId, sanitizeDiscountCode, subscriptionConflict,
} from '../domain/checkout';
import { detectPaymentCountry, paymentLanguage } from '../domain/paymentCountry';
import { availableTeamCoupons, isAgencyPlan, paymentDetailsFrom, readPaymentReturn } from '../domain/paymentReturn';

describe('checkout prices', () => {
  it('applies the plan discount, then a validated code price', () => {
    expect(checkoutPrice(20, 0, null)).toEqual({ finalPrice: 20, savings: 0 });
    expect(checkoutPrice(20, 25, null)).toEqual({ finalPrice: 15, savings: 5 });
    expect(checkoutPrice(20, 25, { valid: true, discountAmount: 8, finalPrice: 12 })).toEqual({ finalPrice: 12, savings: 8 });
    // A code without an amount, or an invalid one, changes nothing.
    expect(checkoutPrice(20, 0, { valid: true, finalPrice: 1 })).toEqual({ finalPrice: 20, savings: 0 });
    expect(checkoutPrice(20, 0, { valid: false, discountAmount: 5, finalPrice: 15 })).toEqual({ finalPrice: 20, savings: 0 });
  });

  it('treats anything under a cent as free', () => {
    expect(isFreeCheckout(0)).toBe(true);
    expect(isFreeCheckout(0.009)).toBe(true);
    expect(isFreeCheckout(0.01)).toBe(false);
  });
});

describe('discount codes', () => {
  it('keeps only letters, digits, hyphens and underscores, 50 at most', () => {
    expect(sanitizeDiscountCode('ab c-1_!')).toBe('abc-1_');
    expect(sanitizeDiscountCode('x'.repeat(60))).toHaveLength(50);
  });

  it('names the problem before a code is sent', () => {
    expect(discountCodeProblem('', 10)).toBe('payment:checkout.enterDiscountCode');
    expect(discountCodeProblem('AB', 10)).toBe('payment:errors.invalidCodeFormat');
    expect(discountCodeProblem('BAD CODE', 10)).toBe('payment:errors.invalidCodeFormat');
    expect(discountCodeProblem('GOOD_1', -1)).toBe('payment:errors.invalidPlanPrice');
    expect(discountCodeProblem('GOOD_1', 0)).toBeNull();
  });
});

describe('product ids', () => {
  it('uses the given id, else one from the plan name and interval', () => {
    expect(codeCheckPlanId('x_plan', 'Agent', 'month')).toBe('x_plan');
    expect(codeCheckPlanId(undefined, 'Buyer Plus', 'year')).toBe('buyer_yearly');
    expect(codeCheckPlanId(undefined, 'Private Seller', 'month')).toBe('seller_pro_monthly');
    expect(codeCheckPlanId(undefined, 'Agent Pro', 'year')).toBe('agent_pro_yearly');
    expect(codeCheckPlanId(undefined, 'Buyer', 'once')).toBeUndefined();
  });

  it('checks codes for Enterprise against the yearly seller plan, but pays a timed Enterprise id', () => {
    expect(codeCheckPlanId(undefined, 'Enterprise', 'year')).toBe('seller_enterprise_yearly');
    expect(paymentProductId(undefined, 'Enterprise', 'year', 1700)).toBe('enterprise_tier_1700');
  });

  it('pays the monthly buyer plan when nothing matches', () => {
    expect(paymentProductId(undefined, 'Featured listing', 'once', 1)).toBe('buyer_monthly');
    expect(codeCheckPlanId(undefined, 'Featured listing', 'once')).toBeUndefined();
  });
});

describe('subscription conflicts', () => {
  it('only an active subscription can conflict', () => {
    expect(subscriptionConflict(null, 'a', 'month').hasConflict).toBe(false);
    expect(subscriptionConflict({ subscriptionPlan: 'seller_pro_monthly', subscriptionStatus: 'expired' }, 'seller_pro_monthly', 'month').hasConflict).toBe(false);
  });

  it('flags the same plan and yearly to monthly of the same tier', () => {
    const active = (plan: string) => ({ subscriptionPlan: plan, subscriptionStatus: 'active' });
    expect(subscriptionConflict(active('Seller_Pro_Monthly'), 'seller_pro_monthly', 'month')).toMatchObject({ isSamePlan: true, messageKey: 'payment:subscription.alreadyActive' });
    expect(subscriptionConflict(active('seller_pro_yearly'), 'seller_pro_monthly', 'month')).toMatchObject({ isDowngrade: true, messageKey: 'payment:subscription.cancelYearlyFirst' });
    expect(subscriptionConflict(active('seller_pro_monthly'), 'seller_pro_yearly', 'year').hasConflict).toBe(false);
    expect(subscriptionConflict(active('buyer_yearly'), 'seller_pro_monthly', 'month').hasConflict).toBe(false);
  });
});

describe('payment status and billing', () => {
  it('confirms a paid session or an active subscription', () => {
    expect(isPaymentConfirmed({ success: true, paymentStatus: 'paid' })).toBe(true);
    expect(isPaymentConfirmed({ isSubscribed: true, subscriptionStatus: 'active' })).toBe(true);
    expect(isPaymentConfirmed({ success: true, paymentStatus: 'processing' })).toBe(false);
    expect(isPaymentConfirmed({})).toBe(false);
  });

  it('labels the interval', () => {
    expect(billingKey('year')).toBe('payment:checkout.billedYearly');
    expect(billingKey('month')).toBe('payment:checkout.billedMonthly');
    expect(billingKey('once')).toBe('payment:checkout.billedOnce');
  });
});

describe('payment country', () => {
  it('prefers the profile country, by name or code', () => {
    expect(detectPaymentCountry('North Macedonia', {})).toBe('MK');
    expect(detectPaymentCountry('rs', {})).toBe('RS');
  });

  it('falls back to the browser language, then a region in the language list, then Greece', () => {
    expect(detectPaymentCountry(undefined, { language: 'sq-AL' })).toBe('AL');
    expect(detectPaymentCountry('Atlantis', { language: 'de-DE', languages: ['de-DE', 'fr-HR'] })).toBe('HR');
    expect(detectPaymentCountry(undefined, { language: 'de-DE', languages: ['de-DE', 'bg'] })).toBe('BG');
    expect(detectPaymentCountry(undefined, { language: 'de-DE', languages: ['de-DE'] })).toBe('GR');
    expect(detectPaymentCountry(undefined, {})).toBe('GR');
  });

  it('sends the browser language without its region', () => {
    expect(paymentLanguage({ language: 'sr-Latn-RS' })).toBe('sr');
    expect(paymentLanguage({})).toBe('en');
  });
});

describe('payment return', () => {
  it('reads the provider parameters', () => {
    expect(readPaymentReturn(new URLSearchParams('session_id=s&provider=web'))).toEqual({ sessionId: 's', orderId: null, provider: 'web' });
  });

  it('shows a payment awaiting confirmation as paid, with the plan activating', () => {
    expect(paymentDetailsFrom({ success: true, paymentStatus: 'pending_confirmation', provider: 'paysera' })).toEqual({
      paymentStatus: 'paid', amountTotal: undefined, customerEmail: undefined, provider: 'paysera', orderId: undefined,
      subscription: { plan: 'Pro Monthly', status: 'activating', expiresAt: '' },
    });
    expect(paymentDetailsFrom({ success: true, paymentStatus: 'open' }).subscription).toBeUndefined();
  });

  it('recognises agency plans and keeps the available team codes', () => {
    expect(isAgencyPlan('Enterprise Yearly')).toBe(true);
    expect(isAgencyPlan('Agency Pro')).toBe(true);
    expect(isAgencyPlan('Seller Pro')).toBe(false);
    expect(isAgencyPlan(undefined)).toBe(false);
    expect(availableTeamCoupons([{ code: 'A', expiresAt: 'x', status: 'available' }, { code: 'B', expiresAt: 'y', status: 'used' }, null])).toEqual([{ code: 'A', expiresAt: 'x' }]);
    expect(availableTeamCoupons(undefined)).toEqual([]);
  });
});
