/** How many listings each plan gives, on your own and in an agency. */
import { agencyOwnRule, agencyShare, currentPeriod, ownListingRule, type HeldPlan, type Membership } from '../domain/listingPlan';
import { poolTotal, settlement, useOrder, type PoolAmount } from '../domain/listingPool';

const now = new Date('2026-06-15T12:00:00Z');
const at = (iso: string) => new Date(`${iso}T12:00:00Z`);
const plan = (productId: string, from: string, until: string, numbers: HeldPlan['numbers'] = null): HeldPlan =>
  ({ id: productId, productId, startDate: at(from), expirationDate: at(until), numbers });

const monthly = plan('pro_monthly', '2026-05-28', '2026-06-28');
const yearly = plan('pro_yearly', '2026-02-10', '2027-02-10');
const code = plan('agency_agent_yearly', '2026-01-05', '2026-12-31');
const agency = (extra: Partial<Membership> = {}): Membership =>
  ({ agencyId: 'a1', isOwner: false, runs: true, startDate: at('2026-01-01'), expiresAt: at('2027-01-01'), ...extra });

describe('listings on your own', () => {
  it('without a plan: 3 online, everything counts', () => {
    expect(ownListingRule({ plans: [], membership: null }, now)).toEqual({ type: 'online', limit: 3, counts: 'all' });
  });
  it('Buyer Pro: 3 online, never less than free', () => {
    expect(ownListingRule({ plans: [plan('buyer_monthly', '2026-06-01', '2026-07-01', { listingsLimit: 0 })], membership: null }, now)).toMatchObject({ limit: 3 });
  });
  it('Pro monthly: 30, counted from the payment day and not from the 1st', () => {
    expect(ownListingRule({ plans: [monthly], membership: null }, now))
      .toMatchObject({ kind: 'month', limit: 30, from: at('2026-05-28'), until: at('2026-06-28') });
  });
  it('Pro yearly: 500 for the whole year', () => {
    expect(ownListingRule({ plans: [yearly], membership: null }, now)).toMatchObject({ kind: 'year', limit: 500, until: at('2027-02-10') });
  });
  it('follows the numbers staff set', () => {
    expect(ownListingRule({ plans: [{ ...yearly, numbers: { listingsLimit: 650 } }], membership: null }, now)).toMatchObject({ limit: 650 });
  });
  it('a plan paid ahead still gives one month at a time', () => {
    const paidAhead = plan('pro_monthly', '2026-05-28', '2026-08-28');
    expect(ownListingRule({ plans: [paidAhead], membership: null }, now)).toMatchObject({ until: at('2026-06-28') });
  });
});

describe('private listings in an agency', () => {
  const inAgency = (plans: HeldPlan[], extra: Partial<Membership> = {}) => ownListingRule({ plans, membership: agency(extra) }, now);
  it.each([
    ['a code', [code], {}, 30], ['Pro monthly', [monthly], {}, 30], ['Pro yearly', [yearly], {}, 35], ['the owner', [], { isOwner: true }, 30],
  ])('%s: a month', (_who, plans, extra, limit) => {
    expect(inAgency(plans, extra)).toMatchObject({ type: 'amount', kind: 'month', limit });
  });
  it('a seat without a plan: 3 private online, agency listings do not count', () => {
    expect(inAgency([])).toEqual({ type: 'online', limit: 3, counts: 'private' });
  });
  it("when the agency's plan ended everybody has only their own plan", () => {
    expect(inAgency([], { runs: false, isOwner: true })).toMatchObject({ type: 'online', counts: 'all' });
    expect(inAgency([yearly], { runs: false })).toMatchObject({ kind: 'year', limit: 500 });
  });
});

describe("the agency's total", () => {
  it('its own 5,000 a year', () => { expect(agencyOwnRule(agency(), now)).toMatchObject({ kind: 'agency_year', limit: 5000, until: at('2027-01-01') }); });
  it('Pro monthly adds 30 for the paid month, Pro yearly 500, a code nothing', () => {
    expect(agencyShare([monthly], now)).toMatchObject({ kind: 'month_share', limit: 30, until: at('2026-06-28') });
    expect(agencyShare([yearly], now)).toMatchObject({ kind: 'year', limit: 500 });
    expect(agencyShare([code], now)).toBeNull();
  });
  const amount = (extra: Partial<PoolAmount>): PoolAmount =>
    ({ id: 'x', kind: 'year', broughtBy: 'm', limit: 500, extra: 0, used: 0, usedOutside: 0, until: at('2027-02-10'), ...extra });
  it('counts together, without what a member used before joining', () => {
    const pool = [amount({ kind: 'agency_year', broughtBy: null, limit: 5000, used: 20 }), amount({ used: 100, usedOutside: 100 }), amount({ kind: 'month_share', limit: 30 })];
    expect(poolTotal(pool)).toEqual({ limit: 5430, used: 20, left: 5410 });
  });
  it('uses what ends first', () => {
    const own = amount({ id: 'own', broughtBy: null, until: at('2027-01-01') });
    const month = amount({ id: 'month', until: at('2026-06-28') });
    expect(useOrder([amount({ id: 'year' }), own, month]).map(({ id }) => id)).toEqual(['month', 'own', 'year']);
  });
});

describe('Pro yearly leaves', () => {
  it('takes 500 minus their own posts', () => {
    expect(settlement({ limit: 500, extra: 0, used: 0, byOthers: 0, ownElsewhere: 120 })).toEqual({ moveOut: 0, moveIn: 120 });
    expect(settlement({ limit: 500, extra: 0, used: 300, byOthers: 200, ownElsewhere: 20 })).toEqual({ moveOut: 200, moveIn: 20 });
  });
  it('never goes below nothing left', () => {
    expect(settlement({ limit: 500, extra: 0, used: 0, byOthers: 0, ownElsewhere: 800 }).moveIn).toBe(500);
  });
});

it('a period that starts on the 31st keeps its end', () => {
  const plan31 = { startDate: at('2026-01-31'), expirationDate: at('2026-02-28') };
  expect(currentPeriod(plan31, 'monthly', at('2026-02-10'))).toEqual({ from: at('2026-01-31'), until: at('2026-02-28') });
});
