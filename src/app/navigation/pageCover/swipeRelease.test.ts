import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { holdSwipe, releaseSwipe } from './swipeRelease';

describe('swipe release', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { releaseSwipe(); vi.useRealTimers(); });

  it('holds the dragged page until it is released, once', () => {
    const release = vi.fn();
    holdSwipe(release);
    expect(release).not.toHaveBeenCalled();
    releaseSwipe();
    releaseSwipe();
    expect(release).toHaveBeenCalledTimes(1);
  });

  it('lets the page go by itself when the step back leads nowhere', () => {
    const release = vi.fn();
    holdSwipe(release);
    vi.advanceTimersByTime(1500);
    expect(release).toHaveBeenCalledTimes(1);
  });
});
