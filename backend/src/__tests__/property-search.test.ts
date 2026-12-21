import express from 'express';
import request from 'supertest';
import mongoose from 'mongoose';
import Property from '../models/Property';
import propertyRoutes from '../routes/propertyRoutes';
import { searchConditions } from '../services/propertyListing/searchConditions';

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

  it('ignores values that do not parse', async () => {
    expect(await titles('listingType=sale&beds=abc&south=x')).toEqual(['big', 'far', 'small']);
    expect(searchConditions({ beds: { $gt: '' }, furnishing: { $ne: 'x' } })).toEqual([]);
  });

  it('leaves the total out when asked to', async () => {
    const res = await request(app).get('/api/properties?count=false').expect(200);
    expect(res.body.pagination.total).toBeUndefined();
  });

  it('reads the search from an index, not the whole collection', async () => {
    await Property.init();
    const plan = JSON.stringify(await Property.find({ listingType: 'sale', beds: { $gte: 5 } })
      .collation({ locale: 'en', strength: 2 }).sort({ status: -1, lastRenewed: -1 }).explain('queryPlanner'));
    expect(plan).toContain('search_newest');
  });
});
