import { useMemo } from 'react';
import { useSuburbData } from '@/src/features/cities';
import { neighbourhoodOptions, type NeighbourhoodOption } from '../../domain/neighbourhoods';

/** The city's neighbourhoods from Explore cities; empty when the city has none. */
export function useNeighbourhoodOptions(city: string | undefined, countryName: string | undefined, locale: string) {
  const q = useSuburbData(city || undefined, countryName || undefined);
  const options: NeighbourhoodOption[] = useMemo(() => neighbourhoodOptions(q.data?.suburbs ?? [], locale), [q.data, locale]);
  return { options, isLoading: q.isLoading && !!city, isError: q.isError, retry: () => { void q.refetch(); } };
}
