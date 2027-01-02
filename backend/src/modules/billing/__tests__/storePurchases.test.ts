import { useReplicaSet } from '../../../__tests__/helpers/replicaSet';
import request from 'supertest';
import { appWith, signInAs, type Person } from '../../../__tests__/security/helpers';
import { PaymentRecord } from '../models';
import { Product } from '../models';
import type { IProduct } from '../infrastructure/models/Product';
import { Subscription } from '../models';
import { User } from '../../users/models';
import subscriptionRoutes from '../presentation/subscriptionRoutes';
import webhookRoutes from '../presentation/webhookRoutes';
import { linkPurchase, syncPurchase } from '../application/storePurchases';
import type { StorePurchase } from '../domain/storePurchase';
import * as lookup from '../infrastructure/storeLookup';

jest.mock('../../notifications/infrastructure/emailService', () => new Proxy({}, { get: () => jest.fn().mockResolvedValue(true) }));
jest.mock('../infrastructure/storeLookup');
const askGoogle = jest.mocked(lookup.askGoogle);

useReplicaSet();

const app = appWith('/subscriptions', subscriptionRoutes);
app.use('/webhooks', webhookRoutes);
const DAY = 86_400_000;
const purchase = (over: Partial<StorePurchase> = {}): StorePurchase => ({
  store: 'google', key: 'token-1', paymentId: 'GPA.1', storeProductId: 'sku', state: 'active', startsAt: new Date(), expiresAt: new Date(Date.now() + 30 * DAY),
  autoRenewing: true, price: 12.99, currency: 'EUR', ...over,
});
let product: IProduct;
let person: Person;

beforeEach(async () => {
  askGoogle.mockReset();
  product = await Product.create({
    productId: 'seller_pro_monthly', name: 'Seller Pro', type: 'subscription', tier: 'pro', price: 12.99, currency: 'EUR', billingPeriod: 'monthly', isActive: true,
    googlePlayProductId: 'sku', listingsLimit: 30,
  });
  person = await signInAs({ role: 'private_seller' });
});
const buy = (who = person) => request(app).post('/subscriptions').set(who.auth).send({ productId: 'seller_pro_monthly', store: 'google', purchaseToken: 'token-1' });

describe('purchases of the mobile app', () => {
  it('start a plan until the day the store names', async () => {
    const bought = purchase();
    askGoogle.mockResolvedValue(bought);
    expect((await buy()).status).toBe(201);
    expect((await Subscription.findOne())!.expirationDate).toEqual(bought.expiresAt);
    expect((await buy()).status).toBe(201); // the app may send it again
    expect(await PaymentRecord.countDocuments()).toBe(1);
  });

  it('belong to one account', async () => {
    askGoogle.mockResolvedValue(purchase());
    await buy();
    const other = await signInAs();
    const res = await buy(other);
    expect([res.status, res.body.code]).toEqual([409, 'PURCHASE_LINKED']);
    expect((await User.findById(other.id))?.isSubscribed).toBeFalsy();
  });

  it('are refused when the store does not confirm them', async () => {
    askGoogle.mockResolvedValueOnce(purchase({ state: 'ended' }));
    expect((await buy()).body.code).toBe('PURCHASE_NOT_ACTIVE');
    askGoogle.mockResolvedValueOnce(purchase({ storeProductId: 'cheaper' }));
    expect((await buy()).body.code).toBe('PURCHASE_OTHER_PRODUCT');
    askGoogle.mockRejectedValueOnce(new Error('store is down'));
    expect((await buy()).status).toBe(500);
    expect((await request(app).post('/subscriptions').set(person.auth).send({ productId: 'seller_pro_monthly', store: 'web' })).status).toBe(400);
    expect(await Subscription.countDocuments()).toBe(0);
  });

  it('a renewal counts once and a refund ends the plan once', async () => {
    const subscription = await linkPurchase(person.id, product, purchase());
    const renewal = purchase({ paymentId: 'GPA.1..0', expiresAt: new Date(Date.now() + 60 * DAY) });
    await syncPurchase((await Subscription.findById(subscription._id))!, product, renewal);
    await syncPurchase((await Subscription.findById(subscription._id))!, product, renewal);
    expect(await PaymentRecord.countDocuments({ transactionType: { $ne: 'refund' } })).toBe(2);
    expect((await Subscription.findById(subscription._id))!.expirationDate).toEqual(renewal.expiresAt);

    // A late message about the period before changes nothing.
    await syncPurchase((await Subscription.findById(subscription._id))!, product, purchase({ state: 'grace' }));
    expect((await Subscription.findById(subscription._id))!.status).toBe('active');

    const refund = { ...renewal, state: 'refunded' as const };
    await syncPurchase((await Subscription.findById(subscription._id))!, product, refund);
    await syncPurchase((await Subscription.findById(subscription._id))!, product, refund);
    expect(await PaymentRecord.countDocuments({ transactionType: 'refund' })).toBe(1);
    expect((await User.findById(person.id))?.isSubscribed).toBe(false);
  });
});

describe('messages of the stores', () => {
  const googleMessage = { message: { messageId: '1', data: Buffer.from(JSON.stringify({ packageName: 'x', subscriptionNotification: { notificationType: 4, purchaseToken: 't', subscriptionId: 's' } })).toString('base64') } };
  it('are refused without a proven sender', async () => {
    expect((await request(app).post('/webhooks/google-play').send(googleMessage)).status).toBe(401);
    expect((await request(app).post('/webhooks/google-play').set('Authorization', 'Bearer made.up.token').send(googleMessage)).status).toBe(401);
    expect((await request(app).post('/webhooks/app-store').send({ signedPayload: 'a.b.c' })).status).toBe(401);
    expect((await request(app).post('/webhooks/app-store').send({})).status).toBe(400);
    expect(askGoogle).not.toHaveBeenCalled();
  });
});
