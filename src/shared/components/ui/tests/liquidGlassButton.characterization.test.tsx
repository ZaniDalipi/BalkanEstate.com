/**
 * Characterization of the shared Button (liquid-glass-button) before the
 * file is trimmed: each variant and size's classes, the glass variant's
 * layered markup and styles, asChild rendering the child, the forwarded
 * ref and props, and the global glass filter's SVG.
 */
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Button, LiquidGlassFilter } from '@/src/shared/components/ui/liquid-glass-button';

describe('Button (characterization)', () => {
  it('each variant and size', () => {
    const variants = ['default', 'destructive', 'cool', 'outline', 'secondary', 'ghost', 'link', 'accent'] as const;
    const sizes = ['default', 'sm', 'lg', 'xl', 'icon'] as const;
    expect(variants.map(v => render(<Button variant={v}>x</Button>).container.innerHTML)).toMatchSnapshot();
    expect(sizes.map(s => render(<Button size={s} className="extra px-1">x</Button>).container.innerHTML)).toMatchSnapshot();
  });

  it('the glass variant: its layers and styles', () => {
    expect(render(<Button variant="glass" size="icon" className="rounded-xl">Close</Button>).container.innerHTML).toMatchSnapshot();
  });

  it('asChild renders the child; the ref and props are forwarded', () => {
    const ref = React.createRef<HTMLButtonElement>();
    const onClick = vi.fn();
    render(<Button ref={ref} type="submit" aria-label="Send" onClick={onClick} disabled={false}>Send</Button>);
    fireEvent.click(screen.getByLabelText('Send'));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(ref.current?.tagName).toBe('BUTTON');
    expect(ref.current?.getAttribute('type')).toBe('submit');
    const link = render(<Button asChild variant="link"><a href="/x">Go</a></Button>).container.innerHTML;
    expect(link).toMatchSnapshot();
  });

  it('the global glass filter', () => {
    expect(render(<LiquidGlassFilter />).container.innerHTML).toMatchSnapshot();
  });
});
