import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ValuationV2 } from '../../../domain/valuationV2Types';
import { qualityLevel } from '../../../domain/resultPresentation';
import { GLASS_CARD } from '../styles';
import { useEvidenceTiles } from './useEvidenceTiles';
import { useFormat } from './useFormat';

const QUALITY: Record<string, string> = { strong: 'Strong', moderate: 'Moderate', limited: 'Limited', insufficient: 'Insufficient' };
const QUALITY_BAR: Record<string, string> = { strong: 'bg-emerald-500', moderate: 'bg-sky-500', limited: 'bg-amber-500', insufficient: 'bg-slate-300' };

export const EvidenceSummary: React.FC<{ valuation: ValuationV2 }> = ({ valuation: v }) => {
  const { t } = useTranslation('valuation');
  const e = v.evidence;
  const level = qualityLevel(e.quality);
  const f = useFormat();
  const tiles = [...useEvidenceTiles(v), [t('v2.evidence.calculated', 'Calculated'), f.date(v.calculatedAt)] as const];
  return (
    <section className={`${GLASS_CARD} p-5 sm:p-6`} aria-labelledby="v2-evidence-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id="v2-evidence-title" className="text-lg font-bold tracking-tight text-neutral-900">{t('v2.evidence.title', 'Evidence quality')}</h3>
        <div className="flex items-center gap-2.5">
          <span className="flex gap-1" aria-hidden>
            {[1, 2, 3].map((i) => <span key={i} className={`h-2 w-6 rounded-full ${i <= level ? QUALITY_BAR[e.quality] : 'bg-slate-200'}`} />)}
          </span>
          <span className="text-sm font-semibold text-neutral-800">{t(`v2.quality.${e.quality}`, QUALITY[e.quality])}</span>
        </div>
      </div>
      <dl className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
        {tiles.map(([k, val]) => (
          <div key={k} className="rounded-2xl bg-gradient-to-b from-white to-slate-50/80 p-4 ring-1 ring-inset ring-slate-900/[0.06]">
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500">{k}</dt>
            <dd className="mt-1.5 text-base font-bold leading-snug tabular-nums text-neutral-900">{val}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-xs text-neutral-400">{t('v2.evidence.model', 'Method version {{version}}', { version: v.modelVersion })}</p>
    </section>
  );
};
