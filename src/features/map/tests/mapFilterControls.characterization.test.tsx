/**
 * Characterization of the map's control layer before its split: the
 * overlays (sun arc, zoom and centre readout, climate legend), the desktop
 * bar (recenter, map style, draw), the layer toggles with the climate
 * panel, the drawn-area actions, the legend and sun control; and on phones
 * the layers button with its menu and badge, the top-right bar with the
 * map options, reset, recenter and draw, and the drawn-area actions
 * (snapshots), plus what each control calls. Child panels are stubs that
 * record their props.
 */
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import L from 'leaflet';

const rec = vi.hoisted(() => ({ arc: [] as Record<string, unknown>[], sun: [] as Record<string, unknown>[], options: [] as Record<string, unknown>[] }));
vi.mock('@/src/features/map/presentation/components/SunPositionControl', () => ({
  default: (p: Record<string, unknown>) => { rec.sun.push(p); return <div data-sun={p.compact ? 'compact' : 'full'} />; },
}));
vi.mock('@/src/features/map/presentation/components/SunArcAnimation', () => ({
  default: (p: Record<string, unknown>) => { rec.arc.push(p); return <div data-arc />; },
}));
vi.mock('@/src/features/map/presentation/components/MapOptionsPanel', () => ({
  default: (p: { onClose: () => void; isMobile: boolean; showMapOptions?: boolean }) => {
    rec.options.push(p);
    return <div data-options={p.isMobile ? 'mobile' : 'desktop'}><button type="button" onClick={p.onClose}>close-options</button></div>;
  },
}));
vi.mock('@/src/features/map/presentation/components/ClimateRiskLayer', () => ({
  ClimateRiskLegend: ({ riskType }: { riskType: string }) => <div data-climate-legend={riskType} />,
}));
vi.mock('@/src/features/map/presentation/components/markers/MapPropertyMarker', () => ({
  Legend: ({ isNightMode }: { isNightMode: boolean }) => <div data-legend={String(isNightMode)} />,
}));

import MapFilterControls from '@/src/features/map/presentation/components/MapFilterControls';

type Props = React.ComponentProps<typeof MapFilterControls>;
const base = (over: Partial<Props> = {}): Props => ({
  isMobile: false, hideControls: false, mapType: 'positron', setMapType: vi.fn(), isLegendOpen: false, setIsLegendOpen: vi.fn(),
  showCadastre: false, setShowCadastre: vi.fn(), showLandmarks: false, setShowLandmarks: vi.fn(), show3DBuildings: false, setShow3DBuildings: vi.fn(),
  showMeasurement: false, setShowMeasurement: vi.fn(), isLayerMenuOpen: false, setIsLayerMenuOpen: vi.fn(), isMapOptionsOpen: false,
  setIsMapOptionsOpen: vi.fn(), selectedMapOption: 'automatic', selectedClimateRisk: 'none', handleMapOptionChange: vi.fn(), handleClimateRiskChange: vi.fn(),
  isDrawing: false, onDrawStart: vi.fn(), drawnBounds: null, onDrawComplete: vi.fn(), isAuthenticated: true, onSaveSearch: vi.fn(), isSaving: false,
  onRecenter: vi.fn(), onResetView: vi.fn(), currentZoom: 12, mapCenterLat: 41.32751, mapCenterLng: 19.81869,
  shadowDateTime: new Date(2024, 5, 21, 14, 30), handleShadowTimeChange: vi.fn(), handleSeasonChange: vi.fn(), selectedSeason: 'summer', isManualTimeControl: true,
  ...over,
});
const bounds = L.latLngBounds([[41, 19], [42, 20]]);
const allOn = { show3DBuildings: true, showLandmarks: true, showCadastre: true, showMeasurement: true, selectedClimateRisk: 'flood' as const, drawnBounds: bounds, isSaving: true };

beforeEach(() => { rec.arc.length = 0; rec.sun.length = 0; rec.options.length = 0; });

describe('MapFilterControls (characterization)', () => {
  it('desktop: the default controls, and everything switched on', () => {
    const { container, rerender } = render(<MapFilterControls {...base()} />);
    expect(container.innerHTML).toMatchSnapshot();
    rerender(<MapFilterControls {...base({ ...allOn, isMapOptionsOpen: true, isLegendOpen: true, mapType: 'satellite' })} />);
    expect(container.innerHTML).toMatchSnapshot();
    expect(rec.arc.at(-1)).toMatchObject({ hour: 14.5, enabled: true, isNightMode: false, longitude: 19.81869, latitude: 41.32751, useRealTime: false, season: 'summer' });
    expect(rec.sun.at(-1)).toMatchObject({ isNightMode: false, enabled: true });
    expect(rec.options.at(-1)).toMatchObject({ isMobile: false, showMapOptions: false, isOpen: true, selectedClimateRisk: 'flood' });
    rerender(<MapFilterControls {...base({ ...allOn, showMeasurement: false, isLegendOpen: true, isDrawing: true })} />);
    expect(container.querySelector('[data-legend]')).toBeTruthy();
    expect(container.querySelector('[data-climate-legend="flood"]')).toBeTruthy();
    expect(screen.queryByText('search:map.clearArea')).toBeNull();
  });

  it('desktop: each control calls its handler', () => {
    const p = base({ drawnBounds: bounds });
    render(<MapFilterControls {...p} />);
    fireEvent.click(screen.getByLabelText('search:map.centerOnLocation'));
    fireEvent.click(screen.getByText('search:map.clean'));
    fireEvent.click(screen.getByText('search:map.color'));
    fireEvent.click(screen.getByText('search:map.street'));
    fireEvent.click(screen.getByText('search:map.satellite'));
    fireEvent.click(screen.getByLabelText('search:map.drawArea'));
    fireEvent.click(screen.getByLabelText('search:map.climateRisks.title'));
    fireEvent.click(screen.getByLabelText('search:map.buildings3D'));
    fireEvent.click(screen.getByLabelText('search:map.landmarks'));
    fireEvent.click(screen.getByLabelText('search:map.cadastralParcels'));
    fireEvent.click(screen.getByLabelText('search:map.measure'));
    fireEvent.click(screen.getByLabelText('search:map.legend'));
    fireEvent.click(screen.getByText('search:map.saveArea'));
    fireEvent.click(screen.getByText('search:map.clearArea'));
    expect(p.onRecenter).toHaveBeenCalledTimes(1);
    expect(vi.mocked(p.setMapType).mock.calls).toEqual([['positron'], ['voyager'], ['street'], ['satellite']]);
    expect(vi.mocked(p.onDrawComplete).mock.calls).toEqual([[null], [null]]);
    expect(p.onDrawStart).toHaveBeenCalledTimes(1);
    expect([p.setIsMapOptionsOpen, p.setShow3DBuildings, p.setShowLandmarks, p.setShowCadastre, p.setShowMeasurement, p.setIsLegendOpen].map(f => vi.mocked(f).mock.calls))
      .toEqual([[[true]], [[true]], [[true]], [[true]], [[true]], [[true]]]);
    expect(p.onSaveSearch).toHaveBeenCalledTimes(1);
  });

  it('phone: the default controls, and the open menu with everything on', () => {
    const { container, rerender } = render(<MapFilterControls {...base({ isMobile: true })} />);
    expect(container.innerHTML).toMatchSnapshot();
    rerender(<MapFilterControls {...base({ ...allOn, isMobile: true, isLayerMenuOpen: true, isMapOptionsOpen: true, isLegendOpen: true })} />);
    expect(container.innerHTML).toMatchSnapshot();
    expect(rec.sun.at(-1)).toMatchObject({ compact: true, enabled: true });
    expect(rec.options.at(-1)).toMatchObject({ isMobile: true, isOpen: true });
    expect(rec.options.at(-1)!.showMapOptions).toBeUndefined();
  });

  it('phone: the badge counts the layers on; each control calls its handler', () => {
    const { container, rerender } = render(<MapFilterControls {...base({ isMobile: true, showLandmarks: true, showCadastre: true, isLegendOpen: true, onResetView: undefined })} />);
    expect(container.querySelector('.absolute.-top-1')!.textContent).toBe('2');
    expect(container.querySelector('[data-legend]')).toBeTruthy();
    expect(screen.queryByLabelText('search:map.resetView')).toBeNull();
    const p = base({ isMobile: true, isLayerMenuOpen: true, drawnBounds: bounds, isDrawing: false });
    rerender(<MapFilterControls {...p} />);
    expect(container.querySelector('.absolute.-top-1')).toBeNull();
    fireEvent.click(screen.getByText('search:map.legend'));
    const toggle = vi.mocked(p.setIsLegendOpen).mock.calls[0][0] as (v: boolean) => boolean;
    expect([toggle(true), toggle(false)]).toEqual([false, true]);
    fireEvent.click(screen.getByText('search:map.pointsOfInterest'));
    fireEvent.click(screen.getByText('search:map.measureDistance'));
    fireEvent.click(screen.getByText('search:map.buildings3D'));
    fireEvent.click(screen.getByText('search:map.landParcels'));
    expect(vi.mocked(p.setIsLayerMenuOpen).mock.calls).toEqual([[false], [false]]);
    expect([p.setShowLandmarks, p.setShowMeasurement, p.setShow3DBuildings, p.setShowCadastre].map(f => vi.mocked(f).mock.calls)).toEqual([[[true]], [[true]], [[true]], [[true]]]);
    fireEvent.click(container.querySelector('button.w-14')!);
    expect(vi.mocked(p.setIsLayerMenuOpen).mock.calls.at(-1)).toEqual([false]);
    fireEvent.click(screen.getByText('search:map.options.mapButton'));
    fireEvent.click(screen.getByLabelText('search:map.resetView'));
    fireEvent.click(screen.getByTitle('search:map.centerOnLocation'));
    fireEvent.click(screen.getByTitle('search:map.drawArea'));
    fireEvent.click(screen.getByTitle('search:map.saveArea'));
    fireEvent.click(screen.getByTitle('search:map.clearArea'));
    expect([p.onResetView, p.onRecenter, p.onDrawStart, p.onSaveSearch].map(f => vi.mocked(f!).mock.calls.length)).toEqual([1, 1, 1, 1]);
    expect(vi.mocked(p.setIsMapOptionsOpen).mock.calls).toEqual([[true]]);
    expect(vi.mocked(p.onDrawComplete).mock.calls).toEqual([[null]]);
  });

  it('closing the climate panel, and hiding every control but the overlays', () => {
    const p = base({ isMapOptionsOpen: true });
    const { container, rerender } = render(<MapFilterControls {...p} />);
    fireEvent.click(screen.getByText('close-options'));
    expect(vi.mocked(p.setIsMapOptionsOpen).mock.calls).toEqual([[false]]);
    rerender(<MapFilterControls {...base({ hideControls: true, selectedClimateRisk: 'heat', show3DBuildings: true })} />);
    expect(container.innerHTML).toMatchSnapshot();
    rerender(<MapFilterControls {...base({ hideControls: true, isMobile: true, isAuthenticated: false, drawnBounds: bounds })} />);
    expect(container.querySelectorAll('button')).toHaveLength(0);
  });
});
