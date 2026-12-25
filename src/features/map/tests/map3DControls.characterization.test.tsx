/**
 * Characterization of the 3D map's control layer before its split: the
 * floor panel, its collapsed button and the 360° tour button; the column
 * of toggles; the Sun & Shadows panel on desktop and the bar docked at the
 * bottom on phones (time, period, sunrise/sunset, play, speeds, scrubber,
 * date, the shadow status notices, the sun readout); the fly and full-map
 * buttons; nothing at all while the 360° tour is open. Snapshots plus the
 * handlers each button calls.
 */
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import Map3DControls, { type Map3DControlsProps } from '@/src/features/map/presentation/components/Map3DControls';
import type { UseShadowTimelapseReturn } from '@/src/features/map/presentation/hooks/useShadowTimelapse';
import { MAP_DESTINATIONS } from '@/shared/map/mapDestination';

const timelapse = (over: Partial<UseShadowTimelapseReturn> = {}): UseShadowTimelapseReturn => ({
  currentTime: 14.5, isPlaying: false, speed: 'normal', progress: 50, timePeriod: 'afternoon',
  sunInfo: { sunrise: 5.5, sunset: 20.5, dayLength: 15 }, formattedTime: '2:30 PM',
  play: vi.fn(), pause: vi.fn(), toggle: vi.fn(), reset: vi.fn(), setSpeed: vi.fn(), seekTo: vi.fn(),
  seekToProgress: vi.fn(), goToSunrise: vi.fn(), goToNoon: vi.fn(), goToSunset: vi.fn(),
  isAtStart: false, isAtEnd: false, ...over,
});

const base = (over: Partial<Map3DControlsProps> = {}): Map3DControlsProps => ({
  is3DMode: true, showShadows: false, showFloorLabels: false, showTimelapse: false, show360Tour: false,
  showFloorIndicator: true, isEnteringBuilding: false, enableShadowTimelapse: true,
  hasFloorInfo: true, has360Tour: true, floorNumber: 3, totalFloors: 5, virtualTour360Url: 'https://tour.example/360',
  showPOI: false,
  toggle3DMode: vi.fn(), setShowShadows: vi.fn(), setShowFloorLabels: vi.fn(), setShowTimelapse: vi.fn(),
  setShowFloorIndicator: vi.fn(), setShowPOI: vi.fn(), flyToProperty: vi.fn(), handleEnterBuilding: vi.fn(),
  onNavigateToMap: vi.fn(), timelapse: timelapse(), ...over,
});

const width = (w: number) => Object.defineProperty(window, 'innerWidth', { configurable: true, value: w });
afterEach(() => width(1024));

describe('Map3DControls (characterization)', () => {
  it('renders nothing while the 360° tour is open', () => {
    const { container } = render(<Map3DControls {...base({ show360Tour: true, showTimelapse: true })} />);
    expect(container.innerHTML).toBe('');
  });

  it('apartment: the floor panel, the toggles and the bottom buttons', () => {
    const p = base({ mapDestination: MAP_DESTINATIONS.villas });
    const { container } = render(<Map3DControls {...p} />);
    expect(container.innerHTML).toMatchSnapshot();
    fireEvent.click(screen.getByText('property:floorIndicator.enter'));
    fireEvent.click(screen.getByText('property:floorIndicator.hide'));
    fireEvent.click(screen.getByText('2D'));
    fireEvent.click(screen.getByTitle('property:map3d.shadows'));
    fireEvent.click(screen.getByTitle('property:map3d.floorLabels'));
    fireEvent.click(screen.getByTitle('property:map3d.nearbyPlaces'));
    fireEvent.click(screen.getAllByTitle('property:floorIndicator.title')[0]);
    fireEvent.click(screen.getByText('property:cinematicMap.controls.play').closest('button')!);
    fireEvent.click(screen.getByLabelText('property:cinematicMap.controls.exploreVillasMap'));
    expect(p.handleEnterBuilding).toHaveBeenCalledTimes(1);
    expect(vi.mocked(p.setShowFloorIndicator).mock.calls).toEqual([[false], [false]]);
    expect(p.toggle3DMode).toHaveBeenCalledTimes(1);
    expect(p.setShowShadows).toHaveBeenCalledWith(true);
    expect(p.setShowFloorLabels).toHaveBeenCalledWith(true);
    expect(p.setShowPOI).toHaveBeenCalledWith(true);
    expect(p.flyToProperty).toHaveBeenCalledTimes(1);
    expect(p.onNavigateToMap).toHaveBeenCalledTimes(1);
  });

  it('apartment: the collapsed floors button, entering, toggles on, no POI or map buttons', () => {
    const p = base({
      showFloorIndicator: false, isEnteringBuilding: true, is3DMode: false, showShadows: true,
      showFloorLabels: true, setShowPOI: undefined, onNavigateToMap: undefined,
    });
    const { container } = render(<Map3DControls {...p} />);
    expect(container.innerHTML).toMatchSnapshot();
    fireEvent.click(container.querySelector('button.group')!);
    expect(p.setShowFloorIndicator).toHaveBeenCalledWith(true);
  });

  it('villa: the 360° tour button, idle and entering', () => {
    const p = base({ hasFloorInfo: false, floorNumber: undefined, totalFloors: undefined });
    const { container, rerender } = render(<Map3DControls {...p} />);
    expect(container.innerHTML).toMatchSnapshot();
    fireEvent.click(screen.getByText('property:virtualTour.tourButton'));
    expect(p.handleEnterBuilding).toHaveBeenCalledTimes(1);
    rerender(<Map3DControls {...p} isEnteringBuilding />);
    expect(screen.getByText('property:virtualTour.entering')).toBeTruthy();
    rerender(<Map3DControls {...p} has360Tour={false} enableShadowTimelapse={false} />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('opening Sun & Shadows tucks the floor panel away below 1024px only', () => {
    const p = base();
    render(<Map3DControls {...p} />);
    const toggle = screen.getByText('property:shadowTimelapse.title').closest('button')!;
    width(800);
    fireEvent.click(toggle);
    expect(vi.mocked(p.setShowFloorIndicator).mock.calls).toEqual([[false]]);
    width(1280);
    fireEvent.click(toggle);
    expect(vi.mocked(p.setShowFloorIndicator).mock.calls).toEqual([[false]]);
    expect(vi.mocked(p.setShowTimelapse).mock.calls).toEqual([[true], [true]]);
  });

  it('Sun & Shadows open: desktop panel and docked bar, shadows unsupported', () => {
    const tl = timelapse();
    const p = base({
      showTimelapse: true, showShadows: true, timelapse: tl, shadowDate: new Date(2024, 5, 21), setShadowDate: vi.fn(),
      sunPosition: { azimuth: 250, altitude: 32.4 }, shadowStatus: { state: 'failed', reason: 'no webgl2', buildings: 0 },
    });
    const { container } = render(<Map3DControls {...p} />);
    expect(container.innerHTML).toMatchSnapshot();
    const desktop = container.querySelector('.hidden.lg\\:block') as HTMLElement;
    const docked = container.querySelector('.lg\\:hidden.absolute') as HTMLElement;
    fireEvent.click(within(desktop).getByLabelText('property:map3d.sunrise'));
    fireEvent.click(within(desktop).getByLabelText('property:map3d.sunset'));
    fireEvent.click(within(desktop).getByText('4x'));
    fireEvent.click(desktop.querySelector('.rounded-full.bg-blue-600')!);
    fireEvent.click(desktop.querySelector('.rounded-full.bg-black\\/20')!);
    fireEvent.click(within(docked).getByLabelText('property:map3d.sunrise'));
    fireEvent.click(within(docked).getByLabelText('search:map.playAnimation'));
    fireEvent.click(within(docked).getByTitle('property:shadowTimelapse.speed'));
    fireEvent.click(within(docked).getByLabelText('common:close'));
    fireEvent.click(screen.getByText('property:shadowTimelapse.title').closest('button')!);
    expect(vi.mocked(tl.goToSunrise)).toHaveBeenCalledTimes(2);
    expect(vi.mocked(tl.goToSunset)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(tl.toggle)).toHaveBeenCalledTimes(2);
    expect(vi.mocked(tl.setSpeed).mock.calls).toEqual([['ultra'], ['fast']]);
    expect(vi.mocked(p.setShowTimelapse).mock.calls).toEqual([[false], [false], [false]]);
    expect(screen.getAllByTitle('no webgl2')).toHaveLength(2);
  });

  it('Sun & Shadows open: playing, no buildings, sun below the horizon, no date', () => {
    const tl = timelapse({ isPlaying: true, speed: 'ultra', timePeriod: 'night', formattedTime: '11:00 PM' });
    const p = base({
      showTimelapse: true, showShadows: true, timelapse: tl, hasFloorInfo: false,
      sunPosition: { azimuth: 10, altitude: -5 }, shadowStatus: { state: 'ready', buildings: 0 },
    });
    const { container } = render(<Map3DControls {...p} />);
    expect(container.innerHTML).toMatchSnapshot();
    fireEvent.click(screen.getByTitle('property:shadowTimelapse.speed'));
    expect(vi.mocked(tl.setSpeed)).toHaveBeenCalledWith('slow');
    expect(screen.getAllByText('property:shadowTimelapse.noBuildings')).toHaveLength(2);
  });
});
