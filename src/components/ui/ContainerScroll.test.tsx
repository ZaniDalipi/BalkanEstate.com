import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ContainerScroll } from './ContainerScroll';

describe('ContainerScroll', () => {
  it('shows its content on an iPad screen, with the status bar above it', () => {
    const { container } = render(<ContainerScroll titleComponent={<h2>Title</h2>}><p>App screen</p></ContainerScroll>);
    expect(screen.getByText('App screen')).toBeTruthy();
    expect(screen.getByText('9:41')).toBeTruthy();
    // the screen is solid white: nothing behind the tablet shows through
    expect(container.querySelector('.bg-white')?.contains(screen.getByText('App screen'))).toBe(true);
  });
});
