import React, { useRef } from 'react';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render } from '@testing-library/react';
import { useScrollStackTimeline } from './useScrollStackTimeline';

const Stack = ({ onMode }: { onMode: (css: boolean) => void }) => {
  const ref = useRef<HTMLDivElement>(null);
  const css = useScrollStackTimeline(ref, 0.5);
  onMode(css);
  return (
    <div ref={ref} data-testid="list">
      <div data-testid="slot" />
      <div data-testid="slot" />
    </div>
  );
};

const stubSupports = (value: boolean) => vi.stubGlobal('CSS', { supports: () => value });

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('useScrollStackTimeline', () => {
  it('keeps the JS animation where scroll-driven animations are missing', () => {
    stubSupports(false);
    let mode: boolean | undefined;
    const { getAllByTestId } = render(<Stack onMode={(m) => { mode = m; }} />);
    expect(mode).toBe(false);
    expect(getAllByTestId('slot')[0].style.getPropertyValue('--stack-start')).toBe('');
  });

  it('writes each slot its range in flow order where they are supported', () => {
    stubSupports(true);
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(800);
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 1000 });
    let mode: boolean | undefined;
    const { getAllByTestId } = render(<Stack onMode={(m) => { mode = m; }} />);
    expect(mode).toBe(true);
    const [a, b] = getAllByTestId('slot');
    expect([a.style.getPropertyValue('--stack-start'), a.style.getPropertyValue('--stack-end')]).toEqual(['500px', '1300px']);
    expect([b.style.getPropertyValue('--stack-start'), b.style.getPropertyValue('--stack-end')]).toEqual(['1300px', '2100px']);
  });
});
