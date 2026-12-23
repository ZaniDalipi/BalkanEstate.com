import { describe, it, expect } from 'vitest';
import { lowestListedPrice } from '../domain/villaSearch';

// The deep link, filter locks, save filters and filter count moved to the shared
// listings search (main's search-in-URL rewrite); villaFilterCount has its own test.
describe('villa prices', () => {
  it('reads the lowest price of the list', () => {
    const villas = [{ price: 900 }, { price: 0 }, { price: 450 }] as Parameters<typeof lowestListedPrice>[0];
    expect(lowestListedPrice(villas)).toBe(450);
    expect(lowestListedPrice([])).toBeNull();
  });
});
