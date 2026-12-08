import { describe, it, expect } from 'vitest';
import { cardLeanClass } from './cardLean';

const degrees = (cls: string) => Number(cls.match(/(-?)rotate-\[(\d+(?:\.\d+)?)deg\]/)!.slice(1).join(''));

describe('cardLeanClass', () => {
  it('tilts neighbouring cards opposite ways, gently', () => {
    for (let i = 0; i < 16; i++) {
      expect(Math.abs(degrees(cardLeanClass(i)))).toBeLessThanOrEqual(1.5);
      expect(Math.abs(degrees(cardLeanClass(i)))).toBeGreaterThan(0);
    }
    expect(Math.sign(degrees(cardLeanClass(0)))).not.toBe(Math.sign(degrees(cardLeanClass(1))));
  });

  it('gives every index a class, even past the end of the list', () => {
    expect(cardLeanClass(100)).toBe(cardLeanClass(100 % 8));
  });
});
