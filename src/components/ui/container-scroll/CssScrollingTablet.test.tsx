import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CssScrollingTablet, supportsScrollTimeline } from './CssScrollingTablet';

afterEach(() => vi.unstubAllGlobals());

describe('supportsScrollTimeline', () => {
  it('follows what the browser says about scroll-linked animations', () => {
    vi.stubGlobal('CSS', { supports: () => true });
    expect(supportsScrollTimeline()).toBe(true);
    vi.stubGlobal('CSS', { supports: () => false });
    expect(supportsScrollTimeline()).toBe(false);
  });
});

describe('CssScrollingTablet', () => {
  it('hands the tilt and the title rise to the scroll timeline', () => {
    const { container } = render(<CssScrollingTablet titleComponent={<h2>Title</h2>}><p>App screen</p></CssScrollingTablet>);
    expect(container.querySelector('.tablet-stage')).not.toBeNull();
    expect(container.querySelector('.tablet-scroll-rise')?.textContent).toBe('Title');
    expect(container.querySelector('.tablet-scroll-tilt')?.contains(screen.getByText('App screen'))).toBe(true);
  });
});
