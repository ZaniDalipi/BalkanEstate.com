import { useQuery } from '@tanstack/react-query';
import { searchLocation } from '@/src/infrastructure/geo/osmService';
import { agencyKeys } from '../../../data/agencyKeys';
import { firstHitPosition, geocodeQuery } from '../../../domain/agencyGeocode';
import type { AgencyDetail } from '../../../domain/agencyTypes';

/**
 * A map position for an agency stored without one (or at 0,0): its city and
 * country looked up. null while looking, when there is nothing to look up, or
 * when nothing was found.
 */
export const useAgencyGeocode = (agency: Pick<AgencyDetail, 'city' | 'country' | 'lat' | 'lng'>) => {
  const hasCoords = !!agency.lat && !!agency.lng && !(agency.lat === 0 && agency.lng === 0);
  const city = agency.city?.trim();
  const country = agency.country?.trim();
  const lookup = !hasCoords && city && country ? geocodeQuery(city, country) : null;
  const query = useQuery({
    queryKey: agencyKeys.geocode(lookup?.query ?? '', lookup?.countryCode),
    queryFn: async () => (lookup ? firstHitPosition(await searchLocation(lookup.query, lookup.countryCode)) : null),
    enabled: !!lookup,
    staleTime: Infinity,
    retry: false,
  });
  return lookup ? query.data ?? null : null;
};
