import { describe, expect, it, vi } from 'vitest';
import { PHONE_LANDSCAPE_QUERY, isPhoneScreen, lockPortrait } from './portraitLock';

describe('isPhoneScreen', () => {
  it.each([
    [390, 844, true],
    [932, 430, true],
    [820, 1180, false],
    [1440, 900, false],
  ])('%i×%i → %s', (width, height, expected) => {
    expect(isPhoneScreen({ width, height })).toBe(expected);
  });
});

describe('PHONE_LANDSCAPE_QUERY', () => {
  it('needs a sideways, short, touch viewport', () => {
    expect(PHONE_LANDSCAPE_QUERY).toContain('(orientation: landscape)');
    expect(PHONE_LANDSCAPE_QUERY).toContain('(min-width: 568px)');
    expect(PHONE_LANDSCAPE_QUERY).toContain('(pointer: coarse)');
  });
});

describe('lockPortrait', () => {
  it('locks when the browser allows it', async () => {
    const lock = vi.fn().mockResolvedValue(undefined);
    await expect(lockPortrait({ lock } as unknown as ScreenOrientation)).resolves.toBe(true);
    expect(lock).toHaveBeenCalledWith('portrait');
  });

  it('reports false when the browser refuses', async () => {
    const lock = vi.fn().mockRejectedValue(new Error('NotSupportedError'));
    await expect(lockPortrait({ lock } as unknown as ScreenOrientation)).resolves.toBe(false);
  });

  it('reports false without the API (iOS)', async () => {
    await expect(lockPortrait(undefined)).resolves.toBe(false);
    await expect(lockPortrait({} as ScreenOrientation)).resolves.toBe(false);
  });
});
