import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/src/shared/api';
import { directoryPlaceKeys } from '@/src/shared/query/queryKeys';
import type { PlaceChoice } from './directoryPlaces';

export type Directory = 'agencies' | 'agents';

/** The places that have agencies, or agents. */
export function useDirectoryPlaces(directory: Directory) {
  return useQuery({
    queryKey: directoryPlaceKeys.of(directory),
    queryFn: async ({ signal }) => (await apiRequest<{ countries?: PlaceChoice[] }>(`/${directory}/places`, { signal })).countries ?? [],
    staleTime: 10 * 60_000,
  });
}
