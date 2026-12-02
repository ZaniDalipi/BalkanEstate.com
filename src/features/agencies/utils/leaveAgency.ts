import type { User } from '@/types';
import type { LeaveAgencyResult } from '../api/agencyApi';

/**
 * The changes to the signed-in user after they leave their agency.
 *
 * When the agency paid for their plan, the API sends a free-tier snapshot
 * (tier, status, limits, coupons). It is merged into the current subscription
 * so the usage counters the snapshot doesn't carry (active listings, monthly
 * count…) are kept; replacing the whole object used to drop them until reload.
 */
export const userAfterLeavingAgency = (
  current: Pick<User, 'subscription'>,
  result: Pick<LeaveAgencyResult, 'subscription'>,
  agencyName: string,
): Partial<User> => {
  const changes: Partial<User> = { agencyId: null, agencyName };
  if (!result.subscription) return changes;
  changes.subscription = current.subscription
    ? { ...current.subscription, ...result.subscription }
    : { activeListingsCount: 0, privateSellerCount: 0, agentCount: 0, ...result.subscription };
  return changes;
};
