/** The rules behind the plan screens: which side a post counts for, why it is refused, and what helps. */
import { describe, expect, it } from 'vitest';
import { codeErrorFrom, readAgentCode } from '../domain/agentCode';
import { listingsToChooseFrom, toggleKept } from '../domain/keepListings';
import { actionsFor, refusalFor, refusalFrom } from '../domain/listingRefusal';
import { canAskForMore, isNearlyUsedUp, sideOf } from '../domain/plan';
import { needsPro, proOffers } from '../domain/proOffer';
import { member, own, planWith, RENEWS, shared } from './plans';

const alone = (per: 'month' | 'year' | 'online', limit: number, used: number) => planWith({ own: own(per, limit, used), agency: null });
const inAgency = (used: number, runs = true) => planWith({ own: own('month', 30, 5), agency: shared(5000, used, runs) }, { membership: member('code', { runs }) });

describe('which listings a post counts for', () => {
  it('is the agency only for an agent in one', () => {
    expect(sideOf(inAgency(0), 'agent').of).toBe('agency');
    expect(sideOf(inAgency(0), 'private_seller').of).toBe('own');
    expect(sideOf(alone('month', 30, 0), 'agent').of).toBe('own');
  });

  it('only lets a year be raised, and warns from 80%', () => {
    expect(canAskForMore(sideOf(alone('year', 500, 0), 'agent'))).toBe(true);
    expect(canAskForMore(sideOf(alone('month', 30, 30), 'agent'))).toBe(false);
    expect(canAskForMore(sideOf(inAgency(0, false), 'agent'))).toBe(false);
    expect([399, 400].map((used) => isNearlyUsedUp(sideOf(alone('year', 500, used), 'agent')))).toEqual([false, true]);
  });
});

describe('a refused listing', () => {
  it.each([['online', 3, 'FREE_LISTING_LIMIT_REACHED', 'get_pro'], ['month', 30, 'MONTHLY_LISTING_LIMIT_REACHED', 'get_pro'], ['year', 500, 'YEARLY_LISTING_LIMIT_REACHED', 'request_more']] as const)(
    'is known before sending when all of "%s" is used', (per, limit, code, first) => {
      expect(refusalFor(alone(per, limit, limit - 1), 'private_seller')).toBeNull();
      const refusal = refusalFor(alone(per, limit, limit), 'private_seller');
      expect(refusal).toMatchObject({ code, limit });
      expect(refusal && actionsFor(refusal)[0]).toBe(first);
    });

  it('in an agency offers to post privately', () => {
    const [full, ended] = [refusalFor(inAgency(5000), 'agent'), refusalFor(inAgency(0, false), 'agent')];
    expect([full?.code, ended?.code]).toEqual(['AGENCY_LISTING_LIMIT_REACHED', 'AGENCY_PLAN_ENDED']);
    expect(full && actionsFor(full)[0]).toBe('post_private');
    expect(refusalFor(inAgency(5000), 'private_seller')).toBeNull();
  });

  it('is read from the answer of the server, also from an import', () => {
    expect(refusalFrom({ code: 'MONTHLY_LISTING_LIMIT_REACHED', details: { limit: 30, renewsAt: RENEWS } })).toEqual({ code: 'MONTHLY_LISTING_LIMIT_REACHED', limit: 30, renewsAt: RENEWS });
    expect(refusalFrom({ code: 'LISTING_LIMIT_REACHED', details: { limitCode: 'AGENCY_LISTING_LIMIT_REACHED', limit: 5000 } })?.code).toBe('AGENCY_LISTING_LIMIT_REACHED');
    expect([refusalFrom(new Error('offline')), refusalFrom(null), refusalFrom({ code: 'OTHER' })]).toEqual([null, null, null]);
  });
});

describe('an agent code', () => {
  it('is checked before sending', () => {
    expect(readAgentCode('  adr-1234abcd ')).toEqual({ ok: true, value: 'ADR-1234ABCD' });
    expect([readAgentCode(' '), readAgentCode('hello')]).toEqual([{ ok: false, error: 'empty' }, { ok: false, error: 'format' }]);
  });

  it('has a text of its own for each refusal, and a general one', () => {
    expect([{ code: 'NO_SEAT' }, { code: 'ELSE' }, new Error('offline'), undefined].map(codeErrorFrom)).toEqual(['NO_SEAT', 'other', 'other', 'other']);
  });
});

describe('choosing what stays online', () => {
  const listings = [{ id: '1', status: 'active' }, { id: '2', status: 'active', createdAsRole: 'agent' }, { id: '3', status: 'sold' }, { id: '4', status: 'pending', createdAsRole: 'private_seller' }];

  it('offers what is online; in an agency only private ones', () => {
    expect(listingsToChooseFrom(listings, { counts: 'all' }).map(({ id }) => id)).toEqual(['1', '2', '4']);
    expect(listingsToChooseFrom(listings, { counts: 'private' }).map(({ id }) => id)).toEqual(['1', '4']);
  });

  it('takes no more than the limit, and lets one go', () => {
    expect(toggleKept(['1', '2', '3'], '4', 3)).toEqual(['1', '2', '3']);
    expect(toggleKept(['1', '2', '3'], '2', 3)).toEqual(['1', '3']);
  });
});

describe('what Pro would add', () => {
  const products = [
    { productId: 'pro_monthly', listingsLimit: 30, privateListings: 30, agencyListings: 30 },
    { productId: 'pro_yearly', listingsLimit: 500, privateListings: 35 },
  ];
  const seated = planWith({ own: own('online', 3, 3), agency: shared(5000, 0) }, { membership: member('seat') });

  it('comes from the products, on its own and in an agency', () => {
    expect(proOffers(products, alone('online', 3, 0)).map(({ listings, per, forAgency }) => [listings, per, forAgency])).toEqual([[30, 'month', 0], [500, 'year', 0]]);
    expect(proOffers(products, seated).map(({ listings, per, forAgency }) => [listings, per, forAgency])).toEqual([[30, 'month', 30], [35, 'month', 500]]);
    expect(proOffers([], seated)).toEqual([]);
  });

  it('is offered to people without a plan only', () => {
    expect([seated, alone('online', 3, 0), alone('month', 30, 0), inAgency(0)].map(needsPro)).toEqual([true, true, false, false]);
  });
});
