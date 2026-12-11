import { describe, expect, it } from 'vitest';
import { availableLater, leaseDurationText, leaseUnitOf } from '../domain/rentalTerms';

describe('rentalTerms domain', () => {
  it('uses the rent unit', () => {
    expect(leaseUnitOf('daily')).toBe('Nights');
    expect(leaseUnitOf('weekly')).toBe('Weeks');
    expect(leaseUnitOf(undefined)).toBe('Months');
  });

  it('picks the range, minimum or maximum text', () => {
    expect(leaseDurationText({ minimumLeaseDuration: 2, maximumLeaseDuration: 5, rentPeriod: 'daily' }))
      .toEqual({ key: 'rental:details.minToMaxNights', values: { min: 2, max: 5, defaultValue: '{{min}} - {{max}} nights' } });
    expect(leaseDurationText({ minimumLeaseDuration: 6 }).key).toBe('rental:details.minMonths');
    expect(leaseDurationText({ maximumLeaseDuration: 3, rentPeriod: 'weekly' }).values).toEqual({ max: 3, defaultValue: '{{max}} weeks max' });
  });

  it('is free now without a date or with a past one', () => {
    const now = new Date('2026-06-01T00:00:00Z');
    expect(availableLater(undefined, now)).toBeNull();
    expect(availableLater(Date.parse('2026-05-01'), now)).toBeNull();
    expect(availableLater(Date.parse('2026-07-01'), now)?.toISOString()).toBe('2026-07-01T00:00:00.000Z');
  });
});
