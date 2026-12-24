import express from 'express';
import mongoose from 'mongoose';
import request from 'supertest';
import '../../../__tests__/setup';
import BusinessListing from '../infrastructure/models/BusinessListing';
import routes from '../presentation/businessListingRoutes';

const app = express().use('/api/business-listings', routes);

const add = (name: string, fields: Record<string, unknown> = {}) =>
  BusinessListing.collection.insertOne({
    name, slug: name, owner: new mongoose.Types.ObjectId(), description: '', services: [], listingType: 'business', category: 'cleaning',
    city: 'Skopje', country: 'North Macedonia', isActive: true, isVerified: false, views: 0, ...fields,
  } as never);

const ask = async (query: string) => {
  const { body, status } = await request(app).get(`/api/business-listings?${query}`);
  expect([query, status]).toEqual([query, 200]);
  return { ...body, names: body.listings.map((found: { name: string }) => found.name).sort() };
};

describe('GET /api/business-listings', () => {
  it('searches by name, service and location, as the box says', async () => {
    await add('Sparkle');
    await add('Pipes', { city: 'Tirana', country: 'Albania', services: ['Boiler repair'] });
    expect((await ask('search=sparkle')).names).toEqual(['Sparkle']);
    expect((await ask('search=boiler')).names).toEqual(['Pipes']);
    expect((await ask('search=tirane')).names).toEqual(['Pipes']);
    expect((await ask(`search=${encodeURIComponent('Скопје')}`)).names).toEqual(['Sparkle']);
  });

  it('pages without repeating anyone, and counts everything that matches', async () => {
    for (let i = 0; i < 23; i += 1) await add(`B${i}`);
    for (let i = 0; i < 4; i += 1) await add(`P${i}`, { listingType: 'individual', category: 'moving' });
    await add('Gone', { isActive: false });
    const [first, second] = [await ask('page=1'), await ask('page=2')];
    expect(new Set([...first.names, ...second.names]).size).toBe(27);
    for (const answer of [first, second]) {
      expect(answer).toMatchObject({ total: 27, totalPages: 2, counts: { businesses: 23, individuals: 4, categories: 2 } });
    }
  });

  it('survives a hand-edited link', async () => {
    await add('Sparkle');
    for (const query of ['page=99999999999999999999999', 'page=-1&limit=x', 'search[$ne]=1', 'city[$ne]=1', 'search=(((', 'category[$gt]=']) await ask(query);
  });
});
