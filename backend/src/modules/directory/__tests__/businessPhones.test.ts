/** The numbers of a business are checked when it is added and when they change. */
import request from 'supertest';
import businessListingRoutes from '../../../routes/businessListingRoutes';
import BusinessListing from '../../../models/BusinessListing';
import { appWith, signInAs } from '../../../__tests__/security/helpers';

const app = appWith('/api/business-listings', businessListingRoutes);
const fields = { name: 'Clean Co', category: 'cleaning', contactPhone: '+38344123456', city: 'Prishtina', country: 'Kosovo' };

describe('the numbers of a business', () => {
  it('names the field of a wrong one', async () => {
    const owner = await signInAs();
    const add = (more: object) => request(app).post('/api/business-listings').set(owner.auth).send({ ...fields, ...more });
    for (const field of ['contactPhone', 'whatsapp', 'viber']) {
      const answer = await add({ [field]: '+3834410' });
      expect([answer.status, answer.body.field]).toEqual([400, field]);
    }
    expect((await add({})).status).toBe(201);
  });

  it('keeps one that was saved long ago, and checks a new one', async () => {
    const owner = await signInAs();
    const { _id } = await BusinessListing.create({ ...fields, contactPhone: '044 12', owner: owner.id });
    const change = (contactPhone: string) => request(app).put(`/api/business-listings/${_id}`).set(owner.auth).send({ name: 'Clean Co 2', contactPhone });
    expect((await change('044 12')).status).toBe(200);
    expect((await change('044 13')).body.field).toBe('contactPhone');
  });
});
