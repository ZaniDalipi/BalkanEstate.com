import { useQuery } from '@tanstack/react-query';
import { agencyKeys, getAgencies } from '@/src/features/agencies';

/** A few agencies to show under the agents, and how many there are in all. */
export function useDirectoryAgencies(limit: number) {
  const { data, isLoading } = useQuery({
    queryKey: agencyKeys.list({ limit }),
    queryFn: () => getAgencies({ limit }),
  });
  return { agencies: data?.agencies ?? [], total: data?.pagination?.total ?? data?.total ?? 0, isLoading };
}
