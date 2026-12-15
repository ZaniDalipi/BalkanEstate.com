/**
 * Characterization tests for useVillaSearch, written before the P3-B6d refactor and kept
 * unchanged after it. Searching, destination chips and sold/let villas are covered by
 * src/tests/villa-search.test.ts and villa-search-map.test.ts; what is pinned here is the rest:
 * the one request and how its rows and total are read, the optimistic window events, the
 * `?destination=&lat=&lng=&zoom=` deep link, the locked filters, the market toggle and the
 * save-search priority (drawn area, then the form, then the map view, else an error).
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import L from 'leaflet';
import { createTestQueryClient } from '@/src/tests/test-utils';

const h = vi.hoisted(() => ({
  isAuthenticated: false,
  dispatch: vi.fn(),
  addSavedSearch: vi.fn(),
  searchName: vi.fn(),
  coordsName: vi.fn(),
  searchLocation: vi.fn(),
}));

vi.mock('@/services/osmService', () => ({
  searchLocation: (...a: unknown[]) => h.searchLocation(...a),
  getZoomFromBoundingBox: () => 13,
  reverseGeocode: vi.fn(),
}));
vi.mock('@/services/geminiService', () => ({
  generateSearchName: (...a: unknown[]) => h.searchName(...a),
  generateSearchNameFromCoords: (...a: unknown[]) => h.coordsName(...a),
}));
vi.mock('@/src/features/properties/presentation/hooks/useRealtimeProperties', () => ({
  useRealtimeProperties: () => {},
}));
vi.mock('@/src/features/properties/presentation/hooks/useClosedProperties', () => ({
  useClosedProperties: () => ({ closedProperties: [], isLoadingClosed: false }),
}));
vi.mock('@/src/features/saved', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useAddSavedSearch: () => h.addSavedSearch,
}));

const translate = (key: string, fallback?: unknown) => {
  if (typeof fallback === 'string') return fallback;
  if (fallback && typeof fallback === 'object' && 'defaultValue' in fallback) return String((fallback as { defaultValue: string }).defaultValue);
  return key;
};
const translation = { t: translate };
vi.mock('react-i18next', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useTranslation: () => translation,
}));

vi.mock('@/context/AppContext', () => ({
  useAppContext: () => ({
    state: { isAuthenticated: h.isAuthenticated, currentUser: null, searchPageState: { focusMapOnProperty: null } },
    dispatch: h.dispatch,
    updateSearchPageState: vi.fn(),
  }),
}));

const { useVillaSearch } = await import('../presentation/hooks/useVillaSearch');
const { API_CONFIG } = await import('@/src/shared/constants/app.constants');

const row = (overrides: Record<string, unknown> = {}) => ({
  _id: 'v1', title: 'Villa', city: 'Budva', country: 'Montenegro', lat: 42.29, lng: 18.84, price: 2000,
  beds: 4, baths: 3, sqft: 300, propertyType: 'luxury-villa', listingType: 'rent', status: 'available', createdAt: 1, ...overrides,
});

let fetchMock: ReturnType<typeof vi.fn>;
const respond = (properties: unknown[], opts: { ok?: boolean; status?: number; total?: number } = {}) =>
  fetchMock.mockResolvedValue({
    headers: new Headers({ 'content-type': 'application/json' }),
    ok: opts.ok ?? true, status: opts.status ?? 200,
    json: async () => ({ properties, ...(opts.total !== undefined ? { pagination: { total: opts.total } } : {}) }),
  });

beforeEach(() => {
  h.isAuthenticated = false;
  h.dispatch.mockReset();
  h.addSavedSearch.mockReset().mockResolvedValue(undefined);
  h.searchName.mockReset().mockResolvedValue('Search');
  h.coordsName.mockReset().mockResolvedValue('Budva');
  h.searchLocation.mockReset().mockResolvedValue([]);
  fetchMock = vi.fn();
  respond([row()], { total: 1 });
  vi.stubGlobal('fetch', fetchMock);
  window.history.replaceState(null, '', '/');
  sessionStorage.clear();
});
afterEach(() => {
  vi.unstubAllGlobals();
  window.history.replaceState(null, '', '/');
});

const mount = async () => {
  const client = createTestQueryClient();
  const wrapper = ({ children }: { children: React.ReactNode }) => React.createElement(QueryClientProvider, { client }, children);
  const view = renderHook(() => useVillaSearch(), { wrapper });
  await waitFor(() => expect(view.result.current.isLoading).toBe(false));
  return view;
};

const box = () => L.latLngBounds(L.latLng(42.2, 18.7), L.latLng(42.4, 18.9));

describe('useVillaSearch — loading', () => {
  it('asks once for every luxury villa (both markets), and reads the rows and the total', async () => {
    respond([row({
      _id: 'v9', sellerId: { _id: 'u1', role: 'private_seller', name: 'Ana', phone: '+382' },
      rentedUntil: '2026-07-01T00:00:00.000Z',
    })], { total: 42 });
    const { result } = await mount();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe(`${API_CONFIG.BASE_URL}/properties?propertyType=luxury-villa&limit=3000`);
    expect(init.signal).toBeInstanceOf(AbortSignal);
    expect(result.current.totalVillaCount).toBe(42);
    expect(result.current.villaProperties[0]).toMatchObject({
      id: 'v9', sellerId: 'u1', rentedUntil: Date.parse('2026-07-01T00:00:00.000Z'),
      seller: { type: 'private', name: 'Ana', phone: '+382' },
    });
  });

  it('counts the rows when the server sends no total, and names the status of a failed request', async () => {
    respond([row(), row({ _id: 'v2' })]);
    const first = await mount();
    expect(first.result.current.totalVillaCount).toBe(2);
    first.unmount();

    respond([], { ok: false, status: 503 });
    const { result } = await mount();
    expect(result.current.error).toBe('Failed to fetch villas (503)');
  });
});

describe('useVillaSearch — optimistic window events', () => {
  it('applies a status change and removes a deleted villa at once', async () => {
    respond([row(), row({ _id: 'v2' })], { total: 2 });
    const { result } = await mount();
    act(() => {
      window.dispatchEvent(new CustomEvent('property-status-update', { detail: { id: 'v1', status: 'rented', rentedAt: 5, rentedUntil: 9 } }));
      window.dispatchEvent(new CustomEvent('property-deleted', { detail: { id: 'v2' } }));
    });
    expect(result.current.villaProperties).toHaveLength(1);
    expect(result.current.villaProperties[0]).toMatchObject({ id: 'v1', status: 'rented', rentedAt: 5, rentedUntil: 9 });
  });
});

describe('useVillaSearch — the deep link', () => {
  it('puts the destination in the box and flies to valid coordinates without a lookup', async () => {
    window.history.replaceState(null, '', '/villas?destination=%20Budva%20&lat=42.29&lng=18.84&zoom=12');
    const { result } = await mount();
    expect(result.current.filters).toMatchObject({ query: 'Budva', propertyType: 'luxury-villa', listingType: 'rent' });
    expect(result.current.flyToTarget).toEqual({ center: [42.29, 18.84], zoom: 12 });
    expect(h.searchLocation).not.toHaveBeenCalled();
  });

  it('drops coordinates out of range and caps the destination at 80 characters', async () => {
    window.history.replaceState(null, '', `/villas?destination=${'x'.repeat(100)}&lat=95&lng=18&zoom=12`);
    const { result } = await mount();
    expect(result.current.filters.query).toHaveLength(80);
    expect(result.current.flyToTarget).not.toEqual({ center: [95, 18], zoom: 12 });
  });
});

describe('useVillaSearch — filters', () => {
  it('keeps the type and market locked; the market is the toggle', async () => {
    const { result } = await mount();
    act(() => result.current.handleFilterChange('propertyType', 'apartment'));
    act(() => result.current.handleFilterChange('listingType', 'sale'));
    expect(result.current.filters).toMatchObject({ propertyType: 'luxury-villa', listingType: 'rent' });
    act(() => result.current.handleListingModeChange('sale'));
    expect(result.current.listingMode).toBe('sale');
  });

  it('flies to a picked country; reset returns to the defaults, both markets and the whole region', async () => {
    const { result } = await mount();
    act(() => result.current.handleListingModeChange('rent'));
    act(() => result.current.handleFilterChange('country', 'Montenegro'));
    expect(result.current.activeFilters.country).toBe('Montenegro');
    expect(result.current.flyToTarget?.center).toEqual(expect.any(Array));
    act(() => result.current.handleResetFilters());
    expect(result.current.filters).toMatchObject({ country: 'any', propertyType: 'luxury-villa', listingType: 'rent', query: '' });
    expect(result.current.listingMode).toBe('any');
    expect(result.current.flyToTarget).toEqual({ center: [42.5, 20.5], zoom: 6 });
  });
});

describe('useVillaSearch — saving the search', () => {
  it('asks a visitor to sign up first, and refuses an empty search', async () => {
    const visitor = await mount();
    await act(async () => { await visitor.result.current.handleSaveSearchArea(); });
    expect(h.dispatch).toHaveBeenCalledWith({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'signup' } });
    visitor.unmount();

    h.isAuthenticated = true;
    const { result } = await mount();
    await act(async () => { await result.current.handleSaveSearchArea(); });
    expect(h.addSavedSearch).not.toHaveBeenCalled();
    expect(result.current.toast.message).toMatch(/Cannot save an empty search/);
  });

  it('saves the map view with the villa filters of the chosen market', async () => {
    h.isAuthenticated = true;
    const { result } = await mount();
    act(() => result.current.handleListingModeChange('sale'));
    act(() => result.current.handleMapMove(box()));
    await act(async () => { await result.current.handleSaveSearchArea(); });
    const saved = h.addSavedSearch.mock.calls[0][0];
    expect(saved).toMatchObject({ name: 'Area near Budva', filters: { propertyType: 'luxury-villa', listingType: 'sale', query: '' } });
    expect(JSON.parse(saved.drawnBoundsJSON)).toEqual({ _southWest: { lat: 42.2, lng: 18.7 }, _northEast: { lat: 42.4, lng: 18.9 } });
    expect(result.current.toast).toMatchObject({ type: 'success' });
  });

  it('a typed search wins over the map view; a drawn area wins over both', async () => {
    h.isAuthenticated = true;
    const { result } = await mount();
    act(() => result.current.handleMapMove(box()));
    act(() => result.current.handleFilterChange('minPrice', 1000));
    await act(async () => { await result.current.handleSaveSearchArea(); });
    expect(h.searchName).toHaveBeenCalledWith(expect.objectContaining({ propertyType: 'luxury-villa', listingType: 'any', minPrice: null }));
    expect(h.addSavedSearch.mock.calls[0][0]).toMatchObject({ name: 'Search', drawnBoundsJSON: null });

    act(() => result.current.handleDrawComplete(box()));
    await act(async () => { await result.current.handleSaveSearchArea(); });
    expect(h.addSavedSearch.mock.calls[1][0]).toMatchObject({ name: 'Budva' });
    expect(h.addSavedSearch.mock.calls[1][0].drawnBoundsJSON).toContain('_southWest');
  });
});
