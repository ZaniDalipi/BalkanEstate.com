/**
 * Characterization of the climate-risk overlays before their split: the
 * legend per risk (and its source with and without the OpenWeatherMap and
 * FIRMS services); each overlay: rain radar tiles (none while loading or
 * failing), the fire layer (EFFIS for today, or FIRMS), air-quality tiles,
 * wind and heat as OpenWeatherMap tiles or, without it, Open-Meteo arrows
 * and a heat map over the map's bounds; layers removed on unmount. Leaflet,
 * react-leaflet and the data hooks are mocked; only Date is faked.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import ClimateRiskLayer, { ClimateRiskLegend, type ClimateRiskType } from '@/src/features/map/presentation/components/ClimateRiskLayer';

interface FakeLayer { kind: string; args: unknown[]; addTo: (target: unknown) => FakeLayer }
const h = vi.hoisted(() => ({
  services: { owm: false, firms: false },
  rain: { tileUrl: 'https://tilecache.example/rain/{z}/{x}/{y}.png' as string | null, isLoading: false, error: null as string | null },
  grid: [] as Array<Record<string, number | undefined>>,
  gridArgs: [] as unknown[],
  calls: [] as unknown[][],
  handlers: [] as string[],
}));
vi.mock('leaflet.heat', () => ({}));
vi.mock('leaflet', () => {
  const layer = (kind: string, ...args: unknown[]): FakeLayer => {
    h.calls.push([kind, ...args]);
    const l: FakeLayer = { kind, args, addTo: (target: unknown) => { h.calls.push(['addTo', kind, target === fakeMap ? 'map' : 'group']); return l; } };
    return l;
  };
  return {
    default: {
      tileLayer: { wms: (url: string, opts: unknown) => layer('wms', url, opts) },
      heatLayer: (data: unknown, opts: unknown) => layer('heat', data, opts),
      layerGroup: () => layer('group'),
      marker: (latlng: unknown, opts: unknown) => layer('marker', latlng, opts),
      divIcon: (opts: unknown) => ({ divIcon: opts }),
    },
  };
});
const fakeMap = {
  on: (event: string) => { h.handlers.push(`on:${event}`); },
  off: (event: string) => { h.handlers.push(`off:${event}`); },
  removeLayer: (l: FakeLayer) => { h.calls.push(['remove', l.kind]); },
  getBounds: () => ({ getNorth: () => 46, getSouth: () => 40, getEast: () => 23, getWest: () => 13 }),
};
vi.mock('react-leaflet', () => ({
  useMap: () => fakeMap,
  TileLayer: (props: Record<string, unknown>) => <div data-tile={JSON.stringify(props)} />,
}));
vi.mock('@/src/i18n', () => ({ default: { t: (key: string, fallback: string) => `${key}|${fallback}` } }));
vi.mock('@/src/features/map/presentation/hooks/useRainViewer', () => ({ useRainViewer: () => h.rain }));
vi.mock('@/src/features/map/presentation/hooks/useOpenMeteoGrid', () => ({
  useOpenMeteoGrid: (...args: unknown[]) => { h.gridArgs = args; return { data: h.grid }; },
}));
vi.mock('@/src/features/map/presentation/hooks/useMapServices', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/features/map/presentation/hooks/useMapServices')>()),
  useMapServices: () => h.services,
}));

const layer = (riskType: ClimateRiskType, opacity?: number) => render(<ClimateRiskLayer riskType={riskType} opacity={opacity} />);

beforeEach(() => { vi.useFakeTimers({ now: new Date('2024-07-15T10:00:00Z'), toFake: ['Date'] }); });
afterEach(() => {
  vi.useRealTimers();
  Object.assign(h, { services: { owm: false, firms: false }, grid: [], gridArgs: [], calls: [], handlers: [] });
  h.rain = { tileUrl: 'https://tilecache.example/rain/{z}/{x}/{y}.png', isLoading: false, error: null };
});

describe('ClimateRiskLegend (characterization)', () => {
  it('each risk, without and with the optional services', () => {
    const risks = ['flood', 'fire', 'wind', 'air', 'heat'] as const;
    expect(risks.map(r => render(<ClimateRiskLegend riskType={r} />).container.innerHTML)).toMatchSnapshot();
    h.services = { owm: true, firms: true };
    expect(risks.map(r => render(<ClimateRiskLegend riskType={r} />).container.querySelector('span.text-gray-400')!.textContent))
      .toEqual(['RainViewer', 'NASA FIRMS', 'OpenWeatherMap', 'WAQI/AQICN', 'OpenWeatherMap']);
  });
});

describe('ClimateRiskLayer (characterization)', () => {
  it('none renders nothing; rain radar tiles, none while loading or failing', () => {
    expect(layer('none').container.innerHTML).toBe('');
    expect(layer('flood').container.innerHTML).toMatchSnapshot();
    h.rain = { tileUrl: 'x', isLoading: true, error: null };
    expect(layer('flood').container.innerHTML).toBe('');
    h.rain = { tileUrl: 'x', isLoading: false, error: 'down' };
    expect(layer('flood').container.innerHTML).toBe('');
  });

  it('air-quality tiles; wind and heat as OpenWeatherMap tiles', () => {
    expect(layer('air', 0.4).container.innerHTML).toMatchSnapshot();
    h.services = { owm: true, firms: false };
    expect([layer('wind').container.innerHTML, layer('heat').container.innerHTML]).toMatchSnapshot();
  });

  it('fire: EFFIS for today, or FIRMS; removed on unmount', () => {
    const a = layer('fire', 0.5);
    a.unmount();
    h.services = { owm: false, firms: true };
    layer('fire');
    expect(h.calls).toMatchSnapshot();
  });

  it('wind without OpenWeatherMap: arrows per grid point over the map bounds', () => {
    h.grid = [
      { lat: 41, lng: 19, windSpeed: 3, windDirection: 0 },
      { lat: 42, lng: 20, windSpeed: 10, windDirection: 90 },
      { lat: 43, lng: 21, windSpeed: 20, windDirection: 180 },
      { lat: 44, lng: 22, windSpeed: 40, windDirection: 270 },
      { lat: 45, lng: 23, windSpeed: 60, windDirection: 45 },
      { lat: 46, lng: 24, windSpeed: 12 },
    ];
    const v = layer('wind', 0.7);
    expect(h.gridArgs).toEqual([{ north: 46, south: 40, east: 23, west: 13 }, 'wind']);
    v.unmount();
    expect(h.handlers).toEqual(['on:moveend', 'off:moveend']);
    expect(h.calls).toMatchSnapshot();
  });

  it('heat without OpenWeatherMap: a heat map of the temperatures', () => {
    h.grid = [{ lat: 41, lng: 19, temperature: -30 }, { lat: 42, lng: 20, temperature: 12 }, { lat: 43, lng: 21, temperature: 50 }, { lat: 44, lng: 22 }];
    layer('heat').unmount();
    expect(h.gridArgs[1]).toBe('temperature');
    expect(h.calls).toMatchSnapshot();
    h.calls = [];
    h.grid = [];
    layer('heat');
    expect(h.calls).toEqual([]);
  });
});
