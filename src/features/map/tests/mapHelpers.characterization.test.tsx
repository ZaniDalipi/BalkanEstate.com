/**
 * Characterization of the map's behaviour helpers before their split:
 * FlyToController (the flight, onComplete once on the next moveend);
 * MapEvents (the first bounds once the container has a size, the resize
 * checks after mount, a size change, new bounds and a search-mode change,
 * the load and moveend events, cleanup); MapDrawEvents (the drawing mode's
 * cursor and dragging, drawing a box with the mouse or a finger, a tap or
 * another button drawing nothing, cancelling from outside). react-leaflet
 * is mocked with a fake map; Leaflet itself is real; timers are fake.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render } from '@testing-library/react';
import L from 'leaflet';
import { FlyToController } from '@/src/features/map/presentation/components/map-behaviour/FlyToController';
import { MapEvents } from '@/src/features/map/presentation/components/map-behaviour/MapEvents';
import { MapDrawEvents } from '@/src/features/map/presentation/components/map-behaviour/MapDrawEvents';

const h = vi.hoisted(() => ({
  log: [] as string[],
  listeners: {} as Record<string, Array<() => void>>,
  mapEvents: {} as Record<string, () => void>,
  observers: [] as Array<{ cb: () => void; observed: unknown[]; unobserved: unknown[] }>,
}));
const container = document.createElement('div');
const fakeMap = {
  on: (ev: string, fn: () => void) => { (h.listeners[ev] ||= []).push(fn); },
  off: (ev: string, fn: () => void) => { h.listeners[ev] = (h.listeners[ev] || []).filter(f => f !== fn); },
  flyTo: (...args: unknown[]) => { h.log.push(`flyTo ${JSON.stringify(args)}`); },
  getContainer: () => container,
  invalidateSize: () => { h.log.push(`invalidate@${Date.now()}`); },
  getBounds: () => 'BOUNDS',
  getCenter: () => 'CENTER',
  getZoom: () => 12,
  dragging: { enable: () => h.log.push('drag on'), disable: () => h.log.push('drag off') },
  scrollWheelZoom: { enable: () => h.log.push('wheel on'), disable: () => h.log.push('wheel off') },
  containerPointToLayerPoint: (p: L.Point) => p,
  layerPointToLatLng: (p: L.Point) => L.latLng(p.y, p.x),
  addLayer: () => { h.log.push('add rect'); },
  removeLayer: () => { h.log.push('remove rect'); },
};
vi.mock('react-leaflet', () => ({
  useMap: () => fakeMap,
  useMapEvents: (handlers: Record<string, () => void>) => { h.mapEvents = handlers; },
}));

class RecordingObserver {
  entry: { cb: () => void; observed: unknown[]; unobserved: unknown[] };
  constructor(cb: () => void) { this.entry = { cb, observed: [], unobserved: [] }; h.observers.push(this.entry); }
  observe(el: unknown) { this.entry.observed.push(el); }
  unobserve(el: unknown) { this.entry.unobserved.push(el); }
  disconnect() {}
}
const setSize = (w: number, hgt: number) => {
  Object.defineProperty(container, 'offsetWidth', { configurable: true, value: w });
  Object.defineProperty(container, 'offsetHeight', { configurable: true, value: hgt });
};
const advance = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
const fire = (ev: string) => act(() => { [...(h.listeners[ev] || [])].forEach(fn => fn()); });

beforeEach(() => {
  vi.useFakeTimers({ now: 0 });
  vi.stubGlobal('ResizeObserver', RecordingObserver);
  setSize(0, 0);
  container.style.cursor = '';
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  Object.assign(h, { log: [], listeners: {}, mapEvents: {}, observers: [] });
});

describe('FlyToController (characterization)', () => {
  it('flies to the target and reports the end once', () => {
    const onComplete = vi.fn();
    const { rerender } = render(<FlyToController target={null} onComplete={onComplete} />);
    expect(h.log).toEqual([]);
    rerender(<FlyToController target={{ center: [41.3, 19.8], zoom: 14 }} onComplete={onComplete} />);
    expect(h.log).toEqual(['flyTo [[41.3,19.8],14,{"animate":true,"duration":2.5}]']);
    fire('moveend');
    fire('moveend');
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});

describe('MapEvents (characterization)', () => {
  it('the first bounds once sized, the resize checks, the events and cleanup', () => {
    const onMove = vi.fn((b: unknown, c: unknown, z: number) => { h.log.push(`move ${String(b)} ${String(c)} ${z}@${Date.now()}`); });
    const props = { onMove: onMove as unknown as (b: L.LatLngBounds, c: L.LatLng, z: number) => void, mapBounds: null, searchMode: 'manual' as const };
    const { rerender, unmount } = render(<MapEvents {...props} />);
    advance(150);
    setSize(800, 600);
    advance(850);
    expect(h.observers[0].observed).toEqual([container]);
    act(() => { h.observers[0].cb(); });
    advance(0);
    rerender(<MapEvents {...props} mapBounds={'NEW' as unknown as L.LatLngBounds} />);
    advance(0);
    rerender(<MapEvents {...props} mapBounds={'NEW' as unknown as L.LatLngBounds} searchMode="ai" />);
    advance(50);
    act(() => { h.mapEvents.load(); });
    advance(150);
    act(() => { h.mapEvents.moveend(); });
    expect(h.log).toMatchSnapshot();
    unmount();
    expect(h.observers[0].unobserved).toEqual([container]);
  });
});

describe('MapDrawEvents (characterization)', () => {
  const mouse = (target: EventTarget, type: string, x: number, y: number, button = 0) =>
    act(() => { target.dispatchEvent(new MouseEvent(type, { clientX: x, clientY: y, button, bubbles: true, cancelable: true })); });
  const touch = (target: EventTarget, type: string, x?: number, y?: number) => act(() => {
    const ev = new Event(type, { bubbles: true, cancelable: true });
    Object.defineProperty(ev, 'touches', { value: x === undefined ? [] : [{ clientX: x, clientY: y }] });
    target.dispatchEvent(ev);
  });

  it('drawing mode: cursor and dragging; a box with the mouse; a tap and the right button draw nothing', () => {
    const onDrawComplete = vi.fn();
    const { rerender } = render(<MapDrawEvents isDrawing={false} onDrawComplete={onDrawComplete} />);
    mouse(container, 'mousedown', 10, 20);
    mouse(window, 'mousemove', 30, 40);
    expect(h.log).toEqual(['drag on', 'wheel on']);
    rerender(<MapDrawEvents isDrawing onDrawComplete={onDrawComplete} />);
    expect(container.style.cursor).toBe('crosshair');
    mouse(container, 'mousedown', 10, 20, 2);
    mouse(container, 'mousedown', 10, 20);
    mouse(window, 'mouseup', 10, 20);
    expect(onDrawComplete).not.toHaveBeenCalled();
    mouse(container, 'mousedown', 10, 20);
    mouse(window, 'mousemove', 25, 35);
    mouse(window, 'mousemove', 30, 40);
    mouse(window, 'mouseup', 30, 40);
    expect(onDrawComplete).toHaveBeenCalledTimes(1);
    const b = onDrawComplete.mock.calls[0][0] as L.LatLngBounds;
    expect([b.getSouthWest(), b.getNorthEast()]).toEqual([L.latLng(20, 10), L.latLng(40, 30)]);
    expect(h.log).toEqual(['drag on', 'wheel on', 'drag off', 'wheel off', 'add rect', 'remove rect']);
  });

  it('a box with a finger; cancelling from outside ends the drag', () => {
    const onDrawComplete = vi.fn();
    const { rerender } = render(<MapDrawEvents isDrawing onDrawComplete={onDrawComplete} />);
    touch(container, 'touchstart', 5, 5);
    touch(window, 'touchmove', 15, 25);
    touch(window, 'touchend');
    expect(onDrawComplete.mock.calls[0][0].toBBoxString()).toBe('5,5,15,25');
    touch(container, 'touchstart', 5, 5);
    mouse(window, 'mousemove', 50, 50);
    rerender(<MapDrawEvents isDrawing={false} onDrawComplete={onDrawComplete} />);
    expect(container.style.cursor).toBe('');
    expect(onDrawComplete).toHaveBeenCalledTimes(2);
    expect(h.log.slice(-4)).toEqual(['add rect', 'drag on', 'wheel on', 'remove rect']);
  });
});
