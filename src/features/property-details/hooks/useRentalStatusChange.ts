import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAlert } from '@/context/AlertContext';
import { useAppContext } from '@/context/AppContext';
import * as api from '@/services/apiService';
import { useListingRefusal } from '@/src/features/my-plan';
import type { RentedDetails } from '@/src/features/rental/components/MarkRentedDialog';
import { listingActionErrorText, readApiFailure } from '@/src/features/seller/utils/listingActionFeedback';

type Change = 'markRented' | 'markAvailable';
const TITLES = { markRented: ['rental:status.markAsRented', 'Mark as Rented'], markAvailable: ['rental:status.markAsAvailable', 'Mark as Available'] } as const;

/**
 * The owner marks a listing rented or available on its own page. It changes only once the server has agreed;
 * otherwise the reason is shown, and for a full plan also what helps. Both answer whether it worked.
 */
export function useRentalStatusChange(id: string, onChanged: (status: 'rented' | 'active') => void) {
  const { t } = useTranslation(['rental', 'seller', 'myPlan', 'common']);
  const { state, dispatch, fetchProperties } = useAppContext();
  const { showError } = useAlert();
  const { showRefused } = useListingRefusal(state.currentUser?.id);
  const [changing, setChanging] = useState<Change | null>(null);

  const run = useCallback(async (change: Change, send: () => Promise<unknown>, apply: () => void): Promise<boolean> => {
    setChanging(change);
    try {
      await send();
    } catch (error) {
      if (!showRefused(error)) {
        const { key, defaultValue, values } = listingActionErrorText(change, readApiFailure(error));
        showError(t(TITLES[change][0], TITLES[change][1]), t(key, { defaultValue, ...values }), [{ label: t('common:close', 'Close'), onClick: () => undefined, variant: 'secondary' }]);
      }
      return false;
    } finally {
      setChanging(null);
    }
    apply();
    fetchProperties?.();
    window.dispatchEvent(new CustomEvent('property-status-changed'));
    return true;
  }, [fetchProperties, showError, showRefused, t]);

  const announce = (detail: Record<string, unknown>) => window.dispatchEvent(new CustomEvent('property-status-update', { detail }));

  const markRented = useCallback(({ until, tenantName, notes }: RentedDetails) => run(
    'markRented',
    () => api.markPropertyAsRented(id, until || undefined, tenantName.trim() || undefined, notes.trim() || undefined),
    () => {
      const rentedAt = Date.now();
      const rentedUntil = until ? new Date(until).getTime() : undefined;
      onChanged('rented');
      dispatch({ type: 'MARK_PROPERTY_RENTED', payload: { id, rentedAt, rentedUntil } });
      announce({ id, status: 'rented', rentedAt, rentedUntil });
    },
  ), [dispatch, id, onChanged, run]);

  const markAvailable = useCallback(() => run(
    'markAvailable',
    () => api.markPropertyAsAvailable(id),
    () => {
      onChanged('active');
      dispatch({ type: 'MARK_PROPERTY_AVAILABLE', payload: id });
      announce({ id, status: 'active', rentedAt: undefined, rentedUntil: undefined });
    },
  ), [dispatch, id, onChanged, run]);

  return { changing, markRented, markAvailable };
}
