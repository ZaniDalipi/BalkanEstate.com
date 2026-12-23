/**
 * The universal search box's suggestions, built from what each source
 * returned: the query itself, places (the app's own, then remote), listings,
 * and recent searches when nothing is typed.
 */
import type { Property } from '@/src/shared/types';
import { formatPropertyPlace } from '@/src/shared/geo';
import { createSearchIndex, type ParsedQuery } from '@/src/shared/search';
import type { IndexedPlace } from './places';
import type { PlaceSuggestion, PropertySuggestion, QuerySuggestion, Suggestion, SuggestionGroup } from './suggestion';

export const MAX_PLACES = 5;
export const MAX_PROPERTIES = 4;
export const MAX_RECENTS = 4;

/**
 * Listings are searched on the fields a person actually types: where it is,
 * what it is called, and the reference number off a flyer. The description is
 * in there at a low weight so "sea view" finds something, without letting a
 * long description outrank a title.
 */
export const buildPropertyIndex = (properties: readonly Property[]) =>
  createSearchIndex(properties, {
    fields: [
      { key: 'title', value: (property) => property.title, weight: 3 },
      { key: 'address', value: (property) => property.address, weight: 2.5 },
      { key: 'city', value: (property) => property.city, weight: 2 },
      { key: 'country', value: (property) => property.country, weight: 1 },
      { key: 'reference', value: (property) => [property.propertyId, property.id], weight: 3 },
      { key: 'type', value: (property) => property.propertyType, weight: 1 },
      { key: 'amenities', value: (property) => property.amenities, weight: 0.6 },
      { key: 'description', value: (property) => property.description, weight: 0.4 },
    ],
    // A listing people look at is a listing people mean. Capped well below a
    // tier gap so popularity never outranks a better textual match.
    boost: (property) => Math.min(30, Math.log10((property.views ?? 0) + 1) * 10),
  });

export const placeToSuggestion = (place: IndexedPlace, distanceKm?: number): PlaceSuggestion => ({
  id: place.id,
  type: 'place',
  title: place.label.primary,
  subtitle: place.label.secondary,
  place,
  searchValue: place.searchValue,
  lat: place.lat,
  lng: place.lng,
  zoom: place.zoom,
  source: 'local',
  distanceKm,
});

export const propertyToSuggestion = (property: Property): PropertySuggestion => {
  const label = formatPropertyPlace(property);
  return {
    id: `property:${property.id}`,
    type: 'property',
    title: property.title?.trim() || label.primary || label.full,
    subtitle: label.full,
    property,
  };
};

/** A short description of what a parsed sentence will actually filter by. */
export const describeIntent = (parsed: ParsedQuery): string | undefined => {
  const { intent } = parsed;
  const parts: string[] = [];

  if (intent.beds) parts.push(`${intent.beds}+ bed`);
  if (intent.baths) parts.push(`${intent.baths}+ bath`);
  if (intent.propertyType) parts.push(intent.propertyType.replace('-', ' '));
  if (intent.listingType) parts.push(`for ${intent.listingType}`);
  if (intent.minPrice && intent.maxPrice) {
    parts.push(`€${intent.minPrice.toLocaleString()}–€${intent.maxPrice.toLocaleString()}`);
  } else if (intent.maxPrice) {
    parts.push(`under €${intent.maxPrice.toLocaleString()}`);
  } else if (intent.minPrice) {
    parts.push(`over €${intent.minPrice.toLocaleString()}`);
  }
  if (intent.minSqft) parts.push(`${intent.minSqft}m²+`);
  if (intent.hasPool) parts.push('pool');
  if (intent.seaView) parts.push('sea view');
  if (intent.hasGarden) parts.push('garden');
  if (intent.hasParking) parts.push('parking');
  if (intent.hasBalcony) parts.push('balcony');
  if (intent.hasTerrace) parts.push('terrace');
  if (intent.hasBasement) parts.push('basement');
  if (intent.furnished) parts.push('furnished');

  return parts.length > 0 ? parts.join(' · ') : undefined;
};

/**
 * Keeps the candidates with a title whose search value is not taken yet
 * (case-insensitive), marking each kept one as taken; at most `MAX_PLACES`.
 */
export function keepNewPlaces(candidates: PlaceSuggestion[], taken: Set<string>): PlaceSuggestion[] {
  const kept: PlaceSuggestion[] = [];
  for (const candidate of candidates) {
    const key = candidate.searchValue.toLowerCase();
    if (!candidate.title || taken.has(key)) continue;
    taken.add(key);
    kept.push(candidate);
  }
  return kept.slice(0, MAX_PLACES);
}

/**
 * The grouped list the box shows.
 *
 * - Nothing typed: the recent searches (up to 4), the way Google does on focus; or nothing.
 * - Otherwise: the query itself first (it is what Enter does, and when the
 *   sentence was understood it says so), then places (own, then remote; up to 5),
 *   then listings.
 */
export function assembleGroups(input: {
  trimmed: string;
  parsed: ParsedQuery;
  recents: readonly { text: string }[];
  localPlaces: readonly { place: IndexedPlace; distanceKm?: number }[];
  remote: readonly PlaceSuggestion[];
  propertyMatches: readonly { doc: Property }[];
}): SuggestionGroup[] {
  const { trimmed, parsed, recents, localPlaces, remote, propertyMatches } = input;
  if (!trimmed) {
    if (recents.length === 0) return [];
    return [{
      labelKey: 'search:suggestions.recent',
      suggestions: recents.slice(0, MAX_RECENTS).map((entry, index) => ({
        id: `recent:${index}:${entry.text}`,
        type: 'recent' as const,
        title: entry.text,
        text: entry.text,
      })),
    }];
  }

  const runQuery: QuerySuggestion = {
    id: `query:${trimmed}`,
    type: 'query',
    title: trimmed,
    subtitle: describeIntent(parsed),
    text: trimmed,
    intent: parsed.hasIntent ? parsed.intent : undefined,
  };
  const assembled: SuggestionGroup[] = [{ labelKey: '', suggestions: [runQuery] }];

  const places: Suggestion[] = [
    ...localPlaces.map((result) => placeToSuggestion(result.place, result.distanceKm)),
    ...remote,
  ].slice(0, MAX_PLACES);
  if (places.length > 0) assembled.push({ labelKey: 'search:suggestions.places', suggestions: places });

  if (propertyMatches.length > 0) {
    assembled.push({
      labelKey: 'search:suggestions.listings',
      suggestions: propertyMatches.map((result) => propertyToSuggestion(result.doc)),
    });
  }
  return assembled;
}
