import { describe, expect, it } from 'vitest';
import { numberOrNull, RENTAL_SWITCHES } from '../domain/rentalFilterOptions';

describe('rentalFilterOptions domain', () => {
  it('reads an empty value as no limit', () => {
    expect(numberOrNull('')).toBeNull();
    expect(numberOrNull('450')).toBe(450);
  });

  // Terrace and basement were added on purpose, after balcony.
  it('keeps the six switches in order, with the short AC label only for the panel', () => {
    expect(RENTAL_SWITCHES.map(s => s.key)).toEqual([
      'petsAllowed', 'hasBalcony', 'hasTerrace', 'hasBasement', 'hasAirConditioning', 'hasElevator',
    ]);
    expect(RENTAL_SWITCHES.filter(s => s.labelKey !== s.compactLabelKey).map(s => s.compactLabelKey)).toEqual(['rental:filters.acShort']);
  });
});
