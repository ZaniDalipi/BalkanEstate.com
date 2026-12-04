import { useQuery } from '@tanstack/react-query';
import { getAgency } from '../../data/agencyApi';
import { agencyKeys } from '../../data/agencyKeys';
import { httpStatus } from '../httpError';

/** One agency by id (the agency dashboard's cards and profile form). */
export function useAgency(agencyId: string | null | undefined) {
  const { data: agency, isLoading, error, refetch } = useQuery({
    queryKey: agencyKeys.detail(agencyId || ''),
    queryFn: () => {
      if (!agencyId) throw new Error('Agency ID is required');
      return getAgency(agencyId);
    },
    enabled: !!agencyId,
    // Distinct-entity detail view — opt out of the global keepPreviousData
    // default so switching agencies shows a loading state, not the prior one.
    placeholderData: undefined,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    // "Not found" is an answer: don't ask again.
    retry: (failureCount, err) => httpStatus(err) !== 404 && failureCount < 3,
  });

  return { agency: agency ?? null, isLoading, error, refetch, isNotFound: httpStatus(error) === 404 };
}
