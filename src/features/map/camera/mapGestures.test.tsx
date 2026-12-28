import { afterEach, describe, it, expect, vi } from 'vitest';
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import MapCompassButton from './MapCompassButton';
import { useTrackpadTurn } from './useTrackpadTurn';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (_: string, fallback: string) => fallback }) }));
// Reduced motion: the compass jumps, so a tap can be checked at once.
vi.mock('framer-motion', async (original) => ({
  ...(await original<typeof import('framer-motion')>()),
  useReducedMotion: () => true,
}));

/** A stand-in Google map with an angle and the events that follow it. */
function fakeMap(kind: 'VECTOR' | 'RASTER' = 'VECTOR') {
  const camera = { heading: 0, tilt: 0, zoom: 15 };
  const div = document.createElement('div');
  const canvas = div.appendChild(document.createElement('div'));
  const googleWheel = vi.fn();
  canvas.addEventListener('wheel', googleWheel);
  const handlers = new Map<string, Set<() => void>>();
  const map = {
    getHeading: () => camera.heading,
    getTilt: () => camera.tilt,
    getZoom: () => camera.zoom,
    getRenderingType: () => kind,
    getDiv: () => div,
    addListener: (name: string, run: () => void) => {
      handlers.set(name, (handlers.get(name) ?? new Set()).add(run));
      return { remove: () => handlers.get(name)?.delete(run) };
    },
    moveCamera: (to: Partial<typeof camera>) => {
      Object.assign(camera, to);
      ['heading_changed', 'tilt_changed'].forEach((name) => handlers.get(name)?.forEach((run) => run()));
    },
  };
  return { map: map as unknown as google.maps.Map, camera, canvas, googleWheel };
}

describe('useTrackpadTurn', () => {
  afterEach(() => vi.restoreAllMocks());

  it('turns on a sideways swipe without zooming', () => {
    const { map, camera, canvas, googleWheel } = fakeMap();
    renderHook(() => useTrackpadTurn(map));
    fireEvent.wheel(canvas, { deltaX: -100, deltaY: 5 });
    expect(camera.heading).toBeCloseTo(30);
    expect(googleWheel).not.toHaveBeenCalled();
  });

  it('keeps zooming when an up/down swipe drifts sideways, and on a pinch', () => {
    const { map, camera, canvas, googleWheel } = fakeMap();
    renderHook(() => useTrackpadTurn(map));
    fireEvent.wheel(canvas, { deltaX: 0, deltaY: 40 });
    fireEvent.wheel(canvas, { deltaX: 40, deltaY: 5 });
    fireEvent.wheel(canvas, { deltaX: 40, deltaY: 0, ctrlKey: true });
    expect(camera.heading).toBe(0);
    expect(googleWheel).toHaveBeenCalledTimes(3);
  });

  it('tilts with Shift, and follows a twist in Safari', () => {
    const { map, camera, canvas } = fakeMap();
    renderHook(() => useTrackpadTurn(map));
    fireEvent.wheel(canvas, { deltaX: 0, deltaY: 100, shiftKey: true });
    expect(camera.tilt).toBeCloseTo(30);
    canvas.dispatchEvent(new Event('gesturestart', { bubbles: true, cancelable: true }));
    const twist = Object.assign(new Event('gesturechange', { bubbles: true, cancelable: true }), { rotation: -90, scale: 1 });
    canvas.dispatchEvent(twist);
    expect(camera.heading).toBe(90);
    expect(twist.defaultPrevented).toBe(true);
  });

  it('leaves a flat picture map, and a map being drawn on, alone', () => {
    const flat = fakeMap('RASTER');
    renderHook(() => useTrackpadTurn(flat.map));
    fireEvent.wheel(flat.canvas, { deltaX: 100 });
    expect(flat.googleWheel).toHaveBeenCalled();
    const { map, camera, canvas } = fakeMap();
    const { rerender } = renderHook(({ on }) => useTrackpadTurn(on ? map : null), { initialProps: { on: true } });
    rerender({ on: false });
    fireEvent.wheel(canvas, { deltaX: 100 });
    expect(camera.heading).toBe(0);
  });
});

describe('MapCompassButton', () => {
  const name = 'Straighten the map: north up, seen from above';

  it('shows once the map is turned, and puts it back', () => {
    const { map, camera } = fakeMap();
    const { rerender } = render(<MapCompassButton map={map} isDrawing={false} />);
    expect(screen.queryByRole('button', { name })).toBeNull();
    act(() => map.moveCamera({ heading: 120, tilt: 30 }));
    rerender(<MapCompassButton map={map} isDrawing />);
    expect(screen.queryByRole('button', { name })).toBeNull();
    rerender(<MapCompassButton map={map} isDrawing={false} />);
    fireEvent.click(screen.getByRole('button', { name }));
    expect(camera).toMatchObject({ heading: 0, tilt: 0 });
    expect(screen.queryByRole('button', { name })).toBeNull();
  });
});
