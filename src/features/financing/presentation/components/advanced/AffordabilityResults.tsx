import React from 'react';
import { useTranslation } from 'react-i18next';
import Figure from './Figure';
import type { AffordabilityResult } from '../../../domain/affordability';
import type { EurFormatter } from '../../hooks/useEurFormat';

const AffordabilityResults: React.FC<{ result: AffordabilityResult; fmt: EurFormatter }> = ({ result: r, fmt }) => {
  const { t } = useTranslation('calculators');
  return (
    <div className="space-y-2">
      <p className={`rounded-xl px-3 py-2 text-sm font-semibold ${r.fitsBudget ? 'bg-emerald-50 text-emerald-900' : 'bg-amber-50 text-amber-900'}`} role="status">
        {r.fitsBudget
          ? t('financing.afford.fits', { defaultValue: 'Monthly budget comparison: the payment is within the limit you chose.' })
          : t('financing.afford.exceeds', { defaultValue: 'Monthly budget comparison: the payment is above the limit you chose.' })}
      </p>
      <dl className="divide-y divide-neutral-100">
        <Figure label={t('financing.afford.combined', { defaultValue: 'Combined net monthly income' })} value={fmt.eur(r.combinedIncome)} />
        <Figure label={t('financing.afford.currentDebts', { defaultValue: 'Current debt payments' })} value={fmt.eur(r.currentDebts)} />
        <Figure label={t('financing.afford.withMortgage', { defaultValue: 'All debt payments with this mortgage' })} value={fmt.eur(r.totalDebtsWithMortgage)} />
        <Figure label={t('financing.afford.dti', { defaultValue: 'Debt-to-income ratio' })} value={r.debtToIncomePct === null ? '—' : fmt.pct(r.debtToIncomePct)} strong />
        <Figure label={t('financing.afford.afterDebts', { defaultValue: 'Left after debt payments' })} value={fmt.eur(r.remainingAfterDebts)} />
        <Figure label={t('financing.afford.afterLiving', { defaultValue: 'Left after living expenses and savings' })} value={fmt.eur(r.remainingAfterLiving)} />
        <Figure label={t('financing.afford.budget', { defaultValue: 'Monthly mortgage budget under your limit' })} value={fmt.eur(r.mortgageBudget)} />
        <Figure label={t('financing.afford.capacity', { defaultValue: 'Estimated financing capacity' })} value={fmt.eur(r.indicativeLoan)} strong />
        <Figure label={t('financing.afford.propertyBudget', { defaultValue: 'Indicative property budget (capacity + own money)' })} value={fmt.eur(r.indicativePropertyBudget)} />
      </dl>
      {r.mortgageBudget === 0 && (
        <p className="text-sm text-neutral-700">
          {t('financing.afford.noRoom', { defaultValue: 'Your current debts already use the share you chose. Try a longer period, more own money, or a different limit.' })}
        </p>
      )}
      <p className="text-xs text-neutral-700">{t('financing.afford.costsSeparate', { defaultValue: 'Additional purchase costs are not included in the property budget.' })}</p>
    </div>
  );
};

export default AffordabilityResults;
