/**
 * Where an agency or agent is based, and which place a visitor means. Both are
 * read into the same shape, so "Tiranë", "Тирана" and "Tirana, Albania" are one
 * place, and "Bar" is never "Barajevo". Pure.
 */

import { citiesNamed, foldPlaceName, resolveCity, resolveCountryCode, type CountryCode } from '../../valuation';

/** A part that is not known is null: for a visitor's place, that part can be anything. */
export interface Based {
  country: CountryCode | null;
  /** The city's name folded for comparing, and as it is shown. */
  city: string | null;
  cityName: string | null;
}

const MAX_TEXT = 100;
const text = (raw: unknown): string => (typeof raw === 'string' ? raw.trim().slice(0, MAX_TEXT) : '');
const parts = (raw: string): string[] => raw.split(/[,;/()]/).map((part) => part.trim()).filter((part) => foldPlaceName(part));

/** A country's name, or its code where a code is expected. */
const countryOf = (raw: string): CountryCode | null => (raw ? resolveCountryCode(raw) : null);
/** Typed text: "me" and "ba" are words, not countries. */
const countryNamed = (raw: string): CountryCode | null => (raw.length > 2 ? resolveCountryCode(raw) : null);

function cityIn(name: string, country: CountryCode | null): Based {
  const known = country ? [resolveCity(name, country)].flatMap((city) => city ?? []) : citiesNamed(name);
  const [city] = known;
  // Two countries can have a city of this name: then the country stays open.
  const only = known.length === 1 ? city.country : null;
  const cityName = city?.names[0] ?? name;
  return { country: country ?? only, city: foldPlaceName(cityName), cityName };
}

/** The place a record gives as its city and country; null when it gives none. */
export function basedIn(rawCity: unknown, rawCountry: unknown): Based | null {
  const pieces = parts(text(rawCity));
  const last = pieces.length > 1 ? countryNamed(pieces[pieces.length - 1]) : null;
  const country = countryOf(text(rawCountry)) ?? last;
  const name = pieces[0];
  if (!name) return country && { country, city: null, cityName: null };
  // A country written where the city goes.
  const asCountry = citiesNamed(name).length === 0 ? countryNamed(name) : null;
  if (asCountry) return { country: country ?? asCountry, city: null, cityName: null };
  return cityIn(name, country);
}

/** The city or country a street address ends in ("Rruga Myslym Shyri 5, Tirana"), when it is one we know. */
export function basedAt(rawAddress: unknown): Based | null {
  const pieces = parts(text(rawAddress));
  const country = countryNamed(pieces[pieces.length - 1] ?? '');
  const city = [...pieces].reverse().find((piece) => citiesNamed(piece).length > 0);
  if (city) return cityIn(city, country);
  return country && { country, city: null, cityName: null };
}

/** The place chosen in the filters. Null for none, or for a country we do not know. */
export function chosenPlace(rawCountry: unknown, rawCity: unknown): Based | null {
  const country = countryOf(text(rawCountry));
  const city = text(rawCity);
  if (foldPlaceName(city)) return cityIn(city, country);
  return country && { country, city: null, cityName: null };
}

export const isIn = (based: Based, wanted: Based): boolean =>
  (wanted.country === null || based.country === wanted.country) && (wanted.city === null || based.city === wanted.city);

/** Small words before a place, as people type them: "in Tirana", "në Tiranë", "u Beogradu". */
const BEFORE = new Set(['in', 'near', 'ne', 'u', 'vo', 'v', 'se', 'sti', 'sto', 'la']);

/**
 * The place a search text names: a country, a city, or both ("Tirana",
 * "Serbia", "Novi Sad, Serbia", "Tirana Albania"). A city counts when it is a
 * listed one or someone in the directory is based there. Null for other text.
 */
export function placeInText(raw: unknown, directory: readonly Based[]): Based | null {
  const typed = text(raw);
  const words = typed.split(/[\s,;/()]+/).filter(Boolean);
  if (words.length > 1 && BEFORE.has(foldPlaceName(words[0]))) words.shift();
  if (words.length === 0) return null;

  const name = words.join(' ');
  const isCity = (place: Based) => citiesNamed(place.cityName ?? '').length > 0 || directory.some((based) => based.city !== null && isIn(based, place));
  const country = countryNamed(name);
  if (country) return { country, city: null, cityName: null };
  const city = cityIn(name, null);
  if (isCity(city)) return city;

  for (let split = words.length - 1; split > 0; split -= 1) {
    const inCountry = countryNamed(words.slice(split).join(' '));
    if (!inCountry) continue;
    const place = cityIn(words.slice(0, split).join(' '), inCountry);
    if (isCity(place)) return place;
  }
  return null;
}
