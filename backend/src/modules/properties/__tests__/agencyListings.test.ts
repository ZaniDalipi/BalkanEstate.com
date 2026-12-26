/** An agency's page: figures come with the agency, listings a page at a time. */
import express from 'express';
import request from 'supertest';
import Agency from '../../../models/Agency';
import Property from '../../../models/Property';
import User from '../../../models/User';
import agencyRoutes from '../../../routes/agencyRoutes';
import { createMockUser } from '../../../__tests__/setup';
import { agencyFigures } from '../domain/agencyListingFigures';

const app = express();
app.use('/api/agencies', agencyRoutes);

const DAY = 24 * 60 * 60 * 1000;
const SAME_MOMENT = new Date('2026-01-01T00:00:00Z');
const listing = (sellerId: unknown, over: Record<string, unknown> = {}) => ({
  sellerId, createdAsRole: 'agent', createdByName: 'Agent', createdByEmail: 'a@test.local', listingType: 'sale', status: 'active',
  title: 'Home', description: 'A long text no card shows', price: 100_000, address: 'Street 1', city: 'Tirana', country: 'Albania',
  beds: 2, baths: 1, livingRooms: 1, sqft: 80, yearBuilt: 2010, parking: 0, propertyType: 'apartment',
  imageUrl: 'https://media.test/a.jpg', lat: 41.3, lng: 19.8, createdAt: SAME_MOMENT, updatedAt: SAME_MOMENT, ...over,
});

let agencyId: string;
beforeEach(async () => {
  const [owner, agent, stranger] = await Promise.all(['o', 'a', 's'].map((n, i) =>
    User.create(createMockUser({ email: `${n}@test.local`, phone: `+3834411144${i}`, role: 'agent' }))));
  const agency = await Agency.create({
    name: 'Big Agency', slug: 'albania/big-agency', email: 'big@test.local', phone: '+355441234', city: 'Tirana', country: 'Albania',
    ownerId: owner._id, agents: [agent._id],
  });
  agencyId = String(agency._id);
  await Property.collection.insertMany([
    // Imported together: only the id tells their order.
    ...Array.from({ length: 40 }, () => listing(agent._id)),
    ...Array.from({ length: 5 }, () => listing(owner._id, { listingType: 'rent', lat: 42.1, lng: 20.4 })),
    listing(agent._id, { status: 'sold', soldAt: new Date(Date.now() - 10 * DAY), price: 50_000 }),
    listing(agent._id, { status: 'sold', soldAt: new Date(Date.now() - 800 * DAY), price: 150_000 }),
    listing(agent._id, { status: 'sold', price: 0, lat: 0, lng: 0 }),
    listing(agent._id, { status: 'rented', listingType: 'rent', propertyType: 'villa', title: 'Shtëpi', city: 'Durrës', price: 900, beds: 5 }),
    listing(agent._id, { status: 'draft' }),
    listing(agent._id, { createdAsRole: 'private_seller' }),
    listing(stranger._id),
  ] as any[]);
});

const page = (query = '') => request(app).get(`/api/agencies/${agencyId}/listings${query}`);

describe('GET /api/agencies/:id/listings', () => {
  it('hands out 20 at a time, each listing exactly once', async () => {
    const pages = await Promise.all([1, 2, 3].map((n) => page(`?page=${n}`)));
    expect(pages.map(({ body }) => body.properties.length)).toEqual([20, 20, 5]);
    expect(pages[0].body.pagination).toEqual({ page: 1, limit: 20, total: 45, pages: 3 });
    expect(new Set(pages.flatMap(({ body }) => body.properties.map((p: { id: string }) => p.id))).size).toBe(45);
  });

  it('filters by status and kind', async () => {
    expect((await page('?status=sold')).body.pagination.total).toBe(3);
    expect((await page('?listingType=rent')).body.pagination.total).toBe(5);
    expect((await page('?status=rented&listingType=sale')).body.properties).toEqual([]);
  });

  it('searches everything the agency has, not only the first page', async () => {
    const found = async (query: string) => (await page(`?status=rented&${query}`)).body.pagination.total;
    // Without the marks, in any order, in the title, place or type.
    expect(await Promise.all(['query=durres', 'query=villa%20shtepi', 'query=villa%20tirana', 'query=.*'].map(found))).toEqual([1, 1, 0, 0]);
    expect((await page('?query=durres')).body.counts).toEqual({ active: { sale: 0, rent: 0 }, sold: { sale: 0, rent: 0 }, rented: { sale: 0, rent: 1 } });
  });

  it('filters by type, price and bedrooms, and sorts', async () => {
    const total = async (query: string) => (await page(`?${query}`)).body.pagination.total;
    expect(await total('status=rented&propertyType=villa')).toBe(1);
    expect(await total('propertyType=villa')).toBe(0);
    expect(await total('status=sold&minPrice=40000&maxPrice=60000')).toBe(1);
    expect(await total('status=rented&beds=5')).toBe(1);
    expect(await total('status=rented&beds=6')).toBe(0);
    const prices = async (sort: string) => (await page(`?status=sold&sortBy=${sort}`)).body.properties.map((p: { price: number }) => p.price);
    expect(await prices('price_asc')).toEqual([0, 50_000, 150_000]);
    expect(await prices('price_desc')).toEqual([150_000, 50_000, 0]);
  });

  it('never lists drafts, and falls back on values it cannot use', async () => {
    for (const query of ['?status=draft', '?status[$ne]=x', '?listingType=gift&page=-2&limit=zero']) {
      const { status, body } = await page(query);
      expect(status).toBe(200);
      expect(body.pagination).toMatchObject({ page: 1, total: 45 });
    }
    expect((await page('?limit=5000')).body.properties.length).toBeLessThanOrEqual(50);
  });

  it('sends cards: no description, no email or phone of the seller', async () => {
    const [card] = (await page()).body.properties;
    expect(card).not.toHaveProperty('description');
    expect(card.sellerId.name).toBe('Test User');
    expect(card.sellerId).not.toHaveProperty('email');
    expect(card.sellerId).not.toHaveProperty('phone');
  });

  it('answers 404 for an agency that does not exist', async () => {
    expect((await request(app).get('/api/agencies/507f1f77bcf86cd799439011/listings')).status).toBe(404);
    expect((await request(app).get('/api/agencies/nonsense/listings')).status).toBe(404);
  });
});

describe('GET /api/agencies/:idOrSlug', () => {
  it('brings the figures of every listing, and no listings', async () => {
    const { body } = await request(app).get('/api/agencies/albania/big-agency');
    expect(body).not.toHaveProperty('properties');
    expect(body.agency).toMatchObject({
      totalProperties: 45,
      listingCounts: { active: { sale: 40, rent: 5 }, sold: { sale: 3, rent: 0 }, rented: { sale: 0, rent: 1 } },
      salesStats: { salesLast12Months: 1, totalSales: 3, minPrice: 50_000, maxPrice: 150_000, averagePrice: 100_000 },
      listingTypes: ['apartment', 'villa'],
      listingArea: { south: 41.3, west: 19.8, north: 42.1, east: 20.4 },
    });
  });
});

it('agencyFigures: an agency without listings', () => {
  expect(agencyFigures([])).toEqual({
    counts: { active: { sale: 0, rent: 0 }, sold: { sale: 0, rent: 0 }, rented: { sale: 0, rent: 0 } },
    salesStats: { salesLast12Months: 0, totalSales: 0, minPrice: 0, maxPrice: 0, averagePrice: 0 },
    types: [],
    area: null,
  });
});
