/**
 * What the app's own gazetteer cannot know: businesses, residences,
 * buildings, streets. Google Places first (the source Google Maps' own box
 * uses), then the Nominatim proxy for installations with no Maps key.
 *
 * Every provider resolves to `[]` rather than throwing: a quota error, a
 * missing key or a dead network is a thinner suggestion list, not a broken
 * search box.
 */
import { getZoomFromBoundingBox, searchLocation } from '@/services/osmService';
import {
  formatGeocodedPlace, formatPlaceLabel, isSupportedCountryCode, placeSearchValue, type Coordinates,
} from '@/shared/geo';
import { createSessionToken, fetchPlacePredictions, isPlacesAvailable } from '@/shared/places';
import { getCountryCode } from '@/src/features/seller';
import { keepNewPlaces } from '../domain/suggestionBuild';
import type { PlaceSuggestion } from '../domain/suggestion';

/** The Places session: one token groups a run of keystrokes with the detail lookup that follows. */
export interface PlacesSession { token: unknown }

/**
 * Ask the remote sources, best first, and stop as soon as one answers.
 * `isCurrent` says whether this request is still the latest; a superseded
 * one gives up with `[]`. `taken` holds the search values already shown.
 */
export async function gatherRemotePlaces(query: string, opts: {
  country?: string;
  near?: Coordinates | null;
  session: PlacesSession;
  taken: Set<string>;
  isCurrent: () => boolean;
}): Promise<PlaceSuggestion[]> {
  const { country, near, session, taken, isCurrent } = opts;

  if (isPlacesAvailable()) {
    if (!session.token) session.token = createSessionToken();
    const predictions = await fetchPlacePredictions(query, {
      countryCode: getCountryCode(country),
      origin: near,
      biasRadiusKm: 50,
      sessionToken: session.token,
    });
    if (!isCurrent()) return [];

    // No filtering here: the request itself was restricted to the covered
    // countries by ISO code, so Google has already done it.
    const fromPlaces = keepNewPlaces(predictions.map((prediction) => {
      // Google's secondary line is already "<city>, <country>" for a Balkan
      // result, but it can run longer; the formatter trims it to the app's shape.
      const [city, ...rest] = prediction.subtitle.split(',').map((part) => part.trim());
      const label = formatPlaceLabel({ name: prediction.title, city, country: rest.length > 0 ? rest[rest.length - 1] : undefined });
      return {
        id: `places:${prediction.placeId}`,
        type: 'place' as const,
        title: label.primary,
        subtitle: label.secondary,
        searchValue: label.full,
        placeId: prediction.placeId,
        // Coordinates cost a second billed call: resolved when the row is picked.
        source: 'places' as const,
        distanceKm: prediction.distanceKm,
      };
    }), taken);
    if (fromPlaces.length > 0) return fromPlaces;
  }

  const results = await searchLocation(query, undefined, { near, radiusKm: 100 });
  if (!isCurrent()) return [];

  return keepNewPlaces(results.flatMap((result) => {
    // The proxy restricts by country code already; this is the backstop, read
    // from the code the geocoder returns rather than the country's name.
    if (!isSupportedCountryCode(result.address?.country_code)) return [];
    const label = formatGeocodedPlace(result);
    const lat = Number.parseFloat(result.lat);
    const lng = Number.parseFloat(result.lon);
    if (!label.primary || !Number.isFinite(lat) || !Number.isFinite(lng)) return [];
    return [{
      id: `geocoder:${result.place_id}`,
      type: 'place' as const,
      title: label.primary,
      subtitle: label.secondary,
      searchValue: placeSearchValue(label),
      lat,
      lng,
      zoom: result.boundingbox ? getZoomFromBoundingBox(result.boundingbox) : undefined,
      boundingbox: result.boundingbox,
      source: 'geocoder' as const,
    }];
  }), taken);
}
