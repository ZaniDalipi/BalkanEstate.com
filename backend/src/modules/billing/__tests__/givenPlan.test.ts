/**
 * A plan staff give by hand is the plan the person has: on /auth/me, on their
 * subscription page and wherever a feature asks for it.
 *
 * Regression: "Update" only wrote the plan's name on the account. The pricing
 * page then said "Current Plan" while everything else stayed on Free.
 */
import { useReplicaSet } from '../../../__tests__/helpers/replicaSet';
import type { Request, Response } from 'express';
import Agency from '../../../models/Agency';
import Product from '../../../models/Product';
import Subscription from '../../../models/Subscription';
import User from '../../../models/User';
import { getMe } from '../../../controllers/authController';
import { activateAgencySubscription } from '../../../controllers/adminSubscriptionController';
import { getCurrentSubscription } from '../../../controllers/subscriptionController';
import subscriptionPaymentService from '../../../services/subscriptionPaymentService';
import { createMockUser } from '../../../__tests__/setup';
import { manageUserSubscription } from '..';
import { datesProblem } from '../domain/givenPlan';
import { planAccess } from '../domain/planAccess';

jest.mock('../../../services/emailService', () => new Proxy({}, { get: () => jest.fn().mockResolvedValue(true) }));

useReplicaSet(); // The regular check of ended plans runs in a transaction

const DAY = 86_400_000;
const inDays = (days: number) => new Date(Date.now() + days * DAY);

type Handler = (req: Request, res: Response, next: () => void) => unknown;
const call = (handler: Handler, req: Record<string, unknown>) => new Promise<{ status: number; body: any }>((resolve) => {
  let status = 200;
  const res = { set: () => res, status: (code: number) => { status = code; return res; }, json: (body: unknown) => { resolve({ status, body }); return res; } };
  void handler(req as unknown as Request, res as unknown as Response, () => undefined);
});

let count = 0;
const person = (extra: Record<string, unknown> = {}) => User.create(createMockUser({ role: 'agent', email: `given-${++count}@example.com`, ...extra }));
const give = (user: { _id: unknown }, body: Record<string, unknown>) =>
  call(manageUserSubscription as Handler, { user: { _id: user._id }, params: { userId: String(user._id) }, body });
const seen = async (user: { _id: unknown }) => {
  const [me, current] = [await call(getMe as Handler, { user: { _id: user._id } }), await call(getCurrentSubscription as Handler, { user: { _id: user._id } })];
  return { me: me.body.user, subscription: current.body.subscription, product: current.body.product };
};

const plan = (productId: string, tier: string, listingsLimit: number, extra: Record<string, unknown> = {}) => ({
  productId, name: `Plan ${productId}`, description: productId, type: 'subscription', tier, price: 60, currency: 'EUR',
  billingPeriod: productId.includes('monthly') ? 'monthly' : 'yearly', targetRole: 'seller', isActive: true, isVisible: true, listingsLimit, savedSearchesLimit: -1, ...extra,
});

beforeEach(async () => {
  await Product.create([
    plan('pro_monthly', 'pro', 30), plan('pro_yearly', 'pro', 400),
    plan('seller_pro_monthly', 'pro', 30), plan('seller_pro_yearly', 'pro', 400),
    plan('seller_enterprise_yearly', 'agency', 5000), plan('agency_yearly', 'agency', 5000),
    plan('agency_agent_yearly', 'pro', 40), plan('buyer_monthly', 'buyer', 3, { targetRole: 'buyer' }),
    plan('gold_yearly', 'pro', 77, { isVisible: false }), plan('retired_yearly', 'pro', 9, { isActive: false }),
    plan('highlight_7days', 'addon', 3, { type: 'consumable', tier: undefined }),
  ]);
});

const EVERY_PLAN: Array<[string, string, number]> = [
  ['pro_monthly', 'pro', 30], ['pro_yearly', 'pro', 400], ['seller_pro_monthly', 'pro', 30], ['seller_pro_yearly', 'pro', 400],
  ['seller_enterprise_yearly', 'agency_owner', 5000], ['agency_yearly', 'agency_owner', 5000], ['buyer_monthly', 'buyer', 3], ['gold_yearly', 'pro', 77],
];

describe('a plan given by staff', () => {
  it.each(EVERY_PLAN)('%s is active everywhere at once', async (productId, tier, listingsLimit) => {
    const user = await person();
    const expiresAt = inDays(30);
    expect((await give(user, { isSubscribed: true, subscriptionPlan: productId, subscriptionExpiresAt: expiresAt })).status).toBe(200);

    // What features read before the person's next visit
    expect((await User.findById(user._id))!.subscription).toMatchObject({ tier, status: 'active', listingsLimit });
    const { me, subscription, product } = await seen(user);
    expect(me).toMatchObject({ isSubscribed: true, subscriptionStatus: 'active', subscriptionPlan: productId, subscriptionProductName: `Plan ${productId}` });
    expect(me.subscription).toMatchObject({ tier, status: 'active', productId, listingsLimit, expiresAt });
    expect(subscription).toMatchObject({ productId, status: 'active', expirationDate: expiresAt });
    expect(product).toMatchObject({ productId, name: `Plan ${productId}` });
  });

  it.each(EVERY_PLAN)('%s becomes active through "Update" on an account that only carries a plan name', async (productId, tier, listingsLimit) => {
    const user = await person({ isSubscribed: true, subscriptionPlan: productId, subscriptionExpiresAt: inDays(20) });
    expect((await give(user, { subscriptionPlan: productId, subscriptionExpiresAt: inDays(60) })).status).toBe(200);
    const { me, subscription } = await seen(user);
    expect(me.subscription).toMatchObject({ tier, status: 'active', listingsLimit });
    expect(subscription).toMatchObject({ productId, status: 'active' });
  });

  it('replaces a plan that would have lasted longer, on both pages', async () => {
    const user = await person();
    const paid = await Subscription.create({
      userId: user._id, store: 'web', productId: 'pro_yearly', startDate: new Date(), expirationDate: inDays(300), status: 'active', price: 400, currency: 'EUR',
    });
    await give(user, { isSubscribed: true, subscriptionPlan: 'seller_enterprise_yearly', subscriptionExpiresAt: inDays(30) });
    const { me, subscription } = await seen(user);
    expect(me.subscription).toMatchObject({ tier: 'agency_owner', productId: 'seller_enterprise_yearly' });
    expect(subscription.productId).toBe('seller_enterprise_yearly');
    expect(await Subscription.findById(paid._id)).toMatchObject({ productId: 'pro_yearly', price: 400, status: 'active' });
  });

  it('works again after an earlier plan ended', async () => {
    const user = await person({ isSubscribed: true, subscriptionPlan: 'pro_monthly' });
    await Subscription.create({
      userId: user._id, store: 'web', productId: 'pro_monthly', startDate: inDays(-60), expirationDate: inDays(-30), status: 'expired', price: 0, currency: 'EUR',
    });
    await give(user, { subscriptionPlan: 'pro_monthly', subscriptionExpiresAt: inDays(30) });
    expect((await seen(user)).me.subscription.tier).toBe('pro');
    expect(await Subscription.countDocuments({ userId: user._id })).toBe(1);
  });

  it('keeps a limit set by hand and the month\'s count when only the date changes', async () => {
    const user = await person();
    await give(user, { isSubscribed: true, subscriptionPlan: 'pro_monthly', subscriptionExpiresAt: inDays(30) });
    await User.updateOne({ _id: user._id }, { activeListingsLimit: 99, 'subscription.listingsLimit': 99, 'subscription.listingsCreatedThisMonth': 4 });
    await give(user, { subscriptionPlan: 'pro_monthly', subscriptionExpiresAt: inDays(90) });
    expect((await seen(user)).me.subscription).toMatchObject({ listingsLimit: 99, listingsCreatedThisMonth: 4 });
  });

  it('is not taken away again because the record once came from an agency they left', async () => {
    const user = await person();
    const left = await Subscription.create({
      userId: user._id, store: 'agency_coupon', productId: 'agency_agent_yearly', purchaseToken: 'invite_x', startDate: inDays(-60), expirationDate: inDays(-1),
      status: 'canceled', price: 0, currency: 'EUR',
    });
    await User.updateOne({ _id: user._id }, { activeSubscriptionId: left._id });
    await give(user, { isSubscribed: true, subscriptionPlan: 'pro_yearly', subscriptionExpiresAt: inDays(30) });
    expect((await seen(user)).subscription).toMatchObject({ productId: 'pro_yearly', status: 'active', givenByStaff: true });
    expect((await seen(user)).me.subscription.tier).toBe('pro');
  });

  it('is really gone once its last day is over', async () => {
    const user = await person();
    await give(user, { isSubscribed: true, subscriptionPlan: 'seller_enterprise_yearly', subscriptionExpiresAt: inDays(30) });
    await Subscription.updateMany({ userId: user._id }, { expirationDate: inDays(-1) });
    await subscriptionPaymentService.updateExpiredSubscriptions();
    const { me, subscription } = await seen(user);
    expect(me.subscription).toMatchObject({ tier: 'free', listingsLimit: 3 });
    expect(subscription).toBeNull();
  });

  it('is really gone when staff end it', async () => {
    const user = await person();
    await give(user, { isSubscribed: true, subscriptionPlan: 'pro_yearly', subscriptionExpiresAt: inDays(30) });
    expect((await give(user, { isSubscribed: false })).status).toBe(200);
    const { me, subscription } = await seen(user);
    expect(me).toMatchObject({ isSubscribed: false, subscriptionStatus: 'canceled' });
    expect(me.subscription).toMatchObject({ tier: 'free', listingsLimit: 3 });
    expect(subscription).toBeNull();
  });
});

describe('an agency and its owner', () => {
  const ownerWithAgency = async () => {
    const owner = await person();
    const agency = await Agency.create({
      ownerId: owner._id, name: 'Given Agency', email: 'given@example.com', phone: '+38344123456', agents: [owner._id],
      subscription: { status: 'expired', expiresAt: inDays(-3) },
    } as never);
    return { owner, agency };
  };

  it('Enterprise given to the owner also runs the agency', async () => {
    const { owner, agency } = await ownerWithAgency();
    const expiresAt = inDays(200);
    await give(owner, { isSubscribed: true, subscriptionPlan: 'seller_enterprise_yearly', subscriptionExpiresAt: expiresAt });
    expect((await Agency.findById(agency._id))!.subscription).toMatchObject({ status: 'active', expiresAt });
    expect((await seen(owner)).me.subscription.tier).toBe('agency_owner');
  });

  it('activating the agency shows the plan on the owner\'s own page', async () => {
    const { owner, agency } = await ownerWithAgency();
    const answer = await call(activateAgencySubscription as Handler, { user: { _id: owner._id }, params: { agencyId: String(agency._id), id: String(agency._id) }, body: { durationDays: 100 } });
    expect(answer.status).toBe(200);
    const { me, subscription } = await seen(owner);
    expect(me.subscription.tier).toBe('agency_owner');
    expect(subscription).toMatchObject({ productId: 'agency_yearly', status: 'active' });
  });

  it('says where the plan comes from instead of ending it for a moment', async () => {
    const { owner } = await ownerWithAgency();
    await give(owner, { isSubscribed: true, subscriptionPlan: 'agency_yearly', subscriptionExpiresAt: inDays(30) });
    const refused = await give(owner, { isSubscribed: false });
    expect(refused.status).toBe(409);
    expect(refused.body.message).toContain('Given Agency');
  });
});

describe('what is refused', () => {
  it.each([
    ['a plan that does not exist', { subscriptionPlan: 'no_such_plan', subscriptionExpiresAt: inDays(5) }, 404],
    ['a plan that was taken off sale', { subscriptionPlan: 'retired_yearly', subscriptionExpiresAt: inDays(5) }, 404],
    ['something that is not a plan', { subscriptionPlan: 'highlight_7days', subscriptionExpiresAt: inDays(5) }, 404],
    ['a member plan for somebody without an agency', { subscriptionPlan: 'agency_agent_yearly', subscriptionExpiresAt: inDays(5) }, 400],
    ['no plan', { subscriptionExpiresAt: inDays(5) }, 400],
    ['no date', { subscriptionPlan: 'pro_monthly' }, 400],
    ['a date that is not one', { subscriptionPlan: 'pro_monthly', subscriptionExpiresAt: 'soon' }, 400],
    ['a date that has passed', { subscriptionPlan: 'pro_monthly', subscriptionExpiresAt: inDays(-1) }, 400],
  ])('%s, and nothing changes', async (_name, body, status) => {
    const user = await person();
    const answer = await give(user, { isSubscribed: true, ...body });
    expect(answer.status).toBe(status);
    expect(answer.body.message).toEqual(expect.any(String));
    expect((await User.findById(user._id))!.isSubscribed).toBeFalsy();
    expect(await Subscription.countDocuments({ userId: user._id })).toBe(0);
  });
});

describe('the rules', () => {
  it('names what is wrong with the dates', () => {
    const now = new Date('2026-06-15T12:00:00Z');
    const on = (text: string) => new Date(`${text}T12:00:00Z`);
    expect(datesProblem(on('2026-06-15'), on('2027-06-15'), now)).toBeNull();
    expect(datesProblem(on('2026-07-01'), on('2027-06-15'), now)).toBe('STARTS_IN_FUTURE');
    expect(datesProblem(on('2026-01-01'), on('2026-06-14'), now)).toBe('ALREADY_ENDED');
    expect(datesProblem(on('2026-06-15'), on('2040-01-01'), now)).toBe('TOO_LONG');
  });

  it('gives a member plan only to a member, and a buyer never less than free', () => {
    const nobody = { isMember: false, isOwner: false };
    expect(planAccess('agency_agent_yearly', null, nobody).tier).toBe('free');
    expect(planAccess('agency_agent_yearly', null, { isMember: true, isOwner: false }).tier).toBe('agency_agent');
    expect(planAccess('buyer_monthly', { listingsLimit: 0 }, nobody)).toMatchObject({ tier: 'buyer', listingsLimit: 3 });
    expect(planAccess('anything', null, nobody).tier).toBe('free');
  });
});
