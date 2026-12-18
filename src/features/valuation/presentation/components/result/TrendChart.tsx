import React from 'react';
import { useTranslation } from 'react-i18next';
import type { TrendSeries } from '../../../domain/valuationV2Types';
import { GLASS_CARD } from '../styles';
import { useFormat } from './useFormat';

const W = 320;
const H = 120;

/** Median asking price per m² over time — shown only when there is genuine history. */
export const TrendChart: React.FC<{ series: TrendSeries }> = ({ series }) => {
  const { t } = useTranslation('valuation');
  const f = useFormat();
  const pts = series.points;
  if (pts.length < 4) return null;
  const values = pts.map((p) => p.medianPricePerSqm);
  const min = Math.min(...values);
  const span = Math.max(1, Math.max(...values) - min);
  const xy = pts.map((p, i) => [(i / (pts.length - 1)) * W, H - 8 - ((p.medianPricePerSqm - min) / span) * (H - 16)] as const);
  const path = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const first = pts[0];
  const last = pts[pts.length - 1];
  return (
    <section className={`${GLASS_CARD} p-5 sm:p-6`} aria-labelledby="v2-trend-title">
      <h3 id="v2-trend-title" className="text-base font-bold text-neutral-900">{t('v2.trend.title', 'Local asking-price trend')}</h3>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 h-32 w-full" role="img"
        aria-label={t('v2.trend.summary', 'From {{from}} per m² in {{start}} to {{to}} per m² in {{end}}', { from: f.eur(first.medianPricePerSqm), to: f.eur(last.medianPricePerSqm), start: first.period, end: last.period })}>
        <path d={path} fill="none" stroke="#2563eb" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        {xy.map(([x, y], i) => <circle key={pts[i].period} cx={x} cy={y} r={2.5} fill="#2563eb" />)}
      </svg>
      <div className="mt-1 flex justify-between text-xs tabular-nums text-neutral-500"><span>{first.period}</span><span>{last.period}</span></div>
      <p className="mt-2 text-xs text-neutral-500">{t('v2.trend.basis', 'Median asking prices of listings in this city. Asking prices are not sale prices.')}</p>
    </section>
  );
};
