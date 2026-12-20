import { UserRole } from '@/src/shared/types';
import type { PricingUser } from './pricingTypes';

/**
 * Seller plan levels: 0 none / free / buyer, 1 monthly, 2 yearly, 3 enterprise.
 * Plans can only move up this ladder.
 */
export type PlanLevel = 0 | 1 | 2 | 3;

/** Whether the user's subscription counts as running now (not cancelled, expired or lapsed). */
function hasRunningSubscription(user: PricingUser, now: Date): boolean {
  // Treat canceled/expired as no active plan, even if user.subscription.status still says
  // 'active' (pending cancellation window).
  if (user.subscriptionStatus === 'canceled' || user.subscriptionStatus === 'expired') return false;

  // Safety net: the billing period has passed but the status field is stale (the worker
  // hasn't run yet). The grace period keeps access despite the date.
  const expiresAt = user.subscription?.expiresAt || user.subscriptionExpiresAt;
  if (expiresAt && new Date(expiresAt) < now && user.subscriptionStatus !== 'grace') return false;

  return (
    user.subscriptionStatus === 'active' ||
    user.subscriptionStatus === 'trial' ||
    user.subscriptionStatus === 'grace' ||
    user.subscription?.status === 'active' ||
    user.subscription?.status === 'trial'
  );
}

const planName = (user: PricingUser) => (user.subscription?.plan || user.subscriptionPlan || '').toLowerCase();

/** The level of the user's running seller plan. */
export function currentSellerPlanLevel(user: PricingUser | null, now: Date): PlanLevel {
  if (!user || !hasRunningSubscription(user, now)) return 0;
  const plan = planName(user);
  const tier = user.subscription?.tier || '';
  if (plan.includes('enterprise') || tier === 'agency_owner') return 3;
  if ((plan.includes('pro_yearly') || plan.includes('yearly')) && !plan.includes('buyer')) return 2;
  if ((plan.includes('pro_monthly') || plan.includes('monthly')) && !plan.includes('buyer')) return 1;
  return 0;
}

/** The level of a product on the seller ladder (buyer and other products are 0). */
export function productPlanLevel(productId: string): PlanLevel {
  const id = productId.toLowerCase();
  if (id.includes('enterprise')) return 3;
  if (id.includes('yearly')) return 2;
  if (id.includes('monthly') && !id.includes('buyer')) return 1;
  return 0;
}

/** Whether `productId` is the user's running plan. */
export function isActivePlan(user: PricingUser | null, productId: string, now: Date): boolean {
  if (!user || !hasRunningSubscription(user, now)) return false;
  const plan = planName(user);
  const tier = user.subscription?.tier || '';
  const id = productId.toLowerCase();

  // Enterprise
  if (id.includes('enterprise') && (plan.includes('enterprise') || tier === 'agency_owner')) return true;
  // Seller Pro Yearly
  if ((id.includes('pro_yearly') || (id.includes('yearly') && !id.includes('enterprise'))) &&
      !id.includes('buyer') &&
      (plan.includes('pro_yearly') || plan.includes('yearly')) &&
      !plan.includes('enterprise') && !plan.includes('buyer')) return true;
  // Seller Pro Monthly
  if ((id.includes('pro_monthly') || (id.includes('monthly') && !id.includes('buyer'))) &&
      !id.includes('buyer') &&
      (plan.includes('pro_monthly') || plan.includes('monthly')) &&
      !plan.includes('yearly') && !plan.includes('enterprise') && !plan.includes('buyer')) return true;
  // Buyer
  if (id.includes('buyer') && plan.includes('buyer')) return true;

  return false;
}

/** A plan button is disabled for the current plan and for downgrades. */
export function isPlanDisabled(user: PricingUser | null, productId: string, now: Date): boolean {
  const targetLevel = productPlanLevel(productId);
  if (targetLevel > 0) {
    const currentLevel = currentSellerPlanLevel(user, now);
    if (currentLevel > 0 && targetLevel <= currentLevel) return true;
  }
  return productId.toLowerCase().includes('buyer') && isActivePlan(user, productId, now);
}

/** Whether the user is an agent (by role, available roles, agent id or licence). */
export function isAgent(user: PricingUser | null): boolean {
  if (!user) return false;
  return !!(
    user.availableRoles?.includes(UserRole.AGENT) ||
    user.role === UserRole.AGENT ||
    user.agentId ||
    user.licenseNumber
  );
}
