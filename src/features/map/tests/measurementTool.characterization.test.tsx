/**
 * Characterization of the Leaflet measuring tool before its split. react-leaflet
 * is replaced by plain elements that print their props, and the map by a fake
 * that keeps its click and mousemove handlers so a test can draw: points,
 * the dashed preview to the cursor, closing the shape on the first point or
 * with the button, undo and clear, saving (signed in to the API, signed out to
 * this browser), a saved measurement shown from the prop or the link.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';

type Handler = (e: { latlng: { lat: number; lng: number } }) => void;
const fake = vi.hoisted(() => {
  const handlers: Record<string, Handler | undefined> = {};
  const container = { style: { cursor: '' } };
  return {
    handlers,
    container,
    user: null as null | { id: string },
    map: {
      on: (ev: string, fn: Handler) => { handlers[ev] = fn; },
      off: (ev: string, fn: Handler) => { if (handlers[ev] === fn) handlers[ev] = undefined; },
      getZoom: () => 18,
      getContainer: () => container,
      fitBounds: vi.fn(),
    },
  };
});

vi.mock('react-leaflet', async () => {
  const R = await import('react');
  type P = Record<string, unknown> & { children?: React.ReactNode };
  const shape = (kind: string) => ({ positions, pathOptions, pane }: P) =>
    R.createElement('div', { 'data-kind': kind, 'data-props': JSON.stringify({ positions, pathOptions, pane }) });
  return {
    useMap: () => fake.map,
    Polyline: shape('polyline'),
    Polygon: shape('polygon'),
    Marker: ({ position, icon, eventHandlers, children }: P) => {
      const click = (eventHandlers as { click?: (e: unknown) => void } | undefined)?.click;
      return R.createElement('div', {
        'data-kind': 'marker',
        'data-position': JSON.stringify(position),
        'data-icon': (icon as { options: { className: string } }).options.className,
        'data-closes': click ? 'yes' : 'no',
        onClick: () => click?.({ originalEvent: { stopPropagation: () => {} } }),
      }, children);
    },
    Popup: ({ children }: P) => R.createElement('div', { 'data-kind': 'popup' }, children),
  };
});
vi.mock('@/src/app/providers/AppContext', () => ({
  useAppContext: () => ({ state: { currentUser: fake.user } }),
}));
const api = vi.hoisted(() => ({ getMeasurementById: vi.fn(), saveMeasurement: vi.fn() }));
vi.mock('@/src/features/map/data/measurement/measurementApi', () => ({ measurementApiClient: api }));
const nav = vi.hoisted(() => ({ replaceQueryString: vi.fn() }));
vi.mock('@/src/app/router/navigation', () => nav);
vi.mock('@/src/shared/illustrations', () => ({
  SoftIcon: ({ name }: { name: string }) => <i data-icon={name} />,
}));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (k: string, d?: string) => (d ? `${k}|${d}` : k) }),
}));

import MeasurementTool from '@/src/features/map/presentation/components/MeasurementTool';

const click = (lat: number, lng: number) => act(() => { fake.handlers.click?.({ latlng: { lat, lng } }); });
const move = (lat: number, lng: number) => act(() => { fake.handlers.mousemove?.({ latlng: { lat, lng } }); });
const kinds = (c: HTMLElement) => Array.from(c.querySelectorAll('[data-kind]')).map((n) => n.getAttribute('data-kind'));
const byText = (s: string) => screen.getByText((_c, el) => el?.tagName === 'BUTTON' && (el.textContent ?? '').includes(s));
// A small square, about 111 m on a side.
const square = () => { click(42, 21); click(42.001, 21); click(42.001, 21.00134); };

beforeEach(() => {
  fake.user = null;
  fake.container.style.cursor = '';
  api.getMeasurementById.mockReset();
  api.saveMeasurement.mockReset();
  nav.replaceQueryString.mockReset();
  fake.map.fitBounds.mockReset();
  vi.mocked(localStorage.getItem).mockReset();
  vi.mocked(localStorage.setItem).mockReset();
  window.history.replaceState(null, '', '/map');
});
afterEach(() => { document.body.innerHTML = ''; });

describe('MeasurementTool (characterization)', () => {
  it('shows nothing when off, and a crosshair with the hint when on', () => {
    const { container, rerender } = render(<MeasurementTool enabled={false} />);
    expect(container.innerHTML).toBe('');
    rerender(<MeasurementTool enabled />);
    expect(fake.container.style.cursor).toBe('crosshair');
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('draws points with a dashed line to the cursor, and lights the first point when near it', () => {
    const { container } = render(<MeasurementTool enabled />);
    square();
    move(42.002, 21.002);
    expect(container.innerHTML).toMatchSnapshot('three points, cursor away');
    move(42.00001, 21.00001);
    expect(container.querySelector('[data-kind="marker"]')?.getAttribute('data-icon')).toBe('measurement-first-point-active');
  });

  it('a click on the first point closes the shape and shows the area', () => {
    const { container } = render(<MeasurementTool enabled />);
    square();
    click(42.00001, 21.00001);
    expect(kinds(container)).toContain('polygon');
    expect(container.innerHTML).toMatchSnapshot('closed');
    click(43, 22);
    expect(container.querySelectorAll('[data-kind="marker"]')).toHaveLength(3);
  });

  it('closes with the button or a click on the first marker; undo reopens, then removes; clear empties', () => {
    const { container } = render(<MeasurementTool enabled />);
    square();
    fireEvent.click(container.querySelector('[data-closes="yes"]')!);
    expect(kinds(container)).toContain('polygon');
    fireEvent.click(byText('Undo'));
    expect(kinds(container)).not.toContain('polygon');
    expect(container.querySelectorAll('[data-kind="marker"]')).toHaveLength(3);
    fireEvent.click(byText('Close Polygon'));
    expect(kinds(container)).toContain('polygon');
    fireEvent.click(byText('Undo'));
    fireEvent.click(byText('Undo'));
    expect(container.querySelectorAll('[data-kind="marker"]')).toHaveLength(2);
    fireEvent.click(byText('Clear'));
    expect(container.querySelectorAll('[data-kind="marker"]')).toHaveLength(0);
  });

  it('signed out: the dialog saves to this browser and tells the parent', () => {
    const onSave = vi.fn();
    const { container } = render(<MeasurementTool enabled onSave={onSave} />);
    square();
    click(42.00001, 21.00001);
    fireEvent.click(byText('measurementTool.save|Save'));
    expect(document.body.innerHTML).toMatchSnapshot('dialog, signed out');
    fireEvent.change(screen.getByPlaceholderText('search:ui.measurementTool.eGMyPropertyPlot|e.g., My Property Plot'), { target: { value: 'Plot' } });
    fireEvent.change(screen.getByPlaceholderText('search:ui.measurementTool.eG123MainStreet|e.g., 123 Main Street, City'), { target: { value: 'Main St' } });
    fireEvent.click(byText('Save to'));
    // The setup's storage is a stub: read what was written.
    expect(localStorage.getItem).toHaveBeenCalledWith('savedMeasurements');
    const [key, json] = vi.mocked(localStorage.setItem).mock.calls[0];
    expect(key).toBe('savedMeasurements');
    const saved = JSON.parse(json);
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ name: 'Plot', type: 'area', address: 'Main St', points: expect.any(Array) });
    expect(saved[0].area).toBeGreaterThan(5000);
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ name: 'Plot', type: 'area' }));
    expect(api.saveMeasurement).not.toHaveBeenCalled();
    expect(document.body.textContent).not.toContain('Save Measurement');
    expect(container.querySelectorAll('[data-kind="marker"]')).toHaveLength(3);
  });

  it('signed in: saves to the profile, falls back to the address for the name, and shows a failure', async () => {
    fake.user = { id: 'u1' };
    api.saveMeasurement.mockRejectedValueOnce(new Error('Limit reached')).mockResolvedValueOnce({});
    render(<MeasurementTool enabled />);
    click(42, 21);
    click(42.001, 21);
    fireEvent.click(byText('measurementTool.save|Save'));
    fireEvent.change(screen.getByPlaceholderText('search:ui.measurementTool.eG123MainStreet|e.g., 123 Main Street, City'), { target: { value: 'Main St' } });
    await act(async () => { fireEvent.click(byText('Save to')); });
    expect(api.saveMeasurement).toHaveBeenCalledWith({
      name: 'Main St', points: [{ lat: 42, lng: 21 }, { lat: 42.001, lng: 21 }], type: 'distance',
      distance: expect.any(Number), area: undefined, perimeter: undefined, address: 'Main St', notes: undefined,
    });
    expect(screen.getByText('Limit reached')).toBeTruthy();
    await act(async () => { fireEvent.click(byText('Save to')); });
    expect(document.body.textContent).not.toContain('Save Measurement');
    expect(localStorage.setItem).not.toHaveBeenCalled();
  });

  it('shows a saved measurement from the prop; Start New clears it', () => {
    const view = { id: 'm1', name: 'Garden', points: [{ lat: 42, lng: 21 }, { lat: 42.001, lng: 21 }, { lat: 42.001, lng: 21.001 }], type: 'area' as const, address: 'Tirana', createdAt: '2026-01-01' };
    const { container } = render(<MeasurementTool enabled viewMeasurement={view} />);
    expect(container.innerHTML).toMatchSnapshot('view mode');
    click(43, 22);
    expect(container.querySelectorAll('[data-kind="marker"]')).toHaveLength(3);
    fireEvent.click(byText('Start New Measurement'));
    expect(container.querySelectorAll('[data-kind="marker"]')).toHaveLength(0);
    expect(container.textContent).toContain('Click map to add points');
  });

  it('opens a measurement from the link, fits the map to it and removes the id', async () => {
    window.history.replaceState(null, '', '/map?measurementId=m9&x=1');
    api.getMeasurementById.mockResolvedValue({ measurement: { id: 'm9', name: 'Lot', type: 'distance', points: [{ lat: 41, lng: 20 }, { lat: 41.01, lng: 20.01 }], createdAt: '2026-01-01' } });
    const { container } = render(<MeasurementTool enabled />);
    await act(async () => {});
    expect(api.getMeasurementById).toHaveBeenCalledWith('m9');
    expect(fake.map.fitBounds).toHaveBeenCalledWith(expect.anything(), { padding: [50, 50], maxZoom: 18 });
    expect(nav.replaceQueryString.mock.calls[0][0].toString()).toBe('x=1');
    expect(container.textContent).toContain('Lot');
    expect(container.textContent).toContain('Viewing saved measurement');
  });

  it('turning it off resets the drawing and the cursor', () => {
    const { container, rerender } = render(<MeasurementTool enabled />);
    square();
    rerender(<MeasurementTool enabled={false} />);
    expect(fake.container.style.cursor).toBe('');
    rerender(<MeasurementTool enabled />);
    expect(container.querySelectorAll('[data-kind="marker"]')).toHaveLength(0);
  });
});
