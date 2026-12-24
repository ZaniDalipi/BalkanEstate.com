import express from 'express';
import mongoose from 'mongoose';
import request from 'supertest';
import '../../../__tests__/setup';
import Property from '../infrastructure/models/Property';
import propertyRoutes from '../presentation/propertyRoutes';
import { encodeId } from '../../../shared/utils/idObfuscation';

const app = express().use('/api/properties', propertyRoutes);
const seller = new mongoose.Types.ObjectId();

const add = (title: string, fields: Record<string, unknown> = {}) => ({
  title, status: 'active', sellerId: seller, city: 'Durres', country: 'Albania', price: 100_000, beds: 2, lat: 41.3, lng: 19.4,
  listingType: 'sale', propertyType: 'apartment', hasPool: true, lastRenewed: new Date(), createdAt: new Date(), ...fields,
});
const get = (query: string, path = '') => request(app).get(`/api/properties${path}?${query}`);
const titles = async (query: string): Promise<string[]> => {
  const { body, status } = await get(query);
  expect([query, status]).toEqual([query, 200]);
  return body.properties.map((p: { title: string }) => p.title).sort();
};

describe('what the public listing search accepts', () => {
  beforeEach(async () => {
    await Property.init();
    await Property.collection.insertMany([
      add('open'), add('let', { status: 'rented' }), add('sold', { status: 'sold' }),
      add('draft', { status: 'draft' }), add('pending', { status: 'pending' }),
    ] as never);
  });

  it('never shows drafts or listings awaiting review, however it is asked', async () => {
    for (const query of ['status=draft', 'status=pending', 'status=draft&status=pending', `sellerId=${seller}&status=pending`]) {
      expect(await titles(query)).toEqual([]);
      expect((await get(query, '/map-clusters')).body.total).toBe(0);
    }
    expect((await get('flags=hasPool', '/feature-matches')).body.ids).toHaveLength(3);
  });

  it('still answers by the statuses the public may see', async () => {
    expect(await titles(`sellerId=${encodeId(String(seller))}&status=sold`)).toEqual(['sold']);
    expect(await titles('status=rented')).toEqual(['let']);
  });

  it('opens a hand-edited link, leaving out what it cannot use', async () => {
    for (const query of [
      'page=0', 'page=-1', 'page=abc', 'limit=0', 'limit=-5', 'limit=abc', 'minPricePerSqm=abc', 'createdAsRole=x', 'price[$gt]=1',
      'city[$ne]=x', 'status[$ne]=active', 'sortBy=password', 'maxDaysListed=1e30', 'propertyType=house&propertyType=apartment', 'openHouseFrom=x',
      'south=-999&north=999&west=-999&east=999',
    ]) {
      expect([query, await titles(query)]).toEqual([query, ['open']]);
    }
    for (const nobody of ['sellerId=abc', 'page=1e30', `query=${'a'.repeat(3000)}`]) expect(await titles(nobody)).toEqual([]);
  });

  it('answers with a bounded number of listings', async () => {
    expect((await get('limit=99999999')).body.pagination.limit).toBe(1000);
    expect((await get('')).body.pagination.limit).toBe(20);
  });

  it('counts what it lists, whatever the case of a place', async () => {
    const { body } = await get('city=durres&country=ALBANIA');
    expect([body.properties.length, body.pagination.total]).toEqual([1, 1]);
  });
});
