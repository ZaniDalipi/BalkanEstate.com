import { clockMinutes } from '@/src/shared/utils/clockTime';

type Translate = (key: string, fallback?: string) => string;

export interface ListingTimesInput {
  listingType: string;
  rentPeriod?: string;
  checkInTime: string;
  checkOutTime: string;
  visitAvailability: { enabled: boolean; days: number[]; startTime: string; endTime: string; slotDurationMinutes: number };
}

/**
 * The listing form's clock times: check-in / check-out of a daily rental and
 * the viewing hours. Each must be a real 24-hour time (00:00–23:59); viewing
 * hours must start before they end, leave room for one slot, and name a day.
 * Returns a message per field in error (keys match the form's field ids).
 */
export function validateListingTimes(d: ListingTimesInput, t: Translate): Record<string, string> {
  const errors: Record<string, string> = {};
  const badTime = t('common:validation.timeInvalid', 'Enter the time as hh:mm, from 00:00 to 23:59');

  if (d.listingType === 'rent' && d.rentPeriod === 'daily') {
    // Empty means "use the default" (14:00 / 11:00), so only a typed value is checked.
    if (d.checkInTime && clockMinutes(d.checkInTime) === null) errors.checkInTime = badTime;
    if (d.checkOutTime && clockMinutes(d.checkOutTime) === null) errors.checkOutTime = badTime;
  }

  const va = d.visitAvailability;
  if (va.enabled) {
    const start = clockMinutes(va.startTime);
    const end = clockMinutes(va.endTime);
    if (start === null || end === null) {
      errors.visitAvailability = badTime;
    } else if (end <= start) {
      errors.visitAvailability = t('seller:createListing.visitAvailability.endBeforeStart', 'The end time must be after the start time');
    } else if (end - start < va.slotDurationMinutes) {
      errors.visitAvailability = t('seller:createListing.visitAvailability.noRoomForSlot', 'Leave room for at least one viewing between the start and end time');
    } else if (va.days.length === 0) {
      errors.visitAvailability = t('seller:createListing.visitAvailability.pickDay', 'Pick at least one day for viewings');
    }
  }
  return errors;
}
