import mongoose from 'mongoose';
import request from 'supertest';
import { limitQueryTime, queryTimeoutMs } from '../../infrastructure/database/queryTimeout';
import Product from '../../modules/billing/infrastructure/models/Product';
import agencyRoutes from '../../modules/agencies/presentation/agencyRoutes';
import inquiryRoutes from '../../modules/messaging/presentation/inquiryRoutes';
import productRoutes from '../../modules/billing/presentation/productRoutes';
import promotionRoutes from '../../modules/promotions/presentation/promotionRoutes';
import Promotion from '../../modules/promotions/infrastructure/models/Promotion';
import { makeListing } from '../developments/helpers/explorerHarness';
import { appWith, makeAgency, signInAs } from './helpers';

describe('how long a query may run', () => {
  it('comes from the environment, with a default', () => {
    expect([queryTimeoutMs(undefined), queryTimeoutMs('5000'), queryTimeoutMs('0'), queryTimeoutMs('soon'), queryTimeoutMs('-1')]).toEqual([30_000, 5_000, 0, 30_000, 30_000]);
  });

  it('is set on queries and on aggregations', async () => {
    const before = mongoose.get('maxTimeMS');
    limitQueryTime(1_234);
    try {
      const Slow = mongoose.model('SlowThing', new mongoose.Schema({ n: Number }));
      const query = Slow.find({ n: 1 });
      await query.exec();
      const aggregation = Slow.aggregate([{ $match: { n: 1 } }]);
      await aggregation.exec();
      const own = Slow.aggregate([{ $match: { n: 1 } }]).option({ maxTimeMS: 9_000 });
      await own.exec();
      expect([query.getOptions().maxTimeMS, aggregation.options.maxTimeMS, own.options.maxTimeMS]).toEqual([1_234, 1_234, 9_000]);
    } finally {
      mongoose.set('maxTimeMS', before as number);
    }
  });
});

describe('an inquiry', () => {
  const app = appWith('/inquiries', inquiryRoutes);
  const sender = { message: 'Is it still free?', buyerName: 'Ana', buyerEmail: 'ana@example.com' };

  it('is refused when a field is not what it says', async () => {
    const id = String(new mongoose.Types.ObjectId());
    for (const body of [{ ...sender, propertyId: { $ne: null } }, { ...sender, propertyId: id, buyerEmail: { $gt: '' } }, { ...sender, propertyId: id, message: 'x'.repeat(5_001) }]) {
      expect((await request(app).post('/inquiries/property').send(body)).status).toBe(400);
    }
  });
});

describe('plans in the shop', () => {
  it('take only the fields a plan has, and only sensible prices', async () => {
    const admin = await signInAs({ role: 'admin' });
    const app = appWith('/products', productRoutes);
    const plan = await Product.collection.insertOne({ productId: 'test_plan', name: 'Test', type: 'subscription', price: 10, currency: 'EUR', isActive: true });
    const change = (body: object) => request(app).put(`/products/${String(plan.insertedId)}`).set(admin.auth).send(body);
    const res = await change({ name: 'Renamed', $unset: { price: 1 }, createdAt: 0, secretField: 1 });
    expect(res.status).toBeLessThan(500);
    const stored = await Product.collection.findOne({ _id: plan.insertedId });
    expect(stored).toMatchObject({ price: 10 });
    expect(stored).not.toHaveProperty('secretField');
    await change({ price: -1 });
    expect(await Product.collection.findOne({ _id: plan.insertedId })).toMatchObject({ price: 10 });
  });
});

describe('public pages', () => {
  it('show an agency without the private address of its owner', async () => {
    const owner = await signInAs({ role: 'agent', phone: '+38269111222' });
    const agency = await makeAgency(owner);
    const app = appWith('/agencies', agencyRoutes);
    for (const path of ['/agencies', `/agencies/${agency.slug}`]) {
      const res = await request(app).get(path);
      expect(res.status).toBe(200);
      const { ownerId } = path === '/agencies' ? res.body.agencies[0] : res.body.agency;
      expect(ownerId).toHaveProperty('name');
      expect(ownerId).not.toHaveProperty('email');
      expect(ownerId).not.toHaveProperty('phone');
    }
  });

  it('show promoted listings without the payment behind them', async () => {
    const owner = await signInAs({ role: 'private_seller' });
    const listing = await makeListing(owner.id as never, { city: 'Budva' });
    await Promotion.collection.insertOne({ userId: new mongoose.Types.ObjectId(owner.id), propertyId: listing._id, promotionTier: 'featured', isActive: true, paymentStatus: 'paid', price: 49, couponCode: 'SECRET', startDate: new Date(), endDate: new Date(Date.now() + 1e8), createdAt: new Date() });
    const app = appWith('/promotions', promotionRoutes);
    const res = await request(app).get('/promotions/featured?city=Bud&limit=5');
    expect(res.status).toBe(200);
    expect(res.body.promotions).toHaveLength(1);
    expect(res.body.promotions[0].propertyId).toMatchObject({ city: 'Budva', price: 100000 });
    expect(JSON.stringify(res.body)).not.toMatch(/SECRET|couponCode|@example\.com|paymentStatus/);
    expect((await request(app).get('/promotions/featured?city=.*')).body.promotions).toHaveLength(0);
  });
});
