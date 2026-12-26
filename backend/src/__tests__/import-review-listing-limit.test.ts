/**
 * Publishing an imported draft must allow exactly as many listings as the
 * create-listing form does: three live listings for an account without a
 * plan, the monthly allowance for a pro or agency plan.
 */

import { Types } from 'mongoose';

jest.mock('../services/geocodingService', () => ({ geocodeAddress: jest.fn(async () => null) }));
jest.mock('../sockets/propertySocket', () => ({
  emitPropertyCreated: jest.fn(),
  emitPropertyUpdated: jest.fn(),
}));
jest.mock('../middleware/cache', () => ({ invalidateCache: jest.fn(async () => undefined) }));

import ImportedListingDraft from '../models/ImportedListingDraft';
import ListingSource from '../models/ListingSource';
import Property from '../models/Property';
import User from '../models/User';
import { acceptDraft, bulkReview } from '../services/importReviewService';
import listingLimitService from '../services/listingLimitService';
import { readSubscriptionCounters } from '../services/subscriptionCounters';
import { createMockUser } from './setup';

const SLUG = 'user-feed';

const seedDrafts = async (userId: Types.ObjectId, count: number): Promise<string[]> => {
  const source = new Types.ObjectId();
  await ListingSource.collection.insertOne({ _id: source, slug: SLUG, name: 'pazar3.mk', userId } as never);
  const drafts = Array.from({ length: count }, (_, i) => {
    const data = {
      sellerId: userId,
      createdAsRole: 'private_seller',
      title: `Flat ${i}`,
      description: 'Two bedrooms',
      address: 'Center 1',
      city: 'Skopje',
      country: 'North Macedonia',
      price: 90000,
      propertyType: 'apartment',
      listingType: 'sale',
      lat: 41.99,
      lng: 21.43,
      sqft: 55,
    };
    return {
      _id: new Types.ObjectId(),
      userId,
      source,
      sourceSlug: SLUG,
      sourceListingId: `ext-${i}`,
      kind: 'new',
      status: 'pending',
      data,
      original: data,
      incomingHash: 'hash',
    };
  });
  await ImportedListingDraft.collection.insertMany(drafts as never);
  return drafts.map((d) => String(d._id));
};

const publishAll = (userId: Types.ObjectId, ids: string[]) =>
  bulkReview(userId, ids.map((id) => ({ id, draftId: id })), 'accept');

const idOf = (user: { _id: unknown }) => user._id as Types.ObjectId;

describe('publishing imported drafts without a listing plan', () => {
  it.each(['buyer', 'private_seller'])('lets a %s with no listings publish three, and no more', async (role) => {
    const userId = idOf(await User.create(createMockUser({ role })));
    const ids = await seedDrafts(userId, 4);

    const result = await publishAll(userId, ids);

    expect(result.succeeded).toEqual(ids.slice(0, 3));
    expect(result.failed).toMatchObject([{ id: ids[3], code: 'LISTING_LIMIT_REACHED' }]);
    expect(await Property.countDocuments({ sellerId: userId, status: 'active' })).toBe(3);
    // The count the create-listing form shows and checks; no monthly one is kept.
    expect(await readSubscriptionCounters(userId)).toMatchObject({
      activeListingsCount: 3,
      privateSellerCount: 3,
      listingsCreatedThisMonth: 0,
    });
  });

  it('counts the listings the owner already has live', async () => {
    const userId = idOf(await User.create(createMockUser({ subscription: { activeListingsCount: 3 } })));
    const [id] = await seedDrafts(userId, 1);

    await expect(acceptDraft(userId, id)).rejects.toMatchObject({
      code: 'LISTING_LIMIT_REACHED',
      details: { limit: 3, used: 3 },
    });
  });

  it('works for an older account saved without subscription details', async () => {
    const userId = idOf(await User.create(createMockUser()));
    await User.collection.updateOne({ _id: userId }, { $unset: { subscription: 1 } });
    const [id] = await seedDrafts(userId, 1);

    await expect(acceptDraft(userId, id)).resolves.toMatchObject({ kind: 'new' });
  });

  it('refuses a buyer whose account allows no listings', async () => {
    const user = await User.create(createMockUser({ subscription: { listingsLimit: 0 } }));
    await expect(listingLimitService.getListingUsage(String(user._id))).resolves.toMatchObject({ remaining: 0 });
  });
});

describe('publishing imported drafts on a monthly plan', () => {
  const proUser = (subscription: Record<string, unknown>) =>
    User.create(createMockUser({
      role: 'private_seller',
      subscriptionPlan: 'seller_pro_monthly',
      subscription: { tier: 'pro', status: 'active', listingsLimit: 20, ...subscription },
    }));

  it('stops at the monthly allowance, however few listings are live', async () => {
    const userId = idOf(await proUser({ listingsCreatedThisMonth: 19, monthResetDate: new Date(), activeListingsCount: 0 }));
    const ids = await seedDrafts(userId, 2);

    const result = await publishAll(userId, ids);

    expect(result.succeeded).toHaveLength(1);
    expect(result.failed[0].code).toBe('LISTING_LIMIT_REACHED');
  });

  it('starts the count over with the first listing of a new month', async () => {
    const lastYear = new Date();
    lastYear.setFullYear(lastYear.getFullYear() - 1);
    const userId = idOf(await proUser({ listingsCreatedThisMonth: 20, monthResetDate: lastYear }));
    const [id] = await seedDrafts(userId, 1);

    await acceptDraft(userId, id);

    const usage = await listingLimitService.getListingUsage(String(userId));
    expect(usage).toEqual({ limit: 20, used: 1, remaining: 19 });
  });
});
