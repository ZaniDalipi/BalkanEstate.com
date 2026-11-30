import { describe, it, expect } from 'vitest';
import { scrollStackRanges } from './scrollStackRanges';

describe('scrollStackRanges', () => {
  it('starts each slot when its top reaches the middle of the scrollport and ends a slot-height later', () => {
    expect(scrollStackRanges([900, 900, 900], 0, 900, 0.5)).toEqual([
      { start: 450, end: 1350 },
      { start: 1350, end: 2250 },
      { start: 2250, end: 3150 },
    ]);
  });

  it('uses the whole scrollport as lead-in when the line is the top edge', () => {
    expect(scrollStackRanges([700, 800], 0, 1000, 0)).toEqual([
      { start: 1000, end: 1700 },
      { start: 1700, end: 2500 },
    ]);
  });

  it('adds the list padding and keeps uneven slot heights in flow order', () => {
    expect(scrollStackRanges([600.4, 820], 40, 800, 0.5)).toEqual([
      { start: 440, end: 1040 },
      { start: 1040, end: 1860 },
    ]);
  });

  it('returns nothing for an empty stack', () => {
    expect(scrollStackRanges([], 0, 900, 0.5)).toEqual([]);
  });
});
