/** Plans whose listings are counted per calendar month. */
const MONTHLY_TIERS: readonly string[] = ['pro', 'agency_agent', 'agency_owner'];

interface PlanHolder {
  subscriptionPlan?: string | null;
  subscription?: { tier?: string | null } | null;
}

/**
 * Pro and agency plans get a number of new listings each month. Everyone else
 * (private sellers, buyers) has no plan and is capped by how many listings
 * they have live. Every place that creates a listing must ask this, so the
 * same account gets the same answer whichever way it publishes.
 */
export const usesMonthlyAllowance = (user: PlanHolder): boolean =>
  Boolean(user.subscriptionPlan) && MONTHLY_TIERS.includes(user.subscription?.tier || 'free');
