import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ContainerScroll } from './ContainerScroll';

describe('ContainerScroll', () => {
  it('shows the title and its content inside the dark tablet frame', () => {
    const { container } = render(<ContainerScroll titleComponent={<h2>Title</h2>}><p>App screen</p></ContainerScroll>);
    expect(screen.getByText('Title')).toBeTruthy();
    const frame = container.querySelector('.bg-\\[\\#222222\\]');
    expect(frame?.contains(screen.getByText('App screen'))).toBe(true);
  });
});
