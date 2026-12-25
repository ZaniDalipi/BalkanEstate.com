/**
 * Characterization of the highlighted-properties context before its split:
 * the order (tier score, the urgent bonus, the hourly rotation slot within a
 * tier, newest first among the rest), which promotions count (promoted, with
 * an end date still ahead), the agent recommendations, the tier lists, the
 * featured listing the map shows and stepping through it, the rotation hour
 * checked every minute, the value kept across renders, and the hook outside
 * the provider. Date and the interval are fake.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render } from '@testing-library/react';
import type { Property } from '@/src/shared/types/models';
import HighlightedPropertiesContext, {
  AGENT_RECOMMENDATIONS,
  HighlightedPropertiesProvider,
  PROMOTION_TIER_COLORS,
  PROMOTION_TIER_SCORES,
  URGENT_BONUS,
  useHighlightedProperties,
} from '../presentation/context/HighlightedPropertiesContext';

type Ctx = ReturnType<typeof useHighlightedProperties>;

const NOW = new Date(2026, 0, 15, 9, 59, 30);
const AHEAD = NOW.getTime() + 86_400_000;
const PAST = NOW.getTime() - 1;

const listing = (id: string, over: Partial<Property> = {}) => ({ id, title: id, ...over }) as Property;
const promoted = (id: string, tier: Property['promotionTier'], over: Partial<Property> = {}) =>
  listing(id, { isPromoted: true, promotionTier: tier, promotionEndDate: AHEAD, ...over });

const LISTINGS: Property[] = [
  listing('std-old', { createdAt: 1000 }),
  listing('std-new', { lastRenewed: 5000, createdAt: 10 }),
  promoted('expired', 'premium', { promotionEndDate: PAST, createdAt: 3000 }),
  promoted('prem-a', 'premium'),
  promoted('prem-urgent', 'premium', { hasUrgentBadge: true }),
  promoted('high-a', 'highlight'),
  promoted('high-b', 'highlight'),
  promoted('feat-a', 'featured'),
  promoted('feat-b', 'featured'),
  promoted('no-end', 'featured', { promotionEndDate: undefined }),
  promoted('no-tier', undefined),
  listing('std-none'),
];

let latest: Ctx;
const Probe = () => {
  latest = useHighlightedProperties();
  return null;
};
const mount = (properties: Property[] = LISTINGS) =>
  render(
    <HighlightedPropertiesProvider properties={properties}>
      <Probe />
    </HighlightedPropertiesProvider>,
  );
const order = () =>
  latest.sortedProperties.map((p) => [p.id, p.priorityScore, p.rotationSlot, p.isCurrentlyFeatured, p.agentRecommendation ?? null]);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('HighlightedPropertiesProvider', () => {
  it('exports the tier scores, colours, urgent bonus and recommendations', () => {
    expect({ PROMOTION_TIER_SCORES, PROMOTION_TIER_COLORS, URGENT_BONUS, AGENT_RECOMMENDATIONS }).toMatchSnapshot();
    expect(HighlightedPropertiesContext.Provider).toBeDefined();
  });

  it('orders by tier and urgency, rotates within a tier, and keeps the rest newest first', () => {
    mount();
    expect(latest.currentRotationHour).toBe(9);
    expect(order()).toMatchSnapshot('hour 9');
    expect(latest.sortedProperties[0]).toMatchObject({ id: 'prem-urgent', title: 'prem-urgent', hasUrgentBadge: true });
  });

  it('counts only promoted listings whose end date is still ahead', () => {
    mount();
    const byId = (id: string) => LISTINGS.find((p) => p.id === id) as Property;
    expect(['expired', 'prem-a', 'no-end', 'no-tier', 'std-old'].map((id) => latest.isPropertyPromoted(byId(id))))
      .toEqual([false, true, false, true, false]);
    expect(['expired', 'prem-a', 'prem-urgent', 'high-a', 'feat-a', 'no-tier', 'std-old'].map((id) => latest.getPriorityScore(byId(id))))
      .toEqual([10, 100, 105, 70, 40, 10, 10]);
  });

  it('lists the highlighted listings, each tier, and the recommendations', () => {
    mount();
    expect(latest.highlightedProperties.map((p) => p.id)).toEqual(
      latest.sortedProperties.filter((p) => p.isCurrentlyFeatured).map((p) => p.id),
    );
    expect(latest.highlightedProperties.map((p) => p.id).sort()).toEqual(
      ['feat-a', 'feat-b', 'high-a', 'high-b', 'prem-a', 'prem-urgent'],
    );
    expect(latest.getPropertiesByTier('premium').map((p) => p.id).sort()).toEqual(['prem-a', 'prem-urgent']);
    expect(latest.getPropertiesByTier('highlight').map((p) => p.id).sort()).toEqual(['high-a', 'high-b']);
    expect(latest.getPropertiesByTier('featured').map((p) => p.id).sort()).toEqual(['feat-a', 'feat-b']);
    expect(latest.getRecommendation('high-a')).toMatchSnapshot('high-a recommendation');
    expect(AGENT_RECOMMENDATIONS.highlight).toContain(latest.getRecommendation('high-a'));
    expect(latest.getRecommendation('std-old')).toBeNull();
    expect(latest.getRecommendation('no-tier')).toBeNull();
    expect(latest.getRecommendation('missing')).toBeNull();
  });

  it('steps through the featured listings for the map, wrapping round', () => {
    mount();
    const ids = latest.highlightedProperties.map((p) => p.id);
    expect(latest.currentFeaturedIndex).toBe(0);
    expect(latest.currentMapFeatured?.id).toBe(ids[0]);
    act(() => latest.navigateToNextFeatured());
    expect(latest.currentFeaturedIndex).toBe(1);
    expect(latest.currentMapFeatured?.id).toBe(ids[1]);
    act(() => latest.navigateToPrevFeatured());
    act(() => latest.navigateToPrevFeatured());
    expect(latest.currentFeaturedIndex).toBe(ids.length - 1);
    expect(latest.currentMapFeatured?.id).toBe(ids[ids.length - 1]);
    act(() => latest.navigateToNextFeatured());
    expect(latest.currentFeaturedIndex).toBe(0);
  });

  it('has no featured listing without promotions, and stepping does nothing', () => {
    mount([listing('a', { createdAt: 1 }), listing('b', { createdAt: 2 })]);
    expect(latest.sortedProperties.map((p) => p.id)).toEqual(['b', 'a']);
    expect(latest.highlightedProperties).toEqual([]);
    expect(latest.currentMapFeatured).toBeNull();
    act(() => latest.navigateToNextFeatured());
    act(() => latest.navigateToPrevFeatured());
    expect(latest.currentFeaturedIndex).toBe(0);
  });

  it('checks the hour every minute and re-orders when it changes; refresh reads the clock', () => {
    const { unmount } = mount();
    act(() => { vi.advanceTimersByTime(29_000); });
    expect(latest.currentRotationHour).toBe(9);
    act(() => { vi.advanceTimersByTime(31_000); });
    expect(latest.currentRotationHour).toBe(10);
    expect(order()).toMatchSnapshot('hour 10');

    vi.setSystemTime(new Date(2026, 0, 15, 14, 5));
    act(() => latest.refreshRotation());
    expect(latest.currentRotationHour).toBe(14);

    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('keeps the same value across a render with the same listings', () => {
    const { rerender } = mount();
    const first = latest;
    rerender(
      <HighlightedPropertiesProvider properties={LISTINGS}>
        <Probe />
      </HighlightedPropertiesProvider>,
    );
    expect(latest).toBe(first);
  });

  it('throws outside the provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Probe />)).toThrow('useHighlightedProperties must be used within a HighlightedPropertiesProvider');
  });
});
