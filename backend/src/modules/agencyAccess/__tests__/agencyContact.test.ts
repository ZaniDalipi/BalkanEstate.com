import request from 'supertest';
import '../../../models/Property';
import '../../../models/Agent';
import agencyRoutes from '../../../routes/agencyRoutes';
import Agency from '../../../models/Agency';
import { appWith, makeAgency, signInAs } from '../../../__tests__/security/helpers';

const app = appWith('/api/agencies', agencyRoutes);

it('an agency is not changed to a name, email, phone number or web address that cannot be right', async () => {
  const owner = await signInAs({ role: 'agent', subscription: { tier: 'pro', status: 'active' } });
  const agency = await makeAgency(owner);
  const change = (body: object) => request(app).put(`/api/agencies/${agency._id}`).set(owner.auth).send(body);
  for (const [field, value] of [['name', 'K'], ['email', 'office@'], ['email', { $ne: 1 }], ['phone', '044 123 456'], ['phone', '+3834412345678901'], ['website', 'javascript:alert(1)']] as const) {
    const refused = await change({ [field]: value });
    expect([field, refused.status, refused.body.field]).toEqual([field, 400, field]);
  }
  expect((await change({ name: 'Kranje', email: 'office@kranje.test', phone: '+38344123456', city: 'Tirana' })).status).toBe(200);

  // One from before the rules stays, while the rest can be changed
  await Agency.collection.updateOne({ _id: agency._id }, { $set: { phone: '044123456' } });
  expect((await change({ phone: '044123456', city: 'Durres' })).status).toBe(200);
  expect((await Agency.findById(agency._id))!.city).toBe('Durres');
});
