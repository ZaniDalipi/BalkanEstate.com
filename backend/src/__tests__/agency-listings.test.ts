/** Which of its people's listings an agency's page is given. */
import request from 'supertest';
import mongoose from 'mongoose';
import Property from '../models/Property';
import agencyRoutes from '../routes/agencyRoutes';
import { appWith, makeAgency, signInAs } from './security/helpers';

const app = appWith('/api/agencies', agencyRoutes);

it('lists what is on offer, sold and rented, never drafts or listings under review', async () => {
  const owner = await signInAs();
  const agency = await makeAgency(owner, { name: 'Dom', country: 'Serbia' }) as unknown as { _id: mongoose.Types.ObjectId; ownerId: mongoose.Types.ObjectId };
  const listing = (status: string, more: object = {}) => ({ sellerId: agency.ownerId, createdAsRole: 'agent', status, title: status, price: 500, createdAt: new Date(), ...more });
  await Property.collection.insertMany([
    ...['active', 'sold', 'rented', 'pending', 'draft'].map((status) => listing(status)),
    listing('rented', { title: 'own home', createdAsRole: 'private_seller' }),
  ]);

  const res = await request(app).get(`/api/agencies/${agency._id}`);
  expect(res.status).toBe(200);
  expect(res.body.properties.map((property: { title: string }) => property.title).sort()).toEqual(['active', 'rented', 'sold']);
  // A rented home is neither on offer nor a sale.
  expect(res.body.agency).toMatchObject({ totalProperties: 1, salesStats: { totalSales: 1 } });
});
