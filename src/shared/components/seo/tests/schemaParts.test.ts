import { afterEach, describe, expect, it, vi } from 'vitest';
import { aggregateRating, isoDateOrNow, listingsOffer } from '@/src/shared/components/seo/schemas/schemaParts';
import { getSchemaPropertyType } from '@/src/shared/components/seo/schemas/listingSchemas';

afterEach(() => { vi.useRealTimers(); });

describe('schemaParts', () => {
  it('gives a listing date as ISO text, or now', () => {
    vi.useFakeTimers({ now: new Date('2024-06-21T10:00:00Z'), toFake: ['Date'] });
    expect(isoDateOrNow(1700000000000)).toBe('2023-11-14T22:13:20.000Z');
    expect(isoDateOrNow('2024-01-02T00:00:00Z')).toBe('2024-01-02T00:00:00.000Z');
    expect(isoDateOrNow(undefined)).toBe('2024-06-21T10:00:00.000Z');
    expect(isoDateOrNow(0)).toBe('2024-06-21T10:00:00.000Z');
  });

  it('rates only with a rating and at least one review', () => {
    expect(aggregateRating(4.66, 12)).toEqual({ '@type': 'AggregateRating', ratingValue: '4.7', bestRating: '5', worstRating: '1', ratingCount: 12 });
    expect(aggregateRating(5, 0)).toBeUndefined();
    expect(aggregateRating(0, 3)).toBeUndefined();
    expect(aggregateRating()).toBeUndefined();
  });

  it('names the listing count as an offer, and maps property types', () => {
    expect(listingsOffer(9)).toEqual({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: '9 Active Property Listings' } });
    expect(['Villa', 'apartment', 'LAND', 'castle'].map(getSchemaPropertyType)).toEqual(['House', 'Apartment', 'LandOrLot', 'Residence']);
  });
});
