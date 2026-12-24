/**
 * Characterization of useLocationSearch before its split (P3-B6e), filling
 * the gaps left by src/tests/use-location-search.test.ts: the request
 * parameters, the Places session token, when the geocoder joins in, the cap
 * of 8, skipped rows and the searching flag.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';

const fetchPlacePredictions = vi.fn();
const resolvePlaceDetails = vi.fn();
const isPlacesAvailable = vi.fn();
const searchLocation = vi.fn();
let tokens = 0;

vi.mock('@/shared/places', () => ({
    fetchPlacePredictions: (...args: unknown[]) => fetchPlacePredictions(...args),
    resolvePlaceDetails: (...args: unknown[]) => resolvePlaceDetails(...args),
    isPlacesAvailable: () => isPlacesAvailable(),
    createSessionToken: () => `token-${++tokens}`,
}));
vi.mock('@/src/infrastructure/geo/osmService', () => ({
    searchLocation: (...args: unknown[]) => searchLocation(...args),
    reverseGeocode: vi.fn(),
}));

const { useLocationSearch } = await import('@/src/features/seller/presentation/hooks/useLocationSearch');

const VLORE = { lat: 40.4686, lng: 19.4914 };
const vloreOptions = { country: 'Albania', city: 'Vlore', cityCentre: VLORE };
const noCentre = { country: 'Albania' };

const prediction = (n: number) => ({ placeId: `p${n}`, title: `Zzplace ${n}`, subtitle: 'Vlorë, Albania', distanceKm: n });
const osmRow = (n: number, lat = '40.1', lon = '19.7') => ({
    place_id: n, lat, lon, display_name: `Zzosm ${n}`, class: 'place', type: 'village',
    address: { village: `Zzosm ${n}`, country: 'Albania', country_code: 'al' },
});

beforeEach(() => {
    vi.useFakeTimers();
    tokens = 0;
    fetchPlacePredictions.mockReset().mockResolvedValue([]);
    resolvePlaceDetails.mockReset().mockResolvedValue(null);
    isPlacesAvailable.mockReset().mockReturnValue(false);
    searchLocation.mockReset().mockResolvedValue([]);
});
afterEach(() => vi.useRealTimers());

type Hook = { current: ReturnType<typeof useLocationSearch> };
const type = (result: Hook, q: string) => act(() => { result.current.setQuery(q); });
const settle = () => act(async () => { await vi.advanceTimersByTimeAsync(300); });
const search = async (result: Hook, q: string) => { type(result, q); await settle(); };

describe('useLocationSearch — requests', () => {
    it('asks Places with the country code, the centre, a 100 km bias and the session token', async () => {
        isPlacesAvailable.mockReturnValue(true);
        const { result } = renderHook(() => useLocationSearch(vloreOptions));
        await search(result, 'zzq');
        expect(fetchPlacePredictions).toHaveBeenCalledWith('zzq', {
            countryCode: 'AL', origin: VLORE, biasRadiusKm: 100, sessionToken: 'token-1',
        });
    });

    it('waits 250 ms after the last keystroke and is “searching” meanwhile', async () => {
        const { result } = renderHook(() => useLocationSearch(vloreOptions));
        type(result, 'zzq');
        expect(result.current.isSearching).toBe(true);
        await act(async () => { await vi.advanceTimersByTimeAsync(200); });
        expect(searchLocation).not.toHaveBeenCalled();
        await act(async () => { await vi.advanceTimersByTimeAsync(60); });
        expect(searchLocation).toHaveBeenCalledTimes(1);
        expect(result.current.isSearching).toBe(false);
    });

    it('uses no centre when none is given', async () => {
        const { result } = renderHook(() => useLocationSearch(noCentre));
        await search(result, 'zzq');
        expect(searchLocation).toHaveBeenCalledWith('zzq', 'AL', { near: null, radiusKm: 100 });
    });

    it('a query shorter than 2 clears the list and stops searching', async () => {
        searchLocation.mockResolvedValue([osmRow(1)]);
        const { result } = renderHook(() => useLocationSearch(vloreOptions));
        await search(result, 'zzq');
        expect(result.current.suggestions).toHaveLength(1);
        type(result, ' z ');
        expect(result.current.suggestions).toEqual([]);
        expect(result.current.isSearching).toBe(false);
    });
});

describe('useLocationSearch — the geocoder fallback', () => {
    it('does not ask the geocoder below 3 characters', async () => {
        const { result } = renderHook(() => useLocationSearch(vloreOptions));
        await search(result, 'zq');
        expect(searchLocation).not.toHaveBeenCalled();
    });

    it('does not ask the geocoder once 4 suggestions are in', async () => {
        isPlacesAvailable.mockReturnValue(true);
        fetchPlacePredictions.mockResolvedValue([1, 2, 3, 4].map(prediction));
        const { result } = renderHook(() => useLocationSearch(vloreOptions));
        await search(result, 'zzq');
        expect(searchLocation).not.toHaveBeenCalled();
        expect(result.current.suggestions).toHaveLength(4);
    });

    it('asks it with 3 suggestions, skips rows without numeric coordinates, and caps the list at 8', async () => {
        isPlacesAvailable.mockReturnValue(true);
        fetchPlacePredictions.mockResolvedValue([1, 2, 3].map(prediction));
        searchLocation.mockResolvedValue([
            osmRow(10, 'x', '19'), ...[11, 12, 13, 14, 15, 16, 17].map((n, i) => osmRow(n, String(40 + i), '19.7')),
        ]);
        const { result } = renderHook(() => useLocationSearch(vloreOptions));
        await search(result, 'zzq');
        const ids = result.current.suggestions.map(s => s.id);
        expect(ids).toEqual(['google:p1', 'google:p2', 'google:p3', 'osm:11', 'osm:12', 'osm:13', 'osm:14', 'osm:15']);
        const first = result.current.suggestions[3];
        expect(first.source).toBe('osm');
        expect(first.lat).toBe(40);
        expect(first.distanceKm).toBeGreaterThan(0);
    });
});

describe('useLocationSearch — the Places session', () => {
    it('keeps one token across keystrokes and starts a new one after a detail lookup', async () => {
        isPlacesAvailable.mockReturnValue(true);
        fetchPlacePredictions.mockResolvedValue([prediction(1)]);
        resolvePlaceDetails.mockResolvedValue({ lat: 1, lng: 2 });
        const { result } = renderHook(() => useLocationSearch(vloreOptions));
        await search(result, 'zzq');
        await search(result, 'zzqa');
        expect(fetchPlacePredictions.mock.calls.map(c => c[1].sessionToken)).toEqual(['token-1', 'token-1']);

        let resolved: unknown;
        await act(async () => { resolved = await result.current.resolveSuggestion(result.current.suggestions[0]); });
        expect(resolvePlaceDetails).toHaveBeenCalledWith('p1', 'token-1');
        expect(resolved).toEqual({ lat: 1, lng: 2, address: 'Zzplace 1, Vlorë, Albania' });

        await search(result, 'zzqab');
        expect(fetchPlacePredictions.mock.calls[2][1].sessionToken).toBe('token-2');
    });

    it('a failed detail lookup falls back to the stored coordinates, if any', async () => {
        const { result } = renderHook(() => useLocationSearch(vloreOptions));
        let resolved: unknown;
        await act(async () => {
            resolved = await result.current.resolveSuggestion({ id: 'x', title: 'Here', subtitle: '', source: 'google', placeId: 'p', lat: 3, lng: 4 });
        });
        expect(resolved).toEqual({ lat: 3, lng: 4, address: 'Here' });
    });
});
