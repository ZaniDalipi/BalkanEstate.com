/** The countries and cities a directory of agencies or agents can be narrowed to. Pure. */

import { getCountryData } from '@/src/shared/geo/countries';
import { normalizePlaceName } from '@/src/shared/geo/normalize';

export type Directory = 'agencies' | 'agents';

/** What the link holds; empty for everywhere. */
export interface DirectoryPlace {
  country: string;
  city: string;
}

/** One country with someone in it, and its cities; `count` is how many a choice would list. */
export interface PlaceChoice {
  code: string;
  count: number;
  cities: { name: string; count: number }[];
}

export const EVERYWHERE: DirectoryPlace = { country: '', city: '' };

export const hasDirectoryPlace = ({ country, city }: DirectoryPlace): boolean => country.trim() !== '' || city.trim() !== '';

const sameCity = (a: string, b: string): boolean => normalizePlaceName(a) === normalizePlaceName(b);

/** The place in a link ("Albania", "durres") as one of the choices; as written when nobody is there. */
export function chosenPlace(place: DirectoryPlace, choices: readonly PlaceChoice[]): DirectoryPlace {
  const written = place.country.trim();
  const code = getCountryData(written)?.code ?? written;
  const wanted = place.city.trim();
  const homes = choices.filter((choice) => (!code || choice.code === code) && choice.cities.some(({ name }) => sameCity(name, wanted)));
  const city = homes[0]?.cities.find(({ name }) => sameCity(name, wanted))?.name ?? wanted;
  return { country: code || (homes.length === 1 ? homes[0].code : ''), city };
}

/** A country or city that a link names and nobody is in still has to show as chosen. */
export function withChosen(choices: readonly PlaceChoice[], { country, city }: DirectoryPlace): PlaceChoice[] {
  const listed = country && !choices.some(({ code }) => code === country) ? [...choices, { code: country, count: 0, cities: [] }] : choices;
  return listed.map((choice) =>
    city && choice.code === country && !choice.cities.some(({ name }) => name === city)
      ? { ...choice, cities: [...choice.cities, { name: city, count: 0 }] }
      : choice,
  );
}

/** A city's option says its country too, so a city can be picked first. */
export const writeCity = ({ country, city }: DirectoryPlace): string => (city ? `${country}|${city}` : '');

export function readCity(option: string, country: string): DirectoryPlace {
  const [code, ...name] = option.split('|');
  return name.length > 0 ? { country: code, city: name.join('|') } : { country, city: '' };
}
