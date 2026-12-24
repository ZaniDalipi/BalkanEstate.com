/**
 * The remote sources of the listing map picker's location search. Both are
 * unreliable by nature (quota, network, missing key) and resolve to `[]` on
 * failure, so the merge carries on with whatever came back.
 */
import { searchLocation } from '@/src/infrastructure/geo/osmService';
import { fetchPlacePredictions, resolvePlaceDetails } from '@/shared/places';
import type { Coordinates } from '@/shared/geo';
import {
    SEARCH_BIAS_RADIUS_KM,
    fromGeocoderRow,
    fromPrediction,
    type LabelContext,
    type LocationSuggestion,
} from '../domain/locationSuggestions';

interface RemoteQuery {
    countryCode: string | undefined;
    centre: Coordinates | null;
    context: LabelContext;
}

/** Google Places autocomplete, restricted by ISO code and biased to the centre. */
export async function googleSuggestions(
    query: string,
    { countryCode, centre, context }: RemoteQuery,
    sessionToken: unknown,
): Promise<LocationSuggestion[]> {
    const predictions = await fetchPlacePredictions(query, {
        countryCode,
        origin: centre,
        biasRadiusKm: SEARCH_BIAS_RADIUS_KM,
        sessionToken,
    });
    // Restricted at the request by ISO code, so nothing to re-check.
    return predictions.map((p) => fromPrediction(p, context));
}

/** The Nominatim proxy, the fallback when the other sources are thin. */
export async function geocoderSuggestions(
    query: string,
    { countryCode, centre, context }: RemoteQuery,
): Promise<LocationSuggestion[]> {
    const rows = await searchLocation(query, countryCode, { near: centre, radiusKm: SEARCH_BIAS_RADIUS_KM });
    return rows.flatMap((row) => fromGeocoderRow(row, centre, context) ?? []);
}

/** A Google place's coordinates, or null if the detail lookup fails. */
export const placeCoordinates = (placeId: string, sessionToken: unknown) => resolvePlaceDetails(placeId, sessionToken);
