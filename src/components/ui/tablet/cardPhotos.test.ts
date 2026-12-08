import { describe, it, expect } from 'vitest';
import { cardPhotos, stepPhoto } from './cardPhotos';

describe('cardPhotos', () => {
  it('puts the cover first and drops repeats and blanks', () => {
    expect(cardPhotos('a.jpg', ['a.jpg', { url: 'b.jpg' }, '', { url: null }, null, 'c.jpg'])).toEqual(['a.jpg', 'b.jpg', 'c.jpg']);
  });
  it('keeps at most the asked number', () => {
    expect(cardPhotos(undefined, ['1', '2', '3', '4'], 2)).toEqual(['1', '2']);
  });
  it('is empty when the listing has no photo', () => {
    expect(cardPhotos(undefined, undefined)).toEqual([]);
  });
});

describe('stepPhoto', () => {
  it('wraps around both ends', () => {
    expect(stepPhoto(2, 1, 3)).toBe(0);
    expect(stepPhoto(0, -1, 3)).toBe(2);
    expect(stepPhoto(0, 1, 0)).toBe(0);
  });
});
