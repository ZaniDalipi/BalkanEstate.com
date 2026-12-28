import { useReplicaSet } from '../../../__tests__/helpers/replicaSet';
import PromotionCoupon from '../../../models/PromotionCoupon';
import Product from '../../../models/Product';
import SavedSearch from '../../../models/SavedSearch';
import User from '../../../models/User';
import promotionRoutes from '../../../routes/promotionRoutes';
import savedSearchRoutes from '../../../routes/savedSearchRoutes';
import { resolvePlanLimit } from '../../../utils/planLimits';
import { agency, agent, app, as, coded, pay, proAgent, seedPlans, type Person } from '../../../__tests__/agencies/world';
import { makeListing } from '../../../__tests__/developments/helpers/explorerHarness';
import { signInAs } from '../../../__tests__/security/helpers';

useReplicaSet();
app.use('/api/saved-searches', savedSearchRoutes);
app.use('/api/promotions', promotionRoutes);
jest.setTimeout(120_000);
beforeEach(seedPlans);

const save = (who: Person, n: number) => as(who, 'post', '/saved-searches', { name: `Search ${n}`, filters: { query: `Town ${n}` } });
const fill = (who: Person, count: number) =>
  SavedSearch.insertMany([...Array(count)].map((_, n) => ({ userId: who.id, name: `Old ${n}`, filters: { query: `Town ${n}` } })));
const limits = async (who: Person) => {
  const user = await User.findById(who.id);
  const [searches, insights, styles, chat, photos] = await Promise.all(
    (['SAVED_SEARCHES', 'AI_INSIGHTS', 'ROOM_STYLES', 'AI_MESSAGES', 'IMAGE_DESCRIPTIONS'] as const).map((feature) => resolvePlanLimit(user, feature)),
  );
  return { searches, insights, styles, chat, photos };
};

describe('H. other limits', () => {
  it('60: free accounts save 3 searches, paid ones 50; the next is refused with a reason', async () => {
    const free = await agent();
    for (const n of [1, 2, 3]) expect((await save(free, n)).status).toBe(201);
    const fourth = await save(free, 4);
    expect(fourth).toMatchObject({ status: 403, code: 'SAVED_SEARCH_LIMIT_REACHED', body: { limit: 3, help: 'buy_pro' } });

    const paid = await proAgent();
    await fill(paid, 49);
    expect((await save(paid, 50)).status).toBe(201);
    expect((await save(paid, 51)).body).toMatchObject({ code: 'SAVED_SEARCH_LIMIT_REACHED', limit: 50, help: 'delete_one' });
  });

  it('60: saving many at the same moment does not get past the limit', async () => {
    const free = await agent();
    const answers = await Promise.all([1, 2, 3, 4, 5, 6].map((n) => save(free, n)));
    expect(answers.filter(({ status }) => status === 201)).toHaveLength(3);
    expect(await SavedSearch.countDocuments({ userId: free.id })).toBe(3);
  });

  it('61: somebody back on free keeps their 50 but adds none', async () => {
    const who = await agent();
    await fill(who, 50);
    expect((await save(who, 51)).body.limit).toBe(3);
    expect((await as(who, 'get', '/saved-searches')).body.savedSearches).toHaveLength(50);
  });

  it('62-64: insights, room styles, chat and photos on every plan', async () => {
    const at = await agency();
    const paid = { searches: 50, insights: 30, styles: 50, chat: -1, photos: -1 };
    expect(await limits(await agent())).toEqual({ searches: 3, insights: 3, styles: 3, chat: 3, photos: 90 });
    expect(await limits(await proAgent())).toEqual(paid);
    expect(await limits(await proAgent('pro_yearly'))).toEqual(paid);
    await as(at.owner, 'get', '/auth/me');
    expect(await limits(at.owner)).toEqual(paid);
    expect(await limits(await coded(at))).toEqual(paid);
  });

  it('follows the number staff set for the plan', async () => {
    const who = await proAgent();
    await Product.updateOne({ productId: 'pro_monthly' }, { aiInsightsLimit: 44 });
    expect((await limits(who)).insights).toBe(44);
  });

  it('gives Buyer Pro what it had', async () => {
    const buyer = await signInAs({ role: 'buyer' });
    await pay(buyer, 'buyer_monthly');
    expect(await limits(buyer)).toEqual({ searches: -1, insights: 30, styles: 30, chat: -1, photos: 90 });
  });
});

describe('H 65. promotion coupons', () => {
  const codesOf = (who: Person) => PromotionCoupon.find({ generatedForUserId: who.id }).lean();

  it('Pro gets 3 a month, also when they pay twice', async () => {
    const who = await proAgent();
    await pay(who, 'pro_yearly');
    expect(await codesOf(who)).toHaveLength(3);
  });

  it('the agency shares 5: used ones are not made again, and looking gives no more', async () => {
    const at = await agency();
    const mate = await coded(at);
    const look = async (who: Person) => (await as(who, 'get', `/agencies/${at.id}/coupons`)).body.promotionCoupons;
    await Promise.all([look(at.owner), look(mate), look(mate)]);
    expect(await codesOf(at.owner)).toHaveLength(5);

    for (let used = 1; used <= 5; used += 1) {
      const who = used % 2 ? mate : at.owner;
      const [free] = (await look(who)).codes.filter(({ status }: { status: string }) => status === 'available');
      const listing = String((await makeListing(who.id as never))._id);
      const promoted = await as(who, 'post', '/promotions', { propertyId: listing, promotionTier: free.tier, duration: 30, couponCode: free.code });
      expect(promoted.status).toBe(201);
      expect(await look(who)).toMatchObject({ monthly: 5, used, available: 5 - used });
    }
    expect((await look(mate)).codes.filter(({ status }: { status: string }) => status === 'available')).toHaveLength(0);
    expect((await look(at.owner)).codes).toHaveLength(5);
    const sixth = (await codesOf(at.owner))[0];
    const again = await as(mate, 'post', '/promotions', { propertyId: String((await makeListing(mate.id as never))._id), promotionTier: sixth.applicableTiers![0], duration: 7, couponCode: sixth.code });
    expect(again).toMatchObject({ status: 400, code: 'COUPON_ERROR' });
  });
});
