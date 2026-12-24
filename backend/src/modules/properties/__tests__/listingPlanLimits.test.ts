/** What a seller's plan allows when a listing is created through the API. */
process.env.FRONTEND_DIST_PATH = '/nonexistent';

import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../../../app/composition/createApp';
import { createMockUser, csrfHeaders } from '../../../__tests__/setup';
import { Subscription } from '../../billing/models';
import { User } from '../../users/models';
import { Property } from '../models';

const app = createApp();
const listing = {
  title: 'Apartment by the park', description: 'Two bedrooms, south facing, close to the park.', price: 120000,
  propertyType: 'apartment', listingType: 'sale', address: '1 Main Street', city: 'Pristina', country: 'Kosovo',
  lat: 42.66, lng: 21.16, beds: 2, baths: 1, livingRooms: 1, sqft: 85, yearBuilt: 2010,
  imageUrl: 'https://example.com/a.jpg', images: [{ url: 'https://example.com/a.jpg' }],
};
const inDays = (days: number) => new Date(Date.now() + days * 86_400_000);
let n = 0;
const seller = (over: Record<string, unknown> = {}) => User.create(createMockUser({
  email: `plan-limit-${++n}@example.com`, phone: '+38344111222', role: 'private_seller', availableRoles: ['private_seller'], ...over,
}));
const pro = async (subscription: Record<string, unknown>, expirationDate = inDays(20)) => {
  const user = await seller({
    isSubscribed: true, subscriptionPlan: 'seller_pro_monthly',
    subscription: { tier: 'pro', status: 'active', listingsLimit: 20, activeListingsCount: 0, privateSellerCount: 0, agentCount: 0, monthResetDate: new Date(), ...subscription },
  });
  await Subscription.create({
    userId: user._id, store: 'web', productId: 'seller_pro_monthly', purchaseToken: `t-${n}`, status: 'active',
    startDate: inDays(-10), renewalDate: expirationDate, expirationDate, price: 25, currency: 'EUR',
  });
  return user;
};
const post = (id: unknown, body: object = listing) => request(app).post('/api/properties')
  .set({ ...csrfHeaders, Authorization: `Bearer ${jwt.sign({ id: String(id), type: 'access' }, process.env.JWT_SECRET!)}` }).send(body);
const planOf = async (id: unknown) => (await User.findById(id).lean())!;

describe('plan limits when creating a listing', () => {
  it('counts a Pro listing against the month and stops at the monthly number', async () => {
    const user = await pro({ listingsCreatedThisMonth: 19, activeListingsCount: 40 });
    const made = await post(user._id);
    expect(made.status).toBe(201);
    expect(made.body.updatedSubscription).toMatchObject({ tier: 'pro', listingsLimit: 20, listingsCreatedThisMonth: 20, activeListingsCount: 41, privateSellerCount: 1 });

    const refused = await post(user._id);
    expect(refused.status).toBe(403);
    expect(refused.body).toEqual({
      message: 'You have reached your monthly listing limit (20/20). Resets at the start of next month.',
      code: 'MONTHLY_LISTING_LIMIT_REACHED', tier: 'pro', created: 20, monthlyAllowance: 20,
    });
  });

  it('starts the count again in a new month', async () => {
    const past = new Date(); past.setDate(1); past.setMonth(past.getMonth() - 1);
    const user = await pro({ listingsCreatedThisMonth: 20, monthResetDate: past });
    expect((await post(user._id)).body.updatedSubscription.listingsCreatedThisMonth).toBe(1);
  });

  it('fills in the plan of a paying user whose record misses it', async () => {
    const user = await pro({});
    await User.updateOne({ _id: user._id }, { $set: { isSubscribed: false }, $unset: { subscriptionPlan: 1, subscriptionExpiresAt: 1 } });
    const made = await post(user._id);
    expect(made.status).toBe(201);
    expect(made.body.updatedSubscription.listingsCreatedThisMonth).toBe(1);
    expect(await planOf(user._id)).toMatchObject({ isSubscribed: true, subscriptionPlan: 'seller_pro_monthly', subscriptionExpiresAt: expect.any(Date) });
  });

  it('puts an ended Pro plan back to the free limit', async () => {
    const user = await pro({ activeListingsCount: 3 }, inDays(-1));
    const refused = await post(user._id);
    expect(refused.status).toBe(403);
    expect(refused.body).toMatchObject({ code: 'FREE_LISTING_LIMIT_REACHED', tier: 'free', limit: 3, current: 3, upgradeAvailable: true });
    const after = await planOf(user._id);
    expect(after).toMatchObject({ isSubscribed: false, subscription: { tier: 'free', status: 'expired', listingsLimit: 3 } });
    expect(after.subscriptionPlan).toBeUndefined();
  });

  it('gives the last free place to one of two listings sent together', async () => {
    const user = await seller();
    await User.updateOne({ _id: user._id }, { $set: { 'subscription.activeListingsCount': 2 } });
    const answers = await Promise.all([post(user._id), post(user._id, { ...listing, address: '2 Main Street' })]);
    expect(answers.map(r => r.status).sort()).toEqual([201, 403]);
    expect(await Property.countDocuments({ sellerId: user._id })).toBe(1);
    expect((await planOf(user._id)).subscription.activeListingsCount).toBe(3);
  });

  it('gives the place back when the listing cannot be saved', async () => {
    const user = await seller();
    const refused = await post(user._id, { ...listing, propertyType: 'spaceship' });
    expect(refused.status).toBe(400);
    expect((await planOf(user._id)).subscription).toMatchObject({ activeListingsCount: 0, privateSellerCount: 0 });
  });

  it('refuses a buyer without a plan, and a seller without a phone or photo', async () => {
    const buyer = await seller({ role: 'buyer', availableRoles: ['buyer'], subscription: { tier: 'buyer', status: 'active', listingsLimit: 0 } });
    const answers = [
      await post(buyer._id),
      await post((await seller({ phone: '' }))._id),
      await post((await seller())._id, { ...listing, images: [] }),
    ];
    expect(answers.map(r => [r.status, r.body.code])).toEqual([[403, 'BUYER_CANNOT_CREATE_LISTING'], [422, 'PHONE_REQUIRED'], [422, 'IMAGES_REQUIRED']]);
  });
});
