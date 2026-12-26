import express from 'express';
import request from 'supertest';
import mongoose from 'mongoose';
import { getProperty } from '../controllers/propertyController';
import Property from '../models/Property';
import User from '../models/User';

const person = (email: string) => User.create({ email, name: 'Ana', password: 'Str0ng!Horse#42', phone: '+38344123456', role: 'private_seller' });

describe('Opening one listing', () => {
  it('says whether it belongs to the person asking', async () => {
    const [owner, other] = [await person('owner@example.com'), await person('other@example.com')];
    const listing = new Property({ _id: new mongoose.Types.ObjectId(), sellerId: owner._id, title: 'Flat', status: 'active', listingType: 'sale', propertyType: 'apartment', price: 1, city: 'Tirana', country: 'Albania', address: 'x' });
    await listing.save({ validateBeforeSave: false });

    const ask = async (user?: unknown): Promise<unknown> => {
      const app = express();
      app.use((req, _res, next) => { if (user) req.user = user as never; next(); });
      app.get('/:id', getProperty);
      const res = await request(app).get(`/${String(listing._id)}`);
      expect(res.status).toBe(200);
      return res.body.property.isMine;
    };
    expect(await ask(owner)).toBe(true);
    expect(await ask(other)).toBe(false);
    expect(await ask()).toBe(false);
  });
});
