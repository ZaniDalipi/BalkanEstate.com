import { describe, expect, it } from 'vitest';
import type { Property } from '@/src/shared/types/models';
import {
  AGENT_RECOMMENDATIONS,
  isPromotionActive,
  priorityScore,
  rankByPromotion,
  recommendationFor,
  rotationSlot,
} from '../domain/promotionPriority';

const NOW = 1_800_000_000_000;
const listing = (id: string, over: Partial<Property> = {}) => ({ id, ...over }) as Property;
const promoted = (id: string, tier: Property['promotionTier'], over: Partial<Property> = {}) =>
  listing(id, { isPromoted: true, promotionTier: tier, promotionEndDate: Date.now() + 60_000, ...over });

describe('promotion priority', () => {
  it('rotates premium every 2 hours, highlight every hour and featured every half hour', () => {
    expect(rotationSlot(undefined, 5, 'premium')).toBe(0);
    expect(rotationSlot('abc', 4, 'premium')).toBe(rotationSlot('abc', 5, 'premium'));
    expect(rotationSlot('abc', 6, 'premium') - rotationSlot('abc', 5, 'premium')).toBe(1);
    expect(rotationSlot('abc', 6, 'highlight') - rotationSlot('abc', 5, 'highlight')).toBe(1);
    expect(rotationSlot('abc', 6, 'featured') - rotationSlot('abc', 5, 'featured')).toBe(2);
    expect(rotationSlot('abc', 23, 'featured')).toBeLessThan(1000);
  });

  it('counts a promotion while it is promoted with an end date ahead', () => {
    expect(isPromotionActive(listing('a', { isPromoted: true, promotionEndDate: NOW + 1 }), NOW)).toBe(true);
    expect(isPromotionActive(listing('a', { isPromoted: true, promotionEndDate: NOW }), NOW)).toBe(false);
    expect(isPromotionActive(listing('a', { isPromoted: true }), NOW)).toBe(false);
    expect(isPromotionActive(listing('a', { promotionEndDate: NOW + 1 }), NOW)).toBe(false);
  });

  it('gives the same line to the same listing, from its tier', () => {
    expect(recommendationFor('featured', undefined)).toBeUndefined();
    const line = recommendationFor('premium', 'listing-7');
    expect(AGENT_RECOMMENDATIONS.premium).toContain(line);
    expect(recommendationFor('premium', 'listing-7')).toBe(line);
  });

  it('scores the tier plus the urgent bonus, and the standard score otherwise', () => {
    expect(priorityScore(promoted('p', 'premium', { hasUrgentBadge: true }))).toBe(105);
    expect(priorityScore(promoted('h', 'highlight'))).toBe(70);
    expect(priorityScore(promoted('x', undefined))).toBe(10);
    expect(priorityScore(listing('s', { hasUrgentBadge: true }))).toBe(10);
  });

  it('ranks by score, then rotation within a tier, then newest renewed first', () => {
    const ranked = rankByPromotion([
      listing('old', { createdAt: 1 }),
      promoted('f', 'featured'),
      listing('renewed', { lastRenewed: 9, createdAt: 0 }),
      promoted('p', 'premium'),
    ], 12);
    expect(ranked.map((p) => p.id)).toEqual(['p', 'f', 'renewed', 'old']);
    expect(ranked.map((p) => p.isCurrentlyFeatured)).toEqual([true, true, false, false]);
    expect(ranked[2].agentRecommendation).toBeUndefined();
    expect(AGENT_RECOMMENDATIONS.featured).toContain(ranked[1].agentRecommendation);
  });
});
