/**
 * Characterization of the account's measurements tab before its split: the
 * spinner, then the list and map (snapshot), the empty and error states;
 * the usage bar and plan badge; the map framing all measurements or the
 * selected one; selecting from the list, the shapes and the numbered
 * markers; editing (save, cancel, failure) and deleting (confirm, cancel,
 * busy, failure), each refetching the list. react-leaflet is replaced by
 * plain elements that record their props.
 */
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { MeasurementDTO } from '@/src/features/map/data/measurement/measurementApi';

const m = vi.hoisted(() => ({
  api: { getMeasurements: vi.fn(), updateMeasurement: vi.fn(), deleteMeasurement: vi.fn() },
  fitBounds: vi.fn(),
  center: [] as unknown[],
}));
vi.mock('@/src/features/map/data/measurement/measurementApi', () => ({ measurementApiClient: m.api }));
type Shape = { positions: unknown; pathOptions: Record<string, unknown>; eventHandlers: { click: () => void }; children?: React.ReactNode };
vi.mock('react-leaflet', () => ({
  MapContainer: ({ center, children }: { center: unknown; children: React.ReactNode }) => { m.center.push(center); return <div data-testid="map">{children}</div>; },
  TileLayer: ({ url }: { url: string }) => <i data-tile={url} />,
  Polygon: (p: Shape) => <button type="button" data-shape="polygon" data-path={JSON.stringify(p.pathOptions)} onClick={p.eventHandlers.click}>{JSON.stringify(p.positions)}</button>,
  Polyline: (p: Shape) => <button type="button" data-shape="polyline" data-path={JSON.stringify(p.pathOptions)} onClick={p.eventHandlers.click}>{JSON.stringify(p.positions)}</button>,
  Marker: (p: Shape & { position: unknown; icon: { options: { iconSize: unknown; html: string } } }) => (
    <div data-marker={JSON.stringify(p.position)} data-size={JSON.stringify(p.icon.options.iconSize)}>
      <button type="button" onClick={p.eventHandlers.click}>marker</button>{p.children}
    </div>
  ),
  Popup: ({ children }: { children: React.ReactNode }) => <div data-popup>{children}</div>,
  useMap: () => ({ fitBounds: m.fitBounds }),
}));

import MyMeasurements from '@/src/features/map/presentation/components/MyMeasurements';

const area: MeasurementDTO = { id: 'a1', name: 'Garden plot', type: 'area', area: 25000, address: 'Rr. Elbasanit', notes: 'north side',
  points: [{ lat: 41, lng: 19 }, { lat: 41.002, lng: 19 }, { lat: 41.002, lng: 19.003 }], createdAt: '2024-01-01' };
const line: MeasurementDTO = { id: 'd1', name: 'Fence', type: 'distance', distance: 1530, points: [{ lat: 42, lng: 20 }, { lat: 42.01, lng: 20 }], createdAt: '2024-01-02' };
const ok = (measurements: MeasurementDTO[], over = {}) => ({ success: true, measurements, count: measurements.length, maxAllowed: 5, isPro: false, ...over });

const loaded = async (measurements = [area, line], over = {}) => {
  m.api.getMeasurements.mockResolvedValue(ok(measurements, over));
  const r = render(<MyMeasurements userId="u1" />);
  await waitFor(() => expect(screen.queryByText('common:measurements.title')).toBeTruthy());
  return r;
};
const row = (name: string) => screen.getAllByText(name).find(e => e.className.includes('truncate'))!.closest('.cursor-pointer') as HTMLElement;

beforeEach(() => {
  vi.clearAllMocks();
  m.center.length = 0;
  m.api.updateMeasurement.mockResolvedValue({ success: true });
  m.api.deleteMeasurement.mockResolvedValue({ success: true });
});

describe('MyMeasurements (characterization)', () => {
  it('shows a spinner, then the list and map, framing every measurement', async () => {
    m.api.getMeasurements.mockReturnValue(new Promise(() => {}));
    const { container, unmount } = render(<MyMeasurements userId="u1" />);
    expect(container.innerHTML).toMatchSnapshot();
    unmount();
    const r = await loaded();
    expect(r.container.innerHTML).toMatchSnapshot();
    expect(m.center.at(-1)).toEqual([(41 + 41.002 + 41.002 + 42 + 42.01) / 5, (19 + 19 + 19.003 + 20 + 20) / 5]);
    // The framing runs in an effect after the list is drawn: wait for it.
    await waitFor(() => expect(m.fitBounds).toHaveBeenLastCalledWith(expect.anything(), { padding: [30, 30], maxZoom: 14 }));
    expect(m.fitBounds.mock.calls.at(-1)![0].getSouthWest()).toMatchObject({ lat: 41, lng: 19 });
    expect(screen.getAllByText('2.50 ha')).toHaveLength(2);
    expect(screen.getAllByText('1.53 km')).toHaveLength(2);
  });

  it('the empty state, the error state, and the usage bar at the limit for a Pro plan', async () => {
    const { container, unmount } = await loaded([]);
    expect(container.innerHTML).toMatchSnapshot();
    unmount();
    m.api.getMeasurements.mockRejectedValueOnce(new Error('boom'));
    const e = render(<MyMeasurements userId="u1" />);
    await waitFor(() => expect(screen.getByText('boom')).toBeTruthy());
    expect(screen.queryByText('common:measurements.emptyTitle')).toBeNull();
    e.unmount();
    m.api.getMeasurements.mockRejectedValueOnce(new Error(''));
    const f = render(<MyMeasurements userId="u1" />);
    await waitFor(() => expect(screen.getByText('common:measurements.errors.loadFailed')).toBeTruthy());
    f.unmount();
    const full = await loaded([area, line], { maxAllowed: 2, isPro: true });
    const bar = full.container.querySelector('.h-1\\.5.rounded-full.transition-all') as HTMLElement;
    expect([bar.className.includes('bg-amber-500'), bar.style.width]).toEqual([true, '100%']);
    expect(screen.getByText(/common:measurements.planPro/).className).toContain('bg-blue-100');
  });

  it('selects from the list, the shapes and the markers, framing the selected one', async () => {
    await loaded();
    fireEvent.click(row('Garden plot'));
    expect(row('Garden plot').className).toContain('border-green-500');
    expect(m.fitBounds).toHaveBeenLastCalledWith(expect.anything(), { padding: [50, 50], maxZoom: 17 });
    const polygon = document.querySelector('[data-shape="polygon"]') as HTMLElement;
    expect(JSON.parse(polygon.dataset.path!)).toEqual({ color: '#10B981', weight: 4, fillColor: '#10B981', fillOpacity: 0.35, opacity: 1 });
    expect(JSON.parse((document.querySelector('[data-shape="polyline"]') as HTMLElement).dataset.path!)).toEqual({ color: '#0252CD', weight: 2, opacity: 0.3 });
    expect([...document.querySelectorAll('[data-size]')].map(e => (e as HTMLElement).dataset.size)).toEqual(['[32,32]', '[24,24]']);
    fireEvent.click(screen.getByText('common:measurements.showAll'));
    expect(row('Garden plot').className).not.toContain('border-green-500');
    fireEvent.click(document.querySelector('[data-shape="polyline"]')!);
    expect(row('Fence').className).toContain('border-green-500');
    fireEvent.click(document.querySelector('[data-shape="polyline"]')!);
    expect(row('Fence').className).not.toContain('border-green-500');
    fireEvent.click(screen.getAllByText('marker')[0]);
    expect(row('Garden plot').className).toContain('border-green-500');
    fireEvent.click(screen.getAllByTitle('common:measurements.viewOnMap')[1]);
    expect(row('Fence').className).toContain('border-green-500');
    fireEvent.click(screen.getAllByTitle('common:measurements.viewOnMap')[1]);
    expect(row('Fence').className).toContain('border-green-500');
  });

  it('edits a measurement: filled in, saved and refetched, cancelled, or the failure shown', async () => {
    await loaded();
    fireEvent.click(screen.getAllByTitle('common:edit')[0]);
    const name = screen.getByPlaceholderText('common:measurements.form.namePlaceholder') as HTMLInputElement;
    expect([name.value, (screen.getByPlaceholderText('common:measurements.form.addressPlaceholder') as HTMLInputElement).value]).toEqual(['Garden plot', 'Rr. Elbasanit']);
    fireEvent.change(name, { target: { value: 'Big garden' } });
    fireEvent.click(screen.getByText('common:save'));
    await waitFor(() => expect(m.api.getMeasurements).toHaveBeenCalledTimes(2));
    expect(m.api.updateMeasurement).toHaveBeenCalledWith('a1', { name: 'Big garden', address: 'Rr. Elbasanit', notes: 'north side' });
    expect(row('Garden plot').className).not.toContain('border-green-500');
    fireEvent.click(screen.getAllByTitle('common:edit')[1]);
    fireEvent.click(screen.getByText('common:cancel'));
    expect(screen.queryByPlaceholderText('common:measurements.form.namePlaceholder')).toBeNull();
    fireEvent.click(screen.getAllByTitle('common:edit')[1]);
    m.api.updateMeasurement.mockRejectedValueOnce(new Error(''));
    fireEvent.click(screen.getByText('common:save'));
    await waitFor(() => expect(screen.getByText('common:measurements.errors.updateFailed')).toBeTruthy());
    expect(m.api.updateMeasurement).toHaveBeenLastCalledWith('d1', { name: 'Fence', address: '', notes: '' });
  });

  it('deletes after a confirmation, busy while sending, clearing the selection and refetching', async () => {
    await loaded();
    fireEvent.click(row('Garden plot'));
    fireEvent.click(screen.getAllByTitle('common:delete')[0]);
    expect(screen.getByText('common:measurements.deleteConfirmation')).toBeTruthy();
    fireEvent.click(screen.getByText('common:cancel'));
    expect(screen.queryByText('common:measurements.deleteConfirmation')).toBeNull();
    let done!: () => void;
    m.api.deleteMeasurement.mockReturnValueOnce(new Promise<void>(r => { done = r; }));
    fireEvent.click(screen.getAllByTitle('common:delete')[0]);
    fireEvent.click(screen.getByText('common:delete'));
    expect((screen.getByText('common:measurements.deleting') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByText('common:measurements.deleting'));
    expect(m.api.deleteMeasurement).toHaveBeenCalledTimes(1);
    m.api.getMeasurements.mockResolvedValue(ok([line]));
    await act(async () => { done(); });
    await waitFor(() => expect(screen.queryByText('Garden plot')).toBeNull());
    expect(m.api.deleteMeasurement).toHaveBeenCalledWith('a1');
    expect(screen.queryByText('common:measurements.showAll')).toBeNull();
    m.api.deleteMeasurement.mockRejectedValueOnce(new Error('locked'));
    fireEvent.click(screen.getAllByTitle('common:delete')[0]);
    fireEvent.click(screen.getByText('common:delete'));
    await waitFor(() => expect(screen.getByText('locked')).toBeTruthy());
    expect(screen.getByText('common:measurements.deleteConfirmation')).toBeTruthy();
  });
});
