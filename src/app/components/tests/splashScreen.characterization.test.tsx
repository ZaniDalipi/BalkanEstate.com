/**
 * Characterization of the opening splash before its split. motion is replaced
 * by plain elements that print their animation props and report "animation
 * complete" each time their target changes, so the hello → name → brand →
 * done sequence runs as it does in a browser, with timers faked.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render } from '@testing-library/react';

vi.mock('motion/react', async () => {
  const R = await import('react');
  type P = Record<string, unknown> & { children?: React.ReactNode };
  const make = (tag: string) =>
    function Motion({ initial, animate, exit, transition, onAnimationComplete, ...rest }: P) {
      const target = JSON.stringify(animate ?? null);
      const done = R.useRef(onAnimationComplete as (() => void) | undefined);
      done.current = onAnimationComplete as (() => void) | undefined;
      R.useEffect(() => { done.current?.(); }, [target]);
      return R.createElement(tag, {
        ...rest,
        'data-initial': JSON.stringify(initial ?? null),
        'data-animate': target,
        'data-exit': JSON.stringify(exit ?? null),
        'data-transition': JSON.stringify(transition ?? null),
      });
    };
  return {
    // One component per tag, so a re-render does not remount what is inside.
    motion: new Proxy({} as Record<string, ReturnType<typeof make>>, {
      get: (cache, tag: string) => (cache[tag] ??= make(tag)),
    }),
    AnimatePresence: ({ children }: { children?: React.ReactNode }) => R.createElement(R.Fragment, null, children),
  };
});
vi.mock('@/src/app/components/apple-hello-effect', () => ({
  AppleHelloEnglishEffect: ({ onAnimationComplete, className }: { onAnimationComplete?: () => void; className?: string }) => (
    <button type="button" data-hello={className} onClick={() => onAnimationComplete?.()}>hello</button>
  ),
}));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (k: string, d?: string) => (d ? `${k}|${d}` : k) }),
}));

import SplashScreen from '@/src/app/components/SplashScreen';

const reduce = (matches: boolean) => {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches, media: query, onchange: null,
    addListener: vi.fn(), removeListener: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn(),
  }));
};

beforeEach(() => { vi.useFakeTimers(); reduce(false); });
afterEach(() => { vi.useRealTimers(); });

describe('SplashScreen (characterization)', () => {
  it('shows nothing and finishes after 400 ms for reduced motion', () => {
    reduce(true);
    const onComplete = vi.fn();
    const { container } = render(<SplashScreen onComplete={onComplete} />);
    expect(container.innerHTML).toBe('');
    act(() => { vi.advanceTimersByTime(399); });
    expect(onComplete).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(1); });
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('hello, then the brand, then done once the minimum time has passed', () => {
    const onComplete = vi.fn();
    const { container, getByText } = render(<SplashScreen onComplete={onComplete} minimumDuration={3000} />);
    expect(container.innerHTML).toMatchSnapshot('hello');
    fireEvent.click(getByText('hello'));
    expect(container.innerHTML).toMatchSnapshot('brand');
    act(() => { vi.advanceTimersByTime(2999); });
    expect(container.innerHTML).toContain('data-animate');
    expect(onComplete).not.toHaveBeenCalled();
    // The minimum time is reached, then the brand holds for 200 ms more.
    act(() => { vi.advanceTimersByTime(1); });
    act(() => { vi.advanceTimersByTime(199); });
    expect(container.innerHTML).toContain('data-animate');
    act(() => { vi.advanceTimersByTime(1); });
    expect(container.innerHTML).toBe('');
    act(() => { vi.advanceTimersByTime(149); });
    expect(onComplete).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(1); });
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('writes the name after hello, then moves to the brand 150 ms later', () => {
    const { container, getByText, queryByText } = render(<SplashScreen onComplete={() => {}} userName="Ana" />);
    fireEvent.click(getByText('hello'));
    expect(container.innerHTML).toMatchSnapshot('name');
    act(() => { vi.advanceTimersByTime(149); });
    expect(queryByText('Ana')).not.toBeNull();
    act(() => { vi.advanceTimersByTime(1); });
    expect(queryByText('Ana')).toBeNull();
    expect(container.innerHTML).toContain('Balkan');
  });

  it('waits for the script font, at most 1.2 s, before writing the name', () => {
    const load = vi.fn(() => new Promise(() => {}));
    Object.defineProperty(document, 'fonts', { value: { load }, configurable: true });
    try {
      const { getByText, queryByText } = render(<SplashScreen onComplete={() => {}} userName="Ana" />);
      expect(load).toHaveBeenCalledWith('400 48px Pacifico', 'Ana');
      fireEvent.click(getByText('hello'));
      expect(queryByText('Ana')).toBeNull();
      act(() => { vi.advanceTimersByTime(1200); });
      expect(queryByText('Ana')).not.toBeNull();
    } finally {
      delete (document as unknown as { fonts?: unknown }).fonts;
    }
  });
});
