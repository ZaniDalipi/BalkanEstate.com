process.env.SKIP_TEST_DB = 'true';

import { applyBasisPoints, parseDecimalToMinor, percentToBasisPoints } from '../domain/money';
import { resolvePricing, snapshotOf, successFee, milestoneFeeMinor, type PricingRule } from '../domain/referralPricing';
import { transition, allowedNext, CONTACT_VISIBLE, type StatusEvent } from '../domain/referralLifecycle';
import { validateConsent, CONSENT_VERSION } from '../domain/consent';
import { resolveMarketFlags } from '../domain/featureFlags';

const NOW = new Date('2026-12-01T10:00:00Z');

describe('money', () => {
  it('computes in integer minor units, never floats', () => {
    expect(parseDecimalToMinor('150000')).toBe(15_000_000);
    expect(parseDecimalToMinor('0.10')).toBe(10);
    expect(percentToBasisPoints('2.5')).toBe(250);
    // 0.1 + 0.2 style traps: 333.33 × 30% = 99.999 → 100.00
    expect(applyBasisPoints(33_333, 3000)).toBe(10_000);
    expect(() => applyBasisPoints(1.5, 100)).toThrow(RangeError);
    expect(() => parseDecimalToMinor('1e5')).toThrow(RangeError);
  });
});

const rule = (over: Partial<PricingRule>): PricingRule => ({
  id: 'r-default', model: 'SUCCESS_FEE', agreementVersion: 'rpa-1', successRateBp: 2000, currency: 'EUR', attributionDays: 180, enabled: true, validFrom: '2026-01-01', ...over,
});

describe('referral pricing', () => {
  it('reproduces the worked example: €150,000 × 3% × 20% = €900', () => {
    const snap = snapshotOf(rule({}), NOW);
    const fee = successFee(snap, { kind: 'rate', salePriceMinor: 15_000_000, rateBp: 300 });
    expect(fee.commissionMinor).toBe(450_000);
    expect(fee.feeMinor).toBe(90_000);
  });

  it('supports fixed and split commissions, refunds, caps and tax', () => {
    const snap = snapshotOf(rule({ successFeeCapMinor: 50_000, taxRateBp: 2000 }), NOW);
    expect(successFee(snap, { kind: 'fixed', amountMinor: 200_000 }).feeMinor).toBe(40_000);
    expect(successFee(snap, { kind: 'split', totalCommissionMinor: 600_000, agentShareBp: 5000 }).feeMinor).toBe(50_000);
    const refunded = successFee(snap, { kind: 'fixed', amountMinor: 200_000 }, 100_000);
    expect(refunded.feeMinor).toBe(20_000);
    expect(refunded.taxMinor).toBe(4_000);
    expect(refunded.totalMinor).toBe(24_000);
  });

  it('a FREE agreement never produces a fee', () => {
    const snap = snapshotOf(rule({ model: 'FREE' }), NOW);
    expect(successFee(snap, { kind: 'rate', salePriceMinor: 15_000_000, rateBp: 300 }).totalMinor).toBe(0);
    expect(milestoneFeeMinor(snap, 'accepted')).toBe(0);
  });

  it('the most specific enabled rule wins; disabled and expired rules never apply', () => {
    const rules = [
      rule({ id: 'country', countryCode: 'MK', successRateBp: 1500 }),
      rule({ id: 'agency', countryCode: 'MK', agencyId: 'A1', successRateBp: 1000 }),
      rule({ id: 'agent-off', agentId: 'X', enabled: false }),
      rule({ id: 'expired', agencyId: 'A1', agentId: 'X', validTo: '2026-06-01' }),
    ];
    expect(resolvePricing(rules, { countryCode: 'MK', agencyId: 'A1', agentId: 'X' }, NOW)?.id).toBe('agency');
    expect(resolvePricing(rules, { countryCode: 'AL' }, NOW)).toBeNull();
  });

  it('a snapshot is immune to later price changes', () => {
    const r = rule({ successRateBp: 2000 });
    const snap = snapshotOf(r, NOW);
    r.successRateBp = 3500;
    expect(snap.successRateBp).toBe(2000);
  });
});

describe('referral lifecycle', () => {
  const agent = { role: 'agent' as const, id: 'ag1' };
  it('only the receiving professional accepts; a seller cannot', () => {
    expect(transition('SENT_TO_AGENT', [], 'ACCEPTED', { role: 'seller', id: 's' }, 'k1', NOW)).toEqual({ ok: false, error: 'FORBIDDEN' });
    const res = transition('SENT_TO_AGENT', [], 'ACCEPTED', agent, 'k1', NOW);
    expect(res.ok && res.changed).toBe(true);
  });

  it('duplicate acceptance with the same key is a no-op, not a second event', () => {
    const first = transition('SENT_TO_AGENT', [], 'ACCEPTED', agent, 'k1', NOW);
    const history = [(first as { event: StatusEvent }).event];
    expect(transition('ACCEPTED', history, 'ACCEPTED', agent, 'k1', NOW)).toEqual({ ok: true, changed: false });
    expect(transition('ACCEPTED', history, 'ACCEPTED', agent, 'k2', NOW)).toEqual({ ok: false, error: 'INVALID_TRANSITION' });
  });

  it('expired, declined and cancelled referrals cannot be revived', () => {
    for (const s of ['EXPIRED', 'DECLINED', 'CANCELLED'] as const) {
      expect(transition(s, [], 'ACCEPTED', agent, 'k', NOW)).toEqual({ ok: false, error: 'TERMINAL' });
    }
  });

  it('a sale is verified only by an administrator, never by the agent who reported it', () => {
    expect(transition('SOLD_REPORTED', [], 'SALE_VERIFIED', agent, 'k', NOW)).toEqual({ ok: false, error: 'FORBIDDEN' });
    expect(allowedNext('SOLD_REPORTED', 'admin')).toContain('SALE_VERIFIED');
  });

  it('contact details stay hidden until acceptance', () => {
    expect(CONTACT_VISIBLE.has('SENT_TO_AGENT')).toBe(false);
    expect(CONTACT_VISIBLE.has('ACCEPTED')).toBe(true);
  });

  it('an accepted referral can move straight to a scheduled consultation', () => {
    expect(allowedNext('ACCEPTED', 'agent')).toEqual(expect.arrayContaining(['CONTACTED', 'CONSULTATION_SCHEDULED']));
  });
});

describe('consent', () => {
  const valid = { shareProperty: true, shareContact: true, shareExactAddress: undefined, marketing: undefined, version: CONSENT_VERSION };
  it('requires explicit true for both sharing permissions; nothing defaults on', () => {
    expect(validateConsent({ ...valid, shareContact: 'true' }, NOW)).toMatchObject({ ok: false, field: 'shareContact' });
    const ok = validateConsent(valid, NOW);
    expect(ok).toMatchObject({ ok: true, value: { shareExactAddress: false, marketing: false } });
  });
  it('rejects consent given against an older text', () => {
    expect(validateConsent({ ...valid, version: 'old' }, NOW)).toMatchObject({ ok: false, field: 'version' });
  });
});

describe('feature flags', () => {
  it('turns V2 and agent matching on by default, and keeps referrals and billing off', () => {
    expect(resolveMarketFlags({}, undefined, 'MK')).toEqual({ valuationV2: true, agentMatching: true, sellerReferrals: false, referralBilling: false });
  });
  it('can be switched off to fall back to V1', () => {
    expect(resolveMarketFlags({ VALUATION_V2_ENABLED: 'false' }, undefined, 'MK')).toEqual({ valuationV2: false, agentMatching: false, sellerReferrals: false, referralBilling: false });
  });
  it('billing needs the global switch, market approval, a legal reference and an entity', () => {
    const env = { VALUATION_V2_ENABLED: 'true', AGENT_MATCHING_ENABLED: 'true', SELLER_REFERRALS_ENABLED: 'true', REFERRAL_BILLING_ENABLED: 'true' };
    expect(resolveMarketFlags(env, { countryCode: 'MK', sellerReferralsEnabled: true, referralBillingApproved: true }, 'MK').referralBilling).toBe(false);
    expect(resolveMarketFlags(env, { countryCode: 'MK', sellerReferralsEnabled: true, referralBillingApproved: true, legalApprovalRef: 'L-1', operatingEntity: 'BE DOOEL' }, 'MK').referralBilling).toBe(true);
  });
  it('limits V2 to the listed markets', () => {
    const env = { VALUATION_V2_ENABLED: 'true', VALUATION_V2_MARKETS: 'MK,AL' };
    expect(resolveMarketFlags(env, undefined, 'AL').valuationV2).toBe(true);
    expect(resolveMarketFlags(env, undefined, 'GR').valuationV2).toBe(false);
  });
});
