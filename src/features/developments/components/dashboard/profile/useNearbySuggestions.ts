import { useQuery } from '@tanstack/react-query';
import { fetchPoiTile } from '@/src/features/map/poi/poiApi';
import { tilesInBounds } from '@/src/features/map/poi/poiTiles';
import type { Poi } from '@/src/features/map/poi/poiTypes';
import { developmentKeys } from '../../../api/developmentKeys';
import type { NearbyKind } from '../../../types';
import { searchBounds, suggestNearby } from '../../../utils/nearbySuggestions';

/** At most a 3 × 3 block of map tiles around the pin. */
const MAX_TILES = 9;

/** The map's places around a point; fails only when no tile could be loaded. */
const loadPlaces = async (lat: number, lng: number): Promise<Poi[]> => {
  const tiles = tilesInBounds(searchBounds(lat, lng), MAX_TILES);
  const results = await Promise.allSettled(tiles.map((tile) => fetchPoiTile(tile.x, tile.y)));
  const loaded = results.filter((r): r is PromiseFulfilledResult<Poi[]> => r.status === 'fulfilled');
  if (tiles.length > 0 && loaded.length === 0) throw new Error('No map places could be loaded');
  return loaded.flatMap((r) => r.value);
};

/**
 * Suggestions for "What's nearby", loaded only once the owner asks for them
 * (`enabled`) and only for a residence with a map pin.
 */
export function useNearbySuggestions(pin: { lat?: number; lng?: number }, listed: NearbyKind[], enabled: boolean) {
  const hasPin = typeof pin.lat === 'number' && typeof pin.lng === 'number';
  const query = useQuery({
    queryKey: developmentKeys.nearbyPlaces(pin.lat ?? 0, pin.lng ?? 0),
    queryFn: () => loadPlaces(pin.lat as number, pin.lng as number),
    enabled: enabled && hasPin,
    staleTime: 30 * 60 * 1000,
    retry: false,
  });
  const suggestions = query.data && hasPin ? suggestNearby(query.data, { lat: pin.lat as number, lng: pin.lng as number }, listed) : [];
  return { hasPin, suggestions, isLoading: query.isFetching, isError: query.isError, loaded: query.isSuccess, retry: () => void query.refetch() };
}
