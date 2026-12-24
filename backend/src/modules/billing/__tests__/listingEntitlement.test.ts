/** How many listings a plan allows this month. */
import { User } from '../../users/models';
import { createMockUser } from '../../../__tests__/setup';
import { listingLimitService } from '../index';
import { Product } from '../models';

const lastMonth = () => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); return d; };
let n = 0;
const subscriber = async (subscription: Record<string, unknown>, plan: string | undefined = 'seller_pro_monthly') =>
  String((await User.create(createMockUser({
    email: `plan${++n}@example.com`, subscriptionPlan: plan,
    subscription: { tier: 'pro', status: 'active', activeListingsCount: 0, privateSellerCount: 0, agentCount: 0, monthResetDate: new Date(), ...subscription },
  })))._id);

describe('listing entitlement', () => {
  it('allows listings up to the monthly number and not one more', async () => {
    expect(await listingLimitService.canCreateListing(await subscriber({ listingsLimit: 15, listingsCreatedThisMonth: 14 }))).toBe(true);
    expect(await listingLimitService.canCreateListing(await subscriber({ listingsLimit: 15, listingsCreatedThisMonth: 15 }))).toBe(false);
  });

  it('starts again in a new month', async () => {
    const id = await subscriber({ listingsLimit: 15, listingsCreatedThisMonth: 15, monthResetDate: lastMonth() });
    expect(await listingLimitService.canCreateListing(id)).toBe(true);
    expect(await listingLimitService.getMonthlyUsage(id)).toMatchObject({ monthlyAllowance: 15, created: 0, remaining: 15 });
  });

  it('allows nothing without a plan, or for a user who does not exist', async () => {
    const noPlan = String((await User.create(createMockUser({ email: 'noplan@example.com' })))._id);
    expect(await listingLimitService.canCreateListing(noPlan)).toBe(false);
    expect(await listingLimitService.canCreateListing('64b000000000000000000001')).toBe(false);
  });

  it('takes the number from the plan on sale, and refuses one that is not', async () => {
    await Product.create({ productId: 'on_sale', name: 'A', description: 'a', price: 1, currency: 'EUR', billingPeriod: 'monthly', listingsLimit: 15, isActive: true, type: 'subscription', targetRole: 'seller' });
    expect(await listingLimitService.getMonthlyAllowance('on_sale')).toBe(15);
    await Product.updateOne({ productId: 'on_sale' }, { isActive: false });
    await expect(listingLimitService.getMonthlyAllowance('on_sale')).rejects.toThrow(/not found/);
  });
});
