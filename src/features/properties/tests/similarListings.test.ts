import { describe, expect, it } from 'vitest';
import type { Property } from '@/src/shared/types';
import { mostSimilar, otherActive } from '../domain/similarListings';

const home = (id: string, over: Partial<Property> = {}): Property =>
  ({ id, status: 'active', city: 'Tirana', country: 'Albania', propertyType: 'apartment', listingType: 'sale', price: 100, beds: 2, ...over }) as Property;

describe('related listings', () => {
  const viewed = home('viewed');

  it('ranks the same city first and leaves out itself, closed and unrelated homes', () => {
    const found = mostSimilar(viewed, [
      viewed, home('sold', { status: 'sold' }), home('elsewhere', { city: 'Bar', country: 'Montenegro' }),
      home('same country', { city: 'Vlore' }), home('same city', { price: 900 }), home('twin'),
    ], 4);
    expect(found.map((p) => p.id)).toEqual(['twin', 'same city', 'same country', 'elsewhere']);
  });

  it('keeps to the limit', () => {
    expect(otherActive('viewed', [viewed, home('a'), home('b', { status: 'sold' }), home('c'), home('d')], 2).map((p) => p.id)).toEqual(['a', 'c']);
  });
});
