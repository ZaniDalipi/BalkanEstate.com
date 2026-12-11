import { describe, it, expect } from 'vitest';
import { computeAffordability } from '../../domain/affordability';
import { defaultExpenses, summarizeExpenses, type ExpenseItem } from '../../domain/expenses';
import { financingTotals } from '../../domain/financingTotals';
import { calculateMortgage } from '../../domain/mortgage';
import { evaluateOffer, offerHighlights, type BankOffer } from '../../domain/offers';
import { costSegments } from '../../domain/costSegments';
import { rateSegments } from '../../domain/rateStructure';

const fixed32 = rateSegments({ kind: 'fixed', annualRatePct: 3.2 }, 300);

const base = calculateMortgage({ propertyPrice: 132000, downPayment: 26400, annualRatePct: 3.2, months: 300 });
const bases = { price: 132000, loan: base.principal, vatIncludedInPrice: false };

function withItem(patch: Partial<ExpenseItem> & Pick<ExpenseItem, 'id'>): ExpenseItem[] {
  return defaultExpenses().map((e) => (e.id === patch.id ? { ...e, enabled: true, ...patch } : e));
}

describe('affordability', () => {
  const input = {
    netIncome: 2000, otherIncome: 0, existingLoans: 100, otherDebts: 0, livingExpenses: 900, savingsTarget: 100,
    mortgagePayment: 511.82, maxDebtRatioPct: 40, annualRatePct: 3.2, months: 300, availableOwnMoney: 26400,
  };
  it('computes DTI and what is left', () => {
    const r = computeAffordability(input);
    expect(r.debtToIncomePct).toBeCloseTo((611.82 / 2000) * 100, 8);
    expect(r.remainingAfterDebts).toBeCloseTo(1388.18, 8);
    expect(r.remainingAfterLiving).toBeCloseTo(388.18, 8);
    expect(r.mortgageBudget).toBeCloseTo(700, 8);
    expect(r.fitsBudget).toBe(true);
  });
  it('reverses the formula into an indicative loan and property budget', () => {
    const r = computeAffordability(input);
    const expected = (700 * -Math.expm1(-300 * Math.log1p(3.2 / 1200))) / (3.2 / 1200);
    expect(r.indicativeLoan).toBeCloseTo(expected, 6);
    expect(r.indicativePropertyBudget).toBeCloseTo(expected + 26400, 6);
  });
  it('handles zero income without dividing by zero', () => {
    const r = computeAffordability({ ...input, netIncome: 0 });
    expect(r.debtToIncomePct).toBeNull();
    expect(r.mortgageBudget).toBe(0);
    expect(r.indicativeLoan).toBe(0);
    expect(r.fitsBudget).toBe(false);
  });
  it('gives no budget when existing debts exceed the chosen ratio', () => {
    const r = computeAffordability({ ...input, existingLoans: 1200 });
    expect(r.mortgageBudget).toBe(0);
    expect(r.fitsBudget).toBe(false);
  });
});

describe('expenses', () => {
  it('nothing is applied by default', () => {
    const s = summarizeExpenses(defaultExpenses(), bases);
    expect(s.any).toBe(false);
    expect(financingTotals(base, s, fixed32).totalPurchaseCostWithExpenses).toBeCloseTo(base.totalPurchaseCost, 8);
  });
  it('upfront fees add to the cash needed, not to the loan', () => {
    const s = summarizeExpenses(withItem({ id: 'notary', amount: { kind: 'fixed', eur: 1500 } }), bases);
    const t = financingTotals(base, s, fixed32);
    expect(t.upfrontCashRequired).toBe(27900);
    expect(t.financedPrincipal).toBe(105600);
    expect(t.totalPurchaseCostWithExpenses).toBeCloseTo(base.totalPurchaseCost + 1500, 6);
  });
  it('financed fees are repaid through the loan and never counted again as cash', () => {
    const s = summarizeExpenses(withItem({ id: 'bankProcessing', timing: 'financed', amount: { kind: 'percent', pct: 1, base: 'loan' } }), bases);
    const t = financingTotals(base, s, fixed32);
    expect(s.financed).toBeCloseTo(1056, 8);
    expect(t.financedPrincipal).toBeCloseTo(106656, 8);
    expect(t.upfrontCashRequired).toBe(26400);
    expect(t.totalPurchaseCostWithExpenses).toBeCloseTo(26400 + t.totalBankRepayment, 6);
    expect(t.totalBankRepayment).toBeCloseTo(t.financedPrincipal + t.totalInterest, 6);
    // Own money + the part of the loan that pays for the property = price.
    expect(base.downPayment + (t.financedPrincipal - s.financed)).toBe(132000);
  });
  it('recurring insurance is added monthly and over the loan', () => {
    const s = summarizeExpenses(withItem({ id: 'lifeInsurance', timing: 'annual', amount: { kind: 'fixed', eur: 240 } }), bases);
    const t = financingTotals(base, s, fixed32);
    expect(t.monthlyHousingPayment).toBeCloseTo(base.monthlyPayment + 20, 8);
    expect(t.recurringOverLoan).toBeCloseTo(6000, 8);
    expect(t.totalBorrowingCost).toBeCloseTo(base.totalInterest + 6000, 6);
  });
  it('does not add VAT already included in the price', () => {
    const items = withItem({ id: 'vat', amount: { kind: 'percent', pct: 18, base: 'price' } });
    expect(summarizeExpenses(items, { ...bases, vatIncludedInPrice: true }).upfront).toBe(0);
    expect(summarizeExpenses(items, bases).upfront).toBeCloseTo(23760, 8);
  });
  it('uses the rate structure for the totals', () => {
    const mixed = rateSegments({ kind: 'mixed', initialRatePct: 3.2, fixedMonths: 120, laterRatePct: 5 }, 300);
    const t = financingTotals(base, summarizeExpenses(defaultExpenses(), bases), mixed);
    expect(t.monthlyPayment).toBeCloseTo(511.82, 2);
    expect(t.laterMonthlyPayment).toBeCloseTo(578.01, 2);
    expect(t.totalInterest).toBeCloseTo(59859.90, 1);
    expect(financingTotals(base, summarizeExpenses(defaultExpenses(), bases), fixed32).laterMonthlyPayment).toBeNull();
  });
  it('ignores disabled and negative items', () => {
    const items = withItem({ id: 'legal', enabled: false, amount: { kind: 'fixed', eur: 900 } });
    const neg = withItem({ id: 'other', amount: { kind: 'fixed', eur: -50 } });
    expect(summarizeExpenses(items, bases).any).toBe(false);
    expect(summarizeExpenses(neg, bases).upfront).toBe(0);
  });
});

describe('bank offers', () => {
  const offer = (patch: Partial<BankOffer>): BankOffer => ({
    id: 'a', bankName: 'A', loanAmount: 105600, years: 25, initialRatePct: 3.2, fixedYears: 25, laterRatePct: null,
    aprcPct: null, upfrontFees: 0, monthlyFees: 0, annualInsurance: 0, earlyRepaymentTerms: '', ...patch,
  });
  it('evaluates a fully fixed offer like the simple calculator', () => {
    const r = evaluateOffer(offer({}), 132000);
    expect(r.initialPayment).toBeCloseTo(511.82, 2);
    expect(r.paymentAfterFixed).toBeNull();
    expect(r.upfrontPayment).toBe(26400);
    expect(r.totalPurchaseCost).toBeCloseTo(179946.30, 1);
  });
  it('evaluates a mixed offer from the outstanding balance', () => {
    const r = evaluateOffer(offer({ fixedYears: 10, laterRatePct: 5 }), 132000);
    expect(r.paymentAfterFixed).toBeCloseTo(578.01, 2);
    expect(r.potentialIncrease).toBeCloseTo(578.01 - 511.82, 1);
    expect(r.totalInterest).toBeCloseTo(59859.90, 1);
  });
  it('highlights objective attributes only', () => {
    const offers = [
      offer({ id: 'a', initialRatePct: 3.0, fixedYears: 5, laterRatePct: 6 }),
      offer({ id: 'b', initialRatePct: 3.4 }),
    ];
    const results = offers.map((o) => evaluateOffer(o, 132000));
    const h = offerHighlights(offers, results);
    expect(h.lowestInitialPayment).toEqual(['a']);
    expect(h.lowestTotalCost).toEqual(['b']);
    expect(h.longestFixedPeriod).toEqual(['b']);
    expect(Object.keys(h)).not.toContain('best');
  });
});

describe('cost segments', () => {
  it('splits the total cost with financing', () => {
    const { total, segments } = costSegments({ ownMoney: 26400, principal: 105600, interest: base.totalInterest, expenses: 0 });
    expect(total).toBeCloseTo(179946.30, 1);
    expect(segments.map((s) => s.id)).toEqual(['ownMoney', 'principal', 'interest']);
    expect(segments.reduce((s, x) => s + x.sharePct, 0)).toBeCloseTo(100, 8);
  });
});
