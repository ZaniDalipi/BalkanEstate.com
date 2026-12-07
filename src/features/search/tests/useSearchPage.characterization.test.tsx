/**
 * Characterization tests for the search page's state hook, written before the P3-B6c split and
 * kept unchanged after it (except mock and import paths, which follow the move): the URL it reads
 * on mount, the list it derives (filters → text relax → drawn area → map view → out of area),
 * the query debounce, the country fly targets, the save-search priority, the AI hand-off and the
 * realtime refetch. The search state lives in a test provider that merges updates the way
 * AppContext's `updateSearchPageState` does; every update is also recorded.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import type { Filters, Property, SearchPageState } from '@/types';
import { initialFilters } from '@/types';
import { BALKAN_COUNTRIES } from '@/src/shared/geo/countries';

type App = {
  state: Record<string, unknown> & { searchPageState: SearchPageState };
  dispatch: ReturnType<typeof vi.fn>;
  fetchProperties: ReturnType<typeof vi.fn>;
  updateSearchPageState: (patch: Partial<SearchPageState>) => void;
};

const h = vi.hoisted(() => ({
  useApp: (() => null) as () => unknown,
  updates: [] as Array<Record<string, unknown>>,
  realtime: null as null | Record<string, () => void>,
  addSaved: vi.fn(),
  nameFromFilters: vi.fn(),
  nameFromCoords: vi.fn(),
  searchLocation: vi.fn(),
  places: vi.fn(),
  navigate: vi.fn(),
  remember: vi.fn(),
  mapView: null as unknown,
}));

vi.mock('@/context/AppContext', () => ({ useAppContext: () => h.useApp() }));
vi.mock('@/src/features/saved', () => ({ useAddSavedSearch: () => h.addSaved }));
vi.mock('@/src/features/properties', () => ({
  useRealtimeProperties: (callbacks: Record<string, () => void>) => { h.realtime = callbacks; },
  useClosedProperties: () => ({ closedProperties: [], isLoadingClosed: false }),
}));
vi.mock('@/services/geminiService', () => ({
  generateSearchName: h.nameFromFilters,
  generateSearchNameFromCoords: h.nameFromCoords,
}));
vi.mock('@/services/osmService', () => ({
  searchLocation: h.searchLocation,
  getZoomFromBoundingBox: () => 11,
}));
vi.mock('@/src/features/search/presentation/hooks/useFeatureMatches', () => ({ useFeatureMatches: () => undefined }));
vi.mock('@/src/features/search/domain/places', () => ({ searchPlaces: h.places }));
vi.mock('@/src/app/router/navigation', () => ({ navigate: h.navigate }));
vi.mock('@/src/features/map', () => ({ readMapView: () => h.mapView, rememberOpenedProperty: h.remember }));
vi.mock('@/src/shared/utils/searchLayout', () => ({ getSearchLayout: () => 'desktop' }));

import { useSearchPage } from '../presentation/hooks/useSearchPage';
import { serializeBounds } from '../domain/mapBounds';

const AppCtx = React.createContext<App | null>(null);
h.useApp = function useHarnessApp() { return React.useContext(AppCtx); };

type Box = { sw: [number, number]; ne: [number, number] };
const boundsJSON = ({ sw, ne }: Box) =>
  JSON.stringify({ _southWest: { lat: sw[0], lng: sw[1] }, _northEast: { lat: ne[0], lng: ne[1] } });

const TIRANA_BOX: Box = { sw: [41.2, 19.7], ne: [41.4, 19.9] };
const DURRES_BOX: Box = { sw: [41.25, 19.4], ne: [41.4, 19.5] };
const FAR_BOX: Box = { sw: [45.0, 15.0], ne: [45.1, 15.1] };

const home = (id: string, lat: number, lng: number, extra: Partial<Property> = {}): Property => ({
  id, lat, lng, price: 100_000, listingType: 'sale', status: 'active', city: 'Tirana', country: 'Albania',
  title: `Home ${id}`, address: '', description: '', createdAt: Date.now(), beds: 2, baths: 1, sqft: 60,
  propertyType: 'apartment', ...extra,
}) as unknown as Property;

const TIRANA_HOME = home('t1', 41.33, 19.82);
const DURRES_HOME = home('d1', 41.32, 19.45, { city: 'Durrës' });

let app: { dispatch: ReturnType<typeof vi.fn>; fetchProperties: ReturnType<typeof vi.fn> };

const setup = (opts: {
  search?: Partial<SearchPageState>;
  properties?: Property[];
  isAuthenticated?: boolean;
} = {}) => {
  const start: SearchPageState = {
    filters: initialFilters,
    activeFilters: initialFilters,
    mapBoundsJSON: null,
    drawnBoundsJSON: null,
    mobileView: 'list',
    searchMode: 'manual',
    aiChatHistory: [],
    isAiChatModalOpen: false,
    isFiltersOpen: false,
    focusMapOnProperty: null,
    ...opts.search,
  } as SearchPageState;
  const Wrapper = ({ children }: { children: React.ReactNode }) => {
    const [searchPageState, setSearch] = React.useState(start);
    const updateSearchPageState = React.useCallback((patch: Partial<SearchPageState>) => {
      h.updates.push(patch as Record<string, unknown>);
      setSearch(s => ({ ...s, ...patch }));
    }, []);
    const value = React.useMemo<App>(() => ({
      state: {
        properties: opts.properties ?? [],
        isAuthenticated: opts.isAuthenticated ?? false,
        isLoadingProperties: false,
        currentUser: null,
        searchPageState,
      },
      dispatch: app.dispatch,
      fetchProperties: app.fetchProperties,
      updateSearchPageState,
    }), [searchPageState, updateSearchPageState]);
    return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
  };
  return renderHook(() => useSearchPage(), { wrapper: Wrapper });
};

const ids = (ps: Property[]) => ps.map(p => p.id);
const flush = () => act(async () => { await Promise.resolve(); await Promise.resolve(); });

beforeEach(() => {
  h.updates = [];
  h.realtime = null;
  h.mapView = null;
  app = { dispatch: vi.fn(), fetchProperties: vi.fn() };
  [h.addSaved, h.nameFromFilters, h.nameFromCoords, h.searchLocation, h.places, h.navigate, h.remember]
    .forEach(fn => fn.mockReset());
  h.searchLocation.mockResolvedValue([]);
  h.places.mockReturnValue([]);
  window.history.replaceState(null, '', '/search');
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('on mount', () => {
  it('loads homes for sale and refetches on every realtime event', () => {
    setup();
    expect(app.fetchProperties).toHaveBeenCalledWith({ ...initialFilters, listingType: 'sale' });
    app.fetchProperties.mockClear();
    h.realtime!.onPropertyCreated();
    h.realtime!.onPropertyUpdated();
    h.realtime!.onPropertyDeleted();
    expect(app.fetchProperties).toHaveBeenCalledTimes(3);
    expect(app.fetchProperties).toHaveBeenCalledWith();
  });

  it('applies city, country and a known property type from the URL, and flies to the geocoded city', async () => {
    window.history.replaceState(null, '', '/search?city=Tirana&country=Albania&propertyType=apartment');
    h.searchLocation.mockResolvedValue([{ lat: '41.33', lon: '19.82', boundingbox: [] }]);
    const { result } = setup();
    await flush();
    expect(result.current.filters).toMatchObject({ query: 'Tirana', country: 'albania', propertyType: 'apartment' });
    expect(result.current.activeFilters).toMatchObject({ query: 'Tirana', country: 'albania' });
    expect(h.searchLocation).toHaveBeenCalledWith('Tirana, Albania');
    expect(result.current.flyToTarget).toEqual({ center: [41.33, 19.82], zoom: 12 });
  });

  it('ignores an unknown property type from the URL', () => {
    window.history.replaceState(null, '', '/search?q=Durres&propertyType=castle');
    const { result } = setup();
    expect(result.current.filters.query).toBe('Durres');
    expect(result.current.filters.propertyType).toBe('any');
    expect(h.searchLocation).toHaveBeenCalledWith('Durres');
  });

  it('flies to the country centre when only a country is given', () => {
    window.history.replaceState(null, '', '/search?country=montenegro');
    const { result } = setup();
    const me = BALKAN_COUNTRIES.montenegro;
    expect(result.current.flyToTarget).toEqual({ center: me.center, zoom: me.zoom });
  });

  it('flies to lat/lng from the URL, default zoom 18, unless the map view is remembered', () => {
    window.history.replaceState(null, '', '/search?lat=41.3&lng=19.8');
    expect(setup().result.current.flyToTarget).toEqual({ center: [41.3, 19.8], zoom: 18 });

    window.history.replaceState(null, '', '/search?lat=41.3&lng=19.8&zoom=15');
    expect(setup().result.current.flyToTarget).toEqual({ center: [41.3, 19.8], zoom: 15 });

    h.mapView = { center: [1, 2], zoom: 3 };
    expect(setup().result.current.flyToTarget).toBeNull();
  });

  it('flies to a focus position handed over in the state, then clears it', () => {
    const { result } = setup({ search: { focusMapOnProperty: { lat: 42, lng: 19, zoom: 12 } } as Partial<SearchPageState> });
    expect(result.current.flyToTarget).toEqual({ center: [42, 19], zoom: 12 });
    expect(result.current.showDrawHint).toBe(true);
    expect(h.updates).toContainEqual({ focusMapOnProperty: null });
  });
});

describe('the listed homes', () => {
  it('lists only what is in the map view, while the map gets every match', () => {
    const { result } = setup({ properties: [TIRANA_HOME, DURRES_HOME], search: { mapBoundsJSON: boundsJSON(TIRANA_BOX) } });
    expect(ids(result.current.listProperties)).toEqual(['t1']);
    expect(ids(result.current.mapProperties).sort()).toEqual(['d1', 't1']);
    expect(result.current.mapCentre).toEqual({ lat: expect.closeTo(41.3), lng: expect.closeTo(19.8) });
  });

  it('prefers a drawn area with homes in it over the map view', () => {
    const { result } = setup({
      properties: [TIRANA_HOME, DURRES_HOME],
      search: { mapBoundsJSON: boundsJSON(TIRANA_BOX), drawnBoundsJSON: boundsJSON(DURRES_BOX) },
    });
    expect(ids(result.current.listProperties)).toEqual(['d1']);
    expect(result.current.drawnBounds).not.toBeNull();
  });

  it('falls back to the map view when the drawn area is empty', () => {
    const { result } = setup({
      properties: [TIRANA_HOME, DURRES_HOME],
      search: { mapBoundsJSON: boundsJSON(TIRANA_BOX), drawnBoundsJSON: boundsJSON(FAR_BOX) },
    });
    expect(ids(result.current.listProperties)).toEqual(['t1']);
  });

  it('says the area is empty and lists the nearest homes when nothing is in view', () => {
    const { result } = setup({ properties: [TIRANA_HOME, DURRES_HOME], search: { mapBoundsJSON: boundsJSON(FAR_BOX) } });
    expect(result.current.outOfArea).not.toBeNull();
    expect(result.current.listProperties.length).toBeGreaterThan(0);
  });

  it('lists every match before the map has reported a view', () => {
    const { result } = setup({ properties: [TIRANA_HOME, DURRES_HOME] });
    expect(ids(result.current.listProperties).sort()).toEqual(['d1', 't1']);
    expect(result.current.outOfArea).toBeNull();
  });

  it('drops typed text that matches no listing and lets the map search instead', () => {
    const typed = { ...initialFilters, query: 'Rruga e Kavajës 99' };
    const { result } = setup({
      properties: [TIRANA_HOME, DURRES_HOME],
      search: { filters: typed, activeFilters: typed, mapBoundsJSON: boundsJSON(TIRANA_BOX) },
    });
    expect(result.current.baseFilteredProperties).toHaveLength(0);
    expect(result.current.isQueryUnmatched).toBe(true);
    expect(result.current.isTextRelaxed).toBe(true);
    expect(ids(result.current.listProperties)).toEqual(['t1']);
    expect(ids(result.current.mapProperties).sort()).toEqual(['d1', 't1']);
  });

  it('on a phone, a reset lists every match whatever the map shows, until the map moves', () => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 375 });
    const { result } = setup({ properties: [TIRANA_HOME, DURRES_HOME], search: { mapBoundsJSON: boundsJSON(TIRANA_BOX) } });
    expect(result.current.isMobile).toBe(true);
    expect(ids(result.current.listProperties)).toEqual(['t1']);

    act(() => result.current.handleResetFilters());
    expect(h.updates.at(-1)).toEqual({ filters: initialFilters, activeFilters: initialFilters, drawnBoundsJSON: null, isFiltersOpen: false });
    expect(result.current.flyToTarget).toEqual({ center: [44.2, 19.9], zoom: 7 });
    expect(ids(result.current.listProperties).sort()).toEqual(['d1', 't1']);

    const L = { getSouthWest: () => ({ lat: 41.2, lng: 19.7 }), getNorthEast: () => ({ lat: 41.4, lng: 19.9 }) };
    act(() => result.current.handleMapMove(L as never, { lat: 41.3, lng: 19.8 } as never));
    expect(h.updates.at(-1)).toEqual({ mapBoundsJSON: boundsJSON(TIRANA_BOX) });
    expect(ids(result.current.listProperties)).toEqual(['t1']);
  });
});

describe('filter changes', () => {
  it('shows typed text at once and searches it 300ms later', () => {
    vi.useFakeTimers();
    const { result } = setup();
    act(() => result.current.handleFilterChange('query', 'Dur'));
    act(() => result.current.handleFilterChange('query', 'Durr'));
    expect(result.current.filters.query).toBe('Durr');
    expect(result.current.activeFilters.query).toBe('');
    act(() => { vi.advanceTimersByTime(299); });
    expect(result.current.activeFilters.query).toBe('');
    act(() => { vi.advanceTimersByTime(1); });
    expect(result.current.activeFilters.query).toBe('Durr');
    expect(h.updates.filter(u => 'activeFilters' in u)).toHaveLength(1);
  });

  it('a country choice draws its bounds and flies there', () => {
    const { result } = setup();
    act(() => result.current.handleFilterChange('country', 'albania'));
    const al = BALKAN_COUNTRIES.albania;
    const [[s, w], [n, e]] = al.bounds;
    expect(h.updates[0]).toMatchObject({
      filters: { country: 'albania' },
      activeFilters: { country: 'albania' },
      drawnBoundsJSON: boundsJSON({ sw: [s, w], ne: [n, e] }),
    });
    expect(result.current.flyToTarget).toEqual({ center: al.center, zoom: al.zoom });
  });

  it('other filters apply at once; sort changes both sets', () => {
    const { result } = setup();
    act(() => result.current.handleFilterChange('minPrice', 50_000));
    expect(result.current.activeFilters.minPrice).toBe(50_000);
    act(() => result.current.handleSortChange('price_asc'));
    expect(result.current.filters.sortBy).toBe('price_asc');
    expect(result.current.activeFilters.sortBy).toBe('price_asc');
  });

  it('the filters sheet edits a local copy that is applied only on Apply', () => {
    const { result } = setup({ search: { isFiltersOpen: true } });
    act(() => result.current.handleLocalFilterChange('maxPrice', 90_000));
    expect(result.current.localFilters.maxPrice).toBe(90_000);
    expect(result.current.activeFilters.maxPrice).toBeNull();
    act(() => result.current.handleApplyFiltersFromModal());
    expect(h.updates.at(-1)).toMatchObject({ activeFilters: { maxPrice: 90_000 }, isFiltersOpen: false, drawnBoundsJSON: null });
  });

  it('drawing clears the old area; a finished drawing is stored and drops the typed text', () => {
    const typed = { ...initialFilters, query: 'Tirana' };
    const { result } = setup({ search: { filters: typed, activeFilters: typed } });
    act(() => result.current.toggleDrawing());
    expect(result.current.isDrawing).toBe(true);
    expect(h.updates).toContainEqual({ drawnBoundsJSON: null });
    const drawn = { getSouthWest: () => ({ lat: 41.25, lng: 19.4 }), getNorthEast: () => ({ lat: 41.4, lng: 19.5 }) };
    act(() => result.current.handleDrawComplete(drawn as never));
    expect(h.updates.at(-1)).toEqual({ drawnBoundsJSON: boundsJSON(DURRES_BOX), activeFilters: { ...typed, query: '' } });
    expect(result.current.isDrawing).toBe(false);
  });
});

describe('the search box', () => {
  it('an empty search clears the text and the drawn area', async () => {
    const { result } = setup();
    await act(() => result.current.handleSearch(''));
    expect(h.updates.at(-1)).toEqual({ filters: { ...initialFilters, query: '' }, activeFilters: { ...initialFilters, query: '' }, drawnBoundsJSON: null });
  });

  it('a known place flies from the gazetteer without the geocoder', async () => {
    h.places.mockReturnValue([{ place: { lat: 42.29, lng: 18.84, zoom: 13 } }]);
    const { result } = setup();
    await act(() => result.current.handleSearch('Budva'));
    expect(h.places).toHaveBeenCalledWith('Budva', { limit: 1, country: undefined });
    expect(h.searchLocation).not.toHaveBeenCalled();
    expect(result.current.flyToTarget).toEqual({ center: [42.29, 18.84], zoom: 13 });
    expect(result.current.activeFilters.query).toBe('Budva');
  });

  it('an unknown place goes to the geocoder', async () => {
    h.searchLocation.mockResolvedValue([{ lat: '41.5', lon: '19.6', boundingbox: ['1', '2', '3', '4'] }]);
    const { result } = setup();
    await act(() => result.current.handleSearch('Sukth'));
    expect(h.searchLocation).toHaveBeenCalledWith('Sukth');
    expect(result.current.flyToTarget).toEqual({ center: [41.5, 19.6], zoom: 11 });
    expect(result.current.isSearchingLocation).toBe(false);
  });

  it('a listing picked in the omnibox opens its page', () => {
    const { result } = setup();
    act(() => result.current.handleSelectSuggestion({ type: 'property', property: TIRANA_HOME } as never));
    expect(h.remember).toHaveBeenCalledWith('t1');
    expect(h.navigate).toHaveBeenCalledWith(expect.stringMatching(/^\/property\//), { state: { property: TIRANA_HOME } });
  });

  it('a place picked in the omnibox applies it and flies there', () => {
    const { result } = setup();
    act(() => result.current.handleSelectSuggestion({ type: 'place', searchValue: 'Vlorë', lat: 40.46, lng: 19.49, zoom: 13 } as never));
    expect(h.updates.at(-1)).toMatchObject({ activeFilters: { query: 'Vlorë' }, drawnBoundsJSON: null });
    expect(result.current.flyToTarget).toEqual({ center: [40.46, 19.49], zoom: 13 });
  });
});

describe('saving a search', () => {
  const formFilters: Filters = { ...initialFilters, query: 'Tirana', beds: 2 };

  it('asks a visitor to sign up', async () => {
    const { result } = setup();
    await act(() => result.current.handleSaveSearch());
    expect(app.dispatch).toHaveBeenCalledWith({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'signup' } });
    expect(h.addSaved).not.toHaveBeenCalled();
  });

  it('saves a drawn area first, named from its centre', async () => {
    h.nameFromCoords.mockResolvedValue('Durrës');
    const { result } = setup({
      isAuthenticated: true,
      search: { filters: formFilters, activeFilters: formFilters, drawnBoundsJSON: boundsJSON(DURRES_BOX), mapBoundsJSON: boundsJSON(TIRANA_BOX) },
    });
    await act(() => result.current.handleSaveSearch());
    expect(h.addSaved).toHaveBeenCalledWith(expect.objectContaining({
      name: 'Durrës', filters: formFilters, drawnBoundsJSON: boundsJSON(DURRES_BOX), seenPropertyIds: [],
    }));
    expect(h.nameFromFilters).not.toHaveBeenCalled();
    expect(result.current.toast).toEqual({ show: true, message: 'Search saved successfully!', type: 'success' });
  });

  it('saves only the drawn area when asked for the area', async () => {
    h.nameFromCoords.mockResolvedValue('Durrës');
    const { result } = setup({
      isAuthenticated: true,
      search: { filters: formFilters, activeFilters: formFilters, drawnBoundsJSON: boundsJSON(DURRES_BOX) },
    });
    await act(() => result.current.handleSaveSearchArea());
    expect(h.addSaved).toHaveBeenCalledWith(expect.objectContaining({ filters: initialFilters }));
  });

  it('then the form, named by the AI, with no area', async () => {
    h.nameFromFilters.mockResolvedValue('2-bed in Tirana');
    const { result } = setup({
      isAuthenticated: true,
      search: { filters: formFilters, activeFilters: formFilters, mapBoundsJSON: boundsJSON(TIRANA_BOX) },
    });
    await act(() => result.current.handleSaveSearch());
    expect(h.nameFromFilters).toHaveBeenCalledWith(formFilters);
    expect(h.addSaved).toHaveBeenCalledWith(expect.objectContaining({ name: '2-bed in Tirana', filters: formFilters, drawnBoundsJSON: null }));
  });

  it('then the map view, as "Area near …" with empty filters', async () => {
    h.nameFromCoords.mockResolvedValue('Tirana');
    const { result } = setup({ isAuthenticated: true, search: { mapBoundsJSON: boundsJSON(TIRANA_BOX) } });
    await act(() => result.current.handleSaveSearch());
    expect(h.nameFromCoords).toHaveBeenCalledWith(expect.closeTo(41.3), expect.closeTo(19.8), expect.anything());
    expect(h.addSaved).toHaveBeenCalledWith(expect.objectContaining({
      name: 'Area near Tirana', filters: initialFilters, drawnBoundsJSON: boundsJSON(TIRANA_BOX),
    }));
  });

  it('refuses an empty search, and reports a failed save', async () => {
    const empty = setup({ isAuthenticated: true });
    await act(() => empty.result.current.handleSaveSearch());
    expect(h.addSaved).not.toHaveBeenCalled();
    expect(empty.result.current.toast.type).toBe('error');
    expect(empty.result.current.isSaving).toBe(false);

    h.nameFromFilters.mockRejectedValue(new Error('busy'));
    const failing = setup({ isAuthenticated: true, search: { filters: formFilters, activeFilters: formFilters } });
    await act(() => failing.result.current.handleSaveSearch());
    expect(failing.result.current.toast).toEqual({ show: true, message: 'Could not save search. AI might be busy.', type: 'error' });
    expect(failing.result.current.isSaving).toBe(false);
  });
});

describe('AI search', () => {
  it('hands a rental search to the rentals page with its filters', async () => {
    const { result } = setup();
    await act(() => result.current.handleApplyAiFilters({ listingType: 'rent', location: 'Tirana' } as never));
    expect(h.updates).toContainEqual({ isAiChatModalOpen: false });
    expect(h.navigate).toHaveBeenCalledWith('/rentals?q=Tirana', {
      state: { aiSearchFilters: expect.objectContaining({ listingType: 'rent', query: 'Tirana' }) },
    });
  });

  it('a country as the place draws the country and flies there', async () => {
    const { result } = setup();
    await act(() => result.current.handleApplyAiFilters({ location: 'Montenegro', beds: 3 } as never));
    const me = BALKAN_COUNTRIES.montenegro;
    const [[s, w], [n, e]] = me.bounds;
    expect(result.current.activeFilters).toMatchObject({ country: 'montenegro', beds: 3, query: '' });
    expect(result.current.searchMode).toBe('manual');
    expect(h.updates).toContainEqual({ drawnBoundsJSON: boundsJSON({ sw: [s, w], ne: [n, e] }) });
    expect(result.current.flyToTarget).toEqual({ center: me.center, zoom: me.zoom });
  });

  it('a city is geocoded with its country, and its box becomes the map view and the drawn area', async () => {
    h.searchLocation.mockResolvedValue([{ lat: '42.29', lon: '18.84', boundingbox: ['42.2', '42.4', '18.8', '18.9'] }]);
    const { result } = setup();
    await act(() => result.current.handleApplyAiFilters({ location: 'Budva', country: 'Montenegro' } as never));
    expect(h.searchLocation).toHaveBeenCalledWith('Budva, Montenegro');
    const box = boundsJSON({ sw: [42.2, 18.8], ne: [42.4, 18.9] });
    expect(h.updates).toContainEqual({ mapBoundsJSON: box, drawnBoundsJSON: box });
    expect(result.current.flyToTarget).toEqual({ center: [42.29, 18.84], zoom: 12 });
  });
});

describe('serializeBounds', () => {
  it('writes the south-west and north-east corners', () => {
    const b = { getSouthWest: () => ({ lat: 1, lng: 2 }), getNorthEast: () => ({ lat: 3, lng: 4 }) };
    expect(serializeBounds(b as never)).toBe(boundsJSON({ sw: [1, 2], ne: [3, 4] }));
  });
});
