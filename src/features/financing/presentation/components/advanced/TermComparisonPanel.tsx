import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { compareTerms } from '../../../domain/termComparison';
import { Note } from './Figure';
import type { PanelProps } from './panelTypes';

/** Same price, own money and rate over 10–30 years. Nothing is called "best". */
const TermComparisonPanel: React.FC<PanelProps> = ({ model, fmt, form }) => {
  const { t } = useTranslation('calculators');
  const rows = useMemo(() => compareTerms(model.input), [model.input]);
  const signed = (v: number) => (Math.abs(v) < 0.005 ? '—' : `${v > 0 ? '+' : '−'}${fmt.eur(Math.abs(v))}`);
  const yearsLabel = (y: number) => t('financing.term.nYears', { count: y, defaultValue: '{{count}} years' });
  return (
    <div className="space-y-3">
      <Note>{t('financing.compare.explain', { defaultValue: 'Choosing a longer repayment period reduces your monthly payment, but generally increases the total interest you pay.' })}</Note>
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={t('financing.compare.title', { defaultValue: 'Compare repayment periods' })}>
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="text-left text-xs text-neutral-600">
              <th scope="col" className="py-2 pr-2 font-semibold">{t('financing.compare.period', { defaultValue: 'Period' })}</th>
              <th scope="col" className="py-2 px-2 text-right font-semibold">{t('financing.breakdown.payment', { defaultValue: 'Monthly payment' })}</th>
              <th scope="col" className="py-2 px-2 text-right font-semibold">{t('financing.breakdown.interest', { defaultValue: 'Total interest' })}</th>
              <th scope="col" className="py-2 px-2 text-right font-semibold">{t('financing.breakdown.repaid', { defaultValue: 'Total repaid to the bank' })}</th>
              <th scope="col" className="py-2 px-2 text-right font-semibold">{t('financing.compare.vsSelected', { defaultValue: 'Total cost vs. your choice' })}</th>
              <th scope="col"><span className="sr-only">{t('financing.compare.action', { defaultValue: 'Action' })}</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.years} className={`border-t border-neutral-200 ${r.isSelected ? 'bg-primary/5' : ''}`}>
                <th scope="row" className={`py-2 pr-2 text-left font-semibold ${r.isSelected ? 'text-primary' : 'text-neutral-900'}`}>
                  {yearsLabel(r.years)}
                  {r.isSelected && <span className="ml-1 text-xs font-medium">({t('financing.compare.selected', { defaultValue: 'your choice' })})</span>}
                </th>
                <td className="py-2 px-2 text-right tabular-nums">{fmt.eur2(r.result.monthlyPayment)}</td>
                <td className="py-2 px-2 text-right tabular-nums">{fmt.eur(r.result.totalInterest)}</td>
                <td className="py-2 px-2 text-right tabular-nums">{fmt.eur(r.result.totalBankRepayment)}</td>
                <td className="py-2 px-2 text-right tabular-nums">{signed(r.diffTotalCost)}</td>
                <td className="py-1 pl-2 text-right">
                  {!r.isSelected && (
                    <button
                      type="button"
                      onClick={() => form.setYears(r.years)}
                      className="min-h-[44px] rounded-full px-3 text-xs font-semibold text-primary hover:bg-primary/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                      aria-label={t('financing.compare.useAria', { period: yearsLabel(r.years), defaultValue: 'Use {{period}} in the calculator' })}
                    >
                      {t('financing.compare.use', { defaultValue: 'Use' })}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default TermComparisonPanel;
