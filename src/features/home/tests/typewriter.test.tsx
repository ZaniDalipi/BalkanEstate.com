import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { Typewriter } from '../presentation/components/effects/typewriter';

describe('Typewriter cursor', () => {
  it('blinks with the CSS visibility animation, not an opacity fade', () => {
    // An opacity fade made iOS Safari redraw the heading at a new sub-pixel
    // offset on every blink, so the lines around it wobbled.
    const { container } = render(<Typewriter words={['Home', 'Dream Home']} />);
    const cursor = container.querySelector('.typewriter-cursor') as HTMLElement;
    expect(cursor).not.toBeNull();
    expect(cursor.textContent).toBe('|');
    expect(cursor.style.opacity).toBe('');
    expect(cursor.className).not.toMatch(/transition/);
  });

  it('renders no cursor when turned off', () => {
    const { container } = render(<Typewriter words={['Home']} cursor={false} />);
    expect(container.querySelector('.typewriter-cursor')).toBeNull();
  });
});
