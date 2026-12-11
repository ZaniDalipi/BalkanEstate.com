import React from 'react';
import { useTranslation } from 'react-i18next';
import type { EarlyRepaymentComparison, EarlyRepaymentOutcome } from '../../../domain/earlyRepayment';
import type { ExtraStrategy } from '../../../domain/amortization';
import type { EurFormatter } from '../../hooks/useEurFormat';

interface Props {
  comparison: EarlyRepaymentComparison;
  fmt: EurFormatter;
  selected: ExtraStrategy;
}

const EarlyRepaymentResults: React.FC<Props> = ({ comparison, fmt, selected }) => {
  const { t } = useTranslation('calculators');
  const duration = (months: number) => t('financing.early.duration', {
    years: Math.floor(months / 12), months: months % 12, defaultValue: '{{years}} yrs {{months}} mo',
  });
  const rows: Array<[string, (o: EarlyRepaymentOutcome) => string]> = [
    [t('financing.early.newDuration', { defaultValue: 'Repayment period' }), (o) => duration(o.months)],
    [t('financing.early.newPayment', { defaultValue: 'Monthly payment after the first extra payment' }), (o) => fmt.eur2(o.paymentAfterFirstExtra)],
    [t('financing.early.interestSaved', { defaultValue: 'Interest saved' }), (o) => fmt.eur(o.interestSaved)],
    [t('financing.early.extraPaid', { defaultValue: 'Extra amounts paid' }), (o) => fmt.eur(o.extraPaid)],
    [t('financing.early.fees', { defaultValue: 'Early repayment fees' }), (o) => fmt.eur(o.fees)],
    [t('financing.early.net', { defaultValue: 'Net savings after fees' }), (o) => fmt.eur(o.netSavings)],
  ];
  const cols: Array<[ExtraStrategy, string, EarlyRepaymentOutcome]> = [
    ['reduceTerm', t('financing.early.reduceTerm', { defaultValue: 'Keep the payment, finish sooner' }), comparison.reduceTerm],
    ['reducePayment', t('financing.early.reducePayment', { defaultValue: 'Keep the period, pay less each month' }), comparison.reducePayment],
  ];
  return (
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={t('financing.early.resultsTitle', { defaultValue: 'Early repayment results' })}>
      <table className="w-full min-w-[420px] text-sm">
        <thead>
          <tr className="text-xs text-neutral-600">
            <th scope="col" className="py-2 text-left font-semibold">
              {t('financing.early.without', { duration: duration(comparison.baseline.rows.length), defaultValue: 'Without extra payments: {{duration}}' })}
            </th>
            {cols.map(([key, label]) => (
              <th key={key} scope="col" className={`py-2 px-2 text-right font-semibold ${key === selected ? 'text-primary' : ''}`}>{label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, value]) => (
            <tr key={label} className="border-t border-neutral-200">
              <th scope="row" className="py-2 text-left font-normal text-neutral-700">{label}</th>
              {cols.map(([key, , o]) => <td key={key} className="py-2 px-2 text-right font-semibold tabular-nums text-neutral-900">{value(o)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default EarlyRepaymentResults;
