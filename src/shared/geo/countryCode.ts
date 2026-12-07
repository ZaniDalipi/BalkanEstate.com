import { BALKAN_LOCATIONS } from './balkanLocations';
import { normalizePlaceName } from './normalize';

const countryCodeByName = new Map(
  BALKAN_LOCATIONS.map((country) => [normalizePlaceName(country.name), country.code])
);

/** The ISO code of a covered country, from its name in any spelling the app normalises ("bosnia and herzegovina" → "BA"). */
export const getCountryCode = (country?: string | null): string | undefined =>
  country ? countryCodeByName.get(normalizePlaceName(country)) : undefined;
