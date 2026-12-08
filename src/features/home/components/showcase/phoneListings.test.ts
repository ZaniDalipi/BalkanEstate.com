import { describe, it, expect } from 'vitest';
import type { Property } from '@/types';
import { phoneListings, availableDeals } from './phoneListings';

const p = (id: string, over: Partial<Property> = {}) => ({ id, status: 'active', imageUrl: `https://img/${id}.jpg`, listingType: 'sale', ...over }) as Property;

describe('phoneListings', () => {
  const all = [p('a'), p('b', { listingType: 'rent' }), p('c', { status: 'sold' }), p('d', { imageUrl: '' }), p('e')];

  it('lists active sales with a photo under Buy', () => {
    expect(phoneListings(all, 'buy').map((x) => x.id)).toEqual(['a', 'e']);
  });
  it('lists rentals under Rent', () => {
    expect(phoneListings(all, 'rent').map((x) => x.id)).toEqual(['b']);
  });
  it('offers only the deals that have something to show', () => {
    expect(availableDeals(all)).toEqual(['buy', 'rent']);
    expect(availableDeals([p('a')])).toEqual(['buy']);
    expect(availableDeals([])).toEqual([]);
  });
});
