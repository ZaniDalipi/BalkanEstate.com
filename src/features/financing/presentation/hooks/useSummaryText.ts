import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { FinancingModel } from './useFinancingModel';
import type { EurFormatter } from './useEurFormat';

/** A plain-text financing summary to paste anywhere. No income or debts. */
export function useSummaryText(fmt: EurFormatter) {
  const { t } = useTranslation('calculators');
  return useCallback((m: FinancingModel) => [
    t('financing.summary.heading', { defaultValue: 'Home financing estimate (EUR)' }),
    `${t('financing.breakdown.price', { defaultValue: 'Property price' })}: ${fmt.eur(m.result.propertyPrice)}`,
    `${t('financing.breakdown.own', { defaultValue: 'Your own money' })}: ${fmt.eur(m.result.downPayment)} (${fmt.pct(m.result.downPaymentPct)})`,
    `${t('financing.breakdown.loan', { defaultValue: 'Bank loan' })}: ${fmt.eur(m.totals.financedPrincipal)}`,
    `${t('financing.rate.label', { defaultValue: 'Annual bank interest rate (%)' })}: ${fmt.pct(m.input.annualRatePct)}`,
    `${t('financing.term.label', { defaultValue: 'How many years will you repay the loan?' })} ${m.input.months / 12}`,
    `${t('financing.breakdown.payment', { defaultValue: 'Monthly payment' })}: ${fmt.eur2(m.totals.monthlyPayment)}`,
    `${t('financing.breakdown.interest', { defaultValue: 'Total interest' })}: ${fmt.eur(m.totals.totalInterest)}`,
    `${t('financing.breakdown.repaid', { defaultValue: 'Total repaid to the bank' })}: ${fmt.eur(m.totals.totalBankRepayment)}`,
    `${t('financing.breakdown.total', { defaultValue: 'Total purchase cost with financing' })}: ${fmt.eur(m.totals.totalPurchaseCostWithExpenses)}`,
    '',
    t('financing.disclaimer', { defaultValue: 'This calculator provides an illustrative estimate in euros. Actual loan payments, interest rates, fees, exchange-rate exposure and eligibility depend on your bank and loan agreement. Future variable interest rates are not guaranteed.' }),
  ].join('\n'), [t, fmt]);
}
