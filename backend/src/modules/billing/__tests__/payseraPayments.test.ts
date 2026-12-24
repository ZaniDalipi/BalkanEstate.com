/**
 * A Paysera payment, from the signed callback to the plan the user gets. Runs
 * against a replica set because a payment is one database transaction, and calls
 * nobody: Paysera's callback is signed here with a test password.
 */
process.env.SKIP_TEST_DB = 'true';
process.env.PAYSERA_PROJECT_ID = 'test-project';
process.env.PAYSERA_SIGN_PASSWORD = 'test-sign-password';

import express from 'express';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import request from 'supertest';
import { createMockUser } from '../../../__tests__/setup';
import { User } from '../../users/models';
import { payseraService } from '../infrastructure/payseraService';
import { PaymentRecord, Product, Subscription } from '../models';
import { PRODUCTS } from '../index';
import paymentRoutes from '../presentation/paymentRoutes';

jest.mock('../../notifications', () => ({
  ...jest.requireActual('../../notifications'),
  sendSubscriptionInvoice: jest.fn(async () => undefined),
  sendProSubscriptionWelcomeEmail: jest.fn(async () => undefined),
  sendMonthlyCouponEmail: jest.fn(async () => undefined),
}));

const app = express().use('/api/payments', paymentRoutes);
let replicaSet: MongoMemoryReplSet;

beforeAll(async () => {
  replicaSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replicaSet.getUri());
  // Collections cannot be created inside a transaction while their indexes build.
  await Promise.all(mongoose.modelNames().map(name => mongoose.model(name).init()));
}, 60_000);
afterEach(async () => {
  await Promise.all(Object.values(mongoose.connection.collections).map(c => c.deleteMany({})));
});
afterAll(async () => {
  await mongoose.disconnect();
  await replicaSet.stop();
});

/** What Paysera sends back: our own signed order, plus the result. */
const callbackFor = async (userId: string, productId: string, orderId: string, result: Record<string, string> = {}) => {
  const { paymentUrl } = await payseraService.createPayment({
    orderId, userId, productId, planName: 'Pro', planInterval: 'monthly', amount: 2500, currency: 'EUR',
    country: 'RS', email: 'buyer@example.com', description: 'Pro plan',
  } as Parameters<typeof payseraService.createPayment>[0]);
  const sent = new URL(paymentUrl!).searchParams.get('data')!;
  const params = new URLSearchParams(Buffer.from(sent, 'base64url').toString());
  Object.entries({ status: '1', payamount: '2500', paycurrency: 'EUR', requestid: `req-${orderId}`, ...result }).forEach(([k, v]) => params.set(k, v));
  const data = Buffer.from(params.toString()).toString('base64url');
  const sign = (payseraService as unknown as { generateSignature(d: string): string }).generateSignature(data);
  return { data, ss1: sign };
};
const deliver = (query: { data: string; ss1: string }) => request(app).post('/api/payments/paysera/webhook').query(query);

const setUp = async () => {
  await Product.create(PRODUCTS.find(p => p.productId === 'seller_pro_monthly')!);
  const user = await User.create(createMockUser({ email: 'buyer@example.com' }));
  return String(user._id);
};
const totals = async () => [await Subscription.countDocuments(), await PaymentRecord.countDocuments()];

describe('Paysera payments', () => {
  it('gives the plan once, however often the same payment is reported', async () => {
    const userId = await setUp();
    const callback = await callbackFor(userId, 'seller_pro_monthly', 'order-1');

    const first = await deliver(callback);
    expect([first.status, first.text]).toEqual([200, 'OK']);
    expect(await totals()).toEqual([1, 1]);
    const user = (await User.findById(userId).lean())!;
    expect(user).toMatchObject({ isSubscribed: true, subscriptionPlan: 'seller_pro_monthly', subscriptionStatus: 'active', totalPaid: 25 });
    expect(user.subscription).toMatchObject({ tier: 'pro', status: 'active', listingsCreatedThisMonth: 0 });

    const again = await deliver(callback);
    expect([again.status, again.text]).toEqual([200, 'OK']);
    expect(await totals()).toEqual([1, 1]);
    expect((await User.findById(userId).lean())!.totalPaid).toBe(25);
  });

  it('gives the plan once when two reports arrive together', async () => {
    const userId = await setUp();
    const callback = await callbackFor(userId, 'seller_pro_monthly', 'order-2');
    await Promise.all([deliver(callback), deliver(callback)]);
    expect(await totals()).toEqual([1, 1]);
    expect((await User.findById(userId).lean())!.totalPaid).toBe(25);
  });

  it('refuses a changed or unsigned report', async () => {
    const userId = await setUp();
    const { data, ss1 } = await callbackFor(userId, 'seller_pro_monthly', 'order-3');
    const changed = Buffer.from(Buffer.from(data, 'base64url').toString().replace('order-3', 'order-4')).toString('base64url');
    expect((await deliver({ data: changed, ss1 })).status).toBe(400);
    expect((await deliver({ data, ss1: '0'.repeat(32) })).status).toBe(400);
    expect((await request(app).post('/api/payments/paysera/webhook')).status).toBe(400);
    expect(await totals()).toEqual([0, 0]);
  });

  it.each([['not executed', '0'], ['accepted but not paid yet', '2']])('gives nothing for a payment that is %s', async (_name, status) => {
    const userId = await setUp();
    expect((await deliver(await callbackFor(userId, 'seller_pro_monthly', 'order-5', { status }))).status).toBe(200);
    expect(await totals()).toEqual([0, 0]);
    expect((await User.findById(userId).lean())!.isSubscribed).toBe(false);
  });
});
