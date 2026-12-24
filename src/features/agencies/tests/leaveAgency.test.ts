import { describe, expect, it } from 'vitest';
import type { User } from '@/src/shared/types/models';
import { userAfterLeavingAgency } from '../domain/leaveAgency';

type Subscription = NonNullable<User['subscription']>;

const current: Subscription = {
  tier: 'agency_agent', status: 'active', listingsLimit: 500,
  activeListingsCount: 7, privateSellerCount: 0, agentCount: 1, listingsCreatedThisMonth: 3,
};
const freeSnapshot = {
  tier: 'free' as const, status: 'expired' as const, listingsLimit: 3, savedSearchesLimit: 1,
  promotionCoupons: { monthly: 0, available: 0, used: 0, rollover: 0 },
};

describe('userAfterLeavingAgency', () => {
  it('clears the agency and names the user independent', () => {
    expect(userAfterLeavingAgency({ subscription: current }, {}, 'Independent Agent'))
      .toEqual({ agencyId: null, agencyName: 'Independent Agent' });
  });

  it('applies the free-tier snapshot but keeps the usage counters', () => {
    const changes = userAfterLeavingAgency({ subscription: current }, { subscription: freeSnapshot }, 'Independent Agent');
    expect(changes.subscription).toMatchObject({
      tier: 'free', status: 'expired', listingsLimit: 3,
      activeListingsCount: 7, listingsCreatedThisMonth: 3, agentCount: 1,
    });
  });

  it('starts the counters at zero when the user had no subscription', () => {
    const changes = userAfterLeavingAgency({}, { subscription: freeSnapshot }, 'Independent Agent');
    expect(changes.subscription).toMatchObject({ tier: 'free', activeListingsCount: 0, privateSellerCount: 0, agentCount: 0 });
  });
});
