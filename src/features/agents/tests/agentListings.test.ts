import { describe, expect, it } from 'vitest';
import { listingTypeCounts, listingTypeOf, markerColorOf, ofListingType, withPosition } from '../domain/agentListings';

describe('agent listings', () => {
  const list = [{ listingType: 'rent', lat: 41, lng: 19 }, { lat: 0, lng: 19 }, { listingType: 'sale' }];

  it('a listing without a type is for sale', () => {
    expect(listingTypeOf({})).toBe('sale');
    expect(ofListingType(list, 'sale')).toHaveLength(2);
    expect(ofListingType(list, 'rent')).toHaveLength(1);
    expect(ofListingType(list, 'all')).toBe(list);
  });

  it('counts sale and rent', () => {
    expect(listingTypeCounts(list)).toEqual({ all: 3, sale: 2, rent: 1 });
  });

  it('only listings with a position go on the map, coloured by status', () => {
    expect(withPosition(list)).toHaveLength(1);
    expect([markerColorOf('sold'), markerColorOf('rented'), markerColorOf('active'), markerColorOf(undefined)])
      .toEqual(['red', 'orange', 'green', 'green']);
  });
});
