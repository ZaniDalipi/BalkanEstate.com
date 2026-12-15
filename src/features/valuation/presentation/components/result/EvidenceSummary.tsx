import React from 'react';
import { useTranslation } from 'react-i18next';
import type { EvidenceCategory, ValuationV2 } from '../../../domain/valuationV2Types';
import { QUALITY_TONE } from '../../../domain/resultPresentation';
import { GLASS_CARD } from '../styles';
import { useFormat } from './useFormat';

const QUALITY: Record<string, string> = { strong: 'Strong', moderate: 'Moderate', limited: 'Limited', insufficient: 'Insufficient' };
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
  const rows: [string, string][] = [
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
      <div className="flex items-center justify-between gap-3">
        <h3 id="v2-evidence-title" className="text-base font-bold text-neutral-900">{t('v2.evidence.title', 'Evidence quality')}</h3>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ${QUALITY_TONE[e.quality]}`}>{t(`v2.quality.${e.quality}`, QUALITY[e.quality])}</span>
      </div>
      <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
        {rows.map(([k, val]) => (
          <div key={k} className="flex justify-between gap-3 border-b border-slate-900/5 pb-2 text-sm">
            <dt className="text-neutral-600">{k}</dt><dd className="font-semibold tabular-nums text-neutral-900">{val}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-xs text-neutral-500">{t('v2.evidence.model', 'Method version {{version}}', { version: v.modelVersion })}</p>
    </section>
  );
};
