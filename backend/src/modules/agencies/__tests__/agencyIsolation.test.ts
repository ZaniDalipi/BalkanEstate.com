/** One agency's owner has no say in another agency. */
process.env.FRONTEND_DIST_PATH = '/nonexistent';

import jwt from 'jsonwebtoken';
import request, { type Response } from 'supertest';
import { createApp } from '../../../app/composition/createApp';
import { createMockUser, csrfHeaders } from '../../../__tests__/setup';
import { User } from '../../users/models';
import { Agency } from '../models';

const app = createApp();
const as = (id: unknown) => ({ ...csrfHeaders, Authorization: `Bearer ${jwt.sign({ id: String(id), type: 'access' }, process.env.JWT_SECRET!)}` });

const agencyOf = async (name: string) => {
  const owner = await User.create(createMockUser({ email: `${name}-owner@example.com`, role: 'agent', availableRoles: ['agent'] }));
  const agency = await Agency.create({
    ownerId: owner._id, name: `${name} Estates`, email: `${name}@example.com`, phone: '+38344111222', country: 'Kosovo', city: 'Pristina',
    slug: `kosovo,${name}-estates`, invitationCode: `AGY-${name.toUpperCase()}-CODE`, agents: [owner._id], admins: [],
    subscription: { status: 'active', startDate: new Date(), expiresAt: new Date(Date.now() + 1e9) },
  });
  return { owner, agency, id: String(agency._id) };
};

describe('agency isolation', () => {
  it('refuses the owner of another agency on everything that reads or changes the agency', async () => {
    const mine = await agencyOf('mine');
    const theirs = await agencyOf('theirs');
    const me = as(mine.owner._id);
    const agentUserId = String(mine.owner._id);

    const calls: Record<string, Promise<Response>> = {
      update: request(app).put(`/api/agencies/${theirs.id}`).set(me).send({ name: 'Taken over' }),
      addAgent: request(app).post(`/api/agencies/${theirs.id}/agents`).set(me).send({ agentUserId }),
      removeAgent: request(app).delete(`/api/agencies/${theirs.id}/agents/${theirs.owner._id}`).set(me),
      addAdmin: request(app).post(`/api/agencies/${theirs.id}/admins`).set(me).send({ userId: agentUserId }),
      removeAdmin: request(app).delete(`/api/agencies/${theirs.id}/admins/${theirs.owner._id}`).set(me),
      agents: request(app).get(`/api/agencies/${theirs.id}/agents`).set(me),
      makeCoupons: request(app).post(`/api/agencies/${theirs.id}/coupons/generate`).set(me).send({}),
      coupons: request(app).get(`/api/agencies/${theirs.id}/coupons`).set(me),
    };
    const answers = Object.fromEntries(await Promise.all(Object.entries(calls).map(async ([k, c]) => [k, (await c).status])));
    expect(answers).toEqual(Object.fromEntries(Object.keys(calls).map(k => [k, 403])));

    const after = (await Agency.findById(theirs.id).lean())!;
    expect(after.name).toBe('theirs Estates');
    expect(after.agents.map(String)).toEqual([String(theirs.owner._id)]);
    expect(after.admins ?? []).toEqual([]);
  });

  it('lets the owner update the agency, but not hand it over or change its plan', async () => {
    const { owner, id } = await agencyOf('own');
    const other = await User.create(createMockUser({ email: 'other@example.com' }));
    const res = await request(app).put(`/api/agencies/${id}`).set(as(owner._id))
      .send({ description: 'New text', ownerId: String(other._id), isFeatured: true, subscription: { status: 'canceled' } });
    expect(res.status).toBe(200);
    const after = (await Agency.findById(id).lean())!;
    expect(after.description).toBe('New text');
    expect(String(after.ownerId)).toBe(String(owner._id));
    expect(after.isFeatured ?? false).toBe(false);
    expect(after.subscription?.status).toBe('active');
  });
});
