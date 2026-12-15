/**
 * Characterization tests for the properties feature, written before the P3-B6a
 * layering and kept unchanged after it: the requests the list and detail reads
 * send, the cache keys and polling of the detail query, the sold/rented query,
 * and what the realtime hook does to the cache for each socket event.
 * Everything goes through the public index, so the move does not touch them.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { initialFilters, type Filters } from '@/src/shared/types';

type Handler = (data: Record<string, unknown>) => void;
const socket = vi.hoisted(() => ({ handlers: {} as Record<string, Handler[]> }));
vi.mock('@/src/infrastructure/realtime/socketService', () => {
  const on = (name: string) => (handler: Handler) => {
    (socket.handlers[name] ??= []).push(handler);
    return () => { socket.handlers[name] = socket.handlers[name].filter(h => h !== handler); };
  };
  return {
    socketService: {
      onPropertyCreated: on('created'),
      onPropertyUpdated: on('updated'),
      onPropertyDeleted: on('deleted'),
      onPropertyStatusChanged: on('status'),
      onPropertyBulkUpdate: on('bulk'),
      isConnected: () => false,
    },
  };
});

import {
  getProperties, getPropertiesBySellerId, getMyListings, getProperty, propertyKeys,
  useClosedProperties, useProperty, useRealtimeProperties,
} from '@/src/features/properties';

type Sent = { method: string; path: string; params: URLSearchParams; raw: string };
let sent: Sent[] = [];
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const backend = (id: string, extra: Record<string, unknown> = {}) => ({
  _id: id, sellerId: { _id: 's1', name: 'Sara' }, status: 'active', price: 100_000, address: 'Rr. 1',
  city: 'Tirana', country: 'Albania', beds: 2, baths: 1, sqft: 70, propertyType: 'apartment', imageUrl: '', images: [], ...extra,
});

beforeEach(() => {
  sent = [];
  socket.handlers = {};
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input instanceof Request ? input.url : input), 'http://localhost');
    const path = url.pathname.replace(/^\/api/, '');
    sent.push({ method: (init?.method ?? 'GET').toUpperCase(), path, params: url.searchParams, raw: url.search });
    if (path === '/properties/p1') return json({ property: backend('p1') });
    if (path === '/properties/missing') return json({ message: 'Not found' }, 404);
    if (path === '/properties/my/listings') return json({ properties: [backend('m1')] });
    if (path === '/properties') {
      const status = url.searchParams.get('status');
      return json({ properties: [backend(`x-${status ?? 'any'}`, status ? { status } : {})], pagination: {} });
    }
    return json({});
  }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const newClient = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });
const wrapperFor = (client: QueryClient) =>
  ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;

describe('reading listings', () => {
  it('asks for 1,000 homes with no filters', async () => {
    const homes = await getProperties();
    expect(sent).toHaveLength(1);
    expect(sent[0].path).toBe('/properties');
    expect(sent[0].raw).toBe('?limit=1000');
    expect(homes[0]).toMatchObject({ id: 'x-any', sellerId: 's1', city: 'Tirana' });
  });

  it('sends each set filter, and leaves out the "any" ones', async () => {
    const filters: Filters = {
      ...initialFilters, query: 'sea view', minPrice: 50_000, maxPrice: 0, beds: 2, baths: 1, livingRooms: 1,
      minSqft: 40, maxSqft: 120, sortBy: 'price_asc', sellerType: 'agent', propertyType: 'apartment',
      listingType: 'rent', minPricePerSqm: 0, maxPricePerSqm: 3000, maxDaysListed: 7, hasDiscount: true, hasPriceIncrease: true,
    };
    await getProperties(filters, { limit: 3000, status: 'sold' });
    expect([...sent[0].params.entries()]).toEqual([
      ['limit', '3000'], ['status', 'sold'], ['query', 'sea view'], ['minPrice', '50000'], ['maxPrice', '0'],
      ['beds', '2'], ['baths', '1'], ['livingRooms', '1'], ['minSqft', '40'], ['maxSqft', '120'],
      ['sortBy', 'price_asc'], ['sellerType', 'agent'], ['propertyType', 'apartment'], ['listingType', 'rent'],
      ['minPricePerSqm', '0'], ['maxPricePerSqm', '3000'], ['maxDaysListed', '7'], ['hasDiscount', 'true'], ['hasPriceIncrease', 'true'],
    ]);
  });

  it('leaves out the defaults of the initial filters', async () => {
    await getProperties(initialFilters);
    expect([...sent[0].params.entries()]).toEqual([['limit', '1000'], ['sortBy', 'newest'], ['listingType', 'sale']]);
  });

  it("reads one home, and a seller's active, sold and rented homes", async () => {
    expect(await getProperty('p1')).toMatchObject({ id: 'p1', price: 100_000 });
    sent = [];
    const homes = await getPropertiesBySellerId('s1');
    expect(sent.map(r => r.raw)).toEqual([
      '?sellerId=s1&status=active&limit=1000', '?sellerId=s1&status=sold&limit=1000', '?sellerId=s1&status=rented&limit=1000',
    ]);
    expect(homes.map(h => h.id)).toEqual(['x-active', 'x-sold', 'x-rented']);
  });

  it('reads my listings, optionally for one role', async () => {
    expect((await getMyListings()).map(h => h.id)).toEqual(['m1']);
    await getMyListings('agent');
    expect(sent.map(r => r.raw)).toEqual(['', '?role=agent']);
  });
});

describe('the detail query', () => {
  it('is keyed by id, polls every 30 s, and does not run without an id', async () => {
    const client = newClient();
    const { result, rerender } = renderHook(({ id }) => useProperty(id), { wrapper: wrapperFor(client), initialProps: { id: null as string | null } });
    expect(sent).toHaveLength(0);
    expect(result.current.property).toBeNull();
    rerender({ id: 'p1' });
    await waitFor(() => expect(result.current.property?.id).toBe('p1'));
    const query = client.getQueryCache().find({ queryKey: ['properties', 'detail', 'p1'] });
    expect(query).toBeDefined();
    expect((query!.options as { refetchInterval?: unknown }).refetchInterval).toBe(30_000);
  });

  it('can stop polling', async () => {
    const client = newClient();
    const { result } = renderHook(() => useProperty('p1', { enablePolling: false }), { wrapper: wrapperFor(client) });
    await waitFor(() => expect(result.current.property).not.toBeNull());
    const query = client.getQueryCache().find({ queryKey: propertyKeys.detail('p1') });
    expect((query!.options as { refetchInterval?: unknown }).refetchInterval).toBe(false);
  });

  // Its own retry rule looks for `error.response.status`, which the HTTP client never sets
  // (it sets `statusCode`), so a missing home is asked for 4 times and `isNotFound` stays
  // false. Pinned as it is; recorded as an open item.
  it('reports the error of a missing home after retrying it', async () => {
    const { result } = renderHook(() => useProperty('missing'), { wrapper: wrapperFor(newClient()) });
    await waitFor(() => expect(result.current.error).toBeTruthy(), { timeout: 15_000 });
    expect(result.current.property).toBeNull();
    expect(result.current.isNotFound).toBe(false);
    expect(sent.filter(r => r.path === '/properties/missing')).toHaveLength(4);
  }, 20_000);
});

describe('sold and rented homes', () => {
  it('asks only once enabled; "sale" asks for sold homes', async () => {
    const client = newClient();
    const { result, rerender } = renderHook(({ on }) => useClosedProperties(on, { listingType: 'sale' }), {
      wrapper: wrapperFor(client), initialProps: { on: false },
    });
    expect(sent).toHaveLength(0);
    expect(result.current.isLoadingClosed).toBe(false);
    rerender({ on: true });
    await waitFor(() => expect(result.current.closedProperties).toHaveLength(1));
    expect(sent).toHaveLength(1);
    expect(sent[0].params.get('status')).toBe('sold');
    expect(sent[0].params.get('limit')).toBe('3000');
    expect(sent[0].params.get('listingType')).toBe('sale');
    expect(client.getQueryCache().find({ queryKey: ['properties', 'list', { filters: { status: 'closed', listingType: 'sale', propertyType: 'any' } }] })).toBeDefined();
  });

  it('"any" asks for sold and rented homes of one type', async () => {
    const { result } = renderHook(() => useClosedProperties(true, { listingType: 'any', propertyType: 'luxury-villa' }), { wrapper: wrapperFor(newClient()) });
    await waitFor(() => expect(result.current.closedProperties).toHaveLength(2));
    expect(sent.map(r => r.params.get('status'))).toEqual(['sold', 'rented']);
    expect(sent.every(r => r.params.get('propertyType') === 'luxury-villa' && !r.params.has('listingType'))).toBe(true);
  });
});

describe('realtime updates', () => {
  const setup = (options: Parameters<typeof useRealtimeProperties>[0] = {}) => {
    const client = newClient();
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    const setData = vi.spyOn(client, 'setQueryData');
    const remove = vi.spyOn(client, 'removeQueries');
    const hook = renderHook(() => useRealtimeProperties(options), { wrapper: wrapperFor(client) });
    const fire = (name: string, data: Record<string, unknown>) => socket.handlers[name]?.forEach(h => h(data));
    const invalidated = () => invalidate.mock.calls.map(([f]) => (f as { queryKey: unknown }).queryKey);
    return { client, invalidate, setData, remove, hook, fire, invalidated };
  };

  it('refreshes the lists and my listings when a home is created, and calls back', () => {
    const onPropertyCreated = vi.fn();
    const { fire, invalidated } = setup({ onPropertyCreated });
    fire('created', { propertyId: 'n1', timestamp: 't' });
    expect(invalidated()).toEqual([['properties', 'list'], ['properties', 'my-listings']]);
    expect(onPropertyCreated).toHaveBeenCalledWith({ propertyId: 'n1', timestamp: 't' });
  });

  it('writes the socket copy into the detail cache when a home changes', () => {
    const { fire, setData, invalidated } = setup();
    const raw = { _id: 'p1', price: 1 };
    fire('updated', { propertyId: 'p1', property: raw, timestamp: 't' });
    expect(setData).toHaveBeenCalledWith(['properties', 'detail', 'p1'], raw);
    expect(invalidated()).toEqual([['properties', 'list'], ['properties', 'my-listings']]);
  });

  it('drops a deleted home from the cache', () => {
    const { fire, remove, invalidated } = setup();
    fire('deleted', { propertyId: 'p1', timestamp: 't' });
    expect(remove).toHaveBeenCalledWith({ queryKey: ['properties', 'detail', 'p1'] });
    expect(invalidated()).toEqual([['properties', 'list'], ['properties', 'my-listings']]);
  });

  it('updates the detail and the lists on a status change, and everything on a bulk change', () => {
    const { fire, setData, invalidated, invalidate } = setup();
    fire('status', { propertyId: 'p1', property: { _id: 'p1' }, status: 'sold', timestamp: 't' });
    expect(setData).toHaveBeenCalledWith(['properties', 'detail', 'p1'], { _id: 'p1' });
    expect(invalidated()).toEqual([['properties', 'list']]);
    invalidate.mockClear();
    fire('bulk', { timestamp: 't' });
    expect(invalidated()).toEqual([['properties']]);
  });

  it('does nothing when disabled, and unsubscribes on unmount', () => {
    const off = setup({ enabled: false });
    expect(Object.values(socket.handlers).flat()).toHaveLength(0);
    off.hook.unmount();
    const on = setup();
    expect(Object.values(socket.handlers).flat()).toHaveLength(5);
    on.hook.unmount();
    expect(Object.values(socket.handlers).flat()).toHaveLength(0);
  });
});
