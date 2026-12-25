import { describe, expect, it } from 'vitest';
import { formatWait, retryAfterOf, secondsLeft } from './waitTime';

describe('waiting times', () => {
  it('reads the seconds of a "too many attempts" answer, and nothing else', () => {
    expect(retryAfterOf({ code: 'RATE_LIMITED', details: { retryAfter: 60 } })).toBe(60);
    expect(retryAfterOf({ code: 'RATE_LIMITED', details: { retryAfter: 'soon' } })).toBeNull();
    expect(retryAfterOf({ code: 'RATE_LIMITED', details: null })).toBeNull();
    expect(retryAfterOf({ code: 'OTHER', details: { retryAfter: 60 } })).toBeNull();
    expect(retryAfterOf(new Error('offline'))).toBeNull();
    expect(retryAfterOf(null)).toBeNull();
  });

  it('counts whole seconds down to zero', () => {
    expect([1000, 999, 1, 0, -5000].map((ms) => secondsLeft(ms, 0))).toEqual([1, 1, 1, 0, 0]);
  });

  it('writes minutes and seconds', () => {
    expect([5, 60, 299, 2700, 3909].map(formatWait)).toEqual(['0:05', '1:00', '4:59', '45:00', '1:05:09']);
  });
});
