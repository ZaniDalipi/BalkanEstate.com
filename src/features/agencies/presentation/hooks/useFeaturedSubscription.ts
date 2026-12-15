import { useQuery } from '@tanstack/react-query';
import { getFeaturedSubscription } from '../../data/agencyApi';
import { agencyKeys } from '../../data/agencyKeys';

/** The agency's featured plan and featured status (no plan when it has none or it can't be loaded). */
export const useFeaturedSubscription = (agencyId: string) => {
  const query = useQuery({
    queryKey: agencyKeys.featuredSubscription(agencyId),
    queryFn: () => getFeaturedSubscription(agencyId),
    enabled: !!agencyId,
    retry: false,
  });
  return {
    subscription: query.data?.subscription ?? null,
    agencyStatus: query.data?.agency ?? null,
    loading: query.isPending && !query.isError,
  };
};
