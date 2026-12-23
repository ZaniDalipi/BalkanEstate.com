/**
 * What the picker offers: the tiers and prices, and the agency's allowance (only
 * agency owners have one; for anyone else the request is refused and there is none).
 */
import { useQuery } from '@tanstack/react-query';
import { getAgencyAllocation, getPromotionTiers } from '../../../data/promotionApi';
import { promotionKeys } from '../../../data/promotionKeys';

export function usePromotionOptions() {
  const tiers = useQuery({
    queryKey: promotionKeys.tiers(),
    queryFn: getPromotionTiers,
    retry: false,
  });
  const allocation = useQuery({
    queryKey: promotionKeys.allocation(),
    queryFn: async () => (await getAgencyAllocation()).allocation,
    retry: false,
  });

  return {
    tiersData: tiers.data ?? null,
    agencyAllocation: allocation.data ?? null,
    loading: tiers.isPending || allocation.isPending,
    loadError: tiers.isError ? 'Failed to load promotion options' : null,
  };
}
