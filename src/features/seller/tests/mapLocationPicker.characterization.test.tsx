/**
 * Characterization of `MapLocationPicker` before it is split: the map and
 * marker set-up, popups, moving the pin (click, drag, search, my location,
 * outside changes), the late-address guard, street/satellite, the search box
 * and the geolocation messages. Leaflet, the reverse geocoder and the place
 * search are mocked; the mocks record what the component asks of them.
 */
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';

type Handler = (...args: unknown[]) => void;
const lf = vi.hoisted(() => ({
    mapHandlers: {} as Record<string, Handler>,
    markerHandlers: {} as Record<string, Handler>,
    calls: [] as unknown[][],
    popup: '',
    markerAt: { lat: 0, lng: 0 },
    distance: 0,
    zoom: 15,
    layers: new Set<string>(),
    mapOptions: null as unknown,
    built: 0,
}));

vi.mock('leaflet', () => {
    const latLng = (lat: number, lng: number) => ({ lat, lng, distanceTo: () => lf.distance });
    const marker = {
        addTo: () => marker,
        bindPopup: (html: string) => { lf.popup = html; lf.calls.push(['bindPopup', html]); return marker; },
        openPopup: () => { lf.calls.push(['openPopup']); return marker; },
        setPopupContent: (html: string) => { lf.popup = html; return marker; },
        setLatLng: (p: [number, number] | { lat: number; lng: number }) => {
            lf.markerAt = Array.isArray(p) ? { lat: p[0], lng: p[1] } : { lat: p.lat, lng: p.lng };
            lf.calls.push(['setLatLng', lf.markerAt.lat, lf.markerAt.lng]);
            return marker;
        },
        getLatLng: () => latLng(lf.markerAt.lat, lf.markerAt.lng),
        on: (event: string, fn: Handler) => { lf.markerHandlers[event] = fn; return marker; },
    };
    const map = {
        setView: (p: unknown, z: number) => { lf.calls.push(['setView', p, z]); return map; },
        on: (event: string, fn: Handler) => { lf.mapHandlers[event] = fn; return map; },
        getContainer: () => document.createElement('div'),
        invalidateSize: () => undefined,
        remove: () => { lf.calls.push(['remove']); },
        getZoom: () => lf.zoom,
        flyTo: (p: unknown, z: number, o: unknown) => { lf.calls.push(['flyTo', p, z, o]); return map; },
        panTo: (p: unknown, o: unknown) => { lf.calls.push(['panTo', p, o]); return map; },
        hasLayer: (l: { name: string }) => lf.layers.has(l.name),
        addLayer: (l: { name: string }) => { lf.layers.add(l.name); lf.calls.push(['addLayer', l.name]); return map; },
        removeLayer: (l: { name: string }) => { lf.layers.delete(l.name); lf.calls.push(['removeLayer', l.name]); return map; },
    };
    const tileLayer = (url: string) => {
        const name = url.includes('arcgis') ? 'satellite' : 'street';
        return { name, addTo: () => { lf.layers.add(name); } };
    };
    const L = {
        map: (_el: unknown, options: unknown) => { lf.mapOptions = options; lf.built += 1; return map; },
        tileLayer,
        marker: (p: [number, number]) => { lf.markerAt = { lat: p[0], lng: p[1] }; return marker; },
        latLng,
        Icon: { Default: { prototype: {}, mergeOptions: () => undefined } },
    };
    return { default: L, ...L };
});

const geo = vi.hoisted(() => ({ reverse: vi.fn() }));
vi.mock('@/src/infrastructure/geo/osmService', () => ({ reverseGeocode: geo.reverse }));

const search = vi.hoisted(() => ({
    state: {
        query: '',
        suggestions: [] as { id: string; title: string; subtitle?: string; distanceKm?: number }[],
        isSearching: false,
    },
    setQuery: vi.fn(),
    resolve: vi.fn(),
    reset: vi.fn(),
    args: null as unknown,
}));
vi.mock('@/src/features/seller/presentation/hooks/useLocationSearch', () => ({
    MIN_QUERY_LENGTH: 3,
    useLocationSearch: (args: unknown) => {
        search.args = args;
        return {
            query: search.state.query,
            setQuery: search.setQuery,
            suggestions: search.state.suggestions,
            isSearching: search.state.isSearching,
            resolveSuggestion: search.resolve,
            reset: search.reset,
        };
    },
}));

vi.mock('react-i18next', () => ({
    useTranslation: () => ({ t: (key: string, fallback?: unknown) => (typeof fallback === 'string' ? fallback : key) }),
}));

const { default: MapLocationPicker } = await import('@/src/features/seller/presentation/components/MapLocationPicker');
type Props = React.ComponentProps<typeof MapLocationPicker>;

const base = (over: Partial<Props> = {}): Props => ({
    lat: 41.9981, lng: 21.4254, address: 'Skopje', onLocationChange: vi.fn(), onAddressChange: vi.fn(), ...over,
});

const flush = () => act(async () => { await Promise.resolve(); await Promise.resolve(); });

const getCurrentPosition = vi.fn();
beforeEach(() => {
    for (const k of Object.keys(lf.mapHandlers)) delete lf.mapHandlers[k];
    for (const k of Object.keys(lf.markerHandlers)) delete lf.markerHandlers[k];
    lf.calls = [];
    lf.built = 0;
    lf.distance = 0;
    lf.zoom = 15;
    lf.layers = new Set();
    search.state = { query: '', suggestions: [], isSearching: false };
    search.setQuery.mockReset();
    search.resolve.mockReset();
    search.reset.mockReset();
    geo.reverse.mockReset().mockResolvedValue({ display_name: 'Ulica 1, Skopje' });
    getCurrentPosition.mockReset();
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { getCurrentPosition } });
});
afterEach(() => {
    vi.useRealTimers();
});

describe('set-up', () => {
    it('builds the map once at the given place and zoom, street tiles on, a popup on the pin', () => {
        const props = base({ zoom: 12, address: 'x'.repeat(70) });
        const { rerender, unmount } = render(<MapLocationPicker {...props} />);
        // The first setView builds the map; the pin-sync effect then also runs
        // once on mount (no distance to cover, so an un-animated setView).
        expect(lf.calls.find((c) => c[0] === 'setView')).toEqual(['setView', [41.9981, 21.4254], 12]);
        expect(lf.built).toBe(1);
        expect(lf.mapOptions).toMatchObject({ minZoom: 6, maxZoom: 19, preferCanvas: true });
        expect(lf.layers.has('street')).toBe(true);
        expect(lf.calls.find((c) => c[0] === 'bindPopup')![1]).toBe(`<b>search:map.dragToAdjust</b><br>${'x'.repeat(60)}…`);
        rerender(<MapLocationPicker {...props} zoom={14} />);
        expect(lf.built).toBe(1);
        unmount();
        expect(lf.calls.some((c) => c[0] === 'remove')).toBe(true);
    });

    it('defaults the zoom to 15 and passes the city centre to the search', () => {
        render(<MapLocationPicker {...base({ country: 'North Macedonia', city: 'Skopje', cityLat: 42, cityLng: 21.4 })} />);
        expect(lf.calls.find((c) => c[0] === 'setView')![2]).toBe(15);
        expect(search.args).toEqual({ country: 'North Macedonia', city: 'Skopje', cityCentre: { lat: 42, lng: 21.4 } });
    });

    it('shows the heading (or the caller title), and the pin coordinates', () => {
        const { unmount } = render(<MapLocationPicker {...base()} />);
        expect(screen.getByText('search:map.propertyLocation')).toBeTruthy();
        expect(screen.getByText('41.998100')).toBeTruthy();
        expect(screen.getByText('21.425400')).toBeTruthy();
        unmount();
        render(<MapLocationPicker {...base({ title: 'Destination' })} />);
        expect(screen.getByText('Destination')).toBeTruthy();
    });
});

describe('moving the pin on the map', () => {
    it('click moves the pin, reports it, and then the address', async () => {
        const props = base();
        render(<MapLocationPicker {...props} />);
        await act(async () => { lf.mapHandlers.click({ latlng: { lat: 41.5, lng: 21.5 } }); });
        expect(props.onLocationChange).toHaveBeenCalledWith(41.5, 21.5);
        expect(lf.popup).toBe('<b>search:map.locationSet</b><br>Lat: 41.500000, Lng: 21.500000');
        expect(geo.reverse).toHaveBeenCalledWith(41.5, 21.5);
        expect(props.onAddressChange).toHaveBeenCalledWith('Ulica 1, Skopje');
    });

    it('drops an address that comes back after the pin moved on', async () => {
        let first: (v: unknown) => void = () => {};
        geo.reverse
            .mockImplementationOnce(() => new Promise((r) => { first = r; }))
            .mockResolvedValueOnce({ display_name: 'Second' });
        const props = base();
        render(<MapLocationPicker {...props} />);
        await act(async () => { lf.mapHandlers.click({ latlng: { lat: 1, lng: 1 } }); });
        await act(async () => { lf.mapHandlers.click({ latlng: { lat: 2, lng: 2 } }); });
        await act(async () => { first({ display_name: 'First' }); });
        expect(props.onAddressChange).toHaveBeenCalledTimes(1);
        expect(props.onAddressChange).toHaveBeenCalledWith('Second');
    });

    it('does not look the address up without an address callback', async () => {
        render(<MapLocationPicker {...base({ onAddressChange: undefined })} />);
        await act(async () => { lf.mapHandlers.click({ latlng: { lat: 1, lng: 1 } }); });
        expect(geo.reverse).not.toHaveBeenCalled();
    });

    it('shows the dragging popup and reports the drop', async () => {
        const props = base();
        render(<MapLocationPicker {...props} />);
        act(() => {
            lf.markerHandlers.dragstart({});
            lf.markerHandlers.drag({ target: { getLatLng: () => ({ lat: 40.5, lng: 20.5 }) } });
        });
        expect(lf.popup).toBe('<b>search:map.dragging</b><br>Lat: 40.500000, Lng: 20.500000');
        await act(async () => { lf.markerHandlers.dragend({ target: { getLatLng: () => ({ lat: 40.6, lng: 20.6 }) } }); });
        expect(props.onLocationChange).toHaveBeenLastCalledWith(40.6, 20.6);
    });

    it('reports a settled zoom', () => {
        const onZoomChange = vi.fn();
        render(<MapLocationPicker {...base({ onZoomChange })} />);
        lf.zoom = 11;
        lf.mapHandlers.zoomend();
        expect(onZoomChange).toHaveBeenCalledWith(11);
    });
});

describe('following outside changes', () => {
    const moveTo = (distance: number, zoom = 12) => {
        const props = base({ zoom });
        const { rerender } = render(<MapLocationPicker {...props} />);
        lf.calls = [];
        lf.distance = distance;
        rerender(<MapLocationPicker {...props} lat={42.1} lng={21.1} address="New place" />);
        return lf.calls;
    };

    it('flies a long way at zoom 15 or more', () => {
        const calls = moveTo(800, 12);
        expect(calls.find((c) => c[0] === 'flyTo')).toEqual(['flyTo', expect.objectContaining({ lat: 42.1, lng: 21.1 }), 15, { duration: 0.8, easeLinearity: 0.4 }]);
        expect(lf.popup).toBe('<b>search:map.dragToAdjust</b><br>New place');
    });

    it('pans a short way and jumps a tiny one', () => {
        expect(moveTo(300).find((c) => c[0] === 'panTo')![2]).toEqual({ duration: 0.5 });
    });

    it('jumps a tiny distance without animation', () => {
        lf.zoom = 13;
        const calls = moveTo(50);
        expect(calls.find((c) => c[0] === 'setView')).toEqual(['setView', expect.objectContaining({ lat: 42.1 }), 13]);
    });

    it('opens the popup after the animation', () => {
        vi.useFakeTimers();
        const props = base({ zoom: 12 });
        const { rerender } = render(<MapLocationPicker {...props} />);
        act(() => { vi.runOnlyPendingTimers(); });
        lf.calls = [];
        lf.distance = 800;
        rerender(<MapLocationPicker {...props} lat={42.1} lng={21.1} />);
        const calls = lf.calls;
        const opened = () => calls.filter((c) => c[0] === 'openPopup').length;
        act(() => { vi.advanceTimersByTime(899); });
        expect(opened()).toBe(0);
        act(() => { vi.advanceTimersByTime(1); });
        expect(opened()).toBe(1);
    });

    it('does not move the pin while it is being dragged', () => {
        const props = base();
        const { rerender } = render(<MapLocationPicker {...props} />);
        act(() => { lf.markerHandlers.dragstart({}); });
        lf.calls = [];
        rerender(<MapLocationPicker {...props} lat={42.1} lng={21.1} />);
        expect(lf.calls.some((c) => c[0] === 'setLatLng')).toBe(false);
    });
});

describe('street or satellite', () => {
    it('swaps the tile layers', () => {
        render(<MapLocationPicker {...base()} />);
        fireEvent.click(screen.getByRole('button', { name: 'search:map.satellite' }));
        expect(lf.layers).toEqual(new Set(['satellite']));
        expect(screen.getByRole('button', { name: 'search:map.satellite' }).className).toContain('bg-primary');
        fireEvent.click(screen.getByRole('button', { name: 'search:map.street' }));
        expect(lf.layers).toEqual(new Set(['street']));
    });
});

describe('search box', () => {
    const results = [
        { id: 'a', title: 'Centar', subtitle: 'Skopje', distanceKm: 1.2 },
        { id: 'b', title: 'Aerodrom' },
    ];

    it('types into the search and opens the results', () => {
        search.state.suggestions = results;
        render(<MapLocationPicker {...base()} />);
        expect(screen.queryByRole('listbox')).toBeNull();
        fireEvent.change(screen.getByPlaceholderText('search:map.searchPlaceholder'), { target: { value: 'Cen' } });
        expect(search.setQuery).toHaveBeenCalledWith('Cen');
        const list = screen.getByRole('listbox');
        expect(list.textContent).toContain('Centar');
        expect(list.textContent).toContain('Skopje');
        expect(list.textContent).toContain('search:map.location');
    });

    it('opens the results on focus when there are some', () => {
        search.state.suggestions = results;
        render(<MapLocationPicker {...base()} />);
        fireEvent.focus(screen.getByPlaceholderText('search:map.searchPlaceholder'));
        expect(screen.getByRole('listbox')).toBeTruthy();
    });

    it('shows the spinner while searching and "no results" once a long enough search came back empty', () => {
        search.state = { query: 'Ce', suggestions: [], isSearching: true };
        const a = render(<MapLocationPicker {...base()} />);
        expect(a.container.querySelector('.border-primary.animate-spin')).toBeTruthy();
        a.unmount();
        search.state = { query: 'Ce', suggestions: [], isSearching: false };
        const b = render(<MapLocationPicker {...base()} />);
        fireEvent.change(screen.getByPlaceholderText('search:map.searchPlaceholder'), { target: { value: 'Cex' } });
        expect(screen.queryByText('search:map.noSearchResults')).toBeNull();
        b.unmount();
        search.state = { query: 'Cent', suggestions: [], isSearching: false };
        render(<MapLocationPicker {...base()} />);
        fireEvent.change(screen.getByPlaceholderText('search:map.searchPlaceholder'), { target: { value: 'Centa' } });
        expect(screen.getByText('search:map.noSearchResults')).toBeTruthy();
    });

    it('moves the pin to a picked result and flies there', async () => {
        search.state.suggestions = results;
        search.resolve.mockResolvedValue({ lat: 42.0, lng: 21.43, address: 'Centar, Skopje' });
        const props = base();
        render(<MapLocationPicker {...props} />);
        fireEvent.focus(screen.getByPlaceholderText('search:map.searchPlaceholder'));
        await act(async () => { fireEvent.click(screen.getByText('Centar')); });
        expect(search.resolve).toHaveBeenCalledWith(results[0]);
        expect(lf.markerAt).toEqual({ lat: 42.0, lng: 21.43 });
        expect(props.onLocationChange).toHaveBeenCalledWith(42.0, 21.43);
        expect(props.onAddressChange).toHaveBeenCalledWith('Centar, Skopje');
        expect(lf.calls.find((c) => c[0] === 'flyTo')).toEqual(['flyTo', [42.0, 21.43], 16, { duration: 1.0, easeLinearity: 0.4 }]);
        expect(search.setQuery).toHaveBeenCalledWith('Centar, Skopje');
        expect(search.reset).toHaveBeenCalled();
        expect(screen.queryByRole('listbox')).toBeNull();
    });

    it('Enter picks the first result', async () => {
        search.state.suggestions = results;
        search.resolve.mockResolvedValue({ lat: 1, lng: 2, address: 'A' });
        render(<MapLocationPicker {...base()} />);
        await act(async () => { fireEvent.keyDown(screen.getByPlaceholderText('search:map.searchPlaceholder'), { key: 'Enter' }); });
        expect(search.resolve).toHaveBeenCalledWith(results[0]);
    });

    it('says so when a picked result cannot be looked up', async () => {
        search.state.suggestions = results;
        search.resolve.mockResolvedValue(null);
        const props = base();
        render(<MapLocationPicker {...props} />);
        fireEvent.focus(screen.getByPlaceholderText('search:map.searchPlaceholder'));
        await act(async () => { fireEvent.click(screen.getByText('Aerodrom')); });
        expect(screen.getByText('Could not look up that place. Please try another result or drop the pin on the map.')).toBeTruthy();
        expect(props.onLocationChange).not.toHaveBeenCalled();
    });
});

describe('my location', () => {
    const position = { coords: { latitude: 41.1, longitude: 20.8 } };

    it('flies to the user and fills the address and the search box', async () => {
        getCurrentPosition.mockImplementation((ok: (p: unknown) => void) => ok(position));
        const props = base();
        render(<MapLocationPicker {...props} />);
        await act(async () => { fireEvent.click(screen.getByTitle('search:map.useMyLocation')); });
        await flush();
        expect(getCurrentPosition.mock.calls[0][2]).toEqual({ enableHighAccuracy: true, timeout: 10000, maximumAge: 0 });
        expect(props.onLocationChange).toHaveBeenCalledWith(41.1, 20.8);
        expect(lf.calls.find((c) => c[0] === 'flyTo')).toEqual(['flyTo', [41.1, 20.8], 16, { duration: 1.0, easeLinearity: 0.4 }]);
        expect(props.onAddressChange).toHaveBeenCalledWith('Ulica 1, Skopje');
        expect(search.setQuery).toHaveBeenCalledWith('Ulica 1, Skopje');
        expect((screen.getByTitle('search:map.useMyLocation') as HTMLButtonElement).disabled).toBe(false);
    });

    it('disables the button while locating', () => {
        getCurrentPosition.mockImplementation(() => undefined);
        render(<MapLocationPicker {...base()} />);
        fireEvent.click(screen.getByTitle('search:map.useMyLocation'));
        expect((screen.getByTitle('search:map.useMyLocation') as HTMLButtonElement).disabled).toBe(true);
    });

    it.each([
        [1, 'search:map.locationPermissionDenied'],
        [2, 'search:map.locationUnavailable'],
        [3, 'search:map.locationTimeout'],
        [9, 'search:map.locationError'],
    ])('explains error code %i', (code, message) => {
        getCurrentPosition.mockImplementation((_ok: unknown, fail: (e: unknown) => void) =>
            fail({ code, PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 }));
        render(<MapLocationPicker {...base()} />);
        fireEvent.click(screen.getByTitle('search:map.useMyLocation'));
        expect(screen.getByText(message)).toBeTruthy();
        expect((screen.getByTitle('search:map.useMyLocation') as HTMLButtonElement).disabled).toBe(false);
    });

    it('says so without geolocation', () => {
        Object.defineProperty(navigator, 'geolocation', { configurable: true, value: undefined });
        render(<MapLocationPicker {...base()} />);
        fireEvent.click(screen.getByTitle('search:map.useMyLocation'));
        expect(screen.getByText('search:map.geolocationNotSupported')).toBeTruthy();
    });

    it('auto-detects after 300 ms with a 5-minute cache, silently on failure', async () => {
        vi.useFakeTimers();
        getCurrentPosition.mockImplementation((ok: (p: unknown) => void) => ok(position));
        const props = base({ autoDetectLocation: true });
        render(<MapLocationPicker {...props} />);
        expect(getCurrentPosition).not.toHaveBeenCalled();
        await act(async () => { vi.advanceTimersByTime(300); });
        expect(getCurrentPosition.mock.calls[0][2]).toEqual({ enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 });
        expect(props.onLocationChange).toHaveBeenCalledWith(41.1, 20.8);
        await act(async () => { await Promise.resolve(); });
        expect(props.onAddressChange).toHaveBeenCalledWith('Ulica 1, Skopje');
    });

    it('auto-detect failure shows nothing', async () => {
        vi.useFakeTimers();
        getCurrentPosition.mockImplementation((_ok: unknown, fail: (e: unknown) => void) => fail({ code: 1, PERMISSION_DENIED: 1 }));
        render(<MapLocationPicker {...base({ autoDetectLocation: true })} />);
        await act(async () => { vi.advanceTimersByTime(300); });
        expect(screen.queryByText('search:map.locationPermissionDenied')).toBeNull();
    });

    it('does not auto-detect unless asked', () => {
        vi.useFakeTimers();
        render(<MapLocationPicker {...base()} />);
        act(() => { vi.advanceTimersByTime(1000); });
        expect(getCurrentPosition).not.toHaveBeenCalled();
    });
});
