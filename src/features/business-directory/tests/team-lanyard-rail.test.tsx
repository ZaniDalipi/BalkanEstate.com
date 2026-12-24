import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { TeamLanyardRail, type LanyardMember } from '../presentation/components/lanyard/team-lanyard-rail';

const members: LanyardMember[] = [
  { id: 'a', name: 'Ana', role: 'Cleaner', image: '' },
  { id: 'b', name: 'Ben', role: 'Painter', image: '' },
];

// jsdom lays nothing out: give the stage a width so the rail measures itself and autoplay can start
const clientWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth');
beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => 900 });
  if (!('ResizeObserver' in window)) {
    (window as unknown as { ResizeObserver: unknown }).ResizeObserver = class { observe() {} disconnect() {} unobserve() {} };
  }
});
afterAll(() => { if (clientWidth) Object.defineProperty(HTMLElement.prototype, 'clientWidth', clientWidth); });
afterEach(() => { vi.useRealTimers(); });

const flippedBadges = () => screen.getAllByRole('button', { pressed: true });

describe('TeamLanyardRail', () => {
  it('flips the first badge on its own while playing', () => {
    vi.useFakeTimers();
    render(<TeamLanyardRail items={members} autoplay />);
    act(() => { vi.advanceTimersByTime(2000); });
    expect(flippedBadges().map((b) => b.getAttribute('aria-label'))).toEqual(['Ana, Cleaner']);
  });

  it('keeps still while paused and picks up again once it is shown', () => {
    vi.useFakeTimers();
    const { rerender } = render(<TeamLanyardRail items={members} autoplay paused />);
    act(() => { vi.advanceTimersByTime(10000); });
    expect(screen.queryAllByRole('button', { pressed: true })).toHaveLength(0);

    rerender(<TeamLanyardRail items={members} autoplay paused={false} />);
    act(() => { vi.advanceTimersByTime(2000); });
    expect(flippedBadges()).toHaveLength(1);
  });

  it('blurs the shadow on the layer that moves, not on a wrapper redrawn every frame', () => {
    const { container } = render(<TeamLanyardRail items={members} />);
    const shadow = container.querySelector<HTMLElement>('[data-shadow]');
    expect(shadow?.style.filter).toMatch(/^blur\(/);
    expect(shadow?.parentElement?.style.filter).toBe('');
  });
});
