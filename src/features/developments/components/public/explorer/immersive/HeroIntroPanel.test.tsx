import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { HeroIntroPanel } from './HeroIntroPanel';
import { useOverlayPrefs } from '../overlayPrefsStore';

vi.mock('react-i18next', async () => (await import('../__tests__/i18nMock')).default);
// No fades in the test: what is hidden is gone at once.
vi.mock('framer-motion', async (orig) => ({ ...(await orig<typeof import('framer-motion')>()), useReducedMotion: () => true }));

const draw = (stepAside = false) =>
  render(
    <HeroIntroPanel
      intro={<h1>Find your home in test resort</h1>}
      chips={<button type="button">villa 1</button>}
      legend={<button type="button">Available 3</button>}
      stepAside={stepAside}
    />
  );

describe('HeroIntroPanel', () => {
  beforeEach(() => useOverlayPrefs.setState({ showIntro: true }));

  it('lets the buyer hide the headline and villa chips, and bring them back', async () => {
    draw();
    fireEvent.click(screen.getByRole('button', { name: 'Hide text' }));
    expect(await screen.findByRole('button', { name: 'Show project info' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Find your home in test resort' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'villa 1' })).not.toBeInTheDocument();
    expect(useOverlayPrefs.getState().showIntro).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: 'Show project info' }));
    expect(await screen.findByRole('heading', { name: 'Find your home in test resort' })).toBeInTheDocument();
    expect(useOverlayPrefs.getState().showIntro).toBe(true);
  });

  it('remembers a hidden headline on the next visit', () => {
    useOverlayPrefs.setState({ showIntro: false });
    draw();
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Show project info' })).toBeInTheDocument();
  });

  it('steps aside while the buyer is zoomed in, without changing their choice', () => {
    draw(true);
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Show project info' })).not.toBeInTheDocument();
    expect(useOverlayPrefs.getState().showIntro).toBe(true);
  });

  it('never takes clicks with the text itself, so the homes behind it stay selectable', () => {
    draw();
    const heading = screen.getByRole('heading');
    expect(heading.parentElement?.className).toMatch(/pointer-events-none/);
  });

  it('keeps the availability legend under the headline in one column, also when the headline is hidden or steps aside', () => {
    const { unmount } = draw();
    const column = screen.getByTestId('hero-column');
    expect(column).toContainElement(screen.getByRole('heading'));
    expect(column).toContainElement(screen.getByRole('button', { name: 'Available 3' }));
    fireEvent.click(screen.getByRole('button', { name: 'Hide text' }));
    expect(screen.getByRole('button', { name: 'Available 3' })).toBeInTheDocument();
    unmount();
    draw(true);
    expect(screen.getByRole('button', { name: 'Available 3' })).toBeInTheDocument();
  });
});
