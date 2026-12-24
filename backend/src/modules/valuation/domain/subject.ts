/**
 * The property being valued, normalised. Unknown is `null` throughout: a
 * question the owner skipped is never read as "the flat has no elevator".
 */

import type { Known, LocationPrecision } from './evidence';
import type { CountryCode } from '../../../shared/places/places';
import type { SubjectType } from './methodology';

export const CONDITIONS = ['new', 'excellent', 'good', 'fair', 'needs-renovation'] as const;
export type Condition = (typeof CONDITIONS)[number];

export interface Subject {
  type: SubjectType;
  countryCode: CountryCode;
  cityId?: string;
  neighbourhood?: string;
  buildingId?: string;
  lat?: number;
  lng?: number;
  locationPrecision: LocationPrecision;
  /** Internal usable area (apartments) or building area (houses), m². */
  areaSqm: number;
  landAreaSqm: Known<number>;
  bedrooms: Known<number>;
  bathrooms: Known<number>;
  floor: Known<number>;
  totalFloors: Known<number>;
  yearBuilt: Known<number>;
  renovationYear: Known<number>;
  condition: Known<Condition>;
  hasElevator: Known<boolean>;
  hasParking: Known<boolean>;
  views: Known<string[]>;
  /** Id of an existing listing for this property, to keep it out of its own comparables. */
  ownListingId?: string;
}

/** Fields the owner left unknown that the method could have used. */
export function missingCharacteristics(subject: Subject): string[] {
  const missing: string[] = [];
  if (subject.yearBuilt === null) missing.push('yearBuilt');
  if (subject.condition === null) missing.push('condition');
  if (subject.type === 'apartment') {
    if (subject.floor === null) missing.push('floor');
    if (subject.hasElevator === null) missing.push('hasElevator');
  }
  if (subject.hasParking === null) missing.push('hasParking');
  if (subject.views === null) missing.push('views');
  if ((subject.type === 'house' || subject.type === 'villa' || subject.type === 'luxury-villa') && subject.landAreaSqm === null) {
    missing.push('landAreaSqm');
  }
  return missing;
}
