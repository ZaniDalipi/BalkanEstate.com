/** Phase 6: an alert and the search page find the same listings. */
import express from 'express';
import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import request from 'supertest';

let user: { _id: mongoose.Types.ObjectId };
jest.mock('../../../middleware/auth', () => {
  const pass = (req: any, _res: any, next: () => void) => { req.user = user; next(); };
  return new Proxy({}, { get: () => pass });
});

// Sets the ids clients see.
import '../../../infrastructure/database/database';
import Property from '../../properties/infrastructure/models/Property';
import SavedSearch from '../infrastructure/models/SavedSearch';
import { xssSanitizer } from '../../../middleware/security';
import savedSearchRoutes from '../presentation/savedSearchRoutes';
import { encodeId } from '../../../shared/utils/idObfuscation';
import { listListings } from '../../properties';
import { matchesAmong } from '../application/matchSavedSearch';

const EXAMPLES: { name: string; filters: Record<string, unknown>; query: Record<string, unknown> }[] = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../../../../../src/features/search/tests/savedSearchQueries.json'), 'utf8'),
);
const AREA = JSON.stringify({ _southWest: { lat: 42, lng: 18 }, _northEast: { lat: 43, lng: 19 } });
const DAY = 24 * 60 * 60 * 1000;

const listing = (over: Record<string, unknown> = {}) => ({
  sellerId: new mongoose.Types.ObjectId(), createdByName: 'S', createdByEmail: 's@test.local', createdAsRole: 'private_seller',
  listingType: 'sale', title: 'Flat', status: 'active', price: 150000, address: '1 Test St', city: 'Novi Sad', country: 'Serbia',
  beds: 2, baths: 1, livingRooms: 1, sqft: 80, yearBuilt: 2020, description: 'Bright', imageUrl: 'https://x.test/a.jpg',
  images: [], specialFeatures: [], materials: [], lat: 45.2, lng: 19.8, propertyType: 'apartment', ...over,
});

const seed = () => Property.create([
  listing(),
  listing({ country: 'Bosnia and Herzegovina', city: 'Mostar', beds: 5, baths: 2, price: 200000, furnishing: 'furnished', orientation: 'south' }),
  listing({ hasPool: true, balconies: 1, amenities: ['sauna'], description: 'With floor heating', hasVirtualTour360: true, originalPrice: 170000,
    nextOpenHouseAt: new Date(Date.now() + DAY), auction: { mode: 'online', startsAt: new Date(Date.now() + 2 * DAY) } }),
  listing({ country: 'North Macedonia', city: 'Ohrid', distanceToSea: 0.5 }),
  listing({ listingType: 'rent', price: 500 }),
  listing({ listingType: 'rent', price: 500, status: 'rented' }),
  listing({ propertyType: 'luxury-villa', distanceToSea: 1, city: 'Budva', country: 'Montenegro', lat: 42.3, lng: 18.8 }),
  listing({ propertyType: 'luxury-villa', villaApprovalStatus: 'pending' }),
  listing({ status: 'draft' }),
  listing({ city: 'Budva', country: 'Montenegro', lat: 42.29, lng: 18.84 }),
]);

const app = express();
app.use(express.json());
app.use(xssSanitizer);
app.use('/api/saved-searches', savedSearchRoutes);

beforeAll(async () => { await Property.init(); });
beforeEach(() => { user = { _id: new mongoose.Types.ObjectId() }; });

describe('an alert and a search', () => {
  it.each(EXAMPLES)('find the same: $name', async ({ filters, query }) => {
    const all = await seed();
    const { properties } = await listListings({ ...query, limit: '100' });
    const onOffer = properties.filter((p) => p.status === 'active').map((p) => String(p.id ?? p._id)).sort();
    const alerted = await matchesAmong({ filters }, all.map((p) => p._id));
    expect(onOffer.length).toBeGreaterThan(0);
    const same = [...alerted].sort();
    expect(same.length === onOffer.length && (same.join() === onOffer.join() || same.map(encodeId).sort().join() === onOffer.join())).toBe(true);
  });

  it('keep to the drawn area, also of a search saved with escaped quotes', async () => {
    const all = await seed();
    const ids = all.map((p) => p._id);
    const inArea = await matchesAmong({ filters: { listingType: 'sale' }, drawnBoundsJSON: AREA.replace(/"/g, '&quot;') }, ids);
    expect([...inArea]).toEqual([String(all[9]._id)]);
    // Unreadable is not "anywhere".
    expect((await matchesAmong({ filters: {}, drawnBoundsJSON: 'broken' }, ids)).size).toBe(0);
  });
});

describe('the saved searches API', () => {
  const save = (body: Record<string, unknown>) => request(app).post('/api/saved-searches').send({ name: 'Coast', filters: { listingType: 'sale' }, ...body });

  it('saves a checked search and gives it back readable', async () => {
    const { status, body } = await save({ drawnBoundsJSON: AREA });
    expect(status).toBe(201);
    expect(JSON.parse(body.savedSearch.drawnBoundsJSON)).toEqual(JSON.parse(AREA));
    expect(await SavedSearch.findOne().lean()).toMatchObject({ criteriaVersion: 2, drawnBoundsJSON: AREA });
    const refused = await save({ filters: { beds: 'many' } });
    expect([refused.status, refused.body.message]).toEqual([400, 'Invalid filters: beds']);
  });

  it('lists and counts what the search finds, and what is new since it was opened', async () => {
    const { body: { savedSearch: { id } } } = await save({ drawnBoundsJSON: AREA });
    await seed();
    const counts = async () => (await request(app).get('/api/saved-searches/counts')).body.counts;
    expect(await counts()).toEqual([{ id, total: 1, fresh: 1 }]);
    const found = await request(app).get(`/api/saved-searches/${id}/listings`);
    expect(found.body.properties.map((p: { city: string }) => p.city)).toEqual(['Budva']);
    expect(found.body.pagination.total).toBe(1);
    await request(app).patch(`/api/saved-searches/${id}/access`).send({ seenPropertyIds: [found.body.properties[0].id ?? found.body.properties[0]._id] });
    expect(await counts()).toEqual([{ id, total: 1, fresh: 0 }]);
    expect((await SavedSearch.findOne().lean())?.seenPropertyIds).toHaveLength(1);
  });

  it("does not show another user's search", async () => {
    const { body } = await save({});
    user = { _id: new mongoose.Types.ObjectId() };
    expect((await request(app).get(`/api/saved-searches/${body.savedSearch.id}/listings`)).status).toBe(404);
    expect((await request(app).get('/api/saved-searches/counts')).body.counts).toEqual([]);
  });

  it('opens a search from before version 2', async () => {
    await seed();
    await SavedSearch.collection.insertOne({ userId: user._id, name: 'Old', filters: { country: '', beds: 5, extra: 1 }, drawnBoundsJSON: null, lastAccessed: new Date() });
    const { body } = await request(app).get('/api/saved-searches');
    expect(body.savedSearches[0].filters).toEqual({ country: '', beds: 5 });
    const found = await request(app).get(`/api/saved-searches/${body.savedSearches[0].id}/listings`);
    expect(found.body.properties.map((p: { city: string }) => p.city)).toEqual(['Mostar']);
  });
});
