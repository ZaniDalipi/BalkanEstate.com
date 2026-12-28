import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('react-i18next', async () => (await import('../../components/public/explorer/__tests__/i18nMock')).default);
vi.mock('../../components/public/explorer/orbit/viewSources', () => ({
  preloadViewPicture: () => Promise.resolve(),
  viewPictureSources: (url: string) => ({ src: url }),
}));
// The day doesn't pass by itself here: the test holds the time.
vi.mock('framer-motion', async (orig) => ({ ...(await orig<typeof import('framer-motion')>()), useReducedMotion: () => true }));

import { LightLayers, TimeOfDaySlider, useTimeOfDay } from '..';
import type { LitView } from '../domain/timeOfDay';

const VIEW: LitView = { imageUrl: 'day.jpg', lights: [{ light: 'dusk', imageUrl: 'dusk.jpg' }, { light: 'night', imageUrl: 'night.jpg' }] };
const Stage: React.FC<{ view: LitView }> = ({ view }) => {
  const day = useTimeOfDay(view);
  return (
    <>
      <LightLayers {...day} />
      <TimeOfDaySlider day={day} />
    </>
  );
};
const show = async (view: LitView) => {
  render(<Stage view={view} />);
  await act(async () => undefined);
};
const slider = () => screen.getByRole('slider', { name: 'Time of day' });
const nextFrame = () => act(() => new Promise((r) => setTimeout(r, 40)));

describe('time of day on the stage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('is not there for a view with one picture', async () => {
    await show({ imageUrl: 'day.jpg' });
    expect(screen.queryByTestId('time-of-day')).toBeNull();
    expect(screen.queryByTestId('light-day')).toBeNull();
  });

  it('starts in daylight and turns the lights on as the slider moves', async () => {
    await show(VIEW);
    fireEvent.load(screen.getByTestId('light-dusk'));
    fireEvent.load(screen.getByTestId('light-night'));
    expect(screen.getByRole('button', { name: 'Let the day pass' })).toBeEnabled();
    expect(slider()).toHaveAttribute('aria-valuetext', 'Daylight');
    expect(screen.getByTestId('light-night')).toHaveStyle({ opacity: 0 });
    fireEvent.change(slider(), { target: { value: '3' } });
    await nextFrame();
    expect(slider()).toHaveAttribute('aria-valuetext', 'Night');
    expect(screen.getByTestId('light-night')).toHaveStyle({ opacity: 1 });
  });

  it('goes from picture to picture with the arrow keys', async () => {
    await show(VIEW);
    fireEvent.keyDown(slider(), { key: 'ArrowRight' });
    expect(slider()).toHaveAttribute('aria-valuetext', 'Blue hour');
    fireEvent.keyDown(slider(), { key: 'ArrowRight' });
    expect(slider()).toHaveAttribute('aria-valuetext', 'Night');
    fireEvent.keyDown(slider(), { key: 'ArrowLeft' });
    expect(slider()).toHaveAttribute('aria-valuetext', 'Blue hour');
  });

  it('goes on without a picture that can’t be loaded, and goes away when none is left', async () => {
    await show(VIEW);
    fireEvent.error(screen.getByTestId('light-night'));
    expect(slider()).toHaveAttribute('max', '2');
    fireEvent.error(screen.getByTestId('light-dusk'));
    expect(screen.queryByTestId('time-of-day')).toBeNull();
  });
});
