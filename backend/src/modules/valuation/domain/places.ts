/**
 * Canonical geography for the ten markets: country codes, city ids with their
 * spellings in every local alphabet, and the market character of each city
 * (which decides how far comparable search may reach).
 *
 * Coordinates are city centres for distance maths, not boundaries. The list is
 * a seed: a city missing here still works (it falls back to coordinates and
 * the folded name) but gets no alias matching or market profile.
 */

import { foldPlaceName } from './placeNames';

export const COUNTRY_CODES = ['AL', 'MK', 'XK', 'ME', 'RS', 'BA', 'HR', 'GR', 'BG', 'RO'] as const;
export type CountryCode = (typeof COUNTRY_CODES)[number];

const COUNTRY_NAMES: Record<CountryCode, string[]> = {
  AL: ['Albania', 'Shqipëri', 'Shqipëria', 'Албанија', 'Albanija', 'Албания', 'Αλβανία'],
  MK: ['North Macedonia', 'Macedonia', 'Северна Македонија', 'Maqedonia e Veriut', 'Βόρεια Μακεδονία'],
  XK: ['Kosovo', 'Kosova', 'Косово'],
  ME: ['Montenegro', 'Crna Gora', 'Црна Гора', 'Mali i Zi', 'Черна гора', 'Μαυροβούνιο', 'Muntenegru'],
  RS: ['Serbia', 'Srbija', 'Србија', 'Serbie', 'Сърбия', 'Σερβία'],
  BA: ['Bosnia and Herzegovina', 'Bosna i Hercegovina', 'Босна и Херцеговина', 'Bosnia', 'BiH', 'Bosna', 'Bosnja', 'Босна', 'Βοσνία'],
  HR: ['Croatia', 'Hrvatska', 'Хрватска', 'Хърватия', 'Kroacia', 'Κροατία', 'Croația'],
  GR: ['Greece', 'Ελλάδα', 'Hellas', 'Greqia'],
  BG: ['Bulgaria', 'България', 'Bullgaria'],
  RO: ['Romania', 'România'],
};

const countryIndex = new Map<string, CountryCode>();
for (const code of COUNTRY_CODES) {
  countryIndex.set(code.toLowerCase(), code);
  for (const name of COUNTRY_NAMES[code]) countryIndex.set(foldPlaceName(name), code);
}

/** Every stored spelling of a country, for querying records saved under names. */
export const countrySpellings = (code: CountryCode): string[] => [...COUNTRY_NAMES[code], code];

export function resolveCountryCode(value: string | undefined | null): CountryCode | null {
  if (!value) return null;
  return countryIndex.get(foldPlaceName(value)) ?? countryIndex.get(value.trim().toLowerCase()) ?? null;
}

export type MarketProfile = 'capital' | 'urban' | 'coastal' | 'lake' | 'mountain' | 'rural';

export interface CityRecord {
  id: string;
  country: CountryCode;
  names: string[];
  lat: number;
  lng: number;
  profile: MarketProfile;
}

/* eslint-disable max-len */
export const CITIES: readonly CityRecord[] = [
  { id: 'al-tirana', country: 'AL', names: ['Tirana', 'Tiranë', 'Tirane', 'Тирана'], lat: 41.3275, lng: 19.8187, profile: 'capital' },
  { id: 'al-durres', country: 'AL', names: ['Durrës', 'Durres', 'Драч', 'Durazzo'], lat: 41.3231, lng: 19.4414, profile: 'coastal' },
  { id: 'al-vlore', country: 'AL', names: ['Vlorë', 'Vlore', 'Vlora', 'Валона'], lat: 40.4661, lng: 19.4914, profile: 'coastal' },
  { id: 'al-sarande', country: 'AL', names: ['Sarandë', 'Saranda', 'Sarande', 'Саранда', 'Άγιοι Σαράντα'], lat: 39.8756, lng: 20.0053, profile: 'coastal' },
  { id: 'al-shkoder', country: 'AL', names: ['Shkodër', 'Shkoder', 'Shkodra', 'Скадар'], lat: 42.0683, lng: 19.5126, profile: 'urban' },
  { id: 'al-korce', country: 'AL', names: ['Korçë', 'Korce', 'Korça'], lat: 40.6186, lng: 20.7808, profile: 'urban' },
  { id: 'mk-skopje', country: 'MK', names: ['Skopje', 'Скопје', 'Shkup', 'Shkupi', 'Σκόπια'], lat: 41.9981, lng: 21.4254, profile: 'capital' },
  { id: 'mk-ohrid', country: 'MK', names: ['Ohrid', 'Охрид', 'Ohër', 'Oher', 'Οχρίδα'], lat: 41.1172, lng: 20.8016, profile: 'lake' },
  { id: 'mk-bitola', country: 'MK', names: ['Bitola', 'Битола', 'Manastir'], lat: 41.0311, lng: 21.3347, profile: 'urban' },
  { id: 'mk-struga', country: 'MK', names: ['Struga', 'Струга', 'Strugë'], lat: 41.1778, lng: 20.6783, profile: 'lake' },
  { id: 'mk-resen', country: 'MK', names: ['Resen', 'Ресен', 'Resnje'], lat: 41.0889, lng: 21.0122, profile: 'rural' },
  { id: 'mk-tetovo', country: 'MK', names: ['Tetovo', 'Тетово', 'Tetovë'], lat: 42.0097, lng: 20.9714, profile: 'urban' },
  { id: 'xk-pristina', country: 'XK', names: ['Pristina', 'Prishtinë', 'Prishtina', 'Priština', 'Приштина'], lat: 42.6629, lng: 21.1655, profile: 'capital' },
  { id: 'xk-prizren', country: 'XK', names: ['Prizren', 'Призрен'], lat: 42.2139, lng: 20.7397, profile: 'urban' },
  { id: 'xk-peja', country: 'XK', names: ['Peja', 'Pejë', 'Peć', 'Пећ'], lat: 42.6593, lng: 20.2887, profile: 'urban' },
  { id: 'me-podgorica', country: 'ME', names: ['Podgorica', 'Подгорица', 'Podgoricë'], lat: 42.4304, lng: 19.2594, profile: 'capital' },
  { id: 'me-budva', country: 'ME', names: ['Budva', 'Будва'], lat: 42.2864, lng: 18.84, profile: 'coastal' },
  { id: 'me-kotor', country: 'ME', names: ['Kotor', 'Котор'], lat: 42.4247, lng: 18.7712, profile: 'coastal' },
  { id: 'me-bar', country: 'ME', names: ['Bar', 'Бар', 'Tivari'], lat: 42.0931, lng: 19.1003, profile: 'coastal' },
  { id: 'me-herceg-novi', country: 'ME', names: ['Herceg Novi', 'Херцег Нови'], lat: 42.4531, lng: 18.5375, profile: 'coastal' },
  { id: 'me-tivat', country: 'ME', names: ['Tivat', 'Тиват'], lat: 42.4364, lng: 18.6961, profile: 'coastal' },
  { id: 'me-zabljak', country: 'ME', names: ['Žabljak', 'Zabljak', 'Жабљак'], lat: 43.1542, lng: 19.1236, profile: 'mountain' },
  { id: 'rs-belgrade', country: 'RS', names: ['Belgrade', 'Beograd', 'Београд', 'Beogradi', 'Белград', 'Belgrad', 'Βελιγράδι'], lat: 44.7866, lng: 20.4489, profile: 'capital' },
  { id: 'rs-novi-sad', country: 'RS', names: ['Novi Sad', 'Нови Сад'], lat: 45.2671, lng: 19.8335, profile: 'urban' },
  { id: 'rs-nis', country: 'RS', names: ['Niš', 'Nis', 'Ниш'], lat: 43.3209, lng: 21.8958, profile: 'urban' },
  { id: 'rs-kopaonik', country: 'RS', names: ['Kopaonik', 'Копаоник'], lat: 43.2858, lng: 20.8086, profile: 'mountain' },
  { id: 'ba-sarajevo', country: 'BA', names: ['Sarajevo', 'Сарајево'], lat: 43.8563, lng: 18.4131, profile: 'capital' },
  { id: 'ba-banja-luka', country: 'BA', names: ['Banja Luka', 'Бања Лука'], lat: 44.7722, lng: 17.191, profile: 'urban' },
  { id: 'ba-mostar', country: 'BA', names: ['Mostar', 'Мостар'], lat: 43.3438, lng: 17.8078, profile: 'urban' },
  { id: 'hr-zagreb', country: 'HR', names: ['Zagreb', 'Загреб', 'Ζάγκρεμπ'], lat: 45.815, lng: 15.9819, profile: 'capital' },
  { id: 'hr-split', country: 'HR', names: ['Split'], lat: 43.5081, lng: 16.4402, profile: 'coastal' },
  { id: 'hr-dubrovnik', country: 'HR', names: ['Dubrovnik'], lat: 42.6507, lng: 18.0944, profile: 'coastal' },
  { id: 'hr-rijeka', country: 'HR', names: ['Rijeka'], lat: 45.3271, lng: 14.4422, profile: 'coastal' },
  { id: 'gr-athens', country: 'GR', names: ['Athens', 'Αθήνα', 'Athina', 'Athína', 'Athinë'], lat: 37.9838, lng: 23.7275, profile: 'capital' },
  { id: 'gr-thessaloniki', country: 'GR', names: ['Thessaloniki', 'Θεσσαλονίκη', 'Solun', 'Солун', 'Selanik'], lat: 40.6401, lng: 22.9444, profile: 'coastal' },
  { id: 'gr-corfu', country: 'GR', names: ['Corfu', 'Κέρκυρα', 'Kerkyra', 'Korfuz'], lat: 39.6243, lng: 19.9217, profile: 'coastal' },
  { id: 'bg-sofia', country: 'BG', names: ['Sofia', 'София', 'Sofija'], lat: 42.6977, lng: 23.3219, profile: 'capital' },
  { id: 'bg-plovdiv', country: 'BG', names: ['Plovdiv', 'Пловдив'], lat: 42.1354, lng: 24.7453, profile: 'urban' },
  { id: 'bg-varna', country: 'BG', names: ['Varna', 'Варна'], lat: 43.2141, lng: 27.9147, profile: 'coastal' },
  { id: 'bg-burgas', country: 'BG', names: ['Burgas', 'Бургас'], lat: 42.5048, lng: 27.4626, profile: 'coastal' },
  { id: 'bg-bansko', country: 'BG', names: ['Bansko', 'Банско'], lat: 41.8383, lng: 23.4885, profile: 'mountain' },
  { id: 'ro-bucharest', country: 'RO', names: ['Bucharest', 'București', 'Bucuresti', 'Букурешт'], lat: 44.4268, lng: 26.1025, profile: 'capital' },
  { id: 'ro-cluj-napoca', country: 'RO', names: ['Cluj-Napoca', 'Cluj'], lat: 46.7712, lng: 23.6236, profile: 'urban' },
  { id: 'ro-constanta', country: 'RO', names: ['Constanța', 'Constanta'], lat: 44.1598, lng: 28.6348, profile: 'coastal' },
];
/* eslint-enable max-len */

const cityIndex = new Map<string, CityRecord>();
for (const city of CITIES) {
  for (const name of city.names) cityIndex.set(`${city.country}:${foldPlaceName(name)}`, city);
}

/** Canonical city for a name in any listed spelling, within one country. */
export function resolveCity(name: string | undefined | null, country: CountryCode | null): CityRecord | null {
  if (!name || !country) return null;
  return cityIndex.get(`${country}:${foldPlaceName(name)}`) ?? null;
}

/** Every spelling of a city, for querying records stored under raw names. */
export function citySpellings(cityId: string): string[] {
  return CITIES.find((c) => c.id === cityId)?.names ?? [];
}

/** City id for a record that has only a raw name: canonical id, or a folded fallback key. */
export function cityKey(name: string | undefined | null, country: CountryCode | null): string | undefined {
  if (!name || !country) return undefined;
  return resolveCity(name, country)?.id ?? `${country.toLowerCase()}-${foldPlaceName(name).replace(/ /g, '-')}`;
}

/** The listed cities a name can mean, in any spelling and any country. */
export function citiesNamed(name: string): CityRecord[] {
  const key = foldPlaceName(name);
  return key ? CITIES.filter((city) => city.names.some((spelling) => foldPlaceName(spelling) === key)) : [];
}

/** Every spelling of the country or city a text names, in all our alphabets; none for other text. */
export function placeSpellings(text: string): string[] {
  const country = countryIndex.get(foldPlaceName(text));
  return [...(country ? COUNTRY_NAMES[country] : []), ...citiesNamed(text).flatMap((city) => city.names)];
}

export function haversineMetres(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}
