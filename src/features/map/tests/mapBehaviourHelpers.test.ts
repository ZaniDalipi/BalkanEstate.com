import { describe, expect, it, vi } from 'vitest';
import L from 'leaflet';
import { invalidateWhenReady } from '@/src/features/map/presentation/components/map-behaviour/invalidateWhenReady';
import { pointerLatLng } from '@/src/features/map/presentation/components/map-behaviour/pointerLatLng';

describe('map behaviour helpers', () => {
  it('re-measures only a ready map, and never throws', () => {
    const invalidateSize = vi.fn();
    invalidateWhenReady({ getContainer: () => document.createElement('div'), invalidateSize } as unknown as L.Map);
    invalidateWhenReady({ getContainer: () => null, invalidateSize } as unknown as L.Map);
    invalidateWhenReady({ getContainer: () => { throw new Error('not ready'); }, invalidateSize } as unknown as L.Map);
    expect(invalidateSize).toHaveBeenCalledTimes(1);
  });

  it('a mouse or touch point, measured from the container', () => {
    const map = { containerPointToLayerPoint: (p: L.Point) => p, layerPointToLatLng: (p: L.Point) => L.latLng(p.y, p.x) } as unknown as L.Map;
    const box = { getBoundingClientRect: () => ({ left: 100, top: 50 }) } as unknown as HTMLElement;
    expect(pointerLatLng(map, box, { clientX: 130, clientY: 70 } as MouseEvent)).toEqual(L.latLng(20, 30));
    expect(pointerLatLng(map, box, { touches: [{ clientX: 110, clientY: 60 }] } as unknown as TouchEvent)).toEqual(L.latLng(10, 10));
  });
});
