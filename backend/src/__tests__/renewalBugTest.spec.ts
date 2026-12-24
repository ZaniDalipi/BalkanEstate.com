/**
 * Renewing a subscription and the monthly listing allowance.
 *
 * The allowance is per calendar month: renewing inside the same month does not
 * add listings, a new month starts the count again, and the total never grows
 * with the number of months. (The earlier version of this file tested the
 * cumulative model, whose API was removed.)
 */

import User from '../modules/users/infrastructure/models/User';
import Product from '../modules/billing/infrastructure/models/Product';
import listingLimitService from '../modules/billing/application/listingLimitService';
import { createMockUser } from './setup';

const ALLOWANCE = 30;
const lastMonth = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() - 1, 15);
};

const subscriber = (created: number, monthResetDate: Date, subscription: Record<string, unknown> = {}) =>
  User.create(createMockUser({
    role: 'agent',
    subscriptionPlan: 'agency_monthly_test',
    subscription: { tier: 'agency_agent', status: 'active', listingsLimit: ALLOWANCE, listingsCreatedThisMonth: created, monthResetDate, ...subscription },
  }));

describe('renewal and the monthly listing allowance', () => {
  beforeEach(async () => {
    await Product.create({
      productId: 'agency_monthly_test', name: 'Agency Monthly', tier: 'agency', listingsLimit: ALLOWANCE,
      billingPeriod: 'monthly', price: 99, currency: 'EUR', isActive: true, isVisible: true, features: [],
      targetRole: 'agent', displayOrder: 1, highlighted: false,
    });
  });

  it('keeps the same allowance and count when the user renews within the month', async () => {
    const user = await subscriber(20, new Date());
    const before = await listingLimitService.getMonthlyUsage(String(user._id));

    user.subscription.expiresAt = new Date(Date.now() + 31 * 24 * 60 * 60 * 1000);
    await user.save();

    const after = await listingLimitService.getMonthlyUsage(String(user._id));
    expect(before).toMatchObject({ monthlyAllowance: ALLOWANCE, created: 20, remaining: 10 });
    expect(after).toEqual(before);
  });

  it('starts again at the full allowance in a new month, without adding months up', async () => {
    const user = await subscriber(ALLOWANCE, lastMonth());
    const usage = await listingLimitService.getMonthlyUsage(String(user._id));

    expect(usage).toMatchObject({ monthlyAllowance: ALLOWANCE, created: 0, remaining: ALLOWANCE });
    expect(await listingLimitService.canCreateListing(String(user._id))).toBe(true);
  });

  it('refuses a listing over the allowance and accepts one just under it', async () => {
    const full = await subscriber(ALLOWANCE, new Date());
    expect(await listingLimitService.canCreateListing(String(full._id))).toBe(false);

    full.subscription.listingsCreatedThisMonth = ALLOWANCE - 1;
    await full.save();
    expect(await listingLimitService.canCreateListing(String(full._id))).toBe(true);
  });

  it('prefers an allowance set on the account over the product default', async () => {
    const user = await subscriber(ALLOWANCE, new Date(), { listingsLimit: ALLOWANCE + 5 });
    expect(await listingLimitService.getMonthlyUsage(String(user._id))).toMatchObject({ monthlyAllowance: ALLOWANCE + 5, remaining: 5 });

    user.subscription.listingsLimit = 0;
    await user.save();
    expect(await listingLimitService.getMonthlyUsage(String(user._id))).toMatchObject({ monthlyAllowance: ALLOWANCE });
  });

  it('counts a missing reset date as a new month', () => {
    expect(listingLimitService.isMonthBoundaryPassed(undefined)).toBe(true);
    expect(listingLimitService.isMonthBoundaryPassed(new Date())).toBe(false);
    expect(listingLimitService.isMonthBoundaryPassed(lastMonth())).toBe(true);
  });

  it('puts the count back to zero on a monthly reset', async () => {
    const user = await subscriber(12, new Date());
    await listingLimitService.resetMonthlyCounter(String(user._id));
    expect((await User.findById(user._id))!.subscription.listingsCreatedThisMonth).toBe(0);
  });
});
