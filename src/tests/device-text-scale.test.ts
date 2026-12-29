import { describe, it, expect } from 'vitest';
import { iosTextScale } from '../app/hooks/useDeviceTextScale';

describe('iosTextScale', () => {
  it('is 1 at the standard Text Size', () => expect(iosTextScale(17)).toBe(1));
  it('follows a larger Text Size', () => expect(iosTextScale(23)).toBe(1.35));
  it('is 1 when the size cannot be read', () => {
    for (const px of [NaN, 0, -1]) expect(iosTextScale(px)).toBe(1);
  });
});
