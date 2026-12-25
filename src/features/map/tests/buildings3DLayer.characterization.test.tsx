/**
 * Characterization of Buildings3DLayer before its split: the light by hour,
 * loading the OSM Buildings script, the layer's set-up and fallback source,
 * the building popup, the highlight, updates and clean-up.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import type L from 'leaflet';

type Call = [string, unknown];
type Feature = { id?: string | number; wallColor?: string; roofColor?: string };

const env = vi.hoisted(() => ({
  map: null as unknown,
  failLoads: 0,
}));

vi.mock('react-leaflet', () => ({ useMap: () => env.map }));
vi.mock('@/src/shared/illustrations', () => ({
  softIconHtml: (name: string, size: number) => `<i data-icon="${name}" data-size="${size}"></i>`,
}));

import Buildings3DLayer, {
  OSM_BUILDINGS_DATA_SOURCES,
  getBuildingColorsByTime,
  getTimePeriod,
} from '../presentation/components/Buildings3DLayer';

class FakeOsmb {
  static instances: FakeOsmb[] = [];
  calls: Call[] = [];
  onClick: ((info: unknown) => void) | null = null;
  onEach: ((f: Feature) => boolean) | null = null;
  constructor(public map: unknown) { FakeOsmb.instances.push(this); }
  load(url: string) {
    this.calls.push(['load', url]);
    if (env.failLoads > 0) { env.failLoads -= 1; throw new Error('tile server down'); }
    return this;
  }
  style(s: object) { this.calls.push(['style', s]); return this; }
  date(d: Date) { this.calls.push(['date', d.getTime()]); return this; }
  click(h: (info: unknown) => void) { this.onClick = h; return this; }
  each(h: (f: Feature) => boolean) { this.onEach = h; return this; }
}

const makeMap = () => {
  const map = {
    _popup: null as unknown,
    hasLayer: () => false,
    addLayer: vi.fn(),
    removeLayer: vi.fn(),
    closePopup: vi.fn(),
  };
  return map;
};
type FakeMap = ReturnType<typeof makeMap>;
const map = () => env.map as FakeMap;
const popups = () => map().addLayer.mock.calls.map(([p]) => p as L.Popup);

const at = (h: number, m = 0) => new Date(2026, 5, 10, h, m);

beforeEach(() => {
  env.map = makeMap();
  env.failLoads = 0;
  FakeOsmb.instances = [];
  window.OSMBuildings = FakeOsmb as unknown as typeof window.OSMBuildings;
});

afterEach(() => {
  delete window.OSMBuildings;
  document.head.querySelectorAll('script[src*="osmbuildings"]').forEach(s => s.remove());
  vi.useRealTimers();
});

describe('building light by hour', () => {
  it('names the period and colours of every hour', () => {
    const byHour = Array.from({ length: 24 }, (_, h) => [h, getTimePeriod(h), getBuildingColorsByTime(h)]);
    expect(byHour).toMatchSnapshot();
    expect(getTimePeriod(-1)).toBe('night');
    expect(getBuildingColorsByTime(24.5)).toEqual(getBuildingColorsByTime(0));
  });

  it('keeps the data sources', () => {
    expect(OSM_BUILDINGS_DATA_SOURCES).toMatchSnapshot();
  });

  it('marks the canvas patch as done', () => {
    expect((HTMLCanvasElement.prototype as unknown as Record<string, unknown>)._willReadFrequentlyPatched).toBe(true);
  });
});

describe('Buildings3DLayer', () => {
  it('does nothing while off', () => {
    const { container } = render(<Buildings3DLayer enabled={false} dateTime={at(12)} />);
    expect(container.innerHTML).toBe('');
    expect(FakeOsmb.instances).toHaveLength(0);
    expect(map().removeLayer).not.toHaveBeenCalled();
  });

  it('sets the layer up from the first source, lit for the hour, shadows for the time', () => {
    const when = at(18, 30);
    render(<Buildings3DLayer enabled dateTime={when} />);
    expect(FakeOsmb.instances).toHaveLength(1);
    const layer = FakeOsmb.instances[0];
    expect(layer.map).toBe(env.map);
    expect(layer.calls).toEqual([
      ['load', OSM_BUILDINGS_DATA_SOURCES[0]],
      ['style', getBuildingColorsByTime(18)],
      ['date', when.getTime()],
      ['date', when.getTime()],
    ]);
    expect(layer.onEach).toBeNull();
  });

  it('uses the clock without a time', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(at(6, 15));
    render(<Buildings3DLayer enabled />);
    expect(FakeOsmb.instances[0].calls).toEqual([
      ['load', OSM_BUILDINGS_DATA_SOURCES[0]],
      ['style', getBuildingColorsByTime(6)],
      ['date', at(6, 15).getTime()],
    ]);
  });

  it('falls back to the second source once, then gives up', () => {
    env.failLoads = 1;
    render(<Buildings3DLayer enabled dateTime={at(12)} />);
    expect(FakeOsmb.instances.map(i => i.calls[0])).toEqual([
      ['load', OSM_BUILDINGS_DATA_SOURCES[0]],
      ['load', OSM_BUILDINGS_DATA_SOURCES[1]],
    ]);
    expect(FakeOsmb.instances[1].calls).toHaveLength(4);

    FakeOsmb.instances = [];
    env.failLoads = 5;
    render(<Buildings3DLayer enabled dateTime={at(12)} />);
    expect(FakeOsmb.instances.map(i => i.calls)).toEqual([
      [['load', OSM_BUILDINGS_DATA_SOURCES[0]]],
      [['load', OSM_BUILDINGS_DATA_SOURCES[1]]],
    ]);
  });

  it('shows a popup and calls back on a building click', () => {
    const onBuildingClick = vi.fn();
    render(<Buildings3DLayer enabled dateTime={at(12)} onBuildingClick={onBuildingClick} />);
    const click = FakeOsmb.instances[0].onClick!;
    const tall = { featureId: 'b1', lat: 41.33, lon: 19.82, height: 42.6, type: 'Apartments', name: 'Sky Tower' };
    click(tall);
    expect(onBuildingClick).toHaveBeenCalledWith(tall);
    const first = popups()[0];
    expect(first.getContent()).toMatchSnapshot('named, with height');
    expect(first.getLatLng()).toEqual({ lat: 41.33, lng: 19.82 });
    expect(first.options).toMatchObject({ closeButton: true, className: 'building-info-popup', maxWidth: 250 });

    click({ featureId: 'b2', lat: 1, lon: 2, levels: 4 });
    expect(map().closePopup).toHaveBeenCalledWith(first);
    expect(popups()[1].getContent()).toMatchSnapshot('levels only');

    click({ featureId: 'b3', lat: 1, lon: 2 });
    expect(String(popups()[2].getContent())).toContain('Height: Unknown');
    expect(String(popups()[2].getContent())).toContain('Building</span>');
  });

  it('calls back without a popup when building info is off', () => {
    const onBuildingClick = vi.fn();
    render(<Buildings3DLayer enabled dateTime={at(12)} onBuildingClick={onBuildingClick} showBuildingInfo={false} />);
    FakeOsmb.instances[0].onClick!({ featureId: 'b1', lat: 1, lon: 2 });
    expect(onBuildingClick).toHaveBeenCalledTimes(1);
    expect(map().addLayer).not.toHaveBeenCalled();
  });

  it('paints the highlighted building blue and keeps every building', () => {
    render(<Buildings3DLayer enabled dateTime={at(12)} highlightedBuilding="b7" />);
    const each = FakeOsmb.instances[0].onEach!;
    const hit: Feature = { id: 'b7' };
    const miss: Feature = { id: 'b8', wallColor: 'w', roofColor: 'r' };
    expect(each(hit)).toBe(true);
    expect(each(miss)).toBe(true);
    expect(hit).toEqual({ id: 'b7', wallColor: 'rgba(2, 82, 205, 0.95)', roofColor: 'rgba(59, 130, 246, 0.9)' });
    expect(miss).toEqual({ id: 'b8', wallColor: 'w', roofColor: 'r' });
  });

  it('rebuilds the layer for a new time and relights it only when the hour changes', () => {
    const { rerender } = render(<Buildings3DLayer enabled dateTime={at(9)} />);
    const first = FakeOsmb.instances[0];
    rerender(<Buildings3DLayer enabled dateTime={at(9, 40)} />);
    expect(map().removeLayer).toHaveBeenCalledWith(first);
    expect(FakeOsmb.instances).toHaveLength(2);
    expect(FakeOsmb.instances[1].calls).toEqual([
      ['load', OSM_BUILDINGS_DATA_SOURCES[0]],
      ['style', getBuildingColorsByTime(9)],
      ['date', at(9, 40).getTime()],
      ['date', at(9, 40).getTime()],
    ]);
  });

  it('loads the script when the plugin is missing and sets up once it arrives', () => {
    delete window.OSMBuildings;
    const { rerender } = render(<Buildings3DLayer enabled dateTime={at(12)} />);
    const scripts = () => [...document.head.querySelectorAll('script[src*="osmbuildings"]')] as HTMLScriptElement[];
    expect(scripts().map(s => [s.src, s.async])).toEqual([
      ['https://cdn.osmbuildings.org/classic/0.2.2b/OSMBuildings-Leaflet.js', true],
    ]);
    rerender(<Buildings3DLayer enabled dateTime={at(12, 5)} />);
    const countWhileLoading = scripts().length;
    expect(countWhileLoading).toMatchSnapshot('scripts added before the first one loads');

    window.OSMBuildings = FakeOsmb as unknown as typeof window.OSMBuildings;
    scripts()[0].onload?.(new Event('load'));
    expect(FakeOsmb.instances).toHaveLength(1);
    scripts()[0].onerror?.(new Event('error'));
  });

  it('removes the layer and the popup when switched off and when unmounted', () => {
    const { rerender, unmount } = render(<Buildings3DLayer enabled dateTime={at(12)} />);
    FakeOsmb.instances[0].onClick!({ featureId: 'b1', lat: 1, lon: 2, height: 10 });
    const popup = popups()[0];
    rerender(<Buildings3DLayer enabled={false} dateTime={at(12)} />);
    expect(map().removeLayer).toHaveBeenCalledWith(FakeOsmb.instances[0]);
    expect(map().closePopup).toHaveBeenCalledWith(popup);

    rerender(<Buildings3DLayer enabled dateTime={at(12)} />);
    const second = FakeOsmb.instances[1];
    map().removeLayer.mockImplementation(() => { throw new Error('already gone'); });
    expect(() => unmount()).not.toThrow();
    expect(map().removeLayer).toHaveBeenLastCalledWith(second);
  });
});
