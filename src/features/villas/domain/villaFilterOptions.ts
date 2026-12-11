/**
 * The villa filter controls' options and rules: view and amenity chips, the bed/bath steps,
 * price cleaning and the "anything set?" check. Pure.
 */
import type { Filters } from '@/src/shared/types';
import type { SoftIconName } from '@/src/shared/illustrations/types';

interface ChipLabel { labelKey: string; defaultLabel: string; icon: SoftIconName }

export const VIEW_TYPE_CHIPS: (ChipLabel & { value: Filters['viewType'] })[] = [
  { value: 'mountain', labelKey: 'filters.mountain',   defaultLabel: 'Mountain',      icon: 'mountain' },
  { value: 'sea',      labelKey: 'filters.sea',        defaultLabel: 'Sea View',      icon: 'sea' },
  { value: 'park',     labelKey: 'filters.lakeForest', defaultLabel: 'Lake / Forest', icon: 'tree' },
  { value: 'city',     labelKey: 'filters.cityView',   defaultLabel: 'City View',     icon: 'city' },
];

/** Yes/any switches: on sets `true`, off sets `null`. */
export const FLAG_CHIPS: (ChipLabel & { key: 'hasPool' | 'hasGarden' })[] = [
  { key: 'hasPool',   labelKey: 'filters.pool',   defaultLabel: 'Pool',   icon: 'pool' },
  { key: 'hasGarden', labelKey: 'filters.garden', defaultLabel: 'Garden', icon: 'leaf' },
];

/** Amenity tags kept in `filters.amenities`. */
export const AMENITY_CHIPS: (ChipLabel & { tag: string })[] = [
  { tag: 'sauna',       labelKey: 'filters.sauna',      defaultLabel: 'Sauna',       icon: 'spa' },
  { tag: 'wine cellar', labelKey: 'filters.wineCellar', defaultLabel: 'Wine Cellar', icon: 'wine' },
  { tag: 'panoramic',   labelKey: 'filters.panoramic',  defaultLabel: 'Panoramic',   icon: 'mountain' },
];

export const BED_STEPS: (number | null)[] = [null, 3, 4, 5];
export const BATH_STEPS: (number | null)[] = [null, 1, 2, 3];

/** Non-numeric or negative input is no limit (null); decimals round down. */
export const parseVillaPrice = (raw: string): number | null => {
  if (raw.trim() === '') return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.floor(n);
};

export const toggleAmenityTag = (current: readonly string[], tag: string): string[] =>
  current.includes(tag) ? current.filter(a => a !== tag) : [...current, tag];

/** An impossible range: minimum above maximum. */
export const villaPriceInvalid = (filters: Pick<Filters, 'minPrice' | 'maxPrice'>): boolean =>
  filters.minPrice != null && filters.maxPrice != null && filters.minPrice > filters.maxPrice;

/** Whether any of the filters these controls set is in use (shows Reset). */
export const hasActiveVillaFilters = (filters: Filters): boolean => Boolean(
  (filters.query && filters.query.trim()) ||
  (filters.country && filters.country !== 'any') ||
  filters.minPrice != null ||
  filters.maxPrice != null ||
  filters.beds != null ||
  filters.baths != null ||
  (filters.viewType && filters.viewType !== 'any') ||
  filters.hasPool === true ||
  filters.hasGarden === true ||
  (filters.amenities ?? []).length > 0,
);
