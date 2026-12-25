/**
 * Characterization of the footer's animated skyline before its split. The
 * stars are placed at random, so Math.random is replaced by a fixed
 * sequence; the markup and its styles are pinned, with the animation paused
 * while the skyline is off screen.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';

const view = vi.hoisted(() => ({ offscreen: false }));
vi.mock('@/src/shared/hooks/usePauseWhenOffscreen', () => ({
  usePauseWhenOffscreen: () => ({ ref: { current: null }, offscreen: view.offscreen }),
}));

import FooterCityscape from '@/src/shared/components/layout/FooterCityscape';

beforeEach(() => {
  let n = 0;
  vi.spyOn(Math, 'random').mockImplementation(() => ((n++ * 37) % 100) / 100);
});
afterEach(() => { vi.restoreAllMocks(); view.offscreen = false; });

describe('FooterCityscape (characterization)', () => {
  it('draws the sky, stars, flags, landmarks, walkers, ground and styles', () => {
    const { container } = render(<FooterCityscape />);
    expect(container.innerHTML).toMatchSnapshot();
    expect(container.querySelectorAll('.animate-twinkle')).toHaveLength(30);
  });

  it('marks itself paused while off screen', () => {
    view.offscreen = true;
    const { container } = render(<FooterCityscape />);
    expect((container.firstChild as HTMLElement).className).toMatchSnapshot();
  });
});
