import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getCountryCode, searchLocalities, type Coordinates } from '@/shared/geo';
import { createSessionToken, isPlacesAvailable } from '@/shared/places';
import {
  DEBOUNCE_MS,
  MIN_QUERY_LENGTH,
  finalSuggestions,
  fromLocality,
  labelContext,
  needsGeocoder,
  storedLocation,
  suggestionAddress,
  type LocationSuggestion,
  type ResolvedLocation,
} from '../../domain/locationSuggestions';
import { geocoderSuggestions, googleSuggestions, placeCoordinates } from '../../data/locationSuggestionsApi';
import { cityPlaceSuggestions } from '../flows/cityPlaceSuggestions';

/**
 * Location search for the listing map picker.
 *
 * Three sources, best-first, merged and de-duplicated:
 *   1. the app's own places — the cities of `BALKAN_LOCATIONS` and the curated
 *      locality gazetteer, the same index the site-wide search box uses —
 *      instant, offline, and the only source guaranteed to know the villages
 *      this app lists in;
 *   2. Google Places autocomplete — broad coverage, biased to the chosen city;
 *   3. the Nominatim proxy — the fallback when no Places key is configured.
 *
 * The labels, the merge and the stored address live in
 * `domain/locationSuggestions`; the remote calls in `data/locationSuggestionsApi`.
 */

export type { SuggestionSource, LocationSuggestion, ResolvedLocation } from '../../domain/locationSuggestions';
export { MIN_QUERY_LENGTH };

export interface UseLocationSearchOptions {
  country?: string;
  city?: string;
  /** Centre the search is biased towards, and measured from. */
  cityCentre?: Coordinates | null;
}

/** Moved to the shared geo module (P3-B6c); re-exported so the seller's API stays the same. */
export { getCountryCode };

export const useLocationSearch = ({
  country,
  city,
  cityCentre,
}: UseLocationSearchOptions) => {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // A Places session token groups a run of keystrokes with the detail lookup
  // that follows into a single billed session. It is consumed on select.
  const sessionTokenRef = useRef<unknown>(undefined);
  // Guards against a slow earlier request overwriting a newer one's results.
  const requestIdRef = useRef(0);

  const countryCode = getCountryCode(country);
  const centreLat = cityCentre?.lat;
  const centreLng = cityCentre?.lng;

  const centre = useMemo<Coordinates | null>(
    () => (Number.isFinite(centreLat) && Number.isFinite(centreLng)
      ? { lat: centreLat as number, lng: centreLng as number }
      : null),
    [centreLat, centreLng]
  );

  const gather = useCallback(
    async (trimmedQuery: string): Promise<LocationSuggestion[]> => {
      const context = labelContext(city, country);
      const remote = { countryCode, centre, context };

      // A city outranks a village of the same name, as in the search box.
      const cityMatches: LocationSuggestion[] = cityPlaceSuggestions(trimmedQuery, { country, near: centre, limit: 3 })
        .map((place) => ({ ...place, source: 'local' }));
      const localMatches = searchLocalities(trimmedQuery, { country, city, near: centre, maxResults: 5 })
        .map((match) => fromLocality(match, context));
      const results: LocationSuggestion[] = [...cityMatches, ...localMatches];

      if (isPlacesAvailable()) {
        if (!sessionTokenRef.current) sessionTokenRef.current = createSessionToken();
        results.push(...await googleSuggestions(trimmedQuery, remote, sessionTokenRef.current));
      }

      if (needsGeocoder(results.length, trimmedQuery)) {
        results.push(...await geocoderSuggestions(trimmedQuery, remote));
      }

      return finalSuggestions(results);
    },
    [country, city, centre, countryCode]
  );

  useEffect(() => {
    const trimmedQuery = query.trim();

    if (trimmedQuery.length < MIN_QUERY_LENGTH) {
      requestIdRef.current += 1; // Cancel any in-flight run.
      setSuggestions([]);
      setIsSearching(false);
      return;
    }

    const requestId = ++requestIdRef.current;
    setIsSearching(true);

    const timer = setTimeout(async () => {
      const results = await gather(trimmedQuery);
      if (requestId !== requestIdRef.current) return; // Superseded.
      setSuggestions(results);
      setIsSearching(false);
    }, DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [query, gather]);

  /**
   * Turn a suggestion into concrete coordinates and the address to store.
   * Google predictions carry no geometry, so they are resolved here; local and
   * OSM suggestions already have theirs and resolve without a round trip.
   */
  const resolveSuggestion = useCallback(
    async (suggestion: LocationSuggestion): Promise<ResolvedLocation | null> => {
      if (suggestion.placeId) {
        const place = await placeCoordinates(suggestion.placeId, sessionTokenRef.current);
        // The token is spent once a detail lookup uses it; the next keystroke
        // starts a new session.
        sessionTokenRef.current = undefined;

        if (place) return { lat: place.lat, lng: place.lng, address: suggestionAddress(suggestion) };
        // Detail lookup failed — fall through to any stored geometry below.
      }
      return storedLocation(suggestion);
    },
    []
  );

  const reset = useCallback(() => {
    requestIdRef.current += 1;
    setSuggestions([]);
    setIsSearching(false);
  }, []);

  return { query, setQuery, suggestions, isSearching, resolveSuggestion, reset };
};
