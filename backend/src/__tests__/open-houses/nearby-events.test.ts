/**
 * "An open house or auction near you": the rules, and the route against the
 * in-memory database.
 */
import request from 'supertest';
import express from 'express';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { createMockUser } from '../setup';
import '../../modules/users/infrastructure/models/User';
import '../../modules/visits/infrastructure/models/OpenHouse';
import '../../modules/saved-items/infrastructure/models/Favorite';
import '../../modules/notifications/infrastructure/models/Notification';
import { nearestWithin, parseNearbyQuery } from '../../modules/properties/domain/nearbyEventRules';
import { distanceMeters } from '../../modules/properties/domain/areaPricesService';

jest.mock('../../modules/visits/application/openHouseEmails', () => {
  const actual = jest.requireActual('../../modules/visits/application/openHouseEmails');
  return { ...actual, sendOpenHouseRsvpConfirmation: jest.fn(), sendOpenHouseHostNotice: jest.fn(), sendOpenHouseCancelled: jest.fn().mockResolvedValue(undefined), sendOpenHouseReminder: jest.fn() };
});
jest.mock('../../modules/visits/application/listingEventEmails', () => ({
  sendSavedHomeEventEmail: jest.fn().mockResolvedValue(undefined),
  sendAuctionReminderEmail: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('../../modules/notifications/application/pushNotificationService', () => ({ sendPushToUser: jest.fn().mockResolvedValue(undefined) }));

const app = (() => {
  const a = express();
  a.use(express.json());
  a.use('/api/properties', require('../../modules/properties/presentation/propertyRoutes').default);
  a.use('/api/open-houses', require('../../modules/visits/presentation/openHouseRoutes').default);
  return a;
})();

const token = (id: unknown) => `Bearer ${jwt.sign({ id: String(id) }, process.env.JWT_SECRET || 'test-jwt-secret', { expiresIn: '1d' })}`;
const DAY = 86_400_000;
const inDays = (d: number) => { const t = new Date(Date.now() + d * DAY); t.setUTCMinutes(0, 0, 0); return t; };

describe('nearby rules', () => {
  it('reads the position and radius, refusing anything else', () => {
    expect(parseNearbyQuery({ lat: '42.28', lng: '18.84' })).toEqual({ ok: true, value: { lat: 42.28, lng: 18.84, radiusKm: 40 } });
    expect(parseNearbyQuery({ lat: '42.28', lng: '18.84', radiusKm: '20' })).toEqual({ ok: true, value: { lat: 42.28, lng: 18.84, radiusKm: 20 } });
    for (const bad of [{}, { lat: 'x', lng: '1' }, { lat: '91', lng: '0' }, { lat: '0', lng: '-181' }, { lat: '1', lng: '1', radiusKm: '0' }, { lat: '1', lng: '1', radiusKm: '500' }, { lat: '1', lng: '1', radiusKm: '-5' }]) {
      expect(parseNearbyQuery(bad).ok).toBe(false);
    }
  });

  it('keeps the homes inside the circle, nearest first, without a location left out', () => {
    const rows = [{ id: 'far', lat: 41.93, lng: 19.21 }, { id: 'mid', lat: 42.09, lng: 19.1 }, { id: 'near', lat: 42.42, lng: 18.77 }, { id: 'none' }, { id: 'zero', lat: 0, lng: 0 }];
    const out = nearestWithin(rows, { lat: 42.28, lng: 18.84 }, 40, distanceMeters);
    expect(out.map((r) => r.id)).toEqual(['near', 'mid']);
    expect(out[0].distanceKm).toBeGreaterThan(10);
    expect(out[0].distanceKm).toBeLessThan(20);
  });
});

describe('GET /api/properties/events/nearby', () => {
  it('finds open houses and auctions coming up near the visitor, nearest first', async () => {
    const owner = await mongoose.model('User').create(createMockUser({ email: `near-${Date.now()}@example.com` }));
    const auth = token(owner._id);
    const make = (title: string, lat: number, lng: number, over: Record<string, unknown> = {}) => mongoose.model('Property').create({
      sellerId: owner._id, createdByName: 'Owner', createdByEmail: 'owner@example.com', createdAsRole: 'private_seller',
      listingType: 'sale', price: 100000, address: '1 Main St', city: 'Budva', country: 'Montenegro',
      beds: 2, baths: 1, livingRooms: 1, sqft: 70, yearBuilt: 2018, description: 'Nice flat',
      imageUrl: 'https://example.com/i.jpg', lat, lng, propertyType: 'apartment', status: 'active', title, ...over,
    });
    const kotor = await make('Kotor open house', 42.42, 18.77);
    const bar = await make('Bar auction', 42.09, 19.1);
    const ulcinj = await make('Ulcinj open house (too far)', 41.93, 19.21);
    await make('Budva plain (no event)', 42.28, 18.84);
    const later = await make('Budva auction in 2 months', 42.29, 18.85);

    for (const p of [kotor, ulcinj]) {
      await request(app).post('/api/open-houses').set('Authorization', auth)
        .send({ propertyId: String(p._id), startsAt: inDays(3).toISOString(), endsAt: new Date(inDays(3).getTime() + 2 * 3600_000).toISOString() })
        .expect(201);
    }
    await request(app).put(`/api/properties/${bar._id}`).set('Authorization', auth)
      .send({ auction: { startsAt: inDays(10).toISOString(), mode: 'online', url: 'https://bank.example/a/1' } }).expect(200);
    await request(app).put(`/api/properties/${later._id}`).set('Authorization', auth)
      .send({ auction: { startsAt: inDays(60).toISOString(), mode: 'online', url: 'https://bank.example/a/2' } }).expect(200);

    const res = await request(app).get('/api/properties/events/nearby?lat=42.28&lng=18.84').expect(200);
    expect(res.body.properties.map((p: { title: string }) => p.title)).toEqual(['Kotor open house', 'Bar auction']);
    expect(res.body.properties[0].distanceKm).toBeGreaterThan(0);
    expect(res.body.properties[1].auction).toEqual(expect.objectContaining({ mode: 'online' }));
    // Card data only: the seller's private details are stripped.
    expect(res.body.properties[0].sellerId?.email).toBeUndefined();

    await request(app).get('/api/properties/events/nearby?lat=999&lng=18').expect(400);
    await request(app).get('/api/properties/events/nearby').expect(400);
  });
});
