import express from 'express';
import request from 'supertest';
import mongoose from 'mongoose';
import Agency from '../modules/agencies/infrastructure/models/Agency';
import Property from '../modules/properties/infrastructure/models/Property';
import propertyRoutes from '../modules/properties/presentation/propertyRoutes';
import { searchConditions } from '../modules/properties';
import { encodeId } from '../shared/utils/idObfuscation';

const app = express().use('/api/properties', propertyRoutes);

const listing = (title: string, over: Record<string, unknown> = {}) => ({
  sellerId: new mongoose.Types.ObjectId(), createdAsRole: 'private_seller', createdByName: 'x', createdByEmail: 'x@example.com',
  title, description: 'd', price: 100000, address: 'a', city: 'Durres', country: 'Albania', beds: 2, baths: 1, livingRooms: 1,
  sqft: 80, yearBuilt: 2010, parking: 0, imageUrl: 'https://example.com/a.jpg', lat: 41.3, lng: 19.4,
  propertyType: 'apartment', listingType: 'sale', status: 'active', lastRenewed: new Date(), createdAt: new Date(), ...over,
});

const titles = async (qs: string): Promise<string[]> => {
  const res = await request(app).get(`/api/properties?${qs}`).expect(200);
  return res.body.properties.map((p: { title: string }) => p.title).sort();
};

describe('GET /api/properties search', () => {
  beforeEach(async () => {
    await Property.collection.insertMany([
      listing('small'),
      listing('big', { beds: 5, price: 300000, furnishing: 'furnished' }),
      listing('far', { beds: 6, lat: 44.8, lng: 20.4, country: 'Serbia' }),
      listing('rent', { beds: 5, listingType: 'rent' }),
    ]);
  });

  it('answers with the listings that match the filters', async () => {
    expect(await titles('listingType=sale&beds=5')).toEqual(['big', 'far']);
    expect(await titles('listingType=sale&beds=5&maxBeds=5')).toEqual(['big']);
    expect(await titles('listingType=sale&beds=5&country=albania')).toEqual(['big']);
    expect(await titles('listingType=sale&furnishing=furnished&minPrice=200000')).toEqual(['big']);
  });

  it('keeps to the map area', async () => {
    expect(await titles('listingType=sale&south=41&west=19&north=42&east=20')).toEqual(['big', 'small']);
  });

  it('finds amenities and features ticked, counted or written in the text', async () => {
    await Property.collection.insertMany([
      listing('ticked', { hasPool: true }),
      listing('written', { description: 'Shtëpi me pishinë' }),
      listing('gym', { amenities: ['Gym'], hasPool: true }),
    ]);
    expect(await titles('listingType=sale&flags=hasPool')).toEqual(['gym', 'ticked', 'written']);
    expect(await titles('listingType=sale&flags=hasPool&features=gym')).toEqual(['gym']);
    expect(await titles('listingType=sale&flags=notAFlag')).toHaveLength(6);
  });

  it('finds text whatever its case or accents, with every quoted word required', async () => {
    await Property.init();
    await Property.collection.insertMany([
      listing('Penthouse near the park', { city: 'Tiranë' }),
      listing('Penthouse', { city: 'Vlorë' }),
    ]);
    const quoted = (words: string) => encodeURIComponent(words.split(' ').map((w) => `"${w}"`).join(' '));
    expect(await titles(`listingType=sale&query=${quoted('penthouse')}`)).toHaveLength(2);
    expect(await titles(`listingType=sale&query=${quoted('PENTHOUSE tirane')}`)).toEqual(['Penthouse near the park']);
  });

  it('lists one seller or one agency, by plain or public id', async () => {
    const [owner, agent] = [new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId()];
    const { insertedId } = await Agency.collection.insertOne({ name: 'Homes', ownerId: owner, agents: [agent] });
    await Property.collection.insertMany([
      listing('by owner', { sellerId: owner, createdAsRole: 'agent' }),
      listing('by agent', { sellerId: agent, createdAsRole: 'agent' }),
      listing('agent, private', { sellerId: agent }),
    ]);
    expect(await titles(`agencyId=${insertedId}`)).toEqual(['by agent', 'by owner']);
    expect(await titles(`agencyId=${encodeId(String(insertedId))}`)).toEqual(['by agent', 'by owner']);
    expect(await titles(`sellerId=${encodeId(String(agent))}`)).toEqual(['agent, private', 'by agent']);
    expect(await titles('agencyId=nonsense')).toEqual([]);
  });

  it('ignores values that do not parse', async () => {
    expect(await titles('listingType=sale&beds=abc&south=x')).toEqual(['big', 'far', 'small']);
    expect(searchConditions({ beds: { $gt: '' }, furnishing: { $ne: 'x' } })).toEqual([]);
  });

  it('leaves the total out when asked to', async () => {
    const res = await request(app).get('/api/properties?count=false').expect(200);
    expect(res.body.pagination.total).toBeUndefined();
  });

  it.each([
    ['search_newest', { listingType: 'sale', beds: { $gte: 5 } }],
    ['search_type', { propertyType: 'luxury-villa' }],
    ['search_city', { city: 'durres' }],
    ['search_any', {}],
  ])('reads the search from an index, not the whole collection: %s', async (index, filter) => {
    await Property.init();
    const plan = JSON.stringify(await Property.find({ status: { $in: ['active', 'sold'] }, ...filter })
      .collation({ locale: 'en', strength: 2 }).sort({ status: -1, lastRenewed: -1 }).explain('queryPlanner'));
    expect(plan).toContain(index);
  });

  it('leaves room under the 64 indexes a collection may have', () => {
    expect(Property.schema.indexes().length + 1).toBeLessThan(64);
  });
});
