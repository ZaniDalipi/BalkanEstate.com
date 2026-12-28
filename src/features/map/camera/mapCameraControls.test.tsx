import { describe, it, expect, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import MapCameraBar from './MapCameraBar';
import MobileCompassButton from './MobileCompassButton';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (_: string, fallback: string) => fallback }) }));
// Reduced motion: the camera jumps, so each press can be checked at once.
vi.mock('framer-motion', async (original) => ({
  ...(await original<typeof import('framer-motion')>()),
  useReducedMotion: () => true,
}));

/** A stand-in Google map with an angle and the events that follow it. */
function fakeMap(kind: 'VECTOR' | 'RASTER' | 'UNINITIALIZED', start = { heading: 0, tilt: 0 }) {
  const angle = { ...start };
  const state = { kind: kind as string };
  const handlers = new Map<string, Set<() => void>>();
  const fire = (name: string) => handlers.get(name)?.forEach((run) => run());
  const map = {
    getHeading: () => angle.heading,
    getTilt: () => angle.tilt,
    getRenderingType: () => state.kind,
    getDiv: () => document.body,
    addListener: (name: string, run: () => void) => {
      handlers.set(name, (handlers.get(name) ?? new Set()).add(run));
      return { remove: () => handlers.get(name)?.delete(run) };
    },
    moveCamera: (to: { heading: number; tilt: number }) => {
      Object.assign(angle, to);
      fire('heading_changed');
      fire('tilt_changed');
    },
  };
  const become = (next: string) => { state.kind = next; fire('renderingtype_changed'); };
  return { map: map as unknown as google.maps.Map, angle, become };
}

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('MapCameraBar', () => {
  it('turns the map all the way round and back to north', () => {
    const { map, angle } = fakeMap('VECTOR');
    render(<MapCameraBar map={map} isDrawing={false} />);
    press('Turn left');
    expect(angle.heading).toBe(315);
    for (let i = 0; i < 9; i += 1) press('Turn right');
    expect(angle.heading).toBe(0);
    press('Turn right');
    press('Point north up');
    expect(angle.heading).toBe(0);
  });

  it('tilts in steps and stops at the limits', () => {
    const { map, angle } = fakeMap('VECTOR');
    render(<MapCameraBar map={map} isDrawing={false} />);
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Tilt less' }).disabled).toBe(true);
    press('Tilt more');
    expect(angle.tilt).toBe(22.5);
    press('Tilt more');
    press('Tilt more');
    expect(angle.tilt).toBe(67.5);
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Tilt more' }).disabled).toBe(true);
    press('Tilt less');
    expect(angle.tilt).toBe(45);
  });

  it('shows only once the map is one that can turn, and not while drawing', () => {
    const { map, become } = fakeMap('UNINITIALIZED');
    const { rerender } = render(<MapCameraBar map={map} isDrawing={false} />);
    expect(screen.queryByRole('group')).toBeNull();
    act(() => become('VECTOR'));
    expect(screen.getByRole('group', { name: 'Map angle' })).toBeTruthy();
    rerender(<MapCameraBar map={map} isDrawing />);
    expect(screen.queryByRole('group')).toBeNull();
    rerender(<MapCameraBar map={map} isDrawing={false} />);
    act(() => become('RASTER'));
    expect(screen.queryByRole('group')).toBeNull();
  });
});

describe('MobileCompassButton', () => {
  const name = 'Straighten the map: north up, seen from above';

  it('shows once the map is turned, and puts it back', () => {
    const { map, angle } = fakeMap('VECTOR');
    render(<MobileCompassButton map={map} isDrawing={false} />);
    expect(screen.queryByRole('button', { name })).toBeNull();
    act(() => map.moveCamera({ heading: 120, tilt: 30 }));
    press(name);
    expect(angle).toEqual({ heading: 0, tilt: 0 });
    expect(screen.queryByRole('button', { name })).toBeNull();
  });
});
