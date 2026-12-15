/** The parts of the user that decide whether e-mail alerts for saved searches are available. */
export interface AlertsSubscriber {
  subscription?: { tier: string; status: string } | null;
  isSubscribed?: boolean;
  subscriptionPlan?: string;
  subscriptionStatus?: string;
}

const ALERT_TIERS = ['buyer', 'pro', 'agency_owner', 'agency_agent'];
// 'canceled' and 'pending_cancellation' count: the server already checks the period has not ended.
const ALERT_STATUSES = ['active', 'trial', 'grace', 'canceled', 'pending_cancellation'];
const LEGACY_STATUSES = ['active', 'trial', 'grace'];

/** Buyer plan or higher (the unified subscription, else the legacy fields). */
export const canUseSearchAlerts = (user: AlertsSubscriber | null | undefined): boolean => {
  if (!user) return false;
  if (user.subscription) {
    const { tier, status } = user.subscription;
    if (ALERT_TIERS.includes(tier) && ALERT_STATUSES.includes(status)) return true;
  }
  return !!(user.isSubscribed && user.subscriptionPlan &&
    (!user.subscriptionStatus || LEGACY_STATUSES.includes(user.subscriptionStatus)));
};
