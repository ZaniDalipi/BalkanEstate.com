import mongoose from 'mongoose';
import request from 'supertest';
import '../../../models/Property';
import '../../../models/Agent';
import agencyRoutes from '../../../routes/agencyRoutes';
import agencyDashboardRoutes from '../../../routes/agencyDashboardRoutes';
import Agency from '../../../models/Agency';
import AgencyJoinRequest from '../../../models/AgencyJoinRequest';
import Subscription from '../../../models/Subscription';
import User from '../../../models/User';
import { forgetMember } from '..';
import { appWith, makeAgency, signInAs, type Person } from '../../../__tests__/security/helpers';

const app = appWith('/api/agencies', agencyRoutes);
app.use('/api/agency-dashboard', agencyDashboardRoutes);

const PLAN = { subscription: { tier: 'pro', status: 'active' } };
const agent = () => signInAs({ role: 'agent', ...PLAN });
const planOf = async (person: Person) => (await User.findById(person.id).lean())!.subscription?.tier;

describe('who belongs to an agency', () => {
  it('an owner cannot touch the account of somebody who is not a member', async () => {
    const [owner, stranger] = [await agent(), await agent()];
    const agency = await makeAgency(owner);
    const res = await request(app).delete(`/api/agencies/${agency._id}/agents/${stranger.id}`).set(owner.auth);
    expect([res.status, res.body.code]).toEqual([400, 'NOT_A_MEMBER']);
    expect(await planOf(stranger)).toBe('pro');
  });

  it('nobody is added who did not ask to join', async () => {
    const [owner, wanted] = [await agent(), await agent()];
    const agency = await makeAgency(owner);
    const add = () => request(app).post(`/api/agencies/${agency._id}/agents`).set(owner.auth).send({ agentUserId: wanted.id, agentId: wanted.id, userId: wanted.id });
    const refused = await add();
    expect([refused.status, refused.body.code]).toEqual([403, 'JOIN_REQUEST_REQUIRED']);

    await AgencyJoinRequest.create({ agencyId: agency._id, agentId: wanted.id });
    expect((await add()).body.code).toBe('PRO_REQUIRED');
    await Subscription.create({
      userId: wanted.id, productId: 'pro_monthly', store: 'web', status: 'active', startDate: new Date(), expirationDate: new Date(Date.now() + 86_400_000 * 20),
      price: 25, currency: 'EUR', purchaseToken: 'wanted', transactionId: 'wanted',
    });
    expect((await add()).status).toBe(200);
    expect((await Agency.findById(agency._id).lean())!.agents.map(String)).toContain(wanted.id);
  });

  it('an admin who is removed loses the keys as well', async () => {
    const [owner, chief] = [await agent(), await agent()];
    const agency = await makeAgency(owner, { agents: [owner.id, chief.id], admins: [chief.id] });
    expect((await request(app).get(`/api/agency-dashboard/${agency._id}/financial`).set(chief.auth)).status).toBe(200);
    expect((await request(app).delete(`/api/agencies/${agency._id}/agents/${chief.id}`).set(owner.auth)).status).toBe(200);
    expect((await Agency.findById(agency._id).lean())!.admins).toEqual([]);
    expect((await request(app).get(`/api/agency-dashboard/${agency._id}/overview`).set(chief.auth)).status).toBe(403);
  });

  it('strangers cannot edit it or remove its people', async () => {
    const [owner, member, stranger] = [await agent(), await agent(), await agent()];
    const agency = await makeAgency(owner, { agents: [owner.id, member.id] });
    expect((await request(app).put(`/api/agencies/${agency._id}`).set(stranger.auth).send({ name: 'Mine now' })).status).toBe(403);
    expect((await request(app).delete(`/api/agencies/${agency._id}/agents/${member.id}`).set(stranger.auth)).status).toBe(403);
  });

  it('an agency admin takes out members, never the owner or another admin', async () => {
    const [owner, chief, second, member] = await Promise.all([agent(), agent(), agent(), agent()]);
    const agency = await makeAgency(owner, { agents: [owner.id, chief.id, second.id, member.id], admins: [chief.id, second.id] });
    const takeOut = (who: Person, by = chief) => request(app).delete(`/api/agencies/${agency._id}/agents/${who.id}`).set(by.auth);
    for (const who of [owner, second]) expect((await takeOut(who)).body.code).toBe('NOT_ALLOWED');
    expect((await takeOut(chief, member)).status).toBe(403);
    expect((await takeOut(member)).status).toBe(200);
    expect((await Agency.findById(agency._id).lean())!.agents.map(String)).toEqual([owner.id, chief.id, second.id]);
  });

  it('counts the same people everywhere, without accounts that were deleted', async () => {
    const [owner, member, deleted] = await Promise.all([agent(), agent(), agent()]);
    const agency = await makeAgency(owner, { agents: [owner.id, member.id, deleted.id], totalAgents: 3 });
    await User.deleteOne({ _id: deleted.id });
    const get = async (path: string) => (await request(app).get(`/api/agency-dashboard/${agency._id}${path}`).set(owner.auth)).body;
    expect((await get('/overview')).totalAgents).toBe(2);
    const { agents, total } = await get('/agents');
    expect(total).toBe(2);
    expect(agents.map((one: { canRemove: boolean }) => one.canRemove)).toEqual([false, true]);
    expect(Date.parse(agents[0].joinedAt)).not.toBeNaN();
    const stored = (await Agency.findById(agency._id).lean())!;
    expect([stored.agents.length, stored.totalAgents]).toEqual([2, 2]);
  });

  it('a deleted account leaves its agency', async () => {
    const [owner, chief] = await Promise.all([agent(), agent()]);
    const agency = await makeAgency(owner, { agents: [owner.id, chief.id], admins: [chief.id], totalAgents: 2 });
    await forgetMember(new mongoose.Types.ObjectId(chief.id));
    const stored = (await Agency.findById(agency._id).lean())!;
    expect([stored.agents.map(String), stored.admins, stored.totalAgents]).toEqual([[owner.id], [], 1]);
  });

  it('invitation codes cannot be tried without end', async () => {
    const guesser = await agent();
    const guess = (n: number) => request(app).post('/api/agencies/find-by-code').set(guesser.auth).send({ code: `AGY-GUESS-${n}` });
    const statuses: number[] = [];
    for (let i = 0; i < 11; i += 1) statuses.push((await guess(i)).status);
    expect(statuses.slice(0, 10)).not.toContain(429);
    expect(statuses[10]).toBe(429);
  });
});

describe('what an agency shows', () => {
  it('keeps code, plan and coupons off the public page', async () => {
    const owner = await agent();
    const agency = await makeAgency(owner);
    const [page, list] = await Promise.all([request(app).get(`/api/agencies/${agency._id}`), request(app).get('/api/agencies')]);
    expect([page.status, list.status]).toEqual([200, 200]);
    for (const res of [page, list]) expect(JSON.stringify(res.body)).not.toMatch(/AGY-SECRET|"invitationCode"|"promotionCoupons"|"amount"/);
  });
});

describe('the agency dashboard', () => {
  it('is closed to strangers and gives members no money, exports or handing out of leads', async () => {
    const [owner, member, stranger] = [await agent(), await agent(), await agent()];
    const agency = await makeAgency(owner, { agents: [owner.id, member.id] });
    const get = (path: string, who: Person) => request(app).get(`/api/agency-dashboard/${agency._id}${path}`).set(who.auth);

    for (const path of ['/overview', '/properties', '/inquiries', '/financial', '/analytics/export']) {
      expect((await get(path, stranger)).status).toBe(403);
    }
    expect((await get('/overview', member)).status).toBe(200);
    expect(JSON.stringify((await get('/overview', member)).body)).toContain('"canManage":false');
    expect(JSON.stringify((await get('/overview', owner)).body)).toContain('"canManage":true');
    for (const path of ['/financial', '/analytics/export']) {
      const res = await get(path, member);
      expect([res.status, res.body.code]).toEqual([403, 'AGENCY_MANAGER_REQUIRED']);
      expect((await get(path, owner)).status).toBe(200);
    }
  });
});
