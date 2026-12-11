/**
 * Characterization tests for useRentalSearch, written before the P3-B6d refactor and kept
 * unchanged after it. Searching and the AI hand-off are covered by src/tests/rental-search.test.ts;
 * what is pinned here is the rest: the one request and how its rows are read, the optimistic
 * window events, `?q=` on arrival, the country fly, reset, and the save-search priority
 * (drawn area, then the form, then the map view, else an error).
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
}));

vi.mock('@/services/osmService', () => ({
  searchLocation: vi.fn().mockResolvedValue([]),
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

const { useRentalSearch } = await import('../presentation/hooks/useRentalSearch');
const { API_CONFIG } = await import('@/src/shared/constants/app.constants');

const row = (overrides: Record<string, unknown> = {}) => ({
  _id: 'r1', title: 'Flat', city: 'Tirana', country: 'Albania', lat: 41.33, lng: 19.82, price: 500,
  beds: 2, baths: 1, sqft: 70, propertyType: 'apartment', status: 'available', createdAt: 1, ...overrides,
});

let fetchMock: ReturnType<typeof vi.fn>;
const respond = (properties: unknown[], ok = true) =>
  fetchMock.mockResolvedValue({ ok, headers: new Headers({ 'content-type': 'application/json' }), json: async () => ({ properties }) });

beforeEach(() => {
  h.isAuthenticated = false;
  h.dispatch.mockReset();
  h.addSavedSearch.mockReset().mockResolvedValue(undefined);
  h.searchName.mockReset().mockResolvedValue('Search');
  h.coordsName.mockReset().mockResolvedValue('Tirana');
  fetchMock = vi.fn();
  respond([row()]);
  vi.stubGlobal('fetch', fetchMock);
  window.history.replaceState(null, '', '/');
});
afterEach(() => {
  vi.unstubAllGlobals();
  window.history.replaceState(null, '', '/');
});

const mount = async () => {
  const client = createTestQueryClient();
  const wrapper = ({ children }: { children: React.ReactNode }) => React.createElement(QueryClientProvider, { client }, children);
  const view = renderHook(() => useRentalSearch(), { wrapper });
  await waitFor(() => expect(view.result.current.isLoading).toBe(false));
  return view;
};

const box = () => L.latLngBounds(L.latLng(41.2, 19.7), L.latLng(41.4, 19.9));

describe('useRentalSearch — loading', () => {
  it('asks once for every rental but the villas, and reads the rows', async () => {
    respond([row({
      _id: 'r9', listingType: undefined,
      sellerId: { _id: 'u1', role: 'agent', name: 'Ana', phone: '+355', agencyName: 'A', agencyId: 'g1', avatarUrl: 'x.png' },
      rentedAt: '2026-01-01T00:00:00.000Z', rentedUntil: '2026-07-01T00:00:00.000Z', availableFrom: '2026-08-01T00:00:00.000Z',
    })]);
    const { result } = await mount();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const url = String(fetchMock.mock.calls[0][0]);
    expect(url.startsWith(`${API_CONFIG.BASE_URL}/properties?`)).toBe(true);
    expect(url.split('?')[1]).toBe('listingType=rent&excludePropertyType=luxury-villa&limit=3000');
    const [p] = result.current.rentalProperties;
    expect(p).toMatchObject({
      id: 'r9', sellerId: 'u1', listingType: 'rent',
      rentedAt: Date.parse('2026-01-01T00:00:00.000Z'),
      rentedUntil: Date.parse('2026-07-01T00:00:00.000Z'),
      availableFrom: Date.parse('2026-08-01T00:00:00.000Z'),
      seller: { type: 'agent', name: 'Ana', phone: '+355', agencyName: 'A', agencyId: 'g1', avatarUrl: 'x.png' },
    });
  });

  it('gives a private seller with no details when the row has none, and says so when the request fails', async () => {
    const first = await mount();
    expect(first.result.current.rentalProperties[0].seller).toEqual({ type: 'private', name: '', phone: '' });
    first.unmount();

    respond([], false);
    const { result } = await mount();
    expect(result.current.error).toBe('Failed to fetch rental properties');
    expect(result.current.rentalProperties).toEqual([]);
  });
});

describe('useRentalSearch — optimistic window events', () => {
  it('applies a status change and removes a deleted listing at once', async () => {
    respond([row(), row({ _id: 'r2' })]);
    const { result } = await mount();
    act(() => {
      window.dispatchEvent(new CustomEvent('property-status-update', { detail: { id: 'r1', status: 'rented', rentedAt: 5, rentedUntil: 9 } }));
    });
    expect(result.current.rentalProperties[0]).toMatchObject({ id: 'r1', status: 'rented', rentedAt: 5, rentedUntil: 9 });
    act(() => {
      window.dispatchEvent(new CustomEvent('property-status-update', { detail: { id: 'r2' } }));
      window.dispatchEvent(new CustomEvent('property-deleted', { detail: { id: 'r1' } }));
    });
    expect(result.current.rentalProperties.map(p => p.id)).toEqual(['r2']);
    expect(result.current.rentalProperties[0].status).toBe('available');
  });
});

describe('useRentalSearch — filters and the map', () => {
  it('starts from ?q= and the rental defaults', async () => {
    window.history.replaceState(null, '', '/rentals?q=Tirana');
    const { result } = await mount();
    expect(result.current.filters).toMatchObject({ query: 'Tirana', listingType: 'rent', saleStatus: 'all' });
  });

  it('flies to a picked country; reset returns to the defaults and the whole region', async () => {
    const { result } = await mount();
    act(() => result.current.handleFilterChange('country', 'Albania'));
    expect(result.current.activeFilters.country).toBe('Albania');
    expect(result.current.flyToTarget).toEqual({ center: [41.1, 20.1], zoom: expect.any(Number) });

    act(() => result.current.handleResetFilters());
    expect(result.current.filters).toMatchObject({ country: 'any', listingType: 'rent', saleStatus: 'all', query: '' });
    expect(result.current.flyToTarget).toEqual({ center: [42.5, 20.5], zoom: 6 });
  });

  it('says so when there is no location to recentre on', async () => {
    const { result } = await mount();
    act(() => result.current.handleRecenterOnUser());
    expect(result.current.toast).toEqual({ show: true, message: 'Your location is not available.', type: 'error' });
  });
});

describe('useRentalSearch — saving the search', () => {
  it('asks a visitor to sign up first', async () => {
    const { result } = await mount();
    await act(async () => { await result.current.handleSaveSearchArea(); });
    expect(h.dispatch).toHaveBeenCalledWith({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'signup' } });
    expect(h.addSavedSearch).not.toHaveBeenCalled();
  });

  it('refuses an empty search', async () => {
    h.isAuthenticated = true;
    const { result } = await mount();
    await act(async () => { await result.current.handleSaveSearchArea(); });
    expect(h.addSavedSearch).not.toHaveBeenCalled();
    expect(result.current.toast.type).toBe('error');
    expect(result.current.toast.message).toMatch(/Cannot save an empty search/);
  });

  it('saves the map view as "Area near …" with plain rental filters', async () => {
    h.isAuthenticated = true;
    const { result } = await mount();
    act(() => result.current.handleMapMove(box()));
    await act(async () => { await result.current.handleSaveSearchArea(); });
    expect(h.coordsName).toHaveBeenCalledWith(expect.closeTo(41.3, 6), expect.closeTo(19.8, 6), expect.anything());
    const saved = h.addSavedSearch.mock.calls[0][0];
    expect(saved).toMatchObject({ name: 'Area near Tirana', seenPropertyIds: [] });
    expect(saved.filters).toMatchObject({ listingType: 'rent', query: '', saleStatus: 'available' });
    expect(JSON.parse(saved.drawnBoundsJSON)).toEqual({ _southWest: { lat: 41.2, lng: 19.7 }, _northEast: { lat: 41.4, lng: 19.9 } });
    expect(result.current.toast).toMatchObject({ type: 'success', message: 'Search saved successfully!' });
  });

  it('a typed search wins over the map view and is named by the AI', async () => {
    h.isAuthenticated = true;
    const { result } = await mount();
    act(() => result.current.handleMapMove(box()));
    act(() => result.current.handleFilterChange('minPrice', 300));
    await act(async () => { await result.current.handleSaveSearchArea(); });
    // Area-only: the saved filters are the plain ones, though the form decided the branch.
    expect(h.searchName).toHaveBeenCalledWith(expect.objectContaining({ listingType: 'rent', minPrice: null }));
    expect(h.addSavedSearch.mock.calls[0][0]).toMatchObject({ name: 'Search', drawnBoundsJSON: null });
  });

  it('a drawn area wins over everything and clears the typed text', async () => {
    h.isAuthenticated = true;
    const { result } = await mount();
    act(() => result.current.handleFilterChange('minPrice', 300));
    act(() => result.current.handleDrawComplete(box()));
    expect(result.current.filters.query).toBe('');
    await act(async () => { await result.current.handleSaveSearchArea(); });
    expect(h.coordsName).toHaveBeenCalled();
    expect(h.searchName).not.toHaveBeenCalled();
    expect(h.addSavedSearch.mock.calls[0][0]).toMatchObject({ name: 'Tirana', filters: { listingType: 'rent' } });
    expect(h.addSavedSearch.mock.calls[0][0].drawnBoundsJSON).toContain('_southWest');
  });

  it('shows the reason a save failed', async () => {
    h.isAuthenticated = true;
    h.addSavedSearch.mockRejectedValue(new Error('Limit reached'));
    const { result } = await mount();
    act(() => result.current.handleMapMove(box()));
    await act(async () => { await result.current.handleSaveSearchArea(); });
    expect(result.current.toast).toMatchObject({ type: 'error', message: 'Limit reached' });
    expect(result.current.isSaving).toBe(false);
  });
});
