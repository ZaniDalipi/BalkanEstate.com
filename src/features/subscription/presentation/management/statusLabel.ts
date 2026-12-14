import type { TFunction } from 'i18next';

/** The status pill's text: translated for the known statuses, upper-cased otherwise, "FREE" without one. */
export function statusLabel(t: TFunction<'subscription'>, status?: string): string {
  switch (status) {
    case 'pending_cancellation': return t('management.cancelling', 'CANCELLING');
    case 'canceled': return t('management.status.cancelled', 'CANCELLED');
    case 'active': return t('management.status.active', 'ACTIVE');
    case 'expired': return t('management.status.expired', 'EXPIRED');
    case 'trial': return t('management.status.trial', 'TRIAL');
    case 'grace': return t('management.status.gracePeriod', 'GRACE PERIOD');
    default: return status?.toUpperCase() || t('management.status.free', 'FREE');
  }
}
