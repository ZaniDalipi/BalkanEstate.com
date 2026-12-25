/**
 * Characterization of the map's state hook before its split: the 3D and
 * smooth-zoom styles injected once, the tile layers and the Google switch,
 * the starting state, the measurement link and the satellite switch, the map
 * options (with the phone closing the panel), climate risk, the sun controls
 * (manual time until 3D buildings go off), map moves (passed on at once, the
 * centre debounced by 100 ms), the listings with coordinates, the start view,
 * the popup's View details, and, with a Google key, the 30 s loading timeout
 * and the fallback to Leaflet.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import L from 'leaflet';
import type { Property } from '@/src/shared/types/models';
import { MAP_TILE_LAYERS } from '@/src/shared/map/mapStyles';
import { paths } from '@/src/app/router/paths';
import { navigate } from '@/src/app/router/navigation';
import {
  TILE_LAYERS,
  USE_GOOGLE_MAPS,
  useMapComponent,
  type MapComponentProps,
} from '../presentation/components/useMapComponent';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/src/app/router/navigation', () => ({ navigate: vi.fn() }));

const listing = (id: string, lat: number | null | undefined, lng: number | null | undefined) =>
  ({ id, title: id, lat, lng }) as unknown as Property;

const LISTINGS = [
  listing('ok', 41.3, 19.8),
  listing('no-lat', null, 19.8),
  listing('nan-lng', 41.3, Number.NaN),
  listing('zero', 0, 0),
  listing('undefined-lng', 41.3, undefined),
];

const makeProps = (over: Partial<MapComponentProps> = {}): MapComponentProps => ({
  properties: LISTINGS,
  onMapMove: vi.fn(),
  userLocation: null,
  onSaveSearch: vi.fn(),
  isSaving: false,
  isAuthenticated: true,
  mapBounds: null,
  drawnBounds: null,
  onDrawComplete: vi.fn(),
  isDrawing: false,
  onDrawStart: vi.fn(),
  flyToTarget: null,
  onFlyComplete: vi.fn(),
  onRecenter: vi.fn(),
  isMobile: false,
  searchMode: 'manual',
  ...over,
});

const bounds = L.latLngBounds([41, 19], [42, 20]);

/** The plain state, without the setters and handlers. */
const stateOf = (hook: ReturnType<typeof useMapComponent>) =>
  Object.fromEntries(Object.entries(hook).filter(([key, value]) => typeof value !== 'function' && key !== 'shadowDateTime'));

beforeEach(() => {
  window.history.replaceState(null, '', '/en/search');
  vi.mocked(navigate).mockClear();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useMapComponent', () => {
  it('injects the 3D and smooth-zoom styles once, and exposes the tile layers', () => {
    const styles = document.querySelectorAll('#map-3d-perspective-styles');
    expect(styles).toHaveLength(1);
    expect(styles[0].textContent).toMatchSnapshot();
    expect(TILE_LAYERS).toBe(MAP_TILE_LAYERS);
    expect(USE_GOOGLE_MAPS).toBe(false);
  });

  it('starts on the street map with everything off, the Balkans in view and the listings with coordinates', () => {
    const { result } = renderHook(() => useMapComponent(makeProps()));
    expect(stateOf(result.current)).toMatchSnapshot();
    expect(result.current.shadowDateTime).toBeInstanceOf(Date);
    expect(result.current.t('x')).toBe('x');
    expect(Object.keys(result.current).sort()).toMatchSnapshot('the returned names');
  });

  it('centres on the user at zoom 13', () => {
    const { result } = renderHook(() => useMapComponent(makeProps({ userLocation: [42.4, 19.2] })));
    expect(result.current).toMatchObject({ center: [42.4, 19.2], zoom: 13, userLocation: [42.4, 19.2] });
  });

  it('opens the measuring tool on satellite from a measurement link', () => {
    window.history.replaceState(null, '', '/en/search?measurementId=m1');
    const { result } = renderHook(() => useMapComponent(makeProps()));
    expect(result.current.showMeasurement).toBe(true);
    expect(result.current.mapType).toBe('satellite');
  });

  it('switches to satellite when measuring starts, and the map options pick the tiles', () => {
    const { result } = renderHook(() => useMapComponent(makeProps()));
    act(() => result.current.setShowMeasurement(true));
    expect(result.current.mapType).toBe('satellite');

    act(() => result.current.setIsMapOptionsOpen(true));
    act(() => result.current.handleMapOptionChange('automatic'));
    expect(result.current).toMatchObject({ selectedMapOption: 'automatic', mapType: 'voyager', isMapOptionsOpen: true });
    act(() => result.current.handleMapOptionChange('satellite'));
    expect(result.current.mapType).toBe('satellite');
    act(() => result.current.handleMapOptionChange('streetview'));
    expect(result.current.mapType).toBe('street');

    act(() => result.current.handleClimateRiskChange('flood'));
    expect(result.current.selectedClimateRisk).toBe('flood');
    act(() => result.current.setMapType('dark' as typeof result.current.mapType));
    expect(result.current.mapType).toBe('dark');
  });

  it('closes the map options on a phone after a choice', () => {
    const { result } = renderHook(() => useMapComponent(makeProps({ isMobile: true })));
    act(() => result.current.setIsMapOptionsOpen(true));
    act(() => result.current.handleMapOptionChange('satellite'));
    expect(result.current).toMatchObject({ isMapOptionsOpen: false, mapType: 'satellite' });
  });

  it('keeps the layer toggles', () => {
    const { result } = renderHook(() => useMapComponent(makeProps()));
    act(() => {
      result.current.setIsLegendOpen(true);
      result.current.setShowCadastre(true);
      result.current.setShowLandmarks(true);
      result.current.setIsLayerMenuOpen(true);
      result.current.setCurrentZoom(15);
    });
    expect(result.current).toMatchObject({
      isLegendOpen: true, showCadastre: true, showLandmarks: true, isLayerMenuOpen: true, currentZoom: 15, showHeatMap: false,
    });
  });

  it('takes manual time and season from the sun controls, back to real time when 3D buildings go off', () => {
    const { result } = renderHook(() => useMapComponent(makeProps()));
    const noon = new Date(2026, 5, 21, 12);
    act(() => result.current.setShow3DBuildings(true));
    act(() => result.current.handleShadowTimeChange(noon));
    expect(result.current).toMatchObject({ shadowDateTime: noon, isManualTimeControl: true, show3DBuildings: true });
    act(() => result.current.handleSeasonChange('winter'));
    expect(result.current.selectedSeason).toBe('winter');
    act(() => result.current.setShow3DBuildings(false));
    expect(result.current.isManualTimeControl).toBe(false);
    expect(result.current.shadowDateTime).toBe(noon);
  });

  it('passes map moves on at once to the latest handler, and debounces the centre by 100 ms', () => {
    vi.useFakeTimers();
    const first = vi.fn();
    const second = vi.fn();
    const { result, rerender } = renderHook((props: MapComponentProps) => useMapComponent(props), {
      initialProps: makeProps({ onMapMove: first }),
    });
    const handle = result.current.handleMapMoveWithCenter;
    rerender(makeProps({ onMapMove: second }));
    expect(result.current.handleMapMoveWithCenter).toBe(handle);

    act(() => result.current.handleMapMoveWithCenter(bounds, L.latLng(41.5, 19.5), 9));
    act(() => { vi.advanceTimersByTime(60); });
    act(() => result.current.handleMapMoveWithCenter(bounds, L.latLng(42.1, 20.2), 10));
    expect(first).not.toHaveBeenCalled();
    expect(second.mock.calls.map(([b, c, z]) => [b === bounds, c.lat, c.lng, z])).toEqual([[true, 41.5, 19.5, 9], [true, 42.1, 20.2, 10]]);
    act(() => { vi.advanceTimersByTime(99); });
    expect([result.current.mapCenterLat, result.current.mapCenterLng]).toEqual([41, 22]);
    act(() => { vi.advanceTimersByTime(1); });
    expect([result.current.mapCenterLat, result.current.mapCenterLng]).toEqual([42.1, 20.2]);
  });

  it('opens a listing from its popup with the listing in hand, or by id when it left the view', () => {
    const { result } = renderHook(() => useMapComponent(makeProps()));
    result.current.handlePopupClick('ok');
    result.current.handlePopupClick('no-lat');
    expect(vi.mocked(navigate).mock.calls).toEqual([
      [paths.property('ok'), { state: { property: LISTINGS[0] } }],
      [paths.property('no-lat')],
    ]);
  });
});

describe('useMapComponent with a Google Maps key', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_GOOGLE_MAPS_KEY', 'test-key');
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    delete (window as { google?: unknown }).google;
  });

  const load = async () => import('../presentation/components/useMapComponent');

  it('reports a timeout after 30 s without Google Maps, and clears the timer on unmount', async () => {
    const mod = await load();
    expect(mod.USE_GOOGLE_MAPS).toBe(true);
    vi.useFakeTimers();
    const { result, unmount } = renderHook(() => mod.useMapComponent(makeProps()));
    act(() => { vi.advanceTimersByTime(29_999); });
    expect(result.current.loadingTimedOut).toBe(false);
    act(() => { vi.advanceTimersByTime(1); });
    expect(result.current.loadingTimedOut).toBe(true);

    const second = renderHook(() => mod.useMapComponent(makeProps()));
    second.unmount();
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('sets no timeout when Google Maps is already there, nor if it arrives in time', async () => {
    const mod = await load();
    vi.useFakeTimers();
    (window as { google?: unknown }).google = { maps: {} };
    const ready = renderHook(() => mod.useMapComponent(makeProps()));
    expect(vi.getTimerCount()).toBe(0);
    ready.unmount();

    delete (window as { google?: unknown }).google;
    const { result } = renderHook(() => mod.useMapComponent(makeProps()));
    (window as { google?: unknown }).google = { maps: {} };
    act(() => { vi.advanceTimersByTime(30_000); });
    expect(result.current.loadingTimedOut).toBe(false);
  });

  it('falls back to Leaflet on request and stops waiting for Google', async () => {
    const mod = await load();
    vi.useFakeTimers();
    const { result } = renderHook(() => mod.useMapComponent(makeProps()));
    act(() => result.current.handleFallbackToLeaflet());
    expect(result.current.forceLeaflet).toBe(true);
    act(() => { vi.advanceTimersByTime(30_000); });
    expect(result.current.loadingTimedOut).toBe(false);
  });
});
