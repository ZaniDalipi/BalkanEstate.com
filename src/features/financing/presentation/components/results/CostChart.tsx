import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import CostDonut from './CostDonut';
import { SEGMENT_COLOR } from './segmentColors';
import { costSegments, type CostSegment, type CostSegmentId } from '../../../domain/costSegments';
import type { FinancingModel } from '../../hooks/useFinancingModel';
import type { EurFormatter } from '../../hooks/useEurFormat';

/** Donut plus a text legend with the same amounts and shares. */
const CostChart: React.FC<{ model: FinancingModel; fmt: EurFormatter }> = ({ model, fmt }) => {
  const { t } = useTranslation('calculators');
  const { result, totals, expenses } = model;
  const { total, segments } = useMemo(() => costSegments({
    ownMoney: result.downPayment,
    principal: result.principal,
    interest: totals.totalInterest,
    expenses: expenses.upfront + expenses.financed + totals.recurringOverLoan,
  }), [result, totals, expenses]);
  const labels: Record<CostSegmentId, string> = {
    ownMoney: t('financing.segments.ownMoney', { defaultValue: 'Your own money' }),
    principal: t('financing.segments.principal', { defaultValue: 'Borrowed money' }),
    interest: t('financing.segments.interest', { defaultValue: 'Bank interest' }),
    expenses: t('financing.segments.expenses', { defaultValue: 'Additional expenses' }),
  };
  const describe = (s: CostSegment) => `${labels[s.id]}: ${fmt.eur(s.amount)} (${fmt.pct(s.sharePct)})`;
  return (
    <figure className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center sm:gap-8">
      <CostDonut
        segments={segments}
        centerLabel={t('financing.chart.center', { defaultValue: 'Total cost with financing' })}
        centerValue={fmt.eur(total)}
        describe={describe}
      />
      <figcaption className="w-full sm:w-auto">
        <ul className="space-y-2">
          {segments.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-4 text-sm">
              <span className="flex items-center gap-2 text-neutral-800">
                <span aria-hidden="true" className="h-3 w-3 rounded-full flex-shrink-0" style={{ backgroundColor: SEGMENT_COLOR[s.id] }} />
                {labels[s.id]}
              </span>
              <span className="text-right tabular-nums">
                <span className="font-semibold text-neutral-900">{fmt.eur(s.amount)}</span>
                <span className="ml-2 text-neutral-600">{fmt.pct(s.sharePct)}</span>
              </span>
            </li>
          ))}
        </ul>
      </figcaption>
    </figure>
  );
};

export default CostChart;
