import { describe, expect, it } from 'vitest';
import { draftOf, planOptions, planStateOf, problemWith, usualExpiry } from './planForm';

const now = new Date('2026-06-15T10:00:00Z');
const product = (productId: string, extra = {}) => ({ productId, name: productId, type: 'subscription', tier: 'pro', billingPeriod: 'yearly', isActive: true, ...extra });

describe('planForm', () => {
  it('offers only plans that can be given, and tells same names apart', () => {
    const options = planOptions([
      product('pro_monthly', { name: 'Pro Monthly', billingPeriod: 'monthly' }), product('seller_pro_monthly', { name: 'Pro Monthly', billingPeriod: 'monthly' }),
      product('gold_yearly', { name: 'Gold' }), product('off', { isActive: false }), product('pass', { tier: 'residence' }),
      product('featured_agency_7days', { tier: 'agency' }), product('highlight', { type: 'consumable' }), product('trial', { billingPeriod: 'weekly' }),
    ]);
    expect(options).toEqual([
      { id: 'pro_monthly', label: 'Pro Monthly (pro_monthly)' }, { id: 'seller_pro_monthly', label: 'Pro Monthly (seller_pro_monthly)' }, { id: 'gold_yearly', label: 'Gold' },
    ]);
  });

  it('tells a plan that works from one that is only named', () => {
    const until = '2026-12-01T00:00:00Z';
    expect(planStateOf(null, now)).toBe('none');
    expect(planStateOf({ isSubscribed: true, subscriptionExpiresAt: '2026-06-01T00:00:00Z', subscription: { tier: 'pro' } }, now)).toBe('ended');
    expect(planStateOf({ isSubscribed: true, subscriptionExpiresAt: until, subscription: { tier: 'free' } }, now)).toBe('unfinished');
    expect(planStateOf({ isSubscribed: true, subscriptionExpiresAt: until, subscription: { tier: 'agency_owner' } }, now)).toBe('active');
  });

  it('suggests one period, also at the end of a month', () => {
    expect(usualExpiry('yearly', now)).toBe('2027-06-15');
    expect(usualExpiry('monthly', new Date('2026-01-31T10:00:00Z'))).toBe('2026-02-28');
  });

  it.each([
    [{ plan: '', start: '', expires: '2026-07-01' }, 'noPlan'], [{ plan: 'p', start: '', expires: '' }, 'noExpiry'],
    [{ plan: 'p', start: '', expires: '2026-06-14' }, 'expiryPassed'], [{ plan: 'p', start: '2026-06-16', expires: '2026-07-01' }, 'startInFuture'],
    [{ plan: 'p', start: '', expires: '2036-06-16' }, 'tooLong'], [{ plan: 'p', start: '2026-06-15', expires: '2026-06-15' }, null],
  ])('checks %o', (draft, problem) => { expect(problemWith(draft, now)).toBe(problem); });

  it('reads an account without a plan as empty', () => {
    expect(draftOf({ subscriptionPlan: 'free' })).toEqual({ plan: '', start: '', expires: '' });
  });
});
