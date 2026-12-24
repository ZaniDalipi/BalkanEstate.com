import type { IProperty } from '../../../properties/models';
import { taxonomyTerms } from '../attributes/joinedValues';
import { nonResidentialTypeIn, wordsOf } from '../attributes/nonResidentialType';

/**
 * Property type lookup table covering Balkan vernacular.
 * Map external strings → IProperty.propertyType.
 */
const PROPERTY_TYPE_MAP: Record<string, IProperty['propertyType']> = {
  apartment: 'apartment', stan: 'apartment', apartman: 'apartment', diamerisma: 'apartment',
  flat: 'apartment', appartement: 'apartment', wohnung: 'apartment',
  studio: 'apartment', garsonjera: 'apartment', garsonijera: 'apartment',
  jednosoban: 'apartment', dvosoban: 'apartment', trosoban: 'apartment',
  penthouse: 'villa', attic: 'villa',
  house: 'house', kuca: 'house', kuća: 'house', vivienda: 'house', maison: 'house', haus: 'house',
  bungalow: 'house', chalet: 'house', cottage: 'house', farmhouse: 'house',
  kuće: 'house', kuce: 'house', vikendica: 'house', vikendice: 'house', prizemnica: 'house',
  villa: 'villa', vila: 'villa', vil: 'villa', mansion: 'villa',
  land: 'land', zemljiste: 'land', zemljište: 'land', plac: 'land', plot: 'land', terreno: 'land',
  parcel: 'land', parcela: 'land', teren: 'land', njiva: 'land',
  zemljišta: 'land', zemljista: 'land', oranica: 'land', oranice: 'land', voćnjak: 'land', vocnjak: 'land',
  // Garages and business premises have their own types; their words live in
  // `nonResidentialType` and are tried only after every word above.
  room: 'other', soba: 'other', kamer: 'other',
};

const LISTING_TYPE_MAP: Record<string, IProperty['listingType']> = {
  // English
  sale: 'sale', forsale: 'sale', for_sale: 'sale',
  // Croatian / Bosnian / Serbian
  prodaja: 'sale', prodaje: 'sale', kupoprodaja: 'sale',
  // Romanian
  vanzare: 'sale', devanzare: 'sale',
  // Albanian
  shitje: 'sale',
  // Greek
  πωληση: 'sale', πωλειται: 'sale',
  // Hungarian
  elado: 'sale', eladas: 'sale',
  // German
  kauf: 'sale', kaufen: 'sale', verkauf: 'sale',
  // Bulgarian / Macedonian (Cyrillic)
  продажба: 'sale', продажа: 'sale',
  // Rent / English
  rent: 'rent', rental: 'rent', rentals: 'rent', forrent: 'rent', for_rent: 'rent', lease: 'rent',
  // schema.org / GoodRelations businessFunction: …#Sell, …#LeaseOut
  sell: 'sale',
  // Croatian / Bosnian / Serbian
  najam: 'rent', iznajmljivanje: 'rent', zakup: 'rent',
  // Romanian
  inchiriere: 'rent', chirii: 'rent',
  // Albanian
  qira: 'rent',
  // Greek
  ενοικιο: 'rent', ενοικιαση: 'rent',
  // Hungarian
  kiado: 'rent', berlet: 'rent',
  // German
  miete: 'rent', vermieten: 'rent', mietung: 'rent',
  // Bulgarian / Macedonian
  наем: 'rent', 'под наем': 'rent', кирија: 'rent',
};

export const RENT_PRICE_HINTS = /(\/\s*mo|\/\s*month|month\b|mes\.|mesec|mjesec|m(jese|ese)čno|monatlich|monat\b|μήνα|po mesecu|par\s+mois|al\s+mes|affitto|loyer|aluguel|kira\b|bérlet)/i;

const mapPropertyType = (raw: unknown): IProperty['propertyType'] | undefined => {
  if (!raw) return undefined;
  const key = String(raw).toLowerCase().trim();
  if (PROPERTY_TYPE_MAP[key]) return PROPERTY_TYPE_MAP[key];
  // Whole words first, homes and plots before garages and premises: "Stan sa
  // garažom" is a flat, and "Parking place" a garage rather than the plot its
  // "plac" would make it below.
  const named = residentialTypeFromWords(key) ?? nonResidentialTypeIn(key);
  if (named) return named;
  // Then parts of words, for compounds such as "Eigentumswohnung".
  for (const [needle, val] of Object.entries(PROPERTY_TYPE_MAP)) {
    if (key.includes(needle)) return val;
  }
  return undefined;
};

/** Plural and Albanian / Romanian / Greek forms that appear in listing titles. */
const TITLE_TYPE_WORDS: Record<string, IProperty['propertyType']> = {
  apartments: 'apartment', apartmani: 'apartment', apartamente: 'apartment', apartament: 'apartment',
  apartamentet: 'apartment', stanovi: 'apartment', banese: 'apartment', banesa: 'apartment', studios: 'apartment',
  flats: 'apartment', diamerismata: 'apartment', penthouses: 'villa',
  houses: 'house', kuce: 'house', kuca: 'house', shtepi: 'house', shtepia: 'house', casa: 'house', spiti: 'house',
  villas: 'villa', vile: 'villa', vila: 'villa', villa: 'villa',
  plots: 'land', lands: 'land', toka: 'land', truall: 'land', zemljiste: 'land', zemljista: 'land', teren: 'land', imanje: 'land',
};

/**
 * Property type named by a whole word in a title or description
 * ("VILA S BAZENOM", "Apartments for sale in…", "Banjole kuća"). Whole words
 * only — "stan" must not match "stanje" or "Istanbul".
 */
export const propertyTypeFromText = (text: unknown): IProperty['propertyType'] | undefined =>
  // Garages and premises only once no home or plot is named: "Novogradnja,
  // garaža, stan 65m2" is a flat.
  residentialTypeFromWords(text) ?? nonResidentialTypeIn(text);

/** The first home or plot named by a whole word, if any. */
const residentialTypeFromWords = (text: unknown): IProperty['propertyType'] | undefined => {
  if (typeof text !== 'string' || !text) return undefined;
  for (const w of wordsOf(text)) {
    const hit = TITLE_TYPE_WORDS[w] ?? PROPERTY_TYPE_MAP[w];
    if (hit && hit !== 'other') return hit;
  }
  return undefined;
};

export const mapListingType = (raw: unknown): IProperty['listingType'] | undefined => {
  if (!raw) return undefined;
  const key = String(raw).toLowerCase().replace(/\s+/g, '');
  if (LISTING_TYPE_MAP[key]) return LISTING_TYPE_MAP[key];
  for (const [needle, val] of Object.entries(LISTING_TYPE_MAP)) {
    if (key.includes(needle)) return val;
  }
  return undefined;
};

/** The kind of property: the source's own type, else a type word in the title or description. */
export const resolvePropertyType = (mapped: Record<string, unknown>): IProperty['propertyType'] | undefined =>
  // schema.org may give several types: ["RealEstateListing", "Apartment"];
  // a WordPress export gives its categories: "Stambeni prostori>Stanovi|…".
  [mapped.propertyType].flat().flatMap((t) => (typeof t === 'string' ? taxonomyTerms(t) : [t])).map(mapPropertyType).find(Boolean)
  ?? propertyTypeFromText(mapped.title)
  ?? propertyTypeFromText(typeof mapped.description === 'string' ? mapped.description.slice(0, 300) : undefined);

/** Sale or rent when the source says so (not the default the import falls back on). */
export const explicitListingType = (mapped: Record<string, unknown>): IProperty['listingType'] | undefined =>
  mapListingType(mapped.listingType);
