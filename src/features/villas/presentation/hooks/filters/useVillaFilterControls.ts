import type { Filters } from '@/src/shared/types/models';
import { getCurrencySymbol } from '@/src/shared/utils/currency';
import { BALKAN_COUNTRIES } from '@/src/shared/geo/countries';
import {
  hasActiveVillaFilters, parseVillaPrice, toggleAmenityTag, villaPriceInvalid,
} from '../../../domain/villaFilterOptions';

export type VillaFilterChange = (key: keyof Filters, value: Filters[keyof Filters]) => void;

/** What both filter layouts need: the active values and the change handlers. */
export function useVillaFilterControls(filters: Filters, onFilterChange: VillaFilterChange) {
  const activeAmenities: string[] = filters.amenities || [];
  const activeViewType = filters.viewType || 'any';
  const priceInvalid = villaPriceInvalid(filters);

  return {
    filters,
    onFilterChange,
    currencySymbol: getCurrencySymbol(BALKAN_COUNTRIES[filters.country]?.name ?? ''),
    activeViewType,
    activeAmenities,
    pickViewType: (value: Filters['viewType']) => onFilterChange('viewType', activeViewType === value ? 'any' : value),
    isFlagOn: (key: 'hasPool' | 'hasGarden') => filters[key] === true,
    toggleFlag: (key: 'hasPool' | 'hasGarden') => onFilterChange(key, filters[key] === true ? null : true),
    toggleAmenity: (tag: string) => onFilterChange('amenities', toggleAmenityTag(activeAmenities, tag)),
    setPrice: (key: 'minPrice' | 'maxPrice', raw: string) => onFilterChange(key, parseVillaPrice(raw)),
    priceInvalid,
    priceRing: priceInvalid ? ' ring-2 ring-red-400/60 !border-red-300' : '',
    hasActiveFilters: hasActiveVillaFilters(filters),
  };
}

export type VillaFilterControls = ReturnType<typeof useVillaFilterControls>;
