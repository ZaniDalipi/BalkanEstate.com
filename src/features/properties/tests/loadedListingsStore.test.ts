/**
 * The app's loaded listings, moved out of the app-wide reducer: the same
 * assertions the reducer's characterization test made, against the store.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Property } from '@/src/shared/types';

const h = vi.hoisted(() => ({ getProperties: vi.fn() }));
vi.mock('../data/propertyApi', async (orig) => ({ ...(await orig<object>()), getProperties: h.getProperties }));

import { listingActions as act, loadListings, loadedListingsNow, resetLoadedListings } from '@/src/features/properties';

const prop = (id: string, over: Partial<Property> = {}) => ({ id, sellerId: 's1', status: 'active', ...over }) as unknown as Property;
const ids = () => loadedListingsNow().properties.map((p) => p.id);
const seed = (list: Property[]) => { resetLoadedListings(); act.add(list[1] ?? list[0]); if (list[1]) act.add(list[0]); };

beforeEach(() => { resetLoadedListings(); h.getProperties.mockReset(); });
afterEach(() => vi.restoreAllMocks());

describe('the loaded listings store', () => {
  it('loads the listings (up to 3,000), clearing an earlier error', async () => {
    h.getProperties.mockRejectedValueOnce(new Error('boom'));
    await loadListings();
    expect(loadedListingsNow()).toMatchObject({ isLoadingProperties: false, propertiesError: 'boom' });
    let resolve!: (list: Property[]) => void;
    h.getProperties.mockReturnValueOnce(new Promise((r) => { resolve = r; }));
    const loading = loadListings({ query: 'Tirana' } as never);
    expect(loadedListingsNow()).toMatchObject({ isLoadingProperties: true, propertiesError: null });
    resolve([prop('p1')]);
    await loading;
    expect(loadedListingsNow()).toMatchObject({ isLoadingProperties: false, properties: [{ id: 'p1' }] });
    expect(h.getProperties).toHaveBeenLastCalledWith({ query: 'Tirana' }, { limit: 3000 });
  });

  it('falls back to a fixed message when the error has none', async () => {
    h.getProperties.mockRejectedValueOnce({});
    await loadListings();
    expect(loadedListingsNow().propertiesError).toBe('Failed to fetch properties.');
  });

  it('adds, updates and deletes a listing', () => {
    act.add(prop('p1'));
    act.add(prop('p2'));
    expect(ids()).toEqual(['p2', 'p1']);
    act.replace(prop('p1', { price: 9 } as Partial<Property>));
    expect(loadedListingsNow().properties[1]).toMatchObject({ id: 'p1', price: 9 });
    act.remove('p2');
    expect(ids()).toEqual(['p1']);
  });

  it("renews and changes a listing's status", () => {
    vi.spyOn(Date, 'now').mockReturnValue(1234);
    seed([prop('p1'), prop('p2')]);
    act.renew('p1');
    expect(loadedListingsNow().properties[0]).toMatchObject({ lastRenewed: 1234 });
    act.markSold('p1');
    expect(loadedListingsNow().properties[0].status).toBe('sold');
    act.markRented('p2', 1, 2);
    expect(loadedListingsNow().properties[1]).toMatchObject({ status: 'rented', rentedAt: 1, rentedUntil: 2 });
    act.markAvailable('p2');
    expect(loadedListingsNow().properties[1]).toMatchObject({ status: 'active', rentedAt: undefined, rentedUntil: undefined });
  });
});
