/** The countries and cities a directory can be narrowed to: only those with someone in them. Pure. */

import { citiesNamed, type CountryCode } from '../../valuation';
import { isIn, type Based } from './basedIn';

/** One agency or agent. */
export interface Placed {
  id: string;
  /** Where they are; an agent can also serve other places. */
  home: Based | null;
  serves: Based[];
}

export interface PlaceChoice {
  code: CountryCode;
  count: number;
  cities: { name: string; count: number }[];
}

export const placesOf = ({ home, serves }: Placed): Based[] => (home ? [home, ...serves] : serves);

export const idsIn = (records: readonly Placed[], wanted: Based): string[] =>
  records.filter((record) => placesOf(record).some((based) => isIn(based, wanted))).map(({ id }) => id);

export function placeChoices(records: readonly Placed[]): PlaceChoice[] {
  const countries = new Map<CountryCode, Map<string, string>>();
  const offer = ({ country, city, cityName }: Based) => {
    if (!country) return;
    const cities = countries.get(country) ?? new Map<string, string>();
    if (city && cityName && !cities.has(city)) cities.set(city, cityName);
    countries.set(country, cities);
  };
  for (const { home, serves } of records) {
    if (home) offer(home);
    // People also write "whole coast" or a neighbourhood here: only cities we know are offered.
    serves.filter(({ city, cityName }) => !city || citiesNamed(cityName ?? '').length > 0).forEach(offer);
  }
  return [...countries]
    .map(([code, cities]) => ({
      code,
      count: idsIn(records, { country: code, city: null, cityName: null }).length,
      cities: [...cities]
        .map(([city, name]) => ({ name, count: idsIn(records, { country: code, city, cityName: name }).length }))
        .sort((a, b) => a.name.localeCompare(b.name, 'en')),
    }))
    .sort((a, b) => a.code.localeCompare(b.code));
}
