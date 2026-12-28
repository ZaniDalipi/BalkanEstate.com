/**
 * What somebody may do with the plan they have.
 *
 * How many listings, searches or coupons a plan gives is not written here:
 * those numbers are the products', and staff can change them.
 */

import { UserSubscription, UserRole } from '../types/user.types';

/**
 * Check if user can create an agency
 * Uses multiple indicators to determine agent status (matching backend logic)
 * Database is the single source of truth for agent status
 */
export function canCreateAgency(
  subscription: Pick<UserSubscription, 'tier'> | undefined,
  availableRoles: UserRole[] | undefined,
  userFields?: {
    role?: UserRole | string;
    agentId?: string;
    licenseNumber?: string;
    /** The agency the account belongs to now, if any. */
    agencyId?: string;
  }
): { allowed: boolean; reason?: string } {
  // Must be an active agent first - check multiple indicators (matches backend logic)
  // Database is the single source of truth, check all possible agent indicators
  const isAgent =
    availableRoles?.includes(UserRole.AGENT) ||
    userFields?.role === UserRole.AGENT ||
    userFields?.role === 'agent' ||
    !!userFields?.agentId ||
    !!userFields?.licenseNumber;

  if (!isAgent) {
    return {
      allowed: false,
      reason: 'You must be an agent to create an agency',
    };
  }

  // The Enterprise plan alone is no agency: whoever has it may still need to create theirs
  if (subscription?.tier === 'agency_owner' && userFields?.agencyId) {
    return {
      allowed: false,
      reason: 'You already own an agency',
    };
  }

  // Agent can create an agency - no Pro subscription required
  return { allowed: true };
}

const RUNNING = ['active', 'trial', 'grace', 'canceled', 'pending_cancellation'];
type PlanOfAccount = Pick<UserSubscription, 'tier' | 'status'> | undefined;

/** Any plan that is paid for, also one that is cancelled but still runs. */
export function isPaidPlan(subscription: PlanOfAccount): boolean {
  return !!subscription && subscription.tier !== 'free' && RUNNING.includes(subscription.status);
}

/**
 * Whether the account may join an agency with an invitation code. The same rule
 * as on the server: a running Pro, Enterprise or agency plan, also one that is cancelled but still paid for.
 */
export function hasPlanToJoinAgency(subscription: PlanOfAccount): boolean {
  return isPaidPlan(subscription) && ['pro', 'agency_owner', 'agency_agent'].includes(subscription?.tier ?? '');
}

/**
 * Check if subscription is expired or expiring soon
 */
export function getSubscriptionStatus(subscription: UserSubscription | undefined): {
  isActive: boolean;
  isExpiringSoon: boolean;
  daysRemaining: number | null;
} {
  if (!subscription) {
    return { isActive: false, isExpiringSoon: false, daysRemaining: null };
  }

  const isActive = subscription.status === 'active' || subscription.status === 'trial';

  if (!subscription.expiresAt) {
    return { isActive, isExpiringSoon: false, daysRemaining: null };
  }

  const expiresAt = new Date(subscription.expiresAt);
  const now = new Date();
  const daysRemaining = Math.ceil((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  return {
    isActive,
    isExpiringSoon: daysRemaining <= 7 && daysRemaining > 0,
    daysRemaining: daysRemaining > 0 ? daysRemaining : 0,
  };
}
