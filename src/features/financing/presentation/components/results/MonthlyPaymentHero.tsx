import React from 'react';
import { useTranslation } from 'react-i18next';
import type { FinancingModel } from '../../hooks/useFinancingModel';
import type { EurFormatter } from '../../hooks/useEurFormat';

/** The headline: what the buyer pays the bank every month. */
const MonthlyPaymentHero: React.FC<{ model: FinancingModel; fmt: EurFormatter }> = ({ model, fmt }) => {
  const { t } = useTranslation('calculators');
  const { totals, result, segments, expenses } = model;
  const years = result.months / 12;
  if (totals.financedPrincipal === 0) {
    return (
      <div className="text-center py-4">
        <p className="text-base font-semibold text-neutral-700">{t('financing.hero.title', { defaultValue: 'Your estimated monthly payment' })}</p>
        <p className="mt-2 text-2xl font-extrabold text-emerald-700">{t('financing.down.noLoan', { defaultValue: 'No bank loan required.' })}</p>
      </div>
    );
  }
  const change = segments[1];
  return (
    <div className="text-center" aria-live="polite">
      <p className="text-base font-semibold text-neutral-700">{t('financing.hero.title', { defaultValue: 'Your estimated monthly payment' })}</p>
      <p className="mt-1 text-5xl sm:text-6xl font-extrabold tracking-tight text-primary tabular-nums break-words">
        {fmt.eur(totals.monthlyPayment)}
      </p>
      <p className="mt-1 text-base text-neutral-700">
        {t('financing.hero.every', { count: years, defaultValue: 'Every month for {{count}} years' })}
      </p>
      <p className="text-sm text-neutral-600">
        {t('financing.hero.payments', { count: result.months, defaultValue: '{{count}} monthly payments' })}
        {' · '}
        {t('financing.hero.exact', { amount: fmt.eur2(totals.monthlyPayment), defaultValue: 'exactly {{amount}}' })}
      </p>
      {change && totals.laterMonthlyPayment !== null && (
        <p className="mt-2 inline-block rounded-lg bg-amber-50 px-3 py-1.5 text-sm text-amber-900">
          {t('financing.hero.later', {
            year: Math.floor((change.fromMonth - 1) / 12) + 1,
            amount: fmt.eur2(totals.laterMonthlyPayment),
            defaultValue: 'From year {{year}}: about {{amount}} at your assumed rate',
          })}
        </p>
      )}
      {expenses.monthlyEquivalent > 0 && (
        <p className="mt-2 text-sm text-neutral-700">
          {t('financing.hero.withRecurring', {
            amount: fmt.eur2(totals.monthlyHousingPayment),
            defaultValue: 'With the recurring costs you entered: {{amount}} per month',
          })}
        </p>
      )}
    </div>
  );
};

export default MonthlyPaymentHero;
