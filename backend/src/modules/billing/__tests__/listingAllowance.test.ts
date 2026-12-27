/** Places for listings: taken once, given back when nothing was saved, and never more than there are. */
import mongoose from 'mongoose';
import Agency from '../../../models/Agency';
import Product from '../../../models/Product';
import Property from '../../../models/Property';
import Subscription from '../../../models/Subscription';
import User, { type IUser } from '../../../models/User';
import { createMockUser } from '../../../__tests__/setup';
import { PRODUCTS } from '../../../scripts/seedProducts';
import ListingAmount from '../infrastructure/models/ListingAmount';
import {
  addListings, agencyListingTotals, listingAllowanceOf, reserveListing, reserveMove, reserveOnlineAgain, settleYearOf, type PostingRole,
} from '..';

const DAY = 86_400_000;
const inDays = (days: number) => new Date(Date.now() + days * DAY);
let count = 0;

const person = (extra: Record<string, unknown> = {}) => User.create(createMockUser({ role: 'agent', email: `place-${++count}@example.com`, ...extra }));
const plan = (user: IUser, productId: string, extra: Record<string, unknown> = {}) => Subscription.create({
  userId: user._id, productId, store: 'web', status: 'active', startDate: inDays(-5), expirationDate: inDays(productId.includes('monthly') ? 25 : 360),
  price: 25, currency: 'EUR', purchaseToken: `t${++count}`, transactionId: `t${count}`, ...extra,
});
const agencyOf = (owner: IUser, members: IUser[] = [], expiresAt = inDays(300)) => Agency.create({
  name: `Agency ${++count}`, description: 'x', email: `a${count}@example.com`, phone: '+38344123456', city: 'Pristina', country: 'Kosovo',
  ownerId: owner._id, agents: [owner._id, ...members.map((one) => one._id)], subscription: { status: 'active', startDate: inDays(-60), expiresAt, amount: 0, currency: 'EUR', autoRenew: false },
});
const online = async (user: IUser, role: PostingRole, extra: Record<string, unknown> = {}) => {
  const _id = new mongoose.Types.ObjectId();
  await Property.collection.insertOne({ _id, sellerId: user._id, status: 'active', createdAsRole: role, title: 'x', createdAt: new Date(), ...extra } as never);
  return _id;
};
/** Posts a listing the way the site does. */
const post = async (user: IUser, role: PostingRole = 'agent') => {
  const _id = new mongoose.Types.ObjectId();
  const place = await reserveListing(user, role, _id);
  if (place.ok === false) return place.refusal.code;
  await online(user, role, { _id });
  await place.keep();
  return 'ok';
};
const postMany = async (user: IUser, times: number, role: PostingRole = 'agent') => {
  const results: string[] = [];
  for (let i = 0; i < times; i += 1) results.push(await post(user, role));
  return results;
};
const used = (user: IUser, kind: string, number: number) => ListingAmount.updateOne({ holderId: user._id, kind }, { $set: { used: number } });
const listing = async (id: unknown) => (await Property.findById(id).lean())!;

beforeEach(async () => {
  await ListingAmount.init();
  await Product.insertMany(PRODUCTS.filter(({ tier }) => ['free', 'pro', 'agency', 'buyer'].includes(tier as string)));
});

describe('on your own', () => {
  it('free: the 4th is refused, and deleting one makes room', async () => {
    const user = await person();
    expect(await postMany(user, 4)).toEqual(['ok', 'ok', 'ok', 'FREE_LISTING_LIMIT_REACHED']);
    await Property.deleteOne({ sellerId: user._id });
    expect(await post(user)).toBe('ok');
  });

  it('free: two requests at the same moment never share the last place', async () => {
    const user = await person();
    await postMany(user, 2);
    const both = await Promise.all([post(user), post(user), post(user)]);
    expect(both.filter((one) => one === 'ok')).toHaveLength(1);
  });

  it('Pro monthly: 30, and deleting does not give a place back', async () => {
    const user = await person();
    await plan(user, 'pro_monthly');
    await post(user);
    await used(user, 'month', 29);
    expect(await postMany(user, 2, 'private_seller')).toEqual(['ok', 'MONTHLY_LISTING_LIMIT_REACHED']);
    await Property.deleteMany({ sellerId: user._id });
    expect(await post(user)).toBe('MONTHLY_LISTING_LIMIT_REACHED');
  });

  it('Pro monthly: 30 new ones when the next paid month starts', async () => {
    const user = await person();
    const subscription = await plan(user, 'pro_monthly');
    await post(user);
    await used(user, 'month', 30);
    // The month passes and is paid again
    await ListingAmount.updateMany({}, { $set: { from: inDays(-40), until: inDays(-10) } });
    await Subscription.updateOne({ _id: subscription._id }, { $set: { expirationDate: inDays(20) } });
    expect(await post(user)).toBe('ok');
    expect((await listingAllowanceOf(user)).own).toMatchObject({ per: 'month', limit: 30, used: 1, left: 29 });
  });

  it('Pro yearly: 500 whenever they want, and staff can add more for this year', async () => {
    const user = await person();
    await plan(user, 'pro_yearly');
    await post(user);
    await used(user, 'year', 500);
    expect(await post(user)).toBe('YEARLY_LISTING_LIMIT_REACHED');
    await addListings({ user }, 100);
    expect((await listingAllowanceOf(user)).own).toMatchObject({ per: 'year', limit: 600, left: 100 });
    expect(await post(user)).toBe('ok');
  });

  it('a listing that was not saved gives its place back', async () => {
    const user = await person();
    await plan(user, 'pro_monthly');
    const place = await reserveListing(user, 'agent', new mongoose.Types.ObjectId());
    expect((await listingAllowanceOf(user)).own.used).toBe(1);
    if (place.ok) await place.release();
    expect((await listingAllowanceOf(user)).own.used).toBe(0);
  });

  it('monthly to yearly in the middle: the new limit counts at once', async () => {
    const user = await person();
    const old = await plan(user, 'pro_monthly');
    await postMany(user, 3);
    old.set({ status: 'canceled' });
    await old.save();
    await plan(user, 'pro_yearly');
    expect((await listingAllowanceOf(user)).own).toMatchObject({ per: 'year', limit: 500, used: 0 });
  });
});

describe('in an agency', () => {
  it('everybody uses one total, the owner too, and private listings are counted apart', async () => {
    const [owner, agent] = [await person(), await person()];
    await plan(agent, 'agency_agent_yearly', { store: 'agency_coupon', price: 0 });
    const agency = await agencyOf(owner, [agent]);
    await postMany(owner, 2);
    await postMany(agent, 3);
    await postMany(agent, 2, 'private_seller');
    expect(await agencyListingTotals(agency)).toMatchObject({
      limit: 5000, used: 5, left: 4995, posted: [{ userId: String(agent._id), count: 3 }, { userId: String(owner._id), count: 2 }],
    });
    expect((await listingAllowanceOf(agent)).own).toMatchObject({ per: 'month', limit: 30, used: 2 });
    expect((await listingAllowanceOf(owner)).own).toMatchObject({ per: 'month', limit: 30, used: 0 });
  });

  it('Pro monthly adds 30, Pro yearly 500 or what is left of it', async () => {
    const [owner, month, year] = [await person(), await person(), await person()];
    await plan(month, 'pro_monthly');
    await plan(year, 'pro_yearly');
    await post(year);
    await ListingAmount.updateOne({ holderId: year._id }, { $set: { used: 1 } });
    const agency = await agencyOf(owner, [month, year]);
    expect(await agencyListingTotals(agency)).toMatchObject({ limit: 5000 + 30 + 499, used: 0 });
    expect((await listingAllowanceOf(year)).own).toMatchObject({ per: 'month', limit: 35 });
    expect((await listingAllowanceOf(month)).own).toMatchObject({ per: 'month', limit: 30 });
  });

  it("the paid month's 30 are used first, and are gone with the month", async () => {
    const [owner, month] = [await person(), await person()];
    const subscription = await plan(month, 'pro_monthly');
    const agency = await agencyOf(owner, [month]);
    await postMany(owner, 2);
    expect(await ListingAmount.findOne({ kind: 'month_share' })).toMatchObject({ used: 2 });
    await Subscription.updateOne({ _id: subscription._id }, { $set: { expirationDate: inDays(-1) } });
    expect(await agencyListingTotals(agency)).toMatchObject({ limit: 5000, used: 0 });
  });

  it('a seat without a plan: agency listings from the total, and 3 private', async () => {
    const [owner, agent] = [await person(), await person()];
    await agencyOf(owner, [agent]);
    expect(await postMany(agent, 5)).toEqual(Array(5).fill('ok'));
    expect(await postMany(agent, 4, 'private_seller')).toEqual(['ok', 'ok', 'ok', 'FREE_LISTING_LIMIT_REACHED']);
  });

  it('total used up: nobody posts for the agency, private still works, staff can add more', async () => {
    const [owner, agent] = [await person(), await person()];
    await plan(agent, 'agency_agent_yearly', { store: 'agency_coupon', price: 0 });
    const agency = await agencyOf(owner, [agent]);
    await post(owner);
    await ListingAmount.updateOne({ holderId: agency._id }, { $set: { used: 5000 } });
    expect([await post(owner), await post(agent), await post(agent, 'private_seller')]).toEqual(['AGENCY_LISTING_LIMIT_REACHED', 'AGENCY_LISTING_LIMIT_REACHED', 'ok']);
    await addListings({ agency }, 10);
    expect(await post(agent)).toBe('ok');
    expect((await listingAllowanceOf(agent)).own.limit).toBe(30); // Only the total changed
  });

  it("the last place of the total is never given twice", async () => {
    const [owner, agent] = [await person(), await person()];
    const agency = await agencyOf(owner, [agent]);
    await post(owner);
    await ListingAmount.updateOne({ holderId: agency._id }, { $set: { used: 4999 } });
    const results = await Promise.all([post(owner), post(agent), post(agent)]);
    expect(results.filter((one) => one === 'ok')).toHaveLength(1);
  });

  it("the agency's plan ended: nobody can post for it", async () => {
    const [owner, agent] = [await person(), await person()];
    await plan(agent, 'pro_monthly');
    await agencyOf(owner, [agent], inDays(-1));
    expect(await post(agent)).toBe('AGENCY_PLAN_ENDED');
    expect(await post(agent, 'private_seller')).toBe('ok');
  });

  it('Pro yearly leaves with 500 minus their own posts, and brings that to the next agency', async () => {
    const [owner, year, other] = [await person(), await person(), await person()];
    await plan(year, 'pro_yearly');
    const agency = await agencyOf(owner, [year]);
    await postMany(year, 12);
    await postMany(owner, 3);
    // As if the others had used some of what this agent brought
    const brought = (await ListingAmount.findOne({ holderId: year._id, kind: 'year' }))!;
    const ofOwner = await mongoose.model('ListingBooking').findOne({ postedBy: owner._id });
    await mongoose.model('ListingBooking').updateOne({ _id: ofOwner!._id }, { $set: { amountId: brought._id } });
    await ListingAmount.updateOne({ _id: brought._id }, { $inc: { used: 1 } });
    await ListingAmount.updateOne({ holderId: agency._id }, { $inc: { used: -1 } });
    const before = await agencyListingTotals(agency);

    agency.agents = agency.agents.filter((id) => String(id) !== String(year._id));
    await agency.save();
    await settleYearOf(year._id);

    expect((await listingAllowanceOf(year)).own).toMatchObject({ per: 'year', limit: 500, used: 12, left: 488 });
    const after = await agencyListingTotals(agency);
    expect(before.left - after.left).toBe(488);
    expect(after).toMatchObject({ limit: 5000, used: 3 });
    expect(await Property.countDocuments({ sellerId: year._id, status: 'active' })).toBe(12);

    expect(await agencyListingTotals(await agencyOf(other, [year]))).toMatchObject({ limit: 5488, left: 5488 });
  });
});

describe('listings that already exist', () => {
  it('free with 3 online: a rented one and a draft cannot go online', async () => {
    const user = await person();
    await postMany(user, 3);
    for (const status of ['rented', 'draft']) {
      const again = await reserveOnlineAgain(await listing(await online(user, 'agent', { status })));
      expect(again.ok === false && again.refusal.code).toBe('FREE_LISTING_LIMIT_REACHED');
    }
  });

  it('with a plan, one that was online before is not counted again; a first draft is', async () => {
    const user = await person();
    await plan(user, 'pro_monthly');
    await reserveOnlineAgain(await listing(await online(user, 'agent', { status: 'rented' })));
    expect((await listingAllowanceOf(user)).own.used).toBe(0);
    await reserveOnlineAgain(await listing(await online(user, 'agent', { status: 'draft' })));
    expect((await listingAllowanceOf(user)).own.used).toBe(1);
  });

  it('moving between private and agency checks the side it goes to, and counts once', async () => {
    const [owner, agent] = [await person(), await person()];
    await plan(agent, 'agency_agent_yearly', { store: 'agency_coupon', price: 0 });
    await agencyOf(owner, [agent]);
    await post(agent, 'private_seller');
    const id = (await Property.findOne({ sellerId: agent._id }))!._id;
    const totals = async () => { const { own, agency } = await listingAllowanceOf(agent); return [own.used, agency!.used]; };
    expect(await totals()).toEqual([1, 0]);

    expect((await reserveMove(await listing(id), 'agent')).ok).toBe(true);
    await Property.updateOne({ _id: id }, { $set: { createdAsRole: 'agent' } });
    expect(await totals()).toEqual([0, 1]);

    await used(agent, 'month', 30);
    const refused = await reserveMove(await listing(id), 'private_seller');
    expect(refused.ok === false && refused.refusal.code).toBe('MONTHLY_LISTING_LIMIT_REACHED');
    expect((await totals())[1]).toBe(1);
  });
});
