import { useReplicaSet } from '../../../__tests__/helpers/replicaSet';
import Product from '../../../models/Product';
import SavedSearch from '../../../models/SavedSearch';
import User from '../../../models/User';
import productRoutes from '../../../routes/productRoutes';
import savedSearchRoutes from '../../../routes/savedSearchRoutes';
import { resolvePlanLimit } from '../../../utils/planLimits';
import { agent, app, as, seedPlans } from '../../../__tests__/agencies/world';
import { holderOf } from '../application/holderOf';
import { planNumbers } from '../application/planNumbers';
import { syncAccountPlan } from '../application/accountPlan';
import { ownListingRule } from '../domain/listingPlan';
import { otherNameOf, sharedPart } from '../domain/samePlan';

useReplicaSet();
app.use('/api/saved-searches', savedSearchRoutes);
app.use('/api/products', productRoutes);
jest.setTimeout(120_000);
beforeEach(seedPlans);

const set = (productId: string, change: Record<string, unknown>) =>
  Product.updateOne({ productId }, { $set: change, $setOnInsert: { name: productId, price: 0, type: 'subscription' } }, { upsert: true });

describe('the numbers of a plan come from the database', () => {
  it('the Free plan as staff set it is what is enforced, shown and told', async () => {
    await set('free_tier', { listingsLimit: 2, savedSearchesLimit: 5, aiInsightsLimit: 7 });
    const person = await agent();
    await SavedSearch.insertMany([...Array(4)].map((_, n) => ({ userId: person.id, name: `Old ${n}`, filters: { query: `Town ${n}` } })));
    const save = (name: string) => as(person, 'post', '/saved-searches', { name, filters: { query: name } });
    expect((await save('fifth')).status).toBe(201);
    expect((await save('sixth')).body).toMatchObject({ code: 'SAVED_SEARCH_LIMIT_REACHED', limit: 5, help: 'buy_pro' });

    const user = await User.findById(person.id);
    if (!user) throw new Error('no user');
    expect(await resolvePlanLimit(user, 'AI_INSIGHTS')).toBe(7);
    expect(ownListingRule(await holderOf(user))).toMatchObject({ type: 'online', limit: 2 });
    await syncAccountPlan(user);
    expect(user.subscription?.savedSearchesLimit).toBe(5);
    expect((await planNumbers()).free).toMatchObject({ listings: 2, savedSearches: 5, aiInsights: 7 });
  });

  it('a plan is never less than the free one, and Buyer Pro has what staff set', async () => {
    await set('free_tier', { listingsLimit: 4, savedSearchesLimit: 5 });
    await set('buyer_monthly', { listingsLimit: 3, savedSearchesLimit: 20 });
    expect((await planNumbers()).buyer).toMatchObject({ listings: 4, savedSearches: 20 });
    await set('buyer_monthly', { savedSearchesLimit: -1 });
    expect((await as(await agent(), 'get', '/products/plan-numbers')).body).toMatchObject({ plans: { buyer: { savedSearches: -1 } } });
  });
});

describe('one plan under two names', () => {
  it('knows the other name and what the two share', () => {
    expect(otherNameOf('buyer_monthly')).toBe('buyer_pro_monthly');
    expect(otherNameOf('seller_pro_yearly')).toBe('pro_yearly');
    expect(otherNameOf('free_tier')).toBeNull();
    expect(sharedPart({ savedSearchesLimit: 9, price: 5, isVisible: true })).toEqual({ savedSearchesLimit: 9 });
  });
});
