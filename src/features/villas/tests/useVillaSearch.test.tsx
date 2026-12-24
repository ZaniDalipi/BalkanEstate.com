/**
 * Searching the luxury villas page: always luxury villas, in the market the
 * visitor picks or names. Where the map goes for a string nobody's gazetteer
 * holds is covered in `src/tests/villa-search-map.test.ts`.
 */
import type { ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { withNuqsTestingAdapter, type UrlUpdateEvent } from 'nuqs/adapters/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestQueryClient } from '@/src/tests/test-utils';

const searchLocation = vi.fn();
vi.mock('@/src/infrastructure/geo/osmService', () => ({
  searchLocation: (...args: unknown[]) => searchLocation(...args),
  getZoomFromBoundingBox: () => 13,
  reverseGeocode: vi.fn(),
}));
vi.mock('@/src/infrastructure/ai/geminiService', () => ({
  generateSearchName: vi.fn().mockResolvedValue('Search'),
  generateSearchNameFromCoords: vi.fn().mockResolvedValue('Area'),
}));
vi.mock('@/src/features/properties', async (importOriginal) => ({ ...(await importOriginal<Record<string, unknown>>()), useRealtimeProperties: () => {} }));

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
vi.mock('@/src/app/providers/AppContext', () => ({ useAppContext: () => context }));
vi.mock('@/src/features/saved', () => ({ useAddSavedSearch: () => addSavedSearch }));

const { useVillaSearch } = await import('../presentation/hooks/useVillaSearch');

const villa = (overrides: Record<string, unknown> = {}) => ({
  id: 'v1', title: 'Villa in Budva', address: 'Jadranski put 4', city: 'Budva', country: 'Montenegro',
  lat: 42.2911, lng: 18.8401, price: 2000, beds: 4, baths: 3, sqft: 300, propertyType: 'luxury-villa',
  listingType: 'rent', status: 'active', createdAt: 1, ...overrides,
});
let villas = [villa()];
let asked: URL[] = [];

beforeEach(() => {
  villas = [villa()];
  asked = [];
  addSavedSearch.mockClear();
  searchLocation.mockReset().mockResolvedValue([]);
  vi.stubGlobal('fetch', vi.fn((input: string) => {
    const url = new URL(input, 'http://localhost');
    asked.push(url);
    // As the server does: sold and let villas only when they are asked for.
    const properties = villas.filter(({ status }) => status === 'active' || url.searchParams.has('saleStatus'));
    return Promise.resolve(new Response(JSON.stringify({ properties }), { headers: { 'content-type': 'application/json' } }));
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
  const view = renderHook(() => useVillaSearch(), { wrapper });
  await waitFor(() => expect(view.result.current.isLoading).toBe(false));
  return { ...view, link: () => Object.fromEntries(onUrlUpdate.mock.lastCall?.[0].searchParams ?? []) };
};

/** A parameter of the latest question to the database. */
const lastAsked = (name: string) => asked.at(-1)?.searchParams.get(name) ?? null;

describe('useVillaSearch: the link', () => {
  it('reads the home page\'s ?destination=, and rewrites it once something is chosen', async () => {
    const { result, link } = await open('?destination=Budva&lat=42.29&lng=18.84&zoom=12');
    expect(result.current.filters).toMatchObject({ query: 'Budva', propertyType: 'luxury-villa', listingType: 'any' });
    act(() => result.current.handleFilterChange('beds', 4));
    await waitFor(() => expect(link()).toMatchObject({ q: 'Budva', beds: '4' }));
    expect(link()).not.toHaveProperty('destination');
  });

  it('asks the database for luxury villas in both markets, whatever type the link names', async () => {
    const { result } = await open('?propertyType=house');
    expect(result.current.filters.propertyType).toBe('luxury-villa');
    expect(asked[0].searchParams.get('propertyType')).toBe('luxury-villa');
    expect(asked[0].searchParams.has('listingType')).toBe(false);
    expect(asked.some((url) => url.searchParams.get('limit') === '3000')).toBe(false);
  });

  it('keeps the market in the link and asks for it', async () => {
    const { result, link } = await open('?listingType=rent');
    expect(result.current.listingMode).toBe('rent');
    act(() => result.current.handleListingModeChange('sale'));
    await waitFor(() => expect(link()).toEqual({ listingType: 'sale' }));
    await waitFor(() => expect(lastAsked('listingType')).toBe('sale'));
    act(() => result.current.handleResetFilters());
    await waitFor(() => expect(link()).toEqual({}));
    expect(result.current.listingMode).toBe('any');
  });

  it('searches with the phone sheet only once it is applied, market included', async () => {
    const { result, link } = await open();
    act(() => result.current.setIsFiltersOpen(true));
    act(() => result.current.handleLocalFilterChange('listingType', 'sale'));
    act(() => result.current.handleLocalFilterChange('beds', 3));
    expect(result.current.listingMode).toBe('any');
    act(() => result.current.applySheet());
    await waitFor(() => expect(link()).toEqual({ listingType: 'sale', beds: '3' }));
  });
});

describe('useVillaSearch: searching', () => {
  it('flies the map to a place the app already knows, without asking the geocoder', async () => {
    const { result } = await open();
    await act(() => result.current.handleSearch('Budva'));
    expect(result.current.flyToTarget?.center[0]).toBeCloseTo(42.29, 1);
    expect(result.current.flyToTarget?.center[1]).toBeCloseTo(18.84, 1);
    expect(searchLocation).not.toHaveBeenCalled();
  });

  it('stays on luxury villas but lets the sentence move the market', async () => {
    const { result } = await open();
    await act(() => result.current.handleSearch('4 bedroom villa in Budva for sale'));
    await waitFor(() => expect(result.current.criteria).toMatchObject({ beds: 4, listingType: 'sale', propertyType: 'luxury-villa' }));
    // The place inside the sentence is what the map is asked about.
    expect(result.current.flyToTarget?.center[0]).toBeCloseTo(42.29, 1);
  });

  it('finds a development by its villas before asking the geocoder', async () => {
    const { result } = await open();
    villas = [villa({ id: 'hills', title: 'Rolling Hills Liqeni', city: 'Tirana', lat: 41.4, lng: 19.8 })];
    await act(() => result.current.handleSearch('Rolling Hills'));
    expect(result.current.flyToTarget?.center[0]).toBeCloseTo(41.4, 1);
    expect(searchLocation).not.toHaveBeenCalled();
  });

  it('does not search while a place name is still being typed', async () => {
    const { result } = await open();
    act(() => result.current.handleFilterChange('query', 'Bud'));
    expect(result.current.filters.query).toBe('Bud');
    expect(result.current.criteria.query).toBe('');
    await waitFor(() => expect(result.current.criteria.query).toBe('Bud'));
  });

  it('falls back to what is in the area when the text matches no villa, on the map too', async () => {
    const { result } = await open();
    await act(() => result.current.handleSearch('Sun Palase Residence, Palase, Albania'));
    await waitFor(() => expect(result.current.isTextRelaxed).toBe(true));
    expect(result.current.listProperties).toHaveLength(1);
    // Cards over a map with no pins is the bug this pairing prevents.
    expect(result.current.mapProperties).toEqual(result.current.listProperties);
  });

  it('searches a destination chip without a lookup, and toggles it off', async () => {
    const { result } = await open();
    const destination = { query: 'Budva', center: [42.2911, 18.8401] as [number, number], zoom: 12 };
    act(() => result.current.handleDestinationSelect(destination));
    await waitFor(() => expect(result.current.criteria.query).toBe('Budva'));
    expect(result.current.flyToTarget).toEqual({ center: destination.center, zoom: 12 });
    expect(searchLocation).not.toHaveBeenCalled();
    act(() => result.current.handleDestinationSelect(destination));
    await waitFor(() => expect(result.current.criteria.query).toBe(''));
  });

  it('shows sold and let villas only when asked, alone or beside the rest', async () => {
    villas = [villa(), villa({ id: 'sold', listingType: 'sale', status: 'sold' }), villa({ id: 'let', status: 'rented' })];
    const { result } = await open();
    const shown = () => result.current.listProperties.map((p) => p.id).sort();
    expect(shown()).toEqual(['v1']);
    act(() => result.current.handleFilterChange('saleStatus', 'closed'));
    await waitFor(() => expect(shown()).toEqual(['let', 'sold']));
    expect(asked.some((url) => url.searchParams.get('saleStatus') === 'closed')).toBe(true);
    act(() => result.current.handleFilterChange('saleStatus', 'all'));
    await waitFor(() => expect(shown()).toEqual(['let', 'sold', 'v1']));
  });

  it('saves the search for the market being looked at', async () => {
    const { result } = await open('?listingType=sale&q=Budva');
    await act(() => result.current.handleSaveSearch());
    expect(addSavedSearch.mock.lastCall?.[0].filters).toMatchObject({ propertyType: 'luxury-villa', listingType: 'sale' });
  });
});
