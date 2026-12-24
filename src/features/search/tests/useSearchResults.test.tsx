import type { ReactNode } from 'react';
import L from 'leaflet';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { initialFilters, type Filters } from '@/src/shared/types/models';
import { serializeBounds } from '../presentation/mapBounds';
import { useSearchResults } from '../presentation/hooks/useSearchResults';

vi.mock('@/services/socketService', () => {
    const on = () => () => undefined;
    return { socketService: { onPropertyCreated: on, onPropertyUpdated: on, onPropertyDeleted: on, onPropertyStatusChanged: on, onPropertyBulkUpdate: on, isConnected: () => false } };
});

let asked: URL[] = [];
let loaded = 500;
const row = (id: string, lat = 42.1) => ({ id, title: 't', status: 'active', listingType: 'sale', price: 1, beds: 3, city: 'Bar', country: 'Montenegro', lat, lng: 19.1 });
const COUNTS = {
    total: 7694,
    clusters: [{ lat: 42.1, lng: 19.1, count: 7600, south: 42, west: 19, north: 42.2, east: 19.2 }, { lat: 43.9, lng: 19.1, count: 93, south: 43.9, west: 19, north: 43.9, east: 19.2 }],
    listings: [row('alone')],
};

const bounds = L.latLngBounds([42, 19], [42.4, 19.4]);
const render = (criteria: Partial<Filters>, zoom: number | null) => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const view = { mapBoundsJSON: serializeBounds(bounds), mapBounds: bounds, mapZoom: zoom, drawnBounds: null, drawnBoundsJSON: null, isMapShown: true, showAll: false };
    const filters = { ...initialFilters, ...criteria };
    return renderHook(() => useSearchResults(filters, view, true), { wrapper });
};
const countRequests = () => asked.filter((url) => url.pathname.endsWith('/map-clusters'));

describe('useSearchResults on a crowded map', () => {
    beforeEach(() => {
        asked = [];
        loaded = 500;
        vi.stubGlobal('fetch', vi.fn((input: string) => {
            const url = new URL(input, 'http://localhost');
            asked.push(url);
            const body = url.pathname.endsWith('/map-clusters') ? COUNTS : { properties: Array.from({ length: loaded }, (_, i) => row(`p${i}`)) };
            return Promise.resolve(new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } }));
        }));
    });

    it('draws the counts, says the true number, and lists the first matches', async () => {
        const { result } = render({ beds: 2 }, 9);
        await waitFor(() => expect(result.current.mapClusters).toHaveLength(2));
        expect(result.current.mapProperties.map((p) => p.id)).toEqual(['alone']);
        expect(result.current.matchCount).toBe(7601);
        expect(result.current.listProperties).toHaveLength(500);
        expect(Object.fromEntries(countRequests()[0].searchParams)).toMatchObject({ beds: '2', zoom: '9', listingType: 'sale' });
        expect(asked.some((url) => url.searchParams.get('limit') === '3000')).toBe(false);
    });

    it('draws every listing when they are all loaded', async () => {
        loaded = 60;
        const { result } = render({}, 9);
        await waitFor(() => expect(result.current.mapProperties).toHaveLength(60));
        expect(result.current.mapClusters).toBeUndefined();
        expect(result.current.matchCount).toBe(60);
        expect(countRequests()).toHaveLength(0);
    });

    it('loads the homes themselves at street level', async () => {
        const { result } = render({}, 17);
        await waitFor(() => expect(asked.some((url) => url.searchParams.get('limit') === '3000')).toBe(true));
        expect(result.current.mapClusters).toBeUndefined();
        expect(countRequests()).toHaveLength(0);
    });
});
