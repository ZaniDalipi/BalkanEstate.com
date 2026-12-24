/**
 * The one search box.
 *
 * Everything the app lets a person look for answers the same box: a country,
 * a city, a village, a live listing, or a sentence describing what they want.
 * The results come back grouped and ranked, and the local ones — places and
 * listings the browser already holds — arrive on the same keystroke that
 * produced them. The geocoder is asked only when the app's own places did not
 * answer well, and its results are folded into the same list when they land.
 *
 * That ordering is the whole trick: a search box that answers instantly and
 * then quietly gets better feels like Google. One that waits 500ms for a
 * network round trip before showing anything feels like a form.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Property } from '@/src/shared/types/models';
import type { Coordinates } from '@/shared/geo';
import { resolvePlaceDetails } from '@/shared/places';
import { useGoogleMapLoader } from '@/src/features/map';
import { validateSearchQuery } from '@/shared/utils/validation';
import { parseSearchQuery, type ParsedQuery } from '@/shared/search';
import { searchPlaces } from '../../../domain/places';
import { assembleGroups, buildPropertyIndex, MAX_PLACES, MAX_PROPERTIES } from '../../../domain/suggestionBuild';
import { getRecentSearches, type RecentSearch } from '../../../data/recentSearches';
import { gatherRemotePlaces, type PlacesSession } from '../../../data/remotePlaces';
import type { PlaceSuggestion, Suggestion, SuggestionGroup } from '../../../domain/suggestion';

/** Local sources answer from memory; only the remote ones need a debounce. */
const REMOTE_DEBOUNCE_MS = 220;
/** Both Places and Nominatim reject anything shorter. */
const MIN_REMOTE_QUERY_LENGTH = 3;
/** Below this many local places, ask the remote sources as well. */
const THIN_PLACE_RESULTS = 3;

export interface UseUniversalSearchOptions {
  /** Live text in the box. */
  query: string;
  /** Listings to search — usually whatever the page has already loaded. */
  properties?: readonly Property[];
  /** Restrict places to one country (stored name or ISO code). */
  country?: string;
  /** Bias place ranking towards here — the map centre, or the user. */
  near?: Coordinates | null;
  /** False while the box is closed, so nothing is computed or fetched. */
  enabled?: boolean;
  /**
   * Ask Google Places, then the geocoder, for what the app's own gazetteer
   * does not hold — businesses, residences, buildings, streets.
   */
  useRemoteSources?: boolean;
}

export interface UniversalSearchState {
  /**
   * Turn a picked suggestion into coordinates.
   *
   * Google Places rows carry no geometry — fetching it is a second billed
   * call — so it is resolved here, when a row is actually chosen. Every other
   * kind of suggestion already has its coordinates and resolves without a
   * round trip. Resolves to `null` when the lookup fails, which the caller
   * reports rather than silently ignoring.
   */
  resolvePlace: (suggestion: PlaceSuggestion) => Promise<Coordinates | null>;
  /** Ranked, grouped, ready to render. */
  groups: SuggestionGroup[];
  /** The same suggestions, flat and in display order, for keyboard nav. */
  suggestions: Suggestion[];
  /** What the engine understood the query to mean. */
  parsed: ParsedQuery;
  /** True while the geocoder round trip is in flight. */
  isSearching: boolean;
  recents: RecentSearch[];
  refreshRecents: () => void;
}

export const useUniversalSearch = ({
  query,
  properties = [],
  country,
  near,
  enabled = true,
  useRemoteSources = true,
}: UseUniversalSearchOptions): UniversalSearchState => {
  const [remote, setRemote] = useState<PlaceSuggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [recents, setRecents] = useState<RecentSearch[]>([]);
  // Guards against a slow earlier request overwriting a newer one's results.
  const requestIdRef = useRef(0);
  // A Places session token groups a run of keystrokes with the detail lookup
  // that follows into one billed session. It is spent on select.
  const sessionRef = useRef<PlacesSession>({ token: undefined });

  // The Places library rides on the Maps script the app already loads for its
  // maps. Asking for it here too means the box works on pages that have no
  // map — the home hero, the filter panel — and the loader is shared, so this
  // never loads the script twice.
  useGoogleMapLoader();

  const refreshRecents = useCallback(() => setRecents(getRecentSearches()), []);
  useEffect(() => {
    if (enabled) refreshRecents();
  }, [enabled, refreshRecents]);

  // The search box is a system boundary: what arrives here is raw user input
  // that goes on to a third-party API and into a saved search. It is
  // sanitised and length-capped once, here, rather than at each source.
  const trimmed = useMemo(() => validateSearchQuery(query).sanitized.trim(), [query]);
  const parsed = useMemo(() => parseSearchQuery(trimmed), [trimmed]);
  // The place-name part of the query — "villa in Budva under 300k" searches
  // places for "Budva", not for the whole sentence.
  const placeQuery = parsed.text.trim() || trimmed;

  const propertyIndex = useMemo(() => buildPropertyIndex(properties), [properties]);
  const localPlaces = useMemo(() => {
    if (!enabled || placeQuery.length < 2) return [];
    return searchPlaces(placeQuery, { limit: MAX_PLACES, country, near });
  }, [enabled, placeQuery, country, near]);
  const propertyMatches = useMemo(() => {
    if (!enabled || trimmed.length < 2) return [];
    // The full query, not just the place part: a listing can answer "3 bed
    // Budva" on its title alone.
    return propertyIndex.search(trimmed, { limit: MAX_PROPERTIES, requireAllTerms: false, minScore: 80 });
  }, [enabled, trimmed, propertyIndex]);

  // Remote fill-in, asked only when the local sources came back thin: that
  // keeps a search for a city the app already knows off the network — and,
  // for Places, off the bill.
  useEffect(() => {
    const cancel = () => {
      requestIdRef.current += 1;
      setRemote([]);
      setIsSearching(false);
    };
    if (!enabled || !useRemoteSources || placeQuery.length < MIN_REMOTE_QUERY_LENGTH) return cancel();
    if (localPlaces.length >= THIN_PLACE_RESULTS) return cancel();

    const requestId = ++requestIdRef.current;
    setIsSearching(true);
    const timer = setTimeout(async () => {
      const suggestions = await gatherRemotePlaces(placeQuery, {
        country,
        near,
        session: sessionRef.current,
        taken: new Set(localPlaces.map((result) => result.place.searchValue.toLowerCase())),
        isCurrent: () => requestId === requestIdRef.current,
      });
      if (requestId !== requestIdRef.current) return; // Superseded.
      setRemote(suggestions);
      setIsSearching(false);
    }, REMOTE_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [enabled, useRemoteSources, placeQuery, localPlaces, country, near]);

  const groups = useMemo<SuggestionGroup[]>(() => {
    if (!enabled) return [];
    return assembleGroups({ trimmed, parsed, recents, localPlaces, remote, propertyMatches });
  }, [enabled, trimmed, parsed, recents, localPlaces, remote, propertyMatches]);

  const resolvePlace = useCallback(async (suggestion: PlaceSuggestion): Promise<Coordinates | null> => {
    if (suggestion.placeId) {
      const place = await resolvePlaceDetails(suggestion.placeId, sessionRef.current.token);
      // The token is spent once a detail lookup uses it; the next keystroke
      // starts a new session.
      sessionRef.current.token = undefined;
      if (place) return { lat: place.lat, lng: place.lng };
      // The lookup failed — fall through to any geometry the row carries.
    }
    if (!Number.isFinite(suggestion.lat) || !Number.isFinite(suggestion.lng)) return null;
    return { lat: suggestion.lat as number, lng: suggestion.lng as number };
  }, []);

  const suggestions = useMemo(() => groups.flatMap((group) => group.suggestions), [groups]);

  return { groups, suggestions, parsed, isSearching, recents, refreshRecents, resolvePlace };
};
