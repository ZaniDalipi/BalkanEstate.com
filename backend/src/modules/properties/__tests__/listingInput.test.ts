import mongoose, { Schema } from 'mongoose';
import request from 'supertest';
import { appWith, signInAs } from '../../../__tests__/security/helpers';
import { makeListing } from '../../../__tests__/developments/helpers/explorerHarness';
import { refuseEndlessNumbers } from '../../../infrastructure/database/finiteNumbers';
import Property from '../../../models/Property';
import propertyRoutes from '../../../routes/propertyRoutes';

const app = appWith('/properties', propertyRoutes);

describe('numbers sent for a listing', () => {
  it('are checked by the server when it is changed', async () => {
    const owner = await signInAs({ role: 'private_seller' });
    const listing = await makeListing(owner.id as never);
    const change = (body: object) => request(app).put(`/properties/${String(listing._id)}`).set(owner.auth).send(body);
    for (const body of [{ price: -5 }, { sqft: 1e12 }, { floorNumber: 9, totalFloors: 3 }]) {
      const res = await change(body);
      expect([res.status, res.body.errors[0].field]).toEqual([400, Object.keys(body)[0]]);
    }
    expect((await Property.findById(listing._id))!.price).toBe(100000);
    expect((await change({ price: 95000 })).status).toBe(200);
    expect((await Property.findById(listing._id))!.price).toBe(95000);
  });

  it('are checked when it is made', async () => {
    const owner = await signInAs({ role: 'private_seller' });
    const res = await request(app).post('/properties').set(owner.auth).send({ price: 1e15, sqft: 50 });
    expect([res.status, res.body.errors[0].field]).toEqual([400, 'price']);
  });

  it('are checked for past rentals', async () => {
    const owner = await signInAs({ role: 'private_seller' });
    const listing = await makeListing(owner.id as never, { listingType: 'rent' });
    const add = (body: object) => request(app).post(`/properties/${String(listing._id)}/rental-history`).set(owner.auth).send({ startDate: '2024-01-01', endDate: '2024-12-31', monthlyRent: 400, ...body });
    expect((await add({ monthlyRent: 'a lot' })).status).toBe(400);
    expect((await add({ endDate: '2023-01-01' })).body.field).toBe('endDate');
    expect((await add({ startDate: 'tomorrow' })).status).toBe(400);
    expect((await add({})).status).toBe(200);
  });
});

it('no model stores an endless number', async () => {
  refuseEndlessNumbers();
  const Thing = mongoose.model('FiniteThing', new Schema({ amount: { type: Number, min: 0 } }));
  await expect(new Thing({ amount: Infinity }).validate()).rejects.toThrow();
  await expect(new Thing({ amount: 5 }).validate()).resolves.toBeUndefined();
  expect(new Thing({ amount: '7' }).amount).toBe(7);
});
