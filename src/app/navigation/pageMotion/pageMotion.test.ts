import { describe, expect, it } from 'vitest';
import { browserAnimatedStep, choosePageMotion } from './pageMotion';
import { flightStart, isOnScreen, matchPhoto } from './flightGeometry';

describe('choosePageMotion', () => {
  const base = { animatedByBrowser: false, photoInFlight: false };

  it('moves the way the user is going', () => {
    expect(choosePageMotion({ ...base, direction: 'forward' })).toBe('forward');
    expect(choosePageMotion({ ...base, direction: 'back' })).toBe('back');
    expect(choosePageMotion({ ...base, direction: 'up' })).toBe('up');
    expect(choosePageMotion({ ...base, direction: 'morph' })).toBe('fade');
  });

  it('stays still under a photo flying in, but never on the way back', () => {
    expect(choosePageMotion({ ...base, photoInFlight: true, direction: 'up' })).toBe('photo');
    expect(choosePageMotion({ ...base, photoInFlight: true, direction: 'back' })).toBe('back');
  });

  it('plays nothing after the browser has slid the pages itself', () => {
    expect(choosePageMotion({ ...base, direction: 'back', animatedByBrowser: true })).toBe('none');
  });
});

describe('browserAnimatedStep', () => {
  it('believes a browser that says so', () => {
    expect(browserAnimatedStep({ hasUAVisualTransition: true, askedByApp: false, isIOS: false })).toBe(true);
    expect(browserAnimatedStep({ hasUAVisualTransition: false, askedByApp: false, isIOS: true })).toBe(false);
  });

  it('on an older iPhone, takes a step the app did not ask for as the edge swipe', () => {
    expect(browserAnimatedStep({ hasUAVisualTransition: undefined, askedByApp: false, isIOS: true })).toBe(true);
    expect(browserAnimatedStep({ hasUAVisualTransition: undefined, askedByApp: true, isIOS: true })).toBe(false);
    expect(browserAnimatedStep({ hasUAVisualTransition: undefined, askedByApp: false, isIOS: false })).toBe(false);
  });
});

describe('flight geometry', () => {
  const gallery = { left: 0, top: 60, width: 400, height: 300 };

  it('starts exactly on a card of the same shape, clipping nothing', () => {
    expect(flightStart({ left: 100, top: 360, width: 200, height: 150 }, gallery, 12)).toEqual({
      transform: 'translate3d(0px, 225px, 0) scale(0.5)',
      clipPath: 'inset(0px 0px round 24px)',
    });
  });

  it('clips a photo of another shape instead of squashing it', () => {
    const start = flightStart({ left: 0, top: 60, width: 200, height: 300 }, gallery, 0);
    expect(start.transform).toBe('translate3d(-100px, 0px, 0) scale(1)');
    expect(start.clipPath).toBe('inset(0px 100px round 0px)');
  });

  it('lands on the photo the gallery shows, zoom included', () => {
    expect(matchPhoto(gallery, { left: 0, top: 39, width: 456, height: 342 })).toBe('translate3d(28px, 0px, 0) scale(1.14)');
    expect(matchPhoto(gallery, { left: 0, top: 0, width: 0, height: 0 })).toBe('none');
  });

  it('knows a box that is scrolled out of sight', () => {
    const screen = { width: 390, height: 800 };
    expect(isOnScreen({ left: 0, top: 700, width: 100, height: 200 }, screen)).toBe(true);
    expect(isOnScreen({ left: 0, top: -200, width: 100, height: 200 }, screen)).toBe(false);
  });
});
