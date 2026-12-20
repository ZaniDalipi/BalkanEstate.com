import { describe, it, expect } from 'vitest';
import { addKeywords, MAX_KEYWORDS } from '../../domain/quickFilters/keywords';

describe('addKeywords', () => {
  it('adds each comma-separated word, trimmed', () => {
    expect(addKeywords([], ' fireplace ,  sea   view ')).toEqual(['fireplace', 'sea view']);
  });

  it('skips repeats whatever their case, and keeps the same array when nothing is new', () => {
    const current = ['Gym'];
    expect(addKeywords(current, 'gym, ')).toBe(current);
  });

  it('stops at the most keywords a search carries', () => {
    const many = Array.from({ length: MAX_KEYWORDS }, (_, i) => `w${i}`);
    expect(addKeywords(many, 'one more')).toHaveLength(MAX_KEYWORDS);
  });
});
