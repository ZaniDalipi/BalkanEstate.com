import { describe, expect, it } from 'vitest';
import { canCreateAgency, hasPlanToJoinAgency, isPaidPlan } from './subscriptionHelpers';
import type { UserSubscription } from '../types/user.types';

const plan = (tier: string, status = 'active') => ({ tier, status }) as UserSubscription;

describe('agency rules', () => {
  it('lets the holder of an Enterprise plan create their agency, once', () => {
    expect(canCreateAgency(plan('agency_owner'), [], { role: 'agent' }).allowed).toBe(true);
    expect(canCreateAgency(plan('agency_owner'), [], { role: 'agent', agencyId: 'a1' }).allowed).toBe(false);
    expect(canCreateAgency(plan('agency_owner'), [], { role: 'buyer' }).allowed).toBe(false);
  });

  it.each([['pro', 'active', true], ['agency_owner', 'active', true], ['agency_agent', 'trial', true], ['pro', 'canceled', true], ['pro', 'expired', false], ['buyer', 'active', false], ['free', 'active', false]])(
    'joining an agency with %s (%s): %s', (tier, status, allowed) => { expect(hasPlanToJoinAgency(plan(tier, status))).toBe(allowed); },
  );
});

it.each([['pro', 'active', true], ['buyer', 'active', true], ['agency_agent', 'pending_cancellation', true], ['pro', 'expired', false], ['free', 'active', false]])(
  'a paid plan that runs: %s (%s): %s', (tier, status, paid) => { expect(isPaidPlan(plan(tier, status))).toBe(paid); },
);
