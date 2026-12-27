/**
 * Searching the rent page: the buy page's search (read the sentence, ask the
 * gazetteer, then the geocoder), but the listings always stay rentals.
 */
import type { ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { withNuqsTestingAdapter, type UrlUpdateEvent } from 'nuqs/adapters/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestQueryClient } from '@/src/tests/test-utils';

const searchLocation = vi.fn();
vi.mock('@/services/osmService', () => ({
  searchLocation: (...args: unknown[]) => searchLocation(...args),
  getZoomFromBoundingBox: () => 13,
  reverseGeocode: vi.fn(),
}));
vi.mock('@/services/geminiService', () => ({
  generateSearchName: vi.fn().mockResolvedValue('Search'),
  generateSearchNameFromCoords: vi.fn().mockResolvedValue('Area'),
}));
vi.mock('@/src/features/properties/hooks', () => ({ useRealtimeProperties: () => {} }));

// One stable `t`: a new one each render would re-create every callback using it.
const translation = { t: (key: string, fallback?: unknown) => (typeof fallback === 'string' ? fallback : key) };
vi.mock('react-i18next', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useTranslation: () => translation,
}));

const addSavedSearch = vi.fn().mockResolvedValue(undefined);
const context = {
  state: { isAuthenticated: true, currentUser: null, searchPageState: { focusMapOnProperty: null } },
  dispatch: vi.fn(),
  updateSearchPageState: vi.fn(),
  addSavedSearch,
};
vi.mock('@/context/AppContext', () => ({ useAppContext: () => context }));

const { useRentalSearch } = await import('../hooks/useRentalSearch');

const rental = (overrides: Record<string, unknown> = {}) => ({
  id: 'r1', title: 'Apartment in Tirana', address: 'Rruga e Kavajes 12', city: 'Tirana', country: 'Albania',
  lat: 41.3275, lng: 19.8187, price: 500, beds: 2, baths: 1, sqft: 70, propertyType: 'apartment',
  listingType: 'rent', status: 'active', createdAt: 1, ...overrides,
});
let rentals = [rental()];
let asked: URL[] = [];

beforeEach(() => {
  rentals = [rental()];
  asked = [];
  addSavedSearch.mockClear();
  searchLocation.mockReset().mockResolvedValue([]);
  vi.stubGlobal('fetch', vi.fn((input: string) => {
    asked.push(new URL(input, 'http://localhost'));
    return Promise.resolve(new Response(JSON.stringify({ properties: rentals }), { headers: { 'content-type': 'application/json' } }));
  }));
});
afterEach(() => vi.unstubAllGlobals());

/** Open the page on a link and let its listings arrive. */
const open = async (searchParams = '') => {
  const onUrlUpdate = vi.fn<(event: UrlUpdateEvent) => void>();
  const Url = withNuqsTestingAdapter({ searchParams, onUrlUpdate, hasMemory: true });
  const client = createTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <Url><QueryClientProvider client={client}>{children}</QueryClientProvider></Url>
  );
  const view = renderHook(() => useRentalSearch(), { wrapper });
  await waitFor(() => expect(view.result.current.isLoading).toBe(false));
  return { ...view, link: () => Object.fromEntries(onUrlUpdate.mock.lastCall?.[0].searchParams ?? []) };
};

describe('useRentalSearch: the link', () => {
  it('starts from every filter in the link and asks the database for it', async () => {
    const { result } = await open('?q=Tirana&country=albania&beds=2&maxBeds=2&maxPrice=600&propertyType=apartment');
    expect(result.current.filters).toMatchObject({ listingType: 'rent', query: 'Tirana', country: 'albania', beds: 2, maxBeds: 2, maxPrice: 600 });
    const { searchParams } = asked[0];
    expect(Object.fromEntries(searchParams)).toMatchObject({ listingType: 'rent', beds: '2', maxPrice: '600', country: 'Albania', saleStatus: 'all' });
    expect(asked.some((url) => url.searchParams.get('limit') === '3000')).toBe(false);
  });

  it('writes a choice into the link, and leaves out what the page shows anyway', async () => {
    const { result, link } = await open();
    act(() => result.current.handleFilterChange('beds', 3));
    await waitFor(() => expect(link()).toEqual({ beds: '3' }));
    act(() => result.current.handleFilterChange('saleStatus', 'available'));
    await waitFor(() => expect(link()).toEqual({ beds: '3', saleStatus: 'available' }));
    // Not "the last request": the testing adapter can show the old link again for a few milliseconds and ask for it once more.
    await waitFor(() => expect(result.current.criteria).toMatchObject({ beds: 3, saleStatus: 'available' }));
    expect(asked.some(({ searchParams }) => searchParams.get('beds') === '3' && searchParams.get('saleStatus') === 'available')).toBe(true);
    act(() => result.current.handleResetFilters());
    await waitFor(() => expect(link()).toEqual({}));
    expect(result.current.filters.saleStatus).toBe('all');
  });

  it('still reads ?city=, and drops a country or type it does not know', async () => {
    const { result } = await open('?city=Skopje&country=narnia&propertyType=castle');
    expect(result.current.filters).toMatchObject({ query: 'Skopje', country: 'any', propertyType: 'any' });
  });

  it('drops the exact bedroom count when bedrooms are then picked by hand', async () => {
    const { result } = await open('?beds=2&maxBeds=2');
    act(() => result.current.handleFilterChange('beds', 3));
    await waitFor(() => expect(result.current.criteria.beds).toBe(3));
    expect(result.current.criteria.maxBeds ?? null).toBeNull();
  });

  it('searches with the phone sheet only once it is applied', async () => {
    const { result, link } = await open();
    act(() => result.current.setIsFiltersOpen(true));
    act(() => result.current.handleLocalFilterChange('maxPrice', 700));
    expect(result.current.localFilters.maxPrice).toBe(700);
    expect(result.current.criteria.maxPrice).toBeNull();
    act(() => result.current.applySheet());
    await waitFor(() => expect(link()).toEqual({ maxPrice: '700' }));
    expect(result.current.isFiltersOpen).toBe(false);
  });
});

describe('useRentalSearch: searching', () => {
  it('flies the map to a place the app already knows, without asking the geocoder', async () => {
    const { result } = await open();
    await act(() => result.current.handleSearch('Tirana'));
    expect(result.current.flyToTarget?.center[0]).toBeCloseTo(41.3275, 2);
    expect(result.current.flyToTarget?.center[1]).toBeCloseTo(19.8187, 2);
    expect(searchLocation).not.toHaveBeenCalled();
  });

  it('geocodes an address the gazetteer has never heard of, and frames it with the rentals nearby', async () => {
    searchLocation.mockResolvedValue([
      { lat: '41.3200', lon: '19.8100', boundingbox: ['0', '0', '0', '0'], display_name: 'Rruga e Kavajes 12' },
    ]);
    const { result } = await open();
    await act(() => result.current.handleSearch('Rruga e Kavajes 12'));
    expect(searchLocation).toHaveBeenCalledWith('Rruga e Kavajes 12');
    // The point alone would leave the rental up the road off screen, so the view holds both.
    const { center, zoom } = result.current.flyToTarget!;
    expect(center[0]).toBeGreaterThan(41.32);
    expect(center[0]).toBeLessThan(41.3275);
    expect(center[1]).toBeGreaterThan(19.81);
    expect(center[1]).toBeLessThan(19.8187);
    expect(zoom).toBeLessThanOrEqual(13);
  });

  it('reads filters out of the sentence but never leaves the rent listings', async () => {
    const { result } = await open();
    await act(() => result.current.handleSearch('2 bedroom apartment in Tirana for sale'));
    await waitFor(() => expect(result.current.criteria.beds).toBe(2));
    expect(result.current.criteria.listingType).toBe('rent');
    expect(new Set(asked.map((url) => url.searchParams.get('listingType')))).toEqual(new Set(['rent']));
  });

  it('does not search while a place name is still being typed', async () => {
    const { result } = await open();
    act(() => result.current.handleFilterChange('query', 'Tir'));
    expect(result.current.filters.query).toBe('Tir');
    expect(result.current.criteria.query).toBe('');
    await waitFor(() => expect(result.current.criteria.query).toBe('Tir'));
  });

  it('falls back to what is in the area when the typed text matches no rental', async () => {
    const { result } = await open();
    await act(() => result.current.handleSearch('Bulevardi Zogu i Pare 88'));
    await waitFor(() => expect(result.current.isTextRelaxed).toBe(true));
    expect(result.current.listProperties).toHaveLength(1);
    // Cards over a map with no pins is the bug this pairing prevents.
    expect(result.current.mapProperties).toEqual(result.current.listProperties);
  });

  it('shows homes that are let until they are filtered out', async () => {
    rentals = [rental(), rental({ id: 'let', status: 'rented' })];
    const { result } = await open();
    expect(result.current.listProperties).toHaveLength(2);
    act(() => result.current.handleFilterChange('saleStatus', 'closed'));
    await waitFor(() => expect(result.current.listProperties.map((p) => p.id)).toEqual(['let']));
  });

  it('saves the search as one for rentals', async () => {
    const { result } = await open('?beds=2');
    await act(() => result.current.handleSaveSearch());
    expect(addSavedSearch.mock.lastCall?.[0].filters).toMatchObject({ listingType: 'rent', beds: 2 });
  });
});
