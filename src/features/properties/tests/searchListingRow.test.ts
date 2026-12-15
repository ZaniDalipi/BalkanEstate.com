import { describe, it, expect } from 'vitest';
import { listingFromSearchRow } from '../domain/searchListingRow';

describe('listingFromSearchRow', () => {
  it('reads the id, the seller id and card, and the dates as timestamps', () => {
    const row = {
      _id: 'p1', title: 'Flat', listingType: 'sale',
      sellerId: { _id: 'u1', role: 'agent', name: 'Ana', phone: '+355', avatarUrl: 'a.png', agencyName: 'Ag', agencyLogo: 'l.png', agencyId: 'ag1' },
      rentedAt: '2026-01-02T00:00:00.000Z', availableFrom: null,
    };
    const p = listingFromSearchRow(row) as unknown as Record<string, unknown>;
    expect(p).toMatchObject({
      id: 'p1', title: 'Flat', listingType: 'sale', sellerId: 'u1',
      rentedAt: Date.parse('2026-01-02T00:00:00.000Z'), availableFrom: undefined,
      seller: { type: 'agent', name: 'Ana', phone: '+355', avatarUrl: 'a.png', agencyName: 'Ag', agencyLogo: 'l.png', agencyId: 'ag1' },
    });
  });

  it('gives a private seller with no details when the row has none, and keeps a plain seller id', () => {
    expect(listingFromSearchRow({ id: 'p2' }).seller).toEqual({ type: 'private', name: '', phone: '' });
    expect(listingFromSearchRow({ id: 'p3', sellerId: 'u9' }).sellerId).toBe('u9');
  });

  it('fills the listing type only when a default is given, and never over the row', () => {
    expect('listingType' in listingFromSearchRow({ id: 'a' })).toBe(false);
    expect(listingFromSearchRow({ id: 'b' }, { defaultListingType: 'rent' }).listingType).toBe('rent');
    expect(listingFromSearchRow({ id: 'c', listingType: 'sale' }, { defaultListingType: 'rent' }).listingType).toBe('sale');
  });
});
