import { describe, it, expect } from 'vitest';
import { validateListingTimes, type ListingTimesInput } from '../domain/listingTimes';

const t = (_key: string, fallback?: string) => fallback ?? '';
const base: ListingTimesInput = {
  listingType: 'rent',
  rentPeriod: 'daily',
  checkInTime: '14:00',
  checkOutTime: '11:00',
  visitAvailability: { enabled: true, days: [1, 2], startTime: '09:00', endTime: '18:00', slotDurationMinutes: 30 },
};

describe('validateListingTimes', () => {
  it('accepts real 24-hour times', () => {
    expect(validateListingTimes(base, t)).toEqual({});
  });

  it('rejects hours past 23, minutes past 59 and negatives', () => {
    expect(validateListingTimes({ ...base, checkInTime: '25:00' }, t).checkInTime).toMatch(/00:00 to 23:59/);
    expect(validateListingTimes({ ...base, checkOutTime: '10:75' }, t).checkOutTime).toMatch(/00:00 to 23:59/);
    expect(validateListingTimes({ ...base, checkInTime: '-1:00' }, t).checkInTime).toBeDefined();
  });

  it('only checks check-in and check-out for a daily rental, and allows them empty', () => {
    expect(validateListingTimes({ ...base, listingType: 'sale', checkInTime: '99:99' }, t)).toEqual({});
    expect(validateListingTimes({ ...base, checkInTime: '', checkOutTime: '' }, t)).toEqual({});
  });

  it('wants viewing hours that start before they end, fit a slot and name a day', () => {
    const va = base.visitAvailability;
    expect(validateListingTimes({ ...base, visitAvailability: { ...va, startTime: '18:00', endTime: '09:00' } }, t).visitAvailability).toMatch(/after the start/);
    expect(validateListingTimes({ ...base, visitAvailability: { ...va, startTime: '09:00', endTime: '09:15' } }, t).visitAvailability).toMatch(/at least one viewing/);
    expect(validateListingTimes({ ...base, visitAvailability: { ...va, days: [] } }, t).visitAvailability).toMatch(/at least one day/);
    expect(validateListingTimes({ ...base, visitAvailability: { ...va, endTime: '24:00' } }, t).visitAvailability).toMatch(/00:00 to 23:59/);
  });

  it('ignores viewing hours that are switched off', () => {
    expect(validateListingTimes({ ...base, visitAvailability: { ...base.visitAvailability, enabled: false, endTime: 'x' } }, t)).toEqual({});
  });
});
