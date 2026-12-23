import { useQuery } from '@tanstack/react-query';
import { getPromotionHistory } from '../../data/promotionApi';
import { promotionKeys } from '../../data/promotionKeys';

const NO_TOTALS = { totalPromotions: 0, totalSpent: 0, totalDaysPromoted: 0, totalViews: 0, totalInquiries: 0 };

/** A listing's past promotions and their totals, loaded while the dialog is open. */
export function usePromotionHistory(propertyId: string, enabled: boolean) {
  const query = useQuery({
    queryKey: promotionKeys.history(propertyId),
    queryFn: () => getPromotionHistory(propertyId),
    enabled: enabled && !!propertyId,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
    retry: false,
  });
  return {
    history: query.data?.history || [],
    totals: query.data?.totals || NO_TOTALS,
    // A retry after an error shows the placeholders again.
    isLoading: query.isPending || (query.isError && query.isFetching),
    error: query.isError && !query.isFetching ? query.error.message || 'Failed to load promotion history' : null,
    retry: () => query.refetch(),
  };
}
