import Property from '../../modules/properties/infrastructure/models/Property';

/** Only the time fields matter here; other required fields are left out on purpose. */
const errorsFor = (fields: Record<string, unknown>) => {
  const err = new Property(fields).validateSync();
  return Object.keys(err?.errors ?? {});
};

describe('Property time fields', () => {
  it('rejects check-in / check-out times that are not real 24-hour times', () => {
    expect(errorsFor({ checkInTime: '25:00' })).toContain('checkInTime');
    expect(errorsFor({ checkOutTime: '-1:00' })).toContain('checkOutTime');
    expect(errorsFor({ checkInTime: '14:00', checkOutTime: '11:00' })).not.toEqual(expect.arrayContaining(['checkInTime', 'checkOutTime']));
  });

  it('rejects viewing hours out of order, bad slot lengths and bad weekdays', () => {
    const va = { enabled: true, days: [1], startTime: '09:00', endTime: '18:00', slotDurationMinutes: 30 };
    expect(errorsFor({ visitAvailability: va }).filter((k) => k.startsWith('visitAvailability'))).toEqual([]);
    expect(errorsFor({ visitAvailability: { ...va, endTime: '08:00' } })).toContain('visitAvailability.endTime');
    expect(errorsFor({ visitAvailability: { ...va, startTime: '24:30' } })).toContain('visitAvailability.startTime');
    expect(errorsFor({ visitAvailability: { ...va, slotDurationMinutes: 0 } })).toContain('visitAvailability.slotDurationMinutes');
    expect(errorsFor({ visitAvailability: { ...va, days: [7] } })).toContain('visitAvailability.days');
  });
});
