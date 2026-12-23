/**
 * My Promotions' server state: the list (refreshed every 30 seconds and on
 * focus), the auto-extend switch with an optimistic update, and its payment link.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getAutoExtendCheckout, getMyPromotions, updateAutoExtend } from '../../data/promotionApi';
import { promotionKeys } from '../../data/promotionKeys';
import { toPromotionsOverview } from '../../domain/promotionMapper';
import type { PromotionsOverview } from '../../domain/promotionTypes';

export function usePromotionsQuery() {
  return useQuery({
    queryKey: promotionKeys.lists(),
    queryFn: async (): Promise<PromotionsOverview> => toPromotionsOverview((await getMyPromotions())?.promotions),
    staleTime: 15 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchInterval: 30 * 1000,
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    refetchOnReconnect: true,
  });
}

export function useToggleAutoExtend() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ promotionId, autoExtend }: { promotionId: string; autoExtend: boolean }) =>
      updateAutoExtend(promotionId, { autoExtend }),
    onMutate: async ({ promotionId, autoExtend }) => {
      await queryClient.cancelQueries({ queryKey: promotionKeys.lists() });
      const previousData = queryClient.getQueryData<PromotionsOverview>(promotionKeys.lists());
      if (previousData) {
        const promotions = Object.fromEntries(
          Object.entries(previousData.promotions).map(([listingId, promo]) => [
            listingId,
            promo._id === promotionId ? { ...promo, autoExtend } : promo,
          ]),
        );
        queryClient.setQueryData<PromotionsOverview>(promotionKeys.lists(), { ...previousData, promotions });
      }
      return { previousData };
    },
    onError: (_err, _variables, context) => {
      if (context?.previousData) queryClient.setQueryData(promotionKeys.lists(), context.previousData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: promotionKeys.all });
    },
  });
}

export function useAutoExtendCheckout() {
  return useMutation({ mutationFn: (promotionId: string) => getAutoExtendCheckout(promotionId) });
}

/** Refetches everything promotions show, e.g. after a promotion was bought or extended. */
export function useRefreshPromotions() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: promotionKeys.all });
  };
}
