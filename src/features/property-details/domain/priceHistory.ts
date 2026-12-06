import type { PriceHistoryEntry, PriceInterval, Property, PropertyPriceHistoryResponse } from '@/src/shared/types';

const DAY_MS = 86_400_000;

export interface PriceHistoryView {
  currentPrice: number;
  sqft?: number;
  isRental: boolean;
  intervals: PriceInterval[];
  /** When the listing went up, ISO. */
  listedAt: string;
  /** How many changes the server recorded (0 when the history below is made up). */
  recordedCount: number;
  /** The recorded history, or one made up from the listing (see below). */
  entries: PriceHistoryEntry[];
  startingPrice: number;
  /** Last minus first price, or null when unchanged. */
  totalDelta: number | null;
  totalPct: number | null;
  isDown: boolean;
  daysSinceLast: number;
  /** Changes after the first listing price. */
  changeCount: number;
}

/**
 * What the price history shows. It always has something: the listing's own fields come
 * first and the server's record (when it has loaded) enriches them. With nothing recorded,
 * the history is made up: the original price then the reduction when the listing records
 * one, else just the current price at the listing date.
 */
export function buildPriceHistory(
  property: Property,
  data: Partial<PropertyPriceHistoryResponse> | null | undefined,
  now: number = Date.now(),
): PriceHistoryView {
  const currentPrice = data?.currentPrice ?? property.price;
  const originalPrice = data?.originalPrice ?? property.originalPrice;
  // The API sends ISO dates; the listing holds ms.
  const priceReducedAt = data?.priceReducedAt
    ? data.priceReducedAt
    : property.priceReducedAt ? new Date(property.priceReducedAt).toISOString() : undefined;
  const listedAt = data?.createdAt
    ? data.createdAt
    : property.createdAt ? new Date(property.createdAt).toISOString() : new Date(now).toISOString();
  const recordedCount = data?.history?.length ?? 0;

  let entries: PriceHistoryEntry[] = data?.history?.length ? [...data.history] : [];
  if (entries.length === 0) {
    entries = originalPrice && originalPrice > currentPrice && priceReducedAt
      ? [
          { id: 'synth-orig', propertyId: property.id, price: originalPrice, changeType: 'initial' as const, changedAt: listedAt },
          {
            id: 'synth-curr', propertyId: property.id, price: currentPrice, previousPrice: originalPrice,
            changeType: 'decrease' as const,
            percentageChange: parseFloat((((currentPrice - originalPrice) / originalPrice) * 100).toFixed(1)),
            changedAt: priceReducedAt,
          },
        ]
      : [{ id: 'synth-listed', propertyId: property.id, price: currentPrice, changeType: 'initial' as const, changedAt: listedAt }];
  }

  const first = entries[0];
  const last = entries[entries.length - 1];
  const startingPrice = first.price;
  const totalDelta = last.price !== startingPrice ? last.price - startingPrice : null;
  return {
    currentPrice,
    sqft: data?.sqft ?? property.sqft,
    isRental: (data?.listingType ?? property.listingType) === 'rent',
    intervals: data?.priceIntervals ?? property.priceIntervals ?? [],
    listedAt,
    recordedCount,
    entries,
    startingPrice,
    totalDelta,
    totalPct: totalDelta != null && startingPrice > 0 ? (totalDelta / startingPrice) * 100 : null,
    isDown: totalDelta != null && totalDelta < 0,
    daysSinceLast: Math.floor((now - new Date(last.changedAt).getTime()) / DAY_MS),
    changeCount: entries.filter(e => e.changeType !== 'initial').length,
  };
}

/** The history in €/m², for its own trend chart: needs an area and two points. */
export function pricePerSquareMetreSeries(entries: PriceHistoryEntry[], sqft: number | undefined): PriceHistoryEntry[] | null {
  if (!sqft || sqft <= 0 || entries.length < 2) return null;
  return entries.map(e => ({ ...e, price: parseFloat((e.price / sqft).toFixed(0)) }));
}
