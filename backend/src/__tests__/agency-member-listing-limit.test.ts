/**
 * An agency member posts on the agency_agent_yearly plan, whatever limit their
 * account had before joining.
 *
 * Regression: joining gave 30 listings, then the next GET /auth/me took the free
 * default (3) stored on the user for an admin override and put it back, and
 * filed the member under the owner's tier.
 */
import { Request, Response } from 'express';
import User from '../models/User';
import Agency from '../models/Agency';
import Product from '../models/Product';
import Subscription from '../models/Subscription';
import { getMe } from '../controllers/authController';
import { joinAgencyByInvitationCode, redeemAgentCoupon } from '../controllers/agencyController';
import { adjustAgencyListingLimit } from '../controllers/adminSubscriptionController';
import { manageUserSubscription } from '../modules/billing';
import { effectiveListingLimit } from '../utils/planListingLimit';
import { createMockUser } from './setup';

jest.mock('../services/emailService');
jest.mock('../services/engagementService', () => ({ createNotificationWithPush: jest.fn().mockResolvedValue(undefined) }));

const DAY = 24 * 60 * 60 * 1000;
const COUPON = 'ZAN-ABCD1234';
const MEMBER_LIMIT = 30;

// Resolves with the answer, not with the handler: some handlers do not hand back a promise
const call = (handler: (req: Request, res: Response, next: () => void) => unknown, req: Record<string, unknown>) =>
  new Promise<{ statusCode: number; body: any }>((resolve) => {
    const res: any = { statusCode: 200 };
    res.set = () => res;
    res.status = jest.fn((code: number) => { res.statusCode = code; return res; });
    res.json = jest.fn((body: unknown) => { res.body = body; resolve(res); return res; });
    void handler(req as unknown as Request, res, () => undefined);
  });

let emails = 0;
const makeUser = (overrides: Record<string, unknown> = {}) =>
  User.create(createMockUser({ role: 'agent', email: `member-${++emails}@example.com`, ...overrides }));

const makeProduct = (productId: string, listingsLimit: number) => Product.create({
  productId, name: productId, description: productId, type: 'subscription', price: 0, currency: 'EUR',
  targetRole: 'agent', listingsLimit, savedSearchesLimit: -1,
});

const makeAgency = async (expiresAt = new Date(Date.now() + 69 * DAY)) => {
  const owner = await makeUser();
  const agency = await Agency.create({
    ownerId: owner._id, name: 'ZAN Agency', email: 'zan@example.com', phone: '+38344123456',
    agents: [owner._id],
    subscription: { status: 'active', expiresAt },
    agentCoupons: [{ code: COUPON, status: 'available', expiresAt }],
  } as any);
  return { owner, agency };
};

const me = async (user: { _id: unknown }) => (await call(getMe, { user: { _id: user._id } })).body.user;

beforeEach(async () => {
  await makeProduct('agency_agent_yearly', MEMBER_LIMIT);
  await makeProduct('agency_yearly', 500);
});

describe('joining an agency', () => {
  it('keeps the member plan after a registration code, on every refresh', async () => {
    const { agency } = await makeAgency();
    const user = await makeUser();

    const joined = await call(redeemAgentCoupon, { user, body: { couponCode: COUPON } });
    expect(joined.statusCode).toBe(200);
    expect(joined.body.subscriptionPlan).toBe('agency_agent_yearly');

    for (let i = 0; i < 2; i++) {
      const seen = await me(user);
      expect(seen.subscription).toMatchObject({
        tier: 'agency_agent', productId: 'agency_agent_yearly', listingsLimit: MEMBER_LIMIT, savedSearchesLimit: -1,
      });
      expect(seen.subscriptionPlan).toBe('agency_agent_yearly');
      expect(seen.agencyId).toBe(String(agency._id));
    }
  });

  it.each([3, 20, 250])('keeps the member plan after an invitation code when the old limit was %i', async (old) => {
    const { agency } = await makeAgency();
    const user = await makeUser({
      activeListingsLimit: old,
      subscription: { tier: 'pro', status: 'active', listingsLimit: old },
    });

    const joined = await call(joinAgencyByInvitationCode, { user, body: { invitationCode: agency.invitationCode } });
    expect(joined.statusCode).toBe(200);
    expect((await me(user)).subscription).toMatchObject({ tier: 'agency_agent', listingsLimit: MEMBER_LIMIT });
  });

  it.each(['registration', 'invitation'])('records the plan and its dates on the user after a %s code', async (kind) => {
    const { agency } = await makeAgency();
    // Left over from an earlier membership that ended
    const user = await makeUser({
      subscriptionExpiresAt: new Date(Date.now() - DAY),
      subscription: { tier: 'pro', status: 'active', listingsLimit: 3 },
    });
    const joined = kind === 'registration'
      ? await call(redeemAgentCoupon, { user, body: { couponCode: COUPON } })
      : await call(joinAgencyByInvitationCode, { user, body: { invitationCode: agency.invitationCode } });
    expect(joined.statusCode).toBe(200);

    const [stored, plan] = await Promise.all([User.findById(user._id), Subscription.findOne({ userId: user._id })]);
    expect(stored).toMatchObject({ isSubscribed: true, subscriptionStatus: 'active', subscriptionPlan: 'agency_agent_yearly' });
    expect(stored!.subscriptionExpiresAt).toEqual(agency.subscription.expiresAt);
    expect(String(stored!.activeSubscriptionId)).toBe(String(plan!._id));
  });

  it('follows the plan when the admin changes its limit', async () => {
    await makeAgency();
    const user = await makeUser();
    await call(redeemAgentCoupon, { user, body: { couponCode: COUPON } });

    await Product.updateOne({ productId: 'agency_agent_yearly' }, { listingsLimit: 250 });

    expect((await me(user)).subscription.listingsLimit).toBe(250);
  });
});

describe('an account that already joined', () => {
  const brokenMember = async (overrides: Record<string, unknown> = {}, expiresAt?: Date) => {
    const { owner, agency } = await makeAgency(expiresAt);
    const until = agency.subscription.expiresAt;
    const user = await makeUser({
      agencyId: agency._id, agencyName: agency.name, agency: { agencyId: agency._id, role: 'agent' },
      activeListingsLimit: 3,
      subscriptionPlan: 'agency_agent_yearly',
      subscription: { tier: 'agency_owner', status: 'active', listingsLimit: 3, listingsCreatedThisMonth: 2, expiresAt: until },
      ...overrides,
    });
    await Agency.updateOne({ _id: agency._id }, { $push: { agents: user._id } });
    await Subscription.create({
      userId: user._id, productId: 'agency_agent_yearly', store: 'agency_coupon', purchaseToken: `t-${user._id}`,
      status: 'active', startDate: new Date(Date.now() - DAY), renewalDate: until, expirationDate: until,
      price: 0, currency: 'EUR',
    });
    return { owner, agency, user };
  };

  it('is repaired on the next refresh, keeping what it used this month', async () => {
    const { user } = await brokenMember();
    expect((await me(user)).subscription).toMatchObject({
      tier: 'agency_agent', listingsLimit: MEMBER_LIMIT, listingsCreatedThisMonth: 2,
    });
    const stored = await User.findById(user._id);
    expect(stored!.subscriptionExpiresAt!.getTime()).toBeGreaterThan(Date.now() + 60 * DAY);
  });

  it('keeps a limit an admin gave by hand', async () => {
    const { user } = await brokenMember({ activeListingsLimit: 100 });
    expect((await me(user)).subscription.listingsLimit).toBe(100);
  });

  it('gets no member listings once the agency plan has ended', async () => {
    const { user } = await brokenMember({}, new Date(Date.now() - DAY));
    expect((await me(user)).subscription.listingsLimit).toBe(3);
  });

  it('loses the plan when it no longer belongs to an agency', async () => {
    const { agency, user } = await brokenMember({ subscription: { tier: 'free', status: 'expired', listingsLimit: 3 } });
    await Agency.updateOne({ _id: agency._id }, { $pull: { agents: user._id } });
    await User.updateOne({ _id: user._id }, { $unset: { agencyId: 1, agency: 1, agencyName: 1 } });
    expect((await me(user)).subscription).toMatchObject({ tier: 'free', listingsLimit: 3 });
  });

  it('keeps a limit an admin gave the whole agency', async () => {
    const { agency, user } = await brokenMember();
    const admin = await makeUser();
    const res = await call(adjustAgencyListingLimit, {
      user: admin, params: { agencyId: String(agency._id) }, body: { listingsLimit: 80 },
    });
    expect(res.statusCode).toBe(200);
    expect((await me(user)).subscription.listingsLimit).toBe(80);
  });

  it('leaves the owner on the Enterprise tier', async () => {
    const { owner } = await brokenMember();
    expect((await me(owner)).subscription.tier).toBe('agency_owner');
  });
});

describe('an admin giving the member plan', () => {
  const activate = (userId: unknown) => call(manageUserSubscription, {
    user: { _id: userId }, params: { userId: String(userId) },
    body: { isSubscribed: true, subscriptionPlan: 'agency_agent_yearly', subscriptionExpiresAt: new Date(Date.now() + 30 * DAY) },
  });

  it('gives an agency member the plan and its limit', async () => {
    const { agency } = await makeAgency();
    const user = await makeUser({ agencyId: agency._id, agency: { agencyId: agency._id, role: 'agent' } });
    await Agency.updateOne({ _id: agency._id }, { $push: { agents: user._id } });
    expect((await activate(user._id)).statusCode).toBe(200);
    expect((await me(user)).subscription).toMatchObject({ tier: 'agency_agent', listingsLimit: MEMBER_LIMIT });
  });

  it('refuses it for someone whose profile names an agency that does not list them', async () => {
    const { agency } = await makeAgency();
    const user = await makeUser({ agencyId: agency._id, agency: { agencyId: agency._id, role: 'agent' } });
    expect((await activate(user._id)).statusCode).toBe(400);
  });

  it('refuses it for someone without an agency', async () => {
    const user = await makeUser();
    const res = await activate(user._id);
    expect(res.statusCode).toBe(400);
    expect(res.body.message).toMatch(/members of an agency/);
  });
});

describe('effectiveListingLimit', () => {
  it('ignores limits from before joining for members only', () => {
    for (const storedOverride of [0, 3, 10, 20]) {
      expect(effectiveListingLimit({ tier: 'agency_agent', planLimit: 30, storedOverride })).toBe(30);
      expect(effectiveListingLimit({ tier: 'pro', planLimit: 250, storedOverride })).toBe(storedOverride);
    }
    expect(effectiveListingLimit({ tier: 'pro', planLimit: 250 })).toBe(250);
  });
});
