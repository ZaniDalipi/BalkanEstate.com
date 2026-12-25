import { useReplicaSet } from '../../../__tests__/helpers/replicaSet';
import { signedNotice } from './payseraTestAccount';
import express from 'express';
import request from 'supertest';
import { signInAs, type Person } from '../../../__tests__/security/helpers';
import DiscountCode from '../../../models/DiscountCode';
import PaymentRecord from '../../../models/PaymentRecord';
import Product from '../../../models/Product';
import Subscription from '../../../models/Subscription';
import User from '../../../models/User';
import { requirePermission } from '../../../shared/authorization';
import { protect } from '../../../middleware/auth';
import { expireUnpaidOrders } from '../application/expireOrders';
import { postRefund } from '../presentation/orderDeskController';
import PaymentOrder from '../infrastructure/models/PaymentOrder';
import { paymentRouter, payseraWebhookRouter } from '../presentation/routes';

jest.mock('../../../services/emailService', () => new Proxy({}, { get: () => jest.fn().mockResolvedValue(true) }));

useReplicaSet();

const app = express();
app.use(express.json(), express.urlencoded({ extended: true }));
app.use('/webhook', payseraWebhookRouter);
app.use('/payments', paymentRouter);
app.post('/orders/:orderId/refund', protect, requirePermission('billing.manage'), postRefund);

const DAY = 86_400_000;
const PLAN = 'seller_pro_monthly';
let buyer: Person;

const makeCode = (code: string, over: Record<string, unknown> = {}) => DiscountCode.create({
  code, discountType: 'percentage', discountValue: 50, validFrom: new Date(Date.now() - DAY), validUntil: new Date(Date.now() + DAY),
  usageLimit: 1, source: 'admin', createdBy: buyer.id, ...over,
});
const checkout = (body: Record<string, unknown>, who = buyer) => request(app).post('/payments/create-payment').set(who.auth).send(body);
const notify = (fields: Record<string, string | number>) => request(app).post('/webhook').type('form').send(signedNotice(fields));
const orderOf = (orderId: string) => PaymentOrder.findOne({ orderId }).lean();

beforeEach(async () => {
  await Product.create([
    { productId: PLAN, name: 'Seller Pro', type: 'subscription', tier: 'pro', price: 12.99, currency: 'EUR', billingPeriod: 'monthly', isActive: true, listingsLimit: 30 },
    { productId: 'residence_pass', name: 'Residence', type: 'consumable', tier: 'residence', price: 99, currency: 'EUR', isActive: true },
  ]);
  buyer = await signInAs({ role: 'private_seller', country: 'Albania' });
});

describe('the price comes from the server', () => {
  it('charges the price of the product, not one from the browser', async () => {
    const res = await checkout({ productId: PLAN });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ amount: 12.99, currency: 'EUR' });
    expect(await orderOf(res.body.orderId)).toMatchObject({ amountMinor: 1299, status: 'created', userId: expect.anything() });

    const cheap = await checkout({ productId: PLAN, amount: 0.01 });
    expect(cheap.status).toBe(409);
    expect(cheap.body.code).toBe('PRICE_CHANGED');
    expect(await PaymentOrder.countDocuments()).toBe(1);
  });

  it.each([[{ productId: 'made_up' }], [{ productId: 'residence_pass' }], [{ productId: { $ne: null } }], [{ productId: PLAN, amount: -1 }], [{ productId: PLAN, amount: '1e3' }]])(
    'refuses %j', async (body) => {
      const res = await checkout(body);
      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(res.status).toBeLessThan(500);
      expect(await PaymentOrder.countDocuments()).toBe(0);
    });

  it('needs an account', async () => expect((await request(app).post('/payments/create-payment').send({ productId: PLAN })).status).toBe(401));
});

describe('a payment starts a plan', () => {
  const paidOrder = async (code?: string): Promise<string> => (await checkout({ productId: PLAN, discountCode: code })).body.orderId;

  it('once, however often the message arrives', async () => {
    const orderid = await paidOrder();
    const answers = await Promise.all([1, 2, 3].map(() => notify({ orderid, payamount: 1299 })));
    // Messages at the same moment may be told to come again; what counts is what they leave behind.
    expect(answers.some((res) => res.status === 200)).toBe(true);
    expect((await notify({ orderid, payamount: 1299 })).text).toBe('OK');

    expect(await PaymentRecord.countDocuments({ status: 'completed' })).toBe(1);
    expect(await Subscription.countDocuments({ status: 'active' })).toBe(1);
    expect((await orderOf(orderid))?.status).toBe('fulfilled');
    const user = await User.findById(buyer.id);
    expect(user).toMatchObject({ isSubscribed: true, subscriptionPlan: PLAN });
    const days = (+user!.subscriptionExpiresAt! - Date.now()) / DAY;
    expect(days).toBeGreaterThan(27);
    expect(days).toBeLessThan(32);

    const verify = await request(app).get(`/payments/paysera/verify/${orderid}`).set(buyer.auth);
    expect(verify.body).toMatchObject({ success: true, paymentStatus: 'paid' });
  });

  it.each([['another amount', { payamount: 1 }, 'review'], ['another currency', { payamount: 1299, paycurrency: 'RSD' }, 'review'],
    ['another project', { payamount: 1299, projectid: '999' }, 'created'], ['a refusal', { payamount: 1299, status: 0 }, 'failed']])(
    'but not with %s', async (_what, fields, status) => {
      const orderid = await paidOrder();
      expect((await notify({ orderid, ...fields })).status).toBe(200);
      expect((await orderOf(orderid))?.status).toBe(status);
      expect(await Subscription.countDocuments()).toBe(0);
      expect((await User.findById(buyer.id))?.isSubscribed).toBeFalsy();
    });

  it('and not with a wrong signature', async () => {
    const orderid = await paidOrder();
    const res = await request(app).post('/webhook').type('form').send({ ...signedNotice({ orderid, payamount: 1299 }), ss1: '0'.repeat(32) });
    expect(res.status).toBe(400);
    expect((await orderOf(orderid))?.status).toBe('created');
  });

  it('keeps a payment without an order for a person to look at', async () => {
    await notify({ orderid: 'nobody-knows', payamount: 1299 });
    expect(await Subscription.countDocuments()).toBe(0);
    expect(await PaymentOrder.countDocuments({ status: { $in: ['fulfilled', 'paid'] } })).toBe(0);
  });

  it('shows an order only to its buyer', async () => {
    const orderid = await paidOrder();
    const other = await signInAs();
    expect((await request(app).get(`/payments/paysera/verify/${orderid}`).set(other.auth)).status).toBe(404);
    expect((await request(app).get(`/payments/paysera/verify/${orderid}`).set(buyer.auth)).body.paymentStatus).toBe('pending');
  });

  it('honours a payment that comes after the order ran out', async () => {
    const orderid = await paidOrder();
    expect(await expireUnpaidOrders(new Date(Date.now() + 2 * DAY))).toBe(1);
    expect((await orderOf(orderid))?.status).toBe('expired');
    await notify({ orderid, payamount: 1299 });
    expect((await orderOf(orderid))?.status).toBe('fulfilled');
  });

  it('is taken back by a refund, which only an administrator records', async () => {
    const orderid = await paidOrder();
    await notify({ orderid, payamount: 1299 });
    const refund = (who: Person) => request(app).post(`/orders/${orderid}/refund`).set(who.auth).send({ reason: 'asked by customer' });
    expect((await refund(buyer)).status).toBe(403);
    const admin = await signInAs({ role: 'super_admin' });
    expect((await refund(admin)).status).toBe(200);
    expect((await refund(admin)).status).toBe(409);
    expect(await User.findById(buyer.id)).toMatchObject({ isSubscribed: false });
    expect(await PaymentRecord.countDocuments({ status: 'refunded' })).toBe(1);
  });
});

describe('discount codes', () => {
  it('are held by a checkout and come back when it runs out', async () => {
    await makeCode('HALF');
    const first = await checkout({ productId: PLAN, discountCode: 'half' });
    expect(first.body.amount).toBe(6.49);
    const other = await signInAs();
    expect((await checkout({ productId: PLAN, discountCode: 'HALF' }, other)).status).toBe(400);
    await expireUnpaidOrders(new Date(Date.now() + 2 * DAY));
    expect(await DiscountCode.findOne({ code: 'HALF' })).toMatchObject({ usedCount: 0, usedBy: [] });
    expect((await checkout({ productId: PLAN, discountCode: 'HALF' }, other)).status).toBe(200);
  });

  it('give the last use to one of many who ask at the same moment', async () => {
    await makeCode('FREE100', { discountValue: 100 });
    const people = await Promise.all([1, 2, 3, 4, 5].map(() => signInAs()));
    const answers = await Promise.all(people.map((who) => request(app).post('/payments/apply-free-subscription').set(who.auth).send({ productId: PLAN, discountCode: 'FREE100' })));
    expect(answers.filter((res) => res.status === 200)).toHaveLength(1);
    expect(await Subscription.countDocuments()).toBe(1);
    expect((await DiscountCode.findOne({ code: 'FREE100' }))?.usedCount).toBe(1);
  });

  it('give one account one use, also in many requests at once', async () => {
    await makeCode('MANY', { discountValue: 100, usageLimit: 50 });
    const answers = await Promise.all([1, 2, 3, 4].map(() => request(app).post('/payments/apply-free-subscription').set(buyer.auth).send({ productId: PLAN, discountCode: 'MANY' })));
    expect(answers.filter((res) => res.status === 200)).toHaveLength(1);
    expect((await DiscountCode.findOne({ code: 'MANY' }))?.usedCount).toBe(1);
  });

  it('start a free plan only when they cover the whole price', async () => {
    await makeCode('HALF');
    const res = await request(app).post('/payments/apply-free-subscription').set(buyer.auth).send({ productId: PLAN, discountCode: 'HALF' });
    expect(res.status).toBe(402);
    expect(await DiscountCode.findOne({ code: 'HALF' })).toMatchObject({ usedCount: 0 });
  });

  it('refuses codes that are over, not started, for another plan or another person', async () => {
    const someone = await signInAs();
    await Promise.all([
      makeCode('OVER', { validUntil: new Date(Date.now() - 1000) }), makeCode('EARLY', { validFrom: new Date(Date.now() + DAY / 2) }),
      makeCode('OTHERPLAN', { applicablePlans: ['buyer_monthly'] }), makeCode('GAME', { source: 'gamification', createdBy: someone.id }),
    ]);
    const answers: Record<string, number> = {};
    for (const discountCode of ['OVER', 'EARLY', 'OTHERPLAN', 'GAME']) answers[discountCode] = (await checkout({ productId: PLAN, discountCode })).status;
    expect(answers).toEqual({ OVER: 400, EARLY: 400, OTHERPLAN: 400, GAME: 400 });
  });

  it('makes somebody who guesses wait', async () => {
    let last = 0;
    for (let i = 0; i < 32 && last !== 429; i += 1) last = (await checkout({ productId: PLAN, discountCode: `GUESS${i}` })).status;
    expect(last).toBe(429);
  });
});

describe('taking a cancellation back', () => {
  it('works in the paid time and never adds time', async () => {
    const { orderId: orderid } = (await checkout({ productId: PLAN })).body;
    await notify({ orderid, payamount: 1299 });
    const before = (await Subscription.findOne())!.expirationDate;
    expect((await request(app).post('/payments/cancel-subscription').set(buyer.auth)).status).toBe(200);
    expect((await request(app).post('/payments/reactivate-subscription').set(buyer.auth).send({ productId: PLAN })).status).toBe(200);
    expect((await Subscription.findOne())!.expirationDate).toEqual(before);

    await Subscription.updateOne({}, { status: 'pending_cancellation', expirationDate: new Date(Date.now() - DAY) });
    const res = await request(app).post('/payments/reactivate-subscription').set(buyer.auth).send({ productId: PLAN });
    expect(res.status).toBe(402);
  });
});
