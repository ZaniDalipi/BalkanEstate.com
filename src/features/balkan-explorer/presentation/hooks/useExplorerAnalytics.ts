import { useCallback, useEffect, useRef } from 'react';
import { trackEvent } from '@/src/shared/components/marketing';
import type { ExplorerFilters } from '../../domain/explorerTypes';

/**
 * Meaningful interactions only — never hover or animation. Payloads carry the
 * country, deal and type, never a visitor identifier. `trackEvent` does
 * nothing until analytics scripts are loaded, which happens only after consent.
 */
export function useExplorerAnalytics(inView: boolean) {
  const viewed = useRef(false);
  useEffect(() => {
    if (inView && !viewed.current) {
      viewed.current = true;
      trackEvent('explorer_section_viewed');
    }
  }, [inView]);

  const countrySelected = useCallback((country: string) => trackEvent('explorer_country_selected', { country }), []);
  const citySelected = useCallback((country: string, city: string) => trackEvent('explorer_city_selected', { country, city }), []);
  const searchSubmitted = useCallback((f: ExplorerFilters) => trackEvent('explorer_search_submitted', {
    deal: f.deal, country: f.countryKey ?? 'any', has_city: f.city !== '', property_type: f.propertyType,
  }), []);
  const propertiesExplored = useCallback((country: string, deal: string) => trackEvent('explorer_properties_explored', { country, deal }), []);
  const mapOpened = useCallback((country: string) => trackEvent('explorer_map_opened', { country }), []);
  return { countrySelected, citySelected, searchSubmitted, propertiesExplored, mapOpened };
}
