import { describe, expect, it } from 'vitest';
import type { AgencyAllocation, Property, PromotionTiersResponse } from '@/src/shared/types';
import { basePrice, canUseAllowance, extendedEndDate, finalPrice, hasEnded, tierPrice, type PromotionChoice } from '../domain/promotionPricing';
import { purchaseProblem, purchaseRoute, triesFreeUrgentBadge } from '../domain/purchaseRoute';
import { isEndedPromotionError, promotionTimeline, timeRemaining } from '../domain/promotionTimeline';
import { filterPromoted, toPromotionsOverview } from '../domain/promotionMapper';
import type { BackendPromotion } from '../domain/promotionTypes';

const DAY = 86_400_000;
const tiers = {
  pricing: [
    { tierId: 'featured', duration: 15, price: 6 },
    { tierId: 'featured', duration: 30, price: 10 },
    { tierId: 'premium', duration: 15, price: 20 },
  ],
  urgentModifier: { price: 3 },
} as unknown as PromotionTiersResponse;

const choice = (over: Partial<PromotionChoice> = {}): PromotionChoice => ({
  tier: 'featured', duration: 30, urgent: false, isExtension: false, focusUrgent: false, wantsTierUpgrade: false, ...over,
});
const allocation = (discountPercentage: number, featured = 1) =>
  ({ plan: { discountPercentage }, remaining: { featured, highlight: 0, premium: 0 } }) as unknown as AgencyAllocation;

describe('promotion pricing', () => {
  it('reads the tier price for a length, or 0', () => {
    expect(tierPrice(tiers.pricing, 'featured', 15)).toBe(6);
    expect(tierPrice(tiers.pricing, 'featured', 7)).toBe(0);
  });

  it('adds the urgent badge to a new promotion but never to an extension', () => {
    expect(basePrice(tiers, choice({ urgent: true }))).toBe(13);
    expect(basePrice(tiers, choice({ isExtension: true, currentTier: 'premium', duration: 15, urgent: true }))).toBe(20);
  });

  it('prices the badge alone in urgent mode, and the tier when upgrading', () => {
    expect(basePrice(tiers, choice({ focusUrgent: true, urgent: true }))).toBe(3);
    expect(basePrice(tiers, choice({ focusUrgent: true, urgent: false }))).toBe(0);
    expect(basePrice(tiers, choice({ focusUrgent: true, wantsTierUpgrade: true, tier: 'premium', duration: 15, urgent: true }))).toBe(23);
    expect(basePrice(null, choice())).toBe(0);
  });

  it('takes the agency discount, then the coupon, and never goes below zero', () => {
    const base = { useAllowance: false, tier: 'featured' as const, urgent: false, urgentPrice: 3 };
    expect(finalPrice(10, { ...base, allocation: allocation(50), coupon: null })).toEqual({ original: 10, final: 5, savings: 5 });
    expect(finalPrice(10, { ...base, allocation: null, coupon: { isValid: true, discount: 4 } as never })).toEqual({ original: 10, final: 6, savings: 4 });
    expect(finalPrice(10, { ...base, allocation: null, coupon: { isValid: true, discount: 40 } as never }).final).toBe(0);
  });

  it('charges only the badge when the allowance covers the tier', () => {
    const o = { useAllowance: true, tier: 'featured' as const, urgentPrice: 3, allocation: allocation(50), coupon: null };
    expect(finalPrice(13, { ...o, urgent: true })).toEqual({ original: 13, final: 3, savings: 10 });
    expect(finalPrice(10, { ...o, urgent: false }).final).toBe(0);
  });

  it('allows the allowance only for a tier with some left, and never for an extension', () => {
    expect(canUseAllowance(false, allocation(0, 1), 'featured')).toBe(true);
    expect(canUseAllowance(false, allocation(0, 0), 'featured')).toBe(false);
    expect(canUseAllowance(true, allocation(0, 1), 'featured')).toBe(false);
    expect(canUseAllowance(false, null, 'featured')).toBe(false);
  });

  it('extends from the current end, or from now', () => {
    expect(extendedEndDate(new Date(1_000), 2, 0).getTime()).toBe(1_000 + 2 * DAY);
    expect(extendedEndDate(undefined, 1, 5_000).getTime()).toBe(5_000 + DAY);
  });

  it('says the promotion ended only in urgent mode with a past end date', () => {
    expect(hasEnded(true, new Date(1_000), 2_000)).toBe(true);
    expect(hasEnded(false, new Date(1_000), 2_000)).toBe(false);
    expect(hasEnded(true, undefined, 2_000)).toBe(false);
  });
});

describe('purchase route', () => {
  it('asks for a tier, or for at least one option in urgent mode', () => {
    const c = { tier: null, isExtension: false, focusUrgent: false, wantsTierUpgrade: false, urgent: false };
    expect(purchaseProblem(c)).toBe('Please select a promotion tier');
    expect(purchaseProblem({ ...c, focusUrgent: true })).toBe('Please select at least one option');
    expect(purchaseProblem({ ...c, tier: 'featured' })).toBeNull();
  });

  it('tries the free badge only with a full coupon in urgent mode', () => {
    const c = { focusUrgent: true, wantsTierUpgrade: false, urgent: true, hasProperty: true, finalPrice: 0, couponValid: true };
    expect(triesFreeUrgentBadge(c)).toBe(true);
    expect(triesFreeUrgentBadge({ ...c, finalPrice: 1 })).toBe(false);
    expect(triesFreeUrgentBadge({ ...c, wantsTierUpgrade: true })).toBe(false);
  });

  it('extends, hands back, uses the allowance or checks out', () => {
    const c = { isExtension: false, hasProperty: true, canHandBack: false, useAllowance: false };
    expect(purchaseRoute({ ...c, isExtension: true })).toBe('extend');
    expect(purchaseRoute({ ...c, canHandBack: true })).toBe('handback');
    expect(purchaseRoute({ ...c, hasProperty: false })).toBe('none');
    expect(purchaseRoute({ ...c, useAllowance: true })).toBe('allowance');
    expect(purchaseRoute(c)).toBe('checkout');
  });
});

describe('promotion timeline', () => {
  it('splits the time left and stops at zero', () => {
    expect(timeRemaining(DAY + 3_723_000, 0)).toEqual({ days: 1, hours: 1, minutes: 2, seconds: 3, total: DAY + 3_723_000 });
    expect(timeRemaining(0, 10).total).toBe(0);
  });

  it('reports progress, days left, expiring soon and ended', () => {
    const t = promotionTimeline({ promotionStartDate: 0, promotionEndDate: 10 * DAY, isPromoted: true }, 8 * DAY);
    expect(t).toEqual({ progressPercent: 80, daysRemaining: 2, isExpiringSoon: true, isExpired: false });
    expect(promotionTimeline({ promotionStartDate: 0, promotionEndDate: DAY }, 2 * DAY).isExpired).toBe(true);
    expect(promotionTimeline({ promotionStartDate: 0, promotionEndDate: 10 * DAY, isPromoted: false }, DAY).isExpired).toBe(true);
  });

  it('recognises an ended-promotion error by its message', () => {
    expect(isEndedPromotionError('Promotion has EXPIRED')).toBe(true);
    expect(isEndedPromotionError('Server error')).toBe(false);
  });
});

describe('promotions overview', () => {
  const promo = (id: string, endOffset: number, tier = 'featured', isActive = true) =>
    ({ _id: `promo-${id}`, propertyId: { _id: id, title: id }, promotionTier: tier, startDate: new Date(0).toISOString(), endDate: new Date(DAY * 10 + endOffset).toISOString(), isActive }) as unknown as BackendPromotion;

  it('maps each promotion to a card and counts running, ended and per tier', () => {
    const now = DAY * 10;
    const o = toPromotionsOverview([promo('a', DAY, 'premium'), promo('b', -DAY), promo('c', DAY, 'featured', false)], now);
    expect(o.promotedProperties.map((p) => p.id)).toEqual(['a', 'b', 'c']);
    expect(o.promotions.a._id).toBe('promo-a');
    expect(o.stats).toEqual({ active: 1, expired: 2, total: 3, tierCounts: { premium: 1 } });
  });

  it('skips promotions without a listing', () => {
    expect(toPromotionsOverview([{ _id: 'x', propertyId: null } as unknown as BackendPromotion]).stats.total).toBe(0);
  });

  it('filters the tabs by end date only', () => {
    const list = [{ id: 'a', promotionEndDate: 20 }, { id: 'b', promotionEndDate: 5 }, { id: 'c' }] as Property[];
    expect(filterPromoted(list, 'active', 10).map((p) => p.id)).toEqual(['a']);
    expect(filterPromoted(list, 'expired', 10).map((p) => p.id)).toEqual(['b', 'c']);
    expect(filterPromoted(list, 'all', 10)).toHaveLength(3);
  });
});
