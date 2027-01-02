import request from 'supertest';
import '../infrastructure/models/Agent';
import { appWith, makeAgency, signInAs } from '../../../__tests__/security/helpers';
import { makeListing } from '../../../__tests__/developments/helpers/explorerHarness';
import { Agency } from '../models';
import agencyRoutes from '../presentation/agencyRoutes';
import { claimAgentCoupon, releaseAgentCoupon } from '../application/joinAgency';
import { usePoolCoupon } from '../application/promotionPool';

const app = appWith('/api/agencies', agencyRoutes);
const DAY = 86_400_000;
const agent = () => signInAs({ role: 'agent' });
const agentCoupons = [{ code: 'AGENT-ABCD2345', status: 'available', generatedAt: new Date(), expiresAt: new Date(Date.now() + DAY) }];
const redeem = (who: { auth: { Authorization: string } }) => request(app).post('/api/agencies/coupons/redeem').set(who.auth).send({ couponCode: 'AGENT-ABCD2345' });

describe('invitation coupons', () => {
  it('bring in one person, whoever is first', async () => {
    const agency = await makeAgency(await agent(), { agentCoupons });
    const people = await Promise.all([1, 2, 3, 4].map(agent));
    const claims = await Promise.all(people.map(({ id }) => claimAgentCoupon(agency._id, 'AGENT-ABCD2345', id)));
    expect(claims.filter(Boolean)).toHaveLength(1);
    const winner = people[claims.indexOf(true)];
    await releaseAgentCoupon(agency._id, 'AGENT-ABCD2345', people[(claims.indexOf(true) + 1) % 4].id);
    expect((await Agency.findById(agency._id))!.agentCoupons[0].status).toBe('used');
    await releaseAgentCoupon(agency._id, 'AGENT-ABCD2345', winner.id);
    expect((await Agency.findById(agency._id))!.agentCoupons[0].status).toBe('available');
  });

  it('are not for owners, and not for an agency whose plan has ended', async () => {
    const [owner, other, wanted] = [await agent(), await agent(), await agent()];
    const agency = await makeAgency(owner, { agentCoupons });
    await makeAgency(other);
    expect((await redeem(other)).status).toBe(403);
    await Agency.updateOne({ _id: agency._id }, { 'subscription.expiresAt': new Date(Date.now() - DAY) });
    expect((await redeem(wanted)).status).toBe(403);
    expect((await Agency.findById(agency._id))!.agents).toHaveLength(1);
  });

  it('let somebody in once', async () => {
    const agency = await makeAgency(await agent(), { agentCoupons });
    const [first, second] = [await agent(), await agent()];
    const answers = await Promise.all([redeem(first), redeem(second)]);
    expect(answers.filter((res) => res.status === 200)).toHaveLength(1);
    expect((await Agency.findById(agency._id))!.agents).toHaveLength(2);
  });
});

describe('the monthly promotion coupons of an agency', () => {
  const pool = { monthly: 2, available: 2, used: 0, rollover: 0, lastRefresh: new Date() };
  it('are used one by one, for listings of the team only', async () => {
    const [owner, stranger] = [await agent(), await agent()];
    const { _id } = await makeAgency(owner, { promotionCoupons: pool });
    const [own, foreign] = [await makeListing(owner.id as never), await makeListing(stranger.id as never)];
    const use = async (listing: { _id: unknown }) => usePoolCoupon((await Agency.findById(_id))!, String(listing._id)).then(() => 'used', (error: { code: string }) => error.code);
    expect(await use(foreign)).toBe('NOT_FOUND');
    const answers = await Promise.all([1, 2, 3, 4].map(() => use(own)));
    expect(answers.filter((answer) => answer === 'used')).toHaveLength(2);
    expect((await Agency.findById(_id))!.promotionCoupons).toMatchObject({ available: 0, used: 2 });
  });
});
