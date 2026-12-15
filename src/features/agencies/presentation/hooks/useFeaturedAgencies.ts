import { useQuery } from '@tanstack/react-query';
import { getFeaturedAgencies } from '../../data/agencyApi';
import { agencyKeys } from '../../data/agencyKeys';

/** The agencies in the featured rotation. */
export function useFeaturedAgencies(limit?: number) {
  const { data, isLoading, error } = useQuery({
    queryKey: agencyKeys.featured(),
    queryFn: () => getFeaturedAgencies(limit),
    staleTime: 5 * 60 * 1000, // featured agencies don't change often
    gcTime: 15 * 60 * 1000,
  });
  return { agencies: data?.agencies || [], isLoading, error };
}
