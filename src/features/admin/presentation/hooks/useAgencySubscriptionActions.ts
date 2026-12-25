import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useConfirmation } from '@/src/shared/hooks/useConfirmation';
import { activateAgencySubscription, deactivateAgencySubscription } from '../../data/agencySubscriptionAdminApi';

interface Options {
  /** Reloads the agency page after a change. */
  reload: () => Promise<void>;
  flashSuccess: (message: string) => void;
  flashError: (message: string) => void;
}

/**
 * Starting a one-year agency subscription or ending one at once, each
 * confirmed first; the agency being changed is marked busy meanwhile.
 */
export function useAgencySubscriptionActions({ reload, flashSuccess, flashError }: Options) {
  const { t } = useTranslation(['admin']);
  const { confirm } = useConfirmation();
  const [subscriptionLoading, setSubscriptionLoading] = useState<string | null>(null);

  const handleActivateSubscription = async (agencyId: string, agencyName: string) => {
    const confirmed = await confirm({
      title: t('admin:agencies.activateConfirmTitle', 'Activate Agency Subscription'),
      message: t('admin:agencies.activateConfirmMessage', {
        name: agencyName,
        defaultValue: `This will activate a 1-year subscription for "${agencyName}". The agency and its agents will regain full access.`,
      }),
      confirmLabel: t('admin:agencies.activateSubscription', 'Activate'),
      cancelLabel: t('admin:common.cancel', 'Cancel'),
      type: 'info',
    });
    if (!confirmed) return;

    try {
      setSubscriptionLoading(agencyId);
      await activateAgencySubscription(agencyId, { durationDays: 365 });
      await reload();
      flashSuccess(t('admin:agencies.subscriptionActivated', 'Subscription activated successfully'));
    } catch {
      flashError(t('admin:agencies.subscriptionActivateError', 'Failed to activate subscription'));
    } finally {
      setSubscriptionLoading(null);
    }
  };

  const handleDeactivateSubscription = async (agencyId: string, agencyName: string) => {
    const confirmed = await confirm({
      title: t('admin:agencies.deactivateConfirmTitle', 'Deactivate Agency Subscription'),
      message: t('admin:agencies.deactivateConfirmMessage', {
        name: agencyName,
        defaultValue: `This will immediately deactivate the subscription for "${agencyName}". The agency will lose access to premium features.`,
      }),
      confirmLabel: t('admin:agencies.deactivateSubscription', 'Deactivate'),
      cancelLabel: t('admin:common.cancel', 'Cancel'),
      type: 'danger',
    });
    if (!confirmed) return;

    try {
      setSubscriptionLoading(agencyId);
      await deactivateAgencySubscription(agencyId, { immediate: true });
      await reload();
      flashSuccess(t('admin:agencies.subscriptionDeactivated', 'Subscription deactivated successfully'));
    } catch {
      flashError(t('admin:agencies.subscriptionDeactivateError', 'Failed to deactivate subscription'));
    } finally {
      setSubscriptionLoading(null);
    }
  };

  return { subscriptionLoading, handleActivateSubscription, handleDeactivateSubscription };
}
