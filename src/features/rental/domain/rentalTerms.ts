/**
 * Rental terms rules: the lease length in the rent's own unit, availability and the
 * cancellation policy labels. Pure.
 */
import type { Property } from '@/src/shared/types';

export type LeaseUnit = 'Weeks' | 'Nights' | 'Months';

/** Daily rentals read in nights, matching the villa card and booking modal. */
export const leaseUnitOf = (rentPeriod: Property['rentPeriod']): LeaseUnit =>
  rentPeriod === 'weekly' ? 'Weeks' : rentPeriod === 'daily' ? 'Nights' : 'Months';

/** The translation key, values and English fallback for the lease or stay length. */
export const leaseDurationText = (
  property: Pick<Property, 'minimumLeaseDuration' | 'maximumLeaseDuration' | 'rentPeriod'>,
): { key: string; values: Record<string, unknown> } => {
  const unit = leaseUnitOf(property.rentPeriod);
  const word = unit.toLowerCase();
  const min = property.minimumLeaseDuration;
  const max = property.maximumLeaseDuration;
  if (min && max) return { key: `rental:details.minToMax${unit}`, values: { min, max, defaultValue: `{{min}} - {{max}} ${word}` } };
  if (min) return { key: `rental:details.min${unit}`, values: { min, defaultValue: `{{min}} ${word} min` } };
  return { key: `rental:details.max${unit}`, values: { max, defaultValue: `{{max}} ${word} max` } };
};

/** The date it becomes free, or null when it is free now (or no date is set). */
export const availableLater = (availableFrom: Property['availableFrom'], now: Date): Date | null => {
  if (!availableFrom) return null;
  const date = new Date(availableFrom);
  return date <= now ? null : date;
};

export const CANCELLATION_TERMS: Record<string, { key: string; fallback: string }> = {
  flexible: { key: 'rental:details.cancellation.flexible', fallback: 'Flexible — Full refund 24h before check-in' },
  moderate: { key: 'rental:details.cancellation.moderate', fallback: 'Moderate — Full refund 5 days before' },
  strict: { key: 'rental:details.cancellation.strict', fallback: 'Strict — 50% refund up to 1 week before' },
  'non-refundable': { key: 'rental:details.cancellation.nonRefundable', fallback: 'Non-refundable' },
};
