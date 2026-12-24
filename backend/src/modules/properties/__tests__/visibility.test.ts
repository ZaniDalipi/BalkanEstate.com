/** What is not public is only for its seller and for admins, whoever holds the id. */
import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import Property from '../infrastructure/models/Property';
import User from '../../users/infrastructure/models/User';
import propertyRoutes from '../presentation/propertyRoutes';
import { ogShareHandler } from '../../seo/presentation/ogController';
import { createMockUser } from '../../../__tests__/setup';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'a-secret-only-for-this-test-0123456789';
const app = express();
app.use('/api/properties', propertyRoutes);
app.get('/api/og/property/:slug', ogShareHandler);

const person = (role: string, n: number) =>
  User.create(createMockUser({ email: `v${n}@test.local`, phone: `+3834411133${n}`, role }));
const signedIn = (user: { _id: unknown }) => `Bearer ${jwt.sign({ id: String(user._id) }, process.env.JWT_SECRET!)}`;

const setUp = async (over: Record<string, unknown>) => {
  const [seller, other, admin] = await Promise.all([person('private_seller', 1), person('buyer', 2), person('admin', 3)]);
  const listing = await Property.create({
    sellerId: seller._id, createdByName: 'S', createdByEmail: 's@test.local', createdAsRole: 'private_seller', listingType: 'sale',
    title: 'Quiet flat', price: 150000, address: '1 Test St', city: 'Novi Sad', country: 'Serbia', beds: 2, baths: 1, livingRooms: 1,
    sqft: 80, yearBuilt: 2020, description: 'Bright', imageUrl: 'https://x.test/a.jpg', images: [], specialFeatures: [], materials: [],
    lat: 45.2, lng: 19.8, propertyType: 'apartment', ...over,
  });
  const read = async (path = '', user?: { _id: unknown }) => {
    const call = request(app).get(`/api/properties/${listing._id}${path}`);
    return (await (user ? call.set('Authorization', signedIn(user)) : call)).status;
  };
  const preview = async () => (await request(app).get(`/api/og/property/${listing._id}`).set('User-Agent', 'facebookexternalhit/1.1')).text;
  return { listing, seller, other, admin, read, preview };
};

describe('one listing by its id', () => {
  it.each([
    ['a draft', { status: 'draft' }],
    ['a listing awaiting review', { status: 'pending' }],
    ['a luxury villa awaiting approval', { status: 'active', propertyType: 'luxury-villa', villaApprovalStatus: 'pending' }],
  ])('%s is shown to its seller and admins only', async (_what, over) => {
    const { listing, seller, other, admin, read, preview } = await setUp(over);
    for (const path of ['', '/price-history', '/area-prices', '/air-quality', '/surroundings']) {
      expect([path, await read(path), await read(path, other)]).toEqual([path, 404, 404]);
    }
    // Nobody saw it, so no view is counted.
    expect((await Property.findById(listing._id))?.views).toBe(0);
    expect([await read('', seller), await read('', admin), await read('/price-history', seller)]).toEqual([200, 200, 200]);
    expect(await preview()).not.toContain('Quiet flat');
  });

  it.each(['active', 'sold', 'rented'])('a listing that is %s is shown to everyone', async (status) => {
    const { read, preview } = await setUp({ status });
    expect([await read(), await read('/price-history')]).toEqual([200, 200]);
    expect(await preview()).toContain('Quiet flat');
  });
});
