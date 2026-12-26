/**
 * What can be searched for about one listing: every attribute it has, as words
 * in the visitor's language and in English, its numbers next to their names
 * ("2 bedrooms", "floor 3"), and its sizes. Pure.
 */

import type { Property } from '@/types';
import { getCountryData } from '@/src/shared/geo/countries';
import { ATTRIBUTE_DISPLAY } from '@/src/shared/property/attributeDisplay';
import { isAreaAttribute, TYPE_ATTRIBUTES, type TypeAttribute } from '@/src/shared/property/typeAttributes';
import { foldText } from '@/src/shared/search';
import { cityNames } from './localCityNames';
import { tidyText } from './searchText';

/** A translation in the visitor's language: a full key and its English text. */
export type Say = (key: string, english: string) => string;

export interface ListingFacts {
  /** Folded facts, each between bars, so a phrase never runs from one into the next. */
  words: string;
  /** The description, folded; long, so only looked at when the facts say nothing. */
  story: string;
  /** Every size the listing gives, in whole m². */
  areas: number[];
}

/** What people call bedrooms besides the label itself. */
const ROOMS = ['rooms', 'room', 'br', 'dhoma', 'soba', 'sobe', 'соби', 'стаи', 'camere', 'δωμάτια'];

/** The other names one count goes by, singular and short. */
const ALSO: Partial<Record<TypeAttribute, readonly [key: string, english: string][]>> = {
  beds: [['property:features.bedroom', 'Bedroom'], ['property:features.beds', 'Beds'], ['property:features.bed', 'Bed']],
  baths: [['property:features.bathroom', 'Bathroom'], ['property:features.baths', 'Baths'], ['property:features.bath', 'Bath']],
  livingRooms: [['property:features.livingRoom', 'Living room']],
};

/** Flags and counts that mean "it has one". */
const HAS: [has: (p: Property) => unknown, key: string, english: string][] = [
  [(p) => p.hasBalcony || p.balconies, 'property:amenities.balcony', 'Balcony'],
  [(p) => p.terraces, 'property:amenities.terrace', 'Terrace'],
  [(p) => p.hasGarden, 'property:amenities.garden', 'Garden'],
  [(p) => p.hasElevator, 'property:amenities.elevator', 'Elevator lift'],
  [(p) => p.hasSecurity, 'property:amenities.security', 'Security'],
  [(p) => p.hasAirConditioning, 'property:amenities.airConditioning', 'Air conditioning AC klima'],
  [(p) => p.hasPool, 'property:amenities.pool', 'Swimming pool'],
  [(p) => p.petsAllowed, 'property:amenities.petFriendly', 'Pets allowed pet friendly'],
  [(p) => p.isNegotiable, 'property:byNegotiation', 'By negotiation'],
  [(p) => p.hasDiscount, 'property:status.priceReduced', 'Price reduced'],
];

const both = (say: Say, key: string, english: string): string[] => {
  const local = say(key, english);
  return local === english ? [english] : [local, english];
};

const spaced = (value: string): string => value.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/-/g, ' ');

/** The names of a counted attribute. */
const countNames = (attribute: TypeAttribute, say: Say): string[] => {
  const { key, fallback } = ATTRIBUTE_DISPLAY[attribute];
  const names = [[`property:${key}`, fallback] as const, ...(ALSO[attribute] ?? [])].flatMap(([k, english]) => both(say, k, english));
  return attribute === 'beds' ? [...names, ...ROOMS] : names;
};

const COUNTED = TYPE_ATTRIBUTES.filter((attribute) => attribute !== 'parkingType' && !isAreaAttribute(attribute));

/** Every word that can follow a number of rooms, floors and the like. */
export const countVocabulary = (say: Say): Set<string> =>
  new Set(COUNTED.flatMap((attribute) => countNames(attribute, say)).flatMap((name) => foldText(name).split(' ')));

function counts(property: Property, say: Say): string[] {
  return COUNTED.flatMap((attribute) => {
    const value = Number(property[attribute]);
    if (!Number.isFinite(value) || value <= 0) return [];
    const names = countNames(attribute, say);
    // "floor 3" is also said that way round.
    return names.flatMap((name) => (attribute === 'floorNumber' ? [`${value} ${name}`, `${name} ${value}`] : [`${value} ${name}`]));
  });
}

/** One of a fixed list of values ("heat-pump"), by its label. */
const choice = (value: string | undefined, group: string, say: Say): string[] =>
  value && value !== 'any' && value !== 'none' ? both(say, `${group}.${value}`, spaced(value)) : [];

const areasOf = (property: Property): number[] =>
  [property.sqft, ...TYPE_ATTRIBUTES.filter(isAreaAttribute).map((attribute) => property[attribute])]
    .map((area) => Math.round(Number(area)))
    .filter((area) => area > 0);

export function listingFacts(property: Property, say: Say): ListingFacts {
  const country = getCountryData(property.country ?? '');
  const underConstruction = property.constructionStatus === 'under-construction';
  const facts: (string | number | undefined | null)[] = [
    property.title,
    property.address,
    property.city,
    ...cityNames(property.city ?? ''),
    property.country,
    ...(country ? both(say, `common:countryByCode.${country.code}`, country.name) : []),
    property.propertyId,
    ...choice(property.propertyType, 'property:types', say),
    ...(property.listingType === 'rent' ? both(say, 'property:forRent', 'For rent rental') : both(say, 'property:forSale', 'For sale')),
    ...(property.status === 'sold' ? both(say, 'property:sold', 'Sold') : []),
    ...(property.status === 'rented' ? both(say, 'property:rented', 'Rented') : []),
    ...(underConstruction ? both(say, 'property:features.underConstruction', 'Under construction new build') : []),
    ...choice(property.furnishing, 'search:furnishingOptions', say),
    ...choice(property.heatingType, 'search:heatingOptions', say),
    ...choice(property.condition, 'search:conditionOptions', say),
    ...choice(property.viewType, 'search:viewOptions', say).map((view) => `${view} view`),
    ...choice(property.orientation, 'search:orientationOptions', say),
    ...choice(property.parkingType, 'property:details.parkingTypes', say),
    ...(property.energyRating && property.energyRating !== 'any'
      ? both(say, 'property:details.energyRating', 'Energy rating class').map((name) => `${name} ${property.energyRating}`)
      : []),
    ...HAS.flatMap(([has, key, english]) => (has(property) ? both(say, key, english) : [])),
    ...counts(property, say),
    ...[property.amenities, property.specialFeatures, property.materials].flatMap((list) => (Array.isArray(list) ? list : [])),
    ...(property.yearBuilt ? both(say, 'property:features.yearBuilt', 'Built').map((name) => `${name} ${property.yearBuilt}`) : []),
    property.price > 0 ? property.price : null,
    property.beds && property.livingRooms ? `${property.beds}+${property.livingRooms}` : null,
    property.seller?.name,
  ];

  const folded = new Set(facts.map((fact) => (fact === undefined || fact === null ? '' : tidyText(String(fact)))).filter(Boolean));
  return { words: ` ${[...folded].join(' | ')} `, story: ` ${tidyText(property.description ?? '')} `, areas: areasOf(property) };
}
