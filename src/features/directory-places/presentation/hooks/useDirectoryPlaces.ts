import { useQuery } from '@tanstack/react-query';
import { directoryPlaceKeys } from '../../data/directoryPlaceKeys';
import { getDirectoryPlaces } from '../../data/directoryPlacesApi';
import type { Directory } from '../../domain/directoryPlaces';

/** The places that have agencies, or agents. */
export function useDirectoryPlaces(directory: Directory) {
  return useQuery({
    queryKey: directoryPlaceKeys.of(directory),
    queryFn: ({ signal }) => getDirectoryPlaces(directory, signal),
    staleTime: 10 * 60_000,
  });
}
