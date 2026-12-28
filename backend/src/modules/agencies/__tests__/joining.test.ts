/** Cases A and C: joining an agency and leaving it. Nothing somebody pays for is changed by either. */
import { useReplicaSet } from '../../../__tests__/helpers/replicaSet';
import request from 'supertest';
import AgencyJoinRequest from '../../../models/AgencyJoinRequest';
import Agency from '../../../models/Agency';
import Subscription from '../../../models/Subscription';
import {
  agency, agencyNow, agent, app, as, coded, freeCodes, inDays, isMember, joinByCode, joinByInvitation, me, member, pay, planOf, proAgent, seedPlans, team,
  type Person, type TestAgency,
} from '../../../__tests__/agencies/world';

useReplicaSet();
beforeEach(seedPlans);

const ask = (who: Person, of: TestAgency) => as(who, 'post', '/agency-join-requests', { agencyId: of.id });
const approve = async (who: Person, of: TestAgency) => {
  const wanted = await AgencyJoinRequest.findOne({ agencyId: of.id, agentId: who.id, status: 'pending' });
  return as(of.owner, 'put', `/agency-join-requests/${wanted!._id}/approve`);
};

describe('A. joining', () => {
  it('1: an agent without a plan is told what they need', async () => {
    const [free, home] = [await agent(), await agency()];
    for (const answer of [await ask(free, home), await joinByInvitation(free, home)]) {
      expect([answer.status, answer.code]).toEqual([403, 'PRO_REQUIRED']);
      expect(answer.body.message).toMatch(/Pro/);
    }
    expect(await isMember(free, home)).toBe(false);
  });

  it('1: nor can they get in while becoming an agent or signing up', async () => {
    const home = await agency();
    const { invitationCode } = await agencyNow(home);
    const [seller, pro] = [await agent({ role: 'private_seller' }), await agent({ role: 'private_seller' })];
    await pay(pro, 'pro_monthly');
    const become = (who: Person) => as(who, 'post', '/auth/switch-role', { role: 'agent', agencyInvitationCode: invitationCode });
    const refused = await become(seller);
    expect([refused.status, refused.code, (await me(seller)).role]).toEqual([403, 'PRO_REQUIRED', 'private_seller']);
    const joined = await become(pro);
    expect([joined.status, joined.body.user.agencyId]).toEqual([200, home.id]);
    expect((await team(home)).members.find(({ userId }) => userId === pro.id)?.standing).toBe('pro');

    const signup = { email: 'new@example.com', password: 'S3cur€Pass!x9Kw', name: 'New Agent', phone: '+38344123456', role: 'agent', agencyInvitationCode: invitationCode };
    expect((await request(app).post('/api/auth/signup').send(signup)).body.code).toBe('PRO_REQUIRED');
    expect(await isMember(seller, home)).toBe(false);
  });

  it('2: Pro monthly asks, the owner approves: in, with their own Pro and end date', async () => {
    const [pro, home] = [await proAgent(), await agency()];
    const before = (await planOf(pro, 'pro_monthly'))!.expirationDate;
    expect((await ask(pro, home)).status).toBe(201);
    expect((await approve(pro, home)).status).toBe(200);
    expect(await isMember(pro, home)).toBe(true);
    const shown = await me(pro);
    expect(shown).toMatchObject({ agencyId: home.id, subscription: { tier: 'pro', productId: 'pro_monthly' } });
    expect((await planOf(pro, 'pro_monthly'))!.expirationDate).toEqual(before);
  });

  it('3: Pro yearly joins with an invitation code, and the paid year stays as it was', async () => {
    const [pro, home] = [await proAgent('pro_yearly'), await agency()];
    const { expirationDate, price } = (await planOf(pro, 'pro_yearly'))!;
    expect((await joinByInvitation(pro, home)).status).toBe(200);
    await me(pro);
    expect((await planOf(pro, 'pro_yearly'))!).toMatchObject({ status: 'active', expirationDate, price });
    expect(await Subscription.countDocuments({ userId: pro.id })).toBe(1);
  });

  it('4: an agent without a plan joins with an agent code and has its plan until the agency\'s end date', async () => {
    const [free, home] = [await agent(), await agency(200)];
    const answer = await joinByCode(free, home);
    expect([answer.status, answer.body.usedCode]).toEqual([200, true]);
    const given = (await planOf(free, 'agency_agent_yearly'))!;
    expect(given.expirationDate).toEqual((await agencyNow(home)).subscription.expiresAt);
    expect((await me(free)).subscription).toMatchObject({ tier: 'agency_agent' });
    expect((await team(home)).seats).toMatchObject({ total: 5, taken: 1, unusedCodes: 4 });
  });

  it('5: an agent with Pro does not use the code up', async () => {
    const [pro, home] = [await proAgent(), await agency()];
    const answer = await joinByCode(pro, home);
    expect([answer.status, answer.body.usedCode]).toEqual([200, false]);
    expect(await freeCodes(home)).toHaveLength(5);
    expect((await me(pro)).subscription).toMatchObject({ tier: 'pro', productId: 'pro_monthly' });
  });

  it('6: a used, wrong or expired code says so', async () => {
    const [first, second, home] = [await agent(), await agent(), await agency()];
    const [used, old] = await freeCodes(home);
    const redeem = (couponCode: unknown) => as(second, 'post', '/agencies/coupons/redeem', { couponCode });
    await as(first, 'post', '/agencies/coupons/redeem', { couponCode: used });
    await Agency.updateOne({ _id: home.id, 'agentCoupons.code': old }, { $set: { 'agentCoupons.$.expiresAt': inDays(-1) } });
    expect((await redeem(used)).code).toBe('COUPON_ALREADY_USED');
    expect((await redeem(old)).code).toBe('COUPON_EXPIRED');
    expect((await redeem('ABC-ZZZZ9999')).code).toBe('INVALID_COUPON');
    expect((await redeem('nonsense')).code).toBe('INVALID_COUPON_FORMAT');
    expect((await redeem({ $gt: '' })).code).toBe('MISSING_COUPON_CODE');
    expect(await isMember(second, home)).toBe(false);
  });

  it('7: nobody joins an agency whose plan ended', async () => {
    const [pro, home] = [await proAgent(), await agency()];
    const [code] = await freeCodes(home);
    await Agency.updateOne({ _id: home.id }, { $set: { 'subscription.expiresAt': inDays(-1) } });
    for (const answer of [await joinByInvitation(pro, home), await ask(pro, home), await as(await agent(), 'post', '/agencies/coupons/redeem', { couponCode: code })]) {
      expect(answer.status).toBeGreaterThanOrEqual(400);
      expect(answer.body.message).toMatch(/plan|subscription/i);
    }
    expect(await isMember(pro, home)).toBe(false);
  });

  it('8: somebody who is in another agency, or owns one, gets the right message', async () => {
    const [home, other] = [await agency(), await agency()];
    const pro = await member(home);
    const again = await joinByInvitation(pro, home);
    expect(again.body.message).toMatch(/already/i);
    const asked = await ask(pro, other);
    expect(asked.body.message).toMatch(/already belong to an agency/i);
    await pay(other.owner, 'pro_monthly');
    expect((await joinByInvitation(other.owner, home)).body.message).toMatch(/own/i);
  });

  it('8: with an invitation they move, and are never in two', async () => {
    const [home, other] = [await agency(), await agency()];
    const pro = await member(home);
    expect((await joinByInvitation(pro, other)).status).toBe(200);
    expect([await isMember(pro, home), await isMember(pro, other)]).toEqual([false, true]);
    expect((await me(pro)).agencyId).toBe(other.id);
  });

  it('9: a cancelled Pro that still runs is enough', async () => {
    const [pro, home] = [await proAgent(), await agency()];
    await Subscription.updateOne({ userId: pro.id }, { $set: { status: 'pending_cancellation', autoRenewing: false } });
    expect((await joinByInvitation(pro, home)).status).toBe(200);
  });
});

describe('C. leaving', () => {
  const leave = (who: Person) => as(who, 'post', '/agencies/leave');
  const remove = (who: Person, of: TestAgency) => as(of.owner, 'delete', `/agencies/${of.id}/agents/${who.id}`);

  it('21: a paid Pro stays when they leave', async () => {
    const home = await agency();
    const pro = await member(home, 'pro_yearly');
    expect((await leave(pro)).status).toBe(200);
    expect(await isMember(pro, home)).toBe(false);
    const shown = await me(pro);
    expect(shown.agencyId).toBeUndefined();
    expect(shown.subscription).toMatchObject({ tier: 'pro', productId: 'pro_yearly' });
  });

  it('22: an agent with a code is free again, and so is the seat', async () => {
    const home = await agency();
    const one = await coded(home);
    expect((await leave(one)).body.subscriptionRevoked).toBe(true);
    expect((await me(one)).subscription.tier).toBe('free');
    expect((await team(home)).seats).toMatchObject({ taken: 0 });
  });

  it('23: removed by the owner, both have the same result', async () => {
    const home = await agency();
    const [pro, one] = [await member(home), await coded(home)];
    expect((await remove(pro, home)).body.subscriptionRevoked).toBe(false);
    expect((await remove(one, home)).body.subscriptionRevoked).toBe(true);
    expect([(await me(pro)).subscription.tier, (await me(one)).subscription.tier]).toEqual(['pro', 'free']);
    expect((await team(home)).seats.taken).toBe(0);
  });

  it('24: an admin who was removed cannot open the dashboard', async () => {
    const home = await agency();
    const chief = await member(home);
    await Agency.updateOne({ _id: home.id }, { $addToSet: { admins: chief.id } });
    const open = async () => (await request(app).get(`/api/agency-dashboard/${home.id}/overview`).set(chief.auth)).status;
    expect(await open()).toBe(200);
    await remove(chief, home);
    expect(await open()).toBe(403);
    expect((await as(chief, 'get', `/agencies/${home.id}/team`)).status).toBe(403);
  });
});
