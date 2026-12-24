import express from 'express';
import mongoose from 'mongoose';
import request from 'supertest';
import '../../../__tests__/setup';
import Agent from '../infrastructure/models/Agent';
import User from '../../users/infrastructure/models/User';
import agentRoutes from '../presentation/agentRoutes';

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
    expect((await ask({ search: 'split' })).total).toBe(3);
    expect((await ask({ search: 'split', in: 'name' })).names).toEqual(['Ana Split']);
    expect((await ask({ search: 'split', in: 'location' })).names).toEqual(['Ivo']);
    expect((await ask({ search: 'split', in: 'specialization' })).names).toEqual(['Eva']);
  });

  it.each(['Serbia', 'Srbija', 'Србија', 'Сърбия', 'Σερβία', 'Beograd', 'Белград', 'Βελιγράδι'])('finds places in any language: %s', async (search) => {
    await agent('Local', {}, { city: 'Belgrade', country: 'Serbia' });
    await agent('Other', {}, { city: 'Zagreb', country: 'Croatia' });
    expect((await ask({ search, in: 'location' })).names).toEqual(['Local']);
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
});
