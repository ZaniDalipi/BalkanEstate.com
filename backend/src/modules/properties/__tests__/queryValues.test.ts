process.env.SKIP_TEST_DB = 'true';
import { numberWithin, oneOf, text, texts } from '../domain/queryValues';

describe('query values', () => {
  it('reads text, the last of repeated ones, up to a length', () => {
    expect(text('Tirana')).toBe('Tirana');
    expect(text(['a', 'b'])).toBe('b');
    expect(text('x'.repeat(5000))).toHaveLength(200);
    for (const unusable of [undefined, '', { $ne: 'x' }, [], 5]) expect(text(unusable)).toBeUndefined();
  });

  it('moves numbers into their range and drops the rest', () => {
    const clean = numberWithin(0, 100);
    expect([' 50 ', '1e30', '-3', '0'].map(clean)).toEqual(['50', '100', '0', '0']);
    for (const unusable of ['', ' ', 'abc', 'Infinity', 'NaN', { $gt: '' }]) expect(clean(unusable)).toBeUndefined();
  });

  it('keeps to the values on offer', () => {
    expect(oneOf(['active', 'sold'])('sold')).toBe('sold');
    expect(oneOf(['active', 'sold'])('draft')).toBeUndefined();
  });

  it('reads a parameter given once or many times, with all its translations', () => {
    const feature = Array.from({ length: 10 }, (_, i) => `${i}`.repeat(60)).join('|');
    expect(texts(feature)).toEqual([feature]);
    expect(texts(['gym', { $ne: 1 }, 'pool'])).toEqual(['gym', 'pool']);
    expect(texts({ $ne: 1 })).toBeUndefined();
  });
});
