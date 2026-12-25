/**
 * What the info column says about a listing beyond its type attributes: the
 * yes/no features, the distances, the type card's scene and name, the rent
 * period, and the visit days.
 */
import type { Property } from '@/src/shared/types/models';
import type { SpecIllustrationName } from '@/src/shared/illustrations/types';

/**
 * Property types the type card draws a branded scene for. Luxury villas keep
 * their gold villa mark; anything else — `other`, or a type added to the
 * backend before this card learns about it — falls through to the generic cube.
 */
export const PROPERTY_TYPE_ILLUSTRATIONS: Readonly<Record<string, SpecIllustrationName>> = {
  apartment: 'apartment',
  house: 'house',
  villa: 'villa',
  land: 'plot',
};

/**
 * Last-resort label for a type with no translation in the active locale:
 * "luxury-villa" → "luxury villa" (the card's `capitalize` does the rest).
 * Takes `unknown` because the value is whatever the API sent.
 */
export const humanisePropertyType = (value: unknown): string =>
  typeof value === 'string' ? value.replace(/[-_]+/g, ' ').trim() : '';

/** The price suffix of a rental: per week, per day, else per month. */
export const rentPeriodSuffix = (period: Property['rentPeriod']) =>
  period === 'weekly' ? 'wk' : period === 'daily' ? 'day' : 'mo';

type FeatureField = 'hasBalcony' | 'hasGarden' | 'hasElevator' | 'hasSecurity' | 'hasAirConditioning' | 'hasPool' | 'petsAllowed';

export interface FeatureFact { field: FeatureField; scene: SpecIllustrationName; labelKey: string; yesKey: string }

/** The yes/no features, in the order they are listed. */
export const FEATURE_FACTS: readonly FeatureFact[] = [
  { field: 'hasBalcony', scene: 'balcony', labelKey: 'details.balconyTerrace', yesKey: 'available' },
  { field: 'hasGarden', scene: 'garden', labelKey: 'details.gardenYard', yesKey: 'available' },
  { field: 'hasElevator', scene: 'elevator', labelKey: 'amenities.elevator', yesKey: 'available' },
  { field: 'hasSecurity', scene: 'security', labelKey: 'amenities.security', yesKey: 'available' },
  { field: 'hasAirConditioning', scene: 'airConditioning', labelKey: 'amenities.airConditioning', yesKey: 'available' },
  { field: 'hasPool', scene: 'pool', labelKey: 'amenities.pool', yesKey: 'available' },
  { field: 'petsAllowed', scene: 'pets', labelKey: 'details.petsAllowed', yesKey: 'details.yes' },
];

type DistanceField = 'distanceToCenter' | 'distanceToSea' | 'distanceToSchool' | 'distanceToHospital';

export interface DistanceFact { field: DistanceField; scene: SpecIllustrationName; labelKey: string }

/** The distances, in the order they are listed. */
export const DISTANCE_FACTS: readonly DistanceFact[] = [
  { field: 'distanceToCenter', scene: 'city', labelKey: 'distances.cityCenter' },
  { field: 'distanceToSea', scene: 'sea', labelKey: 'distances.sea' },
  { field: 'distanceToSchool', scene: 'school', labelKey: 'distances.school' },
  { field: 'distanceToHospital', scene: 'hospital', labelKey: 'distances.hospital' },
];

/** The features the seller answered (yes or no), with the answer. */
export const answeredFeatures = (p: Property) =>
  FEATURE_FACTS.flatMap(fact => (p[fact.field] === undefined ? [] : [{ ...fact, available: Boolean(p[fact.field]) }]));

/** The distances on file, in km. */
export const knownDistances = (p: Property) =>
  DISTANCE_FACTS.flatMap(fact => {
    const km = p[fact.field];
    return km === undefined ? [] : [{ ...fact, km }];
  });

/** The visit-day keys, Sunday first (the `days` numbers index into it). */
export const VISIT_DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;
