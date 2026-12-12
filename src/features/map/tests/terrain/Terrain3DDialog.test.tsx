import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';

vi.mock('react-i18next', () => ({
  // Read when src/i18n loads (reached through a feature's public index).
  initReactI18next: { type: '3rdParty', init: vi.fn() },
  useTranslation: () => ({
    t: (key: string, fallback?: unknown, options?: Record<string, unknown>) => {
      const text = typeof fallback === 'string' ? fallback : key;
      return text.replace(/\{\{(\w+)\}\}/g, (_m, name: string) => String(options?.[name] ?? ''));
    },
  }),
}));

/** The model itself needs WebGL (none in jsdom): the dialog is tested against a stand-in for its hook. */
const model = vi.hoisted(() => ({
  status: 'ready' as 'loading' | 'ready' | 'failed',
  satelliteReady: true,
  options: null as null | { surface: string; exaggeration: number; buildings: unknown },
  camera: {
    zoomIn: vi.fn(), zoomOut: vi.fn(), turnLeft: vi.fn(), turnRight: vi.fn(),
    tilted: true, toggleTilt: vi.fn(), reset: vi.fn(), orbiting: false, toggleOrbit: vi.fn(), canOrbit: true,
  },
}));
const around = vi.hoisted(() => ({ buildings: null as null | Array<{ ring: unknown[]; heightM: number; measured: boolean }> }));
vi.mock('../../presentation/terrain/hooks/useSurroundings', () => ({ useSurroundings: () => ({ ground: null, buildings: around.buildings }) }));
vi.mock('../../presentation/terrain/hooks/useSurfacePictures', () => ({ useSurfacePictures: () => ({ slope: null, satellite: null }) }));
vi.mock('../../presentation/terrain/hooks/usePlotModel', () => ({
  usePlotModel: (_host: unknown, _label: unknown, options: { surface: string; exaggeration: number; buildings: unknown }) => {
    model.options = options;
    return { status: model.status, satelliteReady: model.satelliteReady, camera: model.camera };
  },
}));

/** Google's 3D map: whether a key is set, and a stand-in for its hook (no Maps script in jsdom). */
const google = vi.hoisted(() => ({
  hasKey: false,
  status: 'ready' as 'loading' | 'ready' | 'failed',
  options: null as null | { surface: string; labels: { spot: string; high: string; low: string } },
}));
vi.mock('@/src/features/map/presentation/hooks/useGoogleMapLoader', () => ({
  get HAS_GOOGLE_MAPS_KEY() { return google.hasKey; },
}));
vi.mock('../../presentation/terrain/hooks/useGoogle3DMap', () => ({
  useGoogle3DMap: (_host: unknown, options: { surface: string; labels: { spot: string; high: string; low: string } }) => {
    google.options = options;
    return { status: google.status, camera: model.camera };
  },
}));

import Terrain3DDialog from '../../presentation/terrain/components/view3d/Terrain3DDialog';
import { analyzeTerrain } from '../../domain/terrain/analyzeTerrain';
import { makeGrid, wholeGrid } from './testGrid';

// Gentle land: 2 m of relief over ~100 m, so the model opens stretched ×5.
const grid = makeGrid(10, 10, (_r, c) => 400 + c * 0.2);
const polygon = wholeGrid(grid);
const result = analyzeTerrain(grid, polygon);
if (result.ok === false) throw new Error(result.error);
const analysis = result.value;

beforeEach(() => {
  Object.assign(model, { status: 'ready', satelliteReady: true, options: null });
  around.buildings = null;
  Object.assign(google, { hasKey: false, status: 'ready', options: null });
  Object.values(model.camera).forEach((v) => { if (typeof v === 'function') (v as ReturnType<typeof vi.fn>).mockClear(); });
});
afterEach(() => cleanup());

const open = () => {
  const onClose = vi.fn();
  render(<Terrain3DDialog analysis={analysis} polygon={polygon} onClose={onClose} />);
  return onClose;
};
const pressed = (name: string) => screen.getByRole('button', { name }).getAttribute('aria-pressed');

describe('Terrain3DDialog', () => {
  it('opens the model with the slope colours, stretched for gentle land, and says so', () => {
    open();
    expect(model.options).toMatchObject({ surface: 'slope', exaggeration: 5 });
    expect(pressed('Slope')).toBe('true');
    expect(pressed('5×')).toBe('true');
    expect(screen.getByText(/stretched ×5/)).toBeTruthy();
    expect(screen.getByText(/The house marks the best place to build/)).toBeTruthy();
    expect(screen.getByText('Best spot')).toBeTruthy();
    expect(screen.getByRole('dialog').getAttribute('aria-labelledby')).toBe(screen.getByRole('heading', { name: 'Terrain in 3D' }).id);
  });

  it('switches to the satellite photo and to true height', () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Satellite' }));
    expect(model.options?.surface).toBe('satellite');
    fireEvent.click(screen.getByRole('button', { name: '1×' }));
    expect(model.options?.exaggeration).toBe(1);
    expect(screen.getByText(/true to scale/)).toBeTruthy();
  });

  it('offers the satellite photo only once it has arrived', () => {
    model.satelliteReady = false;
    open();
    expect(screen.queryByRole('button', { name: 'Satellite' })).toBeNull();
  });

  it('moves the camera from its buttons, and closes on Esc', () => {
    const onClose = open();
    fireEvent.click(screen.getByRole('button', { name: 'Turn right' }));
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    fireEvent.click(screen.getByRole('button', { name: 'Look straight down' }));
    fireEvent.click(screen.getByRole('button', { name: 'Fly around' }));
    fireEvent.click(screen.getByRole('button', { name: 'Reset view' }));
    expect(model.camera.turnRight).toHaveBeenCalledTimes(1);
    expect(model.camera.zoomIn).toHaveBeenCalledTimes(1);
    expect(model.camera.toggleTilt).toHaveBeenCalledTimes(1);
    expect(model.camera.toggleOrbit).toHaveBeenCalledTimes(1);
    expect(model.camera.reset).toHaveBeenCalledTimes(1);
    act(() => { fireEvent.keyDown(window, { key: 'Escape' }); });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('stands the buildings round the plot, says where they come from, and hides them on request', () => {
    const building = { ring: [], heightM: 9, measured: true };
    around.buildings = [building];
    open();
    expect(model.options?.buildings).toEqual([building]);
    expect(screen.getByText(/from OpenStreetMap/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Buildings' }));
    expect(model.options?.buildings).toBeNull();
    expect(screen.getByRole('button', { name: 'Buildings' }).getAttribute('aria-pressed')).toBe('false');
    expect(screen.queryByText(/from OpenStreetMap/)).toBeNull();
  });

  it('offers no buildings switch when there are none', () => {
    open();
    expect(screen.queryByRole('button', { name: 'Buildings' })).toBeNull();
  });

  it('says plainly when the browser cannot draw 3D, with a way back', () => {
    model.status = 'failed';
    const onClose = open();
    expect(screen.getByRole('alert').textContent).toContain("can't show 3D");
    fireEvent.click(screen.getByRole('button', { name: 'Back to the slope map' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('Terrain3DDialog on Google\'s 3D map', () => {
  it('shows the plot on Google\'s photorealistic 3D map, with the slope colours and the pin', () => {
    google.hasKey = true;
    open();
    expect(google.options).toMatchObject({ surface: 'slope', labels: { spot: 'Best spot', high: 'Highest · 402 m', low: 'Lowest · 400 m' } });
    // The land rises 0.2 m per 10 m cell: about 2 m over 90 m.
    expect(screen.getByText(/Falls 2 m over 90 m: 2% on average/)).toBeTruthy();
    expect(screen.getByText(/glass lid is level with the highest ground/)).toBeTruthy();
    expect(screen.getByText('Gap under the level glass')).toBeTruthy();
    expect(model.options).toBeNull();
    expect(screen.getByText(/3D imagery from Google/)).toBeTruthy();
    expect(screen.getByText(/The pin marks the best place to build/)).toBeTruthy();
    // Google's heights can't be stretched, and it has its own buildings.
    expect(screen.queryByRole('button', { name: '2×' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Buildings' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Satellite' }));
    expect(google.options?.surface).toBe('satellite');
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(model.camera.zoomIn).toHaveBeenCalledTimes(1);
  });

  it('falls back to the home-made model when Google\'s 3D map cannot load', () => {
    google.hasKey = true;
    google.status = 'failed';
    open();
    expect(model.options).toMatchObject({ surface: 'slope', exaggeration: 5 });
    expect(screen.getByText(/stretched ×5/)).toBeTruthy();
  });
});
