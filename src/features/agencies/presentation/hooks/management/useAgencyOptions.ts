import { useQuery } from '@tanstack/react-query';
import { getAgencies } from '../../../data/agencyApi';
import { agencyKeys } from '../../../data/agencyKeys';

const FILTERS = { limit: 100 };

/** The agencies an agent can pick to join, loaded once the join form opens. */
export const useAgencyOptions = (enabled: boolean) => {
  const { data, isPending, isError } = useQuery({
    queryKey: agencyKeys.list(FILTERS),
    queryFn: ({ signal }) => getAgencies(FILTERS, signal),
    enabled,
  });
  return { agencies: data?.agencies ?? [], loading: enabled && isPending, failed: isError };
};
