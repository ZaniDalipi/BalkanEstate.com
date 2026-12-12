/**
 * Location suggestions for the listing map picker: the shape every source is
 * turned into, the labels, the merge and the address stored on select.
 * No React, no fetch — the hook and data/locationSuggestionsApi call these.
 */
import {
    canonicalPlaceName,
    formatGeocodedPlace,
    formatPlace,
    formatPlaceLabel,
    haversineDistanceKm,
    isSupportedCountryCode,
    normalizePlaceName,
    type Coordinates,
    type LocalityMatch,
} from '@/src/shared/geo';

export type SuggestionSource = 'local' | 'google' | 'osm';

export interface LocationSuggestion {
    id: string;
    /** Primary line — the place name. */
    title: string;
    /** Secondary line — administrative context. */
    subtitle: string;
    source: SuggestionSource;
    /** Known up front for local and OSM results; resolved on demand for Google. */
    lat?: number;
    lng?: number;
    placeId?: string;
    distanceKm?: number;
}

export interface ResolvedLocation {
    lat: number;
    lng: number;
    address: string;
}

/** The city and country every label is written against. */
export type LabelContext = NonNullable<NonNullable<Parameters<typeof formatPlace>[1]>['context']>;
type GeocodedPlace = Parameters<typeof formatGeocodedPlace>[0];

/** A Google Places prediction (see src/shared/places). */
export interface PredictionLike { placeId: string; title: string; subtitle: string; distanceKm?: number }
/** A Nominatim row as the OSM proxy returns it. */
export type GeocoderRowLike = GeocodedPlace & {
    place_id: number | string;
    lat: string;
    lon: string;
    address?: (GeocodedPlace['address'] & { country_code?: string }) | null;
};

export const MIN_QUERY_LENGTH = 2;
/** Nominatim rejects anything shorter, so it only joins in from 3 characters. */
export const MIN_OSM_QUERY_LENGTH = 3;
export const DEBOUNCE_MS = 250;
export const MAX_SUGGESTIONS = 8;
/** Below this many hits, bring in the slower fallback source. */
const THIN_RESULTS_THRESHOLD = 4;

/**
 * How far around the selected city the geocoders are told to look first.
 *
 * A bias, never a limit: results outside it still come back and are still
 * selectable. It exists only so that typing "Riviera" while listing in Vlorë
 * surfaces the Albanian coast before a same-named street elsewhere.
 */
export const SEARCH_BIAS_RADIUS_KM = 100;

/**
 * Two same-named places closer together than this are the same settlement seen
 * through two sources; further apart they are genuinely different places (Zaton
 * near Dubrovnik and Zaton near Šibenik, for instance).
 */
const NEAR_DUPLICATE_KM = 5;

/**
 * Every suggestion is written against the city the seller picked, so a village
 * 45km down the coast still reads "Himarë, Vlorë, Albania" — the address agrees
 * with the city the listing is filed under. An empty name is no city at all: it
 * must not blank out the place's own city or country in the label.
 */
export const labelContext = (city?: string, country?: string): LabelContext =>
    ({ city: city || undefined, country: country || undefined });

/** Whether the slower geocoder should join in. */
export const needsGeocoder = (count: number, query: string): boolean =>
    count < THIN_RESULTS_THRESHOLD && query.length >= MIN_OSM_QUERY_LENGTH;

/** A curated locality as a suggestion. */
export const fromLocality = (match: LocalityMatch, context: LabelContext): LocationSuggestion => ({
    id: `local:${match.country}:${match.city}:${match.name}`,
    title: canonicalPlaceName(match.name),
    subtitle: formatPlace(match, { context }).secondary,
    source: 'local',
    lat: match.lat,
    lng: match.lng,
    distanceKm: match.distanceKm,
});

/**
 * A Google prediction as a suggestion. Google's own "<city>, <country>" line
 * names the place when the caller has no city of its own to file it under; a
 * caller that does still gets every label written against that city.
 */
export function fromPrediction(prediction: PredictionLike, context: LabelContext): LocationSuggestion {
    const [placeCity, ...rest] = prediction.subtitle.split(',').map((part) => part.trim());
    const label = formatPlaceLabel(
        {
            name: prediction.title,
            city: placeCity || undefined,
            country: rest.length > 0 ? rest[rest.length - 1] : undefined,
        },
        { context }
    );
    return {
        id: `google:${prediction.placeId}`,
        title: label.primary,
        subtitle: label.secondary,
        source: 'google',
        placeId: prediction.placeId,
        distanceKm: prediction.distanceKm,
    };
}

/**
 * A geocoder row as a suggestion, or null when it has no coordinates or lies
 * outside the covered countries (a seller cannot file a listing there; read
 * from the geocoder's own country code, not from the name it prints).
 */
export function fromGeocoderRow(row: GeocoderRowLike, centre: Coordinates | null, context: LabelContext): LocationSuggestion | null {
    const lat = parseFloat(row.lat);
    const lng = parseFloat(row.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    const distanceKm = centre ? haversineDistanceKm(centre, { lat, lng }) : undefined;
    if (!isSupportedCountryCode(row.address?.country_code)) return null;
    // Named the same way as every other place in the app: local spelling, no
    // postcode, no repeated municipality.
    const label = formatGeocodedPlace(row, { context });
    return { id: `osm:${row.place_id}`, title: label.primary, subtitle: label.secondary, source: 'osm', lat, lng, distanceKm };
}

const hasCoordinates = (s: LocationSuggestion) => Number.isFinite(s.lat) && Number.isFinite(s.lng);

/**
 * Collapse the same place arriving from more than one source.
 *
 * Sources are appended best-first, so the survivor of each collision is the
 * curated entry over a Google prediction over a raw geocoder row. A Google
 * prediction carries no coordinates, so a name collision with something already
 * kept is always treated as a duplicate — which is the common case and keeps
 * the better-labelled entry.
 */
export function dedupeSuggestions(suggestions: LocationSuggestion[]): LocationSuggestion[] {
    const keptByName = new Map<string, LocationSuggestion[]>();
    const result: LocationSuggestion[] = [];

    for (const suggestion of suggestions) {
        const key = normalizePlaceName(suggestion.title);
        const kept = keptByName.get(key);

        if (kept?.length) {
            const isDistinctPlace =
                hasCoordinates(suggestion) &&
                kept.every((other) => {
                    if (!hasCoordinates(other)) return false;
                    const distanceKm = haversineDistanceKm(
                        { lat: other.lat as number, lng: other.lng as number },
                        { lat: suggestion.lat as number, lng: suggestion.lng as number }
                    );
                    return distanceKm > NEAR_DUPLICATE_KM;
                });

            if (!isDistinctPlace) continue;
            kept.push(suggestion);
        } else {
            keptByName.set(key, [suggestion]);
        }

        result.push(suggestion);
    }

    return result;
}

/** The merged list shown: de-duplicated, at most 8. */
export const finalSuggestions = (results: LocationSuggestion[]): LocationSuggestion[] =>
    dedupeSuggestions(results).slice(0, MAX_SUGGESTIONS);

/**
 * The address stored for a suggestion: its own label — "Himarë, Vlorë, Albania"
 * — and not the provider's formatted address, which arrives in whatever shape
 * that provider prefers. What the seller read in the list is what the listing
 * is filed under.
 */
export const suggestionAddress = (s: LocationSuggestion): string =>
    [s.title, s.subtitle].filter(Boolean).join(', ');

/** The suggestion's own coordinates as a resolved location, or null if it has none. */
export const storedLocation = (s: LocationSuggestion): ResolvedLocation | null =>
    hasCoordinates(s) ? { lat: s.lat as number, lng: s.lng as number, address: suggestionAddress(s) } : null;
