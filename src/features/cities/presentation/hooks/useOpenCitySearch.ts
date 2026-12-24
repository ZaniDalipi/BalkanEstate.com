import { useCallback } from 'react';
import type { CityMarketData } from '@/src/shared/types';
import type { SuburbEntry } from '@/src/shared/types/suburb.types';
import { useAppContext } from '@/src/app/providers/AppContext';
import { searchLocation } from '@/src/infrastructure/geo/osmService';
import { findPlace, openUnfilteredSearch } from '@/src/features/search';
import { boundsFromBoundingBox, boundsFromRing } from '../../domain/searchBounds';

type CityRef = Pick<CityMarketData, 'city' | 'country'>;

/**
 * The two ways a city page opens the search map: on a whole city, or on one
 * of its neighbourhoods.
 */
export function useOpenCitySearch() {
  const { updateSearchPageState } = useAppContext();

  /**
   * The app already holds the coordinates of every city it lists, so the map
   * opens on the tap rather than after a geocoder round trip. The geocoder is
   * only for a city the catalogue somehow does not carry.
   */
  const openCity = useCallback(async (city: CityRef) => {
    const displayName = `${city.city}, ${city.country}`;
    const known = findPlace(city.city, city.country);
    const results = known?.lat === undefined ? await searchLocation(displayName) : [];
    const bestResult = results[0];
    const lat = known?.lat ?? (bestResult ? Number(bestResult.lat) : 0);
    const lng = known?.lng ?? (bestResult ? Number(bestResult.lon) : 0);

    updateSearchPageState({
      searchBoxText: displayName,
      focusMapOnProperty: { lat, lng, address: displayName, zoom: 12 },
      mobileView: 'map',
    });
    openUnfilteredSearch(boundsFromBoundingBox(bestResult?.boundingbox));
  }, [updateSearchPageState]);

  /** The neighbourhood's own centre and polygon bounds, so no geocoder call is needed. */
  const openNeighbourhood = useCallback((suburb: SuburbEntry, city: CityRef) => {
    const searchQuery = `${suburb.name}, ${city.city}, ${city.country}`;
    updateSearchPageState({
      searchBoxText: searchQuery,
      focusMapOnProperty: { lat: suburb.center.lat, lng: suburb.center.lng, address: searchQuery, zoom: 15 },
      mobileView: 'map',
    });
    openUnfilteredSearch(boundsFromRing(suburb.polygon.coordinates[0] ?? []));
  }, [updateSearchPageState]);

  return { openCity, openNeighbourhood };
}
