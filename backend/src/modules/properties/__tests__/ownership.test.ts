/** A listing belongs to its seller: nobody else can change it, and the plan's counters follow it. */
process.env.FRONTEND_DIST_PATH = '/nonexistent';

import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../../../app/composition/createApp';
import { createMockUser, csrfHeaders } from '../../../__tests__/setup';
import { User } from '../../users/models';
import { Property } from '../models';

const app = createApp();
const as = (id: unknown) => ({ ...csrfHeaders, Authorization: `Bearer ${jwt.sign({ id: String(id), type: 'access' }, process.env.JWT_SECRET!)}` });
const newUser = (email: string) => User.create(createMockUser({ email, phone: '+38344111222', role: 'private_seller', availableRoles: ['private_seller'] }));

const listing = {
  title: 'Apartment by the park', description: 'Two bedrooms, south facing, close to the park.', price: 120000,
  propertyType: 'apartment', listingType: 'sale', address: '1 Main Street', city: 'Pristina', country: 'Kosovo',
  lat: 42.66, lng: 21.16, beds: 2, baths: 1, livingRooms: 1, sqft: 85, yearBuilt: 2010,
  imageUrl: 'https://example.com/a.jpg', images: [{ url: 'https://example.com/a.jpg' }],
};
const create = async (owner: { _id: unknown }, body: object = listing) => {
  const res = await request(app).post('/api/properties').set(as(owner._id)).send(body);
  expect(res.status).toBe(201);
  return Property.findOne({ sellerId: owner._id }).sort({ createdAt: -1 });
};
const counted = async (id: unknown) => {
  const { subscription } = (await User.findById(id).lean())!;
  return { active: subscription.activeListingsCount, privateSeller: subscription.privateSellerCount };
};

describe('listing ownership', () => {
  it('lets only the seller change, close or delete a listing', async () => {
    const owner = await newUser('owner@example.com');
    const stranger = await newUser('stranger@example.com');
    const id = String((await create(owner))!._id);

    const attempts = await Promise.all([
      request(app).put(`/api/properties/${id}`).set(as(stranger._id)).send({ price: 1 }),
      request(app).patch(`/api/properties/${id}/mark-sold`).set(as(stranger._id)).send({}),
      request(app).patch(`/api/properties/${id}/renew`).set(as(stranger._id)).send({}),
      request(app).delete(`/api/properties/${id}`).set(as(stranger._id)),
    ]);
    expect(attempts.map(r => r.status)).toEqual([403, 403, 403, 403]);
    expect(await Property.findById(id).lean()).toMatchObject({ price: 120000, status: 'active' });

    expect((await request(app).put(`/api/properties/${id}`).set(as(owner._id)).send({ price: 110000 })).status).toBe(200);
    expect((await Property.findById(id))!.price).toBe(110000);
  });

  it('ignores a seller, view count or promotion sent by the browser', async () => {
    const owner = await newUser('honest@example.com');
    const other = await newUser('victim@example.com');
    const made = await create(owner, { ...listing, sellerId: String(other._id), views: 9999, isPromoted: true, promotionTier: 'premium' });
    expect(String(made!.sellerId)).toBe(String(owner._id));
    expect(made).toMatchObject({ views: 0 });
    expect(made!.isPromoted ?? false).toBe(false);
    expect(await Property.countDocuments({ sellerId: other._id })).toBe(0);
  });

  it('counts a listing when it is created and gives the place back when it is deleted', async () => {
    const owner = await newUser('counter@example.com');
    const made = await create(owner);
    expect(await counted(owner._id)).toEqual({ active: 1, privateSeller: 1 });

    expect((await request(app).delete(`/api/properties/${made!._id}`).set(as(owner._id))).status).toBe(200);
    expect(await counted(owner._id)).toEqual({ active: 0, privateSeller: 0 });
  });

  it('stops a free account at its limit, without creating or counting a listing', async () => {
    const owner = await newUser('full@example.com');
    for (let i = 0; i < 3; i++) await create(owner, { ...listing, address: `${i + 1} Main Street`, title: `Apartment number ${i + 1}` });
    const refused = await request(app).post('/api/properties').set(as(owner._id)).send({ ...listing, address: '9 Main Street' });
    expect(refused.status).toBe(403);
    expect(await Property.countDocuments({ sellerId: owner._id })).toBe(3);
    expect((await counted(owner._id)).active).toBe(3);
  });
});
