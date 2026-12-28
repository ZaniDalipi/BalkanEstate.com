process.env.SKIP_TEST_DB = 'true';
import { parseFields } from '../../../shared/validation';
import { bulkCodeShape, codeMismatch, couponChangeShape, newCodeShape, newCouponShape } from '../domain/codeInput';
import { couponMisfit } from '../domain/couponRules';
import { daysLater, trialDaysOf } from '../domain/featuredAgency';
import { daysToExtend, extendedEnd } from '../domain/promotionDays';

const now = new Date('2026-06-15T12:00:00Z');
const base = { code: 'SPRING-26', discountValue: 20, validUntil: '2026-07-15' };
const problem = (shape: Parameters<typeof parseFields>[1], body: unknown) => { const result = parseFields(body, shape); return result.ok === false ? result.field : null; };

describe('what an administrator may enter for a code', () => {
  it('accepts a normal code and drops what is not asked for', () => {
    const result = parseFields({ ...base, usedCount: -100 }, newCodeShape(now));
    expect(result.ok && result.value).toMatchObject({ code: 'SPRING-26', discountValue: 20 });
    expect(result.ok && 'usedCount' in result.value).toBe(false);
  });
  it.each([
    ['discountValue', { discountValue: Infinity }], ['discountValue', { discountValue: -5 }], ['discountValue', { discountValue: '5e3' }],
    ['usageLimit', { usageLimit: 1.5 }], ['usageLimit', { usageLimit: 1e9 }], ['validUntil', { validUntil: '2020-01-01' }],
    ['validUntil', { validUntil: '2099-01-01' }], ['code', { code: 'a b' }], ['code', { code: { $ne: null } }], ['source', { source: 'residence' }],
  ])('refuses a wrong %s', (field, change) => expect(problem(newCodeShape(now), { ...base, ...change })).toBe(field));
  it('limits how many are made at once', () => {
    expect(problem(bulkCodeShape(now), { ...base, count: 101 })).toBe('count');
    expect(problem(bulkCodeShape(now), { ...base, count: 0 })).toBe('count');
  });
  it('keeps percentages between 0 and 100, dates in order and durations real', () => {
    const until = new Date('2026-07-15');
    expect(codeMismatch({ discountValue: 101, validUntil: until })?.field).toBe('discountValue');
    expect(codeMismatch({ discountType: 'fixed', discountValue: 101, validUntil: until })).toBeNull();
    expect(codeMismatch({ discountValue: 10, validFrom: until, validUntil: until })?.field).toBe('validUntil');
    expect(codeMismatch({ discountValue: 10, validUntil: until, applicableDurations: [8] })?.field).toBe('applicableDurations');
  });
  it('lets a coupon be changed, but not its value or counters', () => {
    const result = parseFields({ status: 'disabled', currentTotalUses: 0, discountValue: 100 }, couponChangeShape);
    expect(result.ok && Object.entries(result.value).filter(([, value]) => value !== undefined)).toEqual([['status', 'disabled']]);
    expect(problem(newCouponShape(now), { ...base, discountType: 'gift' })).toBe('discountType');
  });
});

describe('how far a promotion can be extended', () => {
  it.each([[0, 30], [20, 10], [25, 5], [30, 0], [80, 0], [-3, 30]])('with %i days left, by %i days', (left, possible) => {
    expect(daysToExtend(daysLater(now, left), now)).toBe(possible);
  });
  it('never past 30 days from today, and never shorter than it was', () => {
    expect(extendedEnd(daysLater(now, 20), 30, now)).toEqual(daysLater(now, 30));
    expect(extendedEnd(daysLater(now, 80), 30, now)).toEqual(daysLater(now, 80));
    expect(extendedEnd(daysLater(now, -5), 7, now)).toEqual(daysLater(now, 7));
  });
});

describe('what a coupon fits', () => {
  const coupon = { applicableTiers: ['featured'], applicableDurations: [30], minimumPurchaseAmount: 10 };
  it('checks tier, days and the least amount', () => {
    expect(couponMisfit(coupon, { tier: 'featured', duration: 30, price: 10 })).toBeNull();
    expect(couponMisfit(coupon, { tier: 'premium', duration: 30, price: 10 })).toMatch(/featured/);
    expect(couponMisfit(coupon, { tier: 'featured', duration: 7, price: 10 })).toMatch(/30 days/);
    expect(couponMisfit(coupon, { tier: 'featured', duration: 30, price: 9.99 })).toMatch(/10\.00/);
    expect(couponMisfit({}, { price: 0 })).toBeNull();
    expect(couponMisfit({ applicableDurations: [60, 90] }, { duration: 30, price: 10 })).toMatch(/30 days at most/);
    expect(couponMisfit({ applicableDurations: [15, 90] }, { duration: 30, price: 10 })).toMatch(/only valid for 15 days/);
  });
  it('gives a longer trial only from a trial coupon, and never a very long one', () => {
    expect(trialDaysOf({ discountType: 'fixed', discountValue: 0, description: '30 day trial' })).toBe(30);
    expect(trialDaysOf({ discountType: 'fixed', discountValue: 0, description: '999 day trial' })).toBe(30);
    expect(trialDaysOf({ discountType: 'fixed', discountValue: 5, description: '30 day trial' })).toBeNull();
    expect(daysLater(now, 7).toISOString()).toBe('2026-06-22T12:00:00.000Z');
  });
});
