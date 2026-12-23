import { describe, expect, it } from 'vitest';
import type { Property } from '@/src/shared/types';
import { myListingsQuery, propertyListQuery } from '../domain/propertyQuery';
import {
  EMPTY_MY_LISTINGS_COUNTS, matchesMyListingsFilters, mergeMyListingsPages, nextMyListingsOffset, type MyListingsPage,
} from '../domain/myListings';
import { transformBackendProperty } from '../domain/propertyFromRecord';

const home = (id: string, extra: Partial<Property> = {}) => ({ id, status: 'active', listingType: 'sale', ...extra }) as Property;
const page = (ids: Property[], hasMore: boolean): MyListingsPage => ({ properties: ids, total: 99, hasMore });

describe('the list query', () => {
  it('starts with the limit and status', () => {
    expect(propertyListQuery()).toBe('limit=1000');
    expect(propertyListQuery(undefined, { limit: 5, extra: { status: 'rented' } })).toBe('limit=5&status=rented');
  });

  it('keeps a 0 and drops null', () => {
    expect(propertyListQuery({ minPrice: 0, maxPrice: null } as never)).toBe('limit=1000&minPrice=0');
  });
});

describe('the My Listings query', () => {
  it('sends only what is set, trimmed', () => {
    expect(myListingsQuery({ offset: 20, limit: 20 })).toBe('offset=20&limit=20');
    expect(myListingsQuery({ offset: 0, limit: 20, status: 'all', search: '  ' })).toBe('offset=0&limit=20');
    expect(myListingsQuery({ offset: 0, limit: 20, status: 'sold', listingType: 'rent', role: 'agent', search: ' sea ' }))
      .toBe('offset=0&limit=20&status=sold&listingType=rent&role=agent&search=sea');
  });
});

describe('My Listings chunks', () => {
  it('match a listing by status, role and deal type (sale when unset)', () => {
    expect(matchesMyListingsFilters(home('a'), {})).toBe(true);
    expect(matchesMyListingsFilters(home('a', { status: 'sold' }), { status: 'active' })).toBe(false);
    expect(matchesMyListingsFilters(home('a', { listingType: undefined }), { listingType: 'sale' })).toBe(true);
    expect(matchesMyListingsFilters(home('a', { createdAsRole: undefined }), { role: 'agent' })).toBe(false);
  });

  it('start the next chunk after the loaded listings that still match', () => {
    const first = page([home('a'), home('b', { status: 'sold' })], true);
    expect(nextMyListingsOffset(first, [first], { status: 'active' })).toBe(1);
    expect(nextMyListingsOffset(page([], false), [first], {})).toBeUndefined();
  });

  it('list each listing once, in order', () => {
    expect(mergeMyListingsPages([page([home('a'), home('b')], true), page([home('b'), home('c')], false)]).map(p => p.id))
      .toEqual(['a', 'b', 'c']);
    expect(EMPTY_MY_LISTINGS_COUNTS).toEqual({ all: 0, sale: 0, rent: 0, private_seller: 0, agent: 0 });
  });
});

describe('reading a listing record', () => {
  it('takes the id from _id, the seller id from a populated seller or a bare id, and dates as ms', () => {
    const p = transformBackendProperty({ _id: 'x', sellerId: { _id: 's' }, createdAt: '2026-01-02T00:00:00.000Z' });
    expect(p.id).toBe('x');
    expect(p.sellerId).toBe('s');
    expect(p.createdAt).toBe(Date.parse('2026-01-02T00:00:00.000Z'));
    expect(Number.isNaN(p.lastRenewed)).toBe(true);
    expect(transformBackendProperty({ id: 'y', sellerId: 'plain' }).sellerId).toBe('plain');
    expect(transformBackendProperty({ id: 'z', sellerId: null }).seller).toMatchObject({ type: 'private', name: undefined, phone: undefined });
  });
});
