import { describe, expect, it } from 'vitest';
import { browserAnimatedStep } from './browserAnimatedStep';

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
