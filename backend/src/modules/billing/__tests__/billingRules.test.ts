process.env.SKIP_TEST_DB = 'true';
import { agencyPlanRuns, agencyYearEnd } from '../domain/agencyYear';
import { ownershipProblem } from '../domain/codeRules';
import { fromMinor, toMinor } from '../domain/money';
import { canMove, statesBefore } from '../domain/orderState';
import { judgeNotice, type PayseraNotice } from '../domain/payseraNotice';
import { CANCELED_BY_USER, canUndoCancellation, isSellablePlan, periodBefore, periodEnd, renewalStart } from '../domain/plan';
import { discountMinor, quoteFor } from '../domain/quote';
import { fromApple, fromGoogle, isComplete } from '../domain/storePurchase';

const DAY = 86_400_000;
const now = new Date('2026-06-15T12:00:00Z');
const inDays = (days: number) => new Date(now.getTime() + days * DAY);

describe('money', () => {
  it('counts in whole cents', () => {
    expect(toMinor(0.1 + 0.2)).toBe(30);
    expect(toMinor(19.99)).toBe(1999);
    expect(fromMinor(1999)).toBe(19.99);
  });
  it.each([NaN, Infinity, -1, 1e20])('refuses %p', (value) => expect(() => toMinor(value)).toThrow(RangeError));
});

describe('quote', () => {
  it('takes a percentage or a fixed amount off, and never more than the price', () => {
    expect(quoteFor({ price: 12.99 }, { discountType: 'percentage', discountValue: 20 })).toEqual({ listMinor: 1299, discountMinor: 260, payableMinor: 1039, currency: 'EUR' });
    expect(discountMinor(1000, { discountType: 'fixed', discountValue: 500 })).toBe(1000);
    expect(discountMinor(1000, { discountType: 'percentage', discountValue: 900 })).toBe(1000);
  });
  it('honours the largest discount and ignores nonsense', () => {
    expect(discountMinor(10_000, { discountType: 'percentage', discountValue: 50, maxDiscountAmount: 10 })).toBe(1000);
    expect(discountMinor(1000, { discountType: 'fixed', discountValue: -5 })).toBe(0);
    expect(discountMinor(1000, { discountType: 'percentage', discountValue: NaN })).toBe(0);
  });
});

describe('plans', () => {
  const plan = { productId: 'seller_pro_monthly', type: 'subscription', tier: 'pro', billingPeriod: 'monthly', isActive: true };
  it('sells plans only: no residence pass, no featuring, nothing inactive', () => {
    expect(isSellablePlan(plan)).toBe(true);
    expect(isSellablePlan({ ...plan, isActive: false })).toBe(false);
    expect(isSellablePlan({ ...plan, type: 'consumable' })).toBe(false);
    expect(isSellablePlan({ ...plan, tier: 'residence' })).toBe(false);
    expect(isSellablePlan({ ...plan, productId: 'featured_agency_monthly' })).toBe(false);
  });
  it('ends a period on a day that exists', () => {
    expect(periodEnd(new Date(2027, 0, 31), 'monthly')).toEqual(new Date(2027, 1, 28));
    expect(periodEnd(new Date(2028, 1, 29), 'yearly')).toEqual(new Date(2029, 1, 28));
    expect(periodBefore(new Date(2027, 5, 15), 'monthly')).toEqual(new Date(2027, 4, 15));
  });
  it('renews from the end of the paid time', () => {
    expect(renewalStart(now, inDays(5))).toEqual(inDays(5));
    expect(renewalStart(now, inDays(-5))).toBe(now);
  });
  it('undoes only a cancellation of the person, within the paid time', () => {
    expect(canUndoCancellation({ status: 'pending_cancellation', expirationDate: inDays(1) }, now)).toBe(true);
    expect(canUndoCancellation({ status: 'canceled', cancellationReason: CANCELED_BY_USER, expirationDate: inDays(1) }, now)).toBe(true);
    expect(canUndoCancellation({ status: 'canceled', cancellationReason: 'admin', expirationDate: inDays(1) }, now)).toBe(false);
    expect(canUndoCancellation({ status: 'pending_cancellation', expirationDate: inDays(-1) }, now)).toBe(false);
    expect(canUndoCancellation({ status: 'refunded', expirationDate: inDays(1) }, now)).toBe(false);
  });
});

describe('order states', () => {
  it('never grants or refunds an order twice', () => {
    expect(canMove('fulfilled', 'paid')).toBe(false);
    expect(canMove('refunded', 'fulfilled')).toBe(false);
    expect(canMove('created', 'fulfilled')).toBe(false);
    expect(statesBefore('refunded')).toEqual(['fulfilled', 'review']);
  });
  it('honours a payment that arrives late', () => expect(canMove('expired', 'paid')).toBe(true));
});

describe('payment messages', () => {
  const notice: PayseraNotice = { projectId: '1', orderId: 'o', status: 1, paidMinor: 1299, paidCurrency: 'EUR', test: false, requestId: 'r' };
  const expected = { projectId: '1', amountMinor: 1299, currency: 'EUR', allowTest: false };
  const verdict = (change: Partial<PayseraNotice>) => judgeNotice({ ...notice, ...change }, expected);
  it('is paid only when project, amount and currency fit', () => {
    expect(verdict({})).toEqual({ kind: 'paid' });
    expect(verdict({ paidMinor: 1 })).toEqual({ kind: 'mismatch', reason: 'amount' });
    expect(verdict({ paidCurrency: 'RSD' })).toEqual({ kind: 'mismatch', reason: 'currency' });
    expect(verdict({ projectId: '2' }).kind).toBe('ignored');
    expect(judgeNotice(notice, { ...expected, projectId: '' }).kind).toBe('ignored');
    expect(verdict({ test: true })).toEqual({ kind: 'ignored', reason: 'test_payment' });
  });
  it('does not take an accepted payment for an executed one', () => {
    expect(verdict({ status: 2 }).kind).toBe('pending');
    expect(verdict({ status: 0 }).kind).toBe('failed');
    expect(verdict({ status: 3 }).kind).toBe('ignored');
    expect(verdict({ status: NaN }).kind).toBe('ignored');
  });
});

describe('whose code', () => {
  it('keeps residence codes and game rewards where they belong', () => {
    expect(ownershipProblem({ source: 'residence' }, 'a')?.code).toBe('CODE_OTHER_PRODUCT');
    expect(ownershipProblem({ source: 'gamification', createdBy: 'a' }, 'b')?.code).toBe('CODE_OTHER_ACCOUNT');
    expect(ownershipProblem({ source: 'gamification', createdBy: 'a' }, 'a')).toBeNull();
    expect(ownershipProblem({ source: 'admin' }, 'a')).toBeNull();
  });
});

describe('agency year', () => {
  it('lasts 365 days and runs only while it is active', () => {
    expect(agencyYearEnd(now)).toEqual(inDays(365));
    expect(agencyPlanRuns({ subscription: { status: 'active', expiresAt: inDays(1) } }, now)).toBe(true);
    expect(agencyPlanRuns({ subscription: { status: 'active', expiresAt: inDays(-1) } }, now)).toBe(false);
    expect(agencyPlanRuns({ subscription: { status: 'canceled', expiresAt: inDays(1) } }, now)).toBe(false);
    expect(agencyPlanRuns(null, now)).toBe(false);
  });
});

describe('store purchases', () => {
  it('reads what Google says', () => {
    const answer = { orderId: 'GPA.1', startTimeMillis: String(+now), expiryTimeMillis: String(+inDays(30)), priceAmountMicros: '12990000', priceCurrencyCode: 'EUR', autoRenewing: true, paymentState: 1 };
    expect(fromGoogle(answer, 'token', 'sku', now)).toMatchObject({ state: 'active', price: 12.99, paymentId: 'GPA.1', autoRenewing: true });
    expect(fromGoogle({ ...answer, paymentState: 0 }, 'token', 'sku', now).state).toBe('pending');
    expect(fromGoogle(answer, 'token', 'sku', inDays(31)).state).toBe('ended');
  });
  it('reads what Apple says, with prices in thousandths', () => {
    const transaction = { transactionId: '2', originalTransactionId: '1', productId: 'p', purchaseDate: +now, expiresDate: +inDays(30), price: 12_990, currency: 'EUR' };
    expect(fromApple(transaction, true, now)).toMatchObject({ key: '1', paymentId: '2', state: 'active', price: 12.99 });
    expect(fromApple({ ...transaction, revocationDate: +now }, true, now).state).toBe('refunded');
    expect(isComplete(fromApple(transaction))).toBe(true);
    expect(isComplete(fromApple({ productId: 'p' }))).toBe(false);
  });
});
