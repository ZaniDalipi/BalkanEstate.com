import { useEffect, useState } from 'react';
import { ALL_COUNTRIES } from '../../domain/exploreCities';

/**
 * The explore page's country filter: `?country=` on arrival, then whatever the
 * footer picks (its `country-filter-change` event) while the page is open.
 */
export function useSelectedCountry() {
  const [selectedCountry, setSelectedCountry] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('country') || ALL_COUNTRIES;
  });

  useEffect(() => {
    const onCountryFilter = (e: Event) => {
      const country = (e as CustomEvent).detail;
      if (country) setSelectedCountry(country);
    };
    window.addEventListener('country-filter-change', onCountryFilter);
    return () => window.removeEventListener('country-filter-change', onCountryFilter);
  }, []);

  return [selectedCountry, setSelectedCountry] as const;
}
