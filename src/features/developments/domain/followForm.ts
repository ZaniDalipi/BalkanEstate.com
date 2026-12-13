import type { FollowFilters, FollowPreferences } from './types';

/** What a new follower is alerted about. */
export const DEFAULT_FOLLOW_PREFS: FollowPreferences = {
  newUnits: true,
  priceReductions: true,
  availabilityChanges: true,
  newBuildings: false,
};

/** The alert checkboxes, in the order shown. */
export const FOLLOW_PREF_KEYS: (keyof FollowPreferences)[] = [
  'newUnits',
  'priceReductions',
  'availabilityChanges',
  'newBuildings',
];

/** Parse a numeric input to a non-negative number or undefined (empty). */
export const parseFilterNumber = (v: string): number | undefined => {
  if (v.trim() === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
};

/** The translation key of the first range whose min is above its max, or null. */
export const followFilterProblem = (
  filters: FollowFilters
): 'follow.errBeds' | 'follow.errPrice' | 'follow.errArea' | null => {
  const { minBeds, maxBeds, minPrice, maxPrice, minArea, maxArea } = filters;
  if (minBeds != null && maxBeds != null && minBeds > maxBeds) return 'follow.errBeds';
  if (minPrice != null && maxPrice != null && minPrice > maxPrice) return 'follow.errPrice';
  if (minArea != null && maxArea != null && minArea > maxArea) return 'follow.errArea';
  return null;
};
