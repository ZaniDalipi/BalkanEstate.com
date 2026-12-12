/**
 * Field labels → the canonical field of our Property model.
 *
 * Every real-estate site names the same attributes differently ("Bathrooms",
 * "Kupatilo", "Banjo", "Μπάνιο", "num_bathrooms", <bathrooms>…). The labels
 * of each language live in `labels/` (one file per language, written as
 * sites write them); here they are folded (case, accents, spaces and
 * punctuation removed) into one lookup used for detail-page label/value
 * blocks and for the keys of structured JSON / XML feed records.
 */

import { buildLabelMap } from './labels';
import { foldText } from './textFold';

export type AttributeField =
  | 'price' | 'sqft' | 'plotSqm' | 'rooms' | 'beds' | 'baths' | 'livingRooms' | 'city'
  | 'address' | 'propertyType' | 'yearBuilt' | 'floor' | 'totalFloors' | 'parking'
  | 'furnishing' | 'heatingType' | 'condition' | 'viewType' | 'energyRating'
  | 'orientation' | 'distanceToSea' | 'distanceToCenter' | 'propertyId' | 'listingType'
  | 'lat' | 'lng' | 'country';

/**
 * A label folded for lookup: camelCase split, lower case, accents removed
 * (see foldText), separators and punctuation stripped. Keeps every script.
 */
export const normLabel = (s: string): string =>
  foldText(s.replace(/([a-z])([A-Z])/g, '$1 $2'))
    .replace(/[\s\-_./:()|]+/g, '')
    .replace(/[^\p{L}\d]/gu, '')
    .trim();

const built = buildLabelMap(normLabel);

/** Folded label → field, from every language in `labels/`. */
export const LABEL_MAP: Readonly<Record<string, AttributeField>> = built.map;

/** Labels two languages file under different fields (kept empty by a test). */
export const LABEL_CONFLICTS = built.conflicts;

/**
 * Keys that structured feeds (JSON APIs, XML exports such as Kyero/OpenImmo-
 * style files) use but that rarely appear as a visible label on a web page.
 * Consulted after LABEL_MAP.
 */
export const FEED_KEY_MAP: Readonly<Record<string, AttributeField>> = {
  // Price
  askingprice: 'price', saleprice: 'price', rentprice: 'price', priceeur: 'price', pricevalue: 'price',
  listprice: 'price', cijenaeur: 'price', cenaeur: 'price', monthlyrent: 'price',
  // Area
  sqm: 'sqft', m2: 'sqft', squaremeters: 'sqft', squaremetres: 'sqft', surfacearea: 'sqft',
  surfaceareabuilt: 'sqft', builtarea: 'sqft', livingspace: 'sqft', habitablesurface: 'sqft',
  kvadratura: 'sqft', kvadrata: 'sqft', usefularea: 'sqft', totalarea: 'sqft', floorsize: 'sqft',
  surfaceareaplot: 'plotSqm', plot: 'plotSqm', landsize: 'plotSqm', lot: 'plotSqm', plotsqm: 'plotSqm',
  // Rooms
  roomcount: 'rooms', numberofrooms: 'rooms', totalrooms: 'rooms', rooms: 'rooms',
  bed: 'beds', bedroomscount: 'beds', bedroomcount: 'beds', numberofbedrooms: 'beds', spavacesobe: 'beds',
  brojspavacihsoba: 'beds', bath: 'baths', bathroomcount: 'baths', numberofbathrooms: 'baths',
  kupaonice: 'baths', brojkupatila: 'baths', wc: 'baths', toilets: 'baths',
  livingroomcount: 'livingRooms', numberoflivingrooms: 'livingRooms', dnevnisoba: 'livingRooms',
  dnevniboravak: 'livingRooms',
  // Location
  town: 'city', municipality: 'city', locality: 'city', addresslocality: 'city', cityname: 'city',
  place: 'city', settlement: 'city', qytet: 'city', grad: 'city',
  street: 'address', streetaddress: 'address', address1: 'address', fulladdress: 'address',
  country: 'country', countrycode: 'country', addresscountry: 'country', drzava: 'country', zemlja: 'country',
  lat: 'lat', latitude: 'lat', geolat: 'lat', lng: 'lng', lon: 'lng', long: 'lng', longitude: 'lng', geolng: 'lng',
  // Building
  floornumber: 'floor', floorlevel: 'floor', level: 'floor', etaz: 'floor',
  floors: 'totalFloors', buildingfloors: 'totalFloors', storeys: 'totalFloors',
  yearofconstruction: 'yearBuilt', constructionyear: 'yearBuilt', godinaizgradnje: 'yearBuilt',
  garages: 'parking', parkingspace: 'parking', parkingplaces: 'parking', garagespaces: 'parking',
  energycertificate: 'energyRating', energy: 'energyRating',
  // Listing
  category: 'propertyType', propertycategory: 'propertyType', kind: 'propertyType', vrsta: 'propertyType',
  transaction: 'listingType', offer: 'listingType', purpose: 'listingType', contracttype: 'listingType',
  businessfunction: 'listingType', pricefreq: 'listingType',
  reference: 'propertyId', referencenumber: 'propertyId', refno: 'propertyId', externalid: 'propertyId',
};

const PREFIXES = ['numberof', 'noof', 'num', 'nr', 'no', 'count', 'broj', 'total', 'property', 'listing'];
const SUFFIXES = ['count', 'cnt', 'num', 'number', 'nr', 'total', 'qty', 'm2', 'sqm', 'eur', 'value', 'amount', 'text'];

const lookupFeedKey = (key: string): AttributeField | undefined => LABEL_MAP[key] ?? FEED_KEY_MAP[key];

/**
 * Canonical field for a label shown on a web page ("Broj kupatila",
 * "Bathrooms"), or undefined when unknown. Exact dictionary match only —
 * page text is noisy, so no guessing.
 */
export const fieldForLabel = (label: string): AttributeField | undefined => {
  const key = normLabel(label);
  return key ? LABEL_MAP[key] : undefined;
};

/**
 * Canonical field for a key in a structured feed record (JSON or XML).
 * Also knows feed-only keys and naming styles like `num_bathrooms`,
 * `bedroomsCount`, `area_m2` or `price_eur`, by trying the key with a common
 * prefix / suffix removed.
 */
export const fieldForFeedKey = (name: string): AttributeField | undefined => {
  const key = normLabel(name);
  if (!key || key.length > 40) return undefined;
  const exact = lookupFeedKey(key);
  if (exact) return exact;
  const stems = [key];
  for (const suf of SUFFIXES) {
    if (key.endsWith(suf) && key.length > suf.length + 2) stems.push(key.slice(0, -suf.length));
  }
  for (const stem of stems) {
    const hit = lookupFeedKey(stem);
    if (hit) return hit;
    for (const pre of PREFIXES) {
      if (stem.startsWith(pre) && stem.length > pre.length + 2) {
        const both = lookupFeedKey(stem.slice(pre.length));
        if (both) return both;
      }
    }
  }
  return undefined;
};
