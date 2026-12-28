/** Case G and the reminder: what happens to listings after a plan ends, and what somebody is told before. */
import { encodeId } from '../../../utils/idObfuscation';
import { useReplicaSet } from '../../../__tests__/helpers/replicaSet';
import { passDays } from '../../../scripts/tryPlans/passDays';
import { agency, as, coded, inDays, member, myPlan, onlineCount, pay, planOf, proAgent, seedPlans, statusOf, stored, told, type Person } from '../../../__tests__/agencies/world';

useReplicaSet();
beforeEach(seedPlans);
jest.setTimeout(180_000);

/** Five listings, the first one the oldest. */
const five = async (who: Person, extra: Record<string, unknown> = {}) => {
  const ids: string[] = [];
  for (let day = 5; day > 0; day -= 1) ids.push(await stored(who, { createdAt: inDays(-day), ...extra }));
  return ids;
};

describe('G. after a plan ends', () => {
  it('54, 56 to 58: nothing for 30 days, then the newest 3 stay, and all come back with a plan', async () => {
    const pro = await proAgent();
    const ids = await five(pro);
    await passDays(31);
    const notice = (await myPlan(pro)).hiding;
    expect(notice).toMatchObject({ limit: 3, online: 5, toHide: 2 });
    await passDays(28);
    expect(await onlineCount(pro)).toBe(5);
    await passDays(4);
    expect(await Promise.all(ids.map(statusOf))).toEqual(['draft', 'draft', 'active', 'active', 'active']);
    expect((await told(pro, 'listings_hidden'))[0].title).toMatch(/2 listings/);
    // Not in the search and not on their page for others, still theirs
    const found = await as(pro, 'get', '/properties?limit=50');
    expect(found.body.properties.map(({ id, _id }: { id?: string; _id?: string }) => id ?? _id)).toHaveLength(3);
    const mine = await as(pro, 'get', '/properties/my/listings?limit=50');
    expect(mine.body.properties).toHaveLength(5);

    await pay(pro, 'pro_monthly');
    expect(await onlineCount(pro)).toBe(5);
    expect((await myPlan(pro)).hiding).toBeNull();
  });

  it('55: the 3 they chose stay; more than 3 or somebody else\'s cannot be chosen', async () => {
    const [pro, other] = [await proAgent(), await proAgent()];
    const ids = await five(pro);
    const foreign = await stored(other);
    await passDays(32);
    const choose = (listingIds: unknown) => as(pro, 'put', '/my-plan/keep-listings', { listingIds });
    expect((await choose(ids.slice(0, 4))).status).toBe(400);
    expect((await choose([foreign])).status).toBe(400);
    expect((await choose('all')).status).toBe(400);
    // The page sends and gets the ids that listings have in the site's answers
    const shown = ids.slice(0, 3).map((id) => encodeId(String(id)));
    expect((await choose(shown)).body.data.keep.sort()).toEqual([...shown].sort());
    expect((await myPlan(pro)).hiding.keep.sort()).toEqual([...shown].sort());
    await passDays(30);
    expect(await Promise.all(ids.map(statusOf))).toEqual(['active', 'active', 'active', 'draft', 'draft']);
  });

  it('59: an agent who stayed in the agency: only private ones above 3 are hidden', async () => {
    const home = await agency();
    const pro = await member(home);
    const forAgency = await five(pro, { createdAsRole: 'agent' });
    const own = await five(pro);
    await passDays(63);
    expect(await Promise.all(forAgency.map(statusOf))).toEqual(Array(5).fill('active'));
    expect((await Promise.all(own.map(statusOf))).filter((status) => status === 'active')).toHaveLength(3);
  });
});

describe('the reminder before Pro ends', () => {
  const reminders = (who: Person) => told(who, 'plan_ending');

  it('comes once, 3 days before, with what would change', async () => {
    const pro = await proAgent();
    await five(pro);
    await passDays(25);
    expect(await reminders(pro)).toHaveLength(0);
    await passDays(4);
    const [reminder, ...more] = await reminders(pro);
    expect(more).toHaveLength(0);
    expect(reminder.message).toMatch(/30 a month now, then 3 online/);
    expect(reminder.message).toMatch(/5 of these online/);
    expect(reminder.data).toMatchObject({ actionUrl: '/subscribe' });
  });

  it('says whether the agency has a seat, and how many listings it loses', async () => {
    const [free, full] = [await agency(), await agency()];
    const [one, two] = [await member(free), await member(full, 'pro_monthly')];
    for (let i = 0; i < 5; i += 1) await coded(full);
    await passDays(28);
    expect((await reminders(one))[0].message).toMatch(/loses the 30 listings[\s\S]*free seat/);
    expect((await reminders(two))[0].message).toMatch(/7 days/);
  });

  it('does not come to somebody who already paid for the next month', async () => {
    const pro = await proAgent();
    await pay(pro, 'pro_monthly');
    await passDays(29);
    expect(await reminders(pro)).toHaveLength(0);
    expect((await planOf(pro, 'pro_monthly'))!.status).toBe('active');
  });
});
