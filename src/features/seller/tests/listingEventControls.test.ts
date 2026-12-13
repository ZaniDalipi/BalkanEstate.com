import { describe, it, expect } from 'vitest';
import { showsListingEventControls } from '../domain/listingEventControls';

describe('showsListingEventControls', () => {
  it('offers both on a live home for sale', () => {
    expect(showsListingEventControls({ status: 'active', listingType: 'sale' })).toEqual({ openHouse: true, auction: true });
  });

  it('offers open houses but no auction on a rental', () => {
    expect(showsListingEventControls({ status: 'active', listingType: 'rent' })).toEqual({ openHouse: true, auction: false });
  });

  it('lets a pending or draft sale prepare its auction, but not an open house', () => {
    expect(showsListingEventControls({ status: 'pending', listingType: 'sale' })).toEqual({ openHouse: false, auction: true });
    expect(showsListingEventControls({ status: 'draft', listingType: 'sale' })).toEqual({ openHouse: false, auction: true });
  });

  it('offers nothing once sold', () => {
    expect(showsListingEventControls({ status: 'sold', listingType: 'sale' })).toEqual({ openHouse: false, auction: false });
  });
});
