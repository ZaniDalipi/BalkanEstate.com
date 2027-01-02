import { useReplicaSet } from '../../../__tests__/helpers/replicaSet';
import express from 'express';
import request from 'supertest';
import { signInAs, type Person } from '../../../__tests__/security/helpers';
import { protect } from '../../../middleware/auth';
import Notification from '../../../models/Notification';
import Product from '../../../models/Product';
import PromotionCoupon from '../../../models/PromotionCoupon';
import SavedSearch from '../../../models/SavedSearch';
import Subscription from '../../../models/Subscription';
import User from '../../../models/User';
import { requirePermission } from '../../../shared/authorization';
import { getNextMonthStart, withMonthlyQuota } from '../../../utils/monthlyQuota';
import { resolvePlanLimit } from '../../../utils/planLimits';
import { listingAllowanceOf } from '../../billing';
import { saveSearch } from '../../savedSearches/application/saveSearch';
import { limitRequestAdminRouter, myUsageRouter } from '../index';
import ExtraUses from '../infrastructure/models/ExtraUses';
import LimitRequest from '../infrastructure/models/LimitRequest';

useReplicaSet();

const app = express();
app.use(express.json());
app.use('/my-usage', myUsageRouter);
app.use('/admin', protect, requirePermission('billing.manage'), limitRequestAdminRouter);

const DAY = 86_400_000;
let admin: Person;
let free: Person;

interface Line { name: string; allowed: number; used: number; left: number; renewsAt: string | null; proHelps: boolean; mayAsk: boolean; askedAt: string | null }
const idOf = ({ id }: Person) => id;
const lineFor = async (name: string, who = free): Promise<Line> =>
  (await request(app).get('/my-usage').set(who.auth)).body.data.find((line: Line) => line.name === name);
const ask = (body: object, who = free) => request(app).post('/my-usage/requests').set(who.auth).send(body);
const desk = (path = '') => request(app).get(`/admin/limit-requests${path}`).set(admin.auth);
const answer = (id: string, step: 'grant' | 'decline', body: object = {}, who = admin) => request(app).post(`/admin/limit-requests/${id}/${step}`).set(who.auth).send(body);
const openId = async (name: string): Promise<string> => String((await LimitRequest.findOne({ name, status: 'open' }))?._id);
const grant = async (name: string, body: object) => { await ask({ name }); return answer(await openId(name), 'grant', body); };

beforeEach(async () => {
  await Product.create([
    { productId: 'free_tier', name: 'Free', type: 'subscription', tier: 'free', price: 0, currency: 'EUR', isActive: true, listingsLimit: 3, savedSearchesLimit: 2, aiInsightsLimit: 4, aiMessagesLimit: 3, imageDescriptionLimit: 90, roomStyleLimit: 3 },
    { productId: 'pro_monthly', name: 'Pro Monthly', type: 'subscription', tier: 'pro', price: 25, currency: 'EUR', billingPeriod: 'monthly', isActive: true, listingsLimit: 30, savedSearchesLimit: 50, aiInsightsLimit: 30, aiMessagesLimit: -1, promotionCoupons: 3, highlightedCoupons: 2, premiumCoupons: 1, featuredCoupons: 0 },
  ]);
  admin = await signInAs({ role: 'admin' });
  free = await signInAs({ role: 'private_seller' });
});

const givePro = async (who: Person) => {
  const until = new Date(Date.now() + 20 * DAY);
  await User.updateOne({ _id: idOf(who) }, { isSubscribed: true, subscriptionPlan: 'pro_monthly', subscriptionExpiresAt: until });
  await Subscription.create({ userId: idOf(who), productId: 'pro_monthly', store: 'web', status: 'active', startDate: new Date(), expirationDate: until, renewalDate: until, price: 25, currency: 'EUR' });
};

describe('what somebody used', () => {
  it('answers every limit with the numbers of the plan in the database', async () => {
    await User.updateOne({ _id: idOf(free) }, { neighborhoodInsights: { monthlyCount: 4, monthResetDate: getNextMonthStart() } });
    await SavedSearch.create({ userId: String(idOf(free)), name: 'Skopje', filters: {} });
    expect(await lineFor('ai_insights')).toMatchObject({ allowed: 4, used: 4, left: 0, renewsAt: getNextMonthStart().toISOString(), proHelps: true, mayAsk: true, askedAt: null });
    expect(await lineFor('saved_searches')).toMatchObject({ allowed: 2, used: 1, left: 1, renewsAt: null });
    expect(await lineFor('listings')).toMatchObject({ allowed: 3, used: 0 });
    expect(await lineFor('promotion_coupons')).toMatchObject({ allowed: 0, used: 0, proHelps: true });
    expect(await lineFor('agency_listings')).toBeUndefined();

    await Product.updateOne({ productId: 'free_tier' }, { aiInsightsLimit: 9 });
    expect(await lineFor('ai_insights')).toMatchObject({ allowed: 9, left: 5 });
  });

  it('says where a plan has no limit, and nobody can ask for more there', async () => {
    await givePro(free);
    expect(await lineFor('ai_messages')).toMatchObject({ allowed: -1, left: -1, mayAsk: false, proHelps: false });
    expect(await lineFor('promotion_coupons')).toMatchObject({ allowed: 3, used: 0, proHelps: false });
    const refused = await ask({ name: 'ai_messages' });
    expect([refused.status, refused.body.code]).toEqual([400, 'ALREADY_UNLIMITED']);
  });

  it('is only for people who are signed in', async () => {
    expect((await request(app).get('/my-usage')).status).toBe(401);
    expect((await request(app).post('/my-usage/requests').send({ name: 'listings' })).status).toBe(401);
  });
});

describe('asking for more', () => {
  it('keeps one request for each limit, also when it is sent several times at once', async () => {
    const sent = await Promise.all([1, 2, 3, 4].map(() => ask({ name: 'ai_insights', wanted: 10 })));
    expect(sent.map(({ status }) => status)).toEqual([201, 201, 201, 201]);
    await ask({ name: 'ai_insights', wanted: 20, message: 'For my clients' });
    const { body } = await desk('?status=open');
    expect(body.total).toBe(1);
    expect(body.items[0]).toMatchObject({ name: 'ai_insights', wanted: 20, message: 'For my clients', now: { allowed: 4, used: 0 }, person: { id: String(idOf(free)), plan: null } });
    expect((await lineFor('ai_insights')).askedAt).toBe(body.items[0].askedAt);
    expect((await lineFor('room_styles')).askedAt).toBeNull();
  });

  it.each([[{ name: 'everything' }], [{}], [{ name: 'listings', wanted: 0 }], [{ name: 'listings', wanted: 1.5 }], [{ name: 'listings', message: 'x'.repeat(1001) }], [{ name: { $ne: 1 } }]])('refuses %j', async (body) => {
    expect((await ask(body)).status).toBe(400);
    expect(await LimitRequest.countDocuments()).toBe(0);
  });

  it('refuses agency listings to somebody without an agency', async () => {
    expect((await ask({ name: 'agency_listings' })).status).toBe(403);
  });
});

describe('the answer of the team', () => {
  it('adds insights for this month only, which can then really be used', async () => {
    await User.updateOne({ _id: idOf(free) }, { neighborhoodInsights: { monthlyCount: 4, monthResetDate: getNextMonthStart() } });
    const use = async () => {
      const user = (await User.findById(idOf(free)))!;
      return (await withMonthlyQuota({ userId: String(user._id), field: 'neighborhoodInsights', limit: await resolvePlanLimit(user, 'AI_INSIGHTS') }, async () => 'report')).ok;
    };
    expect(await use()).toBe(false);
    const { status, body } = await grant('ai_insights', { amount: 2 });
    expect([status, body.request.status, body.request.granted]).toEqual([200, 'granted', 2]);
    expect(await lineFor('ai_insights')).toMatchObject({ allowed: 6, used: 4, left: 2, proHelps: true, askedAt: null });
    expect([await use(), await use(), await use()]).toEqual([true, true, false]);
    expect((await Notification.findOne({ userId: idOf(free), type: 'listing_limit_increased' }))?.message).toContain('We added 2 neighborhood insights');

    await ExtraUses.updateMany({}, { until: new Date(Date.now() - 1) });
    expect((await lineFor('ai_insights')).allowed).toBe(4);
  });

  it('adds saved searches and listings that stay', async () => {
    await grant('saved_searches', { amount: 1 });
    const user = (await User.findById(idOf(free)))!;
    for (const name of ['a', 'b', 'c']) await saveSearch(user, { name, filters: {} } as never);
    await expect(saveSearch(user, { name: 'd', filters: {} } as never)).rejects.toMatchObject({ code: 'SAVED_SEARCH_LIMIT_REACHED' });
    await grant('listings', { amount: 2 });
    expect((await listingAllowanceOf(user)).own).toMatchObject({ per: 'online', limit: 5 });
  });

  it('adds listings to the month that runs for a paid plan', async () => {
    await givePro(free);
    await grant('listings', { amount: 5 });
    expect(await lineFor('listings')).toMatchObject({ allowed: 35, left: 35 });
  });

  it('gives coupons on top of those of the plan, and sends the codes', async () => {
    await givePro(free);
    await grant('promotion_coupons', { amount: 2, tier: 'premium' });
    expect(await lineFor('promotion_coupons')).toMatchObject({ allowed: 5, used: 0 });
    const codes = await PromotionCoupon.find({ generatedForUserId: idOf(free), applicableTiers: 'premium' });
    expect(codes).toHaveLength(3);
    const told = await Notification.findOne({ userId: idOf(free), type: 'listing_limit_increased' });
    expect(codes.filter(({ code }) => told?.message.includes(code))).toHaveLength(2);
  });

  it('adds once when two people answer at the same moment', async () => {
    await ask({ name: 'room_styles' });
    const id = await openId('room_styles');
    const answers = await Promise.all([answer(id, 'grant', { amount: 5 }), answer(id, 'grant', { amount: 5 }), answer(id, 'decline')]);
    expect(answers.map(({ status }) => status).sort()).toEqual([200, 409, 409]);
    expect([3, 8]).toContain((await lineFor('room_styles')).allowed);
  });

  it('declines with a reason, and the person can ask again', async () => {
    await ask({ name: 'room_styles' });
    await answer(await openId('room_styles'), 'decline', { reason: 'Please get Pro.' });
    expect(await lineFor('room_styles')).toMatchObject({ allowed: 3, askedAt: null });
    expect((await Notification.findOne({ userId: idOf(free), type: 'system' }))?.message).toContain('Please get Pro.');
    expect((await ask({ name: 'room_styles' })).status).toBe(201);
    expect((await desk('?status=declined')).body.items[0]).toMatchObject({ reason: 'Please get Pro.', now: null });
  });

  it('opens the request again when nothing could be added', async () => {
    await ask({ name: 'room_styles' });
    const id = await openId('room_styles');
    await User.deleteOne({ _id: idOf(free) });
    expect((await answer(id, 'grant', { amount: 5 })).status).toBe(404);
    expect((await LimitRequest.findById(id))?.status).toBe('open');
  });

  it('is only for staff, with a real amount', async () => {
    await ask({ name: 'room_styles' });
    const id = await openId('room_styles');
    expect((await answer(id, 'grant', { amount: 5 }, free)).status).toBe(403);
    for (const amount of [0, -3, 1.5, 'many', undefined]) expect((await answer(id, 'grant', { amount })).status).toBe(400);
    expect((await answer('65b2f6f0c2a1b3d4e5f60718', 'grant', { amount: 5 })).status).toBe(404);
  });
});
