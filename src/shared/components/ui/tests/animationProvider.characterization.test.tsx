/**
 * Characterization of the app-wide animation provider before the split of
 * ui/Animations: it injects the global animation CSS (snapshot) once,
 * renders its children, and its context follows the reduced-motion
 * preference, listening for changes until unmounted.
 */
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, render } from '@testing-library/react';
import { AnimationProvider, useAnimationContext } from '@/src/shared/components/ui/Animations';

const media = (matches: boolean) => {
  let handler: ((e: { matches: boolean }) => void) | null = null;
  const mql = {
    matches,
    addEventListener: vi.fn((_: string, h: (e: { matches: boolean }) => void) => { handler = h; }),
    removeEventListener: vi.fn(),
  };
  vi.stubGlobal('matchMedia', vi.fn(() => mql));
  return { mql, fire: (m: boolean) => act(() => handler!({ matches: m })) };
};

let seen: ReturnType<typeof useAnimationContext>[] = [];
const Probe = () => { const c = useAnimationContext(); seen.push(c); return <p>{`${c.reducedMotion}/${c.animationsEnabled}`}</p>; };

afterEach(() => { vi.unstubAllGlobals(); seen = []; });

describe('AnimationProvider (characterization)', () => {
  it('injects the global animation CSS once and renders its children', () => {
    media(false);
    const { container } = render(<AnimationProvider><p>child</p></AnimationProvider>);
    expect(container.querySelectorAll('style')).toHaveLength(1);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('follows the reduced-motion preference and stops listening when unmounted', () => {
    const { mql, fire } = media(true);
    const { container, unmount } = render(<AnimationProvider><Probe /></AnimationProvider>);
    expect(window.matchMedia).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)');
    expect(container.querySelector('p')!.textContent).toBe('true/true');
    fire(false);
    expect(container.querySelector('p')!.textContent).toBe('false/true');
    act(() => seen.at(-1)!.setAnimationsEnabled(false));
    expect(container.querySelector('p')!.textContent).toBe('false/false');
    unmount();
    expect(mql.removeEventListener).toHaveBeenCalledWith('change', mql.addEventListener.mock.calls[0][1]);
  });

  it('gives defaults outside the provider', () => {
    const { container } = render(<Probe />);
    expect(container.textContent).toBe('false/true');
    expect(() => seen[0].setAnimationsEnabled(false)).not.toThrow();
  });
});
