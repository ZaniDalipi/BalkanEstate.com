import React from 'react';
import { useTranslation } from 'react-i18next';
import type { EvidenceCategory, ValuationV2 } from '../../../domain/valuationV2Types';
import { qualityLevel } from '../../../domain/resultPresentation';
import { GLASS_CARD } from '../styles';
import { useFormat } from './useFormat';

const QUALITY: Record<string, string> = { strong: 'Strong', moderate: 'Moderate', limited: 'Limited', insufficient: 'Insufficient' };
const QUALITY_BAR: Record<string, string> = { strong: 'bg-emerald-500', moderate: 'bg-sky-500', limited: 'bg-amber-500', insufficient: 'bg-slate-300' };
export const CATEGORY_LABELS: Record<EvidenceCategory, string> = {
  VERIFIED_TRANSACTION: 'Verified sale', AUTHORIZED_TRANSACTION: 'Authorised sale record', AGENCY_CONFIRMED_TRANSACTION: 'Agency-confirmed sale',
  ACTIVE_LISTING: 'Asking price (active listing)', HISTORICAL_LISTING: 'Asking price (past listing)', OFFICIAL_MARKET_INDEX: 'Official index', REGIONAL_REFERENCE: 'Regional reference',
};

const AREA_LABELS: Record<string, string> = {
  building: 'Same building', neighbourhood: 'Neighbourhood', 'similar-segment': 'Similar homes in the city', city: 'Whole city',
};
const radiusText = (m: number) => (m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1)} km`);

export const EvidenceSummary: React.FC<{ valuation: ValuationV2 }> = ({ valuation: v }) => {
  const { t } = useTranslation('valuation');
  const f = useFormat();
  const e = v.evidence;
  const level = qualityLevel(e.quality);
  const tiles: [string, string][] = [
    [t('v2.evidence.comparables', 'Independent comparables'), String(e.independentCount)],
    [t('v2.evidence.sales', 'Share from verified sales'), `${Math.round(e.transactionShare * 100)}%`],
    [t('v2.evidence.radius', 'Search area'), e.searchRadiusM ? radiusText(e.searchRadiusM)
      : e.ringReached && AREA_LABELS[e.ringReached] ? t(`v2.evidence.area.${e.ringReached}`, AREA_LABELS[e.ringReached]) : '—'],
    [t('v2.evidence.mainSource', 'Main source'), e.dominantCategory ? t(`v2.categories.${e.dominantCategory}`, CATEGORY_LABELS[e.dominantCategory]) : '—'],
    [t('v2.evidence.period', 'Evidence dates'), e.oldestObservation ? `${f.date(e.oldestObservation)} – ${f.date(e.newestObservation)}` : '—'],
    [t('v2.evidence.calculated', 'Calculated'), f.date(v.calculatedAt)],
  ];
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
