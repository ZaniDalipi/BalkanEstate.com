import { describe, expect, it } from 'vitest';
import { listingPin } from '../domain/listingPins';

describe('listing pins on the agency map', () => {
  it('tells sold and rented listings apart from the ones on offer', () => {
    const pins = ['active', 'sold', 'rented'].map((status) => listingPin(status).iconUrl);
    expect(new Set(pins).size).toBe(3);
  });

  it('marks any other status as on offer', () => {
    expect(listingPin(undefined)).toEqual(listingPin('active'));
    expect(listingPin('pending')).toEqual(listingPin('active'));
  });
});
