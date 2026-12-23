/**
 * My Promotions: the list, the tab, which dialog is open, the toast, and the
 * auto-extend actions.
 */
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { filterPromoted } from '../../domain/promotionMapper';
import { isEndedPromotionError } from '../../domain/promotionTimeline';
import type { PromotionFilter } from '../../domain/promotionTypes';
import { useAutoExtendCheckout, usePromotionsQuery, useRefreshPromotions, useToggleAutoExtend } from './usePromotionData';

export type PromotionDialog =
  | { kind: 'picker' }
  | { kind: 'promote'; property: Property }
  | { kind: 'extend'; property: Property }
  | { kind: 'urgent'; property: Property }
  | { kind: 'history'; property: Property };

export interface Toast {
  type: 'success' | 'error' | 'info';
  message: string;
}

const TOAST_MS = 4000;
const NO_STATS = { active: 0, expired: 0, total: 0, tierCounts: {} as Record<string, number> };

export function useMyPromotions() {
  const { t } = useTranslation(['account', 'property']);
  const query = usePromotionsQuery();
  const toggle = useToggleAutoExtend();
  const checkout = useAutoExtendCheckout();
  const refresh = useRefreshPromotions();

  const [filter, setFilter] = useState<PromotionFilter>('active');
  const [dialog, setDialog] = useState<PromotionDialog | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  const promotedProperties = useMemo(() => query.data?.promotedProperties || [], [query.data]);
  const visible = useMemo(() => filterPromoted(promotedProperties, filter, Date.now()), [promotedProperties, filter]);

  const closeAndRefresh = () => {
    setDialog(null);
    refresh();
  };

  const toggleAutoExtend = async (promotionId: string, autoExtend: boolean) => {
    try {
      await toggle.mutateAsync({ promotionId, autoExtend });
      setToast(autoExtend
        ? { type: 'info', message: t('common:ui.myPromotions.autoExtendEnabledYourPromotion', 'Auto-extend enabled. Your promotion will automatically renew when it expires. Payments coming soon!') }
        : { type: 'success', message: t('common:ui.myPromotions.autoExtendDisabledYourPromotion', 'Auto-extend disabled. Your promotion will expire naturally.') });
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      setToast(isEndedPromotionError(message)
        ? { type: 'info', message: t('common:ui.myPromotions.thisPromotionHasExpiredUse', 'This promotion has expired. Use the "Extend" button to reactivate it.') }
        : { type: 'error', message: message || 'Failed to update auto-extend settings.' });
    }
  };

  const completeAutoExtend = async (promotionId: string) => {
    setActionLoading(promotionId);
    try {
      const result = await checkout.mutateAsync(promotionId);
      if (result.success && result.url) {
        window.location.href = result.url;
        return;
      }
      setToast({ type: 'info', message: t('common:ui.myPromotions.paymentsComingSoonAutoExtend', 'Payments coming soon! Auto-extend payment will be available shortly.') });
    } catch {
      setToast({ type: 'info', message: t('common:ui.myPromotions.paymentsComingSoonContactSales', 'Payments coming soon! Contact sales@balkanestateai.com to extend your promotion.') });
    }
    setActionLoading(null);
  };

  return {
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    dataUpdatedAt: query.dataUpdatedAt,
    refetch: () => query.refetch(),
    promotions: query.data?.promotions || {},
    stats: query.data?.stats || NO_STATS,
    visible,
    filter,
    setFilter,
    dialog,
    open: setDialog,
    close: () => setDialog(null),
    closeAndRefresh,
    toast,
    dismissToast: () => setToast(null),
    actionLoading,
    toggleAutoExtend,
    completeAutoExtend,
    viewProperty: (propertyId: string) => navigate(paths.property(propertyId)),
  };
}

export type MyPromotionsState = ReturnType<typeof useMyPromotions>;
