/**
 * The corridor freezes while it is scrolled out of view: its 3D cards were
 * otherwise animating under the rest of the page, which Safari paid for as
 * scroll jank. The pause has to be inline on each card (see the component),
 * so that is what is checked.
 */
import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, act } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ImageStreamHero } from '@/src/features/home/presentation/components/villas/ImageStreamHero';

const images = Array.from({ length: 6 }, () => ({ src: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', alt: '' }));

let report: (visible: boolean) => void = () => {};

beforeEach(() => {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(cb: IntersectionObserverCallback) {
        report = (visible) => cb([{ isIntersecting: visible } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
      }
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() { return []; }
    },
  );
});
afterEach(() => vi.unstubAllGlobals());

const cardsOf = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLElement>('[style*="perspective"] > div > div'));

describe('ImageStreamHero off-screen pause', () => {
  it('runs on screen, pauses every card off screen, and resumes on return', () => {
    const { container } = render(<ImageStreamHero images={images} cards={3} speed={30} />);
    const cards = cardsOf(container);
    expect(cards).toHaveLength(6);
    expect(cards.every((c) => c.style.animationPlayState !== 'paused')).toBe(true);

    act(() => report(false));
    expect(cardsOf(container).every((c) => c.style.animationPlayState === 'paused')).toBe(true);

    act(() => report(true));
    expect(cardsOf(container).every((c) => c.style.animationPlayState !== 'paused')).toBe(true);
  });

  it('makes the reduced-motion and save-power pauses beat the inline animation shorthand', () => {
    const src = readFileSync(resolve(__dirname, '../features/home/presentation/components/villas/image-stream/corridorCss.ts'), 'utf8');
    expect(src).toContain('@media(prefers-reduced-motion:reduce){.${card}{animation-play-state:paused!important}}');
    expect(src).toContain('html.save-power .${card}{animation-play-state:paused!important}');
  });
});
