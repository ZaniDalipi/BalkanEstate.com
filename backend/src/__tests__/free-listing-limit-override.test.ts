/**
 * A free account posts up to the limit an admin gave it.
 *
 * Regression: an admin raised a free seller to 50 and every screen showed
 * "3 / 50", but creating a listing still compared against the fixed default of 3.
 */
import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { Request, Response } from 'express';
import { adjustListingLimit } from '../controllers/adminSubscriptionController';
import User from '../models/User';
import propertyRoutes from '../routes/propertyRoutes';
import { freeListingLimit } from '../utils/planListingLimit';
import { createMockUser } from './setup';

jest.mock('../services/engagementService', () => ({
  ...jest.requireActual('../services/engagementService'),
  createNotificationWithPush: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('../services/geocodingService', () => ({
  ...jest.requireActual('../services/geocodingService'),
  geocodeProperty: jest.fn().mockResolvedValue({ lat: 42, lng: 20.97 }),
}));

const app = express().use(express.json()).use('/api/properties', propertyRoutes);

const makeUser = (subscription: Record<string, unknown>) => User.create(createMockUser({
  email: 'free-seller@example.com', phone: '+38971123456', role: 'private_seller',
  isSubscribed: false, subscriptionPlan: undefined, subscription,
}));

const adminSetsLimit = (userId: unknown, listingsLimit: number) => new Promise<unknown>((resolve) => {
  const res = { status: () => res, json: resolve } as unknown as Response;
  void adjustListingLimit({ params: { userId: String(userId) }, body: { listingsLimit } } as unknown as Request, res);
});

const post = (userId: unknown) => request(app)
  .post('/api/properties')
  .set('Authorization', `Bearer ${jwt.sign({ id: userId, type: 'access' }, process.env.JWT_SECRET || 'test-secret', { expiresIn: '1h' })}`)
  .send({
    title: 'Flat in Tetovo', price: 90000, address: 'Ilindenska 1', city: 'Tetovo', country: 'North Macedonia',
    beds: 2, baths: 1, livingRooms: 1, sqft: 80, yearBuilt: 2020, parking: 0, description: 'A bright flat',
    imageUrl: 'https://media.example.com/a.jpg', images: [{ url: 'https://media.example.com/a.jpg', publicId: 'a', tag: 'exterior' }],
    lat: 42, lng: 20.97, propertyType: 'apartment', specialFeatures: [], materials: [], createdAsRole: 'private_seller',
  });

describe('posting on a free account', () => {
  it('goes past 3 once an admin raised the limit', async () => {
    const user = await makeUser({ tier: 'free', status: 'active', listingsLimit: 3, activeListingsCount: 3 });
    expect((await post(user._id)).body).toMatchObject({ code: 'FREE_LISTING_LIMIT_REACHED', limit: 3 });

    await adminSetsLimit(user._id, 50);

    expect((await post(user._id)).status).toBe(201);
    expect((await User.findById(user._id))?.subscription.activeListingsCount).toBe(4);
  });

  it('stops at the raised limit and names it', async () => {
    const user = await makeUser({ tier: 'free', status: 'active', listingsLimit: 50, activeListingsCount: 50 });
    const response = await post(user._id);
    expect(response.status).toBe(403);
    expect(response.body).toMatchObject({ code: 'FREE_LISTING_LIMIT_REACHED', limit: 50, current: 50 });
  });

  it('goes back to 3 when a paid plan has ended', async () => {
    const user = await makeUser({ tier: 'pro', status: 'active', listingsLimit: 250, activeListingsCount: 3 });
    expect((await post(user._id)).body).toMatchObject({ code: 'FREE_LISTING_LIMIT_REACHED', limit: 3 });
  });
});

describe('freeListingLimit', () => {
  it.each([
    [undefined, 3],
    [{ tier: 'free', listingsLimit: 0 }, 3],
    [{ tier: 'free', listingsLimit: 1 }, 1],
    [{ tier: 'free', listingsLimit: 50 }, 50],
    [{ tier: 'buyer', listingsLimit: 5 }, 5],
    [{ tier: 'agency_agent', listingsLimit: 30 }, 3],
  ])('%j -> %i', (subscription, limit) => {
    expect(freeListingLimit(subscription)).toBe(limit);
  });
});
