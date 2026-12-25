/**
 * Characterization of MapComponent before its split: which map it shows
 * (Google, the timeout notice, the error card, Leaflet), what each child is
 * given, and the three small Leaflet helpers (zoom tracking, zoom snapping,
 * fitting a saved area).
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import L from 'leaflet';

type Props = Record<string, unknown> & { children?: React.ReactNode };

const env = vi.hoisted(() => ({
  google: false,
  throwGoogle: false,
  errorMessage: 'Google said no',
  hook: {} as Record<string, unknown>,
  hookProps: null as unknown,
  gateArgs: null as unknown,
  received: {} as Record<string, Record<string, unknown>>,
  map: { options: {} as Record<string, unknown>, fitBounds: (() => undefined) as (...a: unknown[]) => void },
  handlers: {} as Record<string, (e: unknown) => void>,
  preload: { count: 0 },
  requestDraw: () => undefined,
}));

/** A stand-in that prints its name and props (functions as "fn") and keeps them for the test. */
const stub = (name: string) => (props: Props) => {
  env.received[name] = props;
  const { children, ...rest } = props;
  const shown = JSON.stringify(rest, (_k, v) => (typeof v === 'function' ? 'fn' : v));
  return <div data-stub={name} data-props={shown}>{children}</div>;
};

vi.mock('../presentation/components/useMapComponent', () => ({
  get USE_GOOGLE_MAPS() { return env.google; },
  TILE_LAYERS: {
    street: { attribution: 'street-attr', url: 'https://street/{z}/{x}/{y}.png', maxZoom: 21, maxNativeZoom: 19 },
    satellite: { attribution: 'sat-attr', url: 'https://sat/{z}/{x}/{y}.jpg', maxZoom: 20, maxNativeZoom: 18 },
  },
  useMapComponent: (props: unknown) => { env.hookProps = props; return env.hook; },
}));
vi.mock('../presentation/components/GoogleMapsPreloader', () => ({
  preloadGoogleMaps: () => { env.preload.count += 1; },
}));
vi.mock('../presentation/components/GoogleMapComponent', () => ({
  default: (props: Props) => {
    if (env.throwGoogle) throw new Error(env.errorMessage);
    return stub('GoogleMapComponent')(props);
  },
}));
vi.mock('../presentation/components/map-behaviour/FlyToController', () => ({ FlyToController: (p: Props) => stub('FlyToController')(p) }));
vi.mock('../presentation/components/map-behaviour/MapEvents', () => ({ MapEvents: (p: Props) => stub('MapEvents')(p) }));
vi.mock('../presentation/components/map-behaviour/MapDrawEvents', () => ({ MapDrawEvents: (p: Props) => stub('MapDrawEvents')(p) }));
vi.mock('@/src/features/map/presentation/context/HighlightedPropertiesContext', () => ({
  HighlightedPropertiesProvider: (p: Props) => stub('HighlightedPropertiesProvider')(p),
}));
vi.mock('../presentation/components/MapPropertyMarkers', () => ({ default: (p: Props) => stub('MapPropertyMarkers')(p) }));
vi.mock('../presentation/components/ServerClusterMarkers', () => ({ default: (p: Props) => stub('ServerClusterMarkers')(p) }));
vi.mock('../presentation/components/MapFilterControls', () => ({ default: (p: Props) => stub('MapFilterControls')(p) }));
vi.mock('../presentation/components/DrawAreaTip', () => ({ default: (p: Props) => stub('DrawAreaTip')(p) }));
vi.mock('../presentation/components/draw-gate/DrawLoginGate', () => ({ default: (p: Props) => stub('DrawLoginGate')(p) }));
vi.mock('../presentation/components/draw-gate/useDrawLoginGate', () => ({
  useDrawLoginGate: (args: unknown) => { env.gateArgs = args; return { requestDraw: env.requestDraw, open: false }; },
}));
vi.mock('@/src/i18n', () => ({ default: { t: (key: string, fallback: string) => `${fallback}` } }));
vi.mock('@/src/shared/illustrations', () => ({ SoftIcon: ({ name }: { name: string }) => <i data-icon={name} /> }));
vi.mock('react-leaflet', () => ({
  MapContainer: (p: Props) => stub('MapContainer')(p),
  TileLayer: (p: Props) => stub('TileLayer')(p),
  Rectangle: (p: Props) => stub('Rectangle')(p),
  useMap: () => env.map,
  useMapEvents: (handlers: Record<string, (e: unknown) => void>) => { env.handlers = handlers; return env.map; },
}));

import MapComponent from '../presentation/components/MapComponent';

const fn = () => vi.fn();
const makeHook = () => ({
  forceLeaflet: false,
  loadingTimedOut: false,
  handleFallbackToLeaflet: fn(),
  t: (_key: string, fallback: string) => fallback,
  propertiesInView: [{ id: 'p1' }, { id: 'p2' }],
  show3DBuildings: false,
  center: [42.6, 21.1],
  zoom: 9,
  handleMapMoveWithCenter: fn(),
  setCurrentZoom: fn(),
  currentZoom: 9,
  mapType: 'street',
  handlePopupClick: fn(),
  showHeatMap: false,
  shadowDateTime: new Date('2026-06-10T09:00:00Z'),
  showLandmarks: true,
  showCadastre: false,
  selectedClimateRisk: null,
  showMeasurement: true,
  setShowMeasurement: fn(),
  userLocation: null,
  setMapType: fn(),
  isLegendOpen: false,
  setIsLegendOpen: fn(),
  setShowCadastre: fn(),
  setShowLandmarks: fn(),
  setShow3DBuildings: fn(),
  isLayerMenuOpen: false,
  setIsLayerMenuOpen: fn(),
  isMapOptionsOpen: false,
  setIsMapOptionsOpen: fn(),
  selectedMapOption: 'none',
  handleMapOptionChange: fn(),
  handleClimateRiskChange: fn(),
  mapCenterLat: 42.6,
  mapCenterLng: 21.1,
  handleShadowTimeChange: fn(),
  handleSeasonChange: fn(),
  selectedSeason: 'summer',
  isManualTimeControl: false,
});

const drawn = L.latLngBounds([42.5, 21.0], [42.7, 21.2]);
const baseProps = () => ({
  properties: [{ id: 'p1' }, { id: 'p2' }, { id: 'p3' }],
  clusters: [{ id: 'c1', count: 4 }],
  onMapMove: vi.fn(),
  userLocation: [42.66, 21.16],
  onSaveSearch: vi.fn(),
  isSaving: false,
  isAuthenticated: true,
  mapBounds: null,
  drawnBounds: drawn,
  onDrawComplete: vi.fn(),
  isDrawing: false,
  onDrawStart: vi.fn(),
  flyToTarget: { lat: 42.6, lng: 21.1, zoom: 14 },
  onFlyComplete: vi.fn(),
  onRecenter: vi.fn(),
  onResetView: vi.fn(),
  isMobile: false,
  searchMode: 'manual',
  hoveredPropertyId: 'p2',
  onReady: vi.fn(),
});

type MapProps = React.ComponentProps<typeof MapComponent>;
const renderMap = (overrides: Record<string, unknown> = {}) => {
  const props = { ...baseProps(), ...overrides };
  const view = render(<MapComponent {...(props as unknown as MapProps)} />);
  return { ...view, props };
};

beforeEach(() => {
  env.google = false;
  env.throwGoogle = false;
  env.errorMessage = 'Google said no';
  env.hook = makeHook();
  env.received = {};
  env.handlers = {};
  env.map = { options: { zoomSnap: 0.1, zoomDelta: 0.1 }, fitBounds: vi.fn() };
  env.requestDraw = vi.fn();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('MapComponent', () => {
  it('preloads Google Maps and sets the default Leaflet pin when loaded', () => {
    expect(env.preload.count).toBe(1);
    const icon = L.Marker.prototype.options.icon as L.Icon;
    expect(icon.options).toEqual({
      iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
      shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      shadowSize: [41, 41],
    });
  });

  it('draws the Leaflet map with every layer and control, and is ready at once', () => {
    const { container, props } = renderMap();
    expect(container.innerHTML).toMatchSnapshot();
    expect(env.hookProps).toEqual(props);
    expect(env.gateArgs).toEqual({ isDrawing: false, isAuthenticated: true, onDrawStart: props.onDrawStart });
    expect(props.onReady).toHaveBeenCalledTimes(1);
    expect(env.received.MapFilterControls.onDrawStart).toBe(env.requestDraw);
    expect(env.received.DrawAreaTip.onCancel).toBe(props.onDrawStart);
    expect(env.received.MapEvents.onMove).toBe(env.hook.handleMapMoveWithCenter);
    (env.received.MapPropertyMarkers.onMeasurementClose as () => void)();
    expect(env.hook.setShowMeasurement).toHaveBeenCalledWith(false);
  });

  it('hides the saved area while drawing, tilts for 3D and zooms by the centre on a phone', () => {
    env.hook = { ...makeHook(), show3DBuildings: true, mapType: 'satellite' };
    const { container } = renderMap({ isDrawing: true, isMobile: true, hideControls: true });
    expect(container.querySelector('[data-stub="Rectangle"]')).toBeNull();
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('hands everything to the Google map, which reports ready itself', () => {
    env.google = true;
    const { container, props } = renderMap();
    expect(container.innerHTML).toMatchSnapshot();
    expect(props.onReady).not.toHaveBeenCalled();
    expect(env.received.GoogleMapComponent.onDrawStart).toBe(env.requestDraw);
    expect(env.received.GoogleMapComponent.onReady).toBe(props.onReady);
  });

  it('offers the other map when Google takes too long, and is ready', () => {
    env.google = true;
    env.hook = { ...makeHook(), loadingTimedOut: true };
    const { container, props } = renderMap();
    expect(container.innerHTML).toMatchSnapshot();
    expect(props.onReady).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Use Alternative Map' }));
    expect(env.hook.handleFallbackToLeaflet).toHaveBeenCalledTimes(1);
  });

  it('uses Leaflet when the user chose it', () => {
    env.google = true;
    env.hook = { ...makeHook(), forceLeaflet: true };
    const { container } = renderMap();
    expect(container.querySelector('[data-stub="MapContainer"]')).not.toBeNull();
    expect(container.querySelector('[data-stub="GoogleMapComponent"]')).toBeNull();
  });

  it('catches a failing Google map: three retries, then only the other map', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    env.google = true;
    env.throwGoogle = true;
    const { container } = renderMap();
    expect(container.innerHTML).toMatchSnapshot('error');
    for (const left of ['2', '1', '0']) {
      fireEvent.click(screen.getByRole('button', { name: /Try Again/ }));
      if (left !== '0') expect(screen.getByRole('button', { name: /Try Again/ }).textContent).toBe(`Try Again (${left} left)`);
    }
    expect(screen.queryByRole('button', { name: /Try Again/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Use Alternative Map' }));
    expect(env.hook.handleFallbackToLeaflet).toHaveBeenCalledTimes(1);

    env.throwGoogle = false;
    const second = renderMap();
    expect(second.container.querySelector('[data-stub="GoogleMapComponent"]')).not.toBeNull();
  });

  it('shows the error card with a plain message when the error has none', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    env.google = true;
    env.throwGoogle = true;
    env.errorMessage = '';
    const { container } = renderMap();
    expect(container.textContent).toContain('Unable to load the map. This might be a temporary issue.');
  });

  it('tracks the zoom on load and after each zoom', () => {
    renderMap();
    env.handlers.load({ target: { getZoom: () => 7 } });
    env.handlers.zoomend({ target: { getZoom: () => 15 } });
    expect(vi.mocked(env.hook.setCurrentZoom as () => void).mock.calls).toEqual([[7], [15]]);
  });

  it('snaps to whole zoom levels until 18, then to halves', () => {
    const { rerender, props } = renderMap();
    expect(env.map.options).toEqual({ zoomSnap: 1, zoomDelta: 1 });
    env.hook = { ...env.hook, currentZoom: 18 };
    rerender(<MapComponent {...(props as unknown as MapProps)} />);
    expect(env.map.options).toEqual({ zoomSnap: 0.5, zoomDelta: 0.5 });
    env.map.options.zoomDelta = 0.25;
    env.hook = { ...env.hook, currentZoom: 19 };
    rerender(<MapComponent {...(props as unknown as MapProps)} />);
    expect(env.map.options).toEqual({ zoomSnap: 0.5, zoomDelta: 0.25 });
  });

  it('fits the saved area once, and shrugs off a failing fit', () => {
    const { rerender, props } = renderMap();
    expect(env.map.fitBounds).toHaveBeenCalledTimes(1);
    expect(env.map.fitBounds).toHaveBeenCalledWith(drawn, { padding: [50, 50], animate: true, duration: 0.5 });
    rerender(<MapComponent {...({ ...props, drawnBounds: L.latLngBounds([40, 20], [41, 21]) } as unknown as MapProps)} />);
    expect(env.map.fitBounds).toHaveBeenCalledTimes(1);

    env.map.fitBounds = vi.fn(() => { throw new Error('no size'); });
    expect(() => renderMap()).not.toThrow();
    expect(env.map.fitBounds).toHaveBeenCalledTimes(1);
  });

  it('does not fit anything without a saved area', () => {
    renderMap({ drawnBounds: null });
    expect(env.map.fitBounds).not.toHaveBeenCalled();
  });
});
