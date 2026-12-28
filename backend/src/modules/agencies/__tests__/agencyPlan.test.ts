/** Case D: the agency's own plan renews, ends, comes back, or the agency is deleted. */
import { useReplicaSet } from '../../../__tests__/helpers/replicaSet';
import request from 'supertest';
import Agency from '../../../models/Agency';
import { passDays } from '../../../scripts/tryPlans/passDays';
import { signInAs } from '../../../__tests__/security/helpers';
import {
  agency, agencyNow, agent, app, as, coded, DAY, freeCodes, isMember, joinByCode, me, member, myPlan, pay, planOf, post, proAgent, seedPlans, team, told,
} from '../../../__tests__/agencies/world';

useReplicaSet();
beforeEach(seedPlans);
jest.setTimeout(120_000);

const endOf = async (of: { id: string }) => new Date((await agencyNow(of)).subscription.expiresAt).getTime();

describe('D. the agency\'s plan', () => {
  it('25: renewed early, a year is added and agents with a code continue', async () => {
    const owner = await agent();
    await pay(owner, 'agency_yearly');
    const made = await as(owner, 'post', '/agencies', { name: 'Early Homes', email: 'early@example.com', phone: '+38344123456', city: 'Pristina', country: 'Kosovo' });
    expect(made.status).toBe(201);
    const home = { owner, id: String(made.body.agency._id ?? made.body.agency.id) };
    const one = await coded(home);
    await passDays(10);
    const before = await endOf(home);
    await pay(owner, 'agency_yearly');
    expect(Math.round((await endOf(home) - before) / DAY)).toBeGreaterThanOrEqual(365);
    expect((await planOf(one, 'agency_agent_yearly'))!.expirationDate.getTime()).toBe(await endOf(home));
    expect((await me(one)).subscription.tier).toBe('agency_agent');
  });

  it('26 and 27: it ends: nobody is removed, Pro agents keep Pro; it renews: agents with a code have their plan back', async () => {
    const home = await agency(5);
    const [one, pro] = [await coded(home), await member(home, 'pro_yearly')];
    await passDays(6);
    expect((await agencyNow(home)).subscription.status).toBe('expired');
    expect([await isMember(one, home), await isMember(pro, home)]).toEqual([true, true]);
    expect([(await me(one)).subscription.tier, (await me(pro)).subscription.tier, (await me(home.owner)).subscription.tier]).toEqual(['free', 'pro', 'free']);
    for (const who of [one, pro, home.owner]) expect(await post(who, 'agent')).toBe('AGENCY_PLAN_ENDED');
    expect([await post(one, 'private_seller'), await post(pro, 'private_seller')]).toEqual(['ok', 'ok']);
    for (const who of [one, pro]) expect((await told(who, 'agency_membership'))[0].title).toMatch(/has ended/);
    expect((await told(home.owner, 'agency_member_plan'))[0].title).toMatch(/has ended/);
    const standings = new Map((await team(home)).members.map(({ userId, standing }) => [userId, standing]));
    expect([standings.get(one.id), standings.get(pro.id)]).toEqual(['code', 'pro']);

    await pay(home.owner, 'agency_yearly');
    expect((await me(one)).subscription.tier).toBe('agency_agent');
    expect((await myPlan(one)).listings.own).toMatchObject({ per: 'month', limit: 30 });
    expect([await post(one, 'agent'), await post(pro, 'agent'), await post(home.owner, 'agent')]).toEqual(['ok', 'ok', 'ok']);
    expect((await team(home)).seats).toMatchObject({ taken: 1, unusedCodes: 4 });
  });

  it('28: bought again with 5 unused codes, the agency works and has 5 codes that work', async () => {
    const home = await agency(3);
    await passDays(4);
    await pay(home.owner, 'agency_yearly');
    expect((await agencyNow(home)).subscription.status).toBe('active');
    expect(await freeCodes(home)).toHaveLength(5);
    expect((await joinByCode(await agent(), home)).status).toBe(200);
  });

  it('29: a 6th code is refused, and "Give code" twice at once uses one', async () => {
    const home = await agency();
    const sixth = await as(home.owner, 'post', `/agencies/${home.id}/coupons/generate`);
    expect([sixth.status, sixth.code]).toEqual([400, 'MAX_COUPONS_REACHED']);
    const pro = await member(home);
    await passDays(32);
    const give = () => as(home.owner, 'post', `/agencies/${home.id}/agents/${pro.id}/code`);
    const twice = await Promise.all([give(), give()]);
    expect(twice.map(({ status }) => status).sort()).toEqual([200, 409]);
    expect((await team(home)).seats).toMatchObject({ taken: 1, unusedCodes: 4 });
    // Even after somebody left, there are never more than 5 in all
    const again = await as(home.owner, 'post', `/agencies/${home.id}/coupons/generate`);
    expect(again.status).toBe(400);
  });

  it('30: deleted: agents with a code have 7 more days, Pro agents keep Pro', async () => {
    const home = await agency();
    const [one, pro] = [await coded(home), await member(home)];
    const staff = await signInAs({ role: 'super_admin' });
    const gone = await request(app).delete(`/api/admin/agencies/${home.id}`).set(staff.auth);
    expect(gone.status).toBe(200);
    expect(await Agency.findById(home.id)).toBeNull();
    expect([(await me(one)).subscription.tier, (await me(pro)).subscription.tier, (await me(home.owner)).subscription.tier]).toEqual(['agency_agent', 'pro', 'free']);
    expect((await myPlan(one)).membership).toBeNull();
    await passDays(6);
    expect((await me(one)).subscription.tier).toBe('agency_agent');
    await passDays(2);
    expect([(await me(one)).subscription.tier, (await me(pro)).subscription.tier]).toEqual(['free', 'pro']);
  });

  it('31: an owner with a paid Pro makes an agency and keeps it', async () => {
    const owner = await proAgent('pro_yearly');
    const paid = (await planOf(owner, 'pro_yearly'))!;
    await pay(owner, 'agency_yearly');
    const made = await as(owner, 'post', '/agencies', { name: 'Kept Homes', email: 'kept@example.com', phone: '+38344123456', city: 'Pristina', country: 'Kosovo' });
    expect(made.status).toBe(201);
    expect((await me(owner)).subscription.tier).toBe('agency_owner');
    expect((await planOf(owner, 'pro_yearly'))!).toMatchObject({ status: 'active', expirationDate: paid.expirationDate });
  });
});
