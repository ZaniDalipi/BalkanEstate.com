/** People, agencies and payments for the agency tests: everything goes through the site's own API and payment code. */
import { encodeId } from '../../utils/idObfuscation';
import express from 'express';
import mongoose from 'mongoose';
import request from 'supertest';
import '../../models/Agent';
import Agency, { type IAgency } from '../../models/Agency';
import Notification from '../../models/Notification';
import Product from '../../models/Product';
import Property from '../../models/Property';
import Subscription from '../../models/Subscription';
import User from '../../models/User';
import { apiCache, clearCache } from '../../middleware/cache';
import agencyJoinRequestRoutes from '../../routes/agencyJoinRequestRoutes';
import agencyRoutes from '../../routes/agencyRoutes';
import authRoutes from '../../routes/authRoutes';
import { PRODUCTS } from '../../scripts/seedProducts';
import { MailQueue } from '../../services/mailQueue';
import { processSubscriptionPayment } from '../../services/subscriptionPaymentService';
import { makeAgency, signInAs, type Person } from '../security/helpers';
import { reserveListing, type PostingRole } from '../../modules/billing';
import ListingAmount from '../../modules/billing/infrastructure/models/ListingAmount';
import adminRoutes from '../../routes/adminRoutes';
import agencyDashboardRoutes from '../../routes/agencyDashboardRoutes';
import productRoutes from '../../routes/productRoutes';
import propertyRoutes from '../../routes/propertyRoutes';
import { agencyPlanStarted, myPlanRouter } from '../../modules/agencies';
import type { TeamOverview } from '../../modules/agencies/application/teamOverview';

export type { Person };
export const DAY = 86_400_000;
export const inDays = (days: number) => new Date(Date.now() + days * DAY);

export const app = express();
app.use(express.json());
// As on the site: answers are kept for minutes, so what changes them has to say so
app.use('/api', apiCache);
app.use('/api/agencies', agencyRoutes);
app.use('/api/agency-join-requests', agencyJoinRequestRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/my-plan', myPlanRouter);
app.use('/api/properties', propertyRoutes);
app.use('/api/products', productRoutes);
app.use('/api/agency-dashboard', agencyDashboardRoutes);
app.use('/api/admin', adminRoutes);

beforeEach(clearCache);
/** No mail provider here, so nothing to space mails out for. */
beforeEach(() => { jest.spyOn(MailQueue.prototype, 'add').mockImplementation((work) => work()); });

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';
/** The site's pages mostly know ids in their encoded form, so that is what they send. */
const asPagesSend = (text: string): string => text.replace(/\b[a-f0-9]{24}\b/g, (id) => encodeId(id));

export const as = async (who: Person, method: Method, path: string, body?: object) => {
  const call = request(app)[method](`/api${asPagesSend(path)}`).set(who.auth);
  const { status, body: answer } = await (body ? call.send(JSON.parse(asPagesSend(JSON.stringify(body))) as object) : call);
  return { status, code: answer.code as string | undefined, body: answer };
};

export const seedPlans = async (): Promise<void> => {
  await ListingAmount.init();
  await Product.insertMany(PRODUCTS.filter(({ type }) => type === 'subscription'));
};

export const agent = (extra: Record<string, unknown> = {}) => signInAs({ role: 'agent', phone: '+38344123456', ...extra });

let payments = 0;
/** A payment as the payment page makes it. */
export const pay = async (who: Person, productId: string) => {
  const product = (await Product.findOne({ productId }))!;
  const paid = await processSubscriptionPayment({
    userId: who.id, productId, store: 'web', amount: product.price, currency: product.currency, transactionId: `pay-${Date.now()}-${++payments}`, paidByUser: true,
  });
  return paid.subscription!;
};

export const proAgent = async (productId: 'pro_monthly' | 'pro_yearly' = 'pro_monthly') => {
  const who = await agent();
  await pay(who, productId);
  return who;
};

/** An agency with a running plan and its 5 codes. */
export const agency = async (days = 300) => {
  const owner = await agent();
  const made = await makeAgency(owner, { agentCoupons: [] });
  await agencyPlanStarted(made._id, { startsAt: inDays(-1), expiresAt: inDays(days) });
  return { owner, id: String(made._id) };
};
export type TestAgency = Awaited<ReturnType<typeof agency>>;

export const agencyNow = async ({ id }: Pick<TestAgency, 'id'>): Promise<IAgency> => (await Agency.findById(id))!;
export const freeCodes = async (of: TestAgency) => (await agencyNow(of)).agentCoupons.filter(({ status }) => status === 'available').map(({ code }) => code);

export const joinByCode = async (who: Person, of: TestAgency) => as(who, 'post', '/agencies/coupons/redeem', { couponCode: (await freeCodes(of))[0] });
export const joinByInvitation = async (who: Person, of: TestAgency) =>
  as(who, 'post', '/agencies/join-by-code', { invitationCode: (await agencyNow(of)).invitationCode });

export const coded = async (of: TestAgency) => {
  const who = await agent();
  const joined = await joinByCode(who, of);
  if (joined.status !== 200) throw new Error(`Could not join: ${JSON.stringify(joined.body)}`);
  return who;
};
export const member = async (of: TestAgency, productId: 'pro_monthly' | 'pro_yearly' = 'pro_monthly') => {
  const who = await proAgent(productId);
  const joined = await joinByInvitation(who, of);
  if (joined.status !== 200) throw new Error(`Could not join: ${JSON.stringify(joined.body)}`);
  return who;
};

export const isMember = async (who: Person, of: TestAgency) => (await agencyNow(of)).agents.map(String).includes(who.id);
export const me = async (who: Person) => (await as(who, 'get', '/auth/me')).body.user;
export const myPlan = async (who: Person) => (await as(who, 'get', '/my-plan')).body.data;
export const team = async (of: TestAgency): Promise<TeamOverview> => (await as(of.owner, 'get', `/agencies/${of.id}/team`)).body.data;
export const told = async (who: Person, type: string) => Notification.find({ userId: who.id, type }).sort({ createdAt: -1 }).lean();
export const planOf = (who: Person, productId: string) => Subscription.findOne({ userId: who.id, productId }).sort({ expirationDate: -1 });

/** Posts the way the site does, without the form. */
export const post = async (who: Person, role: PostingRole) => {
  const _id = new mongoose.Types.ObjectId();
  const place = await reserveListing((await User.findById(who.id))!, role, _id);
  if (place.ok === false) return place.refusal.code;
  await Property.collection.insertOne({ _id, sellerId: new mongoose.Types.ObjectId(who.id), status: 'active', createdAsRole: role, title: `Listing ${_id}`, createdAt: new Date() } as never);
  await place.keep();
  return 'ok';
};
export const postMany = async (who: Person, times: number, role: PostingRole) => {
  const results: string[] = [];
  for (let i = 0; i < times; i += 1) results.push(await post(who, role));
  return results;
};
/** As if they had posted that many already. */
export const setUsed = (holderId: string, kind: string, used: number) => ListingAmount.updateOne({ holderId, kind }, { $set: { used } });
export const setUsedNow = async (who: Person, used: number) => { await myPlan(who); return ListingAmount.updateMany({ holderId: who.id, until: { $gt: new Date() } }, { $set: { used } }); };

export const FORM = {
  title: 'Flat with a view', description: 'Two rooms and a balcony in the centre', price: 150_000, propertyType: 'apartment', listingType: 'sale',
  address: 'Main Street 1', city: 'Pristina', country: 'Kosovo', lat: 42.66, lng: 21.16, beds: 2, baths: 1, livingRooms: 1, sqft: 85, yearBuilt: 2010,
  imageUrl: 'https://example.com/a.jpg', images: [{ url: 'https://example.com/a.jpg' }],
};
/** Posts through the listing form's own address. */
export const submit = (who: Person, role: PostingRole, extra: Record<string, unknown> = {}) => as(who, 'post', '/properties', { ...FORM, createdAsRole: role, ...extra });
/** A listing that is already in the database, without counting it. */
export const stored = async (who: Person, extra: Record<string, unknown> = {}): Promise<string> => {
  const _id = new mongoose.Types.ObjectId();
  await Property.collection.insertOne({
    ...FORM, _id, sellerId: new mongoose.Types.ObjectId(who.id), status: 'active', createdAsRole: 'private_seller', createdAt: new Date(), ...extra,
  } as never);
  return String(_id);
};
export const statusOf = async (id: string) => (await Property.findById(id).lean())?.status;
export const onlineCount = (who: Person) => Property.countDocuments({ sellerId: who.id, status: 'active' });
