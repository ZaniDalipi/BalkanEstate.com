import React from 'react';
import { useTranslation } from 'react-i18next';
import type { FinancingModel } from '../../hooks/useFinancingModel';
import type { EurFormatter } from '../../hooks/useEurFormat';

/** Every figure, and the same story in one plain sentence. */
const CostBreakdown: React.FC<{ model: FinancingModel; fmt: EurFormatter }> = ({ model, fmt }) => {
  const { t } = useTranslation('calculators');
  const { result, totals, expenses } = model;
  const rows: Array<[string, string, boolean?]> = [
    [t('financing.breakdown.price', { defaultValue: 'Property price' }), fmt.eur(result.propertyPrice)],
    [t('financing.breakdown.own', { defaultValue: 'Your own money' }), fmt.eur(result.downPayment)],
    [t('financing.breakdown.loan', { defaultValue: 'Bank loan' }), fmt.eur(totals.financedPrincipal)],
    [t('financing.breakdown.payment', { defaultValue: 'Monthly payment' }), fmt.eur2(totals.monthlyPayment)],
    [t('financing.breakdown.interest', { defaultValue: 'Total interest' }), fmt.eur(totals.totalInterest)],
    [t('financing.breakdown.repaid', { defaultValue: 'Total repaid to the bank' }), fmt.eur(totals.totalBankRepayment)],
  ];
  if (expenses.upfront > 0) rows.push([t('financing.breakdown.upfrontExpenses', { defaultValue: 'Expenses paid upfront' }), fmt.eur(expenses.upfront)]);
  if (expenses.financed > 0) rows.push([t('financing.breakdown.financedExpenses', { defaultValue: 'Expenses added to the loan (included above)' }), fmt.eur(expenses.financed)]);
  if (totals.recurringOverLoan > 0) rows.push([t('financing.breakdown.recurring', { defaultValue: 'Recurring costs over the loan' }), fmt.eur(totals.recurringOverLoan)]);
  rows.push([t('financing.breakdown.total', { defaultValue: 'Total purchase cost with financing' }), fmt.eur(totals.totalPurchaseCostWithExpenses), true]);

  return (
    <section aria-labelledby="financing-breakdown-title" className="space-y-3">
      <h3 id="financing-breakdown-title" className="text-base font-bold text-neutral-900">
        {t('financing.breakdown.title', { defaultValue: 'Full breakdown' })}
      </h3>
      <dl className="divide-y divide-neutral-200 rounded-2xl border border-neutral-200 bg-white/80">
        {rows.map(([label, value, strong]) => (
          <div key={label} className={`flex items-baseline justify-between gap-4 px-4 py-2.5 ${strong ? 'bg-neutral-50' : ''}`}>
            <dt className={`text-sm ${strong ? 'font-bold text-neutral-900' : 'text-neutral-700'}`}>{label}</dt>
            <dd className={`text-right tabular-nums ${strong ? 'text-base font-bold' : 'text-sm font-semibold'} text-neutral-900`}>{value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm leading-relaxed text-neutral-800">
        {t('financing.breakdown.story', {
          price: fmt.eur(result.propertyPrice), own: fmt.eur(result.downPayment), loan: fmt.eur(totals.financedPrincipal),
          count: result.months / 12, interest: fmt.eur(totals.totalInterest),
          defaultValue: 'You are buying a property worth {{price}}. You pay {{own}} yourself and borrow {{loan}} from the bank. Over {{count}} years, you pay about {{interest}} in interest.',
        })}
      </p>
    </section>
  );
};

export default CostBreakdown;
