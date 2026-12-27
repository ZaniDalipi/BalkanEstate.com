import express from 'express';
import mongoose from 'mongoose';
import request from 'supertest';
import '../../../__tests__/setup';
import Agency from '../../../models/Agency';
import Property from '../../../models/Property';
import agencyRoutes from '../../../routes/agencyRoutes';

const app = express().use('/api/agencies', agencyRoutes);

let made = 0;
/** An agency with one agent per number, who has that many listings on the market. */
async function agency(name: string, listings: number[] = [], fields: Record<string, unknown> = {}) {
  made += 1;
  const agents = listings.map(() => new mongoose.Types.ObjectId());
  await mongoose.connection.collection('users').insertMany(
    [new mongoose.Types.ObjectId(), ...agents].map((_id, i) => ({ _id, name: `U${made}-${i}`, email: `u${made}-${i}@example.com`, phone: `+38${made}${i}` })),
  );
  const homes = listings.flatMap((count, i) => Array.from({ length: count }, () => ({ sellerId: agents[i], status: 'active' })));
  if (homes.length > 0) await Property.collection.insertMany([...homes, { sellerId: agents[0], status: 'sold' }] as never);
  await Agency.collection.insertOne({ ownerId: new mongoose.Types.ObjectId(), invitationCode: `C${made}`, name, slug: `a-${made}`, city: 'Belgrade', country: 'Serbia', agents, admins: [], score: 0, ...fields } as never);
}

const ask = async (query: Record<string, string>) => {
  const { body, status } = await request(app).get('/api/agencies').query(query);
  expect(status).toBe(200);
  return { ...body, names: body.agencies.map((found: { name: string }) => found.name) };
};

// The unique indexes stand before any test, so the data has to respect them every time.
beforeAll(async () => {
  await Promise.all([Agency.init(), Property.init()]);
});

describe('GET /api/agencies, in an order', () => {
  it('ranks every agency by what it has on the market, not only the first page', async () => {
    for (let i = 0; i < 25; i += 1) await agency(`Small ${String(i).padStart(2, '0')}`, [1], { score: 50 });
    await agency('Busy', [3, 4]);
    const first = await ask({ sort: 'properties', limit: '21' });
    expect(first.names[0]).toBe('Busy');
    expect(first.agencies[0].totalProperties).toBe(7);
    expect(first.pagination).toEqual({ page: 1, limit: 21, total: 26, pages: 2 });
    const second = await ask({ sort: 'properties', limit: '21', page: '2' });
    expect(new Set([...first.names, ...second.names]).size).toBe(26);
    // The figures are for all of them, on whichever page.
    expect(second.summary).toEqual({ totalAgents: 27, totalProperties: 32, mostProperties: 7, mostAgents: 2, mostExperience: 0 });
  });

  it('sorts by agents, years and name', async () => {
    await agency('Žito', [0, 0, 0], { yearsInBusiness: 1 });
    await agency('alfa', [0], { yearsInBusiness: 5 });
    await agency('Beta', [0, 0], { yearsInBusiness: 20 });
    expect((await ask({ sort: 'agents' })).names).toEqual(['Žito', 'Beta', 'alfa']);
    expect((await ask({ sort: 'years' })).names).toEqual(['Beta', 'alfa', 'Žito']);
    expect((await ask({ sort: 'name' })).names).toEqual(['alfa', 'Beta', 'Žito']);
  });

  it('combines text, in any spelling of a place, with featured', async () => {
    await agency('One', [], { isFeatured: true });
    await agency('Two');
    await agency('Far', [], { isFeatured: true, city: 'Zagreb', country: 'Croatia' });
    expect((await ask({ sort: 'name', search: 'Београд' })).names).toEqual(['One', 'Two']);
    expect((await ask({ sort: 'name', search: 'beograd', featured: 'true' })).names).toEqual(['One']);
    expect(await ask({ sort: 'name', search: 'nobody' })).toMatchObject({ names: [], pagination: { total: 0 }, summary: { mostAgents: 0 } });
  });

  describe('by place', () => {
    beforeEach(async () => {
      await agency('In Tirana', [2], { city: 'Tiranë', country: 'Albania' });
      await agency('In Durrës', [1], { city: 'Durrës', country: 'Albania', description: 'We also sell in Tirana' });
      await agency('Tirana Homes', [], { city: 'Zagreb', country: 'Croatia', description: 'Albania and Tirana' });
      await agency('No place', [], { city: undefined, country: undefined, description: 'Tirana' });
    });

    it.each(['Tirana', 'tirane', 'Тирана', 'Tirana, Albania'])('finds only the agencies there: %s', async (search) => {
      expect((await ask({ sort: 'name', search })).names).toEqual(['In Tirana']);
    });

    it('finds only the agencies of a country, and still finds an agency by its name', async () => {
      expect((await ask({ sort: 'name', search: 'Albania' })).names).toEqual(['In Durrës', 'In Tirana']);
      expect((await ask({ sort: 'name', search: 'tirana homes' })).names).toEqual(['Tirana Homes']);
    });

    it('narrows by the chosen country and city, together with the text', async () => {
      const inAlbania = await ask({ sort: 'name', country: 'AL' });
      expect(inAlbania).toMatchObject({ names: ['In Durrës', 'In Tirana'], pagination: { total: 2 }, summary: { totalProperties: 3 } });
      expect((await ask({ sort: 'name', country: 'AL', city: 'Durres' })).names).toEqual(['In Durrës']);
      expect((await ask({ sort: 'name', country: 'AL', search: 'homes' })).names).toEqual([]);
    });

    it('offers the places that have agencies', async () => {
      const { body } = await request(app).get('/api/agencies/places');
      expect(body.countries).toEqual([
        { code: 'AL', count: 2, cities: [{ name: 'Durrës', count: 1 }, { name: 'Tirana', count: 1 }] },
        { code: 'HR', count: 1, cities: [{ name: 'Zagreb', count: 1 }] },
      ]);
    });

    it('survives a hand-edited link', async () => {
      for (const query of ['country[$ne]=1', 'city[]=x', 'search[$ne]=1', 'country=Atlantis']) {
        const { status, body } = await request(app).get(`/api/agencies?sort=name&${query}`);
        expect([query, status, body.pagination.total]).toEqual([query, 200, 4]);
      }
    });
  });

  it('answers callers that ask for no order as before', async () => {
    await agency('Low', [9], { score: 1 });
    await agency('High', [], { score: 9 });
    const answer = await ask({ limit: '3', sort: 'password' });
    expect(answer.names).toEqual(['High', 'Low']);
    expect(answer).not.toHaveProperty('summary');
  });
});
