import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render } from '@testing-library/react';
import { useRef } from 'react';

type Options = { scroller?: Element; onUpdate: (self: { progress: number }) => void };
const created = vi.hoisted(() => [] as { options: Options; refresh: ReturnType<typeof vi.fn>; kill: ReturnType<typeof vi.fn> }[]);
vi.mock('gsap/ScrollTrigger', () => ({
  ScrollTrigger: {
    create: (options: Options) => {
      const t = { options, refresh: vi.fn(), kill: vi.fn() };
      created.push(t);
      return t;
    },
  },
}));
const set = vi.hoisted(() => vi.fn());
vi.mock('gsap', () => ({ gsap: { registerPlugin: vi.fn(), set } }));

let resized: (() => void) | null = null;
class FakeResizeObserver { constructor(cb: () => void) { resized = cb; } observe() {} disconnect() {} unobserve() {} }

import { useStackShrink } from '../presentation/components/effects/useStackShrink';

const Card = ({ index, total }: { index: number; total: number }) => {
  const slot = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  useStackShrink(slot, card, index, total);
  return <div ref={slot}><div ref={card} data-testid="card" /></div>;
};

// a <main> that scrolls, as in the app
const scrollingMain = () => {
  const main = document.createElement('main');
  main.style.overflowY = 'auto';
  Object.defineProperty(main, 'scrollHeight', { value: 3000 });
  Object.defineProperty(main, 'clientHeight', { value: 800 });
  document.body.appendChild(main);
  return main;
};

describe('useStackShrink', () => {
  beforeEach(() => {
    created.length = 0;
    set.mockClear();
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => { cb(0); return 1; });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    document.documentElement.classList.remove('is-webkit');
    document.body.innerHTML = '';
  });

  it('follows the element that really scrolls, not the window', () => {
    const main = scrollingMain();
    render(<Card index={0} total={3} />, { container: main.appendChild(document.createElement('div')) });
    expect(created).toHaveLength(1);
    expect(created[0].options.scroller).toBe(main);
  });

  it('shrinks the card as the next one covers it, down to its place in the pile', () => {
    const main = scrollingMain();
    const { getByTestId } = render(<Card index={0} total={3} />, { container: main.appendChild(document.createElement('div')) });
    created[0].options.onUpdate({ progress: 0.5 });
    expect(set).toHaveBeenLastCalledWith(getByTestId('card'), { scale: 1 - 0.04 });
    created[0].options.onUpdate({ progress: 1 });
    expect(set).toHaveBeenLastCalledWith(getByTestId('card'), { scale: 1 - 0.08 });
  });

  it('measures again when the content above loads in and moves the stack', () => {
    const main = scrollingMain();
    render(<Card index={0} total={3} />, { container: main.appendChild(document.createElement('div')) });
    resized?.();
    expect(created[0].refresh).toHaveBeenCalledTimes(1);
  });

  it('leaves the last card alone, since nothing covers it', () => {
    render(<Card index={2} total={3} />);
    expect(created).toHaveLength(0);
  });

  it('stays off on Safari', () => {
    document.documentElement.classList.add('is-webkit');
    render(<Card index={0} total={3} />);
    expect(created).toHaveLength(0);
  });
});
