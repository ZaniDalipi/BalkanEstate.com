import { describe, it, expect } from 'vitest';
import { swipeAngle, swipeKind, twistCamera, wheelMove } from './trackpad';

describe('swipeKind', () => {
  it('turns on a clearly sideways swipe and leaves the rest to zoom', () => {
    expect(swipeKind({ dx: 20, dy: 3 }, false)).toBe('turn');
    expect(swipeKind({ dx: 3, dy: -20 }, false)).toBe('zoom');
    expect(swipeKind({ dx: 20, dy: 18 }, false)).toBe('zoom');
  });

  it('waits until the direction shows', () => {
    expect(swipeKind({ dx: 2, dy: 0 }, false)).toBeNull();
  });

  it('turns and tilts with Shift', () => {
    expect(swipeKind({ dx: 0, dy: 20 }, true)).toBe('angle');
  });
});

describe('moving the camera', () => {
  it('goes all the way round and tilts only within the limits', () => {
    expect(swipeAngle({ heading: 10, tilt: 0 }, { dx: 100, dy: 50 }, 'turn')).toEqual({ heading: 340, tilt: 0 });
    expect(swipeAngle({ heading: 0, tilt: 60 }, { dx: 0, dy: 100 }, 'angle')).toEqual({ heading: 0, tilt: 67.5 });
  });

  it('follows a twist and a pinch from where they began', () => {
    expect(twistCamera({ heading: 0, zoom: 15 }, { rotation: 90, scale: 2 })).toEqual({ heading: 270, zoom: 16 });
    expect(twistCamera({ heading: 0, zoom: 15 }, { rotation: 0, scale: 0 }).zoom).toBe(15);
  });

  it('reads wheels that count in lines', () => {
    expect(wheelMove({ deltaX: 1, deltaY: 2, deltaMode: 1 })).toEqual({ dx: 16, dy: 32 });
  });
});
