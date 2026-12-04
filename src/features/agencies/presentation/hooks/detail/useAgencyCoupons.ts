import { useEffect, useMemo, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getAgencyCoupons } from '../../../data/agencyApi';
import { agencyKeys } from '../../../data/agencyKeys';
import { mergePromotionCoupons } from '../../../domain/agencyCoupons';
import type { AgencyDetail, PromotionCoupons } from '../../../domain/agencyTypes';

type CouponsAnswer = Awaited<ReturnType<typeof getAgencyCoupons>>;

/** Fired by the promotion flow when a member uses one of the agency's coupons. */
const COUPON_USED_EVENT = 'agency-coupon-used';

/**
 * The agency's promotion coupons as the page shows them: the agency's counts,
 * with the codes loaded for those who may see them (and loaded again when the
 * tab regains focus). A coupon used elsewhere in the app updates the counts at once.
 */
export const useAgencyCoupons = (agency: AgencyDetail, enabled: boolean): PromotionCoupons | undefined => {
  const queryClient = useQueryClient();
  const id = agency._id || agency.id;
  const query = useQuery({
    queryKey: agencyKeys.coupons(id),
    queryFn: ({ signal }) => getAgencyCoupons(id, signal),
    enabled: enabled && !!id,
    retry: false,
    refetchOnWindowFocus: true,
  });

  const stored = agency.promotionCoupons;
  const storedRef = useRef(stored);
  useEffect(() => { storedRef.current = stored; });

  useEffect(() => {
    const onUsed = (e: Event) => {
      const update = (e as CustomEvent<{ promotionCoupons?: Partial<PromotionCoupons> } | undefined>).detail?.promotionCoupons;
      if (!update) return;
      queryClient.setQueryData<CouponsAnswer>(agencyKeys.coupons(id), old => {
        const current = old?.promotionCoupons
          ? mergePromotionCoupons(storedRef.current, old.promotionCoupons)
          : storedRef.current;
        return { promotionCoupons: mergePromotionCoupons(current, { monthly: update.monthly, available: update.available, used: update.used }) };
      });
    };
    window.addEventListener(COUPON_USED_EVENT, onUsed);
    return () => window.removeEventListener(COUPON_USED_EVENT, onUsed);
  }, [queryClient, id]);

  const fetched = query.data?.promotionCoupons;
  return useMemo(() => (fetched ? mergePromotionCoupons(stored, fetched) : stored), [fetched, stored]);
};
