import { useCallback, useState } from 'react';
import type { ExplorerDeal, ExplorerFilters, ExplorerPropertyType } from '../../domain/explorerTypes';

const INITIAL: ExplorerFilters = { deal: 'sale', countryKey: null, city: '', propertyType: 'any' };

/**
 * The explorer's search choices. The country here is the one highlighted on
 * the map: there is a single selection, so the map and the dropdown cannot
 * disagree, and changing the deal, city or type never loses it.
 */
export function useExplorerFilters() {
  const [filters, setFilters] = useState<ExplorerFilters>(INITIAL);

  const setDeal = useCallback((deal: ExplorerDeal) => setFilters((f) => ({ ...f, deal })), []);
  const setPropertyType = useCallback((propertyType: ExplorerPropertyType) => setFilters((f) => ({ ...f, propertyType })), []);
  const setCity = useCallback((city: string) => setFilters((f) => ({ ...f, city })), []);
  /** A different country drops the city (it belongs to the old one); the same country keeps it. */
  const selectCountry = useCallback(
    (countryKey: string | null) => setFilters((f) => (f.countryKey === countryKey ? f : { ...f, countryKey, city: '' })),
    [],
  );
  /** Back to the regional view; the buy/rent and type choices stay. */
  const reset = useCallback(() => setFilters((f) => ({ ...f, countryKey: null, city: '' })), []);

  return { filters, setDeal, setPropertyType, setCity, selectCountry, reset };
}
