import { beforeEach, describe, expect, it, vi } from 'vitest';
import { initialFilters } from '@/src/shared/types/models';
import { villaFilterCount } from '../domain/villaFilterCount';

const apiRequest = vi.fn();
vi.mock('@/src/infrastructure/api', () => ({ apiRequest: (...args: unknown[]) => apiRequest(...args) }));
const { fetchVillaCollection } = await import('../data/villaCollectionApi');

describe('fetchVillaCollection', () => {
  beforeEach(() => apiRequest.mockReset());

  it('takes the size from the database and the lowest price past promoted villas', async () => {
    apiRequest.mockResolvedValue({ properties: [{ price: 900 }, { price: 0 }, { price: 250 }], pagination: { total: 4200 } });
    expect(await fetchVillaCollection()).toEqual({ count: 4200, minPrice: 250 });
  });

  it('has no price for an empty collection', async () => {
    apiRequest.mockResolvedValue({ properties: [], pagination: { total: 0 } });
    expect(await fetchVillaCollection()).toEqual({ count: 0, minPrice: null });
  });
});

describe('villaFilterCount', () => {
  it('counts what differs from an open search', () => {
    const open = { ...initialFilters, listingType: 'any' as const };
    expect(villaFilterCount(open)).toBe(0);
    expect(villaFilterCount({ ...open, listingType: 'sale', query: 'Budva', minPrice: 100, saleStatus: 'all', amenities: ['sauna', 'gym'] })).toBe(6);
  });
});
