import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MapCluster } from '@/src/shared/geo/mapCluster';
import { useServerClusters } from '../presentation/hooks/useServerClusters';

class FakeMarker {
  static all: FakeMarker[] = [];
  map: unknown = null;
  content!: HTMLElement;
  private onClick?: () => void;
  constructor(options: { content: HTMLElement }) {
    Object.assign(this, options);
    FakeMarker.all.push(this);
  }
  addListener(name: string, run: () => void) { if (name === 'gmp-click') this.onClick = run; }
  click() { this.onClick?.(); }
}

const at = (lat: number, count: number): MapCluster => ({ lat, lng: 19, count, south: lat - 0.1, west: 18.9, north: lat + 0.1, east: 19.1 });
const moveCamera = vi.fn();
const map = {
  getDiv: () => document.createElement('div'), getZoom: () => 7, getCenter: () => ({ lat: () => 41, lng: () => 19 }), moveCamera, addListener: vi.fn(),
} as unknown as google.maps.Map;
const onMap = () => FakeMarker.all.filter((marker) => marker.map === map);

describe('useServerClusters', () => {
  beforeEach(() => {
    FakeMarker.all = [];
    vi.stubGlobal('google', { maps: { marker: { AdvancedMarkerElement: FakeMarker } } });
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  const render = (clusters: MapCluster[]) =>
    renderHook((props: { clusters: MapCluster[]; isShown: boolean }) => useServerClusters(map, props.clusters, props.isShown), { initialProps: { clusters, isShown: true } });

  it('draws the counts and keeps the bubbles that did not change', () => {
    const { rerender } = render([at(41, 40), at(44, 7)]);
    expect(onMap().map((marker) => marker.content.textContent)).toEqual(['40', '7']);
    const kept = onMap()[0];
    rerender({ clusters: [at(41, 40), at(45, 9)], isShown: true });
    expect(onMap()).toHaveLength(2);
    expect(onMap()[0]).toBe(kept);
  });

  it('takes them off when they are not wanted, and on leaving', () => {
    const { rerender, unmount } = render([at(41, 40)]);
    rerender({ clusters: [at(41, 40)], isShown: false });
    expect(onMap()).toHaveLength(0);
    rerender({ clusters: [at(41, 40)], isShown: true });
    expect(onMap()).toHaveLength(1);
    unmount();
    expect(onMap()).toHaveLength(0);
  });

  it('flies to the listings of the tapped bubble', () => {
    render([at(41, 40)]);
    onMap()[0].click();
    const camera = moveCamera.mock.lastCall?.[0];
    expect(camera.center.lat).toBeCloseTo(41, 1);
    expect(camera.zoom).toBeGreaterThan(8);
  });
});
