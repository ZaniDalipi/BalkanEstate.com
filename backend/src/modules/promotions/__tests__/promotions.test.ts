import { Types } from 'mongoose';
import request from 'supertest';
import { appWith, makeAgency, signInAs, type Person } from '../../../__tests__/security/helpers';
import { makeListing } from '../../../__tests__/developments/helpers/explorerHarness';
import Agency from '../../../models/Agency';
import AgencyFeaturedSubscription from '../../../models/AgencyFeaturedSubscription';
import DiscountCode from '../../../models/DiscountCode';
import Promotion from '../../../models/Promotion';
import PromotionCoupon from '../../../models/PromotionCoupon';
import featuredRoutes from '../../../routes/agencyFeaturedSubscriptionRoutes';
import couponRoutes from '../../../routes/couponRoutes';
import discountCodeRoutes from '../../../routes/discountCodeRoutes';
import promotionRoutes from '../../../routes/promotionRoutes';
import { endFeaturedPeriods, withCoupon } from '..';
import { claimCoupon, releaseCoupon } from '../infrastructure/couponClaims';

const app = appWith('/coupons', couponRoutes);
app.use('/codes', discountCodeRoutes);
app.use('/promotions', promotionRoutes);
app.use('/', featuredRoutes);

const DAY = 86_400_000;
const soon = (days: number) => new Date(Date.now() + days * DAY);
const makeCoupon = (over: Record<string, unknown> = {}) => PromotionCoupon.create({
  code: 'PROMO', discountType: 'percentage', discountValue: 100, validFrom: soon(-1), validUntil: soon(1), maxTotalUses: 1, maxUsesPerUser: 1, ...over,
});
const claim = (couponId: unknown, userId: unknown) => claimCoupon(couponId as never, { userId: userId as never, useId: new Types.ObjectId(), discount: 1 });

describe('using a coupon', () => {
  it('gives the last use to one of many at the same moment', async () => {
    const coupon = await makeCoupon();
    const answers = await Promise.all([...Array(8)].map(() => claim(coupon._id, new Types.ObjectId())));
    expect(answers.filter(Boolean)).toHaveLength(1);
    expect(await PromotionCoupon.findById(coupon._id)).toMatchObject({ currentTotalUses: 1 });
  });

  it('counts per person and gives a use back when the work fails', async () => {
    const coupon = await makeCoupon({ maxTotalUses: undefined, maxUsesPerUser: 2 });
    const person = new Types.ObjectId();
    expect((await Promise.all([1, 2, 3, 4].map(() => claim(coupon._id, person)))).filter(Boolean)).toHaveLength(2);

    const other = String(new Types.ObjectId());
    const spend = { coupon, discount: 5, userId: other, useId: new Types.ObjectId() };
    await expect(withCoupon(spend, async () => { throw new Error('no luck'); })).rejects.toThrow('no luck');
    expect((await PromotionCoupon.findById(coupon._id))!.currentTotalUses).toBe(2);
    await releaseCoupon(coupon._id as never, spend.useId, new Date()); // nothing left to give back
    expect((await PromotionCoupon.findById(coupon._id))!.currentTotalUses).toBe(2);
  });

  it.each([['over', { validUntil: soon(-0.5) }], ['not started', { validFrom: soon(0.5) }], ['disabled', { status: 'disabled' }]])('refuses one that is %s', async (_what, over) => {
    expect(await claim((await makeCoupon(over))._id, new Types.ObjectId())).toBeNull();
  });

  it('keeps the coupon of a subscriber for that subscriber', async () => {
    const [owner, stranger] = [await signInAs(), await signInAs()];
    await makeCoupon({ generatedForUserId: owner.id });
    const validate = (who: Person) => request(app).post('/coupons/validate').set(who.auth).send({ code: 'PROMO', tier: 'featured', duration: 7, price: 10 });
    expect((await validate(stranger)).status).toBe(404);
    expect((await validate(owner)).status).toBe(200);
  });
});

describe('promoting a listing', () => {
  const order = (listing: { _id: unknown }, over = {}) => ({ propertyId: String(listing._id), promotionTier: 'featured', duration: 7, ...over });

  it('is free only with a coupon for the whole price, once', async () => {
    const seller = await signInAs({ role: 'private_seller' });
    const listing = await makeListing(seller.id as never);
    expect((await request(app).post('/promotions').set(seller.auth).send(order(listing))).status).toBe(402);
    await makeCoupon({ code: 'HALF', discountValue: 50 });
    expect((await request(app).post('/promotions').set(seller.auth).send(order(listing, { couponCode: 'HALF' }))).status).toBe(402);
    expect((await PromotionCoupon.findOne({ code: 'HALF' }))!.currentTotalUses).toBe(0);

    await makeCoupon();
    expect((await request(app).post('/promotions').set(seller.auth).send(order(listing, { couponCode: 'PROMO', price: 0 }))).status).toBe(201);
    expect(await Promotion.countDocuments()).toBe(1);
    const second = await makeListing(seller.id as never);
    expect((await request(app).post('/promotions').set(seller.auth).send(order(second, { couponCode: 'PROMO' }))).status).toBe(400);
  });

  it('is refused for the listing of somebody else', async () => {
    const [seller, other] = [await signInAs(), await signInAs()];
    const listing = await makeListing(seller.id as never);
    await makeCoupon();
    expect((await request(app).post('/promotions').set(other.auth).send(order(listing, { couponCode: 'PROMO' }))).status).toBeGreaterThanOrEqual(403);
    expect(await Promotion.countDocuments()).toBe(0);
  });
});

describe('how long a promotion lasts', () => {
  const setUp = async (leftDays?: number, duration = 30) => {
    const seller = await signInAs({ role: 'private_seller' });
    const listing = await makeListing(seller.id as never);
    await makeCoupon({ code: 'FREE', maxTotalUses: 50, maxUsesPerUser: 50 });
    const promotion = leftDays === undefined ? null : await Promotion.create({
      userId: seller.id, propertyId: listing._id, startDate: soon(leftDays - duration), endDate: soon(leftDays), isActive: true,
      promotionType: 'featured', promotionTier: 'featured', duration, price: 0, currency: 'EUR', paymentStatus: 'paid',
    });
    const extend = (days: number) => request(app).post(`/promotions/${String(promotion?._id)}/extend`).set(seller.auth).send({ duration: days, couponCode: 'FREE' });
    return { seller, listing, extend, id: promotion?._id };
  };
  const daysLeft = async (id: unknown) => ((await Promotion.findById(id))!.endDate.getTime() - Date.now()) / DAY;

  it.each([60, 90])('refuses %i days, also with a coupon', async (duration) => {
    const { seller, listing } = await setUp();
    for (const path of ['/promotions', '/promotions/checkout']) {
      const answer = await request(app).post(path).set(seller.auth).send({ propertyId: String(listing._id), promotionTier: 'featured', duration, couponCode: 'FREE' });
      expect(answer.status).toBe(400);
      expect(answer.body).toMatchObject({ code: 'INVALID_DURATION', message: 'A promotion can last 7, 15, 30 days.' });
    }
    expect(await Promotion.countDocuments()).toBe(0);
  });

  it('extends to 30 days from today at most, and says how many days are possible', async () => {
    const { extend, id } = await setUp(20);
    const refused = await extend(30);
    expect(refused.status).toBe(400);
    expect(refused.body).toMatchObject({ code: 'TOO_LONG', possible: 10, choices: [7] });
    expect(refused.body.message).toContain('10 more days');
    expect(await PromotionCoupon.findOne({ code: 'FREE' })).toMatchObject({ currentTotalUses: 0 });
    expect((await extend(7)).status).toBe(200);
    expect(await daysLeft(id)).toBeCloseTo(27, 1);
  });

  it('lets one that already runs longer finish, without extending it', async () => {
    const { extend, id } = await setUp(80, 90);
    expect((await extend(7)).body).toMatchObject({ code: 'TOO_LONG', possible: 0, choices: [] });
    expect(await daysLeft(id)).toBeCloseTo(80, 1);
  });

  it('says why a coupon for 90 days no longer works', async () => {
    const { seller } = await setUp();
    await makeCoupon({ code: 'LONG', applicableDurations: [90] });
    const answer = await request(app).post('/coupons/validate').set(seller.auth).send({ code: 'LONG', tier: 'featured', duration: 30, price: 10 });
    expect(answer.status).toBe(400);
    expect(answer.body.message).toMatch(/30 days at most/);
  });
});

describe('featuring an agency', () => {
  const start = (who: Person, agencyId: unknown, body = {}) => request(app).post(`/agencies/${String(agencyId)}/featured-subscription`).set(who.auth).send({ interval: '28days', startTrial: true, ...body });

  it('has one free trial, also for an agency that is made again', async () => {
    const owner = await signInAs({ role: 'agent' });
    const agency = await makeAgency(owner);
    expect((await start(owner, agency._id)).status).toBe(201);
    expect((await Agency.findById(agency._id))!.isFeatured).toBe(true);

    await AgencyFeaturedSubscription.updateOne({}, { currentPeriodEnd: soon(-1) });
    expect(await endFeaturedPeriods()).toBe(1);
    expect((await Agency.findById(agency._id))!.isFeatured).toBe(false);
    expect((await start(owner, agency._id)).body.code).toBe('TRIAL_USED');

    await Agency.deleteOne({ _id: agency._id });
    const again = await makeAgency(owner);
    expect((await start(owner, again._id)).body.code).toBe('TRIAL_USED');
  });

  it.each(['90days', 'monthly', 'yearly'])('is not sold for %s', async (interval) => {
    const owner = await signInAs({ role: 'agent' });
    expect((await start(owner, (await makeAgency(owner))._id, { interval })).status).toBe(400);
    expect(await AgencyFeaturedSubscription.countDocuments()).toBe(0);
  });

  it('waits for a payment otherwise, which only an administrator confirms', async () => {
    const [owner, stranger] = [await signInAs({ role: 'agent' }), await signInAs()];
    const agency = await makeAgency(owner);
    expect((await start(stranger, agency._id)).status).toBe(403);
    await start(owner, agency._id, { startTrial: false });
    expect(await AgencyFeaturedSubscription.findOne()).toMatchObject({ status: 'pending_payment' });
    expect((await Agency.findById(agency._id))!.isFeatured).toBe(false);
    expect((await request(app).post(`/agencies/${String(agency._id)}/featured-subscription/confirm-payment`).set(owner.auth).send({})).status).toBe(403);
  });
});

describe('discount codes', () => {
  it('are made by administrators only, within bounds, and used only at checkout', async () => {
    const [admin, person] = [await signInAs({ role: 'super_admin' }), await signInAs()];
    const body = { code: 'SUMMER', discountType: 'percentage', discountValue: 20, validUntil: soon(10).toISOString() };
    expect((await request(app).post('/codes').set(person.auth).send(body)).status).toBe(403);
    expect((await request(app).post('/codes').set(admin.auth).send({ ...body, discountValue: 120 })).status).toBe(400);
    expect((await request(app).post('/codes').set(admin.auth).send(body)).status).toBe(201);
    const redeem = await request(app).post('/codes/redeem').set(person.auth).send({ code: 'SUMMER' });
    expect(redeem.status).toBe(410);
    expect((await DiscountCode.findOne({ code: 'SUMMER' }))!.usedCount).toBe(0);
  });
});
