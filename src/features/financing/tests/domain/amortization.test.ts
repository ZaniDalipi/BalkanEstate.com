import { describe, it, expect } from 'vitest';
import { buildSchedule, NO_EXTRAS } from '../../domain/amortization';
import { summarizeByYear, paymentDate } from '../../domain/scheduleSummary';
import { rateSegments } from '../../domain/rateStructure';
import { stressTest } from '../../domain/stressTest';
import { compareEarlyRepayment } from '../../domain/earlyRepayment';
import { scheduleCsv, CSV_COLUMNS } from '../../domain/scheduleCsv';

const fixed = rateSegments({ kind: 'fixed', annualRatePct: 3.2 }, 300);

function expectInvariants(rows: ReturnType<typeof buildSchedule>['rows'], principal: number) {
  const repaid = rows.reduce((s, r) => s + r.scheduledPrincipal + r.extraPrincipal, 0);
  expect(repaid).toBeCloseTo(principal, 6);
  expect(rows[rows.length - 1].closingBalance).toBeCloseTo(0, 6);
  for (const r of rows) {
    expect(r.closingBalance).toBeGreaterThanOrEqual(0);
    expect(r.closingBalance).toBeCloseTo(r.openingBalance - r.scheduledPrincipal - r.extraPrincipal, 6);
  }
}

describe('fixed-rate schedule', () => {
  const s = buildSchedule({ principal: 105600, months: 300, segments: fixed });
  it('has 300 instalments and matches the closed form', () => {
    expect(s.rows).toHaveLength(300);
    expect(s.rows[0].payment).toBeCloseTo(511.82100483, 7);
    expect(s.rows[0].interest).toBeCloseTo(281.6, 8);
    expect(s.totals.interest).toBeCloseTo(47946.30144901, 4);
    expectInvariants(s.rows, 105600);
  });
  it('total repayment = principal + interest', () => {
    expect(s.totals.totalPaid).toBeCloseTo(105600 + s.totals.interest, 6);
  });
  it('summarises 25 years', () => {
    const years = summarizeByYear(s.rows);
    expect(years).toHaveLength(25);
    expect(years[24].closingBalance).toBeCloseTo(0, 6);
    expect(years[24].cumulativeInterest).toBeCloseTo(s.totals.interest, 6);
  });
  it('adds recurring fees to every payment without touching principal', () => {
    const withFees = buildSchedule({ principal: 105600, months: 300, segments: fixed, monthlyFees: 10 });
    expect(withFees.totals.fees).toBeCloseTo(3000, 8);
    expect(withFees.totals.totalPaid).toBeCloseTo(105600 + withFees.totals.interest + 3000, 6);
  });
});

describe('fixed then variable', () => {
  const segments = rateSegments({ kind: 'mixed', initialRatePct: 3.2, fixedMonths: 120, laterRatePct: 5 }, 300);
  const s = buildSchedule({ principal: 105600, months: 300, segments });
  it('recalculates from the remaining principal after the fixed period', () => {
    expect(s.rows[0].payment).toBeCloseTo(511.82, 2);
    expect(s.rows[119].closingBalance).toBeCloseTo(73092.10, 2);
    expect(s.rows[120].payment).toBeCloseTo(578.01, 2);
    expect(s.rows[120].annualRatePct).toBe(5);
    expect(s.totals.interest).toBeCloseTo(59859.90, 1);
    expectInvariants(s.rows, 105600);
  });
  it('treats a fixed period covering the whole loan as fixed', () => {
    const all = rateSegments({ kind: 'mixed', initialRatePct: 3.2, fixedMonths: 300, laterRatePct: 9 }, 300);
    expect(all).toEqual([{ fromMonth: 1, annualRatePct: 3.2 }]);
  });
  it('applies a rate change after partial early repayment to the lower balance', () => {
    const extras = { ...NO_EXTRAS, oneTime: { month: 60, amount: 20000 }, strategy: 'reducePayment' as const };
    const e = buildSchedule({ principal: 105600, months: 300, segments, extras });
    expect(e.rows[120].payment).toBeLessThan(s.rows[120].payment);
    expect(e.rows).toHaveLength(300);
    expectInvariants(e.rows, 105600);
  });
});

describe('variable rate = reference + margin', () => {
  it('adds margin to the entered reference rate', () => {
    expect(rateSegments({ kind: 'variable', reference: 'EURIBOR_6M', referenceRatePct: 2.2, marginPct: 1 }, 300))
      .toEqual([{ fromMonth: 1, annualRatePct: 3.2 }]);
  });
});

describe('stress test', () => {
  it('from the start uses the whole loan', () => {
    const r = stressTest({ principal: 105600, annualRatePct: 3.2, months: 300, deltaPct: 1, afterMonths: 0 });
    expect(r.originalPayment).toBeCloseTo(511.82, 2);
    expect(r.simulatedPayment).toBeGreaterThan(r.originalPayment);
    expect(r.annualIncrease).toBeCloseTo(r.monthlyIncrease * 12, 8);
    expect(r.additionalInterest).toBeCloseTo(r.monthlyIncrease * 300, 6);
  });
  it('after a fixed period uses the outstanding balance and remaining months', () => {
    const r = stressTest({ principal: 105600, annualRatePct: 3.2, months: 300, deltaPct: 1.8, afterMonths: 120 });
    expect(r.balanceAtChange).toBeCloseTo(73092.10, 2);
    expect(r.remainingMonths).toBe(180);
    expect(r.simulatedPayment).toBeCloseTo(578.01, 2);
    expect(r.originalPayment).toBeCloseTo(511.82, 2);
  });
  it('a zero rise changes nothing', () => {
    expect(stressTest({ principal: 105600, annualRatePct: 3.2, months: 300, deltaPct: 0, afterMonths: 0 }).monthlyIncrease).toBe(0);
  });
});

describe('early repayment', () => {
  const base = { monthly: 0, monthlyFromMonth: 1, annual: 0, oneTime: null, feePct: 0 };
  it('caps a lump sum larger than the balance and stops the schedule', () => {
    const c = compareEarlyRepayment(105600, 300, fixed, { ...base, oneTime: { month: 12, amount: 1_000_000 } });
    expect(c.reduceTerm.months).toBe(12);
    expect(c.reduceTerm.extraPaid).toBeLessThan(105600);
    expect(c.reduceTerm.schedule.rows[11].closingBalance).toBe(0);
    expectInvariants(c.reduceTerm.schedule.rows, 105600);
  });
  it('shortening the term saves more interest than lowering the payment', () => {
    const c = compareEarlyRepayment(105600, 300, fixed, { ...base, monthly: 100 });
    expect(c.reduceTerm.months).toBeLessThan(300);
    // The falling instalment lets the constant extra clear the last months early.
    expect(c.reducePayment.months).toBeGreaterThan(c.reduceTerm.months);
    expect(c.reduceTerm.interestSaved).toBeGreaterThan(c.reducePayment.interestSaved);
    expect(c.reducePayment.interestSaved).toBeGreaterThan(0);
    expectInvariants(c.reduceTerm.schedule.rows, 105600);
    expectInvariants(c.reducePayment.schedule.rows, 105600);
  });
  it('lowers the instalment under the reduce-payment strategy', () => {
    const c = compareEarlyRepayment(105600, 300, fixed, { ...base, oneTime: { month: 24, amount: 10000 } });
    expect(c.reducePayment.paymentAfterFirstExtra).toBeLessThan(511.82);
    expect(c.reduceTerm.paymentAfterFirstExtra).toBeCloseTo(511.82, 2);
  });
  it('subtracts early-repayment fees from the savings', () => {
    const c = compareEarlyRepayment(105600, 300, fixed, { ...base, oneTime: { month: 24, amount: 10000 }, feePct: 1 });
    expect(c.reduceTerm.fees).toBeCloseTo(100, 8);
    expect(c.reduceTerm.netSavings).toBeCloseTo(c.reduceTerm.interestSaved - 100, 8);
  });
  it('counts annual extras once a year', () => {
    const c = compareEarlyRepayment(105600, 300, fixed, { ...base, annual: 1000 });
    expect(c.reduceTerm.schedule.rows[11].extraPrincipal).toBe(1000);
    expect(c.reduceTerm.schedule.rows[10].extraPrincipal).toBe(0);
  });
});

describe('dates and CSV', () => {
  it('rolls payment dates over the year end', () => {
    expect(paymentDate({ year: 2027, month: 11 }, 3)).toEqual({ year: 2028, month: 1 });
  });
  it('writes one header and one line per payment in EUR with two decimals', () => {
    const s = buildSchedule({ principal: 1200, months: 12, segments: [{ fromMonth: 1, annualRatePct: 0 }] });
    const headers = Object.fromEntries(CSV_COLUMNS.map((c) => [c, `${c} (EUR)`])) as Record<(typeof CSV_COLUMNS)[number], string>;
    const csv = scheduleCsv(s.rows, headers, { year: 2027, month: 1 }).trim().split('\n');
    expect(csv).toHaveLength(13);
    expect(csv[1]).toBe('1,2027-01,1200.00,0.00,100.00,0.00,0.00,100.00,1100.00,0');
  });
});
