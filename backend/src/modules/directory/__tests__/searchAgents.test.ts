import express from 'express';
import mongoose from 'mongoose';
import request from 'supertest';
import '../../../__tests__/setup';
import Agency from '../../../models/Agency';
import Agent from '../../../models/Agent';
import Property from '../../../models/Property';
import User from '../../../models/User';
import agentRoutes from '../../../routes/agentRoutes';

const app = express().use('/api/agents', agentRoutes);

let made = 0;
async function agent(name: string, fields: Record<string, unknown> = {}, person: Record<string, unknown> = {}) {
  made += 1;
  const userId = new mongoose.Types.ObjectId();
  await User.collection.insertOne({ _id: userId, name, email: `a${made}@example.com`, phone: `+3816000${made}`, ...person });
  // Written as stored: saving would recompute the rating and score.
  await Agent.collection.insertOne({
    userId, agentId: `AGT-${made}`, agencyName: 'Independent', isActive: true, licenseVerified: false, rating: 0, score: 0,
    totalSales: 0, totalSalesValue: 0, activeListings: 0, specializations: [], languages: [], serviceAreas: [], testimonials: [], ...fields,
  } as never);
  return userId;
}

const ask = async (query: Record<string, string> = {}) => {
  const { body, status } = await request(app).get('/api/agents').query(query);
  expect(status).toBe(200);
  return { names: body.agents.map((found: { userId: { name: string } }) => found.userId.name), total: body.pagination.total };
};

describe('GET /api/agents', () => {
  it('finds a person by name past the first page of agents', async () => {
    for (let i = 0; i < 12; i += 1) await agent(`Agent ${i}`, { score: 90 });
    await agent('Vesna Marić', { score: 1 });
    expect(await ask({ search: 'vesna maric', limit: '9' })).toEqual({ names: ['Vesna Marić'], total: 1 });
  });

  it('pages without repeating or skipping anyone, and counts them all', async () => {
    for (let i = 0; i < 23; i += 1) await agent(`Agent ${i}`);
    const pages = await Promise.all(['1', '2', '3'].map((page) => ask({ page, limit: '9', sort: 'rating' })));
    expect(new Set(pages.flatMap(({ names }) => names)).size).toBe(23);
    expect(pages.map(({ total }) => total)).toEqual([23, 23, 23]);
  });

  it('applies every filter in the database', async () => {
    await agent('Good', {
      rating: 4.6, yearsOfExperience: 12, licenseVerified: true, specializations: ['luxury villas'], totalSales: 2, totalSalesValue: 1_400_000,
    });
    await agent('New');
    await agent('Hidden', { isActive: false, rating: 5, licenseVerified: true });
    const filters = { minRating: '4.5', minExperience: '10', licensed: 'true', specialization: 'Luxury,Commercial', price: 'luxury' };
    for (const [name, value] of Object.entries(filters)) {
      expect(await ask({ [name]: value })).toEqual({ names: ['Good'], total: 1 });
    }
    // No sales yet is not "affordable".
    expect((await ask({ price: 'affordable' })).total).toBe(0);
  });

  it('looks only where the search says', async () => {
    await agent('Ana Split', { bio: 'sold in Split' });
    await agent('Ivo', { serviceAreas: ['Split'] });
    await agent('Eva', { specializations: ['Split-level homes'] });
    await agent('Homer');
    expect((await ask({ search: 'home' })).total).toBe(2);
    // A place finds who works there, not who shares its name or mentions it.
    expect((await ask({ search: 'split' })).names).toEqual(['Ivo']);
    expect((await ask({ search: 'split', in: 'name' })).names).toEqual(['Ana Split']);
    expect((await ask({ search: 'split', in: 'location' })).names).toEqual(['Ivo']);
    expect((await ask({ search: 'split', in: 'specialization' })).names).toEqual(['Eva']);
  });

  it.each(['Serbia', 'Srbija', 'Србија', 'Сърбия', 'Σερβία', 'Beograd', 'Белград', 'Βελιγράδι'])('finds places in any language: %s', async (search) => {
    await agent('Local', {}, { city: 'Belgrade', country: 'Serbia' });
    await agent('Other', {}, { city: 'Zagreb', country: 'Croatia' });
    expect((await ask({ search, in: 'location' })).names).toEqual(['Local']);
  });

  it('narrows by the chosen country and city', async () => {
    await agent('Lives there', {}, { city: 'Tiranë', country: 'Albania' });
    await agent('Works there', { serviceAreas: ['Tirana'] }, { city: 'Zagreb', country: 'Croatia' });
    await agent('Office there', { officeAddress: 'Rruga Myslym Shyri 5, Tirana' });
    await agent('Next door', {}, { city: 'Durrës', country: 'Albania' });
    await agent('Mentions it', { bio: 'Tirana, Albania' }, { city: 'Zagreb', country: 'Croatia' });
    const names = async (query: Record<string, string>) => (await ask({ sort: 'name', ...query })).names;
    expect(await names({ inCountry: 'AL', inCity: 'Tirana' })).toEqual(['Lives there', 'Office there', 'Works there']);
    expect(await names({ inCountry: 'AL' })).toEqual(['Lives there', 'Next door', 'Office there', 'Works there']);
    expect(await names({ search: 'Albania' })).toEqual(['Lives there', 'Next door', 'Office there', 'Works there']);
    expect(await names({ inCountry: 'HR', search: 'mentions' })).toEqual(['Mentions it']);
    const { body } = await request(app).get('/api/agents/places');
    expect(body.countries).toEqual([
      { code: 'AL', count: 4, cities: [{ name: 'Durrës', count: 1 }, { name: 'Tirana', count: 3 }] },
      { code: 'HR', count: 2, cities: [{ name: 'Zagreb', count: 2 }] },
    ]);
  });

  it('finds an agent without an address where their agency is', async () => {
    const agencyId = new mongoose.Types.ObjectId();
    await Agency.collection.insertOne({ _id: agencyId, name: 'A', slug: 'a', invitationCode: 'A', city: 'Budva', country: 'Montenegro' } as never);
    await agent('Ana', { agencyId });
    expect((await ask({ search: 'Budva' })).names).toEqual(['Ana']);
  });

  it('sorts by each order', async () => {
    await agent('žana', { rating: 3, yearsOfExperience: 9, totalSales: 1 });
    await agent('Zara', { rating: 5, yearsOfExperience: 1, totalSales: 2 });
    await agent('Bojan', { rating: 1, yearsOfExperience: 5, totalSales: 9, licenseVerified: true });
    expect((await ask({ sort: 'rating' })).names[0]).toBe('Zara');
    expect((await ask({ sort: 'experience' })).names[0]).toBe('žana');
    expect((await ask({ sort: 'sales' })).names[0]).toBe('Bojan');
    expect((await ask({ sort: 'licensed' })).names).toEqual(['Bojan', 'Zara', 'žana']);
    expect((await ask({ sort: 'name' })).names).toEqual(['Bojan', 'žana', 'Zara']);
  });

  it('survives a hand-edited link', async () => {
    await agent('Ana');
    for (const query of ['page=abc&limit=-5', 'limit=99999', 'search[$ne]=1', 'search=(((', 'price=constructor', 'price[$gt]=', 'minRating=x', 'sort=password']) {
      const { status } = await request(app).get(`/api/agents?${query}`);
      expect([query, status]).toEqual([query, 200]);
    }
  });

  it('gives the directory in figures', async () => {
    expect((await request(app).get('/api/agents/totals')).body).toEqual({ agents: 0, activeListings: 0 });
    await agent('A', { activeListings: 4 });
    await agent('B', { activeListings: 3 });
    await agent('C', { activeListings: 9, isActive: false });
    expect((await request(app).get('/api/agents/totals')).body).toEqual({ agents: 2, activeListings: 7 });
  });

  describe('near a place', () => {
    const CENTAR = { near: '41.99,21.43', city: 'Skopje', area: 'Centar', country: 'MK', sort: 'nearest' };
    const listing = (sellerId: mongoose.Types.ObjectId, lat: number, lng: number, fields: Record<string, unknown> = {}) =>
      Property.collection.insertOne({ sellerId, lat, lng, status: 'active', createdAsRole: 'agent', ...fields } as never);
    const nearby = async (query: Record<string, string>) =>
      (await request(app).get('/api/agents').query(query)).body as { near?: { radiusKm: number }; pagination: { total: number } };

    it('lists only agents tied to it, nearest first', async () => {
      await agent('Serves the city', { score: 99, serviceAreas: ['Shkup'] });
      await agent('Office a street away', { lat: 41.991, lng: 21.431 });
      await agent('Serves the neighbourhood', { serviceAreas: ['Скопје', 'Centar'] });
      await listing(await agent('Sells two km away'), 42.008, 21.43);
      await agent('Lives in the city', { score: 50 }, { city: 'Skopje' });
      await agent('In Zagreb', { score: 100, lat: 45.81, lng: 15.98, serviceAreas: ['Zagreb', 'Centar'] });
      await agent('No location at all', { score: 100 });
      expect((await ask(CENTAR)).names).toEqual(['Office a street away', 'Serves the neighbourhood', 'Sells two km away']);
      expect((await nearby(CENTAR)).near).toEqual({ radiusKm: 5 });
    });

    it('widens the search only as far as it needs to', async () => {
      await agent('Close', { lat: 41.991, lng: 21.431 });
      await agent('In the city', { serviceAreas: ['Skopje'] });
      await agent('In Tetovo', { lat: 42.0097, lng: 20.9714 });
      expect((await ask(CENTAR)).names).toEqual(['Close', 'In the city', 'In Tetovo']);
      expect((await nearby(CENTAR)).near).toEqual({ radiusKm: 50 });
      expect((await nearby({ ...CENTAR, search: 'close' })).near).toEqual({ radiusKm: 5 });
    });

    it('takes a city without a map position, and never part of another name', async () => {
      await agent('Bar', { serviceAreas: ['Bar, Montenegro'] });
      await agent('Barajevo', { serviceAreas: ['Barajevo'] });
      expect((await ask({ city: 'Bar', country: 'ME', sort: 'nearest' })).names).toEqual(['Bar']);
      expect((await ask({ city: 'Bar', sort: 'rating' })).names).toEqual(['Bar']);
    });

    it('ignores listings that are gone or not sold as an agent', async () => {
      const seller = await agent('Was here');
      await listing(seller, 41.99, 21.43, { status: 'sold' });
      await listing(seller, 41.99, 21.43, { createdAsRole: 'private_seller' });
      expect(await ask(CENTAR)).toEqual({ names: [], total: 0 });
    });

    it('keeps the filters, the other orders and the pages', async () => {
      for (let i = 0; i < 5; i += 1) await agent(`Agent ${i}`, { lat: 41.99 + i / 1000, lng: 21.43, rating: i, licenseVerified: i > 0 });
      expect((await ask({ ...CENTAR, licensed: 'true' })).names).toEqual(['Agent 1', 'Agent 2', 'Agent 3', 'Agent 4']);
      expect((await ask({ ...CENTAR, sort: 'rating' })).names[0]).toBe('Agent 4');
      expect(await ask({ ...CENTAR, page: '2', limit: '3' })).toEqual({ names: ['Agent 3', 'Agent 4'], total: 5 });
    });

    it.each(['near=x', 'near=1', 'near=91,0', 'near=,', 'near[$ne]=1', 'city[$ne]=1', 'city=%20'])('lists everyone for a place that is none: %s', async (query) => {
      await agent('Ana');
      const { body, status } = await request(app).get(`/api/agents?sort=nearest&${query}`);
      expect([status, body.pagination.total, body.near]).toEqual([200, 1, undefined]);
    });
  });
});
