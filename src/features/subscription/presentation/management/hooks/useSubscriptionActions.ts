import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorStatus, serverMessage } from '@/src/infrastructure/api/apiErrors';
import {
  cancelSubscription, getSignedInUser, restoreSubscription, syncListingStats, unlessRefused,
} from '../../../data/subscriptionApi';
import type { SubscriptionData } from '../../../domain/subscriptionTypes';
import { useAppContext } from '@/src/app/providers/AppContext';
import type { User } from '@/src/shared/types/models';

interface Deps {
  subscription: SubscriptionData | null;
  fetchSubscription: () => Promise<void>;
  bumpRefresh: () => void;
  setLoading: (loading: boolean) => void;
  reloadUser: () => Promise<void>;
  setActionError: (message: string | null) => void;
}

const announceUpdate = () => window.dispatchEvent(new Event('subscriptionUpdated'));

/**
 * What can be done with the plan: refresh the counters, cancel, restore after a
 * cancellation, and switch auto-renewal (cancel or restore). Each success
 * reloads the subscription and the user, and tells the rest of the app.
 */
export function useSubscriptionActions({ subscription, fetchSubscription, bumpRefresh, setLoading, reloadUser, setActionError }: Deps) {
  const { t } = useTranslation('subscription');
  const { dispatch } = useAppContext();
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [togglingAutoRenew, setTogglingAutoRenew] = useState(false);

  const handleRefresh = useCallback(async () => {
    setLoading(true);
    try {
      await unlessRefused(syncListingStats());
      const me = await unlessRefused(getSignedInUser<User>());
      if (me) dispatch({ type: 'UPDATE_USER', payload: me.user as User });
      bumpRefresh();
      fetchSubscription();
    } catch {
      // No connection: keep what is shown
    } finally {
      setLoading(false);
    }
  }, [setLoading, dispatch, bumpRefresh, fetchSubscription]);

  const afterChange = useCallback(async () => {
    fetchSubscription();
    await reloadUser();
    announceUpdate();
  }, [fetchSubscription, reloadUser]);

  const handleCancelSubscription = useCallback(async () => {
    if (!subscription) return;
    setCancelling(true);
    setActionError(null);
    try {
      await cancelSubscription(subscription._id);
      setShowCancelModal(false);
      await afterChange();
    } catch (error) {
      setActionError(errorStatus(error) !== undefined
        ? serverMessage(error) || 'Failed to cancel subscription'
        : 'An error occurred while cancelling your subscription');
    } finally {
      setCancelling(false);
    }
  }, [subscription, afterChange, setActionError]);

  const handleRestoreSubscription = useCallback(async () => {
    if (!subscription) return;
    if (!window.confirm(t('management.validation.confirmRestore'))) return;
    setRestoring(true);
    setActionError(null);
    try {
      await restoreSubscription(subscription._id);
      await afterChange();
      alert(t('management.validation.restoreSuccess'));
    } catch (error) {
      setActionError(serverMessage(error) || t('management.validation.restoreError'));
    } finally {
      setRestoring(false);
    }
  }, [subscription, afterChange, setActionError, t]);

  const handleToggleAutoRenewal = useCallback(async () => {
    if (!subscription) return;
    const turningOff = subscription.autoRenewing;
    const action = turningOff ? t('management.validation.disableAutoRenewal') : t('management.validation.enableAutoRenewal');
    if (!window.confirm(t('management.validation.confirmToggleAutoRenewal', { action }))) return;
    setTogglingAutoRenew(true);
    setActionError(null);
    try {
      await (turningOff ? cancelSubscription(subscription._id) : restoreSubscription(subscription._id));
      await afterChange();
      const status = turningOff ? t('management.validation.disabled') : t('management.validation.enabled');
      alert(t('management.validation.toggleAutoRenewalSuccess', { status }));
    } catch (error) {
      setActionError(serverMessage(error) || t('management.validation.toggleAutoRenewalError'));
    } finally {
      setTogglingAutoRenew(false);
    }
  }, [subscription, afterChange, setActionError, t]);

  return {
    showCancelModal, setShowCancelModal, cancelling, restoring, togglingAutoRenew,
    handleRefresh, handleCancelSubscription, handleRestoreSubscription, handleToggleAutoRenewal,
  };
}
