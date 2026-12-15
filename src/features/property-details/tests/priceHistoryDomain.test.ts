import { describe, expect, it } from 'vitest';
import type { PriceHistoryEntry, Property } from '@/src/shared/types';
import { buildPriceHistory, pricePerSquareMetreSeries } from '../domain/priceHistory';
import { priceTrendGeometry, PAD, PH } from '../domain/priceTrendGeometry';
import { pct } from '../domain/priceFormat';

const NOW = Date.UTC(2026, 2, 22);
const DAY = 86_400_000;
const home = (extra: Partial<Property> = {}) => ({ id: 'p', price: 100, sqft: 10, createdAt: NOW - 5 * DAY, ...extra }) as Property;
const entry = (price: number, changeType: PriceHistoryEntry['changeType'] = 'initial') =>
  ({ id: String(price), propertyId: 'p', price, changeType, changedAt: new Date(NOW).toISOString() }) as PriceHistoryEntry;

describe('the price history shown', () => {
  it('is the listing price at its listing date when nothing is recorded', () => {
    const view = buildPriceHistory(home(), null, NOW);
    expect(view.entries).toEqual([{ id: 'synth-listed', propertyId: 'p', price: 100, changeType: 'initial', changedAt: new Date(NOW - 5 * DAY).toISOString() }]);
    expect(view).toMatchObject({ totalDelta: null, totalPct: null, daysSinceLast: 5, recordedCount: 0, changeCount: 0 });
  });

  it('is made up from the original price when the listing records a reduction', () => {
    const view = buildPriceHistory(home({ originalPrice: 125, priceReducedAt: NOW - DAY }), null, NOW);
    expect(view.entries.map(e => [e.price, e.changeType, e.percentageChange])).toEqual([[125, 'initial', undefined], [100, 'decrease', -20]]);
    expect(view).toMatchObject({ startingPrice: 125, totalDelta: -25, totalPct: -20, isDown: true, daysSinceLast: 1, changeCount: 1 });
  });

  it("prefers the server's record and fields", () => {
    const view = buildPriceHistory(home(), { currentPrice: 90, sqft: 9, listingType: 'rent', history: [entry(100), entry(90, 'decrease')] }, NOW);
    expect(view).toMatchObject({ currentPrice: 90, sqft: 9, isRental: true, recordedCount: 2, totalDelta: -10 });
  });

  it('gives a €/m² series only with an area and two points', () => {
    expect(pricePerSquareMetreSeries([entry(100), entry(90)], 10)?.map(e => e.price)).toEqual([10, 9]);
    expect(pricePerSquareMetreSeries([entry(100)], 10)).toBeNull();
    expect(pricePerSquareMetreSeries([entry(100), entry(90)], 0)).toBeNull();
  });
});

describe('the trend chart', () => {
  it('spans the box with 3% headroom and is green when the price ends at or above its start', () => {
    const g = priceTrendGeometry([entry(100), entry(200)], 'en');
    expect(g.points[0].x).toBe(PAD.left);
    expect(g.points[1].y).toBeGreaterThan(PAD.top);
    expect(g.points[0].y).toBeLessThan(PAD.top + PH);
    expect(g.isOverall).toBe(true);
    expect(g.yTicks[0].label).toBe('€97');
    expect(g.areaPath.endsWith('Z')).toBe(true);
    expect(pct(-16.66)).toBe('-16.7%');
  });
});
