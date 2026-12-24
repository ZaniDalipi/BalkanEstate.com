import express from 'express';
import request from 'supertest';
import mongoose from 'mongoose';
import Property from '../modules/properties/infrastructure/models/Property';
import propertyRoutes from '../modules/properties/presentation/propertyRoutes';
import { encodeId } from '../shared/utils/idObfuscation';

const app = express().use('/api/properties', propertyRoutes);

const listing = (title: string, over: Record<string, unknown> = {}) => ({
  sellerId: new mongoose.Types.ObjectId(), createdAsRole: 'private_seller', createdByName: 'x', createdByEmail: 'x@example.com',
  title, description: 'd', price: 100000, address: 'a', city: 'Durres', country: 'Albania', beds: 2, baths: 1, livingRooms: 1,
  sqft: 80, yearBuilt: 2010, parking: 0, imageUrl: 'https://example.com/a.jpg', lat: 41.32, lng: 19.45,
  propertyType: 'apartment', listingType: 'sale', status: 'active', lastRenewed: new Date(), createdAt: new Date(), ...over,
});
const get = async (qs: string) => (await request(app).get(`/api/properties/map-clusters?listingType=sale&${qs}`).expect(200)).body;
const ALBANIA = 'south=39&west=19&north=43&east=21&zoom=8';

describe('GET /api/properties/map-clusters', () => {
  beforeEach(async () => {
    await Property.collection.insertMany([
      ...Array.from({ length: 30 }, (_, i) => listing(`durres ${i}`, { beds: i % 2 ? 5 : 1, lat: 41.32 + i / 10000 })),
      listing('alone', { lat: 40.1, lng: 20.1 }),
      listing('belgrade', { lat: 44.8, lng: 20.4, country: 'Serbia' }),
    ]);
  });

  it('counts what is close together and returns what stands alone', async () => {
    const body = await get(ALBANIA);
    expect(body.total).toBe(31);
    expect(body.clusters).toHaveLength(1);
    expect(body.clusters[0]).toMatchObject({ count: 30, south: 41.32 });
    expect(body.clusters[0]).not.toHaveProperty('firstId');
    expect(body.listings.map((p: { title: string }) => p.title)).toEqual(['alone']);
    expect(body.listings[0]).not.toHaveProperty('createdByEmail');
  });

  it('counts exactly what the listing search finds', async () => {
    for (const filters of ['beds=5', 'country=albania', 'maxPrice=50000', 'beds=5&minPrice=1']) {
      const list = await request(app).get(`/api/properties?listingType=sale&${filters}&limit=100`).expect(200);
      expect((await get(filters)).total).toBe(list.body.properties.length);
    }
  });

  it('reads a seller given as text', async () => {
    const sellerId = new mongoose.Types.ObjectId();
    await Property.collection.insertMany([listing('mine', { sellerId }), listing('mine too', { sellerId })]);
    expect((await get(`sellerId=${sellerId}`)).total).toBe(2);
    expect((await get(`sellerId=${encodeId(String(sellerId))}`)).total).toBe(2);
  });

  it('leaves out sold, rented and pending homes', async () => {
    await Property.collection.insertMany([
      listing('sold', { status: 'sold', soldAt: new Date() }), listing('pending', { status: 'pending' }), listing('draft', { status: 'draft' }),
    ]);
    expect((await get(ALBANIA)).total).toBe(31);
    expect((await get(`${ALBANIA}&status=pending`)).total).toBe(0);
  });

  it('answers the sold / rented choice, the same in the list and in the counts', async () => {
    const old = new Date('2024-01-01');
    await Property.collection.insertMany([
      listing('to let', { listingType: 'rent', lastRenewed: new Date('2026-02-01') }),
      listing('let', { listingType: 'rent', status: 'rented', lastRenewed: new Date('2026-01-01') }),
      listing('sold', { status: 'sold', soldAt: old }), listing('hidden', { listingType: 'rent', status: 'pending' }),
    ]);
    const titles = async (qs: string) => {
      const { body } = await request(app).get(`/api/properties?limit=100&${qs}`).expect(200);
      const counts = await request(app).get(`/api/properties/map-clusters?${qs}`).expect(200);
      expect(counts.body.total).toBe(body.properties.length);
      return body.properties.map((p: { title: string }) => p.title);
    };
    expect(await titles('listingType=rent&saleStatus=available')).toEqual(['to let']);
    expect(await titles('listingType=rent&saleStatus=closed')).toEqual(['let']);
    // Newest first: a home already let does not push out one that is available.
    expect(await titles('listingType=rent&saleStatus=all')).toEqual(['to let', 'let']);
    expect(await titles('listingType=sale&saleStatus=closed')).toEqual(['sold']);
  });

  it('gives a promoted listing its own pin and still counts it once', async () => {
    const promoted = { isPromoted: true, promotionTier: 'premium', promotionEndDate: new Date(Date.now() + 1e7) };
    await Property.collection.insertMany([listing('star', promoted), listing('expired', { ...promoted, promotionEndDate: new Date(0) })]);
    const body = await get(ALBANIA);
    expect(body.total).toBe(33);
    expect(body.clusters[0].count).toBe(31);
    expect(body.listings.map((p: { title: string }) => p.title).sort()).toEqual(['alone', 'star']);
  });

  it('counts a group at the edge of the area in full', async () => {
    const body = await get('south=41.3205&west=19&north=43&east=21&zoom=8');
    expect(body.clusters[0].count).toBe(30);
  });

  it('answers odd input without an error', async () => {
    expect((await get('zoom=abc&south=x&west=1&north=2&east=3')).total).toBe(32);
    expect((await get('zoom=999')).total).toBe(32);
    await get('zoom[$gt]=1&beds[$ne]=1&sortBy[$where]=1');
  });
});
