/**
 * How many listings a plan allows. The allowance counts per calendar month:
 * renewing does not add to it, a new month starts it again, and what was
 * published before stays online.
 *
 * Replaces renewalBugTest.spec.ts, which described an older rule (30 more
 * listings for every month of the plan) that the service no longer has.
 */
import User from '../modules/users/infrastructure/models/User';
import Product from '../modules/billing/infrastructure/models/Product';
import listingLimitService from '../modules/billing/application/listingLimitService';

const PLAN = 'agency_monthly_test';
const lastMonth = () => { const day = new Date(); day.setDate(0); return day; };

const subscriber = (subscription: Record<string, unknown>) => User.create({
  email: 'renewal@example.test', password: 'S3cur€Pass!x9Kw', name: 'Renewal', role: 'agent', subscriptionPlan: PLAN,
  subscription: { tier: 'agency_agent', status: 'active', monthResetDate: new Date(), ...subscription },
});

beforeEach(async () => {
  await Product.create({
    productId: PLAN, name: 'Agency Monthly', tier: 'agency', listingsLimit: 30, billingPeriod: 'monthly', price: 99,
    currency: 'EUR', isActive: true, isVisible: true, features: [], targetRole: 'agent', displayOrder: 1, highlighted: false,
  });
});

describe('monthly listing allowance', () => {
  it('does not grow when the plan is renewed within the month', async () => {
    const user = await subscriber({ listingsLimit: 30, listingsCreatedThisMonth: 20 });
    user.set('subscription.subscriptionCycleEndDate', new Date(Date.now() + 60 * 24 * 60 * 60 * 1000));
    await user.save();
    expect(await listingLimitService.getMonthlyUsage(user.id)).toMatchObject({ monthlyAllowance: 30, created: 20, remaining: 10 });
  });

  it('starts again in a new month', async () => {
    const user = await subscriber({ listingsLimit: 30, listingsCreatedThisMonth: 30, monthResetDate: lastMonth() });
    expect(await listingLimitService.canCreateListing(user.id)).toBe(true);
    expect(await listingLimitService.getMonthlyUsage(user.id)).toMatchObject({ created: 0, remaining: 30 });
  });

  it('stops at the limit, and never shows a negative rest', async () => {
    const user = await subscriber({ listingsLimit: 30, listingsCreatedThisMonth: 31 });
    expect(await listingLimitService.canCreateListing(user.id)).toBe(false);
    expect((await listingLimitService.getMonthlyUsage(user.id)).remaining).toBe(0);
  });

  it('takes the plan\'s number from the product, and refuses an unknown plan', async () => {
    expect(await listingLimitService.getMonthlyAllowance(PLAN)).toBe(30);
    await expect(listingLimitService.getMonthlyAllowance('no_such_plan')).rejects.toThrow();
  });
});
