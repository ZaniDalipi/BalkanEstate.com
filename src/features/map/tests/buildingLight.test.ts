import { describe, expect, it } from 'vitest';
import { getBuildingColorsByTime, getTimePeriod } from '../domain/buildingLight';

describe('building light', () => {
  it('names the period of each hour, night outside the day', () => {
    expect([0, 4, 5, 7, 11, 14, 17, 20, 22, 23, 24].map(getTimePeriod)).toEqual([
      'night', 'night', 'dawn', 'morning', 'noon', 'afternoon', 'sunset', 'dusk', 'night', 'night', 'night',
    ]);
  });

  it('lights the walls by period, with shadows always on', () => {
    expect(getBuildingColorsByTime(12)).toEqual({ wallColor: 'rgba(220, 220, 215, 0.9)', roofColor: 'rgba(195, 195, 190, 0.88)', shadows: true });
    expect(getBuildingColorsByTime(2).wallColor).toBe('rgba(30, 40, 65, 0.92)');
    expect(new Set(Array.from({ length: 24 }, (_, h) => getBuildingColorsByTime(h).shadows))).toEqual(new Set([true]));
  });
});
