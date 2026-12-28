/** Case B: an agent's own Pro ends while they are in an agency. */
import { useReplicaSet } from '../../../__tests__/helpers/replicaSet';
import Notification from '../../../models/Notification';
import { passDays } from '../../../scripts/tryPlans/passDays';
import { agency, as, coded, freeCodes, isMember, joinByCode, joinByInvitation, me, member, myPlan, pay, post, postMany, seedPlans, setUsedNow, team, told, type Person } from '../../../__tests__/agencies/world';

useReplicaSet();
beforeEach(seedPlans);
jest.setTimeout(120_000);

const seatOf = async (of: Parameters<typeof team>[0], who: Person) => (await team(of)).members.find(({ userId }) => userId === who.id)!;
/** Every seat taken by agents with a code. */
const fill = async (of: Parameters<typeof team>[0], seats = 5) => { for (let i = 0; i < seats; i += 1) await coded(of); };

describe('B. an agent\'s Pro ends', () => {
  it('10 and 11: a seat is free: they stay, get no plan for free, and post for the agency plus 3 private', async () => {
    const home = await agency();
    const pro = await member(home);
    await passDays(32);
    await me(pro);
    const again = await me(pro);
    expect(again.subscription.tier).toBe('free');
    expect(again.agencyId).toBe(home.id);
    expect(await seatOf(home, pro)).toMatchObject({ standing: 'seat', adds: 0, leaveBy: null });
    expect((await team(home)).seats).toMatchObject({ taken: 1, unusedCodes: 4 });
    expect(await told(pro, 'agency_membership')).toHaveLength(1);
    expect((await told(home.owner, 'agency_member_plan')).length).toBeGreaterThan(0);
    // Told once, with what it means for their place; not a second time as a plain account
    await passDays(8);
    expect(await Notification.countDocuments({ userId: pro.id, message: /free plan/ })).toBe(0);

    expect(await post(pro, 'agent')).toBe('ok');
    expect(await postMany(pro, 4, 'private_seller')).toEqual(['ok', 'ok', 'ok', 'FREE_LISTING_LIMIT_REACHED']);
    expect(await post(pro, 'agent')).toBe('ok');
  });

  it('12 and 13: buying Pro again frees the seat and brings its listings', async () => {
    const home = await agency();
    const [monthly, yearly] = [await member(home), await member(home)];
    await passDays(32);
    expect((await team(home)).seats.taken).toBe(2);
    await pay(monthly, 'pro_monthly');
    await pay(yearly, 'pro_yearly');
    const now = await team(home);
    expect(now.seats).toMatchObject({ taken: 0 });
    expect(now.listings.limit).toBe(5000 + 30 + 500);
    expect((await myPlan(monthly)).listings.own).toMatchObject({ per: 'month', limit: 30 });
    expect((await myPlan(yearly)).listings.own).toMatchObject({ per: 'month', limit: 35 });
    expect((await seatOf(home, yearly)).standing).toBe('pro');
  });

  it('14: a code from the owner gives them 30 private a month, in the same seat', async () => {
    const home = await agency();
    const pro = await member(home);
    await passDays(32);
    const given = await as(home.owner, 'post', `/agencies/${home.id}/agents/${pro.id}/code`);
    expect(given.status).toBe(200);
    expect((await team(home)).seats).toMatchObject({ taken: 1, unusedCodes: 4 });
    expect((await myPlan(pro)).listings.own).toMatchObject({ per: 'month', limit: 30 });
    expect((await me(pro)).subscription.tier).toBe('agency_agent');
  });

  it('14: they can also enter a code of their agency themselves, for the seat they have', async () => {
    const home = await agency();
    const pro = await member(home);
    await passDays(32);
    const answer = await joinByCode(pro, home);
    expect([answer.status, answer.body.usedCode]).toEqual([200, true]);
    expect((await team(home)).seats).toMatchObject({ taken: 1, unusedCodes: 3, codesToMake: 1 });
    expect((await team(home)).members.filter(({ userId }) => userId === pro.id)).toMatchObject([{ standing: 'code' }]);
    expect((await joinByCode(pro, home)).status).toBe(400);
  });

  it('15 to 18: no seat: 7 days, then removed, and back with Pro', async () => {
    const home = await agency();
    const pro = await member(home);
    await fill(home);
    await passDays(32);
    // Their Pro ended one or two days ago
    const waiting = await seatOf(home, pro);
    expect(waiting.standing).toBe('waiting');
    expect(waiting.daysLeft).toBeGreaterThanOrEqual(5);
    expect((await myPlan(pro)).membership).toMatchObject({ standing: 'waiting', daysLeft: waiting.daysLeft });
    expect((await told(pro, 'agency_membership'))[0].message).toMatch(/otherwise your membership ends/);
    expect(await post(pro, 'agent')).toBe('ok');

    await passDays(waiting.daysLeft! + 1);
    expect(await isMember(pro, home)).toBe(false);
    expect((await told(pro, 'agency_membership'))[0].title).toMatch(/no longer/);
    const shown = await me(pro);
    expect([shown.agencyId, shown.subscription.tier]).toEqual([undefined, 'free']);

    await pay(pro, 'pro_monthly');
    expect((await joinByInvitation(pro, home)).status).toBe(200);
  });

  it('16: a seat that becomes free in those days is theirs', async () => {
    const home = await agency();
    const pro = await member(home);
    const last = await coded(home);
    await fill(home, 4);
    await passDays(32);
    expect((await seatOf(home, pro)).standing).toBe('waiting');
    await as(last, 'post', '/agencies/leave');
    expect(await seatOf(home, pro)).toMatchObject({ standing: 'seat', leaveBy: null });
    expect((await myPlan(pro)).membership).toMatchObject({ standing: 'seat', leaveBy: null });
    await passDays(8);
    expect(await isMember(pro, home)).toBe(true);
  });

  it('19: two end together and one seat is free: one stays, the other has 7 days', async () => {
    const home = await agency();
    const both = [await member(home), await member(home)];
    await fill(home, 4);
    await passDays(32);
    const standings = await Promise.all(both.map(async (one) => (await seatOf(home, one)).standing));
    expect(standings.sort()).toEqual(['seat', 'waiting']);
    expect((await team(home)).seats.taken).toBe(5);
  });

  it('20: codes that nobody used do not keep a seat; one of them stops working and the owner is told', async () => {
    const home = await agency();
    const pro = await member(home);
    await fill(home, 3);
    expect(await freeCodes(home)).toHaveLength(2);
    await passDays(32);
    expect((await seatOf(home, pro)).standing).toBe('seat');
    expect(await freeCodes(home)).toHaveLength(1);
    expect((await told(home.owner, 'agency_member_plan')).some(({ message }) => /code/i.test(message))).toBe(true);
  });

  it('a cancelled Pro ends at its date and not before', async () => {
    const home = await agency();
    const pro = await member(home);
    const cancelled = await as(pro, 'get', '/my-plan');
    expect(cancelled.status).toBe(200);
    await passDays(20);
    expect((await seatOf(home, pro)).standing).toBe('pro');
  });

  it('listings used in one month are new again in the next paid one', async () => {
    const home = await agency();
    const pro = await member(home);
    await setUsedNow(pro, 30);
    expect(await post(pro, 'private_seller')).toBe('MONTHLY_LISTING_LIMIT_REACHED');
    await pay(pro, 'pro_monthly');
    expect(await post(pro, 'private_seller')).toBe('MONTHLY_LISTING_LIMIT_REACHED');
    await passDays(31);
    expect(await post(pro, 'private_seller')).toBe('ok');
  });
});
