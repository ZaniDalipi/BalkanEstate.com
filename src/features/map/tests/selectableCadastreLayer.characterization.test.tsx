/**
 * Characterization of SelectableCadastreLayer before its split: the WFS
 * request, the parcel polygons (hover, select, deselect), the WMS fallback and
 * its GetFeatureInfo click, the popup text, and clean-up.
 */
import React from 'react';
import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { act, render } from '@testing-library/react';
import L from 'leaflet';

const env = vi.hoisted(() => ({
  map: null as unknown,
  handlers: {} as Record<string, (e?: unknown) => void>,
  zoom: 17,
  layer: undefined as unknown,
  wfs: null as unknown as Mock,
  wms: null as unknown as Mock,
}));

vi.mock('react-leaflet', () => ({
  useMap: () => env.map,
  useMapEvents: (h: Record<string, (e?: unknown) => void>) => { env.handlers = h; return env.map; },
}));
vi.mock('@/src/shared/map/cadastreLayers', () => ({
  CADASTRE_MIN_ZOOM: 16,
  getCadastreLayerForLocation: () => env.layer,
}));
vi.mock('../data/cadastreApi', () => ({
  fetchWfsParcels: (...a: unknown[]) => env.wfs(...a),
  fetchWmsFeatureInfo: (...a: unknown[]) => env.wms(...a),
}));

import SelectableCadastreLayer, { type ParcelSelection } from '../presentation/components/SelectableCadastreLayer';

const ALBANIA = {
  country: 'Albania',
  countryCode: 'AL',
  enabled: true,
  wmsUrl: 'https://wms.example/geoserver/wms',
  wfsUrl: 'https://wfs.example/geoserver/wfs',
  layers: 'CP.CadastralParcel',
  attribution: '© ASIG',
};

const square = (x: number) => ({
  type: 'Polygon',
  coordinates: [[[x, 41], [x + 0.01, 41], [x + 0.01, 41.01], [x, 41.01], [x, 41]]],
});
const parcels = {
  type: 'FeatureCollection',
  features: [
    { type: 'Feature', properties: { id: 'p1', areaValue: 1234.5, label: '12/4', municipality: 'Tiranë' }, geometry: square(19.8) },
    { type: 'Feature', properties: { id: 'p2' }, geometry: square(19.9) },
  ],
};

const makeMap = () => ({
  getZoom: () => env.zoom,
  getCenter: () => ({ lat: 41.33, lng: 19.82 }),
  getBounds: () => L.latLngBounds([41.3, 19.8], [41.4, 19.9]),
  getSize: () => ({ x: 800, y: 600 }),
  latLngToContainerPoint: () => ({ x: 123.4, y: 456.6 }),
  hasLayer: () => false,
  addLayer: vi.fn(),
  removeLayer: vi.fn(),
  _popup: null as unknown,
});
type FakeMap = ReturnType<typeof makeMap>;
const map = () => env.map as FakeMap;
const added = () => map().addLayer.mock.calls.map(([l]) => l as L.Layer);
const lastGeoJson = () => added().filter((l): l is L.GeoJSON => l instanceof L.GeoJSON).at(-1)!;
const polygons = (g: L.GeoJSON) => g.getLayers() as (L.Polygon & { feature: { properties: { id: string } } })[];
const styleOf = (p: L.Path) => {
  const { color, weight, fillColor, fillOpacity } = p.options;
  return { color, weight, fillColor, fillOpacity };
};
const flush = () => act(async () => { await Promise.resolve(); await Promise.resolve(); });

beforeEach(() => {
  env.map = makeMap();
  env.handlers = {};
  env.zoom = 17;
  env.layer = ALBANIA;
  env.wfs = vi.fn(async () => parcels);
  env.wms = vi.fn(async () => ({ features: [] }));
});

describe('SelectableCadastreLayer with WFS', () => {
  it('asks the WFS for the parcels in view and draws them', async () => {
    const { container } = render(<SelectableCadastreLayer enabled />);
    await flush();
    expect(container.innerHTML).toBe('');
    const [url, params] = env.wfs.mock.calls[0] as [string, URLSearchParams];
    expect(url).toBe(ALBANIA.wfsUrl);
    expect(params.toString()).toMatchSnapshot();
    const layer = lastGeoJson();
    expect(polygons(layer).map(p => [p.feature.properties.id, styleOf(p), p.options.opacity])).toMatchSnapshot();
  });

  it('thickens a parcel on hover and thins it again', async () => {
    render(<SelectableCadastreLayer enabled />);
    await flush();
    const [first] = polygons(lastGeoJson());
    first.fire('mouseover');
    expect(styleOf(first)).toMatchObject({ weight: 3, fillOpacity: 0.2 });
    first.fire('mouseout');
    expect(styleOf(first)).toMatchObject({ weight: 2, fillOpacity: 0.1 });
  });

  it('selects a clicked parcel: red, reported, with a popup', async () => {
    const onParcelSelect = vi.fn<(p: ParcelSelection) => void>();
    render(<SelectableCadastreLayer enabled onParcelSelect={onParcelSelect} />);
    await flush();
    const calls = env.wfs.mock.calls.length;
    const [first, second] = polygons(lastGeoJson());
    const stopPropagation = vi.fn();
    act(() => { first.fire('click', { originalEvent: { stopPropagation } }); });
    expect(stopPropagation).toHaveBeenCalled();
    expect(styleOf(first)).toEqual({ color: '#FF0000', weight: 3, fillColor: '#FF0000', fillOpacity: 0.3 });
    expect(styleOf(second)).toEqual({ color: '#0252CD', weight: 2, fillColor: '#0252CD', fillOpacity: 0.1 });
    const selection = onParcelSelect.mock.calls[0][0];
    expect(selection.properties).toEqual(parcels.features[0].properties);
    expect(selection.geometry).toEqual(parcels.features[0].geometry);
    const box = selection.bounds?.toBBoxString().split(',').map(Number) ?? [];
    [19.8, 41, 19.81, 41.01].forEach((edge, i) => expect(box[i]).toBeCloseTo(edge, 10));
    expect(first.getPopup()?.getContent()).toMatchSnapshot('popup');
    await flush();
    expect(env.wfs.mock.calls.length - calls).toMatchSnapshot('WFS requests after selecting');
  });

  it('clears the selection on a map click', async () => {
    render(<SelectableCadastreLayer enabled />);
    await flush();
    act(() => { polygons(lastGeoJson())[0].fire('click', { originalEvent: { stopPropagation: () => undefined } }); });
    await flush();
    const layer = lastGeoJson();
    polygons(layer)[0].setStyle({ color: '#FF0000', weight: 3, fillColor: '#FF0000', fillOpacity: 0.3 });
    await act(async () => { env.handlers.click({ latlng: L.latLng(41.35, 19.85) }); });
    expect(polygons(layer).map(styleOf)).toEqual([
      { color: '#0252CD', weight: 2, fillColor: '#0252CD', fillOpacity: 0.1 },
      { color: '#0252CD', weight: 2, fillColor: '#0252CD', fillOpacity: 0.1 },
    ]);
    expect(env.wms).not.toHaveBeenCalled();
  });

  it('reloads after a move and follows the zoom', async () => {
    render(<SelectableCadastreLayer enabled />);
    await flush();
    const before = env.wfs.mock.calls.length;
    await act(async () => { env.handlers.moveend(); });
    await flush();
    expect(env.wfs.mock.calls.length).toBeGreaterThan(before);
    expect(map().removeLayer).toHaveBeenCalled();

    env.zoom = 12;
    await act(async () => { env.handlers.zoomend(); });
    await flush();
    const removed = map().removeLayer.mock.calls.map(([l]) => l);
    expect(removed).toContain(lastGeoJson());
  });
});

describe('SelectableCadastreLayer with WMS', () => {
  it('falls back to WMS tiles when the WFS fails', async () => {
    env.wfs = vi.fn(async () => { throw new Error('WFS down'); });
    render(<SelectableCadastreLayer enabled opacity={0.6} />);
    await flush();
    const wms = added().find((l): l is L.TileLayer.WMS => l instanceof L.TileLayer.WMS)!;
    expect(wms).toBeDefined();
    expect((wms as unknown as { _url: string })._url).toBe(ALBANIA.wmsUrl);
    expect(wms.wmsParams).toMatchSnapshot();
    expect(wms.options.opacity).toBe(0.6);
    expect(wms.options.attribution).toBe('© ASIG');
  });

  it('uses WMS straight away without a WFS, and reads a clicked parcel', async () => {
    env.layer = { ...ALBANIA, wfsUrl: undefined, version: '1.1.1' };
    env.wms = vi.fn(async () => ({ features: [{ properties: { nationalCadastralReference: 'AL-77', area: 900 }, geometry: { type: 'Point' } }] }));
    const onParcelSelect = vi.fn<(p: ParcelSelection) => void>();
    render(<SelectableCadastreLayer enabled onParcelSelect={onParcelSelect} />);
    await flush();
    expect(env.wfs).not.toHaveBeenCalled();
    const latlng = L.latLng(41.35, 19.85);
    await act(async () => { env.handlers.click({ latlng }); });
    await flush();
    const [url, params] = env.wms.mock.calls[0] as [string, URLSearchParams];
    expect(url).toBe(ALBANIA.wmsUrl);
    expect(params.toString()).toMatchSnapshot();
    const popup = added().find((l): l is L.Popup => l instanceof L.Popup)!;
    expect(popup.getLatLng()).toEqual(latlng);
    expect(popup.getContent()).toMatchSnapshot();
    expect(onParcelSelect).toHaveBeenCalledWith({
      properties: { nationalCadastralReference: 'AL-77', area: 900 },
      geometry: { type: 'Point' },
      clickLatLng: latlng,
    });
  });

  it('does nothing for a click that finds no parcel or fails', async () => {
    env.layer = { ...ALBANIA, wfsUrl: undefined };
    render(<SelectableCadastreLayer enabled />);
    await flush();
    await act(async () => { env.handlers.click({ latlng: L.latLng(41.35, 19.85) }); });
    env.wms = vi.fn(async () => { throw new Error('timeout'); });
    await act(async () => { env.handlers.click({ latlng: L.latLng(41.35, 19.85) }); });
    expect(added().some(l => l instanceof L.Popup)).toBe(false);
  });
});

describe('SelectableCadastreLayer off', () => {
  it('loads nothing while off or zoomed out, or where no cadastre is known', async () => {
    render(<SelectableCadastreLayer enabled={false} />);
    env.zoom = 10;
    render(<SelectableCadastreLayer enabled />);
    env.zoom = 17;
    env.layer = undefined;
    render(<SelectableCadastreLayer enabled />);
    await flush();
    expect(env.wfs).not.toHaveBeenCalled();
    expect(map().addLayer).not.toHaveBeenCalled();
  });

  it('removes its layers when switched off and when unmounted', async () => {
    const { rerender, unmount } = render(<SelectableCadastreLayer enabled />);
    await flush();
    const parcelsLayer = lastGeoJson();
    rerender(<SelectableCadastreLayer enabled={false} />);
    expect(map().removeLayer).toHaveBeenCalledWith(parcelsLayer);

    rerender(<SelectableCadastreLayer enabled />);
    await flush();
    const again = lastGeoJson();
    unmount();
    expect(map().removeLayer).toHaveBeenLastCalledWith(again);
  });
});
