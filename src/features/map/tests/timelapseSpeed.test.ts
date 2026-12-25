import { describe, expect, it } from 'vitest';
import { TIMELAPSE_SPEEDS, nextSpeed, speedLabel } from '@/src/features/map/domain/timelapseSpeed';

describe('timelapseSpeed', () => {
  it('labels each speed', () => {
    expect(TIMELAPSE_SPEEDS.map(speedLabel)).toEqual(['0.5x', '1x', '2x', '4x']);
  });

  it('cycles slowest to fastest and back', () => {
    expect(TIMELAPSE_SPEEDS.map(nextSpeed)).toEqual(['normal', 'fast', 'ultra', 'slow']);
  });
});
