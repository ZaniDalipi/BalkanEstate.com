/**
 * Characterization of the sun position control before its split: nothing
 * while disabled; the desktop card collapsed and expanded and the phone
 * card collapsed and expanded (snapshots); the hour sent to the map on
 * each change; the slider, the sunrise/noon/sunset buttons, play (one hour
 * every 4 s, wrapping at midnight, stopped by any manual choice or by
 * disabling); the seasons (sent up, moving sunrise and sunset); the
 * window tip by hour. Time is fixed with fake timers.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import SunPositionControl from '@/src/features/map/presentation/components/SunPositionControl';
import type { Season } from '@/src/features/map/presentation/components/SunArcAnimation';

type Props = React.ComponentProps<typeof SunPositionControl>;
const setup = (over: Partial<Omit<Props, 'onDateTimeChange' | 'onSeasonChange'>> = {}) => {
  const props = { onDateTimeChange: vi.fn<(d: Date) => void>(), onSeasonChange: vi.fn<(s: Season) => void>(), isNightMode: false, enabled: true, ...over };
  return { props, ...render(<SunPositionControl {...props} />) };
};
const hours = (f: Mock<(d: Date) => void>) => f.mock.calls.map(c => (c[0] as Date).getHours());
const toggle = (container: HTMLElement) => fireEvent.click(container.querySelector('button')!);
const slider = (container: HTMLElement) => container.querySelector('input[type="range"]') as HTMLInputElement;

beforeEach(() => { vi.useFakeTimers({ now: new Date(2024, 5, 21, 9, 30) }); });
afterEach(() => { vi.useRealTimers(); });

describe('SunPositionControl (characterization)', () => {
  it('renders nothing while disabled, but still reports the season', () => {
    const { container, props } = setup({ enabled: false });
    expect(container.innerHTML).toBe('');
    expect(props.onDateTimeChange).not.toHaveBeenCalled();
    expect(props.onSeasonChange).toHaveBeenCalledWith('current');
  });

  it('desktop: collapsed and expanded, at noon, in day and night styles', () => {
    const { container, props, rerender } = setup();
    expect(container.innerHTML).toMatchSnapshot();
    expect(hours(props.onDateTimeChange)).toEqual([12]);
    expect((props.onDateTimeChange.mock.calls[0][0] as Date).toDateString()).toBe(new Date(2024, 5, 21).toDateString());
    toggle(container);
    expect(container.innerHTML).toMatchSnapshot();
    rerender(<SunPositionControl {...props} isNightMode />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('desktop: the slider, quick times and tips move the hour and stop playing', () => {
    const { container, props } = setup();
    toggle(container);
    fireEvent.change(slider(container), { target: { value: '8' } });
    expect(screen.getByText('search:map.eastWindows')).toBeTruthy();
    expect(container.querySelector('button')!.textContent).toContain('8:00 AM');
    fireEvent.change(slider(container), { target: { value: '15' } });
    expect(screen.getByText('search:map.southWindows')).toBeTruthy();
    fireEvent.change(slider(container), { target: { value: '20' } });
    expect(screen.getByText('search:map.westWindows')).toBeTruthy();
    const quick = [...container.querySelectorAll('.flex.items-center.gap-1')[0].querySelectorAll('button')];
    fireEvent.click(quick[0]);
    const sunriseHour = slider(container).value;
    fireEvent.click(quick[2]);
    const sunsetHour = slider(container).value;
    fireEvent.click(quick[1]);
    expect([sunriseHour, sunsetHour, slider(container).value]).toEqual(['4', '20', '12']);
    expect(quick[0].getAttribute('title')).toMatch(/^search:map.sunrise - \d+:\d\d AM$/);
    expect(hours(props.onDateTimeChange)).toEqual([12, 8, 15, 20, 4, 20, 12]);
  });

  it('desktop: play steps one hour every 4 s and wraps; a manual choice or disabling stops it', () => {
    const { container, props, rerender } = setup();
    toggle(container);
    const play = () => fireEvent.click(screen.getByTitle(/search:map.(play|pause)Animation/));
    fireEvent.change(slider(container), { target: { value: '22' } });
    play();
    expect(screen.getByTitle('search:map.pauseAnimation')).toBeTruthy();
    act(() => { vi.advanceTimersByTime(3999); });
    expect(slider(container).value).toBe('22');
    act(() => { vi.advanceTimersByTime(1); });
    act(() => { vi.advanceTimersByTime(4000); });
    expect(slider(container).value).toBe('0');
    fireEvent.change(slider(container), { target: { value: '10' } });
    act(() => { vi.advanceTimersByTime(8000); });
    expect(slider(container).value).toBe('10');
    play();
    play();
    act(() => { vi.advanceTimersByTime(8000); });
    expect(slider(container).value).toBe('10');
    play();
    rerender(<SunPositionControl {...props} enabled={false} />);
    act(() => { vi.advanceTimersByTime(8000); });
    expect(hours(props.onDateTimeChange)).toEqual([12, 22, 23, 0, 10]);
  });

  it('desktop: the seasons are reported and move sunrise and sunset', () => {
    const { container, props } = setup();
    toggle(container);
    const times = () => container.querySelector('.justify-between.text-\\[10px\\]')!.textContent;
    const now = times();
    fireEvent.click(screen.getByTitle('search:map.seasons.winter'));
    const winter = times();
    fireEvent.click(screen.getByTitle('search:map.seasons.summer'));
    expect(winter).not.toBe(now);
    expect([now, winter, times()]).toMatchSnapshot();
    expect(props.onSeasonChange.mock.calls.map(c => c[0])).toEqual(['current', 'winter', 'summer']);
  });

  it('phone: collapsed and expanded, and its buttons', () => {
    const { container, props } = setup({ compact: true });
    expect(container.innerHTML).toMatchSnapshot();
    toggle(container);
    expect(container.innerHTML).toMatchSnapshot();
    const buttons = [...container.querySelectorAll('.mt-3 button')];
    fireEvent.click(buttons[0]);
    fireEvent.click(buttons[2]);
    fireEvent.click(buttons[1]);
    fireEvent.click(buttons[3]);
    expect(buttons[3].textContent).toBe('⏸️');
    act(() => { vi.advanceTimersByTime(4000); });
    fireEvent.click(buttons[7]);
    fireEvent.change(slider(container), { target: { value: '18' } });
    expect(hours(props.onDateTimeChange)).toEqual([12, 4, 20, 12, 13, 18]);
    expect(props.onSeasonChange.mock.calls.map(c => c[0])).toEqual(['current', 'winter']);
    expect(container.querySelector('button')!.textContent).toContain('6:00 PM');
  });
});
