import { describe, it, expect, vi } from 'vitest';
import { detachMarker, detachMarkers, safeTeardown } from '../presentation/dom/detachMarker';

const throwingMarker = () => {
  const m = {} as { map: google.maps.Map | null };
  Object.defineProperty(m, 'map', {
    set() { throw new TypeError("Cannot read properties of undefined (reading 'getRootNode')"); },
    get() { return null; },
  });
  return m;
};

describe('detachMarker', () => {
  it('clears the map of an advanced marker', () => {
    const m = { map: {} as google.maps.Map } as { map: google.maps.Map | null };
    expect(detachMarker(m)).toBe(true);
    expect(m.map).toBeNull();
  });

  it('calls setMap(null) on classic overlays', () => {
    const setMap = vi.fn();
    expect(detachMarker({ setMap })).toBe(true);
    expect(setMap).toHaveBeenCalledWith(null);
  });

  it('swallows the SDK error thrown when the map is already gone', () => {
    expect(() => detachMarker(throwingMarker())).not.toThrow();
    expect(detachMarker(throwingMarker())).toBe(false);
  });

  it('ignores null markers', () => {
    expect(detachMarker(null)).toBe(true);
  });
});

describe('detachMarkers', () => {
  it('keeps detaching after one throws', () => {
    const ok = { map: {} as google.maps.Map } as { map: google.maps.Map | null };
    detachMarkers([throwingMarker(), ok]);
    expect(ok.map).toBeNull();
  });
});

describe('safeTeardown', () => {
  it('reports whether the step threw', () => {
    expect(safeTeardown(() => undefined)).toBe(true);
    expect(safeTeardown(() => { throw new Error('x'); })).toBe(false);
  });
});
