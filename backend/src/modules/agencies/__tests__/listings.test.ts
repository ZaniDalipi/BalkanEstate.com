/** Cases E and F: how many listings somebody has, through the site's own addresses. The amounts themselves: listingAllowance.test.ts. */
import { useReplicaSet } from '../../../__tests__/helpers/replicaSet';
import { signInAs } from '../../../__tests__/security/helpers';
import Product from '../../../models/Product';
import Property from '../../../models/Property';
import { passDays } from '../../../scripts/tryPlans/passDays';
import {
  agency, agencyNow, agent, as, coded, member, myPlan, onlineCount, pay, post, postMany, proAgent, seedPlans, setUsed, setUsedNow, stored, statusOf, submit, team,
} from '../../../__tests__/agencies/world';

useReplicaSet();
beforeEach(seedPlans);
jest.setTimeout(120_000);

const staff = () => signInAs({ role: 'super_admin' });

describe('E. listings on your own', () => {
  it('32: free posts 3, the 4th is refused with a reason and what helps; deleting one makes room', async () => {
    const free = await agent();
    for (let i = 0; i < 3; i += 1) expect((await submit(free, 'private_seller')).status).toBe(201);
    const refused = await submit(free, 'private_seller');
    expect([refused.status, refused.code]).toEqual([403, 'FREE_LISTING_LIMIT_REACHED']);
    expect(refused.body).toMatchObject({ limit: 3, help: 'buy_pro' });
    const one = await Property.findOne({ sellerId: free.id });
    expect((await as(free, 'delete', `/properties/${one!._id}`)).status).toBe(200);
    expect((await submit(free, 'private_seller')).status).toBe(201);
  });

  it('33: Pro monthly: the 31st is refused, and 30 new ones start with the next payment', async () => {
    const pro = await proAgent();
    await setUsedNow(pro, 29);
    expect((await submit(pro, 'private_seller')).status).toBe(201);
    expect((await submit(pro, 'agent')).code).toBe('MONTHLY_LISTING_LIMIT_REACHED');
    await pay(pro, 'pro_monthly');
    await passDays(31);
    expect((await myPlan(pro)).listings.own).toMatchObject({ limit: 30, used: 0 });
  });

  it('34 and 35: Pro yearly: 500 for the year; staff add 100 for this year only', async () => {
    const [pro, admin] = [await proAgent('pro_yearly'), await staff()];
    await setUsedNow(pro, 499);
    expect((await submit(pro, 'private_seller')).status).toBe(201);
    expect((await submit(pro, 'private_seller')).body).toMatchObject({ code: 'YEARLY_LISTING_LIMIT_REACHED', help: 'request_more' });
    const added = await as(admin, 'patch', `/admin/users/${pro.id}/listings`, { add: 100 });
    expect(added.status).toBe(200);
    expect((await myPlan(pro)).listings.own).toMatchObject({ limit: 600, used: 500 });
    expect((await submit(pro, 'private_seller')).status).toBe(201);
    await pay(pro, 'pro_yearly');
    await passDays(1);
    expect((await myPlan(pro)).listings.own).toMatchObject({ limit: 600, used: 501 });
  });

  it('35: staff cannot send nonsense, and nobody else can add listings', async () => {
    const [pro, admin] = [await proAgent('pro_yearly'), await staff()];
    for (const body of [{}, { add: 'many' }, { add: 1.5 }, { add: 1e9 }]) expect((await as(admin, 'patch', `/admin/users/${pro.id}/listings`, body)).status).toBe(400);
    expect((await as(pro, 'patch', `/admin/users/${pro.id}/listings`, { add: 100 })).status).toBe(403);
    expect((await myPlan(pro)).listings.own.limit).toBe(500);
  });

  it('36: monthly changes to yearly in the middle', async () => {
    const pro = await proAgent();
    await postMany(pro, 2, 'private_seller');
    await pay(pro, 'pro_yearly');
    expect((await myPlan(pro)).listings.own).toMatchObject({ per: 'year', limit: 500 });
  });

  it('37: with 3 online a rented one and a draft cannot go online', async () => {
    const free = await agent();
    await postMany(free, 3, 'private_seller');
    const [rented, draft] = [await stored(free, { status: 'rented', listingType: 'rent', rentedAt: new Date() }), await stored(free, { status: 'draft' })];
    const available = await as(free, 'patch', `/properties/${rented}/mark-available`, {});
    const published = await as(free, 'put', `/properties/${draft}`, { status: 'active' });
    expect([available.code, published.code]).toEqual(['FREE_LISTING_LIMIT_REACHED', 'FREE_LISTING_LIMIT_REACHED']);
    expect([await statusOf(rented), await statusOf(draft)]).toEqual(['rented', 'draft']);
  });

  it('38: a listing that could not be saved uses nothing', async () => {
    const pro = await proAgent();
    expect((await submit(pro, 'private_seller', { propertyType: 'castle' })).status).toBeGreaterThanOrEqual(400);
    expect((await submit(pro, 'private_seller', { images: [] })).status).toBe(422);
    expect((await myPlan(pro)).listings.own.used).toBe(0);
  });

  it('40: a buyer cannot post, Buyer Pro has up to 3', async () => {
    const buyer = await signInAs({ role: 'buyer', phone: '+38344123456' });
    expect((await submit(buyer, 'private_seller')).code).toBe('BUYER_CANNOT_CREATE_LISTING');
    await pay(buyer, 'buyer_pro_monthly');
    for (let i = 0; i < 3; i += 1) expect((await submit(buyer, 'private_seller')).status).toBe(201);
    expect((await submit(buyer, 'private_seller')).code).toBe('FREE_LISTING_LIMIT_REACHED');
  });
});

describe('F. listings in an agency', () => {
  it('41 to 43: one total for everybody, no limit for one agent, private apart', async () => {
    const home = await agency();
    const one = await coded(home);
    expect((await submit(home.owner, 'agent')).status).toBe(201);
    expect((await submit(one, 'agent')).status).toBe(201);
    expect((await team(home)).listings).toMatchObject({ limit: 5000, used: 2 });
    await setUsed(home.id, 'agency_year', 1000);
    expect((await submit(one, 'agent')).status).toBe(201);
    await setUsedNow(one, 30);
    expect((await submit(one, 'private_seller')).code).toBe('MONTHLY_LISTING_LIMIT_REACHED');
    expect((await submit(one, 'agent')).status).toBe(201);
  });

  it('44 and 45: Pro monthly adds 30 for each paid month and nothing after it', async () => {
    const home = await agency();
    const pro = await member(home);
    expect((await team(home)).listings.limit).toBe(5030);
    expect((await myPlan(pro)).listings.own).toMatchObject({ per: 'month', limit: 30 });
    await pay(pro, 'pro_monthly');
    expect((await team(home)).listings.limit).toBe(5030);
    await passDays(31);
    expect((await team(home)).listings.limit).toBe(5030);
    await passDays(31);
    expect((await team(home)).listings.limit).toBe(5000);
  });

  it('46 to 48: Pro yearly adds what is left, and takes it along when they leave', async () => {
    const [home, other] = [await agency(), await agency()];
    const pro = await proAgent('pro_yearly');
    await setUsedNow(pro, 100);
    await as(pro, 'post', '/agencies/join-by-code', { invitationCode: (await agencyNow(home)).invitationCode });
    const joined = await team(home);
    expect(joined.listings.limit).toBe(5400);
    expect(joined.members.find(({ userId }) => userId === pro.id)).toMatchObject({ standing: 'pro', adds: 400 });
    expect((await myPlan(pro)).listings.own).toMatchObject({ per: 'month', limit: 35 });
    await postMany(pro, 2, 'agent');
    await as(pro, 'post', '/agencies/leave');
    expect((await team(home)).listings).toMatchObject({ limit: 5000, used: 0 });
    expect((await myPlan(pro)).listings.own).toMatchObject({ per: 'year', limit: 500, used: 102 });
    expect(await onlineCount(pro)).toBe(2);
    await as(pro, 'post', '/agencies/join-by-code', { invitationCode: (await agencyNow(other)).invitationCode });
    expect((await team(other)).listings.limit).toBe(5398);
  });

  it('49 and 53: total used up: private still works; staff change only the total', async () => {
    const [home, admin] = [await agency(), await staff()];
    const one = await coded(home);
    await team(home);
    expect(await post(one, 'agent')).toBe('ok');
    await setUsed(home.id, 'agency_year', 5000);
    const refused = await submit(one, 'agent');
    expect(refused.body).toMatchObject({ code: 'AGENCY_LISTING_LIMIT_REACHED', help: 'post_private' });
    expect((await submit(home.owner, 'agent')).code).toBe('AGENCY_LISTING_LIMIT_REACHED');
    expect((await submit(one, 'private_seller')).status).toBe(201);
    const added = await as(admin, 'patch', `/admin/agencies/${home.id}/listings`, { add: 200 });
    expect(added.body.agency).toMatchObject({ limit: 5200 });
    expect((await submit(one, 'agent')).status).toBe(201);
    expect((await myPlan(one)).listings.own).toMatchObject({ limit: 30 });
  });

  it('50: a new agency year starts with 5,000 again', async () => {
    const home = await agency(5);
    await post(home.owner, 'agent');
    await setUsed(home.id, 'agency_year', 5000);
    await passDays(6);
    await pay(home.owner, 'agency_yearly');
    expect((await team(home)).listings).toMatchObject({ limit: 5000, used: 0 });
  });

  it('51: moving a listing checks the side it goes to', async () => {
    const home = await agency();
    const one = await coded(home);
    await submit(one, 'private_seller');
    const listing = await Property.findOne({ sellerId: one.id });
    const move = (role: string) => as(one, 'patch', `/properties/${listing!._id}/reassign-role`, { role });
    expect((await move('agent')).status).toBe(200);
    expect((await team(home)).listings.used).toBe(1);
    await setUsedNow(one, 30);
    await submit(one, 'agent');
    const second = await Property.findOne({ sellerId: one.id, _id: { $ne: listing!._id } });
    const refused = await as(one, 'patch', `/properties/${second!._id}/reassign-role`, { role: 'private_seller' });
    expect([refused.status, refused.code]).toEqual([403, 'MONTHLY_LISTING_LIMIT_REACHED']);
  });

  it('52: activating many at once stops where the limit is', async () => {
    const home = await agency();
    const ids = [await stored(home.owner, { status: 'draft', createdAsRole: 'agent' }), await stored(home.owner, { status: 'draft', createdAsRole: 'agent' })];
    await post(home.owner, 'agent');
    await setUsed(home.id, 'agency_year', 4999);
    const activate = () => as(home.owner, 'post', `/agency-dashboard/${home.id}/properties/bulk-action`, { propertyIds: ids, action: 'activate' });
    expect((await activate()).body).toMatchObject({ affected: 1, refused: 1 });
    expect((await activate()).code).toBe('AGENCY_LISTING_LIMIT_REACHED');
  });

  it('the numbers of a plan that staff change count at once, and are told to the pages', async () => {
    const [admin, home] = [await staff(), await agency()];
    const product = await Product.findOne({ productId: 'pro_yearly' });
    const saved = await as(admin, 'put', `/products/admin/${product!._id}`, { listingsLimit: 600, privateListings: 40 });
    expect(saved.status).toBe(200);
    const yearly = await member(home, 'pro_yearly');
    expect((await team(home)).listings.limit).toBe(5600);
    expect((await myPlan(yearly)).listings.own.limit).toBe(40);
    const { products } = (await as(yearly, 'get', '/products')).body;
    expect(products.find(({ productId }: { productId: string }) => productId === 'pro_yearly')).toMatchObject({ listingsLimit: 600, privateListings: 40 });
  });
});
