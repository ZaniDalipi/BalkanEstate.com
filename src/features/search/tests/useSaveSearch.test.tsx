/** What "Save search" and "Save area" keep: the search as it is on the page. */
import L from 'leaflet';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { initialFilters, type Filters } from '@/types';

const addSavedSearch = vi.fn(async (_search: unknown) => {});
const context = { state: { isAuthenticated: true }, dispatch: vi.fn(), addSavedSearch };
vi.mock('@/context/AppContext', () => ({ useAppContext: () => context }));
vi.mock('@/services/geminiService', () => ({
  generateSearchName: vi.fn(async () => 'Search'),
  generateSearchNameFromCoords: vi.fn(async () => 'Area'),
}));

const { useSaveSearch } = await import('../presentation/hooks/useSaveSearch');
const bounds = (s: number, w: number, n: number, e: number) => L.latLngBounds([s, w], [n, e]);
const showToast = vi.fn();

const save = async (chosen: Partial<Filters>, drawnBounds: L.LatLngBounds | null = null, mapBounds: L.LatLngBounds | null = bounds(40, 18, 44, 22)) => {
  const { result } = renderHook(() => useSaveSearch({ criteria: { ...initialFilters, ...chosen }, mapBounds, drawnBounds, showToast }));
  await act(() => result.current.handleSaveSearch());
  return addSavedSearch.mock.lastCall?.[0] as { filters: Filters; drawnBoundsJSON: string | null } | undefined;
};

describe('useSaveSearch', () => {
  beforeEach(() => vi.clearAllMocks());

  it('keeps any single filter, without tying it to the map view', async () => {
    expect(await save({ hasPool: true })).toMatchObject({ filters: { hasPool: true }, drawnBoundsJSON: null });
  });

  it('keeps the filters with the drawn area', async () => {
    const saved = await save({ beds: 5 }, bounds(42, 18, 43, 19));
    expect(saved?.filters.beds).toBe(5);
    expect(JSON.parse(saved!.drawnBoundsJSON!)).toMatchObject({ _southWest: { lat: 42, lng: 18 } });
  });

  it('keeps the map view when only the order was changed', async () => {
    expect((await save({ sortBy: 'price_asc' }))?.drawnBoundsJSON).toContain('"lat":40');
  });

  it('has nothing to keep without filters or a map', async () => {
    expect(await save({}, null, null)).toBeUndefined();
    expect(showToast).toHaveBeenCalledWith(expect.any(String), 'error');
  });

  it.each([['buy_pro', 'getPro'], ['delete_one', 'deleteOne']])('says that the limit is reached, and what helps: %s', async (help, text) => {
    addSavedSearch.mockRejectedValueOnce(Object.assign(new Error('no'), { code: 'SAVED_SEARCH_LIMIT_REACHED', details: { limit: 3, help } }));
    await save({ beds: 2 });
    expect(showToast).toHaveBeenLastCalledWith(expect.stringContaining(`savedSearchLimit.${text}`), 'error');
  });

  it('says something else when saving failed for another reason', async () => {
    addSavedSearch.mockRejectedValueOnce(new Error('offline'));
    await save({ beds: 2 });
    expect(showToast).toHaveBeenLastCalledWith(expect.not.stringContaining('savedSearchLimit'), 'error');
  });
});
