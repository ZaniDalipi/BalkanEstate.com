import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ContainerScroll } from '../presentation/components/effects/ContainerScroll';

describe('ContainerScroll', () => {
  it('shows the title and its content inside the dark tablet frame', () => {
    const { container } = render(<ContainerScroll titleComponent={<h2>Title</h2>}><p>App screen</p></ContainerScroll>);
    expect(screen.getByText('Title')).toBeTruthy();
    const frame = container.querySelector('.bg-\\[\\#222222\\]');
    expect(frame?.contains(screen.getByText('App screen'))).toBe(true);
  });
});

describe('ContainerScroll on a phone', () => {
  it('keeps the scroll-linked stage and a fixed-height tablet, like a desktop', () => {
    const original = window.matchMedia;
    window.matchMedia = ((query: string) => ({ matches: true, media: query, addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof window.matchMedia;
    try {
      const { container } = render(<ContainerScroll titleComponent={<h2>Title</h2>}><p>App screen</p></ContainerScroll>);
      expect(screen.getByText('App screen')).toBeTruthy();
      expect(container.querySelector('.md\\:h-\\[80rem\\]')).not.toBeNull();
      expect(container.querySelector('.h-\\[30rem\\]')).not.toBeNull();
    } finally {
      window.matchMedia = original;
    }
  });
});
