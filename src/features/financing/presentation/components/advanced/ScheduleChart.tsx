import React from 'react';
import { useTranslation } from 'react-i18next';
import type { YearSummary } from '../../../domain/scheduleSummary';
import type { EurFormatter } from '../../hooks/useEurFormat';
import { SEGMENT_COLOR } from '../results/segmentColors';

const W = 320;
const H = 140;
const PAD = 4;

/**
 * Per year: principal and interest paid (stacked bars, left scale) and the
 * loan still owed and interest paid so far (lines, right scale).
 */
const ScheduleChart: React.FC<{ years: YearSummary[]; fmt: EurFormatter }> = ({ years, fmt }) => {
  const { t } = useTranslation('calculators');
  if (years.length === 0) return null;
  const barMax = Math.max(...years.map((y) => y.principal + y.interest), 1);
  const lineMax = Math.max(years[0].closingBalance + years[0].principal, years[years.length - 1].cumulativeInterest, 1);
  const step = (W - PAD * 2) / years.length;
  const x = (i: number) => PAD + i * step + step / 2;
  const yBar = (v: number) => (v / barMax) * (H - PAD * 2);
  const yLine = (v: number) => H - PAD - (v / lineMax) * (H - PAD * 2);
  const path = (pick: (y: YearSummary) => number) => years.map((y, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${yLine(pick(y)).toFixed(1)}`).join(' ');
  const last = years[years.length - 1];
  const summary = t('financing.schedule.chartSummary', {
    count: years.length, interest: fmt.eur(last.cumulativeInterest),
    defaultValue: 'Over {{count}} years the loan falls to zero while {{interest}} of interest is paid in total.',
  });
  const legend = [
    { label: t('financing.schedule.principalPaid', { defaultValue: 'Principal paid per year' }), color: SEGMENT_COLOR.principal, line: false },
    { label: t('financing.schedule.interestPaid', { defaultValue: 'Interest paid per year' }), color: SEGMENT_COLOR.interest, line: false },
    { label: t('financing.schedule.balance', { defaultValue: 'Loan still owed' }), color: '#2D3748', line: true },
    { label: t('financing.schedule.cumulative', { defaultValue: 'Interest paid so far' }), color: '#B45309', line: true },
  ];
  return (
    <figure className="space-y-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-40 w-full" role="img" aria-label={summary} preserveAspectRatio="none">
        {years.map((y, i) => {
          const bw = Math.max(1, step * 0.7);
          const hp = yBar(y.principal);
          const hi = yBar(y.interest);
          return (
            <g key={y.year}>
              <rect x={x(i) - bw / 2} y={H - PAD - hp} width={bw} height={hp} fill={SEGMENT_COLOR.principal} opacity="0.35" />
              <rect x={x(i) - bw / 2} y={H - PAD - hp - hi} width={bw} height={hi} fill={SEGMENT_COLOR.interest} opacity="0.55" />
            </g>
          );
        })}
        <path d={path((y) => y.closingBalance)} fill="none" stroke="#2D3748" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        <path d={path((y) => y.cumulativeInterest)} fill="none" stroke="#B45309" strokeWidth="2" strokeDasharray="4 3" vectorEffect="non-scaling-stroke" />
      </svg>
      <figcaption className="space-y-1">
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-700">
          {legend.map((l) => (
            <li key={l.label} className="flex items-center gap-1.5">
              <span aria-hidden="true" className={l.line ? 'h-0.5 w-4' : 'h-2.5 w-2.5 rounded-sm'} style={{ backgroundColor: l.color }} />
              {l.label}
            </li>
          ))}
        </ul>
        <p className="text-xs text-neutral-700">{summary}</p>
      </figcaption>
    </figure>
  );
};

export default ScheduleChart;
