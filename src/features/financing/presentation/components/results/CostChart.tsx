import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import CostDonut from './CostDonut';
import { SEGMENT_COLOR } from './segmentColors';
import { GLASS_CARD } from '../glassStyles';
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
    <figure className={`${GLASS_CARD} flex flex-col items-center gap-5 p-4 @2xl:flex-row @2xl:justify-center @2xl:gap-8`}>
      <CostDonut
        segments={segments}
        centerLabel={t('financing.chart.center', { defaultValue: 'Total cost with financing' })}
        centerValue={fmt.eur(total)}
        describe={describe}
      />
      <figcaption className="w-full @2xl:w-auto @2xl:min-w-64">
        <ul className="space-y-1">
          {segments.map((s) => (
            <li key={s.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2.5 rounded-xl px-2 py-1.5 text-sm">
              <span aria-hidden="true" className="h-3 w-3 rounded-full ring-2 ring-white" style={{ backgroundColor: SEGMENT_COLOR[s.id] }} />
              <span className="text-neutral-800">{labels[s.id]}</span>
              <span className="text-right tabular-nums">
                <span className="block font-bold text-neutral-900">{fmt.eur(s.amount)}</span>
                <span className="block text-xs text-neutral-500">{fmt.pct(s.sharePct)}</span>
              </span>
            </li>
          ))}
        </ul>
      </figcaption>
    </figure>
  );
};

export default CostChart;
