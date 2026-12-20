import { isPropertyTypeFilter } from '@/src/shared/types/property.types';
import { BALKAN_COUNTRIES, normalizeCountryKey } from '@/src/shared/geo/countries';
import type { Filters } from '@/src/shared/types';

/**
 * The filters a /rentals URL asks for: `?q=` or `?city=` (a place), `?country=`
 * (a country, in any spelling the buy page accepts) and `?propertyType=`.
 * The same parameters /search reads, so one link shape works for both pages.
 * Untrusted input: an unknown country or type is dropped, never passed on.
 */
export function rentalFiltersFromUrl(search: string): Partial<Filters> {
  const params = new URLSearchParams(search);
  const query = (params.get('q') ?? params.get('city') ?? '').trim();
  const countryKey = normalizeCountryKey(params.get('country') ?? '');
  const type = params.get('propertyType');
  return {
    ...(query ? { query } : {}),
    ...(BALKAN_COUNTRIES[countryKey] ? { country: countryKey } : {}),
    ...(isPropertyTypeFilter(type) && type !== 'any' ? { propertyType: type } : {}),
  };
}
